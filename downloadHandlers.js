import { InputFile } from 'grammy';
import { config } from './config.js';
import { settingsStore, usersStore, statsStore, downloadLogStore } from './store.js';
import { userEntryById } from './userEntries.js';
import { detectPlatform, probeUrl, downloadByUrl, downloadPhoto, probeDirectFile, cleanupDir, downloadSnapchat } from './downloadService.js';
import { platformDisplayName } from './platforms.js';
import { logger } from './logger.js';
import fs from 'node:fs';
import path from 'node:path';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function platformEnabled(key) {
  const settings = settingsStore.get();
  return settings.platformEnabled[key] !== false;
}

function userQuota(user) {
  const settings = settingsStore.get();
  if (!user.today || user.today.date !== todayKey()) {
    user.today = { date: todayKey(), count: 0 };
  }
  return user.today.count >= settings.dailyLimit;
}

export function registerDownloadHandlers(bot) {
  bot.on('message:text', async (ctx) => {
    const text = ctx.message.text.trim();
    if (text.startsWith('/')) return;

    const awaiting = ctx.session && ctx.session.awaiting;
    if (awaiting && awaiting.type === 'link') {
      ctx.session.awaiting = null;
    }

    if (!/^https?:\/\/\S+/i.test(text)) {
      await ctx.reply('❌ الرسالة ليست رابطاً. أرسل رابطاً يبدأ بـ http أو https، أو اضغط /start للقائمة.');
      return;
    }

    const user = usersStore.get(ctx.from.id);
    if (!user) {
      await ctx.reply('❌ حدث خطأ في حسابك، أعد المحاولة بـ /start');
      return;
    }
    if (userQuota(user)) {
      await ctx.reply('🕒 وصلت الحد اليومي للتحميل (' + settingsStore.get().dailyLimit + ' ملف). حاول غداً.');
      return;
    }

    const platform = detectPlatform(text);
    if (!platformEnabled(platform)) {
      await ctx.reply('🔴 التحميل من ' + platformDisplayName(platform) + ' معطل حالياً من المطور.');
      return;
    }

    // مفتاح تعطيل يوتيوب: عند YOUTUBE_ENABLED=0 يُرد برسالة مهذبة وتكمل باقي المنصات عملها
    if (platform === 'youtube' && !config.youtubeEnabled) {
      await ctx.reply(
        '🚫 التحميل من ▶️ يوتيوب معطل حالياً (يوتيوب يحجب سيرفر البوت).\n' +
        '✅ يمكنك استخدام باقي المنصات: تيك توك 🎵، إنستغرام 📸، فيسبوك 👍، إكس 🐦، سناب شات 👻، بينترست 📌، ساوند كلاود 🔊.\n' +
        '📤 أرسل رابطاً من أي منصة أخرى وسأحمّله فوراً.'
      );
      return;
    }

    const statusMsg = await ctx.reply('⏳ جاري معالجة الرابط من ' + platformDisplayName(platform) + ' ...');
    let filePaths = [];

    try {
      if (platform === 'direct') {
        const info = await probeDirectFile(text);
        if (info.size > 0 && info.size > settingsStore.get().maxFileSizeMB * 1024 * 1024) {
          throw new Error('حجم الملف يتجاوز الحد المسموح (' + settingsStore.get().maxFileSizeMB + 'MB)');
        }
        filePaths = await downloadPhoto(text, 'direct');
      } else {
        await bot.api.editMessageText(ctx.chat.id, statusMsg.message_id, '🔎 جاري تحليل الرابط...').catch(() => {});
        let mode = 'video';
        let quality = 'medium';
        if (awaiting && awaiting.entryId) {
          const entry = userEntryById(awaiting.entryId);
          if (entry && entry.mode) mode = entry.mode;
          if (entry && entry.quality) quality = entry.quality;
        }
        if (platform === 'soundcloud') mode = 'audio';
        if (platform === 'snapchat' && mode !== 'audio') {
          // سناب شات: استخراج مباشر للفيديو الأصلي بدون علامة مائية من صفحة سناب
          try {
            filePaths = await downloadSnapchat(text);
          } catch (snapError) {
            // خطة بديلة: المحاولة عبر yt-dlp إذا فشل الاستخراج المباشر
            logger.warn('فشل استخراج سناب شات المباشر، جرب yt-dlp: ' + snapError.message);
            await probeUrl(text);
            filePaths = await downloadByUrl(text, mode, quality);
          }
        } else {
          await probeUrl(text);
          filePaths = await downloadByUrl(text, mode, quality);
        }
      }

      await bot.api.editMessageText(ctx.chat.id, statusMsg.message_id, '📤 جاري إرسال الملفات (' + filePaths.length + ')...').catch(() => {});

      let sent = 0;
      for (const fp of filePaths.slice(0, 5)) {
        try {
          const sizeMB = fs.statSync(fp).size / 1024 / 1024;
          if (sizeMB > settingsStore.get().maxFileSizeMB + 20) continue;
          if (/\.(mp3|m4a|wav|ogg)$/i.test(fp)) {
            await ctx.replyWithAudio(new InputFile(fp));
          } else if (/\.(jpg|jpeg|png|webp)$/i.test(fp)) {
            await ctx.replyWithPhoto(new InputFile(fp));
          } else {
            try {
              await ctx.replyWithVideo(new InputFile(fp));
            } catch (videoError) {
              // إرسال بديل كملف/مستند إذا فشل الإرسال كفيديو (صيغة غير مدعومة أو حجم كبير)
              logger.warn('فشل الإرسال كفيديو، جرّب كملف: ' + videoError.message);
              await ctx.replyWithDocument(new InputFile(fp));
            }
          }
          sent++;
        } catch (sendError) {
          logger.warn('تعذر إرسال ملف: ' + sendError.message);
        }
      }

      if (sent === 0) throw new Error('تعذر إرسال أي ملف (قد يكون الحجم كبيراً لحدود تليجرام).');

      user.downloads = (user.downloads || 0) + sent;
      user.today = user.today && user.today.date === todayKey() ? user.today : { date: todayKey(), count: 0 };
      user.today.count = (user.today.count || 0) + 1;
      usersStore.set(ctx.from.id, user);
      statsStore.bump('success');
      downloadLogStore.log({ at: new Date().toISOString(), userId: ctx.from.id, platform, status: 'success' });
      await bot.api.editMessageText(ctx.chat.id, statusMsg.message_id, '✅ تم التحميل وإرسال ' + sent + ' ملف بنجاح!').catch(() => {});
    } catch (error) {
      user.failed = (user.failed || 0) + 1;
      usersStore.set(ctx.from.id, user);
      statsStore.bump('failed');
      downloadLogStore.log({ at: new Date().toISOString(), userId: ctx.from.id, platform, status: 'failed: ' + error.message.slice(0, 100) });
      logger.error('فشل التحميل: ' + error.message);
      await bot.api.editMessageText(ctx.chat.id, statusMsg.message_id, '❌ فشل التحميل: ' + error.message).catch(() => {});
    } finally {
      if (filePaths.length > 0) {
        for (const fp of filePaths) {
          try {
            cleanupDir(path.dirname(fp));
          } catch (e) {
            // تجاهل
          }
        }
      }
    }
  });
}
