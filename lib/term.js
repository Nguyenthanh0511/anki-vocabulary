// What the dialog can explain: a word or a short phrase, not a sentence or a passage.
// Longer selections go to the passage translation (0.23.0) instead, up to PASSAGE_MAX_CHARS.
// Loaded by the service worker (importScripts), the content script on every page and the
// popup, and injected before content.js, possibly more than once into the same page, hence
// "var" (re-declaring a const would throw).
var TERM_MAX_WORDS = 8;
var TERM_MAX_CHARS = 80;
var PASSAGE_MAX_CHARS = 1500;

// → "" when the selection is fine, otherwise a message for the user (Vietnamese).
var termProblem = function termProblem(term) {
  const t = String(term || "").trim().replace(/\s+/g, " ");
  if (!t) return "Hãy bôi đen một từ, cụm từ hoặc đoạn văn trước.";
  const words = t.split(" ").length;
  // A sentence end followed by more text: "… cluster. You can …"
  const sentences = /[.!?;]\s+\S/.test(t);
  if (words > TERM_MAX_WORDS || t.length > TERM_MAX_CHARS || sentences) {
    const size = sentences ? `nhiều câu, ${words} từ` : `${words} từ, ${t.length} ký tự`;
    return (
      `Đoạn bôi đen quá dài (${size}). Extension chỉ giải thích một từ hoặc cụm từ ngắn ` +
      `(tối đa ${TERM_MAX_WORDS} từ). Hãy bôi đen lại một từ hoặc cụm từ.`
    );
  }
  return "";
};

// A sentence or a passage (too long to be a term): it gets the translation dialog.
var isPassage = function isPassage(text) {
  return !!String(text || "").trim() && !!termProblem(text);
};

// Selected text kept with its paragraphs: spaces collapsed inside a line, at most one blank
// line between paragraphs.
var cleanPassage = function cleanPassage(text) {
  return String(text || "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/[ \t ]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

// → "" when the passage can be translated, otherwise a message for the user.
var passageProblem = function passageProblem(text) {
  const t = cleanPassage(text);
  if (!t) return "Hãy bôi đen một câu hoặc đoạn văn trước.";
  if (t.length > PASSAGE_MAX_CHARS) {
    return (
      `Đoạn bôi đen quá dài để dịch (${t.length.toLocaleString("vi-VN")} ký tự, tối đa ` +
      `${PASSAGE_MAX_CHARS.toLocaleString("vi-VN")}). Hãy bôi đen ít lại, khoảng một hai đoạn văn.`
    );
  }
  return "";
};
