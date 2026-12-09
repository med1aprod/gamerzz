const AI_MODEL = "@cf/openai/gpt-oss-120b";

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

      if (!env.AI || typeof env.AI.run !== "function") {
        return json({ error: "Cloudflare Workers AI не подключён к Worker. Проверь AI binding в wrangler.toml." }, 503);
      }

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
        const result = await env.AI.run(AI_MODEL, {
          messages,
          temperature: 0.35,
          max_tokens: 1200
        });
        const answer = result && (
          result.response ||
          result.output_text ||
          result.text
        );
        if (typeof answer !== "string" || !answer.trim()) {
          return json({ error: "Workers AI вернул пустой ответ. Попробуй ещё раз." }, 502);
        }
        return json({
          data: { choices: [{ message: { role: "assistant", content: answer } }] },
          model: AI_MODEL,
          provider: "cloudflare-workers-ai"
        });
      } catch (error) {
        return json({
          error: error && error.message
            ? "Ошибка Cloudflare Workers AI: " + String(error.message).slice(0, 240)
            : "Не удалось получить ответ от Cloudflare Workers AI."
        }, 502);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
