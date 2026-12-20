# Meevi

Meevi — Telegram-бот с ИИ, который отвечает участникам мероприятий вместо организатора: знает программу, площадку и FAQ, работает круглосуточно, а сложные вопросы передаёт команде.

В проекте — лендинг Meevi (RU/EN) с интерактивным демо и FastAPI-обработчик заявок. После проверки и защиты от спама заявка уходит в Telegram-чат через бота; токен хранится только в переменных окружения. Самого ИИ-бота в репозитории нет.

- Сайт: https://meevi-landing.onrender.com
- Репозиторий: https://github.com/orden-ord/meevi-landing

## Состав

- `site/` — готовый сайт: лендинг, политика ПДн, английская версия, стили, шрифты.
- `server/main.py` — FastAPI: раздача сайта, `POST /api/apply`, `GET /api/health`.
- `src/` — тексты и шаблоны; сборка страниц: `node src/build.mjs`.
- `docs/` — скриншоты Lighthouse и заявки в Telegram.
- `Dockerfile`, `render.yaml`, `Procfile`, `.env.example` — запуск и деплой.

## Запуск (cmd)

```bat
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
notepad .env
.venv\Scripts\python.exe -m uvicorn server.main:app --reload
```

Сайт: http://127.0.0.1:8000, проверка: `/api/health`. Без токена сайт и демо работают, форма не отправляет заявку.

Обязательные переменные — `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`. Остальные (лимиты, прокси, HTTPS, HSTS, `ALLOWED_HOSTS`, `ALLOWED_ORIGINS`) описаны в `.env.example`.

## Сборка и деплой

Перед сборкой под свой домен выполните в cmd:

```bat
set SITE_URL=https://ваш-домен.ru
node src\build.mjs
```

Деплой одним сервисом: Render (`render.yaml`), Docker (`Dockerfile`) или VPS с nginx. Сайт должен работать по HTTPS; за прокси укажите `TRUST_PROXY=true`.

## Безопасность

Строгий CSP с Trusted Types, HSTS, запрет встраивания во фрейм, защита от CSRF по Origin/Referer, серверная валидация, honeypot, лимиты по IP и общий лимит, токен только в окружении. Настройки — в `.env.example`.

## Lighthouse

Mobile — 96–100, desktop — 100 по всем четырём категориям; вес главной — около 290 КБ. Скриншоты: `docs/lighthouse-mobile.png`, `docs/lighthouse-desktop.png`, `docs/telegram-application.png`.
