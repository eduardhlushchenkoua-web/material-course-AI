import 'dotenv/config';
import { Bot } from 'grammy';

/**
 * Регистрирует webhook в Telegram, чтобы обновления шли на Vercel.
 * Запуск: WEBHOOK_URL=https://<проект>.vercel.app/api/webhook npm run set-webhook
 * (или пропиши WEBHOOK_URL в .env).
 */
const token = process.env.TELEGRAM_BOT_TOKEN;
const url = process.env.WEBHOOK_URL;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;

if (!token) {
  console.error('❌ Нет TELEGRAM_BOT_TOKEN в .env');
  process.exit(1);
}
if (!url) {
  console.error('❌ Задай WEBHOOK_URL, например https://<проект>.vercel.app/api/webhook');
  process.exit(1);
}

const bot = new Bot(token);
await bot.api.setWebhook(url, {
  secret_token: secret || undefined,
  drop_pending_updates: true,
});
console.log('✅ Webhook установлен:', url);
