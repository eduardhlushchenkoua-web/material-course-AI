import { GoogleGenAI } from '@google/genai';
import { config } from './config.js';

/** Один клиент Gemini на всё приложение. */
export const genai = new GoogleGenAI({ apiKey: config.geminiApiKey });

/** Быстрая и дешёвая модель, умеет Google Search grounding. */
export const TEXT_MODEL = 'gemini-2.5-flash';
