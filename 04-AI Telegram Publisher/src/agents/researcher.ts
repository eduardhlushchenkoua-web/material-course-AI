import { genai, TEXT_MODEL } from '../gemini.js';

export interface Source {
  title: string;
  uri: string;
}

export interface ResearchResult {
  facts: string;
  sources: Source[];
}

/**
 * Research + Tool Calling: Gemini с Google Search grounding
 * ходит в живой поиск и собирает свежие проверяемые факты по теме.
 */
export async function researchTopic(topic: string): Promise<ResearchResult> {
  const prompt = `Ты — ресёрчер. Найди свежие, проверяемые факты по любой заданной теме через поиск.
Тема: "${topic}".

Собери 4–7 конкретных фактов: что произошло, ключевые цифры, даты, имена, компании, что это меняет.
Пиши по-русски, тезисами. Не выдумывай — только то, что реально нашёл. Последней строкой добавь «Почему это важно: …».`;

  const res = await genai.models.generateContent({
    model: TEXT_MODEL,
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      temperature: 0.3,
    },
  });

  const facts = (res.text ?? '').trim();

  const chunks = res.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: Source[] = [];
  for (const chunk of chunks) {
    const uri = chunk.web?.uri;
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      sources.push({ title: chunk.web?.title ?? '', uri });
    }
  }

  return { facts, sources };
}
