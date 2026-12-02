// Category "Giọng đọc": OpenAI TTS settings and a test button that uses the values
// currently in the form, saved or not.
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
