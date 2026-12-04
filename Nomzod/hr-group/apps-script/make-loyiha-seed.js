// Demo rejimi uchun ../js/loyiha-seed.js ni HRGroup.gs dagi loyihaSeedData_() dan qayta yaratadi.
// Ishlatish (faqat loyihaSeedData_ o'zgargandan keyin kerak):  node apps-script/make-loyiha-seed.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'HRGroup.gs'), 'utf8');
const m = /function loyihaSeedData_\(\) \{[\s\S]*?\n\}\n/.exec(src);
if (!m) throw new Error('loyihaSeedData_ topilmadi');
const data = new Function(m[0] + '\nreturn loyihaSeedData_();')();
const head = "/* HR Group — Shartnoma ishlari boshlang'ich ma'lumotlari (bosqichlar va ishlar). AVTOMATIK YARATILGAN: apps-script/HRGroup.gs dagi loyihaSeedData_() dan. Qo'lda tahrirlamang. */\n";
fs.writeFileSync(path.join(__dirname, '..', 'js', 'loyiha-seed.js'), head + 'window.HRG_LOYIHA_SEED = ' + JSON.stringify(data) + ';\n');
console.log('js/loyiha-seed.js yozildi:', data.bosqichlar.length, 'bosqich,', data.ishlar.length, 'ish');
