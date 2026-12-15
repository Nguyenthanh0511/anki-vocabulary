// Translation dialog for a sentence or a passage (0.23.0): the English passage with its terms
// highlighted, the AI's Vietnamese translation, and 3–6 terms worth learning, each with 🔊 and
// ➕ (opens the usual word dialog for it). "Lưu vào Anki" makes one card: passage on the front,
// translation + terms on the back. Used by content.js (on the page) and popup.js (pasted text).
// Needs lib/term.js, lib/fields.js and lib/dialog-ui.js loaded first; injected on every open,
// hence the guard.
globalThis.__ankiPassageUI ||= (() => {
  const UI = globalThis.__ankiDialogUI;
  const { el } = UI;

  // Layout: header and footer stay put, the middle (.body) scrolls; the term list has its own
  // height limit and scrolls too, so a long list never pushes "Lưu vào Anki" off screen.
  // Every block is the same kind of card (1px border, same radius), no thick side bars.
  const STYLE = `
    .box.passage{display:flex;flex-direction:column;padding:0;overflow:visible;max-height:min(calc(100vh - 16px),760px)}
    .passage .head{padding:10px 14px 9px;border-bottom:1px solid #eaeef2}
    .ptitle{font-weight:600;font-size:1.05em;flex:0 1 auto}
    .passage .body{flex:1 1 auto;min-height:0;overflow:auto;padding:10px 14px 12px;display:flex;flex-direction:column;gap:6px}
    .passage .foot{margin:0;padding:10px 14px;border-top:1px solid #eaeef2}
    .passage .status{margin:0;padding:0 14px 10px}
    .passage .sec{margin:4px 0 0}
    .passage .sec .to{font-variant-numeric:tabular-nums}
    .card{border:1px solid #d0d7de;border-radius:8px;background:#fff}
    .srcbox{background:#f6f8fa;border-color:#eaeef2;padding:8px 10px}
    .src{font-size:.92em;line-height:1.5;color:#424a53;white-space:pre-line;word-break:break-word;
      display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;user-select:text}
    .src.open{display:block;max-height:12em;overflow:auto}
    .src mark{background:#fff8c5;color:#1f2328;font-weight:600;padding:0 1px;border-radius:3px}
    .more{font:inherit;font-size:.82em;border:0;background:none;color:#0969da;cursor:pointer;padding:2px 0 0}
    .more:hover{text-decoration:underline}
    .passage .mhead{display:flex;align-items:center;justify-content:space-between;margin:6px 0 4px}
    .passage .mhead .sec{margin:0}
    .tr-card{position:relative;display:flex;gap:6px;align-items:flex-start;padding:9px 6px 9px 12px;overflow:hidden}
    .tr{flex:1;min-width:0;margin:0;line-height:1.6;white-space:pre-line;word-break:break-word;
      max-height:var(--tr-max,min(30vh,260px));overflow-y:auto;overscroll-behavior:contain;padding-right:4px}
    .body,.tlist,.tr,.src.open{scrollbar-width:thin;scrollbar-color:#d0d7de transparent}
    .tr-card .copy{opacity:.7;margin-top:-1px}
    .tr-card:hover .copy{opacity:1}
    .terms{position:relative;overflow:hidden}
    .tlist{max-height:var(--terms-max,212px);overflow-y:auto;overscroll-behavior:contain}
    .more-below::after{content:"";position:absolute;left:0;right:0;bottom:0;height:28px;pointer-events:none;
      background:linear-gradient(to bottom,rgba(255,255,255,0),#fff);border-radius:0 0 8px 8px}
    .terms .wrow{gap:10px;padding:6px 8px 6px 10px;border-radius:0;border-bottom:1px solid #eaeef2}
    .terms .wrow:last-child{border-bottom:0}
    .terms .wrow:hover{background:#f6f8fa}
    .terms .wmean{font-size:.88em}
    .terms .spk.sm{opacity:.55}
    .terms .wrow:hover .spk.sm{opacity:1}
    .addw{flex:none;font:inherit;font-size:.95em;line-height:1;width:28px;height:26px;padding:0;border:1px solid #d0d7de;
      border-radius:6px;background:#fff;color:#0969da;cursor:pointer}
    .addw:hover{border-color:#1f6feb;background:#ddf4ff}
    .addw.saved{color:#1a7f37;border-color:#4ac26b;background:#dafbe1;cursor:default}
    .loading{color:#57606a;font-size:.92em;padding:22px 4px;text-align:center}
    .loading::before{content:"";display:inline-block;width:10px;height:10px;margin-right:8px;border:2px solid #1f6feb;
      border-right-color:transparent;border-radius:50%;animation:spin .8s linear infinite;vertical-align:-1px}
    @keyframes spin{to{transform:rotate(360deg)}}
    .passage .editor .lbl:first-child{margin-top:0}
    textarea#translation{min-height:90px}
    :host(.dark) .passage .head,:host(.dark) .passage .foot{border-color:#30363d}
    :host(.dark) .card{background:#0d1117;border-color:#30363d}
    :host(.dark) .srcbox{background:#161b22;border-color:#21262d}
    :host(.dark) .src{color:#c9d1d9}
    :host(.dark) .src mark{background:#4d3a12;color:#e6edf3}
    :host(.dark) .more{color:#58a6ff}
    :host(.dark) .terms .wrow{border-color:#21262d}
    :host(.dark) .terms .wrow:hover{background:#161b22}
    :host(.dark) .more-below::after{background:linear-gradient(to bottom,rgba(13,17,23,0),#0d1117)}
    :host(.dark) .body,:host(.dark) .tlist,:host(.dark) .tr,:host(.dark) .src.open{scrollbar-color:#30363d transparent}
    :host(.dark) .addw{background:#0d1117;border-color:#30363d;color:#58a6ff}
    :host(.dark) .addw:hover{background:#0c2d6b}
    :host(.dark) .addw.saved{color:#3fb950;border-color:#2ea043;background:#12261e}
    :host(.dark) .loading{color:#8b949e}`;

  function passageMarkup() {
    return `
      <style>${UI.STYLE}${STYLE}</style>
      <div class="box passage" role="dialog" aria-label="Dịch đoạn văn">
        <div class="head" title="Kéo để di chuyển">
          <span class="ptitle">📄 Dịch đoạn</span>
          <span class="chip">Đang kiểm tra Anki…</span>
          <button class="x" aria-label="Đóng" title="Đóng (Esc)">✕</button>
        </div>
        <div class="body">
          <p class="sec">Đoạn gốc</p>
          <div class="card srcbox">
            <div class="src"></div>
            <button class="more" type="button" hidden>Xem cả đoạn ▾</button>
          </div>
          <div class="pane" data-pane="dich">
            <div class="mhead"><p class="sec">Bản dịch</p><button class="edit" type="button" aria-pressed="false" title="Sửa bản dịch, thuật ngữ">✏️ Chỉnh sửa</button></div>
            <div class="read" aria-live="polite"></div>
            <div class="editor" hidden>
              <textarea id="translation" rows="3" placeholder="Bản dịch tiếng Việt của đoạn văn" aria-label="Bản dịch"></textarea>
              <p class="lbl">Thuật ngữ trong đoạn · mỗi dòng một từ</p>
              <textarea id="terms" class="sm" rows="2" placeholder="vd: evict /ɪˈvɪkt/ (V) – buộc rời đi"></textarea>
            </div>
          </div>
        </div>
        <div class="foot">
          <div class="deck"><button type="button" class="deckbtn" aria-haspopup="listbox" aria-expanded="false">📚 <span class="nm"></span><span class="car">▾</span></button></div>
          <button class="ai" title="Dịch lại bằng AI (bản dịch và thuật ngữ hiện tại bị thay)">✨ Dịch lại</button>
          <button class="primary" title="Ctrl+Enter lưu · Esc đóng">Lưu vào Anki</button>
        </div>
        <div class="status"></div>
      </div>`;
  }

  // The sentence of the passage that holds this word (or an inflection of it), for the
  // context line of the word dialog opened with ➕.
  function sentenceWith(text, word) {
    const sentences = cleanPassage(text).split(/(?<=[.!?])\s+(?=[A-Z0-9"'(\[])|\n+/);
    const hit = sentences.find((s) => termPieces(s, [word]).some((p) => p.hit));
    return (hit || "").trim().slice(0, 400);
  }

  // root: shadow root holding passageMarkup(). opts:
  //   text            the passage
  //   canExplain      an AI key is set: translate at once, "✨ Dịch lại"
  //   canSpeak        an OpenAI key is set: 🔊 per term
  //   allowAdd        ➕ per term (not in the popup)
  //   deck, decks     deck picker (📚)
  //   send(msg)       → the background's answer { ok, result | error }
  //   url, title      the page, for the link on the card back
  //   maxHeight       { translation, terms } px for the textareas
  //   onAddWord({ word, ipa, pos, meaning, sentence, rect, markSaved })
  //   onSaved(result) the card is saved (or queued): show the toast
  //   onClose()       ✕ / Esc
  //   onResize()      the box changed size
  function setupPassage(root, opts) {
    const { text, canExplain, canSpeak, allowAdd = true, send, url = "", title = "", maxHeight = {} } = opts;
    const $ = (s) => root.querySelector(s);
    const box = $(".box");
    const src = $(".src");
    const moreBtn = $(".more");
    const translation = $("#translation");
    const terms = $("#terms");
    const status = $(".status");
    const chip = $(".chip");
    const aiBtn = $(".ai");
    const saveBtn = $(".primary");
    const editBtn = $(".edit");
    for (const t of root.querySelectorAll("textarea, input")) t.spellcheck = false;
    if (!canExplain) aiBtn.remove();

    let loading = false;
    const saved = new Set(); // words saved with ➕
    const setStatus = (msg) => {
      status.textContent = msg;
      status.className = "status err";
    };
    const words = () => parseWordLines(terms.value);

    // The passage is cut to 3 lines; "Xem cả đoạn ▾" only when there is more to see.
    function fitSrc() {
      const open = src.classList.contains("open");
      moreBtn.hidden = !open && src.scrollHeight <= src.clientHeight + 1;
      moreBtn.textContent = open ? "Thu gọn ▴" : "Xem cả đoạn ▾";
    }
    function renderSrc() {
      src.replaceChildren();
      const shown = text.replace(/\n{2,}/g, "\n"); // no blank line between paragraphs in the 3-line preview
      for (const p of termPieces(shown, words().map((w) => w.word))) src.append(p.hit ? el("mark", null, p.text) : p.text);
      requestAnimationFrame(fitSrc);
    }
    moreBtn.addEventListener("click", () => {
      src.classList.toggle("open");
      fitSrc();
      opts.onResize?.();
    });

    function render(read) {
      read.replaceChildren();
      if (loading) return read.append(el("div", "loading", "Đang dịch…"));
      const tr = translation.value.trim();
      const list = words();
      if (!tr && !list.length) {
        const hint = canExplain
          ? "Chưa có bản dịch. Bấm ✨ Dịch lại, hoặc bấm vào đây để tự nhập."
          : "Chưa có bản dịch. Thêm API key Claude hoặc DeepSeek trong Options (danh mục AI) để AI dịch, hoặc bấm vào đây để tự nhập.";
        return read.append(el("p", "empty", hint));
      }
      if (tr) {
        const card = el("div", "card tr-card");
        const p = el("p", "tr", tr);
        card.append(p, UI.copyButton(tr, "Copy bản dịch"));
        read.append(card);
        watchFade(card, p);
      } else {
        read.append(el("p", "none", "Chưa có bản dịch."));
      }
      if (list.length) {
        const head = el("p", "sec", "Thuật ngữ trong đoạn");
        head.append(el("span", "to", `${list.length} từ`));
        read.append(head);
        const box = el("div", "card terms");
        const tl = el("div", "tlist");
        for (const w of list) {
          const row = UI.wordRow(w, { term: "", canSpeak, pill: true });
          if (allowAdd) {
            const done = saved.has(w.word.toLowerCase());
            const add = el("button", done ? "addw saved" : "addw", done ? "✓" : "＋");
            add.type = "button";
            add.dataset.word = w.word;
            add.title = done ? `Đã lưu “${w.word}” vào Anki` : `Lưu từ “${w.word}”: mở hộp thoại lưu từ, AI giải thích thêm`;
            add.setAttribute("aria-label", add.title);
            row.append(add);
          }
          tl.append(row);
        }
        box.append(tl);
        read.append(box);
        watchFade(box, tl);
      }
    }

    // A fade at the bottom of card while scroller hides more below.
    function watchFade(card, scroller) {
      const fade = () => card.classList.toggle("more-below", scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 2);
      scroller.addEventListener("scroll", fade, { passive: true });
      requestAnimationFrame(fade);
    }

    // Auto-grow the visible textareas, then let the host place the box again.
    function grow() {
      for (const t of root.querySelectorAll(".editor:not([hidden]) textarea")) {
        t.style.height = "auto";
        const max = t === translation ? maxHeight.translation || 320 : maxHeight.terms || 160;
        t.style.height = Math.min(t.scrollHeight + 2, max) + "px";
      }
      opts.onResize?.();
    }
    root.addEventListener("input", grow);

    const pane = UI.setupReadPane(root, "dich", {
      render,
      onToggle: (on) => {
        if (!on) renderSrc(); // the terms may have changed
        grow();
      }
    });

    // 📚 and the Anki chip (no duplicate check: a passage is not looked up).
    const picker = UI.setupDeckPicker(root, { deck: opts.deck, decks: opts.decks || [] });
    send({ type: "anki-status" }).then((res) => {
      const st = res?.result;
      if (!st) return;
      picker.setDecks(st.decks);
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

    async function translate() {
      if (!canExplain || loading) return;
      if (pane.editing()) pane.setEditing(false);
      loading = true;
      for (const b of [aiBtn, editBtn, saveBtn]) b.disabled = true;
      setStatus("");
      pane.render();
      opts.onResize?.();
      const res = await send({ type: "translate", text });
      loading = false;
      for (const b of [aiBtn, editBtn, saveBtn]) b.disabled = false;
      if (res?.ok) {
        translation.value = res.result.translation || "";
        terms.value = res.result.terms || "";
        renderSrc();
      } else {
        setStatus(res?.error || "Không dịch được");
      }
      pane.render();
      opts.onResize?.();
    }

    async function save() {
      if (saveBtn.disabled) return;
      if (!translation.value.trim()) {
        setStatus("Chưa có bản dịch để lưu. Bấm ✏️ Chỉnh sửa để tự nhập.");
        return;
      }
      saveBtn.disabled = true;
      saveBtn.textContent = "Đang lưu…";
      setStatus("");
      const res = await send({
        type: "save",
        kind: "passage",
        term: text,
        translation: translation.value.trim(),
        terms: terms.value.trim(),
        deck: picker.value,
        url,
        title
      });
      if (!res?.ok) {
        saveBtn.disabled = false;
        saveBtn.textContent = "Lưu vào Anki";
        const dup = /duplicate/i.test(res?.error || "");
        setStatus(dup ? `Đoạn văn này đã có trong deck ${picker.value}.` : res?.error || "Lỗi không xác định");
        return;
      }
      opts.onSaved?.(res.result);
    }

    async function speak(btn) {
      const label = btn.textContent;
      btn.disabled = true;
      btn.textContent = "…";
      setStatus("");
      const res = await send({ type: "speak", text: btn.dataset.text || "", kind: "term" });
      btn.disabled = false;
      btn.textContent = label;
      if (!res?.ok) setStatus(res?.error || "Không đọc được");
    }

    root.addEventListener("click", (e) => {
      const spk = e.target.closest(".spk");
      if (spk && !spk.disabled) return speak(spk);
      const add = e.target.closest(".addw");
      if (add && !add.classList.contains("saved")) {
        const w = words().find((x) => x.word === add.dataset.word);
        if (!w) return;
        opts.onAddWord?.({
          ...w,
          sentence: sentenceWith(text, w.word),
          rect: add.getBoundingClientRect(),
          markSaved: () => {
            saved.add(w.word.toLowerCase());
            pane.render();
          }
        });
      }
    });
    aiBtn.addEventListener("click", translate);
    saveBtn.addEventListener("click", save);
    $(".x").addEventListener("click", () => opts.onClose?.());
    root.addEventListener("keydown", (e) => {
      e.stopPropagation(); // keep page shortcuts from firing while typing
      if (e.key === "Escape") opts.onClose?.();
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
    });

    renderSrc();
    box.tabIndex = -1;
    if (canExplain) translate();
    return { translate, save, box };
  }

  return { STYLE, passageMarkup, setupPassage, sentenceWith };
})();
