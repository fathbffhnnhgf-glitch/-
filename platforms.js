// سجل المنصات: كل منصة موجودة هنا هي حقيقية ويستخدمها البوت في الكشف والتحميل
export const PLATFORMS = [
  {
    key: 'youtube',
    name: 'يوتيوب',
    icon: '▶️',
    match: /youtube\.com|youtu\.be|youtube-nocookie\.com/i,
  },
  {
    key: 'tiktok',
    name: 'تيك توك',
    icon: '🎵',
    match: /tiktok\.com/i,
  },
  {
    key: 'instagram',
    name: 'إنستغرام',
    icon: '📸',
    match: /instagram\.com|instagr\.am/i,
  },
  {
    key: 'facebook',
    name: 'فيسبوك',
    icon: '👍',
    match: /facebook\.com|fb\.watch|fb\.com/i,
  },
  {
    key: 'twitter',
    name: 'إكس / تويتر',
    icon: '🐦',
    match: /twitter\.com|x\.com/i,
  },
  {
    key: 'snapchat',
    name: 'سناب شات',
    icon: '👻',
    match: /snapchat\.com/i,
  },
  {
    key: 'pinterest',
    name: 'بينترست',
    icon: '📌',
    match: /pinterest\.[a-z.]+|pin\.it/i,
  },
  {
    key: 'soundcloud',
    name: 'ساوند كلاود',
    icon: '🔊',
    match: /soundcloud\.com/i,
  },
  {
    key: 'telegram',
    name: 'تليجرام',
    icon: '📨',
    match: /t\.me\//i,
  },
  {
    key: 'direct',
    name: 'روابط مباشرة',
    icon: '🔗',
    match: /^https?:\/\/[^\s]+$/i,
  },
];

export function getPlatform(key) {
  return PLATFORMS.find((p) => p.key === key) || null;
}

export function platformDisplayName(key) {
  const p = getPlatform(key);
  return p ? p.icon + ' ' + p.name : '❔ غير معروف';
}
