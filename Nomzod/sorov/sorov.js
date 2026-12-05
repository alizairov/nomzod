/* Vakansiya so'rovi — 5 qadamli forma. Server: apps-script/VakansiyaSorovi.gs (config.js: endpoint). */
// ====== SOZLAMALAR ======
// Apps Script "Web app" manzili config.js dagi endpoint dan olinadi (README ga qarang).
const API_URL = (window.SOROV_CONFIG && window.SOROV_CONFIG.endpoint) || "";
// HR Group tashkiliy tuzilmasi (ixtiyoriy): lavozim chiplari shu yerdan olinadi. Bo'sh yoki xato bo'lsa, quyidagi zaxira ro'yxat ishlaydi.
const ORG_URL = (window.SOROV_CONFIG && window.SOROV_CONFIG.orgEndpoint) || "";

// Zaxira ro'yxatlar: API ishlamasa yoki API_URL qo'yilmagan bo'lsa shu ishlatiladi.
// Filiallar (xodimlar anketasidagi ro'yxat). Kompaniyaga xos qilish uchun "Sozlamalar" varag'ida tahrirlang.
const BR = ["MINOR filiali", "INTEGRO filiali", "PARKETSKIY filiali", "UCHTEPA filiali", "QORASUV 6 filiali", "IBN SINO filiali", "YUNUSOBOD filiali", "KADISHEVA filiali", "TTZ filiali", "Yunusobod tumani Bog'ishamol filiali", "OHUNBOBOYEV filiali", "SERGELI filiali", "KO'KCHA filiali", "CHILONZOR 19 filiali", "QORAQAMISH filiali", "QATORTOL BOZOR filiali", "RISIVIY filiali", "ANGREN filiali", "Chorsu filiali (IYMAN)", "Chorsu filiali (AZHAR)", "Chorsu filiali (TABAYYUN)", "Bosh ofis"];
const DEFAULT_CONFIG = {
  companies: [
    { id: "savod", name: "Savod o'quv markazi", branches: BR },
    { id: "avtoakbar", name: "Avto Akbar avtomaktabi", branches: BR }
  ],
  positions: {
    savod: ["O'qituvchi", "Administrator", "Sotuv menejeri", "Metodist", "Farrosh"],
    avtoakbar: ["Haydovchilik instruktori", "Nazariya o'qituvchisi", "Administrator", "Sotuv menejeri", "Mexanik"]
  }
};

// ====== O'ZGARMAS RO'YXATLAR ======
const STEP_LABELS = ["Siz haqingizda", "Vakansiya", "Talablar", "Muddat", "Tekshirish"];
const REASONS = ["Yangi o'rin", "Ketgan xodim o'rniga", "Dekret/ta'til o'rniga", "Mavsumiy"];
const EMPLOYMENT = ["To'liq stavka", "Yarim stavka", "Smenali", "Soatbay"];
const EXPERIENCE = ["Talab qilinmaydi", "1 yilgacha", "1–3 yil", "3 yildan ortiq"];
const EDUCATION = ["Ahamiyatsiz", "O'rta", "O'rta maxsus", "Oliy"];
const LANGS = ["O'zbek", "Rus", "Ingliz", "Boshqa"];
const PRIORITIES = ["Oddiy", "Shoshilinch", "Juda shoshilinch"];
const REQUESTER_KEY = "vs_requester_v2";
const DRAFT_KEY = "vs_draft_v2";
const OTHER_POS = "__other__";
const OTHER_LABEL = "Boshqa \u2014 qo'lda yozaman";
const BRANDS = ["savod", "avtoakbar"];
const KPARAM = { savod: "savod", avtoakbar: "avtoakbar", avto: "avtoakbar" };
const DRAFT_TTL = 7 * 24 * 3600 * 1000;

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

// Sana yordamchilari (mahalliy vaqt bo'yicha, UTC siljishisiz)
const pad = (n) => String(n).padStart(2, "0");
const toISO = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const toDMY = (d) => pad(d.getDate()) + "." + pad(d.getMonth() + 1) + "." + d.getFullYear();
function today0() { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
function addMonths(d, n) {
  const x = new Date(d.getFullYear(), d.getMonth() + n, d.getDate());
  return x.getDate() !== d.getDate() ? new Date(d.getFullYear(), d.getMonth() + n + 1, 0) : x;
}
function parseISO(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getMonth() === +m[2] - 1 ? d : null;
}
const daysUntil = (d) => Math.round((d - today0()) / 864e5);
const minDeadline = () => addDays(today0(), 3);

// Maskalar
const onlyDigits = (s) => String(s == null ? "" : s).replace(/\D/g, "");
function fmtMoney(v) {
  return onlyDigits(v).slice(0, 10).replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}
function moneyMask(inp) {
  const pos = inp.selectionStart == null ? inp.value.length : inp.selectionStart;
  const before = inp.value.slice(0, pos).replace(/\D/g, "").length;
  inp.value = fmtMoney(inp.value);
  if (document.activeElement !== inp) return;
  let i = 0, c = 0;
  while (i < inp.value.length && c < before) { if (/\d/.test(inp.value[i])) c++; i++; }
  try { inp.setSelectionRange(i, i); } catch (e) { /* e'tiborsiz */ }
}
// Radio/select yordamchilari
const radio = (name) => { const r = document.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ""; };
function setRadio(name, val) { qsa('input[name="' + name + '"]').forEach((i) => { i.checked = i.value === val; }); }
const needsReplacing = (reason) => /o'rniga$/.test(reason || "");

// ====== HOLAT ======
let CONFIG = DEFAULT_CONFIG;
let step = 0;
let dirty = false;        // foydalanuvchi biror narsa o'zgartirdimi (qoralama faqat shundan keyin saqlanadi)
let draftOff = false;     // yuborilgandan keyin qoralamani qayta yozmaslik
let priorityTouched = false;
let editReturn = false;   // "Tahrirlash" bosilganda tekshirishga qaytish
let sending = false;
let draftTimer = null;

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
  const pos = {};
  const src = j.positions && typeof j.positions === "object" ? j.positions : {};
  cos.forEach((c) => { pos[c.id] = (Array.isArray(src[c.id]) ? src[c.id] : []).map(String).filter(Boolean); });
  return { companies: cos, positions: pos };
}
async function loadConfig() {
  if (!apiReady()) return DEFAULT_CONFIG;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const res = await fetch(API_URL + (API_URL.indexOf("?") > -1 ? "&" : "?") + "action=config", { signal: ctrl.signal });
    if (!res.ok) throw new Error("http");
    return normalizeConfig(await res.json()) || DEFAULT_CONFIG;
  } catch (e) {
    return DEFAULT_CONFIG; // jimgina zaxira ro'yxatga o'tamiz
  } finally {
    clearTimeout(timer);
  }
}

// ====== STATIK QISMLARNI YASASH ======
function buildChips(containerId, name, items, multi) {
  const box = $(containerId);
  items.forEach((t) => {
    box.append(h("label", { class: "chip" + (multi ? " multi" : "") },
      h("input", { type: multi ? "checkbox" : "radio", name: name, value: t }),
      h("span", { text: t })));
  });
}
function buildStatic() {
  buildChips("reason", "reason", REASONS);
  buildChips("employmentType", "employmentType", EMPLOYMENT);
  buildChips("experience", "experience", EXPERIENCE);
  buildChips("languages", "languages", LANGS, true);
  buildChips("priority", "priority", PRIORITIES);
  EDUCATION.forEach((t) => $("education").append(h("option", { value: t, text: t })));
  $("deadline").min = toISO(minDeadline());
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
    c.branches.forEach((b) => sel.append(h("option", { value: b, text: b })));
    if (c.branches.indexOf(prev) > -1) sel.value = prev;
  }
  buildPositions(c);
}
// Lavozim: kompaniya lavozimlari chip sifatida + oxirida "Boshqa — qo'lda yozaman". Kompaniya o'zgarsa, tanlov tozalanadi.
function buildPositions(c) {
  const box = $("positionChips");
  box.textContent = "";
  const list = (c && CONFIG.positions[c.id]) || [];
  list.forEach((p) => {
    box.append(h("label", { class: "chip" }, h("input", { type: "radio", name: "posChoice", value: p }), h("span", { text: p })));
  });
  box.append(h("label", { class: "chip other" }, h("input", { type: "radio", name: "posChoice", value: OTHER_POS }), h("span", { text: OTHER_LABEL })));
  $("positionOther").value = "";
  updatePositionOther();
  setErr("position", ""); setErr("positionOther", "");
}
function updatePositionOther() {
  const on = radio("posChoice") === OTHER_POS;
  $("positionOtherWrap").hidden = !on;
  if (!on) setErr("positionOther", "");
}

// ====== YIG'ISH / QO'LLASH ======
function collect() {
  const neg = $("salaryNegotiable").checked;
  const reason = radio("reason");
  const sf = onlyDigits($("salaryFrom").value), st = onlyDigits($("salaryTo").value);
  const pc = radio("posChoice");
  return {
    company: radio("company"),
    branch: $("branch").value,
    requesterName: $("requesterName").value.trim().replace(/\s+/g, " "),
    requesterRole: $("requesterRole").value.trim(),
    position: (pc === OTHER_POS ? $("positionOther").value : pc).trim().replace(/\s+/g, " "),
    headcount: parseInt($("headcount").value, 10) || 0,
    reason: reason,
    replacing: needsReplacing(reason) ? $("replacing").value.trim() : "",
    employmentType: radio("employmentType"),
    schedule: $("schedule").value.trim(),
    salaryFrom: neg || !sf ? "" : Number(sf),
    salaryTo: neg || !st ? "" : Number(st),
    salaryNegotiable: neg,
    duties: $("duties").value.trim(),
    experience: radio("experience"),
    education: $("education").value,
    languages: qsa('input[name="languages"]:checked').map((i) => i.value),
    extraRequirements: $("extraRequirements").value.trim(),
    deadline: $("deadline").value,
    priority: radio("priority"),
    interviewers: $("interviewers").value.trim(),
    comment: $("comment").value.trim()
  };
}
function apply(d) {
  if (!d) return;
  const cid = companyById(d.company) ? d.company : "";
  setRadio("company", cid);
  onCompanyChange();
  if (cid && d.branch) $("branch").value = d.branch;
  ["requesterName", "requesterRole", "schedule", "duties", "extraRequirements", "deadline", "interviewers", "comment"]
    .forEach((k) => { if (typeof d[k] === "string") $(k).value = d[k]; });
  applyPosition(d.position);
  setHeadcount(parseInt(d.headcount, 10) || 1);
  setRadio("reason", REASONS.indexOf(d.reason) > -1 ? d.reason : "");
  $("replacing").value = d.replacing || "";
  setRadio("employmentType", d.employmentType || "");
  $("salaryFrom").value = d.salaryFrom ? fmtMoney(d.salaryFrom) : "";
  $("salaryTo").value = d.salaryTo ? fmtMoney(d.salaryTo) : "";
  $("salaryNegotiable").checked = !!d.salaryNegotiable;
  setRadio("experience", d.experience || "");
  $("education").value = EDUCATION.indexOf(d.education) > -1 ? d.education : EDUCATION[0];
  const langs = Array.isArray(d.languages) ? d.languages : [];
  qsa('input[name="languages"]').forEach((i) => { i.checked = langs.indexOf(i.value) > -1; });
  setRadio("priority", d.priority || "");
  updateReplacing(); updateSalaryState(); updateQuickDates();
}
// Saqlangan lavozim matnini chip yoki "Boshqa" sifatida tiklaydi
function applyPosition(p) {
  p = typeof p === "string" ? p.trim() : "";
  const c = companyById(radio("company"));
  const list = (c && CONFIG.positions[c.id]) || [];
  if (!p) { setRadio("posChoice", ""); $("positionOther").value = ""; }
  else if (list.indexOf(p) > -1) { setRadio("posChoice", p); $("positionOther").value = ""; }
  else { setRadio("posChoice", OTHER_POS); $("positionOther").value = p; }
  updatePositionOther();
}
function resetVacancy() {
  setRadio("posChoice", ""); updatePositionOther();
  ["positionOther", "schedule", "salaryFrom", "salaryTo", "duties", "extraRequirements", "deadline", "interviewers", "comment", "replacing"]
    .forEach((k) => { $(k).value = ""; });
  setHeadcount(1);
  ["reason", "employmentType", "experience", "priority"].forEach((n) => setRadio(n, ""));
  qsa('input[name="languages"]').forEach((i) => { i.checked = false; });
  $("education").value = EDUCATION[0];
  $("salaryNegotiable").checked = false;
  priorityTouched = false;
  updateReplacing(); updateSalaryState(); updateQuickDates();
  clearAllErrors();
}
function prefillRequester() {
  const r = store.get(REQUESTER_KEY);
  if (!r) return;
  if (companyById(r.company)) { setRadio("company", r.company); onCompanyChange(); if (r.branch) $("branch").value = r.branch; }
  $("requesterName").value = r.requesterName || "";
  $("requesterRole").value = r.requesterRole || "";
}
function saveRequester() {
  const d = collect();
  store.set(REQUESTER_KEY, { company: d.company, branch: d.branch, requesterName: d.requesterName, requesterRole: d.requesterRole });
}
function saveDraftSoon() {
  if (!dirty || draftOff) return;
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    if (draftOff) return;
    store.set(DRAFT_KEY, { ts: Date.now(), step: step, touched: priorityTouched, data: collect() });
  }, 300);
}
function clearDraft() {
  draftOff = true;
  clearTimeout(draftTimer);
  store.del(DRAFT_KEY);
}

// ====== MAYDONLAR XULQI ======
function setHeadcount(n) {
  n = Math.max(1, Math.min(20, n || 1));
  $("headcount").value = String(n);
  $("hcMinus").disabled = n <= 1;
  $("hcPlus").disabled = n >= 20;
}
function updateReplacing() {
  const on = needsReplacing(radio("reason"));
  $("replacingWrap").hidden = !on;
  if (!on) setErr("replacing", "");
}
function updateSalaryState() {
  const neg = $("salaryNegotiable").checked;
  $("salaryFrom").disabled = neg;
  $("salaryTo").disabled = neg;
  if (neg) { setErr("salary", ""); setErr("salaryTo", ""); }
}
function updateQuickDates() {
  const v = $("deadline").value;
  const t = today0();
  const map = { w1: toISO(addDays(t, 7)), w2: toISO(addDays(t, 14)), m1: toISO(addMonths(t, 1)) };
  qsa("#quickDates .sv-qbtn").forEach((b) => b.setAttribute("aria-pressed", String(v && map[b.dataset.q] === v)));
}
function autoPriority(days) { return days < 10 ? "Juda shoshilinch" : days < 21 ? "Shoshilinch" : "Oddiy"; }
function onDeadlineChange() {
  updateQuickDates();
  const d = parseISO($("deadline").value);
  if (d && !priorityTouched) setRadio("priority", autoPriority(daysUntil(d)));
}

// ====== XATOLAR ======
const TARGET = { salary: "salaryFrom", position: "positionChips" };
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
  if (!key) return;
  setErr(key, "");
  if (key === "salaryFrom" || key === "salaryTo") { setErr("salary", ""); setErr("salaryTo", ""); }
}

// ====== TEKSHIRISH (VALIDATSIYA) ======
const VALIDATORS = [
  function (d) {
    const e = {};
    if (!d.company) e.company = "Kompaniyani tanlang.";
    if (!d.branch) e.branch = "Filialni tanlang.";
    if (d.requesterName.length < 5 || d.requesterName.split(" ").length < 2) e.requesterName = "Familiya va ismingizni to'liq yozing.";
    if (d.requesterRole.length < 2) e.requesterRole = "Lavozimingizni yozing.";
    return e;
  },
  function (d) {
    const e = {};
    if (!radio("posChoice")) e.position = "Lavozimni tanlang yoki \"Boshqa\"ni bosib o'zingiz yozing.";
    else if (d.position.length < 2) e.positionOther = "Lavozim nomini yozing.";
    if (!(d.headcount >= 1 && d.headcount <= 20)) e.headcount = "Xodimlar soni 1 dan 20 gacha bo'lishi kerak.";
    if (!d.reason) e.reason = "Vakansiya sababini tanlang.";
    else if (needsReplacing(d.reason) && d.replacing.length < 2) e.replacing = "Kimning o'rniga ekanini yozing.";
    if (!d.salaryNegotiable) {
      if (d.salaryFrom === "" && d.salaryTo === "") e.salary = "Ish haqini kiriting yoki \"Kelishiladi\"ni belgilang.";
      else if (d.salaryFrom !== "" && d.salaryTo !== "" && d.salaryTo < d.salaryFrom) e.salaryTo = "\"Gacha\" summa \"dan\" summadan kam bo'lmasligi kerak.";
    }
    return e;
  },
  function (d) {
    const e = {};
    if (d.duties.length < 15) e.duties = "Vazifalarni batafsilroq yozing (kamida 15 ta belgi, hozir " + d.duties.length + " ta).";
    return e;
  },
  function (d) {
    const e = {};
    const dt = parseISO(d.deadline);
    if (!d.deadline) e.deadline = "Sanani tanlang yoki tezkor tugmalardan birini bosing.";
    else if (!dt) e.deadline = "Sana noto'g'ri kiritilgan.";
    else if (dt < minDeadline()) e.deadline = "Muddat kamida 3 kundan keyin bo'lishi kerak (eng erta: " + toDMY(minDeadline()) + ").";
    return e;
  },
  function () { return {}; }
];

// ====== BOSQICHLAR ======
function go(n) {
  step = n;
  qsa(".sv-step").forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
  $("barFill").style.width = ((n + 1) / STEP_LABELS.length * 100) + "%";
  const pr = $("progress");
  pr.setAttribute("aria-valuenow", String(n + 1));
  $("sv-plabel").textContent = (n + 1) + "/" + STEP_LABELS.length + " " + STEP_LABELS[n];
  $("backBtn").hidden = n === 0;
  $("nextBtn").hidden = n === 4;
  $("submitBtn").hidden = n !== 4;
  $("nextBtn").textContent = editReturn ? "Tekshirishga qaytish" : "Keyingi";
  hideBanner();
  if (n === 4) renderSummary();
  saveDraftSoon();
  const title = $("t" + n);
  const top = $("card").getBoundingClientRect().top + window.scrollY - 12;
  window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  if (title) title.focus({ preventScroll: true });
}
function next() {
  if (step >= 4) return;
  const errs = VALIDATORS[step](collect());
  if (Object.keys(errs).length) { showErrors(errs); return; }
  clearAllErrors();
  if (step === 0) saveRequester();
  if (editReturn) { editReturn = false; go(4); return; }
  go(step + 1);
}
function back() {
  editReturn = false;
  clearAllErrors();
  if (step > 0) go(step - 1);
}
function editStep(n) { editReturn = true; go(n); }

// ====== XULOSA ======
function renderSummary() {
  const d = collect();
  const co = companyById(d.company);
  const sal = d.salaryNegotiable ? "Kelishiladi" :
    [d.salaryFrom !== "" ? "dan " + fmtMoney(d.salaryFrom) : "", d.salaryTo !== "" ? "gacha " + fmtMoney(d.salaryTo) : ""].filter(Boolean).join(" ") + " so'm";
  const dt = parseISO(d.deadline);
  const groups = [
    ["Siz haqingizda", 0, [
      ["Kompaniya", co ? co.name : ""], ["Filial", d.branch], ["Familiya va ism", d.requesterName],
      ["Lavozimingiz", d.requesterRole]]],
    ["Vakansiya", 1, [
      ["Lavozim", d.position], ["Xodimlar soni", String(d.headcount)], ["Sabab", d.reason],
      needsReplacing(d.reason) ? ["Kim o'rniga", d.replacing] : null,
      ["Bandlik turi", d.employmentType], ["Ish jadvali", d.schedule], ["Ish haqi", sal]]],
    ["Talablar", 2, [
      ["Vazifalar", d.duties], ["Tajriba", d.experience], ["Ma'lumoti", d.education],
      ["Tillar", d.languages.join(", ")], ["Qo'shimcha", d.extraRequirements]]],
    ["Muddat", 3, [
      ["Sana", dt ? toDMY(dt) + " (" + daysUntil(dt) + " kundan keyin)" : ""], ["Ustuvorlik", d.priority],
      ["Suhbatda", d.interviewers], ["Izoh", d.comment]]]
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
    root.append(h("div", { class: "sv-sum__box" },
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
  $("submitTxt").textContent = on ? "Yuborilmoqda…" : "So'rovni yuborish";
  $("backBtn").disabled = on;
}
async function submit() {
  if (sending) return;
  const data = collect();
  for (let i = 0; i < 4; i++) {
    const errs = VALIDATORS[i](data);
    if (Object.keys(errs).length) { editReturn = true; go(i); showErrors(errs); return; }
  }
  if (!apiReady()) {
    showBanner("Dasturchi uchun xabar: endpoint sozlanmagan. config.js dagi endpoint ga Apps Script manzilini yozing. Ma'lumotlar saqlanib turibdi.", false);
    return;
  }
  saveRequester();
  data.website = $("website").value;
  hideBanner();
  setSending(true);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" }, // preflight (CORS) bo'lmasligi uchun
      body: JSON.stringify(data),
      signal: ctrl.signal
    });
    let j = null;
    try { j = await res.json(); } catch (e) { j = null; }
    if (j && j.ok && j.id) onSuccess(String(j.id));
    else showBanner((j && j.error) || "Server kutilmagan javob qaytardi. Qayta urinib ko'ring.", true);
  } catch (e) {
    showBanner("So'rovni yuborib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring. Kiritgan ma'lumotlaringiz saqlanib turibdi.", true);
  } finally {
    clearTimeout(timer);
    setSending(false);
  }
}
function onSuccess(id) {
  clearDraft();
  $("app").hidden = true;
  $("successId").textContent = id;
  $("success").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
  $("successTitle").focus({ preventScroll: true });
}
function again() {
  draftOff = false;
  dirty = false;
  editReturn = false;
  resetVacancy();
  $("success").hidden = true;
  $("app").hidden = false;
  go(1);
}
function restart() {
  clearDraft();
  draftOff = false;
  dirty = false;
  editReturn = false;
  resetVacancy();
  ["requesterName", "requesterRole"].forEach((k) => { $(k).value = ""; });
  setRadio("company", "");
  onCompanyChange();
  prefillRequester();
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

  // Enter — keyingi bosqichga
  form.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    const t = e.target;
    if (t.tagName === "TEXTAREA" || t.tagName === "BUTTON") return;
    e.preventDefault();
    if (step < 4) next();
  });

  $("company").addEventListener("change", onCompanyChange);
  $("reason").addEventListener("change", updateReplacing);
  $("positionChips").addEventListener("change", () => { updatePositionOther(); if (radio("posChoice") === OTHER_POS) $("positionOther").focus({ preventScroll: true }); });
  $("priority").addEventListener("change", () => { priorityTouched = true; });
  $("salaryNegotiable").addEventListener("change", updateSalaryState);
  $("deadline").addEventListener("input", onDeadlineChange);
  $("deadline").addEventListener("change", onDeadlineChange);

  // Maosh
  ["salaryFrom", "salaryTo"].forEach((id) => $(id).addEventListener("input", (e) => moneyMask(e.target)));

  // Xodimlar soni
  const hc = $("headcount");
  hc.addEventListener("input", () => {
    hc.value = onlyDigits(hc.value).slice(0, 2);
    const n = parseInt(hc.value, 10);
    if (n) { $("hcMinus").disabled = n <= 1; $("hcPlus").disabled = n >= 20; }
  });
  hc.addEventListener("blur", () => setHeadcount(parseInt(hc.value, 10) || 1));
  const bump = (k) => () => { dirty = true; setHeadcount((parseInt(hc.value, 10) || 1) + k); clearErrFor(hc); saveDraftSoon(); };
  $("hcMinus").addEventListener("click", bump(-1));
  $("hcPlus").addEventListener("click", bump(1));

  // Tezkor sana tugmalari
  qsa("#quickDates .sv-qbtn").forEach((b) => b.addEventListener("click", () => {
    const t = today0();
    const d = b.dataset.q === "w1" ? addDays(t, 7) : b.dataset.q === "w2" ? addDays(t, 14) : addMonths(t, 1);
    $("deadline").value = toISO(d);
    dirty = true;
    clearErrFor($("deadline"));
    onDeadlineChange();
    saveDraftSoon();
  }));

  $("nextBtn").addEventListener("click", next);
  $("backBtn").addEventListener("click", back);
  $("submitBtn").addEventListener("click", submit);
  $("bannerRetry").addEventListener("click", submit);
  $("againBtn").addEventListener("click", again);
  $("restartBtn").addEventListener("click", restart);
}

// HR Group "orgPublic" (login talab qilinmaydi): bitta so'rov — ham lavozim nomlari, ham umumiy filiallar ro'yxati. 3 soniyada javob bo'lmasa yoki xato bo'lsa — jimgina null.
// Javob brauzerda (localStorage) 10 daqiqa saqlanadi (forma tez ochilsin). Filiallar «Tashkiliy tuzilma > Filiallar»da tahrirlanadi; kompaniya kaliti: savod | avto (formada avtoakbar).
const ORG_KEY = "hrg_org_sorov_v1", ORG_TTL = 600000;
let orgPromise = null;
function orgPublic() {
  if (!orgPromise) orgPromise = fetchOrgPublic();
  return orgPromise;
}
async function fetchOrgPublic() {
  if (!ORG_URL || ORG_URL.indexOf("PASTE_") === 0) return null;
  try {
    const c = JSON.parse(localStorage.getItem(ORG_KEY) || "null");
    if (c && c.u === ORG_URL && c.data && Date.now() - c.t < ORG_TTL) return c.data;
  } catch (e) { /* kesh yo'q */ }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3000);
  try {
    const res = await fetch(ORG_URL, { method: "POST", body: JSON.stringify({ action: "orgPublic" }), redirect: "follow", signal: ctrl.signal });
    if (!res.ok) throw new Error("http");
    const j = await res.json();
    const d = j && j.ok && j.data;
    if (!d || typeof d !== "object") return null;
    try { localStorage.setItem(ORG_KEY, JSON.stringify({ t: Date.now(), u: ORG_URL, data: d })); } catch (e) { /* kesh yozilmadi */ }
    return d;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
async function loadOrgPositions() {
  const d = await orgPublic();
  const all = d && d.kompaniyalar;
  if (!all || typeof all !== "object") return null;
  const out = {};
  Object.keys(all).forEach((k) => {
    const list = (all[k] && Array.isArray(all[k].lavozimlar) ? all[k].lavozimlar : []).map((x) => String(x && x.nomi || "").trim()).filter(Boolean);
    const uniq = list.filter((n, i) => list.indexOf(n) === i);
    if (uniq.length) out[k === "avto" ? "avtoakbar" : k] = uniq;
  });
  return Object.keys(out).length ? out : null;
}
async function loadOrgFilials() {
  const d = await orgPublic();
  const l = d && d.filiallar;
  if (!Array.isArray(l)) return null;
  const list = l.filter((x) => x && typeof x.nomi === "string" && x.nomi.trim()).map((x) => ({ nomi: x.nomi.trim(), kompaniyalar: Array.isArray(x.kompaniyalar) ? x.kompaniyalar : [] }));
  return list.length ? list : null;
}
// Kompaniyaning filiallarini umumiy ro'yxat bilan almashtiradi. Ro'yxat yo'q yoki kompaniya uchun bo'sh bo'lsa — o'zgarmaydi (o'z backendi / ichki zaxira).
function withOrgBranches(cfg, org) {
  if (!org || !cfg) return cfg;
  return Object.assign({}, cfg, { companies: cfg.companies.map((c) => {
    const key = c.id === "avtoakbar" ? "avto" : c.id;
    const names = org.filter((f) => f.kompaniyalar.indexOf(key) >= 0).map((f) => f.nomi);
    return names.length ? Object.assign({}, c, { branches: names }) : c;
  }) });
}

// ====== BOSHLASH ======
async function init() {
  buildStatic();
  const [cfg, orgPos, orgFil] = await Promise.all([loadConfig(), loadOrgPositions(), loadOrgFilials()]);
  // filial manbalari: umumiy ro'yxat (orgPublic) > o'z backendi (Sozlamalar varag'i) > ichki zaxira ro'yxat
  CONFIG = withOrgBranches(cfg, orgFil);
  if (orgPos) {
    // Zaxira obyektni o'zgartirmaslik uchun nusxa; tuzilmada lavozimi bo'lmagan kompaniya eski ro'yxatida qoladi
    CONFIG = { companies: CONFIG.companies, positions: Object.assign({}, CONFIG.positions) };
    CONFIG.companies.forEach((c) => { if (orgPos[c.id]) CONFIG.positions[c.id] = orgPos[c.id]; });
  }
  renderCompanies();
  onCompanyChange();
  bind();
  setHeadcount(1);
  const draft = store.get(DRAFT_KEY);
  if (draft && draft.data && draft.ts && Date.now() - draft.ts < DRAFT_TTL) {
    apply(draft.data);
    priorityTouched = !!draft.touched;
    dirty = true;
    $("restoreBar").hidden = false;
    go(Math.min(Number(draft.step) || 0, 3));
  } else {
    if (draft) store.del(DRAFT_KEY);
    prefillRequester();
    go(0);
  }
  const kp = KPARAM[(new URLSearchParams(location.search).get("k") || "").toLowerCase().replace(/[^a-z]/g, "")];
  if (kp && companyById(kp) && radio("company") !== kp) { setRadio("company", kp); onCompanyChange(); }
  paintBrand();
  $("loading").hidden = true;
  $("app").hidden = false;
  window.scrollTo(0, 0);
}
init();
