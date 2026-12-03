// Content script on every page (manifest "content_scripts"): a small extension icon appears
// just after selected text; clicking it opens the save dialog, like Alt+Shift+T.
// It only watches selections on the page; nothing is sent anywhere until the icon is clicked.
// Turned off by the "selectionIcon" setting (Options → Giao diện).
(() => {
  if (window.__ankiSelectionIcon) return;
  window.__ankiSelectionIcon = true;

  const SIZE = 26;
  const GAP = 4;
  const MAX_CHARS = 120; // longer selections are paragraphs, not terms
  const DIALOG_ID = "anki-devops-saver-host"; // the save dialog (content.js)
  // Same drawing as icons/icon.svg.
  const SVG = `<svg viewBox="0 0 128 128" width="20" height="20" aria-hidden="true">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#388bfd"/><stop offset="1" stop-color="#1f6feb"/></linearGradient></defs>
    <rect x="4" y="4" width="120" height="120" rx="26" fill="url(#g)"/>
    <rect x="24" y="38" width="80" height="60" rx="10" fill="#0d419d"/>
    <rect x="24" y="34" width="80" height="60" rx="10" fill="#fff"/>
    <path d="M40 50L56 64L40 78M64 78L86 78" fill="none" stroke="#1f6feb" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

  let enabled = true;
  chrome.storage.local.get("selectionIcon").then(({ selectionIcon }) => (enabled = selectionIcon !== false));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes.selectionIcon) return;
    enabled = changes.selectionIcon.newValue !== false;
    if (!enabled) hide();
  });

  let host = null;
  let selectedText = "";

  function ensureHost() {
    if (host?.isConnected) return host;
    host = document.createElement("div");
    host.id = "anki-devops-saver-icon";
    host.style.cssText = "all:initial;position:fixed;z-index:2147483647;display:none;";
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>
      button{all:initial;box-sizing:border-box;display:flex;align-items:center;justify-content:center;
        width:${SIZE}px;height:${SIZE}px;border-radius:7px;background:#fff;border:1px solid #d0d7de;
        box-shadow:0 2px 8px rgba(0,0,0,.18);cursor:pointer;transition:transform .08s}
      button:hover{transform:scale(1.1);border-color:#1f6feb}
    </style><button title="Lưu vào Anki (Alt+Shift+T)" aria-label="Lưu vào Anki">${SVG}</button>`;
    const btn = root.querySelector("button");
    // Keep the selection: content.js reads it (sentence, position) when the dialog opens.
    btn.addEventListener("mousedown", (e) => e.preventDefault());
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const text = selectedText;
      hide();
      chrome.runtime.sendMessage({ type: "open-from-icon", text }).catch(() => {});
    });
    document.documentElement.appendChild(host);
    return host;
  }

  function hide() {
    if (host) host.style.display = "none";
  }

  const inEditable = (node) => {
    const el = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
    return !!el?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
  };

  function showForSelection() {
    if (!enabled || document.getElementById(DIALOG_ID)) return hide();
    const sel = getSelection();
    const text = sel?.toString().trim().replace(/\s+/g, " ") || "";
    if (!text || text.length > MAX_CHARS || !sel.rangeCount || inEditable(sel.anchorNode)) return hide();
    const range = sel.getRangeAt(0);
    const rects = range.getClientRects();
    const r = rects.length ? rects[rects.length - 1] : range.getBoundingClientRect(); // end of the selection
    if (!r.width && !r.height) return hide();
    selectedText = text;
    const h = ensureHost();
    const left = Math.max(GAP, Math.min(r.right + GAP, innerWidth - SIZE - GAP));
    const top = r.bottom + GAP + SIZE <= innerHeight - GAP ? r.bottom + GAP : Math.max(GAP, r.top - GAP - SIZE);
    Object.assign(h.style, { left: Math.round(left) + "px", top: Math.round(top) + "px", display: "block" });
  }

  const onIcon = (e) => !!host && e.composedPath().includes(host);
  document.addEventListener("mouseup", (e) => {
    if (e.button === 0 && !onIcon(e)) setTimeout(showForSelection, 0);
  }, true);
  document.addEventListener("keyup", (e) => {
    if (e.shiftKey || e.key === "Shift") setTimeout(showForSelection, 0); // selection by keyboard
  }, true);
  document.addEventListener("mousedown", (e) => {
    if (!onIcon(e)) hide();
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hide();
  }, true);
  document.addEventListener("selectionchange", () => {
    if (getSelection()?.isCollapsed) hide();
  });
  addEventListener("scroll", hide, true);
  addEventListener("resize", hide);
})();
