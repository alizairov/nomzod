/* HR Group — diagrammalar kutubxonasiz: CSS chiziqlar, SVG ustun va donut. Har bir qiymat va foiz yoziladi. */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h, S = HRG.svg;
  var PAL = ['#1F7A63', '#E3A12F', '#4F7FD9', '#C2557A', '#7C8794', '#2AA1A8', '#8E6BD1', '#D9703A', '#5E9E3C', '#A5586B'];
  var C = HRG.charts = { PAL: PAL };

  function sum(items) { return items.reduce(function (a, b) { return a + (b.value || 0); }, 0); }
  function fmtPct(v, t) { return t ? Math.round(v / t * 100) + '%' : '0%'; }

  C.kpi = function (label, value, sub, o) {
    o = o || {};
    var t = h(o.href ? 'a' : 'div', { class: 'kpi' + (o.tone ? ' ' + o.tone : ''), href: o.href || null },
      h('div', { class: 'kpi-l', text: label }), h('div', { class: 'kpi-v', text: value }), sub ? h('div', { class: 'kpi-s', text: sub }) : null);
    return t;
  };

  C.card = function (title, body, o) {
    o = o || {};
    return h('section', { class: 'chart-card' + (o.wide ? ' wide' : '') }, h('header', null, h('h3', { text: title }), o.sub ? h('p', { class: 'muted', text: o.sub }) : null), body);
  };

  // Gorizontal chiziqlar (CSS). items: [{label, value, color?}]
  C.bars = function (items, o) {
    o = o || {};
    items = items.filter(function (x) { return x.value > 0 || o.keepZero; });
    if (o.sort !== false) items = items.slice().sort(function (a, b) { return b.value - a.value; });
    if (o.limit && items.length > o.limit) {
      var rest = items.slice(o.limit), top = items.slice(0, o.limit);
      top.push({ label: 'Boshqalar (' + rest.length + ')', value: sum(rest), color: '#B8C0BB' }); items = top;
    }
    var total = o.total != null ? o.total : sum(items);
    if (!items.length || !total) return HRG.empty("Ma'lumot yo'q");
    var max = Math.max.apply(null, items.map(function (x) { return x.value; })) || 1;
    var box = h('div', { class: 'bars', role: 'list' });
    items.forEach(function (it, i) {
      box.appendChild(h('div', { class: 'bar-row', role: 'listitem' },
        h('div', { class: 'bar-l', title: it.label, text: it.label }),
        h('div', { class: 'bar-t' }, h('div', { class: 'bar-f', style: { width: Math.max(2, it.value / max * 100) + '%', background: it.color || o.color || 'var(--accent)' } })),
        h('div', { class: 'bar-v' }, h('b', { text: String(it.value) }), h('span', { text: ' ' + (o.noPct ? '' : fmtPct(it.value, total)) }))));
    });
    return box;
  };

  // Ustunli diagramma (SVG). items: [{label, value, sub?}]
  C.columns = function (items, o) {
    o = o || {};
    var n = items.length, total = sum(items);
    if (!n || (!total && !o.keepZero)) return HRG.empty("Ma'lumot yo'q");
    var slot = o.slot || (n > 8 ? 46 : 64), W = n * slot + 16, H = o.height || 190, top = 26, bot = 34, ph = H - top - bot;
    var max = Math.max.apply(null, items.map(function (x) { return x.value; })) || 1;
    var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'col-chart', role: 'img', 'aria-label': (o.label || 'Diagramma') + ': ' + items.map(function (x) { return x.label + ' ' + x.value; }).join(', ') });
    svg.appendChild(S('line', { x1: 8, x2: W - 8, y1: top + ph, y2: top + ph, stroke: '#D9DFDB', 'stroke-width': 1 }));
    items.forEach(function (it, i) {
      var bw = Math.min(34, slot - 14), x = 8 + i * slot + (slot - bw) / 2, bh = it.value ? Math.max(3, it.value / max * ph) : 0, y = top + ph - bh;
      if (it.value) svg.appendChild(S('rect', { x: x, y: y, width: bw, height: bh, rx: 4, fill: it.color || o.color || 'var(--accent)' }));
      svg.appendChild(S('text', { x: x + bw / 2, y: y - 6, 'text-anchor': 'middle', class: 'col-val', text: String(it.value) }));
      svg.appendChild(S('text', { x: x + bw / 2, y: top + ph + 15, 'text-anchor': 'middle', class: 'col-lab', text: it.label }));
      if (it.sub) svg.appendChild(S('text', { x: x + bw / 2, y: top + ph + 28, 'text-anchor': 'middle', class: 'col-sub', text: it.sub }));
      else if (o.pctLabels && total) svg.appendChild(S('text', { x: x + bw / 2, y: top + ph + 28, 'text-anchor': 'middle', class: 'col-sub', text: fmtPct(it.value, total) }));
    });
    return h('div', { class: 'col-wrap' }, svg);
  };

  // Donut + izoh (legend). items: [{label, value, color?}]
  C.donut = function (items, o) {
    o = o || {};
    items = items.filter(function (x) { return x.value > 0; });
    var total = sum(items);
    if (!total) return HRG.empty("Ma'lumot yo'q");
    var R = 54, CX = 70, CY = 70, SW = 22, circ = 2 * Math.PI * R, off = 0;
    var svg = S('svg', { viewBox: '0 0 140 140', class: 'donut', role: 'img', 'aria-label': (o.label || 'Donut') + ': ' + items.map(function (x) { return x.label + ' ' + x.value; }).join(', ') });
    svg.appendChild(S('circle', { cx: CX, cy: CY, r: R, fill: 'none', stroke: '#EEF1EF', 'stroke-width': SW }));
    items.forEach(function (it, i) {
      var len = it.value / total * circ, col = it.color || PAL[i % PAL.length]; it._c = col;
      svg.appendChild(S('circle', {
        cx: CX, cy: CY, r: R, fill: 'none', stroke: col, 'stroke-width': SW, 'stroke-dasharray': (items.length === 1 ? circ : Math.max(0, len - 1.5)) + ' ' + circ,
        'stroke-dashoffset': -off, transform: 'rotate(-90 ' + CX + ' ' + CY + ')'
      }));
      off += len;
    });
    svg.appendChild(S('text', { x: CX, y: CY + 2, 'text-anchor': 'middle', class: 'donut-n', text: String(o.center != null ? o.center : total) }));
    svg.appendChild(S('text', { x: CX, y: CY + 17, 'text-anchor': 'middle', class: 'donut-s', text: o.centerLabel || 'jami' }));
    var legend = h('ul', { class: 'legend' });
    items.forEach(function (it) {
      legend.appendChild(h('li', null, h('i', { style: { background: it._c } }), h('span', { class: 'lg-l', text: it.label }), h('b', { text: String(it.value) }), h('em', { text: fmtPct(it.value, total) })));
    });
    return h('div', { class: 'donut-wrap' }, svg, legend);
  };

  // Voronka: har bosqichga yetganlar va oldingi bosqichdan konversiya
  C.funnel = function (rows) { // [{label, value, conv(%), color}]
    var max = Math.max.apply(null, rows.map(function (r) { return r.value; })) || 0;
    if (!max) return HRG.empty("Ma'lumot yo'q");
    var box = h('div', { class: 'funnel' });
    rows.forEach(function (r) {
      box.appendChild(h('div', { class: 'fn-row' },
        h('div', { class: 'fn-l', text: r.label }),
        h('div', { class: 'fn-t' }, h('div', { class: 'fn-f', style: { width: Math.max(3, r.value / max * 100) + '%', background: r.color || 'var(--accent)' } }, h('b', { text: String(r.value) }))),
        h('div', { class: 'fn-c', text: r.conv == null ? '' : '↳ ' + r.conv + '%', title: "Oldingi bosqichdan o'tish" })));
    });
    return box;
  };

  C.table = function (cols, rows) {
    if (!rows.length) return HRG.empty("Ma'lumot yo'q");
    return h('div', { class: 'tbl-wrap' }, h('table', { class: 'mini' },
      h('thead', null, h('tr', null, cols.map(function (c) { return h('th', { text: c, class: 'n' }); }))),
      h('tbody', null, rows.map(function (r) { return h('tr', null, r.map(function (v, i) { return h('td', { text: String(v), class: i ? 'n' : '' }); })); }))));
  };

  C.countBy = function (list, fn) {
    var m = {}, order = [];
    list.forEach(function (x) { var k = fn(x); if (k == null || k === '') return; if (!(k in m)) { m[k] = 0; order.push(k); } m[k]++; });
    return order.map(function (k) { return { label: k, value: m[k] }; });
  };
})();
