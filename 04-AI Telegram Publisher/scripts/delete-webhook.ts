import 'dotenv/config';
import { Bot } from 'grammy';

/**
 * Снимает webhook — нужно, чтобы снова запускать бота локально (npm run dev).
 * Одновременно webhook и long polling работать не могут.
 */
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('❌ Нет TELEGRAM_BOT_TOKEN в .env');
  process.exit(1);
}

const bot = new Bot(token);
await bot.api.deleteWebhook({ drop_pending_updates: true });
console.log('✅ Webhook снят. Теперь можно запускать локально: npm run dev');
