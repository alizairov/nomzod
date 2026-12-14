// Demo rejimi uchun ../js/ob2-seed.js ni HRGroup.gs dagi ob2SeedData_() dan qayta yaratadi (Onboarding 2.0: kontent, kunlar, nazorat, qo'shimcha testlar).
// Ishlatish (faqat ob2SeedData_ o'zgargandan keyin kerak):  node apps-script/make-ob2-seed.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'HRGroup.gs'), 'utf8');
const m = /function ob2SeedData_\(ctx\) \{[\s\S]*?\n\}\n/.exec(src);
if (!m) throw new Error('ob2SeedData_ topilmadi');
const data = new Function(m[0] + '\nreturn ob2SeedData_({ tpl: "TP-0001", test: { yoriqnoma: "TS-0001", mahsulot: "TS-0002" }, stamp: "" });')();
const head = "/* HR Group — Onboarding 2.0 boshlang'ich ma'lumotlari (demo rejimi uchun). AVTOMATIK YARATILGAN: apps-script/HRGroup.gs dagi ob2SeedData_() dan. Qo'lda tahrirlamang. */\n";
fs.writeFileSync(path.join(__dirname, '..', 'js', 'ob2-seed.js'), head + 'window.HRG_OB2_SEED = ' + JSON.stringify(data) + ';\n');
console.log('js/ob2-seed.js yozildi:', data.tests.length, 'test,', data.kont.length, 'kontent,', data.kun.length, 'kun,', data.naz.length, 'nazorat');
