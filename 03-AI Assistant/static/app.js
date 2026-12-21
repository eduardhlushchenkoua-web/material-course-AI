'use strict';

// Цены — единый источник (совпадают с SERVICES на сервере).
const PRICES = [
  ['замена масла', 800],
  ['компьютерная диагностика', 1500],
  ['шиномонтаж 4 колеса', 2000],
  ['замена тормозных колодок', 3000],
];

const L = {
  RU: {
    brand: 'Гараж 24',
    sub: 'Онлайн запись через AI ассистента',
    banner: '📚 <b>Учебный проект.</b> AI-ассистент из курса <b>Дмитрия Фокеева</b>: ' +
      'отвечает на вопросы клиента по услугам и записывает его на визит. ' +
      'Попробуйте сами — голосом 🎤 или текстом. Хотите такого же ассистента ' +
      'для своего бизнеса? <b>Присоединяйтесь на курс.</b>',
    hi: 'Привет 👋',
    headline: 'Чем помочь сегодня?',
    prices_title: 'Услуги и цены', prices_sub: '4 услуги · от 800 ₽',
    quick: 'Быстрые вопросы', quick_sub: 'примеры вопросов',
    hours: 'Пн–Сб 9:00–20:00', addr: 'ул. Ленина, 10', phone: '+7 900 000-00-00',
    input: 'Спросите о ценах, часах или запишитесь на визит…',
    greet: 'Задайте вопрос или выберите подсказку ниже',
    examples: [
      'Сколько стоит замена масла?',
      'Записаться на диагностику завтра в 15:00',
      'Какие часы работы и где вы находитесь?',
      'Записаться на замену тормозных колодок',
    ],
    services: {
      'замена масла': 'Замена масла',
      'компьютерная диагностика': 'Компьютерная диагностика',
      'шиномонтаж 4 колеса': 'Шиномонтаж 4 колеса',
      'замена тормозных колодок': 'Замена колодок',
    },
    connecting: 'Подключение…', speak: 'Говорите…',
    you: 'Вы: ', bot: 'Ассистент: ',
    err_token: 'Не удалось получить токен: ', token_empty: 'Токен пуст (проверьте доступ к Live API)',
    err_sdk: 'Не загрузился SDK: ', err_connect: 'Не удалось подключиться: ',
    err_mic: 'Нет доступа к микрофону: ', err_conn: 'Ошибка соединения',
    closed_time: 'Демо-сессия завершена: лимит 2 минуты. Спасибо, что попробовали! 👋',
    closed_silence: 'Сессия завершена: тишина больше 30 секунд.',
    limit: 'Это демо: голосовой ассистент доступен 2 раза в день. Приходите завтра — или напишите в чат текстом 💬',
    booked_chat: '✅ Запись оформлена голосовым ассистентом:',
    booked_tg: '📲 Получить подтверждение в Telegram — откройте ссылку и нажмите Start:',
  },
  EN: {
    brand: 'Garage 24',
    sub: 'Online booking via AI assistant',
    banner: '📚 <b>Educational project.</b> An AI assistant from <b>Dmitrii Fokeev\'s</b> ' +
      'course: it answers customer questions about services and books appointments. ' +
      'Try it yourself — by voice 🎤 or text. Want one like this for your business? ' +
      '<b>Join the course.</b>',
    hi: 'Hi 👋',
    headline: 'How can I help you today?',
    prices_title: 'Services & prices', prices_sub: '4 services · from 800 ₽',
    quick: 'Quick questions', quick_sub: 'example prompts',
    hours: 'Mon–Sat 9:00–20:00', addr: '10 Lenina St.', phone: '+7 900 000-00-00',
    input: 'Ask about prices, hours or book a visit…',
    greet: 'Ask a question or pick a suggestion below',
    examples: [
      'How much is an oil change?',
      'Book a diagnostics tomorrow at 3 PM',
      'What are your hours and where are you?',
      'Book a brake pad replacement',
    ],
    services: {
      'замена масла': 'Oil change',
      'компьютерная диагностика': 'Computer diagnostics',
      'шиномонтаж 4 колеса': 'Tire service (4 wheels)',
      'замена тормозных колодок': 'Brake pads',
    },
    connecting: 'Connecting…', speak: 'Speak…',
    you: 'You: ', bot: 'Assistant: ',
    err_token: 'Could not get token: ', token_empty: 'Empty token (check Live API access)',
    err_sdk: 'SDK failed to load: ', err_connect: 'Could not connect: ',
    err_mic: 'No microphone access: ', err_conn: 'Connection error',
    closed_time: 'Demo session ended: 2-minute limit. Thanks for trying! 👋',
    closed_silence: 'Session ended: more than 30 seconds of silence.',
    limit: 'This is a demo: the voice assistant is available 2 times a day. Come back tomorrow — or use the text chat 💬',
    booked_chat: '✅ Booking made by the voice assistant:',
    booked_tg: '📲 Get your confirmation in Telegram — open the link and tap Start:',
  },
};

const $ = (s) => document.querySelector(s);
let lang = 'RU';
const history = [];            // {role:'user'|'assistant', content:string}

// ── Локализация интерфейса ──────────────────────────────────────────
function applyLang() {
  const m = L[lang];
  document.documentElement.lang = lang.toLowerCase();
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = m[el.dataset.t]; });
  $('#promo').innerHTML = m.banner;
  $('#msgbox').placeholder = m.input;
  $('#greeting').textContent = m.greet;
  // Цены
  $('#pricelist').innerHTML = PRICES.map(([k, p]) =>
    `<div class="prow"><span class="pn">${m.services[k]}</span>` +
    `<span class="pp">${p} ₽</span></div>`).join('');
  // Примеры-подсказки
  $('#examples').innerHTML = m.examples.map((q) =>
    `<button class="exchip" type="button">${escapeHtml(q)}</button>`).join('');
  $('#examples').querySelectorAll('.exchip').forEach((b) => {
    b.addEventListener('click', () => { sendMessage(b.textContent); });
  });
}

document.querySelectorAll('#langtoggle button').forEach((btn) => {
  btn.addEventListener('click', () => {
    lang = btn.dataset.lang;
    document.querySelectorAll('#langtoggle button').forEach((b) =>
      b.classList.toggle('active', b === btn));
    applyLang();
  });
});

// ── Чат ─────────────────────────────────────────────────────────────
function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
// Минимальный рендер: экранируем, ссылки → <a>, **жирный**, переносы строк.
function renderText(s) {
  let h = escapeHtml(s);
  h = h.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  h = h.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  return h.replace(/\n/g, '<br>');
}
function addBubble(role, text) {
  const el = document.createElement('div');
  el.className = 'msg ' + (role === 'user' ? 'user' : 'bot');
  el.innerHTML = renderText(text);
  $('#messages').appendChild(el);
  el.scrollIntoView({ behavior: 'smooth', block: 'end' });
  return el;
}

let sending = false;
async function sendMessage(text) {
  text = (text || '').trim();
  if (!text || sending) return;
  sending = true;
  $('#sendbtn').disabled = true;
  addBubble('user', text);
  history.push({ role: 'user', content: text });
  $('#msgbox').value = '';
  autoGrow();

  const typing = document.createElement('div');
  typing.className = 'msg bot typing';
  typing.innerHTML = '<span>●</span><span>●</span><span>●</span>';
  $('#messages').appendChild(typing);
  typing.scrollIntoView({ behavior: 'smooth', block: 'end' });

  try {
    const r = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, history: history.slice(0, -1), lang }),
    });
    const data = await r.json();
    typing.remove();
    const reply = (data && data.reply) || '…';
    addBubble('bot', reply);
    history.push({ role: 'assistant', content: reply });
  } catch (e) {
    typing.remove();
    addBubble('bot', lang === 'RU'
      ? 'Извините, сбой связи. Попробуйте ещё раз.'
      : 'Sorry, a network error. Please try again.');
    console.error('[chat]', e);
  } finally {
    sending = false;
    $('#sendbtn').disabled = false;
    $('#msgbox').focus();
  }
}

// Автовысота textarea
function autoGrow() {
  const t = $('#msgbox');
  t.style.height = 'auto';
  t.style.height = Math.min(t.scrollHeight, 160) + 'px';
}
$('#msgbox').addEventListener('input', autoGrow);
$('#msgbox').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage($('#msgbox').value); }
});
$('#composer').addEventListener('submit', (e) => { e.preventDefault(); sendMessage($('#msgbox').value); });

applyLang();

// ── REAL-TIME ГОЛОС (Gemini Live) ───────────────────────────────────
const ovl = $('#voiceovl');
const setStatus = (t) => { $('#vo-status').textContent = t; };
const setOrb = (s) => { $('#vo-orb').className = s; };
const addVoiceLine = (who, text) => {
  const box = $('#vo-transcript');
  let el = box.querySelector('.cur-' + who);
  if (!el) {
    el = document.createElement('div');
    el.className = 'vo-line cur-' + who + (who === 'you' ? ' you' : '');
    el.dataset.acc = '';
    box.appendChild(el);
  }
  // Транскрипция приходит КУСКАМИ — накапливаем, а не заменяем (иначе в
  // строке оставался только хвост фразы).
  el.dataset.acc = (el.dataset.acc || '') + text;
  el.textContent = (who === 'you' ? L[lang].you : L[lang].bot) + el.dataset.acc;
  box.scrollTop = box.scrollHeight;
};

// Завершение хода: фиксируем накопленные реплики и переносим их в основной чат.
const endVoiceLines = () => {
  const box = $('#vo-transcript');
  const you = box.querySelector('.cur-you');
  const bot = box.querySelector('.cur-bot');
  if (you && (you.dataset.acc || '').trim()) {
    const t = you.dataset.acc.trim();
    addBubble('user', t); history.push({ role: 'user', content: t });
  }
  if (bot && (bot.dataset.acc || '').trim()) {
    const t = bot.dataset.acc.trim();
    addBubble('bot', t); history.push({ role: 'assistant', content: t });
  }
  box.querySelectorAll('.cur-you, .cur-bot')
    .forEach((e) => e.classList.remove('cur-you', 'cur-bot'));
};

let session = null, micStream = null, inCtx = null, outCtx = null, nextT = 0, proc = null;
let dbgTimer = null;
let cSent = 0, cMsg = 0, cAudio = 0, cErr = 0;
let stickyNote = '';   // причина ошибки/закрытия — не затирается счётчиком

// Демо-ограничения голосового режима.
const SESSION_MS = 120000;     // максимум 2 минуты на сессию
const SILENCE_MS = 30000;      // авто-завершение после 30 сек тишины
const VOICE_TRIES_MAX = 2;     // сессий в день с этого устройства
const GATE_RMS = 0.012;        // порог громкости: тише — не отправляем
const GATE_HANG_MS = 900;      // «хвост» после речи, чтобы не резать слова
let sessTimer = null, silenceInt = null, lastVoiceTs = 0, gateUntil = 0, gateOpen = false;

// Лимит на устройство: счётчик сессий за сегодня в localStorage.
function voiceTriesToday() {
  try {
    const d = JSON.parse(localStorage.getItem('voiceTries') || '{}');
    return d.date === new Date().toISOString().slice(0, 10) ? (d.n || 0) : 0;
  } catch (e) { return 0; }
}
function bumpVoiceTries() {
  try {
    localStorage.setItem('voiceTries', JSON.stringify({
      date: new Date().toISOString().slice(0, 10), n: voiceTriesToday() + 1,
    }));
  } catch (e) {}
}

// Линейный ресемплинг Float32 из srcRate в 16000 (Gemini Live требует 16 кГц).
function downsampleTo16k(f32, srcRate) {
  if (srcRate === 16000) return f32;
  const ratio = srcRate / 16000;
  const newLen = Math.floor(f32.length / ratio);
  const out = new Float32Array(newLen);
  for (let i = 0; i < newLen; i++) out[i] = f32[Math.floor(i * ratio)] || 0;
  return out;
}

function updateDebug() {
  const el = document.querySelector('#vo-debug');
  if (!el) return;
  const counters = `отпр: ${cSent} · сообщ: ${cMsg} · аудио: ${cAudio}` +
    (cErr ? ` · ошибок: ${cErr}` : '');
  el.textContent = stickyNote ? (counters + ' — ' + stickyNote) : counters;
}

const b64enc = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s); };
const b64dec = (s) => { const bin = atob(s); const b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; };

function playPCM(b64) {
  if (!outCtx) return;
  if (outCtx.state === 'suspended') { outCtx.resume().catch(() => {}); }
  const bytes = b64dec(b64); const i16 = new Int16Array(bytes.buffer);
  const f32 = new Float32Array(i16.length);
  for (let i = 0; i < i16.length; i++) f32[i] = i16[i] / 32768;
  const buf = outCtx.createBuffer(1, f32.length, 24000); buf.copyToChannel(f32, 0);
  const node = outCtx.createBufferSource(); node.buffer = buf; node.connect(outCtx.destination);
  const t = Math.max(outCtx.currentTime, nextT); node.start(t); nextT = t + buf.duration;
  setOrb('speaking');
}

async function startVoice() {
  ovl.hidden = false; setOrb('idle'); setStatus(L[lang].connecting);
  $('#vo-transcript').innerHTML = '';
  cSent = cMsg = cAudio = cErr = 0; stickyNote = ''; updateDebug();

  // Демо-лимит устройства: 3 сессии в день (серверный лимит по IP — вторая линия).
  if (voiceTriesToday() >= VOICE_TRIES_MAX) {
    setStatus(L[lang].limit);
    return;
  }

  // 1) Готовим аудио и микрофон (нужен жест пользователя — этот клик).
  try {
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    inCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
    outCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
    try { await inCtx.resume(); } catch (e) {}
    try { await outCtx.resume(); } catch (e) {}
  } catch (e) { setStatus(L[lang].err_mic + e); console.error('[live] mic', e); return; }

  // 2) WebSocket к нашему серверу — он уже общается с Gemini Live (ключ на сервере).
  const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
  const ws = new WebSocket(`${scheme}://${location.host}/ws/live?lang=${lang}`);
  session = ws;

  ws.onopen = () => { console.log('[live] ws open'); };
  ws.onerror = (e) => {
    stickyNote = 'ошибка WebSocket'; setStatus(L[lang].err_conn); updateDebug();
    console.error('[live] ws error', e);
  };
  ws.onclose = (e) => {
    const reason = (e && (e.reason || e.code)) || '';
    if (cMsg === 0 && !stickyNote) {
      stickyNote = 'закрыто' + (reason ? ': ' + reason : '');
      setStatus('Соединение закрыто до ответа'); updateDebug();
    }
    console.log('[live] ws close', reason);
  };
  ws.onmessage = (ev) => {
    try {
      const m = JSON.parse(ev.data);
      cMsg++;
      if (m.type === 'ready') {
        setStatus(L[lang].speak); setOrb('listening'); startMic(ws);
        bumpVoiceTries();
        // Демо-таймеры: жёсткий лимит сессии и авто-стоп по тишине.
        lastVoiceTs = Date.now();
        sessTimer = setTimeout(() => endSession(L[lang].closed_time), SESSION_MS);
        silenceInt = setInterval(() => {
          // Пока ассистент говорит — это не тишина.
          if (outCtx && nextT > outCtx.currentTime) lastVoiceTs = Date.now();
          if (Date.now() - lastVoiceTs > SILENCE_MS) endSession(L[lang].closed_silence);
        }, 1000);
      }
      else if (m.type === 'audio') { cAudio++; playPCM(m.data); }
      else if (m.type === 'input') addVoiceLine('you', m.text);
      else if (m.type === 'output') addVoiceLine('bot', m.text);
      else if (m.type === 'interrupted') nextT = 0;
      else if (m.type === 'turn_complete') { endVoiceLines(); setOrb('listening'); }
      else if (m.type === 'booking') {
        // Запись оформлена голосом: кладём подтверждение и Telegram-ссылку в чат.
        if (m.status === 'saved') {
          let txt = L[lang].booked_chat;
          if (m.service && m.time) txt += `\n${m.service} — ${m.time}`;
          if (m.tg_link) txt += '\n' + L[lang].booked_tg + '\n' + m.tg_link;
          addBubble('bot', txt); history.push({ role: 'assistant', content: txt });
        }
      }
      else if (m.type === 'limit') { endSession(L[lang].limit); }
      else if (m.type === 'error') { stickyNote = 'сервер: ' + m.message; setStatus(L[lang].err_conn); }
      updateDebug();
    } catch (err) { console.error('[live] onmessage', err); }
  };
}

// Захват микрофона: PCM → 16 кГц → base64 → WebSocket на сервер.
function startMic(ws) {
  try {
    const srcNode = inCtx.createMediaStreamSource(micStream);
    proc = inCtx.createScriptProcessor(4096, 1, 1);
    proc.onaudioprocess = (evp) => {
      if (!ws || ws.readyState !== 1) return;
      // Полудуплекс: пока ассистент говорит (запланировано воспроизведение),
      // микрофон не шлём — иначе модель слышит саму себя и не реагирует.
      if (outCtx && nextT > outCtx.currentTime + 0.15) { setOrb('speaking'); gateUntil = 0; return; }
      let f32 = evp.inputBuffer.getChannelData(0);
      // Гейт по громкости: в тишине ничего не отправляем (не тратим токены).
      let sum = 0;
      for (let i = 0; i < f32.length; i++) sum += f32[i] * f32[i];
      const rms = Math.sqrt(sum / f32.length);
      const now = Date.now();
      if (rms > GATE_RMS) { gateUntil = now + GATE_HANG_MS; lastVoiceTs = now; }
      if (now >= gateUntil) {
        if (gateOpen) {
          gateOpen = false;
          // Сообщаем Gemini, что поток приостановлен (корректный конец речи).
          try { ws.send(JSON.stringify({ type: 'audio_end' })); } catch (err) {}
        }
        return;
      }
      gateOpen = true;
      f32 = downsampleTo16k(f32, inCtx.sampleRate);   // гарантируем 16 кГц
      const i16 = new Int16Array(f32.length);
      for (let i = 0; i < f32.length; i++) { let s = Math.max(-1, Math.min(1, f32[i])); i16[i] = s < 0 ? s * 32768 : s * 32767; }
      try {
        ws.send(JSON.stringify({ type: 'audio', data: b64enc(new Uint8Array(i16.buffer)) }));
        cSent++;
        if (cSent === 1) console.log('[live] первый аудио-чанк отправлен, sampleRate', inCtx.sampleRate);
      } catch (err) { cErr++; }
    };
    srcNode.connect(proc); proc.connect(inCtx.destination);
    dbgTimer = setInterval(updateDebug, 400);
    console.log('[live] микрофон запущен, sampleRate', inCtx.sampleRate);
  } catch (e) { setStatus(L[lang].err_mic + e); console.error('[live] mic', e); }
}

// Останавливает микрофон, соединение и таймеры (overlay не трогает).
function teardown() {
  try { endVoiceLines(); } catch (e) {}   // недоговорённый ход — тоже в чат
  if (dbgTimer) { clearInterval(dbgTimer); dbgTimer = null; }
  if (sessTimer) { clearTimeout(sessTimer); sessTimer = null; }
  if (silenceInt) { clearInterval(silenceInt); silenceInt = null; }
  gateOpen = false; gateUntil = 0;
  try { if (proc) proc.disconnect(); } catch (e) {}
  try { if (micStream) micStream.getTracks().forEach((t) => t.stop()); } catch (e) {}
  try { if (inCtx) inCtx.close(); } catch (e) {}
  try { if (outCtx) outCtx.close(); } catch (e) {}
  try { if (session) session.close(); } catch (e) {}
  session = micStream = inCtx = outCtx = proc = null; nextT = 0;
}

// Авто-завершение (таймаут/тишина/лимит): останавливаем всё, но overlay
// оставляем открытым с причиной — пользователь закроет кнопкой «Завершить».
function endSession(reason) {
  teardown();
  setOrb('idle');
  if (reason) setStatus(reason);
}

function stopVoice() {
  teardown();
  ovl.hidden = true;
}

$('#voicefab').addEventListener('click', startVoice);
$('#vo-end').addEventListener('click', stopVoice);
