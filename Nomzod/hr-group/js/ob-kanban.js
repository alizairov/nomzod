/* HR Group — Onboarding 2.0: kanban (Jarayonda · 7 · 15 · yakuniy nazorat (25–26-kun) · Qabul · Rad). HRG.board (kanban.js) dan foydalanadi.
   Karta bosqichga olib o'tilsa: nazorat bosqichlarida test ochiladi (server obMove), «Qabul» da holat «Yakunlandi», «Rad» da «Xayrlashildi». */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h, OBX = HRG.ob;
  var F = { q: '', tpl: '', arxiv: false }, api = null, rootBox = null, tmpDeb = null;
  function L(n) { return HRG.data.list(n); }
  function err(e) { return e && e.message ? e.message : 'Xatolik yuz berdi.'; }
  var NOTE = { kun7: 7, kun15: 15, kun30: 30 };

  function plansShown() {
    var q = HRG.norm(F.q);
    return L('obPlans').filter(function (p) {
      if (!HRG.coOk(p.kompaniya)) return false;
      if (F.tpl && p.shablon_id !== F.tpl) return false;
      if (!F.arxiv && (p.bosqich === 'qabul' || p.bosqich === 'rad') && HRG.dayDiff(p.boshlanish, HRG.today()) > 120) return false;
      return !q || HRG.norm([p.ism, p.lavozim, p.mentor, p.telefon, p.bolim, p.filial].join(' ')).indexOf(q) >= 0;
    });
  }
  function natBadge(p) {
    var k = NOTE[p.bosqich]; if (!k) return null;
    var n = OBX.natOf(p.id, k); if (!n) return HRG.badge('Test yopiq', '');
    if (n.holat === 'ochiq') return HRG.badge('Test ochiq', 'info');
    if (n.holat === 'topshirildi') return HRG.badge('Baholash kutilmoqda', 'warn');
    if (n.holat === 'baholandi') return HRG.badge(n.qaror === 'otdi' ? "O'tdi" : n.qaror === 'otmadi' ? "O'tmadi" : 'Baholandi', n.qaror === 'otdi' ? 'ok' : n.qaror === 'otmadi' ? 'bad' : 'warn');
    return HRG.badge('Test yopiq', '');
  }
  function card(p) {
    var late = OBX.overdue(p), after = p.bosqich === 'qabul' ? OBX.afterWarn(p) : '', st = OBX.dayState(p), pct = st.has ? st.pct : OBX.stats(p).pct, cal = OBX.calDay(p);
    var el = h('article', { class: 'k-card ob-kc' + (late ? ' late' : ''), 'aria-label': p.ism },
      h('div', { class: 'kc-top' }, h('b', { class: 'kc-name', text: p.ism }), HRG.coDot(p.kompaniya)),
      h('div', { class: 'kc-pos', text: p.lavozim }),
      h('div', { class: 'kc-meta muted', text: [p.bolim, p.filial].filter(Boolean).join(' · ') || '—' }),
      h('div', { class: 'ob-bar sm', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct, 'aria-label': 'Progress' }, h('i', { style: { width: pct + '%' } })),
      h('div', { class: 'kc-foot' }, h('span', { class: 'muted kc-days', text: (cal < 1 ? 'boshlanmagan' : cal + '-kun') + ' · ' + pct + '%' }), natBadge(p)),
      late ? h('div', { class: 'kc-warn', role: 'status', text: '⚠ ' + late }) : null,
      after ? h('div', { class: 'kc-warn', role: 'status', text: '⚠ ' + after }) : null);
    return el;
  }
  function refresh() { if (api) api.refresh(plansShown()); var c = document.getElementById('obk-count'); if (c) c.textContent = plansShown().length + ' ta'; }
  function move(p, to) {
    if (p.bosqich === to) return;
    if (!HRG.perm('ob.edit')) { HRG.toast("Bosqichni o'zgartirish uchun ruxsatingiz yo'q.", 'warn'); refresh(); return; }
    function go() {
      var snap = HRG.data.snapshot(['obPlans', 'obNat']), prev = { bosqich: p.bosqich, holat: p.holat };
      p.bosqich = to; if (to === 'qabul') p.holat = 'Yakunlandi'; else if (to === 'rad') p.holat = 'Xayrlashildi'; else if (p.holat === 'Yakunlandi' || p.holat === 'Xayrlashildi') p.holat = 'Jarayonda';
      var k = NOTE[to], loc = null;
      if (k && !OBX.natOf(p.id, k)) { loc = { id: 'tmp-nat-' + p.id + '-' + k, reja_id: p.id, kun: k, holat: 'ochiq', savol_soni: 0, test_ball: null, test_sana: '', urinish: 0, suhbat: {}, suhbat_foiz: null, xulosa: '', qaror: '', zapis_bor: false, zapis_url: '', protokol: '', ai: null, baholagan: '', baholangan_sana: '' }; HRG.data.upsert('obNat', loc); }
      HRG.data.touch(); refresh();
      HRG.mutate('obMove', { id: p.id, bosqich: to }).then(function (r) {
        if (loc) HRG.data.remove('obNat', loc.id);
        HRG.data.upsert('obPlans', r.plan); if (r.nat) HRG.data.upsert('obNat', r.nat);
        if (k) HRG.toast(OBX.nazLabel(k) + ': test xodimga ochildi'); refresh();
      }, function (e) { HRG.data.restore(snap); Object.assign(p, prev); refresh(); HRG.toast(err(e), 'err'); });
    }
    if (to === 'rad') HRG.confirm('Hamkorlikni tugatish', "«" + p.ism + "» rad etildi deb belgilanadi va xodimning kirishi o'chiriladi. Davom etasizmi?", 'Tasdiqlash', true).then(function (ok) { if (ok) go(); else refresh(); });
    else if (to === 'qabul') HRG.confirm('Sinovdan o\'tdi', "«" + p.ism + "» ishga qabul qilindi deb belgilanadi. Xodim kabineti faqat ko'rish rejimiga o'tadi.", 'Tasdiqlash').then(function (ok) { if (ok) go(); else refresh(); });
    else go();
  }
  OBX.kanban = function (root) {
    rootBox = root;
    var tpls = L('obTemplates').filter(function (t) { return HRG.coOk(t.kompaniya); });
    var q = h('input', { type: 'search', placeholder: 'Qidirish: ism, lavozim, filial…', value: F.q, 'aria-label': 'Qidirish', oninput: HRG.debounce(function (e) { F.q = e.target.value; refresh(); }, 150) });
    var ts = HRG.select([{ value: '', label: 'Barcha shablonlar' }].concat(tpls.map(function (t) { return { value: t.id, label: t.nomi }; })), F.tpl, { 'aria-label': 'Shablon', onchange: function (e) { F.tpl = e.target.value; refresh(); } });
    var arch = h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: F.arxiv ? true : null, onchange: function (e) { F.arxiv = e.target.checked; refresh(); } }), ' Eski yakunlanganlar ham');
    var inCo = L('obPlans').filter(function (p) { return HRG.coOk(p.kompaniya); }), act = inCo.filter(function (p) { return ['qabul', 'rad'].indexOf(p.bosqich) < 0; });
    var late = act.filter(function (p) { return OBX.overdue(p); }), wait = inCo.filter(function (p) { var k = NOTE[p.bosqich], n = k && OBX.natOf(p.id, k); return n && n.holat === 'topshirildi'; });
    root.appendChild(h('div', { class: 'kpis' }, OBX.kpi('Jarayonda', act.length, 'faol xodim'), OBX.kpi('Kechikkan nazorat', late.length, 'vaqti o\'tgan', late.length ? 'bad' : ''), OBX.kpi('Baholash kutilmoqda', wait.length, 'test topshirilgan', wait.length ? 'warn' : ''),
      OBX.kpi('Qabul qilingan', inCo.filter(function (p) { return p.bosqich === 'qabul'; }).length, 'sinovdan o\'tgan')));
    root.appendChild(h('div', { class: 'filters', style: { 'margin-top': '14px' } }, q, ts, arch, h('span', { class: 'muted', id: 'obk-count' })));
    var area = h('div', { class: 'board-area' }); root.appendChild(area);
    if (!L('obPlans').length) { area.appendChild(HRG.empty('Hali onboarding boshlanmagan', "«Yangi onboarding» tugmasi yoki nomzodni kanbanda «Ishga qabul qilindi» ga o'tkazing.")); }
    api = HRG.board({ columns: OBX.BOSQICH, colOf: function (p) { return p.bosqich || 'jarayonda'; }, id: function (p) { return p.id; }, sort: function (a, b) { return a.boshlanish < b.boshlanish ? 1 : a.boshlanish > b.boshlanish ? -1 : 0; },
      card: card, onOpen: function (p) { OBX.openPlan(p.id); }, emptyText: "Xodim yo'q", onMove: function (p, to) { move(p, to); }, readonly: !HRG.perm('ob.edit') });
    area.appendChild(api.el); refresh();
  };
})();
