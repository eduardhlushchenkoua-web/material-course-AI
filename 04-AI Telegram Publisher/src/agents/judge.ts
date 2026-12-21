import { genai, TEXT_MODEL } from '../gemini.js';
import { style, styleSummary } from '../style.js';

export interface JudgeVerdict {
  approved: boolean;
  notes: string; // что исправить, если approved=false
}

/**
 * Judge (самопроверка поста): строгий редактор оценивает черновик
 * по критериям стиля/структуры/фактов до отправки пользователю.
 */
export async function judgePost(topic: string, postText: string, facts: string): Promise<JudgeVerdict> {
  const prompt = `Ты — строгий редактор-Judge. Оцени черновик поста по критериям:
1. Соответствует фирменному стилю канала (см. ниже).
2. Есть структура: хук → тело → вывод/призыв → 3–5 хэштегов.
3. Длина не больше ${style.maxChars} символов.
4. Опирается на факты, нет выдуманных цифр/имён.
5. Корректная HTML-разметка Telegram (только <b>, <i>, без Markdown и «заборов»).

Фирменный стиль:
${styleSummary()}

Тема: "${topic}"
Факты из ресёрча:
${facts}

Черновик поста:
"""${postText}"""

Ответь строго JSON: {"approved": boolean, "notes": "если approved=false — кратко что именно исправить; иначе пустая строка"}.`;

  try {
    const res = await genai.models.generateContent({
      model: TEXT_MODEL,
      contents: prompt,
      config: { responseMimeType: 'application/json', temperature: 0 },
    });
    const parsed = JSON.parse(res.text ?? '{}');
    return { approved: Boolean(parsed.approved), notes: parsed.notes || '' };
  } catch {
    // При сбое Judge не блокируем пост — отдаём как есть.
    return { approved: true, notes: '' };
  }
}
