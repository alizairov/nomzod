// Demo rejimi uchun ../js/ob-seed.js ni HRGroup.gs dagi obSeedData_() dan qayta yaratadi.
// Ishlatish (faqat obSeedData_ o'zgargandan keyin kerak):  node apps-script/make-ob-seed.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'HRGroup.gs'), 'utf8');
const m = /function obSeedData_\(stamp\) \{[\s\S]*?\n\}\n/.exec(src);
if (!m) throw new Error('obSeedData_ topilmadi');
const data = new Function(m[0] + '\nreturn obSeedData_("");')();
const head = "/* HR Group — Onboarding boshlang'ich ma'lumotlari (demo rejimi uchun). AVTOMATIK YARATILGAN: apps-script/HRGroup.gs dagi obSeedData_() dan. Qo'lda tahrirlamang. */\n";
fs.writeFileSync(path.join(__dirname, '..', 'js', 'ob-seed.js'), head + 'window.HRG_OB_SEED = ' + JSON.stringify(data) + ';\n');
console.log('js/ob-seed.js yozildi:', data.tests.length, 'test,', data.templates.length, 'shablon,', data.tasks.length, 'vazifa');
