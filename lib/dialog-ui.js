// Look of the save dialog, shared by the real popup (content.js) and the preview on the
// Options page. Injected before content.js on every open, hence the guard.
globalThis.__ankiDialogUI ||= (() => {
  // Font sizes are relative to --fs (Options → "Cỡ chữ"); colors flip with :host(.dark).
  const STYLE = `
    :host{all:initial;--fs:14px;--note-max:220px;--ex-max:120px}
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    .box,.toast{font:var(--fs)/1.45 system-ui,sans-serif;color:#1f2328;background:#fff;border:1px solid #d0d7de;
      border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.16)}
    .box{padding:10px 12px 12px;max-height:calc(100vh - 16px);overflow:auto}
    .box,.toast{cursor:move}
    .box:focus{outline:none}
    .dragging{user-select:none;box-shadow:0 10px 32px rgba(0,0,0,.24)}
    .head{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}
    .term{font-weight:600;font-size:1.15em;word-break:break-word;flex:0 1 auto;min-width:0}
    .chip{margin-left:auto;font-size:.8em;padding:2px 8px;border-radius:999px;background:#f6f8fa;color:#57606a;white-space:nowrap}
    .chip.ok{background:#dafbe1;color:#116329}.chip.warn{background:#fff8c5;color:#7d4e00}.chip.err{background:#ffebe9;color:#a40e26}
    .x{border:0;background:none;font-size:1.15em;line-height:1;padding:2px 4px;color:#57606a;cursor:pointer;border-radius:4px}
    .x:hover{background:#f3f4f6}
    .ctx{color:#57606a;font-size:.86em;margin:4px 0 8px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .ctx.open{white-space:normal;max-height:7em;overflow:auto;cursor:default}
    .ctx b{color:#1f2328;font-weight:600}
    .spk{border:0;background:none;font-size:1em;line-height:1;padding:2px 4px;border-radius:4px;cursor:pointer}
    .spk:hover{background:#f3f4f6}
    .spk:disabled{opacity:.5;cursor:default}
    .spk.wide{font:inherit;font-size:.86em;margin-top:6px;padding:3px 10px;border:1px solid #d0d7de;border-radius:6px;
      background:#f6f8fa;color:#0969da}
    .ipa{cursor:text;font:inherit;font-size:.86em;color:#57606a;border:0;border-bottom:1px dashed transparent;background:none;
      padding:1px 2px;min-width:0;max-width:100%;flex:0 1 auto}
    .ipa:hover,.ipa:focus{border-bottom-color:#d0d7de;outline:none}
    .tabs{display:flex;gap:2px;border-bottom:1px solid #d0d7de;margin-bottom:8px}
    .tab{font:inherit;font-size:.86em;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;background:none;
      color:#57606a;padding:4px 8px;cursor:pointer;white-space:nowrap}
    .tab:hover{color:#1f2328}
    .tab[aria-selected="true"]{color:#1f2328;border-bottom-color:#1f6feb;font-weight:600}
    .dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:#1f6feb;margin-left:5px;vertical-align:middle;visibility:hidden}
    .tab.has .dot{visibility:visible}
    .lbl{font-size:.78em;color:#57606a;margin:0 0 3px}
    .lbl:not(:first-child){margin-top:8px}
    textarea{cursor:text;width:100%;min-height:52px;max-height:var(--note-max);font:inherit;font-size:.93em;padding:6px 8px;
      border:1px solid #d0d7de;border-radius:6px;resize:none;display:block;color:inherit;background:transparent}
    textarea:focus{outline:2px solid #1f6feb55;border-color:#1f6feb}
    textarea.sm{min-height:34px;max-height:var(--ex-max)}
    textarea + textarea{margin-top:6px}
    .ai{font:inherit;font-size:.93em;padding:6px 10px;border-radius:6px;border:1px solid #d0d7de;background:#f6f8fa;color:#0969da;cursor:pointer}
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
    .toast.notice{align-items:flex-start}.notice .ico{font-weight:700}
    .toast .undo{font:inherit;font-size:.92em;border:0;background:none;color:#0969da;cursor:pointer;padding:2px 4px}
    .mhead{display:flex;justify-content:flex-end;margin:-4px 0 4px}
    .edit{font:inherit;font-size:.78em;border:1px solid #d0d7de;border-radius:6px;background:#f6f8fa;color:#57606a;padding:1px 8px;cursor:pointer}
    .edit:hover{color:#1f2328;border-color:#8c959f}
    .edit[aria-pressed="true"]{background:#1f6feb;border-color:#1f6feb;color:#fff}
    .read{display:flex;flex-direction:column;gap:6px;cursor:auto;user-select:text}
    .sec{display:flex;align-items:center;gap:6px;margin:2px 0 0;font-size:.72em;font-weight:600;text-transform:uppercase;
      letter-spacing:.05em;color:#8c959f}
    .sec .to{margin-left:auto;font-weight:400;text-transform:none;letter-spacing:0;padding:0 7px;border-radius:999px;
      background:#f6f8fa;border:1px solid #eaeef2;white-space:nowrap}
    .sense{display:flex;align-items:center;gap:8px;padding:5px 6px 5px 8px;border-radius:8px;background:#f6f8fa}
    .sense.main{background:#ddf4ff}
    .pill{flex:none;min-width:2.6em;text-align:center;font-size:.72em;font-weight:700;letter-spacing:.02em;padding:1px 7px;
      border-radius:999px;border:1px solid #54aeff;color:#0969da;background:#fff}
    .sense.main .pill{background:#0969da;border-color:#0969da;color:#fff}
    .mean{flex:1;min-width:0;font-size:1.1em;font-weight:650;line-height:1.3;word-break:break-word}
    .sense:not(.main) .mean{font-size:1em;font-weight:550}
    .copy{flex:none;font:inherit;font-size:.9em;line-height:1;border:0;background:none;color:#8c959f;cursor:pointer;
      padding:3px 5px;border-radius:5px;opacity:.55}
    .sense:hover .copy,.copy:focus-visible{opacity:1}
    .copy:hover{background:#0969da1a;color:#0969da}
    .copy.done{opacity:1;color:#1a7f37}
    .context{margin:0;color:#57606a;font-size:.92em;line-height:1.5;white-space:pre-line}
    .callout{display:flex;gap:8px;align-items:flex-start;padding:6px 10px;border-radius:8px;font-size:.88em;line-height:1.45;
      background:#fff8c5;border:1px solid #f2e3a4;color:#3b2f00}
    .callout.security{background:#ffebe9;border-color:#ffcecb;color:#4c0d0d}
    .callout .ci{flex:none;line-height:1.3}
    .empty{margin:2px 0;padding:12px;text-align:center;color:#8c959f;font-size:.88em;border:1px dashed #d0d7de;border-radius:8px;cursor:pointer}
    .empty:hover{border-color:#8c959f}
    .ico.ok{color:#1a7f37}.ico.warn{color:#9a6700}
    :host(.dark) .box,:host(.dark) .toast{background:#161b22;color:#e6edf3;border-color:#30363d}
    :host(.dark) textarea,:host(.dark) .ai{border-color:#30363d}
    :host(.dark) .ai{background:#21262d;color:#58a6ff}
    :host(.dark) .ctx,:host(.dark) .x,:host(.dark) .ipa,:host(.dark) .tab,:host(.dark) .lbl{color:#8b949e}
    :host(.dark) .tabs{border-color:#30363d}
    :host(.dark) .tab:hover,:host(.dark) .tab[aria-selected="true"]{color:#e6edf3}
    :host(.dark) .ipa:hover,:host(.dark) .ipa:focus{border-bottom-color:#30363d}
    :host(.dark) .ctx b{color:#e6edf3}
    :host(.dark) .x:hover,:host(.dark) .spk:hover{background:#21262d}
    :host(.dark) .spk.wide{background:#21262d;border-color:#30363d;color:#58a6ff}
    :host(.dark) .chip{background:#21262d;color:#8b949e}
    :host(.dark) .chip.ok{background:#12261e;color:#3fb950}
    :host(.dark) .chip.warn{background:#2e2410;color:#d29922}
    :host(.dark) .chip.err{background:#3c1618;color:#ff7b72}
    :host(.dark) .toast .undo{color:#58a6ff}
    :host(.dark) .edit{background:#21262d;border-color:#30363d;color:#8b949e}
    :host(.dark) .edit[aria-pressed="true"]{background:#1f6feb;border-color:#1f6feb;color:#fff}
    :host(.dark) .sec .to{background:#21262d;border-color:#30363d}
    :host(.dark) .sense{background:#21262d}
    :host(.dark) .sense.main{background:#0c2d6b}
    :host(.dark) .pill{background:#0d1117;border-color:#1f6feb;color:#58a6ff}
    :host(.dark) .sense.main .pill{background:#1f6feb;color:#fff}
    :host(.dark) .copy:hover{background:#58a6ff22;color:#58a6ff}
    :host(.dark) .context{color:#8b949e}
    :host(.dark) .callout{background:#2e2410;border-color:#4d3a12;color:#e3c47b}
    :host(.dark) .callout.security{background:#3c1618;border-color:#6e2a2a;color:#ffaba8}
    :host(.dark) .empty{border-color:#30363d}`;

  // Tabs of the dialog: [id, label]. Each pane holds the textareas listed in PANES.
  const TABS = [["nghia", "Nghĩa"], ["vidu", "Ví dụ"], ["lienquan", "Đồng / Trái nghĩa"], ["hotu", "Họ từ"]];

  function dialogMarkup() {
    const tabs = TABS.map(
      ([id, label], i) =>
        `<button class="tab" role="tab" data-tab="${id}" aria-selected="${i === 0}">${label}<i class="dot"></i></button>`
    ).join("");
    return `
      <style>${STYLE}</style>
      <div class="box" role="dialog" aria-label="Lưu vào Anki">
        <div class="head" title="Kéo để di chuyển">
          <span class="term"></span>
          <button class="spk" data-say="term" title="Nghe phát âm" aria-label="Nghe phát âm">🔊</button>
          <input id="ipa" class="ipa" placeholder="/IPA/" spellcheck="false" aria-label="Phiên âm IPA">
          <span class="chip">Đang kiểm tra Anki…</span>
          <button class="x" aria-label="Đóng" title="Đóng (Esc)">✕</button>
        </div>
        <p class="ctx" title="Bấm để xem cả câu"></p>
        <div class="tabs" role="tablist">${tabs}</div>
        <div class="pane" data-pane="nghia">
          <div class="mhead"><button class="edit" type="button" aria-pressed="false" title="Sửa nghĩa, ngữ cảnh, ghi chú">✏️ Chỉnh sửa</button></div>
          <div class="read" aria-live="polite"></div>
          <div class="editor" hidden>
            <p class="lbl">Nghĩa cốt lõi · mỗi dòng một loại từ, dòng đầu là nghĩa đúng ngữ cảnh</p>
            <textarea id="pos" class="sm" rows="1" placeholder="vd: N: vết đánh dấu (cụm từ chỉ một dòng, vd: NP: không đủ tiền)"></textarea>
            <p class="lbl">Ngữ cảnh · giải thích ngắn</p>
            <textarea id="note" class="sm" rows="1" placeholder="Một hai câu giải thích theo câu đang đọc (có thể bỏ trống)"></textarea>
            <p class="lbl">Ghi chú chuyên ngành / bảo mật</p>
            <textarea id="technote" class="sm" rows="1" placeholder="vd: Kubernetes: dùng để dành node riêng cho workload GPU"></textarea>
          </div>
        </div>
        <div class="pane" data-pane="vidu" hidden>
          <textarea id="example" class="sm" rows="1" placeholder="Câu ví dụ có dùng từ này (có thể bỏ trống)"></textarea>
          <button class="spk wide" data-say="example" title="Đọc phần tiếng Anh của câu ví dụ">🔊 Nghe câu ví dụ</button>
          <p class="lbl">Hay đi với</p>
          <textarea id="colloc" class="sm" rows="1" placeholder="Mỗi dòng một cụm hay dùng, vd: due to insufficient funds (AI điền cho cụm từ)"></textarea>
        </div>
        <div class="pane" data-pane="lienquan" hidden>
          <p class="lbl">≈ Đồng nghĩa</p>
          <textarea id="synonyms" class="sm" rows="1" placeholder="Mỗi dòng một từ, vd: mark /mɑːrk/ – đánh dấu"></textarea>
          <p class="lbl">≠ Trái nghĩa</p>
          <textarea id="antonyms" class="sm" rows="1" placeholder="Mỗi dòng một từ (có thể bỏ trống)"></textarea>
        </div>
        <div class="pane" data-pane="hotu" hidden>
          <p class="lbl">Từ cùng gốc</p>
          <textarea id="family" class="sm" rows="1" placeholder="Mỗi dòng một từ, vd: tainted /ˈteɪntɪd/ (Adj) – bị đánh dấu"></textarea>
        </div>
        <div class="foot">
          <span class="hint">Ctrl+Enter lưu · Esc đóng</span>
          <button class="ai" title="AI điền từ loại, nghĩa, ví dụ, đồng/trái nghĩa, họ từ theo ngữ cảnh">✨ AI</button>
          <button class="primary">Lưu vào Anki</button>
        </div>
        <div class="status"></div>
      </div>`;
  }

  // Tab switching inside a dialog root (shadow root). onShow(paneEl) runs after a switch,
  // e.g. to re-measure textareas that were hidden. refreshDots() marks tabs that hold text.
  function setupTabs(root, onShow) {
    const tabs = [...root.querySelectorAll(".tab")];
    const panes = [...root.querySelectorAll(".pane")];
    const select = (id) => {
      for (const t of tabs) t.setAttribute("aria-selected", String(t.dataset.tab === id));
      for (const p of panes) p.hidden = p.dataset.pane !== id;
      const pane = panes.find((p) => p.dataset.pane === id);
      onShow?.(pane);
    };
    const refreshDots = () => {
      for (const t of tabs) {
        const pane = panes.find((p) => p.dataset.pane === t.dataset.tab);
        t.classList.toggle("has", [...pane.querySelectorAll("textarea")].some((x) => x.value.trim()));
      }
    };
    for (const t of tabs) t.addEventListener("click", () => select(t.dataset.tab));
    root.addEventListener("input", refreshDots);
    return { select, refreshDots };
  }

  // ---- Tab "Nghĩa": a clean read view of #pos / #note / #technote, edited on demand ----
  const POS_NAMES = {
    N: "Danh từ", V: "Động từ", Adj: "Tính từ", Adv: "Trạng từ", Prep: "Giới từ", Pron: "Đại từ", Conj: "Liên từ",
    Det: "Từ hạn định", Interj: "Thán từ", Abbr: "Từ viết tắt", NP: "Cụm danh từ", VP: "Cụm động từ",
    PhrV: "Cụm động từ (phrasal verb)", AdjP: "Cụm tính từ", AdvP: "Cụm trạng từ", PrepP: "Cụm giới từ", Idiom: "Thành ngữ"
  };
  // A note about security gets 🛡️ and a red box, anything else 💡 (same rule on the card back).
  const SECURITY_NOTE = /secur|bảo mật|an ninh|\bauth(?:n|z|entic\w*|ori[sz]\w*)?\b|\brbac\b|\btls\b|\bssl\b|crypt|mã hoá|mã hóa|\biam\b|permission|phân quyền|\bcert(?:s|ificates?)?\b|chứng chỉ|vulnerab|lỗ hổng|\bcve\b|firewall|secret|\btokens?\b|xâm nhập|tấn công/i;

  // "N: vết đánh dấu" → { type: "N", meaning: "vết đánh dấu" }; a line without a label has type "".
  function parseSenses(text) {
    return String(text || "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const m = l.match(/^([A-Za-z]{1,6})\s*:\s*(.*)$/);
        return m ? { type: m[1], meaning: m[2].trim() } : { type: "", meaning: l };
      });
  }

  // "Kubernetes: dùng để …" → { domain: "Kubernetes", text: "dùng để …" }
  function splitDomain(line) {
    const m = String(line).match(/^([^:]{2,30}):\s*(.+)$/);
    return m ? { domain: m[1].trim(), text: m[2].trim() } : { domain: "", text: String(line).trim() };
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // Rebuild the read view (textContent only: AI text is untrusted).
  // fields: Anki field names shown as "→ Back" / "→ Extra" so the user sees where each part goes.
  function renderMeaning(root, fields) {
    const read = root.querySelector(".read");
    const val = (id) => root.querySelector("#" + id).value.trim();
    const senses = parseSenses(val("pos"));
    const context = val("note");
    const notes = val("technote").split("\n").map((l) => l.trim()).filter(Boolean);
    read.replaceChildren();
    if (!senses.length && !context && !notes.length) {
      const hasAi = !!root.querySelector(".ai");
      read.append(el("p", "empty", hasAi ? "Chưa có nghĩa. Bấm ✨ AI để điền, hoặc bấm vào đây để tự nhập." : "Chưa có nghĩa. Bấm vào đây để tự nhập."));
      return;
    }
    const head = (title, field) => {
      const h = el("p", "sec", title);
      const to = el("span", "to", `→ ${field}`);
      to.title = `Khi lưu, phần này vào trường "${field}" của thẻ Anki`;
      h.append(to);
      return h;
    };
    if (senses.length) {
      read.append(head("Nghĩa cốt lõi", fields.back));
      senses.forEach(({ type, meaning }, i) => {
        const row = el("div", i === 0 ? "sense main" : "sense");
        const pill = el("span", "pill", type || "•");
        pill.title = (POS_NAMES[type] || type || "Nghĩa") + (i === 0 ? " · nghĩa đúng ngữ cảnh" : "");
        const copy = el("button", "copy", "⧉");
        copy.type = "button";
        copy.title = "Copy nghĩa này";
        copy.setAttribute("aria-label", `Copy: ${meaning}`);
        copy.dataset.copy = meaning;
        row.append(pill, el("span", "mean", meaning || "—"), copy);
        read.append(row);
      });
    }
    if (context || notes.length) {
      read.append(head("Ngữ cảnh & ghi chú", fields.extra || fields.back));
      if (context) read.append(el("p", "context", context));
      for (const line of notes) {
        const { domain, text } = splitDomain(line);
        const security = SECURITY_NOTE.test(line);
        const box = el("div", security ? "callout security" : "callout");
        const body = el("div");
        if (domain) body.append(el("b", null, domain + ": "));
        body.append(text);
        box.append(el("span", "ci", security ? "🛡️" : "💡"), body);
        read.append(box);
      }
    }
  }

  async function copyText(text, root) {
    try {
      // Some pages leave the promise pending (permission policy): give up after a moment.
      const late = new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 800));
      await Promise.race([navigator.clipboard.writeText(text), late]);
      return true;
    } catch {
      // Page without clipboard access (http, iframe policy): copy from a hidden textarea.
      const t = document.createElement("textarea");
      t.value = text;
      t.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      root.append(t);
      t.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch {}
      t.remove();
      return ok;
    }
  }

  // Wires "✏️ Chỉnh sửa" / "✓ Xong", the copy buttons and the empty hint of the Nghĩa tab.
  // fields: { back, extra } Anki field names. onToggle(editing) runs after each switch.
  // → { render, setEditing, editing }
  function setupMeaning(root, { fields = { back: "Back", extra: "" }, onToggle } = {}) {
    const pane = root.querySelector('[data-pane="nghia"]');
    const read = pane.querySelector(".read");
    const editor = pane.querySelector(".editor");
    const btn = pane.querySelector(".edit");
    for (const t of root.querySelectorAll("textarea, input")) t.spellcheck = false; // no red underline
    const render = () => renderMeaning(root, fields);
    const setEditing = (on) => {
      editor.hidden = !on;
      read.hidden = on;
      btn.textContent = on ? "✓ Xong" : "✏️ Chỉnh sửa";
      btn.setAttribute("aria-pressed", String(on));
      if (!on) render();
      onToggle?.(on);
      if (on) editor.querySelector("textarea").focus({ preventScroll: true });
    };
    btn.addEventListener("click", () => setEditing(editor.hidden));
    read.addEventListener("click", async (e) => {
      if (e.target.closest(".empty")) return setEditing(true);
      const c = e.target.closest(".copy");
      if (!c) return;
      const ok = await copyText(c.dataset.copy, root);
      c.textContent = ok ? "✓" : "!";
      c.title = ok ? "Đã copy" : "Không copy được";
      c.classList.toggle("done", ok);
      setTimeout(() => {
        c.textContent = "⧉";
        c.title = "Copy nghĩa này";
        c.classList.remove("done");
      }, 1200);
    });
    render();
    return { render, setEditing, editing: () => !editor.hidden };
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

  return { STYLE, TABS, dialogMarkup, setupTabs, setupMeaning, parseSenses, splitDomain, SECURITY_NOTE, applyUi, fillContext, toastElement };
})();
