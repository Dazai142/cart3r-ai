const ALLOWED_ORIGIN = "https://dazai142.github.io";
const MODEL = "@cf/meta/llama-3.1-8b-instruct";

function cors(origin) {
  const allowed = origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN;
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/") {
      return Response.json({ service: "CART3R AI", status: "online" }, { headers });
    }

    if (request.method !== "POST" || url.pathname !== "/api/chat") {
      return Response.json({ error: "Not found" }, { status: 404, headers });
    }

    if (!env.AI) {
      return Response.json(
        { error: "Workers AI binding не подключён. Добавь binding с именем AI." },
        { status: 503, headers }
      );
    }

    try {
      const body = await request.json();
      const incoming = Array.isArray(body.messages) ? body.messages : [];
      const messages = incoming
        .filter(m => m && ["user", "assistant", "system"].includes(m.role) && typeof m.content === "string")
        .slice(-20)
        .map(m => ({ role: m.role, content: m.content.slice(0, 6000) }));

      if (!messages.length || !messages.some(m => m.role === "user")) {
        return Response.json({ error: "Отправь текстовое сообщение." }, { status: 400, headers });
      }

      if (!messages.some(m => m.role === "system")) {
        messages.unshift({
          role: "system",
          content: "Ты CART3R — полезный русскоязычный AI-помощник. Отвечай ясно, дружелюбно и по делу. Не утверждай, что можешь выполнять действия вне чата, если у тебя нет соответствующего инструмента."
        });
      }

      const result = await env.AI.run(MODEL, {
        messages,
        max_tokens: 700
      });

      const reply =
        result?.response ||
        result?.choices?.[0]?.message?.content ||
        result?.output_text ||
        "";

      if (!reply) {
        return Response.json({ error: "Модель не вернула текстовый ответ." }, { status: 502, headers });
      }

      return Response.json({ reply }, { headers });
    } catch (error) {
      return Response.json(
        { error: "Ошибка AI-сервера: " + (error?.message || "unknown error") },
        { status: 500, headers }
      );
    }
  }
};
