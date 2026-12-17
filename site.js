(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const API = window.NEXUS_CONFIG?.apiUrl;
  const menu = $("#menu"),
    toggle = $(".menu-toggle");
  function setMenu(open) {
    menu.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open);
    toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  }
  toggle.onclick = () => setMenu(!menu.classList.contains("open"));
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".site-header") || e.target.closest("a"))
      setMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("open")) {
      setMenu(false);
      toggle.focus();
    }
  });
  all("[data-year]").forEach(
    (el) => (el.textContent = new Date().getFullYear()),
  );

  // Encode the normal of a rounded rectangle in red and green. Only its bevel bends light.
  function lens(element, index) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    element.onpointermove = (e) => {
      if (reduced.matches || e.pointerType !== "mouse") return;
      const box = element.getBoundingClientRect();
      element.style.setProperty("--x", e.clientX - box.left + "px");
      element.style.setProperty("--y", e.clientY - box.top + "px");
    };
    element.onpointerleave = () => element.style.removeProperty("--x");
    if (
      !/(Chrome|Chromium)\//.test(navigator.userAgent) ||
      !window.ResizeObserver ||
      !window.SVGFEDisplacementMapElement
    )
      return;
    const id = "lens-" + index;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("style", "position:absolute;width:0;height:0");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML =
      '<defs><filter id="' +
      id +
      '" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage width="100%" height="100%" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" scale="38"/></filter></defs>';
    document.body.append(svg);
    new ResizeObserver(() => {
      const canvas = document.createElement("canvas");
      const w = (canvas.width = element.offsetWidth),
        h = (canvas.height = element.offsetHeight);
      if (!w || !h) return;
      const r = Math.min(
        h / 2,
        parseFloat(getComputedStyle(element).borderRadius),
      );
      const ctx = canvas.getContext("2d"),
        map = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const dx = x - Math.max(r, Math.min(x, w - r));
          const dy = y - Math.max(r, Math.min(y, h - r));
          const length = Math.sqrt(dx * dx + dy * dy);
          const t = Math.max(0, 1 - (r - length) / 15);
          const k = (118 * t * t) / (length || 1),
            i = (y * w + x) * 4;
          map.data[i] = 127.5 - dx * k;
          map.data[i + 1] = 127.5 - dy * k;
          map.data[i + 3] = 255;
        }
      ctx.putImageData(map, 0, 0);
      svg.querySelector("feImage").setAttribute("href", canvas.toDataURL());
      element.style.setProperty(
        "--lens",
        "blur(9px) saturate(155%) url(#" + id + ")",
      );
    }).observe(element);
  }
  all(".site-header,.lens,.nai-composer").forEach(lens);

  all(".faq-q,.nx-faq-q").forEach((button) => {
    const answer = button.nextElementSibling;
    function expand(open) {
      button.setAttribute("aria-expanded", open);
      answer.setAttribute("aria-hidden", !open);
      answer.hidden = !open;
    }
    expand(false);
    button.onclick = () => expand(answer.hidden);
  });
  function filter(items, input, empty) {
    const query = input.value.trim().toLowerCase();
    items.forEach(
      (item) => (item.hidden = !item.textContent.toLowerCase().includes(query)),
    );
    empty.hidden = items.some((item) => !item.hidden);
    empty.classList.toggle("show", !empty.hidden);
  }
  const faq = $("#faqSearch");
  if (faq) faq.oninput = () => filter(all(".nx-faq-item"), faq, $("#faqEmpty"));
  const rules = $("#rulesSearch");
  if (rules) {
    const tabs = all("[data-tab]");
    rules.oninput = () =>
      filter(
        all(".panel.active .rule-card,.panel.active tbody tr"),
        rules,
        $("#rulesEmpty"),
      );
    tabs.forEach(
      (tab) =>
        (tab.onclick = () => {
          tabs.forEach((t) => {
            t.classList.toggle("active", t === tab);
            t.setAttribute("aria-pressed", t === tab);
          });
          all("[data-panel]").forEach((panel) => {
            panel.hidden = panel.dataset.panel !== tab.dataset.tab;
            panel.classList.toggle("active", !panel.hidden);
          });
          rules.oninput();
        }),
    );
    tabs[0].click();
    const dialog = $("#ruleModal");
    $("#rmClose").onclick = () => dialog.close();
    dialog.onclick = (e) => {
      if (e.target === dialog) dialog.close();
    };
    all(".rule-card").forEach((card) => {
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-haspopup", "dialog");
      card.onkeydown = (e) => {
        if (["Enter", " "].includes(e.key)) {
          e.preventDefault();
          card.click();
        }
      };
      card.onclick = () => {
        for (const [id, selector] of Object.entries({
          Kicker: ".num",
          Title: "h3",
          Desc: "p",
          Pen: ".penalty",
        })) {
          $("#rm" + id).textContent =
            card.querySelector(selector)?.textContent || "";
        }
        dialog.showModal();
      };
    });
  }

  const team = $("#teamRoot");
  if (team)
    fetch("/team.json")
      .then((r) => r.json())
      .then(({ members }) => {
        const avatars = {
          probablywornet: "wornet",
          coldcsh: "coldcash",
          moxitopc: "moxitopc",
          med1aprod: "med1aprod",
        };
        team.replaceChildren(
          ...members.map((member) => {
            const card = document.createElement("article");
            card.className = "nx-member nx-glass";
            const image = new Image();
            image.className = "nx-avatar";
            image.alt = "";
            image.onerror = () => {
              image.onerror = null;
              image.src = "/favicon-144.png";
            };
            const local = avatars[member.username];
            image.src = local ? "/avatar-" + local + ".jpg" : member.avatar;
            const name = document.createElement("h3");
            name.textContent = member.display_name || member.username;
            card.append(image, name);
            for (const role of ["@" + member.username, ...member.roles]) {
              const label = document.createElement("span");
              label.className = "nx-role";
              label.textContent = role;
              card.append(label);
            }
            return card;
          }),
        );
        if (!members.length) team.textContent = "Команда пока не опубликована.";
      })
      .catch(() => (team.textContent = "Не удалось загрузить список команды."));

  const snow = $("#snow"),
    layer = document.createElement("div");
  layer.className = "snow";
  layer.setAttribute("aria-hidden", "true");
  const key = "nexus-new-year-theme";
  function winter(on) {
    snow?.setAttribute("aria-pressed", on);
    layer.remove();
    document.documentElement.classList.toggle("winter", on);
    if (!on) return;
    layer.replaceChildren();
    for (let i = 0; i < 55; i++) {
      const flake = document.createElement("i");
      flake.style.left = Math.random() * 100 + "%";
      flake.style.width = flake.style.height = 1 + Math.random() * 4 + "px";
      flake.style.animationDuration = 7 + Math.random() * 14 + "s";
      flake.style.animationDelay = -Math.random() * 21 + "s";
      layer.append(flake);
    }
    document.body.append(layer);
  }
  try {
    winter(localStorage.getItem(key) === "true");
  } catch {}
  if (snow)
    snow.onclick = () => {
      const on = snow.getAttribute("aria-pressed") !== "true";
      winter(on);
      try {
        localStorage.setItem(key, String(on));
      } catch {}
    };

  function fetchPublic() {
    if (!API) return Promise.resolve(null);
    var sep = API.indexOf("?") >= 0 ? "&" : "?";
    return fetch(API + sep + "action=public")
      .then(function (r) {
        return r.json();
      })
      .catch(function () {
        return null;
      });
  }

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showSoft(text) {
    if (document.getElementById("softMaint")) return;
    var bar = document.createElement("div");
    bar.id = "softMaint";
    bar.className = "soft-maint";
    bar.innerHTML =
      "<span>⚠</span><span>" +
      esc(text || "Технические работы. Возможны баги.") +
      "</span>";
    document.body.insertBefore(bar, document.body.firstChild);
  }

  function applyPublicData(d) {
    if (!d || !d.ok) return;
    if ($("#dcMembers") && d.discord_guild_id) {
      fetch(
        "https://discord.com/api/guilds/" + d.discord_guild_id + "/widget.json",
      )
        .then((r) => r.json())
        .then((data) => {
          if (data.presence_count != null)
            $("#dcMembers").textContent =
              data.presence_count + " онлайн · " + data.name;
        })
        .catch(() => {});
    }
    if (d.maintenance === "hard") {
      if (location.pathname.indexOf("not-approved") === -1)
        location.replace("/not-approved.html");
      return;
    }
    if (d.maintenance === "soft") showSoft(d.soft_text);
    var list = document.getElementById("newsList");
    if (list && d.news && d.news.length) {
      list.innerHTML = d.news
        .map(function (n) {
          return (
            '<article class="news-card glass tilt-card"><div class="news-accent"></div><div class="news-body"><div class="news-meta">' +
            (n.date ? '<span class="date">' + esc(n.date) + "</span>" : "") +
            (n.status
              ? '<span class="news-status">' + esc(n.status) + "</span>"
              : "") +
            (n.category
              ? '<span class="news-tag">' + esc(n.category) + "</span>"
              : "") +
            "</div><h3>" +
            esc(n.title) +
            "</h3><p>" +
            esc(n.body) +
            "</p></div></article>"
          );
        })
        .join("");
    }
  }

  window.NEXUS = { fetchPublic };
  if (!document.body.classList.contains("not-approved"))
    fetchPublic().then(applyPublicData);
})();
