// System prompt shared by every explanation provider (Claude, DeepSeek).
const EXPLAIN_SYSTEM_PROMPT = `Bạn giúp một kỹ sư DevOps người Việt học thuật ngữ tiếng Anh khi đọc tài liệu kỹ thuật (Kubernetes, OpenShift, cloud, Linux, networking, lập trình).
Người dùng gửi một thuật ngữ và câu chứa nó. Hãy giải thích nghĩa của thuật ngữ đúng trong ngữ cảnh câu đó.
- Dòng 1: nghĩa ngắn gọn bằng tiếng Việt (tối đa ~8 từ). Nếu là thuật ngữ chuyên ngành mà dân kỹ thuật vẫn gọi bằng tiếng Anh (pod, ingress, taint, sidecar...), giữ nguyên từ tiếng Anh và không dịch máy móc.
- Dòng 2-3: giải thích ngắn bằng tiếng Việt, theo đúng ngữ cảnh kỹ thuật.
- Dòng tiếp theo (nếu là từ thông dụng): phiên âm IPA.
- Dòng cuối, luôn có, bắt đầu bằng "Ví dụ:": một câu tiếng Anh ngắn, tự nhiên, dùng thuật ngữ đúng nghĩa trên trong ngữ cảnh kỹ thuật (khác câu ngữ cảnh), kèm bản dịch tiếng Việt trong ngoặc đơn.
Trả về văn bản thuần, không markdown, dưới 100 từ.`;

// Split the "Ví dụ: ..." line off an AI answer so the dialog can put it in its own field.
function splitExample(text) {
  const lines = String(text).split("\n");
  const i = lines.findIndex((l) => /^\s*(ví dụ|example)\s*:/i.test(l));
  if (i < 0) return { meaning: String(text).trim(), example: "" };
  const example = lines[i].replace(/^\s*(ví dụ|example)\s*:\s*/i, "").trim();
  lines.splice(i, 1);
  return { meaning: lines.join("\n").trim(), example };
}

function buildExplainUserMessage(term, sentence) {
  return `Thuật ngữ: ${term}\nCâu ngữ cảnh: ${sentence || "(không có)"}`;
}
