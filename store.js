import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import { logger } from './logger.js';

function filePath(name) {
  return path.join(config.dataDir, name + '.json');
}

function read(name, fallback) {
  try {
    if (!fs.existsSync(filePath(name))) {
      fs.writeFileSync(filePath(name), JSON.stringify(fallback, null, 2));
    }
    return JSON.parse(fs.readFileSync(filePath(name), 'utf8'));
  } catch (error) {
    logger.error('خطأ في قراءة ملف البيانات ' + name + ': ' + error.message);
    return fallback;
  }
}

function write(name, data) {
  try {
    fs.writeFileSync(filePath(name), JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    logger.error('خطأ في كتابة ملف البيانات ' + name + ': ' + error.message);
    return false;
  }
}

export const usersStore = {
  all() {
    return read('users', {});
  },
  get(id) {
    return this.all()[String(id)] || null;
  },
  save(id, data) {
    const users = this.all();
    users[String(id)] = data;
    return write('users', users);
  },
  ensure(userId, extra) {
    const users = this.all();
    const key = String(userId);
    if (!users[key]) {
      users[key] = {
        id: Number(userId),
        joinedAt: new Date().toISOString(),
        downloads: 0,
        failed: 0,
        lastActive: new Date().toISOString(),
        blocked: false,
        today: { date: '', count: 0 },
        ...extra,
      };
      write('users', users);
    }
    return users[key];
  },
  set(id, data) {
    return this.save(id, data);
  },
  count() {
    return Object.keys(this.all()).length;
  },
  activeCount() {
    const users = this.all();
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    let n = 0;
    for (const key of Object.keys(users)) {
      if (new Date(users[key].lastActive || 0).getTime() > dayAgo) n++;
    }
    return n;
  },
  newTodayCount() {
    const users = this.all();
    const today = new Date().toISOString().slice(0, 10);
    let n = 0;
    for (const key of Object.keys(users)) {
      if ((users[key].joinedAt || '').slice(0, 10) === today) n++;
    }
    return n;
  },
  blockedCount() {
    const users = this.all();
    let n = 0;
    for (const key of Object.keys(users)) {
      if (users[key].blocked) n++;
    }
    return n;
  },
  allIds() {
    return Object.keys(this.all()).map(Number);
  },
};

export const settingsStore = {
  get() {
    return read('settings', {
      startText: null,
      maintenance: false,
      forceSubEnabled: false,
      forceSubChannels: [],
      platformEnabled: {},
      dailyLimit: config.dailyLimit,
      maxFileSizeMB: config.maxFileSizeMB,
    });
  },
  set(patch) {
    const current = this.get();
    const next = { ...current, ...patch };
    write('settings', next);
    return next;
  },
  getStartText() {
    return this.get().startText || config.defaultStartText;
  },
};

export const channelsStore = {
  list() {
    return settingsStore.get().forceSubChannels || [];
  },
  add(channel) {
    const settings = settingsStore.get();
    const list = settings.forceSubChannels || [];
    if (!list.some((c) => c.id === channel.id)) list.push(channel);
    return settingsStore.set({ forceSubChannels: list });
  },
  remove(channelId) {
    const settings = settingsStore.get();
    const list = (settings.forceSubChannels || []).filter((c) => c.id !== channelId);
    return settingsStore.set({ forceSubChannels: list });
  },
  setEnabled(enabled) {
    return settingsStore.set({ forceSubEnabled: !!enabled });
  },
};

export const statsStore = {
  get() {
    return read('stats', { successful: 0, failed: 0, history: [] });
  },
  bump(kind) {
    const stats = this.get();
    if (kind === 'success') stats.successful++;
    else stats.failed++;
    stats.history = (stats.history || []).slice(-500);
    stats.history.push({ kind, at: new Date().toISOString() });
    write('stats', stats);
  },
};

export const broadcastStore = {
  log(entry) {
    const list = read('broadcasts', []);
    list.push(entry);
    write('broadcasts', list.slice(-200));
  },
  list() {
    return read('broadcasts', []);
  },
};

export const downloadLogStore = {
  log(entry) {
    const list = read('downloads_log', []);
    list.push(entry);
    write('downloads_log', list.slice(-1000));
  },
  list() {
    return read('downloads_log', []);
  },
  clear() {
    return write('downloads_log', []);
  },
};

export const errorsStore = {
  log(message) {
    const list = read('errors', []);
    list.push({ at: new Date().toISOString(), message: String(message).slice(0, 1000) });
    write('errors', list.slice(-500));
  },
  list() {
    return read('errors', []);
  },
  clear() {
    return write('errors', []);
  },
};
