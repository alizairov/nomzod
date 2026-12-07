/* HR Group — Bosh sahifa */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h, C = HRG.charts;
  var OPEN = ['Yangi', 'Ishda', 'Nomzodlar yuborildi', 'Suhbat bosqichida'];
  var WD = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];
  HRG.isOpenVac = function (v) { return OPEN.indexOf(v.holat) >= 0; };

  function panel(title, items, empty, count) {
    var body = items.length ? h('ul', { class: 'att-list' }, items) : h('p', { class: 'muted att-empty', text: empty });
    return h('section', { class: 'card att' }, h('header', null, h('h3', { text: title }), count != null ? h('span', { class: 'pill', text: String(count) }) : null), body);
  }
  function dayBadge(d) {
    if (d == null) return null;
    if (d < 0) return HRG.badge(Math.abs(d) + ' kun o\'tgan', 'bad');
    if (d === 0) return HRG.badge('Bugun', 'warn');
    return HRG.badge(d + ' kun qoldi', d <= 1 ? 'warn' : 'info');
  }

  HRG.views.bosh = {
    render: function (root, tok) {
      var u = HRG.user(), P = { emp: HRG.perm('emp.view'), cand: HRG.perm('kanban.view'), vac: HRG.perm('vak.view'), task: HRG.perm('task.view') }, T = HRG.today(), now = new Date();
      var hr = now.getHours(), greet = hr < 12 ? 'Xayrli tong' : hr < 18 ? 'Xayrli kun' : 'Xayrli kech';
      root.appendChild(HRG.pageHead(greet + ', ' + u.ism.split(' ')[0] + '!', now.getDate() + '-' + HRG.MONTHS[now.getMonth()] + ', ' + now.getFullYear() + ', ' + WD[now.getDay()] + ' · Kompaniya: ' + HRG.coName()));
      var body = h('div', null, HRG.skeleton(5)); root.appendChild(body);
      var names = ['candidates', 'vacancies', 'tasks', 'employees'];
      HRG.data.all(names).then(function (res) {
        if (HRG.stale(tok)) return;
        var cands = res[0].filter(function (c) { return HRG.coOk(c.kompaniya); }), vacs = res[1].filter(function (v) { return HRG.coOk(v.company); });
        var tasks = res[2].filter(function (t) { return HRG.coOk(t.kompaniya); }), emps = !P.emp ? [] : res[3].filter(function (e) { return HRG.coOk(e.companies); });
        var openV = vacs.filter(HRG.isOpenVac);
        var overdue = openV.filter(function (v) { return v.qolgan_kun != null && v.qolgan_kun < 0; });
        var inProc = cands.filter(function (c) { return !c.arxiv && ['qabul', 'zaxira', 'rad'].indexOf(c.bosqich) < 0; });
        var mine = tasks.filter(function (t) { return t.masul === u.login && t.holat !== 'bajarildi'; });
        var active = emps.filter(function (e) { return e.ish_holati === 'Faol'; });
        var kp = h('div', { class: 'kpis' });
        if (P.emp) kp.appendChild(C.kpi('Faol xodimlar', String(active.length), emps.length ? 'jami ' + emps.length + ' ta yozuv' : '', { href: '#/xodimlar' }));
        if (P.vac) kp.appendChild(C.kpi('Ochiq vakansiyalar', String(openV.length), openV.reduce(function (a, v) { return a + (v.soni || 0); }, 0) + ' ta o\'rin', { href: '#/vakansiyalar' }));
        if (P.cand) kp.appendChild(C.kpi('Jarayondagi nomzodlar', String(inProc.length), 'kanbanda', { href: '#/kanban' }));
        if (P.vac) kp.appendChild(C.kpi("Muddati o'tgan so'rovlar", String(overdue.length), overdue.length ? 'e\'tibor bering' : 'hammasi muddatida', { tone: overdue.length ? 'bad' : '', href: '#/vakansiyalar' }));
        if (HRG.perm('org.view')) {   // Tashkiliy tuzilma: bo'sh o'rinlar (shtat - band)
          var orgV = HRG.data.list('orgLav').filter(function (l) { return l.faol && HRG.coOk(l.kompaniyalar || l.kompaniya); }).reduce(function (a, l) { return a + Math.max(0, (l.shtat || 0) - (l.band || 0)); }, 0);
          kp.appendChild(C.kpi("Bo'sh o'rinlar", String(orgV), 'shtat bo\'yicha', { tone: orgV ? 'warn' : '', href: '#/org' }));
        }
        if (P.task) kp.appendChild(C.kpi('Mening vazifalarim', String(mine.length), mine.filter(function (t) { return t.muddat && t.muddat < T; }).length + ' ta muddati o\'tgan', { href: '#/vazifalar' }));

        // Shoshilinch so'rovlar
        var urgent = openV.filter(function (v) { return v.qolgan_kun != null && v.qolgan_kun <= 3; }).sort(function (a, b) { return a.qolgan_kun - b.qolgan_kun; });
        var uItems = urgent.map(function (v) {
          return h('li', null, h('a', { href: '#/vakansiyalar?open=' + v.id, onclick: function () { HRG.state.openVac = v.id; } }, h('div', { class: 'att-m' }, HRG.coDot(v.company), h('b', { text: v.vakansiya }), h('span', { class: 'muted', text: ' · ' + v.filial + ' · ' + v.id })), dayBadge(v.qolgan_kun)));
        });
        // Vazifalar
        var due = tasks.filter(function (t) { return t.holat !== 'bajarildi' && t.muddat && HRG.dayDiff(T, t.muddat) <= 3; }).sort(function (a, b) { return a.muddat < b.muddat ? -1 : 1; });
        var tItems = due.slice(0, 8).map(function (t) {
          return h('li', null, h('a', { href: '#/vazifalar' }, h('div', { class: 'att-m' }, h('b', { text: t.sarlavha }), h('span', { class: 'muted', text: ' · ' + (t.masul === u.login ? 'men' : HRG.userName(t.masul)) })), dayBadge(HRG.dayDiff(T, t.muddat))));
        });
        var grid = h('div', { class: 'att-grid' });
        if (P.vac) grid.appendChild(panel("Shoshilinch va muddati o'tgan so'rovlar", uItems, "Qolgan kuni 3 va undan kam so'rov yo'q.", urgent.length));
        if (P.task) grid.appendChild(panel('Muddati yaqin vazifalar', tItems, 'Yaqin muddatli vazifa yo\'q.', due.length));
        if (P.emp) {
          var live = emps.filter(function (e) { return e.ish_holati !== 'Ishdan ketgan'; }), year = +T.slice(0, 4);
          var bd = [];
          live.forEach(function (e) {
            if (!e.tugilgan) return;
            var md = e.tugilgan.slice(5), d = HRG.dayDiff(T, year + '-' + md); if (d < 0) d = HRG.dayDiff(T, (year + 1) + '-' + md);
            if (d != null && d <= 7) bd.push({ e: e, d: d });
          });
          bd.sort(function (a, b) { return a.d - b.d; });
          var bItems = bd.map(function (x) {
            return h('li', null, h('div', { class: 'att-row' }, h('div', { class: 'att-m' }, HRG.coChips(x.e.companies), h('b', { text: ' ' + x.e.fio.split(' ').slice(0, 2).join(' ') }), h('span', { class: 'muted', text: ' · ' + (HRG.age(x.e.tugilgan, HRG.addDays(T, x.d))) + ' yosh' })),
              HRG.badge(x.d === 0 ? 'Bugun' : x.d === 1 ? 'Ertaga' : HRG.fmtDate(HRG.addDays(T, x.d)).slice(0, 5), x.d === 0 ? 'ok' : 'info')));
          });
          var an = live.filter(function (e) { return e.kirgan && e.kirgan.slice(5, 7) === T.slice(5, 7) && +e.kirgan.slice(0, 4) < year; })
            .sort(function (a, b) { return a.kirgan.slice(8) < b.kirgan.slice(8) ? -1 : 1; });
          var aItems = an.map(function (e) {
            return h('li', null, h('div', { class: 'att-row' }, h('div', { class: 'att-m' }, HRG.coChips(e.companies), h('b', { text: ' ' + e.fio.split(' ').slice(0, 2).join(' ') }), h('span', { class: 'muted', text: ' · ' + e.lavozim })),
              HRG.badge(year - +e.kirgan.slice(0, 4) + ' yil · ' + e.kirgan.slice(8) + '.' + e.kirgan.slice(5, 7), 'ok')));
          });
          grid.appendChild(panel("Tug'ilgan kunlar (7 kun ichida)", bItems, "Yaqin kunlarda tug'ilgan kun yo'q.", bd.length));
          grid.appendChild(panel('Bu oy ish yubileylari', aItems, "Bu oy yubiley yo'q.", an.length));
        }
        HRG.clear(body);
        if (!kp.children.length && !grid.children.length) { body.appendChild(h('div', { class: 'card' }, HRG.empty("Bosh sahifada ko'rsatadigan ma'lumot yo'q", "Boshqa bo'limlar menyuda."))); return; }
        body.appendChild(kp); body.appendChild(h('h2', { class: 'sec-t', text: 'Diqqat talab' })); body.appendChild(grid);
      }, function (e) { if (!HRG.stale(tok)) { HRG.clear(body); body.appendChild(HRG.errBox(e)); } });
    }
  };
})();
