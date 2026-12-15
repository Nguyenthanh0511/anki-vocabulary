// Reading the dialog fields (plain text, one item per line) for display: the read views of
// the dialog tabs (lib/dialog-ui.js) and the back of the Anki card (background.js).
// Loaded by the service worker (importScripts), the Options page, and injected before
// content.js, possibly more than once into the same page, hence "var".

// "We added a taint. (Chúng tôi thêm taint.)" → { en: "We added a taint.", vi: "Chúng tôi thêm taint." }
// Same split as exampleEnglish() in lib/tts.js (what 🔊 reads). A second line also counts as translation.
var parseExample = function parseExample(text) {
  const lines = String(text || "").split("\n").map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return { en: "", vi: "" };
  const unwrap = (s) => s.replace(/^\((.*)\)$/, "$1").trim();
  let en = lines[0];
  const vi = lines.slice(1).map(unwrap);
  const m = en.match(/^(.*?)\s*\(([^()]*)\)$/);
  if (m && m[1].trim()) {
    en = m[1].trim();
    vi.unshift(m[2].trim());
  }
  return { en, vi: vi.filter(Boolean).join(" ") };
};

// "deployment /dɪˈplɔɪmənt/ (N) – sự triển khai" → { word, ipa, pos, meaning }; every part but
// the word is optional ("mark – đánh dấu", "roll back /rəʊl bæk/"). "-" works like "–".
var parseWordLines = function parseWordLines(text) {
  return String(text || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      let rest = line;
      let meaning = "";
      const d = rest.match(/^(.*?)(?:^|\s+)[–—-]\s+(.*)$/); // first " – " (a hyphen inside a word is kept)
      if (d) {
        rest = d[1];
        meaning = d[2].trim();
      }
      let pos = "";
      const p = rest.match(/\s*\(([A-Za-z]{1,6})\)\s*$/);
      if (p) {
        pos = p[1];
        rest = rest.slice(0, p.index);
      }
      let ipa = "";
      const i = rest.match(/\s*(\/[^/]+\/)\s*$/);
      if (i) {
        ipa = i[1];
        rest = rest.slice(0, i.index);
      }
      return { word: rest.trim(), ipa, pos, meaning };
    })
    .filter((w) => w.word);
};

// Word family in a fixed order of parts of speech (N, V, Adj, Adv, then the rest as given).
var FAMILY_ORDER = ["N", "V", "Adj", "Adv"];
var sortFamily = function sortFamily(words) {
  const rank = (w) => {
    const r = FAMILY_ORDER.indexOf(w.pos);
    return r < 0 ? FAMILY_ORDER.length : r;
  };
  return words.map((w, i) => ({ w, i })).sort((a, b) => rank(a.w) - rank(b.w) || a.i - b.i).map((x) => x.w);
};

// Where the term's stem sits in a related word, for underlining: deploy / deployment → { start: 0, len: 6 },
// taint / untainted → { start: 2, len: 5 }. The longest prefix of the term (3+ letters) found in the word; null if none.
var commonRoot = function commonRoot(word, term) {
  const w = String(word || "").toLowerCase();
  const t = String(term || "").toLowerCase().trim();
  for (let k = t.length; k >= 3; k--) {
    const start = w.indexOf(t.slice(0, k));
    if (start >= 0) return { start, len: k };
  }
  return null;
};

// A passage cut into pieces where the listed terms occur (whole words, any case, longest term
// first), for highlighting in the translation dialog and in bold on the card front:
// ("Drain the node first", ["drain"]) → [{ text: "Drain", hit: true }, { text: " the node first", hit: false }].
// A term in dictionary form ("evict") also matches simple inflections in the passage ("evicts", "evicted").
var termPieces = function termPieces(text, words) {
  const s = String(text || "");
  const list = [...new Set((words || []).map((w) => String(w || "").trim()).filter((w) => w.length >= 2))]
    .sort((a, b) => b.length - a.length)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+") + "(?:e?s|e?d|ing)?");
  if (!list.length || !s) return s ? [{ text: s, hit: false }] : [];
  const re = new RegExp(`(?<![\\w'-])(?:${list.join("|")})(?![\\w'-])`, "gi");
  const out = [];
  let last = 0;
  for (const m of s.matchAll(re)) {
    if (m.index > last) out.push({ text: s.slice(last, m.index), hit: false });
    out.push({ text: m[0], hit: true });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ text: s.slice(last), hit: false });
  return out;
};

// ---- Anki decks (deck picker in the dialog, background.js) ----

// "  DevOps ::  Linux " → "DevOps::Linux"; "" when nothing is left. Anki nests decks with "::".
var normalizeDeck = function normalizeDeck(name) {
  return String(name || "")
    .split("::")
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("::")
    .slice(0, 150);
};

// Last part of a nested deck name: "DevOps::Kubernetes" → "Kubernetes".
var deckLeaf = function deckLeaf(name) {
  return String(name || "").split("::").pop();
};

// Deck names for the picker: unique, sorted as Anki's deck list (parents before their subdecks),
// each with its nesting depth and the label to show → [{ name, leaf, depth }]. extra (e.g. a new deck) is added if missing.
var deckTree = function deckTree(names, ...extra) {
  const all = [...new Set([...(names || []), ...extra].map(normalizeDeck).filter(Boolean))];
  const key = (n) => n.split("::").map((p) => p.toLowerCase());
  all.sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    for (let i = 0; i < Math.min(ka.length, kb.length); i++) {
      const c = ka[i].localeCompare(kb[i]);
      if (c) return c;
    }
    return ka.length - kb.length;
  });
  // Nested under the closest ancestor that is in the list; with none, the full name at the top
  // ("English::IELTS" alone must not look like a subdeck of the deck above it).
  const depth = new Map();
  return all.map((name) => {
    const parts = name.split("::");
    for (let k = parts.length - 1; k > 0; k--) {
      const parent = parts.slice(0, k).join("::");
      if (depth.has(parent)) {
        depth.set(name, depth.get(parent) + 1);
        return { name, leaf: parts.slice(k).join("::"), depth: depth.get(name) };
      }
    }
    depth.set(name, 0);
    return { name, leaf: name, depth: 0 };
  });
};
