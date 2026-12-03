// Category "Kết nối": CORS origin for AnkiConnect and the connection check.
import { $, show, collect } from "./core.js";

const origin = `chrome-extension://${chrome.runtime.id}`;
$("origin").textContent = origin;
$("snippet").textContent = `"webCorsOriginList": [\n    "http://localhost",\n    "${origin}"\n]`;

// Uses the values on the form (also from "Thẻ Anki"), saved or not.
$("check").addEventListener("click", async () => {
  const s = collect();
  const out = $("checkResult");
  show(out, "Đang kiểm tra…");
  try {
    const version = await ankiInvoke(s.ankiUrl, "version");
    const models = await ankiInvoke(s.ankiUrl, "modelNames");
    const lines = [`AnkiConnect phiên bản ${version} ✓`];
    if (!models.includes(s.modelName)) {
      lines.push(`✗ Không có note type "${s.modelName}". Các note type hiện có:\n  - ${models.join("\n  - ")}`);
      show(out, lines.join("\n"), "err");
      return;
    }
    const fields = await ankiInvoke(s.ankiUrl, "modelFieldNames", { modelName: s.modelName });
    const missing = [s.frontField, s.backField, s.extraField.trim()].filter((f) => f && !fields.includes(f));
    if (missing.length) {
      lines.push(`✗ Note type "${s.modelName}" không có trường: ${missing.join(", ")}. Các trường: ${fields.join(", ")}`);
      show(out, lines.join("\n"), "err");
      return;
    }
    lines.push(`Note type "${s.modelName}" với trường ${s.frontField}/${s.backField} ✓`);
    if (s.extraField.trim()) lines.push(`Ngữ cảnh + ghi chú vào trường ${s.extraField.trim()} ✓`);
    show(out, lines.join("\n"), "ok");
  } catch (e) {
    show(out, e.message, "err");
  }
});
