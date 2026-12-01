importScripts(
  "lib/settings.js", "lib/anki.js", "lib/queue.js", "lib/prompt.js", "lib/claude.js", "lib/deepseek.js"
);

const MENU_ID = "save-to-anki";
const FLUSH_ALARM = "flush-queue";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Lưu vào Anki: \"%s\"",
    contexts: ["selection"]
  });
  startQueueWatcher();
});

chrome.runtime.onStartup.addListener(startQueueWatcher);

// Retry queued cards every 2 minutes; only touches AnkiConnect when something is waiting.
function startQueueWatcher() {
  chrome.alarms.create(FLUSH_ALARM, { periodInMinutes: 2 });
  getQueue().then((q) => {
    updateQueueBadge(q.length);
    if (q.length) flushQueue().catch(() => {});
  });
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== FLUSH_ALARM) return;
  if ((await getQueue()).length) await flushQueue().catch(() => {});
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_ID && tab?.id != null) {
    openDialog(tab.id, info.frameId ?? 0, info.selectionText);
  }
});

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== "save-to-anki") return;
  const target = tab ?? (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  if (target?.id != null) openDialog(target.id, 0, null);
});

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

async function openDialog(tabId, frameId, selectionText) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId, frameIds: [frameId] },
      files: ["lib/dialog-ui.js", "content.js"]
    });
    const settings = await loadSettings();
    const ui = uiSettings(settings);
    if (ui.rememberPosition) {
      ui.position = (await chrome.storage.local.get("popupPosition")).popupPosition || null;
    }
    await chrome.tabs.sendMessage(
      tabId,
      {
        type: "open-dialog",
        selectionText,
        autoExplain: settings.autoExplain && !!activeApiKey(settings),
        canExplain: !!activeApiKey(settings),
        ui
      },
      { frameId }
    );
  } catch (e) {
    // Pages like chrome://, the Web Store or PDF viewer cannot be scripted.
    console.warn("Không mở được hộp thoại trên trang này:", e);
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  const handlers = {
    explain: handleExplain,
    save: handleSave,
    "queue-list": () => getQueue(),
    "queue-flush": () => flushQueue(),
    "queue-remove": ({ id }) => removeQueuedNote(id),
    "anki-status": handleAnkiStatus,
    undo: handleUndo
  };
  const handler = handlers[msg?.type];
  if (!handler) return false;
  handler(msg)
    .then((result) => sendResponse({ ok: true, result }))
    .catch((e) => sendResponse({ ok: false, error: e.message || String(e) }));
  return true; // async response
});

async function handleExplain({ term, sentence }) {
  const s = await loadSettings();
  const text =
    s.provider === "deepseek"
      ? await explainWithDeepSeek({ apiKey: s.deepseekApiKey, model: s.deepseekModel, term, sentence })
      : await explainWithClaude({ apiKey: s.anthropicApiKey, model: s.claudeModel, term, sentence });
  return splitExample(text); // { meaning, example }
}

async function handleSave(input) {
  const s = await loadSettings();
  try {
    const noteId = await addCardToAnki(s, input);
    // Anki is up: push anything saved while it was closed (not awaited, the dialog need not wait).
    flushQueue().catch(() => {});
    return { noteId, deckName: s.deckName };
  } catch (e) {
    if (e.code !== ANKI_UNREACHABLE) throw e;
    const { pending, id } = await enqueueNote(input);
    return { queued: true, pending, queueId: id };
  }
}

// For the status chip in the dialog: is AnkiConnect reachable, and how many cards wait.
async function handleAnkiStatus() {
  const s = await loadSettings();
  const pending = (await getQueue()).length;
  try {
    await ankiInvoke(s.ankiUrl, "version");
    return { ready: true, pending };
  } catch (e) {
    return { ready: false, offline: e.code === ANKI_UNREACHABLE, error: e.message, pending };
  }
}

// "Hoàn tác" in the dialog: delete the note just added, or drop it from the queue.
async function handleUndo({ noteId, queueId }) {
  if (queueId) return removeQueuedNote(queueId);
  const s = await loadSettings();
  return ankiInvoke(s.ankiUrl, "deleteNotes", { notes: [noteId] });
}

// Also used by flushQueue (lib/queue.js).
async function addCardToAnki(s, { term, note, example, sentence, url, title }) {
  await ankiInvoke(s.ankiUrl, "createDeck", { deck: s.deckName });

  const tags = s.baseTags.split(/[\s,]+/).filter(Boolean);
  const host = hostTag(url);
  if (host) tags.push(`src::${host}`);

  return ankiInvoke(s.ankiUrl, "addNote", {
    note: {
      deckName: s.deckName,
      modelName: s.modelName,
      fields: {
        [s.frontField]: escapeHtml(term),
        [s.backField]: buildBack({ term, note, example, sentence, url, title })
      },
      tags,
      options: { allowDuplicate: false, duplicateScope: "deck" }
    }
  });
}

function hostTag(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function buildBack({ term, note, example, sentence, url, title }) {
  const parts = [];
  if (note?.trim()) parts.push(escapeHtml(note.trim()).replace(/\n/g, "<br>"));
  if (example?.trim()) {
    parts.push(`Ví dụ: ${boldTerm(escapeHtml(example.trim()), escapeHtml(term)).replace(/\n/g, "<br>")}`);
  }
  if (sentence?.trim()) parts.push(`<i>${boldTerm(escapeHtml(sentence.trim()), escapeHtml(term))}</i>`);
  if (url) {
    parts.push(
      `<small><a href="${escapeHtml(url)}">${escapeHtml(title || hostTag(url) || url)}</a></small>`
    );
  }
  return parts.join("<hr>");
}

function boldTerm(html, termHtml) {
  if (!termHtml) return html;
  const re = new RegExp(termHtml.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  return html.replace(re, (m) => `<b>${m}</b>`);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
