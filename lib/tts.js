// Text-to-speech with the OpenAI Speech API (service worker only).
// Audio is kept in Cache Storage keyed by model/voice/text, so each word is paid for once:
// clicking 🔊 and later saving the card reuse the same mp3.
// Playback happens in an offscreen document (offscreen.html): a page's CSP cannot block it.

const TTS_CACHE = "anki-tts-v1";
const TTS_MAX_CHARS = 500;
const TTS_INSTRUCTIONS =
  "Speak clearly in a neutral American English accent at a moderate pace, as for a language learner.";

function ttsCacheKey({ model, voice, text }) {
  return `https://tts.cache/${encodeURIComponent(model)}/${encodeURIComponent(voice)}/${encodeURIComponent(text)}`;
}

// → ArrayBuffer (mp3)
async function ttsAudio({ apiKey, model, voice, text }) {
  text = String(text || "").trim().replace(/\s+/g, " ");
  if (!text) throw new Error("Không có chữ để đọc.");
  if (text.length > TTS_MAX_CHARS) throw new Error(`Đoạn cần đọc dài quá ${TTS_MAX_CHARS} ký tự.`);
  if (!apiKey) throw new Error("Chưa nhập OpenAI API key trong trang Options (danh mục Giọng đọc).");

  const key = ttsCacheKey({ model, voice, text });
  const cache = await caches.open(TTS_CACHE);
  const hit = await cache.match(key);
  if (hit) return hit.arrayBuffer();

  const body = { model, voice, input: text, response_format: "mp3" };
  // Only the gpt-4o-*-tts models take style instructions.
  if (/^gpt-/.test(model)) body.instructions = TTS_INSTRUCTIONS;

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
  await cache.put(key, new Response(buf.slice(0), { headers: { "content-type": "audio/mpeg" } }));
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

let offscreenReady = null;
function ensureOffscreen() {
  offscreenReady ||= chrome.offscreen
    .createDocument({
      url: "offscreen.html",
      reasons: ["AUDIO_PLAYBACK"],
      justification: "Phát âm thuật ngữ và câu ví dụ"
    })
    .catch((e) => {
      // Already open (e.g. the service worker restarted): fine.
      if (!/single offscreen|already/i.test(e.message)) {
        offscreenReady = null;
        throw e;
      }
    });
  return offscreenReady;
}

async function playAudio(buf) {
  await ensureOffscreen();
  const res = await chrome.runtime.sendMessage({ type: "offscreen-play", data: toBase64(buf) });
  if (res && !res.ok) throw new Error(`Không phát được âm thanh: ${res.error}`);
}
