// Translation dialog for a sentence or a passage (0.23.0): the English passage with its terms
// highlighted, the AI's Vietnamese translation, and 3–6 terms worth learning, each with 🔊 and
// ➕ (opens the usual word dialog for it). "Lưu vào Anki" makes one card: passage on the front,
// translation + terms on the back. Used by content.js (on the page) and popup.js (pasted text).
// Needs lib/term.js, lib/fields.js and lib/dialog-ui.js loaded first; injected on every open,
// hence the guard.
globalThis.__ankiPassageUI ||= (() => {
  const UI = globalThis.__ankiDialogUI;
  const { el } = UI;

  const STYLE = `
    .ptitle{font-weight:600;font-size:1.05em;flex:0 1 auto}
    .src{margin:6px 0 8px;padding:8px 10px;border-radius:8px;background:#f6f8fa;font-size:.92em;line-height:1.5;
      white-space:pre-line;word-break:break-word;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;
      overflow:hidden;cursor:pointer;user-select:text}
    .src.open{display:block;max-height:14em;overflow:auto;cursor:auto}
    .src mark{background:#fff8c5;color:inherit;font-weight:600;padding:0 1px;border-radius:3px}
    .tr-card{display:flex;gap:6px;align-items:flex-start;padding:8px 8px 8px 10px;border-radius:8px;background:#f6f8fa;
      border-left:3px solid #1f6feb}
    .tr{flex:1;min-width:0;margin:0;line-height:1.55;white-space:pre-line;word-break:break-word}
    .tr-card .copy{opacity:.8}
    .addw{flex:none;font:inherit;font-size:.8em;line-height:1.3;border:1px solid #d0d7de;border-radius:6px;background:#fff;
      color:#0969da;padding:1px 7px;cursor:pointer;white-space:nowrap}
    .addw:hover{border-color:#1f6feb}
    .addw.saved{color:#1a7f37;border-color:#4ac26b;cursor:default}
    .loading{color:#57606a;font-size:.92em;padding:14px 4px;text-align:center}
    .loading::before{content:"";display:inline-block;width:10px;height:10px;margin-right:8px;border:2px solid #1f6feb;
      border-right-color:transparent;border-radius:50%;animation:spin .8s linear infinite;vertical-align:-1px}
    @keyframes spin{to{transform:rotate(360deg)}}
    textarea#translation{min-height:90px}
    :host(.dark) .src,:host(.dark) .tr-card{background:#21262d}
    :host(.dark) .src mark{background:#4d3a12}
    :host(.dark) .addw{background:#0d1117;border-color:#30363d;color:#58a6ff}
    :host(.dark) .addw.saved{color:#3fb950;border-color:#2ea043}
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
        <div class="src" title="Bấm để xem cả đoạn"></div>
        <div class="pane" data-pane="dich">
          <div class="mhead"><button class="edit" type="button" aria-pressed="false" title="Sửa bản dịch, thuật ngữ">✏️ Chỉnh sửa</button></div>
          <div class="read" aria-live="polite"></div>
          <div class="editor" hidden>
            <p class="lbl">Bản dịch</p>
            <textarea id="translation" rows="3" placeholder="Bản dịch tiếng Việt của đoạn văn"></textarea>
            <p class="lbl">Thuật ngữ trong đoạn · mỗi dòng một từ</p>
            <textarea id="terms" class="sm" rows="2" placeholder="vd: evict /ɪˈvɪkt/ (V) – buộc rời đi"></textarea>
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

    function renderSrc() {
      src.replaceChildren();
      for (const p of termPieces(text, words().map((w) => w.word))) src.append(p.hit ? el("mark", null, p.text) : p.text);
    }
    src.addEventListener("click", () => src.classList.add("open"));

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
        read.append(el("p", "sec", "Bản dịch"));
        const card = el("div", "tr-card");
        card.append(el("p", "tr", tr), UI.copyButton(tr, "Copy bản dịch"));
        read.append(card);
      }
      if (list.length) {
        read.append(el("p", "sec", "Thuật ngữ trong đoạn"));
        const g = el("div", "wgroup fam");
        for (const w of list) {
          const row = UI.wordRow(w, { term: "", canSpeak, pill: true });
          if (allowAdd) {
            const done = saved.has(w.word.toLowerCase());
            const add = el("button", done ? "addw saved" : "addw", done ? "✓ Đã lưu" : "➕ Lưu từ");
            add.type = "button";
            add.dataset.word = w.word;
            add.title = done ? "Đã lưu từ này vào Anki" : `Mở hộp thoại lưu từ cho “${w.word}” (AI giải thích thêm)`;
            row.append(add);
          }
          g.append(row);
        }
        read.append(g);
      }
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
