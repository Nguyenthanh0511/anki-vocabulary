// Category "Giao diện": popup look sliders with a live preview built from the real
// dialog markup and CSS (lib/dialog-ui.js). UI_LIMITS / uiSettings / DEFAULT_SETTINGS
// come from lib/settings.js.
import { $, show, collect, onFormChange, notifyChange } from "./core.js";

const UI = globalThis.__ankiDialogUI;
const SLIDERS = Object.keys(UI_LIMITS);

// Ranges must be set before core fills the values, or they would be clamped to 0–100.
for (const k of SLIDERS) {
  const { min, max, step } = UI_LIMITS[k];
  Object.assign($(k), { min, max, step });
}

const SAMPLE = {
  term: "taint",
  sentence: "A taint allows a node to repel a set of pods that do not tolerate it.",
  note: "Đánh dấu một node để từ chối các pod không có toleration tương ứng.",
  technote: "Kubernetes: dùng để dành node riêng cho một loại workload, ví dụ node GPU.",
  example: "We added a taint to the GPU nodes. (Chúng tôi thêm taint vào các node GPU.)",
  ipa: "/teɪnt/",
  pos: "N: vết đánh dấu (node)\nV: đánh dấu, làm hỏng",
  synonyms: "mark /mɑːrk/ – đánh dấu\nflag /flæɡ/ – gắn cờ",
  antonyms: "toleration /ˌtɒləˈreɪʃn/ – sự chấp nhận (taint)",
  family: "tainted /ˈteɪntɪd/ (Adj) – bị đánh dấu\nuntainted /ʌnˈteɪntɪd/ (Adj) – không bị đánh dấu"
};

function buildPreview() {
  const dlgHost = document.createElement("div");
  const dlg = dlgHost.attachShadow({ mode: "open" });
  dlg.innerHTML = UI.dialogMarkup();
  dlg.querySelector(".term").textContent = SAMPLE.term;
  const chip = dlg.querySelector(".chip");
  chip.textContent = "Anki sẵn sàng";
  chip.className = "chip ok";
  const ctx = dlg.querySelector(".ctx");
  UI.fillContext(ctx, SAMPLE.sentence, SAMPLE.term);
  ctx.addEventListener("click", () => ctx.classList.toggle("open"));
  for (const k of ["ipa", "pos", "note", "technote", "example", "synonyms", "antonyms", "family"]) dlg.querySelector("#" + k).value = SAMPLE[k];
  dlg.querySelector("#colloc").value = "remove a taint\nnode taints and tolerations";
  dlg.addEventListener("input", growPreview);
  UI.setupTabs(dlg, growPreview).refreshDots();
  const f = collect();
  // canSpeak: show the 🔊 buttons in the preview (they do nothing here).
  UI.setupPanes(dlg, { fields: { back: f.backField || "Back", extra: (f.extraField || "").trim() }, term: SAMPLE.term, canSpeak: true, onToggle: growPreview });
  UI.setupDeckPicker(dlg, { deck: f.deckName || DEFAULT_SETTINGS.deckName });

  const toastHost = document.createElement("div");
  const tr = toastHost.attachShadow({ mode: "open" });
  tr.innerHTML = `<style>${UI.STYLE}</style>`;
  tr.append(UI.toastElement({ icon: "✓", cls: "ok", text: `Đã lưu “${SAMPLE.term}”` }).toast);

  $("preview").replaceChildren(dlgHost, toastHost);
  return { dlgHost, dlg, toastHost };
}
const preview = buildPreview();

// Same auto-grow as the real dialog, so the max-height sliders show their effect.
function growPreview() {
  const ui = uiSettings(collect());
  for (const el of preview.dlg.querySelectorAll(".pane:not([hidden]) textarea")) {
    el.style.height = "auto";
    const max = el.id === "note" ? ui.noteMaxHeight : ui.exampleMaxHeight;
    el.style.height = Math.min(el.scrollHeight + 2, max) + "px";
  }
}

function updatePreview() {
  const ui = uiSettings(collect());
  for (const k of SLIDERS) $(k + "Out").textContent = ui[k] + $(k).dataset.unit;
  UI.applyUi(preview.dlgHost, ui);
  UI.applyUi(preview.toastHost, ui);
  // The preview is measured only while the category is visible.
  if (!document.querySelector('[data-cat="giao-dien"]').hidden) growPreview();
}
onFormChange(updatePreview);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", updatePreview);

// Back to defaults on the form only; the save bar then offers to save.
$("resetUi").addEventListener("click", () => {
  for (const k of SLIDERS) $(k).value = UI_LIMITS[k].def;
  $("theme").value = DEFAULT_SETTINGS.theme;
  $("rememberPosition").checked = DEFAULT_SETTINGS.rememberPosition;
  $("selectionMode").value = DEFAULT_SETTINGS.selectionMode;
  $("passageMode").value = DEFAULT_SETTINGS.passageMode;
  notifyChange();
});

// The remembered spot lives in "popupPosition", written by the dialog when dragged.
// It is not a setting, so "Đặt lại vị trí" acts at once.
async function showPosition() {
  const { popupPosition: p } = await chrome.storage.local.get("popupPosition");
  $("resetPosition").disabled = !p;
  $("positionInfo").textContent = p
    ? `Đang nhớ: cách trái ${p.left}px, cách trên ${p.top}px.`
    : "Chưa có vị trí nào được nhớ.";
}
$("resetPosition").addEventListener("click", async () => {
  await chrome.storage.local.remove("popupPosition");
  show($("positionInfo"), "Đã đặt lại: hộp thoại sẽ mở cạnh chữ bôi đen ✓", "ok");
  $("resetPosition").disabled = true;
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.popupPosition) showPosition();
});
showPosition();

export function onShowAppearance() {
  growPreview();
}
