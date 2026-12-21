import OpenAI from 'openai';
import { genai, TEXT_MODEL } from '../gemini.js';
import { config } from '../config.js';

// ── Вариант 1: подбор готового фото со стока (Pexels) ───────────────────────

/** Извлекаем короткий английский запрос для стока (лучше ищет по-английски). */
async function stockQuery(topic: string): Promise<string> {
  try {
    const res = await genai.models.generateContent({
      model: TEXT_MODEL,
      contents: `Дай 1–3 английских ключевых слова для поиска фото по теме: "${topic}". Только слова, без кавычек и пояснений.`,
      config: { temperature: 0 },
    });
    const q = (res.text ?? '').trim().replace(/\n/g, ' ');
    if (q) return q;
  } catch {
    // не смогли — ищем по самой теме
  }
  return topic;
}

/** Image / Stock API: подбирает готовое фото по теме через Pexels. */
async function fetchStockCover(topic: string): Promise<Buffer | undefined> {
  if (!config.pexelsApiKey) return undefined;
  try {
    const query = await stockQuery(topic);
    const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=1&orientation=landscape`;
    const res = await fetch(url, { headers: { Authorization: config.pexelsApiKey } });
    if (!res.ok) return undefined;
    const data = (await res.json()) as {
      photos?: { src?: { large?: string; original?: string } }[];
    };
    const imgUrl = data.photos?.[0]?.src?.large ?? data.photos?.[0]?.src?.original;
    if (!imgUrl) return undefined;

    const imgRes = await fetch(imgUrl);
    if (!imgRes.ok) return undefined;
    return Buffer.from(await imgRes.arrayBuffer());
  } catch (err) {
    console.error('Не удалось получить фото со стока:', err);
    return undefined;
  }
}

// ── Вариант 2: генерация обложки (OpenAI gpt-image-1) ────────────────────────

let openaiClient: OpenAI | null = null;
function getOpenAI(): OpenAI | null {
  if (!config.openaiApiKey) return null;
  if (!openaiClient) openaiClient = new OpenAI({ apiKey: config.openaiApiKey });
  return openaiClient;
}

async function buildImagePrompt(topic: string, postText: string): Promise<string> {
  try {
    const res = await genai.models.generateContent({
      model: TEXT_MODEL,
      contents: `Придумай визуальную сцену для обложки Telegram-поста.
Тема: "${topic}".
Суть поста: ${postText.slice(0, 500)}

Опиши сцену ОДНИМ абзацем на английском: что изображено, стиль, свет, композиция, палитра.
Важно: на картинке НЕ должно быть текста, букв и надписей. Верни только описание сцены.`,
      config: { temperature: 0.7 },
    });
    const scene = (res.text ?? '').trim();
    if (scene) {
      return `${scene}. Modern editorial cover illustration, clean composition, high quality. No text, no words, no letters, no logos.`;
    }
  } catch {
    // упадём на запасной промпт ниже
  }
  return `Editorial cover illustration about "${topic}". Modern, clean, high quality. No text, no words, no letters.`;
}

async function generateCover(topic: string, postText: string): Promise<Buffer | undefined> {
  const openai = getOpenAI();
  if (!openai) return undefined;
  try {
    const prompt = await buildImagePrompt(topic, postText);
    const result = await openai.images.generate({
      model: 'gpt-image-1',
      prompt,
      size: '1024x1024',
      quality: 'low',
    });
    const b64 = result.data?.[0]?.b64_json;
    return b64 ? Buffer.from(b64, 'base64') : undefined;
  } catch (err) {
    console.error('Не удалось сгенерировать обложку:', err);
    return undefined;
  }
}

// ── Диспетчер: выбирает источник обложки ─────────────────────────────────────

export type ImageSource = 'stock' | 'generate' | 'off';

/** Разворачивает 'auto' в конкретный источник по наличию ключей. */
function resolveSource(pref: string): ImageSource {
  if (pref === 'stock') return 'stock';
  if (pref === 'generate') return 'generate';
  if (pref === 'off') return 'off';
  // 'auto': сток (если есть ключ Pexels) → генерация → без обложки
  if (config.pexelsApiKey) return 'stock';
  if (config.openaiApiKey) return 'generate';
  return 'off';
}

/**
 * Какой источник обложки используем.
 * override — явный выбор пользователя через кнопку (побеждает настройку).
 */
function activeSource(override?: ImageSource): ImageSource {
  if (override) return resolveSource(override);
  if (!config.sendCover) return 'off';
  return resolveSource(config.imageSource);
}

/** Возвращает обложку (PNG/JPEG буфер) или undefined — тогда пост уходит без картинки. */
export async function getCover(
  topic: string,
  postText: string,
  override?: ImageSource,
): Promise<Buffer | undefined> {
  switch (activeSource(override)) {
    case 'stock':
      return fetchStockCover(topic);
    case 'generate':
      return generateCover(topic, postText);
    default:
      return undefined;
  }
}

/** Включена ли обложка (есть ли рабочий источник). */
export function coverEnabled(override?: ImageSource): boolean {
  return activeSource(override) !== 'off';
}
