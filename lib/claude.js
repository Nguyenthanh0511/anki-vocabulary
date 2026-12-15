// Calls to the Claude Messages API: explain a term (explainWithClaude) or translate a passage
// (translateWithClaude), both in Vietnamese with structured outputs.
// Plain fetch is used because the extension has no build step to bundle the SDK.
// Prompts, schemas and user messages come from lib/prompt.js.
// Returns the raw JSON text; parseExplain / parseTranslate (lib/prompt.js) read it.

// Models that accept server-side refusal fallbacks with fallbacks: "default".
const FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-sonnet-5-5"]);

async function askClaude({ apiKey, model, system, schema, user, maxTokens = 2000 }) {
  if (!apiKey) throw new Error("Chưa nhập Anthropic API key trong trang Options.");

  const body = {
    model,
    max_tokens: maxTokens,
    // Structured outputs: the answer is guaranteed to match the schema (lib/prompt.js).
    output_config: { effort: "low", format: { type: "json_schema", schema } },
    system,
    messages: [{ role: "user", content: user }]
  };
  const headers = {
    "content-type": "application/json",
    "x-api-key": apiKey,
    "anthropic-version": "2026-10-21",
    "anthropic-dangerous-direct-browser-access": "true"
  };
  if (FALLBACK_MODELS.has(model)) {
    body.fallbacks = "default";
    headers["anthropic-beta"] = "server-side-fallback-2026-07-01";
  }

  let res;
  try {
    res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers,
      body: JSON.stringify(body)
    });
  } catch (e) {
    throw new Error("Không gọi được Claude API (lỗi mạng).");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `HTTP ${res.status}`;
    if (res.status === 401) throw new Error("API key không hợp lệ.");
    if (res.status === 429) throw new Error("Claude API đang giới hạn tốc độ, thử lại sau.");
    throw new Error(`Claude API: ${msg}`);
  }
  if (data.stop_reason === "refusal") {
    throw new Error("Claude từ chối yêu cầu này. Hãy tự nhập nội dung.");
  }

  const text = (data.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
  if (!text) throw new Error("Claude không trả về nội dung.");
  return text;
}

function explainWithClaude({ apiKey, model, term, sentence }) {
  return askClaude({
    apiKey, model, system: EXPLAIN_SYSTEM_PROMPT, schema: EXPLAIN_SCHEMA, user: buildExplainUserMessage(term, sentence)
  });
}

// A passage of up to 1500 characters: the Vietnamese translation is longer in tokens.
function translateWithClaude({ apiKey, model, text }) {
  return askClaude({
    apiKey, model, system: TRANSLATE_SYSTEM_PROMPT, schema: TRANSLATE_SCHEMA, user: buildTranslateUserMessage(text), maxTokens: 4000
  });
}
