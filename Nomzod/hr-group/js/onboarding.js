/* HR Group — Onboarding: yangi xodimlar adaptatsiyasi (reja, topshiriqlar, shablonlar, testlar). Faqat admin va hr.
   Ma'lumotlar omborda (HRG.data: obPlans, obTasks, obTemplates, obTplTasks, obTests, obFeedback); yozuvlar optimistik. */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h;
  var STAGES = ['Ishga kelishdan oldin', 'Birinchi kun', 'Birinchi hafta', 'Mustaqil ish', 'Sinov yakuni', 'Sinovdan keyin'];   // 5 — 60/90-kun uchrashuvlari: sinov tugamaguncha kechikish va progressga kirmaydi
  var MASUL = ['HR', 'Rahbar', 'Mentor', 'Xodim'];
  var YOP = [{ value: 'belgi', label: 'Belgi (xodim yoki mas\'ul belgilaydi)' }, { value: 'test', label: 'Test (xodim topshiradi)' }, { value: 'mentor', label: 'Mentor / rahbar tasdiqlaydi' }];
  var YOP_SHORT = { belgi: 'Belgi', test: 'Test', mentor: 'Tasdiq' };
  var MASUL_CLS = { HR: 'info', Rahbar: 'violet', Mentor: 'orange', Xodim: 'ok' };
  var PLAN_ST = ['Jarayonda', 'Yakunlandi', 'Uzaytirildi', 'Xayrlashildi'];
  var PLAN_CLS = { 'Jarayonda': 'info', 'Yakunlandi': 'ok', 'Uzaytirildi': 'warn', 'Xayrlashildi': 'bad' };
  var DECISIONS = [{ value: 'Jarayonda', label: 'Jarayonda (qaror hali yo\'q)' }, { value: 'Yakunlandi', label: 'Yakunlandi — sinovdan o\'tdi' }, { value: 'Uzaytirildi', label: 'Uzaytirildi — sinov muddati uzaytirildi' }, { value: 'Xayrlashildi', label: 'Xayrlashildi — hamkorlik tugatildi' }];
  var FB_LABEL = { mentor: 'Mentor fikri', baholash: 'Baholash', sorovnoma: "So'rovnoma", izoh: 'Izoh', qongiroq: "Qo'ng'iroq" };
  // Yakuniy nazorat: ichki kalit (kun30, kun 30) o'zgarmaydi, lekin 25–26-kunlarda o'tadi — ko'rinadigan nom shu yerdan
  function nazLabel(kun, nomi) { kun = +kun; nomi = nomi || ''; if (kun === 30 && (!nomi || /^30-kun nazorati$/i.test(nomi))) return 'Yakuniy nazorat (25–26-kun)'; return nomi || kun + '-kun nazorati'; }
  function kunTxt(kun) { return +kun === 30 ? '25–26-kun' : kun + '-kun'; }
  function dueTxt(k) { return k < 0 ? (-k) + ' kun oldin' : 'kun ' + k; }   // shablon vazifasi: -3 — boshlanishidan 3 kun oldin
  function inScope(t, p) { return t.bosqich < 5 || p.holat === 'Yakunlandi'; }   // 5-bosqich (60/90-kun) sinov tugamaguncha kechikish/progressga kirmaydi
  var DATA = ['obPlans', 'obTasks', 'obTemplates', 'obTplTasks', 'obTests', 'obFeedback', 'obKont', 'obKun', 'obNaz', 'obProg', 'obNat'];
  var BOSQICH = [{ key: 'jarayonda', label: 'Jarayonda', color: '#4F7FD9' }, { key: 'kun7', label: '7-kun nazorati', color: '#2AA1A8' }, { key: 'kun15', label: '15-kun nazorati', color: '#8E6BD1' },
    { key: 'kun30', label: nazLabel(30), color: '#E3A12F' }, { key: 'qabul', label: 'Qabul qilindi', color: '#1F9D55' }, { key: 'rad', label: 'Rad etildi', color: '#C0392B' }];
  var OB = { sub: 'kanban', q: '', holat: '', tpl: '', test: '', draft: null };
  var rootEl = null, tmpN = 0;

  function L(n) { return HRG.data.list(n); }
  function byId(list, id) { return L(list).filter(function (x) { return x.id === id; })[0]; }
  function isDone(t) { return t.holat === 'Bajarildi'; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function isTmp(o) { return o && String(o.id).indexOf('tmp-') === 0; }
  function coName(k) { return HRG.CO[k] ? HRG.CO[k].name : k; }
  function tasksOf(planId) {
    return L('obTasks').filter(function (t) { return t.reja_id === planId; }).sort(function (a, b) { return a.bosqich - b.bosqich || a.tartib - b.tartib; });
  }
  function stats(p) {
    var T = HRG.today(), ts = tasksOf(p.id), sc = ts.filter(function (t) { return inScope(t, p); }), done = sc.filter(isDone).length, stage = p.holat === 'Yakunlandi' ? 5 : 4, i;
    var over = sc.filter(function (t) { return !isDone(t) && t.muddat && t.muddat < T; });
    for (i = 0; i < sc.length; i++) if (!isDone(sc[i])) { stage = sc[i].bosqich; break; }
    var sinov = HRG.dayDiff(p.boshlanish, p.sinov_tugash);
    return { tasks: ts, total: sc.length, done: done, pct: sc.length ? Math.round(done / sc.length * 100) : 0, over: over.length, stage: stage, day: HRG.dayDiff(p.boshlanish, T), sinov: sinov, left: HRG.dayDiff(T, p.sinov_tugash) };
  }
  function planActive(p) { return p.holat === 'Jarayonda' || p.holat === 'Uzaytirildi'; }
  function xodimUrl(p) {
    var base = location.href.replace(/[?#].*$/, '').replace(/[^\/]*$/, '');
    return base + 'xodim/?t=' + encodeURIComponent(p.token);
  }
  function testName(id) { var t = byId('obTests', id); return t ? t.nomi : '—'; }
  function redraw() { if (rootEl && HRG.state.view === 'onboarding' && document.body.contains(rootEl)) draw(); }
  function errText(e) { return e && e.message ? e.message : 'Xatolik yuz berdi.'; }

  function tabsBar() {
    var tabs = [{ k: 'kanban', t: 'Kanban' }, { k: 'list', t: "Ro'yxat" }];
    if (HRG.perm('ob.baza')) tabs.push({ k: 'baza', t: 'Onboarding bazasi' });
    if (HRG.perm('ob.edit')) tabs.push({ k: 'templates', t: 'Shablonlar' }, { k: 'tests', t: 'Testlar' });
    var bar = h('div', { class: 'ob-tabs ob-tabs-page', role: 'tablist' });
    tabs.forEach(function (x) { bar.appendChild(h('button', { type: 'button', role: 'tab', class: 'ob-tab' + (OB.sub === x.k ? ' on' : ''), 'aria-selected': OB.sub === x.k ? 'true' : 'false', onclick: function () { OB.sub = x.k; draw(); } }, x.t)); });
    return bar;
  }
  // Boshqa fayllar (ob-kanban.js, ob-karta.js, ob-baza.js) uchun umumiy yordamchilar
  HRG.ob = { BOSQICH: BOSQICH, OB: OB, L: L, byId: byId, stats: stats, tasksOf: tasksOf, planActive: planActive, xodimUrl: xodimUrl, errText: errText, redraw: redraw, draw: function () { draw(); }, openPlan: function (id) { openPlan(id); },
    coName: coName, nazLabel: nazLabel, kunTxt: kunTxt, inScope: inScope, progressBlock: progressBlock, kpi: kpi, isTmp: isTmp, clone: clone, FB_LABEL: FB_LABEL, root: function () { return rootEl; } };

  /* ================= RO'YXAT ================= */
  function kpi(label, val, sub, cls) {
    return h('div', { class: 'kpi' + (cls ? ' ' + cls : '') }, h('div', { class: 'kpi-l', text: label }), h('div', { class: 'kpi-v', text: String(val) }), sub ? h('div', { class: 'kpi-s', text: sub }) : null);
  }
  function filteredPlans() {
    var q = HRG.norm(OB.q);
    return L('obPlans').filter(function (p) {
      if (!HRG.coOk(p.kompaniya)) return false;
      if (OB.holat && p.holat !== OB.holat) return false;
      return !q || HRG.norm([p.ism, p.lavozim, p.mentor, p.telefon].join(' ')).indexOf(q) >= 0;
    });
  }
  function newBtn() { var b = HRG.btn('Yangi onboarding', 'primary', function () { HRG.openOnboardingStart(null, { openAfter: true }); }); b.prepend(HRG.icon('plus', 16)); return b; }
  function drawList() {
    var edit = HRG.perm('ob.edit'), add = null;
    if (edit) { add = HRG.btn('Yangi onboarding', 'primary', function () { HRG.openOnboardingStart(null, { openAfter: true }); }); add.prepend(HRG.icon('plus', 16)); }
    rootEl.appendChild(HRG.pageHead('Onboarding', "Yangi xodimlarning moslashuv va sinov muddati. Xodim o'z havolasi orqali topshiriqlarni bajaradi.",
      edit ? [add] : null));
    rootEl.appendChild(tabsBar());

    var inCo = L('obPlans').filter(function (p) { return HRG.coOk(p.kompaniya); });
    var active = inCo.filter(function (p) { return p.holat === 'Jarayonda'; });
    var late = active.filter(function (p) { return stats(p).over > 0; });
    var ending = active.filter(function (p) { return stats(p).left <= 7; });
    var scores = [];
    inCo.forEach(function (p) { tasksOf(p.id).forEach(function (t) { if (t.yopilish === 'test' && t.ball != null) scores.push(t.ball); }); });
    var avg = scores.length ? Math.round(scores.reduce(function (a, b) { return a + b; }, 0) / scores.length) : null;
    rootEl.appendChild(h('div', { class: 'kpis' },
      kpi('Jarayonda', active.length, 'faol onboarding'),
      kpi('Kechikkan', late.length, 'muddati o\'tgan vazifasi bor', late.length ? 'bad' : ''),
      kpi('Sinov yakunida', ending.length, '7 kun ichida yoki o\'tib ketgan', ending.length ? 'warn' : ''),
      kpi("O'rtacha test bali", avg == null ? '—' : avg + '%', scores.length + ' ta natija')));

    var q = h('input', { type: 'search', placeholder: 'Qidirish: ism, lavozim, mentor…', value: OB.q, 'aria-label': 'Qidirish', oninput: HRG.debounce(function (e) { OB.q = e.target.value; drawTable(); }, 150) });
    var st = HRG.select([{ value: '', label: 'Barcha holatlar' }].concat(PLAN_ST), OB.holat, { 'aria-label': 'Holat', onchange: function (e) { OB.holat = e.target.value; drawTable(); } });
    rootEl.appendChild(h('div', { class: 'filters', style: { 'margin-top': '14px' } }, q, st, h('span', { class: 'muted', id: 'ob-count' })));
    rootEl.appendChild(h('div', { class: 'card flush', id: 'ob-table' }));
    drawTable();
  }
  function drawTable() {
    var box = document.getElementById('ob-table'); if (!box) return;
    var list = filteredPlans().map(function (p) { return { p: p, s: stats(p) }; });
    list.sort(function (a, b) {
      var aa = planActive(a.p) ? 0 : 1, bb = planActive(b.p) ? 0 : 1;
      return aa - bb || (b.s.over > 0) - (a.s.over > 0) || (a.p.boshlanish < b.p.boshlanish ? 1 : a.p.boshlanish > b.p.boshlanish ? -1 : 0);
    });
    HRG.clear(box);
    var cnt = document.getElementById('ob-count'); if (cnt) cnt.textContent = list.length + ' ta onboarding';
    if (!list.length) { box.appendChild(HRG.empty(L('obPlans').length ? 'Hech narsa topilmadi' : 'Hali onboarding boshlanmagan', L('obPlans').length ? "Filtrni o'zgartirib ko'ring." : "«Yangi onboarding» tugmasi yoki nomzodni kanbanda «Ishga qabul qilindi» ga o'tkazish orqali boshlang.")); return; }
    var tb = h('tbody');
    list.forEach(function (x) {
      var p = x.p, s = x.s, tr = h('tr', { class: 'clickable' + (s.over && p.holat === 'Jarayonda' ? ' row-bad' : ''), tabindex: '0', 'aria-label': p.ism });
      var open = function () { openPlan(p.id); };
      tr.addEventListener('click', open); tr.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') open(); });
      var dayTxt = s.day < 0 ? 'boshlanishiga ' + (-s.day) + ' kun' : 'kun ' + Math.min(s.day, s.sinov) + ' / ' + s.sinov;
      tr.appendChild(h('td', null, h('b', { text: p.ism }), p.telefon ? h('div', { class: 'muted ob-sub', text: p.telefon }) : null));
      tr.appendChild(h('td', null, h('div', { text: p.lavozim }), h('div', { class: 'ob-sub' }, HRG.coChips([p.kompaniya]))));
      tr.appendChild(h('td', { text: p.mentor || '—' }));
      tr.appendChild(h('td', { class: 'ob-prog-cell' }, progressBlock(s, p)));
      tr.appendChild(h('td', { class: 'nowrap', text: dayTxt }));
      tr.appendChild(h('td', null, HRG.badge(p.holat, PLAN_CLS[p.holat] || '')));
      tb.appendChild(tr);
    });
    var head = h('tr', null, ['Xodim', 'Lavozim · kompaniya', 'Mentor', 'Progress', 'Kun', 'Holat'].map(function (t) { return h('th', { text: t }); }));
    box.appendChild(h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, head), tb)));
  }
  function progressBlock(s, p) {
    var bad = s.over > 0 && planActive(p);
    return h('div', { class: 'ob-prog' + (bad ? ' bad' : '') },
      h('div', { class: 'ob-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': s.pct, 'aria-label': 'Progress' }, h('i', { style: { width: s.pct + '%' } })),
      h('div', { class: 'ob-prog-t' }, h('b', { text: s.pct + '%' }), h('span', { class: 'muted', text: ' · ' + STAGES[s.stage] })),
      bad ? h('div', { class: 'ob-late', text: s.over + ' vazifa kechikdi' }) : null);
  }

  /* ================= REJA TAFSILOTI ================= */
  function openPlan(id) {
    if (!byId('obPlans', id)) return;
    var dr = HRG.drawer({ title: '', subtitle: '' });
    dr.body.closest('.drawer').classList.add('wide');
    var fb = { turi: 'mentor', ball: 0, matn: '' }, dec = null, EDIT = HRG.perm('ob.edit');
    function plan() { return byId('obPlans', id); }
    function refreshAll() { paint(); redraw(); }

    var TABS = [{ k: 'umumiy', t: 'Umumiy' }, { k: 'progress', t: 'Progress' }, { k: 'nazorat', t: 'Nazorat' }, { k: 'izohlar', t: 'Izohlar' }, { k: 'qongiroq', t: "Qo'ng'iroqlar" }, { k: 'topshiriq', t: 'Tashkiliy topshiriqlar' }, { k: 'kirish', t: 'Kirish' }];
    var tab = (OB.planTab && OB.planTab.id === id) ? OB.planTab.k : 'umumiy', NOTE = HRG.perm('ob.edit') || HRG.perm('ob.izoh');
    function ctx() { return { id: id, plan: plan, dr: dr, repaint: paint, EDIT: EDIT, NOTE: NOTE, copyText: copyText }; }
    function paint() {
      var p = plan(); if (!p) { dr.close(); return; }
      if (!dec) dec = { holat: p.holat, izoh: p.qaror_izoh || '' };
      var s = stats(p), top = dr.body.scrollTop;
      HRG.clear(dr.body);
      dr.setTitle(p.ism, p.lavozim + ' · ' + (HRG.CO[p.kompaniya] ? HRG.CO[p.kompaniya].full : p.kompaniya));
      var b = dr.body, bs = BOSQICH.filter(function (x) { return x.key === p.bosqich; })[0];
      b.appendChild(h('div', { class: 'ob-head' },
        h('div', { class: 'ob-head-top' }, HRG.badge(bs ? bs.label : p.bosqich, 'info'), HRG.badge(p.holat, PLAN_CLS[p.holat] || ''), p.texnik_ochiq ? HRG.badge('Texnik bo\'lim ochiq', 'violet') : null),
        HRG.ob.dayProgress ? HRG.ob.dayProgress(p) : progressBlock(s, p)));
      var bar = h('div', { class: 'ob-tabs', role: 'tablist' });
      TABS.forEach(function (x) {
        bar.appendChild(h('button', { type: 'button', role: 'tab', class: 'ob-tab' + (tab === x.k ? ' on' : ''), 'aria-selected': tab === x.k ? 'true' : 'false', onclick: function () { tab = x.k; OB.planTab = { id: id, k: tab }; paint(); } }, x.t));
      });
      b.appendChild(bar);
      var pane = h('div', { class: 'ob-pane' }); b.appendChild(pane);
      if (tab === 'umumiy') paneGeneral(pane, p, s);
      else if (tab === 'progress') HRG.ob.paneProgress(pane, ctx());
      else if (tab === 'nazorat') HRG.ob.paneNazorat(pane, ctx());
      else if (tab === 'izohlar') { pane.appendChild(HRG.ob.noteBox(ctx())); pane.appendChild(feedbackBox(p)); }
      else if (tab === 'qongiroq') HRG.ob.paneCalls(pane, ctx());
      else if (tab === 'topshiriq') paneTasks(pane, p, s);
      else if (tab === 'kirish') { pane.appendChild(linkBox(p)); HRG.ob.paneAccess(pane, ctx()); }
      dr.body.scrollTop = top;
    }
    function paneGeneral(pane, p, s) {
      var tpl = byId('obTemplates', p.shablon_id), cal = HRG.dayDiff(p.boshlanish, HRG.today());
      pane.appendChild(h('dl', { class: 'dl ob-dl' },
        h('dt', { text: 'Mentor' }), h('dd', { text: p.mentor || '—' }),
        h('dt', { text: 'Telefon' }), h('dd', null, p.telefon && HRG.telHref(p.telefon) ? h('a', { href: HRG.telHref(p.telefon), text: p.telefon }) : (p.telefon || '—')),
        h('dt', { text: "Bo'lim · filial" }), h('dd', { text: (p.bolim || '—') + ' · ' + (p.filial || '—') }),
        h('dt', { text: 'Boshlanish' }), h('dd', { text: HRG.fmtDate(p.boshlanish) }),
        h('dt', { text: 'Sinov tugashi' }), h('dd', { text: HRG.fmtDate(p.sinov_tugash) + (s.left != null ? (s.left >= 0 ? ' (' + s.left + ' kun qoldi)' : ' (' + (-s.left) + " kun o'tdi)") : '') }),
        h('dt', { text: 'Kun' }), h('dd', { text: cal < 0 ? 'boshlanishiga ' + (-cal) + ' kun' : (cal + 1) + '-kun' }),
        h('dt', { text: 'Shablon' }), h('dd', { text: tpl ? tpl.nomi : '—' }),
        h('dt', { text: 'Oxirgi kirish' }), h('dd', { text: p.oxirgi_kirish ? HRG.fmtDate(p.oxirgi_kirish) + ' ' + String(p.oxirgi_kirish).slice(11, 16) : 'Hali kirmagan' })));
      pane.appendChild(decisionBox(p));
    }
    function paneTasks(pane, p, s) {
      var pills = h('div', { class: 'ob-pills', role: 'list' });
      STAGES.forEach(function (name, i) {
        var ts = s.tasks.filter(function (t) { return t.bosqich === i; }), all = ts.length && ts.every(isDone);
        pills.appendChild(h('span', { role: 'listitem', class: 'ob-pill' + (all ? ' done' : '') + (!all && s.stage === i ? ' cur' : ''), title: ts.length ? ts.filter(isDone).length + ' / ' + ts.length : "Vazifa yo'q" }, h('i', { text: all ? '✓' : String(i + 1) }), name));
      });
      pane.appendChild(h('p', { class: 'muted', text: "Ishga qabul bilan bog'liq tashkiliy topshiriqlar (HR, rahbar, mentor). Kunlik o'quv rejasi «Progress» bo'limida." }));
      pane.appendChild(pills);
      STAGES.forEach(function (name, i) {
        var ts = s.tasks.filter(function (t) { return t.bosqich === i; }); if (!ts.length) return;
        pane.appendChild(h('h4', { class: 'sec-sm' }, name + ' ', h('span', { class: 'pill', text: ts.filter(isDone).length + '/' + ts.length }), i === 5 && !inScope(ts[0], p) ? h('span', { class: 'muted', text: " · qabuldan keyin bajariladi, hozircha kechikish va progressga kirmaydi" }) : null));
        pane.appendChild(h('div', { class: 'ob-tasks' }, ts.map(taskRow)));
      });
      if (!s.tasks.length) pane.appendChild(HRG.empty("Topshiriqlar yo'q"));
    }

    function linkBox(p) {
      var off = p.holat === 'Xayrlashildi', url = xodimUrl(p);
      var inp = h('input', { type: 'text', readonly: true, value: url, 'aria-label': 'Xodim havolasi', onclick: function (e) { e.target.select(); } });
      if (off) inp.disabled = true;
      var copy = HRG.btn('Nusxalash', 'sm', function () { copyText(url); }); copy.disabled = off;
      var open = h('a', { class: 'btn ghost sm' + (off ? ' disabled' : ''), href: off ? null : url, target: '_blank', rel: 'noopener noreferrer', text: 'Ochish' });
      var regen = HRG.btn('Havolani yangilash', 'ghost sm', function () {
        HRG.confirm('Havolani yangilash', "Eski havola ishlamay qoladi. Xodimga yangi havolani yuborishingiz kerak bo'ladi.", 'Yangilash').then(function (ok) {
          if (!ok) return;
          regen.disabled = true;
          HRG.mutate('obRegenerateToken', { id: p.id }).then(function (n) { HRG.data.upsert('obPlans', n); paint(); HRG.toast('Yangi havola yaratildi'); }, function (e) { regen.disabled = false; HRG.toast(errText(e), 'err'); });
        });
      });
      return h('div', { class: 'box-hr ob-link' }, h('h4', { text: 'Xodim havolasi' }),
        h('p', { class: 'muted', text: off ? 'Hamkorlik tugatilgan: havola faol emas.' : "Bu havolani xodimga yuboring. Kirish (login) shart emas, shuning uchun havolani boshqalarga bermang." }),
        h('div', { class: 'ob-link-row' }, inp, copy, open), EDIT ? h('div', { class: 'row-gap', style: { 'margin-top': '8px' } }, regen) : null);
    }
    function copyText(text) {
      function fallback() { var t = h('textarea', { style: { position: 'fixed', opacity: '0' } }); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); HRG.toast('Havola nusxalandi'); } catch (e) { HRG.toast("Nusxalab bo'lmadi. Havolani qo'lda belgilab oling.", 'warn'); } t.remove(); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { HRG.toast('Havola nusxalandi'); }, fallback); else fallback();
    }

    function taskRow(t) {
      var T = HRG.today(), done = isDone(t), over = !done && t.muddat && t.muddat < T && inScope(t, plan());
      var cb = h('input', { type: 'checkbox', checked: done ? true : null, 'aria-label': 'Bajarildi: ' + t.nomi, title: t.yopilish === 'test' && !done ? 'Test xodim tomonidan topshiriladi. Qo\'lda belgilash mumkin.' : null, disabled: EDIT ? null : true, onchange: function (e) { toggleTask(t.id, e.target.checked); } });
      var meta = h('div', { class: 'ob-meta' },
        HRG.badge(t.masul, MASUL_CLS[t.masul] || ''), HRG.badge(YOP_SHORT[t.yopilish] || t.yopilish, ''),
        t.muddat ? h('span', { class: 'due' + (over ? ' bad' : ''), text: 'Muddat: ' + HRG.fmtDate(t.muddat).slice(0, 5) + (over ? ' · kechikkan' : '') }) : null,
        t.yopilish === 'test' ? h('span', { class: 'badge ' + (t.ball != null ? (done ? 'ok' : 'warn') : ''), text: t.ball != null ? 'Test: ' + t.ball + '% · ' + t.urinish + ' urinish' : 'Test topshirilmagan' }) : null,
        HRG.safeUrl(t.material_url) ? h('a', { href: HRG.safeUrl(t.material_url), target: '_blank', rel: 'noopener noreferrer', text: 'Material ↗' }) : null,
        done && t.bajarildi_sana ? h('span', { class: 'muted', text: 'Bajarildi ' + HRG.fmtDate(t.bajarildi_sana).slice(0, 5) + (t.kim ? ' · ' + (t.kim === 'xodim' ? 'xodim' : HRG.userName(t.kim)) : '') }) : null);
      return h('label', { class: 'ob-task' + (done ? ' done' : '') + (over ? ' over' : '') }, cb, h('div', { class: 'ob-task-b' }, h('b', { text: t.nomi }), t.tavsif ? h('p', { class: 'muted', text: t.tavsif }) : null, meta));
    }
    function toggleTask(taskId, on) {
      var cur = byId('obTasks', taskId); if (!cur) return;
      var prev = { holat: cur.holat, bajarildi_sana: cur.bajarildi_sana, kim: cur.kim };
      cur.holat = on ? 'Bajarildi' : 'Kutilmoqda'; cur.bajarildi_sana = on ? HRG.today() : ''; cur.kim = on ? HRG.user().login : '';
      HRG.data.touch(); refreshAll();
      HRG.mutate('obUpdateTask', { id: taskId, holat: cur.holat }).then(function (n) { HRG.data.settle('obTasks', [n]); refreshAll(); },
        function (e) { var c2 = byId('obTasks', taskId) || cur; Object.assign(c2, prev); HRG.data.touch(); refreshAll(); HRG.toast(errText(e), 'err'); });
    }

    function feedbackBox(p) {
      var list = L('obFeedback').filter(function (f) { return f.reja_id === p.id; }).sort(function (a, b) { return a.sana < b.sana ? 1 : a.sana > b.sana ? -1 : 0; });
      var items = h('div', { class: 'ob-fb-list' }, list.length ? list.map(function (f) {
        return h('div', { class: 'ob-fb' + (isTmp(f) ? ' pending' : '') }, h('div', { class: 'ob-fb-h' }, HRG.badge(FB_LABEL[f.turi] || f.turi, f.turi === 'sorovnoma' ? 'violet' : 'info'), h('b', { text: f.muallif }), h('span', { class: 'muted', text: HRG.fmtDate(f.sana) }), HRG.stars(f.ball)), f.matn ? h('p', f.turi === 'sorovnoma' ? { text: f.matn, style: { 'white-space': 'pre-line' } } : { text: f.matn }) : null);
      }) : h('p', { class: 'muted', text: "Hali fikr yo'q." }));
      var turi = HRG.select([{ value: 'mentor', label: 'Mentor fikri' }, { value: 'baholash', label: 'Baholash (rahbar / HR)' }], fb.turi, { 'aria-label': 'Fikr turi', onchange: function (e) { fb.turi = e.target.value; } });
      var stars = h('div'), paintStars = function () { HRG.clear(stars); stars.appendChild(HRG.stars(fb.ball, function (n) { fb.ball = n; paintStars(); })); }; paintStars();
      var ta = h('textarea', { rows: 3, maxlength: 2000, placeholder: 'Fikr yoki baho izohi…', oninput: function (e) { fb.matn = e.target.value; } }); ta.value = fb.matn;
      var err = h('div', { class: 'form-err', role: 'alert' });
      var add = HRG.btn("Fikr qo'shish", 'sm', function () {
        err.textContent = '';
        if (!fb.ball) { err.textContent = 'Bahoni (1–5 yulduz) tanlang.'; return; }
        if (!fb.matn.trim()) { err.textContent = 'Fikr matnini yozing.'; ta.focus(); return; }
        var f = { id: 'tmp-' + (++tmpN), reja_id: p.id, turi: fb.turi, muallif: HRG.user().ism, sana: HRG.today(), ball: fb.ball, matn: fb.matn.trim() }, sent = { reja_id: p.id, turi: fb.turi, ball: fb.ball, matn: f.matn };
        var keep = { turi: fb.turi, ball: fb.ball, matn: fb.matn };
        HRG.data.upsert('obFeedback', f); fb = { turi: fb.turi, ball: 0, matn: '' }; paint();
        HRG.mutate('obAddFeedback', sent).then(function (n) { HRG.data.remove('obFeedback', f.id); HRG.data.upsert('obFeedback', n); paint(); HRG.toast("Fikr qo'shildi"); },
          function (e) { HRG.data.remove('obFeedback', f.id); fb = keep; paint(); HRG.toast(errText(e), 'err'); });
      });
      return h('div', { class: 'hist-box' }, h('h4', { text: 'Fikrlar va baholar' }), items,
        !EDIT ? null : h('div', { class: 'ob-fb-form' }, h('div', { class: 'form-grid' }, HRG.field('Turi', turi), HRG.field('Baho', stars), HRG.field('Matn', ta, { wide: true })), err, h('div', { class: 'row-end' }, add)));
    }

    function decisionBox(p) {
      if (!EDIT) return h('div', { class: 'box-hr', style: { 'margin-top': '18px' } }, h('h4', { text: 'Sinov yakuni qarori' }), h('p', null, HRG.badge(p.holat, PLAN_CLS[p.holat] || '')), p.qaror_izoh ? h('p', { class: 'muted', text: p.qaror_izoh }) : null);
      var sel = HRG.select(DECISIONS, dec.holat, { 'aria-label': 'Qaror', onchange: function (e) { dec.holat = e.target.value; } });
      var ta = h('textarea', { rows: 3, maxlength: 2000, placeholder: 'Qaror izohi (ixtiyoriy)', oninput: function (e) { dec.izoh = e.target.value; } }); ta.value = dec.izoh;
      var save = HRG.btn('Qarorni saqlash', 'primary', function () {
        var holat = dec.holat, izoh = dec.izoh;
        function go() {
          var cur = plan(), prev = { holat: cur.holat, qaror_izoh: cur.qaror_izoh };
          cur.holat = holat; cur.qaror_izoh = izoh; HRG.data.touch(); dec = null; refreshAll();
          HRG.mutate('obSetPlanStatus', { id: p.id, holat: holat, qaror_izoh: izoh }).then(function (n) { HRG.data.settle('obPlans', [n]); HRG.toast('Qaror saqlandi'); refreshAll(); },
            function (e) { var c2 = plan() || cur; Object.assign(c2, prev); HRG.data.touch(); dec = null; refreshAll(); HRG.toast(errText(e), 'err'); });
        }
        if (holat === 'Xayrlashildi' && p.holat !== 'Xayrlashildi') HRG.confirm('Hamkorlikni tugatish', "Xodimning havolasi o'chiriladi (ishlamay qoladi). Davom etasizmi?", 'Tasdiqlash', true).then(function (ok) { if (ok) go(); });
        else go();
      });
      return h('div', { class: 'box-hr', style: { 'margin-top': '18px' } }, h('h4', { text: 'Sinov yakuni qarori' }),
        h('div', { class: 'form-grid' }, HRG.field('Qaror', sel, { wide: true }), HRG.field('Izoh', ta, { wide: true })), h('div', { class: 'row-end' }, save));
    }

    if (HRG.perm('ob.delete')) dr.foot.appendChild(HRG.btn("O'chirish", 'danger ghost', function () {
      var p = plan(); if (!p) return;
      HRG.confirm("Onboardingni o'chirish", '«' + p.ism + '» onboarding rejasi, topshiriqlari va fikrlari butunlay o\'chiriladi. Qaytarib bo\'lmaydi.', "O'chirish", true).then(function (ok) {
        if (!ok) return;
        var snap = HRG.data.snapshot(['obPlans', 'obTasks', 'obFeedback']);
        HRG.data.set('obTasks', L('obTasks').filter(function (t) { return t.reja_id !== id; })); HRG.data.set('obFeedback', L('obFeedback').filter(function (f) { return f.reja_id !== id; })); HRG.data.remove('obPlans', id);
        dr.close(); redraw();
        HRG.mutate('obDeletePlan', { id: id }).then(function () { HRG.toast("O'chirildi"); }, function (e) { HRG.data.restore(snap); redraw(); HRG.toast(errText(e), 'err'); });
      });
    }));
    if (HRG.perm('pdf') && HRG.ob.pdfBtn) dr.foot.appendChild(HRG.ob.pdfBtn(ctx()));
    dr.foot.appendChild(HRG.btn('Yopish', 'ghost', function () { dr.close(); }));
    paint();
  }

  /* ================= YANGI ONBOARDING (qo'lda va kanbandan) ================= */
  // Kirish ma'lumotlari: parol FAQAT bir marta ko'rsatiladi (bazada faqat hash saqlanadi)
  function accessText(plan, parol) {
    return "Onboarding platformasi\nHavola: " + xodimBase() + "\nTelefon: " + plan.telefon + "\nParol: " + parol;
  }
  function xodimBase() { return location.href.replace(/[?#].*$/, '').replace(/[^\/]*$/, '') + 'xodim/'; }
  function showAccess(plan, parol, done) {
    var txt = accessText(plan, parol), fin = false;
    function end() { if (!fin) { fin = true; if (done) done(); } }
    HRG.modal({ title: 'Xodim uchun kirish ma\'lumotlari', body: h('div', null,
      h('p', { text: 'Bu parol faqat hozir ko\'rsatiladi. Uni xodimga yuboring (keyin yangisini yaratish mumkin).' }),
      h('dl', { class: 'dl ob-dl' }, h('dt', { text: 'Havola' }), h('dd', { text: xodimBase() }), h('dt', { text: 'Telefon' }), h('dd', { text: plan.telefon }), h('dt', { text: 'Parol' }), h('dd', null, h('b', { class: 'ob-pass', text: parol }))),
      h('pre', { class: 'ob-share', text: txt })), actions: [
      { label: 'Nusxalash', kind: '', onClick: function () { HRG.ob.copy(txt, 'Kirish ma\'lumotlari nusxalandi'); } },
      { label: 'Tayyor', kind: 'primary', onClick: function (c) { c(); end(); } }] });
  }
  HRG.ob.copy = function (text, msg) {
    function fb() { var t = h('textarea', { style: { position: 'fixed', opacity: '0' } }); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); HRG.toast(msg || 'Nusxalandi'); } catch (e) { HRG.toast("Nusxalab bo'lmadi", 'err'); } t.remove(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { HRG.toast(msg || 'Nusxalandi'); }, fb); else fb();
  };
  HRG.ob.showAccess = showAccess;
  // preset: {ism, telefon, kompaniya, lavozim, nomzod_id, boshlanish}; o: {title, cancelLabel, confirmLabel, openAfter}
  HRG.openOnboardingStart = function (preset, o) {
    preset = preset || {}; o = o || {};
    var boot = HRG.state.boot, co0 = preset.kompaniya || (HRG.state.company !== 'all' ? HRG.state.company : '');
    var ism = h('input', { type: 'text', maxlength: 120, value: preset.ism || '', autocomplete: 'off' });
    var tel = h('input', { type: 'tel', maxlength: 40, value: preset.telefon || '', placeholder: '+998 90 123 45 67' });
    var co = HRG.select([{ value: '', label: 'Tanlang…' }, { value: 'savod', label: HRG.CO.savod.full }, { value: 'avto', label: HRG.CO.avto.full }], co0);
    var tpl = h('select'), mentor = h('input', { type: 'text', maxlength: 80, list: 'ob-mentors', placeholder: 'Mentor ismi' });
    var dl = h('datalist', { id: 'ob-mentors' }, (boot.users || []).map(function (u) { return h('option', { value: u.ism }); }));
    var start = h('input', { type: 'date', value: preset.boshlanish || HRG.today() });
    var bolim = h('input', { type: 'text', maxlength: 120, value: preset.bolim || '', list: 'ob-bolims', placeholder: "Masalan: Sotuv bo'limi" });
    var filial = h('input', { type: 'text', maxlength: 120, value: preset.filial || '', list: 'ob-fils', placeholder: 'Masalan: Chilonzor filiali' });
    var dlB = h('datalist', { id: 'ob-bolims' }), dlF = h('datalist', { id: 'ob-fils' });
    function fillLists() {
      HRG.clear(dlB); HRG.clear(dlF);
      var seen = {};
      L('orgBol').forEach(function (b) { if (b.nomi && !seen[b.nomi]) { seen[b.nomi] = 1; dlB.appendChild(h('option', { value: b.nomi })); } });
      try { HRG.filial.active(co.value).forEach(function (f) { dlF.appendChild(h('option', { value: f.nomi })); }); } catch (x) { }
    }
    co.addEventListener('change', fillLists); fillLists();
    var err = h('div', { class: 'form-err', role: 'alert' });
    function fillTpl() {
      HRG.clear(tpl);
      var list = L('obTemplates').filter(function (t) { return t.faol && t.kompaniya === co.value; });
      tpl.appendChild(h('option', { value: '', text: co.value ? (list.length ? 'Shablonni tanlang…' : 'Bu kompaniya uchun faol shablon yo\'q') : 'Avval kompaniyani tanlang' }));
      var lav = HRG.norm(preset.lavozim || ''), pick = null;
      list.forEach(function (t) { if (lav && (HRG.norm(t.lavozim) === lav || lav.indexOf(HRG.norm(t.lavozim)) >= 0 || HRG.norm(t.lavozim).indexOf(lav) >= 0)) pick = pick || t; });
      list.forEach(function (t) { var op = h('option', { value: t.id, text: t.nomi + ' (' + t.sinov_kun + ' kun)' }); if (pick && pick.id === t.id) op.selected = true; tpl.appendChild(op); });
    }
    co.addEventListener('change', fillTpl); fillTpl();
    var body = h('div', null, h('div', { class: 'form-grid' },
      HRG.field('Xodim ismi', ism, { req: true, wide: true }), HRG.field('Telefon (xodim shu raqam bilan kiradi)', tel, { req: true }), HRG.field('Kompaniya', co, { req: true }),
      HRG.field('Shablon', tpl, { req: true, wide: true }), HRG.field("Bo'lim", bolim, { req: true }), HRG.field('Filial', filial, { req: true }), HRG.field('Mentor', mentor), HRG.field('Boshlanish sanasi', start, { req: true }), dl, dlB, dlF), err);
    HRG.modal({ title: o.title || 'Yangi onboarding', body: body, actions: [
      { label: o.cancelLabel || 'Bekor qilish', kind: 'ghost', onClick: function (c) { c(); } },
      { label: o.confirmLabel || 'Boshlash', kind: 'primary', onClick: function (c, btn) {
        err.textContent = '';
        if (ism.value.trim().length < 2) { err.textContent = 'Xodim ismini kiriting.'; ism.focus(); return; }
        if (String(tel.value).replace(/\D/g, '').length < 9) { err.textContent = 'Telefon raqamini kiriting (kamida 9 raqam): xodim shu raqam bilan kiradi.'; tel.focus(); return; }
        if (!co.value) { err.textContent = 'Kompaniyani tanlang.'; return; }
        if (!tpl.value) { err.textContent = 'Shablonni tanlang.'; return; }
        if (!bolim.value.trim()) { err.textContent = "Bo'limni kiriting."; bolim.focus(); return; }
        if (!filial.value.trim()) { err.textContent = 'Filialni kiriting.'; filial.focus(); return; }
        if (!start.value) { err.textContent = 'Boshlanish sanasini kiriting.'; return; }
        btn.disabled = true; btn.textContent = 'Yaratilmoqda…';
        HRG.mutate('obCreatePlan', { nomzod_id: preset.nomzod_id || '', ism: ism.value, telefon: tel.value, kompaniya: co.value, shablon_id: tpl.value, bolim: bolim.value, filial: filial.value, mentor: mentor.value, boshlanish: start.value }).then(function (r) {
          HRG.data.upsert('obPlans', r.plan); r.tasks.forEach(function (t) { HRG.data.upsert('obTasks', t); });
          c(); HRG.toast('Onboarding boshlandi: ' + r.plan.ism); redraw();
          showAccess(r.plan, r.parol, function () { if (o.openAfter) openPlan(r.plan.id); });
        }, function (e) { btn.disabled = false; btn.textContent = o.confirmLabel || 'Boshlash'; err.textContent = errText(e); });
      } }] });
  };
  // Kanban: nomzod «Ishga qabul qilindi» ga o'tkazilgandan keyin (js/kanban.js chaqiradi)
  HRG.afterQabul = function (c) {
    if (!HRG.perm('ob.edit') || !c || !L('obTemplates').length) return;
    if (L('obPlans').some(function (p) { return p.nomzod_id === c.id && p.holat === 'Jarayonda'; })) return;
    var vac = c.vakansiya_id ? L('vacancies').filter(function (v) { return v.id === c.vakansiya_id; })[0] : null;
    HRG.openOnboardingStart({ nomzod_id: c.id, ism: c.fio, telefon: c.telefon, kompaniya: (vac && vac.company) || c.kompaniya, lavozim: c.lavozim, boshlanish: c.ishga_chiqish_sana || HRG.today() },
      { title: 'Onboarding boshlansinmi?', cancelLabel: 'Keyinroq', confirmLabel: 'Onboardingni boshlash' });
  };

  /* ================= SHABLONLAR ================= */
  function tplTasksOf(id) { return L('obTplTasks').filter(function (t) { return t.shablon_id === id; }).sort(function (a, b) { return a.bosqich - b.bosqich || a.tartib - b.tartib; }); }
  function drawTemplates() {
    var add = HRG.btn('Yangi shablon', 'primary', function () { OB.tpl = 'new'; draw(); }); add.prepend(HRG.icon('plus', 16));
    rootEl.appendChild(HRG.pageHead('Onboarding shablonlari', "Lavozim bo'yicha vazifalar ro'yxati. Shablon o'zgarishi yangi onboardinglarga ta'sir qiladi, boshlangan rejalarga emas.", [add]));
    rootEl.appendChild(tabsBar());
    var tpls = L('obTemplates').filter(function (t) { return HRG.coOk(t.kompaniya) || t.id === OB.tpl; });
    if (OB.tpl && OB.tpl !== 'new' && !byId('obTemplates', OB.tpl)) OB.tpl = '';
    if (!OB.tpl && tpls.length) OB.tpl = tpls[0].id;
    var side = h('div', { class: 'card ob-side' });
    ['savod', 'avto'].forEach(function (k) {
      var list = tpls.filter(function (t) { return t.kompaniya === k; }); if (!list.length) return;
      side.appendChild(h('div', { class: 'ob-side-g' }, HRG.coDot(k), ' ' + HRG.CO[k].full));
      list.forEach(function (t) {
        side.appendChild(h('button', { type: 'button', class: 'ob-item' + (OB.tpl === t.id ? ' on' : ''), onclick: function () { OB.tpl = t.id; draw(); } },
          h('b', { text: t.lavozim }), h('span', { class: 'muted', text: t.sinov_kun + ' kun · ' + tplTasksOf(t.id).length + ' vazifa' }), t.faol ? null : HRG.badge('Faol emas', 'warn')));
      });
    });
    if (!tpls.length) side.appendChild(HRG.empty("Shablon yo'q", "«Yangi shablon» tugmasini bosing."));
    var main = h('div', { class: 'ob-main' });
    rootEl.appendChild(h('div', { class: 'ob-split' }, side, main));
    drawTplEditor(main);
  }
  function drawTplEditor(box) {
    var isNew = OB.tpl === 'new', t = isNew ? { nomi: '', lavozim: '', kompaniya: HRG.state.company !== 'all' ? HRG.state.company : 'avto', sinov_kun: 30, faol: true } : byId('obTemplates', OB.tpl);
    if (!t) { box.appendChild(HRG.empty('Shablonni tanlang')); return; }
    var nomi = h('input', { type: 'text', maxlength: 120, value: t.nomi, placeholder: 'Masalan: Avto Akbar — Sotuv menejeri' });
    var lav = h('input', { type: 'text', maxlength: 120, value: t.lavozim, placeholder: 'Masalan: Sotuv menejeri' });
    var co = HRG.select([{ value: 'savod', label: HRG.CO.savod.full }, { value: 'avto', label: HRG.CO.avto.full }], t.kompaniya);
    var kun = h('input', { type: 'number', min: 1, max: 365, value: t.sinov_kun });
    var faol = h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: t.faol ? true : null }), ' Faol (yangi onboarding uchun tanlanadi)');
    var err = h('div', { class: 'form-err', role: 'alert' });
    var save = HRG.btn('Saqlash', 'primary', function () {
      err.textContent = '';
      var o = { nomi: nomi.value, lavozim: lav.value, kompaniya: co.value, sinov_kun: +kun.value, faol: HRG.$('input', faol).checked };
      if (o.nomi.trim().length < 2) { err.textContent = 'Shablon nomini kiriting.'; nomi.focus(); return; }
      if (!o.lavozim.trim()) { err.textContent = 'Lavozimni kiriting.'; lav.focus(); return; }
      if (!(o.sinov_kun >= 1 && o.sinov_kun <= 365)) { err.textContent = "Sinov muddati 1 dan 365 kungacha bo'lishi kerak."; kun.focus(); return; }
      if (isNew) {
        save.disabled = true;
        HRG.mutate('obSaveTemplate', o).then(function (n) { HRG.data.upsert('obTemplates', n); OB.tpl = n.id; HRG.toast("Shablon yaratildi. Endi vazifalarni qo'shing."); draw(); },
          function (e) { save.disabled = false; err.textContent = errText(e); });
        return;
      }
      var cur = byId('obTemplates', t.id), prev = clone(cur);
      Object.assign(cur, o, { nomi: o.nomi.trim(), lavozim: o.lavozim.trim() }); HRG.data.touch(); draw();
      HRG.mutate('obSaveTemplate', Object.assign({ id: t.id }, o)).then(function (n) { HRG.data.settle('obTemplates', [n]); HRG.toast('Saqlandi'); draw(); },
        function (e) { Object.assign(byId('obTemplates', t.id) || cur, prev); HRG.data.touch(); draw(); HRG.toast(errText(e), 'err'); });
    });
    var actions = h('div', { class: 'row-gap' }, save);
    if (!isNew) actions.appendChild(HRG.btn("O'chirish", 'danger ghost', function () {
      HRG.confirm("Shablonni o'chirish", '«' + t.nomi + '» va uning vazifalari o\'chiriladi. Agar shu shablon bo\'yicha onboarding rejalari bo\'lsa, o\'chirib bo\'lmaydi (faolsizlantiring).', "O'chirish", true).then(function (ok) {
        if (!ok) return;
        HRG.mutate('obDeleteTemplate', { id: t.id }).then(function () {
          HRG.data.set('obTplTasks', L('obTplTasks').filter(function (x) { return x.shablon_id !== t.id; })); HRG.data.remove('obTemplates', t.id); OB.tpl = ''; HRG.toast("Shablon o'chirildi"); draw();
        }, function (e) { HRG.toast(errText(e), 'err'); });
      });
    }));
    box.appendChild(h('div', { class: 'card' }, h('h3', { class: 'ob-h3', text: isNew ? 'Yangi shablon' : 'Shablon' }),
      h('div', { class: 'form-grid' }, HRG.field('Nomi', nomi, { req: true, wide: true }), HRG.field('Kompaniya', co), HRG.field('Lavozim', lav, { req: true }), HRG.field('Sinov muddati (kun)', kun), h('div', { class: 'field ob-check' }, faol)), err, h('div', { class: 'row-end' }, actions)));
    if (isNew) { box.appendChild(h('p', { class: 'muted', style: { margin: '12px 2px' }, text: "Vazifalarni qo'shish uchun avval shablonni saqlang." })); return; }

    var items = tplTasksOf(t.id);
    box.appendChild(h('div', { class: 'row-between', style: { margin: '18px 2px 8px' } }, h('h3', { class: 'ob-h3', text: 'Vazifalar (' + items.length + ')' }), HRG.btn("Vazifa qo'shish", 'sm', function () { openTplTask(t, null, 0); })));
    STAGES.forEach(function (name, i) {
      var list = items.filter(function (x) { return x.bosqich === i; });
      var sec = h('div', { class: 'card flush ob-stage' }, h('div', { class: 'ob-stage-h' }, h('b', { text: (i + 1) + '. ' + name }), h('span', { class: 'muted', text: list.length + ' ta' }), h('span', { class: 'grow' }), HRG.btn('+', 'ghost sm', function () { openTplTask(t, null, i); }, { 'aria-label': name + " bosqichiga vazifa qo'shish", title: "Vazifa qo'shish" })));
      if (!list.length) sec.appendChild(h('p', { class: 'muted ob-none', text: "Vazifa yo'q" }));
      else {
        var tb = h('tbody');
        list.forEach(function (x, idx) {
          tb.appendChild(h('tr', null,
            h('td', { class: 'ob-move' }, h('button', { type: 'button', class: 'icon-btn sm', disabled: idx === 0 ? true : null, 'aria-label': 'Yuqoriga', onclick: function () { moveTplTask(list, idx, -1); } }, '↑'), h('button', { type: 'button', class: 'icon-btn sm', disabled: idx === list.length - 1 ? true : null, 'aria-label': 'Pastga', onclick: function () { moveTplTask(list, idx, 1); } }, '↓')),
            h('td', null, h('b', { text: x.nomi }), x.tavsif ? h('div', { class: 'muted ob-sub', text: x.tavsif }) : null),
            h('td', null, HRG.badge(x.masul, MASUL_CLS[x.masul] || '')),
            h('td', { class: 'n nowrap', text: dueTxt(x.kun) }),
            h('td', null, YOP_SHORT[x.yopilish] || x.yopilish, x.yopilish === 'test' ? h('div', { class: 'muted ob-sub', text: testName(x.test_id) }) : null, HRG.safeUrl(x.material_url) ? h('div', { class: 'ob-sub' }, h('a', { href: HRG.safeUrl(x.material_url), target: '_blank', rel: 'noopener noreferrer', text: 'Material ↗' })) : null),
            h('td', { class: 'nowrap' }, HRG.btn('Tahrirlash', 'ghost sm', function () { openTplTask(t, x, x.bosqich); }), ' ', HRG.btn('×', 'danger ghost sm', function () { delTplTask(x); }, { 'aria-label': "O'chirish: " + x.nomi, title: "O'chirish" }))));
        });
        sec.appendChild(h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl ob-ttbl' }, tb)));
      }
      box.appendChild(sec);
    });
  }
  function ttPayload(x, over) { return Object.assign({ id: x.id, shablon_id: x.shablon_id, bosqich: x.bosqich, tartib: x.tartib, nomi: x.nomi, tavsif: x.tavsif, masul: x.masul, kun: x.kun, yopilish: x.yopilish, material_url: x.material_url, test_id: x.test_id }, over || {}); }
  function moveTplTask(list, idx, d) {
    var j = idx + d; if (j < 0 || j >= list.length) return;
    var snap = HRG.data.snapshot(['obTplTasks']), order = list.slice(), tmp = order[idx]; order[idx] = order[j]; order[j] = tmp;
    var changed = [];
    order.forEach(function (x, i) { var live = byId('obTplTasks', x.id); if (live && live.tartib !== i + 1) { live.tartib = i + 1; changed.push(live); } });
    HRG.data.touch(); draw();
    Promise.all(changed.map(function (x) { return HRG.mutate('obSaveTemplateTask', ttPayload(x)); })).then(function (res) { HRG.data.settle('obTplTasks', res); },
      function (e) { HRG.data.restore(snap); draw(); HRG.toast(errText(e), 'err'); });
  }
  function delTplTask(x) {
    HRG.confirm("Vazifani o'chirish", '«' + x.nomi + '» shablondan o\'chiriladi. Boshlangan onboardinglarga ta\'sir qilmaydi.', "O'chirish", true).then(function (ok) {
      if (!ok) return;
      var snap = HRG.data.snapshot(['obTplTasks']);
      HRG.data.remove('obTplTasks', x.id); draw();
      HRG.mutate('obDeleteTemplateTask', { id: x.id }).then(function () { HRG.toast("O'chirildi"); }, function (e) { HRG.data.restore(snap); draw(); HRG.toast(errText(e), 'err'); });
    });
  }
  function openTplTask(tpl, x, bosqich) {
    var isNew = !x, d = x ? clone(x) : { bosqich: bosqich || 0, nomi: '', tavsif: '', masul: 'Xodim', kun: 0, yopilish: 'belgi', material_url: '', test_id: '' };
    var nomi = h('input', { type: 'text', maxlength: 200, value: d.nomi }), tav = h('textarea', { rows: 3, maxlength: 2000 }); tav.value = d.tavsif || '';
    var bos = HRG.select(STAGES.map(function (s, i) { return { value: i, label: (i + 1) + '. ' + s }; }), d.bosqich), mas = HRG.select(MASUL, d.masul);
    var kun = h('input', { type: 'number', min: -30, max: 365, value: d.kun }), yop = HRG.select(YOP, d.yopilish);
    var url = h('input', { type: 'url', maxlength: 500, value: d.material_url || '', placeholder: 'https://…' });
    var tst = HRG.select([{ value: '', label: 'Testni tanlang…' }].concat(L('obTests').map(function (t) { return { value: t.id, label: t.nomi }; })), d.test_id);
    var tstF = HRG.field('Test', tst, { req: true, wide: true }), err = h('div', { class: 'form-err', role: 'alert' });
    function vis() { tstF.style.display = yop.value === 'test' ? '' : 'none'; if (yop.value === 'test') mas.value = 'Xodim'; }
    yop.addEventListener('change', vis); vis();
    HRG.modal({ title: isNew ? "Shablonga vazifa qo'shish" : 'Vazifani tahrirlash', body: h('div', null, h('div', { class: 'form-grid' },
      HRG.field('Nomi', nomi, { req: true, wide: true }), HRG.field('Tavsif', tav, { wide: true }), HRG.field('Bosqich', bos), HRG.field("Mas'ul", mas),
      HRG.field('Kun (boshlanishdan; 0 = birinchi kun, -3 = 3 kun oldin)', kun), HRG.field('Yopilish turi', yop), tstF, HRG.field('Material havolasi', url, { wide: true })), err), actions: [
      { label: 'Bekor qilish', kind: 'ghost', onClick: function (c) { c(); } },
      { label: 'Saqlash', kind: 'primary', onClick: function (c, btn) {
        err.textContent = '';
        if (nomi.value.trim().length < 2) { err.textContent = 'Vazifa nomini kiriting.'; nomi.focus(); return; }
        if (yop.value === 'test' && !tst.value) { err.textContent = 'Test turi uchun testni tanlang.'; return; }
        var k = Math.floor(+kun.value); if (!(k >= -30 && k <= 365)) { err.textContent = "Kun -30 (boshlanishidan 30 kun oldin) dan 365 gacha bo'lishi kerak."; return; }
        var o = { shablon_id: tpl.id, bosqich: +bos.value, nomi: nomi.value, tavsif: tav.value, masul: mas.value, kun: k, yopilish: yop.value, material_url: url.value, test_id: yop.value === 'test' ? tst.value : '' };
        if (!isNew) { o.id = x.id; if (+bos.value === x.bosqich) o.tartib = x.tartib; }
        btn.disabled = true;
        HRG.mutate('obSaveTemplateTask', o).then(function (n) { HRG.data.upsert('obTplTasks', n); c(); HRG.toast('Saqlandi'); draw(); }, function (e) { btn.disabled = false; err.textContent = errText(e); });
      } }] });
  }

  /* ================= TESTLAR ================= */
  function blankQ() { return { q: '', options: ['', ''], correct: 0 }; }
  function drawTests() {
    var add = HRG.btn('Yangi test', 'primary', function () { OB.test = 'new'; OB.draft = null; draw(); }); add.prepend(HRG.icon('plus', 16));
    rootEl.appendChild(HRG.pageHead('Onboarding testlari', "Xodim havola orqali topshiradigan testlar. To'g'ri javoblar faqat shu yerda ko'rinadi.", [add]));
    rootEl.appendChild(tabsBar());
    var tests = L('obTests');
    if (OB.test && OB.test !== 'new' && !byId('obTests', OB.test)) { OB.test = ''; OB.draft = null; }
    if (!OB.test && tests.length) OB.test = tests[0].id;
    var side = h('div', { class: 'card ob-side' });
    tests.forEach(function (t) {
      side.appendChild(h('button', { type: 'button', class: 'ob-item' + (OB.test === t.id ? ' on' : ''), onclick: function () { OB.test = t.id; OB.draft = null; draw(); } }, h('b', { text: t.nomi }), h('span', { class: 'muted', text: t.savollar.length + ' savol · ' + t.otish_bali + '% · ' + t.vaqt_daqiqa + ' daq' })));
    });
    if (!tests.length) side.appendChild(HRG.empty("Test yo'q", "«Yangi test» tugmasini bosing."));
    var main = h('div', { class: 'ob-main' });
    rootEl.appendChild(h('div', { class: 'ob-split' }, side, main));
    if (OB.test === 'new' && !OB.draft) OB.draft = { nomi: '', otish_bali: 80, vaqt_daqiqa: 15, max_urinish: 3, savollar: [blankQ()] };
    if (OB.test && OB.test !== 'new' && !OB.draft) OB.draft = clone(byId('obTests', OB.test));
    if (OB.draft) drawTestEditor(main); else main.appendChild(HRG.empty('Testni tanlang'));
  }
  function drawTestEditor(box) {
    var d = OB.draft, isNew = OB.test === 'new';
    HRG.clear(box);
    var nomi = h('input', { type: 'text', maxlength: 120, value: d.nomi, oninput: function (e) { d.nomi = e.target.value; } });
    var num = function (k, min, max) { return h('input', { type: 'number', min: min, max: max, value: d[k], oninput: function (e) { d[k] = e.target.value === '' ? '' : +e.target.value; } }); };
    var err = h('div', { class: 'form-err', role: 'alert' });
    var head = h('div', { class: 'card' }, h('h3', { class: 'ob-h3', text: isNew ? 'Yangi test' : 'Test' }), h('div', { class: 'form-grid ob-g3' },
      HRG.field('Nomi', nomi, { req: true, wide: true }), HRG.field("O'tish bali (%)", num('otish_bali', 1, 100)), HRG.field('Vaqt (daqiqa)', num('vaqt_daqiqa', 1, 180)), HRG.field('Maks. urinishlar', num('max_urinish', 1, 20))));
    box.appendChild(head);
    d.savollar.forEach(function (q, qi) {
      var qt = h('textarea', { rows: 2, maxlength: 400, placeholder: 'Savol matni', oninput: function (e) { q.q = e.target.value; } }); qt.value = q.q;
      var iz = h('input', { type: 'text', maxlength: 400, placeholder: "Tushuntirish (ixtiyoriy): kun testida to'g'ri javob bilan birga ko'rsatiladi", 'aria-label': 'Tushuntirish', value: q.izoh || '', oninput: function (e) { q.izoh = e.target.value; } });
      var group = 'q' + qi + '-' + Date.now();
      var opts = h('div', { class: 'ob-opts' }, q.options.map(function (o, oi) {
        return h('div', { class: 'ob-opt' },
          h('input', { type: 'radio', name: group, checked: q.correct === oi ? true : null, 'aria-label': "To'g'ri javob: " + (oi + 1) + '-variant', title: "To'g'ri javob", onchange: function () { q.correct = oi; } }),
          h('input', { type: 'text', maxlength: 200, value: o, placeholder: (oi + 1) + '-variant', 'aria-label': (oi + 1) + '-variant', oninput: function (e) { q.options[oi] = e.target.value; } }),
          h('button', { type: 'button', class: 'icon-btn sm', disabled: q.options.length <= 2 ? true : null, 'aria-label': "Variantni o'chirish", onclick: function () { q.options.splice(oi, 1); if (q.correct === oi) q.correct = 0; else if (q.correct > oi) q.correct--; drawTestEditor(box); } }, '×'));
      }));
      box.appendChild(h('div', { class: 'card ob-q' }, h('div', { class: 'row-between' }, h('b', { text: (qi + 1) + '-savol' }),
        HRG.btn("Savolni o'chirish", 'danger ghost sm', function () { d.savollar.splice(qi, 1); drawTestEditor(box); })), qt, opts, iz,
        h('div', { class: 'row-gap' }, HRG.btn("Variant qo'shish", 'ghost sm', function () { if (q.options.length >= 6) { HRG.toast('Eng ko\'pi bilan 6 ta variant.', 'warn'); return; } q.options.push(''); drawTestEditor(box); }), h('span', { class: 'muted ob-sub', text: "Radio tugma — to'g'ri javob" }))));
    });
    box.appendChild(h('div', { class: 'row-between', style: { margin: '12px 2px' } }, HRG.btn("Savol qo'shish", '', function () { d.savollar.push(blankQ()); drawTestEditor(box); })));
    var save = HRG.btn('Saqlash', 'primary', function () {
      err.textContent = '';
      var msg = validateTest(d); if (msg) { err.textContent = msg; return; }
      save.disabled = true;
      var payload = { nomi: d.nomi, otish_bali: d.otish_bali, vaqt_daqiqa: d.vaqt_daqiqa, max_urinish: d.max_urinish, savollar: d.savollar };
      if (!isNew) payload.id = OB.test;
      HRG.mutate('obSaveTest', payload).then(function (n) { HRG.data.upsert('obTests', n); OB.test = n.id; OB.draft = null; HRG.toast('Test saqlandi'); draw(); }, function (e) { save.disabled = false; err.textContent = errText(e); });
    });
    var foot = h('div', { class: 'row-gap' }, save);
    if (!isNew) foot.appendChild(HRG.btn("Testni o'chirish", 'danger ghost', function () {
      HRG.confirm("Testni o'chirish", '«' + d.nomi + '» o\'chiriladi. Shablon vazifalarida ishlatilayotgan testni o\'chirib bo\'lmaydi.', "O'chirish", true).then(function (ok) {
        if (!ok) return;
        HRG.mutate('obDeleteTest', { id: OB.test }).then(function () { HRG.data.remove('obTests', OB.test); OB.test = ''; OB.draft = null; HRG.toast("Test o'chirildi"); draw(); }, function (e) { HRG.toast(errText(e), 'err'); });
      });
    }));
    box.appendChild(err); box.appendChild(h('div', { class: 'row-end' }, foot));
  }
  function validateTest(d) {
    if (String(d.nomi).trim().length < 2) return 'Test nomini kiriting.';
    if (!(d.otish_bali >= 1 && d.otish_bali <= 100)) return "O'tish bali 1 dan 100 gacha bo'lishi kerak.";
    if (!(d.vaqt_daqiqa >= 1 && d.vaqt_daqiqa <= 180)) return "Vaqt 1 dan 180 daqiqagacha bo'lishi kerak.";
    if (!(d.max_urinish >= 1 && d.max_urinish <= 20)) return "Urinishlar soni 1 dan 20 gacha bo'lishi kerak.";
    if (!d.savollar.length) return "Kamida bitta savol qo'shing.";
    for (var i = 0; i < d.savollar.length; i++) {
      var q = d.savollar[i];
      if (!String(q.q).trim()) return (i + 1) + '-savol matnini kiriting.';
      if (q.options.some(function (o) { return !String(o).trim(); })) return (i + 1) + "-savolda bo'sh variant bor.";
    }
    return '';
  }

  /* ================= KO'RINISH ================= */
  function draw() {
    if (!rootEl) return;
    HRG.clear(rootEl);
    if (OB.sub === 'baza' && !HRG.perm('ob.baza')) OB.sub = 'kanban';
    if ((OB.sub === 'templates' || OB.sub === 'tests') && !HRG.perm('ob.edit')) OB.sub = 'kanban';
    if (OB.sub === 'templates') drawTemplates(); else if (OB.sub === 'tests') drawTests(); else if (OB.sub === 'list') drawList();
    else if (OB.sub === 'baza') { rootEl.appendChild(HRG.pageHead('Onboarding bazasi', "Kontent (produktlar, skriptlar), kunlik reja, nazorat sozlamalari va qo'ng'iroq chek-listi.", null)); rootEl.appendChild(tabsBar()); HRG.ob.baza(rootEl); }
    else { rootEl.appendChild(HRG.pageHead('Onboarding', "Yangi xodimlarning moslashuv va nazorat bosqichlari. Kartani bosqichga olib o'tish nazorat testini ochadi.", HRG.perm('ob.edit') ? [newBtn()] : null)); rootEl.appendChild(tabsBar()); HRG.ob.kanban(rootEl); }
  }
  window.addEventListener('hashchange', function () { if (HRG.route() !== 'onboarding') { OB.sub = 'kanban'; OB.draft = null; } });
  HRG.views.onboarding = {
    render: function (root, tok) {
      rootEl = root;
      root.appendChild(HRG.skeleton(4));
      HRG.data.all(DATA).then(function () {
        if (HRG.stale(tok)) return;
        draw();
      }, function (e) { if (!HRG.stale(tok)) { HRG.clear(root); root.appendChild(HRG.errBox(e)); } });
    }
  };
})();
