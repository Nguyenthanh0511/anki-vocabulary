// Category "Hàng đợi": cards saved while Anki was closed. The queue itself lives in the
// service worker (lib/queue.js); this page only lists it and asks for a flush.
import { $, show, sendBg } from "./core.js";

function setCount(n) {
  $("queueCount").textContent = n ? String(n) : "";
}

export async function renderQueue() {
  const res = await sendBg({ type: "queue-list" });
  const list = $("queueList");
  list.replaceChildren();
  const q = res?.ok ? res.result : [];
  setCount(q.length);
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
    // A passage (0.23.0) is shown by its start.
    term.textContent = item.kind === "passage" ? `📄 ${item.term.replace(/\s+/g, " ").slice(0, 70)}${item.term.length > 70 ? "…" : ""}` : item.term;
    const meta = document.createElement("span");
    meta.className = "hint";
    meta.textContent = ` – ${item.deck ? `📚 ${item.deck} · ` : ""}${new Date(item.savedAt).toLocaleString("vi-VN")}`;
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
