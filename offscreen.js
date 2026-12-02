// Plays mp3 sent by the service worker. A new sound stops the previous one.
let current = null;

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== "offscreen-play") return false;
  current?.pause();
  current = new Audio(`data:audio/mpeg;base64,${msg.data}`);
  current.play().then(
    () => sendResponse({ ok: true }),
    (e) => sendResponse({ ok: false, error: e.message || String(e) })
  );
  return true;
});
