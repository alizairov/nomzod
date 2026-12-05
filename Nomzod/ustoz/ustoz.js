/* Ustoz va instruktorlar anketasi — 3 qadamli forma. Server: ../xodim/apps-script/Xodimlar.gs (form=ustoz). config.js: endpoint. */
(function () {
  'use strict';

  /* ===== Filiallar ro'yxati — shu yerda tahrirlang (tartib saqlanadi) ===== */
  var BRANCHES = [
    'MINOR filiali', 'INTEGRO filiali', 'PARKETSKIY filiali', 'UCHTEPA filiali', 'QORASUV 6 filiali',
    'IBN SINO filiali', 'YUNUSOBOD filiali', 'KADISHEVA filiali', 'TTZ filiali',
    "Yunusobod tumani Bog'ishamol filiali", 'OHUNBOBOYEV filiali', 'SERGELI filiali', "KO'KCHA filiali",
    'CHILONZOR 19 filiali', 'QORAQAMISH filiali', 'QATORTOL BOZOR filiali', 'RISIVIY filiali', 'ANGREN filiali',
    'Chorsu filiali (IYMAN)', 'Chorsu filiali (AZHAR)', 'Chorsu filiali (TABAYYUN)', 'Bosh ofis', "Boshqa (o'zim yozaman)"
  ];
  var OTHER = BRANCHES[BRANCHES.length - 1];
  var T_SUBJECTS = ['Arab tili', "Qur'on (tajvid)", 'Ingliz tili', 'Boshqa'];
  var T_EDU = ['Oliy', 'Tugallanmagan oliy', "O'rta maxsus", "O'rta"];
  var T_EXP = ['1 yilgacha', '1–3 yil', '3–5 yil', '5–10 yil', '10 yildan ortiq'];
  var T_AGES = ['Bolalar (7–12)', "O'smirlar (13–17)", 'Kattalar'];
  var T_LEVELS = ["Boshlang'ich", "O'rta", 'Yuqori'];
  var I_TEACH = ['B', 'BC', 'C', 'Boshqa'];
  var I_LIC = ['A', 'B', 'BC', 'C', 'D', 'CE'];
  var I_DRIVE = ['3 yilgacha', '3–5 yil', '5–10 yil', '10–20 yil', '20 yildan ortiq'];
  var I_INSTR = ['1 yilgacha', '1–3 yil', '3–5 yil', '5 yildan ortiq'];
  var I_LANGS = ["O'zbek", 'Rus'];
  var ROLES = ['Ustoz', 'Avtoinstruktor'];
  var ROLE_CO = { 'Ustoz': "Savod O'quv Markazi", 'Avtoinstruktor': 'Avto Akbar' };
  var BRAND = { 'Ustoz': 'savod', 'Avtoinstruktor': 'avtoakbar' };
  var KPARAM = { savod: 'Ustoz', avtoakbar: 'Avtoinstruktor', avto: 'Avtoinstruktor' };
  var KEY = 'ustoz-anketa-v1';
  var STEPS = 3;
  var doc = document;
  var form = doc.getElementById('xd-form');
  if (!form) return;
  var cfg = window.XODIM_CONFIG || {};
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(id) { return doc.getElementById(id); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function norm(s) { return String(s || '').toLowerCase().replace(/[ʻʼ‘’`´]/g, "'").replace(/\s+/g, ' ').trim(); }
  function clampN(v, lo, hi, def) { var n = parseInt(v, 10); return isNaN(n) ? def : Math.min(hi, Math.max(lo, n)); }
  function oneLine(s) { return String(s).replace(/\s*,\s*/g, ' ').replace(/\s+/g, ' ').trim(); }

  /* ===== holat ===== */
  function blank() {
    return { step: 1, fullName: '', phone: '', roleType: '', branch: '', branchOther: '',
      t_subjects: [], subjectOther: '', t_education: '', t_studyPlace: '', t_gradYear: '', t_experience: '', t_certs: '', t_methodTraining: '',
      t_ageGroups: [], t_levels: [], t_groups: 1, t_weeklyHours: 10, t_format: '', t_employment: '', t_otherJob: '',
      i_teachCats: [], i_teachCatsOther: '', i_licenseCats: [], i_driveExp: '', i_instrExp: '', i_cert: '', i_teaches: '', i_langs: [], i_car: '',
      consent: false };
  }
  var S = blank();
  var done = false;
  function load() {
    try {
      var r = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (r && typeof r === 'object') {
        var b = blank();
        Object.keys(b).forEach(function (k) { if (r[k] !== undefined && r[k] !== null) b[k] = r[k]; });
        ['t_subjects', 't_ageGroups', 't_levels', 'i_teachCats', 'i_licenseCats', 'i_langs'].forEach(function (k) { if (!Array.isArray(b[k])) b[k] = []; });
        b.t_groups = clampN(b.t_groups, 0, 30, 1); b.t_weeklyHours = clampN(b.t_weeklyHours, 1, 60, 10);
        S = b;
      }
    } catch (e) {}
    if (ROLES.indexOf(S.roleType) < 0) S.roleType = '';
    if (!(S.step >= 1 && S.step <= STEPS)) S.step = 1;
    if (S.step > 1 && !S.roleType) S.step = 1;
  }
  function save() { if (done) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function clearDraft() { try { localStorage.removeItem(KEY); } catch (e) {} }
  load();

  /* ===== ?k=savod -> Ustoz, ?k=avtoakbar -> Avtoinstruktor ===== */
  var KP = KPARAM[(new URLSearchParams(location.search).get('k') || '').toLowerCase().replace(/[^a-z]/g, '')] || '';
  if (KP) S.roleType = KP;
  function paintBrand() {
    var b = BRAND[S.roleType];
    if (b) doc.body.setAttribute('data-brand', b); else doc.body.removeAttribute('data-brand');
  }
  paintBrand();

  /* ===== xato ko'rsatish ===== */
  function setErr(name, msg) {
    var f = form.querySelector('[data-field="' + name + '"]');
    var e = $('err-' + name);
    if (e) e.textContent = msg || '';
    if (!f) return;
    f.classList.toggle('invalid', !!msg);
    Array.prototype.forEach.call(f.querySelectorAll('[data-ctl]'), function (c) {
      if (msg) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
    });
  }
  function clearErrs() { Array.prototype.forEach.call(form.querySelectorAll('[data-field]'), function (f) { setErr(f.getAttribute('data-field'), ''); }); }

  /* ===== oddiy maydonlar <-> holat ===== */
  var TEXT = ['fullName', 'branchOther', 'subjectOther', 't_studyPlace', 't_gradYear', 't_certs', 'i_teachCatsOther', 'i_cert'];
  TEXT.forEach(function (n) {
    var el = $('f-' + n);
    el.value = S[n] || '';
    el.addEventListener('input', function () { S[n] = el.value; setErr(n, ''); save(); });
  });
  function syncRadios() { Array.prototype.forEach.call(form.querySelectorAll('input[type=radio]'), function (r) { r.checked = S[r.name] === r.value; }); }
  Array.prototype.forEach.call(form.querySelectorAll('input[type=radio]'), function (r) {
    r.addEventListener('change', function () { S[r.name] = r.value; setErr(r.name, ''); if (r.name === 'roleType') paintBrand(); paintRole(); save(); });
  });
  syncRadios();

  function condSet(id, on) {
    var c = $(id), was = c.classList.contains('is-open');
    c.classList.toggle('is-open', on);
    if (on) c.removeAttribute('inert'); else c.setAttribute('inert', '');
    return was !== on;
  }
  function chipGroup(box, list, key, label, wideFrom) {
    list.forEach(function (v, i) {
      var b = doc.createElement('button');
      b.type = 'button'; b.className = 'xd-chip' + (wideFrom !== undefined && i >= wideFrom ? ' xd-chip--wide' : '');
      b.textContent = label ? label(v) : v; b.setAttribute('data-ctl', ''); b.dataset.v = v;
      box.appendChild(b);
    });
    function paint() { Array.prototype.forEach.call(box.children, function (b) { b.setAttribute('aria-pressed', S[key] === b.dataset.v ? 'true' : 'false'); }); }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.xd-chip'); if (!b) return;
      S[key] = b.dataset.v; paint(); setErr(key, ''); paintRole(); save();
    });
    return paint;
  }
  function multiGroup(box, list, key) {
    list.forEach(function (v) {
      var b = doc.createElement('button');
      b.type = 'button'; b.className = 'xd-chip'; b.textContent = v; b.setAttribute('data-ctl', ''); b.dataset.v = v;
      box.appendChild(b);
    });
    function paint() { Array.prototype.forEach.call(box.children, function (b) { b.setAttribute('aria-pressed', S[key].indexOf(b.dataset.v) >= 0 ? 'true' : 'false'); }); }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.xd-chip'); if (!b) return;
      var i = S[key].indexOf(b.dataset.v);
      if (i >= 0) S[key].splice(i, 1); else S[key].push(b.dataset.v);
      S[key].sort(function (a, c) { return list.indexOf(a) - list.indexOf(c); });
      paint(); setErr(key, ''); paintRole(); save();
    });
    return paint;
  }
  /* son maydoni: -/+ tugmalari, yozish ham mumkin */
  function numStep(key, lo, hi) {
    var inp = $('f-' + key), mi = $(key + '-minus'), pl = $(key + '-plus');
    function paint() { var n = parseInt(S[key], 10); inp.value = isNaN(n) ? '' : n; mi.disabled = !isNaN(n) && n <= lo; pl.disabled = !isNaN(n) && n >= hi; }
    function bump(d) { var n = parseInt(S[key], 10); if (isNaN(n)) n = lo; S[key] = Math.min(hi, Math.max(lo, n + d)); paint(); setErr(key, ''); save(); }
    mi.addEventListener('click', function () { bump(-1); });
    pl.addEventListener('click', function () { bump(1); });
    inp.addEventListener('input', function () {
      var d = inp.value.replace(/\D/g, '').slice(0, 2); if (d !== inp.value) inp.value = d;
      S[key] = d === '' ? '' : parseInt(d, 10); mi.disabled = pl.disabled = false; setErr(key, ''); save();
    });
    inp.addEventListener('blur', function () { if (S[key] !== '') S[key] = Math.min(hi, Math.max(lo, S[key])); paint(); save(); });
    return paint;
  }
  var paintRoleCtl = [
    multiGroup($('xd-t_subjects'), T_SUBJECTS, 't_subjects'),
    chipGroup($('xd-t_education'), T_EDU, 't_education'),
    chipGroup($('xd-t_experience'), T_EXP, 't_experience'),
    multiGroup($('xd-t_ageGroups'), T_AGES, 't_ageGroups'),
    multiGroup($('xd-t_levels'), T_LEVELS, 't_levels'),
    numStep('t_groups', 0, 30), numStep('t_weeklyHours', 1, 60),
    multiGroup($('xd-i_teachCats'), I_TEACH, 'i_teachCats'),
    multiGroup($('xd-i_licenseCats'), I_LIC, 'i_licenseCats'),
    chipGroup($('xd-i_driveExp'), I_DRIVE, 'i_driveExp'),
    chipGroup($('xd-i_instrExp'), I_INSTR, 'i_instrExp'),
    multiGroup($('xd-i_langs'), I_LANGS, 'i_langs')
  ];
  $('f-t_gradYear').addEventListener('input', function () { var el = $('f-t_gradYear'), d = el.value.replace(/\D/g, '').slice(0, 4); if (d !== el.value) { el.value = d; S.t_gradYear = d; } });
  function paintRole() {
    var t = S.roleType === 'Ustoz', i = S.roleType === 'Avtoinstruktor';
    $('role-teacher').hidden = !t; $('role-instr').hidden = !i;
    $('h-2').textContent = stepName(2);
    var so = S.t_subjects.indexOf('Boshqa') >= 0; condSet('cond-subjectOther', so); if (!so) setErr('subjectOther', '');
    var co = S.i_teachCats.indexOf('Boshqa') >= 0; condSet('cond-teachCatsOther', co); if (!co) setErr('i_teachCatsOther', '');
    var low = S.t_education === "O'rta", mid = S.t_education === 'Tugallanmagan oliy';
    $('req-t_studyPlace').hidden = low; if (low) setErr('t_studyPlace', '');
    $('req-t_gradYear').hidden = mid; $('hint-t_gradYear').hidden = !mid; if (mid) setErr('t_gradYear', '');
    if (steps) $('xd-plabel').textContent = S.step + '/' + STEPS + ' ' + stepName(S.step);
  }
  function syncRole() { paintRoleCtl.forEach(function (p) { p(); }); paintRole(); }

  /* telefon: +998 prefiksi qat'iy, niqob "90 123 45 67" */
  var phone = $('f-phone');
  function fmtPhone(raw) {
    var d = String(raw || '').replace(/\D/g, '');
    if (d.indexOf('998') === 0 && d.length > 9) d = d.slice(3);
    d = d.slice(0, 9);
    var o = d.slice(0, 2);
    if (d.length > 2) o += ' ' + d.slice(2, 5);
    if (d.length > 5) o += ' ' + d.slice(5, 7);
    if (d.length > 7) o += ' ' + d.slice(7, 9);
    return o;
  }
  phone.value = fmtPhone(S.phone);
  phone.addEventListener('input', function () { phone.value = fmtPhone(phone.value); S.phone = phone.value; setErr('phone', ''); save(); });


  /* ===== filial: qidiruvli ro'yxat (combobox) ===== */
  var combo = $('xd-combo'), bIn = $('f-branch'), bList = $('xd-list');
  var active = -1, opts = [];
  function render(filter) {
    var q = norm(filter), items = BRANCHES.filter(function (b) { return !q || norm(b).indexOf(q) >= 0; });
    bList.textContent = '';
    opts = [];
    if (!items.length) {
      var li = doc.createElement('li'); li.className = 'xd-empty'; li.textContent = 'Topilmadi. Pastdagi "Boshqa" ni tanlang.'; li.setAttribute('role', 'presentation');
      bList.appendChild(li);
      // "Boshqa" har doim tanlash mumkin bo'lsin
      items = [OTHER];
    }
    items.forEach(function (b, i) {
      var o = doc.createElement('li');
      o.setAttribute('role', 'option'); o.id = 'xd-opt-' + BRANCHES.indexOf(b);
      o.setAttribute('aria-selected', S.branch === b ? 'true' : 'false');
      o.textContent = b; o.dataset.v = b;
      bList.appendChild(o); opts.push(o);
    });
    setActive(-1);
  }
  function setActive(i) {
    active = i;
    opts.forEach(function (o, k) { o.classList.toggle('is-active', k === i); });
    if (i >= 0 && opts[i]) { bIn.setAttribute('aria-activedescendant', opts[i].id); opts[i].scrollIntoView({ block: 'nearest' }); }
    else bIn.removeAttribute('aria-activedescendant');
  }
  function openList() { if (!bList.hidden) return; render(S.branch && norm(bIn.value) === norm(S.branch) ? '' : bIn.value); bList.hidden = false; bIn.setAttribute('aria-expanded', 'true'); }
  function closeList() { bList.hidden = true; bIn.setAttribute('aria-expanded', 'false'); bIn.removeAttribute('aria-activedescendant'); }
  function choose(b) {
    S.branch = b; bIn.value = b; closeList(); setErr('branch', '');
    paintOther(); save();
  }
  function paintOther() {
    var on = S.branch === OTHER;
    $('wrap-branchOther').hidden = !on;
    if (!on) setErr('branchOther', '');
  }
  bIn.value = S.branch; paintOther();
  bIn.addEventListener('focus', function () { openList(); });
  bIn.addEventListener('click', function () { openList(); });
  bIn.addEventListener('input', function () {
    if (S.branch && bIn.value !== S.branch) { S.branch = ''; paintOther(); save(); }
    setErr('branch', '');
    if (bList.hidden) { bList.hidden = false; bIn.setAttribute('aria-expanded', 'true'); }
    render(bIn.value);
  });
  bIn.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowDown') { e.preventDefault(); if (bList.hidden) openList(); setActive(Math.min(opts.length - 1, active + 1)); }
    else if (k === 'ArrowUp') { e.preventDefault(); if (bList.hidden) openList(); setActive(Math.max(0, active - 1)); }
    else if (k === 'Enter') { if (!bList.hidden) { e.preventDefault(); var t = active >= 0 ? opts[active] : (opts.length === 1 ? opts[0] : null); if (t) choose(t.dataset.v); } }
    else if (k === 'Escape') { if (!bList.hidden) { e.preventDefault(); closeList(); } }
    else if (k === 'Tab') closeList();
  });
  // blur'dan oldin tanlash ishlashi uchun: pointerdown'da fokusni yo'qotmaymiz
  bList.addEventListener('mousedown', function (e) { e.preventDefault(); });
  bList.addEventListener('click', function (e) { var o = e.target.closest('li[role=option]'); if (o) choose(o.dataset.v); });
  bIn.addEventListener('blur', function () {
    closeList();
    var m = BRANCHES.filter(function (b) { return norm(b) === norm(bIn.value); })[0];
    if (m && S.branch !== m) choose(m);
  });
  doc.addEventListener('click', function (e) { if (!combo.contains(e.target)) closeList(); });


  var consent = $('f-consent');
  consent.checked = !!S.consent;
  consent.addEventListener('change', function () { S.consent = consent.checked; setErr('consent', ''); save(); });

  /* ===== tekshiruv: har bir funksiya birinchi xatoli elementni qaytaradi ===== */
  function bad(list, name, msg, el) { setErr(name, msg); if (msg) list.push(el); }
  function firstBtn(id) { return $(id).firstChild; }
  function v1() {
    var L = [], v;
    v = S.fullName.trim().replace(/\s+/g, ' ');
    bad(L, 'fullName', !v ? 'Familiya, ism va otasining ismini yozing' : (v.split(' ').filter(function (w) { return w.length > 0; }).length < 2 || v.length < 5 ? "Kamida 2 ta so'z yozing: familiya va ism" : ''), $('f-fullName'));
    var pd = S.phone.replace(/\D/g, '');
    bad(L, 'phone', !pd ? 'Telefon raqamini kiriting' : (pd.length !== 9 ? "Raqam 9 ta raqamdan iborat bo'lishi kerak. Masalan: 90 123 45 67" : ''), phone);
    bad(L, 'roleType', ROLES.indexOf(S.roleType) >= 0 ? '' : 'Kimligingizni tanlang', form.querySelector('input[name=roleType]'));
    bad(L, 'branch', BRANCHES.indexOf(S.branch) >= 0 ? '' : "Filialni ro'yxatdan tanlang", bIn);
    bad(L, 'branchOther', S.branch === OTHER && S.branchOther.trim().length < 2 ? 'Filial nomini yozing' : '', $('f-branchOther'));
    return L[0] || null;
  }
  function v2() {
    var L = [], cy = new Date().getFullYear();
    if (S.roleType === 'Ustoz') {
      var so = S.t_subjects.indexOf('Boshqa') >= 0, edu = S.t_education;
      bad(L, 't_subjects', S.t_subjects.length ? '' : 'Kamida bitta fanni tanlang', firstBtn('xd-t_subjects'));
      bad(L, 'subjectOther', so && S.subjectOther.trim().length < 2 ? 'Fan nomini yozing' : '', $('f-subjectOther'));
      bad(L, 't_education', T_EDU.indexOf(edu) >= 0 ? '' : "Ma'lumotingizni tanlang", firstBtn('xd-t_education'));
      bad(L, 't_studyPlace', edu !== "O'rta" && S.t_studyPlace.trim().length < 2 ? "O'qigan joyingiz va mutaxassisligingizni yozing" : '', $('f-t_studyPlace'));
      var gy = String(S.t_gradYear).trim(), gm = '';
      if (!gy) { if (edu !== 'Tugallanmagan oliy') gm = 'Tugatgan yilingizni yozing'; }
      else if (!/^\d{4}$/.test(gy) || +gy < 1960 || +gy > cy) gm = 'Yilni 4 xonali raqam bilan yozing: 1960–' + cy;
      bad(L, 't_gradYear', gm, $('f-t_gradYear'));
      bad(L, 't_experience', T_EXP.indexOf(S.t_experience) >= 0 ? '' : 'Tajribangizni tanlang', firstBtn('xd-t_experience'));
      bad(L, 't_methodTraining', S.t_methodTraining ? '' : 'Javobni tanlang', form.querySelector('input[name=t_methodTraining]'));
      bad(L, 't_ageGroups', S.t_ageGroups.length ? '' : 'Kamida bittasini tanlang', firstBtn('xd-t_ageGroups'));
      bad(L, 't_levels', S.t_levels.length ? '' : 'Kamida bitta darajani tanlang', firstBtn('xd-t_levels'));
      var g = S.t_groups, h = S.t_weeklyHours;
      bad(L, 't_groups', g === '' || !(g >= 0 && g <= 30) ? 'Guruhlar sonini yozing (0–30)' : '', $('f-t_groups'));
      bad(L, 't_weeklyHours', h === '' || !(h >= 1 && h <= 60) ? 'Haftalik soatni yozing (1–60)' : '', $('f-t_weeklyHours'));
      bad(L, 't_format', S.t_format ? '' : 'Dars formatini tanlang', form.querySelector('input[name=t_format]'));
      bad(L, 't_employment', S.t_employment ? '' : 'Bandlik turini tanlang', form.querySelector('input[name=t_employment]'));
      bad(L, 't_otherJob', S.t_otherJob ? '' : 'Javobni tanlang', form.querySelector('input[name=t_otherJob]'));
    } else if (S.roleType === 'Avtoinstruktor') {
      var co = S.i_teachCats.indexOf('Boshqa') >= 0;
      bad(L, 'i_teachCats', S.i_teachCats.length ? '' : 'Kamida bitta toifani tanlang', firstBtn('xd-i_teachCats'));
      bad(L, 'i_teachCatsOther', co && S.i_teachCatsOther.trim().length < 1 ? 'Toifani yozing' : '', $('f-i_teachCatsOther'));
      bad(L, 'i_licenseCats', S.i_licenseCats.length ? '' : 'Kamida bitta toifani tanlang', firstBtn('xd-i_licenseCats'));
      bad(L, 'i_driveExp', I_DRIVE.indexOf(S.i_driveExp) >= 0 ? '' : 'Stajingizni tanlang', firstBtn('xd-i_driveExp'));
      bad(L, 'i_instrExp', I_INSTR.indexOf(S.i_instrExp) >= 0 ? '' : 'Tajribangizni tanlang', firstBtn('xd-i_instrExp'));
      bad(L, 'i_teaches', S.i_teaches ? '' : 'Tanlang', form.querySelector('input[name=i_teaches]'));
      bad(L, 'i_langs', S.i_langs.length ? '' : 'Kamida bitta tilni tanlang', firstBtn('xd-i_langs'));
      bad(L, 'i_car', S.i_car ? '' : "O'quv mashinasini tanlang", form.querySelector('input[name=i_car]'));
    }
    return L[0] || null;
  }
  function v3() {
    var L = [];
    bad(L, 'consent', S.consent ? '' : 'Davom etish uchun rozilik bering', consent);
    return L[0] || null;
  }
  var VALID = { 1: v1, 2: v2, 3: v3 };

  /* ===== xulosa ===== */
  function eh(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function branchVal() { return S.branch === OTHER ? (S.branchOther.trim() || '—') : (S.branch || '—'); }
  function subjectsVal() { return S.t_subjects.map(function (x) { return x === 'Boshqa' ? oneLine(S.subjectOther) : x; }).filter(String).join(', '); }
  function teachCatsVal() { return S.i_teachCats.map(function (x) { return x === 'Boshqa' ? oneLine(S.i_teachCatsOther) : x; }).filter(String).join(', '); }
  function roleRows() {
    if (S.roleType === 'Ustoz') {
      return [['Fanlar', subjectsVal()], ["Ma'lumoti", S.t_education], ["O'qigan joyi", S.t_education === "O'rta" ? '' : S.t_studyPlace.trim()], ['Tugatgan yili', S.t_gradYear],
        ['Pedagogik tajriba', S.t_experience], ['Sertifikatlar', S.t_certs.trim()], ['Metodika treningi', S.t_methodTraining], ['Yosh toifalari', S.t_ageGroups.join(', ')],
        ['Darajalar', S.t_levels.join(', ')], ['Guruhlar soni', String(S.t_groups)], ['Haftalik soat', String(S.t_weeklyHours)], ['Dars formati', S.t_format],
        ['Bandlik turi', S.t_employment], ['Boshqa joyda dars beradi', S.t_otherJob]];
    }
    return [["O'qitadigan toifalar", teachCatsVal()], ['Guvohnoma toifalari', S.i_licenseCats.join(', ')], ['Haydovchilik staji', S.i_driveExp], ['Instruktorlik tajribasi', S.i_instrExp],
      ['Guvohnoma / sertifikat', S.i_cert.trim()], ["Nima o'qitadi", S.i_teaches], ["O'qitish tili", S.i_langs.join(', ')], ["O'quv mashinasi", S.i_car]];
  }
  function renderSummary() {
    function box(step, title, rows) {
      return '<section class="xd-sum__box"><div class="xd-sum__top"><h3>' + title + '</h3><button type="button" class="xd-sum__edit" data-goto="' + step + '">Tahrirlash</button></div><dl>' +
        rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + eh(r[1] || '—') + '</dd>'; }).join('') + '</dl></section>';
    }
    var ph = S.phone.replace(/\D/g, '');
    $('xd-sum').innerHTML = '<h3 class="xd-sum__h">Ma\'lumotlarni tekshiring</h3>' +
      box(1, "Asosiy ma'lumotlar", [['F.I.Sh', S.fullName.trim().replace(/\s+/g, ' ')], ['Telefon', ph ? '+998 ' + fmtPhone(ph) : ''], ['Kim', S.roleType], ['Kompaniya', ROLE_CO[S.roleType] || ''], ['Filial', branchVal()]]) +
      box(2, stepName(2), roleRows());
  }
  $('xd-sum').addEventListener('click', function (e) { var b = e.target.closest('[data-goto]'); if (b) go(+b.getAttribute('data-goto')); });

  /* ===== navigatsiya ===== */
  function stepName(n) { return n === 1 ? "Asosiy ma'lumotlar" : n === 2 ? (S.roleType === 'Avtoinstruktor' ? "Instruktor ma'lumotlari" : "Ustoz ma'lumotlari") : 'Tekshirish'; }
  var steps = Array.prototype.slice.call(form.querySelectorAll('.xd-step'));
  var alertBox = $('xd-alert'), back = $('xd-back'), next = $('xd-next'), nextT = $('xd-next-t');
  var sending = false;
  function go(n, quiet) {
    S.step = n; alertBox.hidden = true;
    steps.forEach(function (s) { s.hidden = +s.getAttribute('data-step') !== n; });
    paintRole();
    $('xd-bar').style.width = (n / STEPS * 100) + '%';
    $('xd-progress').setAttribute('aria-valuenow', String(n));
    back.hidden = n === 1;
    nextT.textContent = n === STEPS ? 'Yuborish' : 'Keyingi';
    if (n === STEPS) renderSummary();
    save();
    if (!quiet) { form.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); $('h-' + n).focus({ preventScroll: true }); }
  }
  function focusEl(el) {
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    try { el.focus({ preventScroll: true }); } catch (e) {}
  }
  back.addEventListener('click', function () { if (!sending && S.step > 1) go(S.step - 1); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    var bad1 = VALID[S.step]();
    if (bad1) { focusEl(bad1); return; }
    if (S.step < STEPS) { go(S.step + 1); return; }
    for (var i = 1; i < STEPS; i++) { var b = VALID[i](); if (b) { go(i, true); focusEl(b); return; } }
    submit();
  });

  /* ===== yuborish ===== */
  function showAlert(msg) {
    sending = false; next.disabled = false; next.classList.remove('is-loading');
    alertBox.textContent = msg; alertBox.hidden = false;
    alertBox.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }
  function payload() {
    var p = new URLSearchParams();
    p.set('form', 'ustoz');
    p.set('fullName', S.fullName.trim().replace(/\s+/g, ' '));
    p.set('phone', '+998 ' + fmtPhone(S.phone));
    p.set('roleType', S.roleType);
    p.set('company', ROLE_CO[S.roleType]);
    p.set('branch', S.branch);
    p.set('branchOther', S.branch === OTHER ? S.branchOther.trim() : '');
    if (S.roleType === 'Ustoz') {
      p.set('t_subjects', S.t_subjects.map(function (x) { return x === 'Boshqa' ? oneLine(S.subjectOther) : x; }).join(','));
      p.set('t_education', S.t_education);
      p.set('t_studyPlace', S.t_education === "O'rta" ? '' : S.t_studyPlace.trim());
      p.set('t_gradYear', String(S.t_gradYear).trim());
      p.set('t_experience', S.t_experience);
      p.set('t_certs', S.t_certs.trim());
      p.set('t_methodTraining', S.t_methodTraining);
      p.set('t_ageGroups', S.t_ageGroups.join(','));
      p.set('t_levels', S.t_levels.join(','));
      p.set('t_groups', String(S.t_groups));
      p.set('t_weeklyHours', String(S.t_weeklyHours));
      p.set('t_format', S.t_format);
      p.set('t_employment', S.t_employment);
      p.set('t_otherJob', S.t_otherJob);
    } else {
      p.set('i_teachCats', S.i_teachCats.map(function (x) { return x === 'Boshqa' ? oneLine(S.i_teachCatsOther) : x; }).join(','));
      p.set('i_licenseCats', S.i_licenseCats.join(','));
      p.set('i_driveExp', S.i_driveExp);
      p.set('i_instrExp', S.i_instrExp);
      p.set('i_cert', S.i_cert.trim());
      p.set('i_teaches', S.i_teaches);
      p.set('i_langs', S.i_langs.join(','));
      p.set('i_car', S.i_car);
    }
    p.set('website', form.elements.website.value || '');
    p.set('page', location.href);
    return p;
  }
  /* Yuborish tez ko'rinadi: so'rov fonda (keepalive) ketadi, javob kutilmaydi.
     Yo'qolmasligi uchun avval "outbox"ga (localStorage) yoziladi va yetkazilgach o'chiriladi;
     tarmoq xatosi bo'lsa keyinroq va sahifa keyingi ochilganda qayta yuboriladi.
     Serverda telefon bo'yicha takror tekshiriladi, shuning uchun qayta yuborish dublikat qilmaydi. */
  var OUTBOX = 'ustoz-outbox-v1';
  function obGet() { try { return JSON.parse(localStorage.getItem(OUTBOX) || '[]') || []; } catch (e) { return []; } }
  function obSet(a) { try { if (a.length) localStorage.setItem(OUTBOX, JSON.stringify(a)); else localStorage.removeItem(OUTBOX); } catch (e) {} }
  function obAdd(b) { var a = obGet(); if (a.indexOf(b) < 0) a.push(b); obSet(a); }
  function obDel(b) { obSet(obGet().filter(function (x) { return x !== b; })); }
  function sendNow(b) {
    return fetch(cfg.endpoint, { method: 'POST', mode: 'no-cors', keepalive: true, body: new URLSearchParams(b) });
  }
  function deliver(b, tries) {
    return sendNow(b).then(function () { obDel(b); }, function () {
      if (tries > 0) return new Promise(function (ok) { setTimeout(ok, 3000); }).then(function () { return deliver(b, tries - 1); });
      throw new Error('net');
    });
  }
  function flushOutbox() {
    if (!cfg.endpoint) return;
    obGet().forEach(function (b) { deliver(b, 1).catch(function () {}); });
  }
  function showDone() {
    sending = false; next.disabled = false; next.classList.remove('is-loading');
    done = true; clearDraft();
    form.hidden = true; $('xd-done').hidden = false;
    window.scrollTo(0, 0); $('h-done').focus({ preventScroll: true });
  }
  function submit() {
    if (!cfg.endpoint) { showAlert("Forma hali ulanmagan. HR bo'limiga xabar bering."); return; }
    if (navigator.onLine === false) { showAlert("Internet yo'q. Ulanib, «Yuborish» tugmasini qayta bosing. Ma'lumotlaringiz saqlangan."); return; }
    sending = true; next.disabled = true; next.classList.add('is-loading'); alertBox.hidden = true;
    var b = payload().toString(), shown = false;
    obAdd(b);
    // javobni kutmaymiz: qisqa animatsiyadan so'ng muvaffaqiyat ekrani
    var t = setTimeout(function () { shown = true; showDone(); }, 600);
    deliver(b, 2).then(function () {
      if (!shown) { clearTimeout(t); shown = true; showDone(); }
    }, function () {
      if (!shown) { clearTimeout(t); obDel(b); showAlert("Yuborib bo'lmadi. Internetni tekshirib, «Yuborish» tugmasini qayta bosing. Ma'lumotlaringiz saqlangan."); }
      // muvaffaqiyat allaqachon ko'rsatilgan bo'lsa — outbox'da qoladi, keyingi ochilishda qayta yuboriladi
    });
  }
  window.addEventListener('online', flushOutbox);
  flushOutbox();

  /* ===== qayta boshlash ===== */
  $('xd-again').addEventListener('click', function () {
    clearDraft(); done = false; S = blank(); if (KP) S.roleType = KP;
    form.reset(); clearErrs();
    TEXT.forEach(function (n) { $('f-' + n).value = ''; });
    phone.value = ''; bIn.value = ''; paintOther(); consent.checked = false;
    syncRadios(); syncRole(); paintBrand();
    $('xd-done').hidden = true; form.hidden = false;
    go(1);
  });

  syncRole();
  go(S.step, true);
})();
