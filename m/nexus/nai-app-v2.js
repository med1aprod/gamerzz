(() => {
  const input = document.getElementById("lookup");
  if (!input) return;
  const results = document.getElementById("results");
  const status = document.getElementById("status");
  const clean = node => node.textContent.replace(/\s+/g, " ").trim();
  const normalize = text => text.toLowerCase().replaceAll("ё", "е");
  let entries = [];
  function show() {
    const terms = normalize(input.value).match(/[а-яa-z0-9]+/g) || [];
    const hits = entries.filter(item => terms.every(word =>
      word.length <= 3 ? item.words.includes(word) : item.text.includes(word)
    ));
    results.replaceChildren();
    status.textContent = hits.length ? "Найдено материалов — " + hits.length :
      "Совпадений нет. Попробуй название нарушения или его сокращение.";
    for (const hit of hits) {
      const card = document.createElement("article");
      card.className = "info nx-glass";
      const title = document.createElement("h2");
      const body = document.createElement("p");
      const source = document.createElement("a");
      title.textContent = hit.title;
      body.textContent = hit.body;
      source.href = hit.url;
      source.textContent = hit.url.includes("faq") ? "FAQ →" : "Правила →";
      card.append(title, body, source);
      results.append(card);
    }
  }
  async function read(url, selector) {
    const response = await fetch(url, {credentials:"omit"});
    if (!response.ok) throw Error("Unavailable");
    const doc = new DOMParser().parseFromString(await response.text(), "text/html");
    return Array.from(doc.querySelectorAll(selector), node => {
      const heading = node.querySelector("h3,button,td");
      const title = clean(heading).replace(/\s*\+$/, "");
      heading.remove();
      const body = clean(node);
      const text = normalize(title + " " + body);
      return {title, body, url, text, words:text.split(/[^а-яa-z0-9]+/)};
    });
  }
  Promise.all([read("/faq.html", ".nx-faq-item"), read("/rules.html", ".rule-card,.punish tbody tr")])
    .then(groups => {
      entries = groups.flat();
      input.oninput = show;
      document.querySelectorAll("#examples button").forEach(button => {
        button.onclick = () => { input.value = clean(button); show(); input.focus(); };
      });
      show();
    }).catch(() => {status.textContent = "Не удалось загрузить справочник. Открой правила или FAQ ниже.";});
})();
