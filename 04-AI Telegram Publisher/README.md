# AI Telegram Publisher 🤖

Бот, которому пишешь **тему**, а он сам её ресёрчит живым поиском и присылает готовый **пост** в фирменном стиле канала. Ниша: **Tech/AI новости**.

Внутри — система суб-агентов: модератор → ресёрчер (Gemini + Google Search grounding) → копирайтер, а сверху оркестратор, который ими рулит.

## Стек

- **grammY** — Telegram-бот. Один код работает и локально (long polling), и на Vercel (webhook).
- **Gemini API** (`gemini-2.5-flash`) — текст + живой поиск (Google Search grounding).
- **OpenAI `gpt-image-1`** — генерация обложки (средний уровень).
- **Upstash Redis** — лимит бесплатных постов (продвинутый уровень).
- **Node / TypeScript**, деплой на **Vercel** (продвинутый уровень).

## Уровни (дорожная карта)

- 🟢 **База (готово):** тема → модерация → ресёрч → копирайтер → текстовый пост. Запуск локально.
- 🟡 **Средний (готово):** + обложка через ChatGPT `gpt-image-1`, + правки с памятью последнего поста («короче/добавь пример»), + оркестратор-роутер (новая тема vs правка).
- 🔴 **Продвинутый (готово):** + Judge (самопроверка поста), + лимит 2 бесплатных поста через Upstash Redis, + деплой на Vercel (webhook).

> Обложка включается автоматически, если задан `OPENAI_API_KEY`. Лимит и память сессии используют Upstash Redis, если заданы `UPSTASH_*`; иначе — память процесса (для локального запуска).

## Быстрый старт

1. **Создай бота:** напиши [@BotFather](https://t.me/BotFather) → `/newbot` → получи токен.
2. **Получи ключ Gemini:** [Google AI Studio](https://aistudio.google.com/apikey).
3. Скопируй конфиг и заполни ключи:
   ```bash
   cp .env.example .env
   # впиши TELEGRAM_BOT_TOKEN и GEMINI_API_KEY
   ```
4. Установи зависимости и запусти:
   ```bash
   npm install
   npm run dev
   ```
5. Открой своего бота в Telegram, нажми **Start** и пришли тему, например: `новая модель Claude`.

## Структура

```
api/
  webhook.ts           — точка входа для Vercel (Telegram webhook)
scripts/
  set-webhook.ts       — зарегистрировать webhook в Telegram
  delete-webhook.ts    — снять webhook (чтобы вернуться к локальному запуску)
src/
  config.ts            — переменные окружения
  style.ts             — «база знаний»: фирменный стиль канала (правь под себя)
  gemini.ts            — клиент Gemini
  redis.ts             — клиент Upstash Redis (или null → память процесса)
  session.ts           — память последнего поста (для правок)
  limits.ts            — счётчик постов на пользователя (лимит)
  orchestrator.ts      — оркестратор-роутер: правка / новая тема, лимит, Judge
  bot.ts               — обработчики Telegram (grammY)
  dev.ts               — локальный запуск (long polling)
  agents/
    moderator.ts       — Guardrails: проверка темы
    researcher.ts      — Research + grounding: живой поиск фактов
    copywriter.ts      — Copywriter: пост в стиле канала + правки
    artist.ts          — Image generation: обложка через gpt-image-1
    router.ts          — классификатор намерения (новая тема / правка)
    judge.ts           — Judge: самопроверка поста перед отправкой
```

## Какие паттерны где

- **Orchestrator / Router** — `src/orchestrator.ts` решает новая тема/правка, гонит цепочку.
- **Moderation / Guardrails** — `agents/moderator.ts` отсекает вредное до запуска.
- **Research + Tool Calling** — `agents/researcher.ts`, Gemini с `googleSearch` grounding.
- **Copywriter agent** — `agents/copywriter.ts` собирает пост по фактам в фирменном стиле.
- **Image generation** — `agents/artist.ts`, обложка через OpenAI `gpt-image-1`.
- **Memory + iteration** — `session.ts` + `agents/router.ts`: помним последний пост и применяем правки.
- **Judge** — `agents/judge.ts` проверяет черновик и просит переписать при замечаниях.
- **Rate limiting** — `limits.ts` + Upstash Redis: 2 бесплатных поста на пользователя.

## Деплой на Vercel (продвинутый уровень)

1. Подключи Upstash Redis через **Vercel Marketplace** (Storage → Upstash) — переменные `UPSTASH_REDIS_REST_URL/TOKEN` появятся автоматически.
2. В настройках проекта Vercel добавь переменные: `TELEGRAM_BOT_TOKEN`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `TELEGRAM_WEBHOOK_SECRET` (любая строка), `FREE_POST_LIMIT=2`, при желании `SHOW_SOURCES`, `SEND_COVER`.
3. Задеплой: `vercel --prod` (или через GitHub-интеграцию). Получишь URL вида `https://<проект>.vercel.app`.
4. Зарегистрируй webhook (локально, с тем же `TELEGRAM_WEBHOOK_SECRET` в `.env`):
   ```bash
   WEBHOOK_URL="https://<проект>.vercel.app/api/webhook" npm run set-webhook
   ```
5. Готово — бот живёт в облаке 24/7. Чтобы вернуться к локальной разработке: `npm run delete-webhook`, затем `npm run dev`.

> ⚠️ Webhook и локальный `npm run dev` (long polling) **не работают одновременно** — Telegram отдаёт обновления кому-то одному.
