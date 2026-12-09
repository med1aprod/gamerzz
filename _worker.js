const GROQ_API = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "openai/gpt-oss-120b";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/nai") {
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
      if (!env.GROQ_API_KEY) return json({ error: "Сервер не настроен: требуется секрет GROQ_API_KEY." }, 503);

      let body;
      try { body = await request.json(); }
      catch { return json({ error: "Invalid JSON" }, 400); }
      if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 28) {
        return json({ error: "Invalid messages" }, 400);
      }
      const messages = body.messages.map((m) => ({
        role: ["system", "user", "assistant"].includes(m.role) ? m.role : "user",
        content: String(m.content || "").slice(0, 6000)
      }));
      try {
        const upstream = await fetch(GROQ_API, {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + env.GROQ_API_KEY,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: GROQ_MODEL,
            messages,
            temperature: 0.35,
            max_tokens: 1200
          }),
          signal: AbortSignal.timeout(25000)
        });
        const payload = await upstream.json().catch(() => ({}));
        if (!upstream.ok) {
          const detail = payload.error && (payload.error.message || payload.error) || payload.message || ("Groq HTTP " + upstream.status);
          return json({ error: String(detail), code: payload.error && payload.error.code || "" }, upstream.status);
        }
        return json({ data: payload, model: GROQ_MODEL, provider: "groq" });
      } catch (error) {
        return json({ error: error && error.name === "TimeoutError" ? "Истекло время ожидания Groq." : "Не удалось связаться с Groq." }, 502);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
