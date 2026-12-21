import { genai, TEXT_MODEL } from '../gemini.js';

export type Intent = 'new' | 'edit';

/**
 * Router (часть Memory + iteration): понимаем, это НОВАЯ тема
 * или ПРАВКА к прошлому посту («короче», «добавь пример», «смени тон»).
 */
export async function classifyIntent(lastTopic: string, message: string): Promise<Intent> {
  const prompt = `Пользователь общается с ботом, который пишет посты для Telegram.
Последний пост был на тему: "${lastTopic}".
Новое сообщение пользователя: "${message}".

Определи: это ЗАПРОС НА НОВЫЙ ПОСТ (новая тема) или ПРАВКА к прошлому посту
(например: «короче», «добавь пример», «смени тон», «убери хэштеги», «сделай смешнее»)?
Ответь строго JSON: {"intent": "new" | "edit"}.`;

  try {
    const res = await genai.models.generateContent({
      model: TEXT_MODEL,
      contents: prompt,
      config: { responseMimeType: 'application/json', temperature: 0 },
    });
    const parsed = JSON.parse(res.text ?? '{}');
    return parsed.intent === 'edit' ? 'edit' : 'new';
  } catch {
    return 'new'; // по умолчанию считаем новой темой
  }
}
