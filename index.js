import { runAutoInstall, toolPaths } from './autoInstall.js';
import { config } from './config.js';
import { logger } from './logger.js';

async function main() {
  logger.info('=====================================================');
  logger.info('بدء تشغيل بوت التحميل الشامل - Universal Downloader Bot');
  logger.info('=====================================================');

  try {
    const report = await runAutoInstall();
    logger.info('تقرير التثبيت التلقائي: ' + JSON.stringify(report));
    logger.info('مسار yt-dlp المستخدم: ' + (toolPaths.ytdlp || 'غير متوفر'));
    logger.info('مسار ffmpeg المستخدم: ' + (toolPaths.ffmpeg || 'غير متوفر'));
  } catch (error) {
    logger.error('تعذر إكمال التثبيت التلقائي بالكامل، سيتم المتابعة: ' + error.message);
  }

  const botModule = await import('./bot.js');
  const bot = botModule.createBot();

  if (config.dryRun) {
    const { USER_ENTRIES } = await import('./userEntries.js');
    const { ADMIN_SECTIONS } = await import('./adminSections.js');
    let adminTotal = 0;
    for (const section of ADMIN_SECTIONS) adminTotal += section.actions.length;
    logger.info('وضع الفحص (DRY RUN): تم تحميل كل الوحدات بنجاح دون الاتصال بتليجرام.');
    logger.info('عدد أزرار المستخدم: ' + USER_ENTRIES.length);
    logger.info('عدد أزرار المطور: ' + adminTotal);
    logger.info('الفحص اكتمل بنجاح. شغّل البوت بدون BOT_DRY_RUN للتشغيل الفعلي.');
    process.exit(0);
  }

  process.on('SIGINT', () => {
    logger.info('تم استلام إشارة إيقاف، جاري إيقاف البوت...');
    bot.stop();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    logger.info('تم استلام إشارة إنهاء، جاري إيقاف البوت...');
    bot.stop();
    process.exit(0);
  });

  logger.info('البوت يعمل الآن...');
  try {
    await bot.api.deleteWebhook({ drop_pending_updates: false });
    logger.info('تم تنظيف الويبهوك، جاري بدء الاستقبال (polling)...');
  } catch (error) {
    logger.warn('تعذر تنظيف الويبهوك (قد يكون طبيعياً): ' + error.message);
  }
  bot.start({
    onStart(me) {
      logger.info('تم تسجيل الدخول بنجاح باسم: @' + me.username);
    },
  });
}

main().catch((error) => {
  logger.error('خطأ قاتل أثناء التشغيل: ' + ((error && error.stack) || error));
  process.exit(1);
});
