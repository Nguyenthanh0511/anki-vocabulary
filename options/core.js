// Options page core: binds every [data-setting] field, tracks unsaved changes, saves,
// and switches categories by URL hash. Category modules (options/*.js) build on this.
// loadSettings comes from lib/settings.js (classic script loaded before the modules).

export const $ = (id) => document.getElementById(id);

export function show(el, text, cls) {
  el.textContent = text;
  el.classList.remove("ok", "err");
  if (cls) el.classList.add(cls);
}

export function sendBg(msg) {
  return new Promise((resolve) => chrome.runtime.sendMessage(msg, resolve));
}

// ---- Fields: <input|select data-setting="key"> ----
const fields = [...document.querySelectorAll("[data-setting]")];

function read(el) {
  if (el.type === "checkbox") return el.checked;
  if (el.type === "range" || el.type === "number") return Number(el.value);
  return el.value.trim();
}

function write(el, value) {
  if (el.type === "checkbox") el.checked = !!value;
  else el.value = value ?? "";
}

export function collect() {
  const out = {};
  for (const f of fields) out[f.dataset.setting] = read(f);
  return out;
}

export function fill(settings) {
  for (const f of fields) if (f.dataset.setting in settings) write(f, settings[f.dataset.setting]);
}

// ---- Change tracking ----
let saved = {}; // form values as last loaded or saved
const changeListeners = [];

// fn() runs after any field changes (typed, or set by code via notifyChange).
export function onFormChange(fn) {
  changeListeners.push(fn);
}

export function notifyChange() {
  for (const fn of changeListeners) fn();
  refreshDirty();
}

function refreshDirty() {
  const now = collect();
  const dirtySections = new Set(
    fields.filter((f) => now[f.dataset.setting] !== saved[f.dataset.setting]).map((f) => f.closest("section").dataset.cat)
  );
  for (const a of navLinks) {
    a.querySelector(".dirty")?.toggleAttribute("hidden", !dirtySections.has(a.hash.slice(1)));
  }
  const dirty = dirtySections.size > 0;
  $("save").disabled = !dirty;
  $("revert").disabled = !dirty;
  const state = $("saveState");
  if (dirty) {
    state.textContent = "● Có thay đổi chưa lưu";
    state.className = "state dirty";
  } else if (!state.classList.contains("ok")) {
    state.textContent = "Mọi cài đặt đã được lưu.";
    state.className = "state";
  }
  return dirty;
}

document.addEventListener("input", (e) => e.target.matches?.("[data-setting]") && notifyChange());
document.addEventListener("change", (e) => e.target.matches?.("[data-setting]") && notifyChange());

async function save() {
  const values = collect();
  await chrome.storage.local.set(values);
  saved = values;
  const state = $("saveState");
  state.textContent = "Đã lưu ✓";
  state.className = "state ok";
  refreshDirty();
  setTimeout(() => {
    state.classList.remove("ok");
    refreshDirty();
  }, 2000);
}

$("save").addEventListener("click", save);
$("revert").addEventListener("click", () => {
  fill(saved);
  notifyChange();
});
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
    e.preventDefault();
    if (!$("save").disabled) save();
  }
});
addEventListener("beforeunload", (e) => {
  if (!$("save").disabled) {
    e.preventDefault();
    e.returnValue = "";
  }
});

// ---- Categories: <nav> links → <main> > <section data-cat> ----
// data-cat rather than id, so the browser does not jump-scroll to the section on load.
const sections = [...document.querySelectorAll("main > section")];
const navLinks = [...document.querySelectorAll("nav a")];
const showHooks = {};

// fn() runs each time the category is opened.
export function onShow(id, fn) {
  showHooks[id] = fn;
}

function route() {
  const target = sections.find((s) => s.dataset.cat === location.hash.slice(1)) || sections[0];
  for (const s of sections) s.hidden = s !== target;
  for (const a of navLinks) {
    if (a.hash === "#" + target.dataset.cat) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  document.title = `${target.querySelector("h1").textContent} – Anki DevOps Saver`;
  scrollTo(0, 0);
  showHooks[target.dataset.cat]?.();
}
addEventListener("hashchange", route);

// Called once by main.js after every category module has set itself up.
export async function init() {
  fill(await loadSettings());
  saved = collect(); // read back through the fields, so clamped sliders do not look "changed"
  notifyChange();
  route();
}
