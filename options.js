const TEXT_KEYS = [
  "ankiUrl", "deckName", "modelName", "frontField", "backField", "baseTags",
  "anthropicApiKey", "deepseekApiKey"
];
const SELECT_KEYS = ["provider", "claudeModel", "deepseekModel"];
const $ = (id) => document.getElementById(id);

const origin = `chrome-extension://${chrome.runtime.id}`;
$("origin").textContent = origin;
$("snippet").textContent = `"webCorsOriginList": [\n    "http://localhost",\n    "${origin}"\n]`;

async function init() {
  const s = await loadSettings();
  for (const k of TEXT_KEYS) $(k).value = s[k];
  for (const k of SELECT_KEYS) $(k).value = s[k];
  $("autoExplain").checked = s.autoExplain;
  showProvider();
}

function showProvider() {
  const p = $("provider").value;
  $("claudeBox").hidden = p !== "claude";
  $("deepseekBox").hidden = p !== "deepseek";
}
$("provider").addEventListener("change", showProvider);

function collect() {
  const out = {};
  for (const k of TEXT_KEYS) out[k] = $(k).value.trim();
  for (const k of SELECT_KEYS) out[k] = $(k).value;
  out.autoExplain = $("autoExplain").checked;
  return out;
}

function show(el, text, cls) {
  el.textContent = text;
  el.className = cls || "";
}

$("save").addEventListener("click", async () => {
  await chrome.storage.local.set(collect());
  show($("status"), "Đã lưu ✓", "ok");
  setTimeout(() => show($("status"), ""), 2000);
});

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
    const missing = [s.frontField, s.backField].filter((f) => !fields.includes(f));
    if (missing.length) {
      lines.push(`✗ Note type "${s.modelName}" không có trường: ${missing.join(", ")}. Các trường: ${fields.join(", ")}`);
      show(out, lines.join("\n"), "err");
      return;
    }
    lines.push(`Note type "${s.modelName}" với trường ${s.frontField}/${s.backField} ✓`);
    show(out, lines.join("\n"), "ok");
  } catch (e) {
    show(out, e.message, "err");
  }
});

init();
