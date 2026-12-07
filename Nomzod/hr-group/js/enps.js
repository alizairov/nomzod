/* HR Group — eNPS dashboard (xodimlar fikri). Ma'lumot: serverdan kelgan ANONIM qatorlar (HRG.data.enps()): ID va sana yo'q, ochiq matnlar alohida va aralash.
   Barcha hisob-kitob brauzerda; diagrammalar SVG/CSS (js/charts.js bilan bir xil uslub), PDF eksport dashboard.js dagi HRG.pdfButton orqali. */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h, S = HRG.svg, C = HRG.charts;
  var MIN_N = 5, MIN_KD = 15, SPLIT_X = 3.8;
  var OTHER_BR = 'Boshqa filiallar (<5)', NOANS = "Aytmaslikni afzal ko'raman", NONE_BLOCK = 'Hech narsa xalaqit bermaydi';
  var COL = { red: '#D64545', orange: '#E8883A', yellow: '#E3B93C', lgreen: '#6BBF59', green: '#1F9D55', gray: '#B8C0BB' };
  var GROUPS = [{ name: 'Ishim', n: 4 }, { name: 'Rahbar', n: 4 }, { name: 'Maosh', n: 3 }, { name: 'Jamoa', n: 4 }, { name: "O'sish", n: 4 }, { name: 'Kompaniya', n: 5 }];
  var STMT_RAW = [
    ['q_role', "Vazifalar aniq", "Vazifalarim va mendan nima kutilayotgani aniq."],
    ['q_tools', "Jihoz/resurs", "Ishimni yaxshi bajarish uchun kerakli jihoz va resurslar bor."],
    ['q_load', "Ish yuklamasi", "Ish yuklamam me'yorida, ulgura olaman."],
    ['q_sched', "Grafik", "Ish grafigim va dam olish kunlarim oldindan ma'lum va barqaror."],
    ['q_mgr_respect', "Rahbar: hurmat", "Rahbarim menga hurmat bilan munosabatda bo'ladi."],
    ['q_mgr_feedback', "Rahbar: fikr", "Rahbarim ishim haqida muntazam fikr bildiradi (nima yaxshi, nimani yaxshilash kerak)."],
    ['q_mgr_open', "Rahbar: ochiqlik", "Muammo bo'lsa, rahbarimga bemalol murojaat qila olaman."],
    ['q_mgr_fair', "Rahbar: adolat", "Rahbarim hamma xodimlarga bir xil, adolatli munosabatda."],
    ['q_pay_fair', "Maosh mosligi", "Maoshim mehnatim va mas'uliyatimga mos."],
    ['q_pay_time', "Maosh o'z vaqtida", "Maosh o'z vaqtida va to'liq beriladi."],
    ['q_bonus', "Bonus/jarima", "Bonus, mukofot va jarimalar tizimi tushunarli va adolatli."],
    ['q_team', "Hamkorlik", "Hamkasblarim bilan yaxshi hamkorlikda ishlaymiz."],
    ['q_climate', "Jamoa muhiti", "Jamoada sog'lom muhit bor (g'iybat, guruhbozlik ishimga xalaqit bermaydi)."],
    ['q_safe', "Psix. xavfsizlik", "Xato qilsam yoki fikrim boshqacha bo'lsa, qo'rqmasdan ayta olaman."],
    ['q_cross', "Bo'limlararo", "Boshqa bo'lim va filiallar bilan ishlash oson."],
    ['q_growth', "O'sish", "Bu kompaniyada o'sish (lavozim, daromad) imkoniyatini ko'raman."],
    ['q_learn', "Rivojlanish", "Kasbiy rivojlanishim uchun imkon (trening, ustoz, o'qish) beriladi."],
    ['q_recog', "E'tirof", "Yaxshi ishim sezilib, e'tirof etiladi."],
    ['q_voice', "Fikr tinglanadi", "Fikr va takliflarim tinglanadi va hisobga olinadi."],
    ['q_trust', "Rahbariyatga ishonch", "Kompaniya rahbariyatiga ishonaman."],
    ['q_info', "Ma'lumot", "Kompaniyadagi o'zgarishlar haqida o'z vaqtida xabar topaman."],
    ['q_proud', "Faxr", "Shu kompaniyada ishlashimdan faxrlanaman."],
    ['q_balance', "Muvozanat", "Ish va shaxsiy hayotim o'rtasida muvozanat bor."],
    ['q_place', "Sharoit", "Ish joyidagi sharoit (xona, jihozlar, isitish/sovutish, xavfsizlik) qulay."]
  ];
  var STMT = [];
  (function () {   // bayonotlar: kod, qisqa nom (jadval sarlavhasi), to'liq matn, guruh indeksi — tartib server ENPS_LIKERT bilan bir xil
    var gi = 0, left = GROUPS[0].n;
    STMT_RAW.forEach(function (r, i) {
      while (!left) { gi++; left = GROUPS[gi].n; }
      STMT.push({ i: i, k: r[0], name: r[1], full: r[2], g: gi }); left--;
    });
    GROUPS.forEach(function (g, gx) { g.idx = STMT.filter(function (s) { return s.g === gx; }).map(function (s) { return s.i; }); g.color = C.PAL[gx % C.PAL.length]; });
  })();
  var STAY = ['Albatta', 'Ehtimol ha', 'Bilmayman', "Ehtimol yo'q", "Yo'q"];
  var JOB = ["Yo'q", "Ba'zan o'ylayman", 'Faol qidiryapman'];
  var UNF = ["Yo'q", 'Ha', 'Aytishni xohlamayman'];
  var LEVELS = [
    { test: function (v) { return v <= -10; }, name: 'kritik', tone: 'bad', color: COL.red, rng: '≤ −10' },
    { test: function (v) { return v < 0; }, name: 'past', tone: 'warn', color: COL.orange, rng: '−10 … 0' },
    { test: function (v) { return v < 20; }, name: "o'rtacha", tone: 'warn', color: COL.yellow, rng: '0 … 20' },
    { test: function (v) { return v <= 40; }, name: 'yaxshi', tone: 'ok', color: COL.lgreen, rng: '20 … 40' },
    { test: function () { return true; }, name: "a'lo", tone: 'ok', color: COL.green, rng: '> 40' }
  ];
  var F = { period: '', branch: '' };      // filtrlar (kompaniya — umumiy yuqori panel filtri)
  var CM = { tab: 'p', q: '', limit: 40 };  // izohlar: faol tab, qidiruv, ko'rsatilgan soni

  /* ---------- Hisob-kitob yordamchilari ---------- */
  function cat(e) { return e >= 9 ? 'P' : e >= 7 ? 'A' : 'D'; }
  function nps(vals) {   // vals: 0–10 sonlar
    var n = vals.length, p = 0, a = 0, d = 0;
    vals.forEach(function (v) { var c = cat(v); if (c === 'P') p++; else if (c === 'A') a++; else d++; });
    return { n: n, p: p, a: a, d: d, pp: n ? p / n * 100 : 0, ap: n ? a / n * 100 : 0, dp: n ? d / n * 100 : 0, score: n ? (p - d) / n * 100 : null };
  }
  function enpsOf(rows) { return nps(rows.map(function (r) { return r.enps; })); }
  function svcOf(rows) { return nps(rows.filter(function (r) { return r.xizmatNps != null; }).map(function (r) { return r.xizmatNps; })); }
  function mean(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
  function stmtVals(rows, i) { return rows.map(function (r) { return r.likert[i]; }).filter(function (v) { return v != null; }); }
  function stmtStat(rows, i) { var v = stmtVals(rows, i); return { n: v.length, mean: mean(v), hi: v.length ? v.filter(function (x) { return x >= 4; }).length / v.length * 100 : null }; }
  function groupMean(rows, g) {
    var all = []; GROUPS[g].idx.forEach(function (i) { all = all.concat(stmtVals(rows, i)); });
    return all.length >= MIN_N ? mean(all) : null;
  }
  function median(a) { var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function level(v) { for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].test(v)) return LEVELS[i]; return LEVELS[4]; }
  function meanColor(m) { return m < 3 ? COL.red : m < SPLIT_X ? COL.yellow : COL.green; }
  function fs(v) { if (v == null) return '—'; var r = Math.round(v); return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r); }
  function f1(v) { return v == null ? '—' : HRG.fmtNum(v); }
  function f2(v) { return v == null ? '—' : (Math.round(v * 100) / 100).toFixed(2).replace('.', ','); }
  function pc(v) { return v == null ? '—' : Math.round(v) + '%'; }
  function share(rows, fn) { return rows.length ? rows.filter(fn).length / rows.length * 100 : 0; }
  function uniq(a) { return a.filter(function (v, i) { return v && a.indexOf(v) === i; }); }
  // «Hammasi» tanlanganda 5 tadan kam javobli kompaniya umumiy hisobdan chiqariladi:
  // aks holda «Jami» − «boshqa kompaniya» ayirmasidan uning javoblarini topib olish mumkin bo'lardi.
  function smallCos(rows) { var m = {}; rows.forEach(function (r) { m[r.kompaniya] = (m[r.kompaniya] || 0) + 1; }); return Object.keys(m).filter(function (k) { return m[k] < MIN_N; }).map(function (k) { return { k: k, n: m[k] }; }); }
  function dropSmall(rows) { if (HRG.state.company !== 'all') return rows; var s = smallCos(rows).map(function (x) { return x.k; }); return s.length ? rows.filter(function (r) { return s.indexOf(r.kompaniya) < 0; }) : rows; }
  function coRows(rows, key) { return key === 'all' ? rows : rows.filter(function (r) { return r.kompaniya === key; }); }
  function coLabel(k) { return k === 'all' ? 'Jami' : HRG.CO[k].name; }
  function coColor(k) { return k === 'all' ? '#131815' : HRG.CO[k].color; }

  /* ---------- Yangi diagramma turlari (SVG / CSS) ---------- */
  var E = {};
  // Yarim doira o'lchagich −100..+100
  E.gauge = function (score) {
    var cx = 160, cy = 150, r = 118, sw = 26, v = Math.max(-100, Math.min(100, score));
    var pt = function (val, rad) { var a = Math.PI * (1 - (val + 100) / 200); return [cx + rad * Math.cos(a), cy - rad * Math.sin(a)]; };
    var svg = S('svg', { viewBox: '0 0 320 196', class: 'gauge', role: 'img', 'aria-label': 'eNPS o\'lchagichi: ' + fs(score) + ', daraja ' + level(score).name });
    var Z = [[-100, -10, COL.red], [-10, 0, COL.orange], [0, 20, COL.yellow], [20, 40, COL.lgreen], [40, 100, COL.green]];
    Z.forEach(function (z) {
      var a = pt(z[0], r), b = pt(z[1], r);
      svg.appendChild(S('path', { d: 'M' + a[0].toFixed(2) + ' ' + a[1].toFixed(2) + ' A' + r + ' ' + r + ' 0 0 1 ' + b[0].toFixed(2) + ' ' + b[1].toFixed(2), fill: 'none', stroke: z[2], 'stroke-width': sw }));
    });
    [[-100, '−100'], [0, '0'], [100, '+100']].forEach(function (t) {
      var p = pt(t[0], r + sw / 2 + 12);
      svg.appendChild(S('text', { x: p[0].toFixed(1), y: (t[0] === 0 ? p[1] : p[1] + 4).toFixed(1), 'text-anchor': 'middle', class: 'col-sub', text: t[1] }));
    });
    var tip = pt(v, r - sw / 2 - 8);
    svg.appendChild(S('line', { x1: cx, y1: cy, x2: tip[0].toFixed(2), y2: tip[1].toFixed(2), stroke: '#131815', 'stroke-width': 4, 'stroke-linecap': 'round' }));
    svg.appendChild(S('circle', { cx: cx, cy: cy, r: 9, fill: '#131815' }));
    svg.appendChild(S('text', { x: cx, y: cy + 38, 'text-anchor': 'middle', class: 'gauge-v', text: fs(score) }));
    var wrap = h('div', { class: 'gauge-wrap' }, svg);
    var legend = h('ul', { class: 'zone-leg' });
    LEVELS.forEach(function (l) { legend.appendChild(h('li', { class: l === level(score) ? 'on' : '' }, h('i', { style: { background: l.color } }), h('span', { text: l.rng + ' ' + l.name }))); });
    wrap.appendChild(legend);
    return wrap;
  };
  // Bitta qatorli to'plangan chiziq + izoh. items: [{label, value, color, dark?}]
  E.stacked = function (items, o) {
    o = o || {};
    var total = items.reduce(function (a, b) { return a + b.value; }, 0);
    if (!total) return HRG.empty("Ma'lumot yo'q");
    var bar = h('div', { class: 'stk-bar', role: 'img', 'aria-label': (o.label || 'Taqsimot') + ': ' + items.map(function (x) { return x.label + ' ' + x.value; }).join(', ') });
    var leg = h('ul', { class: 'stk-leg' });
    items.forEach(function (it) {
      var p = it.value / total * 100;
      if (it.value) bar.appendChild(h('i', { style: { width: p + '%', background: it.color, color: it.dark ? '#131815' : '#fff' }, title: it.label + ': ' + it.value + ' (' + Math.round(p) + '%)', text: p >= 9 ? Math.round(p) + '%' : '' }));
      leg.appendChild(h('li', null, h('i', { style: { background: it.color } }), h('span', { class: 'lg-l', text: it.label }), h('b', { text: String(it.value) }), h('em', { text: Math.round(p) + '%' })));
    });
    return h('div', { class: 'stk' }, o.title ? h('div', { class: 'stk-t', text: o.title }) : null, bar, leg);
  };
  E.lines = function (labels, series) {
    var W = 520, H = 250, L = 42, Rr = 24, T = 18, B = 40, pw = W - L - Rr, ph = H - T - B;
    var vals = []; series.forEach(function (s) { s.pts.forEach(function (v) { if (v != null) vals.push(v); }); });
    if (!vals.length) return HRG.empty("Ma'lumot yetarli emas", "Har davr uchun kamida 5 ta javob kerak.");
    var lo = Math.min(-20, Math.floor(Math.min.apply(null, vals) / 10) * 10 - 10), hi = Math.max(20, Math.ceil(Math.max.apply(null, vals) / 10) * 10 + 10), step = hi - lo > 80 ? 20 : 10;
    lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
    var X = function (i) { return L + (labels.length === 1 ? pw / 2 : i * pw / (labels.length - 1)); }, Y = function (v) { return T + (hi - v) / (hi - lo) * ph; };
    var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'trend', role: 'img', 'aria-label': 'eNPS davrlar dinamikasi: ' + series.map(function (s) { return s.label + ' ' + s.pts.map(fs).join(' → '); }).join('; ') });
    for (var t = lo; t <= hi; t += step) {
      svg.appendChild(S('line', { x1: L, x2: W - Rr, y1: Y(t), y2: Y(t), stroke: t === 0 ? '#9AA39E' : '#E6EBE8', 'stroke-width': t === 0 ? 1.5 : 1 }));
      svg.appendChild(S('text', { x: L - 6, y: Y(t) + 4, 'text-anchor': 'end', class: 'col-sub', text: fs(t) === '0' ? '0' : fs(t) }));
    }
    labels.forEach(function (lb, i) { svg.appendChild(S('text', { x: X(i), y: H - 14, 'text-anchor': 'middle', class: 'col-lab', text: lb })); });
    series.forEach(function (s) {
      var pts = []; s.pts.forEach(function (v, i) { if (v != null) pts.push([X(i), Y(v), v]); });
      if (pts.length > 1) svg.appendChild(S('polyline', { points: pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '), fill: 'none', stroke: s.color, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-dasharray': s.dash || '' }));
      pts.forEach(function (p) {
        svg.appendChild(S('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 4.5, fill: s.color, stroke: '#ffffff', 'stroke-width': 1.5 }));
        svg.appendChild(S('text', { x: p[0].toFixed(1), y: (p[1] - 9).toFixed(1), 'text-anchor': 'middle', class: 'col-val', text: fs(p[2]) }));
      });
    });
    var legend = h('ul', { class: 'zone-leg trend-leg' });
    series.forEach(function (s) { legend.appendChild(h('li', null, h('i', { style: { background: s.color } }), h('span', { text: s.label }))); });
    return h('div', null, h('div', { class: 'col-wrap' }, svg), legend);
  };
  /* ---------- Sohalar bloki va «Nimani tuzatish» bloki ---------- */
  // Bir nechta bayonot bo'yicha 1–5 javoblar taqsimoti: a — rozi (4–5), m — ikkilanadi (3), d — rozi emas (1–2), foizda
  function likDist(rows, idxs) {
    var a = 0, m = 0, d = 0;
    idxs.forEach(function (i) { stmtVals(rows, i).forEach(function (v) { if (v >= 4) a++; else if (v === 3) m++; else d++; }); });
    var t = a + m + d; return t ? { t: t, a: a / t * 100, m: m / t * 100, d: d / t * 100, u: (m + d) / t * 100 } : null;
  }
  function uTone(u) { return u >= 35 ? 'r' : u >= 20 ? 'y' : 'g'; }
  var U_TXT = { r: 'Muammo', y: "E'tibor kerak", g: 'Yaxshi' };
  function distBar(ds) {
    var seg = function (p, cls, lab) { return p > 0 ? h('i', { class: cls, style: { width: p + '%' }, title: lab + ': ' + Math.round(p) + '%', text: p >= 8 ? Math.round(p) + '%' : '' }) : null; };
    return h('div', { class: 'dz-bar', role: 'img', 'aria-label': 'Rozi emas ' + Math.round(ds.d) + '%, ikkilanadi ' + Math.round(ds.m) + '%, rozi ' + Math.round(ds.a) + '%' },
      seg(ds.d, 'd', 'Rozi emas (1–2)'), seg(ds.m, 'm', 'Ikkilanadi (3)'), seg(ds.a, 'a', 'Rozi (4–5)'));
  }
  function distLegend() {
    return h('ul', { class: 'dz-leg' }, [['d', "Rozi emas (1–2 ball)"], ['m', 'Ikkilanadi (3 ball)'], ['a', 'Rozi (4–5 ball)']].map(function (x) { return h('li', null, h('i', { class: x[0] }), h('span', { text: x[1] })); }));
  }
  function sohaBlock(sel, prev, prevP) {
    var rows = [];
    GROUPS.forEach(function (g, gx) {
      var ds = likDist(sel, g.idx); if (!ds) return;
      var pm = prev.length >= MIN_N ? groupMean(prev, gx) : null, m = groupMean(sel, gx);
      var worst = null;
      g.idx.forEach(function (si) { var st = stmtStat(sel, si); if (st.n >= MIN_N && (!worst || 100 - st.hi > worst.u)) worst = { s: STMT[si], u: 100 - st.hi }; });
      rows.push({ g: g, ds: ds, m: m, dm: pm == null || m == null ? null : m - pm, worst: worst });
    });
    if (!rows.length) return HRG.empty("Ma'lumot yo'q");
    rows.sort(function (x, y) { return y.ds.u - x.ds.u; });
    var w = rows[0], b = rows[rows.length - 1];
    var head = h('div', { class: 'dz-sum ' + uTone(w.ds.u) },
      h('p', null, h('b', { text: 'Eng zaif soha — ' + w.g.name + '. ' }), 'Xodimlarning ' + pc(w.ds.u) + ' i bu soha fikrlariga to\'liq rozi emas (' + pc(w.ds.d) + ' rozi emas, ' + pc(w.ds.m) + ' ikkilanadi).' +
        (w.worst ? ' Eng ko\'p norozilik: «' + w.worst.s.full.replace(/\.$/, '') + '» — ' + pc(w.worst.u) + ' rozi emas.' : '')),
      rows.length > 1 ? h('p', null, h('b', { text: 'Eng kuchli soha — ' + b.g.name + ': ' }), pc(b.ds.a) + ' xodim rozi.') : null);
    var list = h('div', { class: 'dz-list', role: 'list' });
    rows.forEach(function (r, i) {
      var t = uTone(r.ds.u);
      list.appendChild(h('div', { class: 'dz-row', role: 'listitem' },
        h('div', { class: 'dz-name' }, h('span', { class: 'dz-n', text: String(i + 1) }), h('b', { text: r.g.name }), h('span', { class: 'hm-tag ' + t, text: U_TXT[t] })),
        distBar(r.ds),
        h('div', { class: 'dz-m' }, h('b', { text: f1(r.m) }), h('span', { text: ' / 5' }),
          r.dm == null ? null : h('small', { class: r.dm >= 0.05 ? 'up' : r.dm <= -0.05 ? 'down' : '', title: prevP + ' ga nisbatan', text: Math.abs(r.dm) < 0.05 ? ' ±0' : (r.dm > 0 ? ' ▲' : ' ▼') + f1(Math.abs(r.dm)) })),
        r.worst && r.worst.u >= 10 ? h('div', { class: 'dz-w' }, 'Eng zaif fikr: «' + r.worst.s.full.replace(/\.$/, '') + '» — ', h('b', { text: pc(r.worst.u) + ' rozi emas' })) : null));
    });
    return h('div', null, head, distLegend(), list,
      h('p', { class: 'muted hm-note', text: "«To'liq rozi emas» = 3 va undan past ball. Yaxshi: 20% dan kam; e'tibor kerak: 20–34%; muammo: 35% va undan ko'p." + (prev.length >= MIN_N ? ' ▲▼ — o\'tgan davrga (' + prevP + ') nisbatan o\'rtacha ball o\'zgarishi.' : '') }));
  }
  // Har bir fikr: rozi bo'lmaganlar (1–3) va rozilar (4–5) eNPS i. Taxminiy o'sish = rozi bo'lmaganlar ulushi × (rozilar eNPS − rozi bo'lmaganlar eNPS)
  function fixBlock(sel) {
    var items = [];
    STMT.forEach(function (s) {
      var fav = [], non = [];
      sel.forEach(function (r) { var v = r.likert[s.i]; if (v == null) return; (v >= 4 ? fav : non).push(r.enps); });
      var t = fav.length + non.length; if (t < MIN_N) return;
      var it = { s: s, u: non.length / t * 100, eF: null, eN: null, score: null };
      if (fav.length >= MIN_N && non.length >= MIN_N) { it.eF = nps(fav).score; it.eN = nps(non).score; it.score = it.u * Math.max(0, it.eF - it.eN); }
      items.push(it);
    });
    if (items.length < 4) return HRG.empty("Tahlil uchun ma'lumot yetarli emas");
    items.sort(function (a, b) { return (b.score == null ? -1 : b.score) - (a.score == null ? -1 : a.score) || b.u - a.u; });
    var maxS = Math.max.apply(null, items.map(function (x) { return x.score || 0; })) || 1;
    var gaps = items.filter(function (x) { return x.eF != null; }).map(function (x) { return x.eF - x.eN; }), gMed = gaps.length ? median(gaps) : 0;
    items.forEach(function (x, i) {   // ustuvorlik: eng muhim 3 tasi — birinchi navbat, keyingi 3 tasi — reja; past ulush + kuchli ta'sir — kuchli tomon
      var rel = (x.score || 0) / maxS;
      x.rel = rel;
      x.st = x.u >= 15 && rel >= 0.25 && i < 3 ? ['r', 'Birinchi navbatda'] : x.u >= 15 && rel >= 0.25 && i < 6 ? ['y', "Rejaga qo'shing"]
        : x.u <= 15 && (x.eF == null || x.eF - x.eN >= gMed) ? ['g', 'Kuchli tomon — saqlang'] : x.u >= 25 ? ['na', 'Keyingi bosqich'] : ['na', 'Hozircha shart emas'];
    });
    var top = items.filter(function (x) { return x.st[0] === 'r'; });
    var keep = items.filter(function (x) { return x.st[0] === 'g'; }).slice(0, 3);
    var head = h('div', { class: 'dz-sum ' + (top.length ? 'r' : 'g') },
      top.length ? [h('p', null, h('b', { text: 'Birinchi navbatda shu ' + top.length + ' ta masala bilan ishlang:' })),
        h('ol', null, top.map(function (x) { return h('li', null, h('b', { text: x.s.full.replace(/\.$/, '') }), h('span', { class: 'muted', text: ' — ' + GROUPS[x.s.g].name + '. ' + pc(x.u) + " xodim rozi emas; ularda eNPS " + fs(x.eN) + ', rozilarda ' + fs(x.eF) + '.' })); }))]
        : h('p', null, h('b', { text: "Jiddiy muammo ko'rinmayapti. " }), "Hech bir fikrga xodimlarning 15% dan ko'pi rozi emas yoki bu eNPS ga sezilarli ta'sir qilmayapti."),
      keep.length ? h('p', { class: 'keep' }, h('b', { text: 'Kuchli tomonlar (saqlab qoling): ' }), keep.map(function (x) { return x.s.name; }).join(', ') + '.') : null);
    var tbl = h('table', { class: 'fx' });
    tbl.appendChild(h('thead', null, h('tr', null, h('th', { text: '#' }), h('th', { text: 'Fikr' }), h('th', { text: "Rozi emas (1–3)" }), h('th', { title: "Shu fikrga rozi bo'lmaganlar va rozi bo'lganlar orasidagi eNPS", text: 'eNPS: rozi emas → rozi' }), h('th', { title: "Rozi bo'lmaganlar ulushi × eNPS farqi (eng yuqorisiga nisbatan)", text: 'Ustuvorlik' }), h('th', { text: 'Xulosa' }))));
    var tb = h('tbody'), LIM = 8;
    items.forEach(function (x, i) {
      var st = x.st, u = Math.round(x.u);
      tb.appendChild(h('tr', { class: i >= LIM ? 'fx-more' : '', hidden: i >= LIM ? true : null },
        h('td', { class: 'fx-i', text: String(i + 1) }),
        h('td', { class: 'fx-s' }, h('span', { text: x.s.full.replace(/\.$/, '') }), h('small', null, h('i', { style: { background: GROUPS[x.s.g].color } }), GROUPS[x.s.g].name)),
        h('td', { class: 'fx-u' }, h('span', { class: 'fx-bar' }, h('i', { class: uTone(x.u), style: { width: Math.max(2, u) + '%' } })), h('b', { text: u + '%' })),
        h('td', { class: 'fx-e' }, x.eN == null ? h('span', { class: 'muted', title: "Har guruhda kamida 5 javob kerak", text: 'javob kam' }) : [h('span', { class: 'neg', text: fs(x.eN) }), ' → ', h('span', { class: 'pos', text: fs(x.eF) })]),
        h('td', { class: 'fx-g' }, x.score == null ? '—' : h('span', { class: 'fx-bar p' }, h('i', { style: { width: Math.max(3, Math.round(x.rel * 100)) + '%' } }))),
        h('td', null, h('span', { class: 'hm-tag ' + st[0], text: st[1] }))));
    });
    tbl.appendChild(tb);
    var more = items.length > LIM ? h('button', { type: 'button', class: 'btn ghost sm fx-btn', text: 'Barcha ' + items.length + ' ta fikrni ko\'rsatish', onclick: function () {
      var open = more.getAttribute('data-open') === '1';
      tb.querySelectorAll('.fx-more').forEach(function (tr) { tr.hidden = open; });
      more.setAttribute('data-open', open ? '0' : '1'); more.textContent = open ? 'Barcha ' + items.length + ' ta fikrni ko\'rsatish' : 'Faqat birinchi ' + LIM + ' tasini ko\'rsatish';
    } }) : null;
    return h('div', null, head, h('div', { class: 'hm-wrap' }, tbl), more,
      h('p', { class: 'muted hm-note', text: "Qanday o'qiladi: «−10 → +55» — shu fikrga rozi bo'lmagan xodimlarda eNPS −10, rozi bo'lganlarda +55. Farq qanchalik katta bo'lsa, bu masala xodimning kompaniyani tavsiya qilishiga shunchalik kuchli ta'sir qiladi. Ustuvorlik = rozi bo'lmaganlar ulushi × shu farq: ko'pchilikka tegadigan va ta'siri kuchli masalalar tepada. Bu bog'liqlik, sababni to'liq isbotlamaydi, lekin qayerdan boshlashni ko'rsatadi. Har guruhda kamida 5 javob bo'lmasa, eNPS ko'rsatilmaydi." }));
  }

  function copyText(t) {
    var done = function () { HRG.toast('Havola nusxalandi'); };
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done, function () { fallbackCopy(t); done(); }); return; }
    fallbackCopy(t); done();
  }
  function fallbackCopy(t) {
    var ta = h('textarea', { 'aria-hidden': 'true', style: { position: 'fixed', left: '-9999px', top: '0' } }); ta.value = t; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { } ta.remove();
  }
  function emptyState(ready) {
    var links = [['Umumiy havola', 'https://nmzd.uz/enps/'], ['Savod uchun', 'https://nmzd.uz/enps/?k=savod'], ['Avto Akbar uchun', 'https://nmzd.uz/enps/?k=avtoakbar']];
    var box = h('div', { class: 'enps-empty' }, HRG.empty('Hali javoblar yo\'q. So\'rovnoma havolasi: nmzd.uz/enps/', ready ? "Birinchi javoblar kelgach, dashboard shu yerda paydo bo'ladi." : "Xodimlar jadvalida «eNPS» varag'i hali yaratilmagan: so'rovnomaga birinchi javob kelganda u o'zi paydo bo'ladi."));
    var list = h('div', { class: 'enps-links' });
    links.forEach(function (l) {
      list.appendChild(h('div', { class: 'enps-link' }, h('div', null, h('b', { text: l[0] }), h('a', { href: l[1], target: '_blank', rel: 'noopener', text: l[1].replace('https://', '') })),
        HRG.btn('Nusxalash', 'sm', function () { copyText(l[1]); })));
    });
    box.appendChild(list);
    return h('section', { class: 'chart-card wide' }, box);
  }

  /* ---------- Ochiq izohlar ---------- */
  var TURI = { blockers: 'Xalaqit beradi (boshqa)', retainers: 'Ushlab turadi (boshqa)' };
  // Har bir izoh qaysi savolga javob ekani (formadagi savol matni)
  var Q_OF = {
    extra: "Yana qo'shimcha fikr yoki taklifingiz bormi?",
    blockers: "Ishingizga yana nima xalaqit beryapti? («Boshqa» variantini tanlab yozgan)",
    retainers: "Sizni kompaniyada yana nima ushlab turadi? («Boshqa» variantini tanlab yozgan)"
  };
  var CM_TABS = [
    { id: 'p', label: 'Nima yoqadi', who: "Kompaniyani 9–10 ball bilan tavsiya qilgan xodimlar", q: "Sizga eng ko'p nima yoqadi?", test: function (c) { return c.turi === 'reason' && c.toifa === 'Promoter'; } },
    { id: 'a', label: 'Nima yetishmaydi', who: "7–8 ball bergan xodimlar", q: "10 ball qo'yishingiz uchun nima yetishmayapti?", test: function (c) { return c.turi === 'reason' && c.toifa === 'Passiv'; } },
    { id: 'd', label: "Nimadan norozi", who: "0–6 ball bergan (norozi) xodimlar", q: "Asosiy sabab nima? Nimani o'zgartirish kerak?", test: function (c) { return c.turi === 'reason' && c.toifa === 'Detractor'; } },
    { id: 'c', label: "Birinchi o'zgarish", who: 'Barcha xodimlar (ixtiyoriy savol)', q: "Agar kompaniya rahbari bo'lsangiz, birinchi navbatda nimani o'zgartirardingiz?", test: function (c) { return c.turi === 'change'; } },
    { id: 'k', label: 'Nimani saqlash kerak', who: 'Barcha xodimlar (ixtiyoriy savol)', q: "Kompaniyada nima yaxshi — nimani albatta saqlab qolish kerak?", test: function (c) { return c.turi === 'keep'; } },
    { id: 'u', label: 'Adolatsizlik', who: "«So'nggi 6 oyda haqorat, kamsitish, bosim yoki adolatsizlikka duch keldingizmi?» savoliga «Ha» deganlar", q: "Xohlasangiz, nima bo'lganini qisqacha yozing", test: function (c) { return c.turi === 'unfair'; } },
    { id: 'x', label: "Qo'shimcha", who: 'Barcha xodimlar (ixtiyoriy)', q: null, test: function (c) { return c.turi === 'extra' || c.turi === 'blockers' || c.turi === 'retainers'; } }
  ];
  function commentCard(c) {
    return h('article', { class: 'cm-card' }, h('div', { class: 'cm-top' }, c.kompaniya ? HRG.coChips([c.kompaniya]) : h('span', { class: 'cm-tag', title: "Bu kompaniyadan 5 tadan kam javob bor", text: 'Kompaniya yashirin' }), h('span', { class: 'muted', text: c.davr })), Q_OF[c.turi] ? h('div', { class: 'cm-q' }, 'Savol: ', h('span', { text: Q_OF[c.turi] })) : null, h('p', { text: '«' + c.matn + '»' }));
  }
  function commentsBody(list) {
    var byTab = {}; CM_TABS.forEach(function (t) { byTab[t.id] = list.filter(t.test); });
    var tabs = h('div', { class: 'cm-tabs', role: 'tablist' }), body = h('div', { class: 'cm-list' }), more = h('div', { class: 'cm-more' });
    var qbox = h('div', { class: 'cm-qbox' });
    var search = h('input', { type: 'search', placeholder: 'Izohlardan qidirish…', 'aria-label': 'Izohlardan qidirish', value: CM.q, oninput: function () { CM.q = search.value; CM.limit = 40; draw(); } });
    function draw() {
      HRG.$$('button', tabs).forEach(function (b) { var on = b.getAttribute('data-id') === CM.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      HRG.clear(body); HRG.clear(more); HRG.clear(qbox);
      var tab = CM_TABS.filter(function (x) { return x.id === CM.tab; })[0];
      if (tab.q) qbox.appendChild(h('div', { class: 'cm-qmain' }, h('small', { text: 'Savol' }), h('b', { text: tab.q })));
      else qbox.appendChild(h('div', { class: 'cm-qmain' }, h('small', { text: 'Savol' }), h('b', { text: "Bu yerda bir nechta savolga javoblar bor — har bir izohda uning savoli yozilgan" })));
      qbox.appendChild(h('div', { class: 'cm-who muted', text: 'Kim javob bergan: ' + tab.who }));
      var q = HRG.norm(CM.q).trim(), items = byTab[CM.tab].filter(function (c) { return !q || HRG.norm(c.matn).indexOf(q) >= 0; });
      if (!items.length) { body.appendChild(HRG.empty(q ? 'Qidiruv bo\'yicha izoh topilmadi' : 'Bu bo\'limda izoh yo\'q')); return; }
      items.slice(0, CM.limit).forEach(function (c) { body.appendChild(commentCard(c)); });
      if (items.length > CM.limit) more.appendChild(HRG.btn('Yana ko\'rsatish (' + (items.length - CM.limit) + ')', 'sm', function () { CM.limit += 40; draw(); }));
    }
    CM_TABS.forEach(function (t) {
      tabs.appendChild(h('button', { type: 'button', role: 'tab', 'data-id': t.id, onclick: function () { CM.tab = t.id; CM.limit = 40; draw(); } }, t.label, h('em', { text: String(byTab[t.id].length) })));
    });
    draw();
    // PDF uchun: har tabdan 5 tagacha (ekranda yashirin; .pdf-root ichida ko'rinadi)
    var pdf = h('div', { class: 'cm-pdf' });
    CM_TABS.forEach(function (t) {
      var arr = byTab[t.id].slice(0, 5); if (!arr.length) return;
      pdf.appendChild(h('h4', { text: t.label + ' (' + byTab[t.id].length + ' ta izohdan ' + arr.length + ' tasi)' }));
      pdf.appendChild(h('p', { class: 'muted', text: (t.q ? 'Savol: «' + t.q + '» · ' : '') + t.who }));
      pdf.appendChild(h('ul', null, arr.map(function (c) { return h('li', null, h('b', { text: (HRG.CO[c.kompaniya] ? HRG.CO[c.kompaniya].name : 'Kompaniya yashirin') + ': ' }), (Q_OF[c.turi] ? '[' + Q_OF[c.turi] + '] ' : '') + c.matn); })));
    });
    return h('div', null, h('div', { class: 'cm-live' }, h('div', { class: 'cm-bar' }, tabs, search), qbox, body, more), pdf);
  }


  /* ---------- Savod va Avto Akbar: sohalar taqqoslanishi (dumbbell) ---------- */
  var READ = { q_role: 'Vazifalar aniq', q_tools: 'Jihoz va resurslar yetarli', q_load: "Ish yuklamasi me'yorida", q_sched: 'Ish grafigi barqaror', q_mgr_respect: 'Rahbar hurmat qiladi', q_mgr_feedback: 'Rahbar ish haqida fikr bildiradi', q_mgr_open: 'Rahbarga bemalol murojaat qiladi', q_mgr_fair: 'Rahbar hammaga adolatli', q_pay_fair: 'Maosh mehnatga mos', q_pay_time: "Maosh o'z vaqtida beriladi", q_bonus: 'Bonus va jarima adolatli', q_team: 'Hamkasblar bilan hamkorlik', q_climate: "Jamoada sog'lom muhit", q_safe: "Xatoni qo'rqmay ayta oladi", q_cross: "Bo'limlararo ishlash oson", q_growth: "O'sish imkoniyati", q_learn: 'Kasbiy rivojlanish (trening, ustoz)', q_recog: "Yaxshi ish e'tirof etiladi", q_voice: 'Fikr va takliflar tinglanadi', q_trust: 'Rahbariyatga ishonch', q_info: "O'zgarishlardan o'z vaqtida xabar topadi", q_proud: 'Kompaniyada ishlashdan faxrlanadi', q_balance: 'Ish va shaxsiy hayot muvozanati', q_place: 'Ish joyi sharoiti' };
  function dumbbell(rs, ra, all) {
    var f1x = function (v) { return v.toFixed(1).replace('.', ','); };
    var items = [];
    STMT.forEach(function (s, i) {
      var a = stmtStat(rs, i), b = stmtStat(ra, i), t = stmtStat(all, i);
      if (a.n < MIN_N || b.n < MIN_N) return;
      items.push({ name: READ[s.k] || s.name, full: s.full, s: a.mean, a: b.mean, t: t.mean });
    });
    if (!items.length) return HRG.empty("Taqqoslash uchun javoblar yetarli emas");
    items.sort(function (x, y) { return x.t - y.t; });
    var lo = Math.min(3, Math.floor(Math.min.apply(null, items.map(function (x) { return Math.min(x.s, x.a); })) * 2) / 2), hi = 5;
    var x0 = 300, x1 = 700, y0 = 70, rh = 22, H = y0 + items.length * rh + 16;
    var X = function (v) { return x0 + (v - lo) / (hi - lo) * (x1 - x0); };
    var cS = HRG.CO.savod.color, cA = HRG.CO.avto.color;
    var svg = S('svg', { viewBox: '0 0 760 ' + H, class: 'dmb', role: 'img', 'aria-label': 'Savod va Avto Akbar sohalar bo\'yicha taqqoslanishi' });
    // legenda
    svg.appendChild(S('circle', { cx: 306, cy: 22, r: 5, fill: cS }));
    svg.appendChild(S('text', { x: 316, y: 26, class: 'dmb-lg', text: 'Savod' }));
    svg.appendChild(S('circle', { cx: 376, cy: 22, r: 5, fill: cA }));
    svg.appendChild(S('text', { x: 386, y: 26, class: 'dmb-lg', text: 'Avto Akbar' }));
    if (lo < 3.8) { svg.appendChild(S('rect', { x: 470, y: 16, width: 14, height: 12, fill: '#D64545', 'fill-opacity': 0.12 })); svg.appendChild(S('text', { x: 490, y: 26, class: 'dmb-lg', text: "3,8 dan past — e'tibor kerak" })); }
    // zona va o'q
    if (lo < 3.8) svg.appendChild(S('rect', { x: X(lo), y: y0 - 14, width: X(3.8) - X(lo), height: items.length * rh + 6, fill: '#D64545', 'fill-opacity': 0.06 }));
    for (var v = lo; v <= hi + 1e-9; v += 0.5) {
      svg.appendChild(S('line', { x1: X(v), x2: X(v), y1: y0 - 14, y2: y0 + items.length * rh - 8, stroke: '#E3E7E5' }));
      svg.appendChild(S('text', { x: X(v), y: y0 - 22, 'text-anchor': 'middle', class: 'dmb-ax', text: f1x(v) }));
    }
    items.forEach(function (it, i) {
      var y = y0 + i * rh, big = Math.abs(it.a - it.s) >= 0.5, mn = Math.min(it.s, it.a), mx = Math.max(it.s, it.a);
      var g = S('g', { class: 'dmb-row' });
      g.appendChild(S('title', { text: it.full + ' — Savod: ' + f1x(it.s) + ', Avto Akbar: ' + f1x(it.a) }));
      g.appendChild(S('text', { x: x0 - 12, y: y + 4, 'text-anchor': 'end', class: 'dmb-lab' + (big ? ' big' : ''), text: it.name }));
      g.appendChild(S('line', { x1: X(mn), x2: X(mx), y1: y, y2: y, stroke: '#C3C8C5', 'stroke-width': 3 }));
      g.appendChild(S('circle', { cx: X(it.s), cy: y, r: 5.5, fill: cS }));
      g.appendChild(S('circle', { cx: X(it.a), cy: y, r: 5.5, fill: cA }));
      if (big) {
        var lowC = it.s < it.a ? cS : cA, highC = it.s < it.a ? cA : cS;
        g.appendChild(S('text', { x: X(mn) - 10, y: y + 4, 'text-anchor': 'end', class: 'dmb-v', fill: lowC, text: f1x(mn) }));
        g.appendChild(S('text', { x: X(mx) + 10, y: y + 4, class: 'dmb-v', fill: highC, text: f1x(mx) }));
      }
      svg.appendChild(g);
    });
    var gaps = items.filter(function (x) { return Math.abs(x.a - x.s) >= 0.5; }).sort(function (x, y) { return Math.abs(y.a - y.s) - Math.abs(x.a - x.s); }).slice(0, 3).map(function (x) { return x.name.toLowerCase() + ' (' + (x.s < x.a ? 'Savod' : 'Avto Akbar') + ' orqada)'; });
    var note = gaps.length ? 'Eng katta farqlar: ' + gaps.join(', ') + '.' : "Kompaniyalar o'rtasida 0,5 balldan katta farq yo'q.";
    return h('div', null, h('div', { class: 'dmb-wrap' }, svg), h('p', { class: 'muted hm-note', text: note + " «Bilmayman» javoblari va 5 tadan kam javobli fikrlar hisobga olinmaydi." }));
  }

  /* ---------- Asosiy chizish ---------- */
  function paint(content, D, pdf) {
    HRG.clear(content);
    var all = D.rows;
    if (!all.length) { content.appendChild(emptyState(D.ready)); pdf.disabled = true; return; }
    var P = F.period, periods = uniq(all.map(function (r) { return r.davr; })).sort();
    var base = all.filter(function (r) { return HRG.coOk(r.kompaniya); });
    var brOk = function (r) { return !F.branch || r.filial === F.branch; };
    var sel0 = base.filter(function (r) { return r.davr === P && brOk(r); });
    var hiddenCos = HRG.state.company === 'all' ? smallCos(sel0) : [];
    var sel = dropSmall(sel0), n = sel.length;
    if (n < MIN_N) {
      pdf.disabled = true;
      content.appendChild(h('div', { class: 'notice warn', role: 'status' }, n ? [h('b', { text: "Anonimlik uchun 5 tadan kam javobli guruh ko'rsatilmaydi. " }), 'Tanlangan guruhda ' + n + ' ta javob bor — boshqa davr, kompaniya yoki filialni tanlang.'] : [h('b', { text: "Tanlangan filtr bo'yicha javoblar yo'q. " }), "Boshqa davr, kompaniya yoki filialni tanlang."]));
      return;
    }
    pdf.disabled = false;
    if (hiddenCos.length) {
      var hn = hiddenCos.map(function (x) { return HRG.CO[x.k].name + ' (' + x.n + ' ta javob)'; }).join(', ');
      var shown = ['savod', 'avto'].filter(function (k) { return coRows(sel, k).length; }).map(coLabel).join(', ');
      content.appendChild(h('div', { class: 'notice warn', role: 'status' }, h('b', { text: 'Diqqat: ' + hn + " — 5 tadan kam javob, shuning uchun hisobga olinmadi. " }), "Barcha raqamlar faqat " + shown + " bo'yicha. Sabab: kam javobli kompaniyani «Jami»ga qo'shsak, «Jami»dan boshqa kompaniyani ayirib, o'sha xodimlarning javobini bilib olish mumkin bo'lardi."));
    }
    var pi = periods.indexOf(P), prevP = pi > 0 ? periods[pi - 1] : '';
    var prev = prevP ? dropSmall(base.filter(function (r) { return r.davr === prevP && brOk(r); })) : [];
    var E0 = enpsOf(sel), lv = level(E0.score), E1 = prev.length >= MIN_N ? enpsOf(prev) : null;
    var delta = E1 ? Math.round(E0.score) - Math.round(E1.score) : null;
    var svc = svcOf(sel), sv = svc.n >= MIN_N ? svc : null;
    var stay = share(sel.filter(function (r) { return r.stay; }), function (r) { return r.stay === 'Albatta' || r.stay === 'Ehtimol ha'; });
    var leave = share(sel, function (r) { return r.job === 'Faol qidiryapman'; });
    var noStay = share(sel, function (r) { return r.stay === "Ehtimol yo'q" || r.stay === "Yo'q"; });
    var unfair = share(sel, function (r) { return r.unfair === 'Ha'; });
    var gm = GROUPS.map(function (g, gx) { return { label: g.name, value: groupMean(sel, gx), g: gx }; });
    var grid = HRG.dashGrid(), add = function (title, body, o) { var c = C.card(title, body, o); grid.appendChild(c); return c; };

    /* 1. Xulosa */
    var items = [];
    items.push({ tone: lv.tone === 'ok' && delta != null && delta <= -5 ? 'warn' : lv.tone, label: 'eNPS darajasi:',
      text: fs(E0.score) + " — «" + lv.name + "» daraja (" + n + ' ta javob). ' + (delta == null ? "O'tgan davr bilan solishtirib bo'lmaydi." : delta === 0 ? "O'tgan davrga (" + prevP + ") nisbatan o'zgarmadi." : "O'tgan davrga (" + prevP + ') nisbatan ' + (delta > 0 ? '+' : '−') + Math.abs(delta) + ' ball ' + (delta > 0 ? 'oshdi.' : 'pasaydi.')) });
    var ranked = gm.filter(function (x) { return x.value != null; }).sort(function (a, b) { return b.value - a.value; });
    if (ranked.length >= 4) {
      var strong = ranked.slice(0, 2), weak = ranked.slice(-2).reverse(), lows = [];
      STMT.forEach(function (s) { var st = stmtStat(sel, s.i); if (st.n >= MIN_N) lows.push({ s: s, m: st.mean }); });
      lows.sort(function (a, b) { return a.m - b.m; });
      items.push({ tone: weak[0].value < 3 ? 'bad' : weak[0].value < SPLIT_X ? 'warn' : 'ok', label: 'Sohalar:',
        text: 'eng kuchli — ' + strong.map(function (x) { return x.label + ' (' + f1(x.value) + ')'; }).join(', ') + '; eng zaif — ' + weak.map(function (x) { return x.label + ' (' + f1(x.value) + ')'; }).join(', ') + '.' + (lows.length ? ' Eng past bayonot: «' + lows[0].s.name + '» (' + f1(lows[0].m) + ').' : '') });
    }
    var bc = {}; sel.forEach(function (r) { r.blockers.forEach(function (b) { if (b !== NONE_BLOCK && b !== 'Boshqa') bc[b] = (bc[b] || 0) + 1; }); });
    var bTop = Object.keys(bc).sort(function (a, b) { return bc[b] - bc[a]; })[0];
    items.push(bTop ? { tone: bc[bTop] / n * 100 >= 40 ? 'bad' : bc[bTop] / n * 100 >= 20 ? 'warn' : 'ok', label: 'Asosiy muammo:', text: '«' + bTop + '» — xodimlarning ' + pc(bc[bTop] / n * 100) + ' i ishga xalaqit beradi deb belgilagan.' }
      : { tone: 'ok', label: 'Asosiy muammo:', text: "ishga xalaqit beruvchi omillar deyarli ko'rsatilmagan." });
    items.push({ tone: leave >= 15 || noStay >= 30 ? 'bad' : leave >= 8 || noStay >= 15 ? 'warn' : 'ok', label: 'Ketish xavfi:',
      text: pc(leave) + " xodim faol ish qidirmoqda, " + pc(noStay) + " xodim 1 yildan keyin bu yerda qolmasligi mumkin («Ehtimol yo'q» / «Yo'q»)." });
    items.push({ tone: unfair >= 10 ? 'bad' : unfair >= 5 ? 'warn' : 'ok', label: 'Adolatsizlik:',
      text: unfair >= 10 ? pc(unfair) + ' xodim adolatsizlik holati borligini bildirgan — sabablarini tekshirish zarur.' : unfair > 0 ? pc(unfair) + " xodim adolatsizlik holati borligini bildirgan." : 'adolatsizlik haqida xabar kelmagan.' });
    if (HRG.state.company === 'all') {
      var cs = enpsOf(coRows(sel, 'savod')), ca = enpsOf(coRows(sel, 'avto'));
      if (cs.n >= MIN_N && ca.n >= MIN_N) {
        var dif = Math.round(cs.score) - Math.round(ca.score), ad = Math.abs(dif);
        items.push({ tone: ad >= 20 ? 'bad' : ad >= 10 ? 'warn' : 'ok', label: 'Kompaniyalar:',
          text: ad === 0 ? 'Savod (' + fs(cs.score) + ') va Avto Akbar (' + fs(ca.score) + ") bir xil natija ko'rsatdi." : (dif > 0 ? 'Savod' : 'Avto Akbar') + ' ' + (dif > 0 ? 'Avto Akbar' : 'Savod') + 'dan ' + ad + ' ball yuqori (Savod ' + fs(cs.score) + ', Avto Akbar ' + fs(ca.score) + ').' });
      }
    }
    var sum = h('ul', { class: 'enps-sum' });
    items.forEach(function (it) { sum.appendChild(h('li', null, h('i', { class: 'sd ' + it.tone, 'aria-hidden': 'true' }), h('span', null, h('b', { text: it.label + ' ' }), it.text))); });
    content.appendChild(C.card('Xulosa', sum, { wide: true, sub: 'Davr: ' + P + ' · avtomatik, qoidaga asoslangan xulosa' }));

    /* 2. KPI */
    var kp = h('div', { class: 'kpis' });
    var kBig = C.kpi('eNPS', fs(E0.score), delta == null ? "o'tgan davr yo'q" : (delta > 0 ? '▲ +' : delta < 0 ? '▼ −' : '= ') + Math.abs(delta) + ' (' + prevP + ' ga nisbatan)', { tone: lv.tone === 'ok' ? 'good' : lv.tone });
    kBig.classList.add('kpi-big'); HRG.$('.kpi-v', kBig).style.color = lv.color; kp.appendChild(kBig);
    kp.appendChild(C.kpi('Javoblar soni', String(n), P));
    kp.appendChild(C.kpi('Promoter', pc(E0.pp), E0.p + ' ta (9–10)', { tone: 'good' }));
    kp.appendChild(C.kpi('Passiv', pc(E0.ap), E0.a + ' ta (7–8)'));
    kp.appendChild(C.kpi('Detractor', pc(E0.dp), E0.d + ' ta (0–6)', { tone: E0.dp >= 30 ? 'bad' : '' }));
    kp.appendChild(C.kpi('Xizmat NPS', sv ? fs(sv.score) : '—', sv ? "o'rtacha " + f1(mean(sel.filter(function (r) { return r.xizmatNps != null; }).map(function (r) { return r.xizmatNps; }))) : "yetarli javob yo'q"));
    kp.appendChild(C.kpi('1 yildan keyin qoladi', pc(stay), 'Albatta + Ehtimol ha', { tone: stay < 50 ? 'bad' : stay < 70 ? 'warn' : 'good' }));
    kp.appendChild(C.kpi('Ketish xavfi', pc(leave), 'faol ish qidiryapman', { tone: leave >= 15 ? 'bad' : leave >= 8 ? 'warn' : 'good' }));
    content.appendChild(kp); content.appendChild(grid);

    /* 3. O'lchagich, 4. Ballar taqsimoti */
    add('eNPS o\'lchagich', E.gauge(E0.score), { sub: 'Daraja: ' + lv.name + ' · ' + P });
    var dist = []; for (var s0 = 0; s0 <= 10; s0++) dist.push({ label: String(s0), value: sel.filter(function (r) { return r.enps === s0; }).length, color: s0 <= 6 ? COL.red : s0 <= 8 ? COL.yellow : COL.green });
    var distBody = h('div', null, C.columns(dist, { pctLabels: true, label: 'eNPS ballari taqsimoti', slot: 40, keepZero: true }),
      E.stacked([{ label: 'Detractor (0–6)', value: E0.d, color: COL.red }, { label: 'Passiv (7–8)', value: E0.a, color: COL.yellow, dark: true }, { label: 'Promoter (9–10)', value: E0.p, color: COL.green }], { label: 'Toifalar', title: 'Toifalar' }));
    add('0–10 ballar taqsimoti', distBody, { sub: '«Xodim bu yerda ishlashni do\'stiga tavsiya qiladimi?»' });

    /* 5. Kompaniyalar taqqoslash (faqat «Hammasi») */
    var showCmp = HRG.state.company === 'all';
    if (showCmp) {
      var cmp = h('div', { class: 'cmp' });
      ['savod', 'avto'].forEach(function (k) {
        var rr = coRows(sel, k), e = enpsOf(rr), s = svcOf(rr), ok = e.n >= MIN_N, l = ok ? level(e.score) : null;
        var box = h('div', { class: 'cmp-box', style: { 'border-top-color': HRG.CO[k].color } }, h('h4', { text: HRG.CO[k].name }));
        var hid = hiddenCos.filter(function (x) { return x.k === k; })[0];
        if (!ok) { box.appendChild(h('p', { class: 'muted', text: hid ? hid.n + " ta javob — 5 tadan kam, anonimlik uchun ko'rsatilmaydi" : "Javoblar yo'q" })); cmp.appendChild(box); return; }
        box.appendChild(h('div', { class: 'cmp-v', style: { color: l.color }, text: fs(e.score) }));
        box.appendChild(h('div', { class: 'cmp-s muted', text: 'eNPS · ' + e.n + ' ta javob' }));
        box.appendChild(h('dl', { class: 'cmp-dl' }, h('dt', { text: 'Xizmat NPS' }), h('dd', { text: s.n >= MIN_N ? fs(s.score) : '—' }), h('dt', { text: 'Promoter' }), h('dd', { text: pc(e.pp) }), h('dt', { text: 'Passiv' }), h('dd', { text: pc(e.ap) }), h('dt', { text: 'Detractor' }), h('dd', { text: pc(e.dp) })));
        box.appendChild(E.stacked([{ label: 'Detractor', value: e.d, color: COL.red }, { label: 'Passiv', value: e.a, color: COL.yellow, dark: true }, { label: 'Promoter', value: e.p, color: COL.green }], { label: HRG.CO[k].name }));
        cmp.appendChild(box);
      });
      add('Kompaniyalar taqqoslash', cmp, { sub: P });
    }

    /* 6. Davrlar dinamikasi */
    var keys = HRG.state.company === 'all' ? ['savod', 'avto', 'all'] : [HRG.state.company];
    var trendBody;
    if (periods.length < 2) trendBody = HRG.empty("Dinamika ikkinchi so'rovdan keyin ko'rinadi");
    else trendBody = E.lines(periods, keys.map(function (k) {
      return { key: k, label: coLabel(k), color: coColor(k), dash: k === 'all' ? '6 4' : '', pts: periods.map(function (p) { var rr = coRows(k === 'all' ? dropSmall(all.filter(function (r) { return r.davr === p && brOk(r) && HRG.coOk(r.kompaniya); })) : all.filter(function (r) { return r.davr === p && brOk(r); }), k); return rr.length >= MIN_N ? enpsOf(rr).score : null; }) };
    }));
    add('Davrlar dinamikasi', trendBody, { sub: 'eNPS davrlar bo\'yicha' + (F.branch ? ' · ' + F.branch : ''), wide: !showCmp });

    /* 7. Sohalar bo'yicha baholar (heatmap) */
    var TONE_TXT = { g: 'Yaxshi', y: "E'tibor kerak", r: 'Muammo' };   // rang — to'liq rozi bo'lmaganlar (1–3 ball) ulushi bo'yicha, o'rtacha ball emas
    var cols = (HRG.state.company === 'all' ? ['savod', 'avto'] : [HRG.state.company]).filter(function (k) { return coRows(sel, k).length >= MIN_N; });
    if (HRG.state.company === 'all' && cols.length > 1) cols.push('all');
    if (!cols.length) cols = [HRG.state.company === 'all' ? 'all' : HRG.state.company];
    var colRows = cols.map(function (k) { return coRows(sel, k); });
    var tbl = h('table', { class: 'hm' });
    tbl.appendChild(h('thead', null, h('tr', null, h('th', { text: 'Xodimlar shu fikrga qanchalik qo\'shiladi?' }), cols.map(function (k, ci) { return h('th', { class: 'hm-ch' }, h('span', { style: { color: coColor(k) }, text: coLabel(k) }), h('small', { text: colRows[ci].length + ' ta javob' })); }))));
    var tb = h('tbody');
    GROUPS.forEach(function (g, gx) {
      tb.appendChild(h('tr', { class: 'hm-g' }, h('td', null, h('i', { style: { background: g.color } }), g.name), cols.map(function (k, ci) {
        var m = groupMean(colRows[ci], gx), ds = likDist(colRows[ci], g.idx), t = ds ? uTone(ds.u) : 'g';
        return h('td', { class: 'hm-gm' }, m == null || !ds ? '' : h('span', { class: 'hm-tag ' + t, title: pc(ds.u) + ' to\'liq rozi emas', text: 'O\'rtacha ' + f1(m) + ' · ' + pc(ds.a) + ' rozi · ' + TONE_TXT[t] }));
      })));
      g.idx.forEach(function (si) {
        var s = STMT[si];
        tb.appendChild(h('tr', null, h('th', { class: 'hm-s', scope: 'row' }, h('span', { class: 'hm-full', text: s.full.replace(/\.$/, '') }), h('small', { text: s.name })), cols.map(function (k, ci) {
          var st = stmtStat(colRows[ci], si);
          if (st.n < MIN_N) return h('td', { class: 'hm-c na', title: '5 tadan kam javob' }, h('b', { text: '—' }), h('small', { text: 'javob kam' }));
          var agree = Math.max(0, Math.min(100, Math.round(st.hi))), tone = uTone(100 - agree);
          return h('td', { class: 'hm-c ' + tone, title: s.full + ' — o\'rtacha ' + f1(st.mean) + ' / 5; ' + agree + '% xodim rozi (4–5 ball)' },
            h('b', null, f1(st.mean), h('em', { text: ' / 5' })),
            h('span', { class: 'hm-bar' }, h('i', { style: { width: agree + '%' } })),
            h('small', { text: agree + '% rozi' }));
        })));
      });
    });
    tbl.appendChild(tb);
    var legend = h('div', { class: 'hm-legend' },
      h('p', { text: "Xodimlar har bir fikrga 1 dan 5 gacha baho berdi: 1 — mutlaqo qo'shilmayman, 5 — to'liq qo'shilaman. Katakda: o'rtacha ball va 4–5 ball bergan (ya'ni rozi bo'lgan) xodimlar ulushi. Rang rozi bo'lganlar ulushiga qarab beriladi: o'rtacha ball yuqori bo'lsa ham, har to'rtinchi xodim rozi bo'lmasa — bu muammo." }),
      h('div', { class: 'hm-keys' }, h('span', { class: 'hm-tag g', text: "Yaxshi: 80% dan ko'p rozi" }), h('span', { class: 'hm-tag y', text: "E'tibor kerak: 66–80% rozi" }), h('span', { class: 'hm-tag r', text: 'Muammo: 65% va kam rozi' }), h('span', { class: 'hm-tag na', text: '— : 5 tadan kam javob' })));
    var hm = h('div', null, legend, h('div', { class: 'hm-wrap' }, tbl), h('p', { class: 'muted hm-note', text: "«Bilmayman» javoblari hisobga olinmaydi." }));
    add("Sohalar bo'yicha baholar", hm, { wide: true, sub: "24 ta fikr, 6 ta soha · qizil — birinchi navbatda e'tibor kerak" });

    /* 7b. Savod va Avto Akbar taqqoslash (dumbbell) — faqat «Hammasi», ikkala kompaniyada ≥5 javob */
    var dSav = coRows(sel, 'savod'), dAvt = coRows(sel, 'avto');
    if (HRG.state.company === 'all' && dSav.length >= MIN_N && dAvt.length >= MIN_N) add('Savod va Avto Akbar: sohalar taqqoslanishi', dumbbell(dSav, dAvt, sel), { wide: true, sub: "Har bir fikr bo'yicha o'rtacha ball. Pastdagilar — eng zaif; katta farqlar qalin yozilgan" });

    /* 8. Sohalar: qayerda muammo bor — eng zaifdan kuchliga, rozi / ikkilanadi / rozi emas taqsimoti */
    add("Sohalar: qayerda muammo bor?", sohaBlock(sel, prev, prevP), { wide: true, sub: "Eng zaif sohadan kuchliga qarab. Chiziq — xodimlar soha fikrlariga qanday javob bergani" });

    /* 9. Nimani birinchi tuzatish kerak — taxminiy eNPS o'sishi bo'yicha reyting */
    var kdBody = n < MIN_KD ? HRG.empty('Ishonchli tahlil uchun kamida 15 javob kerak', 'Hozir ' + n + ' ta javob bor.') : fixBlock(sel);
    add('Nimani birinchi tuzatish kerak?', kdBody, { wide: true, sub: "Har bir fikr: qancha xodim rozi emas va bu eNPS ga qanchalik ta'sir qiladi. Eng muhimlari tepada" });

    /* 10–11. Xalaqit beradigan va ushlab turadigan omillar */
    var multi = function (key, none) { var m = {}; sel.forEach(function (r) { r[key].forEach(function (v) { if (v !== none) m[v] = (m[v] || 0) + 1; }); }); return Object.keys(m).map(function (k) { return { label: k, value: m[k] }; }).sort(function (a, b) { return b.value - a.value; }); };
    var factorList = function (items, color) {
      var box = h('div', { class: 'fl' });
      if (!items.length) { box.appendChild(h('p', { class: 'muted', text: "Hech kim tanlamagan." })); return box; }
      items.forEach(function (x) {
        var p = n ? Math.round(x.value / n * 100) : 0;
        box.appendChild(h('div', { class: 'fl-row' },
          h('div', { class: 'fl-top' }, h('span', { class: 'fl-lab', text: x.label }), h('span', { class: 'fl-num' }, h('b', { text: p + '%' }), h('small', { text: ' · ' + x.value + ' kishi' }))),
          h('div', { class: 'fl-bar' }, h('i', { style: { width: p + '%', background: x.color || color } }))));
      });
      return box;
    };
    var flNote = n + " xodimdan necha foizi shu variantni tanlagan. Har bir xodim 3 tagacha variant tanlay olgani uchun foizlar yig'indisi 100% dan oshishi mumkin.";
    var blk = h('div', null, h('p', { class: 'fl-note muted', text: flNote }), factorList(multi('blockers', NONE_BLOCK), '#D9703A'));
    var none = sel.filter(function (r) { return r.blockers.indexOf(NONE_BLOCK) >= 0; }).length;
    if (none) blk.appendChild(h('div', { class: 'fl-none' }, factorList([{ label: NONE_BLOCK, value: none, color: COL.green }])));
    add('Ishga nima xalaqit beryapti?', blk, { sub: "Eng ko'p tanlangan muammolar tepada" });
    add('Xodimlarni nima ushlab turibdi?', h('div', null, h('p', { class: 'fl-note muted', text: flNote }), factorList(multi('retainers', ''), '#1F7A63')), { sub: "Xodimlar kompaniyada qolishining asosiy sabablari" });

    /* 12. Ketish xavfi */
    var cnt = function (key, list) { return list.map(function (v) { return sel.filter(function (r) { return r[key] === v; }).length; }); };
    var sc = cnt('stay', STAY), jc = cnt('job', JOB);
    add('Ketish xavfi', h('div', { class: 'stk-pair' },
      E.stacked(STAY.map(function (v, i) { return { label: v, value: sc[i], color: [COL.green, COL.lgreen, COL.gray, COL.orange, COL.red][i], dark: i === 2 || i === 1 }; }), { label: '1 yildan keyin', title: "1 yildan keyin shu yerda ishlaysizmi?" }),
      E.stacked(JOB.map(function (v, i) { return { label: v, value: jc[i], color: [COL.green, COL.yellow, COL.red][i], dark: i === 1 }; }), { label: 'Ish qidirish', title: 'Hozir boshqa ish qidiryapsizmi?' })), { sub: P });

    /* 14. Adolatsizlik (13-jadvaldan oldin, juftlik uchun) */
    var uk = HRG.state.company === 'all' ? ['savod', 'avto'].filter(function (k) { return coRows(sel, k).length >= MIN_N; }) : [HRG.state.company];
    if (HRG.state.company === 'all' && uk.length > 1) uk.push('all');
    var ub = h('div', { class: 'stk-pair' });
    ub.appendChild(h('p', { class: 'fl-note muted', text: "Savol: «So'nggi 6 oyda ishda haqorat, kamsitish, bosim yoki adolatsizlikka duch keldingizmi?» Har bir kompaniyada nechta xodim qanday javob bergani." }));
    uk.forEach(function (k) {
      var rr = coRows(sel, k).filter(function (r) { return r.unfair; });
      if (rr.length < MIN_N) { ub.appendChild(h('div', { class: 'stk' }, h('div', { class: 'stk-t', text: coLabel(k) }), h('p', { class: 'muted', text: rr.length ? rr.length + " ta javob — 5 tadan kam, ko'rsatilmaydi" : "Javoblar yo'q" }))); return; }
      var lbl = coLabel(k) + (k === 'all' ? ' (' + uk.filter(function (x) { return x !== 'all'; }).map(coLabel).join(' + ') + ')' : '') + ' — ' + rr.length + ' ta javob';
      ub.appendChild(E.stacked(UNF.map(function (v, i) { return { label: v, value: rr.filter(function (r) { return r.unfair === v; }).length, color: [COL.green, COL.red, COL.gray][i], dark: i === 2 }; }), { label: lbl, title: lbl }));
    });
    hiddenCos.forEach(function (x) { ub.appendChild(h('p', { class: 'muted fl-note', text: HRG.CO[x.k].name + ': ' + x.n + " ta javob — 5 tadan kam bo'lgani uchun ko'rsatilmaydi va umumiy hisobga ham qo'shilmaydi." })); });
    add('Adolatsizlik', ub, { sub: 'Ishda adolatsizlikka duch kelganlar' });

    /* 13. Filiallar reytingi */
    var byP = base.filter(function (r) { return r.davr === P; }), grp = {}, order = [];
    byP.forEach(function (r) { var k = r.kompaniya + '|' + r.filial; if (!grp[k]) { grp[k] = { co: r.kompaniya, fil: r.filial, rows: [] }; order.push(k); } grp[k].rows.push(r); });
    var brs = order.map(function (k) {
      var g = grp[k], e = enpsOf(g.rows), lows = GROUPS.map(function (x, gx) { return { name: x.name, m: groupMean(g.rows, gx) }; }).filter(function (x) { return x.m != null; }).sort(function (a, b) { return a.m - b.m; });
      return { co: g.co, fil: g.fil, n: e.n, e: e, low: lows[0] || null, special: g.fil === OTHER_BR || g.fil === NOANS, ok: e.n >= MIN_N };
    });
    brs.sort(function (a, b) { return (a.special - b.special) || ((b.ok ? b.e.score : -999) - (a.ok ? a.e.score : -999)) || b.n - a.n; });
    var bt = h('table', { class: 'mini br-tbl' }, h('thead', null, h('tr', null, ['Filial', 'Kompaniya', 'Javoblar', 'eNPS', 'Promoter', 'Detractor', 'Eng past soha'].map(function (t, i) { return h('th', { text: t, class: i === 1 || i === 6 ? 'l' : '' }); }))),
      h('tbody', null, brs.map(function (b) {
        var l = b.ok ? level(b.e.score) : null;
        return h('tr', { class: (b.special ? 'gray' : '') + (F.branch && b.fil === F.branch ? ' cur' : '') },
          h('td', { text: b.fil }), h('td', { class: 'l' }, HRG.coChips([b.co])), h('td', { text: b.ok ? String(b.n) : '< 5' }),
          h('td', null, b.ok ? h('span', { class: 'br-e', style: { background: b.special ? '#9AA39E' : l.color, color: !b.special && l.color === COL.yellow ? '#131815' : '#fff' }, text: fs(b.e.score) }) : '—'),
          h('td', { text: b.ok ? pc(b.e.pp) : '—' }), h('td', { text: b.ok ? pc(b.e.dp) : '—' }), h('td', { class: 'l', text: b.ok && b.low ? b.low.name + ' (' + f1(b.low.m) + ')' : '—' }));
      })));
    add('Filiallar reytingi', brs.length ? h('div', { class: 'tbl-wrap' }, bt) : HRG.empty("Ma'lumot yo'q"), { wide: true, sub: P + " · eNPS bo'yicha tartiblangan. «Boshqa filiallar (<5)» va «Aytmaslikni afzal ko'raman» pastda" });

    /* 15. Ochiq izohlar */
    var pcN = base.filter(function (r) { return r.davr === P; }).length;
    var smallP = smallCos(base.filter(function (r) { return r.davr === P; })).map(function (x) { return x.k; });
    var cms = D.comments.filter(function (c) { return c.davr === P && HRG.coOk(c.kompaniya); }).map(function (c) { return smallP.indexOf(c.kompaniya) < 0 ? c : Object.assign({}, c, { kompaniya: '' }); });
    var cmBody = pcN < MIN_N ? HRG.empty('Javoblar < 5 — izohlar ko\'rsatilmaydi') : commentsBody(cms);
    add("Xodimlarning o'z so'zlari", cmBody, { wide: true, sub: "Ochiq savollarga yozilgan javoblar. Bo'limni tanlang — tepada savolning o'zi chiqadi. Izohlar anonim, aralash tartibda va filialga bog'lanmaydi" });

    /* 16. Izoh */
    grid.appendChild(h('section', { class: 'chart-card wide enps-note' }, h('p', { class: 'muted', text: "eNPS = Promoter% − Detractor%. Javoblar anonim; 5 tadan kam javobli guruh ko'rsatilmaydi." })));
  }


  /* ---------- So'rovnoma savollari (matn) — manba: Nomzod/enps/enps.js va index.html; forma o'zgarsa shu yerni ham yangilang ---------- */
  var Q_GROUPS = [
    { t: '1. Siz haqingizda', items: ['Kompaniya (Savod o\'quv markazi / Avto Akbar avtomaktabi)', 'Filial (ro\'yxatdan yoki qo\'lda)'], note: "Ism, telefon, lavozim, staj so'ralmaydi — so'rovnoma to'liq anonim." },
    { t: '2. Asosiy savol', items: [
      "Do'stingiz yoki tanishingizga [kompaniya]ni ish joyi sifatida qanchalik tavsiya qilasiz? (0–10) — eNPS",
      'Bahoingizning asosiy sababi (matn)',
      'Yaqinlaringizga [kompaniya] xizmatidan foydalanishni tavsiya qilasizmi? (0–10) — Xizmat NPS',
      "Bir yildan keyin ham shu kompaniyada ishlayotgan bo'lasizmi? (Albatta / Ehtimol ha / Bilmayman / Ehtimol yo'q / Yo'q)",
      "So'nggi 3 oyda boshqa ish haqida o'ylaganmisiz? (Yo'q / Ba'zan o'ylayman / Faol qidiryapman)"] },
    { t: "3. Ish va rahbar", note: "Har bir fikrga qanchalik qo'shilasiz? (1 — Mutlaqo qo'shilmayman … 5 — To'liq qo'shilaman, yoki «Bilmayman»)", sub: [
      ['Ishim', ["Vazifalarim va mendan nima kutilayotgani aniq.", "Ishimni yaxshi bajarish uchun kerakli jihoz va resurslar bor.", "Ish yuklamam me'yorida, ulgura olaman.", "Ish grafigim va dam olish kunlarim oldindan ma'lum va barqaror."]],
      ['Bevosita rahbarim', ["Rahbarim menga hurmat bilan munosabatda bo'ladi.", "Rahbarim ishim haqida muntazam fikr bildiradi (nima yaxshi, nimani yaxshilash kerak).", "Muammo bo'lsa, rahbarimga bemalol murojaat qila olaman.", "Rahbarim hamma xodimlarga bir xil, adolatli munosabatda."]],
      ['Maosh va adolat', ["Maoshim mehnatim va mas'uliyatimga mos.", "Maosh o'z vaqtida va to'liq beriladi.", "Bonus, mukofot va jarimalar tizimi tushunarli va adolatli."]]] },
    { t: "4. Muhit va o'sish", note: "Xuddi shu 1–5 shkala", sub: [
      ['Jamoa', ["Hamkasblarim bilan yaxshi hamkorlikda ishlaymiz.", "Jamoada sog'lom muhit bor (g'iybat, guruhbozlik ishimga xalaqit bermaydi).", "Xato qilsam yoki fikrim boshqacha bo'lsa, qo'rqmasdan ayta olaman.", "Boshqa bo'lim va filiallar bilan ishlash oson."]],
      ["O'sish va e'tirof", ["Bu kompaniyada o'sish (lavozim, daromad) imkoniyatini ko'raman.", "Kasbiy rivojlanishim uchun imkon (trening, ustoz, o'qish) beriladi.", "Yaxshi ishim sezilib, e'tirof etiladi.", "Fikr va takliflarim tinglanadi va hisobga olinadi."]],
      ['Kompaniya va sharoit', ["Kompaniya rahbariyatiga ishonaman.", "Kompaniyadagi o'zgarishlar haqida o'z vaqtida xabar topaman.", "Shu kompaniyada ishlashimdan faxrlanaman.", "Ish va shaxsiy hayotim o'rtasida muvozanat bor.", "Ish joyidagi sharoit (xona, jihozlar, isitish/sovutish, xavfsizlik) qulay."]]] },
    { t: '5. Muammolar', items: [
      "Hozir ishingizga eng ko'p nima xalaqit beryapti? (3 tagacha): maosh past, maosh kechikadi, ish yuklamasi ko'p, ish grafigi noqulay, rahbar munosabati, jamoadagi muhit, o'sish imkoni yo'q, o'qish/trening yo'q, vazifalar noaniq, jihoz va sharoit, ma'lumot yetib kelmaydi, jarima/mukofot adolatsiz, ortiqcha byurokratiya, boshqa (matn), hech narsa xalaqit bermaydi",
      "Sizni kompaniyada nima ushlab turadi? (3 tagacha): maosh, jamoa, rahbarim, ishning mazmuni, o'sish imkoni, barqarorlik, uyga yaqinligi, qulay grafik, kompaniya obro'si, hozircha boshqa variant yo'q, boshqa (matn)",
      "So'nggi 6 oyda ishda haqorat, kamsitish, bosim yoki adolatsizlikka duch keldingizmi? (Yo'q / Ha / Aytishni xohlamayman) + ixtiyoriy izoh",
      "Agar kompaniya rahbari bo'lsangiz, birinchi navbatda nimani o'zgartirardingiz? (ixtiyoriy, matn)",
      "Kompaniyada nima yaxshi — nimani albatta saqlab qolish kerak? (ixtiyoriy, matn)",
      "Yana qo'shimcha fikr yoki taklif (ixtiyoriy, matn)"] }
  ];
  function questionsCard() {
    var n = 0;
    var body = h('div', { class: 'enps-q-grid' }, Q_GROUPS.map(function (g) {
      var kids = [h('h4', { text: g.t })];
      if (g.note) kids.push(h('p', { class: 'muted enps-q-note', text: g.note }));
      if (g.items) kids.push(h('ol', { class: 'enps-q-list', start: n + 1 }, g.items.map(function (x) { n++; return h('li', { text: x }); })));
      (g.sub || []).forEach(function (sg) {
        kids.push(h('h5', { text: sg[0] }));
        kids.push(h('ol', { class: 'enps-q-list', start: n + 1 }, sg[1].map(function (x) { n++; return h('li', { text: x }); })));
      });
      return h('div', { class: 'enps-q-g' }, kids);
    }));
    return h('section', { class: 'card enps-q' }, h('details', null,
      h('summary', null, h('b', { text: "So'rovnomada berilgan savollar" }), h('span', { class: 'muted', text: ' — ' + 'xodimlar to\'ldirgan formaning to\'liq matni (bosib oching)' })), body));
  }

  /* ---------- Sahifa ---------- */
  HRG.views['stat-enps'] = {
    render: function (root, tok) {
      var content = h('div', { class: 'dash-content enps' });
      var pdf = HRG.pdfButton('eNPS — xodimlar fikri', 'enps', function () { return 'Davr: ' + (F.period || '—') + ' · Kompaniya: ' + HRG.coName() + ' · Filial: ' + (F.branch || 'Hammasi'); }, function () { return content; });
      root.appendChild(HRG.pageHead('eNPS — xodimlar fikri', "Xodimlar so'rovnomasi natijalari (anonim)", pdf));
      var bar = h('div', { class: 'filters' }); root.appendChild(bar); root.appendChild(questionsCard()); root.appendChild(content); content.appendChild(HRG.skeleton(5)); pdf.disabled = true;
      HRG.data.ready().then(function () {
        if (HRG.stale(tok)) return;
        var D = HRG.data.enps(), periods = uniq(D.rows.map(function (r) { return r.davr; })).sort();
        if (periods.indexOf(F.period) < 0) F.period = periods[periods.length - 1] || '';
        var brList = uniq(D.rows.filter(function (r) { return HRG.coOk(r.kompaniya); }).map(function (r) { return r.filial; })).sort(function (a, b) {
          var sa = a === OTHER_BR || a === NOANS, sb = b === OTHER_BR || b === NOANS; return sa - sb || (a < b ? -1 : a > b ? 1 : 0);
        });
        if (F.branch && brList.indexOf(F.branch) < 0) F.branch = '';
        function again() { paint(content, D, pdf); }
        if (D.rows.length) {
          bar.appendChild(HRG.select(periods.slice().reverse().map(function (p) { return { value: p, label: 'Davr: ' + p }; }), F.period, { 'aria-label': 'Davr', onchange: function (e) { F.period = e.target.value; CM.limit = 40; again(); } }));
          var coSel = HRG.coFilter(); if (coSel) bar.appendChild(coSel);
          bar.appendChild(HRG.select([{ value: '', label: 'Filial: Hammasi' }].concat(brList.map(function (f) { return { value: f, label: f }; })), F.branch, { 'aria-label': 'Filial', onchange: function (e) { F.branch = e.target.value; again(); } }));
        }
        again();
      });
    }
  };
})();
