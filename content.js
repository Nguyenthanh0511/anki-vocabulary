// Injected on demand. Reads the selection, finds its sentence, and shows a compact dialog
// next to the selected text. After saving it shrinks into a toast with "Hoàn tác".
(() => {
  if (window.__ankiDevopsSaverLoaded) return;
  window.__ankiDevopsSaverLoaded = true;

  const GAP = 8;
  const HOST_ID = "anki-devops-saver-host";
  // The passage dialog while a word dialog opened from its ➕ is shown (it comes back after).
  const PARKED_ID = "anki-devops-saver-parked";
  const UI = globalThis.__ankiDialogUI; // lib/dialog-ui.js, injected just before this file
  const PUI = globalThis.__ankiPassageUI; // lib/passage-ui.js
  // Fallback if background.js sent no ui (should not happen).
  const UI_FALLBACK = {
    popupWidth: 340, fontSize: 14, noteMaxHeight: 220, exampleMaxHeight: 120,
    toastSeconds: 4, theme: "auto", rememberPosition: false
  };

  // Set by the toast of the last saved card: background.js reports there when its sound
  // has been added (or failed), a few seconds after the save.
  let onSaveAudio = null;

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === "open-dialog") openDialog(msg);
    if (msg?.type === "save-audio") onSaveAudio?.(msg);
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

  // Layout by selection length: 1–2 words get a compact popup beside the word; a longer
  // phrase gets a larger one in the middle of the screen.
  const WIDE_FROM_WORDS = 3;
  const WIDE_MAX = 640;
  function layoutFor(term, ui) {
    if (term.split(" ").length < WIDE_FROM_WORDS) return { wide: false, ui };
    return {
      wide: true,
      ui: {
        ...ui,
        popupWidth: Math.max(ui.popupWidth, Math.min(Math.round(ui.popupWidth * 1.5), WIDE_MAX)),
        noteMaxHeight: Math.round(ui.noteMaxHeight * 1.4),
        exampleMaxHeight: Math.round(ui.exampleMaxHeight * 1.4)
      }
    };
  }

  const setPos = (host, left, top) =>
    Object.assign(host.style, { left: Math.round(left) + "px", top: Math.round(top) + "px", right: "auto", bottom: "auto" });

  // el = the dialog box or the toast; its current height is used, so this is re-run as it grows.
  function place(host, el, rect, width, wide) {
    const w = Math.min(width, innerWidth - 2 * GAP);
    host.style.width = w + "px";
    const h = el.offsetHeight;
    const clampTop = (top) => Math.max(GAP, Math.min(top, innerHeight - h - GAP));
    if (wide) return setPos(host, (innerWidth - w) / 2, clampTop((innerHeight - h) / 2));
    if (!rect) return setPos(host, innerWidth - w - 16, 16);
    // Top-left corner at the bottom-right corner of the selection, so the line with the
    // word stays readable; shifted left if it would leave the screen.
    const left = Math.max(GAP, Math.min(rect.right, innerWidth - w - GAP));
    const below = rect.bottom + GAP;
    const above = rect.top - GAP - h;
    // No room below: above the word instead. No room either way: the side with more space.
    const top =
      below + h <= innerHeight - GAP ? below
        : above >= GAP ? above
          : innerHeight - rect.bottom > rect.top ? below : above;
    setPos(host, left, clampTop(top));
  }

  // Put the popup at a remembered spot, pulled back on screen if the window is smaller now.
  function placeAt(host, { left, top }, width) {
    const w = Math.min(width, innerWidth - 2 * GAP);
    host.style.width = w + "px";
    const x = Math.max(0, Math.min(Number(left) || 0, innerWidth - w));
    const y = Math.max(0, Math.min(Number(top) || 0, innerHeight - 40));
    Object.assign(host.style, { left: x + "px", top: y + "px", right: "auto", bottom: "auto" });
  }

  // Drag the popup with the left button from any spot that is not a field or a button.
  // A 4 px threshold keeps plain clicks (e.g. on the context line) working.
  // onDrop(left, top) gets the final position, e.g. to remember it.
  function makeDraggable(host, el, onDrag, onDrop) {
    el.addEventListener("pointerdown", (e) => {
      // .read: the meaning text can be selected and copied by mouse.
      if (e.button !== 0 || e.target.closest("textarea, input, button, a, .read, .menu, .src")) return;
      // A press on a scrollbar (the passage dialog's scrolling middle) scrolls, it does not drag.
      const t = e.target;
      if (t.clientWidth && (e.offsetX > t.clientWidth || e.offsetY > t.clientHeight)) return;
      const r = host.getBoundingClientRect();
      const sx = e.clientX;
      const sy = e.clientY;
      let dragging = false;
      const move = (ev) => {
        if (!dragging) {
          if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
          dragging = true;
          el.setPointerCapture(e.pointerId);
          el.classList.add("dragging");
          onDrag?.();
        }
        ev.preventDefault();
        // Keep the whole width and at least the top 40 px on screen.
        const left = Math.max(0, Math.min(r.left + ev.clientX - sx, innerWidth - r.width));
        const top = Math.max(0, Math.min(r.top + ev.clientY - sy, innerHeight - 40));
        Object.assign(host.style, { left: left + "px", top: top + "px", right: "auto", bottom: "auto" });
      };
      const up = () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointercancel", up);
        if (!dragging) return;
        el.classList.remove("dragging");
        const r2 = host.getBoundingClientRect();
        onDrop?.(Math.round(r2.left), Math.round(r2.top));
        // Swallow the click that ends a drag so it does not expand the context line.
        const swallow = (ce) => ce.stopPropagation();
        el.addEventListener("click", swallow, { capture: true, once: true });
        setTimeout(() => el.removeEventListener("click", swallow, { capture: true }), 0);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
    });
  }

  // Selection the dialog cannot handle (nothing, a sentence, a passage): a warning next to it
  // instead of the dialog, and nothing is sent to the AI. termProblem: lib/term.js.
  // Closes with ✕, Esc, a click elsewhere, or by itself.
  function showNotice(text, rect, uiIn) {
    const ui = { ...UI_FALLBACK, ...uiIn };
    const host = document.createElement("div");
    host.id = HOST_ID;
    host.style.cssText = "all:initial;position:fixed;z-index:2147483647;top:-9999px;left:0;";
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${UI.STYLE}</style>`;
    UI.applyUi(host, ui);
    const { toast, undoBtn, x } = UI.toastElement({ icon: "!", cls: "warn", text });
    undoBtn.remove();
    toast.setAttribute("role", "alert");
    toast.classList.add("notice");
    root.append(toast);
    document.documentElement.appendChild(host);
    place(host, toast, rect, ui.popupWidth, false);
    const onKey = (e) => e.key === "Escape" && close();
    const onDown = (e) => !e.composedPath().includes(host) && close();
    const close = () => {
      host.remove();
      removeEventListener("keydown", onKey, true);
      document.removeEventListener("mousedown", onDown, true);
    };
    x.addEventListener("click", close);
    addEventListener("keydown", onKey, true);
    document.addEventListener("mousedown", onDown, true);
    setTimeout(close, Math.max(ui.toastSeconds, 8) * 1000);
  }

  // The selection with its paragraphs (getSelectionInfo collapses all whitespace).
  const passageText = (fallbackText) => cleanPassage(window.getSelection()?.toString() || fallbackText || "");

  // msg: from background.js ("open-dialog"), or built by openPassage for a word's ➕, which adds
  // word / sentence / rect / prefill (IPA, meaning from the translation) / onClose / onSaved.
  // mode "passage" (right-click "Dịch đoạn", popup) always opens the translation; otherwise a
  // sentence or passage gets it and a word or short phrase gets the word dialog.
  function openDialog(msg) {
    const { selectionText, mode, word, autoExplain, canExplain, canSpeak, autoSpeak, fields, deck, decks, ui: uiIn } = msg;
    document.getElementById(HOST_ID)?.remove();
    if (!word) document.getElementById(PARKED_ID)?.remove(); // a new selection: the old passage is done
    const { term, sentence, rect } = word ? { term: word, sentence: msg.sentence || "", rect: msg.rect || null } : getSelectionInfo(selectionText);
    if (!word && (mode === "passage" || isPassage(term))) {
      const text = passageText(selectionText);
      const problem = passageProblem(text);
      return problem ? showNotice(problem, rect, uiIn) : openPassage(msg, text, rect);
    }
    const problem = termProblem(term);
    if (problem) return showNotice(problem, rect, uiIn);
    const { wide, ui } = layoutFor(term, { ...UI_FALLBACK, ...uiIn });

    const host = document.createElement("div");
    host.id = HOST_ID;
    host.style.cssText = "all:initial;position:fixed;z-index:2147483647;top:-9999px;left:0;";
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = UI.dialogMarkup();
    UI.applyUi(host, ui);
    document.documentElement.appendChild(host);

    const $ = (sel) => root.querySelector(sel);
    const box = $(".box");
    const ipa = $("#ipa");
    // The IPA box is as wide as its text, so a phrase's IPA is not cut (the header wraps).
    const fitIpa = () => (ipa.size = Math.max(6, ipa.value.length + 1));
    ipa.addEventListener("input", fitIpa);
    fitIpa();
    const pos = $("#pos");
    const note = $("#note");
    const technote = $("#technote");
    const example = $("#example");
    const synonyms = $("#synonyms");
    const antonyms = $("#antonyms");
    const colloc = $("#colloc");
    const family = $("#family");
    const status = $(".status");
    const chip = $(".chip");
    const explainBtn = $(".ai");
    const saveBtn = $(".primary");
    const ctx = $(".ctx");

    $(".term").textContent = term;
    UI.fillContext(ctx, sentence, term);
    ctx.addEventListener("click", () => ctx.classList.add("open"));
    if (!canExplain) explainBtn.remove(); // no API key: keep the box clean
    const termSpeak = $('.spk[data-say="term"]');
    if (!canSpeak) termSpeak.remove(); // no OpenAI key (the tabs then draw no 🔊 either)

    // Once dragged (or opened at a remembered spot) the popup and its toast stay there.
    // Until then they are placed again whenever they change size (AI fill, tab switch,
    // toast) or the window is resized, so they never run off screen.
    let moved = false;
    let shown = box; // the box, then the toast after saving
    const toastWidth = uiIn?.popupWidth || UI_FALLBACK.popupWidth; // the toast stays compact
    const relayout = () => {
      if (!moved) place(host, shown, rect, shown === box ? ui.popupWidth : toastWidth, wide);
    };
    if (ui.rememberPosition && ui.position) {
      placeAt(host, ui.position, ui.popupWidth);
      moved = true;
    } else {
      relayout();
    }
    const sizeWatch = new ResizeObserver(relayout);
    sizeWatch.observe(box);
    addEventListener("resize", relayout);
    const remember = (left, top) => {
      if (ui.rememberPosition) chrome.storage.local.set({ popupPosition: { left, top } }).catch(() => {});
    };
    makeDraggable(host, box, () => (moved = true), remember);

    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      sizeWatch.disconnect();
      removeEventListener("resize", relayout);
      host.remove();
      msg.onClose?.(); // back to the passage it was opened from
    };
    const setStatus = (text) => {
      status.textContent = text;
      status.className = "status err";
    };
    // Auto-grow the textareas of the visible tab (hidden ones measure 0), then place the box
    // again for its new height (the ResizeObserver does it too, but only on the next frame).
    const grow = () => {
      for (const el of root.querySelectorAll(".pane:not([hidden]) textarea")) {
        el.style.height = "auto";
        const max = el === note ? ui.noteMaxHeight : ui.exampleMaxHeight;
        el.style.height = Math.min(el.scrollHeight + 2, max) + "px";
      }
      relayout();
    };
    root.addEventListener("input", grow);
    const tabs = UI.setupTabs(root, grow);
    // Every tab shows a read card; "✏️ Chỉnh sửa" swaps in its textareas.
    const panes = UI.setupPanes(root, {
      fields: { back: fields?.back || "Back", extra: fields?.extra || "" },
      term,
      canSpeak,
      onToggle: grow
    });

    // 📚 Deck for this card: starts at the deck saved to last time (background.js remembers it).
    const picker = UI.setupDeckPicker(root, { deck, decks: decks || [], onChange: () => showChip() });

    // Opened with ➕ from a passage: start from what the translation already says about the word.
    // The meaning only without AI (with AI the explanation fills every sense).
    if (msg.prefill) {
      if (msg.prefill.ipa) ipa.value = msg.prefill.ipa;
      if (!canExplain && msg.prefill.pos) pos.value = msg.prefill.pos;
      fitIpa();
      tabs.refreshDots();
      panes.renderAll();
    }
    let ankiState = null; // answer of "anki-status"
    let dupDecks = []; // decks that already have this term

    // The chip in the header: Anki ready / closed / error, or that the term is already in a deck.
    function showChip() {
      const st = ankiState;
      if (!st) return;
      const waiting = st.pending ? ` · ${st.pending} chờ` : "";
      chip.title = "";
      if (st.ready && dupDecks.includes(picker.value)) {
        chip.textContent = "Đã có trong deck này";
        chip.className = "chip warn";
        chip.title = `“${term}” đã có trong deck ${picker.value}: Anki sẽ không lưu thẻ trùng. Chọn deck khác bằng 📚 nếu muốn lưu thêm.`;
      } else if (st.ready && dupDecks.length) {
        const more = dupDecks.length > 1 ? ` +${dupDecks.length - 1}` : "";
        chip.textContent = `Đã có ở ${deckLeaf(dupDecks[0])}${more}`;
        chip.className = "chip warn";
        chip.title = `“${term}” đã có trong: ${dupDecks.join(", ")}. Vẫn lưu được vào deck đang chọn.`;
      } else if (st.ready) {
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
    }
    send({ type: "anki-status", term }).then((res) => {
      const st = res?.result;
      if (!st) return;
      ankiState = st;
      dupDecks = st.dupDecks || [];
      picker.setDecks(st.decks);
      showChip();
    });

    async function explain() {
      explainBtn.disabled = true;
      explainBtn.textContent = "…";
      setStatus("");
      const res = await send({ type: "explain", term, sentence });
      explainBtn.disabled = false;
      explainBtn.textContent = "✨ AI";
      if (res?.ok) {
        const r = res.result;
        // Explanation: added after what the user typed. ("meaning" = answer of an older background.)
        const explained = r.explain ?? r.meaning;
        if (explained) note.value = note.value.trim() ? `${note.value.trim()}\n${explained}` : explained;
        // Other fields: only fill what the user left empty.
        const fill = (el, v) => {
          if (v && !el.value.trim()) el.value = v;
        };
        fill(ipa, r.ipa);
        fill(pos, r.pos);
        fill(example, r.example);
        fill(synonyms, r.synonyms);
        fill(antonyms, r.antonyms);
        fill(colloc, r.collocations);
        fill(family, r.family);
        fill(technote, r.techNote);
        fitIpa();
        if (!r.antonyms && !antonyms.value.trim()) antonyms.placeholder = "Không có từ trái nghĩa phù hợp.";
        tabs.refreshDots();
        panes.renderAll();
        grow();
      } else {
        setStatus(res?.error || "Lỗi không xác định");
      }
    }

    // 🔊: the service worker fetches (or reuses) the mp3 and plays it off-page.
    // data-say: "term" (header), "example" (tab Ví dụ), "word" (a synonym / family word, read like a term).
    async function speak(btn) {
      const say = btn.dataset.say;
      const text = say === "term" ? term : say === "example" ? example.value : btn.dataset.text || "";
      if (!text.trim()) {
        setStatus("Chưa có câu ví dụ để đọc.");
        return;
      }
      const label = btn.textContent;
      btn.disabled = true;
      btn.textContent = "…";
      setStatus("");
      const res = await send({ type: "speak", text, kind: say === "example" ? "example" : "term" });
      btn.disabled = false;
      btn.textContent = label;
      if (!res?.ok) setStatus(res?.error || "Không đọc được");
    }
    // The tab buttons are redrawn with the read cards, so one listener for all.
    root.addEventListener("click", (e) => {
      const b = e.target.closest(".spk");
      if (b && !b.disabled) speak(b);
    });

    async function save() {
      if (saveBtn.disabled) return;
      saveBtn.disabled = true;
      saveBtn.textContent = "Đang lưu…";
      setStatus("");
      const res = await send({
        type: "save",
        term,
        ipa: ipa.value,
        pos: pos.value,
        note: note.value,
        techNote: technote.value,
        example: example.value,
        synonyms: synonyms.value,
        antonyms: antonyms.value,
        collocations: colloc.value,
        family: family.value,
        deck: picker.value,
        sentence,
        url: location.href,
        title: document.title
      });
      if (!res?.ok) {
        saveBtn.disabled = false;
        saveBtn.textContent = "Lưu vào Anki";
        const dup = /duplicate/i.test(res?.error || "");
        setStatus(dup ? `“${term}” đã có trong deck ${picker.value}. Chọn deck khác bằng 📚 nếu muốn lưu thêm.` : res?.error || "Lỗi không xác định");
        return;
      }
      const r = res.result;
      msg.onSaved?.();
      const into = r.deckName ? ` vào ${deckLeaf(r.deckName)}` : "";
      if (r.queued) {
        showToast({ icon: "⏱", cls: "warn", text: `Anki tắt · đã lưu tạm “${term}”${into} (${r.pending} thẻ chờ)`, undo: { queueId: r.queueId } });
        return;
      }
      const saved = `Đã lưu “${term}”${into}`;
      const t = showToast({ icon: "✓", cls: "ok", text: r.audioPending ? `${saved} · đang thêm âm thanh…` : saved, undo: { noteId: r.noteId } });
      if (!r.audioPending) return;
      onSaveAudio = ({ noteId, error }) => {
        if (noteId !== r.noteId || t.undoing) return;
        onSaveAudio = null;
        t.msg.textContent = error ? `${saved}, thiếu âm thanh: ${error}` : `${saved} 🔊`;
        if (error) t.ico.className = "ico warn";
      };
    }

    function showToast({ icon, cls, text, undo }) {
      const { toast, ico, msg, undoBtn, x } = UI.toastElement({ icon, cls, text });
      const state = { msg, ico, undoing: false };
      box.replaceWith(toast);
      sizeWatch.disconnect();
      shown = toast;
      sizeWatch.observe(toast);
      relayout();
      makeDraggable(host, toast, null, remember);

      // Auto-close after the time set in Options; hovering keeps it open.
      const toastMs = ui.toastSeconds * 1000;
      let timer = setTimeout(close, toastMs);
      toast.addEventListener("mouseenter", () => clearTimeout(timer));
      toast.addEventListener("mouseleave", () => (timer = setTimeout(close, 2000)));
      x.addEventListener("click", close);
      undoBtn.addEventListener("click", async () => {
        clearTimeout(timer);
        state.undoing = true;
        undoBtn.remove();
        msg.textContent = "Đang hoàn tác…";
        const res = await send({ type: "undo", ...undo });
        msg.textContent = res?.ok ? `Đã hoàn tác “${term}”` : res?.error || "Không hoàn tác được";
        ico.textContent = res?.ok ? "↺" : "!";
        timer = setTimeout(close, res?.ok ? 1500 : toastMs);
      });
      return state;
    }

    explainBtn.addEventListener("click", explain);
    saveBtn.addEventListener("click", save);
    $(".x").addEventListener("click", close);
    root.addEventListener("keydown", (e) => {
      e.stopPropagation(); // keep page shortcuts from firing while typing
      if (e.key === "Escape") close();
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
    });
    box.tabIndex = -1; // focus inside the dialog so Esc / Ctrl+Enter work without editing
    box.focus({ preventScroll: true });
    if (autoSpeak && canSpeak && !closed) speak(termSpeak);
    if (autoExplain && canExplain && !closed) explain();
  }

  // ---- Passage translation (lib/passage-ui.js): a large box in the middle of the screen ----
  function openPassage(msg, text, rect) {
    const base = { ...UI_FALLBACK, ...msg.ui };
    const width = Math.min(720, Math.max(520, Math.round(base.popupWidth * 1.7)));
    const ui = { ...base, popupWidth: width };
    const host = document.createElement("div");
    host.id = HOST_ID;
    host.style.cssText = "all:initial;position:fixed;z-index:2147483647;top:-9999px;left:0;";
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = PUI.passageMarkup();
    UI.applyUi(host, ui);
    document.documentElement.appendChild(host);
    const box = root.querySelector(".box");

    let moved = false;
    let shown = box;
    const relayout = () => {
      if (!moved && host.isConnected && host.style.display !== "none") {
        place(host, shown, rect, shown === box ? width : base.popupWidth, shown === box);
      }
    };
    const sizeWatch = new ResizeObserver(relayout);
    sizeWatch.observe(box);
    addEventListener("resize", relayout);
    makeDraggable(host, box, () => (moved = true));

    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      sizeWatch.disconnect();
      removeEventListener("resize", relayout);
      host.remove();
    };

    // ➕ on a term: the passage steps aside for the usual word dialog and comes back when it closes.
    function addWord(w) {
      host.id = PARKED_ID;
      host.style.display = "none";
      openDialog({
        ...msg,
        mode: "",
        word: w.word,
        sentence: w.sentence,
        rect: w.rect,
        prefill: { ipa: w.ipa, pos: w.meaning ? `${w.pos ? w.pos + ": " : ""}${w.meaning}` : "" },
        autoExplain: msg.canExplain, // the word gets its full explanation
        autoSpeak: false,
        onSaved: w.markSaved,
        onClose: () => {
          if (closed || !host.isConnected || document.getElementById(HOST_ID)) return;
          host.id = HOST_ID;
          host.style.display = "";
          relayout();
          box.focus({ preventScroll: true });
        }
      });
    }

    function showSaved(r) {
      const into = r.deckName ? ` vào ${deckLeaf(r.deckName)}` : "";
      const text = r.queued ? `Anki tắt · đã lưu tạm đoạn văn${into} (${r.pending} thẻ chờ)` : `Đã lưu đoạn văn${into}`;
      const { toast, ico, msg: m, undoBtn, x } = UI.toastElement({ icon: r.queued ? "⏱" : "✓", cls: r.queued ? "warn" : "ok", text });
      box.replaceWith(toast);
      sizeWatch.disconnect();
      shown = toast;
      sizeWatch.observe(toast);
      relayout();
      makeDraggable(host, toast, () => (moved = true));
      const toastMs = base.toastSeconds * 1000;
      let timer = setTimeout(close, toastMs);
      toast.addEventListener("mouseenter", () => clearTimeout(timer));
      toast.addEventListener("mouseleave", () => (timer = setTimeout(close, 2000)));
      x.addEventListener("click", close);
      undoBtn.addEventListener("click", async () => {
        clearTimeout(timer);
        undoBtn.remove();
        m.textContent = "Đang hoàn tác…";
        const res = await send({ type: "undo", ...(r.queued ? { queueId: r.queueId } : { noteId: r.noteId }) });
        m.textContent = res?.ok ? "Đã hoàn tác thẻ đoạn văn" : res?.error || "Không hoàn tác được";
        ico.textContent = res?.ok ? "↺" : "!";
        timer = setTimeout(close, res?.ok ? 1500 : toastMs);
      });
    }

    PUI.setupPassage(root, {
      text,
      canExplain: msg.canExplain,
      canSpeak: msg.canSpeak,
      deck: msg.deck,
      decks: msg.decks,
      send,
      url: location.href,
      title: document.title,
      maxHeight: { translation: Math.round(ui.noteMaxHeight * 1.4), terms: Math.round(ui.exampleMaxHeight * 1.4) },
      onAddWord: addWord,
      onSaved: showSaved,
      onClose: close,
      onResize: relayout
    });
    relayout();
    box.focus({ preventScroll: true });
  }
})();
