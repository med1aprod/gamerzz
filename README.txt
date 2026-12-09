Nexus RP — play.nexusroleplay.ru
Repo: med1aprod/gamerzz

== Уже в репозитории ==
- Весь HTML (index, rules, donate, discord, news, team, faq, not-approved)
- config.js — публичные настройки сайта и имя модели Workers AI (без API-ключей)
- n.ai: /m/nexus/intelligence.html + nai-app.js
- aurora.js / aurora.css — общий анимированный цветной фон + курсор
- site.js — новости API, tilt, maintenance, патч меню n.ai + футер «Север Оператив» + multi-favicon links
- vercel.json rewrites (not-approved, admin, intelligence)
- robots.txt

== Залей вручную 1 раз (бинарь из zip) ==
favicon.png
favicon-120.png   (Яндекс)
favicon-144.png   (Google)
apple-touch-icon.png

Файлы лежат в локальном nexus_full_site.zip у сборки.

== Проверка ==
1. Vercel redeploy с main
2. /m/nexus/intelligence — чат n.ai
3. Меню: пункт n.ai
4. Футер: Север Оператив → alarm.nexusroleplay.ru
5. Hard maintenance → /not-approved.html


n.ai API через Cloudflare Worker
--------------------------------
n.ai отправляет запросы на /api/nai на этом же домене. Ключ Groq больше
не хранится в config.js или браузере: он должен быть добавлен в Cloudflare
как секрет Worker с именем GROQ_API_KEY.

Перед деплоем владелец Cloudflare должен:
1. Проверить, что Worker gamerzz подключён к этому репозиторию и использует
   wrangler.toml + _worker.js (Workers Static Assets).
2. В корне проекта выполнить: npx wrangler secret put GROQ_API_KEY
   Вставить ключ непосредственно в терминал Cloudflare/Wrangler, не в GitHub,
   не в этот чат и не в config.js.
3. Выполнить: npx wrangler deploy
4. Проверить POST /api/nai. В конфигурации есть лимит 12 запросов в минуту
   на IP. Это базовая защита от злоупотребления.

Запросы идут из Cloudflare Worker к официальному API Groq. Это не VPN и не
гарантия доступности: если Groq ограничивает сам аккаунт или регион,
серверный маршрут эти ограничения не отменит.
