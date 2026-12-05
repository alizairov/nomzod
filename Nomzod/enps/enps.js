/* eNPS so'rovnomasi — 6 qadamli anonim forma. Server: apps-script/EnpsSorovnoma.gs (config.js: endpoint, period). */
// ====== SOZLAMALAR ======
const API_URL = (window.ENPS_CONFIG && window.ENPS_CONFIG.endpoint) || "";
const CFG_PERIOD = (window.ENPS_CONFIG && window.ENPS_CONFIG.period) || "2026-Q4";

// Zaxira ro'yxatlar: API ishlamasa yoki API_URL qo'yilmagan bo'lsa shu ishlatiladi ("Sozlamalar" varag'ida tahrirlanadi).
const BR = ["MINOR filiali", "INTEGRO filiali", "PARKETSKIY filiali", "UCHTEPA filiali", "QORASUV 6 filiali", "IBN SINO filiali", "YUNUSOBOD filiali", "KADISHEVA filiali", "TTZ filiali", "Yunusobod tumani Bog'ishamol filiali", "OHUNBOBOYEV filiali", "SERGELI filiali", "KO'KCHA filiali", "CHILONZOR 19 filiali", "QORAQAMISH filiali", "QATORTOL BOZOR filiali", "RISIVIY filiali", "ANGREN filiali", "Chorsu filiali (IYMAN)", "Chorsu filiali (AZHAR)", "Chorsu filiali (TABAYYUN)", "Avtodrom", "Bosh ofis"];
const DEFAULT_CONFIG = {
  companies: [
    { id: "savod", name: "Savod o'quv markazi", branches: BR },
    { id: "avtoakbar", name: "Avto Akbar avtomaktabi", branches: BR }
  ],
  areas: {
    savod: ["O'qituvchi / ta'lim", "Mijozlar bilan ishlash", "Ofis va boshqaruv", "Texnik va xo'jalik"],
    avtoakbar: ["O'qituvchi / instruktor", "Mijozlar bilan ishlash", "Ofis va boshqaruv", "Texnik va xo'jalik"]
  },
  period: CFG_PERIOD
};

// ====== O'ZGARMAS RO'YXATLAR ======
const STEP_LABELS = ["Siz haqingizda", "Asosiy savol", "Ish va rahbar", "Muhit va o'sish", "Muammolar", "Tekshirish"];
const LAST = STEP_LABELS.length - 1;
const NO_ANSWER = "Aytmaslikni afzal ko'raman";
const BR_MANUAL = "__manual__";   // "Boshqa — qo'lda yozaman"
const TENURE = ["1 yilgacha", "1–3 yil", "3 yildan ortiq"];
const STAY = ["Albatta", "Ehtimol ha", "Bilmayman", "Ehtimol yo'q", "Yo'q"];
const JOBSEARCH = ["Yo'q", "Ba'zan o'ylayman", "Faol qidiryapman"];
const UNFAIR = ["Yo'q", "Ha", "Aytishni xohlamayman"];
const OTHER = "Boshqa";
const NONE_BLOCK = "Hech narsa xalaqit bermaydi";
const BLOCKERS = ["Maosh past", "Maosh kechikadi", "Ish yuklamasi ko'p", "Ish grafigi noqulay", "Rahbar munosabati", "Jamoadagi muhit", "O'sish imkoni yo'q", "O'qish/trening yo'q", "Vazifalar noaniq", "Jihoz va sharoit", "Ma'lumot yetib kelmaydi", "Jarima/mukofot adolatsiz", "Ortiqcha byurokratiya", OTHER, NONE_BLOCK];
const RETAINERS = ["Maosh", "Jamoa", "Rahbarim", "Ishning mazmuni", "O'sish imkoni", "Barqarorlik", "Uyga yaqinligi", "Qulay grafik", "Kompaniya obro'si", "Hozircha boshqa variant yo'q", OTHER];
const MAX_PICK = 3;
const LK_LABELS = { 1: "Mutlaqo qo'shilmayman", 2: "Qo'shilmayman", 3: "Betaraf", 4: "Qo'shilaman", 5: "To'liq qo'shilaman", NA: "Bilmayman" };
// Likert bayonotlar: qadam raqami (0-asosli) -> bo'limlar -> [kod, matn]
const LIKERT = [
  { step: 2, groups: [
    { h: "Ishim", items: [
      ["q_role", "Vazifalarim va mendan nima kutilayotgani aniq."],
      ["q_tools", "Ishimni yaxshi bajarish uchun kerakli jihoz va resurslar bor."],
      ["q_load", "Ish yuklamam me'yorida, ulgura olaman."],
      ["q_sched", "Ish grafigim va dam olish kunlarim oldindan ma'lum va barqaror."]] },
    { h: "Bevosita rahbarim", items: [
      ["q_mgr_respect", "Rahbarim menga hurmat bilan munosabatda bo'ladi."],
      ["q_mgr_feedback", "Rahbarim ishim haqida muntazam fikr bildiradi (nima yaxshi, nimani yaxshilash kerak)."],
      ["q_mgr_open", "Muammo bo'lsa, rahbarimga bemalol murojaat qila olaman."],
      ["q_mgr_fair", "Rahbarim hamma xodimlarga bir xil, adolatli munosabatda."]] },
    { h: "Maosh va adolat", items: [
      ["q_pay_fair", "Maoshim mehnatim va mas'uliyatimga mos."],
      ["q_pay_time", "Maosh o'z vaqtida va to'liq beriladi."],
      ["q_bonus", "Bonus, mukofot va jarimalar tizimi tushunarli va adolatli."]] }
  ] },
  { step: 3, groups: [
    { h: "Jamoa", items: [
      ["q_team", "Hamkasblarim bilan yaxshi hamkorlikda ishlaymiz."],
      ["q_climate", "Jamoada sog'lom muhit bor (g'iybat, guruhbozlik ishimga xalaqit bermaydi)."],
      ["q_safe", "Xato qilsam yoki fikrim boshqacha bo'lsa, qo'rqmasdan ayta olaman."],
      ["q_cross", "Boshqa bo'lim va filiallar bilan ishlash oson."]] },
    { h: "O'sish va e'tirof", items: [
      ["q_growth", "Bu kompaniyada o'sish (lavozim, daromad) imkoniyatini ko'raman."],
      ["q_learn", "Kasbiy rivojlanishim uchun imkon (trening, ustoz, o'qish) beriladi."],
      ["q_recog", "Yaxshi ishim sezilib, e'tirof etiladi."],
      ["q_voice", "Fikr va takliflarim tinglanadi va hisobga olinadi."]] },
    { h: "Kompaniya va sharoit", items: [
      ["q_trust", "Kompaniya rahbariyatiga ishonaman."],
      ["q_info", "Kompaniyadagi o'zgarishlar haqida o'z vaqtida xabar topaman."],
      ["q_proud", "Shu kompaniyada ishlashimdan faxrlanaman."],
      ["q_balance", "Ish va shaxsiy hayotim o'rtasida muvozanat bor."],
      ["q_place", "Ish joyidagi sharoit (xona, jihozlar, isitish/sovutish, xavfsizlik) qulay."]] }
  ] }
];
const LK_ITEMS = [];
LIKERT.forEach((s) => s.groups.forEach((g) => g.items.forEach((it) => LK_ITEMS.push({ step: s.step, code: it[0], text: it[1] }))));
const LK_CODES = LK_ITEMS.map((x) => x.code);
const TEXT_KEYS = ["enpsReason", "blockersOther", "retainersOther", "unfairText", "changeFirst", "keep", "extra"];

const DRAFT_KEY = "enps_draft_v1";
const DRAFT_TTL = 3 * 24 * 3600 * 1000;
const BRANDS = ["savod", "avtoakbar"];
const KPARAM = { savod: "savod", avtoakbar: "avtoakbar", avto: "avtoakbar" };
const SERVICE_TXT = { savod: "o'quv kurslari", avtoakbar: "avtomaktabda o'qish" };

// ====== YORDAMCHILAR ======
const $ = (id) => document.getElementById(id);
const qsa = (s, r) => Array.from((r || document).querySelectorAll(s));
function h(tag, props) {
  const n = document.createElement(tag);
  if (props) for (const k in props) {
    if (k === "class") n.className = props[k];
    else if (k === "text") n.textContent = props[k];
    else n.setAttribute(k, props[k]);
  }
  for (let i = 2; i < arguments.length; i++) {
    const c = arguments[i];
    if (c != null) n.append(c);
  }
  return n;
}
// localStorage har doim try/catch ichida (private rejim va h.k. uchun)
const store = {
  get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* e'tiborsiz */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* e'tiborsiz */ } }
};
const pad = (n) => String(n).padStart(2, "0");
const toISO = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const radio = (name) => { const r = document.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ""; };
function setRadio(name, val) { qsa('input[name="' + name + '"]').forEach((i) => { i.checked = i.value === val; }); }
const checked = (name) => qsa('input[name="' + name + '"]:checked').map((i) => i.value);
function setChecked(name, arr) { qsa('input[name="' + name + '"]').forEach((i) => { i.checked = arr.indexOf(i.value) > -1; }); }
const doneKey = () => "enps_done_" + CONFIG.period;

// ====== HOLAT ======
let CONFIG = DEFAULT_CONFIG;
let step = 0;
let dirty = false;        // foydalanuvchi biror narsa o'zgartirdimi (qoralama faqat shundan keyin saqlanadi)
let draftOff = false;     // yuborilgandan keyin qoralamani qayta yozmaslik
let editReturn = false;   // "Tahrirlash" bosilganda tekshirishga qaytish
let sending = false;
let draftTimer = null;
const softTimers = {};

const apiReady = () => !!API_URL && API_URL.indexOf("PASTE_") !== 0;
const companies = () => CONFIG.companies;
const companyById = (id) => CONFIG.companies.find((c) => c.id === id) || null;

// ====== KONFIGURATSIYA ======
function normalizeConfig(j) {
  if (!j || !Array.isArray(j.companies)) return null;
  const cos = j.companies
    .filter((c) => c && c.id && c.name)
    .map((c) => ({
      id: String(c.id), name: String(c.name),
      branches: (Array.isArray(c.branches) ? c.branches : []).map(String).filter(Boolean)
    }))
    .filter((c) => c.branches.length);
  if (!cos.length) return null;
  const areas = {};
  const src = j.areas && typeof j.areas === "object" ? j.areas : {};
  cos.forEach((c) => { areas[c.id] = (Array.isArray(src[c.id]) ? src[c.id] : []).map(String).filter(Boolean); });
  const period = typeof j.period === "string" && /^[\w-]{3,20}$/.test(j.period.trim()) ? j.period.trim() : "";
  return { companies: cos, areas: areas, period: period || CFG_PERIOD };
}
async function loadConfig() {
  if (!apiReady()) return DEFAULT_CONFIG;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const res = await fetch(API_URL + (API_URL.indexOf("?") > -1 ? "&" : "?") + "action=config", { signal: ctrl.signal });
    if (!res.ok) throw new Error("http");
    const cfg = normalizeConfig(await res.json());
    if (!cfg) return DEFAULT_CONFIG;
    DEFAULT_CONFIG.companies.forEach((d) => { // sozlamada yo'nalishlar bo'sh bo'lsa, zaxiradan
      const c = cfg.companies.find((x) => x.id === d.id);
      if (c && !cfg.areas[c.id].length) cfg.areas[c.id] = DEFAULT_CONFIG.areas[d.id];
    });
    return cfg;
  } catch (e) {
    return DEFAULT_CONFIG; // jimgina zaxira ro'yxatga o'tamiz
  } finally {
    clearTimeout(timer);
  }
}


// ====== FILIALLAR: HR Group umumiy ro'yxati (orgPublic) ======
// Ro'yxat «Tashkiliy tuzilma > Filiallar»da tahrirlanadi. 3 soniyada javob bo'lmasa yoki xato bo'lsa — jimgina keyingi manba (quyida ketma-ketlik).
// Natija brauzerda (localStorage) 10 daqiqa saqlanadi. Kompaniya kaliti: savod | avto (formada avtoakbar).
const ORG_URL = (window.ENPS_CONFIG && window.ENPS_CONFIG.orgEndpoint) || "";
const ORG_KEY = "hrg_org_filiallar_v1", ORG_TTL = 600000;
async function loadOrgFilials() {
  if (!ORG_URL) return null;
  try {
    const c = JSON.parse(localStorage.getItem(ORG_KEY) || "null");
    if (c && c.u === ORG_URL && Array.isArray(c.list) && c.list.length && Date.now() - c.t < ORG_TTL) return c.list;
  } catch (e) { /* kesh yo'q */ }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3000);
  try {
    const res = await fetch(ORG_URL, { method: "POST", body: JSON.stringify({ action: "orgPublic" }), redirect: "follow", signal: ctrl.signal });
    if (!res.ok) throw new Error("http");
    const j = await res.json();
    const l = j && j.ok && j.data && j.data.filiallar;
    if (!Array.isArray(l)) return null;
    const list = l.filter((x) => x && typeof x.nomi === "string" && x.nomi.trim()).map((x) => ({ nomi: x.nomi.trim(), kompaniyalar: Array.isArray(x.kompaniyalar) ? x.kompaniyalar : [] }));
    if (!list.length) return null;
    try { localStorage.setItem(ORG_KEY, JSON.stringify({ t: Date.now(), u: ORG_URL, list: list })); } catch (e) { /* kesh yozilmadi */ }
    return list;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
// cfg.companies[].branches ni umumiy ro'yxat bilan almashtiradi (kompaniyaga tegishlilari). Ro'yxat yo'q yoki kompaniya uchun bo'sh bo'lsa — o'zgarmaydi.
function withOrgBranches(cfg, org) {
  if (!org || !cfg) return cfg;
  return Object.assign({}, cfg, { companies: cfg.companies.map((c) => {
    const key = c.id === "avtoakbar" ? "avto" : c.id;
    const names = org.filter((f) => f.kompaniyalar.indexOf(key) >= 0).map((f) => f.nomi);
    return names.length ? Object.assign({}, c, { branches: names }) : c;
  }) });
}

// ====== STATIK QISMLARNI YASASH ======
function buildChips(containerId, name, items, multi) {
  const box = $(containerId);
  items.forEach((t) => {
    box.append(h("label", { class: "chip" + (multi ? " multi" : "") + (t === OTHER ? " other" : "") },
      h("input", { type: multi ? "checkbox" : "radio", name: name, value: t }),
      h("span", { text: t })));
  });
}
function buildNps(containerId, name) {
  const box = $(containerId);
  for (let i = 0; i <= 10; i++) {
    const tone = i <= 6 ? "lo" : i <= 8 ? "mid" : "hi";
    box.append(h("label", { class: tone },
      h("input", { type: "radio", name: name, value: String(i), "aria-label": String(i) }),
      h("span", { text: String(i) })));
  }
}
function buildLikert() {
  LIKERT.forEach((st) => {
    const box = $("lk" + st.step);
    st.groups.forEach((g) => {
      box.append(h("h3", { class: "lk-h", text: g.h }));
      g.items.forEach((it) => {
        const code = it[0], qid = "lq-" + code;
        const row = h("div", { class: "lk-row" });
        for (let v = 1; v <= 5; v++) {
          row.append(h("label", { class: "v" + v },
            h("input", { type: "radio", name: code, value: String(v), "aria-label": v + " — " + LK_LABELS[v] }),
            h("span", { text: String(v) })));
        }
        const na = h("div", { class: "lk-na" }, h("label", null,
          h("input", { type: "radio", name: code, value: "NA", "aria-label": LK_LABELS.NA }),
          h("span", { text: LK_LABELS.NA })));
        const grp = h("div", { id: code, role: "radiogroup", "aria-labelledby": qid, "aria-describedby": "err-" + code, "data-err": code },
          row,
          h("div", { class: "lk-ends", "aria-hidden": "true" }, h("span", { text: "Qo'shilmayman" }), h("span", { text: "Qo'shilaman" })),
          na);
        box.append(h("div", { class: "field lk", "data-field": code },
          h("p", { class: "lk-q", id: qid }, it[1] + " ", h("span", { class: "req", "aria-hidden": "true", text: "*" })),
          grp,
          h("small", { class: "err", id: "err-" + code, "aria-live": "polite" })));
      });
    });
  });
}
function buildStatic() {
  buildNps("enps", "enps");
  buildNps("serviceNps", "serviceNps");
  buildChips("stay1y", "stay1y", STAY);
  buildChips("jobSearch", "jobSearch", JOBSEARCH);
  buildLikert();
  buildChips("blockers", "blockers", BLOCKERS, true);
  buildChips("retainers", "retainers", RETAINERS, true);
  buildChips("unfair", "unfair", UNFAIR);
}
function renderCompanies() {
  const box = $("company");
  box.textContent = "";
  companies().forEach((c) => {
    const logo = BRANDS.indexOf(c.id) > -1 ? h("span", { class: "sv-co__logo" }, h("img", { src: "logos/" + (c.id === "savod" ? "savod" : "avtoakbar") + ".svg", alt: "", height: "30" })) : null;
    box.append(h("label", { class: "sv-co" },
      h("input", { type: "radio", name: "company", value: c.id }),
      h("span", { class: "sv-co__in" }, logo, h("span", { class: "sv-co__name", text: c.name }))));
  });
}
function paintBrand() {
  const id = radio("company");
  if (BRANDS.indexOf(id) > -1) document.body.setAttribute("data-brand", id); else document.body.removeAttribute("data-brand");
}
function onCompanyChange() {
  paintBrand();
  const c = companyById(radio("company"));
  const sel = $("branch");
  const prev = sel.value;
  sel.textContent = "";
  if (!c) {
    sel.append(h("option", { value: "", text: "Avval kompaniyani tanlang" }));
    sel.disabled = true;
  } else {
    sel.disabled = false;
    sel.append(h("option", { value: "", text: "Filialni tanlang" }));
    c.branches.filter((b) => b !== NO_ANSWER).forEach((b) => sel.append(h("option", { value: b, text: b })));
    sel.append(h("option", { value: BR_MANUAL, text: "Boshqa — qo'lda yozaman" }));
    sel.append(h("option", { value: NO_ANSWER, text: NO_ANSWER }));
    if (prev && Array.from(sel.options).some((o) => o.value === prev)) sel.value = prev;
  }
  buildAreas(c);
  updateBranchOther();
  updateStep1Texts();
}
function updateBranchOther() {
  const on = $("branch").value === BR_MANUAL;
  $("branchOtherWrap").hidden = !on;
  if (!on) setErr("branchOther", "");
}
// Yo'nalish: kompaniyaga qarab chip; kompaniya o'zgarsa, ro'yxatda yo'q tanlov tozalanadi.
function buildAreas(c) {
  const prev = radio("area");
  const box = $("areaChips");
  if (!box) return;
  box.textContent = "";
  const list = (c && CONFIG.areas[c.id]) || [];
  list.forEach((a) => {
    box.append(h("label", { class: "chip" }, h("input", { type: "radio", name: "area", value: a }), h("span", { text: a })));
  });
  if (prev && list.indexOf(prev) > -1) setRadio("area", prev);
  if (!c) box.append(h("span", { class: "hint", text: "Avval kompaniyani tanlang." }));
  setErr("area", "");
}
function updateStep1Texts() {
  const c = companyById(radio("company"));
  const nm = c ? c.name : "kompaniya";
  $("q-enps").textContent = "Do'stingiz yoki tanishingizga " + nm + "ni ish joyi sifatida qanchalik tavsiya qilasiz?";
  $("q-service").textContent = "Yaqinlaringizga " + nm + " xizmatidan foydalanishni tavsiya qilasizmi?";
  const s = c && SERVICE_TXT[c.id];
  $("hint-service").textContent = s ? "(" + s + ")" : "";
}
function reasonLabel() {
  const v = radio("enps");
  if (v === "") return "Bahoingizning asosiy sababi";
  const n = Number(v);
  return n >= 9 ? "Sizga eng ko'p nima yoqadi?" : n >= 7 ? "10 ball qo'yishingiz uchun nima yetishmayapti?" : "Asosiy sabab nima? Nimani o'zgartirish kerak?";
}
function updateReasonLabel() { $("reasonLbl").textContent = reasonLabel(); }
function updateOthers() {
  const b = checked("blockers").indexOf(OTHER) > -1;
  $("blockersOtherWrap").hidden = !b;
  if (!b) setErr("blockersOther", "");
  const r = checked("retainers").indexOf(OTHER) > -1;
  $("retainersOtherWrap").hidden = !r;
  if (!r) setErr("retainersOther", "");
  $("unfairWrap").hidden = radio("unfair") !== "Ha";
}
function softMsg(id, msg) {
  const el = $("msg-" + id);
  el.textContent = msg;
  clearTimeout(softTimers[id]);
  if (msg) softTimers[id] = setTimeout(() => { el.textContent = ""; }, 3500);
}
// "3 tagacha" cheklovi va "Hech narsa..." istisnosi
function limitMulti(t) {
  const name = t.name, boxes = qsa('input[name="' + name + '"]');
  softMsg(name, "");
  if (!t.checked) return;
  if (name === "blockers") {
    if (t.value === NONE_BLOCK) boxes.forEach((b) => { if (b !== t) b.checked = false; });
    else boxes.forEach((b) => { if (b.value === NONE_BLOCK) b.checked = false; });
  }
  if (boxes.filter((b) => b.checked).length > MAX_PICK) {
    t.checked = false;
    softMsg(name, "Ko'pi bilan " + MAX_PICK + " ta tanlang");
  }
}

// ====== YIG'ISH / QO'LLASH ======
function collect() {
  const d = {
    company: radio("company"),
    branchSel: $("branch").value,
    branchOther: $("branchOther").value.trim(),
    branch: $("branch").value === BR_MANUAL ? $("branchOther").value.trim() : $("branch").value,
    area: radio("area"),
    tenure: radio("tenure"),
    isManager: radio("isManager"),
    enps: radio("enps"),
    serviceNps: radio("serviceNps"),
    stay1y: radio("stay1y"),
    jobSearch: radio("jobSearch"),
    blockers: checked("blockers"),
    retainers: checked("retainers"),
    unfair: radio("unfair")
  };
  TEXT_KEYS.forEach((k) => { d[k] = $(k).value.trim(); });
  LK_CODES.forEach((c) => { d[c] = radio(c); });
  if (d.blockers.indexOf(OTHER) < 0) d.blockersOther = "";
  if (d.retainers.indexOf(OTHER) < 0) d.retainersOther = "";
  if (d.unfair !== "Ha") d.unfairText = "";
  return d;
}
function apply(d) {
  if (!d) return;
  const cid = companyById(d.company) ? d.company : "";
  setRadio("company", cid);
  onCompanyChange();
  const bs = d.branchSel || d.branch;
  if (cid && bs && Array.from($("branch").options).some((o) => o.value === bs)) $("branch").value = bs;
  if (typeof d.branchOther === "string") $("branchOther").value = d.branchOther;
  updateBranchOther();
  setRadio("area", d.area || "");
  ["tenure", "isManager", "enps", "serviceNps", "stay1y", "jobSearch", "unfair"].forEach((k) => setRadio(k, d[k] || ""));
  setChecked("blockers", Array.isArray(d.blockers) ? d.blockers : []);
  setChecked("retainers", Array.isArray(d.retainers) ? d.retainers : []);
  TEXT_KEYS.forEach((k) => { if (typeof d[k] === "string") $(k).value = d[k]; });
  LK_CODES.forEach((c) => setRadio(c, d[c] || ""));
  updateOthers(); updateReasonLabel();
}
function saveDraftSoon() {
  if (!dirty || draftOff) return;
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    if (draftOff) return;
    store.set(DRAFT_KEY, { ts: Date.now(), period: CONFIG.period, step: step, data: collect() });
  }, 300);
}
function clearDraft() {
  draftOff = true;
  clearTimeout(draftTimer);
  store.del(DRAFT_KEY);
}

// ====== XATOLAR ======
const TARGET = { area: "areaChips", tenure: "tenureChips" };
function setErr(key, msg) {
  const e = $("err-" + key);
  if (e) e.textContent = msg || "";
  const t = $(TARGET[key] || key);
  const fld = e && e.closest(".field");
  if (fld && e.parentElement === fld) fld.classList.toggle("invalid", !!msg);
  if (t) { if (msg) t.setAttribute("aria-invalid", "true"); else t.removeAttribute("aria-invalid"); }
}
function clearAllErrors() {
  qsa(".err").forEach((e) => { e.textContent = ""; });
  qsa(".field.invalid").forEach((f) => f.classList.remove("invalid"));
  qsa("[aria-invalid]").forEach((e) => e.removeAttribute("aria-invalid"));
}
function showErrors(errs) {
  clearAllErrors();
  const keys = Object.keys(errs);
  keys.forEach((k) => setErr(k, errs[k]));
  if (keys.length) {
    const t = $(TARGET[keys[0]] || keys[0]);
    if (t) {
      const f = /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) ? t : t.querySelector("input");
      if (f) f.focus({ preventScroll: false });
      if (f && f.scrollIntoView) f.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }
}
function clearErrFor(target) {
  const g = target.closest && target.closest("[data-err]");
  const key = g ? g.dataset.err : target.id;
  if (key) setErr(key, "");
}

// ====== TEKSHIRISH (VALIDATSIYA) ======
function likertErrors(st) {
  return (d) => {
    const e = {};
    LK_ITEMS.forEach((it) => { if (it.step === st && !d[it.code]) e[it.code] = "Bahoni tanlang"; });
    return e;
  };
}
const VALIDATORS = [
  function (d) {
    const e = {};
    if (!d.company) e.company = "Kompaniyani tanlang.";
    if (!d.branchSel) e.branch = "Filialni tanlang.";
    else if (d.branchSel === BR_MANUAL && d.branchOther.length < 2) e.branchOther = "Filial nomini yozing.";
    return e;
  },
  function (d) {
    const e = {};
    if (d.enps === "") e.enps = "Ballni tanlang.";
    if (d.enpsReason.length < 5) e.enpsReason = "Sababini yozing (kamida 5 ta belgi, hozir " + d.enpsReason.length + " ta).";
    if (d.serviceNps === "") e.serviceNps = "Ballni tanlang.";
    if (!d.stay1y) e.stay1y = "Javobni tanlang.";
    if (!d.jobSearch) e.jobSearch = "Javobni tanlang.";
    return e;
  },
  likertErrors(2),
  likertErrors(3),
  function (d) {
    const e = {};
    if (!d.blockers.length) e.blockers = "Kamida bittasini tanlang.";
    else if (d.blockers.indexOf(OTHER) > -1 && d.blockersOther.length < 2) e.blockersOther = "\"Boshqa\" nimaligini yozing.";
    if (!d.retainers.length) e.retainers = "Kamida bittasini tanlang.";
    else if (d.retainers.indexOf(OTHER) > -1 && d.retainersOther.length < 2) e.retainersOther = "\"Boshqa\" nimaligini yozing.";
    if (!d.unfair) e.unfair = "Javobni tanlang.";
    return e;
  },
  function () { return {}; }
];

// ====== BOSQICHLAR ======
function go(n) {
  step = n;
  qsa(".sv-step").forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
  $("barFill").style.width = ((n + 1) / STEP_LABELS.length * 100) + "%";
  $("progress").setAttribute("aria-valuenow", String(n + 1));
  $("sv-plabel").textContent = (n + 1) + "/" + STEP_LABELS.length + " " + STEP_LABELS[n];
  $("backBtn").hidden = n === 0;
  $("nextBtn").hidden = n === LAST;
  $("submitBtn").hidden = n !== LAST;
  $("nextBtn").textContent = editReturn ? "Tekshirishga qaytish" : "Keyingi";
  hideBanner();
  if (n === 1) updateStep1Texts();
  if (n === LAST) renderSummary();
  saveDraftSoon();
  const title = $("t" + n);
  const top = $("card").getBoundingClientRect().top + window.scrollY - 12;
  window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  if (title) title.focus({ preventScroll: true });
}
function next() {
  if (step >= LAST) return;
  const errs = VALIDATORS[step](collect());
  if (Object.keys(errs).length) { showErrors(errs); return; }
  clearAllErrors();
  if (editReturn) { editReturn = false; go(LAST); return; }
  go(step + 1);
}
function back() {
  editReturn = false;
  clearAllErrors();
  if (step > 0) go(step - 1);
}
function editStep(n) { editReturn = true; go(n); }

// ====== XULOSA ======
function lkText(v) { return v === "NA" ? LK_LABELS.NA : v ? v + " · " + LK_LABELS[v] : ""; }
function renderSummary() {
  const d = collect();
  const co = companyById(d.company);
  const withOther = (arr, other) => arr.map((x) => (x === OTHER && other ? OTHER + ": " + other : x)).join(", ");
  const lk = (st) => LK_ITEMS.filter((x) => x.step === st).map((x) => [x.text, lkText(d[x.code])]);
  const groups = [
    ["Siz haqingizda", 0, [
      ["Kompaniya", co ? co.name : ""], ["Filial", d.branch]]],
    ["Asosiy savol", 1, [
      ["Ish joyi sifatida tavsiya (0–10)", d.enps], ["Sababi", d.enpsReason],
      ["Xizmatni tavsiya (0–10)", d.serviceNps], ["1 yildan keyin", d.stay1y], ["Ish qidirish", d.jobSearch]]],
    ["Ish va rahbar", 2, lk(2)],
    ["Muhit va o'sish", 3, lk(3)],
    ["Muammolar", 4, [
      ["Xalaqit beradi", withOther(d.blockers, d.blockersOther)], ["Ushlab turadi", withOther(d.retainers, d.retainersOther)],
      ["Adolatsizlik", d.unfair], d.unfair === "Ha" ? ["Izoh", d.unfairText] : null,
      ["Birinchi o'zgarish", d.changeFirst], ["Saqlash kerak", d.keep], ["Qo'shimcha", d.extra]]]
  ];
  const root = $("summary");
  root.textContent = "";
  groups.forEach((g) => {
    const dl = h("dl");
    g[2].filter(Boolean).forEach((r) => {
      dl.append(h("dt", { text: r[0] }), h("dd", { class: r[1] ? "" : "empty", text: r[1] || "—" }));
    });
    const edit = h("button", { type: "button", class: "sv-sum__edit", "aria-label": g[0] + " bo'limini tahrirlash", text: "Tahrirlash" });
    edit.addEventListener("click", () => editStep(g[1]));
    root.append(h("div", { class: "sv-sum__box", style: "margin-bottom:12px" },
      h("div", { class: "sv-sum__top" }, h("h3", { text: g[0] }), edit), dl));
  });
}

// ====== BANNER ======
function showBanner(msg, retry) {
  $("bannerText").textContent = msg;
  $("bannerRetry").hidden = !retry;
  $("banner").hidden = false;
}
function hideBanner() { $("banner").hidden = true; }

// ====== YUBORISH ======
function setSending(on) {
  sending = on;
  const b = $("submitBtn");
  b.disabled = on;
  b.classList.toggle("is-loading", on);
  $("submitTxt").textContent = on ? "Yuborilmoqda…" : "Yuborish";
  $("backBtn").disabled = on;
}
// Serverga ketadigan ma'lumot: faqat sana (soatsiz), qurilma/brauzer ma'lumotisiz
function buildPayload(d) {
  const p = {
    hp: $("website").value,
    period: CONFIG.period,
    date: toISO(new Date()),
    company: d.company, branch: d.branch, branchManual: d.branchSel === BR_MANUAL,
    enps: Number(d.enps), enpsReason: d.enpsReason, serviceNps: Number(d.serviceNps),
    stay1y: d.stay1y, jobSearch: d.jobSearch
  };
  LK_CODES.forEach((c) => { p[c] = d[c] === "NA" ? "NA" : Number(d[c]); });
  p.blockers = d.blockers.join(", "); p.blockersOther = d.blockersOther;
  p.retainers = d.retainers.join(", "); p.retainersOther = d.retainersOther;
  p.unfair = d.unfair; p.unfairText = d.unfairText;
  p.changeFirst = d.changeFirst; p.keep = d.keep; p.extra = d.extra;
  return p;
}
async function submit() {
  if (sending) return;
  const data = collect();
  for (let i = 0; i < LAST; i++) {
    const errs = VALIDATORS[i](data);
    if (Object.keys(errs).length) { editReturn = true; go(i); showErrors(errs); return; }
  }
  if (!apiReady()) {
    showBanner("Dasturchi uchun xabar: endpoint sozlanmagan. config.js dagi endpoint ga Apps Script manzilini yozing. Ma'lumotlar saqlanib turibdi.", false);
    return;
  }
  hideBanner();
  setSending(true);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" }, // preflight (CORS) bo'lmasligi uchun
      body: JSON.stringify(buildPayload(data)),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: ctrl.signal
    });
    let j = null;
    try { j = await res.json(); } catch (e) { j = null; }
    if (j && j.ok) onSuccess();
    else showBanner((j && j.error) || "Server kutilmagan javob qaytardi. Qayta urinib ko'ring.", true);
  } catch (e) {
    showBanner("Javobni yuborib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring. Kiritgan ma'lumotlaringiz saqlanib turibdi.", true);
  } finally {
    clearTimeout(timer);
    setSending(false);
  }
}
function onSuccess() {
  clearDraft();
  store.set(doneKey(), true); // faqat belgi — javoblar qurilmada qolmaydi
  $("app").hidden = true;
  $("success").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
  $("successTitle").focus({ preventScroll: true });
}
function restart() {
  clearDraft();
  draftOff = false;
  dirty = false;
  editReturn = false;
  $("form").reset();
  onCompanyChange();
  updateOthers();
  updateReasonLabel();
  clearAllErrors();
  $("restoreBar").hidden = true;
  go(0);
}

// ====== HODISALAR ======
function bind() {
  const form = $("form");
  form.addEventListener("submit", (e) => e.preventDefault());

  const touch = (e) => { dirty = true; if (e.target && e.target.closest) clearErrFor(e.target); saveDraftSoon(); };
  form.addEventListener("input", touch);
  form.addEventListener("change", touch);

  // Enter — keyingi bosqichga (matn maydonlarida yangi qator)
  form.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    const t = e.target;
    if (t.tagName === "TEXTAREA" || t.tagName === "BUTTON") return;
    e.preventDefault();
    if (step < LAST) next();
  });

  $("company").addEventListener("change", onCompanyChange);
  $("branch").addEventListener("change", updateBranchOther);
  $("enps").addEventListener("change", updateReasonLabel);
  ["blockers", "retainers"].forEach((id) => $(id).addEventListener("change", (e) => {
    if (e.target.type === "checkbox") { limitMulti(e.target); updateOthers(); }
  }));
  $("unfair").addEventListener("change", updateOthers);

  $("nextBtn").addEventListener("click", next);
  $("backBtn").addEventListener("click", back);
  $("submitBtn").addEventListener("click", submit);
  $("bannerRetry").addEventListener("click", submit);
  $("restartBtn").addEventListener("click", restart);
  $("doneAnyway").addEventListener("click", () => { $("doneBar").hidden = true; });
}

// ====== BOSHLASH ======
async function init() {
  // manba ketma-ketligi: umumiy ro'yxat (orgPublic) > o'z backendi (Sozlamalar varag'i) > ichki zaxira ro'yxat
  const [base, org] = await Promise.all([loadConfig(), loadOrgFilials()]);
  CONFIG = withOrgBranches(base, org);
  buildStatic();
  renderCompanies();
  onCompanyChange();
  bind();
  const draft = store.get(DRAFT_KEY);
  let restored = false;
  if (draft && draft.data && draft.ts && Date.now() - draft.ts < DRAFT_TTL && draft.period === CONFIG.period) {
    apply(draft.data);
    dirty = true;
    restored = true;
    $("restoreBar").hidden = false;
    go(Math.min(Number(draft.step) || 0, LAST - 1));
  } else {
    if (draft) store.del(DRAFT_KEY);
    go(0);
  }
  const kp = KPARAM[(new URLSearchParams(location.search).get("k") || "").toLowerCase().replace(/[^a-z]/g, "")];
  if (kp && companyById(kp) && radio("company") !== kp) { setRadio("company", kp); onCompanyChange(); }
  paintBrand();
  updateStep1Texts();
  if (!restored && store.get(doneKey())) $("doneBar").hidden = false;
  $("loading").hidden = true;
  $("app").hidden = false;
  window.scrollTo(0, 0);
}
init();
