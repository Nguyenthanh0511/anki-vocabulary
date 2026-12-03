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
