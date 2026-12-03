/**
 * Vakansiya so'rovi — Google Apps Script (jadvalga bog'langan).
 * Savod o'quv markazi va Avto Akbar avtomaktabi HR bo'limi uchun.
 *
 * Birinchi marta: setup() funksiyasini qo'lda bir marta ishga tushiring.
 */

const SHEET_REQUESTS = "So'rovlar";
const SHEET_SETTINGS = "Sozlamalar";
const TZ_DEFAULT = "Asia/Tashkent";

// So'rovlar jadvali ustunlari. Ustun raqami va harfi shu ro'yxatdan avtomatik hisoblanadi
// (col_ va colLetter_), shuning uchun ustun qo'shsangiz yoki olib tashlasangiz, boshqa joyni o'zgartirish shart emas.
const HEADERS = [
  "ID", "Yuborilgan", "Kompaniya", "Filial", "So'rovchi", "So'rovchi lavozimi",
  "Vakansiya", "Soni", "Sabab", "Kim o'rniga", "Bandlik turi", "Ish jadvali", "Maosh (dan)", "Maosh (gacha)",
  "Vazifalar", "Tajriba", "Ma'lumoti", "Tillar", "Qo'shimcha talablar", "Deadline", "Ustuvorlik",
  "Suhbatda qatnashadi", "Izoh", "Holat", "Mas'ul HR", "Qolgan kun", "HR izohi"
];
// Sarlavha nomi -> 1-asosli ustun raqami
// Jadval: skript jadvalga bog'langan bo'lsa o'sha jadval, aks holda shu ID bo'yicha ochiladi.
// Boshqa jadvalga ko'chirilsa, shu ID ni yangilang (jadval havolasidagi /d/ dan keyingi qism).
const SPREADSHEET_ID = "1tDLOX7l9OlblMeEhbXza3wdqvO1rCDhwlqHPe0d9QlM";
function ss_() {
  return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(SPREADSHEET_ID);
}

function col_(name) {
  const i = HEADERS.indexOf(name);
  if (i < 0) throw new Error("Ustun topilmadi: " + name);
  return i + 1;
}
// 1-asosli ustun raqami -> harf (1 = A, 27 = AA)
function colLetter_(n) {
  let s = "";
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}
const COL_DEADLINE = col_("Deadline"), COL_STATUS = col_("Holat"), COL_REMAIN = col_("Qolgan kun");
// Ustun kengligi (sarlavha nomi bo'yicha; ko'rsatilmagan ustun 120 px)
const WIDTHS = {
  "ID": 80, "Yuborilgan": 130, "Kompaniya": 170, "Filial": 90, "So'rovchi": 150, "So'rovchi lavozimi": 140,
  "Vakansiya": 160, "Soni": 55, "Sabab": 140, "Kim o'rniga": 140, "Bandlik turi": 120, "Ish jadvali": 150,
  "Maosh (dan)": 95, "Maosh (gacha)": 95, "Vazifalar": 300, "Tajriba": 110, "Ma'lumoti": 110, "Tillar": 130,
  "Qo'shimcha talablar": 260, "Deadline": 100, "Ustuvorlik": 120, "Suhbatda qatnashadi": 170, "Izoh": 240,
  "Holat": 150, "Mas'ul HR": 130, "Qolgan kun": 85, "HR izohi": 260
};
// Matn qatlamli (wrap) ustunlar
const WRAP_COLS = ["Kompaniya", "Vakansiya", "Kim o'rniga", "Bandlik turi", "Ish jadvali", "Vazifalar", "Tajriba", "Tillar", "Qo'shimcha talablar",
  "Suhbatda qatnashadi", "Izoh", "HR izohi"].map(col_);
// Matn sifatida saqlanadigan ustunlar (Sheets "9:00" ni vaqtga, "=..." ni formulaga aylantirmasligi uchun)
const TEXT_COLS = ["ID", "Kompaniya", "Filial", "So'rovchi", "So'rovchi lavozimi", "Vakansiya", "Sabab", "Kim o'rniga", "Bandlik turi",
  "Ish jadvali", "Vazifalar", "Tajriba", "Ma'lumoti", "Tillar", "Qo'shimcha talablar", "Ustuvorlik", "Suhbatda qatnashadi", "Izoh",
  "Mas'ul HR", "HR izohi"].map(col_);

const STATUSES = ["Yangi", "Ishda", "Nomzodlar yuborildi", "Suhbat bosqichida", "Yopildi", "To'xtatildi", "Bekor qilindi"];
const STATUS_COLORS = {
  "Yangi": ["#DCEBFA", "#1B4F8A"],
  "Ishda": ["#FFF1CC", "#7A5600"],
  "Nomzodlar yuborildi": ["#E8E1F7", "#4B3A8C"],
  "Suhbat bosqichida": ["#FDE3D0", "#8A4210"],
  "Yopildi": ["#D9EEDF", "#1F5C45"],
  "To'xtatildi": ["#E7E6E1", "#55544E"],
  "Bekor qilindi": ["#F6D9D6", "#8E2A22"]
};

// Boshlang'ich ro'yxatlar (Sozlamalar bo'sh bo'lsa shu yoziladi; index.html bilan bir xil)
// Filiallar (xodimlar anketasidagi ro'yxat). Kompaniyaga xos qilish uchun "Sozlamalar" varag'ida tahrirlang.
const BR = ["MINOR filiali", "INTEGRO filiali", "PARKETSKIY filiali", "UCHTEPA filiali", "QORASUV 6 filiali", "IBN SINO filiali", "YUNUSOBOD filiali", "KADISHEVA filiali", "TTZ filiali", "Yunusobod tumani Bog'ishamol filiali", "OHUNBOBOYEV filiali", "SERGELI filiali", "KO'KCHA filiali", "CHILONZOR 19 filiali", "QORAQAMISH filiali", "QATORTOL BOZOR filiali", "RISIVIY filiali", "ANGREN filiali", "Chorsu filiali (IYMAN)", "Chorsu filiali (AZHAR)", "Chorsu filiali (TABAYYUN)", "Bosh ofis"];
const DEFAULTS = {
  companies: [
    { id: "savod", name: "Savod o'quv markazi", branches: BR },
    { id: "avtoakbar", name: "Avto Akbar avtomaktabi", branches: BR }
  ],
  positions: {
    savod: ["O'qituvchi", "Administrator", "Sotuv menejeri", "Metodist", "Farrosh"],
    avtoakbar: ["Haydovchilik instruktori", "Nazariya o'qituvchisi", "Administrator", "Sotuv menejeri", "Mexanik"]
  }
};

// ============================================================
// 1) SOZLASH (bir marta qo'lda ishga tushiriladi)
// ============================================================
function setup() {
  const ss = ss_();
  if (!ss) throw new Error("Skript jadvalga bog'lanmagan. Jadvaldan: Kengaytmalar > Apps Script orqali oching.");
  ss.setSpreadsheetTimeZone(TZ_DEFAULT);
  setupRequests_(ss);
  setupSettings_(ss);
  SpreadsheetApp.flush();
  Logger.log("Tayyor: '" + SHEET_REQUESTS + "' va '" + SHEET_SETTINGS + "' varaqlari sozlandi.");
}

function setupRequests_(ss) {
  const sh = ss.getSheetByName(SHEET_REQUESTS) || ss.insertSheet(SHEET_REQUESTS);
  const n = HEADERS.length;

  // Kerakli ustunlar soni va qatorlar yetarli bo'lsin
  if (sh.getMaxColumns() < n) sh.insertColumnsAfter(sh.getMaxColumns(), n - sh.getMaxColumns());
  if (sh.getMaxRows() < 500) sh.insertRowsAfter(sh.getMaxRows(), 500 - sh.getMaxRows());
  const rows = sh.getMaxRows() - 1;

  // Sarlavha qatori
  sh.getRange(1, 1, 1, n).setValues([HEADERS])
    .setFontWeight("bold").setFontColor("#FFFFFF").setBackground("#1F5C45")
    .setVerticalAlignment("middle").setWrap(true);
  sh.setRowHeight(1, 38);
  sh.setFrozenRows(1);

  // Ustun kengligi
  HEADERS.forEach(function (h, i) { sh.setColumnWidth(i + 1, WIDTHS[h] || 120); });

  // Formatlar: avval matn ustunlari, keyin sana va raqamlar
  TEXT_COLS.forEach(function (c) { sh.getRange(2, c, rows, 1).setNumberFormat("@"); });
  sh.getRange(2, col_("Yuborilgan"), rows, 1).setNumberFormat("dd.mm.yyyy hh:mm");
  sh.getRange(2, COL_DEADLINE, rows, 1).setNumberFormat("dd.mm.yyyy");
  sh.getRange(2, COL_REMAIN, rows, 1).setNumberFormat("0");
  sh.getRange(2, col_("Maosh (dan)"), rows, 2).setNumberFormat("#,##0"); // dan + gacha yonma-yon turadi
  sh.getRange(2, 1, rows, n).setVerticalAlignment("top");
  WRAP_COLS.forEach(function (c) { sh.getRange(2, c, rows, 1).setWrap(true); });

  // Holat ustuni: ro'yxat (dropdown)
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(STATUSES, true).setAllowInvalid(false).build();
  sh.getRange(2, COL_STATUS, rows, 1).setDataValidation(rule);

  // Shartli formatlash
  const statusRange = sh.getRange(2, COL_STATUS, rows, 1);
  const remainRange = sh.getRange(2, COL_REMAIN, rows, 1);
  const rules = [];
  const R = "$" + colLetter_(COL_REMAIN) + "2", H = "$" + colLetter_(COL_STATUS) + "2";
  // Qolgan kun: qizil (<=3) va sariq (<=7), faqat yopilmagan so'rovlar uchun
  rules.push(SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=AND(ISNUMBER(' + R + '),' + R + '<=3,' + H + '<>"Yopildi",' + H + '<>"Bekor qilindi")')
    .setBackground("#F4C7C3").setFontColor("#8E1B14").setBold(true).setRanges([remainRange]).build());
  rules.push(SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=AND(ISNUMBER(' + R + '),' + R + '>3,' + R + '<=7,' + H + '<>"Yopildi",' + H + '<>"Bekor qilindi")')
    .setBackground("#FCE8B2").setFontColor("#7A5600").setRanges([remainRange]).build());
  // Holat ranglari
  STATUSES.forEach(function (s) {
    rules.push(SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo(s).setBackground(STATUS_COLORS[s][0]).setFontColor(STATUS_COLORS[s][1])
      .setRanges([statusRange]).build());
  });
  sh.setConditionalFormatRules(rules);

  // Filtr
  if (!sh.getFilter()) sh.getRange(1, 1, sh.getMaxRows(), n).createFilter();
}

function setupSettings_(ss) {
  const sh = ss.getSheetByName(SHEET_SETTINGS) || ss.insertSheet(SHEET_SETTINGS);
  const head = function (range) {
    range.setFontWeight("bold").setFontColor("#FFFFFF").setBackground("#1F5C45").setVerticalAlignment("middle");
  };
  sh.getRange("A1:C1").setValues([["Kompaniya ID", "Kompaniya nomi", "Filial"]]);
  sh.getRange("E1:F1").setValues([["Kompaniya ID", "Lavozim"]]);
  head(sh.getRange("A1:C1"));
  head(sh.getRange("E1:F1"));
  sh.setFrozenRows(1);
  sh.setRowHeight(1, 32);
  [150, 220, 140, 30, 150, 240, 30, 440].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });

  // Ro'yxatlar bo'sh bo'lsagina boshlang'ich ma'lumot yoziladi
  const empty = sh.getLastRow() < 2 ||
    (sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues().every(function (r) { return r.every(function (c) { return c === ""; }); }));
  if (empty) {
    const left = [], right = [];
    DEFAULTS.companies.forEach(function (c) {
      c.branches.forEach(function (b) { left.push([c.id, c.name, b]); });
    });
    Object.keys(DEFAULTS.positions).forEach(function (id) {
      DEFAULTS.positions[id].forEach(function (p) { right.push([id, p]); });
    });
    sh.getRange(2, 1, left.length, 3).setValues(left);
    sh.getRange(2, 5, right.length, 2).setValues(right);
  }

  // Izoh (HR uchun)
  const note = [
    "ESLATMA (HR uchun)",
    "Bu ro'yxatlar so'rov formasida ko'rinadi. Shu yerda o'zgartirsangiz, forma avtomatik yangilanadi (kodga tegish shart emas).",
    "A–C ustun: kompaniya ID, nomi va filiali. Har bir filial alohida qatorda, ID va nom takrorlanadi. Yangi filial qo'shish uchun yangi qator yozing.",
    "E–F ustun: kompaniya ID va lavozim. Har bir lavozim alohida qatorda. Bu lavozimlar formada taklif sifatida chiqadi.",
    "Kompaniya ID ni o'zgartirmang (savod, avtoakbar) — lotin harflarda, bo'sh joysiz bo'lsin."
  ];
  sh.getRange(1, 8, note.length, 1).setValues(note.map(function (t) { return [t]; }))
    .setWrap(true).setVerticalAlignment("top").setFontColor("#55544E");
  sh.getRange(1, 8).setFontWeight("bold").setFontColor("#1F5C45");
}

// ============================================================
// 2) GET: forma sozlamalarini berish
// ============================================================
function doGet(e) {
  const action = e && e.parameter ? e.parameter.action : "";
  if (action === "config") {
    try {
      return json_(readConfig_());
    } catch (err) {
      console.error(err);
      return json_({ ok: false, error: "Sozlamalarni o'qib bo'lmadi." });
    }
  }
  return json_({ ok: true, service: "Vakansiya so'rovi API" });
}

// Sozlamalar varag'idan ro'yxatlarni o'qiydi
function readConfig_() {
  const ss = ss_();
  const sh = ss.getSheetByName(SHEET_SETTINGS);
  if (!sh || sh.getLastRow() < 2) return JSON.parse(JSON.stringify(DEFAULTS));
  const vals = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues();
  const map = {}, order = [], positions = {};
  vals.forEach(function (r) {
    const id = str_(r[0]), name = str_(r[1]), branch = str_(r[2]);
    if (id) {
      if (!map[id]) { map[id] = { id: id, name: name || id, branches: [] }; order.push(id); }
      else if (name && map[id].name === id) map[id].name = name;
      if (branch && map[id].branches.indexOf(branch) < 0) map[id].branches.push(branch);
    }
    const pid = str_(r[4]), pos = str_(r[5]);
    if (pid && pos) {
      positions[pid] = positions[pid] || [];
      if (positions[pid].indexOf(pos) < 0) positions[pid].push(pos);
    }
  });
  if (!order.length) return JSON.parse(JSON.stringify(DEFAULTS));
  return { companies: order.map(function (id) { return map[id]; }), positions: positions };
}

// ============================================================
// 3) POST: yangi so'rovni qabul qilish
// ============================================================
function doPost(e) {
  let lock = null;
  let result = null;
  try {
    if (!e || !e.postData || !e.postData.contents) return json_({ ok: false, error: "So'rov bo'sh keldi." });
    if (e.postData.contents.length > 60000) return json_({ ok: false, error: "So'rov juda katta." });

    let data;
    try { data = JSON.parse(e.postData.contents); }
    catch (err) { return json_({ ok: false, error: "Ma'lumot formati noto'g'ri." }); }
    if (!data || typeof data !== "object") return json_({ ok: false, error: "Ma'lumot formati noto'g'ri." });

    // Honeypot: botlar to'ldiradi, odamlar ko'rmaydi. Jim "muvaffaqiyat" qaytaramiz, yozmaymiz.
    if (str_(data.website)) return json_({ ok: true, id: "VS-0000" });

    const ss = ss_();
    const tz = ss.getSpreadsheetTimeZone();
    const v = validate_(data, readConfig_(), tz);
    if (v.error) return json_({ ok: false, error: v.error });
    const d = v.value;

    lock = LockService.getScriptLock();
    try { lock.waitLock(20000); }
    catch (err) { lock = null; return json_({ ok: false, error: "Server band. Bir daqiqadan keyin qayta urinib ko'ring." }); }

    const sh = ss.getSheetByName(SHEET_REQUESTS);
    if (!sh) throw new Error("'" + SHEET_REQUESTS + "' varag'i topilmadi. setup() ni ishga tushiring.");

    // Ketma-ket ID: VS-0001, VS-0002...
    const props = PropertiesService.getScriptProperties();
    let n = Number(props.getProperty("REQ_COUNTER")) || lastIdNumber_(sh);
    n += 1;
    const id = "VS-" + String(n).padStart(4, "0");

    const values = {
      "ID": id, "Yuborilgan": new Date(), "Kompaniya": d.companyName, "Filial": d.branch,
      "So'rovchi": d.requesterName, "So'rovchi lavozimi": d.requesterRole,
      "Vakansiya": d.position, "Soni": d.headcount, "Sabab": d.reason, "Kim o'rniga": d.replacing,
      "Bandlik turi": d.employmentType, "Ish jadvali": d.schedule,
      "Maosh (dan)": d.salaryNegotiable ? "Kelishiladi" : d.salaryFrom,
      "Maosh (gacha)": d.salaryNegotiable ? "Kelishiladi" : d.salaryTo,
      "Vazifalar": d.duties, "Tajriba": d.experience, "Ma'lumoti": d.education, "Tillar": d.languages,
      "Qo'shimcha talablar": d.extraRequirements, "Deadline": d.deadlineDate, "Ustuvorlik": d.priority,
      "Suhbatda qatnashadi": d.interviewers, "Izoh": d.comment, "Holat": "Yangi"
    };
    const row = HEADERS.map(function (h) { return values[h] === undefined ? "" : values[h]; });

    sh.appendRow(row);
    let r = sh.getLastRow();
    if (sh.getRange(r, 1).getValue() !== id) { // ehtiyot chorasi: qatorni ID bo'yicha topamiz (ID — 1-ustun)
      const f = sh.getRange("A:A").createTextFinder(id).matchEntireCell(true).findNext();
      if (f) r = f.getRow();
    }
    // Qolgan kun = Deadline - bugun (Holat "Yopildi"/"Bekor qilindi" bo'lsa bo'sh); harflar HEADERS dan olinadi
    const hc_ = colLetter_(COL_STATUS) + r, dc_ = colLetter_(COL_DEADLINE) + r;
    sh.getRange(r, COL_REMAIN).setFormula('=IF(OR(' + hc_ + '="Yopildi",' + hc_ + '="Bekor qilindi"),"",' + dc_ + '-TODAY())');
    props.setProperty("REQ_COUNTER", String(n));

    result = { id: id, d: d, ssUrl: ss.getUrl(), tz: tz };
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, error: "Server xatosi. Birozdan keyin qayta urinib ko'ring." });
  } finally {
    if (lock) { try { lock.releaseLock(); } catch (e2) { /* e'tiborsiz */ } }
  }

  // Telegram xabari — qulfdan keyin; xato bo'lsa ham so'rov saqlangan bo'ladi
  try { notifyTelegram_(result.id, result.d, result.ssUrl, result.tz); }
  catch (err) { console.error("Telegram: " + err); }

  return json_({ ok: true, id: result.id });
}

// ============================================================
// 4) Tekshirish va tozalash
// ============================================================
function validate_(raw, config, tz) {
  const d = {};
  const fail = function (msg) { return { error: msg }; };

  const co = config.companies.filter(function (c) { return c.id === str_(raw.company); })[0];
  if (!co) return fail("Kompaniya noto'g'ri tanlangan.");
  d.companyName = co.name;

  d.branch = clean_(raw.branch, 80);
  if (!d.branch) return fail("Filialni tanlang.");

  d.requesterName = clean_(raw.requesterName, 100);
  if (d.requesterName.length < 3) return fail("F.I.Sh ni kiriting.");
  d.requesterRole = clean_(raw.requesterRole, 80);
  if (!d.requesterRole) return fail("Lavozimingizni kiriting.");

  d.position = clean_(raw.position, 100);
  if (!d.position) return fail("Lavozim nomini kiriting.");

  const hc = Number(raw.headcount);
  if (!(hc >= 1 && hc <= 20) || Math.floor(hc) !== hc) return fail("Xodimlar soni 1 dan 20 gacha bo'lishi kerak.");
  d.headcount = hc;

  d.reason = clean_(raw.reason, 60);
  if (!d.reason) return fail("Vakansiya sababini tanlang.");
  d.replacing = clean_(raw.replacing, 120);
  if (d.reason.indexOf("o'rniga") > -1) {
    if (!d.replacing) return fail("Kimning o'rniga ekanini kiriting.");
  } else {
    d.replacing = "";
  }

  d.employmentType = clean_(raw.employmentType, 40);
  d.schedule = clean_(raw.schedule, 120);

  d.salaryNegotiable = raw.salaryNegotiable === true;
  d.salaryFrom = num_(raw.salaryFrom);
  d.salaryTo = num_(raw.salaryTo);
  if (!d.salaryNegotiable && d.salaryFrom !== "" && d.salaryTo !== "" && d.salaryTo < d.salaryFrom) {
    return fail("Maosh \"gacha\" qiymati \"dan\" qiymatidan kam bo'lmasligi kerak.");
  }

  d.duties = clean_(raw.duties, 1500);
  if (d.duties.length < 15) return fail("Asosiy vazifalarni batafsilroq yozing.");
  d.experience = clean_(raw.experience, 40);
  d.education = clean_(raw.education, 40);
  const langs = Array.isArray(raw.languages) ? raw.languages : [];
  d.languages = langs.slice(0, 10).map(function (x) { return clean_(x, 30); }).filter(Boolean).join(", ");
  d.extraRequirements = clean_(raw.extraRequirements, 1500);

  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str_(raw.deadline));
  if (!m) return fail("Muddat sanasini kiriting.");
  const todayStr = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
  if (str_(raw.deadline) < todayStr) return fail("Muddat o'tib ketgan sana bo'lishi mumkin emas.");
  d.deadlineStr = str_(raw.deadline);
  d.deadlineDate = Utilities.parseDate(d.deadlineStr, tz, "yyyy-MM-dd"); // haqiqiy sana sifatida yoziladi

  d.priority = clean_(raw.priority, 30) || "Oddiy";
  d.interviewers = clean_(raw.interviewers, 150);
  d.comment = clean_(raw.comment, 1500);
  return { value: d };
}

// Matnni tozalash: boshqaruv belgilari, formula belgilari (= + - @) va uzunlik
function clean_(v, max) {
  let s = (v == null ? "" : String(v)).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
  s = s.slice(0, max);
  // Formula sifatida o'qilmasligi uchun boshiga ' qo'yiladi (matn o'chmaydi, "- band" ro'yxatlari saqlanadi)
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
function str_(v) { return v == null ? "" : String(v).trim(); }
function num_(v) {
  const s = String(v == null ? "" : v).replace(/\D/g, "");
  return s ? Number(s) : "";
}
// Jadvaldagi eng katta VS-raqam (hisoblagich yo'q bo'lsa)
function lastIdNumber_(sh) {
  const last = sh.getLastRow();
  if (last < 2) return 0;
  const ids = sh.getRange(2, 1, last - 1, 1).getValues();
  let max = 0;
  ids.forEach(function (r) {
    const m = /^VS-(\d+)$/.exec(String(r[0]));
    if (m) max = Math.max(max, Number(m[1]));
  });
  return max;
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ============================================================
// 5) Telegram xabarnoma (ixtiyoriy)
//    Script properties: TG_BOT_TOKEN va TG_CHAT_ID
// ============================================================
function esc_(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function buildTelegramText_(id, d, ssUrl, tz) {
  const dl = Utilities.formatDate(d.deadlineDate, tz, "dd.MM.yyyy");
  const salary = d.salaryNegotiable ? "Kelishiladi" :
    [d.salaryFrom !== "" ? "dan " + d.salaryFrom : "", d.salaryTo !== "" ? "gacha " + d.salaryTo : ""].filter(Boolean).join(" ") || "—";
  const lines = [
    "<b>Yangi vakansiya so'rovi " + esc_(id) + "</b>",
    "",
    "<b>" + esc_(d.companyName) + "</b> · " + esc_(d.branch),
    "Vakansiya: <b>" + esc_(d.position) + "</b> (" + esc_(d.headcount) + " ta)",
    "Sabab: " + esc_(d.reason) + (d.replacing ? " (" + esc_(d.replacing) + ")" : ""),
    "Ish haqi: " + esc_(salary),
    "Deadline: <b>" + esc_(dl) + "</b> · " + esc_(d.priority),
    "",
    "So'rovchi: " + esc_(d.requesterName) + ", " + esc_(d.requesterRole),
    "",
    '<a href="' + esc_(ssUrl) + '">Jadvalni ochish</a>'
  ];
  return lines.join("\n");
}

function sendTelegram_(text) {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty("TG_BOT_TOKEN");
  const chat = props.getProperty("TG_CHAT_ID");
  if (!token || !chat) return false; // sozlanmagan — jim o'tkazib yuboramiz
  const res = UrlFetchApp.fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({ chat_id: chat, text: text, parse_mode: "HTML", disable_web_page_preview: true }),
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) console.error("Telegram javobi: " + res.getContentText());
  return res.getResponseCode() === 200;
}

function notifyTelegram_(id, d, ssUrl, tz) {
  try { sendTelegram_(buildTelegramText_(id, d, ssUrl, tz)); }
  catch (err) { console.error("Telegram xatosi: " + err); }
}

// Qo'lda ishga tushirib tekshirish uchun
function testTelegram() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("TG_BOT_TOKEN") || !props.getProperty("TG_CHAT_ID")) {
    throw new Error("TG_BOT_TOKEN va TG_CHAT_ID Script properties'da kiritilmagan (README, 6-qadam).");
  }
  const ss = ss_();
  const tz = ss.getSpreadsheetTimeZone();
  const demo = {
    companyName: "Savod o'quv markazi", branch: "Filial 1", position: "Test lavozim", headcount: 1,
    reason: "Yangi o'rin", replacing: "", salaryNegotiable: true, salaryFrom: "", salaryTo: "",
    deadlineDate: new Date(), priority: "Oddiy", requesterName: "Test Foydalanuvchi", requesterRole: "Menejer"
  };
  const ok = sendTelegram_(buildTelegramText_("VS-TEST", demo, ss.getUrl(), tz));
  Logger.log(ok ? "Telegramga test xabar yuborildi." : "Yuborilmadi. Token va chat ID ni tekshiring (Ijro jurnaliga qarang).");
}
