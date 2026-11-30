importScripts("lib/settings.js", "lib/anki.js", "lib/prompt.js", "lib/claude.js", "lib/deepseek.js");

const MENU_ID = "save-to-anki";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Lưu vào Anki: \"%s\"",
    contexts: ["selection"]
  });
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
      files: ["content.js"]
    });
    const settings = await loadSettings();
    await chrome.tabs.sendMessage(
      tabId,
      {
        type: "open-dialog",
        selectionText,
        autoExplain: settings.autoExplain && !!activeApiKey(settings),
        canExplain: !!activeApiKey(settings)
      },
      { frameId }
    );
  } catch (e) {
    // Pages like chrome://, the Web Store or PDF viewer cannot be scripted.
    console.warn("Không mở được hộp thoại trên trang này:", e);
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  const handlers = { explain: handleExplain, save: handleSave };
  const handler = handlers[msg?.type];
  if (!handler) return false;
  handler(msg)
    .then((result) => sendResponse({ ok: true, result }))
    .catch((e) => sendResponse({ ok: false, error: e.message || String(e) }));
  return true; // async response
});

async function handleExplain({ term, sentence }) {
  const s = await loadSettings();
  if (s.provider === "deepseek") {
    return explainWithDeepSeek({ apiKey: s.deepseekApiKey, model: s.deepseekModel, term, sentence });
  }
  return explainWithClaude({ apiKey: s.anthropicApiKey, model: s.claudeModel, term, sentence });
}

async function handleSave({ term, note, sentence, url, title }) {
  const s = await loadSettings();
  await ankiInvoke(s.ankiUrl, "createDeck", { deck: s.deckName });

  const tags = s.baseTags.split(/[\s,]+/).filter(Boolean);
  const host = hostTag(url);
  if (host) tags.push(`src::${host}`);

  const noteId = await ankiInvoke(s.ankiUrl, "addNote", {
    note: {
      deckName: s.deckName,
      modelName: s.modelName,
      fields: {
        [s.frontField]: escapeHtml(term),
        [s.backField]: buildBack({ term, note, sentence, url, title })
      },
      tags,
      options: { allowDuplicate: false, duplicateScope: "deck" }
    }
  });
  return { noteId, deckName: s.deckName };
}

function hostTag(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function buildBack({ term, note, sentence, url, title }) {
  const parts = [];
  if (note?.trim()) parts.push(escapeHtml(note.trim()).replace(/\n/g, "<br>"));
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
