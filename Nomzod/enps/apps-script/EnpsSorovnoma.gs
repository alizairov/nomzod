/**
 * eNPS so'rovnomasi — Google Apps Script (jadvalga bog'langan).
 * Savod o'quv markazi va Avto Akbar avtomaktabi xodimlari uchun ANONIM so'rovnoma.
 *
 * Birinchi marta: setup() funksiyasini qo'lda bir marta ishga tushiring.
 * setup() takror ishga tushirilsa ma'lumot o'chmaydi: "Hisobot" varag'i qayta yoziladi, qolganlariga faqat yetishmagani qo'shiladi.
 *
 * ANONIMLIK: ism, telefon, email, IP, user-agent saqlanmaydi. Vaqt faqat sana (yyyy-mm-dd). ID tasodifiy (masalan E-7K3Q9).
 */

const SHEET_ANSWERS = "Javoblar";
const SHEET_REPORT = "Hisobot";
const SHEET_SETTINGS = "Sozlamalar";
const TZ_DEFAULT = "Asia/Tashkent";
const MAX_ROWS = 5000;      // Hisobot formulalari shu qatorgacha o'qiydi
const MIN_GROUP = 5;        // shundan kam javobli guruh natijasi ko'rsatilmaydi

// Jadval: skript jadvalga bog'langan bo'lsa o'sha jadval; bo'lmasa shu ID bo'yicha ochiladi
// (jadval havolasidagi /d/ dan keyingi qism). Jadvaldan "Kengaytmalar > Apps Script" orqali ochsangiz, ID kerak emas.
const SPREADSHEET_ID = "";
function ss_() {
  const s = SpreadsheetApp.getActiveSpreadsheet() || (SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : null);
  if (!s) throw new Error("Skript jadvalga bog'lanmagan. Jadvaldan: Kengaytmalar > Apps Script orqali oching yoki SPREADSHEET_ID ni yozing.");
  return s;
}

// ---------- Ro'yxatlar (index.html / enps.js bilan bir xil) ----------
const NO_ANSWER = "Aytmaslikni afzal ko'raman";
const TENURE = ["3 oygacha", "3–12 oy", "1–3 yil", "3 yildan ortiq"];
const STAY = ["Albatta", "Ehtimol ha", "Bilmayman", "Ehtimol yo'q", "Yo'q"];
const JOBSEARCH = ["Yo'q", "Ba'zan o'ylayman", "Faol qidiryapman"];
const UNFAIR = ["Yo'q", "Ha", "Aytishni xohlamayman"];
const OTHER = "Boshqa";
const NONE_BLOCK = "Hech narsa xalaqit bermaydi";
const BLOCKERS = ["Maosh past", "Maosh kechikadi", "Ish yuklamasi ko'p", "Ish grafigi noqulay", "Rahbar munosabati", "Jamoadagi muhit", "O'sish imkoni yo'q", "O'qish/trening yo'q", "Vazifalar noaniq", "Jihoz va sharoit", "Ma'lumot yetib kelmaydi", "Jarima/mukofot adolatsiz", "Ortiqcha byurokratiya", OTHER, NONE_BLOCK];
const RETAINERS = ["Maosh", "Jamoa", "Rahbarim", "Ishning mazmuni", "O'sish imkoni", "Barqarorlik", "Uyga yaqinligi", "Qulay grafik", "Kompaniya obro'si", "Hozircha boshqa variant yo'q", OTHER];

// Likert bayonotlar: [kod, jadval sarlavhasi, to'liq matn]
const LIKERT = [
  ["q_role", "Vazifalar aniq", "Vazifalarim va mendan nima kutilayotgani aniq."],
  ["q_tools", "Jihoz/resurs", "Ishimni yaxshi bajarish uchun kerakli jihoz va resurslar bor."],
  ["q_load", "Ish yuklamasi", "Ish yuklamam me'yorida, ulgura olaman."],
  ["q_sched", "Grafik", "Ish grafigim va dam olish kunlarim oldindan ma'lum va barqaror."],
  ["q_mgr_respect", "Rahbar: hurmat", "Rahbarim menga hurmat bilan munosabatda bo'ladi."],
  ["q_mgr_feedback", "Rahbar: fikr", "Rahbarim ishim haqida muntazam fikr bildiradi (nima yaxshi, nimani yaxshilash kerak)."],
  ["q_mgr_open", "Rahbar: ochiqlik", "Muammo bo'lsa, rahbarimga bemalol murojaat qila olaman."],
  ["q_mgr_fair", "Rahbar: adolat", "Rahbarim hamma xodimlarga bir xil, adolatli munosabatda."],
  ["q_pay_fair", "Maosh mosligi", "Maoshim mehnatim va mas'uliyatimga mos."],
  ["q_pay_time", "Maosh o'z vaqtida", "Maosh o'z vaqtida va to'liq beriladi."],
  ["q_bonus", "Bonus/jarima", "Bonus, mukofot va jarimalar tizimi tushunarli va adolatli."],
  ["q_team", "Hamkorlik", "Hamkasblarim bilan yaxshi hamkorlikda ishlaymiz."],
  ["q_climate", "Jamoa muhiti", "Jamoada sog'lom muhit bor (g'iybat, guruhbozlik ishimga xalaqit bermaydi)."],
  ["q_safe", "Psix. xavfsizlik", "Xato qilsam yoki fikrim boshqacha bo'lsa, qo'rqmasdan ayta olaman."],
  ["q_cross", "Bo'limlararo", "Boshqa bo'lim va filiallar bilan ishlash oson."],
  ["q_growth", "O'sish", "Bu kompaniyada o'sish (lavozim, daromad) imkoniyatini ko'raman."],
  ["q_learn", "Rivojlanish", "Kasbiy rivojlanishim uchun imkon (trening, ustoz, o'qish) beriladi."],
  ["q_recog", "E'tirof", "Yaxshi ishim sezilib, e'tirof etiladi."],
  ["q_voice", "Fikr tinglanadi", "Fikr va takliflarim tinglanadi va hisobga olinadi."],
  ["q_trust", "Rahbariyatga ishonch", "Kompaniya rahbariyatiga ishonaman."],
  ["q_info", "Ma'lumot", "Kompaniyadagi o'zgarishlar haqida o'z vaqtida xabar topaman."],
  ["q_proud", "Faxr", "Shu kompaniyada ishlashimdan faxrlanaman."],
  ["q_balance", "Muvozanat", "Ish va shaxsiy hayotim o'rtasida muvozanat bor."],
  ["q_place", "Sharoit", "Ish joyidagi sharoit (xona, jihozlar, isitish/sovutish, xavfsizlik) qulay."]
];

// Javoblar jadvali ustunlari. Ustun raqami va harfi shu ro'yxatdan avtomatik hisoblanadi (col_ va colLetter_).
const HEAD_BEFORE = ["ID", "Sana", "Davr", "Kompaniya", "Filial", "Yo'nalish", "Staj", "Rahbar", "eNPS", "Toifa", "eNPS sababi", "Xizmat NPS", "1 yildan keyin", "Ish qidirish"];
const HEAD_AFTER = ["Xalaqit beradi", "Xalaqit (boshqa)", "Ushlab turadi", "Ushlab turadi (boshqa)", "Adolatsizlik", "Adolatsizlik izohi", "Birinchi o'zgarish", "Saqlash kerak", "Qo'shimcha"];
const HEADERS = HEAD_BEFORE.concat(LIKERT.map(function (q) { return q[1]; }), HEAD_AFTER);
const TEXT_HEADS = ["ID", "Davr", "Kompaniya", "Filial", "Yo'nalish", "Staj", "Rahbar", "Toifa", "eNPS sababi", "1 yildan keyin", "Ish qidirish",
  "Xalaqit beradi", "Xalaqit (boshqa)", "Ushlab turadi", "Ushlab turadi (boshqa)", "Adolatsizlik", "Adolatsizlik izohi", "Birinchi o'zgarish", "Saqlash kerak", "Qo'shimcha"];
const WRAP_HEADS = ["eNPS sababi", "Xalaqit beradi", "Xalaqit (boshqa)", "Ushlab turadi", "Ushlab turadi (boshqa)", "Adolatsizlik izohi", "Birinchi o'zgarish", "Saqlash kerak", "Qo'shimcha"];
const WIDE = { "eNPS sababi": 300, "Xalaqit beradi": 220, "Xalaqit (boshqa)": 220, "Ushlab turadi": 220, "Ushlab turadi (boshqa)": 220, "Adolatsizlik izohi": 260, "Birinchi o'zgarish": 260, "Saqlash kerak": 260, "Qo'shimcha": 260,
  "Kompaniya": 170, "Filial": 170, "Yo'nalish": 170, "Staj": 100, "Davr": 80, "Sana": 95, "ID": 80, "Toifa": 90, "eNPS": 60, "Xizmat NPS": 80, "1 yildan keyin": 110, "Ish qidirish": 130, "Rahbar": 70, "Adolatsizlik": 130 };

const GREEN = "#1F5C45";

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
// Javoblar varag'idagi ustun diapazoni (Hisobot formulalari uchun): Javoblar!$X$2:$X$5000
function rng_(name) { const L = colLetter_(col_(name)); return SHEET_ANSWERS + "!$" + L + "$2:$" + L + "$" + MAX_ROWS; }

// Boshlang'ich ro'yxatlar (Sozlamalar bo'sh bo'lsa shu yoziladi; index.html bilan bir xil)
const BR = ["MINOR filiali", "INTEGRO filiali", "PARKETSKIY filiali", "UCHTEPA filiali", "QORASUV 6 filiali", "IBN SINO filiali", "YUNUSOBOD filiali", "KADISHEVA filiali", "TTZ filiali", "Yunusobod tumani Bog'ishamol filiali", "OHUNBOBOYEV filiali", "SERGELI filiali", "KO'KCHA filiali", "CHILONZOR 19 filiali", "QORAQAMISH filiali", "QATORTOL BOZOR filiali", "RISIVIY filiali", "ANGREN filiali", "Chorsu filiali (IYMAN)", "Chorsu filiali (AZHAR)", "Chorsu filiali (TABAYYUN)", "Bosh ofis"];
const DEFAULTS = {
  period: "2026-Q4",
  companies: [
    { id: "savod", name: "Savod o'quv markazi", branches: BR },
    { id: "avtoakbar", name: "Avto Akbar avtomaktabi", branches: BR }
  ],
  areas: {
    savod: ["O'qituvchi", "Administrator / qabulxona", "Sotuv / marketing", "Metodist / o'quv bo'limi", "Ofis (buxgalteriya, HR, IT)", "Texnik xodim", "Boshqa"],
    avtoakbar: ["Haydovchilik instruktori", "Nazariya o'qituvchisi", "Administrator / qabulxona", "Sotuv / marketing", "Ofis (buxgalteriya, HR, IT)", "Texnik xodim / mexanik", "Boshqa"]
  }
};
function copy_(o) { return JSON.parse(JSON.stringify(o)); }

// ============================================================
// 1) SOZLASH (bir marta qo'lda ishga tushiriladi; takror chaqirish xavfsiz)
// ============================================================
function setup() {
  const ss = ss_();
  ss.setSpreadsheetTimeZone(TZ_DEFAULT);
  setupSettings_(ss);
  setupAnswers_(ss);
  setupReport_(ss);
  SpreadsheetApp.flush();
  Logger.log("Tayyor: '" + SHEET_ANSWERS + "', '" + SHEET_REPORT + "' va '" + SHEET_SETTINGS + "' varaqlari sozlandi.");
}

function headStyle_(range) {
  range.setFontWeight("bold").setFontColor("#FFFFFF").setBackground(GREEN).setVerticalAlignment("middle").setWrap(true);
}

function setupAnswers_(ss) {
  const sh = ss.getSheetByName(SHEET_ANSWERS) || ss.insertSheet(SHEET_ANSWERS);
  const n = HEADERS.length;
  if (sh.getMaxColumns() < n) sh.insertColumnsAfter(sh.getMaxColumns(), n - sh.getMaxColumns());
  if (sh.getMaxRows() < 1000) sh.insertRowsAfter(sh.getMaxRows(), 1000 - sh.getMaxRows());
  const rows = sh.getMaxRows() - 1;

  // Sarlavhalar: faqat bo'sh kataklar to'ldiriladi (mavjud ma'lumot va qo'lda o'zgartirishlar saqlanadi)
  const cur = sh.getRange(1, 1, 1, n).getValues()[0];
  const fill = HEADERS.map(function (h, i) { return cur[i] === "" ? h : cur[i]; });
  sh.getRange(1, 1, 1, n).setValues([fill]);
  headStyle_(sh.getRange(1, 1, 1, n));
  sh.setRowHeight(1, 38);
  sh.setFrozenRows(1);

  HEADERS.forEach(function (h, i) { sh.setColumnWidth(i + 1, WIDE[h] || 85); });
  TEXT_HEADS.forEach(function (h) { sh.getRange(2, col_(h), rows, 1).setNumberFormat("@"); });
  sh.getRange(2, col_("Sana"), rows, 1).setNumberFormat("yyyy-mm-dd");
  sh.getRange(2, col_("eNPS"), rows, 1).setNumberFormat("0");
  sh.getRange(2, col_("Xizmat NPS"), rows, 1).setNumberFormat("0");
  sh.getRange(2, col_(LIKERT[0][1]), rows, LIKERT.length).setNumberFormat("0").setHorizontalAlignment("center");
  sh.getRange(2, 1, rows, n).setVerticalAlignment("top");
  WRAP_HEADS.forEach(function (h) { sh.getRange(2, col_(h), rows, 1).setWrap(true); });

  // Toifa ustuniga shartli rang
  const cat = sh.getRange(2, col_("Toifa"), rows, 1);
  sh.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("Promoter").setBackground("#D4EDDA").setFontColor("#14532D").setRanges([cat]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("Passiv").setBackground("#FFF1CC").setFontColor("#7A5600").setRanges([cat]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("Detractor").setBackground("#F8D7DA").setFontColor("#8E1B14").setRanges([cat]).build()
  ]);
  if (!sh.getFilter()) sh.getRange(1, 1, sh.getMaxRows(), n).createFilter();
}

// Sozlamalar: A1:B1 "Faol davr"; 3-qatordan: A–C filiallar (kompaniya ID, nomi, filial), E–F yo'nalishlar (kompaniya ID, yo'nalish)
function setupSettings_(ss) {
  const sh = ss.getSheetByName(SHEET_SETTINGS) || ss.insertSheet(SHEET_SETTINGS);
  sh.getRange("A1").setValue("Faol davr").setFontWeight("bold");
  if (sh.getRange("B1").getValue() === "") sh.getRange("B1").setValue(DEFAULTS.period);
  sh.getRange("B1").setNumberFormat("@").setBackground("#FFF1CC").setFontWeight("bold");

  sh.getRange("A3:C3").setValues([["Kompaniya ID", "Kompaniya nomi", "Filial"]]);
  sh.getRange("E3:F3").setValues([["Kompaniya ID", "Yo'nalish"]]);
  headStyle_(sh.getRange("A3:C3"));
  headStyle_(sh.getRange("E3:F3"));
  sh.setFrozenRows(3);
  [150, 220, 240, 30, 150, 260, 30, 460].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });

  const last = sh.getLastRow();
  const empty = last < 4 || sh.getRange(4, 1, last - 3, 6).getValues().every(function (r) { return r.every(function (c) { return c === ""; }); });
  if (empty) {
    const left = [], right = [];
    DEFAULTS.companies.forEach(function (c) { c.branches.forEach(function (b) { left.push([c.id, c.name, b]); }); });
    Object.keys(DEFAULTS.areas).forEach(function (id) { DEFAULTS.areas[id].forEach(function (a) { right.push([id, a]); }); });
    sh.getRange(4, 1, left.length, 3).setValues(left);
    sh.getRange(4, 5, right.length, 2).setValues(right);
  }

  const note = [
    "ESLATMA (HR uchun)",
    "B1 — Faol davr (masalan 2026-Q4). Yangi chorakda shuni o'zgartiring (2027-Q1): forma va Hisobot yangi davrga o'tadi.",
    "A–C ustun: kompaniya ID, nomi va filiali. Har bir filial alohida qatorda, ID va nom takrorlanadi. Filial qo'shsangiz, 'Hisobot' varag'idagi filiallar jadvali uchun setup() ni qayta ishga tushiring (ma'lumot o'chmaydi).",
    "E–F ustun: kompaniya ID va yo'nalish. Har biri alohida qatorda. Formada tanlash tugmalari sifatida chiqadi.",
    "Kompaniya ID ni o'zgartirmang (savod, avtoakbar). 'Aytmaslikni afzal ko'raman' varianti formada filiallar oxiriga o'zi qo'shiladi."
  ];
  sh.getRange(1, 8, note.length, 1).setValues(note.map(function (t) { return [t]; }))
    .setWrap(true).setVerticalAlignment("top").setFontColor("#55544E");
  sh.getRange(1, 8).setFontWeight("bold").setFontColor(GREEN);
}

// ---------- Hisobot (formulalar bilan; har safar qayta yoziladi) ----------
function setupReport_(ss) {
  const sh = ss.getSheetByName(SHEET_REPORT) || ss.insertSheet(SHEET_REPORT);
  sh.clear();
  sh.clearConditionalFormatRules();
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).clearDataValidations();
  const cfg = readConfig_();
  const pick = function (id, i) { return cfg.companies.filter(function (c) { return c.id === id; })[0] || cfg.companies[i] || DEFAULTS.companies[i]; };
  const cos = [pick("savod", 0), pick("avtoakbar", 1)];

  const per = rng_("Davr"), co = rng_("Kompaniya"), cat = rng_("Toifa"), svc = rng_("Xizmat NPS"),
    stay = rng_("1 yildan keyin"), job = rng_("Ish qidirish"), blk = rng_("Xalaqit beradi");
  const LOW = '"<' + MIN_GROUP + ' javob"';
  const title = function (r, text, cols) {
    sh.getRange(r, 1).setValue(text);
    sh.getRange(r, 1, 1, cols).setFontWeight("bold").setFontSize(12).setBackground("#E3EFE8").setFontColor(GREEN);
  };
  const head = function (r, vals) { sh.getRange(r, 1, 1, vals.length).setValues([vals]); headStyle_(sh.getRange(r, 1, 1, vals.length)); sh.setRowHeight(r, 34); };

  // Tepa: davr tanlash va izoh
  sh.getRange("A1").setValue("Davr").setFontWeight("bold");
  sh.getRange("B1").setFormula("=" + SHEET_SETTINGS + "!$B$1").setBackground("#FFF1CC").setFontWeight("bold").setNumberFormat("@");
  sh.getRange("B1").setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInRange(ss.getSheetByName(SHEET_ANSWERS).getRange("C2:C" + MAX_ROWS), true).setAllowInvalid(true)
    .setHelpText("Davrni tanlang yoki qo'lda yozing (masalan 2026-Q4)").build());
  sh.getRange("C1").setValue("← davrni tanlang (standart: Sozlamalar > Faol davr)").setFontColor("#55544E");
  sh.getRange("A2").setValue("eNPS = Promoter% − Detractor%. −100 dan +100 gacha. 0 dan yuqori — yaxshi, +30 dan yuqori — juda yaxshi. " + MIN_GROUP + " dan kam javobli guruh natijasi ko'rsatilmaydi.")
    .setFontColor("#55544E").setFontStyle("italic");

  // Blok 1: kompaniya bo'yicha
  title(4, "1. Kompaniyalar bo'yicha eNPS", 9);
  head(5, ["Kompaniya", "Javoblar soni", "Promoter %", "Passiv %", "Detractor %", "eNPS", "Xizmat NPS", "1 yildan keyin: Albatta + Ehtimol ha %", "Faol qidiryapman %"]);
  const rowsCo = [[6, cos[0].name, true], [7, cos[1].name, true], [8, "Jami", false]];
  rowsCo.forEach(function (x) {
    const r = x[0], c = x[2] ? "," + co + ",$A" + r : "", base = per + ",$B$1" + c;
    const cnt = function (extra) { return "COUNTIFS(" + base + (extra ? "," + extra : "") + ")"; };
    const N = "$B" + r;
    const pct = function (num) { return "=IF(" + N + "<" + MIN_GROUP + "," + LOW + ",ROUND(" + num + "/" + N + "*100,0))"; };
    sh.getRange(r, 1).setValue(x[1]);
    sh.getRange(r, 2).setFormula("=" + cnt(""));
    sh.getRange(r, 3).setFormula(pct(cnt(cat + ',"Promoter"')));
    sh.getRange(r, 4).setFormula(pct(cnt(cat + ',"Passiv"')));
    sh.getRange(r, 5).setFormula(pct(cnt(cat + ',"Detractor"')));
    sh.getRange(r, 6).setFormula(pct("(" + cnt(cat + ',"Promoter"') + "-" + cnt(cat + ',"Detractor"') + ")"));
    sh.getRange(r, 7).setFormula(pct("(" + cnt(svc + ',">=9"') + "-" + cnt(svc + ',"<=6"') + ")"));
    sh.getRange(r, 8).setFormula(pct("(" + cnt(stay + ',"Albatta"') + "+" + cnt(stay + ',"Ehtimol ha"') + ")"));
    sh.getRange(r, 9).setFormula(pct(cnt(job + ',"Faol qidiryapman"')));
  });
  sh.getRange("A8:I8").setFontWeight("bold").setBorder(true, null, null, null, null, null, "#999999", SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange("C6:E8").setNumberFormat('0"%"');
  sh.getRange("H6:I8").setNumberFormat('0"%"');
  sh.getRange("F6:G8").setNumberFormat("+0;-0;0");
  sh.getRange("B6:I8").setHorizontalAlignment("center");
  sh.getRange("F6:F8").setFontWeight("bold");

  // Blok 2: Likert bayonotlar
  const L0 = 11;
  title(L0 - 1, "2. Bayonotlar bo'yicha o'rtacha ball (1–5; «Bilmayman» hisobga olinmaydi) va rozilik ulushi", 8);
  head(L0, ["Bayonot", "", "", "Jami", "", "", "Jami", "Bayonot matni"]);
  sh.getRange(L0, 2).setFormula("=$A$6"); sh.getRange(L0, 3).setFormula("=$A$7");
  sh.getRange(L0, 5).setFormula('="Qo\'shiladi % (4–5): "&$A$6'); sh.getRange(L0, 6).setFormula('="Qo\'shiladi % (4–5): "&$A$7');
  sh.getRange(L0, 7).setValue("Qo'shiladi % (4–5): Jami");
  sh.getRange(L0, 4).setValue("Jami (o'rtacha)");
  LIKERT.forEach(function (q, i) {
    const r = L0 + 1 + i, X = rng_(q[1]);
    sh.getRange(r, 1).setValue(q[1]);
    sh.getRange(r, 8).setValue(q[2]);
    [["$A$6", 2, 5], ["$A$7", 3, 6], [null, 4, 7]].forEach(function (g) {
      const c = g[0] ? "," + co + "," + g[0] : "", base = per + ",$B$1" + c;
      const n = "COUNTIFS(" + base + "," + X + ',">=1")';
      sh.getRange(r, g[1]).setFormula("=IF(" + n + "<" + MIN_GROUP + "," + LOW + ",ROUND(AVERAGEIFS(" + X + "," + base + "),2))");
      sh.getRange(r, g[2]).setFormula("=IF(" + n + "<" + MIN_GROUP + "," + LOW + ",ROUND(COUNTIFS(" + base + "," + X + ',">=4")/' + n + "*100,0))");
    });
  });
  const L1 = L0 + LIKERT.length;
  sh.getRange(L0 + 1, 2, LIKERT.length, 3).setNumberFormat("0.00").setHorizontalAlignment("center");
  sh.getRange(L0 + 1, 5, LIKERT.length, 3).setNumberFormat('0"%"').setHorizontalAlignment("center");
  const avg = sh.getRange(L0 + 1, 2, LIKERT.length, 3), a1 = "B" + (L0 + 1);
  const rules = [
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied("=AND(ISNUMBER(" + a1 + ")," + a1 + "<3)").setBackground("#F8D7DA").setFontColor("#8E1B14").setRanges([avg]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied("=AND(ISNUMBER(" + a1 + ")," + a1 + ">=3," + a1 + "<3.8)").setBackground("#FFF1CC").setFontColor("#7A5600").setRanges([avg]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied("=AND(ISNUMBER(" + a1 + ")," + a1 + ">=3.8)").setBackground("#D4EDDA").setFontColor("#14532D").setRanges([avg]).build()
  ];

  // Blok 3: filial bo'yicha
  let r = L1 + 3;
  title(r - 1, "3. Filial bo'yicha eNPS", 4);
  head(r, ["Kompaniya", "Filial", "Javoblar soni", "eNPS"]);
  const b3start = r + 1;
  r += 1;
  cos.forEach(function (c) {
    const list = c.branches.filter(function (b) { return b !== NO_ANSWER; }).concat([NO_ANSWER]);
    list.forEach(function (b) {
      const base = per + ",$B$1," + co + ",$A" + r + "," + rng_("Filial") + ",$B" + r;
      sh.getRange(r, 1).setValue(c.name);
      sh.getRange(r, 2).setValue(b);
      sh.getRange(r, 3).setFormula("=COUNTIFS(" + base + ")");
      sh.getRange(r, 4).setFormula("=IF($C" + r + "<" + MIN_GROUP + "," + LOW + ",ROUND((COUNTIFS(" + base + "," + cat + ',"Promoter")-COUNTIFS(' + base + "," + cat + ',"Detractor"))/$C' + r + "*100,0))");
      r++;
    });
  });
  const b3end = r - 1;
  sh.getRange(b3start, 3, Math.max(1, b3end - b3start + 1), 2).setHorizontalAlignment("center");
  sh.getRange(b3start, 4, Math.max(1, b3end - b3start + 1), 1).setNumberFormat("+0;-0;0");

  // eNPS ranglari (blok 1 va blok 3)
  const enpsRanges = [sh.getRange("F6:G8"), sh.getRange(b3start, 4, Math.max(1, b3end - b3start + 1), 1)];
  [["=AND(ISNUMBER(F6),F6<0)", "#F8D7DA", "#8E1B14"], ["=AND(ISNUMBER(F6),F6>=0,F6<30)", "#FFF1CC", "#7A5600"], ["=AND(ISNUMBER(F6),F6>=30)", "#D4EDDA", "#14532D"]].forEach(function (x) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(x[0]).setBackground(x[1]).setFontColor(x[2]).setRanges([enpsRanges[0]]).build());
  });
  [["=AND(ISNUMBER(D" + b3start + "),D" + b3start + "<0)", "#F8D7DA", "#8E1B14"], ["=AND(ISNUMBER(D" + b3start + "),D" + b3start + ">=0,D" + b3start + "<30)", "#FFF1CC", "#7A5600"], ["=AND(ISNUMBER(D" + b3start + "),D" + b3start + ">=30)", "#D4EDDA", "#14532D"]].forEach(function (x) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(x[0]).setBackground(x[1]).setFontColor(x[2]).setRanges([enpsRanges[1]]).build());
  });

  // Blok 4: "Xalaqit beradi" variantlari (necha marta tanlangan; tartiblanmagan ro'yxat)
  r += 2;
  title(r - 1, "4. Ishga nima xalaqit beradi (necha marta tanlangan)", 4);
  head(r, ["Variant", "", "", "Jami"]);
  sh.getRange(r, 2).setFormula("=$A$6"); sh.getRange(r, 3).setFormula("=$A$7");
  const b4start = r + 1;
  BLOCKERS.forEach(function (v, i) {
    const rr = b4start + i;
    sh.getRange(rr, 1).setValue(v);
    [["$A$6", "$B$6", 2], ["$A$7", "$B$7", 3], [null, "$B$8", 4]].forEach(function (g) {
      const c = g[0] ? "," + co + "," + g[0] : "";
      sh.getRange(rr, g[2]).setFormula("=IF(" + g[1] + "<" + MIN_GROUP + "," + LOW + ",COUNTIFS(" + per + ",$B$1" + c + "," + blk + ',"*"&$A' + rr + '&"*"))');
    });
  });
  sh.getRange(b4start, 2, BLOCKERS.length, 3).setHorizontalAlignment("center");

  sh.setConditionalFormatRules(rules);
  [260, 150, 110, 110, 150, 150, 150, 330, 140].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  sh.setColumnWidth(1, 300);
  sh.getRange("H12:H" + L1).setFontColor("#55544E").setWrap(true);
  sh.setFrozenRows(2);
  sh.setFrozenColumns(0);
}

// ============================================================
// 2) GET: forma sozlamalarini berish
// ============================================================
function doGet(e) {
  const action = e && e.parameter ? e.parameter.action : "";
  if (action === "config") {
    try { return json_(readConfig_()); }
    catch (err) {
      console.error(err);
      return json_({ ok: false, error: "Sozlamalarni o'qib bo'lmadi." });
    }
  }
  return json_({ ok: true, service: "eNPS so'rovnomasi API" });
}

// Sozlamalar varag'idan davr, filiallar va yo'nalishlarni o'qiydi
function readConfig_() {
  const sh = ss_().getSheetByName(SHEET_SETTINGS);
  const out = copy_(DEFAULTS);
  if (!sh) return out;
  const per = str_(sh.getRange("B1").getValue());
  if (/^[\w-]{3,20}$/.test(per)) out.period = per;
  if (sh.getLastRow() < 4) return out;
  const vals = sh.getRange(4, 1, sh.getLastRow() - 3, 6).getValues();
  const map = {}, order = [], areas = {};
  vals.forEach(function (r) {
    const id = str_(r[0]), name = str_(r[1]), branch = str_(r[2]);
    if (id) {
      if (!map[id]) { map[id] = { id: id, name: name || id, branches: [] }; order.push(id); }
      else if (name && map[id].name === id) map[id].name = name;
      if (branch && map[id].branches.indexOf(branch) < 0) map[id].branches.push(branch);
    }
    const aid = str_(r[4]), area = str_(r[5]);
    if (aid && area) {
      areas[aid] = areas[aid] || [];
      if (areas[aid].indexOf(area) < 0) areas[aid].push(area);
    }
  });
  if (!order.length) return out;
  return { period: out.period, companies: order.map(function (id) { return map[id]; }), areas: areas };
}

// ============================================================
// 3) POST: yangi javobni qabul qilish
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

    // Honeypot: botlar to'ldiradi, odamlar ko'rmaydi. Jim "muvaffaqiyat" qaytaramiz, lekin yozmaymiz.
    if (str_(data.hp)) return json_({ ok: true });

    const ss = ss_();
    const tz = ss.getSpreadsheetTimeZone() || TZ_DEFAULT;
    const v = validate_(data, readConfig_());
    if (v.error) return json_({ ok: false, error: v.error });
    const d = v.value;

    lock = LockService.getScriptLock();
    try { lock.waitLock(20000); }
    catch (err) { lock = null; return json_({ ok: false, error: "Server band. Bir daqiqadan keyin qayta urinib ko'ring." }); }

    const sh = ss.getSheetByName(SHEET_ANSWERS);
    if (!sh) throw new Error("'" + SHEET_ANSWERS + "' varag'i topilmadi. setup() ni ishga tushiring.");

    // Tasodifiy ID (ketma-ket emas), takrorlanmasligi tekshiriladi
    let id = "";
    for (let t = 0; t < 8; t++) {
      const cand = randomId_();
      if (!sh.getRange("A:A").createTextFinder(cand).matchEntireCell(true).findNext()) { id = cand; break; }
    }
    if (!id) throw new Error("ID yaratib bo'lmadi");

    // Faqat sana (soatsiz) — server sanasi, mijoz yuborganiga ishonilmaydi
    const dateStr = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
    const values = {
      "ID": id, "Sana": Utilities.parseDate(dateStr, tz, "yyyy-MM-dd"), "Davr": d.period, "Kompaniya": d.companyName, "Filial": d.branch,
      "Yo'nalish": d.area, "Staj": d.tenure, "Rahbar": d.isManager, "eNPS": d.enps, "Toifa": d.category, "eNPS sababi": d.enpsReason,
      "Xizmat NPS": d.serviceNps, "1 yildan keyin": d.stay1y, "Ish qidirish": d.jobSearch,
      "Xalaqit beradi": d.blockers, "Xalaqit (boshqa)": d.blockersOther, "Ushlab turadi": d.retainers, "Ushlab turadi (boshqa)": d.retainersOther,
      "Adolatsizlik": d.unfair, "Adolatsizlik izohi": d.unfairText, "Birinchi o'zgarish": d.changeFirst, "Saqlash kerak": d.keep, "Qo'shimcha": d.extra
    };
    LIKERT.forEach(function (q) { values[q[1]] = d.likert[q[0]]; });
    const row = HEADERS.map(function (h) { return values[h] === undefined ? "" : values[h]; });
    const fmts = HEADERS.map(function (h) {
      return h === "Sana" ? "yyyy-mm-dd" : TEXT_HEADS.indexOf(h) > -1 ? "@" : "0";
    });

    const r = Math.max(sh.getLastRow() + 1, 2);
    if (r > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 500);
    // Avval format (matn ustunlari "=..." ni formulaga, "3–12 oy" ni sanaga aylantirmasligi uchun), keyin qiymat
    sh.getRange(r, 1, 1, HEADERS.length).setNumberFormats([fmts]).setValues([row]);

    result = { d: d };
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, error: "Server xatosi. Birozdan keyin qayta urinib ko'ring." });
  } finally {
    if (lock) { try { lock.releaseLock(); } catch (e2) { /* e'tiborsiz */ } }
  }

  // Telegram — qulfdan keyin; faqat kompaniya va ball (matnlarsiz)
  try { sendTelegram_("Yangi javob: " + result.d.companyName + ", eNPS " + result.d.enps); }
  catch (err) { console.error("Telegram: " + err); }

  return json_({ ok: true });
}

// ============================================================
// 4) Tekshirish va tozalash
// ============================================================
function inList_(v, list) { return list.indexOf(v) > -1; }
function intIn_(v, lo, hi) {
  if (v === "" || v == null || typeof v === "boolean") return NaN;
  const n = Number(v);
  return Math.floor(n) === n && n >= lo && n <= hi ? n : NaN;
}
function pickMulti_(raw, allowed, otherRaw, hasNone) {
  const arr = (Array.isArray(raw) ? raw : str_(raw).split(","))
    .map(function (x) { return str_(x); }).filter(Boolean);
  const uniq = arr.filter(function (x, i) { return arr.indexOf(x) === i; });
  if (!uniq.length || uniq.length > 3) return { error: "Variantlarni 1 tadan 3 tagacha tanlang." };
  if (!uniq.every(function (x) { return inList_(x, allowed); })) return { error: "Tanlangan variant noto'g'ri." };
  if (hasNone && uniq.length > 1 && inList_(NONE_BLOCK, uniq)) return { error: "«" + NONE_BLOCK + "» boshqa variant bilan tanlanmaydi." };
  let other = "";
  if (inList_(OTHER, uniq)) {
    other = clean_(otherRaw, 1000);
    if (other.length < 2) return { error: "«Boshqa» nimaligini yozing." };
  }
  return { list: uniq.join(", "), other: other };
}

function validate_(raw, config) {
  const d = {};
  const fail = function (msg) { return { error: msg }; };

  d.period = str_(raw.period);
  if (!/^[\w-]{3,20}$/.test(d.period)) d.period = config.period;

  const cid = str_(raw.company);
  const co = /^(savod|avtoakbar)$/.test(cid) ? config.companies.filter(function (c) { return c.id === cid; })[0] : null;
  if (!co) return fail("Kompaniya noto'g'ri tanlangan.");
  d.companyName = co.name;

  d.branch = clean_(raw.branch, 80);
  if (!d.branch || (d.branch !== NO_ANSWER && co.branches.indexOf(d.branch.replace(/^'/, "")) < 0)) return fail("Filial noto'g'ri tanlangan.");
  const areas = (config.areas && config.areas[cid] && config.areas[cid].length) ? config.areas[cid] : DEFAULTS.areas[cid];
  d.area = clean_(raw.area, 80);
  if (!inList_(d.area, areas)) return fail("Yo'nalish noto'g'ri tanlangan.");
  d.tenure = str_(raw.tenure);
  if (!inList_(d.tenure, TENURE)) return fail("Ishlash muddatini tanlang.");
  d.isManager = str_(raw.isManager);
  if (!inList_(d.isManager, ["Ha", "Yo'q"])) return fail("Rahbarlik lavozimi haqida javobni tanlang.");

  d.enps = intIn_(raw.enps, 0, 10);
  if (isNaN(d.enps)) return fail("eNPS bahosi 0 dan 10 gacha butun son bo'lishi kerak.");
  d.category = d.enps >= 9 ? "Promoter" : d.enps >= 7 ? "Passiv" : "Detractor";
  d.enpsReason = clean_(raw.enpsReason, 1000);
  if (d.enpsReason.length < 5) return fail("Bahoning sababini yozing (kamida 5 ta belgi).");
  d.serviceNps = intIn_(raw.serviceNps, 0, 10);
  if (isNaN(d.serviceNps)) return fail("Xizmat bahosi 0 dan 10 gacha butun son bo'lishi kerak.");
  d.stay1y = str_(raw.stay1y);
  if (!inList_(d.stay1y, STAY)) return fail("«Bir yildan keyin» savoliga javob bering.");
  d.jobSearch = str_(raw.jobSearch);
  if (!inList_(d.jobSearch, JOBSEARCH)) return fail("«Boshqa ish» savoliga javob bering.");

  d.likert = {};
  for (let i = 0; i < LIKERT.length; i++) {
    const code = LIKERT[i][0], x = raw[code];
    if (str_(x).toUpperCase() === "NA") { d.likert[code] = "NA"; continue; }
    const n = intIn_(x, 1, 5);
    if (isNaN(n)) return fail("Barcha bayonotlarga baho bering.");
    d.likert[code] = n;
  }

  const b = pickMulti_(raw.blockers, BLOCKERS, raw.blockersOther, true);
  if (b.error) return fail(b.error);
  d.blockers = b.list; d.blockersOther = b.other;
  const rt = pickMulti_(raw.retainers, RETAINERS, raw.retainersOther, false);
  if (rt.error) return fail(rt.error);
  d.retainers = rt.list; d.retainersOther = rt.other;

  d.unfair = str_(raw.unfair);
  if (!inList_(d.unfair, UNFAIR)) return fail("Adolatsizlik savoliga javob bering.");
  d.unfairText = d.unfair === "Ha" ? clean_(raw.unfairText, 1000) : "";
  d.changeFirst = clean_(raw.changeFirst, 1000);
  d.keep = clean_(raw.keep, 1000);
  d.extra = clean_(raw.extra, 1000);
  return { value: d };
}

// Matnni tozalash: boshqaruv belgilari, formula belgilari (= + - @) va uzunlik
function clean_(v, max) {
  let s = (v == null ? "" : String(v)).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
  s = s.slice(0, max);
  // Formula sifatida o'qilmasligi uchun boshiga ' qo'yiladi (matn o'chmaydi)
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
function str_(v) { return v == null ? "" : String(v).trim(); }
function randomId_() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 0/O, 1/I chalkashmasligi uchun olib tashlangan
  let s = "";
  for (let i = 0; i < 5; i++) s += abc.charAt(Math.floor(Math.random() * abc.length));
  return "E-" + s;
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ============================================================
// 5) Telegram xabarnoma (ixtiyoriy)
//    Script properties: TG_BOT_TOKEN va TG_CHAT_ID. Xabarda javob matnlari yo'q.
// ============================================================
function sendTelegram_(text) {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty("TG_BOT_TOKEN");
  const chat = props.getProperty("TG_CHAT_ID");
  if (!token || !chat) return false; // sozlanmagan — jim o'tkazib yuboramiz
  const res = UrlFetchApp.fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({ chat_id: chat, text: text, disable_web_page_preview: true }),
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) console.error("Telegram javobi: " + res.getContentText());
  return res.getResponseCode() === 200;
}

// Qo'lda ishga tushirib tekshirish uchun
function testTelegram() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("TG_BOT_TOKEN") || !props.getProperty("TG_CHAT_ID")) {
    throw new Error("TG_BOT_TOKEN va TG_CHAT_ID Script properties'da kiritilmagan (README, 6-qadam).");
  }
  const ok = sendTelegram_("Yangi javob: Savod o'quv markazi, eNPS 8 (test)");
  Logger.log(ok ? "Telegramga test xabar yuborildi." : "Yuborilmadi. Token va chat ID ni tekshiring (Ijro jurnaliga qarang).");
}
