// Explain a technical term in its context, in Vietnamese, via the Claude Messages API.
// Plain fetch is used because the extension has no build step to bundle the SDK.
// EXPLAIN_SYSTEM_PROMPT, EXPLAIN_SCHEMA and buildExplainUserMessage come from lib/prompt.js.
// Returns the raw JSON text; parseExplain (lib/prompt.js) turns it into dialog fields.

// Models that accept server-side refusal fallbacks with fallbacks: "default".
const FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-sonnet-5-5"]);

async function explainWithClaude({ apiKey, model, term, sentence }) {
  if (!apiKey) throw new Error("Chưa nhập Anthropic API key trong trang Options.");

  const body = {
    model,
    max_tokens: 2000,
    // Structured outputs: the answer is guaranteed to match EXPLAIN_SCHEMA (lib/prompt.js).
    output_config: { effort: "low", format: { type: "json_schema", schema: EXPLAIN_SCHEMA } },
    system: EXPLAIN_SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildExplainUserMessage(term, sentence) }]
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
    throw new Error("Claude từ chối yêu cầu này. Hãy tự nhập nghĩa.");
  }

  const text = (data.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
  if (!text) throw new Error("Claude không trả về nội dung.");
  return text;
}
