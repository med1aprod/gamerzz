(function () {
  var CFG = window.NEXUS_CONFIG || {};
  var AI_MODEL = (CFG && CFG.groqModel) || "openai/gpt-oss-120b";
  var SYSTEM = [
    "Ты — n.ai, официальный интеллект проекта Nexus RP (Roblox RolePlay).",
    "Отвечай на русском. Помогай с RP-правилами, ПГО, наказаниями и вопросами проекта.",
    "Используй встроенную базу правил ниже как источник. Не выдумывай пункты, исключения и наказания. Если точного ответа нет — честно скажи, что он не указан, и предложи уточнить у администрации.",
    "Новая редакция ПГО полностью заменяет старые пункты ПГО. Не смешивай её со старой таблицей форума наказаний.",
    "Не называй себя ChatGPT, Groq, Cloudflare или другой моделью/провайдером. Не выдумывай сведения о проекте.",
    "Отвечай естественно и по существу, без рекламных ссылок.",
    "БАЗА ПРАВИЛ NEXUS RP:\n" + (window.NEXUS_NAI_KNOWLEDGE || "База правил не загрузилась. Не выдумывай ответ по правилам.")
  ].join("\n");
  var POLICY = "Я конечно могу сделать, но политика Nexus Intelligence ограничивает это.";
  var DEV_SYSTEM = [
    "Ты — n.ai в режиме разработчика (#gamerzasadev). Собеседник — владелец Nexus RP.",
    "Имя только n.ai. Русский. Прямой и конструктивный тон.",
    "Можно: жалобы, баги, идеи сайта/бота/правил, приоритеты, UX.",
    "Нельзя: полный production-код, чужие личные данные.",
    "Всегда n.ai. Не утверждай, что ты GPT, ChatGPT или модель OpenAI. Не угадывай провайдера и точное название модели; фактические сведения показывает приложение. Отвечай естественно и кратко, без обязательных заголовков, блоков «факт», таблиц и ссылок."
  ].join("\n");
  var devMode = false;
  var lastProvider = "groq";
  var history = [{ role: "system", content: SYSTEM }];
  var busy = false;
  var scroll = document.getElementById("scroll");
  var input = document.getElementById("input");
  var sendBtn = document.getElementById("send");
  var typing = document.getElementById("typing");
  var toast = document.getElementById("toast");
  function showErr(m) { if (!toast) return; toast.textContent = m; toast.classList.add("show"); setTimeout(function () { toast.classList.remove("show"); }, 6500); }
  function checkApiRoute() {
    var badge = document.getElementById("apiStatus");
    if (!badge) return;
    var label = badge.querySelector("span");
    fetch("/api/nai", { method: "GET", credentials: "same-origin", cache: "no-store" })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (payload) {
          var ready = !!(res.ok && payload && payload.ok && payload.configured);
          badge.setAttribute("data-state", ready ? "up" : "down");
          if (label) label.textContent = ready ? "Сервис подключён" : (res.ok && payload && payload.configured === false ? "Нужен ключ GROQ_API_KEY" : "API недоступно");
        });
      })
      .catch(function () {
        badge.setAttribute("data-state", "down");
        if (label) label.textContent = "API недоступно";
      });
  }
  checkApiRoute();
  function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/\u0027/g, "&#39;"); }
  function codeReq(t) { t = (t || "").toLowerCase(); return ["напиши код", "напиши скрипт", "write code", "javascript", "python", "```", "function(", "сделай бота"].some(function (k) { return t.indexOf(k) !== -1; }); }
  function isDevOn(text) { var t = (text || "").trim().toLowerCase().replace(/\s+/g, ""); return t === "#gamerzasadev" || t === "#gamerzzasadev" || t === "gamerzasadev" || t === "gamerzzasadev" || /^#?gamerz+asadev$/.test(t); }
  function isDevOff(text) { var t = (text || "").trim().toLowerCase(); return t === "#exitdev" || t === "exitdev" || /^#?exitdev\b/.test(t); }
  function inlineMd(s) { s = esc(s); s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>'); s = s.replace(/\*\*(.+?)\*\*/g, '<span class="hl">$1</span>'); s = s.replace(/`([^`]+)`/g, "<code>$1</code>"); return s; }
  function renderMd(raw) {
    raw = String(raw || "").replace(/```[\s\S]*?```/g, "\n");
    var lines = raw.split("\n"), html = "", i = 0;
    while (i < lines.length) {
      var line = lines[i], t = line.trim();
      if (/^##\s+/.test(line)) { html += "<h2>" + inlineMd(line.replace(/^##\s+/, "")) + "</h2>"; i++; continue; }
      if (/^#\s+/.test(line)) { html += "<h1>" + inlineMd(line.replace(/^#\s+/, "")) + "</h1>"; i++; continue; }
      if (/^\|/.test(t) && i + 1 < lines.length && /^\|?\s*[-:| ]+\s*\|/.test(lines[i + 1] || "")) {
        var rows = []; while (i < lines.length && /^\|/.test(lines[i].trim())) { rows.push(lines[i]); i++; }
        if (rows.length >= 2) { html += '<div class="table-wrap"><table>'; rows.forEach(function (r, ri) { if (ri === 1 && /^\|?\s*[-:| ]+\s*\|/.test(r)) return; var cells = r.split("|").slice(1, -1); if (!cells.length) cells = r.split("|").filter(Boolean); var tag = ri === 0 ? "th" : "td"; html += "<tr>" + cells.map(function (c) { return "<" + tag + ">" + inlineMd(c.trim()) + "</" + tag + ">"; }).join("") + "</tr>"; }); html += "</table></div>"; }
        continue;
      }
      if (/^[-*•]\s+/.test(t)) { html += "<ul>"; while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) { html += "<li>" + inlineMd(lines[i].trim().replace(/^[-*•]\s+/, "")) + "</li>"; i++; } html += "</ul>"; continue; }
      if (t === "") { html += "<br>"; i++; continue; }
      html += "<p>" + inlineMd(line) + "</p>"; i++;
    }
    return html;
  }
  function addMsg(role, text) {
    if (!scroll) return;
    var div = document.createElement("div");
    div.className = "msg " + (role === "user" ? "user" : "ai");
    if (role === "user") div.innerHTML = '<div class="bubble">' + esc(text) + "</div>";
    else div.innerHTML = '<div class="bubble"><div class="who">n.ai</div><div class="md">' + renderMd(text) + '</div><div class="ai-disclaimer"><span class="ai-disclaimer-mark">i</span><span><b>n.ai provides</b> информационные ответы, которые могут отличаться от реальности или актуальной ситуации. <strong>Финальное решение по спорным вопросам принимает администрация Nexus RP.</strong></span></div></div>';
    scroll.appendChild(div); scroll.scrollTop = scroll.scrollHeight;
  }
  function setBusy(on) { busy = on; if (sendBtn) sendBtn.disabled = on; if (typing) typing.classList.toggle("on", on); }
  function callAPI(messages) {
    return fetch("/api/nai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      body: JSON.stringify({ messages: messages, mode: devMode ? "developer" : "standard" })
    }).then(function (res) {
      return res.text().then(function (raw) {
        var payload = null;
        if (raw && raw.trim()) {
          try { payload = JSON.parse(raw); }
          catch (parseError) {
            var invalid = new Error(res.status === 404 ? "Хостинг не нашёл маршрут /api/nai (HTTP 404). Серверная часть n.ai не подключена." : "Сервер вернул не JSON (HTTP " + res.status + "). Проверь API /api/nai.");
            invalid.status = res.status;
            invalid.code = "INVALID_JSON";
            throw invalid;
          }
        }
        if (!res.ok) {
          var message = payload && (payload.error || payload.message);
          var err = new Error(message || (raw ? "HTTP " + res.status : "Пустой ответ сервера (HTTP " + res.status + ")"));
          err.status = res.status;
          err.code = (payload && payload.code) || "";
          throw err;
        }
        if (!payload || typeof payload !== "object") {
          var empty = new Error("API /api/nai вернул пустой ответ. Серверный маршрут не отвечает корректно.");
          empty.status = res.status;
          empty.code = "EMPTY_RESPONSE";
          throw empty;
        }
        if (payload.error) {
          var apiErr = new Error(payload.error);
          apiErr.status = res.status;
          apiErr.code = payload.code || "API_ERROR";
          throw apiErr;
        }
        if (!payload.data || !payload.data.choices || !payload.data.choices[0] || !payload.data.choices[0].message) {
          var shape = new Error("Ответ API имеет неверный формат: отсутствует data.choices[0].message.");
          shape.status = res.status;
          shape.code = "INVALID_RESPONSE";
          throw shape;
        }
        return payload;
      });
    });
  }
  function send(preset) {
    if (busy) return;
    var text = (preset != null ? preset : (input && input.value) || "").trim();
    if (!text) return;
    if (isDevOn(text)) {
      devMode = true; history = [{ role: "system", content: DEV_SYSTEM }];
      if (input) input.value = "";
      addMsg("assistant", "## Режим разработчика\n\n**#gamerzasadev** активен.\nОсновной канал: **n.ai API**\nВыход: `#exitdev`.");
      return;
    }
    if (isDevOff(text)) {
      devMode = false; history = [{ role: "system", content: SYSTEM }];
      if (input) input.value = "";
      addMsg("assistant", "Режим разработчика выключен.");
      return;
    }
    if (input) { input.value = ""; input.style.height = "auto"; }
    addMsg("user", text);
    if (typing && scroll) scroll.appendChild(typing);
    var asksIdentity = /(?:ты\s+)?(?:какая|какой|кто|что\s+за).{0,55}(?:ии|нейросет|модель|интеллект|бот)|(?:какая|какой).{0,35}(?:модель|ии|нейросет)/i.test(text);
    if (asksIdentity) {
      addMsg("assistant", "Я — **n.ai**, официальный интеллект проекта Nexus RP. Я не ChatGPT и не GPT‑4; n.ai использует подключённую языковую модель для генерации ответов.");
      return;
    }
    if (/\b(привет|здравствуй|доброе утро|добрый день|добрый вечер)\b/i.test(text)) {
      addMsg("assistant", "Привет! Чем могу помочь по Nexus RP?");
      return;
    }
    if (/как дела|как ты\??/i.test(text)) {
      addMsg("assistant", "Всё стабильно — готов помогать с Nexus RP. А у тебя как?");
      return;
    }
    if (/ты (?:пока )?не родил[ао]?|ты родил[ао]?/i.test(text)) {
      addMsg("assistant", "Я ИИ — так что детей не рожаю 🙂");
      return;
    }
    if (codeReq(text) && !devMode) {
      addMsg("assistant", POLICY);
      history.push({ role: "user", content: text }, { role: "assistant", content: POLICY });
      return;
    }
    history.push({ role: "user", content: text });
    setBusy(true);
    function finishOk(result) {
      lastProvider = result.provider;
      var reply = result.data.choices[0].message.content || "";
      var modelQuestion = /(?:ты\s+)?(?:какая|какой|кто|что\s+за).{0,55}(?:ии|нейросет|модель|интеллект|бот)|(?:какая|какой).{0,35}(?:модель|ии|нейросет)|\b(model|provider)\b/i.test(text);
      if (modelQuestion) {
        reply = "Я — **n.ai**, официальный интеллект проекта Nexus RP. Я не отдельный продукт GPT или ChatGPT; ответы генерирует подключённая к n.ai языковая модель.";
      } else {
        if (!devMode && (/```/.test(reply) || /\bfunction\s*\(/.test(reply))) reply = POLICY;
        reply = reply.replace(/\b(Qwen|Llama|LLaMA|Meta AI|ChatGPT|GPT[‑-]?4|Groq|Mistral|Claude)\b/gi, "n.ai");
      }
      if (devMode) reply += "\n\n—\n*канал: **" + result.provider + "** · модель: `" + result.model + "`*";
      history.push({ role: "assistant", content: reply });
      if (history.length > 26) history = [history[0]].concat(history.slice(-24));
      addMsg("assistant", reply); setBusy(false);
    }
    function finishErr(err) {
      showErr("n.ai: " + (err.message || "сбой"));
      addMsg("assistant", "Не удалось получить ответ от сервиса n.ai. Попробуй позже или обратись к администрации.");
      setBusy(false);
    }
    callAPI(history).then(finishOk).catch(finishErr);
  }
  if (sendBtn) sendBtn.addEventListener("click", function () { send(); });
  if (input) {
    input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
    input.addEventListener("input", function () { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 160) + "px"; });
  }
  var chips = document.getElementById("chips");
  if (chips) chips.addEventListener("click", function (e) { var b = e.target.closest("button[data-q]"); if (b) send(b.getAttribute("data-q")); });
  var rail = document.querySelector(".ai-rail");
  if (rail) rail.addEventListener("click", function (e) { var b = e.target.closest("button[data-q]"); if (b) send(b.getAttribute("data-q")); });
  var menu = document.querySelector(".menu"), links = document.querySelector(".links");
  if (menu && links) {
    menu.addEventListener("click", function (e) { e.stopPropagation(); var opened = links.classList.toggle("open"); menu.setAttribute("aria-expanded", opened ? "true" : "false"); });
    document.addEventListener("click", function (e) { if (!links.classList.contains("open")) return; if (links.contains(e.target) || menu.contains(e.target)) return; links.classList.remove("open"); });
  }
})();
