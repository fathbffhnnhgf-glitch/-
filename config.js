import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

try {
  const dotenvModule = await import('dotenv');
  dotenvModule.config({ path: path.join(ROOT, '.env') });
} catch (error) {
  // dotenv غير مثبت بعد - سيتم تثبيته في التشغيل التلقائي
}

function parseIds(value) {
  return String(value || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isFinite(n));
}

export const config = {
  ROOT,
  botToken: process.env.BOT_TOKEN || '',
  ownerIds: parseIds(process.env.OWNER_IDS),
  dataDir: path.join(ROOT, process.env.DATA_DIR || 'data'),
  downloadsDir: path.join(ROOT, process.env.DOWNLOADS_DIR || 'downloads'),
  binDir: path.join(ROOT, 'bin'),
  backupsDir: path.join(ROOT, 'backups'),
  maxFileSizeMB: Number(process.env.MAX_FILE_SIZE_MB || 50),
  dailyLimit: Number(process.env.DAILY_LIMIT || 30),
  // مفتاح تشغيل/إيقاف يوتيوب: ضع YOUTUBE_ENABLED=0 في ملف .env لتعطيل يوتيوب مع إبقاء باقي المنصات تعمل
  youtubeEnabled: process.env.YOUTUBE_ENABLED !== '0',
  dryRun: process.env.BOT_DRY_RUN === '1',
  defaultStartText: [
    '🎉 <b>مرحباً بك في بوت التحميل الشامل!</b>',
    '',
    '⚡ أسرع بوت لتحميل الفيديوهات والأغاني والصور من جميع المنصات.',
    '📥 يوتيوب - تيك توك - إنستغرام - فيسبوك - إكس وتويتر - سناب شات - بينترست - ساوند كلاود وأكثر.',
    '',
    '🧭 تصفح الأزرار بالأسفل للبدء، أو أرسل رابطك مباشرة هنا وسأحمّله فوراً.',
    '',
    '👑 مطور البوت: @owner',
  ].join('\n'),
};

for (const dir of [config.dataDir, config.downloadsDir, config.binDir, config.backupsDir]) {
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch (error) {
    // تعذر إنشاء المجلد - سيتم تسجيل الخطأ لاحقاً في السجل
  }
}

export function isOwner(userId) {
  return config.ownerIds.includes(Number(userId));
}
