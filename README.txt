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


n.ai API — Groq с автоматическим резервом
-----------------------------------------
n.ai обращается к /api/nai на том же домене. Worker сначала использует
GROQ_API_KEY (если он уже настроен в Cloudflare) и модель
openai/gpt-oss-120b. Если ключ отсутствует, истёк или Groq временно
недоступен, Worker автоматически переключается на Cloudflare Workers AI
(@cf/openai/gpt-oss-120b), чтобы чат не показывал ошибку о ненастроенном ключе.

Ключ не хранится в браузере или Git. Ранее опубликованный ключ нельзя
безопасно восстанавливать из истории коммитов; перед релизом его следует
заменить и добавить как Worker secret GROQ_API_KEY.

Worker ограничивает запросы до 12 в минуту на IP, проверяет Origin и
размер/структуру входящих сообщений. Workers AI использует квоту/тарификацию
Cloudflare аккаунта.
