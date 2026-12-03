/**
 * HR Group — Savod · Avto Akbar HR platformasi. Google Apps Script backend (V8).
 * MUSTAQIL (standalone) skript: hech qaysi jadvalga bog'lanmagan. Jadval ID'lari Script Properties'da.
 *
 * ULASH TARTIBI (batafsil: ../README.md)
 * 1. script.google.com > Yangi loyiha. Shu fayl mazmunini Code.gs ga qo'ying, saqlang.
 * 2. Funksiyalar ro'yxatidan setup ni tanlab Run bosing, ruxsat bering. Ijro jurnalida (Execution log) login/parollar chiqadi.
 * 3. Deploy > New deployment > Web app. Execute as: Me; Who has access: Anyone. URL ni ../config.js ga yozing.
 * 4. Kod o'zgarsa: Deploy > Manage deployments > Edit > Version: New version (URL o'zgarmaydi).
 *
 * Script Properties (Project Settings): XODIMLAR_SHEET_ID, SOROV_SHEET_ID, PLATFORMA_SHEET_ID.
 * Xodimlar jadvali FAQAT O'QILADI. So'rovlar jadvaliga faqat 3 ta ustun yoziladi: Holat, Mas'ul HR, HR izohi.
 */

// ---------- Sozlamalar ----------
var DEFAULT_XODIMLAR_ID = '1WH7pX8xe163V2J-NJjtQR0I2w17IpaV4eRAjPx-sdYI';
var DEFAULT_SOROV_ID = '1tDLOX7l9OlblMeEhbXza3wdqvO1rCDhwlqHPe0d9QlM';
var TZ = 'Asia/Tashkent';
var TOKEN_TTL = 21600;        // sekund. CacheService maksimumi 6 soat.
var MAX_FAILS = 5, FAIL_WINDOW = 900;
var SHEET_XODIMLAR = 'Xodimlar', SHEET_SOROV = "So'rovlar", SHEET_SOZLAMALAR = 'Sozlamalar';

var STAGES = [
  { key: 'yangi', label: 'Yangi' }, { key: 'saralash', label: 'Saralash' }, { key: 'telefon', label: 'Telefon suhbat' },
  { key: 'suhbat', label: 'Suhbat' }, { key: 'sinov', label: 'Sinov / stajirovka' }, { key: 'taklif', label: 'Taklif' },
  { key: 'qabul', label: 'Ishga qabul qilindi' }, { key: 'zaxira', label: 'Zaxira' }, { key: 'rad', label: 'Rad etildi' }
];
var SOURCES = ['hh.uz', 'Telegram', 'OLX', 'Instagram', 'Tavsiya', "O'zi keldi", 'Boshqa'];
var TASK_STATUSES = [{ key: 'qilinadi', label: 'Qilinadi' }, { key: 'jarayonda', label: 'Jarayonda' }, { key: 'tekshiruvda', label: 'Tekshiruvda' }, { key: 'bajarildi', label: 'Bajarildi' }];
var VAC_STATUSES = ['Yangi', 'Ishda', 'Nomzodlar yuborildi', 'Suhbat bosqichida', 'Yopildi', "To'xtatildi", 'Bekor qilindi'];
var EMP_STATUSES = ['Faol', "Ta'tilda", 'Dekretda', 'Ishdan ketgan'];
var PRIORITIES = ['Past', 'Oddiy', 'Yuqori', 'Shoshilinch'];
var ROLES = ['admin', 'hr', 'rekruter'];
var COMPANIES = ['savod', 'avto'];

// Platforma jadvali varaqlari. Sarlavhadagi ' belgisi kalitda tushirib qoldiriladi (mas'ul -> masul).
var TABLES = {
  users: { name: 'Foydalanuvchilar', cols: ['login', 'ism', 'rol', 'parol_hash', 'salt', 'faol', 'yaratilgan', 'oxirgi_kirish'] },
  cand: { name: 'Nomzodlar', cols: ['id', 'yaratilgan', 'yangilangan', 'fio', 'telefon', 'telegram', 'kompaniya', 'filial', 'vakansiya_id', 'lavozim', 'manba', 'rezyume_link', 'bosqich', 'tartib', 'baho', "mas'ul", 'maosh_kutilmasi', 'izoh', 'rad_sababi', 'arxiv', 'ishga_chiqish_sana', 'bosqich_vaqt'] },
  hist: { name: 'Nomzod tarixi', cols: ['vaqt', 'nomzod_id', 'login', 'tur', 'dan', 'ga', 'matn'] },
  tasks: { name: 'Vazifalar', cols: ['id', 'yaratilgan', 'yangilangan', 'sarlavha', 'tavsif', "mas'ul", 'muddat', 'ustuvorlik', 'kompaniya', 'bogliq', 'holat', 'tartib', 'yaratgan'] },
  empst: { name: 'Xodim holatlari', cols: ['telefon_key', 'ish_holati', 'ketgan_sana', 'sabab', 'hr_izohi', 'yangilangan', 'kim'] },
  vachist: { name: 'Vakansiya tarixi', cols: ['vaqt', 'vakansiya_id', 'login', 'dan', 'ga'] },
  log: { name: 'Jurnal', cols: ['vaqt', 'login', 'action', 'tafsilot'] }
};

// ---------- Kirish nuqtalari ----------
function doGet() { return json_({ ok: true, service: 'HR Group' }); }

function doPost(e) {
  var lock = null;
  try {
    var raw = e && e.postData && e.postData.contents;
    if (!raw) return fail_resp_('BAD_REQUEST', "So'rov bo'sh keldi.");
    if (raw.length > 200000) return fail_resp_('BAD_REQUEST', "So'rov juda katta.");
    var req;
    try { req = JSON.parse(raw); } catch (x) { return fail_resp_('BAD_REQUEST', "Ma'lumot formati noto'g'ri."); }
    if (!req || typeof req !== 'object') return fail_resp_('BAD_REQUEST', "Ma'lumot formati noto'g'ri.");
    var def = ACTIONS[String(req.action || '')];
    if (!def) return fail_resp_('BAD_REQUEST', "Noma'lum amal.");
    var user = null;
    if (!def.pub) {
      user = auth_(req.token);
      if (def.roles.indexOf(user.rol) < 0) return fail_resp_('FORBIDDEN', "Bu amal uchun ruxsatingiz yo'q.");
    }
    if (def.write) { lock = LockService.getScriptLock(); lock.waitLock(20000); }
    var data = def.fn(user, req);
    return json_({ ok: true, data: data === undefined ? null : data });
  } catch (err) {
    if (err && err.hrg) return fail_resp_(err.hrg, err.message);
    try { console.error(err && err.stack || err); } catch (x) {}
    return fail_resp_('SERVER', 'Server xatosi. Keyinroq urinib ko\'ring.');
  } finally {
    try { if (lock) lock.releaseLock(); } catch (x) {}
  }
}

var ALL = ['admin', 'hr', 'rekruter'], HRADM = ['admin', 'hr'], ADM = ['admin'];
var ACTIONS = {
  'login': { pub: true, write: true, fn: aLogin_ },
  'logout': { roles: ALL, fn: aLogout_ },
  'me': { roles: ALL, fn: function (u) { return { user: pubUser_(u) }; } },
  'bootstrap': { roles: ALL, fn: aBootstrap_ },
  'candidates.list': { roles: ALL, fn: aCandList_ },
  'candidates.save': { roles: ALL, write: true, fn: aCandSave_ },
  'candidates.move': { roles: ALL, write: true, fn: aCandMove_ },
  'candidates.addNote': { roles: ALL, write: true, fn: aCandNote_ },
  'candidates.history': { roles: ALL, fn: aCandHistory_ },
  'candidates.events': { roles: ALL, fn: aCandEvents_ },
  'candidates.archive': { roles: ALL, write: true, fn: aCandArchive_ },
  'candidates.delete': { roles: HRADM, write: true, fn: aCandDelete_ },
  'vacancies.list': { roles: ALL, fn: aVacList_ },
  'vacancies.update': { roles: ALL, write: true, fn: aVacUpdate_ },
  'employees.list': { roles: HRADM, fn: aEmpList_ },
  'employees.updateStatus': { roles: HRADM, write: true, fn: aEmpStatus_ },
  'tasks.list': { roles: ALL, fn: aTaskList_ },
  'tasks.save': { roles: ALL, write: true, fn: aTaskSave_ },
  'tasks.move': { roles: ALL, write: true, fn: aTaskMove_ },
  'tasks.delete': { roles: ALL, write: true, fn: aTaskDelete_ },
  'users.list': { roles: ADM, fn: aUsersList_ },
  'users.add': { roles: ADM, write: true, fn: aUsersAdd_ },
  'users.resetPassword': { roles: ADM, write: true, fn: aUsersReset_ },
  'users.update': { roles: ADM, write: true, fn: aUsersUpdate_ },
  'journal.list': { roles: ADM, fn: aJournal_ }
};

// ---------- Umumiy yordamchilar ----------
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fail_resp_(code, msg) { return json_({ ok: false, error: msg, code: code }); }
function fail_(code, msg) { var e = new Error(msg); e.hrg = code; throw e; }
function bad_(msg) { fail_('BAD_REQUEST', msg); }
function str_(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max || 300); }
function txt_(v, max) { return String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, max || 3000); }
function pad_(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
function isDate_(v) { return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime()); }
function nowIso_() { return Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd'T'HH:mm:ssXXX"); }
function todayIso_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function props_() { return PropertiesService.getScriptProperties(); }
function sheetId_(prop, def) { return props_().getProperty(prop) || def || ''; }

// Sana -> yyyy-mm-dd. Date obyekti, "dd.mm.yyyy" (ixtiyoriy vaqt bilan), "yyyy-mm-dd" va Excel seriyasini tushunadi.
function normDate_(v) {
  if (isDate_(v)) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  if (typeof v === 'number' && isFinite(v) && v > 20000 && v < 80000) return normDate_(new Date(Math.round((v - 25569) * 86400000)));
  var s = String(v == null ? '' : v).trim().replace(/^'/, '');
  if (!s) return '';
  var m = /^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/.exec(s);
  if (m) return m[3] + '-' + pad_(m[2]) + '-' + pad_(m[1]);
  m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return m[1] + '-' + pad_(m[2]) + '-' + pad_(m[3]);
  return '';
}
function normDateTime_(v) {
  if (isDate_(v)) return Utilities.formatDate(v, TZ, "yyyy-MM-dd'T'HH:mm:ssXXX");
  var s = String(v == null ? '' : v).trim().replace(/^'/, '');
  var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/.exec(s);
  if (m) return m[3] + '-' + pad_(m[2]) + '-' + pad_(m[1]) + 'T' + pad_(m[4] || '0') + ':' + (m[5] || '00') + ':00+05:00';
  return s;
}
function daysDiff_(isoA, isoB) { // isoB - isoA (kun)
  var a = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoA), b = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoB);
  if (!a || !b) return null;
  return Math.round((Date.UTC(+b[1], +b[2] - 1, +b[3]) - Date.UTC(+a[1], +a[2] - 1, +a[3])) / 86400000);
}
function coKey_(s) {
  s = String(s || '').toLowerCase();
  var out = [];
  if (s.indexOf('savod') >= 0) out.push('savod');
  if (s.indexOf('avto') >= 0) out.push('avto');
  return out;
}
function phoneKey_(p) { var d = String(p || '').replace(/\D/g, ''); return d.length > 9 ? d.slice(-9) : d; }
function plain_(v) { return String(v == null ? '' : v).replace(/^'/, '').trim(); }
function num_(v) { var n = Number(String(v == null ? '' : v).replace(/[\s,]/g, '')); return isFinite(n) ? n : 0; }
function isHttp_(u) { return /^https?:\/\/[^\s]+$/i.test(u); }

// ---------- Platforma jadvallari ----------
function tkey_(h) { return h.replace(/'/g, ''); }
function platform_() {
  var id = props_().getProperty('PLATFORMA_SHEET_ID');
  if (!id) fail_('SERVER', "Tizim sozlanmagan: setup() ishga tushirilmagan.");
  return SpreadsheetApp.openById(id);
}
function tbl_(name) {
  var def = TABLES[name], ss = platform_();
  var sh = ss.getSheetByName(def.name);
  if (!sh) { sh = ss.insertSheet(def.name); writeHeader_(sh, def); }
  return { sh: sh, def: def, keys: def.cols.map(tkey_) };
}
function writeHeader_(sh, def) {
  var n = def.cols.length;
  if (sh.getMaxColumns() < n) sh.insertColumnsAfter(sh.getMaxColumns(), n - sh.getMaxColumns());
  sh.getRange(1, 1, 1, n).setValues([def.cols]).setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#131815');
  sh.setFrozenRows(1);
  sh.getRange(2, 1, Math.max(sh.getMaxRows() - 1, 1), n).setNumberFormat('@');
}
function cellStr_(v) {
  if (isDate_(v)) return Utilities.formatDate(v, TZ, "yyyy-MM-dd'T'HH:mm:ssXXX");
  return v == null ? '' : String(v);
}
function readAll_(t) {
  var last = t.sh.getLastRow();
  if (last < 2) return [];
  var vals = t.sh.getRange(2, 1, last - 1, t.keys.length).getValues(), out = [];
  for (var i = 0; i < vals.length; i++) {
    var o = { _r: i + 2 }, empty = true;
    for (var j = 0; j < t.keys.length; j++) { o[t.keys[j]] = cellStr_(vals[i][j]); if (vals[i][j] !== '') empty = false; }
    if (!empty) out.push(o);
  }
  return out;
}
function rowOf_(t, o) { return t.keys.map(function (k) { return o[k] == null ? '' : String(o[k]); }); }
function appendRow_(t, o) {
  var r = Math.max(t.sh.getLastRow(), 1) + 1;
  if (r > t.sh.getMaxRows()) t.sh.insertRowsAfter(t.sh.getMaxRows(), 200);
  var rng = t.sh.getRange(r, 1, 1, t.keys.length);
  rng.setNumberFormat('@'); rng.setValues([rowOf_(t, o)]);
  return r;
}
function writeRow_(t, r, o) {
  var rng = t.sh.getRange(r, 1, 1, t.keys.length);
  rng.setNumberFormat('@'); rng.setValues([rowOf_(t, o)]);
}
function deleteRow_(t, r) { t.sh.deleteRow(r); }
function strip_(o) { var c = {}; for (var k in o) if (k !== '_r') c[k] = o[k]; return c; }

function log_(user, action, detail) {
  try {
    appendRow_(tbl_('log'), { vaqt: nowIso_(), login: user ? user.login : '', action: action, tafsilot: String(detail || '').slice(0, 1000) });
  } catch (e) { /* jurnal xatosi asosiy amalni to'xtatmasin */ }
}
function nextId_(rows, prefix, field, width) {
  var max = 0;
  rows.forEach(function (r) { var m = new RegExp('^' + prefix + '(\\d+)$').exec(r[field || 'id']); if (m && +m[1] > max) max = +m[1]; });
  var s = String(max + 1); while (s.length < (width || 4)) s = '0' + s;
  return prefix + s;
}

// ---------- Parol va sessiya ----------
function hex_(bytes) {
  return bytes.map(function (b) { b = b < 0 ? b + 256 : b; return (b < 16 ? '0' : '') + b.toString(16); }).join('');
}
function hash_(salt, password) {
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + password, Utilities.Charset.UTF_8));
}
function randomHex_(n) {
  var s = '';
  while (s.length < n) s += Utilities.getUuid().replace(/-/g, '');
  return s.slice(0, n);
}
function randomPassword_() {
  var alpha = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', h = randomHex_(40), out = '';
  for (var i = 0; i < 10; i++) out += alpha.charAt(parseInt(h.substr(i * 4, 4), 16) % alpha.length);
  return out;
}
function pubUser_(u) {
  return { login: u.login, ism: u.ism, rol: u.rol, faol: u.faol === 'ha', yaratilgan: u.yaratilgan, oxirgi_kirish: u.oxirgi_kirish };
}
function findUser_(rows, login) {
  login = String(login || '').trim().toLowerCase();
  for (var i = 0; i < rows.length; i++) if (String(rows[i].login).toLowerCase() === login) return rows[i];
  return null;
}
function cache_() { return CacheService.getScriptCache(); }

function aLogin_(u, req) {
  var login = String(req.login || '').trim().toLowerCase(), pass = String(req.parol || '');
  if (!login || !pass) bad_('Login va parolni kiriting.');
  var ck = 'fail_' + login, c = cache_(), st = c.get(ck);
  var f = st ? JSON.parse(st) : { n: 0 };
  if (f.n >= MAX_FAILS) fail_('RATE_LIMIT', "Juda ko'p xato urinish. 15 daqiqadan keyin qayta urinib ko'ring.");
  var t = tbl_('users'), rows = readAll_(t), user = findUser_(rows, login);
  var ok = false;
  if (user) ok = hash_(user.salt, pass) === user.parol_hash;
  else hash_('x', pass); // vaqtni tenglashtirish
  if (!ok || user.faol !== 'ha') {
    f.n++; c.put(ck, JSON.stringify(f), FAIL_WINDOW);
    log_(null, 'login.xato', login);
    if (ok && user.faol !== 'ha') fail_('INACTIVE', "Hisob faol emas. Administratorga murojaat qiling.");
    fail_('BAD_LOGIN', "Login yoki parol noto'g'ri.");
  }
  c.remove(ck);
  var token = randomHex_(48);
  c.put('tok_' + token, user.login, TOKEN_TTL);
  user.oxirgi_kirish = nowIso_();
  var o = strip_(user); writeRow_(t, user._r, o);
  log_(user, 'login', '');
  return { token: token, user: pubUser_(user) };
}
function aLogout_(user, req) {
  cache_().remove('tok_' + String(req.token || ''));
  return true;
}
function auth_(token) {
  token = String(token || '');
  var login = token ? cache_().get('tok_' + token) : null;
  if (!login) fail_('UNAUTH', 'Sessiya tugagan. Qaytadan kiring.');
  var u = findUser_(readAll_(tbl_('users')), login);
  if (!u || u.faol !== 'ha') { cache_().remove('tok_' + token); fail_('UNAUTH', 'Hisob faol emas.'); }
  return u;
}

// ---------- Bootstrap ----------
function readLists_() {
  var empty = { companies: [], positions: {} };
  try {
    var ss = SpreadsheetApp.openById(sheetId_('SOROV_SHEET_ID', DEFAULT_SOROV_ID));
    var sh = ss.getSheetByName(SHEET_SOZLAMALAR);
    if (!sh || sh.getLastRow() < 2) return empty;
    var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues(), map = {}, order = [], pos = {};
    vals.forEach(function (r) {
      var id = str_(r[0]), name = str_(r[1]), br = str_(r[2]);
      if (id) {
        if (!map[id]) { map[id] = { id: id, name: name || id, branches: [] }; order.push(id); }
        if (br && map[id].branches.indexOf(br) < 0) map[id].branches.push(br);
      }
      var pid = str_(r[4]), p = str_(r[5]);
      if (pid && p) { pos[pid] = pos[pid] || []; if (pos[pid].indexOf(p) < 0) pos[pid].push(p); }
    });
    return { companies: order.map(function (i) { return map[i]; }), positions: pos };
  } catch (e) { return empty; }
}
function aBootstrap_(user) {
  var users = readAll_(tbl_('users')).filter(function (u) { return u.faol === 'ha'; })
    .map(function (u) { return { login: u.login, ism: u.ism, rol: u.rol }; });
  var out = {
    user: pubUser_(user), stages: STAGES, sources: SOURCES, taskStatuses: TASK_STATUSES, vacancyStatuses: VAC_STATUSES,
    empStatuses: EMP_STATUSES, priorities: PRIORITIES, lists: readLists_(), users: users
  };
  if (user.rol === 'admin') {
    var base = 'https://docs.google.com/spreadsheets/d/';
    out.links = [
      { name: 'Xodimlar anketasi', url: base + sheetId_('XODIMLAR_SHEET_ID', DEFAULT_XODIMLAR_ID) },
      { name: "Vakansiya so'rovlari", url: base + sheetId_('SOROV_SHEET_ID', DEFAULT_SOROV_ID) },
      { name: 'HR Group platformasi', url: base + sheetId_('PLATFORMA_SHEET_ID') }
    ];
  }
  return out;
}

// ---------- Nomzodlar ----------
function candOut_(r) {
  return {
    id: r.id, yaratilgan: r.yaratilgan, yangilangan: r.yangilangan, fio: r.fio, telefon: r.telefon, telegram: r.telegram,
    kompaniya: r.kompaniya, filial: r.filial, vakansiya_id: r.vakansiya_id, lavozim: r.lavozim, manba: r.manba,
    rezyume_link: r.rezyume_link, bosqich: r.bosqich, tartib: num_(r.tartib), baho: num_(r.baho), masul: r.masul,
    maosh_kutilmasi: r.maosh_kutilmasi, izoh: r.izoh, rad_sababi: r.rad_sababi, arxiv: r.arxiv === 'ha',
    ishga_chiqish_sana: normDate_(r.ishga_chiqish_sana), bosqich_vaqt: r.bosqich_vaqt || r.yaratilgan
  };
}
function stageKey_(k) {
  k = String(k || '');
  for (var i = 0; i < STAGES.length; i++) if (STAGES[i].key === k) return k;
  return '';
}
function stageLabel_(k) { for (var i = 0; i < STAGES.length; i++) if (STAGES[i].key === k) return STAGES[i].label; return k; }
function addHist_(user, candId, tur, dan, ga, matn) {
  appendRow_(tbl_('hist'), { vaqt: nowIso_(), nomzod_id: candId, login: user.login, tur: tur, dan: dan || '', ga: ga || '', matn: matn || '' });
}
function aCandList_() { return readAll_(tbl_('cand')).map(candOut_); }

function aCandSave_(user, req) {
  var d = req.candidate || req;
  var fio = str_(d.fio, 120);
  if (fio.length < 2) bad_('F.I.Sh kiritilmagan.');
  var tel = str_(d.telefon, 40), tg = str_(d.telegram, 60).replace(/^@+/, '');
  if (tel && phoneKey_(tel).length < 7) bad_("Telefon raqami noto'g'ri.");
  if (tg && !/^[A-Za-z0-9_]{3,32}$/.test(tg)) bad_("Telegram noto'g'ri.");
  var komp = String(d.kompaniya || '');
  if (COMPANIES.indexOf(komp) < 0) bad_('Kompaniyani tanlang.');
  var link = str_(d.rezyume_link, 500);
  if (link && !isHttp_(link)) bad_("Rezyume havolasi http:// yoki https:// bilan boshlanishi kerak.");
  var baho = Math.round(num_(d.baho)); if (baho < 0 || baho > 5) bad_("Baho 1 dan 5 gacha bo'lishi kerak.");
  var masul = str_(d.masul, 40);
  if (masul && !findUser_(readAll_(tbl_('users')), masul)) bad_("Mas'ul foydalanuvchi topilmadi.");
  var t = tbl_('cand'), rows = readAll_(t), now = nowIso_();
  var fields = {
    fio: fio, telefon: tel, telegram: tg ? '@' + tg : '', kompaniya: komp, filial: str_(d.filial, 120),
    vakansiya_id: str_(d.vakansiya_id, 20), lavozim: str_(d.lavozim, 120), manba: str_(d.manba, 40), rezyume_link: link,
    baho: baho ? String(baho) : '', masul: masul, maosh_kutilmasi: str_(d.maosh_kutilmasi, 60), izoh: txt_(d.izoh, 3000),
    rad_sababi: str_(d.rad_sababi, 300)
  };
  var cur = null, i;
  if (d.id) {
    for (i = 0; i < rows.length; i++) if (rows[i].id === d.id) cur = rows[i];
    if (!cur) fail_('NOT_FOUND', 'Nomzod topilmadi.');
    var changed = [];
    for (var k in fields) if (String(cur[k] || '') !== fields[k]) changed.push(k);
    if (d.ishga_chiqish_sana !== undefined) {
      var igs = normDate_(d.ishga_chiqish_sana);
      if (igs !== normDate_(cur.ishga_chiqish_sana)) { changed.push('ishga_chiqish_sana'); cur.ishga_chiqish_sana = igs; }
    }
    for (k in fields) cur[k] = fields[k];
    cur.yangilangan = now;
    writeRow_(t, cur._r, strip_(cur));
    if (changed.length) { addHist_(user, cur.id, 'tahrir', '', '', changed.join(', ')); }
    log_(user, 'candidates.save', cur.id + ' ' + fio);
    return candOut_(cur);
  }
  var stage = stageKey_(d.bosqich) || 'yangi';
  if (stage === 'rad' && !fields.rad_sababi) bad_('Rad etish sababini kiriting.');
  var igs2 = normDate_(d.ishga_chiqish_sana);
  if (stage === 'qabul' && !igs2) bad_('Ishga chiqish sanasini kiriting.');
  var o = {
    id: nextId_(rows, 'N-', 'id', 4), yaratilgan: now, yangilangan: now, bosqich: stage, arxiv: '',
    ishga_chiqish_sana: igs2, bosqich_vaqt: now, tartib: String(maxOrder_(rows, stage) + 1)
  };
  for (var f in fields) o[f] = fields[f];
  appendRow_(t, o);
  addHist_(user, o.id, 'yaratildi', '', stage, '');
  log_(user, 'candidates.save', o.id + ' ' + fio + ' (yangi)');
  return candOut_(o);
}
function maxOrder_(rows, stage) {
  var m = 0;
  rows.forEach(function (r) { if (r.bosqich === stage && r.arxiv !== 'ha' && num_(r.tartib) > m) m = num_(r.tartib); });
  return m;
}
function aCandMove_(user, req) {
  var to = stageKey_(req.bosqich);
  if (!to) bad_("Bosqich noto'g'ri.");
  var t = tbl_('cand'), rows = readAll_(t), cur = null;
  rows.forEach(function (r) { if (r.id === req.id) cur = r; });
  if (!cur) fail_('NOT_FOUND', 'Nomzod topilmadi.');
  var from = cur.bosqich, now = nowIso_(), reason = str_(req.rad_sababi, 300), igs = normDate_(req.ishga_chiqish_sana);
  var stageChanged = from !== to;
  if (to === 'rad' && stageChanged && !reason) bad_('Rad etish sababini kiriting.');
  if (to === 'qabul' && stageChanged && !igs) bad_('Ishga chiqish sanasini kiriting.');
  if (stageChanged) {
    cur.bosqich = to; cur.bosqich_vaqt = now;
    if (to === 'rad') cur.rad_sababi = reason;
    if (to === 'qabul') cur.ishga_chiqish_sana = igs;
  }
  // tartib: maqsad ustundagi (arxivsiz) kartalar orasiga joylash
  var col = rows.filter(function (r) { return r.bosqich === to && r.arxiv !== 'ha' && r.id !== cur.id; })
    .sort(function (a, b) { return num_(a.tartib) - num_(b.tartib); });
  var idx = req.tartib === undefined || req.tartib === null ? col.length : Math.max(0, Math.min(col.length, Math.floor(num_(req.tartib))));
  col.splice(idx, 0, cur);
  col.forEach(function (r, i) {
    var nv = String(i + 1);
    if (r.tartib !== nv || r === cur) { r.tartib = nv; if (r === cur) r.yangilangan = now; writeRow_(t, r._r, strip_(r)); }
  });
  if (stageChanged) {
    addHist_(user, cur.id, 'bosqich', from, to, to === 'rad' ? reason : (to === 'qabul' ? 'Ishga chiqish: ' + igs : ''));
    log_(user, 'candidates.move', cur.id + ': ' + stageLabel_(from) + ' -> ' + stageLabel_(to));
  }
  return candOut_(cur);
}
function aCandNote_(user, req) {
  var m = txt_(req.matn, 2000);
  if (!m) bad_('Izoh bo\'sh.');
  var rows = readAll_(tbl_('cand')), ok = rows.some(function (r) { return r.id === req.id; });
  if (!ok) fail_('NOT_FOUND', 'Nomzod topilmadi.');
  addHist_(user, req.id, 'izoh', '', '', m);
  log_(user, 'candidates.addNote', req.id);
  return true;
}
function histOut_(h) { return { vaqt: h.vaqt, nomzod_id: h.nomzod_id, login: h.login, tur: h.tur, dan: h.dan, ga: h.ga, matn: h.matn }; }
function aCandHistory_(user, req) {
  return readAll_(tbl_('hist')).filter(function (h) { return h.nomzod_id === req.id; }).map(histOut_)
    .sort(function (a, b) { return a.vaqt < b.vaqt ? 1 : -1; });
}
function aCandEvents_() { // statistika uchun: barcha bosqich o'zgarishlari
  return readAll_(tbl_('hist')).filter(function (h) { return h.tur === 'bosqich' || h.tur === 'yaratildi'; }).map(histOut_);
}
function aCandArchive_(user, req) {
  var t = tbl_('cand'), cur = null;
  readAll_(t).forEach(function (r) { if (r.id === req.id) cur = r; });
  if (!cur) fail_('NOT_FOUND', 'Nomzod topilmadi.');
  cur.arxiv = req.arxiv ? 'ha' : ''; cur.yangilangan = nowIso_();
  writeRow_(t, cur._r, strip_(cur));
  addHist_(user, cur.id, 'arxiv', '', '', req.arxiv ? 'Arxivga olindi' : 'Arxivdan chiqarildi');
  log_(user, 'candidates.archive', cur.id + ' ' + (req.arxiv ? 'arxiv' : 'chiqarildi'));
  return candOut_(cur);
}
function aCandDelete_(user, req) {
  var t = tbl_('cand'), cur = null;
  readAll_(t).forEach(function (r) { if (r.id === req.id) cur = r; });
  if (!cur) fail_('NOT_FOUND', 'Nomzod topilmadi.');
  deleteRow_(t, cur._r);
  log_(user, 'candidates.delete', cur.id + ' ' + cur.fio);
  return true;
}

// ---------- Vakansiyalar (So'rovlar jadvali) ----------
function sorovSheet_() {
  var ss = SpreadsheetApp.openById(sheetId_('SOROV_SHEET_ID', DEFAULT_SOROV_ID));
  var sh = ss.getSheetByName(SHEET_SOROV);
  if (!sh) fail_('SERVER', "\"So'rovlar\" varag'i topilmadi.");
  return sh;
}
function headerMap_(sh) {
  var n = sh.getLastColumn(), head = n ? sh.getRange(1, 1, 1, n).getValues()[0] : [], m = {};
  head.forEach(function (h, i) { var k = String(h).trim(); if (k && !(k in m)) m[k] = i + 1; });
  return m;
}
function userIndex_() { return readAll_(tbl_('users')); }
function vacOut_(row, H, users, cands, hist) {
  var g = function (name) { return H[name] ? row[H[name] - 1] : ''; };
  var id = plain_(g('ID'));
  if (!id) return null;
  var holat = plain_(g('Holat')) || 'Yangi';
  var deadline = normDate_(g('Deadline'));
  var closed = holat === 'Yopildi' || holat === 'Bekor qilindi';
  var masulRaw = plain_(g("Mas'ul HR")), masul = '';
  users.forEach(function (u) { if (!masul && (u.login === masulRaw.toLowerCase() || u.ism === masulRaw)) masul = u.login; });
  var counts = { total: 0 };
  cands.forEach(function (c) {
    if (c.vakansiya_id === id && c.arxiv !== 'ha') { counts.total++; counts[c.bosqich] = (counts[c.bosqich] || 0) + 1; }
  });
  var yop = '';
  hist.forEach(function (h) { if (h.vakansiya_id === id && h.ga === 'Yopildi' && h.vaqt > yop) yop = h.vaqt; });
  var company = coKey_(g('Kompaniya'));
  return {
    id: id, yuborilgan: normDateTime_(g('Yuborilgan')), kompaniya: plain_(g('Kompaniya')), company: company[0] || '', filial: plain_(g('Filial')),
    sorovchi: plain_(g("So'rovchi")), sorovchi_lavozimi: plain_(g("So'rovchi lavozimi")), vakansiya: plain_(g('Vakansiya')),
    soni: num_(g('Soni')) || 1, sabab: plain_(g('Sabab')), kim_orniga: plain_(g("Kim o'rniga")), bandlik: plain_(g('Bandlik turi')),
    jadval: plain_(g('Ish jadvali')), maosh_dan: num_(g('Maosh (dan)')), maosh_gacha: num_(g('Maosh (gacha)')),
    vazifalar: plain_(g('Vazifalar')), tajriba: plain_(g('Tajriba')), malumot: plain_(g("Ma'lumoti")), tillar: plain_(g('Tillar')),
    qoshimcha: plain_(g("Qo'shimcha talablar")), deadline: deadline, ustuvorlik: plain_(g('Ustuvorlik')),
    suhbat: plain_(g('Suhbatda qatnashadi')), izoh: plain_(g('Izoh')), holat: holat, masul: masul, masul_matn: masulRaw,
    qolgan_kun: closed || !deadline ? null : daysDiff_(todayIso_(), deadline), hr_izohi: plain_(g('HR izohi')),
    yopilgan: yop, nomzodlar: counts
  };
}
function aVacList_() {
  var sh = sorovSheet_(), last = sh.getLastRow();
  if (last < 2) return [];
  var H = headerMap_(sh), vals = sh.getRange(2, 1, last - 1, sh.getLastColumn()).getValues();
  var users = userIndex_(), cands = readAll_(tbl_('cand')), hist = readAll_(tbl_('vachist')), out = [];
  vals.forEach(function (row) { var v = vacOut_(row, H, users, cands, hist); if (v) out.push(v); });
  return out.reverse();
}
// Faqat 3 ta ustun yoziladi: Holat, Mas'ul HR, HR izohi (sarlavha matni bo'yicha topiladi)
function aVacUpdate_(user, req) {
  var sh = sorovSheet_(), H = headerMap_(sh), last = sh.getLastRow();
  if (!H['ID']) fail_('SERVER', 'ID ustuni topilmadi.');
  var ids = last >= 2 ? sh.getRange(2, H['ID'], last - 1, 1).getValues() : [], r = 0;
  for (var i = 0; i < ids.length; i++) if (plain_(ids[i][0]) === String(req.id)) { r = i + 2; break; }
  if (!r) fail_('NOT_FOUND', "So'rov topilmadi.");
  var changes = [];
  if (req.holat !== undefined) {
    if (VAC_STATUSES.indexOf(req.holat) < 0) bad_('Holat noto\'g\'ri.');
    if (!H['Holat']) fail_('SERVER', 'Holat ustuni topilmadi.');
    var old = plain_(sh.getRange(r, H['Holat']).getValue());
    if (old !== req.holat) {
      sh.getRange(r, H['Holat']).setValue(req.holat);
      appendRow_(tbl_('vachist'), { vaqt: nowIso_(), vakansiya_id: String(req.id), login: user.login, dan: old, ga: req.holat });
      changes.push('Holat: ' + old + ' -> ' + req.holat);
    }
  }
  if (req.masul !== undefined) {
    if (!H["Mas'ul HR"]) fail_('SERVER', "Mas'ul HR ustuni topilmadi.");
    var val = '', login = String(req.masul || '').trim().toLowerCase();
    if (login) {
      var u = findUser_(userIndex_(), login);
      if (!u || u.faol !== 'ha') bad_("Mas'ul foydalanuvchi topilmadi.");
      val = u.ism;
    }
    sh.getRange(r, H["Mas'ul HR"]).setValue(val);
    changes.push("Mas'ul HR: " + (val || '—'));
  }
  if (req.hr_izohi !== undefined) {
    if (!H['HR izohi']) fail_('SERVER', 'HR izohi ustuni topilmadi.');
    sh.getRange(r, H['HR izohi']).setValue(txt_(req.hr_izohi, 2000));
    changes.push('HR izohi');
  }
  if (changes.length) log_(user, 'vacancies.update', req.id + ': ' + changes.join('; '));
  var row = sh.getRange(r, 1, 1, sh.getLastColumn()).getValues()[0];
  return vacOut_(row, H, userIndex_(), readAll_(tbl_('cand')), readAll_(tbl_('vachist')));
}

// ---------- Xodimlar (faqat o'qish) ----------
var EMP_H = {
  num: '№', sent: 'Yuborilgan sana', fio: 'F.I.Sh', jins: 'Jinsi', tugilgan: "Tug'ilgan sana", telefon: 'Telefon', telegram: 'Telegram',
  tuman: 'Yashash tumani', oilaviy: 'Oilaviy holati', farzand: 'Farzandlar soni', talaba: 'Talaba', kompaniya: 'Kompaniya',
  filial: 'Filial', bolim: "Bo'lim", lavozim: 'Lavozim', kirgan: 'Ishga kirgan sana', kunlar: 'Ish kunlari', vaqt: 'Ish vaqti',
  tushlik: 'Tushlik vaqti', grafik: 'Grafik izohi', holat: 'Holat', izoh: 'HR izohi'
};
function aEmpList_() {
  var ss = SpreadsheetApp.openById(sheetId_('XODIMLAR_SHEET_ID', DEFAULT_XODIMLAR_ID));
  var sh = ss.getSheetByName(SHEET_XODIMLAR);
  if (!sh) fail_('SERVER', "\"Xodimlar\" varag'i topilmadi.");
  var last = sh.getLastRow();
  var st = {}; readAll_(tbl_('empst')).forEach(function (r) { st[r.telefon_key] = r; });
  if (last < 2) return [];
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], H = {};
  head.forEach(function (h, i) { H[String(h).trim()] = i; });
  var vals = sh.getRange(2, 1, last - 1, sh.getLastColumn()).getValues(), out = [];
  vals.forEach(function (row) {
    var g = function (k) { var i = H[EMP_H[k]]; return i === undefined ? '' : row[i]; };
    var fio = plain_(g('fio'));
    if (!fio) return;
    var tel = plain_(g('telefon')), key = phoneKey_(tel), s = st[key] || null;
    var talaba = plain_(g('talaba')), kom = plain_(g('kompaniya'));
    var kunlar = plain_(g('kunlar'));
    out.push({
      key: key, num: num_(g('num')), yuborilgan: normDate_(g('sent')), fio: fio, jins: plain_(g('jins')), tugilgan: normDate_(g('tugilgan')),
      telefon: tel, telegram: plain_(g('telegram')), tuman: plain_(g('tuman')), oilaviy: plain_(g('oilaviy')), farzand: num_(g('farzand')),
      talaba: talaba, talaba_ha: /^ha/i.test(talaba), kompaniya: kom, companies: coKey_(kom), filial: plain_(g('filial')),
      bolim: plain_(g('bolim')), lavozim: plain_(g('lavozim')), kirgan: normDate_(g('kirgan')),
      kunlar: kunlar, kunlar_soni: kunlar ? kunlar.split(',').filter(function (x) { return x.trim(); }).length : 0,
      vaqt: plain_(g('vaqt')), tushlik: plain_(g('tushlik')), grafik: plain_(g('grafik')), forma_holati: plain_(g('holat')),
      ish_holati: s && s.ish_holati ? s.ish_holati : 'Faol', ketgan_sana: s ? normDate_(s.ketgan_sana) : '',
      sabab: s ? s.sabab : '', hr_izohi: s && s.hr_izohi ? s.hr_izohi : plain_(g('izoh'))
    });
  });
  return out;
}
function aEmpStatus_(user, req) {
  var key = phoneKey_(req.key);
  if (key.length < 7) bad_('Xodim aniqlanmadi.');
  var holat = String(req.ish_holati || '');
  if (EMP_STATUSES.indexOf(holat) < 0) bad_("Ish holati noto'g'ri.");
  var ketgan = normDate_(req.ketgan_sana);
  if (holat === 'Ishdan ketgan' && !ketgan) bad_('Ketgan sanani kiriting.');
  if (holat !== 'Ishdan ketgan') ketgan = '';
  var t = tbl_('empst'), cur = null;
  readAll_(t).forEach(function (r) { if (r.telefon_key === key) cur = r; });
  var o = {
    telefon_key: key, ish_holati: holat, ketgan_sana: ketgan, sabab: str_(req.sabab, 300), hr_izohi: txt_(req.hr_izohi, 2000),
    yangilangan: nowIso_(), kim: user.login
  };
  if (cur) writeRow_(t, cur._r, o); else appendRow_(t, o);
  log_(user, 'employees.updateStatus', key + ' -> ' + holat);
  return { key: key, ish_holati: holat, ketgan_sana: ketgan, sabab: o.sabab, hr_izohi: o.hr_izohi };
}

// ---------- Vazifalar ----------
function taskOut_(r) {
  return {
    id: r.id, yaratilgan: r.yaratilgan, yangilangan: r.yangilangan, sarlavha: r.sarlavha, tavsif: r.tavsif, masul: r.masul,
    muddat: normDate_(r.muddat), ustuvorlik: r.ustuvorlik || 'Oddiy', kompaniya: r.kompaniya, bogliq: r.bogliq,
    holat: r.holat || 'qilinadi', tartib: num_(r.tartib), yaratgan: r.yaratgan
  };
}
function taskVisible_(user, r) { return user.rol !== 'rekruter' || r.masul === user.login || r.yaratgan === user.login; }
function taskStatus_(k) { for (var i = 0; i < TASK_STATUSES.length; i++) if (TASK_STATUSES[i].key === k) return k; return ''; }
function aTaskList_(user) {
  return readAll_(tbl_('tasks')).filter(function (r) { return taskVisible_(user, r); }).map(taskOut_);
}
function aTaskSave_(user, req) {
  var d = req.task || req;
  var title = str_(d.sarlavha, 160);
  if (title.length < 2) bad_('Sarlavhani kiriting.');
  var masul = str_(d.masul, 40);
  if (masul && !findUser_(userIndex_(), masul)) bad_("Mas'ul foydalanuvchi topilmadi.");
  var muddat = d.muddat ? normDate_(d.muddat) : '';
  if (d.muddat && !muddat) bad_("Muddat noto'g'ri.");
  var pr = PRIORITIES.indexOf(d.ustuvorlik) >= 0 ? d.ustuvorlik : 'Oddiy';
  var komp = COMPANIES.indexOf(d.kompaniya) >= 0 ? d.kompaniya : '';
  var t = tbl_('tasks'), rows = readAll_(t), now = nowIso_(), cur = null;
  var fields = { sarlavha: title, tavsif: txt_(d.tavsif, 3000), masul: masul, muddat: muddat, ustuvorlik: pr, kompaniya: komp, bogliq: str_(d.bogliq, 200) };
  if (d.id) {
    rows.forEach(function (r) { if (r.id === d.id) cur = r; });
    if (!cur) fail_('NOT_FOUND', 'Vazifa topilmadi.');
    if (!taskVisible_(user, cur)) fail_('FORBIDDEN', "Bu vazifani o'zgartirishga ruxsat yo'q.");
    for (var k in fields) cur[k] = fields[k];
    cur.yangilangan = now;
    writeRow_(t, cur._r, strip_(cur));
    log_(user, 'tasks.save', cur.id + ' ' + title);
    return taskOut_(cur);
  }
  var st = taskStatus_(d.holat) || 'qilinadi', mx = 0;
  rows.forEach(function (r) { if (r.holat === st && num_(r.tartib) > mx) mx = num_(r.tartib); });
  var o = { id: nextId_(rows, 'T-', 'id', 4), yaratilgan: now, yangilangan: now, holat: st, tartib: String(mx + 1), yaratgan: user.login };
  for (var f in fields) o[f] = fields[f];
  appendRow_(t, o);
  log_(user, 'tasks.save', o.id + ' ' + title + ' (yangi)');
  return taskOut_(o);
}
function aTaskMove_(user, req) {
  var to = taskStatus_(req.holat);
  if (!to) bad_("Holat noto'g'ri.");
  var t = tbl_('tasks'), rows = readAll_(t), cur = null;
  rows.forEach(function (r) { if (r.id === req.id) cur = r; });
  if (!cur) fail_('NOT_FOUND', 'Vazifa topilmadi.');
  if (!taskVisible_(user, cur)) fail_('FORBIDDEN', "Bu vazifani o'zgartirishga ruxsat yo'q.");
  var from = cur.holat;
  cur.holat = to; cur.yangilangan = nowIso_();
  var col = rows.filter(function (r) { return r.holat === to && r.id !== cur.id; }).sort(function (a, b) { return num_(a.tartib) - num_(b.tartib); });
  var idx = req.tartib === undefined || req.tartib === null ? col.length : Math.max(0, Math.min(col.length, Math.floor(num_(req.tartib))));
  col.splice(idx, 0, cur);
  col.forEach(function (r, i) { var nv = String(i + 1); if (r.tartib !== nv || r === cur) { r.tartib = nv; writeRow_(t, r._r, strip_(r)); } });
  if (from !== to) log_(user, 'tasks.move', cur.id + ': ' + from + ' -> ' + to);
  return taskOut_(cur);
}
function aTaskDelete_(user, req) {
  var t = tbl_('tasks'), cur = null;
  readAll_(t).forEach(function (r) { if (r.id === req.id) cur = r; });
  if (!cur) fail_('NOT_FOUND', 'Vazifa topilmadi.');
  if (!taskVisible_(user, cur)) fail_('FORBIDDEN', "Bu vazifani o'chirishga ruxsat yo'q.");
  deleteRow_(t, cur._r);
  log_(user, 'tasks.delete', cur.id + ' ' + cur.sarlavha);
  return true;
}

// ---------- Foydalanuvchilar (admin) ----------
function aUsersList_() { return readAll_(tbl_('users')).map(pubUser_); }
function aUsersAdd_(user, req) {
  var login = String(req.login || '').trim().toLowerCase(), ism = str_(req.ism, 80), rol = String(req.rol || '');
  if (!/^[a-z0-9_.]{3,30}$/.test(login)) bad_("Login 3–30 ta belgi: kichik lotin harflari, raqam, nuqta yoki _.");
  if (ism.length < 2) bad_('Ismni kiriting.');
  if (ROLES.indexOf(rol) < 0) bad_("Rol noto'g'ri.");
  var t = tbl_('users'), rows = readAll_(t);
  if (findUser_(rows, login)) bad_('Bunday login mavjud.');
  var pass = randomPassword_(), salt = randomHex_(16);
  appendRow_(t, { login: login, ism: ism, rol: rol, parol_hash: hash_(salt, pass), salt: salt, faol: 'ha', yaratilgan: nowIso_(), oxirgi_kirish: '' });
  log_(user, 'users.add', login + ' (' + rol + ')');
  return { login: login, parol: pass };
}
function aUsersReset_(user, req) {
  var t = tbl_('users'), u = findUser_(readAll_(t), req.login);
  if (!u) fail_('NOT_FOUND', 'Foydalanuvchi topilmadi.');
  var pass = randomPassword_(), salt = randomHex_(16);
  u.salt = salt; u.parol_hash = hash_(salt, pass);
  writeRow_(t, u._r, strip_(u));
  cache_().remove('fail_' + u.login);
  log_(user, 'users.resetPassword', u.login);
  return { login: u.login, parol: pass };
}
function aUsersUpdate_(user, req) {
  var t = tbl_('users'), rows = readAll_(t), u = findUser_(rows, req.login);
  if (!u) fail_('NOT_FOUND', 'Foydalanuvchi topilmadi.');
  var self = u.login === user.login, ch = [];
  if (req.rol !== undefined) {
    if (ROLES.indexOf(req.rol) < 0) bad_("Rol noto'g'ri.");
    if (self && req.rol !== u.rol) bad_("O'z rolingizni o'zgartira olmaysiz.");
    if (u.rol !== req.rol) { ch.push('rol ' + u.rol + ' -> ' + req.rol); u.rol = req.rol; }
  }
  if (req.faol !== undefined) {
    var f = req.faol ? 'ha' : '';
    if (self && !req.faol) bad_("O'zingizni o'chira olmaysiz.");
    if (u.faol !== f) { ch.push(req.faol ? 'faollashtirildi' : "o'chirildi"); u.faol = f; }
  }
  if (req.ism !== undefined) {
    var ism = str_(req.ism, 80);
    if (ism.length < 2) bad_('Ismni kiriting.');
    if (ism !== u.ism) { ch.push('ism'); u.ism = ism; }
  }
  if (ch.length) { writeRow_(t, u._r, strip_(u)); log_(user, 'users.update', u.login + ': ' + ch.join('; ')); }
  return pubUser_(u);
}
function aJournal_(user, req) {
  var lim = Math.max(1, Math.min(500, Math.floor(num_(req.limit)) || 200));
  var rows = readAll_(tbl_('log'));
  return rows.slice(-lim).reverse().map(function (r) { return { vaqt: r.vaqt, login: r.login, action: r.action, tafsilot: r.tafsilot }; });
}

// ---------- Birinchi sozlash (muharrirdan bir marta ishga tushiriladi) ----------
function setup() {
  var p = props_(), created = false;
  if (!p.getProperty('XODIMLAR_SHEET_ID')) p.setProperty('XODIMLAR_SHEET_ID', DEFAULT_XODIMLAR_ID);
  if (!p.getProperty('SOROV_SHEET_ID')) p.setProperty('SOROV_SHEET_ID', DEFAULT_SOROV_ID);
  var pid = p.getProperty('PLATFORMA_SHEET_ID'), ss;
  if (pid) ss = SpreadsheetApp.openById(pid);
  else {
    ss = SpreadsheetApp.create('HR Group — Platforma');
    p.setProperty('PLATFORMA_SHEET_ID', ss.getId());
    created = true;
  }
  try { ss.setSpreadsheetTimeZone(TZ); } catch (e) {}
  Object.keys(TABLES).forEach(function (k) {
    var def = TABLES[k], sh = ss.getSheetByName(def.name);
    if (!sh) sh = ss.insertSheet(def.name);
    if (String(sh.getRange(1, 1).getValue()) !== def.cols[0]) writeHeader_(sh, def);
  });
  var first = ss.getSheetByName('Sheet1') || ss.getSheetByName('Лист1') || ss.getSheetByName('Sheet 1');
  if (first && ss.getSheets().length > 1) { try { ss.deleteSheet(first); } catch (e) {} }

  var t = tbl_('users'), rows = readAll_(t), result = [];
  [{ login: 'ali', ism: 'Ali Zairov', rol: 'admin' }, { login: 'hr', ism: 'HR bo\'limi', rol: 'hr' }, { login: 'rekruter', ism: 'Rekruter', rol: 'rekruter' }]
    .forEach(function (u) {
      if (findUser_(rows, u.login)) return;
      var pass = randomPassword_(), salt = randomHex_(16);
      appendRow_(t, { login: u.login, ism: u.ism, rol: u.rol, parol_hash: hash_(salt, pass), salt: salt, faol: 'ha', yaratilgan: nowIso_(), oxirgi_kirish: '' });
      result.push({ login: u.login, parol: pass, rol: u.rol });
    });
  var report = { platforma_url: ss.getUrl(), yangi_jadval: created, yangi_foydalanuvchilar: result };
  ['XODIMLAR_SHEET_ID', 'SOROV_SHEET_ID'].forEach(function (k) {
    try { SpreadsheetApp.openById(p.getProperty(k)); report[k] = 'ochildi'; } catch (e) { report[k] = 'OCHIB BO\'LMADI (ruxsat yoki ID xato)'; }
  });
  Logger.log('HR Group tayyor. Jadval: ' + ss.getUrl());
  if (result.length) result.forEach(function (r) { Logger.log('LOGIN: ' + r.login + '  PAROL: ' + r.parol + '  (' + r.rol + ')'); });
  else Logger.log('Foydalanuvchilar allaqachon mavjud (yangi parol berilmadi). Parolni almashtirish: setPassword(login, yangiParol).');
  Logger.log(JSON.stringify(report));
  return report;
}

// Muharrirdan: setPassword('hr', 'YangiParol123')
function setPassword(login, newPassword) {
  if (!newPassword || String(newPassword).length < 6) throw new Error("Parol kamida 6 ta belgi bo'lsin.");
  var t = tbl_('users'), u = findUser_(readAll_(t), login);
  if (!u) throw new Error('Foydalanuvchi topilmadi: ' + login);
  u.salt = randomHex_(16); u.parol_hash = hash_(u.salt, String(newPassword));
  writeRow_(t, u._r, strip_(u));
  cache_().remove('fail_' + u.login);
  log_(null, 'setPassword', u.login);
  Logger.log('Parol almashtirildi: ' + u.login);
  return true;
}
