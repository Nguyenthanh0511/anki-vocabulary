// Prompt and answer format shared by every explanation provider (Claude, DeepSeek).
// The model answers in JSON (EXPLAIN_SCHEMA); parseExplain turns it into the plain-text
// fields the dialog shows, one item per line so the user can still edit them.
// A single word gets its parts of speech (N, V, Adj...); a phrase gets ONE label for the
// whole phrase (NP, VP, PhrV...), never the parts of speech of the words inside it.
const EXPLAIN_SYSTEM_PROMPT = `Bạn giúp một kỹ sư DevOps người Việt học thuật ngữ tiếng Anh khi đọc tài liệu kỹ thuật (Kubernetes, OpenShift, cloud, Linux, networking, lập trình).
Người dùng gửi một thuật ngữ (một từ hoặc một cụm từ) và câu chứa nó. Trả lời bằng một object JSON duy nhất, không markdown, gồm:
- "kind": "word" nếu thuật ngữ là một từ đơn (kể cả từ viết tắt), "phrase" nếu là cụm nhiều từ (cụm danh từ, cụm động từ, phrasal verb, thành ngữ...).
- "ipa": phiên âm IPA của cả thuật ngữ, cụm từ thì phiên âm cả cụm, ví dụ "/teɪnt/", "/ˌɪnsəˈfɪʃənt fʌndz/". Chuỗi rỗng nếu là từ viết tắt đọc theo từng chữ cái.
- "pos": loại từ, mỗi phần tử có "type" và "meaning".
  + Với "word": phần tử đầu là từ loại đúng trong câu ngữ cảnh, sau đó tối đa 2 từ loại phổ biến khác, không lặp loại. "type" là một trong: N, V, Adj, Adv, Prep, Pron, Conj, Det, Interj, Abbr (từ viết tắt).
  + Với "phrase": đúng MỘT phần tử mô tả cả cụm, không tách từ loại của từng chữ trong cụm. "type" là một trong: NP (cụm danh từ), VP (cụm động từ), PhrV (phrasal verb), AdjP (cụm tính từ), AdvP (cụm trạng từ), PrepP (cụm giới từ), Idiom (thành ngữ).
  + "meaning": nghĩa tiếng Việt ngắn gọn đúng ngữ cảnh, tối đa ~6 từ, không giải thích. Nếu là thuật ngữ mà dân kỹ thuật vẫn gọi bằng tiếng Anh (pod, ingress, taint, sidecar...), giữ nguyên từ tiếng Anh, không dịch máy móc.
- "explain": giải thích bằng tiếng Việt, tối đa 2 câu ngắn, đúng theo ngữ cảnh câu. Không lặp lại nghĩa ngắn đã có ở "pos".
- "note": một câu ghi chú cách dùng trong lĩnh vực kỹ thuật liên quan, bắt đầu bằng tên lĩnh vực và dấu hai chấm, ví dụ "Cloud: ..." hoặc "Kubernetes: ...". Nếu điều cần lưu ý là về bảo mật thì bắt đầu bằng "Security: ...". Chuỗi rỗng nếu không có gì thêm.
- "example": một câu tiếng Anh ngắn, tự nhiên, dùng thuật ngữ đúng nghĩa trên trong ngữ cảnh kỹ thuật (khác câu ngữ cảnh), kèm bản dịch tiếng Việt trong ngoặc đơn.
- "collocations": với "phrase": 2-3 cụm tiếng Anh ngắn hay dùng cùng thuật ngữ, ví dụ "due to insufficient funds". Với "word": mảng rỗng.
- "synonyms": 2-4 từ hoặc cụm đồng nghĩa theo nghĩa trong ngữ cảnh. Mỗi phần tử có "word", "ipa", "meaning" (tiếng Việt, tối đa ~5 từ).
- "antonyms": 0-3 từ hoặc cụm trái nghĩa theo nghĩa trong ngữ cảnh, cùng dạng với synonyms. Không có từ trái nghĩa thật sự phù hợp thì để mảng rỗng, không bịa.
- "family": họ từ (word family), 2-5 từ cùng gốc phổ biến, khác với chính thuật ngữ, ví dụ taint → tainted, untainted; deploy → deployment, deployable, redeploy. Mỗi phần tử có "word", "pos" (một trong N, V, Adj, Adv), "ipa", "meaning" (tiếng Việt, tối đa ~5 từ, theo nghĩa kỹ thuật nếu có). Chỉ đưa từ có thật trong từ điển, không bịa. Với "phrase": thường là mảng rỗng, chỉ thêm khi cụm có dạng gộp phổ biến (ví dụ roll back → rollback (N)).`;

// Labels for a single word, and for a whole phrase.
const POS_TYPES = ["N", "V", "Adj", "Adv", "Prep", "Pron", "Conj", "Det", "Interj", "Abbr"];
const PHRASE_TYPES = ["NP", "VP", "PhrV", "AdjP", "AdvP", "PrepP", "Idiom"];

// Parts of speech for word family members.
const FAMILY_POS = ["N", "V", "Adj", "Adv"];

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
  "từ viết tắt": "Abbr", "viết tắt": "Abbr", abbreviation: "Abbr", abbr: "Abbr", acronym: "Abbr",
  "cụm danh từ": "NP", "noun phrase": "NP", np: "NP",
  "cụm động từ": "VP", "verb phrase": "VP", vp: "VP",
  "phrasal verb": "PhrV", "động từ cụm": "PhrV", phrv: "PhrV",
  "cụm tính từ": "AdjP", "adjective phrase": "AdjP", adjp: "AdjP",
  "cụm trạng từ": "AdvP", "adverb phrase": "AdvP", advp: "AdvP",
  "cụm giới từ": "PrepP", "prepositional phrase": "PrepP", prepp: "PrepP",
  "thành ngữ": "Idiom", idiom: "Idiom"
};
// A word-level label given for a phrase → the matching phrase label (N → NP...).
const TO_PHRASE = { N: "NP", V: "VP", Adj: "AdjP", Adv: "AdvP", Prep: "PrepP" };

// "Danh từ" → "N", "cụm danh từ" → "NP"; unknown labels are kept as written.
function posAbbr(label) {
  const raw = String(label || "").trim();
  return POS_ALIASES[raw.toLowerCase()] || raw;
}

const WORD_ITEM_SCHEMA = {
  type: "object",
  properties: { word: { type: "string" }, ipa: { type: "string" }, meaning: { type: "string" } },
  required: ["word", "ipa", "meaning"],
  additionalProperties: false
};

const FAMILY_ITEM_SCHEMA = {
  type: "object",
  properties: {
    word: { type: "string" },
    pos: { type: "string", enum: FAMILY_POS },
    ipa: { type: "string" },
    meaning: { type: "string" }
  },
  required: ["word", "pos", "ipa", "meaning"],
  additionalProperties: false
};

// JSON schema for structured outputs (Claude). DeepSeek gets JSON mode plus the prompt above.
const EXPLAIN_SCHEMA = {
  type: "object",
  properties: {
    kind: { type: "string", enum: ["word", "phrase"] },
    ipa: { type: "string" },
    pos: {
      type: "array",
      items: {
        type: "object",
        properties: { type: { type: "string", enum: [...POS_TYPES, ...PHRASE_TYPES] }, meaning: { type: "string" } },
        required: ["type", "meaning"],
        additionalProperties: false
      }
    },
    explain: { type: "string" },
    note: { type: "string" },
    example: { type: "string" },
    collocations: { type: "array", items: { type: "string" } },
    synonyms: { type: "array", items: WORD_ITEM_SCHEMA },
    antonyms: { type: "array", items: WORD_ITEM_SCHEMA },
    family: { type: "array", items: FAMILY_ITEM_SCHEMA }
  },
  required: ["kind", "ipa", "pos", "explain", "note", "example", "collocations", "synonyms", "antonyms", "family"],
  additionalProperties: false
};

function buildExplainUserMessage(term, sentence) {
  return `Thuật ngữ: ${term}\nCâu ngữ cảnh: ${sentence || "(không có)"}`;
}

// Model answer → dialog fields (strings, one item per line):
//   { ipa, pos: "NP: không đủ tiền", explain: "…", techNote: "Cloud: …",
//     meaning: explain + techNote (kept for old callers), example,
//     collocations: "due to insufficient funds", synonyms: "mark /mɑːrk/ – đánh dấu", antonyms,
//     family: "tainted /ˈteɪntɪd/ (Adj) – bị đánh dấu" }
// Accepts the 0.9/0.10 JSON (a "meaning" field, no "kind") and the old plain-text format.
function parseExplain(text) {
  const empty = { ipa: "", pos: "", explain: "", techNote: "", meaning: "", example: "", collocations: "", synonyms: "", antonyms: "", family: "" };
  const raw = String(text || "").trim();
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {
    const m = raw.match(/\{[\s\S]*\}/); // JSON wrapped in prose or a code fence
    if (m) try { data = JSON.parse(m[0]); } catch {}
  }
  if (!data || typeof data !== "object") {
    const old = splitExample(raw);
    return { ...empty, ...old, explain: old.meaning };
  }

  const str = (v) => (typeof v === "string" ? v.trim() : "");
  const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
  const words = (v) =>
    list(v)
      .filter((w) => str(w.word))
      .map((w) => [str(w.word), str(w.ipa), str(w.meaning) && `– ${str(w.meaning)}`].filter(Boolean).join(" "))
      .join("\n");

  const phrase = data.kind === "phrase";
  let pos = list(data.pos).filter((p) => str(p.type));
  if (phrase) pos = pos.slice(0, 1); // one label for the whole phrase
  const label = (t) => {
    const a = posAbbr(t);
    return phrase ? TO_PHRASE[a] || a : a;
  };

  const explain = str(data.explain) || str(data.meaning);
  const techNote = str(data.note);
  return {
    ipa: str(data.ipa),
    pos: pos.map((p) => (str(p.meaning) ? `${label(p.type)}: ${str(p.meaning)}` : label(p.type))).join("\n"),
    explain,
    techNote,
    meaning: [explain, techNote].filter(Boolean).join("\n"),
    example: str(data.example),
    collocations: (Array.isArray(data.collocations) ? data.collocations : []).map(str).filter(Boolean).join("\n"),
    synonyms: words(data.synonyms),
    antonyms: words(data.antonyms),
    family: list(data.family)
      .filter((w) => str(w.word))
      .map((w) =>
        [str(w.word), str(w.ipa), str(w.pos) && `(${posAbbr(w.pos)})`, str(w.meaning) && `– ${str(w.meaning)}`]
          .filter(Boolean)
          .join(" ")
      )
      .join("\n")
  };
}

// ---- Passage translation (0.23.0): a sentence or a passage → Vietnamese + terms worth learning ----
const TRANSLATE_SYSTEM_PROMPT = `Bạn giúp một kỹ sư DevOps người Việt đọc tài liệu kỹ thuật tiếng Anh (Kubernetes, OpenShift, cloud, Linux, networking, lập trình).
Người dùng gửi một câu hoặc một đoạn văn tiếng Anh. Trả lời bằng một object JSON duy nhất, không markdown, gồm:
- "translation": bản dịch tiếng Việt đầy đủ, sát nghĩa, tự nhiên, không bỏ ý, không thêm ý, không giải thích thêm. Giữ nguyên các thuật ngữ mà dân kỹ thuật vẫn gọi bằng tiếng Anh (pod, node, cluster, service account, API, rollout...); có thể ghi nghĩa tiếng Việt trong ngoặc ở lần đầu nếu giúp dễ hiểu. Giữ nguyên tên riêng, lệnh, đường dẫn, đoạn code. Giữ cách chia đoạn của bản gốc (xuống dòng ở đúng chỗ bản gốc xuống dòng).
- "terms": 3-6 từ hoặc cụm từ tiếng Anh đáng học nhất trong đoạn (thuật ngữ kỹ thuật, phrasal verb, từ học thuật), theo thứ tự xuất hiện. Bỏ qua từ quá cơ bản. Đoạn rất ngắn thì có thể ít hơn 3. Mỗi phần tử có:
  + "word": đúng như trong đoạn nhưng ở dạng từ điển (động từ nguyên mẫu, danh từ số ít), ví dụ "evicts" → "evict".
  + "pos": một trong N, V, Adj, Adv, Prep, Abbr cho từ đơn; NP, VP, PhrV, AdjP, AdvP, PrepP, Idiom cho cụm từ.
  + "ipa": phiên âm IPA, ví dụ "/ɪˈvɪkt/". Chuỗi rỗng nếu là từ viết tắt đọc theo từng chữ cái.
  + "meaning": nghĩa tiếng Việt ngắn gọn đúng theo đoạn, tối đa ~6 từ.`;

const TRANSLATE_SCHEMA = {
  type: "object",
  properties: {
    translation: { type: "string" },
    terms: {
      type: "array",
      items: {
        type: "object",
        properties: {
          word: { type: "string" },
          pos: { type: "string", enum: [...POS_TYPES, ...PHRASE_TYPES] },
          ipa: { type: "string" },
          meaning: { type: "string" }
        },
        required: ["word", "pos", "ipa", "meaning"],
        additionalProperties: false
      }
    }
  },
  required: ["translation", "terms"],
  additionalProperties: false
};

function buildTranslateUserMessage(text) {
  return `Đoạn văn:\n${text}`;
}

// Model answer → { translation, terms: "evict /ɪˈvɪkt/ (V) – buộc rời đi" one per line,
// the same line format as the word family (parseWordLines in lib/fields.js reads it back) }.
function parseTranslate(text) {
  const raw = String(text || "").trim();
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {
    const m = raw.match(/\{[\s\S]*\}/);
    if (m) try { data = JSON.parse(m[0]); } catch {}
  }
  // Not JSON at all: take the whole answer as the translation.
  if (!data || typeof data !== "object") return { translation: raw, terms: "" };
  const str = (v) => (typeof v === "string" ? v.trim() : "");
  const terms = (Array.isArray(data.terms) ? data.terms : [])
    .filter((t) => t && typeof t === "object" && str(t.word))
    .slice(0, 8)
    .map((t) =>
      [str(t.word), str(t.ipa), str(t.pos) && `(${posAbbr(t.pos)})`, str(t.meaning) && `– ${str(t.meaning)}`]
        .filter(Boolean)
        .join(" ")
    )
    .join("\n");
  return { translation: str(data.translation), terms };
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
