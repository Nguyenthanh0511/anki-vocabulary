// Shared defaults + loader. Used by background.js (importScripts) and options.html.

// Popup look (Options → "Giao diện hộp thoại"): range and default of each slider.
const UI_LIMITS = {
  popupWidth: { min: 280, max: 600, step: 10, def: 340 },
  fontSize: { min: 12, max: 20, step: 1, def: 14 },
  noteMaxHeight: { min: 100, max: 500, step: 10, def: 220 },
  exampleMaxHeight: { min: 60, max: 300, step: 10, def: 120 },
  toastSeconds: { min: 2, max: 15, step: 1, def: 4 }
};

const DEFAULT_SETTINGS = {
  ankiUrl: "http://127.0.0.1:8765",
  deckName: "DevOps Vocab",
  modelName: "Basic",
  frontField: "Front",
  backField: "Back",
  // Optional field for the context explanation + tech note; "" keeps them on the back.
  extraField: "",
  baseTags: "devops",
  // AI explanation (optional). API keys live in chrome.storage.local only.
  provider: "claude", // "claude" | "deepseek"
  anthropicApiKey: "",
  claudeModel: "claude-opus-5-5",
  deepseekApiKey: "",
  deepseekModel: "deepseek-flash",
  autoExplain: false,
  // Pronunciation (optional): OpenAI TTS.
  openaiApiKey: "",
  ttsModel: "tts-1",
  ttsVoice: "coral",
  ttsSaveToCard: true,
  ttsSaveMode: "always", // "always": make missing sounds on save | "heard": only sounds heard with 🔊
  ttsAutoPlay: false,
  // Popup look. The dragged position itself lives in "popupPosition", outside the settings.
  theme: "auto", // "auto" | "light" | "dark"
  rememberPosition: false,
  // What selecting text does (lib/selection-icon.js reads this key directly):
  // "popup" open the dialog at once | "icon" small icon to click | "off" nothing.
  selectionMode: "popup",
  // Selecting a sentence or a passage (0.23.0): "icon" a small "Dịch" button to click |
  // "popup" open the translation at once | "off" nothing. Unset: "off" if selectionMode is "off".
  passageMode: "icon",
  ...Object.fromEntries(Object.entries(UI_LIMITS).map(([k, v]) => [k, v.def]))
};

// Popup look with every number clamped to its range (storage may hold anything).
function uiSettings(s) {
  const ui = {
    theme: ["light", "dark"].includes(s.theme) ? s.theme : "auto",
    rememberPosition: !!s.rememberPosition
  };
  for (const [k, { min, max, def }] of Object.entries(UI_LIMITS)) {
    const n = Number(s[k]);
    ui[k] = Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
  }
  return ui;
}

function activeApiKey(s) {
  return s.provider === "deepseek" ? s.deepseekApiKey : s.anthropicApiKey;
}

async function loadSettings() {
  const { selectionIcon, ...stored } = await chrome.storage.local.get([...Object.keys(DEFAULT_SETTINGS), "selectionIcon"]);
  // Before 0.20.0 a checkbox "selectionIcon": unticked meant no icon → "off".
  if (!stored.selectionMode && selectionIcon === false) stored.selectionMode = "off";
  // Whoever turned the selection icon off does not get the new "Dịch" button either.
  if (!stored.passageMode && stored.selectionMode === "off") stored.passageMode = "off";
  return { ...DEFAULT_SETTINGS, ...stored };
}
