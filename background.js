importScripts(
  "lib/settings.js", "lib/anki.js", "lib/queue.js", "lib/prompt.js", "lib/claude.js", "lib/deepseek.js",
  "lib/tts.js"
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
        canSpeak: !!settings.openaiApiKey,
        autoSpeak: settings.ttsAutoPlay && !!settings.openaiApiKey,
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
    undo: handleUndo,
    speak: handleSpeak
  };
  const handler = handlers[msg?.type];
  if (!handler) return false;
  handler(msg, _sender)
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
  return parseExplain(text); // { ipa, pos, meaning, example, collocations, synonyms, antonyms }
}

async function handleSave(input) {
  const s = await loadSettings();
  try {
    const { noteId, audioError } = await addCardToAnki(s, input);
    // Anki is up: push anything saved while it was closed (not awaited, the dialog need not wait).
    flushQueue().catch(() => {});
    return { noteId, deckName: s.deckName, audioError };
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

// 🔊 in the dialog (kind "term" or "example"), or "Nghe thử" in Options, which may pass
// unsaved key/model/voice as override (accepted only from the Options page).
async function handleSpeak({ text, kind, override }, sender) {
  const s = await loadSettings();
  const fromOptions = sender?.url?.startsWith(chrome.runtime.getURL("options.html"));
  const o = fromOptions && override ? override : {};
  const buf = await ttsAudio({
    apiKey: o.apiKey || s.openaiApiKey,
    model: o.model || s.ttsModel,
    voice: o.voice || s.ttsVoice,
    text: kind === "example" ? exampleEnglish(text) : text
  });
  await playAudio(buf);
  return true;
}

// mp3 of the term and of the example's English sentence, stored in Anki's media folder.
// Sound is a bonus: a TTS failure leaves the card without it instead of failing the save.
async function cardSounds(s, { term, example }) {
  const out = { term: "", example: "", error: "" };
  if (!s.ttsSaveToCard || !s.openaiApiKey) return out;
  for (const [k, text] of [["term", term], ["example", exampleEnglish(example)]]) {
    if (!text?.trim()) continue;
    try {
      const buf = await ttsAudio({ apiKey: s.openaiApiKey, model: s.ttsModel, voice: s.ttsVoice, text });
      const filename = await ankiInvoke(s.ankiUrl, "storeMediaFile", {
        filename: ttsFileName(text.trim(), s),
        data: toBase64(buf)
      });
      out[k] = `[sound:${filename}]`;
    } catch (e) {
      if (e.code === ANKI_UNREACHABLE) throw e;
      out.error ||= e.message;
    }
  }
  return out;
}

// Also used by flushQueue (lib/queue.js). → { noteId, audioError }
async function addCardToAnki(s, card) {
  const { term, url } = card;
  await ankiInvoke(s.ankiUrl, "createDeck", { deck: s.deckName });
  const sounds = await cardSounds(s, card);

  const tags = s.baseTags.split(/[\s,]+/).filter(Boolean);
  const host = hostTag(url);
  if (host) tags.push(`src::${host}`);

  const noteId = await ankiInvoke(s.ankiUrl, "addNote", {
    note: {
      deckName: s.deckName,
      modelName: s.modelName,
      fields: {
        [s.frontField]: escapeHtml(term),
        [s.backField]: buildBack(card, sounds)
      },
      tags,
      options: { allowDuplicate: false, duplicateScope: "deck" }
    }
  });
  return { noteId, audioError: sounds.error };
}

function hostTag(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

// Back of the card: one titled section per part, in the order of the dialog tabs.
// Fields missing on old queued cards are simply skipped.
// sounds: { term, example } "[sound:file.mp3]" tags from cardSounds, or empty.
function buildBack({ term, ipa, pos, note, example, collocations, synonyms, antonyms, sentence, url, title }, sounds = {}) {
  const termHtml = escapeHtml(term);
  const lines = (text) => escapeHtml(text.trim()).replace(/\n/g, "<br>");
  const parts = [];
  const section = (heading, html) =>
    parts.push(`<div style="font-size:.75em;opacity:.65;text-transform:uppercase;letter-spacing:.04em">${heading}</div>${html}`);

  const head = [ipa?.trim() && escapeHtml(ipa.trim()), sounds.term].filter(Boolean).join(" ");
  if (head) parts.push(head);
  if (pos?.trim()) {
    // First line = the part of speech used in the context sentence, in bold.
    const [first, ...rest] = pos.trim().split("\n").map((l) => escapeHtml(l.trim())).filter(Boolean);
    section("Từ loại", [`<b>${first}</b>`, ...rest].join("<br>"));
  }
  if (note?.trim()) section("Giải thích", lines(note));
  if (example?.trim()) {
    section("Ví dụ", boldTerm(lines(example), termHtml) + (sounds.example ? ` ${sounds.example}` : ""));
  }
  if (collocations?.trim()) section("Hay đi với", boldTerm(lines(collocations), termHtml));
  if (synonyms?.trim()) section("Đồng nghĩa", lines(synonyms));
  if (antonyms?.trim()) section("Trái nghĩa", lines(antonyms));
  if (sentence?.trim()) section("Ngữ cảnh", `<i>${boldTerm(escapeHtml(sentence.trim()), termHtml)}</i>`);
  if (url) {
    parts.push(`<small><a href="${escapeHtml(url)}">${escapeHtml(title || hostTag(url) || url)}</a></small>`);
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
