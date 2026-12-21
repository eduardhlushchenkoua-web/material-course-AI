import { redis } from './redis.js';
import { config } from './config.js';

export interface LimitStatus {
  allowed: boolean;
  used: number;
  limit: number;
}

const key = (userId: number) => `posts:${userId}`;

/** Fallback в память процесса, когда Redis не настроен (локальная разработка). */
const memory = new Map<number, number>();

/**
 * Rate limiting: проверяет, не исчерпан ли лимит бесплатных постов.
 * Считаем только успешные НОВЫЕ посты (правки не тратят лимит).
 */
export async function checkLimit(userId: number): Promise<LimitStatus> {
  const limit = config.freePostLimit;
  const used = redis
    ? Number((await redis.get<number>(key(userId))) ?? 0)
    : memory.get(userId) ?? 0;
  return { allowed: used < limit, used, limit };
}

/** Увеличивает счётчик после успешно созданного поста. */
export async function incrementUsage(userId: number): Promise<number> {
  if (redis) return redis.incr(key(userId));
  const next = (memory.get(userId) ?? 0) + 1;
  memory.set(userId, next);
  return next;
}
