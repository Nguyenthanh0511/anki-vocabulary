// Category "Giọng đọc": OpenAI TTS settings, a test button that uses the values currently
// in the form (saved or not), and the counters kept by lib/tts.js in "ttsStats".
import { $, show, sendBg, collect } from "./core.js";

$("ttsTest").addEventListener("click", async () => {
  const s = collect();
  const btn = $("ttsTest");
  btn.disabled = true;
  show($("ttsTestResult"), "Đang tải…");
  const res = await sendBg({
    type: "speak",
    text: "Kubernetes taint",
    kind: "term",
    override: { apiKey: s.openaiApiKey, model: s.ttsModel, voice: s.ttsVoice }
  });
  btn.disabled = false;
  if (res?.ok) show($("ttsTestResult"), "Đang phát “Kubernetes taint” ✓", "ok");
  else show($("ttsTestResult"), res?.error || "Không đọc được", "err");
});

// Counters: written by the service worker, shown live here. Not a setting, so reset acts at once.
async function showStats() {
  const { ttsStats: st } = await chrome.storage.local.get("ttsStats");
  $("ttsStatsReset").disabled = !st;
  if (!st) {
    $("ttsStats").textContent = "Chưa có lần đọc nào.";
    return;
  }
  const since = new Date(st.since).toLocaleDateString("vi-VN");
  $("ttsStats").textContent =
    `Từ ${since}: gọi API ${st.api} lần (${st.chars.toLocaleString("vi-VN")} ký tự) · lấy từ cache ${st.cache} lần.`;
}
$("ttsStatsReset").addEventListener("click", async () => {
  await chrome.storage.local.remove("ttsStats");
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.ttsStats) showStats();
});
showStats();
