import { Bot, session } from 'grammy';
import { config } from './config.js';
import { logger } from './logger.js';
import { usersStore, settingsStore, channelsStore, statsStore, errorsStore } from './store.js';
import { registerUserHandlers } from './userHandlers.js';
import { registerAdminHandlers } from './adminHandlers.js';
import { registerDownloadHandlers } from './downloadHandlers.js';

export function createBot() {
  const bot = new Bot(config.botToken, { handlerTimeout: 600000 });

  bot.use(
    session({
      initial: () => ({ awaiting: null, ctxData: {} }),
    })
  );

  bot.use(async (ctx, next) => {
    try {
      const from = ctx.from;
      if (from) {
        usersStore.ensure(from.id, { username: from.username || '', firstName: from.first_name || '' });
        const user = usersStore.get(from.id);
        user.lastActive = new Date().toISOString();
        user.username = from.username || user.username || '';
        usersStore.set(from.id, user);
        if (user.blocked) return;
        const settings = settingsStore.get();
        if (settings.maintenance && !isOwner(from.id)) {
          await ctx.reply('🚧 البوت في وضع الصيانة حالياً، يرجى المحاولة لاحقاً.');
          return;
        }
      }
      await next();
    } catch (error) {
      logger.error('خطأ في الوسيط العام: ' + error.message);
      errorsStore.log('middleware: ' + error.message);
    }
  });

  registerUserHandlers(bot);
  registerAdminHandlers(bot);
  registerDownloadHandlers(bot);

  bot.catch((error) => {
    logger.error('خطأ غير معالج في البوت: ' + ((error && error.error && error.error.message) || error));
    errorsStore.log('bot.catch: ' + ((error && error.error && error.error.message) || String(error)));
  });

  return bot;
}

function isOwner(id) {
  return config.ownerIds.includes(Number(id));
}
