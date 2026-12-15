importScripts(
  "lib/settings.js", "lib/anki.js", "lib/queue.js", "lib/prompt.js", "lib/claude.js", "lib/deepseek.js",
  "lib/tts.js", "lib/term.js", "lib/fields.js"
);

const MENU_ID = "save-to-anki";
const TRANSLATE_MENU_ID = "translate-passage";
const FLUSH_ALARM = "flush-queue";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: MENU_ID, title: "Lưu vào Anki: \"%s\"", contexts: ["selection"] });
    chrome.contextMenus.create({ id: TRANSLATE_MENU_ID, title: "Dịch đoạn: \"%s\"", contexts: ["selection"] });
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

// "Lưu vào Anki" opens the dialog that fits the selection (a word, or the translation for a
// passage); "Dịch đoạn" always opens the translation.
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (tab?.id == null) return;
  if (info.menuItemId === MENU_ID) openDialog(tab.id, info.frameId ?? 0, info.selectionText);
  if (info.menuItemId === TRANSLATE_MENU_ID) openDialog(tab.id, info.frameId ?? 0, info.selectionText, { mode: "passage" });
});

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== "save-to-anki") return;
  const target = tab ?? (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  if (target?.id != null) openDialog(target.id, 0, null);
});

// The toolbar button opens popup.html (manifest "default_popup"), not the Options page.

// mode: "passage" forces the translation dialog; otherwise content.js picks it by the selection.
// → "" when the dialog was sent, otherwise why not (the icon on the page shows it).
// Needs host access to the page: "<all_urls>" (0.23.2) for the icon and auto-open, which give
// no activeTab like the shortcut and the right-click menu do.
async function openDialog(tabId, frameId, selectionText, { mode = "" } = {}) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId, frameIds: [frameId] },
      files: ["lib/term.js", "lib/fields.js", "lib/dialog-ui.js", "lib/passage-ui.js", "content.js"]
    });
    const context = await handleDialogContext();
    if (context.ui.rememberPosition) {
      context.ui.position = (await chrome.storage.local.get("popupPosition")).popupPosition || null;
    }
    await chrome.tabs.sendMessage(tabId, { type: "open-dialog", selectionText, mode, ...context }, { frameId });
  } catch (e) {
    // Pages like chrome://, the Web Store or PDF viewer cannot be scripted.
    console.warn("Không mở được hộp thoại trên trang này:", e);
    return e.message || String(e);
  }
  return "";
}

// What a dialog needs to know: keys set, Anki fields, decks, look. Also asked by popup.js.
async function handleDialogContext() {
  const settings = await loadSettings();
  const { deck, decks } = await deckChoice(settings);
  return {
    autoExplain: settings.autoExplain && !!activeApiKey(settings),
    canExplain: !!activeApiKey(settings),
    canSpeak: !!settings.openaiApiKey,
    autoSpeak: settings.ttsAutoPlay && !!settings.openaiApiKey,
    fields: { back: settings.backField, extra: extraFieldOf(settings) },
    deck,
    decks,
    ui: uiSettings(settings)
  };
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  const handlers = {
    explain: handleExplain,
    translate: handleTranslate,
    save: handleSave,
    "queue-list": () => getQueue(),
    "queue-flush": () => flushQueue(),
    "queue-remove": ({ id }) => removeQueuedNote(id),
    "anki-status": handleAnkiStatus,
    undo: handleUndo,
    speak: handleSpeak,
    "open-from-icon": handleIconClick,
    "popup-open": handlePopupOpen,
    "dialog-context": handleDialogContext
  };
  const handler = handlers[msg?.type];
  if (!handler) return false;
  handler(msg, _sender)
    .then((result) => sendResponse({ ok: true, result }))
    .catch((e) => sendResponse({ ok: false, error: e.message || String(e) }));
  return true; // async response
});

// The small icon next to a selection (lib/selection-icon.js) was clicked: same as Alt+Shift+T.
async function handleIconClick({ text }, sender) {
  if (sender?.tab?.id == null) return false;
  const error = await openDialog(sender.tab.id, sender.frameId ?? 0, text || null);
  if (error) {
    const access = /permission|Cannot access/i.test(error);
    throw new Error(
      access
        ? "Extension chưa có quyền trên trang này. Mở chrome://extensions → Anki DevOps Saver → Chi tiết → Quyền truy cập trang web: Trên tất cả các trang web."
        : `Không mở được hộp thoại: ${error}`
    );
  }
  return true;
}

// Popup buttons "Dịch đoạn đang bôi đen" / "Lưu từ đang bôi đen" (mode "passage" / "word"):
// the frame of the active tab that holds the selection gets the dialog.
async function handlePopupOpen({ mode }) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id == null) throw new Error("Không tìm thấy tab đang mở.");
  let frameId = 0;
  try {
    const found = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: () => String(getSelection?.() || "").trim().length
    });
    frameId = found.find((f) => f.result > 0)?.frameId ?? 0;
  } catch {
    // chrome://, the Web Store, the PDF viewer: nothing can be shown there.
    throw new Error("Trang này không cho extension chạy. Hãy dán đoạn văn vào ô bên dưới.");
  }
  const error = await openDialog(tab.id, frameId, null, { mode: mode === "passage" ? "passage" : "" });
  if (error) throw new Error(`Không mở được hộp thoại trên trang này: ${error}`);
  return true;
}

// A sentence or passage (up to PASSAGE_MAX_CHARS, lib/term.js) → { translation, terms }.
async function handleTranslate({ text }) {
  const problem = passageProblem(text);
  if (problem) throw new Error(problem);
  const passage = cleanPassage(text);
  const s = await loadSettings();
  const answer =
    s.provider === "deepseek"
      ? await translateWithDeepSeek({ apiKey: s.deepseekApiKey, model: s.deepseekModel, text: passage })
      : await translateWithClaude({ apiKey: s.anthropicApiKey, model: s.claudeModel, text: passage });
  return parseTranslate(answer);
}

async function handleExplain({ term, sentence }) {
  // The dialog never opens for these, but never send a passage to the AI either.
  const problem = termProblem(term);
  if (problem) throw new Error(problem);
  const s = await loadSettings();
  const text =
    s.provider === "deepseek"
      ? await explainWithDeepSeek({ apiKey: s.deepseekApiKey, model: s.deepseekModel, term, sentence })
      : await explainWithClaude({ apiKey: s.anthropicApiKey, model: s.claudeModel, term, sentence });
  return parseExplain(text); // { ipa, pos, meaning, example, collocations, synonyms, antonyms, family }
}

// The card goes into Anki with text only and the dialog gets its answer at once; the sounds
// (from the cache, or made with the TTS API) are then added to the card (attachSounds) and the
// dialog's toast is told the outcome ("save-audio"), if it is still open.
async function handleSave(msg, sender) {
  const s = await loadSettings();
  // The deck picked in the dialog (📚); older dialogs send none → the default deck.
  const deck = normalizeDeck(msg.deck) || s.deckName;
  const input = { ...msg, deck };
  await rememberDeck(s, deck).catch(() => {}); // only a convenience: never blocks the save
  let noteId;
  try {
    noteId = await addCardToAnki(s, input);
  } catch (e) {
    if (e.code !== ANKI_UNREACHABLE) throw e;
    const { pending, id } = await enqueueNote(input);
    return { queued: true, pending, queueId: id, deckName: deck };
  }
  // Anki is up: push anything saved while it was closed (not awaited, the dialog need not wait).
  flushQueue().catch(() => {});
  const audioPending = await wantsSounds(s, input);
  if (audioPending) {
    attachSounds(s, noteId, input)
      .catch((e) => e.message || String(e))
      .then((error) => {
        if (undone.has(noteId) || sender?.tab?.id == null) return;
        chrome.tabs
          .sendMessage(sender.tab.id, { type: "save-audio", noteId, error: error || "" }, { frameId: sender.frameId ?? 0 })
          .catch(() => {}); // tab closed or navigated away
      });
  }
  return { noteId, deckName: deck, audioPending };
}

// ---- Deck picker (📚 in the dialog) ----
// "lastDeck" = { name, base }: the deck last saved to, and the default deck (Options) at that
// time. Changing the default deck in Options makes the dialog start from the new default again.
const DECK_LIST_KEY = "deckList"; // deck names last read from Anki, for when Anki is closed

async function rememberDeck(s, deck) {
  if (deck === s.deckName) return chrome.storage.local.remove("lastDeck");
  return chrome.storage.local.set({ lastDeck: { name: deck, base: s.deckName } });
}

// → { deck: the deck to preselect, decks: known deck names }
async function deckChoice(s) {
  const { lastDeck, [DECK_LIST_KEY]: list } = await chrome.storage.local.get(["lastDeck", DECK_LIST_KEY]);
  const last = lastDeck?.base === s.deckName ? normalizeDeck(lastDeck.name) : "";
  return { deck: last || s.deckName, decks: Array.isArray(list) ? list : [] };
}

// Anki search for a card front holding this term: exactly the term (before 0.22.0), or the term
// followed by its IPA span (frontHtml). The term is HTML-escaped as on the card.
function fieldQuery(field, text) {
  const esc = (v) => v.replace(/[\\"*_:]/g, (c) => "\\" + c);
  const f = esc(field);
  const t = esc(escapeHtml(text));
  return `("${f}:${t}" OR "${f}:${t} <span*")`;
}

// Decks that already have a card whose front is this term (any note type with that field).
async function decksWithTerm(s, term) {
  const cards = await ankiInvoke(s.ankiUrl, "findCards", { query: fieldQuery(s.frontField, term) });
  if (!cards?.length) return [];
  const info = await ankiInvoke(s.ankiUrl, "cardsInfo", { cards: cards.slice(0, 50) });
  return [...new Set(info.map((c) => c.deckName).filter(Boolean))];
}

// For the status chip in the dialog: is AnkiConnect reachable, how many cards wait, the decks
// for the picker, and the decks that already hold this term (dupDecks).
async function handleAnkiStatus({ term } = {}) {
  const s = await loadSettings();
  const pending = (await getQueue()).length;
  try {
    const decks = (await ankiInvoke(s.ankiUrl, "deckNames")) || [];
    chrome.storage.local.set({ [DECK_LIST_KEY]: decks }).catch(() => {});
    // A failed duplicate check must not turn the chip red: the card can still be saved.
    const dupDecks = term ? await decksWithTerm(s, term).catch(() => []) : [];
    return { ready: true, pending, decks, dupDecks };
  } catch (e) {
    const { decks } = await deckChoice(s);
    return { ready: false, offline: e.code === ANKI_UNREACHABLE, error: e.message, pending, decks, dupDecks: [] };
  }
}

// Notes undone while their sound was still being made: attachSounds leaves them alone.
const undone = new Set();

// "Hoàn tác" in the dialog: delete the note just added, or drop it from the queue.
async function handleUndo({ noteId, queueId }) {
  if (queueId) return removeQueuedNote(queueId);
  undone.add(noteId);
  const s = await loadSettings();
  return ankiInvoke(s.ankiUrl, "deleteNotes", { notes: [noteId] });
}

// 🔊 in the dialog (kind "term" or "example"), or "Nghe thử" in Options, which may pass
// unsaved key/model/voice as override (accepted only from the Options page).
async function handleSpeak({ text, kind, override }, sender) {
  const s = await loadSettings();
  const fromOptions = sender?.url?.startsWith(chrome.runtime.getURL("options.html"));
  const o = fromOptions && override ? override : {};
  const buf = await ttsAudible({
    apiKey: o.apiKey || s.openaiApiKey,
    model: o.model || s.ttsModel,
    voice: o.voice || s.ttsVoice,
    text: kind === "example" ? exampleEnglish(text) : text
  });
  await playAudio(buf);
  return true;
}

// Texts to read for the card: the term and the example's English sentence.
function soundTexts({ term, example }) {
  return [["term", term], ["example", exampleEnglish(example)]].filter(([, t]) => t?.trim());
}

const ttsOpts = (s, text) => ({ model: s.ttsModel, voice: s.ttsVoice, text });

// Saving makes the sounds not heard yet with the API ("always", the default), or only takes
// the ones already heard with 🔊 from the cache ("heard", the 0.13.0 low-cost mode).
const makesSounds = (s) => s.ttsSaveMode !== "heard" && !!s.openaiApiKey;

// Will this card get a sound? Only peeks at the cache, counts nothing.
async function wantsSounds(s, card) {
  if (!s.ttsSaveToCard || card.kind === "passage") return false; // a passage is never read aloud
  const texts = soundTexts(card);
  if (texts.length && makesSounds(s)) return true;
  for (const [, text] of texts) if (await ttsCached(ttsOpts(s, text), { count: false })) return true;
  return false;
}

// mp3 of the term and of the example, stored in Anki's media folder. What was heard with 🔊
// comes from the TTS cache; the rest is made with the API, or skipped in "heard" mode.
// Term and example are fetched at the same time. Sound is a bonus: a failure leaves the card
// without it, never fails the save.
async function cardSounds(s, card) {
  const out = { term: "", example: "", error: "" };
  const make = makesSounds(s);
  await Promise.all(
    soundTexts(card).map(async ([k, text]) => {
      try {
        // Silent clips are replaced (or skipped in "heard" mode), never put on the card.
        const buf = await ttsAudible({ apiKey: s.openaiApiKey, ...ttsOpts(s, text) }, { make });
        if (!buf) return;
        const filename = await ankiInvoke(s.ankiUrl, "storeMediaFile", {
          filename: ttsFileName(text.trim(), s),
          data: toBase64(buf)
        });
        out[k] = `[sound:${filename}]`;
      } catch (e) {
        out.error ||= e.message;
      }
    })
  );
  return out;
}

// Second step of a save: make the sounds, then rewrite the back of the card with them.
// → error message ("" when every sound was added). Also used by flushQueue.
async function attachSounds(s, noteId, card) {
  if (!(await wantsSounds(s, card))) return "";
  const sounds = await cardSounds(s, card);
  if (undone.has(noteId)) return "";
  if (sounds.term || sounds.example) {
    await ankiInvoke(s.ankiUrl, "updateNoteFields", {
      note: { id: noteId, fields: { [s.backField]: buildBack(card, sounds, { split: !!extraFieldOf(s) }) } }
    });
  }
  return sounds.error;
}

// First step of a save: the note with text only. Also used by flushQueue. → noteId
async function addCardToAnki(s, card) {
  const { term, url } = card;
  const deckName = normalizeDeck(card.deck) || s.deckName; // queued before 0.21.0: no deck
  await ankiInvoke(s.ankiUrl, "createDeck", { deck: deckName });

  const tags = s.baseTags.split(/[\s,]+/).filter(Boolean);
  const host = hostTag(url);
  if (host) tags.push(`src::${host}`);

  const passage = card.kind === "passage";
  if (passage) tags.push("passage");
  const extra = passage ? "" : extraFieldOf(s);
  const fields = passage
    ? { [s.frontField]: passageFrontHtml(card), [s.backField]: passageBackHtml(card) }
    : { [s.frontField]: frontHtml(card), [s.backField]: buildBack(card, {}, { split: !!extra }) };
  if (extra) fields[extra] = buildExtra(card);
  const noteId = await ankiInvoke(s.ankiUrl, "addNote", {
    note: {
      deckName,
      modelName: s.modelName,
      fields,
      tags,
      options: { allowDuplicate: false, duplicateScope: "deck" }
    }
  });
  return noteId;
}

// Card front: the term with its IPA on the same line, "taint /teɪnt/" (IPA lighter).
// Before 0.22.0 the IPA was the first line of the back. The sound stays on the back, so it
// does not play while the question is shown.
function frontHtml({ term, ipa }) {
  const i = String(ipa || "").trim();
  const t = escapeHtml(term);
  return i ? `${t} <span style="font-weight:normal;opacity:.65;font-size:.8em">${escapeHtml(i)}</span>` : t;
}

// ---- Passage cards (0.23.0): the English passage on the front, translation + terms on the back ----
const termWords = (terms) => parseWordLines(terms).map((w) => w.word);

// Left-aligned (the Basic template centres), the terms in bold so they stand out when reviewing.
function passageFrontHtml({ term, terms }) {
  const html = termPieces(cleanPassage(term), termWords(terms))
    .map((p) => (p.hit ? `<b>${escapeHtml(p.text)}</b>` : escapeHtml(p.text)))
    .join("")
    .replace(/\n/g, "<br>");
  return `<div style="text-align:left;font-size:.85em;line-height:1.5">${html}</div>`;
}

function passageBackHtml({ translation, terms, url, title }) {
  const parts = [];
  if (translation?.trim()) parts.push(sectionHead("Bản dịch") + `<div style="text-align:left;line-height:1.5">${linesHtml(translation)}</div>`);
  if (terms?.trim()) parts.push(sectionHead("Thuật ngữ trong đoạn") + `<div style="text-align:left">${wordListHtml(terms, { pills: true, sort: false })}</div>`);
  if (url) parts.push(`<small><a href="${escapeHtml(url)}">${escapeHtml(title || hostTag(url) || url)}</a></small>`);
  return parts.join("<hr>");
}

function hostTag(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

// The Anki field that gets the context explanation + tech note, or "" (they stay on the back).
function extraFieldOf(s) {
  const f = String(s.extraField || "").trim();
  return f && f !== s.frontField && f !== s.backField ? f : "";
}

const sectionHead = (heading) =>
  `<div style="font-size:.75em;opacity:.65;text-transform:uppercase;letter-spacing:.04em">${heading}</div>`;
const linesHtml = (text) => escapeHtml(text.trim()).replace(/\n/g, "<br>");

// Keep in sync with SECURITY_NOTE in lib/dialog-ui.js (🛡️ in the dialog).
const SECURITY_NOTE = /secur|bảo mật|an ninh|\bauth(?:n|z|entic\w*|ori[sz]\w*)?\b|\brbac\b|\btls\b|\bssl\b|crypt|mã hoá|mã hóa|\biam\b|permission|phân quyền|\bcert(?:s|ificates?)?\b|chứng chỉ|vulnerab|lỗ hổng|\bcve\b|firewall|secret|\btokens?\b|xâm nhập|tấn công/i;

// "N: vết đánh dấu" lines → pill + meaning, the first (context sense) bold and larger.
function coreMeaningHtml(pos) {
  return pos
    .trim()
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l, i) => {
      const m = l.match(/^([A-Za-z]{1,6})\s*:\s*(.*)$/);
      const [type, meaning] = m ? [m[1], m[2].trim()] : ["", l];
      const main = i === 0;
      const pill = type ? pillHtml(type, "#0969da", main) : ""; // blue like the dialog, filled for the context sense
      const text = main ? `<b style="font-size:1.1em">${escapeHtml(meaning)}</b>` : escapeHtml(meaning);
      return `<div style="margin:2px 0">${pill}${text}</div>`;
    })
    .join("");
}

// Part-of-speech badge with inline styles (card templates have no stylesheet for it).
const POS_COLORS = { V: "#1a7f37", Adj: "#8250df", Adv: "#bc4c00" };
function pillHtml(type, color = POS_COLORS[type] || "#0969da", filled = false) {
  return (
    `<span style="display:inline-block;min-width:2.4em;margin-right:6px;padding:0 6px;border-radius:999px;` +
    `border:1px solid ${color};font-size:.75em;font-weight:700;text-align:center;` +
    `${filled ? `background:${color};color:#fff` : `color:${color}`}">${escapeHtml(type)}</span>`
  );
}

// "English. (Bản dịch.)" → English with the term in bold (+ sound), translation on its own line.
function exampleHtml(example, termHtml, sound) {
  const { en, vi } = parseExample(example);
  const first = boldTerm(escapeHtml(en), termHtml) + (sound ? ` ${sound}` : "");
  return vi ? `${first}<br><i style="opacity:.7">${escapeHtml(vi)}</i>` : first;
}

// Synonyms / antonyms / word family lines → word in bold, IPA muted, meaning; family with POS pills.
// sort: word family order N → V → Adj → Adv (passage terms keep the order of the passage).
function wordListHtml(text, { pills = false, sort = pills } = {}) {
  const words = parseWordLines(text);
  return (sort ? sortFamily(words) : words)
    .map(({ word, ipa, pos, meaning }) => {
      const pill = pills && pos ? pillHtml(pos) : "";
      const ipaHtml = ipa ? ` <span style="opacity:.6">${escapeHtml(ipa)}</span>` : "";
      const meaningHtml = meaning ? ` – ${escapeHtml(meaning)}` : "";
      return `<div style="margin:2px 0">${pill}<b>${escapeHtml(word)}</b>${ipaHtml}${meaningHtml}</div>`;
    })
    .join("");
}

// Context explanation (muted) + tech notes as callout boxes (🛡️ security, 💡 other).
// → [] when both are empty. Goes to the back, or to the Extra field (buildExtra).
function contextSections({ note, techNote }) {
  const out = [];
  // "Giải thích", not "Ngữ cảnh": that heading is the page sentence further down the back.
  if (note?.trim()) out.push(sectionHead("Giải thích") + `<div style="opacity:.8">${linesHtml(note)}</div>`);
  const notes = String(techNote || "").split("\n").map((l) => l.trim()).filter(Boolean);
  if (notes.length) {
    const boxes = notes.map((line) => {
      const security = SECURITY_NOTE.test(line);
      const m = line.match(/^([^:]{2,30}):\s*(.+)$/);
      const body = m ? `<b>${escapeHtml(m[1].trim())}:</b> ${escapeHtml(m[2].trim())}` : escapeHtml(line);
      const color = security ? "background:#ffebe9;border:1px solid #ffcecb" : "background:#fff8c5;border:1px solid #f2e3a4";
      return `<div style="margin:4px 0;padding:6px 10px;border-radius:8px;color:#1f2328;${color}">${security ? "🛡️" : "💡"} ${body}</div>`;
    });
    out.push(sectionHead("Ghi chú") + boxes.join(""));
  }
  return out;
}

// Extra / Notes field: the context explanation and tech notes.
function buildExtra(card) {
  return contextSections(card).join("<hr>");
}

// Back of the card: one titled section per part, in the order of the dialog tabs.
// Fields missing on old queued cards are simply skipped.
// sounds: { term, example } "[sound:file.mp3]" tags from cardSounds, or empty.
// split: the explanation and tech note go to the Extra field (buildExtra), not here.
function buildBack(card, sounds = {}, { split = false } = {}) {
  const { term, pos, example, collocations, synonyms, antonyms, family, sentence, url, title } = card;
  const termHtml = escapeHtml(term);
  const lines = linesHtml;
  const parts = [];
  const section = (heading, html) => parts.push(sectionHead(heading) + html);

  if (pos?.trim()) section("Nghĩa", coreMeaningHtml(pos));
  if (!split) parts.push(...contextSections(card));
  if (example?.trim()) section("Ví dụ", exampleHtml(example, termHtml, sounds.example));
  if (collocations?.trim()) section("Hay đi với", boldTerm(lines(collocations), termHtml));
  if (synonyms?.trim()) section("Đồng nghĩa", wordListHtml(synonyms));
  if (antonyms?.trim()) section("Trái nghĩa", wordListHtml(antonyms));
  if (family?.trim()) section("Họ từ", wordListHtml(family, { pills: true }));
  if (sentence?.trim()) section("Ngữ cảnh", `<i>${boldTerm(escapeHtml(sentence.trim()), termHtml)}</i>`);
  if (url) {
    parts.push(`<small><a href="${escapeHtml(url)}">${escapeHtml(title || hostTag(url) || url)}</a></small>`);
  }
  // The IPA is on the front with the term (frontHtml); the term's sound opens the back,
  // right above the first section (no line of its own between two rules).
  const lead = sounds.term || "";
  return lead && parts.length ? `${lead}<br>${parts.join("<hr>")}` : lead + parts.join("<hr>");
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
