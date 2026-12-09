(function () {
  var CFG = window.NEXUS_CONFIG || {};
  var BASE = "https://api.groq.com/openai/v1";
  var MODEL = (CFG && CFG.groqModel) || "qwen/qwen3.8-27b";

  var SYSTEM = [
    "Ты — n.ai, официальный интеллект проекта Nexus RP (Roblox RolePlay) от создателей проекта.",
    "Имя только n.ai. Никогда не называй Llama, Qwen, Meta, Groq, OpenAI, ChatGPT.",
    "Язык: русский. Не выдумывай наказания.",
    "НИКОГДА не пиши код/скрипты. На просьбы о коде: «Я конечно могу сделать, но политика Nexus Intelligence ограничивает это.»",
    "ПГО = Правила Государственных Организаций. DM DeathMatch. DB DriveBy. PG PowerGaming. SK SpawnKill. TK TeamKill. NRP NonRP. RK Revenge Kill. MG MetaGaming.",
    "1.1 DM → Demorgan 60–120 мин | 1.2 DB → 45–90 | 1.3 PG → 60/WARN | 1.4 SK → WARN/Ban 3д | 1.5 TK → 120/WARN | 1.6 NRP → 30–90 | 1.7 RK → 60 | 1.8 MG → 30 | 1.9 Mass DM → Ban 7–15д",
    "Ссылки: Discord https://discord.gg/gRdeVkG5vf | Донат https://pay.cloudtips.ru/p/3eaaca3d | Север Оператив https://alarm.nexusroleplay.ru",
    "Формат: # ## **факт** [текст](url) таблицы markdown."
  ].join("\n");

  var POLICY = "Я конечно могу сделать, но политика Nexus Intelligence ограничивает это.";
  var DEV_SYSTEM = [
    "Ты — n.ai в режиме разработчика (#gamerzasadev). Собеседник — владелец Nexus RP.",
    "Имя только n.ai. Русский. Прямой и конструктивный тон.",
    "Можно: жалобы, баги, идеи сайта/бота/правил, приоритеты, UX.",
    "Нельзя: полный production-код, чужие личные данные.",
    "Всегда n.ai."
  ].join("\n");

  var devMode = false;
  var history = [{ role: "system", content: SYSTEM }];
  var busy = false;

  var scroll = document.getElementById("scroll");
  var input = document.getElementById("input");
  var sendBtn = document.getElementById("send");
  var typing = document.getElementById("typing");
  var toast = document.getElementById("toast");

  function resolveKey() {
    var c = window.NEXUS_CONFIG || CFG || {};
    if (c.groqKey) return c.groqKey;
    try {
      if (c._k && c._k.length) {
        var p = "NexusRP-n.ai-2026-play";
        var b = atob(c._k.join(""));
        var out = "";
        for (var i = 0; i < b.length; i++) out += String.fromCharCode(b.charCodeAt(i) ^ p.charCodeAt(i % p.length));
        c.groqKey = out;
        return out;
      }
    } catch (e) {}
    return "";
  }

  function showErr(m) {
    if (!toast) return;
    toast.textContent = m;
    toast.classList.add("show");
    setTimeout(function () { toast.classList.remove("show"); }, 5000);
  }

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function codeReq(t) {
    t = (t || "").toLowerCase();
    return ["напиши код", "напиши скрипт", "write code", "javascript", "python", "```", "function(", "сделай бота"].some(function (k) {
      return t.indexOf(k) !== -1;
    });
  }

  function isDevOn(text) {
    var t = (text || "").trim().toLowerCase().replace(/\s+/g, "");
    // accept #gamerzasadev and #gamerzzasadev and without #
    return t === "#gamerzasadev" || t === "#gamerzzasadev" ||
           t === "gamerzasadev" || t === "gamerzzasadev" ||
           /^#?gamerz+asadev$/.test(t);
  }
  function isDevOff(text) {
    var t = (text || "").trim().toLowerCase();
    return t === "#exitdev" || t === "exitdev" || /^#?exitdev\b/.test(t);
  }

  function inlineMd(s) {
    s = esc(s);
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    s = s.replace(/\*\*(.+?)\*\*/g, '<span class="hl">$1</span>');
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    return s;
  }

  function renderMd(raw) {
    raw = String(raw || "").replace(/```[\s\S]*?```/g, "\n");
    var lines = raw.split("\n"), html = "", i = 0;
    while (i < lines.length) {
      var line = lines[i], t = line.trim();
      if (/^##\s+/.test(line)) { html += "<h2>" + inlineMd(line.replace(/^##\s+/, "")) + "</h2>"; i++; continue; }
      if (/^#\s+/.test(line)) { html += "<h1>" + inlineMd(line.replace(/^#\s+/, "")) + "</h1>"; i++; continue; }
      if (t.charAt(0) === "|") {
        var rows = [];
        while (i < lines.length && lines[i].indexOf("|") !== -1) { rows.push(lines[i]); i++; }
        var cells = rows.map(function (r) {
          return r.split("|").map(function (c) { return c.trim(); }).filter(Boolean);
        }).filter(function (c, idx) {
          return idx === 0 || !c.every(function (x) { return /^:?-+:?$/.test(x); });
        });
        if (cells.length) {
          html += '<div class="table-wrap"><table><thead><tr>' +
            cells[0].map(function (c) { return "<th>" + inlineMd(c) + "</th>"; }).join("") +
            "</tr></thead><tbody>";
          for (var r = 1; r < cells.length; r++) {
            html += "<tr>" + cells[0].map(function (_, ci) {
              return "<td>" + inlineMd((cells[r] || [])[ci] || "") + "</td>";
            }).join("") + "</tr>";
          }
          html += "</tbody></table></div>";
        }
        continue;
      }
      if (/^[-*]\s+/.test(line)) {
        html += "<ul>";
        while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
          html += "<li>" + inlineMd(lines[i].replace(/^[-*]\s+/, "")) + "</li>";
          i++;
        }
        html += "</ul>";
        continue;
      }
      if (t === "") { i++; continue; }
      var p = [line]; i++;
      while (i < lines.length && lines[i].trim() && !/^#/.test(lines[i]) && !/^[-*]/.test(lines[i]) && lines[i].trim().charAt(0) !== "|") {
        p.push(lines[i]); i++;
      }
      html += "<p>" + inlineMd(p.join(" ")) + "</p>";
    }
    return html || "<p></p>";
  }

  function addMsg(role, text) {
    if (!scroll) return;
    var w = document.createElement("div");
    w.className = "msg " + (role === "user" ? "user" : "ai");
    if (role === "user") {
      w.innerHTML = '<div class="bubble"></div>';
      w.querySelector(".bubble").textContent = text;
    } else {
      w.innerHTML = '<div class="bubble"><div class="who">n.ai</div><div class="md"></div></div>';
      w.querySelector(".md").innerHTML = renderMd(text);
    }
    scroll.appendChild(w);
    scroll.scrollTop = scroll.scrollHeight;
  }

  function setBusy(v) {
    busy = v;
    if (sendBtn) sendBtn.disabled = v;
    if (typing) {
      typing.classList.toggle("on", v);
      if (v && scroll) {
        scroll.appendChild(typing);
        scroll.scrollTop = scroll.scrollHeight;
      }
    }
  }

  function send(text) {
    text = (text || (input && input.value) || "").trim();
    if (!text || busy) return;

    // DEV COMMANDS — no API key needed
    if (isDevOn(text)) {
      if (input) { input.value = ""; input.style.height = "auto"; }
      addMsg("user", text);
      devMode = true;
      history = [{ role: "system", content: DEV_SYSTEM }];
      addMsg("assistant", "# Режим разработчика\n\n**Активен.** Пиши жалобы, баги, идеи.\n\nВыход: `#exitdev`");
      return;
    }
    if (devMode && isDevOff(text)) {
      if (input) { input.value = ""; input.style.height = "auto"; }
      addMsg("user", text);
      devMode = false;
      history = [{ role: "system", content: SYSTEM }];
      addMsg("assistant", "Режим разработчика выключен.");
      return;
    }

    var KEY = resolveKey();
    if (!KEY) {
      showErr("n.ai: нет API-ключа в config.js");
      return;
    }

    if (input) { input.value = ""; input.style.height = "auto"; }
    addMsg("user", text);

    if (codeReq(text) && !devMode) {
      addMsg("assistant", POLICY);
      history.push({ role: "user", content: text }, { role: "assistant", content: POLICY });
      return;
    }

    history.push({ role: "user", content: text });
    setBusy(true);
    var model = (window.NEXUS_CONFIG && window.NEXUS_CONFIG.groqModel) || MODEL;

    fetch(BASE + "/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + KEY },
      body: JSON.stringify({ model: model, messages: history, temperature: 0.35, max_tokens: 2200 })
    })
      .then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok) throw new Error((data && data.error && data.error.message) || ("HTTP " + res.status));
          return data;
        });
      })
      .then(function (data) {
        var reply = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "";
        if (!devMode && (/```/.test(reply) || /\bfunction\s*\(/.test(reply))) reply = POLICY;
        reply = reply.replace(/\b(Qwen|Llama|LLaMA|Meta AI|ChatGPT|GPT-4|Groq)\b/gi, "n.ai");
        history.push({ role: "assistant", content: reply });
        if (history.length > 26) history = [history[0]].concat(history.slice(-24));
        addMsg("assistant", reply);
      })
      .catch(function (err) {
        showErr("n.ai: " + (err.message || "сбой"));
        addMsg("assistant", "## Сбой связи\n\n**Не удалось получить ответ.** [Discord](https://discord.gg/gRdeVkG5vf)");
      })
      .finally(function () { setBusy(false); });
  }

  if (sendBtn) sendBtn.addEventListener("click", function () { send(); });
  if (input) {
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
    });
    input.addEventListener("input", function () {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 160) + "px";
    });
  }
  var chips = document.getElementById("chips");
  if (chips) {
    chips.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-q]");
      if (b) send(b.getAttribute("data-q"));
    });
  }
  var menu = document.querySelector(".menu"), links = document.querySelector(".links");
  if (menu && links) {
    menu.addEventListener("click", function (e) {
      e.stopPropagation();
      links.classList.toggle("open");
    });
    document.addEventListener("click", function (e) {
      if (!links.contains(e.target) && e.target !== menu) links.classList.remove("open");
    });
  }
})();
