import { InlineKeyboard } from 'grammy';
import { USER_ENTRIES } from './userEntries.js';
import { ADMIN_SECTIONS } from './adminSections.js';
import { PLATFORMS } from './platforms.js';

const USER_PAGE_SIZE = 20;
const ADMIN_PAGE_SIZE = 8;

export function buildUserMenu(page = 0) {
  const keyboard = new InlineKeyboard();
  const totalPages = Math.ceil(USER_ENTRIES.length / USER_PAGE_SIZE);
  const slice = USER_ENTRIES.slice(page * USER_PAGE_SIZE, (page + 1) * USER_PAGE_SIZE);
  for (const entry of slice) {
    keyboard.text(entry.icon + ' ' + entry.title, 'u:' + entry.id);
    keyboard.row();
  }
  keyboard.text('⬅️ السابق', 'upage:' + Math.max(0, page - 1));
  keyboard.text('🏠 الرئيسية', 'u:back_main');
  keyboard.text('التالي ➡️', 'upage:' + Math.min(totalPages - 1, page + 1));
  keyboard.row().text('📄 صفحة ' + (page + 1) + '/' + totalPages, 'noop');
  return keyboard;
}

export function buildEntryMenu(entry, page = 0) {
  const keyboard = new InlineKeyboard();
  if (entry.kind === 'platform') {
    keyboard.text('🚀 إرسال رابط للتحميل الآن', 'usend:' + entry.id).row();
    keyboard.text('🎬 فيديو', 'umode:' + entry.id + ':video');
    keyboard.text('🎧 صوت MP3', 'umode:' + entry.id + ':audio');
    keyboard.text('🖼️ صورة', 'umode:' + entry.id + ':image').row();
    keyboard.text('💎 عالية', 'uq:' + entry.id + ':high');
    keyboard.text('⚙️ متوسطة', 'uq:' + entry.id + ':medium');
    keyboard.text('🪶 خفيفة', 'uq:' + entry.id + ':low').row();
    keyboard.text('❓ شرح الاستخدام', 'uhelp:' + entry.platform).row();
  } else if (entry.kind === 'help') {
    keyboard.text('🌐 قائمة المنصات', 'usupported').row();
  }
  keyboard.text('↩️ رجوع للقائمة', 'upage:' + page);
  keyboard.text('🏠 الرئيسية', 'u:back_main');
  return keyboard;
}

export function buildPlatformPickKeyboard() {
  const keyboard = new InlineKeyboard();
  for (const platform of PLATFORMS) {
    keyboard.text(platform.icon + ' ' + platform.name, 'pinfo:' + platform.key).row();
  }
  keyboard.text('🏠 الرئيسية', 'u:back_main');
  return keyboard;
}

export function buildAdminMenu(page = 0) {
  const keyboard = new InlineKeyboard();
  const totalPages = Math.ceil(ADMIN_SECTIONS.length / ADMIN_PAGE_SIZE);
  const slice = ADMIN_SECTIONS.slice(page * ADMIN_PAGE_SIZE, (page + 1) * ADMIN_PAGE_SIZE);
  for (let i = 0; i < slice.length; i += 2) {
    keyboard.text(slice[i].title, 'asec:' + slice[i].id);
    if (slice[i + 1]) keyboard.text(slice[i + 1].title, 'asec:' + slice[i + 1].id);
    keyboard.row();
  }
  keyboard.text('⬅️ السابق', 'apage:' + Math.max(0, page - 1));
  keyboard.text('🏠', 'u:back_main');
  keyboard.text('التالي ➡️', 'apage:' + Math.min(totalPages - 1, page + 1));
  keyboard.row().text('📄 صفحة ' + (page + 1) + '/' + totalPages, 'noop');
  return keyboard;
}

export function buildAdminSectionMenu(sectionId, page = 0) {
  const section = ADMIN_SECTIONS.find((s) => s.id === sectionId);
  const keyboard = new InlineKeyboard();
  if (!section) return keyboard;
  for (const action of section.actions) {
    keyboard.text(actionLabel(action), 'a:' + section.id + ':' + action).row();
  }
  keyboard.text('↩️ أقسام المطور', 'apage:' + page);
  return keyboard;
}

const ACTION_LABELS = {
  start_edit: '✏️ تعديل نص /start',
  start_preview: '👁️ معاينة النص الحالي',
  start_reset: '♻️ استعادة النص الافتراضي',
  start_guide: '📘 دليل صياغة النص',
  start_chars: '🔢 عدد أحرف النص',
  start_stats: '📊 إحصائيات النص',
  stats_users_total: '👥 إجمالي المستخدمين',
  stats_users_active: '🟢 النشطون (24 ساعة)',
  stats_users_new: '🆕 الجدد اليوم',
  stats_downloads_ok: '✅ التحميلات الناجحة',
  stats_downloads_fail: '❌ التحميلات الفاشلة',
  stats_server: '🖥️ حالة السيرفر والموارد',
  stats_full: '📋 التقرير الكامل',
  stats_refresh: '🔄 تحديث الإحصائيات',
  stats_export: '📤 تصدير الإحصائيات',
  bc_text: '✉️ إذاعة نصية للجميع',
  bc_photo: '🖼️ إذاعة صورة/إعلان',
  bc_report_last: '📋 تقرير آخر إذاعة',
  bc_history: '🗂️ سجل الإذاعات',
  bc_dryrun: '🧪 عدّ المستلمين فقط',
  bc_cancel: '🚫 إلغاء إذاعة جارية',
  fs_enable: '✅ تفعيل الاشتراك الإجباري',
  fs_disable: '⛔ تعطيل الاشتراك الإجباري',
  fs_add: '➕ إضافة قناة/مجموعة',
  fs_remove: '➖ حذف قناة/مجموعة',
  fs_list: '📃 القنوات المضافة',
  fs_test: '🧪 فحص اشتراك مستخدم',
  fs_clear: '🗑️ حذف كل القنوات',
  usr_ban: '🚫 حظر مستخدم',
  usr_unban: '🔓 فك حظر مستخدم',
  usr_banned_list: '📃 قائمة المحظورين',
  usr_search: '🔍 بحث عن مستخدم',
  usr_info: 'ℹ️ معلومات مستخدم',
  usr_count: '🔢 عدد المستخدمين',
  usr_top: '🏆 الأكثر تحميلاً',
  usr_reset_stats: '♻️ تصفير إحصائيات مستخدم',
  usr_notify_banned: '📢 إشعار المحظورين؟',
  usr_purge_inactive: '🧹 حذف غير النشطين',
  dl_platform_on: '🟢 تفعيل منصة',
  dl_platform_off: '🔴 تعطيل منصة',
  dl_platform_list: '📃 حالة المنصات',
  dl_set_maxsize: '📏 تحديد الحجم الأقصى',
  dl_set_daily: '🕒 تحديد الحد اليومي',
  dl_log_view: '🗂️ سجل التحميلات',
  dl_log_clear: '🗑️ تفريغ سجل التحميلات',
  dl_clear_tmp: '🧽 تنظيف الملفات المؤقتة',
  dl_test_probe: '📡 اختبار فحص رابط',
  dl_toggle_mode: '🔀 تبديل وضع التحميل',
  mnt_recheck_tools: '🔁 إعادة فحص الأدوات',
  mnt_reinstall_libs: '📦 إعادة تثبيت المكتبات',
  mnt_maintenance_on: '🚧 تفعيل وضع الصيانة',
  mnt_maintenance_off: '✅ إيقاف وضع الصيانة',
  mnt_status_tools: '🧰 حالة الأدوات',
  mnt_uptime: '⏱️ مدة التشغيل',
  mnt_restart_hint: '📌 طريقة إعادة التشغيل',
  mnt_env_view: '🔐 عرض الإعدادات (مخفية)',
  bk_create: '💾 إنشاء نسخة احتياطية',
  bk_list: '📃 النسخ الاحتياطية',
  bk_restore_hint: '📖 كيفية الاستعادة',
  bk_size: '📐 حجم النسخ',
  bk_cleanup: '🧹 تنظيف النسخ القديمة',
  bk_send_last: '📨 إرسال آخر نسخة',
  err_view: '👁️ عرض سجل الأخطاء',
  err_clear: '🗑️ تفريغ سجل الأخطاء',
  err_count: '🔢 عدد الأخطاء',
  err_tail: '🧾 آخر الأخطاء',
  set_view: '📋 عرض كل الإعدادات',
  set_daily: '🕒 تعديل الحد اليومي',
  set_maxsize: '📏 تعديل الحجم الأقصى',
  set_owner_add: '👑 إضافة مطور',
  set_owner_list: '📜 قائمة المطورين',
  set_reset: '♻️ إعادة ضبط الإعدادات',
  q_ping: '📡 Ping',
  q_selftest: '🧪 اختبار ذاتي',
  q_open_user_menu: '👤 فتح قائمة المستخدم',
  q_whoami: '🪪 من أنا',
  q_chatid: '🆔 معرف هذه المحادثة',
  q_uptime: '⏱️ وقت التشغيل',
  q_help: '🆘 مساعدة المطور',
};

export function actionLabel(action) {
  return ACTION_LABELS[action] || '🔘 ' + action;
}
