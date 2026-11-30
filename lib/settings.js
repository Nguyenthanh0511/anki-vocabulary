// Shared defaults + loader. Used by background.js (importScripts) and options.html.
const DEFAULT_SETTINGS = {
  ankiUrl: "http://127.0.0.1:8765",
  deckName: "DevOps Vocab",
  modelName: "Basic",
  frontField: "Front",
  backField: "Back",
  baseTags: "devops",
  // AI explanation (optional). API keys live in chrome.storage.local only.
  provider: "claude", // "claude" | "deepseek"
  anthropicApiKey: "",
  claudeModel: "claude-opus-5-5",
  deepseekApiKey: "",
  deepseekModel: "deepseek-flash",
  autoExplain: false
};

function activeApiKey(s) {
  return s.provider === "deepseek" ? s.deepseekApiKey : s.anthropicApiKey;
}

async function loadSettings() {
  const stored = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
  return { ...DEFAULT_SETTINGS, ...stored };
}
