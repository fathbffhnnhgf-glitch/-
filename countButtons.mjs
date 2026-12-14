// سكربت عدّ أزرار المستخدم والمطور - npm run count
import { USER_ENTRIES } from './userEntries.js';
import { ADMIN_SECTIONS, ADMIN_ACTIONS } from './adminSections.js';

console.log('أزرار المستخدم: ' + USER_ENTRIES.length);
console.log('أقسام المطور: ' + ADMIN_SECTIONS.length);
console.log('أزرار المطور: ' + ADMIN_ACTIONS.length);
if (USER_ENTRIES.length >= 50) console.log('✅ أزرار المستخدم >= 50');
else {
  console.log('❌ أزرار المستخدم أقل من 50');
  process.exit(1);
}
if (ADMIN_ACTIONS.length >= 100) console.log('✅ أزرار المطور >= 100');
else {
  console.log('❌ أزرار المطور أقل من 100');
  process.exit(1);
}
