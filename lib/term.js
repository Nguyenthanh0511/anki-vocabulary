// What the dialog can explain: a word or a short phrase, not a sentence or a passage.
// Loaded by the service worker (importScripts) and injected before content.js, possibly
// more than once into the same page, hence "var" (re-declaring a const would throw).
var TERM_MAX_WORDS = 8;
var TERM_MAX_CHARS = 80;

// → "" when the selection is fine, otherwise a message for the user (Vietnamese).
var termProblem = function termProblem(term) {
  const t = String(term || "").trim().replace(/\s+/g, " ");
  if (!t) return "Hãy bôi đen một từ hoặc cụm từ trước.";
  const words = t.split(" ").length;
  // A sentence end followed by more text: "… cluster. You can …"
  const sentences = /[.!?;]\s+\S/.test(t);
  if (words > TERM_MAX_WORDS || t.length > TERM_MAX_CHARS || sentences) {
    const size = sentences ? `nhiều câu, ${words} từ` : `${words} từ, ${t.length} ký tự`;
    return (
      `Đoạn bôi đen quá dài (${size}). Extension chỉ giải thích một từ hoặc cụm từ ngắn ` +
      `(tối đa ${TERM_MAX_WORDS} từ), chưa dịch được cả câu hay đoạn văn. Hãy bôi đen lại một từ hoặc cụm từ.`
    );
  }
  return "";
};
