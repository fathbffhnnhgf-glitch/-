import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import https from 'node:https';
import { config } from './config.js';
import { logger } from './logger.js';

export const toolPaths = { ytdlp: '', ffmpeg: '' };

function hasCommand(command) {
  try {
    const result = spawnSync(command, ['--version'], { encoding: 'utf8', timeout: 20000 });
    return result.status === 0;
  } catch (error) {
    return false;
  }
}

function missingLibraries(names) {
  const req = createRequire(path.join(config.ROOT, 'index.js'));
  const missing = [];
  for (const name of names) {
    try {
      req.resolve(name);
    } catch (error) {
      missing.push(name);
    }
  }
  return missing;
}

function installLibraries(names) {
  if (names.length === 0) {
    logger.info('جميع مكتبات Node.js موجودة مسبقاً، لا حاجة للتثبيت.');
    return { ok: true, installed: [] };
  }
  logger.info('مكتبات مفقودة، جاري تثبيتها: ' + names.join(', '));
  try {
    const result = spawnSync('npm', ['install', '--no-audit', '--no-fund', ...names], {
      cwd: config.ROOT,
      encoding: 'utf8',
      timeout: 600000,
      stdio: 'pipe',
    });
    if (result.status !== 0) {
      throw new Error('npm install فشل: ' + String(result.stderr || result.stdout).slice(0, 500));
    }
    logger.info('تم تثبيت المكتبات بنجاح: ' + names.join(', '));
    return { ok: true, installed: names };
  } catch (error) {
    logger.error('تعذر تثبيت المكتبات تلقائياً: ' + error.message);
    return { ok: false, installed: [], error: error.message };
  }
}

function downloadFile(url, destination, timeoutMs = 240000) {
  return new Promise((resolve, reject) => {
    const request = https.get(url, { timeout: timeoutMs }, (response) => {
      if (response.statusCode && response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        response.resume();
        downloadFile(response.headers.location, destination, timeoutMs).then(resolve, reject);
        return;
      }
      if (response.statusCode !== 200) {
        response.resume();
        reject(new Error('رمز الاستجابة ' + response.statusCode + ' عند تنزيل ' + url));
        return;
      }
      const fileStream = fs.createWriteStream(destination);
      response.pipe(fileStream);
      fileStream.on('finish', () => fileStream.close(() => resolve(destination)));
      fileStream.on('error', reject);
    });
    request.on('timeout', () => {
      request.destroy(new Error('انتهت مهلة التنزيل: ' + url));
    });
    request.on('error', reject);
  });
}

async function ensureYtDlp() {
  const localPath = path.join(config.binDir, process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp');
  if (fs.existsSync(localPath)) {
    try {
      fs.chmodSync(localPath, 0o755);
    } catch (error) {
      // لا حاجة لتغيير الصلاحيات على هذه المنصة
    }
    toolPaths.ytdlp = localPath;
    logger.info('تم العثور على yt-dlp محلياً: ' + localPath);
    return localPath;
  }
  if (hasCommand('yt-dlp')) {
    toolPaths.ytdlp = 'yt-dlp';
    logger.info('تم العثور على yt-dlp في مسار النظام.');
    return 'yt-dlp';
  }
  const asset =
    process.platform === 'win32'
      ? 'yt-dlp.exe'
      : process.platform === 'darwin'
        ? 'yt-dlp_macos'
        : 'yt-dlp_linux';
  const url = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/' + asset;
  try {
    logger.info('جاري تنزيل yt-dlp من: ' + url);
    await downloadFile(url, localPath);
    fs.chmodSync(localPath, 0o755);
    toolPaths.ytdlp = localPath;
    logger.info('تم تنزيل yt-dlp بنجاح إلى: ' + localPath);
    return localPath;
  } catch (error) {
    logger.error('تعذر تنزيل yt-dlp تلقائياً: ' + error.message);
    return '';
  }
}

function selfUpdateYtDlp() {
  const ytdlp = toolPaths.ytdlp || 'yt-dlp';
  try {
    const result = spawnSync(ytdlp, ['-U'], { encoding: 'utf8', timeout: 180000, stdio: 'pipe' });
    if (result.status === 0) {
      logger.info('yt-dlp محدث لأحدث إصدار (أو تم تحديثه بنجاح).');
    } else {
      logger.warn('تحديث yt-dlp الذاتي أعاد رمز ' + result.status + ' — قد يكون مثبتاً عبر pip (استخدم pip install -U yt-dlp يدوياً إن لزم).');
    }
  } catch (error) {
    logger.warn('تعذر تنفيذ تحديث yt-dlp الذاتي: ' + error.message);
  }
}

async function ensureFfmpeg() {
  try {
    const ffmpegStatic = (await import('ffmpeg-static')).default;
    if (ffmpegStatic && fs.existsSync(ffmpegStatic)) {
      toolPaths.ffmpeg = ffmpegStatic;
      logger.info('تم العثور على ffmpeg عبر ffmpeg-static: ' + ffmpegStatic);
      return ffmpegStatic;
    }
  } catch (error) {
    logger.warn('ffmpeg-static غير متاح بعد: ' + error.message);
  }
  if (hasCommand('ffmpeg')) {
    toolPaths.ffmpeg = 'ffmpeg';
    logger.info('تم العثور على ffmpeg في مسار النظام.');
    return 'ffmpeg';
  }
  logger.warn('لم يتم العثور على ffmpeg، بعض ميزات دمج الصوت والصورة قد لا تعمل.');
  return '';
}

export async function runAutoInstall() {
  const report = { libraries: null, ytdlp: '', ffmpeg: '' };
  try {
    const missing = missingLibraries(['grammy', 'axios', 'dotenv', 'ffmpeg-static']);
    report.libraries = installLibraries(missing);
  } catch (error) {
    logger.error('خطأ أثناء فحص/تثبيت المكتبات: ' + error.message);
  }
  try {
    report.ytdlp = await ensureYtDlp();
  } catch (error) {
    logger.error('خطأ أثناء تجهيز yt-dlp: ' + error.message);
  }
  try {
    selfUpdateYtDlp();
  } catch (error) {
    logger.warn('تعذر التحديث الذاتي لـ yt-dlp: ' + error.message);
  }
  try {
    report.ffmpeg = await ensureFfmpeg();
  } catch (error) {
    logger.error('خطأ أثناء تجهيز ffmpeg: ' + error.message);
  }
  return report;
}
