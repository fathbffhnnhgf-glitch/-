import { InlineKeyboard } from 'grammy';
import { settingsStore } from './store.js';
import { logger } from './logger.js';

// التحقق من الاشتراك الإجباري: يعيد true إذا كان المستخدم مشتركاً في كل القنوات
export async function checkForceSub(bot, userId) {
  const settings = settingsStore.get();
  if (!settings.forceSubEnabled) return { ok: true };
  const channels = settings.forceSubChannels || [];
  for (const channel of channels) {
    try {
      const member = await bot.api.getChatMember(channel.id, userId);
      const status = member.status || '';
      if (!['creator', 'administrator', 'member', 'restricted'].includes(status)) {
        return { ok: false, channel };
      }
    } catch (error) {
      logger.warn('تعذر فحص اشتراك القناة ' + channel.id + ': ' + error.message);
    }
  }
  return { ok: true };
}

export function forceSubMessage(channels) {
  let text = '🔒 <b>الاشتراك الإجباري مفعّل!</b>\n\n';
  text += 'يجب عليك الاشتراك في القنوات التالية أولاً لاستخدام البوت:\n\n';
  for (const channel of channels) {
    text += channel.username ? '📢 @' + channel.username + '\n' : '📢 ' + (channel.title || channel.id) + '\n';
  }
  text += '\n✅ بعد الاشتراك اضغط /start مرة أخرى.';
  return text;
}

export function forceSubKeyboard(channels) {
  const keyboard = new InlineKeyboard();
  for (const channel of channels) {
    if (channel.username) {
      keyboard.url('📢 ' + (channel.title || channel.username), 'https://t.me/' + channel.username).row();
    }
  }
  return keyboard;
}
