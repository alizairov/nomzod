/**
 * Anketalar (Xodim + Ustoz/Instruktor) — Google Apps Script web app.
 * CONTAINER-BOUND skript: jadvalga bog'langan, ID kerak emas.
 *
 * IKKITA FORMA, BITTA WEB APP:
 * - Xodim anketasi (xodim/) — `form` parametri yo'q: ma'lumot "Xodimlar" varag'iga yoziladi.
 * - Ustoz va instruktorlar anketasi (ustoz/) — `form=ustoz` yuboradi: ma'lumot roliga qarab "Ustozlar"
 *   (Ustoz — Savod O'quv Markazi) yoki "Instruktorlar" (Avtoinstruktor — Avto Akbar) varag'iga yoziladi.
 *   Kompaniya serverda rolidan aniqlanadi. Xodimlar varag'iga bu forma yozmaydi.
 *
 * ULASH TARTIBI:
 * 1. Yangi Google Sheet yarating (masalan, "Xodimlar bazasi").
 * 2. Jadvalda Extensions > Apps Script ni oching, shu fayl mazmunini o'sha yerga qo'ying va saqlang.
 * 3. Funksiyalar ro'yxatidan setup ni tanlab, bir marta Run bosing (ruxsat bering). "Xodimlar", "Ustozlar" va
 *    "Instruktorlar" varaqlari tayyor bo'ladi. (Keyin jadvalda "HR baza" > "Jadvalni sozlash" menyusi ham paydo bo'ladi.)
 * 4. (Ixtiyoriy, Telegram xabari uchun) Project Settings > Script Properties: TELEGRAM_TOKEN va CHAT_ID.
 * 5. Deploy > New deployment > Web app. Execute as: Me; Who has access: Anyone. Deploy bosing.
 * 6. Olingan Web app URL ni xodim/config.js va ustoz/config.js fayllarida endpoint ga yozing (ikkalasida bir xil):
 *    window.XODIM_CONFIG = { endpoint: "https://script.google.com/macros/s/.../exec" };
 * 7. Kod o'zgarsa: Deploy > Manage deployments > Edit > New version.
 *
 * Bir xil telefon raqami qayta yuborilsa, yangi qator qo'shilmaydi: eski qator yangilanadi.
 * "Xodimlar" da № va HR izohi saqlanadi, Holat "Yangilandi" bo'ladi. "Ustozlar"/"Instruktorlar" da
 * telefon bo'yicha o'sha varaqdagi qator yangilanadi.
 * setup() qayta ishga tushirilsa ma'lumot o'chmaydi va ustun qo'shmaydi/o'chirmaydi.
 */
var SHEET_NAME = 'Xodimlar';
// Jadval ID'si (havoladagi /d/ dan keyingi qism). Skript jadvalga bog'langan bo'lsa ham, alohida bo'lsa ham ishlaydi.
// Boshqa jadvalga ko'chirilsa, shu ID ni almashtiring.
var SPREADSHEET_ID = '1WH7pX8xe163V2J-NJjtQR0I2w17IpaV4eRAjPx-sdYI';
function ss_() { return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(SPREADSHEET_ID); }
var TZ = 'Asia/Tashkent';
var HEADERS = ['№', 'Yuborilgan sana', 'F.I.Sh', 'Jinsi', "Tug'ilgan sana", 'Telefon', 'Telegram', 'Yashash tumani', 'Oilaviy holati', 'Farzandlar soni', 'Talaba', 'Kompaniya', 'Filial',
  "Bo'lim", 'Lavozim', 'Ishga kirgan sana', 'Ish kunlari', 'Ish vaqti', 'Tushlik vaqti', 'Grafik izohi', 'Holat', 'HR izohi'];
var COL = { NUM: 1, SENT: 2, PHONE: 6, STATUS: 21, NOTE: 22 };
var WIDTHS = [50, 130, 240, 80, 110, 140, 140, 170, 110, 110, 260, 160, 230, 170, 190, 120, 170, 120, 130, 220, 110, 240];
var STATUSES = ['Yangi', 'Tekshirildi', 'Xato bor'];
var COMPANIES = ["Savod O'quv Markazi", 'Avto Akbar'];
var DAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
var DISTRICTS = ['Bektemir', 'Chilonzor', 'Mirobod', "Mirzo Ulug'bek", 'Olmazor', 'Sergeli', 'Shayxontohur', 'Uchtepa', 'Yakkasaroy', 'Yangihayot', 'Yashnobod', 'Yunusobod'];
var DIST_OUT = ['Toshkent viloyati', 'Boshqa viloyat'];
var MARITAL = ['Oilali', 'Oilasiz'];
var YEARS = ['1', '2', '3', '4', '5', 'Magistratura'];
var FORMS = ['Kunduzgi', 'Kechki', 'Sirtqi', 'Masofaviy'];
var OTHER_BRANCH = "Boshqa (o'zim yozaman)";

var ROLE_TYPES = ['Ustoz', 'Avtoinstruktor'];
var ROLE_COMPANY = { 'Ustoz': "Savod O'quv Markazi", 'Avtoinstruktor': 'Avto Akbar' };

// Rolga xos varaqlar. Telefon ustuni — 3 (Yuborilgan sana, F.I.Sh, Telefon, ...)
var ROLE_PHONE_COL = 3;
var ROLE_SHEETS = {
  'Ustoz': {
    name: 'Ustozlar',
    headers: ['Yuborilgan sana', 'F.I.Sh', 'Telefon', 'Kompaniya', 'Filial', 'Fanlar', "Ma'lumoti", "O'qigan joyi va mutaxassisligi", 'Tugatgan yili', 'Pedagogik tajriba',
      'Sertifikatlar', 'Metodika treningi', 'Yosh toifalari', 'Darajalar', 'Guruhlar soni', 'Haftalik soat', 'Dars formati', 'Bandlik turi', 'Boshqa joyda dars beradi'],
    widths: [130, 240, 140, 160, 230, 200, 140, 260, 100, 130, 260, 130, 200, 160, 100, 100, 110, 130, 150]
  },
  'Avtoinstruktor': {
    name: 'Instruktorlar',
    headers: ['Yuborilgan sana', 'F.I.Sh', 'Telefon', 'Kompaniya', 'Filial', "O'qitadigan toifalar", 'Guvohnoma toifalari', 'Haydovchilik staji', 'Instruktorlik tajribasi',
      'Guvohnoma/sertifikat', 'Nima o\'qitadi', "O'qitish tili", "O'quv mashinasi"],
    widths: [130, 240, 140, 160, 230, 170, 160, 140, 150, 280, 140, 130, 130]
  }
};
var T_SUBJECTS = ['Arab tili', "Qur'on (tajvid)", 'Ingliz tili'];
var T_EDU = ['Oliy', 'Tugallanmagan oliy', "O'rta maxsus", "O'rta"];
var T_EXP = ['1 yilgacha', '1–3 yil', '3–5 yil', '5–10 yil', '10 yildan ortiq'];
var T_AGES = ['Bolalar (7–12)', "O'smirlar (13–17)", 'Kattalar'];
var T_LEVELS = ["Boshlang'ich", "O'rta", 'Yuqori'];
var T_FORMAT = ['Oflayn', 'Onlayn', 'Ikkalasi'];
var T_EMPL = ["To'liq stavka", 'Yarim stavka', 'Soatbay'];
var YES_NO = ['Ha', "Yo'q"];
var I_TEACH = ['B', 'BC', 'C'];
var I_LIC = ['A', 'B', 'BC', 'C', 'D', 'CE'];
var I_DRIVE = ['3 yilgacha', '3–5 yil', '5–10 yil', '10–20 yil', '20 yildan ortiq'];
var I_INSTR = ['1 yilgacha', '1–3 yil', '3–5 yil', '5 yildan ortiq'];
var I_WHAT = ['Amaliyot (haydash)', 'Nazariya', 'Ikkalasi'];
var I_LANGS = ["O'zbek", 'Rus'];
var I_CAR = ['Kompaniyaniki', "O'ziniki"];

function onOpen() {
  SpreadsheetApp.getUi().createMenu('HR baza').addItem('Jadvalni sozlash', 'setup').addToUi();
}

// Sarlavha qatorini bir xil uslubda yozadi (qayta ishga tushirish xavfsiz)
function styleHeader_(sh, headers, widths) {
  var n = headers.length;
  sh.getRange(1, 1, 1, n).setValues([headers])
    .setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#131815')
    .setVerticalAlignment('middle').setWrap(true);
  sh.setRowHeight(1, 36);
  sh.setFrozenRows(1);
  for (var i = 0; i < n; i++) sh.setColumnWidth(i + 1, widths[i]);
}

// Rolga xos varaqni oladi; yo'q bo'lsa (yoki bo'sh bo'lsa) yaratib sarlavhalarini yozadi
function roleSheet_(def) {
  var ss = ss_();
  var sh = ss.getSheetByName(def.name) || ss.insertSheet(def.name);
  if (sh.getLastRow() < 1) styleHeader_(sh, def.headers, def.widths);
  return sh;
}

// Varaqlarni yaratadi/formatlaydi (qayta ishga tushirish xavfsiz, ma'lumot o'chmaydi, ustun qo'shmaydi/o'chirmaydi)
function setup() {
  var ss = ss_();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  styleHeader_(sh, HEADERS, WIDTHS);
  var rows = Math.max(sh.getMaxRows() - 1, 1);
  var rule = SpreadsheetApp.newDataValidation().requireValueInList(STATUSES.concat(['Yangilandi']), true).setAllowInvalid(true).build();
  sh.getRange(2, COL.STATUS, rows, 1).setDataValidation(rule);
  roleSheet_(ROLE_SHEETS['Ustoz']);
  roleSheet_(ROLE_SHEETS['Avtoinstruktor']);
  return sh;
}

function getSheet_() {
  var sh = ss_().getSheetByName(SHEET_NAME);
  if (!sh || sh.getLastRow() < 1) sh = setup();
  return sh;
}

// Rolga xos qatorni yozadi: telefon bo'yicha mavjud qator yangilanadi, yo'qsa qo'shiladi
function writeRole_(d, now) {
  var def = ROLE_SHEETS[d.roleType];
  if (!def || !d.role) return false;
  var sh = roleSheet_(def);
  var row = [now, d.fullName, d.phone, d.company, d.branch].concat(d.role);
  var last = sh.getLastRow(), want = String(d.phoneDigits), r = 0;
  if (last >= 2) {
    var vals = sh.getRange(2, ROLE_PHONE_COL, last - 1, 1).getValues();
    for (var i = vals.length - 1; i >= 0; i--) {
      var v = String(vals[i][0]).replace(/\D/g, '');
      if (v.indexOf('998') === 0) v = v.slice(3);
      if (v === want) { r = i + 2; break; }
    }
  }
  var updated = !!r;
  if (!r) r = last + 1;
  sh.getRange(r, 1, 1, row.length).setValues([row]);
  return updated;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var p = (e && e.parameter) || {};
    if (p.website) return json_({ ok: true }); // spam-bot (honeypot)
    if (p.form === 'ustoz') return roleFlow_(p);
    var d = parse_(p);
    if (d.error) return json_({ ok: false, error: d.error });
    var sh = getSheet_();
    var now = Utilities.formatDate(new Date(), TZ, 'dd.MM.yyyy HH:mm');
    // sanalar va telefon boshidagi ' — Sheets ularni sana/formula deb o'zgartirmasligi uchun (matn bo'lib qoladi)
    var row = [null, now, d.fullName, d.gender, "'" + d.birthDate, d.phone, d.telegram, d.district, d.marital, d.kids, d.student, d.company, d.branch,
      d.department, d.position, "'" + d.startDate, d.workDays, d.workTime, d.lunchTime, d.note];
    // bitta o'qish: № va telefon ustunlari (A..F) — takrorni topish va keyingi № uchun
    var last = sh.getLastRow(), want = String(d.phone).replace(/\D/g, ''), r = 0, max = 0;
    if (last >= 2) {
      var vals = sh.getRange(2, 1, last - 1, COL.PHONE).getValues();
      for (var i = 0; i < vals.length; i++) {
        var n = Number(vals[i][COL.NUM - 1]); if (n > max) max = n;
        if (String(vals[i][COL.PHONE - 1]).replace(/\D/g, '') === want) r = i + 2;
      }
    }
    var updated = !!r;
    if (r) {
      // yangilash: № va HR izohi saqlanadi, Holat -> Yangilandi (bitta yozish)
      row.push('Yangilandi');
      sh.getRange(r, COL.SENT, 1, row.length - 1).setValues([row.slice(1)]);
    } else {
      r = last + 1;
      row[0] = max + 1;
      row.push('Yangi');
      sh.getRange(r, 1, 1, row.length).setValues([row]);
    }
    notifyTelegram_(d, updated);
    return json_({ ok: true, updated: updated });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

// Ustoz / instruktor anketasi: tekshiradi va rolga mos varaqqa yozadi (Xodimlar varag'iga tegmaydi)
function roleFlow_(p) {
  var d = parseRoleForm_(p);
  if (d.error) return json_({ ok: false, error: d.error });
  var now = Utilities.formatDate(new Date(), TZ, 'dd.MM.yyyy HH:mm');
  var updated = writeRole_(d, now);
  notifyRoleTelegram_(d, updated);
  return json_({ ok: true, updated: updated });
}

function parseRoleForm_(p) {
  var s = function (k, max) { return String(p[k] || '').replace(/\s+/g, ' ').trim().slice(0, max || 200); };
  var fullName = s('fullName', 120), roleType = s('roleType', 20);
  var branch = s('branch', 120), branchOther = s('branchOther', 120);
  var digits = String(p.phone || '').replace(/\D/g, '');
  if (digits.indexOf('998') === 0) digits = digits.slice(3);
  if (fullName.split(' ').length < 2) return { error: 'F.I.Sh noto\'g\'ri' };
  if (digits.length !== 9) return { error: 'Telefon noto\'g\'ri' };
  if (ROLE_TYPES.indexOf(roleType) < 0) return { error: 'Lavozim turi noto\'g\'ri' };
  if (!branch) return { error: 'Filial kiritilmagan' };
  if (branch === OTHER_BRANCH && !branchOther) return { error: 'Filial nomi kiritilmagan' };
  var rr = parseRole_(p, roleType);
  if (rr.error) return { error: rr.error };
  var pretty = digits.slice(0, 2) + ' ' + digits.slice(2, 5) + ' ' + digits.slice(5, 7) + ' ' + digits.slice(7, 9);
  return {
    fullName: clean_(fullName), phone: "'+998 " + pretty, phoneDigits: digits, roleType: roleType,
    company: ROLE_COMPANY[roleType],
    branch: clean_(branch === OTHER_BRANCH ? branchOther : branch),
    role: rr.values
  };
}

function notifyRoleTelegram_(d, updated) {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('TELEGRAM_TOKEN');
  var chat = props.getProperty('CHAT_ID');
  if (!token || !chat) return;
  var text = (updated ? 'Ustoz/instruktor anketasi yangilandi' : 'Yangi ustoz/instruktor anketasi') + '\n\n' +
    'F.I.Sh: ' + d.fullName + '\nTelefon: ' + String(d.phone).replace(/^'/, '') +
    '\nLavozim turi: ' + d.roleType + '\nKompaniya: ' + d.company + '\nFilial: ' + d.branch;
  try {
    UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'post', contentType: 'application/json',
      payload: JSON.stringify({ chat_id: chat, text: text }), muteHttpExceptions: true
    });
  } catch (e) {}
}

function doGet() {
  return json_({ ok: true, service: 'Xodimlar anketasi' });
}

// Kiruvchi ma'lumotni tekshiradi va jadval formatiga keltiradi
function parse_(p) {
  var s = function (k, max) { return String(p[k] || '').replace(/\s+/g, ' ').trim().slice(0, max || 200); };
  var fullName = s('fullName', 120), gender = s('gender', 10), company = s('company', 120);
  var branch = s('branch', 120), branchOther = s('branchOther', 120), dep = s('department', 120), pos = s('position', 120);
  var digits = String(p.phone || '').replace(/\D/g, '');
  if (digits.indexOf('998') === 0) digits = digits.slice(3);
  var tg = s('telegram', 60).replace(/^@+/, '');
  var bd = dateOut_(p.birthDate), sd = dateOut_(p.startDate);
  var days = String(p.workDays || '').split(',').map(function (x) { return x.trim(); }).filter(function (x) { return DAYS.indexOf(x) >= 0; });
  days.sort(function (a, b) { return DAYS.indexOf(a) - DAYS.indexOf(b); });
  var flexible = p.flexible === '1' || p.flexible === 'true';
  var ws = String(p.workStart || '').trim(), we = String(p.workEnd || '').trim();
  var T = /^([01]\d|2[0-3]):[0-5]\d$/;
  var lunchNone = p.lunchNone === '1' || p.lunchNone === 'true';
  var ls = String(p.lunchStart || '').trim(), le = String(p.lunchEnd || '').trim();

  if (fullName.split(' ').length < 2) return { error: 'F.I.Sh noto\'g\'ri' };
  if (gender !== 'Erkak' && gender !== 'Ayol') return { error: 'Jinsi noto\'g\'ri' };
  if (!bd) return { error: "Tug'ilgan sana noto'g'ri" };
  if (digits.length !== 9) return { error: 'Telefon noto\'g\'ri' };
  if (tg && !/^[A-Za-z0-9_]{5,32}$/.test(tg)) return { error: 'Telegram noto\'g\'ri' };
  var coList = company.split(',').map(function (x) { return x.trim(); }).filter(String);
  if (!coList.length || coList.some(function (x) { return COMPANIES.indexOf(x) < 0; })) return { error: 'Kompaniya noto\'g\'ri' };
  company = coList.join(', ');
  if (!branch) return { error: 'Filial kiritilmagan' };
  if (branch === OTHER_BRANCH && !branchOther) return { error: 'Filial nomi kiritilmagan' };
  if (!dep || !pos) return { error: "Bo'lim yoki lavozim kiritilmagan" };
  if (!sd) return { error: 'Ishga kirgan sana noto\'g\'ri' };
  if (!days.length) return { error: 'Ish kunlari tanlanmagan' };
  if (!flexible && (!T.test(ws) || !T.test(we) || ws === we)) return { error: 'Ish vaqti noto\'g\'ri' };
  // yashash joyi va oila
  var distRaw = s('district', 160), distOther = '', distBase = distRaw;
  var di = distRaw.indexOf(' — ');
  if (di >= 0) { distBase = distRaw.slice(0, di).trim(); distOther = distRaw.slice(di + 3).trim(); }
  var district;
  if (DISTRICTS.indexOf(distBase) >= 0 && di < 0) district = distBase;
  else if (DIST_OUT.indexOf(distBase) >= 0) {
    if (distOther.length < 2) return { error: 'Tuman yoki shahar nomi kiritilmagan' };
    district = distBase + ' — ' + distOther;
  } else return { error: 'Yashash tumani noto\'g\'ri' };
  var marital = s('marital', 20);
  if (MARITAL.indexOf(marital) < 0) return { error: 'Oilaviy holati noto\'g\'ri' };
  var kidsRaw = String(p.kids === undefined ? '' : p.kids).trim();
  if (!/^\d{1,2}$/.test(kidsRaw) || Number(kidsRaw) > 15) return { error: 'Farzandlar soni noto\'g\'ri' };
  var kids = Number(kidsRaw);
  var studentRaw = s('student', 10), student;
  if (studentRaw === "Yo'q") student = "Yo'q";
  else if (studentRaw === 'Ha') {
    var sp = s('studyPlace', 120), sy = s('studyYear', 20), sf = s('studyForm', 20);
    if (sp.length < 2) return { error: "O'qish joyi kiritilmagan" };
    if (YEARS.indexOf(sy) < 0) return { error: 'Kurs noto\'g\'ri' };
    if (FORMS.indexOf(sf) < 0) return { error: "Ta'lim shakli noto'g'ri" };
    student = 'Ha — ' + sp + ', ' + (sy === 'Magistratura' ? 'magistratura' : sy + '-kurs') + ', ' + sf.toLowerCase();
  } else return { error: 'Talaba maydoni noto\'g\'ri' };
  var lunchTime = '—';
  if (lunchNone) lunchTime = 'Belgilanmagan';
  else if (ls || le || !flexible) {
    if (!T.test(ls) || !T.test(le) || le <= ls) return { error: 'Tushlik vaqti noto\'g\'ri' };
    if (!flexible && ws < we && (ls < ws || le > we)) return { error: 'Tushlik vaqti ish vaqti ichida bo\'lishi kerak' };
    lunchTime = ls + '–' + le;
  }

  var pretty = digits.slice(0, 2) + ' ' + digits.slice(2, 5) + ' ' + digits.slice(5, 7) + ' ' + digits.slice(7, 9);
  return {
    fullName: clean_(fullName), gender: gender, birthDate: bd, phone: "'+998 " + pretty,
    telegram: tg ? clean_('@' + tg) : '—',
    district: clean_(district), marital: marital, kids: kids, student: clean_(student), company: company,
    branch: clean_(branch === OTHER_BRANCH ? branchOther : branch), department: clean_(dep), position: clean_(pos),
    startDate: sd, workDays: days.join(', '),
    workTime: flexible ? 'Smenali' : ws + '–' + we,
    lunchTime: lunchTime,
    note: clean_(String(p.scheduleNote || '').replace(/\s+/g, ' ').trim().slice(0, 500)),
    phoneDigits: digits
  };
}

// Ro'yxat maydoni (vergul bilan ajratilgan) tekshiriladi. allowed — ruxsat etilgan qiymatlar;
// withOther=true bo'lsa, ro'yxatda yo'q bitta qiymat ("Boshqa" o'rniga yozilgan matn) ham qabul qilinadi.
// Natija: { list: [...] } yoki null (xato)
function pickList_(raw, allowed, withOther) {
  var items = String(raw || '').split(',').map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(String);
  var known = [], other = [];
  items.forEach(function (x) {
    var idx = allowed.indexOf(x);
    if (idx >= 0) { if (known.indexOf(x) < 0) known.push(x); }
    else if (other.indexOf(x) < 0) other.push(x);
  });
  if (!known.length && !other.length) return null;
  if (other.length && (!withOther || other.length > 1 || other[0].length < 1 || other[0].length > 60)) return null;
  known.sort(function (a, b) { return allowed.indexOf(a) - allowed.indexOf(b); });
  return { list: known.concat(other) };
}

// Rolga xos maydonlarni tekshiradi. Natija: { values: [...] } (varaq ustunlari tartibida, F.I.Sh dan keyingi qismi) yoki { error }
function parseRole_(p, roleType) {
  var norm = function (v) { return String(v === undefined || v === null ? '' : v).replace(/[ʻʼ‘’`´]/g, "'").replace(/\s+/g, ' ').trim(); };
  var one = function (k, allowed) { var v = norm(p[k]); return allowed.indexOf(v) >= 0 ? v : null; };
  var np = {};
  Object.keys(p).forEach(function (k) { np[k] = norm(p[k]); });
  var q = function (k, allowed, other) { return pickList_(np[k], allowed, other); };
  var txt = function (k, max) { return clean_(norm(p[k]).slice(0, max)) || '—'; };
  var bad = function (m) { return { error: m }; };
  if (roleType === 'Ustoz') {
    var subj = q('t_subjects', T_SUBJECTS, true); if (!subj) return bad('Fanlar noto\'g\'ri');
    var edu = one('t_education', T_EDU); if (!edu) return bad("Ma'lumot noto'g'ri");
    var place = norm(p.t_studyPlace).slice(0, 120);
    if (edu !== "O'rta" && place.length < 2) return bad("O'qigan joyi kiritilmagan");
    if (edu === "O'rta") place = '';
    var gy = norm(p.t_gradYear), cy = new Date().getFullYear();
    if (!gy) { if (edu !== 'Tugallanmagan oliy') return bad('Tugatgan yil kiritilmagan'); }
    else if (!/^\d{4}$/.test(gy) || Number(gy) < 1960 || Number(gy) > cy) return bad('Tugatgan yil noto\'g\'ri');
    var exp = one('t_experience', T_EXP); if (!exp) return bad('Pedagogik tajriba noto\'g\'ri');
    var mt = one('t_methodTraining', YES_NO); if (!mt) return bad('Metodika treningi noto\'g\'ri');
    var ages = q('t_ageGroups', T_AGES, false); if (!ages) return bad('Yosh toifalari noto\'g\'ri');
    var lev = q('t_levels', T_LEVELS, false); if (!lev) return bad('Darajalar noto\'g\'ri');
    var gr = norm(p.t_groups), wh = norm(p.t_weeklyHours);
    if (!/^\d{1,2}$/.test(gr) || Number(gr) > 30) return bad('Guruhlar soni noto\'g\'ri');
    if (!/^\d{1,2}$/.test(wh) || Number(wh) < 1 || Number(wh) > 60) return bad('Haftalik soat noto\'g\'ri');
    var fmt = one('t_format', T_FORMAT); if (!fmt) return bad('Dars formati noto\'g\'ri');
    var emp = one('t_employment', T_EMPL); if (!emp) return bad('Bandlik turi noto\'g\'ri');
    var oj = one('t_otherJob', YES_NO); if (!oj) return bad('Boshqa joyda dars berish maydoni noto\'g\'ri');
    return { values: [clean_(subj.list.join(', ')), edu, clean_(place) || '—', gy || '—', exp, txt('t_certs', 300), mt, ages.list.join(', '), lev.list.join(', '),
      Number(gr), Number(wh), fmt, emp, oj] };
  }
  var tc = q('i_teachCats', I_TEACH, true); if (!tc) return bad("O'qitadigan toifalar noto'g'ri");
  var lic = q('i_licenseCats', I_LIC, false); if (!lic) return bad('Guvohnoma toifalari noto\'g\'ri');
  var de = one('i_driveExp', I_DRIVE); if (!de) return bad('Haydovchilik staji noto\'g\'ri');
  var ie = one('i_instrExp', I_INSTR); if (!ie) return bad('Instruktorlik tajribasi noto\'g\'ri');
  var tw = one('i_teaches', I_WHAT); if (!tw) return bad('Nima o\'qitishi noto\'g\'ri');
  var lg = q('i_langs', I_LANGS, false); if (!lg) return bad("O'qitish tili noto'g'ri");
  var car = one('i_car', I_CAR); if (!car) return bad("O'quv mashinasi noto'g'ri");
  return { values: [clean_(tc.list.join(', ')), lic.list.join(', '), de, ie, txt('i_cert', 200), tw, lg.list.join(', '), car] };
}

// yyyy-mm-dd -> dd.MM.yyyy ('' agar noto'g'ri)
function dateOut_(v) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || '').trim());
  return m ? m[3] + '.' + m[2] + '.' + m[1] : '';
}

// Keyingi tartib raqami (mavjud eng katta № + 1)
function nextNum_(sh) {
  var last = sh.getLastRow(), max = 0;
  if (last >= 2) {
    sh.getRange(2, COL.NUM, last - 1, 1).getValues().forEach(function (v) { var n = Number(v[0]); if (n > max) max = n; });
  }
  return max + 1;
}

// Telefon bo'yicha mavjud qatorni topadi (qator raqami yoki 0)
function findByPhone_(sh, phone) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var want = String(phone).replace(/\D/g, '');
  var vals = sh.getRange(2, COL.PHONE, last - 1, 1).getValues();
  for (var i = vals.length - 1; i >= 0; i--) {
    if (String(vals[i][0]).replace(/\D/g, '') === want) return i + 2;
  }
  return 0;
}

// Formula sifatida o'qilmasligi va juda uzun bo'lmasligi uchun
function clean_(v) {
  v = String(v || '').slice(0, 2000);
  return /^[=+\-@]/.test(v) && v !== '—' ? "'" + v : v;
}

function notifyTelegram_(d, updated) {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('TELEGRAM_TOKEN');
  var chat = props.getProperty('CHAT_ID');
  if (!token || !chat) return;
  var text = (updated ? 'Xodim ma\'lumoti yangilandi' : 'Yangi xodim anketasi') + '\n\n' +
    'F.I.Sh: ' + d.fullName + '\nTelefon: ' + String(d.phone).replace(/^'/, '') +
    '\nTuman: ' + d.district + '\nOilaviy holati: ' + d.marital + '\nFarzandlar: ' + d.kids + '\nTalaba: ' + d.student +
    '\nKompaniya: ' + d.company + '\nFilial: ' + d.branch + "\nBo'lim: " + d.department + '\nLavozim: ' + d.position +
    '\nIsh vaqti: ' + d.workTime + '\nTushlik: ' + d.lunchTime;
  try {
    UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'post', contentType: 'application/json',
      payload: JSON.stringify({ chat_id: chat, text: text }), muteHttpExceptions: true
    });
  } catch (e) {}
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
