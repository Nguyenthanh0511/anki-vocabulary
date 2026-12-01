// Look of the save dialog, shared by the real popup (content.js) and the preview on the
// Options page. Injected before content.js on every open, hence the guard.
globalThis.__ankiDialogUI ||= (() => {
  // Font sizes are relative to --fs (Options → "Cỡ chữ"); colors flip with :host(.dark).
  const STYLE = `
    :host{all:initial;--fs:14px;--note-max:220px;--ex-max:120px}
    *{box-sizing:border-box}
    .box,.toast{font:var(--fs)/1.45 system-ui,sans-serif;color:#1f2328;background:#fff;border:1px solid #d0d7de;
      border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.16)}
    .box{padding:10px 12px 12px}
    .box,.toast{cursor:move}
    .dragging{user-select:none;box-shadow:0 10px 32px rgba(0,0,0,.24)}
    .head{display:flex;align-items:center;gap:8px}
    .term{font-weight:600;font-size:1.15em;word-break:break-word;flex:1;min-width:0}
    .chip{font-size:.8em;padding:2px 8px;border-radius:999px;background:#f6f8fa;color:#57606a;white-space:nowrap}
    .chip.ok{background:#dafbe1;color:#116329}.chip.warn{background:#fff8c5;color:#7d4e00}.chip.err{background:#ffebe9;color:#a40e26}
    .x{border:0;background:none;font-size:1.15em;line-height:1;padding:2px 4px;color:#57606a;cursor:pointer;border-radius:4px}
    .x:hover{background:#f3f4f6}
    .ctx{color:#57606a;font-size:.86em;margin:4px 0 8px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .ctx.open{white-space:normal;max-height:7em;overflow:auto;cursor:default}
    .ctx b{color:#1f2328;font-weight:600}
    .field{position:relative}
    textarea{cursor:text;width:100%;min-height:52px;max-height:var(--note-max);font:inherit;font-size:.93em;padding:6px 60px 6px 8px;
      border:1px solid #d0d7de;border-radius:6px;resize:none;display:block;color:inherit;background:transparent}
    textarea:focus{outline:2px solid #1f6feb55;border-color:#1f6feb}
    textarea.ex{min-height:34px;max-height:var(--ex-max);padding-right:8px;margin-top:6px}
    .ai{position:absolute;right:6px;bottom:6px;font:inherit;font-size:.86em;padding:2px 8px;border-radius:6px;
      border:1px solid #d0d7de;background:#f6f8fa;color:#0969da;cursor:pointer}
    .ai:disabled{opacity:.55;cursor:default}
    .foot{display:flex;align-items:center;gap:8px;margin-top:10px}
    .hint{font-size:.8em;color:#8c959f;flex:1}
    .primary{font:inherit;font-size:.93em;padding:6px 14px;border-radius:6px;border:1px solid #1f6feb;background:#1f6feb;color:#fff;cursor:pointer}
    .primary:disabled{opacity:.6;cursor:default}
    .status{font-size:.86em;margin-top:6px}
    .status:empty{display:none}
    .err{color:#cf222e}
    .toast{display:flex;align-items:center;gap:8px;padding:8px 12px;font-size:calc(var(--fs) * .93)}
    .toast .msg{flex:1;min-width:0}
    .toast .undo{font:inherit;font-size:.92em;border:0;background:none;color:#0969da;cursor:pointer;padding:2px 4px}
    .ico.ok{color:#1a7f37}.ico.warn{color:#9a6700}
    :host(.dark) .box,:host(.dark) .toast{background:#161b22;color:#e6edf3;border-color:#30363d}
    :host(.dark) textarea,:host(.dark) .ai{border-color:#30363d}
    :host(.dark) .ai{background:#21262d;color:#58a6ff}
    :host(.dark) .ctx,:host(.dark) .x{color:#8b949e}
    :host(.dark) .ctx b{color:#e6edf3}
    :host(.dark) .x:hover{background:#21262d}
    :host(.dark) .chip{background:#21262d;color:#8b949e}
    :host(.dark) .chip.ok{background:#12261e;color:#3fb950}
    :host(.dark) .chip.warn{background:#2e2410;color:#d29922}
    :host(.dark) .chip.err{background:#3c1618;color:#ff7b72}
    :host(.dark) .toast .undo{color:#58a6ff}`;

  function dialogMarkup() {
    return `
      <style>${STYLE}</style>
      <div class="box" role="dialog" aria-label="Lưu vào Anki">
        <div class="head" title="Kéo để di chuyển">
          <span class="term"></span>
          <span class="chip">Đang kiểm tra Anki…</span>
          <button class="x" aria-label="Đóng" title="Đóng (Esc)">✕</button>
        </div>
        <p class="ctx" title="Bấm để xem cả câu"></p>
        <div class="field">
          <textarea id="note" placeholder="Nghĩa / ghi chú (có thể bỏ trống)"></textarea>
          <button class="ai" title="AI giải thích theo ngữ cảnh và đặt câu ví dụ">✨ AI</button>
        </div>
        <textarea id="example" class="ex" rows="1" placeholder="Ví dụ: câu có dùng từ này (có thể bỏ trống)"></textarea>
        <div class="foot">
          <span class="hint">Ctrl+Enter lưu · Esc đóng</span>
          <button class="primary">Lưu vào Anki</button>
        </div>
        <div class="status"></div>
      </div>`;
  }

  // ui: output of uiSettings() (lib/settings.js), already clamped.
  function applyUi(host, ui) {
    host.style.setProperty("--fs", ui.fontSize + "px");
    host.style.setProperty("--note-max", ui.noteMaxHeight + "px");
    host.style.setProperty("--ex-max", ui.exampleMaxHeight + "px");
    host.style.width = ui.popupWidth + "px";
    const dark =
      ui.theme === "dark" || (ui.theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    host.classList.toggle("dark", dark);
  }

  // Sentence as text nodes with the term in <b> (no innerHTML: page text is untrusted).
  function fillContext(el, sentence, term) {
    el.replaceChildren();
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

  // "✓ Đã lưu … · Hoàn tác · ✕" bar shown after saving.
  function toastElement({ icon, cls, text }) {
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
    return { toast, ico, msg, undoBtn, x };
  }

  return { STYLE, dialogMarkup, applyUi, fillContext, toastElement };
})();
