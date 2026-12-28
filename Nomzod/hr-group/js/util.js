/* HR Group — umumiy yordamchilar: DOM, sana, UI (toast, modal, drawer). Frameworksiz. */
(function () {
  'use strict';
  var HRG = window.HRG = window.HRG || {};

  HRG.CO = {
    savod: { key: 'savod', name: 'Savod', full: "Savod O'quv Markazi", color: '#047A3A' },
    avto: { key: 'avto', name: 'Avto Akbar', full: 'Avto Akbar', color: '#216BF4' }
  };
  HRG.ROLES = { admin: 'Administrator', hr: 'HR mutaxassisi', rekruter: 'Rekruter', founder: "Ta'sischi (Founder)", ceo: 'Bosh direktor (CEO)' };
  HRG.MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  HRG.MON_SHORT = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];

  /* ---------- DOM ---------- */
  // h('div', {class:'x', onclick:fn, 'aria-label':'..'}, child, [children], 'text')  — matn har doim textContent orqali
  HRG.h = function (tag, attrs) {
    var el = tag === 'svg' || (attrs && attrs.ns) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        var v = attrs[k];
        if (v == null || v === false || k === 'ns') continue;
        if (k === 'class') el.setAttribute('class', v);
        else if (k === 'text') el.textContent = v;
        else if (k === 'style' && typeof v === 'object') for (var s in v) el.style.setProperty(s, v[s]);
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'value' && !el.ns) el.value = v;
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, v);
      }
    }
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i], attrs && attrs.ns);
    return el;
  };
  function append(el, c, ns) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { append(el, x, ns); }); return; }
    el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  HRG.svg = function (tag, attrs) {
    attrs = attrs || {}; attrs.ns = true;
    var a = [tag, attrs]; for (var i = 2; i < arguments.length; i++) a.push(arguments[i]);
    return HRG.h.apply(null, a);
  };
  HRG.clear = function (el) { while (el.firstChild) el.removeChild(el.firstChild); return el; };
  HRG.$ = function (sel, root) { return (root || document).querySelector(sel); };
  HRG.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  HRG.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  HRG.debounce = function (fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms || 200); }; };
  HRG.uid = (function () { var n = 0; return function (p) { return (p || 'id') + (++n); }; })();

  HRG.store = {
    get: function (k) { try { return localStorage.getItem('hrg_' + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('hrg_' + k, v); } catch (e) { } },
    del: function (k) { try { localStorage.removeItem('hrg_' + k); } catch (e) { } }
  };

  /* ---------- Sana ---------- */
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  HRG.p2 = p2;
  HRG.isoOf = function (d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  HRG.today = function () { return HRG.isoOf(new Date()); };
  HRG.parseIso = function (s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  HRG.fmtDate = function (s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? m[3] + '.' + m[2] + '.' + m[1] : (s ? String(s) : '—'); };
  HRG.fmtDateTime = function (s) {
    if (!s) return '—';
    var d = new Date(s); if (isNaN(d)) return String(s);
    return p2(d.getDate()) + '.' + p2(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  };
  HRG.dayDiff = function (a, b) { // b - a (kun), ISO sanalar
    var x = HRG.parseIso(a), y = HRG.parseIso(b); if (!x || !y) return null;
    return Math.round((Date.UTC(y.getFullYear(), y.getMonth(), y.getDate()) - Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())) / 86400000);
  };
  HRG.addDays = function (iso, n) { var d = HRG.parseIso(iso); d.setDate(d.getDate() + n); return HRG.isoOf(d); };
  HRG.age = function (birth, now) {
    var b = HRG.parseIso(birth), t = HRG.parseIso(now || HRG.today()); if (!b) return null;
    var a = t.getFullYear() - b.getFullYear();
    if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) a--;
    return a;
  };
  HRG.monthsBetween = function (from, to) { // to'liq oylar
    var a = HRG.parseIso(from), b = HRG.parseIso(to || HRG.today()); if (!a || !b) return null;
    var m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
    if (b.getDate() < a.getDate()) m--;
    return Math.max(0, m);
  };
  HRG.fmtTenure = function (m) {
    if (m == null || isNaN(m)) return '—';
    m = Math.round(m);
    var y = Math.floor(m / 12), r = m % 12;
    if (!y) return r + ' oy';
    return y + ' yil' + (r ? ' ' + r + ' oy' : '');
  };
  HRG.daysSince = function (iso) { var d = new Date(iso); if (isNaN(d)) return 0; return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000)); };
  HRG.monthKey = function (iso) { return (iso || '').slice(0, 7); };
  HRG.lastMonths = function (n) { // [{key:'2026-01', label:'Yan'}] eng eskisi birinchi
    var out = [], d = new Date(); d.setDate(1);
    for (var i = n - 1; i >= 0; i--) { var x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push({ key: x.getFullYear() + '-' + p2(x.getMonth() + 1), label: HRG.MON_SHORT[x.getMonth()], year: x.getFullYear() }); }
    return out;
  };
  HRG.fmtNum = function (n) { return n == null ? '—' : String(Math.round(n * 10) / 10).replace('.', ','); };
  HRG.fmtMoney = function (n) { return n ? String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : ''; };
  HRG.pct = function (a, b) { return b ? Math.round(a / b * 1000) / 10 : 0; };
  HRG.norm = function (s) { return String(s || '').toLowerCase().replace(/[ʻʼ`´’']/g, "'"); };
  HRG.initials = function (name) { var p = String(name || '?').trim().split(/\s+/); return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase(); };
  HRG.telHref = function (t) { var d = String(t || '').replace(/[^\d+]/g, ''); return d ? 'tel:' + (d[0] === '+' ? d : (d.length === 9 ? '+998' + d : '+' + d)) : ''; };
  HRG.tgHref = function (t) { var u = String(t || '').replace(/^@+/, '').trim(); return /^[A-Za-z0-9_]{3,32}$/.test(u) ? 'https://t.me/' + u : ''; };
  HRG.safeUrl = function (u) { return /^https?:\/\/[^\s]+$/i.test(u || '') ? u : ''; };
  HRG.coFromRaw = function (s) { s = HRG.norm(s); var o = []; if (s.indexOf('savod') >= 0) o.push('savod'); if (s.indexOf('avto') >= 0) o.push('avto'); return o; };

  /* ---------- CSV ---------- */
  HRG.toCsv = function (rows) {
    return rows.map(function (r) {
      return r.map(function (v) {
        v = v == null ? '' : String(v);
        if (/^[=+\-@]/.test(v)) v = "'" + v;
        return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(',');
    }).join('\r\n');
  };
  HRG.download = function (name, content, type) {
    var blob = new Blob([content], { type: type || 'text/plain' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  /* ---------- Toast ---------- */
  HRG.toast = function (msg, kind) {
    var box = document.getElementById('toasts');
    if (!box) { box = HRG.h('div', { id: 'toasts', 'aria-live': 'polite' }); document.body.appendChild(box); }
    var t = HRG.h('div', { class: 'toast ' + (kind || 'ok'), role: kind === 'err' ? 'alert' : 'status' }, msg);
    box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); }, kind === 'err' ? 5000 : 2800);
  };

  /* ---------- Modal ---------- */
  var lastFocus = null;
  HRG.modal = function (o) {
    lastFocus = document.activeElement;
    var h = HRG.h, closed = false;
    var body = h('div', { class: 'modal-body' });
    var foot = h('div', { class: 'modal-foot' });
    var titleId = HRG.uid('mt');
    var box = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId },
      h('div', { class: 'modal-head' }, h('h3', { id: titleId, text: o.title }),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Yopish', onclick: function () { close(); } }, '×')), body, foot);
    var back = h('div', { class: 'overlay', onmousedown: function (e) { if (e.target === back) close(); } }, box);
    function close() { if (closed) return; closed = true; document.removeEventListener('keydown', key); back.remove(); if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { } if (o.onClose) o.onClose(); }
    function key(e) {
      var all = HRG.$$('.overlay'); if (e.key === 'Escape' && all[all.length - 1] !== back) return;   // ustma-ust oynalarda Escape faqat eng ustidagisini yopadi
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      if (e.key === 'Tab') { var f = HRG.$$('button,input,select,textarea,a[href]', box).filter(function (x) { return !x.disabled && x.offsetParent !== null; }); if (!f.length) return; var a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    }
    document.addEventListener('keydown', key);
    if (o.body) body.appendChild(o.body);
    (o.actions || []).forEach(function (a) {
      var b = h('button', { type: 'button', class: 'btn ' + (a.kind || ''), text: a.label });
      b.addEventListener('click', function () { a.onClick(close, b); });
      foot.appendChild(b);
    });
    document.body.appendChild(back);
    setTimeout(function () { var f = HRG.$('input,select,textarea', body) || HRG.$('.btn.primary', foot); if (f) f.focus(); }, 30);
    return { close: close, body: body, el: box };
  };
  HRG.confirm = function (title, text, okLabel, danger) {
    return new Promise(function (res) {
      var done = false;
      HRG.modal({
        title: title, body: HRG.h('p', { text: text }), onClose: function () { if (!done) res(false); },
        actions: [{ label: 'Bekor qilish', kind: 'ghost', onClick: function (c) { c(); } },
          { label: okLabel || 'Tasdiqlash', kind: danger ? 'danger' : 'primary', onClick: function (c) { done = true; res(true); c(); } }]
      });
    });
  };

  /* ---------- Yon panel (drawer) ---------- */
  var cur = null;
  HRG.drawer = function (o) {
    if (cur) cur.close();
    var h = HRG.h, closed = false, prevFocus = document.activeElement;
    var title = h('h3', { text: o.title || '' }), sub = h('p', { class: 'muted', text: o.subtitle || '' });
    var body = h('div', { class: 'drawer-body' }), foot = h('div', { class: 'drawer-foot' });
    var panel = h('aside', { class: 'drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title || 'Panel' },
      h('div', { class: 'drawer-head' }, h('div', null, title, sub), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Yopish', onclick: function () { close(); } }, '×')), body, foot);
    var back = h('div', { class: 'drawer-back', onmousedown: function (e) { if (e.target === back) close(); } }, panel);
    function key(e) { if (e.key === 'Escape' && !document.querySelector('.overlay')) close(); }
    function close() { if (closed) return; closed = true; document.removeEventListener('keydown', key); panel.classList.remove('in'); setTimeout(function () { back.remove(); }, 180); if (cur === api) cur = null; if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) { } if (o.onClose) o.onClose(); }
    document.addEventListener('keydown', key);
    document.body.appendChild(back);
    requestAnimationFrame(function () { panel.classList.add('in'); });
    var api = { close: close, body: body, foot: foot, setTitle: function (t, s) { title.textContent = t; sub.textContent = s || ''; } };
    cur = api;
    return api;
  };
  HRG.closeDrawer = function () { if (cur) cur.close(); };

  /* ---------- Forma elementlari ---------- */
  HRG.field = function (label, control, o) {
    o = o || {};
    var id = control.id || (control.id = HRG.uid('f'));
    return HRG.h('div', { class: 'field' + (o.wide ? ' wide' : '') }, HRG.h('label', { for: id }, label, o.req ? HRG.h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : null), control, o.hint ? HRG.h('small', { class: 'muted', text: o.hint }) : null);
  };
  HRG.select = function (opts, value, attrs) {
    var s = HRG.h('select', attrs || {});
    opts.forEach(function (o) { if (typeof o === 'string') o = { value: o, label: o }; var op = HRG.h('option', { value: o.value, text: o.label }); if (String(o.value) === String(value == null ? '' : value)) op.selected = true; s.appendChild(op); });
    return s;
  };
  HRG.stars = function (val, onChange, size) {
    var wrap = HRG.h('span', { class: 'stars' + (onChange ? ' edit' : ''), role: onChange ? 'radiogroup' : 'img', 'aria-label': 'Baho: ' + (val || 0) + ' / 5' });
    for (var i = 1; i <= 5; i++) (function (i) {
      var s = HRG.h(onChange ? 'button' : 'span', { class: 'star' + (i <= val ? ' on' : ''), type: onChange ? 'button' : null, 'aria-label': i + ' yulduz', onclick: onChange ? function () { onChange(val === i ? 0 : i); } : null }, '★');
      wrap.appendChild(s);
    })(i);
    return wrap;
  };
  HRG.badge = function (text, cls) { return HRG.h('span', { class: 'badge ' + (cls || ''), text: text }); };
  HRG.coDot = function (key) { var c = HRG.CO[key]; return HRG.h('span', { class: 'co-dot', title: c ? c.full : '', style: { background: c ? c.color : '#9AA39E' } }); };
  HRG.coChips = function (keys) { return HRG.h('span', { class: 'co-chips' }, (keys || []).map(function (k) { return HRG.h('span', { class: 'co-chip ' + k, text: HRG.CO[k] ? HRG.CO[k].name : k }); })); };
  HRG.skeleton = function (rows) { var d = HRG.h('div', { class: 'skel-wrap', 'aria-busy': 'true', 'aria-label': 'Yuklanmoqda' }); for (var i = 0; i < (rows || 4); i++) d.appendChild(HRG.h('div', { class: 'skel' })); return d; };
  HRG.empty = function (text, sub) { return HRG.h('div', { class: 'empty' }, HRG.h('p', { class: 'empty-t', text: text }), sub ? HRG.h('p', { class: 'muted', text: sub }) : null); };
  HRG.btn = function (label, kind, onClick, attrs) { var a = attrs || {}; a.type = 'button'; a.class = 'btn ' + (kind || ''); a.onclick = onClick; a.text = label; return HRG.h('button', a); };
})();
