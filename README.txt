Nexus RP — play.nexusroleplay.ru
Repo: med1aprod/gamerzz

== Уже в репозитории ==
- Весь HTML (index, rules, donate, discord, news, team, faq, not-approved)
- config.js — публичные настройки сайта (без API-ключей)
- n.ai: /m/nexus/intelligence.html + nai-app.js
- aurora.js / aurora.css — общий анимированный цветной фон + курсор
- site.js — новости API, tilt, maintenance, патч меню n.ai + футер «Север Оператив» + multi-favicon links
- vercel.json — legacy rewrites; основной хостинг сайта — ONREZA
- robots.txt

== Залей вручную 1 раз (бинарь из zip) ==
favicon.png
favicon-120.png   (Яндекс)
favicon-144.png   (Google)
apple-touch-icon.png

Файлы лежат в локальном nexus_full_site.zip у сборки.

== Проверка ==
1. Новый Production deploy в ONREZA после изменений
2. /m/nexus/intelligence — чат n.ai
3. Меню: пункт n.ai
4. Футер: Север Оператив → alarm.nexusroleplay.ru
5. Hard maintenance → /not-approved.html


n.ai API — Groq через ONREZA Functions
--------------------------------------
n.ai обращается к /api/nai на том же домене. На ONREZA API обслуживает
api/nai.nrz-fn.js (функция "nai"), а Edge Rule связывает точный путь
/api/nai с этой функцией. GROQ_API_KEY хранится только в секретных
переменных окружения ONREZA; GROQ_MODEL необязателен.

После публикации проверьте GET /api/nai: ожидается
{"ok":true,"configured":true,"provider":"groq"}.
Подробная настройка и диагностика — в HOSTING.txt.

Не публикуйте ключи в браузере, Git или сообщениях. Старые ключи из истории
Git считаются скомпрометированными и не должны восстанавливаться.
