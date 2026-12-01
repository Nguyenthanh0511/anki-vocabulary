// Injected on demand. Reads the selection, finds its sentence, and shows a compact dialog
// next to the selected text. After saving it shrinks into a toast with "Hoàn tác".
(() => {
  if (window.__ankiDevopsSaverLoaded) return;
  window.__ankiDevopsSaverLoaded = true;

  const WIDTH = 340;
  const GAP = 8;

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === "open-dialog") openDialog(msg);
  });

  function getSelectionInfo(fallbackText) {
    const sel = window.getSelection();
    const term = (sel?.toString() || fallbackText || "").trim().replace(/\s+/g, " ");
    let sentence = "";
    let rect = null;
    if (sel && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      const r = range.getBoundingClientRect();
      if (r.width || r.height) rect = r;
      let node = range.commonAncestorContainer;
      if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;
      // Climb to a block element so the sentence is not cut at inline tags (<code>, <a>...).
      while (node && node !== document.body && getComputedStyle(node).display.startsWith("inline")) {
        node = node.parentElement;
      }
      const text = (node?.innerText || node?.textContent || "").replace(/\s+/g, " ").trim();
      sentence = findSentence(text, term);
    }
    return { term, sentence, rect };
  }

  function findSentence(text, term) {
    if (!text) return "";
    // Split only where the next sentence starts with a capital/digit, so "e.g. v1.2" stays intact.
    const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z0-9"'(\[])/);
    const lower = term.toLowerCase();
    // Prefer a whole-word match ("taint", not "Taints"); if the selection spans a
    // sentence break, fall back to the whole block.
    const word = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    const hit =
      sentences.find((s) => word.test(s)) ||
      sentences.find((s) => s.toLowerCase().includes(lower)) ||
      (text.toLowerCase().includes(lower) ? text : "");
    const result = hit.trim();
    return result.length > 400 ? result.slice(0, 400) + "…" : result;
  }

  function send(msg) {
    return new Promise((resolve) => chrome.runtime.sendMessage(msg, resolve));
  }

  // Sentence as text nodes with the term in <b> (no innerHTML: page text is untrusted).
  function fillContext(el, sentence, term) {
    if (!sentence) {
      el.textContent = "(không tìm thấy câu ngữ cảnh)";
      return;
    }
    const esc = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    for (const part of sentence.split(new RegExp(`(${esc})`, "gi"))) {
      if (!part) continue;
      if (part.toLowerCase() === term.toLowerCase()) {
        const b = document.createElement("b");
        b.textContent = part;
        el.append(b);
      } else {
        el.append(part);
      }
    }
  }

  // Below the selection if it fits, otherwise above (anchored by its bottom so the box grows upward).
  function place(host, box, rect) {
    const w = Math.min(WIDTH, innerWidth - 2 * GAP);
    host.style.width = w + "px";
    if (!rect) {
      Object.assign(host.style, { top: "16px", right: "16px", left: "auto", bottom: "auto" });
      return;
    }
    const left = Math.max(GAP, Math.min(rect.left, innerWidth - w - GAP));
    const h = box.offsetHeight;
    const below = rect.bottom + GAP;
    if (below + h <= innerHeight - GAP || rect.top < h + 2 * GAP) {
      Object.assign(host.style, { left: left + "px", top: Math.min(below, innerHeight - h - GAP) + "px", bottom: "auto" });
    } else {
      Object.assign(host.style, { left: left + "px", bottom: innerHeight - rect.top + GAP + "px", top: "auto" });
    }
  }

  const STYLE = `
    :host{all:initial}
    *{box-sizing:border-box}
    .box,.toast{font:14px/1.45 system-ui,sans-serif;color:#1f2328;background:#fff;border:1px solid #d0d7de;
      border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.16)}
    .box{padding:10px 12px 12px}
    .head{display:flex;align-items:center;gap:8px}
    .term{font-weight:600;font-size:16px;word-break:break-word;flex:1;min-width:0}
    .chip{font-size:11px;padding:2px 8px;border-radius:999px;background:#f6f8fa;color:#57606a;white-space:nowrap}
    .chip.ok{background:#dafbe1;color:#116329}.chip.warn{background:#fff8c5;color:#7d4e00}.chip.err{background:#ffebe9;color:#a40e26}
    .x{border:0;background:none;font-size:16px;line-height:1;padding:2px 4px;color:#57606a;cursor:pointer;border-radius:4px}
    .x:hover{background:#f3f4f6}
    .ctx{color:#57606a;font-size:12px;margin:4px 0 8px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .ctx.open{white-space:normal;max-height:96px;overflow:auto;cursor:default}
    .ctx b{color:#1f2328;font-weight:600}
    .field{position:relative}
    textarea{width:100%;min-height:52px;max-height:220px;font:inherit;font-size:13px;padding:6px 60px 6px 8px;
      border:1px solid #d0d7de;border-radius:6px;resize:none;display:block;color:inherit;background:transparent}
    textarea:focus{outline:2px solid #1f6feb55;border-color:#1f6feb}
    .ai{position:absolute;right:6px;bottom:6px;font:inherit;font-size:12px;padding:2px 8px;border-radius:6px;
      border:1px solid #d0d7de;background:#f6f8fa;color:#0969da;cursor:pointer}
    .ai:disabled{opacity:.55;cursor:default}
    .foot{display:flex;align-items:center;gap:8px;margin-top:10px}
    .hint{font-size:11px;color:#8c959f;flex:1}
    .primary{font:inherit;font-size:13px;padding:6px 14px;border-radius:6px;border:1px solid #1f6feb;background:#1f6feb;color:#fff;cursor:pointer}
    .primary:disabled{opacity:.6;cursor:default}
    .status{font-size:12px;margin-top:6px}
    .status:empty{display:none}
    .err{color:#cf222e}
    .toast{display:flex;align-items:center;gap:8px;padding:8px 12px;font-size:13px}
    .toast .msg{flex:1;min-width:0}
    .toast .undo{font:inherit;font-size:12px;border:0;background:none;color:#0969da;cursor:pointer;padding:2px 4px}
    .ico.ok{color:#1a7f37}.ico.warn{color:#9a6700}
    @media (prefers-color-scheme: dark){
      .box,.toast{background:#161b22;color:#e6edf3;border-color:#30363d}
      textarea,.ai{border-color:#30363d}
      .ai{background:#21262d;color:#58a6ff}
      .ctx,.x{color:#8b949e}.ctx b{color:#e6edf3}.x:hover{background:#21262d}
      .chip{background:#21262d;color:#8b949e}
      .chip.ok{background:#12261e;color:#3fb950}.chip.warn{background:#2e2410;color:#d29922}.chip.err{background:#3c1618;color:#ff7b72}
      .toast .undo{color:#58a6ff}
    }`;

  function openDialog({ selectionText, autoExplain, canExplain }) {
    document.getElementById("anki-devops-saver-host")?.remove();
    const { term, sentence, rect } = getSelectionInfo(selectionText);
    if (!term) {
      alert("Anki DevOps Saver: hãy bôi đen một thuật ngữ trước.");
      return;
    }

    const host = document.createElement("div");
    host.id = "anki-devops-saver-host";
    host.style.cssText = "all:initial;position:fixed;z-index:2147483647;top:-9999px;left:0;";
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${STYLE}</style>
      <div class="box" role="dialog" aria-label="Lưu vào Anki">
        <div class="head">
          <span class="term"></span>
          <span class="chip">Đang kiểm tra Anki…</span>
          <button class="x" aria-label="Đóng" title="Đóng (Esc)">✕</button>
        </div>
        <p class="ctx" title="Bấm để xem cả câu"></p>
        <div class="field">
          <textarea id="note" placeholder="Nghĩa / ghi chú (có thể bỏ trống)"></textarea>
          <button class="ai" title="AI giải thích theo ngữ cảnh">✨ AI</button>
        </div>
        <div class="foot">
          <span class="hint">Ctrl+Enter lưu · Esc đóng</span>
          <button class="primary">Lưu vào Anki</button>
        </div>
        <div class="status"></div>
      </div>`;
    document.documentElement.appendChild(host);

    const $ = (sel) => root.querySelector(sel);
    const box = $(".box");
    const note = $("#note");
    const status = $(".status");
    const chip = $(".chip");
    const explainBtn = $(".ai");
    const saveBtn = $(".primary");
    const ctx = $(".ctx");

    $(".term").textContent = term;
    fillContext(ctx, sentence, term);
    ctx.addEventListener("click", () => ctx.classList.add("open"));
    if (!canExplain) explainBtn.remove(); // no API key: keep the box clean

    place(host, box, rect);

    let closed = false;
    const close = () => {
      closed = true;
      host.remove();
    };
    const setStatus = (text) => {
      status.textContent = text;
      status.className = "status err";
    };
    const grow = () => {
      note.style.height = "auto";
      note.style.height = Math.min(note.scrollHeight + 2, 220) + "px";
    };
    note.addEventListener("input", grow);

    send({ type: "anki-status" }).then((res) => {
      const st = res?.result;
      if (!st) return;
      const waiting = st.pending ? ` · ${st.pending} chờ` : "";
      if (st.ready) {
        chip.textContent = "Anki sẵn sàng" + waiting;
        chip.className = "chip ok";
      } else if (st.offline) {
        chip.textContent = "Anki tắt · sẽ lưu tạm" + waiting;
        chip.className = "chip warn";
        chip.title = "Thẻ được giữ trên máy và tự vào Anki khi Anki mở.";
      } else {
        chip.textContent = "Lỗi AnkiConnect";
        chip.className = "chip err";
        chip.title = st.error || "";
      }
    });

    async function explain() {
      explainBtn.disabled = true;
      explainBtn.textContent = "…";
      setStatus("");
      const res = await send({ type: "explain", term, sentence });
      explainBtn.disabled = false;
      explainBtn.textContent = "✨ AI";
      if (res?.ok) {
        note.value = note.value.trim() ? `${note.value.trim()}\n${res.result}` : res.result;
        grow();
      } else {
        setStatus(res?.error || "Lỗi không xác định");
      }
    }

    async function save() {
      if (saveBtn.disabled) return;
      saveBtn.disabled = true;
      saveBtn.textContent = "Đang lưu…";
      setStatus("");
      const res = await send({
        type: "save",
        term,
        note: note.value,
        sentence,
        url: location.href,
        title: document.title
      });
      if (!res?.ok) {
        saveBtn.disabled = false;
        saveBtn.textContent = "Lưu vào Anki";
        setStatus(res?.error || "Lỗi không xác định");
        return;
      }
      const r = res.result;
      showToast(
        r.queued
          ? { icon: "⏱", cls: "warn", text: `Anki tắt · đã lưu tạm “${term}” (${r.pending} thẻ chờ)`, undo: { queueId: r.queueId } }
          : { icon: "✓", cls: "ok", text: `Đã lưu “${term}”`, undo: { noteId: r.noteId } }
      );
    }

    function showToast({ icon, cls, text, undo }) {
      const toast = document.createElement("div");
      toast.className = "toast";
      toast.setAttribute("role", "status");
      const ico = document.createElement("span");
      ico.className = `ico ${cls}`;
      ico.textContent = icon;
      const msg = document.createElement("span");
      msg.className = "msg";
      msg.textContent = text;
      const undoBtn = document.createElement("button");
      undoBtn.className = "undo";
      undoBtn.textContent = "Hoàn tác";
      const x = document.createElement("button");
      x.className = "x";
      x.setAttribute("aria-label", "Đóng");
      x.textContent = "✕";
      toast.append(ico, msg, undoBtn, x);
      box.replaceWith(toast);
      place(host, toast, rect);

      // Auto-close after 4 s; hovering keeps it open.
      let timer = setTimeout(close, 4000);
      toast.addEventListener("mouseenter", () => clearTimeout(timer));
      toast.addEventListener("mouseleave", () => (timer = setTimeout(close, 2000)));
      x.addEventListener("click", close);
      undoBtn.addEventListener("click", async () => {
        clearTimeout(timer);
        undoBtn.remove();
        msg.textContent = "Đang hoàn tác…";
        const res = await send({ type: "undo", ...undo });
        msg.textContent = res?.ok ? `Đã hoàn tác “${term}”` : res?.error || "Không hoàn tác được";
        ico.textContent = res?.ok ? "↺" : "!";
        timer = setTimeout(close, res?.ok ? 1500 : 4000);
      });
    }

    explainBtn.addEventListener("click", explain);
    saveBtn.addEventListener("click", save);
    $(".x").addEventListener("click", close);
    root.addEventListener("keydown", (e) => {
      e.stopPropagation(); // keep page shortcuts from firing while typing
      if (e.key === "Escape") close();
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
    });
    note.focus({ preventScroll: true });
    if (autoExplain && canExplain && !closed) explain();
  }
})();
