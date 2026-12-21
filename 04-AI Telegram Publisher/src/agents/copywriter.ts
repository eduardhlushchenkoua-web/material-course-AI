import { genai, TEXT_MODEL } from '../gemini.js';
import { style, styleSummary } from '../style.js';
import type { ResearchResult } from './researcher.js';

/** Общая для копирайтера инструкция о стиле и формате вывода. */
function styleSystemInstruction(): string {
  return `Ты — копирайтер Telegram-канала. Пишешь посты строго в фирменном стиле.
${styleSummary()}
Запретные темы: ${style.forbiddenTopics.join('; ')}.

Вывод — ТОЛЬКО готовый текст поста. Из HTML разрешены ЛИШЬ теги <b> и <i>.
НЕ используй <p>, <br>, <div>, <ul>/<li>, заголовки и Markdown — разделяй абзацы обычными переносами строк.
Без вступлений, без пояснений, без \`\`\`-заборов.`;
}

/**
 * Оставляет только теги, которые понимает Telegram HTML; <p>/<br> → переносы строк,
 * прочие теги вырезает. Защищает от того, что модель обернёт пост в <p> и т.п.
 */
function sanitizeTelegramHtml(raw: string): string {
  let t = raw.trim();
  // убрать markdown-заборы ```html ... ```
  t = t.replace(/^```[a-zA-Z]*\s*/, '').replace(/\s*```$/, '').trim();
  // блочные теги → переносы строк
  t = t.replace(/<\/p>/gi, '\n').replace(/<p[^>]*>/gi, '');
  t = t.replace(/<br\s*\/?>/gi, '\n');
  // убрать все теги, кроме разрешённых Telegram
  const allowed = /^\/?(b|strong|i|em|u|ins|s|strike|del|a|code|pre|blockquote|tg-spoiler)(\s[^>]*)?$/i;
  t = t.replace(/<([^>]+)>/g, (match, inner) => (allowed.test(inner) ? match : ''));
  // схлопнуть лишние переносы
  t = t.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return t;
}

/**
 * Copywriter agent: превращает факты ресёрча в готовый пост
 * в фирменном стиле канала (см. src/style.ts).
 */
export async function writePost(topic: string, research: ResearchResult): Promise<string> {
  const prompt = `Тема: "${topic}".

Факты из ресёрча (опирайся только на них, ничего не выдумывай):
${research.facts}

Напиши пост: хук → тело (2–4 факта) → короткий вывод/призыв → 3–5 хэштегов.
Не длиннее ${style.maxChars} символов.`;

  const res = await genai.models.generateContent({
    model: TEXT_MODEL,
    contents: prompt,
    config: { systemInstruction: styleSystemInstruction(), temperature: 0.8 },
  });

  return sanitizeTelegramHtml(res.text ?? '');
}

/**
 * Memory + iteration: переписывает предыдущий пост с учётом правки пользователя
 * («короче», «добавь пример», «смени тон» и т.п.), сохраняя стиль и факты.
 */
export async function revisePost(
  topic: string,
  previousPost: string,
  instruction: string,
  research: ResearchResult,
): Promise<string> {
  const prompt = `Тема: "${topic}".

Предыдущий вариант поста:
"""${previousPost}"""

Доступные факты из ресёрча (можешь использовать, но не выдумывай новые):
${research.facts}

Правка от пользователя: "${instruction}".

Перепиши пост с учётом правки, сохранив фирменный стиль и структуру.
Верни только новый текст поста.`;

  const res = await genai.models.generateContent({
    model: TEXT_MODEL,
    contents: prompt,
    config: { systemInstruction: styleSystemInstruction(), temperature: 0.8 },
  });

  return sanitizeTelegramHtml(res.text ?? '');
}

/**
 * Правка «от текста»: переписывает пост, имея только его текст (без ресёрча).
 * Нужна для кнопок правок под постом — состояние берётся прямо из сообщения.
 */
export async function reviseText(previousPost: string, instruction: string): Promise<string> {
  const prompt = `Вот текущий пост:
"""${previousPost}"""

Правка: "${instruction}".
Перепиши пост с учётом правки, сохрани фирменный стиль. Не выдумывай новых цифр и фактов.
Верни только новый текст поста.`;

  const res = await genai.models.generateContent({
    model: TEXT_MODEL,
    contents: prompt,
    config: { systemInstruction: styleSystemInstruction(), temperature: 0.7 },
  });

  return sanitizeTelegramHtml(res.text ?? '');
}
