/**
 * Xodimlar anketasi — Google Apps Script web app.
 * CONTAINER-BOUND skript: jadvalga bog'langan, ID kerak emas.
 *
 * ULASH TARTIBI:
 * 1. Yangi Google Sheet yarating (masalan, "Xodimlar bazasi").
 * 2. Jadvalda Extensions > Apps Script ni oching, shu fayl mazmunini o'sha yerga qo'ying va saqlang.
 * 3. Funksiyalar ro'yxatidan setup ni tanlab, bir marta Run bosing (ruxsat bering). "Xodimlar" varag'i tayyor bo'ladi.
 *    (Keyin jadvalda "HR baza" > "Jadvalni sozlash" menyusi ham paydo bo'ladi.)
 * 4. (Ixtiyoriy, Telegram xabari uchun) Project Settings > Script Properties: TELEGRAM_TOKEN va CHAT_ID.
 * 5. Deploy > New deployment > Web app. Execute as: Me; Who has access: Anyone. Deploy bosing.
 * 6. Olingan Web app URL ni xodim papkasidagi config.js faylida endpoint ga yozing:
 *    window.XODIM_CONFIG = { endpoint: "https://script.google.com/macros/s/.../exec" };
 * 7. Kod o'zgarsa: Deploy > Manage deployments > Edit > New version.
 *
 * Bir xil telefon raqami qayta yuborilsa, yangi qator qo'shilmaydi: eski qator yangilanadi
 * (№, HR izohi saqlanadi, Holat "Yangilandi" bo'ladi).
 */
var SHEET_NAME = 'Xodimlar';
var TZ = 'Asia/Tashkent';
var HEADERS = ['№', 'Yuborilgan sana', 'F.I.Sh', 'Jinsi', "Tug'ilgan sana", 'Telefon', 'Telegram', 'Kompaniya', 'Filial',
  "Bo'lim", 'Lavozim', 'Ishga kirgan sana', 'Ish kunlari', 'Ish vaqti', 'Tushlik vaqti', 'Grafik izohi', 'Holat', 'HR izohi'];
var COL = { NUM: 1, SENT: 2, PHONE: 6, STATUS: 17, NOTE: 18 };
var WIDTHS = [50, 130, 240, 80, 110, 140, 140, 160, 230, 170, 190, 120, 170, 120, 130, 220, 110, 240];
var STATUSES = ['Yangi', 'Tekshirildi', 'Xato bor'];
var COMPANIES = ["Savod O'quv Markazi", 'Avto Akbar'];
var DAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
var OTHER_BRANCH = "Boshqa (o'zim yozaman)";

function onOpen() {
  SpreadsheetApp.getUi().createMenu('HR baza').addItem('Jadvalni sozlash', 'setup').addToUi();
}

// Varaqni yaratadi/formatlaydi (qayta ishga tushirish xavfsiz, ma'lumot o'chmaydi)
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  var n = HEADERS.length;
  sh.getRange(1, 1, 1, n).setValues([HEADERS])
    .setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#131815')
    .setVerticalAlignment('middle').setWrap(true);
  sh.setRowHeight(1, 36);
  sh.setFrozenRows(1);
  for (var i = 0; i < n; i++) sh.setColumnWidth(i + 1, WIDTHS[i]);
  var rows = Math.max(sh.getMaxRows() - 1, 1);
  var rule = SpreadsheetApp.newDataValidation().requireValueInList(STATUSES.concat(['Yangilandi']), true).setAllowInvalid(true).build();
  sh.getRange(2, COL.STATUS, rows, 1).setDataValidation(rule);
  return sh;
}

function getSheet_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sh || sh.getLastRow() < 1) sh = setup();
  return sh;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var p = (e && e.parameter) || {};
    if (p.website) return json_({ ok: true }); // spam-bot (honeypot)
    var d = parse_(p);
    if (d.error) return json_({ ok: false, error: d.error });
    var sh = getSheet_();
    var now = Utilities.formatDate(new Date(), TZ, 'dd.MM.yyyy HH:mm');
    // sanalar va telefon boshidagi ' — Sheets ularni sana/formula deb o'zgartirmasligi uchun (matn bo'lib qoladi)
    var row = [null, now, d.fullName, d.gender, "'" + d.birthDate, d.phone, d.telegram, d.company, d.branch,
      d.department, d.position, "'" + d.startDate, d.workDays, d.workTime, d.lunchTime, d.note];
    var updated = false, r = findByPhone_(sh, d.phone);
    if (r) {
      // yangilash: № va HR izohi saqlanadi, Holat -> Yangilandi
      sh.getRange(r, COL.SENT, 1, row.length - 1).setValues([row.slice(1)]);
      sh.getRange(r, COL.STATUS).setValue('Yangilandi');
      updated = true;
    } else {
      r = sh.getLastRow() + 1;
      row[0] = nextNum_(sh);
      row[COL.STATUS - 1] = 'Yangi';
      row[COL.NOTE - 1] = '';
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
    telegram: tg ? clean_('@' + tg) : '—', company: company,
    branch: clean_(branch === OTHER_BRANCH ? branchOther : branch), department: clean_(dep), position: clean_(pos),
    startDate: sd, workDays: days.join(', '),
    workTime: flexible ? 'Smenali' : ws + '–' + we,
    lunchTime: lunchTime,
    note: clean_(String(p.scheduleNote || '').replace(/\s+/g, ' ').trim().slice(0, 500)),
    phoneDigits: digits
  };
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
