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
  MEMO = {};   // har ijroda toza xotira (Apps Script'da global o'zgaruvchilar baribir tiklanadi; testda ham)
  try {
    var raw = e && e.postData && e.postData.contents;
    if (!raw) return fail_resp_('BAD_REQUEST', "So'rov bo'sh keldi.");
    if (raw.length > 200000) return fail_resp_('BAD_REQUEST', "So'rov juda katta.");
    var req;
    try { req = JSON.parse(raw); } catch (x) { return fail_resp_('BAD_REQUEST', "Ma'lumot formati noto'g'ri."); }
    if (!req || typeof req !== 'object') return fail_resp_('BAD_REQUEST', "Ma'lumot formati noto'g'ri.");
    var def = ACTIONS[String(req.action || '')];
    if (!def) return fail_resp_('BAD_REQUEST', "Noma'lum amal.");
    if (req.force === true) MEMO.force = true;   // keshni chetlab o'tish (faqat shu chaqiruv uchun)
    var user = null;
    if (!def.pub) {
      user = auth_(req.token);
      if (def.roles.indexOf(user.rol) < 0) return fail_resp_('FORBIDDEN', "Bu amal uchun ruxsatingiz yo'q.");
    }
    if (def.write) { lock = LockService.getScriptLock(); lock.waitLock(20000); }
    var data;
    try { data = def.fn(user, req); flush_(true); } catch (x) { try { flush_(false); } catch (y) {} throw x; }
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
  'login': { pub: true, fn: aLogin_ },
  'logout': { roles: ALL, fn: aLogout_ },
  'me': { roles: ALL, fn: function (u) { return { user: pubUser_(u) }; } },
  'bootstrap': { roles: ALL, fn: aBootstrap_ },
  'sync': { roles: ALL, fn: aSync_ },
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

// ---------- Ijro xotirasi va kesh ----------
// MEMO — faqat shu ijro (execution) uchun: ochilgan jadvallar, o'qilgan qatorlar. Har doPost boshida tozalanadi.
var MEMO = {};
var TABLE_TTL = 21600;          // platforma jadvallari keshi: 6 soat (har yozuvda aniq yangilanadi)
var EXT_TTL = 120;              // tashqi jadvallar (So'rovlar, Xodimlar, Sozlamalar): 2 daqiqa
var RECHECK_MS = 15 * 60 * 1000; // sessiya foydalanuvchini jadvaldan kamida shu oraliqda qayta tekshiradi
var CHUNK_BYTES = 90000, MAX_CHUNKS = 90, BATCH = 10;

// CacheService bitta qiymatga 100 KB beradi: katta JSON bo'laklarga bo'linadi. "key" — manifest {n, id}, bo'laklar "key#id#i".
function utf8Len_(c) { return c < 0x80 ? 1 : c < 0x800 ? 2 : (c >= 0xD800 && c <= 0xDFFF) ? 2 : 3; }
function splitBytes_(str) {
  var parts = [], start = 0, bytes = 0;
  for (var i = 0; i < str.length; i++) {
    var w = utf8Len_(str.charCodeAt(i));
    if (bytes + w > CHUNK_BYTES) { parts.push(str.slice(start, i)); start = i; bytes = 0; }
    bytes += w;
  }
  if (start < str.length || !parts.length) parts.push(str.slice(start));
  return parts;
}
function chunkKeys_(key, meta) { var ks = []; for (var i = 0; i < meta.n; i++) ks.push(key + '#' + meta.id + '#' + i); return ks; }
function readMeta_(key) {
  var m = cache_().get(key);
  if (!m) return null;
  try { var o = JSON.parse(m); return o && o.n >= 0 && o.id ? o : null; } catch (e) { return null; }
}
function cdel_(key) {
  try {
    var c = cache_(), meta = readMeta_(key);
    if (meta) { var ks = chunkKeys_(key, meta); for (var i = 0; i < ks.length; i += BATCH) c.removeAll(ks.slice(i, i + BATCH)); }
    c.remove(key);
  } catch (e) { }
}
function cput_(key, str, ttl) {
  try {
    var c = cache_(), parts = splitBytes_(str), old = readMeta_(key), id = randomHex_(8), i;
    if (parts.length > MAX_CHUNKS) { cdel_(key); return false; }
    var meta = { n: parts.length, id: id }, ks = chunkKeys_(key, meta);
    for (i = 0; i < ks.length; i += BATCH) {
      var o = {}; for (var j = i; j < Math.min(i + BATCH, ks.length); j++) o[ks[j]] = parts[j];
      c.putAll(o, ttl);
    }
    c.put(key, JSON.stringify(meta), ttl);
    if (old) { var oks = chunkKeys_(key, old); for (i = 0; i < oks.length; i += BATCH) c.removeAll(oks.slice(i, i + BATCH)); }
    return true;
  } catch (e) { cdel_(key); return false; }
}
function cget_(key) {
  try {
    var c = cache_(), meta = readMeta_(key);
    if (!meta) return null;
    var ks = chunkKeys_(key, meta), s = '';
    for (var i = 0; i < ks.length; i += BATCH) {
      var got = c.getAll(ks.slice(i, i + BATCH));
      for (var j = i; j < Math.min(i + BATCH, ks.length); j++) { var p = got[ks[j]]; if (p == null) return null; s += p; }
    }
    return s;
  } catch (e) { return null; }
}
function cgetObj_(key) { var s = cget_(key); if (s == null) return null; try { return JSON.parse(s); } catch (e) { return null; } }
function cputObj_(key, obj, ttl) { return cput_(key, JSON.stringify(obj), ttl); }

// ---------- Platforma jadvallari ----------
function tkey_(h) { return h.replace(/'/g, ''); }
function openSs_(memoKey, id) {
  if (!MEMO[memoKey]) MEMO[memoKey] = SpreadsheetApp.openById(id);   // bir ijroda har jadval bir marta ochiladi
  return MEMO[memoKey];
}
function platform_() {
  var id = props_().getProperty('PLATFORMA_SHEET_ID');
  if (!id) fail_('SERVER', "Tizim sozlanmagan: setup() ishga tushirilmagan.");
  return openSs_('ss:platform', id);
}
function sorovSs_() { return openSs_('ss:sorov', sheetId_('SOROV_SHEET_ID', DEFAULT_SOROV_ID)); }
function xodimSs_() { return openSs_('ss:xod', sheetId_('XODIMLAR_SHEET_ID', DEFAULT_XODIMLAR_ID)); }
function tbl_(name) {
  var k = 'tbl:' + name;
  if (MEMO[k]) return MEMO[k];
  var def = TABLES[name], ss = platform_();
  var sh = ss.getSheetByName(def.name);
  if (!sh) { sh = ss.insertSheet(def.name); writeHeader_(sh, def); }
  MEMO[k] = { sh: sh, def: def, keys: def.cols.map(tkey_) };
  return MEMO[k];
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

// Jadval qatorlari: ijro xotirasi -> kesh (t_<nom>) -> varaq. force:true bo'lsa kesh o'qilmaydi.
// Keshda qatorlar massiv ko'rinishida: [_r, qiymatlar...] (kalitlar takrorlanmaydi, hajm kichik).
function tkeys_(name) { return TABLES[name].cols.map(tkey_); }
function packRows_(name, rows) {
  var keys = tkeys_(name);
  return rows.map(function (r) { var a = [r._r]; for (var i = 0; i < keys.length; i++) a.push(r[keys[i]]); return a; });
}
function unpackRows_(name, arr) {
  var keys = tkeys_(name);
  return arr.map(function (a) { var o = { _r: a[0] }; for (var i = 0; i < keys.length; i++) o[keys[i]] = a[i + 1]; return o; });
}
function tver_(name) { return cache_().get('tv_' + name) || ''; }
function bumpTver_(name) { cache_().put('tv_' + name, randomHex_(8), TABLE_TTL); }
function cgetRows_(name) { var a = cgetObj_('t_' + name); return a ? unpackRows_(name, a) : null; }
function cputRows_(name, rows) { return cput_('t_' + name, JSON.stringify(packRows_(name, rows)), TABLE_TTL); }
function loadSheetRows_(name) {
  var v0 = tver_(name), rows = readAll_(tbl_(name));
  MEMO['fresh:' + name] = true;
  // o'qish paytida boshqa ijro yozgan bo'lsa (versiya o'zgargan), eskirgan ma'lumotni keshga qo'ymaymiz
  if (tver_(name) === v0) cputRows_(name, rows);
  return rows;
}
function rows_(name) {
  var k = 'rows:' + name;
  if (MEMO[k]) return MEMO[k];
  var rows = MEMO.force ? null : cgetRows_(name);
  if (!rows) rows = loadSheetRows_(name);
  MEMO[k] = rows;
  return rows;
}
function rowsFresh_(name) { MEMO['rows:' + name] = loadSheetRows_(name); return MEMO['rows:' + name]; }
// Yozish uchun: keshdagi qator raqamlari (_r) varaqqa mos kelishini birinchi ustun (ID) bo'yicha bir marta tekshiradi.
// Kimdir jadvalni qo'lda o'zgartirgan bo'lsa, varaqdan qayta o'qiladi — boshqa qatorga yozib yubormaslik uchun.
function rowsW_(name) {
  var rows = rows_(name);
  if (MEMO['fresh:' + name] || MEMO['ok:' + name]) return rows;
  var t = tbl_(name), k0 = t.keys[0], last = t.sh.getLastRow(), good = true;
  var ids = last >= 2 ? t.sh.getRange(2, 1, last - 1, 1).getValues() : [], nonEmpty = 0, i;
  for (i = 0; i < ids.length; i++) if (ids[i][0] !== '') nonEmpty++;
  if (nonEmpty !== rows.length) good = false;
  for (i = 0; good && i < rows.length; i++) {
    var cell = ids[rows[i]._r - 2];
    if (!cell || cellStr_(cell[0]) !== rows[i][k0]) good = false;
  }
  if (!good) { rows = rowsFresh_(name); touch_(name); }
  MEMO['ok:' + name] = true;
  return rows;
}
function touch_(name) { MEMO.dirty = MEMO.dirty || {}; MEMO.dirty[name] = true; }
// Yozuvdan keyin: versiyani yangilab keshni qayta yozadi (write-through). Xatoda esa keshni o'chiradi.
function flush_(ok) {
  var d = MEMO.dirty; if (!d) return;
  MEMO.dirty = null;
  Object.keys(d).forEach(function (name) {
    bumpTver_(name);
    var rows = MEMO['rows:' + name];
    if (ok && rows) cputRows_(name, rows); else cdel_('t_' + name);
  });
}
function addRow_(name, o) {
  var t = tbl_(name), r = appendRow_(t, o), no = { _r: r };
  t.keys.forEach(function (k) { no[k] = o[k] == null ? '' : String(o[k]); });
  var rows = MEMO['rows:' + name] || (MEMO.force ? null : cgetRows_(name));
  if (rows) { rows.push(no); MEMO['rows:' + name] = rows; }
  touch_(name);
  return no;
}
function dropRow_(name, row) {
  deleteRow_(tbl_(name), row._r);
  var rows = rows_(name), at = rows.indexOf(row);
  if (at >= 0) rows.splice(at, 1);
  rows.forEach(function (x) { if (x._r > row._r) x._r--; });
  touch_(name);
}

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

// Sessiya: tok_<token> -> JSON {login, ism, rol, v, exp, chk}. v — "uver" (foydalanuvchilar versiyasi) nusxasi,
// chk — foydalanuvchi oxirgi marta jadvaldan tekshirilgan vaqt (ms), exp — muddat tugash vaqti (ms).
function uver_() { return cache_().get('uver') || ''; }
function bumpUver_() { cache_().put('uver', randomHex_(8), TOKEN_TTL); }
function putSession_(token, u, v, chk, exp) {
  var ttl = Math.max(1, Math.min(TOKEN_TTL, Math.floor((exp - Date.now()) / 1000)));
  cache_().put('tok_' + token, JSON.stringify({ login: u.login, ism: u.ism, rol: u.rol, v: v, chk: chk, exp: exp }), ttl);
}

function aLogin_(u, req) {
  var login = String(req.login || '').trim().toLowerCase(), pass = String(req.parol || '');
  if (!login || !pass) bad_('Login va parolni kiriting.');
  var ck = 'fail_' + login, c = cache_(), st = c.get(ck);
  var f = st ? JSON.parse(st) : { n: 0 };
  if (f.n >= MAX_FAILS) fail_('RATE_LIMIT', "Juda ko'p xato urinish. 15 daqiqadan keyin qayta urinib ko'ring.");
  var rows = rowsFresh_('users'), user = findUser_(rows, login);   // kirishda har doim jadvalning o'zidan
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
  var token = randomHex_(48), now = Date.now();
  putSession_(token, user, uver_(), now, now + TOKEN_TTL * 1000);
  touchLastLogin_(user);
  log_(user, 'login', '');
  var out = { token: token, user: pubUser_(user) };
  if (req.sync === true) out.sync = aSync_({ login: user.login, ism: user.ism, rol: user.rol, faol: 'ha', yaratilgan: user.yaratilgan, oxirgi_kirish: user.oxirgi_kirish }, req);
  return out;
}
// oxirgi_kirish: faqat bitta katak, qulfni qisqa ushlab; 10 daqiqadan yangi bo'lsa yozilmaydi; qulf olinmasa o'tkazib yuboriladi.
function touchLastLogin_(user) {
  try {
    var prev = Date.parse(user.oxirgi_kirish || '');
    if (isFinite(prev) && Date.now() - prev < 600000) return;
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(3000)) return;
    try {
      var t = tbl_('users'), col = t.keys.indexOf('oxirgi_kirish') + 1, now = nowIso_();
      var rng = t.sh.getRange(user._r, col, 1, 1); rng.setNumberFormat('@'); rng.setValue(now);
      user.oxirgi_kirish = now;
      touch_('users'); flush_(true);
    } finally { try { lock.releaseLock(); } catch (x) {} }
  } catch (e) { /* kirishni to'xtatmasin */ }
}
function aLogout_(user, req) {
  cache_().remove('tok_' + String(req.token || ''));
  return true;
}
function auth_(token) {
  token = String(token || '');
  var c = cache_(), raw = token ? c.get('tok_' + token) : null;
  if (!raw) fail_('UNAUTH', 'Sessiya tugagan. Qaytadan kiring.');
  var p = null;
  try { p = JSON.parse(raw); } catch (e) { p = null; }
  if (!p || typeof p !== 'object') p = { login: String(raw), v: '!', chk: 0, exp: 0 };   // eski format: bir marta qayta tekshiriladi
  var now = Date.now(), cur = uver_();
  var needFresh = !p.chk || now - p.chk > RECHECK_MS, verDiff = p.v !== cur;
  if (needFresh || verDiff) {
    var rows = needFresh ? rowsFresh_('users') : rows_('users');
    var u = findUser_(rows, p.login);
    if (!u || u.faol !== 'ha') { c.remove('tok_' + token); fail_('UNAUTH', 'Hisob faol emas.'); }
    p = { login: u.login, ism: u.ism, rol: u.rol, v: cur, chk: needFresh ? now : p.chk, exp: p.exp || now + TOKEN_TTL * 1000 };
    putSession_(token, p, p.v, p.chk, p.exp);
  }
  return { login: p.login, ism: p.ism, rol: p.rol, faol: 'ha', yaratilgan: '', oxirgi_kirish: '' };
}

// ---------- Bootstrap ----------
function readLists_() {
  var empty = { companies: [], positions: {} };
  try {
    var hit = MEMO.force ? null : cgetObj_('x_lists');
    if (hit) return hit;
    var ss = sorovSs_();
    var sh = ss.getSheetByName(SHEET_SOZLAMALAR), out;
    if (!sh || sh.getLastRow() < 2) out = empty;
    else {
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
      out = { companies: order.map(function (i) { return map[i]; }), positions: pos };
    }
    cputObj_('x_lists', out, EXT_TTL);
    return out;
  } catch (e) { return empty; }
}
function aBootstrap_(user) {
  var users = rows_('users').filter(function (u) { return u.faol === 'ha'; })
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
// Bitta so'rovda hamma narsa: mavjud funksiyalar qayta ishlatiladi, shuning uchun rol qoidalari bir xil
// (rekruter xodimlarni hech qachon olmaydi, vazifalar rol bo'yicha filtrlanadi).
function aSync_(user, req) {
  var out = {
    serverTime: nowIso_(), bootstrap: aBootstrap_(user), candidates: aCandList_(), events: aCandEvents_(),
    vacancies: aVacList_(), tasks: aTaskList_(user)
  };
  if (HRADM.indexOf(user.rol) >= 0) out.employees = aEmpList_();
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
  return histOut_(addRow_('hist', { vaqt: nowIso_(), nomzod_id: candId, login: user.login, tur: tur, dan: dan || '', ga: ga || '', matn: matn || '' }));
}
function isEvent_(h) { return h.tur === 'bosqich' || h.tur === 'yaratildi'; }
function aCandList_() { return rows_('cand').map(candOut_); }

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
  if (masul && !findUser_(rows_('users'), masul)) bad_("Mas'ul foydalanuvchi topilmadi.");
  var t = tbl_('cand'), rows = rowsW_('cand'), now = nowIso_();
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
    writeRow_(t, cur._r, strip_(cur)); touch_('cand');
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
  var made = addRow_('cand', o);
  var ev = addHist_(user, o.id, 'yaratildi', '', stage, '');
  log_(user, 'candidates.save', o.id + ' ' + fio + ' (yangi)');
  var res = candOut_(made); res.events = [ev];
  return res;
}
function maxOrder_(rows, stage) {
  var m = 0;
  rows.forEach(function (r) { if (r.bosqich === stage && r.arxiv !== 'ha' && num_(r.tartib) > m) m = num_(r.tartib); });
  return m;
}
function aCandMove_(user, req) {
  var to = stageKey_(req.bosqich);
  if (!to) bad_("Bosqich noto'g'ri.");
  var t = tbl_('cand'), rows = rowsW_('cand'), cur = null;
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
  var changedOut = [], events = [];
  touch_('cand');   // yozuv boshlanishidan oldin belgilanadi: xato bo'lsa kesh o'chiriladi
  col.forEach(function (r, i) {
    var nv = String(i + 1);
    if (r.tartib !== nv || r === cur) {
      r.tartib = nv; if (r === cur) r.yangilangan = now; writeRow_(t, r._r, strip_(r));
      if (r !== cur) changedOut.push(candOut_(r));
    }
  });
  if (stageChanged) {
    events.push(addHist_(user, cur.id, 'bosqich', from, to, to === 'rad' ? reason : (to === 'qabul' ? 'Ishga chiqish: ' + igs : '')));
    log_(user, 'candidates.move', cur.id + ': ' + stageLabel_(from) + ' -> ' + stageLabel_(to));
  }
  var mv = candOut_(cur); mv.changed = changedOut; mv.events = events;   // eski maydonlar joyida; qo'shimcha: changed, events
  return mv;
}
function aCandNote_(user, req) {
  var m = txt_(req.matn, 2000);
  if (!m) bad_('Izoh bo\'sh.');
  var rows = rows_('cand'), ok = rows.some(function (r) { return r.id === req.id; });
  if (!ok) fail_('NOT_FOUND', 'Nomzod topilmadi.');
  var ev = addHist_(user, req.id, 'izoh', '', '', m);
  log_(user, 'candidates.addNote', req.id);
  return ev;
}
function histOut_(h) { return { vaqt: h.vaqt, nomzod_id: h.nomzod_id, login: h.login, tur: h.tur, dan: h.dan, ga: h.ga, matn: h.matn }; }
function aCandHistory_(user, req) {
  return rows_('hist').filter(function (h) { return h.nomzod_id === req.id; }).map(histOut_)
    .sort(function (a, b) { return a.vaqt < b.vaqt ? 1 : -1; });
}
function aCandEvents_() { // statistika uchun: barcha bosqich o'zgarishlari
  return rows_('hist').filter(isEvent_).map(histOut_);
}
function aCandArchive_(user, req) {
  var t = tbl_('cand'), cur = null;
  rowsW_('cand').forEach(function (r) { if (r.id === req.id) cur = r; });
  if (!cur) fail_('NOT_FOUND', 'Nomzod topilmadi.');
  cur.arxiv = req.arxiv ? 'ha' : ''; cur.yangilangan = nowIso_();
  writeRow_(t, cur._r, strip_(cur)); touch_('cand');
  addHist_(user, cur.id, 'arxiv', '', '', req.arxiv ? 'Arxivga olindi' : 'Arxivdan chiqarildi');
  log_(user, 'candidates.archive', cur.id + ' ' + (req.arxiv ? 'arxiv' : 'chiqarildi'));
  return candOut_(cur);
}
function aCandDelete_(user, req) {
  var cur = null;
  rowsW_('cand').forEach(function (r) { if (r.id === req.id) cur = r; });
  if (!cur) fail_('NOT_FOUND', 'Nomzod topilmadi.');
  dropRow_('cand', cur);
  log_(user, 'candidates.delete', cur.id + ' ' + cur.fio);
  return true;
}

// ---------- Vakansiyalar (So'rovlar jadvali) ----------
function sorovSheet_() {
  if (MEMO.sorovSh) return MEMO.sorovSh;
  var sh = sorovSs_().getSheetByName(SHEET_SOROV);
  if (!sh) fail_('SERVER', "\"So'rovlar\" varag'i topilmadi.");
  MEMO.sorovSh = sh;
  return sh;
}
function headerMap_(sh) {
  var n = sh.getLastColumn(), head = n ? sh.getRange(1, 1, 1, n).getValues()[0] : [], m = {};
  head.forEach(function (h, i) { var k = String(h).trim(); if (k && !(k in m)) m[k] = i + 1; });
  return m;
}
// Sana obyektlarini barqaror matnga aylantiradi (JSON kesh sana/vaqt zonasini buzmasligi uchun)
function packVals_(vals) {
  return vals.map(function (row) { return row.map(function (v) { return isDate_(v) ? cellStr_(v) : v; }); });
}
// So'rovlar xom qatorlari: {H, vals}. Kesh TTL 2 daqiqa (forma jadvalga mustaqil yozadi).
function sorovRaw_() {
  if (MEMO.sorovRaw) return MEMO.sorovRaw;
  var got = MEMO.force ? null : cgetObj_('x_sorov');
  if (!got) {
    var sh = sorovSheet_(), last = sh.getLastRow();
    got = last < 2 ? { H: {}, vals: [] } : { H: headerMap_(sh), vals: packVals_(sh.getRange(2, 1, last - 1, sh.getLastColumn()).getValues()) };
    cputObj_('x_sorov', got, EXT_TTL);
  }
  MEMO.sorovRaw = got;
  return got;
}
function dropSorovCache_() { MEMO.sorovRaw = null; cdel_('x_sorov'); }

// Vakansiyalar uchun bir martalik indekslar: nomzodlar soni va yopilgan sana (O(N) — har qator uchun qayta aylanmaydi)
function vacIndex_() {
  var counts = {}, yop = {};
  rows_('cand').forEach(function (c) {
    if (!c.vakansiya_id || c.arxiv === 'ha') return;
    var n = counts[c.vakansiya_id] || (counts[c.vakansiya_id] = { total: 0 });
    n.total++; n[c.bosqich] = (n[c.bosqich] || 0) + 1;
  });
  rows_('vachist').forEach(function (h) { if (h.ga === 'Yopildi' && h.vaqt > (yop[h.vakansiya_id] || '')) yop[h.vakansiya_id] = h.vaqt; });
  return { users: rows_('users'), counts: counts, yop: yop };
}
function vacOut_(row, H, ix) {
  var g = function (name) { return H[name] ? row[H[name] - 1] : ''; };
  var id = plain_(g('ID'));
  if (!id) return null;
  var holat = plain_(g('Holat')) || 'Yangi';
  var deadline = normDate_(g('Deadline'));
  var closed = holat === 'Yopildi' || holat === 'Bekor qilindi';
  var masulRaw = plain_(g("Mas'ul HR")), masul = '';
  ix.users.forEach(function (u) { if (!masul && (u.login === masulRaw.toLowerCase() || u.ism === masulRaw)) masul = u.login; });
  var counts = ix.counts[id] ? JSON.parse(JSON.stringify(ix.counts[id])) : { total: 0 };
  var yop = ix.yop[id] || '';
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
  var raw = sorovRaw_();
  if (!raw.vals.length) return [];
  var ix = vacIndex_(), out = [];
  raw.vals.forEach(function (row) { var v = vacOut_(row, raw.H, ix); if (v) out.push(v); });
  return out.reverse();
}
// Faqat 3 ta ustun yoziladi: Holat, Mas'ul HR, HR izohi (sarlavha matni bo'yicha topiladi).
// Yozishdan oldin sarlavha va ID varaqning o'zidan tekshiriladi (kesh eskirgan bo'lishi mumkin).
function aVacUpdate_(user, req) {
  var sh = sorovSheet_(), H = headerMap_(sh), id = String(req.id);
  if (!H['ID']) fail_('SERVER', 'ID ustuni topilmadi.');
  var r = 0, cached = MEMO.sorovRaw || (MEMO.force ? null : cgetObj_('x_sorov')), i;
  if (cached && cached.H && cached.H['ID']) {
    for (i = 0; i < cached.vals.length; i++) if (plain_(cached.vals[i][cached.H['ID'] - 1]) === id) { r = i + 2; break; }
    if (r && plain_(sh.getRange(r, H['ID']).getValue()) !== id) r = 0;
  }
  if (!r) {
    var last = sh.getLastRow(), ids = last >= 2 ? sh.getRange(2, H['ID'], last - 1, 1).getValues() : [];
    for (i = 0; i < ids.length; i++) if (plain_(ids[i][0]) === id) { r = i + 2; break; }
  }
  if (!r) fail_('NOT_FOUND', "So'rov topilmadi.");
  var changes = [];
  if (req.holat !== undefined) {
    if (VAC_STATUSES.indexOf(req.holat) < 0) bad_('Holat noto\'g\'ri.');
    if (!H['Holat']) fail_('SERVER', 'Holat ustuni topilmadi.');
    var old = plain_(sh.getRange(r, H['Holat']).getValue());
    if (old !== req.holat) {
      sh.getRange(r, H['Holat']).setValue(req.holat);
      addRow_('vachist', { vaqt: nowIso_(), vakansiya_id: id, login: user.login, dan: old, ga: req.holat });
      changes.push('Holat: ' + old + ' -> ' + req.holat);
    }
  }
  if (req.masul !== undefined) {
    if (!H["Mas'ul HR"]) fail_('SERVER', "Mas'ul HR ustuni topilmadi.");
    var val = '', login = String(req.masul || '').trim().toLowerCase();
    if (login) {
      var u = findUser_(rows_('users'), login);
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
  if (changes.length) log_(user, 'vacancies.update', id + ': ' + changes.join('; '));
  var row = packVals_(sh.getRange(r, 1, 1, sh.getLastColumn()).getValues())[0];
  dropSorovCache_();   // So'rovlar keshi keyingi o'qishda yangilanadi; qaytgan vakansiya esa varaqdan olingan yangi qator
  return vacOut_(row, H, vacIndex_());
}

// ---------- Xodimlar (faqat o'qish) ----------
var EMP_H = {
  num: '№', sent: 'Yuborilgan sana', fio: 'F.I.Sh', jins: 'Jinsi', tugilgan: "Tug'ilgan sana", telefon: 'Telefon', telegram: 'Telegram',
  tuman: 'Yashash tumani', oilaviy: 'Oilaviy holati', farzand: 'Farzandlar soni', talaba: 'Talaba', kompaniya: 'Kompaniya',
  filial: 'Filial', bolim: "Bo'lim", lavozim: 'Lavozim', kirgan: 'Ishga kirgan sana', kunlar: 'Ish kunlari', vaqt: 'Ish vaqti',
  tushlik: 'Tushlik vaqti', grafik: 'Grafik izohi', holat: 'Holat', izoh: 'HR izohi'
};
// Xodimlar xom qatorlari: {head, vals} (faqat o'qiladi). Kesh TTL 2 daqiqa.
function xodimRaw_() {
  if (MEMO.xodimRaw) return MEMO.xodimRaw;
  var got = MEMO.force ? null : cgetObj_('x_emp');
  if (!got) {
    var sh = xodimSs_().getSheetByName(SHEET_XODIMLAR);
    if (!sh) fail_('SERVER', "\"Xodimlar\" varag'i topilmadi.");
    var last = sh.getLastRow();
    got = last < 2 ? { head: [], vals: [] } : {
      head: sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String),
      vals: packVals_(sh.getRange(2, 1, last - 1, sh.getLastColumn()).getValues())
    };
    cputObj_('x_emp', got, EXT_TTL);
  }
  MEMO.xodimRaw = got;
  return got;
}
function empStatusMap_() { var st = {}; rows_('empst').forEach(function (r) { st[r.telefon_key] = r; }); return st; }
function empOut_(row, H, s) {
  var g = function (k) { var i = H[EMP_H[k]]; return i === undefined ? '' : row[i]; };
  var fio = plain_(g('fio'));
  if (!fio) return null;
  var tel = plain_(g('telefon')), key = phoneKey_(tel);
  var talaba = plain_(g('talaba')), kom = plain_(g('kompaniya'));
  var kunlar = plain_(g('kunlar'));
  return {
    key: key, num: num_(g('num')), yuborilgan: normDate_(g('sent')), fio: fio, jins: plain_(g('jins')), tugilgan: normDate_(g('tugilgan')),
    telefon: tel, telegram: plain_(g('telegram')), tuman: plain_(g('tuman')), oilaviy: plain_(g('oilaviy')), farzand: num_(g('farzand')),
    talaba: talaba, talaba_ha: /^ha/i.test(talaba), kompaniya: kom, companies: coKey_(kom), filial: plain_(g('filial')),
    bolim: plain_(g('bolim')), lavozim: plain_(g('lavozim')), kirgan: normDate_(g('kirgan')),
    kunlar: kunlar, kunlar_soni: kunlar ? kunlar.split(',').filter(function (x) { return x.trim(); }).length : 0,
    vaqt: plain_(g('vaqt')), tushlik: plain_(g('tushlik')), grafik: plain_(g('grafik')), forma_holati: plain_(g('holat')),
    ish_holati: s && s.ish_holati ? s.ish_holati : 'Faol', ketgan_sana: s ? normDate_(s.ketgan_sana) : '',
    sabab: s ? s.sabab : '', hr_izohi: s && s.hr_izohi ? s.hr_izohi : plain_(g('izoh'))
  };
}
function empHeaderIdx_(head) { var H = {}; head.forEach(function (h, i) { H[String(h).trim()] = i; }); return H; }
function aEmpList_() {
  var raw = xodimRaw_(), st = empStatusMap_();
  if (!raw.vals.length) return [];
  var H = empHeaderIdx_(raw.head), out = [];
  raw.vals.forEach(function (row) {
    var o = empOut_(row, H, st[phoneKey_(plain_(row[H[EMP_H.telefon]]))] || null);
    if (o) out.push(o);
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
  rowsW_('empst').forEach(function (r) { if (r.telefon_key === key) cur = r; });
  var o = {
    telefon_key: key, ish_holati: holat, ketgan_sana: ketgan, sabab: str_(req.sabab, 300), hr_izohi: txt_(req.hr_izohi, 2000),
    yangilangan: nowIso_(), kim: user.login
  };
  if (cur) { for (var k in o) cur[k] = o[k]; writeRow_(t, cur._r, strip_(cur)); touch_('empst'); } else cur = addRow_('empst', o);
  log_(user, 'employees.updateStatus', key + ' -> ' + holat);
  // Qaytadigan javob: to'liq xodim yozuvi (eski 5 ta maydon ham joyida)
  var res = { key: key, ish_holati: holat, ketgan_sana: ketgan, sabab: o.sabab, hr_izohi: o.hr_izohi };
  var raw = xodimRaw_(), H = empHeaderIdx_(raw.head), full = null;
  for (var i = 0; i < raw.vals.length && !full; i++) {
    if (phoneKey_(plain_(raw.vals[i][H[EMP_H.telefon]])) === key) full = empOut_(raw.vals[i], H, cur);
  }
  if (full) res = full;
  return res;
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
  return rows_('tasks').filter(function (r) { return taskVisible_(user, r); }).map(taskOut_);
}
function aTaskSave_(user, req) {
  var d = req.task || req;
  var title = str_(d.sarlavha, 160);
  if (title.length < 2) bad_('Sarlavhani kiriting.');
  var masul = str_(d.masul, 40);
  if (masul && !findUser_(rows_('users'), masul)) bad_("Mas'ul foydalanuvchi topilmadi.");
  var muddat = d.muddat ? normDate_(d.muddat) : '';
  if (d.muddat && !muddat) bad_("Muddat noto'g'ri.");
  var pr = PRIORITIES.indexOf(d.ustuvorlik) >= 0 ? d.ustuvorlik : 'Oddiy';
  var komp = COMPANIES.indexOf(d.kompaniya) >= 0 ? d.kompaniya : '';
  var t = tbl_('tasks'), rows = rowsW_('tasks'), now = nowIso_(), cur = null;
  var fields = { sarlavha: title, tavsif: txt_(d.tavsif, 3000), masul: masul, muddat: muddat, ustuvorlik: pr, kompaniya: komp, bogliq: str_(d.bogliq, 200) };
  if (d.id) {
    rows.forEach(function (r) { if (r.id === d.id) cur = r; });
    if (!cur) fail_('NOT_FOUND', 'Vazifa topilmadi.');
    if (!taskVisible_(user, cur)) fail_('FORBIDDEN', "Bu vazifani o'zgartirishga ruxsat yo'q.");
    for (var k in fields) cur[k] = fields[k];
    cur.yangilangan = now;
    writeRow_(t, cur._r, strip_(cur)); touch_('tasks');
    log_(user, 'tasks.save', cur.id + ' ' + title);
    return taskOut_(cur);
  }
  var st = taskStatus_(d.holat) || 'qilinadi', mx = 0;
  rows.forEach(function (r) { if (r.holat === st && num_(r.tartib) > mx) mx = num_(r.tartib); });
  var o = { id: nextId_(rows, 'T-', 'id', 4), yaratilgan: now, yangilangan: now, holat: st, tartib: String(mx + 1), yaratgan: user.login };
  for (var f in fields) o[f] = fields[f];
  var made = addRow_('tasks', o);
  log_(user, 'tasks.save', o.id + ' ' + title + ' (yangi)');
  return taskOut_(made);
}
function aTaskMove_(user, req) {
  var to = taskStatus_(req.holat);
  if (!to) bad_("Holat noto'g'ri.");
  var t = tbl_('tasks'), rows = rowsW_('tasks'), cur = null;
  rows.forEach(function (r) { if (r.id === req.id) cur = r; });
  if (!cur) fail_('NOT_FOUND', 'Vazifa topilmadi.');
  if (!taskVisible_(user, cur)) fail_('FORBIDDEN', "Bu vazifani o'zgartirishga ruxsat yo'q.");
  var from = cur.holat;
  cur.holat = to; cur.yangilangan = nowIso_();
  var col = rows.filter(function (r) { return r.holat === to && r.id !== cur.id; }).sort(function (a, b) { return num_(a.tartib) - num_(b.tartib); });
  var idx = req.tartib === undefined || req.tartib === null ? col.length : Math.max(0, Math.min(col.length, Math.floor(num_(req.tartib))));
  col.splice(idx, 0, cur);
  var changedOut = [];
  touch_('tasks');
  col.forEach(function (r, i) {
    var nv = String(i + 1);
    if (r.tartib !== nv || r === cur) { r.tartib = nv; writeRow_(t, r._r, strip_(r)); if (r !== cur && taskVisible_(user, r)) changedOut.push(taskOut_(r)); }
  });
  if (from !== to) log_(user, 'tasks.move', cur.id + ': ' + from + ' -> ' + to);
  var mv = taskOut_(cur); mv.changed = changedOut;   // eski maydonlar joyida; qo'shimcha: changed (tartibi o'zgargan ko'rinadigan vazifalar)
  return mv;
}
function aTaskDelete_(user, req) {
  var cur = null;
  rowsW_('tasks').forEach(function (r) { if (r.id === req.id) cur = r; });
  if (!cur) fail_('NOT_FOUND', 'Vazifa topilmadi.');
  if (!taskVisible_(user, cur)) fail_('FORBIDDEN', "Bu vazifani o'chirishga ruxsat yo'q.");
  dropRow_('tasks', cur);
  log_(user, 'tasks.delete', cur.id + ' ' + cur.sarlavha);
  return true;
}

// ---------- Foydalanuvchilar (admin) ----------
function aUsersList_() { return rows_('users').map(pubUser_); }
function aUsersAdd_(user, req) {
  var login = String(req.login || '').trim().toLowerCase(), ism = str_(req.ism, 80), rol = String(req.rol || '');
  if (!/^[a-z0-9_.]{3,30}$/.test(login)) bad_("Login 3–30 ta belgi: kichik lotin harflari, raqam, nuqta yoki _.");
  if (ism.length < 2) bad_('Ismni kiriting.');
  if (ROLES.indexOf(rol) < 0) bad_("Rol noto'g'ri.");
  var rows = rowsW_('users');
  if (findUser_(rows, login)) bad_('Bunday login mavjud.');
  var pass = randomPassword_(), salt = randomHex_(16);
  addRow_('users', { login: login, ism: ism, rol: rol, parol_hash: hash_(salt, pass), salt: salt, faol: 'ha', yaratilgan: nowIso_(), oxirgi_kirish: '' });
  flush_(true); bumpUver_();
  log_(user, 'users.add', login + ' (' + rol + ')');
  return { login: login, parol: pass };
}
function aUsersReset_(user, req) {
  var t = tbl_('users'), u = findUser_(rowsW_('users'), req.login);
  if (!u) fail_('NOT_FOUND', 'Foydalanuvchi topilmadi.');
  var pass = randomPassword_(), salt = randomHex_(16);
  u.salt = salt; u.parol_hash = hash_(salt, pass);
  writeRow_(t, u._r, strip_(u)); touch_('users'); flush_(true); bumpUver_();
  cache_().remove('fail_' + u.login);
  log_(user, 'users.resetPassword', u.login);
  return { login: u.login, parol: pass };
}
function aUsersUpdate_(user, req) {
  var t = tbl_('users'), rows = rowsW_('users'), u = findUser_(rows, req.login);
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
  if (ch.length) { writeRow_(t, u._r, strip_(u)); touch_('users'); flush_(true); bumpUver_(); log_(user, 'users.update', u.login + ': ' + ch.join('; ')); }
  return pubUser_(u);
}
function aJournal_(user, req) {
  var lim = Math.max(1, Math.min(500, Math.floor(num_(req.limit)) || 200));
  var lt = tbl_('log'), last = lt.sh.getLastRow(), rows = [];
  if (last >= 2) {   // faqat oxirgi qatorlar o'qiladi (jurnal o'sib boradi)
    var from = Math.max(2, last - lim + 1), vals = lt.sh.getRange(from, 1, last - from + 1, lt.keys.length).getValues();
    vals.forEach(function (v) { if (v.some(function (x) { return x !== ''; })) { var o = {}; lt.keys.forEach(function (k, j) { o[k] = cellStr_(v[j]); }); rows.push(o); } });
  }
  return rows.slice(-lim).reverse().map(function (r) { return { vaqt: r.vaqt, login: r.login, action: r.action, tafsilot: r.tafsilot }; });
}

// ---------- Birinchi sozlash (muharrirdan bir marta ishga tushiriladi) ----------
function setup() {
  MEMO = {};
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
  cdel_('t_users'); bumpTver_('users'); bumpUver_();
  [{ login: 'ali', ism: 'Ali Zairov', rol: 'admin' }, { login: 'hr', ism: 'HR bo\'limi', rol: 'hr' }, { login: 'rekruter', ism: 'Rekruter', rol: 'rekruter' }]
    .forEach(function (u) {
      if (findUser_(rows, u.login)) return;
      var pass = randomPassword_(), salt = randomHex_(16);
      appendRow_(t, { login: u.login, ism: u.ism, rol: u.rol, parol_hash: hash_(salt, pass), salt: salt, faol: 'ha', yaratilgan: nowIso_(), oxirgi_kirish: '' });
      result.push({ login: u.login, parol: pass, rol: u.rol });
    });
  cdel_('t_users'); bumpTver_('users'); bumpUver_();   // yangi foydalanuvchilar keshga qayta o'qiladi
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
  MEMO = {};
  var t = tbl_('users'), u = findUser_(rowsFresh_('users'), login);
  if (!u) throw new Error('Foydalanuvchi topilmadi: ' + login);
  u.salt = randomHex_(16); u.parol_hash = hash_(u.salt, String(newPassword));
  writeRow_(t, u._r, strip_(u)); touch_('users'); flush_(true); bumpUver_();
  cache_().remove('fail_' + u.login);
  log_(null, 'setPassword', u.login);
  Logger.log('Parol almashtirildi: ' + u.login);
  return true;
}
