import { redis } from './redis.js';
import type { ResearchResult } from './agents/researcher.js';

/** Память последнего поста пользователя — для приёма правок. */
export interface Session {
  topic: string;
  postText: string;
  research: ResearchResult;
}

const key = (userId: number) => `session:${userId}`;
const TTL_SECONDS = 60 * 60 * 24; // храним сутки

/** Fallback в память процесса, когда Redis не настроен (локальная разработка). */
const memory = new Map<number, Session>();

export async function getSession(userId: number): Promise<Session | undefined> {
  if (redis) {
    const value = await redis.get<Session>(key(userId));
    return value ?? undefined;
  }
  return memory.get(userId);
}

export async function setSession(userId: number, session: Session): Promise<void> {
  if (redis) {
    await redis.set(key(userId), session, { ex: TTL_SECONDS });
    return;
  }
  memory.set(userId, session);
}
