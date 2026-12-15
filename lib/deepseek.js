// Calls to the DeepSeek Chat Completions API (OpenAI-compatible format): explain a term or
// translate a passage. JSON mode; the system prompts (lib/prompt.js) describe the fields.
async function askDeepSeek({ apiKey, model, system, user, maxTokens = 2000 }) {
  if (!apiKey) throw new Error("Chưa nhập DeepSeek API key trong trang Options.");

  const body = {
    model: model || "deepseek-flash",
    max_tokens: maxTokens,
    stream: false,
    // Current DeepSeek models think by default; a word lookup or a translation does not need it.
    thinking: { type: "disabled" },
    // JSON mode: the system prompt describes the fields (it must mention "JSON").
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user }
    ]
  };

  let { res, data } = await callDeepSeek(apiKey, body);
  // If this model rejects the thinking switch, retry once with its default mode.
  if (res.status === 400 && /thinking/i.test(data?.error?.message || "")) {
    delete body.thinking;
    ({ res, data } = await callDeepSeek(apiKey, body));
  }

  if (!res.ok) {
    if (res.status === 401) throw new Error("DeepSeek API key không hợp lệ.");
    if (res.status === 402) throw new Error("Tài khoản DeepSeek hết số dư.");
    if (res.status === 429) throw new Error("DeepSeek đang giới hạn tốc độ, thử lại sau.");
    throw new Error(`DeepSeek API: ${data?.error?.message || `HTTP ${res.status}`}`);
  }

  // In thinking mode the reasoning is in reasoning_content; only the final answer is kept.
  const text = (data.choices?.[0]?.message?.content || "").trim();
  if (!text) throw new Error("DeepSeek không trả về nội dung.");
  return text;
}

function explainWithDeepSeek({ apiKey, model, term, sentence }) {
  return askDeepSeek({ apiKey, model, system: EXPLAIN_SYSTEM_PROMPT, user: buildExplainUserMessage(term, sentence) });
}

function translateWithDeepSeek({ apiKey, model, text }) {
  return askDeepSeek({ apiKey, model, system: TRANSLATE_SYSTEM_PROMPT, user: buildTranslateUserMessage(text), maxTokens: 4000 });
}

async function callDeepSeek(apiKey, body) {
  let res;
  try {
    res = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify(body)
    });
  } catch (e) {
    throw new Error("Không gọi được DeepSeek API (lỗi mạng).");
  }
  const data = await res.json().catch(() => ({}));
  return { res, data };
}
