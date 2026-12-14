// سجل أزرار المستخدم: أكثر من 50 زراً حقيقياً، كل زر يفتح قائمة تفاعلية خاصة به
// kind: platform (منصة تحميل) | tool (أداة/معلومة)
export const USER_ENTRIES = [
  { id: 'yt_video', icon: '🎬', title: 'يوتيوب - تحميل فيديو', kind: 'platform', platform: 'youtube', mode: 'video' },
  { id: 'yt_audio', icon: '🎧', title: 'يوتيوب - تحميل صوت MP3', kind: 'platform', platform: 'youtube', mode: 'audio' },
  { id: 'yt_hq', icon: '💎', title: 'يوتيوب - جودة عالية 1080p', kind: 'platform', platform: 'youtube', mode: 'video', quality: 'high' },
  { id: 'yt_mq', icon: '⚙️', title: 'يوتيوب - جودة متوسطة 720p', kind: 'platform', platform: 'youtube', mode: 'video', quality: 'medium' },
  { id: 'yt_lq', icon: '🪶', title: 'يوتيوب - جودة خفيفة 360p', kind: 'platform', platform: 'youtube', mode: 'video', quality: 'low' },
  { id: 'yt_playlist', icon: '📃', title: 'يوتيوب - قوائم التشغيل', kind: 'platform', platform: 'youtube', mode: 'video', playlist: true },
  { id: 'yt_help', icon: '❓', title: 'يوتيوب - شرح الاستخدام', kind: 'help', platform: 'youtube' },

  { id: 'tt_video', icon: '🎬', title: 'تيك توك - فيديو بدون علامة', kind: 'platform', platform: 'tiktok', mode: 'video' },
  { id: 'tt_audio', icon: '🎵', title: 'تيك توك - استخراج الصوت', kind: 'platform', platform: 'tiktok', mode: 'audio' },
  { id: 'tt_hq', icon: '💎', title: 'تيك توك - أعلى جودة', kind: 'platform', platform: 'tiktok', mode: 'video', quality: 'high' },
  { id: 'tt_help', icon: '❓', title: 'تيك توك - شرح الاستخدام', kind: 'help', platform: 'tiktok' },

  { id: 'ig_reels', icon: '🎞️', title: 'إنستغرام - ريلز', kind: 'platform', platform: 'instagram', mode: 'video' },
  { id: 'ig_photo', icon: '🖼️', title: 'إنستغرام - صور المنشورات', kind: 'platform', platform: 'instagram', mode: 'image' },
  { id: 'ig_story', icon: '📖', title: 'إنستغرام - ستوري', kind: 'platform', platform: 'instagram', mode: 'video', note: 'story' },
  { id: 'ig_audio', icon: '🎧', title: 'إنستغرام - صوت الريلز', kind: 'platform', platform: 'instagram', mode: 'audio' },
  { id: 'ig_igtv', icon: '📺', title: 'إنستغرام - فيديوهات طويلة', kind: 'platform', platform: 'instagram', mode: 'video', quality: 'high' },
  { id: 'ig_help', icon: '❓', title: 'إنستغرام - شرح الاستخدام', kind: 'help', platform: 'instagram' },

  { id: 'fb_video', icon: '🎬', title: 'فيسبوك - تحميل فيديو', kind: 'platform', platform: 'facebook', mode: 'video' },
  { id: 'fb_audio', icon: '🎧', title: 'فيسبوك - استخراج صوت', kind: 'platform', platform: 'facebook', mode: 'audio' },
  { id: 'fb_hq', icon: '💎', title: 'فيسبوك - جودة عالية', kind: 'platform', platform: 'facebook', mode: 'video', quality: 'high' },
  { id: 'fb_lq', icon: '🪶', title: 'فيسبوك - جودة خفيفة', kind: 'platform', platform: 'facebook', mode: 'video', quality: 'low' },
  { id: 'fb_help', icon: '❓', title: 'فيسبوك - شرح الاستخدام', kind: 'help', platform: 'facebook' },

  { id: 'tw_video', icon: '🎬', title: 'إكس تويتر - تحميل فيديو', kind: 'platform', platform: 'twitter', mode: 'video' },
  { id: 'tw_audio', icon: '🎧', title: 'إكس تويتر - استخراج صوت', kind: 'platform', platform: 'twitter', mode: 'audio' },
  { id: 'tw_gif', icon: '🎞️', title: 'إكس تويتر - مقاطع GIF', kind: 'platform', platform: 'twitter', mode: 'video', quality: 'low' },
  { id: 'tw_help', icon: '❓', title: 'إكس تويتر - شرح الاستخدام', kind: 'help', platform: 'twitter' },

  { id: 'sc_video', icon: '🎬', title: 'سناب شات - تحميل مقطع', kind: 'platform', platform: 'snapchat', mode: 'video' },
  { id: 'sc_spot', icon: '📱', title: 'سناب شات - Spotlight', kind: 'platform', platform: 'snapchat', mode: 'video', quality: 'high' },
  { id: 'sc_help', icon: '❓', title: 'سناب شات - شرح الاستخدام', kind: 'help', platform: 'snapchat' },

  { id: 'pin_photo', icon: '🖼️', title: 'بينترست - تحميل صورة', kind: 'platform', platform: 'pinterest', mode: 'image' },
  { id: 'pin_video', icon: '🎬', title: 'بينترست - تحميل فيديو', kind: 'platform', platform: 'pinterest', mode: 'video' },
  { id: 'pin_help', icon: '❓', title: 'بينترست - شرح الاستخدام', kind: 'help', platform: 'pinterest' },

  { id: 'so_track', icon: '🎶', title: 'ساوند كلاود - تحميل أغنية MP3', kind: 'platform', platform: 'soundcloud', mode: 'audio' },
  { id: 'so_audio', icon: '🔊', title: 'ساوند كلاود - استخراج صوت أي رابط', kind: 'platform', platform: 'soundcloud', mode: 'audio' },
  { id: 'so_help', icon: '❓', title: 'ساوند كلاود - شرح الاستخدام', kind: 'help', platform: 'soundcloud' },

  { id: 'tg_media', icon: '📨', title: 'تليجرام - روابط عامة', kind: 'platform', platform: 'telegram', mode: 'video' },
  { id: 'tg_help', icon: '❓', title: 'تليجرام - شرح الاستخدام', kind: 'help', platform: 'telegram' },

  { id: 'direct_file', icon: '🔗', title: 'روابط مباشرة - تحميل ملف', kind: 'platform', platform: 'direct', mode: 'image' },
  { id: 'direct_probe', icon: '📡', title: 'روابط مباشرة - فحص الملف', kind: 'tool', tool: 'probe' },
  { id: 'direct_help', icon: '❓', title: 'روابط مباشرة - شرح الاستخدام', kind: 'help', platform: 'direct' },

  { id: 'auto_detect', icon: '🤖', title: 'تحميل تلقائي ذكي', kind: 'tool', tool: 'auto' },
  { id: 'quality_pick', icon: '⚙️', title: 'اختيار الجودة الافتراضية', kind: 'tool', tool: 'quality' },
  { id: 'my_stats', icon: '📊', title: 'إحصائياتي الشخصية', kind: 'tool', tool: 'mystats' },
  { id: 'daily_limit', icon: '🕒', title: 'حد التحميل اليومي', kind: 'tool', tool: 'limit' },
  { id: 'supported', icon: '🌐', title: 'المنصات المدعومة', kind: 'tool', tool: 'supported' },
  { id: 'howto', icon: '📘', title: 'دليل الاستخدام الكامل', kind: 'tool', tool: 'howto' },
  { id: 'faq', icon: '💬', title: 'الأسئلة الشائعة', kind: 'tool', tool: 'faq' },
  { id: 'about', icon: 'ℹ️', title: 'عن البوت', kind: 'tool', tool: 'about' },
  { id: 'contact', icon: '📮', title: 'تواصل مع المطور', kind: 'tool', tool: 'contact' },
  { id: 'tips', icon: '💡', title: 'نصائح للتحميل السريع', kind: 'tool', tool: 'tips' },
  { id: 'send_link', icon: '🚀', title: 'أرسل الرابط مباشرة الآن', kind: 'tool', tool: 'sendlink' },
  { id: 'back_main', icon: '🏠', title: 'العودة للقائمة الرئيسية', kind: 'tool', tool: 'home' },
  { id: 'refresh', icon: '🔄', title: 'تحديث القائمة', kind: 'tool', tool: 'refresh' },
  { id: 'share', icon: '📤', title: 'شارك البوت مع أصدقائك', kind: 'tool', tool: 'share' },
  { id: 'language', icon: '🌍', title: 'معلومات اللغة والدعم', kind: 'tool', tool: 'lang' },
  { id: 'privacy', icon: '🔒', title: 'الخصوصية والأمان', kind: 'tool', tool: 'privacy' },
  { id: 'status', icon: '🟢', title: 'حالة البوت الآن', kind: 'tool', tool: 'status' },
];

export function userEntryById(id) {
  return USER_ENTRIES.find((e) => e.id === id) || null;
}
