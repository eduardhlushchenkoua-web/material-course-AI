# 🚗 Гараж 24 — AI-консультант с голосом

Онлайн-ассистент для автосервиса «Гараж 24»: отвечает на вопросы по ценам,
услугам, часам работы и адресу и записывает клиентов на сервис — **текстом или
голосом в реальном времени**. Крутится в облаке 24/7, общение по ссылке.

## Возможности

- **Текстовый чат** — вопросы по услугам и запись на визит.
- **Real-time голосовой ассистент** — кнопка микрофона в поле ввода: живой
  разговор голосом (как у голосовых ассистентов), транскрипт и итог диалога
  попадают в чат, запись на услугу можно оформить прямо голосом.
- **Подтверждение в Telegram** — после записи клиент получает подтверждение по
  ссылке-приглашению; владельцу приходит уведомление о заявке.

## Стек

- **Python + [FastAPI](https://fastapi.tiangolo.com/)** + собственный фронтенд
  (`static/`) — веб-чат и WebSocket для голоса, без LangChain.
- **[Google Gemini](https://ai.google.dev/)** (`google-genai`):
  агент — `gemini-2.5-pro`, Judge — `gemini-2.5-flash`,
  голос (Live API) — `gemini-3.1-flash-live-preview`.
- **[Supabase](https://supabase.com/)** (`supabase-py`) — заявки в таблице `bookings`.
- **[Render](https://render.com/)** — деплой как Web Service (нужен постоянный
  процесс: WebSocket для голоса и фоновый Telegram-поллинг).

## Архитектура

| Файл | Роль |
|---|---|
| `core.py` | Вся логика: агент, Tool Calling, валидация, Supabase, Telegram, Judge, Live |
| `server.py` | FastAPI: отдаёт `static/`, `POST /api/chat`, `GET /ws/live` (голос), диагностика `/api/models` |
| `static/` | Интерфейс: `index.html`, `styles.css`, `app.js` (чат + голосовой overlay) |

Голос: браузер шлёт микрофон по WebSocket на **наш** сервер, сервер общается с
Gemini Live (ключ не покидает сервер) и возвращает аудио и транскрипт.

## Применённые паттерны

| Паттерн | Где в коде (`core.py`) |
|---|---|
| Основа/контекст | `KNOWLEDGE` + `build_system_prompt()` |
| Router | правила по типам вопроса в `build_system_prompt()` |
| Tool Calling | `save_booking_tool` / `save_booking()` (запись в Supabase) |
| Memory | история диалога → `contents` в `respond()` |
| Judge | `judge()` — самопроверка ответа перед отправкой |

## Переменные окружения

Секреты задаются только через env (в коде их нет):

| Переменная | Назначение |
|---|---|
| `GEMINI_API_KEY` | ключ Google Gemini API (**обязательно**) |
| `SUPABASE_URL`, `SUPABASE_KEY` | проект Supabase (**обязательно**) |
| `TELEGRAM_TOKEN`, `CHAT_ID` | Telegram-уведомления и подтверждения (опционально) |
| `SENDGRID_API_KEY`, `MAIL_FROM` | письмо-подтверждение клиенту (опционально) |
| `BREVO_API_KEY` | альтернатива SendGrid (опционально) |
| `PORT` | Render проставляет сам |

> На Render исходящий SMTP заблокирован — письма шлём через HTTP API
> (SendGrid/Brevo). Без почтовых настроек запись работает, письмо не уходит.

## Таблица в Supabase

SQL Editor → New query → Run:

```sql
create table if not exists bookings (
  id         bigint generated always as identity primary key,
  name       text        not null,
  phone      text        not null,
  service    text        not null,
  time       text        not null,
  email      text,
  created_at timestamptz not null default now()
);
```

RLS: для `anon`-ключа оставляем **только** политику INSERT (без SELECT). Поэтому
вставка идёт с `returning="minimal"` — иначе RLS блокирует RETURNING.

## Локальный запуск

```bash
pip install -r requirements.txt

export GEMINI_API_KEY=...
export SUPABASE_URL=...
export SUPABASE_KEY=...

python server.py
```

Открыть http://localhost:7860

## Деплой на Render

New → Web Service (или Blueprint по `render.yaml`):

- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `python server.py`

Env-переменные задаются в панели Render. Секреты **только** через env.
