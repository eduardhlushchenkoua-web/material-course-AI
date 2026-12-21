import 'dotenv/config';

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Не задана переменная окружения ${name} (скопируй .env.example в .env и заполни).`);
  }
  return value;
}

export const config = {
  // База
  telegramBotToken: required('TELEGRAM_BOT_TOKEN'),
  geminiApiKey: required('GEMINI_API_KEY'),

  // Средний / продвинутый (опционально — понадобятся позже)
  openaiApiKey: process.env.OPENAI_API_KEY ?? '',
  freePostLimit: Number(process.env.FREE_POST_LIMIT ?? '2'),
  webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET ?? '',
  webhookUrl: process.env.WEBHOOK_URL ?? '',

  // Upstash Redis — счётчик постов (лимит) и память сессии на Vercel.
  upstashUrl: process.env.UPSTASH_REDIS_REST_URL ?? '',
  upstashToken: process.env.UPSTASH_REDIS_REST_TOKEN ?? '',

  // Анти-спам: снижаем сигналы для «свежего» бота.
  // Кликабельные внешние ссылки — сигнал №1, по умолчанию выключены.
  showSources: (process.env.SHOW_SOURCES ?? 'false').toLowerCase() === 'true',
  // Обложку можно временно отключить на период «отлёжки» бота.
  sendCover: (process.env.SEND_COVER ?? 'true').toLowerCase() === 'true',

  // Источник обложки: 'stock' (Pexels) | 'generate' (OpenAI) | 'off' | 'auto'.
  imageSource: (process.env.IMAGE_SOURCE ?? 'auto').toLowerCase(),
  // Ключ Pexels (бесплатный) — подбор готового фото по теме.
  pexelsApiKey: process.env.PEXELS_API_KEY ?? '',
};
