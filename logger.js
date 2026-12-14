import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

const LOG_FILE = path.join(config.dataDir, 'bot.log');

function writeLine(level, message) {
  const text = '[' + new Date().toISOString() + '] [' + level + '] ' + message;
  try {
    fs.appendFileSync(LOG_FILE, text + '\n');
  } catch (error) {
    // تعذر الكتابة في ملف السجل
  }
  if (level === 'ERROR') {
    console.error(text);
  } else {
    console.log(text);
  }
}

export const logger = {
  info(message) {
    writeLine('INFO', message);
  },
  warn(message) {
    writeLine('WARN', message);
  },
  error(message) {
    writeLine('ERROR', message);
  },
};
