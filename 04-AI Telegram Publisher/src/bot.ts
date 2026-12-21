import { Bot, InlineKeyboard, InputFile } from 'grammy';
import type { Context } from 'grammy';
import { config } from './config.js';
import {
  generateNewPost,
  routeText,
  ModerationError,
  LimitError,
} from './orchestrator.js';
import { reviseText } from './agents/copywriter.js';
import { getSession, setSession } from './session.js';
import type { ImageSource } from './agents/artist.js';
import type { Source } from './agents/researcher.js';

// Ссылка на курс — показывается в /start. Замени на свою (канал/лендинг курса).
const COURSE_LINK = 'https://t.me/DmitriiFokeevEducation';

/** Кнопки выбора источника обложки (перед постом). */
function coverKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('🎨 Сгенерировать', 'img:generate')
    .text('📷 Из стока', 'img:stock')
    .row()
    .text('🚫 Без обложки', 'img:off');
}

/** Кнопки правок (под постом). */
function editKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('✂️ Короче', 'ed:short')
    .text('➕ Пример', 'ed:example')
    .row()
    .text('🎭 Сменить тон', 'ed:tone')
    .text('🔄 Другой вариант', 'ed:variant')
    .row()
    .text('✅ Готово', 'ed:done');
}

const EDIT_INSTRUCTIONS: Record<string, string> = {
  short: 'Сделай пост заметно короче, сохрани суть.',
  example: 'Добавь один конкретный пример по теме.',
  tone: 'Смени тон на более неформальный и живой.',
  variant: 'Перепиши пост по-другому, сохранив смысл.',
};

/** Собирает пост + (опционально) блок источников. */
function renderPost(text: string, sources: Source[]): string {
  if (!config.showSources || !sources.length) return text;
  const links = sources
    .slice(0, 3)
    .map((s, i) => `<a href="${s.uri}">[${i + 1}] ${s.title || 'источник'}</a>`)
    .join('  ');
  return `${text}\n\n🔗 Источники: ${links}`;
}

/** Достаёт тему из текста сообщения с кнопками выбора обложки. */
function extractTopic(text?: string): string | undefined {
  const m = text?.match(/«([\s\S]+?)»/);
  return m?.[1]?.trim();
}

function errorText(err: unknown): string {
  if (err instanceof LimitError) {
    return (
      `✨ Твои ${err.limit} бесплатных поста закончились. Подписка скоро — спасибо, что попробовал!\n` +
      `✨ You’ve used your ${err.limit} free posts. Subscription coming soon — thanks for trying!`
    );
  }
  if (err instanceof ModerationError) {
    return `🚫 ${err.message}\n🚫 This topic can’t be used.`;
  }
  return (
    '😔 Не получилось сгенерировать пост. Попробуй ещё раз или другую тему.\n' +
    '😔 Something went wrong. Please try again or another topic.'
  );
}

/** Отправляет готовый пост (фото+подпись одним сообщением) с кнопками правок. */
async function sendResultPost(ctx: Context, body: string, image?: Buffer): Promise<void> {
  const kb = editKeyboard();
  if (image) {
    const photo = new InputFile(image, 'cover.png');
    if (body.length <= 1024) {
      try {
        await ctx.replyWithPhoto(photo, { caption: body, parse_mode: 'HTML', reply_markup: kb });
        return;
      } catch {
        // невалидный HTML в подписи — ниже отправим фото и текст отдельно
      }
    }
    await ctx.replyWithPhoto(photo).catch(() => {});
  }
  try {
    await ctx.reply(body, {
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
      reply_markup: kb,
    });
  } catch {
    await ctx.reply(body, { reply_markup: kb }).catch(() => {});
  }
}

/**
 * Создаёт экземпляр бота. Один код — и локально (long polling), и на Vercel (webhook).
 */
export function createBot(): Bot {
  const bot = new Bot(config.telegramBotToken);

  bot.command('start', (ctx) =>
    ctx.reply(
      `🇷🇺 📚 <b>Учебный проект из курса Дмитрия Фокеева.</b>\n` +
        'Это настоящий ИИ-бот: по любой теме он пишет готовый пост для Telegram — находит свежие факты, пишет текст в фирменном стиле, подбирает или генерирует обложку и правит пост по кнопкам.\n\n' +
        '<b>Попробуй сам 👇</b>\n' +
        '1️⃣ Пришли <b>тему</b> — выбери обложку, получи пост.\n' +
        '2️⃣ Под постом — <b>кнопки правок</b>: «Короче», «Пример», «Сменить тон», «Другой вариант».\n\n' +
        `Хочешь научиться создавать такого же бота и разобраться, как строить подобных? Присоединяйся на <a href="${COURSE_LINK}">курс Дмитрия Фокеева</a>.\n\n` +
        '➖➖➖\n\n' +
        `🇬🇧 📚 <b>A learning project from Dmitrii Fokeev’s course.</b>\n` +
        'A real AI bot: it turns any topic into a ready-to-post Telegram post — fresh facts, on-brand copy, a cover image, and one-tap edits.\n\n' +
        '<b>Try it 👇</b>\n' +
        '1️⃣ Send a <b>topic</b> — pick a cover, get a post.\n' +
        '2️⃣ Use the <b>edit buttons</b> under the post.\n\n' +
        `Want to build one yourself and learn how? Join <a href="${COURSE_LINK}">Dmitrii Fokeev’s course</a>.`,
      { parse_mode: 'HTML', link_preview_options: { is_disabled: true } },
    ),
  );

  bot.command('help', (ctx) =>
    ctx.reply(
      '🇷🇺 Отправь тему → выбери обложку → получишь пост. Под постом — кнопки правок.\n\n' +
        '🇬🇧 Send a topic → pick a cover → get a post. Edit buttons are under the post.',
    ),
  );

  bot.command('new', (ctx) =>
    ctx.reply(
      '🖼 Пришли <b>тему</b> одним сообщением — и я предложу выбрать обложку.\n' +
        '🖼 Send a <b>topic</b> in one message — I’ll offer a cover to choose.',
      { parse_mode: 'HTML' },
    ),
  );

  // Текстовое сообщение: правка к прошлому посту ИЛИ новая тема (тогда — выбор обложки).
  bot.on('message:text', async (ctx) => {
    const text = ctx.message.text.trim();
    if (text.startsWith('/')) return;
    const userId = ctx.from?.id;
    if (!userId) return;

    await ctx.replyWithChatAction('typing').catch(() => {});
    const route = await routeText(userId, text);

    if (route.kind === 'edit') {
      await sendResultPost(ctx, renderPost(route.result.text, route.result.sources), route.result.image);
      return;
    }

    await ctx.reply(
      `🖼 Тема: «${route.topic}»\n\nОткуда взять обложку? / Choose the cover source:`,
      { reply_markup: coverKeyboard() },
    );
  });

  // Выбор источника обложки → генерируем пост.
  bot.callbackQuery(/^img:(generate|stock|off)$/, async (ctx) => {
    const source = ctx.match[1] as ImageSource;
    await ctx.answerCallbackQuery();
    const topic = extractTopic(ctx.callbackQuery.message?.text);
    if (!topic) {
      await ctx.editMessageText('Не удалось определить тему — пришли её заново.').catch(() => {});
      return;
    }
    const userId = ctx.from.id;

    await ctx
      .editMessageText(
        '🔎 Принял! Ищу факты и пишу пост — обычно 20–40 сек…\n' +
          '🔎 Got it! Working on it — usually 20–40 seconds…',
      )
      .catch(() => {});

    try {
      const result = await generateNewPost(userId, topic, () => {}, source);
      await ctx.deleteMessage().catch(() => {});
      await sendResultPost(ctx, renderPost(result.text, result.sources), result.image);
    } catch (err) {
      const text = errorText(err);
      await ctx.editMessageText(text).catch(() => ctx.reply(text));
      if (!(err instanceof ModerationError) && !(err instanceof LimitError)) {
        console.error('Ошибка генерации:', err);
      }
    }
  });

  // Кнопки правок под постом → переписываем подпись/текст на месте.
  bot.callbackQuery(/^ed:(short|example|tone|variant|done)$/, async (ctx) => {
    const key = ctx.match[1];
    if (key === 'done') {
      await ctx.answerCallbackQuery('Готово ✅');
      await ctx.editMessageReplyMarkup().catch(() => {});
      return;
    }

    await ctx.answerCallbackQuery('Переписываю… / Rewriting…');
    const msg = ctx.callbackQuery.message;
    const previous = (msg?.caption ?? msg?.text ?? '').trim();
    if (!previous) {
      await ctx.reply('Не вижу текст поста для правки.').catch(() => {});
      return;
    }

    try {
      const newText = await reviseText(previous, EDIT_INSTRUCTIONS[key]);

      // best-effort: обновим память сессии, чтобы свободные правки шли от нового текста
      const s = await getSession(ctx.from.id);
      if (s) await setSession(ctx.from.id, { ...s, postText: newText });

      const kb = editKeyboard();
      const isPhoto = Array.isArray(msg?.photo);
      if (isPhoto) {
        const caption = newText.slice(0, 1024);
        try {
          await ctx.editMessageCaption({ caption, parse_mode: 'HTML', reply_markup: kb });
        } catch {
          await ctx.editMessageCaption({ caption, reply_markup: kb }).catch(() => {});
        }
      } else {
        try {
          await ctx.editMessageText(newText, {
            parse_mode: 'HTML',
            link_preview_options: { is_disabled: true },
            reply_markup: kb,
          });
        } catch {
          await ctx.editMessageText(newText, { reply_markup: kb }).catch(() => {});
        }
      }
    } catch (err) {
      console.error('Ошибка правки:', err);
      await ctx.reply('😔 Не получилось переписать. Попробуй ещё раз.').catch(() => {});
    }
  });

  // Гасим «часики» на любых прочих/устаревших кнопках.
  bot.on('callback_query:data', (ctx) => ctx.answerCallbackQuery().catch(() => {}));

  return bot;
}
