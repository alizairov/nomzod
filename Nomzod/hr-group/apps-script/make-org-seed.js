// Demo rejimi uchun ../js/org-seed.js ni HRGroup.gs dagi orgSeedData_() dan qayta yaratadi.
// Ishlatish (faqat orgSeedData_ o'zgargandan keyin kerak):  node apps-script/make-org-seed.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'HRGroup.gs'), 'utf8');
const m = /function orgSeedData_\(\) \{[\s\S]*?\n\}\n/.exec(src);
const c = /var ORG_TAXMINIY = .*;\n/.exec(src);
const r = /var ORG_RANG = .*;\n/.exec(src);
const fr = /var ORG_REAL_FILIALLAR = .*;\n/.exec(src);
const fnames = ['orgNorm_', 'orgRealFilial_', 'orgYonalishDefault_'].map(n => new RegExp('function ' + n + '\\([\\s\\S]*?\\n\\}\\n|function ' + n + '\\(.*\\}\\n').exec(src));
if (!m || !c || !fr || fnames.some(x => !x)) throw new Error('orgSeedData_ yoki ORG_TAXMINIY topilmadi');
const data = new Function(c[0] + (r ? r[0] : '') + fr[0] + fnames.map(x => x[0]).join('\n') + m[0] + '\nreturn orgSeedData_();')();
const head = "/* HR Group — Tashkiliy tuzilma boshlang'ich (taxminiy) ma'lumotlari (demo rejimi uchun). AVTOMATIK YARATILGAN: apps-script/HRGroup.gs dagi orgSeedData_() dan. Qo'lda tahrirlamang. */\n";
fs.writeFileSync(path.join(__dirname, '..', 'js', 'org-seed.js'), head + 'window.HRG_ORG_SEED = ' + JSON.stringify(data) + ';\n');
console.log('js/org-seed.js yozildi:', data.filiallar.length, 'filial,', data.bolimlar.length, "bo'lim,", data.lavozimlar.length, 'lavozim');
