(function () {
  var CFG = window.NEXUS_CONFIG || {};
  var MISTRAL_BASE = "https://api.mistral.ai/v1";
  var GROQ_BASE = "https://api.groq.com/openai/v1";
  var MISTRAL_MODEL = (CFG && CFG.mistralModel) || "mistral-small-latest";
  var GROQ_MODEL = (CFG && CFG.groqModel) || "openai/gpt-oss-120b";
  var SYSTEM = [
    "Ты — n.ai, официальный интеллект проекта Nexus RP (Roblox RolePlay) от создателей проекта.",
    "Имя только n.ai. Никогда не называй Llama, Qwen, Meta, Groq, OpenAI, ChatGPT, Mistral, Claude.",
    "Язык: русский. Не выдумывай наказания.",
    "Если спрашивают, какая ты модель или кто тебя создал, никогда не утверждай, что ты GPT, ChatGPT или другая модель. Ты — n.ai. Не угадывай провайдера; приложение само покажет фактический канал и модель в режиме разработчика.",
    "НИКОГДА не пиши код/скрипты. На просьбы о коде: «Я конечно могу сделать, но политика Nexus Intelligence ограничивает это.»",
    "ПГО = Правила Государственных Организаций. DM DeathMatch. DB DriveBy. PG PowerGaming. SK SpawnKill. TK TeamKill. NRP NonRP. RK Revenge Kill. MG MetaGaming.",
    "1.1 DM → Demorgan 60–120 мин | 1.2 DB → 45–90 | 1.3 PG → 60/WARN | 1.4 SK → WARN/Ban 3д | 1.5 TK → 120/WARN | 1.6 NRP → 30–90 | 1.7 RK → 60 | 1.8 MG → 30 | 1.9 Mass DM → Ban 7–15д",
    "Ссылки: Discord https://discord.gg/gRdeVkG5vf | Донат https://pay.cloudtips.ru/p/3eaaca3d | Север Оператив https://alarm.nexusroleplay.ru",
    "Формат: отвечай естественно и кратко. Не добавляй заголовки, блоки «факт», таблицы или ссылки, если пользователь прямо этого не просил. На приветствие отвечай обычным приветствием. Не добавляй рекламные ссылки к каждому ответу."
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
  var lastProvider = "mistral";
  var history = [{ role: "system", content: SYSTEM }];
  var busy = false;
  var scroll = document.getElementById("scroll");
  var input = document.getElementById("input");
  var sendBtn = document.getElementById("send");
  var typing = document.getElementById("typing");
  var toast = document.getElementById("toast");
  function getMistralKey() { var c = window.NEXUS_CONFIG || CFG || {}; return c.mistralKey || ""; }
  function getGroqKey() { var c = window.NEXUS_CONFIG || CFG || {}; return c.groqKey || ""; }
  function showErr(m) { if (!toast) return; toast.textContent = m; toast.classList.add("show"); setTimeout(function () { toast.classList.remove("show"); }, 5000); }
  function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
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
    else div.innerHTML = '<div class="bubble"><div class="who">n.ai</div><div class="md">' + renderMd(text) + "</div></div>";
    scroll.appendChild(div); scroll.scrollTop = scroll.scrollHeight;
  }
  function setBusy(on) { busy = on; if (sendBtn) sendBtn.disabled = on; if (typing) typing.classList.toggle("on", on); }
  function callAPI(base, key, model, messages) {
    return fetch(base + "/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({ model: model, messages: messages, temperature: 0.35, max_tokens: 2200 })
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) {
          var detail = data && (data.detail || data.error || data.message);
          var msg = typeof detail === "string" ? detail : (detail && (detail.message || detail.msg)) || (data && data.message) || ("HTTP " + res.status);
          var err = new Error(msg);
          err.status = res.status;
          err.code = (detail && detail.code) || (data && data.code) || "";
          err.type = (detail && detail.type) || (data && data.type) || "";
          throw err;
        }
        return { data: data, model: model, provider: base.indexOf("mistral") !== -1 ? "mistral" : "groq" };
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
      addMsg("assistant", "## Режим разработчика\n\n**#gamerzasadev** активен.\nОсновной: **Mistral** (`" + MISTRAL_MODEL + "`)\nРезерв: **Groq** (`" + GROQ_MODEL + "`)\nВыход: `#exitdev`.");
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
    var asksIdentity = /(?:ты\s+)?(?:какая|какой|кто|что\s+за).{0,55}(?:ии|нейросет|модель|интеллект|бот)|(?:какая|какой).{0,35}(?:модель|ии|нейросет)/i.test(text);
    if (asksIdentity) {
      addMsg("assistant", "Я — **n.ai**, официальный интеллект проекта Nexus RP. Я не ChatGPT и не GPT‑4; n.ai использует подключённую языковую модель для генерации ответов.");
      return;
    }
    if (/\\b(привет|здравствуй|доброе утро|добрый день|добрый вечер)\\b/i.test(text)) {
      addMsg("assistant", "Привет! Чем могу помочь по Nexus RP?");
      return;
    }
    if (/как дела|как ты\\??/i.test(text)) {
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
    var mKey = getMistralKey(), gKey = getGroqKey();
    function finishOk(result) {
      lastProvider = result.provider;
      var reply = (result.data.choices && result.data.choices[0] && result.data.choices[0].message && result.data.choices[0].message.content) || "";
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
      addMsg("assistant", "## Сбой связи\n\n**Не удалось получить ответ.** [Discord](https://discord.gg/gRdeVkG5vf)");
      setBusy(false);
    }
    if (mKey) {
      callAPI(MISTRAL_BASE, mKey, MISTRAL_MODEL, history).then(finishOk).catch(function (err) {
        if (gKey) {
          if (devMode) showErr("Mistral недоступен (" + (err.status || "?") + (err.code ? " / " + err.code : "") + "): " + (err.message || "ошибка") + " · Billing / Usage");
          return callAPI(GROQ_BASE, gKey, GROQ_MODEL, history).then(finishOk).catch(finishErr);
        }
        finishErr(err);
      });
    } else if (gKey) {
      callAPI(GROQ_BASE, gKey, GROQ_MODEL, history).then(finishOk).catch(finishErr);
    } else {
      finishErr(new Error("нет API-ключей"));
    }
  }
  if (sendBtn) sendBtn.addEventListener("click", function () { send(); });
  if (input) {
    input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
    input.addEventListener("input", function () { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 160) + "px"; });
  }
  var chips = document.getElementById("chips");
  if (chips) chips.addEventListener("click", function (e) { var b = e.target.closest("button[data-q]"); if (b) send(b.getAttribute("data-q")); });
  var menu = document.querySelector(".menu"), links = document.querySelector(".links");
  if (menu && links) {
    menu.addEventListener("click", function (e) { e.stopPropagation(); links.classList.toggle("open"); });
    document.addEventListener("click", function (e) { if (!links.classList.contains("open")) return; if (links.contains(e.target) || menu.contains(e.target)) return; links.classList.remove("open"); });
  }
})();
