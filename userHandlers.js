import { InlineKeyboard } from 'grammy';
import { config } from './config.js';
import { USER_ENTRIES, userEntryById } from './userEntries.js';
import { buildUserMenu, buildEntryMenu, buildPlatformPickKeyboard } from './keyboards.js';
import { settingsStore, usersStore } from './store.js';
import { PLATFORMS, platformDisplayName } from './platforms.js';
import { checkForceSub, forceSubMessage } from './forceSub.js';
import { logger } from './logger.js';

export async function sendStartMenu(ctx, isEdit = false) {
  const settings = settingsStore.get();
  const text = settingsStore.getStartText();
  const keyboard = buildUserMenu(0);
  if (isEdit && ctx.callbackQuery) {
    await ctx.editMessageText(text, { parse_mode: 'HTML', reply_markup: keyboard }).catch(() => ctx.reply(text, { parse_mode: 'HTML', reply_markup: keyboard }));
  } else {
    await ctx.reply(text, { parse_mode: 'HTML', reply_markup: keyboard });
  }
}

export function registerUserHandlers(bot) {
  bot.command('start', async (ctx) => {
    const sub = await checkForceSub(bot, ctx.from.id);
    if (!sub.ok) {
      const allChannels = settingsStore.get().forceSubChannels || [];
      await ctx.reply(forceSubMessage(allChannels), { parse_mode: 'HTML' });
      return;
    }
    await sendStartMenu(ctx);
  });

  bot.command('menu', async (ctx) => sendStartMenu(ctx));
  bot.command('help', async (ctx) => ctx.reply(helpText(), { parse_mode: 'HTML' }));
  bot.command('id', async (ctx) =>
    ctx.reply('🆔 معرفك: <code>' + ctx.from.id + '</code>', { parse_mode: 'HTML' })
  );

  // تنقل صفحات قائمة المستخدم
  bot.callbackQuery(/^upage:(\d+)$/, async (ctx) => {
    const page = Number(ctx.match[1]);
    await ctx.editMessageReplyMarkup({ reply_markup: buildUserMenu(page) }).catch(() => {});
    await ctx.answerCallbackQuery();
  });

  // فتح قائمة زر
  bot.callbackQuery(/^u:(.+)$/, async (ctx) => {
    const id = ctx.match[1];
    if (id === 'back_main') {
      await sendStartMenu(ctx, true);
      await ctx.answerCallbackQuery();
      return;
    }
    const entry = userEntryById(id);
    if (!entry) {
      await ctx.answerCallbackQuery({ text: 'زر غير معروف' });
      return;
    }
    let text = '<b>' + entry.icon + ' ' + entry.title + '</b>\n\n';
    if (entry.kind === 'platform') {
      text += 'اختر ما تريد تحميله من ' + platformDisplayName(entry.platform) + ' ثم أرسل الرابط هنا مباشرة في المحادثة.';
    } else {
      text += specialToolText(entry.tool, ctx);
    }
    await ctx.editMessageText(text, { parse_mode: 'HTML', reply_markup: buildEntryMenu(entry, 0) }).catch(() => {});
    await ctx.answerCallbackQuery();
  });

  // أزرار القائمة الفرعية: إرسال رابط
  bot.callbackQuery(/^usend:(.+)$/, async (ctx) => {
    const entry = userEntryById(ctx.match[1]);
    ctx.session.awaiting = { type: 'link', entryId: entry ? entry.id : null };
    await ctx.reply('📨 أرسل الآن رابط ' + (entry ? platformDisplayName(entry.platform) : 'الملف') + ' وسأبدأ التحميل فوراً.');
    await ctx.answerCallbackQuery();
  });

  // أزرار اختيار وضع التحميل
  bot.callbackQuery(/^umode:(.+):(video|audio|image)$/, async (ctx) => {
    const parts = ctx.match;
    const entry = userEntryById(parts[1]);
    const mode = parts[2];
    if (entry) {
      entry.mode = mode;
      ctx.session.awaiting = { type: 'link', entryId: entry.id };
    }
    await ctx.reply('✅ تم ضبط الوضع على "' + mode + '". أرسل الرابط الآن.');
    await ctx.answerCallbackQuery();
  });

  // أزرار اختيار الجودة
  bot.callbackQuery(/^uq:(.+):(high|medium|low)$/, async (ctx) => {
    const parts = ctx.match;
    const entry = userEntryById(parts[1]);
    const quality = parts[2];
    if (entry) {
      entry.quality = quality;
      ctx.session.awaiting = { type: 'link', entryId: entry.id };
    }
    await ctx.reply('✅ تم ضبط الجودة على "' + quality + '". أرسل الرابط الآن.');
    await ctx.answerCallbackQuery();
  });

  bot.callbackQuery(/^uhelp:(\w+)$/, async (ctx) => {
    await ctx.reply(platformHelpText(ctx.match[1]), { parse_mode: 'HTML' });
    await ctx.answerCallbackQuery();
  });

  bot.callbackQuery(/^pinfo:(\w+)$/, async (ctx) => {
    await ctx.reply(platformHelpText(ctx.match[1]), { parse_mode: 'HTML' });
    await ctx.answerCallbackQuery();
  });

  bot.callbackQuery(/^usupported$/, async (ctx) => {
    let text = '<b>🌐 المنصات المدعومة:</b>\n\n';
    for (const p of PLATFORMS) text += p.icon + ' <b>' + p.name + '</b>\n';
    await ctx.reply(text, { parse_mode: 'HTML', reply_markup: buildPlatformPickKeyboard() });
    await ctx.answerCallbackQuery();
  });

  bot.callbackQuery('noop', (ctx) => ctx.answerCallbackQuery());
}

function specialToolText(tool, ctx) {
  switch (tool) {
    case 'auto':
      return '🤖 أرسل أي رابط وأنا سأكتشف المنصة تلقائياً وأحمّل أفضل جودة.';
    case 'quality':
      return '⚙️ اختر الجودة من أزرار الفيديو (💎 عالية / ⚙️ متوسطة / 🪶 خفيفة).';
    case 'mystats': {
      const user = usersStore.get(ctx.from.id) || { downloads: 0, failed: 0 };
      return '📊 تحميلاتك الناجحة: ' + (user.downloads || 0) + '\n❌ المحاولات الفاشلة: ' + (user.failed || 0);
    }
    case 'limit': {
      const settings = settingsStore.get();
      return '🕒 الحد اليومي للتحميل: ' + settings.dailyLimit + ' ملف لكل مستخدم.';
    }
    case 'supported':
      return '🌐 افتح قائمة المنصات المدعومة من الزر بالأسفل.';
    case 'howto':
      return '📘 1) اضغط زر المنصة. 2) أرسل الرابط. 3) اختر الجودة/الصيغة. 4) استلم الملف مباشرة.';
    case 'faq':
      return '💬 س: الملف كبير؟ قلل الجودة. س: الرابط خاص؟ البوت لا يدعم المحتوى الخاص. س: بطء؟ أعد المحاولة بعد قليل.';
    case 'about':
      return 'ℹ️ بوت تليجرام للتحميل من جميع المنصات، مبني بـ Node.js و grammY مع yt-dlp و ffmpeg.';
    case 'contact':
      return '📮 للتواصل مع المطور أرسل رسالتك هنا وسيتم تحويلها.';
    case 'tips':
      return '💡 استخدم الجودة الخفيفة للسرعة، والصوت MP3 للموسيقى فقط لتوفير البيانات.';
    case 'sendlink':
      return '🚀 أرسل الرابط الآن مباشرة في هذه المحادثة وسأبدأ فوراً.';
    case 'home':
      return '';
    case 'refresh':
      return '🔄 تم تحديث القائمة.';
    case 'share':
      return '📤 شارك رابط البوت: t.me/' + (ctx.me ? ctx.me.username : 'bot');
    case 'lang':
      return '🌍 البوت يدعم العربية والإنجليزية تلقائياً حسب رسائلك.';
    case 'privacy':
      return '🔒 نحفظ فقط: معرفك وعدد تحميلاتك. لا نحفظ محتوى الملفات.';
    case 'status': {
      const ok = statsStoreSafe();
      return '🟢 البوت يعمل الآن. التحميلات الناجحة: ' + ok.successful + ' | الفاشلة: ' + ok.failed;
    }
    case 'probe':
      return '📡 أرسل رابطاً مباشراً وسأفحص نوع الملف وحجمه.';
    default:
      return 'اختر أحد الخيارات بالأسفل.';
  }
}

function statsStoreSafe() {
  try {
    const { statsStore } = require0();
    return statsStore.get();
  } catch (error) {
    return { successful: 0, failed: 0 };
  }
}

function require0() {
  // استيراد مُأجّل لتفادي التبعية الدائرية
  return { statsStore: lazyStats };
}

import { statsStore as lazyStats } from './store.js';

function helpText() {
  return (
    '<b>📖 دليل البوت السريع</b>\n\n' +
    '/start - القائمة الرئيسية\n' +
    '/menu - إعادة فتح القائمة\n' +
    '/help - هذه الرسالة\n' +
    '/id - معرفك الرقمي\n\n' +
    'أو أرسل أي رابط مباشرة وسأحمّله تلقائياً.'
  );
}

function platformHelpText(key) {
  const lines = {
    youtube: '▶️ يوتيوب: الصق رابط الفيديو أو قائمة التشغيل. اختر فيديو أو MP3 والجودة.',
    tiktok: '🎵 تيك توك: الصق رابط الفيديو، سيُحمل بدون علامة مائية، أو استخرج الصوت.',
    instagram: '📸 إنستغرام: روابط الريلز والمنشورات العامة فقط (الستوري يحتاج حساب عام).',
    facebook: '👍 فيسبوك: روابط الفيديوهات العامة (fb.watch مدعوم).',
    twitter: '🐦 إكس/تويتر: روابط التغريدات التي تحتوي فيديو أو صور.',
    snapchat: '👻 سناب شات: روابط المقاطع العامة و Spotlight.',
    pinterest: '📌 بينترست: روابط الصور والفيديو العامة (pin.it مدعوم).',
    soundcloud: '🔊 ساوند كلاود: روابط الأغاني تُحول إلى MP3 عالي الجودة.',
    telegram: '📨 تليجرام: روابط المنشورات العامة (t.me) للوسائط.',
    direct: '🔗 روابط مباشرة: أي رابط ملف مباشر (mp4, mp3, jpg, zip...) يُحمّل ويرسل لك.',
  };
  return lines[key] || '❓ لا يوجد شرح لهذه المنصة بعد.';
}
