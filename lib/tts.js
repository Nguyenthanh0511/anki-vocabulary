// Text-to-speech with the OpenAI Speech API (service worker only).
// Audio is kept in Cache Storage keyed by model/voice/text, so each word is paid for once.
// Saving a card never calls the API: it only takes the sounds already heard with 🔊 (ttsCached).
// Every API call and cache hit is counted in chrome.storage.local "ttsStats" (shown in Options).
// Playback happens in an offscreen document (offscreen.html): a page's CSP cannot block it.

const TTS_CACHE = "anki-tts-v1";
const TTS_MAX_CHARS = 500;
const TTS_STATS = "ttsStats";

function ttsCacheKey({ model, voice, text }) {
  return `https://tts.cache/${encodeURIComponent(model)}/${encodeURIComponent(voice)}/${encodeURIComponent(text)}`;
}

function ttsText(text) {
  return String(text || "").trim().replace(/\s+/g, " ");
}

// { api, chars, cache, since }: API calls, characters sent to the API, answers from the cache.
// Updates are chained so two sounds at once do not lose a count.
let statsChain = Promise.resolve();
function countTts(add) {
  statsChain = statsChain
    .then(async () => {
      const { [TTS_STATS]: st = {} } = await chrome.storage.local.get(TTS_STATS);
      const next = { api: 0, chars: 0, cache: 0, since: Date.now(), ...st };
      for (const k of Object.keys(add)) next[k] += add[k];
      await chrome.storage.local.set({ [TTS_STATS]: next });
    })
    .catch(() => {});
  return statsChain;
}

// mp3 already in the cache, or null. Never calls the API. count: false to only peek.
async function ttsCached({ model, voice, text }, { count = true } = {}) {
  text = ttsText(text);
  if (!text) return null;
  const hit = await (await caches.open(TTS_CACHE)).match(ttsCacheKey({ model, voice, text }));
  if (!hit) return null;
  if (count) countTts({ cache: 1 });
  return hit.arrayBuffer();
}

// Drop one clip from the cache (it turned out silent).
async function ttsForget({ model, voice, text }) {
  text = ttsText(text);
  if (text) await (await caches.open(TTS_CACHE)).delete(ttsCacheKey({ model, voice, text }));
}

// → ArrayBuffer (mp3), from the cache or else from the API. fresh: always ask the API.
async function ttsAudio({ apiKey, model, voice, text }, { fresh = false } = {}) {
  text = ttsText(text);
  if (!text) throw new Error("Không có chữ để đọc.");
  if (text.length > TTS_MAX_CHARS) throw new Error(`Đoạn cần đọc dài quá ${TTS_MAX_CHARS} ký tự.`);

  if (!fresh) {
    const cached = await ttsCached({ model, voice, text });
    if (cached) return cached;
  }
  if (!apiKey) throw new Error("Chưa nhập OpenAI API key trong trang Options (danh mục Giọng đọc).");

  // No style instructions: they are billed as input tokens on every call (gpt-4o-mini-tts).
  const body = { model, voice, input: text, response_format: "mp3" };

  let res;
  try {
    res = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body)
    });
  } catch {
    throw new Error("Không gọi được OpenAI API (lỗi mạng).");
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error("OpenAI API key không hợp lệ.");
    if (res.status === 429) throw new Error("OpenAI đang giới hạn tốc độ hoặc hết hạn mức, thử lại sau.");
    throw new Error(`OpenAI TTS: ${data?.error?.message || `HTTP ${res.status}`}`);
  }
  const buf = await res.arrayBuffer();
  countTts({ api: 1, chars: text.length });
  const cache = await caches.open(TTS_CACHE);
  await cache.put(ttsCacheKey({ model, voice, text }), new Response(buf.slice(0), { headers: { "content-type": "audio/mpeg" } }));
  return buf;
}

function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

// English part of an example line: "We taint nodes. (Ta đánh dấu node.)" → "We taint nodes."
function exampleEnglish(text) {
  return String(text || "").split("\n")[0].replace(/\s*\([^()]*\)\s*$/, "").trim();
}

// Stable media file name, e.g. "anki-devops-taint-1a2b3c4d.mp3" (same text+voice → same file).
function ttsFileName(text, { ttsModel, ttsVoice }) {
  let h = 0x811c9dc5; // FNV-1a
  for (const ch of `${ttsModel}|${ttsVoice}|${text}`) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "audio";
  return `anki-devops-${slug}-${h.toString(16).padStart(8, "0")}.mp3`;
}

// Chrome closes an AUDIO_PLAYBACK offscreen document after ~30 s without sound, so whether
// it is open is checked every time (remembering "created once" gave "Receiving end does not exist").
let offscreenCreating = null;
async function ensureOffscreen() {
  if (chrome.runtime.getContexts) {
    const open = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"] });
    if (open.length) return;
  }
  offscreenCreating ||= chrome.offscreen
    .createDocument({
      url: "offscreen.html",
      reasons: ["AUDIO_PLAYBACK"],
      justification: "Phát âm thuật ngữ và câu ví dụ"
    })
    .catch((e) => {
      // Already open (Chrome without getContexts): fine.
      if (!/single offscreen|already/i.test(e.message)) throw e;
    })
    .finally(() => (offscreenCreating = null));
  await offscreenCreating;
}

const NO_RECEIVER = /Receiving end does not exist|Could not establish connection/i;

// Message to the offscreen document, opening it first (and again if Chrome closed it meanwhile).
async function offscreenCall(msg) {
  await ensureOffscreen();
  try {
    return await chrome.runtime.sendMessage(msg);
  } catch (e) {
    // Closed between the check and the message: open it again and retry once.
    if (!NO_RECEIVER.test(e.message)) throw e;
    await ensureOffscreen();
    return chrome.runtime.sendMessage(msg);
  }
}

async function playAudio(buf) {
  const res = await offscreenCall({ type: "offscreen-play", data: toBase64(buf) });
  if (res && !res.ok) throw new Error(`Không phát được âm thanh: ${res.error}`);
}

// → { audible, duration, peak } measured by the offscreen document. If it cannot be asked,
// the clip counts as audible (never block a sound because of the check).
async function audioCheck(buf) {
  try {
    const res = await offscreenCall({ type: "offscreen-check", data: toBase64(buf) });
    return res?.ok && res.audible === false ? res : { audible: true }; // silent only when measured so
  } catch {
    return { audible: true };
  }
}

// An mp3 that can be heard: from the cache or the API (make: false = cache only, null if not there).
// A silent clip (OpenAI sometimes returns one for a single word) is dropped from the cache and
// asked for once more; still silent → error, nothing cached.
async function ttsAudible({ apiKey, model, voice, text }, { make = true } = {}) {
  const opts = { model, voice, text };
  let buf = make ? await ttsAudio({ apiKey, ...opts }) : await ttsCached(opts);
  if (!buf) return null;
  let check = await audioCheck(buf);
  if (check.audible) return buf;
  await ttsForget(opts);
  if (!make || !apiKey) return null; // cache only: nothing to replace it with
  buf = await ttsAudio({ apiKey, ...opts }, { fresh: true });
  check = await audioCheck(buf);
  if (check.audible) return buf;
  await ttsForget(opts);
  throw new Error(
    `OpenAI trả về âm thanh không nghe được cho “${ttsText(text)}” (dài ${check.duration}s, độ to ${check.peak}). ` +
      "Thử đổi giọng trong Options → Giọng đọc."
  );
}
