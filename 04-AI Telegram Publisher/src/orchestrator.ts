import { moderateTopic } from './agents/moderator.js';
import { researchTopic } from './agents/researcher.js';
import { writePost, revisePost } from './agents/copywriter.js';
import { getCover, coverEnabled, type ImageSource } from './agents/artist.js';
import { classifyIntent } from './agents/router.js';
import { judgePost } from './agents/judge.js';
import { getSession, setSession } from './session.js';
import { checkLimit, incrementUsage } from './limits.js';
import type { Source } from './agents/researcher.js';

export interface PostResult {
  text: string;
  sources: Source[];
  image?: Buffer;
  isEdit: boolean;
}

/** Колбэк для статусов. В «тихом режиме» — no-op. */
export type StatusFn = (message: string) => Promise<unknown> | unknown;

/** Тема не прошла модерацию — ожидаемый исход. */
export class ModerationError extends Error {}

/** Исчерпан лимит бесплатных постов. */
export class LimitError extends Error {
  constructor(
    public used: number,
    public limit: number,
  ) {
    super('Лимит бесплатных постов исчерпан.');
  }
}

/**
 * Новый пост: полная цепочка суб-агентов.
 * imageSource — явный выбор источника обложки через кнопку (иначе настройка по умолчанию).
 */
export async function generateNewPost(
  userId: number,
  topic: string,
  onStatus: StatusFn,
  imageSource?: ImageSource,
): Promise<PostResult> {
  const limit = await checkLimit(userId);
  if (!limit.allowed) throw new LimitError(limit.used, limit.limit);

  await onStatus('🛡️ Проверяю тему… / Checking the topic…');
  const moderation = await moderateTopic(topic);
  if (!moderation.ok) throw new ModerationError(moderation.reason || 'Эта тема не подходит.');

  await onStatus('🔎 Ищу свежие факты живым поиском… / Researching…');
  const research = await researchTopic(topic);

  await onStatus('✍️ Пишу пост в фирменном стиле… / Writing the post…');
  const draft = await writePost(topic, research);

  await onStatus('🧐 Проверяю пост перед отправкой… / Reviewing…');
  const verdict = await judgePost(topic, draft, research.facts);
  const text =
    !verdict.approved && verdict.notes
      ? await revisePost(topic, draft, `Замечания редактора: ${verdict.notes}`, research)
      : draft;

  let image: Buffer | undefined;
  if (coverEnabled(imageSource)) {
    await onStatus('🖼️ Готовлю обложку… / Preparing the cover…');
    image = await getCover(topic, text, imageSource);
  }

  await setSession(userId, { topic, postText: text, research });
  await incrementUsage(userId);
  return { text, sources: research.sources, image, isEdit: false };
}

/**
 * Свободная правка текстом к последнему посту (Memory + iteration).
 * Возвращает null, если прошлого поста нет (память пуста).
 */
export async function reviseLastPost(
  userId: number,
  instruction: string,
): Promise<PostResult | null> {
  const last = await getSession(userId);
  if (!last) return null;
  const text = await revisePost(last.topic, last.postText, instruction, last.research);
  await setSession(userId, { ...last, postText: text });
  return { text, sources: last.research.sources, isEdit: true };
}

export type TextRoute =
  | { kind: 'edit'; result: PostResult }
  | { kind: 'new'; topic: string };

/**
 * Router: решает, текстовое сообщение — это правка к прошлому посту или новая тема.
 * Правку выполняет сразу; для новой темы возвращает тему (бот покажет выбор обложки).
 */
export async function routeText(userId: number, text: string): Promise<TextRoute> {
  const last = await getSession(userId);
  if (last) {
    const intent = await classifyIntent(last.topic, text);
    if (intent === 'edit') {
      const result = await reviseLastPost(userId, text);
      if (result) return { kind: 'edit', result };
    }
  }
  return { kind: 'new', topic: text };
}
