"""
=====================================================================
 Бизнес-логика AI-консультанта «Гараж 24» (без веб-фреймворка)
=====================================================================
Здесь только «мозги» ассистента: база знаний, агент Gemini с Tool Calling,
валидация заявок, запись в Supabase, уведомления и подтверждение в Telegram,
Judge-самопроверка и выдача ephemeral-токена для Gemini Live.

Веб-слой (HTTP-эндпоинты + статичный фронтенд) живёт в server.py и
импортирует функции отсюда. Раньше фронтом был Gradio (app.py) — отказались
от него в пользу FastAPI + собственного интерфейса.

Переменные окружения и SQL таблицы bookings — см. README и шапку server.py.
"""

import os
import re
import ssl
import time
import uuid
import smtplib
import datetime
import threading
from email.message import EmailMessage
from collections import defaultdict, deque
from zoneinfo import ZoneInfo

import httpx
from google import genai
from google.genai import types
from supabase import create_client

# Модели Gemini. Агент записи — Pro (надёжно держит контекст многоходового
# диалога, не переспрашивает уже названные поля). Judge — Flash (быстро и
# дёшево, ему хватает для простой проверки ответа).
AGENT_MODEL = "gemini-2.5-pro"
JUDGE_MODEL = "gemini-2.5-flash"

# Часовой пояс автосервиса — все правила времени считаем в нём.
BUSINESS_TZ = ZoneInfo("Europe/Moscow")

# ── ПАТТЕРН «ОСНОВА/КОНТЕКСТ» ─────────────────────────────────────────
SERVICES = {
    "замена масла": 800,
    "компьютерная диагностика": 1500,
    "шиномонтаж 4 колеса": 2000,
    "замена тормозных колодок": 3000,
}
_services_block = "\n".join(
    f"- {name.capitalize()} — {price} ₽" for name, price in SERVICES.items()
)

KNOWLEDGE = f"""
УСЛУГИ И ЦЕНЫ:
{_services_block}

ЧАСЫ РАБОТЫ: пн–сб с 9:00 до 20:00, воскресенье — выходной.
АДРЕС: ул. Ленина, 10.
ТЕЛЕФОН: +7 900 000-00-00.
ЗАПИСЬ: минимум за 2 часа. Нужны 4 поля: имя, телефон, услуга, дата и время.
После записи клиент получает подтверждение в Telegram по ссылке (email не нужен).
""".strip()


def now_msk():
    return datetime.datetime.now(BUSINESS_TZ)


# ── ПАТТЕРН ROUTER + актуальное время (system-инструкция) ─────────────
def build_system_prompt(lang="RU"):
    now = now_msk()
    weekdays = [
        "понедельник", "вторник", "среда", "четверг",
        "пятница", "суббота", "воскресенье",
    ]
    now_str = (
        f"{now.strftime('%d.%m.%Y %H:%M')} ({weekdays[now.weekday()]}), "
        f"время московское"
    )
    lang_rule = (
        "ВАЖНО: отвечай клиенту ТОЛЬКО на русском языке."
        if lang == "RU"
        else "IMPORTANT: reply to the customer ONLY in English."
    )
    return f"""
Ты — вежливый консультант автосервиса «Гараж 24». Отвечаешь коротко и по делу.
{lang_rule}

СЕЙЧАС: {now_str}. Опирайся на это, чтобы понимать «сегодня», «завтра»,
«через час» и проверять правила записи.

БАЗА ЗНАНИЙ (единственный источник правды):
{KNOWLEDGE}

ГЛАВНОЕ ПРАВИЛО: отвечай ТОЛЬКО по базе знаний. Если чего-то в базе нет —
честно скажи: «Не знаю, уточните у мастера по телефону +7 900 000-00-00».
Никогда ничего не выдумывай (цены, услуги, факты).

Сам определи тип вопроса по смыслу (не предлагай меню) и веди себя по-разному:

1) ЦЕНА / УСЛУГА — назови точную цифру из базы и мягко предложи записаться.

2) ЗАПИСЬ — нужно собрать 4 поля: имя, телефон, услуга, дата и время.
   Email НЕ спрашивай — подтверждение клиент получит в Telegram.
   КРИТИЧНО ПРО ПАМЯТЬ: перед каждым вопросом перечитай ВЕСЬ диалог и учитывай
   всё, что клиент уже сказал (в том числе в первом сообщении). НИКОГДА не
   переспрашивай поле, которое уже названо. Например, если клиент сразу написал
   услугу и время — не спрашивай их снова, спроси только недостающее (имя/телефон).
   - услуга должна быть ОДНОЙ ИЗ базы (передавай её точное название);
   - телефон — в любом международном формате;
   - дату и время передавай в save_booking строго в формате ISO 8601
     YYYY-MM-DDTHH:MM (например 2026-07-08T15:30), вычислив от «СЕЙЧАС»;
   - правила времени: пн–сб 9:00–20:00, воскресенье выходной, минимум
     за 2 часа от «СЕЙЧАС»;
   - когда все 4 поля собраны — ОБЯЗАТЕЛЬНО вызови save_booking;
   - если save_booking вернул status "invalid" — вежливо попроси клиента
     поправить именно те поля, что перечислены в problems, и не подтверждай
     запись;
   - подтверждай запись клиенту ТОЛЬКО при status "saved" — коротко и
     по-человечески («Записал вас на …»). НЕ упоминай внутренние системы
     (Supabase, БД, инструменты) и НЕ обещай письмо/email. Ссылку на Telegram
     добавит система — не выдумывай её сам.

3) ОБЩЕЕ (часы, адрес, «вы вообще где») — коротко ответь фактом из базы.
""".strip()


# ── ПАТТЕРН TOOL CALLING ──────────────────────────────────────────────
save_booking_tool = types.Tool(
    function_declarations=[
        types.FunctionDeclaration(
            name="save_booking",
            description=(
                "Сохранить заявку на запись в автосервис. Вызывать ТОЛЬКО когда "
                "собраны все 4 поля. Инструмент сам валидирует данные и может "
                "вернуть status 'invalid' со списком problems — тогда попроси "
                "клиента исправить эти поля."
            ),
            parameters=types.Schema(
                type="OBJECT",
                properties={
                    "name": types.Schema(type="STRING", description="Имя клиента"),
                    "phone": types.Schema(
                        type="STRING",
                        description="Телефон клиента в любом международном формате",
                    ),
                    "service": types.Schema(
                        type="STRING",
                        description="Точное название услуги из базы знаний",
                    ),
                    "time": types.Schema(
                        type="STRING",
                        description=(
                            "Дата и время визита в формате ISO 8601 "
                            "YYYY-MM-DDTHH:MM, вычисленные от текущего момента"
                        ),
                    ),
                },
                required=["name", "phone", "service", "time"],
            ),
        )
    ]
)

client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])

# Ленивый синглтон клиента Supabase — не пересоздаём на каждую заявку.
_supabase = None


def get_supabase():
    global _supabase
    if _supabase is None:
        _supabase = create_client(
            os.environ["SUPABASE_URL"], os.environ["SUPABASE_KEY"]
        )
    return _supabase


# ── АНТИСПАМ ──────────────────────────────────────────────────────────
MSG_RATE_MAX = 12          # сообщений
MSG_RATE_WINDOW = 60       # за столько секунд
BOOKING_DEDUP_WINDOW = 600  # одинаковую заявку не пишем повторно 10 минут
_msg_hits = defaultdict(deque)
_recent_bookings = {}


def client_key(request):
    """Идентификатор клиента для рейт-лимита: реальный IP за прокси Render.
    Работает и со Starlette/FastAPI Request (headers, client.host)."""
    if request is None:
        return "no-request"
    try:
        xff = dict(request.headers).get("x-forwarded-for")
        if xff:
            return xff.split(",")[0].strip()
        return request.client.host if request.client else "unknown"
    except Exception:
        return "unknown"


def is_rate_limited(key):
    now = time.time()
    dq = _msg_hits[key]
    while dq and now - dq[0] > MSG_RATE_WINDOW:
        dq.popleft()
    if len(dq) >= MSG_RATE_MAX:
        return True
    dq.append(now)
    return False


def is_duplicate_booking(signature):
    now = time.time()
    for k, t in list(_recent_bookings.items()):
        if now - t > BOOKING_DEDUP_WINDOW:
            del _recent_bookings[k]
    if signature in _recent_bookings:
        return True
    _recent_bookings[signature] = now
    return False


# ── ВАЛИДАЦИЯ ВХОДНЫХ ДАННЫХ ЗАЯВКИ ───────────────────────────────────
def normalize_phone(raw):
    raw = (raw or "").strip()
    digits = re.sub(r"\D", "", raw)
    if not (7 <= len(digits) <= 15):
        return None
    return ("+" + digits) if raw.startswith("+") else digits


def match_service(raw):
    s = (raw or "").strip().lower()
    if not s:
        return None
    for name in SERVICES:            # сначала точное совпадение
        if s == name:
            return name
    for name in SERVICES:            # затем по вхождению
        if s in name or name in s:
            return name
    return None


def validate_time(raw):
    try:
        dt = datetime.datetime.fromisoformat((raw or "").strip())
    except (ValueError, TypeError):
        return None, "не удалось разобрать дату и время"
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=BUSINESS_TZ)
    now = now_msk()
    if dt < now:
        return None, "эта дата уже прошла — выберите дату в будущем"
    if dt < now + datetime.timedelta(hours=2):
        return None, "запись возможна минимум за 2 часа — выберите время позже"
    if dt.weekday() == 6:
        return None, "в воскресенье выходной"
    if not (9 <= dt.hour < 20):
        return None, "часы работы пн–сб с 9:00 до 20:00"
    return dt, None


_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def normalize_email(raw):
    e = (raw or "").strip().lower()
    return e if _EMAIL_RE.match(e) else None


# ── УВЕДОМЛЕНИЕ ВЛАДЕЛЬЦУ ──────────────────────────────────────────────
def notify_telegram(name, phone, service, time_str):
    token = os.environ.get("TELEGRAM_TOKEN")
    chat_id = os.environ.get("CHAT_ID")
    if not token or not chat_id:
        return
    text = (
        "🚗 Новая заявка «Гараж 24»\n"
        f"Имя: {name}\n"
        f"Телефон: {phone}\n"
        f"Услуга: {service}\n"
        f"Время: {time_str}"
    )
    try:
        httpx.post(
            f"https://api.telegram.org/bot{token}/sendMessage",
            json={"chat_id": chat_id, "text": text},
            timeout=10,
        )
    except Exception as e:
        print(f"[telegram] не удалось отправить уведомление: {e}")


# ── ПОДТВЕРЖДЕНИЕ КЛИЕНТУ ЧЕРЕЗ TELEGRAM ──────────────────────────────
_bot_username = None
_pending_confirmations = {}          # токен -> (текст, время создания)
CONFIRM_TTL = 3600                   # токен живёт 1 час


def _telegram_confirm_text(name, service, time_str, lang):
    if lang == "RU":
        return (
            f"✅ {name}, вы записаны в «Гараж 24»!\n\n"
            f"Услуга: {service}\n"
            f"Когда: {time_str}\n"
            "Адрес: ул. Ленина, 10\n"
            "Телефон: +7 900 000-00-00\n\n"
            "Если планы изменятся — просто позвоните нам. До встречи!"
        )
    return (
        f"✅ {name}, you're booked at Garage 24!\n\n"
        f"Service: {service}\n"
        f"When: {time_str}\n"
        "Address: 10 Lenina St.\n"
        "Phone: +7 900 000-00-00\n\n"
        "If your plans change, just give us a call. See you soon!"
    )


def create_telegram_confirm(name, service, time_str, lang):
    if not (os.environ.get("TELEGRAM_TOKEN") and _bot_username):
        return None
    now = time.time()
    for k, (_, ts) in list(_pending_confirmations.items()):
        if now - ts > CONFIRM_TTL:
            del _pending_confirmations[k]
    token = uuid.uuid4().hex[:12]
    _pending_confirmations[token] = (
        _telegram_confirm_text(name, service, time_str, lang), now,
    )
    return f"https://t.me/{_bot_username}?start={token}"


def _telegram_poll_loop():
    token = os.environ.get("TELEGRAM_TOKEN")
    base = f"https://api.telegram.org/bot{token}"
    offset = None
    while True:
        try:
            params = {"timeout": 50}
            if offset is not None:
                params["offset"] = offset
            resp = httpx.get(f"{base}/getUpdates", params=params, timeout=60)
            for upd in resp.json().get("result", []):
                offset = upd["update_id"] + 1
                msg = upd.get("message") or {}
                chat_id = (msg.get("chat") or {}).get("id")
                text = msg.get("text") or ""
                if not (chat_id and text.startswith("/start")):
                    continue
                parts = text.split(maxsplit=1)
                tok = parts[1].strip() if len(parts) > 1 else ""
                entry = _pending_confirmations.pop(tok, None)
                reply = entry[0] if entry else (
                    "Здравствуйте! Оформите запись на сайте «Гараж 24», "
                    "и я пришлю подтверждение сюда."
                )
                httpx.post(f"{base}/sendMessage",
                           json={"chat_id": chat_id, "text": reply}, timeout=10)
        except Exception as e:
            print(f"[tg-poll] ошибка: {e}")
            time.sleep(3)


def start_telegram_bot():
    global _bot_username
    token = os.environ.get("TELEGRAM_TOKEN")
    if not token:
        return
    try:
        r = httpx.get(f"https://api.telegram.org/bot{token}/getMe", timeout=10)
        _bot_username = r.json()["result"]["username"]
    except Exception as e:
        print(f"[tg] getMe не удался: {e}")
        return
    threading.Thread(target=_telegram_poll_loop, daemon=True).start()
    print(f"[tg] polling запущен для @{_bot_username}")


# ── EMAIL-ПОДТВЕРЖДЕНИЕ (опционально) ─────────────────────────────────
def _email_content(name, service, time_str, lang):
    if lang == "RU":
        subject = "Гараж 24 — запись подтверждена"
        text = (
            f"Здравствуйте, {name}!\n\n"
            "Вы записаны в автосервис «Гараж 24».\n\n"
            f"Услуга: {service}\n"
            f"Дата и время: {time_str}\n"
            "Адрес: ул. Ленина, 10\n"
            "Телефон: +7 900 000-00-00\n\n"
            "Если планы изменятся — просто позвоните нам. До встречи!"
        )
    else:
        subject = "Garage 24 — your booking is confirmed"
        text = (
            f"Hello, {name}!\n\n"
            "You're booked at Garage 24 auto-service.\n\n"
            f"Service: {service}\n"
            f"Date & time: {time_str}\n"
            "Address: 10 Lenina St.\n"
            "Phone: +7 900 000-00-00\n\n"
            "If your plans change, just give us a call. See you soon!"
        )
    return subject, text


def send_customer_email(to_email, name, service, time_str, lang="RU"):
    subject, text = _email_content(name, service, time_str, lang)
    mail_from = os.environ.get("MAIL_FROM") or os.environ.get("SMTP_USER")

    sg_key = os.environ.get("SENDGRID_API_KEY")
    if sg_key and mail_from:
        try:
            r = httpx.post(
                "https://api.sendgrid.com/v3/mail/send",
                headers={"Authorization": f"Bearer {sg_key}",
                         "Content-Type": "application/json"},
                json={
                    "personalizations": [{"to": [{"email": to_email}]}],
                    "from": {"email": mail_from, "name": "Гараж 24"},
                    "subject": subject,
                    "content": [{"type": "text/plain", "value": text}],
                },
                timeout=15,
            )
            if r.status_code < 300:
                return True
            print(f"[email] SendGrid вернул {r.status_code}: {r.text[:200]}")
            return False
        except Exception as e:
            print(f"[email] SendGrid: не удалось отправить письмо: {e}")
            return False

    brevo_key = os.environ.get("BREVO_API_KEY")
    if brevo_key and mail_from:
        try:
            r = httpx.post(
                "https://api.brevo.com/v3/smtp/email",
                headers={"api-key": brevo_key, "content-type": "application/json"},
                json={
                    "sender": {"email": mail_from, "name": "Гараж 24"},
                    "to": [{"email": to_email}],
                    "subject": subject,
                    "textContent": text,
                },
                timeout=15,
            )
            if r.status_code < 300:
                return True
            print(f"[email] Brevo вернул {r.status_code}: {r.text[:200]}")
            return False
        except Exception as e:
            print(f"[email] Brevo: не удалось отправить письмо: {e}")
            return False

    host = os.environ.get("SMTP_HOST")
    user = os.environ.get("SMTP_USER")
    password = os.environ.get("SMTP_PASSWORD")
    if not (host and user and password):
        return False
    port = int(os.environ.get("SMTP_PORT", "465"))
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = mail_from or user
    msg["To"] = to_email
    msg.set_content(text)
    try:
        ctx = ssl.create_default_context()
        if port == 465:
            with smtplib.SMTP_SSL(host, port, context=ctx, timeout=15) as s:
                s.login(user, password)
                s.send_message(msg)
        else:
            with smtplib.SMTP(host, port, timeout=15) as s:
                s.starttls(context=ctx)
                s.login(user, password)
                s.send_message(msg)
        return True
    except Exception as e:
        print(f"[email] SMTP: не удалось отправить письмо: {e}")
        return False


# ── ДЕЙСТВИЕ ИНСТРУМЕНТА: запись заявки ───────────────────────────────
def save_booking(name="", phone="", service="", time="", email="", lang="RU"):
    problems = {}

    clean_name = (name or "").strip()
    if len(clean_name) < 2 or not any(ch.isalpha() for ch in clean_name):
        problems["name"] = "имя выглядит некорректно"

    phone_norm = normalize_phone(phone)
    if not phone_norm:
        problems["phone"] = (
            "телефон некорректен; укажите номер в международном формате, "
            "например +7 900 000-00-00 или +1 202 555 0143"
        )

    service_norm = match_service(service)
    if not service_norm:
        problems["service"] = "такой услуги нет; доступны: " + ", ".join(SERVICES)

    dt, time_err = validate_time(time)
    if time_err:
        problems["time"] = time_err

    email_norm = normalize_email(email)

    if problems:
        return {"ok": False, "status": "invalid", "problems": problems}

    time_str = dt.strftime("%d.%m.%Y %H:%M")

    if is_duplicate_booking((phone_norm, service_norm, time_str)):
        return {"ok": True, "status": "duplicate", "service": service_norm,
                "time": time_str}

    try:
        get_supabase().table("bookings").insert(
            {
                "name": clean_name,
                "phone": phone_norm,
                "service": service_norm,
                "time": time_str,
                "email": email_norm,
                "created_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            },
            returning="minimal",
        ).execute()
    except Exception as e:
        print(f"[supabase] ошибка записи: {e}")
        return {"ok": False, "status": "db_error", "error": str(e)}

    email_sent = (
        send_customer_email(email_norm, clean_name, service_norm, time_str, lang)
        if email_norm else False
    )
    tg_link = create_telegram_confirm(clean_name, service_norm, time_str, lang)
    notify_telegram(clean_name, phone_norm, service_norm, time_str)
    return {"ok": True, "status": "saved", "service": service_norm,
            "time": time_str, "email_sent": email_sent, "tg_link": tg_link}


# ── ПАТТЕРН MEMORY + цикл Tool Calling ────────────────────────────────
def run_agent(contents, lang="RU"):
    config = types.GenerateContentConfig(
        system_instruction=build_system_prompt(lang),
        tools=[save_booking_tool],
    )
    booking_status = "none"
    email_sent = False
    tg_link = None
    for _ in range(5):  # предохранитель от зацикливания
        try:
            response = client.models.generate_content(
                model=AGENT_MODEL, contents=contents, config=config
            )
        except Exception as e:
            print(f"[gemini] ошибка генерации: {e}")
            msg = (
                "Извините, временный сбой. Позвоните нам: +7 900 000-00-00."
                if lang == "RU"
                else "Sorry, a temporary error. Please call us: +7 900 000-00-00."
            )
            return msg, "error", False, None

        if response.function_calls:
            contents.append(response.candidates[0].content)
            parts = []
            for fc in response.function_calls:
                if fc.name == "save_booking":
                    result = save_booking(**dict(fc.args), lang=lang)
                    booking_status = result.get("status", "none")
                    email_sent = result.get("email_sent", False)
                    tg_link = result.get("tg_link")
                    parts.append(
                        types.Part.from_function_response(
                            name=fc.name, response=result
                        )
                    )
            contents.append(types.Content(role="user", parts=parts))
            continue

        try:
            text = (response.text or "").strip()
        except Exception:
            text = ""
        return text, booking_status, email_sent, tg_link

    fallback = (
        "Не смог обработать запрос, позвоните нам: +7 900 000-00-00."
        if lang == "RU"
        else "Couldn't process the request, please call us: +7 900 000-00-00."
    )
    return fallback, booking_status, email_sent, tg_link


# ── ПАТТЕРН JUDGE: самопроверка ответа перед отправкой ────────────────
def judge(user_message, draft, booking_status, lang="RU", email_sent=False):
    lang_name = "русском" if lang == "RU" else "английском"
    if booking_status == "saved":
        email_fact = (
            " Письмо-подтверждение отправлено на email — упомянуть это уместно."
            if email_sent
            else " Письмо на email НЕ отправлено — НЕ пиши, что отправил письмо;"
            " убери любые упоминания письма/email из ответа."
        )
        booking_fact = (
            "Запись УСПЕШНО сохранена — краткое подтверждение уместно." + email_fact
        )
    elif booking_status == "duplicate":
        booking_fact = (
            "Точно такая заявка уже была принята ранее. Сообщи, что запись уже "
            "оформлена, повторно не создаём."
        )
    elif booking_status == "db_error":
        booking_fact = (
            "Запись НЕ сохранена из-за ошибки базы. Ответ обязан честно сказать "
            "«не смог сохранить, позвоните нам» и показать телефон "
            "+7 900 000-00-00. Нельзя писать «заявка принята»."
        )
    elif booking_status == "invalid":
        booking_fact = (
            "Данные заявки не прошли проверку, запись НЕ сделана. Ответ должен "
            "коротко и по-человечески назвать причину и попросить исправить поле "
            "(например: «эта дата уже прошла, выберите будущую»). КАТЕГОРИЧЕСКИ "
            "нельзя упоминать «базу данных» и внутренние системы; нельзя писать "
            "«заявка принята»."
        )
    else:
        booking_fact = "Записи в базу в этом ходу не было."

    review_prompt = f"""
Ты — строгий контролёр ответов консультанта «Гараж 24». Вот база знаний:
{KNOWLEDGE}

ФАКТ О ЗАПИСИ: {booking_fact}

Вопрос клиента: {user_message}
Черновик ответа консультанта: {draft}

Проверь черновик по трём пунктам:
1) все цифры и факты строго из базы, ничего не выдумано;
2) если это про цену — цена совпадает с базой; про запись — текст соответствует
   ФАКТУ О ЗАПИСИ (нельзя писать «заявка принята», если записи не было);
3) ответ короткий и по делу, без воды; строго на {lang_name} языке.

Если черновик проходит все три пункта — верни его ДОСЛОВНО.
Если нет — верни исправленный вариант.
Выводи ТОЛЬКО итоговый текст ответа клиенту, без пояснений и оценок.
""".strip()

    try:
        response = client.models.generate_content(model=JUDGE_MODEL, contents=review_prompt)
        return (response.text or "").strip() or draft
    except Exception as e:
        print(f"[judge] сбой проверки, отдаю черновик: {e}")
        return draft


# ── ТОЧКА ВХОДА ЧАТА ──────────────────────────────────────────────────
RATE_LIMIT_MSG = (
    "⏳ Слишком много сообщений подряд — подождите минуту и продолжим.\n"
    "⏳ Too many messages in a row — please wait a minute and try again."
)


def respond(user_text, history, lang="RU", request=None):
    """history — список {role: 'user'|'assistant', content: str}.
    Возвращает строку ответа клиенту (со ссылкой-подтверждением, если была запись)."""
    user_text = (user_text or "").strip()
    if not user_text:
        return ""

    if is_rate_limited(client_key(request)):
        return RATE_LIMIT_MSG

    # Memory: вся история сессии → в формат Gemini.
    contents = []
    for msg in history or []:
        role = "model" if msg.get("role") == "assistant" else "user"
        text = (msg.get("content") or "").strip()
        if not text:
            continue
        contents.append(types.Content(role=role, parts=[types.Part(text=text)]))
    # Диалог в Gemini обязан начинаться с роли user — срезаем ведущие реплики модели.
    while contents and contents[0].role == "model":
        contents.pop(0)
    contents.append(
        types.Content(role="user", parts=[types.Part(text=user_text)])
    )

    draft, booking_status, email_sent, tg_link = run_agent(contents, lang)
    if booking_status in ("saved", "duplicate"):
        reply = draft
    else:
        reply = judge(user_text, draft, booking_status, lang, email_sent)
    if tg_link:
        if lang == "RU":
            reply += (
                "\n\n📲 Получить подтверждение в Telegram — откройте ссылку "
                f"и нажмите Start:\n{tg_link}"
            )
        else:
            reply += (
                "\n\n📲 Get your confirmation in Telegram — open the link "
                f"and tap Start:\n{tg_link}"
            )
    return reply


# ── REAL-TIME ГОЛОС (Gemini Live) ─────────────────────────────────────
# Браузер соединяется с НАШИМ сервером по WebSocket, а сервер уже общается с
# Gemini Live через Python SDK (ключ остаётся на сервере). Так надёжнее, чем
# прямое браузерное соединение с ephemeral-токенами (эксперим., только v1alpha,
# constrained-эндпоинт уводил на v1main без нужной модели).
# Live-модель для голоса. Имя подтверждено по /api/models — именно эта модель
# доступна ключу для bidiGenerateContent (real-time голос) на дефолтной v1beta.
# Полутактовая (half-cascade) live-модель с поддержкой транскрипции входа/выхода.
LIVE_MODEL = "gemini-3.1-flash-live-preview"


def get_live_client():
    """Live-сессии идут через основной клиент (модель доступна на v1beta)."""
    return client


def _live_system_instruction(lang):
    rule = ("Отвечай ТОЛЬКО на русском." if lang == "RU"
            else "Reply ONLY in English.")
    now = now_msk()
    weekdays = [
        "понедельник", "вторник", "среда", "четверг",
        "пятница", "суббота", "воскресенье",
    ]
    now_str = (
        f"{now.strftime('%d.%m.%Y %H:%M')} ({weekdays[now.weekday()]}), "
        f"время московское"
    )
    return (
        f"Ты — голосовой консультант автосервиса «Гараж 24». Говоришь кратко, "
        f"дружелюбно, по делу — это живой разговор, длинные монологи запрещены. "
        f"{rule}\n\n"
        f"СЕЙЧАС: {now_str}. Опирайся на это для «сегодня», «завтра», «через час».\n\n"
        f"БАЗА ЗНАНИЙ (единственный источник правды):\n{KNOWLEDGE}\n\n"
        f"Отвечай только по базе. Чего нет — скажи: «Не знаю, уточните у мастера "
        f"по телефону +7 900 000-00-00». Не выдумывай цены и факты.\n\n"
        f"ЗАПИСЬ НА УСЛУГУ (можно оформить прямо голосом):\n"
        f"- собери 4 поля: имя, телефон, услуга, дата и время;\n"
        f"- спрашивай по одному полю за раз, НИКОГДА не переспрашивай уже "
        f"названное — помни весь разговор;\n"
        f"- телефон повтори клиенту вслух по цифрам и попроси подтвердить;\n"
        f"- услуга — строго одна из базы (передавай её точное название);\n"
        f"- дату и время передавай в save_booking в формате ISO 8601 "
        f"YYYY-MM-DDTHH:MM, вычислив от «СЕЙЧАС»;\n"
        f"- правила: пн–сб 9:00–20:00, воскресенье выходной, минимум за 2 часа;\n"
        f"- когда все 4 поля собраны и телефон подтверждён — вызови save_booking;\n"
        f"- если вернулся status \"invalid\" — назови проблемные поля и попроси "
        f"исправить, запись не подтверждай;\n"
        f"- подтверждай запись ТОЛЬКО при status \"saved\": коротко, по-человечески, "
        f"и скажи, что ссылка на подтверждение в Telegram появилась в чате на "
        f"сайте. Не упоминай внутренние системы."
    )


def live_config(lang="RU"):
    """Конфиг Live-сессии: голосовой ответ, транскрипция входа и выхода,
    инструмент записи (клиент может оформить заявку прямо голосом)."""
    return types.LiveConnectConfig(
        response_modalities=["AUDIO"],
        system_instruction=_live_system_instruction(lang),
        input_audio_transcription={},
        output_audio_transcription={},
        tools=[save_booking_tool],
    )


# Демо-лимит голосовых сессий: не больше N в день с одного клиента (по IP).
# Хранится в памяти процесса — для демо на одном инстансе Render достаточно.
VOICE_DAILY_MAX = 2
_voice_attempts = {}   # ключ клиента -> (дата 'YYYY-MM-DD', счётчик)


def voice_limit_exceeded(key):
    """True — лимит исчерпан; иначе регистрирует попытку и возвращает False."""
    today = now_msk().strftime("%Y-%m-%d")
    # Попутная чистка вчерашних записей, чтобы словарь не рос бесконечно.
    for k, (d, _) in list(_voice_attempts.items()):
        if d != today:
            del _voice_attempts[k]
    _, count = _voice_attempts.get(key, (today, 0))
    if count >= VOICE_DAILY_MAX:
        return True
    _voice_attempts[key] = (today, count + 1)
    return False
