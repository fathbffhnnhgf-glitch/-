import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import axios from 'axios';
import { config } from './config.js';
import { toolPaths } from './autoInstall.js';
import { logger } from './logger.js';

export function detectPlatform(url) {
  const u = url.toLowerCase();
  if (/(youtube\.com|youtu\.be|youtube-nocookie\.com)/.test(u)) return 'youtube';
  if (/tiktok\.com/.test(u)) return 'tiktok';
  if (/(instagram\.com|instagr\.am)/.test(u)) return 'instagram';
  if (/(facebook\.com|fb\.watch|fb\.com)/.test(u)) return 'facebook';
  if (/(twitter\.com|x\.com)/.test(u)) return 'twitter';
  if (/snapchat\.com/.test(u)) return 'snapchat';
  if (/pinterest\.[a-z.]+|pin\.it/.test(u)) return 'pinterest';
  if (/soundcloud\.com/.test(u)) return 'soundcloud';
  if (/t\.me\//.test(u)) return 'telegram';
  return 'direct';
}

let cookiesWarned = false;

// تجهيز ملف الكوكيز: نسخه إلى مكان قابل للكتابة لأن yt-dlp يعيد كتابته أثناء التشغيل
function cookiesArgs() {
  const configured = process.env.YT_COOKIES || 'cookies.txt';
  const source = path.isAbsolute(configured) ? configured : path.join(config.ROOT, configured);
  if (!fs.existsSync(source)) {
    if (!cookiesWarned) {
      cookiesWarned = true;
      logger.warn('ملف الكوكيز غير موجود في: ' + source + ' — التحميل من يوتيوب قد يفشل (ضعه باسم cookies.txt أو اضبط YT_COOKIES).');
    }
    return [];
  }
  try {
    const writable = path.join(config.dataDir, 'cookies_runtime.txt');
    fs.copyFileSync(source, writable);
    fs.chmodSync(writable, 0o644);
    return ['--cookies', writable];
  } catch (error) {
    logger.warn('تعذر تجهيز نسخة الكوكيز القابلة للكتابة: ' + error.message);
    return ['--cookies', source];
  }
}

function runYtDlp(args, timeoutMs = 300000) {
  return new Promise((resolve, reject) => {
    const ytdlp = toolPaths.ytdlp || 'yt-dlp';
    const child = spawn(ytdlp, [...cookiesArgs(), ...args], { windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    const timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs);
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

export async function probeUrl(url) {
  // لروابط يوتيوب فقط: عملاء مشغّلين متعددين لتجاوز قيود التحقق
  const isYT = /(youtube\.com|youtu\.be|youtube-nocookie\.com)/i.test(url);
  const extra = isYT ? ['--extractor-args', 'youtube:player_client=default,ios,android,web_safari'] : [];
  const result = await runYtDlp(['-J', '--no-warnings', '--no-playlist', ...extra, url], 120000);
  if (result.code !== 0) {
    const stderr = String(result.stderr).slice(-400) || 'فشل تحليل الرابط';
    // رسائل يوتيوب الخاصة تُطبق على روابط يوتيوب فقط حتى لا تظهر خطأً للمنصات الأخرى
    throw new Error((isYT ? friendlyYtError(stderr) : '') || stderr);
  }
  return JSON.parse(result.stdout);
}

function ffmpegPath() {
  return toolPaths.ffmpeg || '';
}

function friendlyYtError(stderr) {
  const s = String(stderr);
  if (/Sign in to confirm|not a bot|confirm you/i.test(s)) {
    return 'يوتيوب يطلب تحقق تسجيل الدخول لهذا السيرفر. الحل: حدّث ملف cookies.txt بكوكيز جديدة من متصفح مسجّل دخولك في يوتيوب (وصفّح الإصدار القديم)، ثم أعد تشغيل البوت.';
  }
  if (/Requested format is not available/i.test(s)) {
    return 'لا توجد صيغة متوافقة لهذا المقطع. الحل: حدّث yt-dlp (يتم تلقائياً عند تشغيل البوت) وتأكد من تحديث ملف cookies.txt ثم أعد المحاولة.';
  }
  if (/Video unavailable|Private video|removed by the uploader/i.test(s)) {
    return 'هذا المقطع غير متاح أو محذوف من يوتيوب.';
  }
  if (/age|Sign in to confirm your age|inappropriate/i.test(s)) {
    return 'هذا المقطع مقيّد بالعمر ويتطلب كوكيز حساب يوتيوب موثّق (حدّث cookies.txt).';
  }
  return '';
}

export async function downloadByUrl(url, mode, quality) {
  const outputDir = path.join(config.downloadsDir, 'dl_' + Date.now() + '_' + Math.floor(Math.random() * 10000));
  fs.mkdirSync(outputDir, { recursive: true });
  const baseArgs = ['--no-warnings', '--no-playlist', '-o', path.join(outputDir, '%(title).60s.%(ext)s'), '--ffmpeg-location', ffmpegPath()];

  // لروابط يوتيوب: جرّب عملاء مشغّلين متعددين لتجاوز قيود التحقق والصيغ الناقصة
  if (/(youtube\.com|youtu\.be|youtube-nocookie\.com)/i.test(url)) {
    baseArgs.push('--extractor-args', 'youtube:player_client=default,ios,android,web_safari');
  }

  const isYT = /(youtube\.com|youtu\.be|youtube-nocookie\.com)/i.test(url);
  const isTikTok = /tiktok\.com/i.test(url);

  // سلاسل صيغ مرنة: آخر محاولة دائماً بدون تحديد صيغة إطلاقاً (افتراضي yt-dlp) فلا يفشل أبداً بسبب صيغة ثابتة
  let attempts;
  if (mode === 'audio') {
    attempts = [];
    if (ffmpegPath()) {
      attempts.push(['-f', 'ba/b', '-x', '--audio-format', 'mp3', '--audio-quality', '0']);
    }
    attempts.push(['-f', 'ba/b']);
    attempts.push([]);
  } else {
    const height = quality === 'high' ? 1080 : quality === 'medium' ? 720 : quality === 'low' ? 360 : 480;
    attempts = [];
    if (isTikTok) {
      // تيك توك: فضّل النسخة بدون علامة مائية أولاً (download_addr هي النسخة المائية في مستخرج تيك توك)
      attempts.push(['-f', 'b[format_id!*=download_addr]/b']);
    }
    if (ffmpegPath()) {
      attempts.push(['-f', 'bv*[height<=' + height + ']+ba/b[height<=' + height + ']/bv*/b', '--merge-output-format', 'mp4']);
    }
    attempts.push(['-f', 'bv*[height<=' + height + ']+ba/b[height<=' + height + ']/bv*/b']);
    attempts.push(['-f', 'b']);
    attempts.push([]);
  }

  let lastError = '';
  for (const extra of attempts) {
    const result = await runYtDlp([...baseArgs, ...extra, url], 420000);
    let files = safeList(outputDir);
    if ((result.code === 0 || result.code === null) && files.length > 0) {
      return files.map((f) => path.join(outputDir, f));
    }
    lastError = String(result.stderr).slice(-400);
    // حذف أي ملفات ناقصة قبل المحاولة التالية
    for (const f of files) {
      try { fs.rmSync(path.join(outputDir, f), { force: true }); } catch (e) { /* تجاهل */ }
    }
  }
  throw new Error((isYT ? friendlyYtError(lastError) : '') || lastError.slice(-300) || 'فشل التحميل: لا توجد صيغة متاحة لهذا المقطع');
}

// ===== سناب شات (Spotlight وغيره): استخراج الفيديو الأصلي بدون علامة مائية =====
const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// روابط t.snapchat.com القصيرة: تتبع التحويل إلى الرابط الكامل أولاً
export async function resolveShortLink(url) {
  if (/t\.snapchat\.com/i.test(url)) {
    try {
      const resp = await axios.get(url, {
        timeout: 30000,
        maxRedirects: 5,
        headers: { 'User-Agent': BROWSER_UA },
      });
      const finalUrl = resp.request && resp.request.res && resp.request.res.responseUrl;
      if (finalUrl) return finalUrl;
    } catch (error) {
      logger.warn('تعذر فك رابط سناب شات القصير: ' + error.message);
    }
  }
  return url;
}

export async function downloadSnapchat(url) {
  const outputDir = path.join(config.downloadsDir, 'snap_' + Date.now() + '_' + Math.floor(Math.random() * 10000));
  fs.mkdirSync(outputDir, { recursive: true });
  const pageUrl = await resolveShortLink(url);
  const response = await axios.get(pageUrl, {
    timeout: 60000,
    maxRedirects: 5,
    // سناب شات قد يرجع رمز 404 مع صفحة تحتوي بيانات الفيديو — نقبل أي رمز ونقرأ المحتوى
    validateStatus: () => true,
    headers: {
      'User-Agent': BROWSER_UA,
      'Accept-Language': 'ar,en;q=0.9',
      Referer: 'https://www.snapchat.com/',
    },
  });
  const raw = String(response.data || '');
  // videoUrl داخل صفحة سناب شات هو الفيديو الأصلي من سيرفرات سناب بدون علامة مائية
  const matches = [
    ...raw.matchAll(/videoUrl\\{1,2}"\s*:\s*\\{1,2}"(https:[^"\\]+)/g),
    ...raw.matchAll(/"videoUrl"\s*:\s*"(https:[^"]+)"/g),
  ].map((m) => m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/'));
  const seen = new Set();
  const candidates = matches.filter((u) => (seen.has(u) ? false : (seen.add(u), true)));
  if (candidates.length === 0) {
    throw new Error('لم يتم العثور على رابط فيديو في صفحة سناب شات');
  }
  let lastError = null;
  for (const videoUrl of candidates.slice(0, 3)) {
    const dest = path.join(outputDir, 'snap_' + Date.now() + '.mp4');
    try {
      const vResp = await axios.get(videoUrl, {
        responseType: 'stream',
        timeout: 180000,
        maxContentLength: (config.maxFileSizeMB + 20) * 1024 * 1024,
        headers: { 'User-Agent': BROWSER_UA, Referer: 'https://www.snapchat.com/' },
      });
      await new Promise((resolve, reject) => {
        const writer = fs.createWriteStream(dest);
        vResp.data.pipe(writer);
        writer.on('finish', resolve);
        writer.on('error', reject);
      });
      const sizeMB = fs.statSync(dest).size / 1024 / 1024;
      if (sizeMB < 0.05) throw new Error('الملف المستخرج فارغ');
      return [dest];
    } catch (error) {
      lastError = error;
      try { fs.rmSync(dest, { force: true }); } catch (e) { /* تجاهل */ }
    }
  }
  throw new Error('تعذر تنزيل فيديو سناب شات: ' + (lastError ? lastError.message : 'سبب غير معروف'));
}

export async function downloadPhoto(url, kind) {
  const outputDir = path.join(config.downloadsDir, 'img_' + Date.now() + '_' + Math.floor(Math.random() * 10000));
  fs.mkdirSync(outputDir, { recursive: true });
  const extGuess = kind === 'direct' ? '.bin' : '.jpg';
  const dest = path.join(outputDir, 'file' + extGuess);
  try {
    const response = await axios.get(url, {
      responseType: 'stream',
      timeout: 120000,
      maxContentLength: (config.maxFileSizeMB + 20) * 1024 * 1024,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
    });
    await new Promise((resolve, reject) => {
      const writer = fs.createWriteStream(dest);
      response.data.pipe(writer);
      writer.on('finish', resolve);
      writer.on('error', reject);
    });
    return [dest];
  } catch (error) {
    throw new Error('تعذر تنزيل الملف المباشر: ' + error.message);
  }
}

export async function probeDirectFile(url) {
  const head = await axios.head(url, { timeout: 30000, headers: { 'User-Agent': 'Mozilla/5.0' } }).catch(() => null);
  const size = head && head.headers && head.headers['content-length'] ? Number(head.headers['content-length']) : 0;
  const type = head && head.headers && head.headers['content-type'] ? head.headers['content-type'] : '';
  return { size, type };
}

function safeList(dir) {
  try {
    return fs.readdirSync(dir);
  } catch (error) {
    return [];
  }
}

export function cleanupDir(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch (error) {
    logger.warn('تعذر حذف مجلد مؤقت: ' + error.message);
  }
}

export function dirOf(filePath) {
  return path.dirname(filePath);
}
