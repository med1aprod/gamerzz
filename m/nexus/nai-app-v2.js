(() => {
  const system =
    "Ты — n.ai, официальный интеллект проекта Nexus RP. Отвечай по-русски и используй базу правил.";
  const history = [
    {
      role: "system",
      content: system + "\n" + (window.NEXUS_NAI_KNOWLEDGE || ""),
    },
  ];
  const input = document.getElementById("naiInput"),
    send = document.getElementById("naiSend");
  const conversation = document.getElementById("naiConversation"),
    intro = document.getElementById("naiIntro");
  const typing = document.getElementById("naiThinking"),
    toast = document.getElementById("naiToast");
  const steps = [...document.querySelectorAll(".status-step")],
    caption = document.getElementById("statusCaption");
  let busy = false,
    stageTimer = null;
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  function stage(name) {
    steps.forEach((el) => {
      const n = el.dataset.stage,
        i = ["preparing", "thinking", "done"].indexOf(n),
        j = ["preparing", "thinking", "done"].indexOf(name);
      el.classList.toggle("active", n === name);
      el.classList.toggle("done", i < j);
    });
    caption.textContent =
      name === "preparing"
        ? "Подготавливаю запрос"
        : name === "thinking"
          ? "Анализирую запрос"
          : "Ответ готов";
    typing.classList.add("active");
  }
  function normalizeMarkdown(value) {
    return String(value ?? "")
      .replace(/\\([^\w\s])/g, "$1")
      .replace(/\\[ \t]*\r?\n/g, "\n")
      .replace(/\r\n?/g, "\n")
      .trim();
  }
  function inlineMarkdown(value) {
    let out = esc(value);
    const stash = [];
    const hold = (html) => {
      const key = "\u0000" + stash.length + "\u0000";
      stash.push(html);
      return key;
    };
    out = out.replace(/\x60([^\x60]+)\x60/g, (_, c) =>
      hold("<code>" + c + "</code>"),
    );
    out = out.replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      (_, label, url) =>
        hold(
          '<a href="' +
            url +
            '" target="_blank" rel="noopener noreferrer">' +
            label +
            "</a>",
        ),
    );
    out = out
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/__(.+?)__/g, "<strong>$1</strong>");
    out = out.replace(/~~(.+?)~~/g, "<del>$1</del>");
    out = out
      .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>")
      .replace(/(^|[^_])_([^_\n]+)_(?!_)/g, "$1<em>$2</em>");
    out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => stash[Number(i)]);
    return out;
  }
  function renderMarkdown(value) {
    const lines = normalizeMarkdown(value).split("\n"),
      html = [];
    let paragraph = [],
      list = null,
      quote = [];
    const flushP = () => {
      if (paragraph.length) {
        html.push("<p>" + inlineMarkdown(paragraph.join(" ")) + "</p>");
        paragraph = [];
      }
    };
    const flushList = () => {
      if (list) {
        html.push("</" + list + ">");
        list = null;
      }
    };
    const flushQuote = () => {
      if (quote.length) {
        html.push(
          "<blockquote>" +
            quote.map((x) => "<p>" + inlineMarkdown(x) + "</p>").join("") +
            "</blockquote>",
        );
        quote = [];
      }
    };
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) {
        flushP();
        flushList();
        flushQuote();
        continue;
      }
      let m;
      if ((m = line.match(/^(#{1,3})\s+(.+)$/))) {
        flushP();
        flushList();
        flushQuote();
        const n = m[1].length;
        html.push("<h" + n + ">" + inlineMarkdown(m[2]) + "</h" + n + ">");
        continue;
      }
      if (/^([-*_])(?:\s*\1){2,}$/.test(line)) {
        flushP();
        flushList();
        flushQuote();
        html.push("<hr>");
        continue;
      }
      if ((m = line.match(/^>\s?(.*)$/))) {
        flushP();
        flushList();
        quote.push(m[1]);
        continue;
      } else flushQuote();
      if ((m = line.match(/^\s*[-*+]\s+(.+)$/))) {
        flushP();
        if (list !== "ul") {
          flushList();
          html.push("<ul>");
          list = "ul";
        }
        html.push("<li>" + inlineMarkdown(m[1]) + "</li>");
        continue;
      }
      if ((m = line.match(/^\s*\d+[.)]\s+(.+)$/))) {
        flushP();
        if (list !== "ol") {
          flushList();
          html.push("<ol>");
          list = "ol";
        }
        html.push("<li>" + inlineMarkdown(m[1]) + "</li>");
        continue;
      }
      flushList();
      paragraph.push(line);
    }
    flushP();
    flushList();
    flushQuote();
    return html.join("");
  }
  function add(role, text) {
    const el = document.createElement("article");
    el.className = "nai-message " + role;
    const bubble = document.createElement("div");
    bubble.className = "nai-bubble";
    if (role === "user") {
      bubble.textContent = String(text ?? "");
    } else {
      const who = document.createElement("div");
      who.className = "nai-who";
      who.textContent = "NEXUS INTELLIGENCE";
      const md = document.createElement("div");
      md.className = "nai-md";
      md.innerHTML = renderMarkdown(text);
      bubble.append(who, md);
    }
    el.appendChild(bubble);
    conversation.appendChild(el);
    conversation.scrollTop = conversation.scrollHeight;
  }
  function finish() {
    typing.classList.remove("active");
    steps.forEach((el) => el.classList.remove("active", "done"));
    caption.textContent = "";
    busy = false;
    send.disabled = false;
    input.focus();
  }
  function request(q) {
    if (busy || !q.trim()) return;
    busy = true;
    send.disabled = true;
    input.value = "";
    input.style.height = "auto";
    intro.classList.add("compact");
    conversation.classList.add("visible");
    add("user", q);
    history.push({ role: "user", content: q });
    stage("preparing");
    stageTimer = setTimeout(() => {
      if (busy) stage("thinking");
    }, 500);
    fetch("/api/nai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ messages: history, mode: "standard" }),
    })
      .then((r) =>
        r.json().then((d) => {
          if (!r.ok || d.error) throw new Error(d.error || "API error");
          return d;
        }),
      )
      .then((d) => {
        clearTimeout(stageTimer);
        const answer = d.data.choices[0].message.content || "Ответ не получен.";
        history.push({ role: "assistant", content: answer });
        stage("done");
        setTimeout(() => {
          add("assistant", answer);
          finish();
        }, 650);
      })
      .catch((e) => {
        clearTimeout(stageTimer);
        history.pop();
        add(
          "assistant",
          "Не удалось получить ответ. Попробуй ещё раз чуть позже.",
        );
        input.value ||= q;
        finish();
      });
  }
  send.addEventListener("click", () => request(input.value));
  input.addEventListener("keydown", (e) => {
    if (!e.isComposing && e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      request(input.value);
    }
  });
  input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 150) + "px";
  });
  document.getElementById("naiSuggestions").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-q]");
    if (b) request(b.dataset.q);
  });
  const api = document.getElementById("naiApi");

  function status(available) {
    api.dataset.state = available ? "up" : "down";
    api.querySelector("span").textContent = available
      ? "n.ai на связи"
      : "Нет связи с n.ai";
  }
  fetch("/api/nai", { cache: "no-store" })
    .then((r) => r.json())
    .then((d) => status(d.authenticated && d.modelAvailable !== false))
    .catch(() => status(false));
})();
