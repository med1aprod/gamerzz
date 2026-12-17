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

  const header = $(".site-header");
  const contrast = () => header.classList.toggle("scrolled", scrollY > 48);
  contrast();
  addEventListener("scroll", contrast, { passive: true });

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
    // Separate refraction paths keep chromatic dispersion confined to the bevel.
    const channels = [46, 52, 59].map((scale, i) => {
      const matrix = [0, 1, 2].map((c) =>
        c === i ? ["1 0 0 0 0", "0 1 0 0 0", "0 0 1 0 0"][c] : "0 0 0 0 0",
      );
      return `<feDisplacementMap in="SourceGraphic" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/>
        <feColorMatrix values="${matrix.join(" ")} 0 0 0 1 0" result="channel${i}"/>`;
    });
    svg.innerHTML = `<defs><filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feImage width="100%" height="100%" preserveAspectRatio="none" result="map"/>
      ${channels.join("")}
      <feBlend in="channel0" in2="channel1" mode="screen" result="rg"/>
      <feBlend in="rg" in2="channel2" mode="screen"/>
    </filter></defs>`;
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
          const t = Math.min(1, Math.max(0, 1 - (r - length) / 13));
          const k = (112 * t * Math.sqrt(t)) / (length || 1),
            i = (y * w + x) * 4;
          map.data[i] = 127.5 - dx * k;
          map.data[i + 1] = 127.5 - dy * k;
          map.data[i + 3] = 255;
        }
      ctx.putImageData(map, 0, 0);
      svg.querySelector("feImage").setAttribute("href", canvas.toDataURL());
      element.style.setProperty(
        "--lens",
        "blur(1.15px) saturate(118%) url(#" + id + ")",
      );
    }).observe(element);
  }
  all(".site-header,.lens,.nai-composer,.elite").forEach(lens);

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  function reveal(node, delay = 0) {
    if (motion.matches || !node.animate) return;
    node.animate(
      [
        { opacity: 0, translate: "0 13px" },
        { opacity: 1, translate: "0 0" },
      ],
      {
        duration: 380,
        delay,
        easing: "cubic-bezier(.2,.7,.2,1)",
        fill: "backwards",
      },
    );
  }
  if (window.IntersectionObserver) {
    const observer = new IntersectionObserver((entries) => {
      let i = 0;
      for (const entry of entries)
        if (entry.isIntersecting) {
          reveal(entry.target, Math.min(i++, 5) * 40);
          observer.unobserve(entry.target);
        }
    });
    all(
      ".rule-card,.card,.nx-panel,.feat,.nx-news-item,.faq-item,.nx-faq-item",
    ).forEach((node) => observer.observe(node));
  }

  all(".faq-q,.nx-faq-q").forEach((button) => {
    const answer = button.nextElementSibling;
    function expand(open) {
      button.setAttribute("aria-expanded", open);
      answer.setAttribute("aria-hidden", !open);
      answer.hidden = !open;
      if (open) reveal(answer);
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
            if (!panel.hidden) reveal(panel);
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
        reveal(dialog);
      };
    });
  }

  // Rasterise the ribbons only when their container changes size.
  const sky = $(".hero") || document.body;
  const canvas = document.createElement("canvas");
  canvas.className = "ribbons";
  canvas.setAttribute("aria-hidden", "true");
  sky.prepend(canvas);
  function drawSky() {
    const ratio = Math.min(devicePixelRatio, 1.6);
    const w = (canvas.width = canvas.clientWidth * ratio),
      h = (canvas.height = canvas.clientHeight * ratio);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let seed = 32;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < (w * h) / 7200; i++) {
      const x = random() * w,
        y = random() * h,
        r = (random() ** 4 * 1.65 + 0.38) * ratio;
      ctx.fillStyle = "rgba(208,233,255," + (0.2 + random() * 0.7) + ")";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (i % 11 === 0) {
        ctx.fillRect(x - r * 4, y - 0.45, r * 8, 0.9);
        ctx.fillRect(x - 0.45, y - r * 4, 0.9, r * 8);
      }
    }
    ctx.scale(w / 1500, h / 900);
    ctx.globalCompositeOperation = "lighter";
    for (let band = 0; band < 2; band++) {
      const g = ctx.createLinearGradient(0, 0, 1500, 0);
      g.addColorStop(0, "#447eff");
      g.addColorStop(0.36, "#364aaa");
      g.addColorStop(0.65, band ? "#6945ec" : "#269aff");
      g.addColorStop(1, band ? "#555aff" : "#43d7ff");
      ctx.strokeStyle = g;
      for (let i = 0; i < 65; i++) {
        const t = i / 64;
        ctx.globalAlpha = 0.035 + 0.27 * (1 - t) ** 5;
        ctx.lineWidth = i === 0 ? 2 : 1;
        ctx.beginPath();
        if (band) {
          ctx.moveTo(-40, 795 - 100 * t);
          ctx.bezierCurveTo(
            520,
            300 + 390 * t,
            930,
            1120 - 320 * t,
            1580,
            320 + 280 * t,
          );
        } else {
          ctx.moveTo(-40, 500 + 250 * t);
          ctx.bezierCurveTo(
            640,
            1180 - 90 * t,
            1020,
            260 + 690 * t,
            1570,
            160 - 280 * t,
          );
        }
        ctx.stroke();
      }
    }
  }
  drawSky();
  if (window.ResizeObserver) new ResizeObserver(drawSky).observe(canvas);
  else addEventListener("resize", drawSky);

  function popup(title, content) {
    const dialog = document.createElement("dialog");
    dialog.className = "popup";
    dialog.setAttribute("aria-label", title);
    const close = document.createElement("button");
    close.className = "popup-close";
    close.setAttribute("aria-label", "Закрыть");
    close.textContent = "×";
    close.onclick = () => dialog.close();
    dialog.append(close, content);
    dialog.onclick = (e) => {
      if (e.target === dialog) dialog.close();
    };
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
    reveal(dialog);
  }
  all(".communities").forEach(
    (btn) =>
      (btn.onclick = () => {
        const box = document.createElement("div");
        const discord = $(".nav-discord");
        box.innerHTML = "<h2>Наши сообщества</h2>";
        const networks = [
          [
            "TikTok",
            "@play.nexusroleplay.ru",
            "https://www.tiktok.com/@play.nexusroleplay.ru",
            "M10 3h4c.4 3.1 2 4.8 5 5v4a9 9 0 0 1-5-1.6v5a6 6 0 1 1-7-6v4a2.1 2.1 0 1 0 3 2Z",
          ],
          [
            "Telegram",
            "@playnxs",
            "https://t.me/playnxs",
            "M21.7 4.4 18.5 20c-.2 1-1 1.1-1.7.6l-5.2-3.9-2.5 2.4c-.3.2-.5.4-.9.4l.4-5.3 9.6-8.7c.4-.4-.1-.6-.6-.3L5.7 12.8.9 11.3c-1-.3-1-1 .2-1.5L20 2.6c1-.4 1.9.2 1.7 1.8Z",
          ],
          [
            "Discord",
            "Nexus RP",
            discord.href,
            discord.querySelector("path").getAttribute("d"),
          ],
        ];
        for (const [name, handle, url, path] of networks) {
          const link = document.createElement("a");
          link.className = "network";
          link.href = url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.innerHTML =
            '<svg width="28" height="28" fill="currentColor" aria-hidden="true" viewBox="0 0 24 24"><path d="' +
            path +
            '"/></svg><span>' +
            name +
            "<small>" +
            handle +
            "</small></span>↗";
          box.append(link);
        }
        popup("Наши сообщества", box);
      }),
  );

  const team = $("#teamRoot");
  const icons = new Map([
    ["1505647979154112737", "owner.png"],
    ["1519412454269124761", "sovet.png"],
    ["1506012367803384021", "dev.png"],
    ["1507118964504002771", "oper director.png"],
    ["1519715767984062467", "pr.svg"],
  ]);
  function roleLabel(role, tag) {
    const label = document.createElement(tag);
    label.className = "role-label";
    if (icons.has(role.id)) {
      const icon = new Image(30, 30);
      icon.alt = "";
      icon.src = "/role-icons/" + icons.get(role.id);
      label.append(icon);
    }
    label.append(role.name);
    return label;
  }
  function avatarFor(member) {
    const avatar = new Image(88, 88);
    avatar.className = "nx-avatar";
    avatar.alt = "";
    avatar.onerror = () => {
      avatar.onerror = null;
      avatar.src = "/favicon-144.png";
    };
    avatar.src = member.avatar || "/favicon-144.png";
    return avatar;
  }
  function profile(member, roles) {
    const card = document.createElement("button");
    card.className = "nx-member nx-glass";
    card.setAttribute("aria-haspopup", "dialog");
    const name = member.display_name || member.username;
    const title = document.createElement("strong");
    title.textContent = name;
    const handle = document.createElement("span");
    handle.className = "nx-role";
    handle.textContent = "@" + member.username;
    const more = document.createElement("span");
    more.className = "profile-link";
    more.textContent = "Профиль ↗";
    card.append(
      avatarFor(member),
      title,
      handle,
      ...roles.map((role) => roleLabel(role, "span")),
      more,
    );
    card.onclick = () => {
      const bio = document.createElement("div");
      bio.className = "bio";
      const heading = document.createElement("h2");
      heading.textContent = name;
      const list = document.createElement("div");
      list.className = "profile-roles";
      list.append(...roles.map((role) => roleLabel(role, "span")));
      bio.append(avatarFor(member), heading, handle.cloneNode(true), list);
      if (/^\d+$/.test(member.id)) {
        const link = document.createElement("a");
        link.href = "https://discord.com/users/" + member.id;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.className = "button primary";
        link.textContent = "Профиль в Discord ↗";
        bio.append(link);
      }
      popup(name, bio);
    };
    return card;
  }
  function roster({ members }) {
    team.replaceChildren();
    if (!members.length) {
      team.textContent = "Команда пока не опубликована.";
      return;
    }
    const groups = new Map();
    const entries = members.map((member) => {
      const roles = (member.roles || []).map((name, i) => ({
        name,
        id: String(member.role_ids?.[i] ?? name),
      }));
      roles.forEach((role) => groups.set(role.id, role));
      const card = profile(member, roles);
      team.append(card);
      return { card, roles };
    });
    if (document.body.classList.contains("index")) return;
    const filters = document.createElement("div");
    filters.className = "role-filters";
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "Фильтр по роли");
    for (const role of [
      { id: "", name: "Все · " + members.length },
      ...groups.values(),
    ]) {
      const button = roleLabel(role, "button");
      button.setAttribute("aria-pressed", !role.id);
      button.onclick = () => {
        for (const item of filters.children)
          item.setAttribute("aria-pressed", item === button);
        entries.forEach(
          ({ card, roles }) =>
            (card.hidden =
              Boolean(role.id) && !roles.some((r) => r.id === role.id)),
        );
      };
      filters.append(button);
    }
    team.before(filters);
  }
  if (team)
    fetch("/team.json", { cache: "no-store" })
      .then((r) => r.json())
      .then(roster)
      .catch(() => (team.textContent = "Не удалось загрузить список команды."));

  const snow = $("#snow"),
    layer = document.createElement("div");
  layer.className = "snow";
  layer.setAttribute("aria-hidden", "true");
  const key = "nexus-new-year-theme";
  const switcher = document.createElement("button");
  switcher.className = "winter-switch";
  switcher.type = "button";
  switcher.title = "Новогодний стиль";
  switcher.setAttribute("aria-label", switcher.title);
  switcher.innerHTML =
    '<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"><path id="ice" d="M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3"/><use href="#ice" transform="rotate(60 12 12)"/><use href="#ice" transform="rotate(120 12 12)"/></svg>';
  toggle.before(switcher);
  const forest = document.createElement("div");
  forest.className = "forest";
  forest.setAttribute("aria-hidden", "true");
  const lights = document.createElement("div");
  lights.className = "festoon";
  lights.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 32; i++) {
    const bulb = document.createElement("span");
    bulb.style.setProperty(
      "--drop",
      6 + 14 * Math.sin((i * Math.PI) / 8) ** 2 + "px",
    );
    bulb.style.animationDelay = -(i % 7) * 0.4 + "s";
    lights.append(bulb);
  }
  function winter(on) {
    switcher.setAttribute("aria-pressed", on);
    forest.remove();
    lights.remove();
    snow?.setAttribute("aria-pressed", on);
    layer.remove();
    document.documentElement.classList.toggle("winter", on);
    if (!on) return;
    document.body.append(forest, lights);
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
  let active = false;
  try {
    active = localStorage.getItem(key) === "true";
  } catch {}
  winter(active);
  function toggleWinter() {
    const on = switcher.getAttribute("aria-pressed") !== "true";
    winter(on);
    try {
      localStorage.setItem(key, String(on));
    } catch {}
  }
  if (snow) snow.onclick = toggleWinter;
  switcher.onclick = toggleWinter;
  addEventListener("storage", (event) => {
    if (event.key === key) winter(event.newValue === "true");
  });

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
