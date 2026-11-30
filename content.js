// Injected on demand. Reads the selection, finds its sentence, and shows a small dialog.
(() => {
  if (window.__ankiDevopsSaverLoaded) return;
  window.__ankiDevopsSaverLoaded = true;

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === "open-dialog") openDialog(msg);
  });

  function getSelectionInfo(fallbackText) {
    const sel = window.getSelection();
    const term = (sel?.toString() || fallbackText || "").trim().replace(/\s+/g, " ");
    let sentence = "";
    if (sel && sel.rangeCount) {
      let node = sel.getRangeAt(0).commonAncestorContainer;
      if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;
      // Climb to a block element so the sentence is not cut at inline tags (<code>, <a>...).
      while (node && node !== document.body && getComputedStyle(node).display.startsWith("inline")) {
        node = node.parentElement;
      }
      const text = (node?.innerText || node?.textContent || "").replace(/\s+/g, " ").trim();
      sentence = findSentence(text, term);
    }
    return { term, sentence };
  }

  function findSentence(text, term) {
    if (!text) return "";
    // Split only where the next sentence starts with a capital/digit, so "e.g. v1.2" stays intact.
    const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z0-9"'(\[])/);
    const lower = term.toLowerCase();
    // If the selection spans a sentence break, fall back to the whole block.
    const hit =
      sentences.find((s) => s.toLowerCase().includes(lower)) ||
      (text.toLowerCase().includes(lower) ? text : "");
    const result = hit.trim();
    return result.length > 400 ? result.slice(0, 400) + "…" : result;
  }

  function send(msg) {
    return new Promise((resolve) => chrome.runtime.sendMessage(msg, resolve));
  }

  function openDialog({ selectionText, autoExplain, canExplain }) {
    document.getElementById("anki-devops-saver-host")?.remove();
    const { term, sentence } = getSelectionInfo(selectionText);
    if (!term) {
      alert("Anki DevOps Saver: hãy bôi đen một thuật ngữ trước.");
      return;
    }

    const host = document.createElement("div");
    host.id = "anki-devops-saver-host";
    host.style.cssText = "all:initial;position:fixed;top:16px;right:16px;z-index:2147483647;";
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>
        .box{font:14px/1.45 system-ui,sans-serif;color:#1f2328;background:#fff;width:360px;max-width:calc(100vw - 32px);
             border:1px solid #d0d7de;border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.18);padding:14px;box-sizing:border-box}
        .term{font-weight:600;font-size:16px;margin:0 0 4px;word-break:break-word}
        .ctx{color:#57606a;font-size:12px;margin:0 0 10px;max-height:72px;overflow:auto}
        label{display:block;font-size:12px;color:#57606a;margin-bottom:4px}
        textarea{width:100%;box-sizing:border-box;min-height:90px;font:inherit;padding:6px 8px;border:1px solid #d0d7de;border-radius:6px;resize:vertical}
        .row{display:flex;gap:8px;margin-top:10px;align-items:center}
        button{font:inherit;padding:6px 12px;border-radius:6px;border:1px solid #d0d7de;background:#f6f8fa;cursor:pointer}
        button.primary{background:#1f6feb;border-color:#1f6feb;color:#fff}
        button:disabled{opacity:.55;cursor:default}
        .spacer{flex:1}
        .status{font-size:12px;margin-top:8px;min-height:16px}
        .err{color:#cf222e}.ok{color:#1a7f37}
        @media (prefers-color-scheme: dark){
          .box{background:#161b22;color:#e6edf3;border-color:#30363d}
          textarea{background:#0d1117;color:#e6edf3;border-color:#30363d}
          button{background:#21262d;color:#e6edf3;border-color:#30363d}
          .ctx,label{color:#8b949e}
        }
      </style>
      <div class="box" role="dialog" aria-label="Lưu vào Anki">
        <p class="term"></p>
        <p class="ctx"></p>
        <label for="note">Nghĩa / ghi chú (có thể bỏ trống)</label>
        <textarea id="note"></textarea>
        <div class="row">
          <button id="explain" title="AI giải thích theo ngữ cảnh">✨ Giải thích</button>
          <span class="spacer"></span>
          <button id="cancel">Huỷ</button>
          <button id="save" class="primary">Lưu</button>
        </div>
        <div class="status"></div>
      </div>`;
    root.querySelector(".term").textContent = term;
    root.querySelector(".ctx").textContent = sentence || "(không tìm thấy câu ngữ cảnh)";
    document.documentElement.appendChild(host);

    const $ = (sel) => root.querySelector(sel);
    const note = $("#note");
    const status = $(".status");
    const setStatus = (text, cls = "") => {
      status.textContent = text;
      status.className = "status " + cls;
    };
    const close = () => host.remove();

    const explainBtn = $("#explain");
    if (!canExplain) {
      explainBtn.disabled = true;
      explainBtn.title = "Nhập API key (Claude hoặc DeepSeek) trong trang Options để bật";
    }

    async function explain() {
      explainBtn.disabled = true;
      setStatus("Đang hỏi AI…");
      const res = await send({ type: "explain", term, sentence });
      explainBtn.disabled = false;
      if (res?.ok) {
        note.value = note.value.trim() ? `${note.value.trim()}\n${res.result}` : res.result;
        // Grow the box to fit the explanation (capped so the dialog stays on screen).
        note.style.height = Math.min(note.scrollHeight + 4, 260) + "px";
        setStatus("");
      } else {
        setStatus(res?.error || "Lỗi không xác định", "err");
      }
    }

    async function save() {
      $("#save").disabled = true;
      setStatus("Đang lưu…");
      const res = await send({
        type: "save",
        term,
        note: note.value,
        sentence,
        url: location.href,
        title: document.title
      });
      if (res?.ok && res.result.queued) {
        setStatus(
          `Anki chưa mở: đã lưu tạm (${res.result.pending} thẻ đang chờ). Thẻ sẽ tự vào Anki khi Anki mở.`,
          "ok"
        );
        setTimeout(close, 2500);
      } else if (res?.ok) {
        setStatus(`Đã lưu vào deck "${res.result.deckName}" ✓`, "ok");
        setTimeout(close, 1200);
      } else {
        $("#save").disabled = false;
        setStatus(res?.error || "Lỗi không xác định", "err");
      }
    }

    explainBtn.addEventListener("click", explain);
    $("#save").addEventListener("click", save);
    $("#cancel").addEventListener("click", close);
    root.addEventListener("keydown", (e) => {
      e.stopPropagation(); // keep page shortcuts from firing while typing
      if (e.key === "Escape") close();
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
    });
    note.focus();
    if (autoExplain) explain();
  }
})();
