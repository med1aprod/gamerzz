(() => {
  // Both API handlers supply the system prompt and rules.
  const history = [];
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
  function cells(row) {
    return row
      .trim()
      .replace(/^\||\|$/g, "")
      .split(/(?<!\\)\|/)
      .map((s) => s.trim().replace(/\\\|/g, "|"));
  }
  function tableRow(row, tag) {
    return (
      "<tr>" +
      row
        .map(
          (cell) => "<" + tag + ">" + inlineMarkdown(cell) + "</" + tag + ">",
        )
        .join("") +
      "</tr>"
    );
  }
  conversation.addEventListener("click", async (event) => {
    const button = event.target.closest(".copy-code");
    if (!button) return;
    const code = button.closest("figure").querySelector("code");
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = "Скопировано";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = "Код выделен";
    }
    setTimeout(() => (button.textContent = "Копировать"), 1800);
  });
  function inlineMarkdown(value) {
    let out = esc(value.replaceAll("\u0000", ""));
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
    const lines = String(value).replace(/\r\n?/g, "\n").split("\n"),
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
        const type = quote[0]
          .match(/^\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]\s*/i)?.[1]
          .toUpperCase();
        const labels = {
          NOTE: "Примечание",
          TIP: "Совет",
          WARNING: "Внимание",
          IMPORTANT: "Важно",
          CAUTION: "Осторожно",
        };
        if (type) quote[0] = quote[0].replace(/^\[!\w+\]\s*/, "");
        html.push(
          (type
            ? '<blockquote class="' +
              type +
              '"><strong>' +
              labels[type] +
              "</strong>"
            : "<blockquote>") +
            quote
              .filter(Boolean)
              .map((x) => "<p>" + inlineMarkdown(x) + "</p>")
              .join("") +
            "</blockquote>",
        );
        quote = [];
      }
    };
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      const fence = line.match(/^\x60{3}([^\x60]*)$/);
      if (fence) {
        flushP();
        flushList();
        flushQuote();
        const code = [];
        while (++i < lines.length && !/^\s*\x60{3}\s*$/.test(lines[i]))
          code.push(lines[i]);
        html.push(
          "<figure><figcaption>" +
            esc(fence[1].trim() || "Код") +
            '<button class="copy-code" type="button">Копировать</button></figcaption><pre tabindex="0"><code>' +
            esc(code.join("\n")) +
            "</code></pre></figure>",
        );
        continue;
      }
      if (line.includes("|") && lines[i + 1]?.includes("|")) {
        const header = cells(line),
          divider = cells(lines[i + 1]);
        if (
          header.length === divider.length &&
          divider.every((d) => /^:?-{3,}:?$/.test(d))
        ) {
          flushP();
          flushList();
          flushQuote();
          html.push(
            '<div class="answer-table" tabindex="0"><table><thead>' +
              tableRow(header, "th") +
              "</thead><tbody>",
          );
          i++;
          while (lines[i + 1]?.includes("|")) {
            const row = cells(lines[++i]);
            html.push(
              tableRow(
                header.map((_, index) => row[index] ?? ""),
                "td",
              ),
            );
          }
          html.push("</tbody></table></div>");
          continue;
        }
      }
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
    conversation.scrollTop =
      role === "user"
        ? conversation.scrollHeight
        : conversation.scrollTop +
          el.getBoundingClientRect().top -
          conversation.getBoundingClientRect().top -
          12;
  }
  function finish() {
    typing.classList.remove("active");
    steps.forEach((el) => el.classList.remove("active", "done"));
    caption.textContent = "";
    busy = false;
    send.disabled = false;
    input.focus({ preventScroll: true });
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
      body: JSON.stringify({ messages: history.slice(-16), mode: "standard" }),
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
