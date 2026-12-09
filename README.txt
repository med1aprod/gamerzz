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


n.ai API через Cloudflare Workers AI
-----------------------------------
n.ai отправляет запросы на /api/nai на том же домене. Внешний Groq API key
не нужен: Worker вызывает модель @cf/openai/gpt-oss-120b через binding AI.

В wrangler.toml уже добавлен [ai] binding = "AI". Cloudflare Workers AI
учитывает использование по тарифам аккаунта; это не безлимитный бесплатный
сервис. В Worker также настроен лимит 12 запросов в минуту на IP.

Проверка после автоматического деплоя:
1. Убедиться, что новый deployment завершился успешно.
2. Открыть /api/nai обычным GET-запросом — ожидается 405 Method not allowed,
   это подтверждает, что маршрут Worker существует.
3. Отправить сообщение в /m/nexus/intelligence.html и проверить ответ n.ai.

Серверный код находится в src/worker.js и исключён из публичных assets
через .assetsignore. API-ключи в браузере и репозитории не используются.
