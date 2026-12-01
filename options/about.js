// Category "Giới thiệu": version and the current keyboard shortcut.
import { $ } from "./core.js";

$("version").textContent = chrome.runtime.getManifest().version;

export async function renderShortcut() {
  const cmds = await chrome.commands.getAll();
  const cmd = cmds.find((c) => c.name === "save-to-anki");
  $("shortcut").textContent = cmd?.shortcut || "(chưa đặt)";
}

// chrome:// pages cannot be opened by a plain link.
$("openShortcuts").addEventListener("click", () => chrome.tabs.create({ url: "chrome://extensions/shortcuts" }));
