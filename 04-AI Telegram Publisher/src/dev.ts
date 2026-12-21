import { createBot } from './bot.js';

/** Локальный запуск через long polling — для разработки и проверки в Telegram. */
const bot = createBot();

bot.catch((err) => console.error('Ошибка бота:', err));

console.log('🤖 Запускаю бота локально (long polling). Ctrl+C — остановить.');
await bot.start({
  onStart: (me) => console.log(`✅ Подключился как @${me.username}. Напиши ему тему в Telegram.`),
});
