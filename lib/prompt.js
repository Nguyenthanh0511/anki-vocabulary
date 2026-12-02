// Prompt and answer format shared by every explanation provider (Claude, DeepSeek).
// The model answers in JSON (EXPLAIN_SCHEMA); parseExplain turns it into the plain-text
// fields the dialog shows, one item per line so the user can still edit them.
const EXPLAIN_SYSTEM_PROMPT = `Bạn giúp một kỹ sư DevOps người Việt học thuật ngữ tiếng Anh khi đọc tài liệu kỹ thuật (Kubernetes, OpenShift, cloud, Linux, networking, lập trình).
Người dùng gửi một thuật ngữ và câu chứa nó. Trả lời bằng một object JSON duy nhất, không markdown, gồm:
- "ipa": phiên âm IPA của thuật ngữ, ví dụ "/teɪnt/". Chuỗi rỗng nếu là từ viết tắt hoặc cụm nhiều từ.
- "pos": từ loại. Phần tử đầu là từ loại đúng trong câu ngữ cảnh, sau đó tối đa 2 từ loại phổ biến khác, không lặp loại. Mỗi phần tử có "type" là chữ viết tắt: N (danh từ, kể cả cụm danh từ), V (động từ, kể cả cụm động từ), Adj, Adv, Prep, Pron, Conj, Det, Interj, Abbr (từ viết tắt); và "meaning": dịch tiếng Việt thật ngắn, tối đa ~6 từ, không giải thích.
- "meaning": dòng 1 là nghĩa ngắn gọn tiếng Việt (tối đa ~8 từ); dòng 2-3 giải thích ngắn theo đúng ngữ cảnh kỹ thuật. Nếu là thuật ngữ mà dân kỹ thuật vẫn gọi bằng tiếng Anh (pod, ingress, taint, sidecar...), giữ nguyên từ tiếng Anh và không dịch máy móc. Các dòng cách nhau bằng \\n.
- "example": một câu tiếng Anh ngắn, tự nhiên, dùng thuật ngữ đúng nghĩa trên trong ngữ cảnh kỹ thuật (khác câu ngữ cảnh), kèm bản dịch tiếng Việt trong ngoặc đơn.
- "synonyms": 2-4 từ đồng nghĩa theo nghĩa trong ngữ cảnh. Mỗi phần tử có "word", "ipa", "meaning" (tiếng Việt, tối đa ~5 từ).
- "antonyms": 0-3 từ trái nghĩa theo nghĩa trong ngữ cảnh, cùng dạng với synonyms. Không có từ trái nghĩa thật sự phù hợp thì để mảng rỗng, không bịa.`;

// Parts of speech are shown as short English labels: N, V, Adj, Adv...
const POS_TYPES = ["N", "V", "Adj", "Adv", "Prep", "Pron", "Conj", "Det", "Interj", "Abbr"];

// Labels a model (or an old answer) may still write out in full → abbreviation.
const POS_ALIASES = {
  "danh từ": "N", noun: "N", n: "N",
  "động từ": "V", verb: "V", v: "V",
  "tính từ": "Adj", adjective: "Adj", adj: "Adj",
  "trạng từ": "Adv", "phó từ": "Adv", adverb: "Adv", adv: "Adv",
  "giới từ": "Prep", preposition: "Prep", prep: "Prep",
  "đại từ": "Pron", pronoun: "Pron", pron: "Pron",
  "liên từ": "Conj", conjunction: "Conj", conj: "Conj",
  "từ hạn định": "Det", determiner: "Det", det: "Det",
  "thán từ": "Interj", interjection: "Interj", interj: "Interj",
  "từ viết tắt": "Abbr", "viết tắt": "Abbr", abbreviation: "Abbr", abbr: "Abbr", acronym: "Abbr"
};

// "cụm danh từ" / "noun phrase" / "Danh từ" → "N"; unknown labels are kept as written.
function posAbbr(label) {
  const key = String(label || "").trim().toLowerCase()
    .replace(/^cụm\s+/, "").replace(/\s+phrase$/, "").replace(/^phrasal\s+/, "");
  return POS_ALIASES[key] || String(label || "").trim();
}

const WORD_ITEM_SCHEMA = {
  type: "object",
  properties: { word: { type: "string" }, ipa: { type: "string" }, meaning: { type: "string" } },
  required: ["word", "ipa", "meaning"],
  additionalProperties: false
};

// JSON schema for structured outputs (Claude). DeepSeek gets JSON mode plus the prompt above.
const EXPLAIN_SCHEMA = {
  type: "object",
  properties: {
    ipa: { type: "string" },
    pos: {
      type: "array",
      items: {
        type: "object",
        properties: { type: { type: "string", enum: POS_TYPES }, meaning: { type: "string" } },
        required: ["type", "meaning"],
        additionalProperties: false
      }
    },
    meaning: { type: "string" },
    example: { type: "string" },
    synonyms: { type: "array", items: WORD_ITEM_SCHEMA },
    antonyms: { type: "array", items: WORD_ITEM_SCHEMA }
  },
  required: ["ipa", "pos", "meaning", "example", "synonyms", "antonyms"],
  additionalProperties: false
};

function buildExplainUserMessage(term, sentence) {
  return `Thuật ngữ: ${term}\nCâu ngữ cảnh: ${sentence || "(không có)"}`;
}

// Model answer → dialog fields (strings, one item per line):
//   { ipa, pos: "N: vết đánh dấu", meaning, example, synonyms: "mark /mɑːrk/ – đánh dấu", antonyms }
// Falls back to the old plain-text format (meaning + "Ví dụ:" line) if the answer is not JSON.
function parseExplain(text) {
  const empty = { ipa: "", pos: "", meaning: "", example: "", synonyms: "", antonyms: "" };
  const raw = String(text || "").trim();
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {
    const m = raw.match(/\{[\s\S]*\}/); // JSON wrapped in prose or a code fence
    if (m) try { data = JSON.parse(m[0]); } catch {}
  }
  if (!data || typeof data !== "object") return { ...empty, ...splitExample(raw) };

  const str = (v) => (typeof v === "string" ? v.trim() : "");
  const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
  const words = (v) =>
    list(v)
      .filter((w) => str(w.word))
      .map((w) => [str(w.word), str(w.ipa), str(w.meaning) && `– ${str(w.meaning)}`].filter(Boolean).join(" "))
      .join("\n");
  return {
    ipa: str(data.ipa),
    pos: list(data.pos)
      .filter((p) => str(p.type))
      .map((p) => (str(p.meaning) ? `${posAbbr(p.type)}: ${str(p.meaning)}` : posAbbr(p.type)))
      .join("\n"),
    meaning: str(data.meaning),
    example: str(data.example),
    synonyms: words(data.synonyms),
    antonyms: words(data.antonyms)
  };
}

// Old format: split the "Ví dụ: ..." line off a plain-text answer.
function splitExample(text) {
  const lines = String(text).split("\n");
  const i = lines.findIndex((l) => /^\s*(ví dụ|example)\s*:/i.test(l));
  if (i < 0) return { meaning: String(text).trim(), example: "" };
  const example = lines[i].replace(/^\s*(ví dụ|example)\s*:\s*/i, "").trim();
  lines.splice(i, 1);
  return { meaning: lines.join("\n").trim(), example };
}
