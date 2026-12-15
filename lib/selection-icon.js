// Content script on every page (manifest "content_scripts"): what happens when text is selected.
// Setting "selectionMode" (Options → Giao diện):
//   "popup" — selecting a word or short phrase with the mouse opens the save dialog at once
//             (keyboard selections get the small icon instead, so Shift+arrows do not pop up);
//   "icon"  — a small extension icon appears after the selection; clicking it opens the dialog;
//   "off"   — nothing (the dialog still opens with Alt+Shift+T or the right-click menu).
// Setting "passageMode" does the same for a sentence or passage (0.23.0), which gets the
// translation dialog: "icon" (default) a small "Dịch" button | "popup" | "off".
// It only watches selections on the page; nothing is sent anywhere until the dialog opens.
// lib/term.js (loaded before this file) decides what counts as a word or short phrase.
(() => {
  if (window.__ankiSelectionIcon) return;
  window.__ankiSelectionIcon = true;

  const SIZE = 26;
  const GAP = 4;
  // Longer than a passage can be (PASSAGE_MAX_CHARS): still a button, the dialog then says it is too long.
  const MAX_CHARS = 20000; // beyond that (a whole page): nothing
  const DIALOG_ID = "anki-devops-saver-host"; // the save dialog and its notices (content.js)
  // Same drawing as icons/icon.svg.
  const SVG = `<svg viewBox="0 0 128 128" width="20" height="20" aria-hidden="true">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#388bfd"/><stop offset="1" stop-color="#1f6feb"/></linearGradient></defs>
    <rect x="4" y="4" width="120" height="120" rx="26" fill="url(#g)"/>
    <rect x="24" y="38" width="80" height="60" rx="10" fill="#0d419d"/>
    <rect x="24" y="34" width="80" height="60" rx="10" fill="#fff"/>
    <path d="M40 50L56 64L40 78M64 78L86 78" fill="none" stroke="#1f6feb" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

  // "selectionIcon" (boolean, before 0.20.0) is still read: false meant "off".
  const MODES = ["popup", "icon", "off"];
  const modeOf = ({ selectionMode, selectionIcon }) =>
    MODES.includes(selectionMode) ? selectionMode : selectionIcon === false ? "off" : "popup";
  // Unset: off for whoever turned the word icon off, else the button (same rule as loadSettings).
  const passageModeOf = (st, word) => (MODES.includes(st.passageMode) ? st.passageMode : word === "off" ? "off" : "icon");
  let mode = "popup";
  let passageMode = "icon";
  const loadMode = () =>
    chrome.storage.local.get(["selectionMode", "selectionIcon", "passageMode"]).then((st) => {
      mode = modeOf(st);
      passageMode = passageModeOf(st, mode);
      hide();
    });
  loadMode();
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && (changes.selectionMode || changes.selectionIcon || changes.passageMode)) loadMode();
  });

  let host = null;
  let selectedText = "";
  let lastOpened = ""; // the selection that last opened the dialog by itself (not again on a click inside it)

  function ensureHost() {
    if (host?.isConnected) return host;
    host = document.createElement("div");
    host.id = "anki-devops-saver-icon";
    host.style.cssText = "all:initial;position:fixed;z-index:2147483647;display:none;";
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>
      button{all:initial;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:4px;
        min-width:${SIZE}px;height:${SIZE}px;border-radius:7px;background:#fff;border:1px solid #d0d7de;
        box-shadow:0 2px 8px rgba(0,0,0,.18);cursor:pointer;transition:transform .08s;
        font:600 12px/1 system-ui,sans-serif;color:#0969da;white-space:nowrap}
      button:hover{transform:scale(1.1);border-color:#1f6feb}
      button.passage{padding:0 8px 0 6px}
      button .t{display:none}
      button.passage .t{display:inline}
      button.passage svg{width:16px;height:16px}
    </style><button>${SVG}<span class="t">Dịch</span></button>`;
    const btn = root.querySelector("button");
    // Keep the selection: content.js reads it (sentence, position) when the dialog opens.
    btn.addEventListener("mousedown", (e) => e.preventDefault());
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const text = selectedText;
      hide();
      openDialog(text);
    });
    document.documentElement.appendChild(host);
    return host;
  }

  function hide() {
    if (host) host.style.display = "none";
  }

  // The dialog itself is injected by the service worker; if that fails (no access to the page),
  // say so next to the selection instead of doing nothing.
  function openDialog(text) {
    const rect = getSelection()?.rangeCount ? getSelection().getRangeAt(0).getBoundingClientRect() : null;
    chrome.runtime
      .sendMessage({ type: "open-from-icon", text })
      .then((res) => {
        if (res && res.ok === false) showError(res.error, rect);
      })
      .catch(() => {}); // extension reloaded: this old script can no longer reach it
  }

  let errorBox = null;
  function showError(text, rect) {
    errorBox?.remove();
    errorBox = document.createElement("div");
    errorBox.style.cssText = "all:initial;position:fixed;z-index:2147483647;";
    const root = errorBox.attachShadow({ mode: "open" });
    root.innerHTML = `<style>div{font:13px/1.45 system-ui,sans-serif;max-width:340px;padding:8px 12px;border-radius:8px;
      background:#fff8c5;border:1px solid #d4a72c;color:#3b2f00;box-shadow:0 4px 16px rgba(0,0,0,.18);cursor:pointer}</style><div role="alert"></div>`;
    root.querySelector("div").textContent = "⚠ " + (text || "Không mở được hộp thoại.");
    const left = Math.max(8, Math.min(rect?.left ?? 16, innerWidth - 356));
    const top = rect ? Math.min(rect.bottom + 8, innerHeight - 90) : 16;
    Object.assign(errorBox.style, { left: left + "px", top: Math.max(8, top) + "px" });
    errorBox.addEventListener("click", () => errorBox?.remove());
    document.documentElement.appendChild(errorBox);
    const box = errorBox;
    setTimeout(() => box.remove(), 9000);
  }

  const inEditable = (node) => {
    const el = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
    return !!el?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
  };

  // The current page selection → { text, rect, sig } or null (empty, too long, in a text field).
  function currentSelection() {
    const sel = getSelection();
    const text = sel?.toString().trim().replace(/\s+/g, " ") || "";
    if (!text || text.length > MAX_CHARS || !sel.rangeCount || inEditable(sel.anchorNode)) return null;
    const range = sel.getRangeAt(0);
    const rects = range.getClientRects();
    const rect = rects.length ? rects[rects.length - 1] : range.getBoundingClientRect(); // end of the selection
    if (!rect.width && !rect.height) return null;
    return { text, rect, sig: `${text}|${Math.round(rect.left + scrollX)},${Math.round(rect.top + scrollY)}` };
  }

  // passage: the "Dịch" button (translation) instead of the square icon (word dialog).
  function showIcon({ text, rect: r }, passage) {
    if (document.getElementById(DIALOG_ID)) return hide();
    selectedText = text;
    const h = ensureHost();
    const btn = h.shadowRoot.querySelector("button");
    btn.classList.toggle("passage", passage);
    const label = passage ? "Dịch đoạn văn (Alt+Shift+T)" : "Lưu vào Anki (Alt+Shift+T)";
    btn.title = label;
    btn.setAttribute("aria-label", label);
    h.style.display = "block";
    const w = btn.offsetWidth || SIZE;
    const left = Math.max(GAP, Math.min(r.right + GAP, innerWidth - w - GAP));
    const top = r.bottom + GAP + SIZE <= innerHeight - GAP ? r.bottom + GAP : Math.max(GAP, r.top - GAP - SIZE);
    Object.assign(h.style, { left: Math.round(left) + "px", top: Math.round(top) + "px" });
  }

  // how: "mouse" | "keyboard"
  function onSelection(how) {
    const info = currentSelection();
    if (!info) {
      lastOpened = "";
      return hide();
    }
    // A word or short phrase follows selectionMode; a sentence or passage follows passageMode.
    const passage = isPassage(info.text);
    const m = passage ? passageMode : mode;
    if (m === "off") return hide();
    if (m === "popup" && how === "mouse") {
      hide();
      if (info.sig === lastOpened) return; // clicked inside the selection that is already open
      lastOpened = info.sig;
      openDialog(info.text);
      return;
    }
    showIcon(info, passage);
  }

  // Events from inside our own icon, dialog or notice are not page selections.
  const ours = (e) => e.composedPath().some((n) => n === host || n?.id === DIALOG_ID);
  document.addEventListener("mouseup", (e) => {
    if (e.button === 0 && !ours(e)) setTimeout(() => onSelection("mouse"), 0);
  }, true);
  document.addEventListener("keyup", (e) => {
    if ((e.shiftKey || e.key === "Shift") && !ours(e)) setTimeout(() => onSelection("keyboard"), 0); // selection by keyboard
  }, true);
  document.addEventListener("mousedown", (e) => {
    if (!ours(e)) hide();
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hide();
  }, true);
  document.addEventListener("selectionchange", () => {
    if (getSelection()?.isCollapsed) {
      lastOpened = "";
      hide();
    }
  });
  addEventListener("scroll", hide, true);
  addEventListener("resize", hide);
})();
