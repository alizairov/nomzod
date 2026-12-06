/* HR Group — Rahbar kabineti (Ta'sischi va Bosh direktor): xulosalar va asosiy ko'rsatkichlar.
   Barcha raqam serverda hisoblanadi (rahbar.get: HRGroup.gs, rkBuild_), brauzerga faqat yig'indilar keladi — ismlar, telefonlar yo'q.
   Ta'sischi: Hammasi / Savod / Avto Akbar (Hammasi tanlansa taqqoslash jadvali ham chiqadi). Bosh direktor: faqat o'z kompaniyasi (HRG.coLock). */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h, C = HRG.charts;
  var MAIN = ['yangi', 'saralash', 'telefon', 'suhbat', 'sinov', 'taklif', 'qabul'];
  // Chegaralar serverdagi RK_T bilan bir xil (ranglar uchun). Xulosa matnlari serverdan keladi.
  var T = { turnWarn: 15, turnBad: 25, fillWarn: 85, fillBad: 70, overdueBad: 3, passWarn: 75, passBad: 60, enpsBad: -10, enpsWarn: 20 };

  function num(v, suf) { return v == null ? '—' : HRG.fmtNum(v) + (suf || ''); }
  function sgn(v) { return v == null ? '—' : (v > 0 ? '+' + v : (v < 0 ? '−' + Math.abs(v) : '0')); }
  function toneTurn(v) { return v == null ? '' : (v >= T.turnBad ? 'bad' : (v >= T.turnWarn ? 'warn' : '')); }
  function toneFill(v) { return v == null ? '' : (v < T.fillBad ? 'bad' : (v < T.fillWarn ? 'warn' : '')); }
  function toneOver(n) { return n >= T.overdueBad ? 'bad' : (n >= 1 ? 'warn' : ''); }
  function tonePass(v) { return v == null ? '' : (v < T.passBad ? 'bad' : (v < T.passWarn ? 'warn' : '')); }
  function toneEnps(v) { return v == null ? '' : (v <= T.enpsBad ? 'bad' : (v < T.enpsWarn ? 'warn' : '')); }
  function today() { var d = new Date(); return d.getDate() + '-' + HRG.MONTHS[d.getMonth()] + ', ' + d.getFullYear(); }
  function more(route, perm, label) {
    if (!HRG.perm(perm)) return null;
    return h('a', { class: 'btn ghost sm rk-more', href: '#/' + route, text: (label || 'Batafsil') + ' →' });
  }
  function section(title, link, body, o) {
    o = o || {};
    return h('section', { class: 'chart-card rk-card' + (o.wide ? ' wide' : '') }, h('header', { class: 'rk-card-h' }, h('div', null, h('h3', { text: title }), o.sub ? h('p', { class: 'muted', text: o.sub }) : null), link), body);
  }
  function stat(label, value, tone, sub) {
    return h('div', { class: 'rk-stat' + (tone ? ' ' + tone : '') }, h('div', { class: 'rk-stat-v', text: value }), h('div', { class: 'rk-stat-l', text: label }), sub ? h('div', { class: 'rk-stat-s muted', text: sub }) : null);
  }
  function meter(pct, tone) {
    return h('div', { class: 'rk-meter' + (tone ? ' ' + tone : ''), role: 'img', 'aria-label': (pct == null ? 0 : pct) + '%' }, h('i', { style: { width: Math.max(0, Math.min(100, pct || 0)) + '%' } }));
  }

  /* ---------- Bo'limlar ---------- */
  function conclusions(b) {
    var list = b.xulosalar || [];
    var body = list.length
      ? h('ul', { class: 'rk-concl' }, list.map(function (x) {
        return h('li', { class: 'rk-c ' + x.daraja }, h('i', { 'aria-hidden': 'true', text: x.daraja === 'bad' ? '!' : (x.daraja === 'warn' ? '!' : '✓') }), h('span', { text: x.matn }), h('b', { class: 'sr-only', text: x.daraja === 'bad' ? ' (jiddiy)' : (x.daraja === 'warn' ? ' (diqqat)' : ' (yaxshi)') }));
      }))
      : HRG.empty("Hozircha xulosa uchun ma'lumot yetarli emas");
    return h('section', { class: 'card rk-conc' }, h('header', null, h('h2', { text: 'Asosiy xulosalar' }), h('p', { class: 'muted', text: "Avtomatik: ma'lumotlar belgilangan me'yorlar bilan solishtirilgan" })), body);
  }
  function kpis(b) {
    var x = b.xodimlar, r = b.rekruting, e = b.enps, g = h('div', { class: 'kpis rk-kpis' });
    g.appendChild(C.kpi('Faol xodimlar', String(x.faol), x.tatilda ? x.tatilda + " ta ta'tilda / dekretda" : 'ishlayotganlar', { href: HRG.perm('stat.emp') ? '#/stat-xodim' : null }));
    g.appendChild(C.kpi("Qo'nimsizlik (12 oy)", num(x.qonimsizlik_12, '%'), x.ketgan_12 + ' kishi ketgan · 3 oy: ' + num(x.qonimsizlik_3, '%'), { tone: toneTurn(x.qonimsizlik_12) }));
    g.appendChild(C.kpi('Vakansiya: ochiq / muddati o\'tgan', r.ochiq + ' / ' + r.muddati_otgan, r.ochiq_oringa + " ta o'rin uchun", { tone: toneOver(r.muddati_otgan), href: HRG.perm('stat.rek') ? '#/stat-rekrut' : null }));
    g.appendChild(C.kpi('Shu oy qabul', String(x.qabul_bu_oy), "o'tgan oy: " + x.qabul_otgan_oy + ' · ketgan: ' + x.ketgan_bu_oy));
    g.appendChild(C.kpi('eNPS', e && e.ball != null ? sgn(e.ball) : '—', e && e.ball != null ? (e.delta == null ? e.davr : (e.delta > 0 ? '▲ +' : (e.delta < 0 ? '▼ −' : '= ')) + Math.abs(e.delta) + ' (' + e.oldingi_davr + ' ga nisbatan)') : (e && e.tayyor ? "5 tadan kam javob" : "so'rov yo'q"), { tone: toneEnps(e && e.ball), href: HRG.perm('stat.enps') ? '#/stat-enps' : null }));
    return g;
  }
  function empCard(b) {
    var x = b.xodimlar, s = x.shtat, kids = [];
    kids.push(h('div', { class: 'rk-stats' },
      stat('Faol xodim', String(x.faol), '', x.tatilda ? x.tatilda + " ta ta'tilda / dekretda" : ''),
      stat('Shu oy qabul', String(x.qabul_bu_oy), '', "o'tgan oy: " + x.qabul_otgan_oy),
      stat('Shu oy ketgan', String(x.ketgan_bu_oy), x.ketgan_bu_oy > x.qabul_bu_oy && x.ketgan_bu_oy >= 3 ? 'warn' : '', "o'tgan oy: " + x.ketgan_otgan_oy),
      stat("Qo'nimsizlik 3 oy", num(x.qonimsizlik_3, '%'), '', x.ketgan_3 + ' kishi ketgan'),
      stat("Qo'nimsizlik 12 oy", num(x.qonimsizlik_12, '%'), toneTurn(x.qonimsizlik_12), x.ketgan_12 + ' kishi ketgan')));
    if (s) kids.push(h('div', { class: 'rk-fill' }, h('div', { class: 'rk-fill-t' }, h('b', { text: "Shtat to'ldirilganligi: " + num(s.toldirilgan, '%') }), h('span', { class: 'muted', text: (s.reja - s.bosh) + ' / ' + s.reja + " o'rin band · " + s.bosh + " ta bo'sh" + (s.band > s.reja - s.bosh ? ' · ' + (s.band - (s.reja - s.bosh)) + ' ortiqcha' : '') })), meter(s.toldirilgan, toneFill(s.toldirilgan))));
    kids.push(h('h4', { class: 'rk-sub', text: "Filiallar bo'yicha faol xodimlar" }));
    kids.push(C.bars((x.filiallar || []).map(function (f) { return { label: f.nomi, value: f.soni }; }), { limit: 8 }));
    return section('Xodimlar', more('stat-xodim', 'stat.emp'), h('div', null, kids), { sub: "Xodimlar anketasi va ish holatlari asosida" });
  }
  function recCard(b) {
    var r = b.rekruting, by = {};
    r.voronka.forEach(function (v) { by[v.key] = v.soni; });
    var rows = MAIN.map(function (k, i) { return { label: HRG.stageLabel(k), value: by[k] || 0, conv: null, color: HRG.STAGE_COLOR ? HRG.STAGE_COLOR[k] : null }; });
    var kids = [h('div', { class: 'rk-stats' },
      stat('Ochiq vakansiya', String(r.ochiq), '', r.ochiq_oringa + " ta o'rin"),
      stat("Muddati o'tgan", String(r.muddati_otgan), toneOver(r.muddati_otgan)),
      stat('Nomzodsiz (7+ kun)', String(r.nomzodsiz), r.nomzodsiz ? 'warn' : ''),
      stat('Shu oy yopilgan', String(r.yopilgan_bu_oy), '', r.ortacha_kun != null ? "o'rtacha " + num(r.ortacha_kun) + ' kun' : ''),
      stat('Shu oy qabul', String(r.qabul_bu_oy), '', 'nomzodlardan')),
    h('h4', { class: 'rk-sub', text: "Nomzodlar voronkasi (arxivsiz, hozirgi bosqich)" }),
    C.funnel(rows),
    h('p', { class: 'muted rk-note', text: 'Zaxirada: ' + (by.zaxira || 0) + " · Rad etilgan: " + (by.rad || 0) + ' · Jarayondagi nomzodlar: ' + r.jarayonda })];
    return section('Rekruting', more('stat-rekrut', 'stat.rek'), h('div', null, kids), { sub: "Vakansiya so'rovlari va nomzodlar" });
  }
  function obCard(b) {
    var o = b.onboarding, pass = o.otgan_90 + o.otmagan_90;
    var kids = [h('div', { class: 'rk-stats' },
      stat('Jarayonda', String(o.jarayonda), '', o.uzaytirilgan ? o.uzaytirilgan + ' ta uzaytirilgan' : ''),
      stat("Sinovdan o'tdi (90 kun)", String(o.otgan_90), ''),
      stat("O'tmadi (90 kun)", String(o.otmagan_90), o.otmagan_90 && tonePass(o.otish_foiz) ? tonePass(o.otish_foiz) : ''),
      stat("O'tish ulushi", pass ? num(o.otish_foiz, '%') : '—', pass >= 3 ? tonePass(o.otish_foiz) : '', pass ? pass + ' ta qarordan' : "qaror yo'q"))];
    kids.push(h('div', { class: 'rk-fill' }, h('div', { class: 'rk-fill-t' }, h('b', { text: "Faol rejalar bajarilishi (o'rtacha): " + num(o.ortacha_bajarilish, '%') })), meter(o.ortacha_bajarilish, '')));
    kids.push(h('p', { class: 'muted rk-note', text: "«Oxirgi 90 kun» sinov muddati tugash sanasi bo'yicha hisoblanadi." }));
    return section('Onboarding', null, h('div', null, kids), { sub: 'Yangi xodimlarning moslashuvi' });
  }
  function enpsCard(b) {
    var e = b.enps, kids = [];
    if (!e || !e.tayyor) kids.push(HRG.empty("eNPS so'rovi hali o'tkazilmagan"));
    else if (e.ball == null) kids.push(h('div', { class: 'notice warn', role: 'status' }, h('b', { text: 'Anonimlik uchun ko\'rsatilmadi. ' }), e.davr + ' davrida ' + e.javoblar + " ta javob bor (kamida 5 ta kerak)."));
    else {
      kids.push(h('div', { class: 'rk-stats' },
        stat('eNPS (' + e.davr + ')', sgn(e.ball), toneEnps(e.ball), '«' + e.daraja + '» daraja'),
        stat("O'zgarish", e.delta == null ? '—' : sgn(e.delta), e.delta != null && e.delta <= -5 ? 'warn' : '', e.oldingi_ball != null ? e.oldingi_davr + ': ' + sgn(e.oldingi_ball) : "oldingi davr yo'q"),
        stat('Javoblar', String(e.javoblar), '', 'anonim'),
        stat('Ish qidirmoqda', num(e.ish_qidirish, '%'), e.ish_qidirish != null && e.ish_qidirish >= 15 ? 'warn' : '', '«Faol qidiryapman»')));
      if (e.past && e.past.length) {
        kids.push(h('h4', { class: 'rk-sub', text: 'Eng past baholangan jihatlar (1–5)' }));
        kids.push(h('div', { class: 'rk-low' }, e.past.map(function (p) {
          return h('div', { class: 'rk-low-r' }, h('span', { class: 'rk-low-l', text: p.nom }), h('div', { class: 'rk-meter ' + (p.ortacha < 2.5 ? 'bad' : (p.ortacha < 3.2 ? 'warn' : '')) }, h('i', { style: { width: p.ortacha / 5 * 100 + '%' } })), h('b', { text: HRG.fmtNum(p.ortacha) }));
        })));
      }
      if (e.sohalar && e.sohalar.length) {
        kids.push(h('h4', { class: 'rk-sub', text: "Sohalar bo'yicha o'rtacha baho (1–5)" }));
        kids.push(h('div', { class: 'rk-low' }, e.sohalar.map(function (p) {
          return h('div', { class: 'rk-low-r' }, h('span', { class: 'rk-low-l', text: p.nom }), h('div', { class: 'rk-meter' }, h('i', { style: { width: p.ortacha / 5 * 100 + '%' } })), h('b', { text: HRG.fmtNum(p.ortacha) }));
        })));
      }
    }
    return section('eNPS — xodimlar fikri', more('stat-enps', 'stat.enps'), h('div', null, kids), { sub: "Xodimlar so'rovnomasi (anonim; 5 tadan kam javobli guruh ko'rsatilmaydi)" });
  }
  // Ta'sischi uchun: Savod | Avto Akbar | Jami
  function compare(d) {
    var cols = ['savod', 'avto', 'all'].map(function (k) { return d.bloklar[k]; });
    var M = [
      ['Faol xodimlar', function (b) { return [String(b.xodimlar.faol), '']; }],
      ["Qo'nimsizlik (12 oy)", function (b) { return [num(b.xodimlar.qonimsizlik_12, '%'), toneTurn(b.xodimlar.qonimsizlik_12)]; }],
      ['Shu oy qabul / ketgan', function (b) { return [b.xodimlar.qabul_bu_oy + ' / ' + b.xodimlar.ketgan_bu_oy, '']; }],
      ["Shtat to'ldirilganligi", function (b) { var s = b.xodimlar.shtat; return [s ? num(s.toldirilgan, '%') : '—', s ? toneFill(s.toldirilgan) : '']; }],
      ['Ochiq vakansiyalar', function (b) { return [String(b.rekruting.ochiq), '']; }],
      ["Muddati o'tgan vakansiyalar", function (b) { return [String(b.rekruting.muddati_otgan), toneOver(b.rekruting.muddati_otgan)]; }],
      ['Jarayondagi nomzodlar', function (b) { return [String(b.rekruting.jarayonda), '']; }],
      ['Onboardingda', function (b) { return [String(b.onboarding.jarayonda), '']; }],
      ["Sinovdan o'tish (90 kun)", function (b) { var o = b.onboarding; return [o.otgan_90 + o.otmagan_90 ? num(o.otish_foiz, '%') : '—', o.otgan_90 + o.otmagan_90 >= 3 ? tonePass(o.otish_foiz) : '']; }],
      ['eNPS', function (b) { return [b.enps && b.enps.ball != null ? sgn(b.enps.ball) : '—', toneEnps(b.enps && b.enps.ball)]; }],
      ["eNPS o'zgarishi", function (b) { return [b.enps && b.enps.delta != null ? sgn(b.enps.delta) : '—', b.enps && b.enps.delta != null && b.enps.delta <= -5 ? 'warn' : '']; }]
    ];
    var head = h('tr', null, h('th', { text: "Ko'rsatkich", scope: 'col' }), cols.map(function (b) { return h('th', { class: 'n', scope: 'col' }, b.kompaniya !== 'all' ? h('i', { class: 'rk-dot', style: { background: HRG.CO[b.kompaniya].color } }) : null, b.nomi); }));
    var rows = M.map(function (m) { return h('tr', null, h('th', { scope: 'row', text: m[0] }), cols.map(function (b) { var v = m[1](b); return h('td', { class: 'n' + (v[1] ? ' rk-t-' + v[1] : ''), text: v[0] }); })); });
    return h('section', { class: 'card rk-cmp' }, h('header', null, h('h2', { text: 'Kompaniyalar taqqoslash' }), h('p', { class: 'muted', text: 'Savod · Avto Akbar · Jami (ikkala kompaniya)' })), h('div', { class: 'tbl-wrap' }, h('table', { class: 'rk-tbl' }, h('thead', null, head), h('tbody', null, rows))));
  }
  function loyiha(l) {
    var rows = (l.bosqichlar || []).map(function (s) {
      return h('div', { class: 'rk-ly-r' }, h('span', { class: 'rk-ly-l', text: (s.key === 'M' ? 'Doimiy' : s.key + '-bosqich') + ': ' + s.nomi }), meter(s.jami ? s.bajarildi / s.jami * 100 : 0, ''), h('b', { text: s.bajarildi + ' / ' + s.jami }));
    });
    return h('section', { class: 'card rk-ly' }, h('header', { class: 'rk-card-h' }, h('div', null, h('h2', { text: "HR bo'limi qurilishi" }), h('p', { class: 'muted', text: 'Shartnoma bo\'yicha kelishilgan ishlar: ' + l.bajarildi + ' / ' + l.jami + ' bajarildi' })), h('b', { class: 'rk-big', text: num(l.foiz, '%') })),
      meter(l.foiz, ''), h('div', { class: 'rk-ly-list' }, rows));
  }

  /* ---------- Sahifa ---------- */
  function draw(content, d, pdf) {
    HRG.clear(content);
    var co = HRG.state.company, b = d.bloklar[co] || d.bloklar.all || d.bloklar[(d.kompaniyalar || [])[0]];
    if (!b) { content.appendChild(HRG.empty("Ma'lumot yo'q")); return; }
    var gen = d.generated ? new Date(d.generated) : null;
    content.appendChild(h('div', { class: 'rk-hero' },
      h('div', null, h('div', { class: 'rk-hero-k', text: 'Rahbar kabineti' }), h('h2', { text: b.kompaniya === 'all' ? 'Savod va Avto Akbar — jami' : HRG.CO[b.kompaniya].full })),
      h('div', { class: 'rk-hero-d' }, h('b', { text: today() }), gen && !isNaN(gen) ? h('span', { text: "Ma'lumot: " + HRG.p2(gen.getHours()) + ':' + HRG.p2(gen.getMinutes()) }) : null)));
    content.appendChild(conclusions(b));
    content.appendChild(kpis(b));
    if (b.kompaniya === 'all' && d.bloklar.savod && d.bloklar.avto) content.appendChild(compare(d));
    var g = HRG.dashGrid(); g.classList.add('rk-grid');
    g.appendChild(empCard(b)); g.appendChild(recCard(b)); g.appendChild(obCard(b)); g.appendChild(enpsCard(b));
    content.appendChild(g);
    if (b.kompaniya === 'all' && d.loyiha) content.appendChild(loyiha(d.loyiha));
    if (pdf) pdf.disabled = false;
  }
  HRG.views.kabinet = {
    render: function (root, tok) {
      var content = h('div', { class: 'rk' }), pdf = null;
      if (HRG.perm('pdf')) {
        pdf = HRG.btn('PDF yuklab olish', '', function () {
          HRG.exportPdf('Rahbar kabineti', 'rahbar-kabineti', 'Kompaniya: ' + HRG.coName(), content, pdf, { flow: true, avoid: ['.rk-card', '.rk-conc', '.rk-cmp', '.rk-ly'] });
        });
        pdf.prepend(HRG.icon('down', 16)); pdf.disabled = true; pdf.id = 'pdf-btn';
      }
      root.appendChild(HRG.pageHead('Rahbar kabineti', 'Xulosalar va asosiy ko\'rsatkichlar · ' + HRG.coName(), pdf));
      root.appendChild(content); content.appendChild(HRG.skeleton(4));
      HRG.data.ready().then(function () {
        if (HRG.stale(tok)) return;
        var d = HRG.data.rahbar();
        if (d) { draw(content, d, pdf); return; }
        HRG.api('rahbar.get').then(function (r) { if (!HRG.stale(tok)) draw(content, r, pdf); }, function (e) { if (!HRG.stale(tok)) { HRG.clear(content); content.appendChild(HRG.errBox(e)); } });
      });
    }
  };
})();
