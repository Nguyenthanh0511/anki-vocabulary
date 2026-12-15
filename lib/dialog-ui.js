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
    .deck{position:relative;flex:1;min-width:0}
    .deckbtn{font:inherit;font-size:.9em;max-width:100%;display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border-radius:6px;
      border:1px solid #d0d7de;background:transparent;color:inherit;cursor:pointer;white-space:nowrap}
    .deckbtn .nm{overflow:hidden;text-overflow:ellipsis}
    .deckbtn .car{opacity:.6;font-size:.8em}
    .deckbtn:hover,.deckbtn[aria-expanded="true"]{border-color:#1f6feb}
    .menu{position:absolute;left:0;bottom:calc(100% + 6px);min-width:220px;max-width:min(320px,90vw);max-height:260px;overflow:auto;
      background:#fff;border:1px solid #d0d7de;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.18);padding:4px;z-index:5}
    .menu .lbl{font-size:.75em;text-transform:uppercase;letter-spacing:.04em;opacity:.6;padding:5px 8px 3px}
    .menu .it{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:6px;padding:5px 8px;border-radius:5px;
      font-size:.92em;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .menu .it:hover,.menu .it:focus{background:#ddf4ff}
    .menu .it .ck{flex:none;width:14px;color:#1f6feb;font-weight:700}
    .menu .it .nm{overflow:hidden;text-overflow:ellipsis}
    .menu hr{border:0;border-top:1px solid #d0d7de;margin:4px 0}
    .menu .new{color:#0969da;position:sticky;bottom:-4px;background:#fff;border-top:1px solid #d0d7de;border-radius:0 0 5px 5px}
    .newdeck{flex:1;display:flex;gap:4px;min-width:0}
    .newdeck input{font:inherit;font-size:.9em;flex:1;min-width:0;padding:5px 8px;border-radius:6px;border:1px solid #1f6feb;
      outline:2px solid #1f6feb33;background:transparent;color:inherit}
    .newdeck input.bad{border-color:#cf222e;outline-color:#cf222e33}
    .newdeck button{font:inherit;font-size:.85em;padding:4px 8px;border-radius:6px;border:1px solid #d0d7de;background:#f6f8fa;cursor:pointer;color:inherit}
    .newdeck button.ok{color:#1a7f37}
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
    .tools{display:flex;gap:2px;flex:none;align-items:center}
    .spk.sm{font-size:.82em;padding:2px 4px;opacity:.7}
    .spk.sm:hover{opacity:1}
    .ex-card{padding:8px 8px 8px 10px;border-radius:8px;background:#f6f8fa;border-left:3px solid #1f6feb}
    .ex-top{display:flex;gap:6px;align-items:flex-start}
    .ex-en{flex:1;min-width:0;margin:0;font-size:1.05em;line-height:1.45}
    .ex-en mark{background:#fff8c5;color:inherit;font-weight:650;padding:0 2px;border-radius:3px}
    .ex-vi{margin:4px 0 0;color:#57606a;font-style:italic;font-size:.92em;line-height:1.4}
    .chips{display:flex;flex-wrap:wrap;gap:6px}
    .chip-c{font:inherit;font-size:.88em;padding:3px 10px;border-radius:999px;border:1px solid #d0d7de;background:#fff;
      color:inherit;cursor:copy;text-align:left}
    .chip-c:hover{border-color:#1f6feb}
    .chip-c b{color:#0969da}
    .chip-c.copied{border-color:#1a7f37;background:#dafbe1}
    .wgroup{display:flex;flex-direction:column;gap:1px;padding-left:8px;border-left:3px solid #d0d7de}
    .wgroup.syn{border-left-color:#2da44e}
    .wgroup.ant{border-left-color:#cf222e}
    .wrow{display:flex;align-items:center;gap:8px;padding:4px 4px 4px 2px;border-radius:6px}
    .wrow:hover{background:#f6f8fa}
    .wmain{flex:1;min-width:0;line-height:1.35}
    .w{font:inherit;font-weight:650;border:0;background:none;color:inherit;padding:0;cursor:copy;text-align:left}
    .w:hover{color:#0969da}
    .w .root{text-decoration:underline;text-decoration-color:#54aeff;text-decoration-thickness:2px;text-underline-offset:3px}
    .w.copied::after{content:" ✓ đã copy";font-size:.75em;font-weight:500;color:#1a7f37}
    .w.copyfail::after{content:" ✗ không copy được";font-size:.75em;font-weight:500;color:#cf222e}
    .chip-c.copyfail{border-color:#cf222e}
    .wipa{margin-left:6px;color:#8c959f;font-size:.88em}
    .wmean{display:block;color:#57606a;font-size:.9em}
    .none{margin:0;padding:2px 0;color:#8c959f;font-size:.88em;font-style:italic}
    .wrow .pill{width:3.4em;min-width:0;padding:1px 0}
    .pill.p-V{border-color:#4ac26b;color:#1a7f37}
    .pill.p-Adj{border-color:#c297ff;color:#8250df}
    .pill.p-Adv{border-color:#fb8f44;color:#bc4c00}
    .ico.ok{color:#1a7f37}.ico.warn{color:#9a6700}
    :host(.dark) .box,:host(.dark) .toast{background:#161b22;color:#e6edf3;border-color:#30363d}
    :host(.dark) textarea,:host(.dark) .ai{border-color:#30363d}
    :host(.dark) .ai{background:#21262d;color:#58a6ff}
    :host(.dark) .deckbtn,:host(.dark) .newdeck button{border-color:#30363d}
    :host(.dark) .newdeck button{background:#21262d}
    :host(.dark) .menu{background:#161b22;border-color:#30363d;box-shadow:0 8px 24px rgba(0,0,0,.5)}
    :host(.dark) .menu .it:hover,:host(.dark) .menu .it:focus{background:#1f2937}
    :host(.dark) .menu hr{border-color:#30363d}
    :host(.dark) .menu .new{background:#161b22;border-color:#30363d}
    :host(.dark) .menu .new,:host(.dark) .menu .it .ck{color:#58a6ff}
    :host(.dark) .ctx,:host(.dark) .x,:host(.dark) .ipa,:host(.dark) .tab,:host(.dark) .lbl{color:#8b949e}
    :host(.dark) .tabs{border-color:#30363d}
    :host(.dark) .tab:hover,:host(.dark) .tab[aria-selected="true"]{color:#e6edf3}
    :host(.dark) .ipa:hover,:host(.dark) .ipa:focus{border-bottom-color:#30363d}
    :host(.dark) .ctx b{color:#e6edf3}
    :host(.dark) .x:hover,:host(.dark) .spk:hover{background:#21262d}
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
    :host(.dark) .empty{border-color:#30363d}
    :host(.dark) .ex-card{background:#21262d}
    :host(.dark) .ex-en mark{background:#4d3a12}
    :host(.dark) .ex-vi,:host(.dark) .wmean{color:#8b949e}
    :host(.dark) .chip-c{background:#0d1117;border-color:#30363d}
    :host(.dark) .chip-c b{color:#58a6ff}
    :host(.dark) .chip-c.copied{background:#12261e;border-color:#3fb950}
    :host(.dark) .wgroup{border-left-color:#30363d}
    :host(.dark) .wgroup.syn{border-left-color:#3fb950}
    :host(.dark) .wgroup.ant{border-left-color:#f85149}
    :host(.dark) .wrow:hover{background:#21262d}
    :host(.dark) .w:hover{color:#58a6ff}
    :host(.dark) .w.copied::after{color:#3fb950}
    :host(.dark) .pill.p-V{border-color:#2ea043;color:#3fb950}
    :host(.dark) .pill.p-Adj{border-color:#8957e5;color:#d2a8ff}
    :host(.dark) .pill.p-Adv{border-color:#db6d28;color:#ffa657}`;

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
          <div class="mhead"><button class="edit" type="button" aria-pressed="false" title="Sửa câu ví dụ, cụm hay đi với">✏️ Chỉnh sửa</button></div>
          <div class="read" aria-live="polite"></div>
          <div class="editor" hidden>
            <p class="lbl">Câu ví dụ · bản dịch trong ngoặc ở cuối</p>
            <textarea id="example" class="sm" rows="1" placeholder="vd: We added a taint to the GPU nodes. (Chúng tôi thêm taint vào các node GPU.)"></textarea>
            <p class="lbl">Hay đi với · mỗi dòng một cụm</p>
            <textarea id="colloc" class="sm" rows="1" placeholder="vd: due to insufficient funds (AI điền cho cụm từ)"></textarea>
          </div>
        </div>
        <div class="pane" data-pane="lienquan" hidden>
          <div class="mhead"><button class="edit" type="button" aria-pressed="false" title="Sửa từ đồng nghĩa, trái nghĩa">✏️ Chỉnh sửa</button></div>
          <div class="read" aria-live="polite"></div>
          <div class="editor" hidden>
            <p class="lbl">≈ Đồng nghĩa · mỗi dòng một từ</p>
            <textarea id="synonyms" class="sm" rows="1" placeholder="vd: mark /mɑːrk/ – đánh dấu"></textarea>
            <p class="lbl">≠ Trái nghĩa · có thể bỏ trống</p>
            <textarea id="antonyms" class="sm" rows="1" placeholder="vd: toleration /ˌtɒləˈreɪʃn/ – sự chấp nhận"></textarea>
          </div>
        </div>
        <div class="pane" data-pane="hotu" hidden>
          <div class="mhead"><button class="edit" type="button" aria-pressed="false" title="Sửa họ từ">✏️ Chỉnh sửa</button></div>
          <div class="read" aria-live="polite"></div>
          <div class="editor" hidden>
            <p class="lbl">Từ cùng gốc · mỗi dòng một từ</p>
            <textarea id="family" class="sm" rows="1" placeholder="vd: tainted /ˈteɪntɪd/ (Adj) – bị đánh dấu"></textarea>
          </div>
        </div>
        <div class="foot">
          <div class="deck"><button type="button" class="deckbtn" aria-haspopup="listbox" aria-expanded="false">📚 <span class="nm"></span><span class="car">▾</span></button></div>
          <button class="ai" title="AI điền từ loại, nghĩa, ví dụ, đồng/trái nghĩa, họ từ theo ngữ cảnh">✨ AI</button>
          <button class="primary" title="Ctrl+Enter lưu · Esc đóng">Lưu vào Anki</button>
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
  function renderMeaning(read, root, fields) {
    const val = (id) => root.querySelector("#" + id).value.trim();
    const senses = parseSenses(val("pos"));
    const context = val("note");
    const notes = val("technote").split("\n").map((l) => l.trim()).filter(Boolean);
    read.replaceChildren();
    if (!senses.length && !context && !notes.length) return read.append(emptyHint(root, "Chưa có nghĩa."));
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

  // ---- Tabs Ví dụ, Đồng / Trái nghĩa, Họ từ (parsers in lib/fields.js) ----
  const fieldValue = (root, id) => root.querySelector("#" + id).value.trim();

  function emptyHint(root, text) {
    const hasAi = !!root.querySelector(".ai");
    return el("p", "empty", `${text} ${hasAi ? "Bấm ✨ AI để điền, hoặc bấm vào đây để tự nhập." : "Bấm vào đây để tự nhập."}`);
  }

  // Text with every occurrence of the term wrapped in <tag> (text nodes only).
  function appendMarked(parent, text, term, tag = "mark") {
    const t = String(term || "").trim();
    if (!t) return parent.append(text);
    const esc = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    for (const part of String(text).split(new RegExp(`(${esc})`, "gi"))) {
      if (!part) continue;
      parent.append(part.toLowerCase() === t.toLowerCase() ? el(tag, null, part) : part);
    }
  }

  function speakButton(kind, text, title) {
    const b = el("button", "spk sm", "🔊");
    b.type = "button";
    b.dataset.say = kind;
    if (text) b.dataset.text = text;
    b.title = title;
    b.setAttribute("aria-label", title);
    return b;
  }

  function copyButton(text, title) {
    const b = el("button", "copy", "⧉");
    b.type = "button";
    b.title = title;
    b.setAttribute("aria-label", title);
    b.dataset.copy = text;
    return b;
  }

  function renderExample(read, root, { term, canSpeak }) {
    const { en, vi } = parseExample(fieldValue(root, "example"));
    const colloc = fieldValue(root, "colloc").split("\n").map((l) => l.trim()).filter(Boolean);
    read.replaceChildren();
    if (!en && !colloc.length) return read.append(emptyHint(root, "Chưa có câu ví dụ."));
    if (en) {
      read.append(el("p", "sec", "Câu ví dụ"));
      const card = el("div", "ex-card");
      const top = el("div", "ex-top");
      const p = el("p", "ex-en");
      appendMarked(p, en, term);
      const tools = el("span", "tools");
      if (canSpeak) tools.append(speakButton("example", "", "Nghe câu ví dụ"));
      tools.append(copyButton(en, "Copy câu ví dụ"));
      top.append(p, tools);
      card.append(top);
      if (vi) card.append(el("p", "ex-vi", vi));
      read.append(card);
    }
    if (colloc.length) {
      read.append(el("p", "sec", "Hay đi với"));
      const chips = el("div", "chips");
      for (const c of colloc) {
        const b = el("button", "chip-c");
        b.type = "button";
        b.dataset.copy = c;
        b.title = "Bấm để copy";
        appendMarked(b, c, term, "b");
        chips.append(b);
      }
      read.append(chips);
    }
  }

  // One word: [pill] word (stem underlined) /ipa/ 🔊, meaning below. Clicking the word copies it.
  function wordRow({ word, ipa, pos, meaning }, { term, canSpeak, pill = false, stem = false }) {
    const row = el("div", "wrow");
    if (pill) {
      const p = el("span", `pill p-${pos || "x"}`, pos || "•");
      p.title = POS_NAMES[pos] || pos || "";
      row.append(p);
    }
    const main = el("div", "wmain");
    const w = el("button", "w");
    w.type = "button";
    w.dataset.copy = word;
    w.title = "Bấm để copy";
    const r = stem ? commonRoot(word, term) : null;
    if (r) w.append(word.slice(0, r.start), el("span", "root", word.slice(r.start, r.start + r.len)), word.slice(r.start + r.len));
    else w.textContent = word;
    main.append(w);
    if (ipa) main.append(el("span", "wipa", ipa));
    if (meaning) main.append(el("span", "wmean", meaning));
    row.append(main);
    if (canSpeak) row.append(speakButton("word", word, `Nghe "${word}"`));
    return row;
  }

  function renderRelated(read, root, opts) {
    const syn = parseWordLines(fieldValue(root, "synonyms"));
    const ant = parseWordLines(fieldValue(root, "antonyms"));
    read.replaceChildren();
    if (!syn.length && !ant.length) return read.append(emptyHint(root, "Chưa có từ đồng nghĩa / trái nghĩa."));
    const group = (title, cls, words, none) => {
      read.append(el("p", "sec", title));
      const g = el("div", `wgroup ${cls}`);
      if (words.length) for (const w of words) g.append(wordRow(w, opts));
      else g.append(el("p", "none", none));
      read.append(g);
    };
    group("≈ Đồng nghĩa", "syn", syn, "Chưa có từ đồng nghĩa.");
    group("≠ Trái nghĩa", "ant", ant, "Không có từ trái nghĩa phù hợp.");
  }

  function renderFamily(read, root, opts) {
    const words = sortFamily(parseWordLines(fieldValue(root, "family")));
    read.replaceChildren();
    if (!words.length) return read.append(emptyHint(root, "Chưa có họ từ."));
    read.append(el("p", "sec", "Từ cùng gốc"));
    const g = el("div", "wgroup fam");
    for (const w of words) g.append(wordRow(w, { ...opts, pill: true, stem: true }));
    read.append(g);
  }

  // Copy feedback: ⧉ buttons turn into ✓; words and chips get a short "copied" mark.
  function flashCopied(c, ok) {
    if (c.classList.contains("copy")) {
      c.textContent = ok ? "✓" : "!";
      c.classList.toggle("done", ok);
    } else {
      c.classList.add(ok ? "copied" : "copyfail");
    }
    const title = c.title;
    c.title = ok ? "Đã copy" : "Không copy được";
    setTimeout(() => {
      if (c.classList.contains("copy")) c.textContent = "⧉";
      c.classList.remove("done", "copied", "copyfail");
      c.title = title;
    }, 1200);
  }

  // One tab with a read view and an editor: "✏️ Chỉnh sửa" / "✓ Xong", copy on [data-copy],
  // the empty hint opens the editor. render(read) rebuilds the view. → { render, setEditing, editing }
  function setupReadPane(root, paneId, { render, onToggle }) {
    const pane = root.querySelector(`[data-pane="${paneId}"]`);
    const read = pane.querySelector(".read");
    const editor = pane.querySelector(".editor");
    const btn = pane.querySelector(".edit");
    const draw = () => render(read);
    const setEditing = (on) => {
      if (btn.disabled) return; // e.g. while the passage is being translated
      editor.hidden = !on;
      read.hidden = on;
      btn.textContent = on ? "✓ Xong" : "✏️ Chỉnh sửa";
      btn.setAttribute("aria-pressed", String(on));
      if (!on) draw();
      onToggle?.(on);
      if (on) editor.querySelector("textarea").focus({ preventScroll: true });
    };
    btn.addEventListener("click", () => setEditing(editor.hidden));
    read.addEventListener("click", async (e) => {
      if (e.target.closest(".empty")) return setEditing(true);
      const c = e.target.closest("[data-copy]");
      if (c) flashCopied(c, await copyText(c.dataset.copy, root));
    });
    draw();
    return { render: draw, setEditing, editing: () => !editor.hidden };
  }

  // Every tab as a read card. fields: { back, extra } Anki field names (tab Nghĩa).
  // term: highlighted in examples, stem of the word family. canSpeak: 🔊 per word / example
  // (the buttons carry data-say; content.js handles their clicks). → { renderAll, panes }
  function setupPanes(root, { fields = { back: "Back", extra: "" }, term = "", canSpeak = false, onToggle } = {}) {
    for (const t of root.querySelectorAll("textarea, input")) t.spellcheck = false; // no red underline
    const opts = { term, canSpeak };
    const panes = {
      nghia: setupReadPane(root, "nghia", { render: (read) => renderMeaning(read, root, fields), onToggle }),
      vidu: setupReadPane(root, "vidu", { render: (read) => renderExample(read, root, opts), onToggle }),
      lienquan: setupReadPane(root, "lienquan", { render: (read) => renderRelated(read, root, opts), onToggle }),
      hotu: setupReadPane(root, "hotu", { render: (read) => renderFamily(read, root, opts), onToggle })
    };
    return { renderAll: () => Object.values(panes).forEach((p) => p.render()), panes };
  }

  // Tab Nghĩa only (0.17.0 API).
  function setupMeaning(root, { fields = { back: "Back", extra: "" }, onToggle } = {}) {
    for (const t of root.querySelectorAll("textarea, input")) t.spellcheck = false;
    return setupReadPane(root, "nghia", { render: (read) => renderMeaning(read, root, fields), onToggle });
  }

  // 📚 deck picker in the footer. deck: preselected deck; decks: deck names known so far
  // (the list from Anki arrives later, setDecks). onChange(deck) after every change.
  // Names come from Anki and are put in with textContent only. → { value, setDecks }
  function setupDeckPicker(root, { deck = "", decks = [], onChange } = {}) {
    const wrap = root.querySelector(".deck");
    const btn = wrap.querySelector(".deckbtn");
    const nameEl = btn.querySelector(".nm");
    let value = normalizeDeck(deck);
    let known = [...decks];
    const added = []; // decks typed with "＋ Deck mới…" (made in Anki when the card is saved)
    let menu = null;

    const show = () => {
      nameEl.textContent = value ? deckLeaf(value) : "Chọn deck";
      btn.title = value ? `Lưu vào deck: ${value}` : "Chọn deck";
    };
    const pick = (d) => {
      const changed = d !== value;
      value = d;
      show();
      if (changed) onChange?.(value);
    };

    function closeMenu(focusBtn) {
      if (!menu) return;
      menu.remove();
      menu = null;
      btn.setAttribute("aria-expanded", "false");
      if (focusBtn) btn.focus();
    }
    function openMenu() {
      menu = document.createElement("div");
      menu.className = "menu";
      menu.setAttribute("role", "listbox");
      const lbl = document.createElement("div");
      lbl.className = "lbl";
      lbl.textContent = "Lưu vào deck";
      menu.append(lbl);
      let current = null;
      for (const d of deckTree(known, ...added, value)) {
        const it = document.createElement("button");
        it.type = "button";
        it.className = "it";
        it.setAttribute("role", "option");
        it.setAttribute("aria-selected", String(d.name === value));
        it.dataset.deck = d.name;
        it.title = d.name;
        it.style.paddingLeft = 8 + d.depth * 16 + "px";
        const ck = document.createElement("span");
        ck.className = "ck";
        ck.textContent = d.name === value ? "✓" : "";
        const nm = document.createElement("span");
        nm.className = "nm";
        nm.textContent = d.leaf;
        it.append(ck, nm);
        it.addEventListener("click", () => {
          closeMenu(true);
          pick(d.name);
        });
        if (d.name === value) current = it;
        menu.append(it);
      }
      const nw = document.createElement("button");
      nw.type = "button";
      nw.className = "it new";
      nw.innerHTML = '<span class="ck">＋</span><span class="nm">Deck mới…</span>';
      nw.addEventListener("click", () => {
        closeMenu(false);
        newDeck();
      });
      menu.append(nw);
      menu.addEventListener("keydown", (e) => {
        const items = [...menu.querySelectorAll(".it")];
        const i = items.indexOf(root.activeElement);
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const next = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
          items[next].focus();
        } else if (e.key === "Escape" || e.key === "Tab") {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation(); // closes the menu, not the dialog
          }
          closeMenu(e.key === "Escape");
        }
      });
      wrap.append(menu);
      btn.setAttribute("aria-expanded", "true");
      (current || nw).focus();
      (current || nw).scrollIntoView?.({ block: "nearest" });
    }

    // "＋ Deck mới…": a text box in place of the button. Enter / ✓ use the name, Esc / ✕ go back.
    function newDeck() {
      const row = document.createElement("div");
      row.className = "newdeck";
      const input = document.createElement("input");
      input.placeholder = "Tên deck, vd: DevOps::Linux";
      input.setAttribute("aria-label", "Tên deck mới");
      input.spellcheck = false;
      // Start inside the parent of the current deck: "DevOps::Kubernetes" → "DevOps::".
      const parent = value.includes("::") ? value.slice(0, value.lastIndexOf("::") + 2) : "";
      input.value = parent;
      const ok = document.createElement("button");
      ok.type = "button";
      ok.className = "ok";
      ok.textContent = "✓";
      ok.title = "Dùng deck này (Enter)";
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.textContent = "✕";
      cancel.title = "Huỷ (Esc)";
      row.append(input, ok, cancel);
      wrap.hidden = true;
      wrap.after(row);
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);

      const done = (name) => {
        row.remove();
        wrap.hidden = false;
        btn.focus();
        if (name) {
          if (!known.includes(name) && !added.includes(name)) added.push(name);
          pick(name);
        }
      };
      const accept = () => {
        const name = normalizeDeck(input.value);
        if (!name) {
          input.classList.add("bad");
          input.focus();
          return;
        }
        done(name);
      };
      input.addEventListener("input", () => input.classList.remove("bad"));
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          e.stopPropagation();
          accept();
        } else if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation(); // cancels the name, not the dialog
          done("");
        }
      });
      ok.addEventListener("click", accept);
      cancel.addEventListener("click", () => done(""));
    }

    btn.addEventListener("click", () => (menu ? closeMenu(true) : openMenu()));
    // A click anywhere else in the dialog closes the list.
    root.addEventListener("pointerdown", (e) => {
      if (menu && !e.composedPath().includes(wrap)) closeMenu(false);
    });
    show();
    return {
      get value() {
        return value;
      },
      setDecks(list) {
        if (Array.isArray(list)) known = [...list];
      }
    };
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

  return {
    STYLE, TABS, dialogMarkup, setupTabs, setupPanes, setupMeaning, setupDeckPicker, parseSenses, splitDomain, SECURITY_NOTE,
    applyUi, fillContext, toastElement,
    // building blocks for the passage dialog (lib/passage-ui.js)
    el, wordRow, copyButton, setupReadPane
  };
})();
