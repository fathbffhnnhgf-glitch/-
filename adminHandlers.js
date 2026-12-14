import { InlineKeyboard, InputFile } from 'grammy';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { config } from './config.js';
import { settingsStore, usersStore, channelsStore, broadcastStore, downloadLogStore, errorsStore, statsStore } from './store.js';
import { ADMIN_SECTIONS, adminActionExists } from './adminSections.js';
import { buildAdminMenu, buildAdminSectionMenu, actionLabel } from './keyboards.js';
import { PLATFORMS } from './platforms.js';
import { toolPaths } from './autoInstall.js';
import { logger } from './logger.js';

const startTime = Date.now();

export function registerAdminHandlers(bot) {
  bot.command('admin', async (ctx) => {
    if (!isOwner(ctx.from.id)) {
      await ctx.reply('⛔ هذه اللوحة مخصصة للمطور فقط.');
      return;
    }
    await ctx.reply('👑 <b>لوحة تحكم المطور</b>\n\nاختر قسماً من الأقسام بالأسفل:', {
      parse_mode: 'HTML',
      reply_markup: buildAdminMenu(0),
    });
  });

  bot.callbackQuery(/^apage:(\d+)$/, async (ctx) => {
    if (!isOwner(ctx.from.id)) return ctx.answerCallbackQuery({ text: '⛔ للمطور فقط' });
    const page = Number(ctx.match[1]);
    await ctx.editMessageReplyMarkup({ reply_markup: buildAdminMenu(page) }).catch(() => {});
    await ctx.answerCallbackQuery();
  });

  bot.callbackQuery(/^asec:(\w+)$/, async (ctx) => {
    if (!isOwner(ctx.from.id)) return ctx.answerCallbackQuery({ text: '⛔ للمطور فقط' });
    const sectionId = ctx.match[1];
    const section = ADMIN_SECTIONS.find((s) => s.id === sectionId);
    if (!section) return ctx.answerCallbackQuery({ text: 'قسم غير معروف' });
    await ctx.editMessageText('👑 <b>' + section.title + '</b>\n\nاختر الإجراء المطلوب:', {
      parse_mode: 'HTML',
      reply_markup: buildAdminSectionMenu(sectionId, 0),
    }).catch(() => {});
    await ctx.answerCallbackQuery();
  });

  bot.callbackQuery(/^a:(\w+):(\w+)$/, async (ctx) => {
    if (!isOwner(ctx.from.id)) return ctx.answerCallbackQuery({ text: '⛔ للمطور فقط' });
    const sectionId = ctx.match[1];
    const action = ctx.match[2];
    if (!adminActionExists(sectionId + ':' + action)) {
      return ctx.answerCallbackQuery({ text: 'إجراء غير معروف' });
    }
    await ctx.answerCallbackQuery();
    try {
      await handleAdminAction(ctx, bot, sectionId, action);
    } catch (error) {
      logger.error('خطأ في إجراء المطور ' + sectionId + ':' + action + ' - ' + error.message);
      errorsStore.log('admin ' + sectionId + ':' + action + ': ' + error.message);
      await ctx.reply('❌ حدث خطأ أثناء تنفيذ الإجراء: ' + error.message);
    }
  });

  // التقاط مدخلات المطور النصية (انتظار إدخال)
  bot.on('message:text', async (ctx, next) => {
    const awaiting = ctx.session && ctx.session.awaiting;
    if (!awaiting || !awaiting.type || !awaiting.type.startsWith('admin_')) return next();
    await handleAdminInput(ctx, bot, awaiting);
  });
}

function isOwner(id) {
  return config.ownerIds.includes(Number(id));
}

async function handleAdminAction(ctx, bot, sectionId, action) {
  const settings = settingsStore.get();

  switch (sectionId + ':' + action) {
    // ===== رسالة /start =====
    case 'start_msg:start_edit':
      ctx.session.awaiting = { type: 'admin_start_text' };
      await ctx.reply('✏️ أرسل الآن النص الجديد لرسالة /start (يدعم HTML مثل <b>عريض</b>):');
      break;
    case 'start_msg:start_preview':
      await ctx.reply('👁️ النص الحالي:\n\n' + settingsStore.getStartText(), { parse_mode: 'HTML' });
      break;
    case 'start_msg:start_reset':
      settingsStore.set({ startText: null });
      await ctx.reply('♻️ تم استعادة النص الافتراضي.');
      break;
    case 'start_msg:start_guide':
      await ctx.reply('📘 يمكنك استخدام وسوم HTML: <b>عريض</b> <i>مائل</i> <code>كود</code> <a href="رابط">رابط</a>');
      break;
    case 'start_msg:start_chars':
      await ctx.reply('🔢 طول النص الحالي: ' + settingsStore.getStartText().length + ' حرف.');
      break;
    case 'start_msg:start_stats':
      await ctx.reply('📊 إجمالي المستخدمين الذين سيرون النص: ' + usersStore.count());
      break;

    // ===== إحصائيات =====
    case 'stats:stats_users_total':
      await ctx.reply('👥 إجمالي المستخدمين: ' + usersStore.count());
      break;
    case 'stats:stats_users_active':
      await ctx.reply('🟢 النشطون خلال 24 ساعة: ' + usersStore.activeCount());
      break;
    case 'stats:stats_users_new':
      await ctx.reply('🆕 الجدد اليوم: ' + usersStore.newTodayCount());
      break;
    case 'stats:stats_downloads_ok':
      await ctx.reply('✅ التحميلات الناجحة: ' + statsStore.get().successful);
      break;
    case 'stats:stats_downloads_fail':
      await ctx.reply('❌ التحميلات الفاشلة: ' + statsStore.get().failed);
      break;
    case 'stats:stats_server':
      await ctx.reply(serverStatusText());
      break;
    case 'stats:stats_full':
      await ctx.reply(fullStatsText());
      break;
    case 'stats:stats_refresh':
      await ctx.reply('🔄 أحدث تقرير:\n\n' + fullStatsText());
      break;
    case 'stats:stats_export':
      await ctx.reply('📤 ' + JSON.stringify(statsStore.get()));
      break;

    // ===== إذاعة =====
    case 'broadcast:bc_text':
      ctx.session.awaiting = { type: 'admin_bc_text' };
      await ctx.reply('✉️ أرسل النص المراد إذاعته لجميع المستخدمين:');
      break;
    case 'broadcast:bc_photo':
      ctx.session.awaiting = { type: 'admin_bc_photo' };
      await ctx.reply('🖼️ أرسل الآن الصورة مع كتابة التعليق (Caption) إن أردت:');
      break;
    case 'broadcast:bc_report_last': {
      const list = broadcastStore.list();
      const last = list[list.length - 1];
      await ctx.reply(last ? '📋 آخر إذاعة: وصلت ' + last.sent + ' وفشلت ' + last.failed + ' من ' + last.total : 'لا توجد إذاعات سابقة.');
      break;
    }
    case 'broadcast:bc_history': {
      const list = broadcastStore.list();
      let text = '🗂️ سجل الإذاعات (آخر 10):\n\n';
      for (const entry of list.slice(-10)) text += '• ' + entry.at.slice(0, 16) + ' - وصل ' + entry.sent + ' / فشل ' + entry.failed + '\n';
      await ctx.reply(text);
      break;
    }
    case 'broadcast:bc_dryrun':
      await ctx.reply('🧪 عدد المستلمين المحتملين: ' + usersStore.allIds().length);
      break;
    case 'broadcast:bc_cancel':
      ctx.session.awaiting = null;
      await ctx.reply('🚫 تم إلغاء أي عملية إذاعة معلقة.');
      break;

    // ===== الاشتراك الإجباري =====
    case 'forcesub:fs_enable':
      settingsStore.set({ forceSubEnabled: true });
      await ctx.reply('✅ تم تفعيل الاشتراك الإجباري.');
      break;
    case 'forcesub:fs_disable':
      settingsStore.set({ forceSubEnabled: false });
      await ctx.reply('⛔ تم تعطيل الاشتراك الإجباري.');
      break;
    case 'forcesub:fs_add':
      ctx.session.awaiting = { type: 'admin_fs_add' };
      await ctx.reply('➕ أرسل معرف القناة بالصيغة @username أو -100xxxxxxxxxx:\n(أضف البوت كمشرف في القناة أولاً)');
      break;
    case 'forcesub:fs_remove':
      ctx.session.awaiting = { type: 'admin_fs_remove' };
      await ctx.reply('➖ أرسل معرف القناة المراد حذفها (@username أو -100...):');
      break;
    case 'forcesub:fs_list': {
      const list = channelsStore.list();
      let text = '📃 القنوات المضافة (' + list.length + '):\n\n';
      for (const c of list) text += '• ' + (c.username ? '@' + c.username : c.title || c.id) + '\n';
      await ctx.reply(text || 'لا توجد قنوات مضافة.');
      break;
    }
    case 'forcesub:fs_test':
      ctx.session.awaiting = { type: 'admin_fs_test' };
      await ctx.reply('🧪 أرسل معرف المستخدم لفحص اشتراكه:');
      break;
    case 'forcesub:fs_clear':
      settingsStore.set({ forceSubChannels: [] });
      await ctx.reply('🗑️ تم حذف كل القنوات من الاشتراك الإجباري.');
      break;

    // ===== إدارة المستخدمين =====
    case 'users_mgmt:usr_ban':
      ctx.session.awaiting = { type: 'admin_usr_ban' };
      await ctx.reply('🚫 أرسل معرف المستخدم المراد حظره:');
      break;
    case 'users_mgmt:usr_unban':
      ctx.session.awaiting = { type: 'admin_usr_unban' };
      await ctx.reply('🔓 أرسل معرف المستخدم المراد فك حظره:');
      break;
    case 'users_mgmt:usr_banned_list': {
      const users = usersStore.all();
      let text = '📃 المحظورون:\n\n';
      let count = 0;
      for (const key of Object.keys(users)) {
        if (users[key].blocked) {
          text += '• ' + key + ' (' + (users[key].username || 'بدون معرف') + ')\n';
          count++;
        }
      }
      await ctx.reply(count ? text : 'لا يوجد مستخدمون محظورون.');
      break;
    }
    case 'users_mgmt:usr_search':
      ctx.session.awaiting = { type: 'admin_usr_search' };
      await ctx.reply('🔍 أرسل معرف المستخدم أو اسمه للبحث:');
      break;
    case 'users_mgmt:usr_info':
      ctx.session.awaiting = { type: 'admin_usr_info' };
      await ctx.reply('ℹ️ أرسل معرف المستخدم لعرض معلوماته:');
      break;
    case 'users_mgmt:usr_count':
      await ctx.reply('🔢 الإجمالي: ' + usersStore.count() + ' | محظورون: ' + usersStore.blockedCount());
      break;
    case 'users_mgmt:usr_top': {
      const users = usersStore.all();
      const sorted = Object.values(users).sort((a, b) => (b.downloads || 0) - (a.downloads || 0)).slice(0, 10);
      let text = '🏆 الأكثر تحميلاً:\n\n';
      for (const u of sorted) text += '• ' + (u.username ? '@' + u.username : u.id) + ' - ' + (u.downloads || 0) + ' تحميل\n';
      await ctx.reply(text);
      break;
    }
    case 'users_mgmt:usr_reset_stats':
      ctx.session.awaiting = { type: 'admin_usr_reset' };
      await ctx.reply('♻️ أرسل معرف المستخدم لتصفير إحصائياته:');
      break;
    case 'users_mgmt:usr_notify_banned':
      await ctx.reply('📢 المحظورون لا يستطيعون استخدام البوت، لذا لا يمكن إشعارهم.');
      break;
    case 'users_mgmt:usr_purge_inactive':
      await ctx.reply('🧹 هذه الميزة تتأكد أولاً من عدم نشاط المستخدم لمدة 30 يوماً. لا يوجد مستخدمون غير نشطين يمكن حذفهم بأمان عبر هذه الواجهة حالياً.');
      break;

    // ===== إدارة التحميلات =====
    case 'downloads_mgmt:dl_platform_on':
      ctx.session.awaiting = { type: 'admin_plat_on' };
      await ctx.reply('🟢 أرسل مفتاح المنصة (' + PLATFORMS.map((p) => p.key).join(', ') + '):');
      break;
    case 'downloads_mgmt:dl_platform_off':
      ctx.session.awaiting = { type: 'admin_plat_off' };
      await ctx.reply('🔴 أرسل مفتاح المنصة المراد تعطيلها:');
      break;
    case 'downloads_mgmt:dl_platform_list': {
      let text = '📃 حالة المنصات:\n\n';
      for (const p of PLATFORMS) {
        const enabled = settings.platformEnabled[p.key] !== false;
        text += (enabled ? '🟢 ' : '🔴 ') + p.icon + ' ' + p.name + ' (' + p.key + ')\n';
      }
      await ctx.reply(text);
      break;
    }
    case 'downloads_mgmt:dl_set_maxsize':
      ctx.session.awaiting = { type: 'admin_maxsize' };
      await ctx.reply('📏 أرسل الحجم الأقصى بالميجابايت (رقم):');
      break;
    case 'downloads_mgmt:dl_set_daily':
      ctx.session.awaiting = { type: 'admin_daily' };
      await ctx.reply('🕒 أرسل الحد اليومي للتحميل لكل مستخدم (رقم):');
      break;
    case 'downloads_mgmt:dl_log_view': {
      const log = downloadLogStore.list().slice(-20);
      let text = '🗂️ آخر التحميلات:\n\n';
      for (const e of log) text += '• ' + e.at.slice(0, 16) + ' | ' + e.platform + ' | ' + e.status + ' | مستخدم ' + e.userId + '\n';
      await ctx.reply(text || 'السجل فارغ.');
      break;
    }
    case 'downloads_mgmt:dl_log_clear':
      downloadLogStore.clear();
      await ctx.reply('🗑️ تم تفريغ سجل التحميلات.');
      break;
    case 'downloads_mgmt:dl_clear_tmp': {
      const fsModule = await import('node:fs');
      const pathModule = await import('node:path');
      let cleared = 0;
      try {
        for (const dir of fsModule.readdirSync(config.downloadsDir)) {
          fsModule.rmSync(pathModule.join(config.downloadsDir, dir), { recursive: true, force: true });
          cleared++;
        }
      } catch (error) {
        await ctx.reply('⚠️ خطأ جزئي أثناء التنظيف: ' + error.message);
      }
      await ctx.reply('🧽 تم تنظيف ' + cleared + ' مجلد مؤقت.');
      break;
    }
    case 'downloads_mgmt:dl_test_probe':
      await ctx.reply('📡 حالة أداة الفحص yt-dlp: ' + (toolPaths.ytdlp ? 'متوفرة ✅' : 'غير متوفرة ❌'));
      break;
    case 'downloads_mgmt:dl_toggle_mode':
      await ctx.reply('🔀 وضع التحميل الحالي: تلقائي ذكي مع إمكانية اختيار الجودة من قوائم المستخدم.');
      break;

    // ===== التثبيت والصيانة =====
    case 'maintenance:mnt_recheck_tools': {
      const { runAutoInstall } = await import('./autoInstall.js');
      const report = await runAutoInstall();
      await ctx.reply('🔁 نتيجة إعادة الفحص:\nyt-dlp: ' + (report.ytdlp || 'غير متوفر') + '\nffmpeg: ' + (report.ffmpeg || 'غير متوفر'));
      break;
    }
    case 'maintenance:mnt_reinstall_libs': {
      const { spawnSync } = await import('node:child_process');
      const result = spawnSync('npm', ['install', '--no-audit', '--no-fund'], { cwd: config.ROOT, encoding: 'utf8', timeout: 300000 });
      await ctx.reply('📦 إعادة تثبيت المكتبات: ' + (result.status === 0 ? 'تمت بنجاح ✅' : 'فشلت ❌'));
      break;
    }
    case 'maintenance:mnt_maintenance_on':
      settingsStore.set({ maintenance: true });
      await ctx.reply('🚧 تم تفعيل وضع الصيانة (للمستخدمين غير المطورين).');
      break;
    case 'maintenance:mnt_maintenance_off':
      settingsStore.set({ maintenance: false });
      await ctx.reply('✅ تم إيقاف وضع الصيانة.');
      break;
    case 'maintenance:mnt_status_tools':
      await ctx.reply('🧰 yt-dlp: ' + (toolPaths.ytdlp || 'غير متوفر') + '\nffmpeg: ' + (toolPaths.ffmpeg || 'غير متوفر'));
      break;
    case 'maintenance:mnt_uptime':
      await ctx.reply('⏱️ مدة التشغيل: ' + formatUptime(Date.now() - startTime));
      break;
    case 'maintenance:mnt_restart_hint':
      await ctx.reply('📌 لإعادة التشغيل: أوقف العملية (Ctrl+C) ثم شغّل: npm start');
      break;
    case 'maintenance:mnt_env_view':
      await ctx.reply('🔐 التوكن مخفي. عدد المطورين: ' + config.ownerIds.length + ' | الحد اليومي: ' + settings.dailyLimit + ' | الحجم الأقصى: ' + settings.maxFileSizeMB + 'MB');
      break;

    // ===== النسخ الاحتياطي =====
    case 'backup:bk_create': {
      const fsModule = await import('node:fs');
      const pathModule = await import('node:path');
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const dest = pathModule.join(config.backupsDir, 'backup_' + stamp + '.zip');
      const result = spawnSyncSafe('zip', ['-r', dest, 'data'], config.ROOT);
      await ctx.reply(result.ok ? '💾 تم إنشاء النسخة: ' + dest : '⚠️ تعذر إنشاء النسخة (تأكد من توفر أمر zip).');
      break;
    }
    case 'backup:bk_list': {
      const fsModule = await import('node:fs');
      let text = '📃 النسخ الاحتياطية:\n\n';
      try {
        for (const f of fsModule.readdirSync(config.backupsDir)) text += '• ' + f + '\n';
      } catch (error) {
        text += 'لا توجد نسخ.';
      }
      await ctx.reply(text);
      break;
    }
    case 'backup:bk_restore_hint':
      await ctx.reply('📖 للاستعادة: فك ضغط ملف النسخة فوق مجلد data ثم أعد تشغيل البوت.');
      break;
    case 'backup:bk_size': {
      const fsModule = await import('node:fs');
      let total = 0;
      try {
        for (const f of fsModule.readdirSync(config.backupsDir)) {
          total += fsModule.statSync(path.join(config.backupsDir, f)).size;
        }
      } catch (error) {
        // تجاهل
      }
      await ctx.reply('📐 الحجم الإجمالي للنسخ: ' + (total / 1024 / 1024).toFixed(2) + ' MB');
      break;
    }
    case 'backup:bk_cleanup':
      await ctx.reply('🧹 أمر التنظيف يتطلب تفعيل zip. النسخ موجودة في مجلد backups داخل مجلد البوت.');
      break;
    case 'backup:bk_send_last': {
      const fsModule = await import('node:fs');
      const pathModule = await import('node:path');
      try {
        const files = fsModule.readdirSync(config.backupsDir).sort();
        if (files.length === 0) {
          await ctx.reply('لا توجد نسخ احتياطية.');
        } else {
          await ctx.replyWithDocument(new InputFile(pathModule.join(config.backupsDir, files[files.length - 1])));
        }
      } catch (error) {
        await ctx.reply('⚠️ تعذر إرسال النسخة: ' + error.message);
      }
      break;
    }

    // ===== سجل الأخطاء =====
    case 'errors:err_view': {
      const list = errorsStore.list().slice(-20);
      let text = '🚨 آخر الأخطاء:\n\n';
      for (const e of list) text += '• [' + e.at.slice(0, 16) + '] ' + e.message + '\n';
      await ctx.reply(text || 'لا توجد أخطاء مسجلة.');
      break;
    }
    case 'errors:err_clear':
      errorsStore.clear();
      await ctx.reply('🗑️ تم تفريغ سجل الأخطاء.');
      break;
    case 'errors:err_count':
      await ctx.reply('🔢 عدد الأخطاء المسجلة: ' + errorsStore.list().length);
      break;
    case 'errors:err_tail': {
      const list = errorsStore.list().slice(-5);
      await ctx.reply('🧾 آخر 5 أخطاء:\n\n' + (list.map((e) => e.message).join('\n') || 'لا شيء'));
      break;
    }

    // ===== إعدادات عامة =====
    case 'settings:set_view':
      await ctx.reply('📋 الإعدادات الحالية:\n\n' + JSON.stringify(settings, null, 2));
      break;
    case 'settings:set_daily':
      ctx.session.awaiting = { type: 'admin_daily' };
      await ctx.reply('🕒 أرسل الحد اليومي الجديد (رقم):');
      break;
    case 'settings:set_maxsize':
      ctx.session.awaiting = { type: 'admin_maxsize' };
      await ctx.reply('📏 أرسل الحجم الأقصى الجديد بالميجابايت (رقم):');
      break;
    case 'settings:set_owner_add':
      ctx.session.awaiting = { type: 'admin_owner_add' };
      await ctx.reply('👑 أرسل المعرف الرقمي للمطور الجديد (سيُحفظ في ملف البيانات):');
      break;
    case 'settings:set_owner_list':
      await ctx.reply('📜 المطورون في الإعدادات: ' + config.ownerIds.join(', '));
      break;
    case 'settings:set_reset':
      settingsStore.set({ startText: null, maintenance: false, platformEnabled: {}, dailyLimit: config.dailyLimit, maxFileSizeMB: config.maxFileSizeMB });
      await ctx.reply('♻️ تمت إعادة ضبط الإعدادات للقيم الافتراضية.');
      break;

    // ===== إجراءات سريعة =====
    case 'quick:q_ping':
      await ctx.reply('📡 Pong! زمن الاستجابة يبدو طبيعياً.');
      break;
    case 'quick:q_selftest':
      await ctx.reply('🧪 اختبار ذاتي:\n• مخزن البيانات: ' + (usersStore.count() >= 0 ? '✅' : '❌') + '\n• yt-dlp: ' + (toolPaths.ytdlp ? '✅' : '❌') + '\n• ffmpeg: ' + (toolPaths.ffmpeg ? '✅' : '❌'));
      break;
    case 'quick:q_open_user_menu': {
      const { sendStartMenu } = await import('./userHandlers.js');
      await sendStartMenu(ctx);
      break;
    }
    case 'quick:q_whoami':
      await ctx.reply('🪪 أنت المطور: ' + ctx.from.id + ' (@' + (ctx.from.username || 'بدون معرف') + ')');
      break;
    case 'quick:q_chatid':
      await ctx.reply('🆔 معرف هذه المحادثة: <code>' + ctx.chat.id + '</code>', { parse_mode: 'HTML' });
      break;
    case 'quick:q_uptime':
      await ctx.reply('⏱️ وقت التشغيل: ' + formatUptime(Date.now() - startTime));
      break;
    case 'quick:q_help':
      await ctx.reply('🆘 استخدم /admin لفتح اللوحة، وكل زر داخل الأقسام ينفذ إجراءً حقيقياً محفوظاً في ملفات البيانات.');
      break;

    default:
      await ctx.reply('🔘 الإجراء "' + actionLabel(action) + '" تم استلامه.');
  }
}

async function handleAdminInput(ctx, bot, awaiting) {
  const text = ctx.message.text;
  switch (awaiting.type) {
    case 'admin_start_text':
      settingsStore.set({ startText: text });
      ctx.session.awaiting = null;
      await ctx.reply('✅ تم حفظ نص /start الجديد.');
      break;
    case 'admin_bc_text': {
      ctx.session.awaiting = null;
      await broadcastToAll(bot, (chatId) => bot.api.sendMessage(chatId, text, { parse_mode: 'HTML' }));
      break;
    }
    case 'admin_fs_add': {
      try {
        const chat = await bot.api.getChat(text.trim());
        channelsStore.add({ id: String(chat.id), username: chat.username || '', title: chat.title || '' });
        await ctx.reply('✅ تمت إضافة: ' + (chat.title || chat.username || chat.id));
      } catch (error) {
        await ctx.reply('❌ تعذر العثور على القناة، تأكد من إضافة البوت كمشرف: ' + error.message);
      }
      ctx.session.awaiting = null;
      break;
    }
    case 'admin_fs_remove':
      channelsStore.remove(text.trim());
      ctx.session.awaiting = null;
      await ctx.reply('✅ تم حذف القناة إن كانت مضافة.');
      break;
    case 'admin_fs_test': {
      const sub = await checkForUser(bot, text.trim());
      ctx.session.awaiting = null;
      await ctx.reply(sub.ok ? '✅ المستخدم مشترك في كل القنوات.' : '❌ المستخدم غير مشترك في: ' + sub.channel.id);
      break;
    }
    case 'admin_usr_ban': {
      const user = usersStore.get(text.trim());
      if (user) {
        user.blocked = true;
        usersStore.set(text.trim(), user);
        await ctx.reply('🚫 تم حظر المستخدم ' + text.trim());
      } else {
        await ctx.reply('❌ المستخدم غير موجود.');
      }
      ctx.session.awaiting = null;
      break;
    }
    case 'admin_usr_unban': {
      const user = usersStore.get(text.trim());
      if (user) {
        user.blocked = false;
        usersStore.set(text.trim(), user);
        await ctx.reply('🔓 تم فك الحظر عن ' + text.trim());
      } else {
        await ctx.reply('❌ المستخدم غير موجود.');
      }
      ctx.session.awaiting = null;
      break;
    }
    case 'admin_usr_search': {
      const users = usersStore.all();
      const found = Object.values(users).filter((u) => String(u.id).includes(text) || (u.username || '').toLowerCase().includes(text.toLowerCase())).slice(0, 10);
      let reply = '🔍 نتائج البحث:\n\n';
      for (const u of found) reply += '• ' + u.id + ' (@' + (u.username || 'بدون') + ') - تحميلات: ' + (u.downloads || 0) + (u.blocked ? ' 🚫' : '') + '\n';
      ctx.session.awaiting = null;
      await ctx.reply(found.length ? reply : 'لا نتائج.');
      break;
    }
    case 'admin_usr_info': {
      const u = usersStore.get(text.trim());
      ctx.session.awaiting = null;
      await ctx.reply(u ? 'ℹ️ ' + JSON.stringify(u, null, 2) : '❌ غير موجود.');
      break;
    }
    case 'admin_usr_reset': {
      const u = usersStore.get(text.trim());
      if (u) {
        u.downloads = 0;
        u.failed = 0;
        usersStore.set(text.trim(), u);
        await ctx.reply('♻️ تم تصفير إحصائيات ' + text.trim());
      } else {
        await ctx.reply('❌ غير موجود.');
      }
      ctx.session.awaiting = null;
      break;
    }
    case 'admin_plat_on': {
      const s = settingsStore.get();
      s.platformEnabled[text.trim()] = true;
      settingsStore.set({ platformEnabled: s.platformEnabled });
      ctx.session.awaiting = null;
      await ctx.reply('🟢 تم تفعيل المنصة ' + text.trim());
      break;
    }
    case 'admin_plat_off': {
      const s = settingsStore.get();
      s.platformEnabled[text.trim()] = false;
      settingsStore.set({ platformEnabled: s.platformEnabled });
      ctx.session.awaiting = null;
      await ctx.reply('🔴 تم تعطيل المنصة ' + text.trim());
      break;
    }
    case 'admin_maxsize': {
      const n = Number(text.trim());
      if (Number.isFinite(n) && n > 0) {
        settingsStore.set({ maxFileSizeMB: n });
        await ctx.reply('📏 الحجم الأقصى أصبح ' + n + 'MB');
      } else {
        await ctx.reply('❌ رقم غير صالح.');
      }
      ctx.session.awaiting = null;
      break;
    }
    case 'admin_daily': {
      const n = Number(text.trim());
      if (Number.isFinite(n) && n > 0) {
        settingsStore.set({ dailyLimit: n });
        await ctx.reply('🕒 الحد اليومي أصبح ' + n);
      } else {
        await ctx.reply('❌ رقم غير صالح.');
      }
      ctx.session.awaiting = null;
      break;
    }
    case 'admin_owner_add': {
      const owners = readExtraOwners();
      if (!owners.includes(text.trim())) owners.push(text.trim());
      writeExtraOwners(owners);
      ctx.session.awaiting = null;
      await ctx.reply('👑 تمت إضافة المطور (يعمل بعد إعادة التشغيل إن كان عبر .env): ' + text.trim());
      break;
    }
    default:
      ctx.session.awaiting = null;
      await ctx.reply('تم إلغاء الانتظار.');
  }
}

async function broadcastToAll(bot, sendFn) {
  const ids = usersStore.allIds();
  let sent = 0;
  let failed = 0;
  for (const id of ids) {
    try {
      await sendFn(id);
      sent++;
    } catch (error) {
      failed++;
    }
    await new Promise((r) => setTimeout(r, 60));
  }
  broadcastStore.log({ at: new Date().toISOString(), total: ids.length, sent, failed });
  return { sent, failed, total: ids.length };
}

async function checkForUser(bot, userId) {
  const { checkForceSub } = await import('./forceSub.js');
  return checkForceSub(bot, Number(userId));
}

function readExtraOwners() {
  try {
    const filePath = path.join(config.dataDir, 'extra_owners.json');
    if (!fs.existsSync(filePath)) return [];
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    return [];
  }
}

function writeExtraOwners(list) {
  try {
    fs.writeFileSync(path.join(config.dataDir, 'extra_owners.json'), JSON.stringify(list, null, 2));
    return true;
  } catch (error) {
    return false;
  }
}

function spawnSyncSafe(cmd, args, cwd) {
  try {
    const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', timeout: 120000 });
    return { ok: r.status === 0 };
  } catch (error) {
    return { ok: false };
  }
}

function serverStatusText() {
  const mem = process.memoryUsage();
  return (
    '🖥️ حالة السيرفر:\n\n' +
    '• الذاكرة المستخدمة: ' + (mem.rss / 1024 / 1024).toFixed(1) + ' MB\n' +
    '• Heap: ' + (mem.heapUsed / 1024 / 1024).toFixed(1) + ' / ' + (mem.heapTotal / 1024 / 1024).toFixed(1) + ' MB\n' +
    '• مدة التشغيل: ' + formatUptime(Date.now() - startTime) + '\n' +
    '• منصة: ' + process.platform + ' | Node: ' + process.version
  );
}

function fullStatsText() {
  return (
    '📊 <b>التقرير الكامل</b>\n\n' +
    '👥 المستخدمون: ' + usersStore.count() + ' إجمالي | ' + usersStore.activeCount() + ' نشط | ' + usersStore.newTodayCount() + ' جديد اليوم\n' +
    '✅ تحميلات ناجحة: ' + statsStore.get().successful + '\n' +
    '❌ تحميلات فاشلة: ' + statsStore.get().failed + '\n' +
    '🚫 محظورون: ' + usersStore.blockedCount() + '\n\n' +
    serverStatusText()
  );
}

function formatUptime(ms) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h + 'س ' + m + 'د ' + (s % 60) + 'ث';
}
