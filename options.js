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

// ---- Offline queue (state lives in the service worker, see lib/queue.js) ----
function sendBg(msg) {
  return new Promise((resolve) => chrome.runtime.sendMessage(msg, resolve));
}

async function renderQueue() {
  const res = await sendBg({ type: "queue-list" });
  const list = $("queueList");
  list.replaceChildren();
  const q = res?.ok ? res.result : [];
  $("flush").disabled = !q.length;
  if (!q.length) {
    const li = document.createElement("li");
    li.className = "hint";
    li.textContent = "Không có thẻ nào đang chờ.";
    list.append(li);
    return;
  }
  for (const item of q) {
    const li = document.createElement("li");
    const term = document.createElement("b");
    term.textContent = item.term;
    const meta = document.createElement("span");
    meta.className = "hint";
    meta.textContent = ` – ${new Date(item.savedAt).toLocaleString("vi-VN")}`;
    const del = document.createElement("button");
    del.textContent = "Xoá";
    del.addEventListener("click", async () => {
      await sendBg({ type: "queue-remove", id: item.id });
      renderQueue();
    });
    li.append(term, meta, del);
    if (item.lastError) {
      const err = document.createElement("div");
      err.className = "err";
      err.textContent = item.lastError;
      li.append(err);
    }
    list.append(li);
  }
}

$("flush").addEventListener("click", async () => {
  const out = $("flushResult");
  show(out, "Đang đồng bộ…");
  const res = await sendBg({ type: "queue-flush" });
  if (!res?.ok) return show(out, res?.error || "Lỗi không xác định", "err");
  const r = res.result;
  const parts = [];
  if (r.added) parts.push(`Đã thêm ${r.added} thẻ vào Anki ✓`);
  if (r.duplicates) parts.push(`${r.duplicates} thẻ đã có sẵn trong deck nên bỏ qua`);
  if (r.unreachable) parts.push("Không kết nối được AnkiConnect. Hãy mở Anki rồi thử lại.");
  if (r.failed) parts.push(`${r.failed} thẻ lỗi, xem chi tiết trong danh sách`);
  show(out, parts.join("\n") || "Không có thẻ nào đang chờ.", r.unreachable || r.failed ? "err" : "ok");
  renderQueue();
});

// Refresh when the service worker changes the queue (e.g. a timed retry).
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.pendingNotes) renderQueue();
});

init();
renderQueue();
