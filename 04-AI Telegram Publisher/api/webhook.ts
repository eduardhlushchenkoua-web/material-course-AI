import type { IncomingMessage, ServerResponse } from 'node:http';
import { waitUntil } from '@vercel/functions';
import type { Update } from 'grammy/types';
import { createBot } from '../src/bot.js';
import { config } from '../src/config.js';

/**
 * Точка входа для Vercel: Telegram шлёт сюда обновления (webhook).
 *
 * ВАЖНО: обработка (ресёрч + генерация обложки) занимает 40–90 сек, а Telegram
 * ждёт ответ ~60 сек и иначе повторяет апдейт (→ дубли постов/картинок).
 * Поэтому отвечаем 200 СРАЗУ, а обработку доводим в фоне через waitUntil.
 */
const bot = createBot();
let initialized: Promise<void> | undefined;

function readRawBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

async function readUpdate(req: IncomingMessage): Promise<Update> {
  const parsed = (req as unknown as { body?: unknown }).body;
  if (parsed && typeof parsed === 'object') return parsed as Update;
  return JSON.parse(await readRawBody(req)) as Update;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end('Method Not Allowed');
    return;
  }

  // Проверяем секрет Telegram (защита webhook от посторонних).
  const secret = req.headers['x-telegram-bot-api-secret-token'];
  if (config.webhookSecret && secret !== config.webhookSecret) {
    res.statusCode = 401;
    res.end('Unauthorized');
    return;
  }

  let update: Update;
  try {
    update = await readUpdate(req);
  } catch {
    res.statusCode = 400;
    res.end('Bad Request');
    return;
  }

  // Сразу подтверждаем приём — Telegram не будет ретраить.
  res.statusCode = 200;
  res.end('OK');

  // Обработку доводим в фоне (функция не завершится, пока не отработает).
  if (!initialized) initialized = bot.init();
  waitUntil(
    (async () => {
      try {
        await initialized;
        await bot.handleUpdate(update);
      } catch (err) {
        console.error('Ошибка обработки апдейта:', err);
      }
    })(),
  );
}
