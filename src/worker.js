const GROQ_API = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "openai/gpt-oss-120b";
const FALLBACK_MODEL = "@cf/openai/gpt-oss-120b";
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"
  }});
}
function normalizeMessages(messages) {
  return messages.map((m) => ({
    role: ["system", "user", "assistant"].includes(m.role) ? m.role : "user",
    content: String(m.content || "").slice(0, 6000)
  }));
}
function openAiShape(content) {
  return { choices: [{ message: { role: "assistant", content } }] };
}
async function askGroq(env, messages) {
  if (!env.GROQ_API_KEY) return null;
  const upstream = await fetch(GROQ_API, {
    method: "POST",
    headers: { "Authorization": "Bearer " + env.GROQ_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ model: GROQ_MODEL, messages, temperature: 0.35, max_tokens: 1200 }),
    signal: AbortSignal.timeout(25000)
  });
  const payload = await upstream.json().catch(() => ({}));
  if (!upstream.ok) throw new Error(payload.error && (payload.error.message || payload.error) ||
    payload.message || ("Groq HTTP " + upstream.status));
  const content = payload.choices && payload.choices[0] && payload.choices[0].message &&
    payload.choices[0].message.content;
  if (typeof content !== "string" || !content.trim()) throw new Error("Groq вернул пустой ответ.");
  return { data: payload, model: GROQ_MODEL, provider: "groq" };
}
async function askCloudflare(env, messages) {
  if (!env.AI || typeof env.AI.run !== "function") throw new Error("Cloudflare Workers AI не подключён.");
  const result = await env.AI.run(FALLBACK_MODEL, { messages, temperature: 0.35, max_tokens: 1200 });
  const content = result && (result.response || result.output_text || result.text ||
    (result.choices && result.choices[0] && result.choices[0].message && result.choices[0].message.content));
  if (typeof content !== "string" || !content.trim()) throw new Error("Резервная модель вернула пустой ответ.");
  return { data: openAiShape(content), model: FALLBACK_MODEL, provider: "cloudflare-workers-ai" };
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/nai") return env.ASSETS.fetch(request);
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    const origin = request.headers.get("Origin");
    if (origin && origin !== url.origin) return json({ error: "Origin rejected" }, 403);
    const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
    if (env.API_LIMITER) {
      const quota = await env.API_LIMITER.limit({ key: clientIp });
      if (!quota.success) return json({ error: "Слишком много запросов. Попробуй позже." }, 429);
    }
    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > 48000) return json({ error: "Request too large" }, 413);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 28) {
      return json({ error: "Invalid messages" }, 400);
    }
    const messages = normalizeMessages(body.messages);
    try {
      if (env.GROQ_API_KEY) {
        try { return json(await askGroq(env, messages)); }
        catch (groqError) {
          try {
            const fallback = await askCloudflare(env, messages);
            fallback.groqFallback = true;
            return json(fallback);
          } catch (_) { throw groqError; }
        }
      }
      return json(await askCloudflare(env, messages));
    } catch (error) {
      return json({ error: error && error.name === "TimeoutError"
        ? "Истекло время ожидания ответа. Попробуй ещё раз."
        : String(error && error.message || "Не удалось получить ответ n.ai.").slice(0, 260) }, 502);
    }
  }
};
