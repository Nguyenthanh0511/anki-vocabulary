// Offline queue: cards saved while Anki is closed wait in chrome.storage.local
// and are pushed to Anki once AnkiConnect is reachable again.
// Only the service worker touches the queue; the Options page goes through messages.
// Needs: ankiInvoke / ANKI_UNREACHABLE (lib/anki.js), loadSettings (lib/settings.js),
// and addCardToAnki(settings, item) / attachSounds(settings, noteId, item) from background.js.

const QUEUE_KEY = "pendingNotes";

// Serialize every read-modify-write so a save during a flush cannot be lost.
let queueLock = Promise.resolve();
function withQueueLock(fn) {
  const run = queueLock.then(fn, fn);
  queueLock = run.catch(() => {});
  return run;
}

async function getQueue() {
  const { [QUEUE_KEY]: q } = await chrome.storage.local.get(QUEUE_KEY);
  return Array.isArray(q) ? q : [];
}

async function setQueue(q) {
  await chrome.storage.local.set({ [QUEUE_KEY]: q });
  updateQueueBadge(q.length);
}

function updateQueueBadge(count) {
  chrome.action.setBadgeText({ text: count ? String(count) : "" });
  if (count) chrome.action.setBadgeBackgroundColor({ color: "#d4a72c" });
}

// Store the raw input; the note is built at flush time with the settings current then.
// deck: the deck picked in the dialog ("" in cards queued before 0.21.0 → the default deck).
// kind "passage" (0.23.0): term is the English passage, with translation + terms instead of the word fields.
function enqueueNote({ term, ipa, pos, note, techNote, example, collocations, synonyms, antonyms, family, sentence, url, title, deck, kind, translation, terms }) {
  return withQueueLock(async () => {
    const q = await getQueue();
    const key = term.trim().toLowerCase();
    if (q.some((it) => it.term.trim().toLowerCase() === key && (it.deck || "") === (deck || ""))) {
      const what = kind === "passage" ? "đoạn văn này" : `"${term}"`;
      throw new Error(`Anki chưa mở và ${what} đã có trong hàng đợi${deck ? ` của deck ${deck}` : ""}.`);
    }
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    q.push({
      id,
      term,
      ipa: ipa || "",
      pos: pos || "",
      note: note || "",
      techNote: techNote || "",
      example: example || "",
      collocations: collocations || "",
      synonyms: synonyms || "",
      antonyms: antonyms || "",
      family: family || "",
      sentence: sentence || "",
      url: url || "",
      title: title || "",
      deck: deck || "",
      ...(kind === "passage" ? { kind, translation: translation || "", terms: terms || "" } : {}),
      savedAt: new Date().toISOString()
    });
    await setQueue(q);
    return { pending: q.length, id };
  });
}

function removeQueuedNote(id) {
  return withQueueLock(async () => {
    const q = (await getQueue()).filter((it) => it.id !== id);
    await setQueue(q);
    return q.length;
  });
}

// Push queued cards to Anki in order. Stops at the first "unreachable" error;
// duplicates are dropped (the card already exists); other errors stay queued with lastError.
function flushQueue() {
  return withQueueLock(async () => {
    const q = await getQueue();
    const result = { added: 0, duplicates: 0, failed: 0, remaining: q.length, unreachable: false };
    if (!q.length) return result;

    const s = await loadSettings();
    const keep = [];
    for (let i = 0; i < q.length; i++) {
      const item = q[i];
      try {
        const noteId = await addCardToAnki(s, item);
        result.added++;
        // The card is in; a sound failure must not queue it again.
        await attachSounds(s, noteId, item).catch(() => {});
      } catch (e) {
        if (e.code === ANKI_UNREACHABLE) {
          result.unreachable = true;
          keep.push(...q.slice(i));
          break;
        }
        if (/duplicate/i.test(e.message)) {
          result.duplicates++;
        } else {
          result.failed++;
          keep.push({ ...item, lastError: e.message });
        }
      }
    }
    await setQueue(keep);
    result.remaining = keep.length;
    return result;
  });
}
