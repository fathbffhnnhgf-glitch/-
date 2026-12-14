// اختبار محاكاة مسار /start الحقيقي بدون اتصال بتليجرام
import { sendStartMenu } from './userHandlers.js';
import { settingsStore } from './store.js';

const replies = [];
const mockCtx = {
  from: { id: 999, username: 'tester', first_name: 'Test' },
  callbackQuery: null,
  reply: async (text, extra) => {
    replies.push({ text, hasMarkup: !!(extra && extra.reply_markup) });
    return { message_id: 1 };
  },
  editMessageText: async () => {
    throw new Error('لا يوجد رسالة للتعديل (متوقع)');
  },
};

try {
  const text = settingsStore.getStartText();
  console.log('✅ getStartText تعمل، طول النص: ' + text.length);
  await sendStartMenu(mockCtx, false);
  console.log('✅ sendStartMenu نجحت. عدد الردود: ' + replies.length + ' | تحتوي أزرار: ' + replies[0].hasMarkup);
  if (replies[0].text.length === 0) throw new Error('نص فارغ');
  console.log('TEST_PASS');
} catch (error) {
  console.log('❌ فشل الاختبار: ' + error.stack);
  process.exit(1);
}
