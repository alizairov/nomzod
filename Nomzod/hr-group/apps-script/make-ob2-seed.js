// Demo rejimi uchun ../js/ob2-seed.js ni HRGroup.gs dagi ob2SeedData_() (Avto Akbar) va ob3SavodSeedData_() (Savod: call centre TP-0007, administrator TP-0006) dan qayta yaratadi
// (Onboarding 2.0: kontent, kunlar, nazorat, qo'shimcha testlar, qo'shimcha shablonlar, ob5Tasks_() dan yangi shablon vazifalari).
// Ishlatish (faqat ob2SeedData_ yoki ob3SavodSeedData_ o'zgargandan keyin kerak):  node apps-script/make-ob2-seed.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'HRGroup.gs'), 'utf8');
function grab(name) { const m = new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}\\n').exec(src); if (!m) throw new Error(name + ' topilmadi'); return m[0]; }
const both = new Function(['ob4Kit_', 'ob4Plat_', 'ob4Avto_', 'ob4Savod_', 'ob5Tasks_'].map(grab).join('\n') + '\n' + grab('ob2SeedData_') + '\n' + grab('ob3SavodSeedData_') +
  '\nreturn { a: ob2SeedData_({ tpl: "TP-0001", test: { yoriqnoma: "TS-0001", mahsulot: "TS-0002" }, stamp: "" }), s: ob3SavodSeedData_({ tplCC: "TP-0007", tplAdmin: "TP-0006", stamp: "" }),' +
  ' t: ob5Tasks_({ avto: "TP-0001", cc: "TP-0007", ad: "TP-0006" }) };')();
const data = both.a, sav = both.s;
data.tpl = sav.tpl;
data.ttasks = both.t;   // ob5Qoshimcha() qo'shadigan shablon vazifalari (tayyorgarlik ro'yxati, 60/90-kun uchrashuvlari): demo shu bilan to'ldiriladi
['tests', 'kont', 'kun', 'naz'].forEach(k => {
  const ids = new Set(sav[k].map(x => x.id));
  data[k] = data[k].filter(x => !ids.has(x.id)).concat(sav[k]);   // bir xil id (masalan, KN-0003) bo'lsa Savod versiyasi ustun
});
const head = "/* HR Group — Onboarding 2.0 boshlang'ich ma'lumotlari (demo rejimi uchun). AVTOMATIK YARATILGAN: apps-script/HRGroup.gs dagi ob2SeedData_() va ob3SavodSeedData_() dan. Qo'lda tahrirlamang. */\n";
fs.writeFileSync(path.join(__dirname, '..', 'js', 'ob2-seed.js'), head + 'window.HRG_OB2_SEED = ' + JSON.stringify(data) + ';\n');
console.log('js/ob2-seed.js yozildi:', data.tests.length, 'test,', data.kont.length, 'kontent,', data.kun.length, 'kun,', data.naz.length, 'nazorat,', data.tpl.length, 'shablon,', data.ttasks.length, 'yangi shablon vazifasi');
