// Vercel Serverless Function: POST /api/nai
// Configure GROQ_API_KEY in the Vercel project's Environment Variables.
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Используй POST для отправки запроса.", code: "METHOD_NOT_ALLOWED" });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "Сервер n.ai настроен, но GROQ_API_KEY не добавлен в переменные окружения хостинга.",
      code: "MISSING_API_KEY"
    });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (_) { body = null; }
  }
  const messages = body && body.messages;
  if (!Array.isArray(messages) || !messages.length || messages.length > 30) {
    return res.status(400).json({ error: "Некорректный список сообщений.", code: "INVALID_MESSAGES" });
  }

  const safeMessages = [];
  let totalChars = 0;
  for (const item of messages) {
    if (!item || !["system", "user", "assistant"].includes(item.role) || typeof item.content !== "string") {
      return res.status(400).json({ error: "Некорректный формат сообщения.", code: "INVALID_MESSAGE" });
    }
    totalChars += item.content.length;
    if (item.content.length > 12000 || totalChars > 30000) {
      return res.status(413).json({ error: "Сообщение слишком большое. Сократи запрос и попробуй снова.", code: "REQUEST_TOO_LARGE" });
    }
    safeMessages.push({ role: item.role, content: item.content });
  }

  const model = "openai/gpt-oss-120b";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        messages: safeMessages,
        temperature: 0.65,
        max_completion_tokens: 1800
      }),
      signal: controller.signal
    });

    const raw = await upstream.text();
    let data = null;
    try { data = raw ? JSON.parse(raw) : null; } catch (_) {}
    if (!upstream.ok) {
      const upstreamMessage = data && data.error && data.error.message;
      const status = upstream.status === 429 ? 429 : upstream.status >= 500 ? 502 : 502;
      return res.status(status).json({
        error: upstreamMessage || ("Провайдер модели вернул HTTP " + upstream.status + "."),
        code: upstream.status === 429 ? "PROVIDER_RATE_LIMIT" : "PROVIDER_ERROR"
      });
    }
    if (!data || !data.choices || !data.choices[0] || !data.choices[0].message) {
      return res.status(502).json({ error: "Провайдер вернул ответ неизвестного формата.", code: "INVALID_PROVIDER_RESPONSE" });
    }
    return res.status(200).json({ data, model, provider: "Groq" });
  } catch (error) {
    const timedOut = error && error.name === "AbortError";
    return res.status(timedOut ? 504 : 502).json({
      error: timedOut ? "Модель не успела ответить за 25 секунд. Попробуй ещё раз." : "Не удалось связаться с провайдером n.ai.",
      code: timedOut ? "PROVIDER_TIMEOUT" : "PROVIDER_CONNECTION_ERROR"
    });
  } finally {
    clearTimeout(timeout);
  }
};
