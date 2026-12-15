// Toolbar popup (0.23.0): open the translation or the word dialog for the selection on the
// page, translate pasted text right here (for text that cannot be selected on a page: PDF
// viewer, chrome:// pages, other apps), and links to Options and the offline queue.
const UI = globalThis.__ankiDialogUI;
const PUI = globalThis.__ankiPassageUI;
const $ = (id) => document.getElementById(id);
const send = (msg) => new Promise((resolve) => chrome.runtime.sendMessage(msg, resolve));
const fmt = (n) => n.toLocaleString("vi-VN");

let context = null; // keys, decks, look (background.js handleDialogContext)
const ready = send({ type: "dialog-context" }).then((res) => {
  context = res?.result || {};
  const ui = context.ui || {};
  const dark = ui.theme === "dark" || (ui.theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.body.classList.toggle("dark", dark);
});

// "📄 Dịch đoạn đang bôi đen" / "➕ Lưu từ đang bôi đen": the dialog opens on the page.
async function openOnPage(mode) {
  $("openErr").textContent = "";
  const res = await send({ type: "popup-open", mode });
  if (res?.ok) window.close();
  else $("openErr").textContent = res?.error || "Không mở được hộp thoại trên trang này.";
}
$("passage").addEventListener("click", () => openOnPage("passage"));
$("word").addEventListener("click", () => openOnPage("word"));

// ---- Pasted text ----
const paste = $("paste");
function updateCount() {
  const n = cleanPassage(paste.value).length;
  $("count").textContent = `${fmt(n)} / ${fmt(PASSAGE_MAX_CHARS)} ký tự`;
  $("count").classList.toggle("over", n > PASSAGE_MAX_CHARS);
}
paste.addEventListener("input", updateCount);
updateCount();

async function translatePasted() {
  const text = cleanPassage(paste.value);
  const problem = passageProblem(text);
  $("pasteErr").textContent = problem ? problem.replaceAll("bôi đen", "dán") : "";
  if (problem) return;
  await ready;
  const result = $("result");
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = PUI.passageMarkup();
  UI.applyUi(host, { ...context.ui, popupWidth: 356 });
  host.style.width = "100%";
  root.querySelector(".box").style.maxHeight = "none";
  result.replaceChildren(host);
  PUI.setupPassage(root, {
    text,
    canExplain: context.canExplain,
    canSpeak: context.canSpeak,
    allowAdd: false, // the word dialog lives on web pages
    deck: context.deck,
    decks: context.decks,
    send,
    maxHeight: { translation: 220, terms: 140 },
    onSaved: (r) => showSaved(root, r),
    onClose: () => result.replaceChildren()
  });
  root.querySelector(".box").focus({ preventScroll: true });
}
$("go").addEventListener("click", translatePasted);
paste.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) translatePasted();
});

function showSaved(root, r) {
  const into = r.deckName ? ` vào ${deckLeaf(r.deckName)}` : "";
  const text = r.queued ? `Anki tắt · đã lưu tạm đoạn văn${into} (${r.pending} thẻ chờ)` : `Đã lưu đoạn văn${into}`;
  const { toast, ico, msg, undoBtn, x } = UI.toastElement({ icon: r.queued ? "⏱" : "✓", cls: r.queued ? "warn" : "ok", text });
  root.querySelector(".box").replaceWith(toast);
  x.addEventListener("click", () => $("result").replaceChildren());
  undoBtn.addEventListener("click", async () => {
    undoBtn.remove();
    msg.textContent = "Đang hoàn tác…";
    const res = await send({ type: "undo", ...(r.queued ? { queueId: r.queueId } : { noteId: r.noteId }) });
    msg.textContent = res?.ok ? "Đã hoàn tác thẻ đoạn văn" : res?.error || "Không hoàn tác được";
    ico.textContent = res?.ok ? "↺" : "!";
  });
  refreshQueue();
}

// ---- Footer ----
$("options").addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
  window.close();
});
async function refreshQueue() {
  const res = await send({ type: "queue-list" });
  const n = res?.ok ? res.result.length : 0;
  $("queue").hidden = !n;
  $("queue").textContent = `⏳ ${n} thẻ chờ`;
}
$("queue").addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("options.html#hang-doi") });
  window.close();
});
refreshQueue();
paste.focus();
