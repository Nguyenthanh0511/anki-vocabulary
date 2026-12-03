// Plays mp3 sent by the service worker, and tells whether an mp3 can actually be heard.
// A new sound stops the previous one.
let current = null;

// Below these an answer from the TTS API is treated as empty: OpenAI sometimes returns a
// near-silent clip for a single word, and a cached clip would then stay silent forever.
const MIN_SECONDS = 0.15;
const MIN_PEAK = 0.01; // -40 dBFS; speech peaks far above

function bytesOf(b64) {
  const s = atob(b64);
  const a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a.buffer;
}

// The check must never hold a sound back: decoding that takes longer than this counts as audible.
const CHECK_TIMEOUT_MS = 1500;

// → { audible, duration, peak }. Undecodable data counts as audible: the player reports that error.
async function measure(b64) {
  try {
    const late = new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), CHECK_TIMEOUT_MS));
    const audio = await Promise.race([new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytesOf(b64)), late]);
    let peak = 0;
    for (let c = 0; c < audio.numberOfChannels; c++) {
      const d = audio.getChannelData(c);
      for (let i = 0; i < d.length; i++) {
        const v = d[i] < 0 ? -d[i] : d[i];
        if (v > peak) peak = v;
      }
    }
    const duration = Math.round(audio.duration * 1000) / 1000;
    peak = Math.round(peak * 10000) / 10000;
    return { audible: audio.duration >= MIN_SECONDS && peak >= MIN_PEAK, duration, peak };
  } catch {
    return { audible: true, duration: null, peak: null };
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === "offscreen-check") {
    measure(msg.data).then((m) => sendResponse({ ok: true, ...m }));
    return true;
  }
  if (msg?.type !== "offscreen-play") return false;
  current?.pause();
  current = new Audio(`data:audio/mpeg;base64,${msg.data}`);
  current.play().then(
    () => sendResponse({ ok: true }),
    (e) => sendResponse({ ok: false, error: e.message || String(e) })
  );
  return true;
});
