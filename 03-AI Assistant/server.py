"""
=====================================================================
 Веб-слой AI-консультанта «Гараж 24» — FastAPI + статичный фронтенд
=====================================================================
Отдаёт одностраничный интерфейс (static/) и два JSON-эндпоинта:
  POST /api/chat        {message, history, lang} -> {reply}
  GET  /api/live-token?lang=RU                    -> {token}   (Gemini Live)

Вся «умная» логика (агент, Supabase, Telegram, валидация) — в core.py.
Раньше фронтом был Gradio (app.py); отказались от него ради полного контроля
над версткой и голосовым real-time режимом.

ДЕПЛОЙ (Render → Web Service):
  Build Command:  pip install -r requirements.txt
  Start Command:  python server.py
Env-переменные и SQL таблицы bookings — как раньше (см. README).
Render сам проставляет PORT; ключи (GEMINI_API_KEY, SUPABASE_*, TELEGRAM_*,
SENDGRID_*/BREVO_*) задаются в панели Render, в коде их нет.
"""

import os
import json
import base64
import asyncio

from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from google.genai import types

import core

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")

app = FastAPI(title="Гараж 24 — AI-приёмщик")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.on_event("startup")
def _startup():
    core.start_telegram_bot()


@app.get("/")
def index():
    return FileResponse(os.path.join(STATIC_DIR, "index.html"))


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/api/chat")
async def api_chat(request: Request):
    """Текстовый ход чата: прогоняем сообщение через агента и возвращаем ответ."""
    try:
        payload = await request.json()
    except Exception:
        return JSONResponse({"reply": ""}, status_code=400)
    message = (payload.get("message") or "").strip()
    history = payload.get("history") or []
    lang = payload.get("lang") if payload.get("lang") in ("RU", "EN") else "RU"
    if not message:
        return {"reply": ""}
    reply = core.respond(message, history, lang, request)
    return {"reply": reply}


@app.get("/api/models")
def api_models():
    """Диагностика: какие модели доступны ключу и какие поддерживают Live
    (bidiGenerateContent). Открыть в браузере и посмотреть live_models."""
    result = {"live_models": [], "all_names": [], "errors": {}}
    for ver, cli in (("v1beta", core.client), ("v1alpha", core.get_live_client())):
        try:
            for m in cli.models.list():
                name = getattr(m, "name", "")
                actions = list(getattr(m, "supported_actions", None) or [])
                result["all_names"].append(f"{ver}:{name}")
                if any("bidi" in a.lower() for a in actions):
                    result["live_models"].append({"version": ver, "name": name,
                                                   "actions": actions})
        except Exception as e:
            result["errors"][ver] = str(e)
    return result


@app.websocket("/ws/live")
async def ws_live(websocket: WebSocket):
    """Релей real-time голоса: браузер <-> наш сервер <-> Gemini Live.
    Браузер шлёт PCM 16кГц (base64), получает PCM 24кГц и транскрипты.
    Ключ Gemini остаётся на сервере."""
    await websocket.accept()
    lang = websocket.query_params.get("lang", "RU")
    if lang not in ("RU", "EN"):
        lang = "RU"
    # Демо-лимит: 3 голосовые сессии в день с одного клиента (IP за прокси).
    xff = websocket.headers.get("x-forwarded-for")
    key = xff.split(",")[0].strip() if xff else (
        websocket.client.host if websocket.client else "unknown")
    if core.voice_limit_exceeded(key):
        await websocket.send_json({"type": "limit"})
        await websocket.close()
        return
    try:
        async with core.get_live_client().aio.live.connect(
            model=core.LIVE_MODEL, config=core.live_config(lang)
        ) as session:
            await websocket.send_json({"type": "ready"})

            async def browser_to_gemini():
                while True:
                    raw = await websocket.receive_text()
                    data = json.loads(raw)
                    if data.get("type") == "audio":
                        await session.send_realtime_input(
                            audio=types.Blob(
                                data=base64.b64decode(data["data"]),
                                mime_type="audio/pcm;rate=16000",
                            )
                        )
                    elif data.get("type") == "audio_end":
                        # Гейт по громкости замолчал — сообщаем Gemini, что
                        # аудиопоток приостановлен (корректный конец речи).
                        await session.send_realtime_input(audio_stream_end=True)

            async def gemini_to_browser():
              # receive() отдаёт ОДИН ход модели и завершается после
              # turn_complete — без внешнего цикла диалог обрывался после
              # первого ответа. Крутимся, пока жива сессия.
              while True:
                async for msg in session.receive():
                    if msg.data:
                        await websocket.send_json({
                            "type": "audio",
                            "data": base64.b64encode(msg.data).decode("ascii"),
                        })
                    sc = msg.server_content
                    if sc:
                        it = sc.input_transcription
                        if it and it.text:
                            await websocket.send_json({"type": "input", "text": it.text})
                        ot = sc.output_transcription
                        if ot and ot.text:
                            await websocket.send_json({"type": "output", "text": ot.text})
                        if sc.interrupted:
                            await websocket.send_json({"type": "interrupted"})
                        if sc.turn_complete:
                            await websocket.send_json({"type": "turn_complete"})
                    # Tool Calling в голосе: модель просит оформить запись.
                    if msg.tool_call:
                        responses = []
                        for fc in msg.tool_call.function_calls or []:
                            if fc.name != "save_booking":
                                continue
                            # Заявка пишется синхронно (Supabase/Telegram/почта) —
                            # уводим в поток, чтобы не подвешивать аудио-релей.
                            result = await asyncio.to_thread(
                                core.save_booking, **dict(fc.args), lang=lang
                            )
                            await websocket.send_json({
                                "type": "booking",
                                "status": result.get("status"),
                                "service": result.get("service"),
                                "time": result.get("time"),
                                "tg_link": result.get("tg_link"),
                            })
                            responses.append(types.FunctionResponse(
                                id=fc.id, name=fc.name, response=result,
                            ))
                        if responses:
                            await session.send_tool_response(
                                function_responses=responses
                            )

            await asyncio.gather(browser_to_gemini(), gemini_to_browser())
    except WebSocketDisconnect:
        pass
    except Exception as e:
        print(f"[ws-live] ошибка: {e}")
        try:
            await websocket.send_json({"type": "error", "message": str(e)})
        except Exception:
            pass
    finally:
        try:
            await websocket.close()
        except Exception:
            pass


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", 7860)))
