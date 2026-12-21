import { Redis } from '@upstash/redis';
import { config } from './config.js';

/**
 * Клиент Upstash Redis — общий для лимита постов и памяти сессии.
 * Если ключи не заданы (например, локально) — null, и модули
 * лимита/сессии автоматически падают на память процесса.
 */
export const redis =
  config.upstashUrl && config.upstashToken
    ? new Redis({ url: config.upstashUrl, token: config.upstashToken })
    : null;
