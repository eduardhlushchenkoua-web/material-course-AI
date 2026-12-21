import { genai, TEXT_MODEL } from '../gemini.js';
import { style } from '../style.js';

export interface ModerationResult {
  ok: boolean;
  reason?: string;
}

/**
 * Guardrails: проверяем входящую тему до запуска дорогой цепочки.
 * Отсекаем запрещённое, спам и бессмыслицу.
 */
export async function moderateTopic(topic: string): Promise<ModerationResult> {
  if (topic.length < 2) {
    return { ok: false, reason: 'Тема слишком короткая. Напиши, о чём написать пост.' };
  }

  const prompt = `Ты — модератор тем для Telegram-бота, который пишет посты на ЛЮБЫЕ темы.
По умолчанию разрешай почти всё. Отклоняй ТОЛЬКО реально вредное: ${style.forbiddenTopics.join('; ')}.
Дополнительно отклоняй явный спам, бессмыслицу и оскорбления.
Любая обычная тема (новости, наука, кулинария, спорт, хобби, быт и т.п.) — разрешена.

Тема пользователя: """${topic}"""

Ответь строго в JSON: {"ok": boolean, "reason": "короткая причина отказа по-русски, либо пустая строка"}.`;

  try {
    const res = await genai.models.generateContent({
      model: TEXT_MODEL,
      contents: prompt,
      config: { responseMimeType: 'application/json', temperature: 0 },
    });
    const parsed = JSON.parse(res.text ?? '{}');
    return { ok: Boolean(parsed.ok), reason: parsed.reason || undefined };
  } catch {
    // Если модель недоступна или вернула кривой JSON — не блокируем пользователя.
    return { ok: true };
  }
}
