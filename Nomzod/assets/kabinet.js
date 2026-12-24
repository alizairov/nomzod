/* Nomzod kabinet (ATS) — maxfiy sahifa. Matnlar to'g'ridan-to'g'ri YANGI lotin alifbosida yozilgan (alphabet.js yuklanmaydi).
   Nomzod ma'lumotlari faqat textContent orqali chiqariladi (foydalanuvchi ma'lumoti uchun innerHTML ishlatilmaydi). */
(function () {
  'use strict';
  var doc = document;
  var cfg = window.NOMZOD_CONFIG || {};
  var API = String(cfg.apiBase || '').replace(/\/+$/, '');
  var TKEY = 'nmzd-kabinet-token', UKEY = 'nmzd-kabinet-ui';
  var root = doc.getElementById('root'), toastBox = doc.getElementById('toasts');
  var mq = window.matchMedia ? window.matchMedia('(max-width:699px)') : { matches: false, addEventListener: function () {} };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- ustunlar (pipeline) ---------- */
  var COLS = [
    { id: 'yangi', t: 'Yangi', c: '#3A3D6E' },
    { id: 'saralash', t: 'Saralaş', c: '#5560B0' },
    { id: 'suhbat', t: 'Suhbat', c: '#A33A63' },
    { id: 'mijoz', t: 'Mijozda', c: '#D13445' },
    { id: 'joylashdi', t: 'Işga joylaşdi', c: '#1C8A5E' },
    { id: 'zaxira', t: 'Zaxira', c: '#9A9BB0', side: true },
    { id: 'rad', t: 'Rad etildi', c: '#9A9BB0', side: true }
  ];
  // eski bosqichlar bazada qoladi, kabinetda yangi bosqichga birlashtirib ko'rsatiladi (nomi faqat tarixda)
  var OLD_ST = { amaliyot: ['yangi', 'Amaliyot'], telefon: ['saralash', 'Telefon suhbati'], taqdim: ['mijoz', 'Mijozga taqdim etildi'], taklif: ['mijoz', 'Taklif berildi'] };
  function normLead(l) { if (l && OLD_ST[l.status]) l.status = OLD_ST[l.status][0]; return l; }
  function stName(id) { return OLD_ST[id] ? OLD_ST[id][1] : (COLMAP[id] || {}).t || id || '—'; }
  var COLMAP = {}; COLS.forEach(function (c) { COLMAP[c.id] = c; });
  // vakansiyalar yagona ro'yxati: tablar, chiplar va "qo'shish" oynasi shundan olinadi
  var VACS = [
    { id: 'hr', t: 'HR', full: 'HR mutaxassis' },
    { id: 'finansist', t: 'Finansist', full: 'Finansist' },
    { id: 'sotuv', t: 'Sotuv', full: 'Sotuv menejeri' },
    { id: 'amaliyot', t: 'Amaliyot', full: 'HR amaliyotchi' }
  ];
  var VAC_NAME = {}; VACS.forEach(function (v) { VAC_NAME[v.id] = v.t; });
  var XUL = [['', 'Hammasi'], ['yashil', 'Tavsiya'], ['sariq', 'Körib çiqiş'], ['qizil', 'Mos emas']];
  var SORTS = [['', 'Oddiy'], ['new', 'Yangilari oldin'], ['ball', 'Ball yuqorisi']];
  var TABS = [['info', 'Umumiy'], ['ai', 'AI analiz'], ['ans', 'Javoblar'], ['scr', 'Saralaş suhbati'], ['hist', 'Tarix']];
  function isTab(x) { return TABS.some(function (t) { return t[0] === x; }); }
  /* finansist: anketa javoblari bo'yicha tez filtr */
  var FIN_EXP = [['', 'Tajriba: hammasi'], ['1', '1 yil+'], ['2', '2 yil+'], ['3', '3 yil+'], ['3+', '3 yildan ortiq']];
  var FIN_PAY = [['', 'Maoş: hammasi'], ['past', '1 000 $ gaça'], ['mos', '1 000–1 500 $'], ['yuqori', '1 500 $ dan yuqori']];
  var EXP_RANK = { '1': 1, '2': 2, '3': 3, '3+': 4 };
  var FIN_TG = [
    ['c1', '1C biladi', function (y) { return y.y3 === 'ha'; }],
    ['rep', 'Hisobot tuzgan', function (y) { return y.y5 === 'ha'; }],
    ['boss', 'Boşqaruv hisobi', function (y) { return ['qurgan', 'tartib', 'yuritgan'].indexOf(y.y11) >= 0; }],
    ['task', 'Amaliy savol töğri', function (y) { return y.y12 === 'dek'; }],
    ['office', 'Ofisda işlay oladi', function (y) { return y.y10 === 'ha'; }]
  ];
  var TYPE_NAME = { call: 'Qönğiroq', reception: 'Reception' };

  /* ---------- eski alifbodan yangisiga (faqat testlar matni va server xabarlari uchun) ---------- */
  var APOS = "['ʻ‘’`]";
  var RULES = [[new RegExp('O' + APOS, 'g'), 'Ö'], [new RegExp('o' + APOS, 'g'), 'ö'], [new RegExp('G' + APOS, 'g'), 'Ğ'], [new RegExp('g' + APOS, 'g'), 'ğ'],
    [/S[hH]/g, 'Ş'], [/sh/g, 'ş'], [/C[hH]/g, 'Ç'], [/ch/g, 'ç']];
  function toNew(s) { s = String(s == null ? '' : s); for (var i = 0; i < RULES.length; i++) s = s.replace(RULES[i][0], RULES[i][1]); return s; }

  /* ---------- yordamchilar ---------- */
  function h(tag, attrs, kids) {
    var e = doc.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'text') e.textContent = v;
      else if (k === 'class') e.className = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c); });
    return e;
  }
  var NS = 'http://www.w3.org/2000/svg';
  var IC = { // ishonchli doimiy SVG yo'llar (foydalanuvchi ma'lumoti emas)
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>',
    download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 21h16"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-9 9"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    clip: '<path d="m21 11-9 9a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>',
    archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.1A9.7 9.7 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.6A17 17 0 0 0 2 12s4 7 10 7a9.7 9.7 0 0 0 4.4-1"/>',
    chev: '<path d="m15 18-6-6 6-6"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
    chevr: '<path d="m9 18 6-6-6-6"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    alert: '<path d="M12 3 2 20h20zM12 10v4M12 17h.01"/>',
    minus: '<path d="M6 12h12"/>',
    bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9M10 20.5a2.2 2.2 0 0 0 4 0"/>',
    spark: '<path d="m11 4 1.9 5.1L18 11l-5.1 1.9L11 18l-1.9-5.1L4 11l5.1-1.9zM19 3v4M17 5h4M19 17v4M17 19h4"/>'
  };
  function icon(n) { var s = doc.createElementNS(NS, 'svg'); s.setAttribute('class', 'i'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = IC[n]; return s; }
  function stars(n, big) {
    var w = h('span', { class: 'stars', 'aria-label': n + ' / 5' });
    for (var i = 1; i <= 5; i++) {
      var s = doc.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
      if (i > n) s.setAttribute('class', 'off');
      s.innerHTML = '<polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/>';
      w.appendChild(s);
    }
    return w;
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  var ui = (function () { try { return JSON.parse(lsGet(UKEY) || '{}') || {}; } catch (e) { return {}; } })();
  if (!ui.collapsed) ui.collapsed = { zaxira: true, rad: true };
  function finNorm(o) {
    o = o && typeof o === 'object' ? o : {};
    var r = { exp: EXP_RANK[o.exp] ? o.exp : '', pay: FIN_PAY.some(function (p) { return p[0] === o.pay; }) ? o.pay : '' };
    FIN_TG.forEach(function (t) { r[t[0]] = !!o[t[0]]; });
    return r;
  }
  function saveUi() { lsSet(UKEY, JSON.stringify({ vac: ui.vac || '', xul: ui.xul || '', sort: ui.sort || '', fin: finNorm(ui.fin), archived: !!ui.archived, collapsed: ui.collapsed, tab: isTab(ui.tab) ? ui.tab : 'info', sec: ui.sec === 'disc' ? 'disc' : 'rec', dArch: !!ui.dArch })); }

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function fmtDate(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    try {
      var p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
        .formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
      return p.day + '.' + p.month + '.' + p.year + ' ' + (p.hour === '24' ? '00' : p.hour) + ':' + p.minute;
    } catch (e) { return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  }
  function rel(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    var s = Math.max(0, (Date.now() - d.getTime()) / 1000);
    if (s < 60) return 'hozir';
    if (s < 3600) return Math.floor(s / 60) + ' daqiqa oldin';
    if (s < 86400) return Math.floor(s / 3600) + ' soat oldin';
    if (s < 86400 * 30) return Math.floor(s / 86400) + ' kun oldin';
    return fmtDate(iso).slice(0, 10);
  }
  function xk(x) { x = String(x || ''); return x.indexOf('✅') === 0 ? 'yashil' : x.indexOf('🟡') === 0 ? 'sariq' : x.indexOf('🔴') === 0 ? 'qizil' : ''; }
  function tgUser(s) {
    s = String(s || '').trim().replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '').replace(/^@/, '').split(/[/?#]/)[0];
    return /^[A-Za-z0-9_]{3,32}$/.test(s) ? s : '';
  }
  function telHref(p) { var d = String(p || '').replace(/[^\d+]/g, ''); return d.length >= 7 ? 'tel:' + d : ''; }
  function noEmo(s) { return toNew(s).replace(/^(✅|🟡|🔴)\s*/, ''); }
  function initials(n) { var w = String(n || '').trim().split(/\s+/); return ((w[0] || '').charAt(0) + (w[1] || '').charAt(0)).toUpperCase() || '—'; }
  function typesOf(l) { return String(l.types || '').split(',').filter(function (x) { return TYPE_NAME[x]; }); }

  /* ---------- toast ---------- */
  var undoToast = null;
  function toast(msg, err, action) {
    var t = h('div', { class: 'toast' + (err ? ' toast--err' : '') + (action ? ' toast--act' : '') }, [h('span', { text: msg })]);
    function drop() { if (t.parentNode) t.parentNode.removeChild(t); }
    if (action) {
      if (undoToast && undoToast.parentNode) undoToast.parentNode.removeChild(undoToast);
      undoToast = t;
      var b = h('button', { type: 'button', class: 'toast__b', text: action.label });
      b.addEventListener('click', function () { drop(); action.fn(); });
      t.appendChild(b);
    }
    toastBox.appendChild(t);
    setTimeout(drop, action ? 7000 : err ? 5200 : 2800);
  }

  /* ---------- ochiladigan menyu ---------- */
  var openM = null;
  function closeMenu(refocus) {
    var m = openM; if (!m) return;
    openM = null; m.box.hidden = true; m.btn.setAttribute('aria-expanded', 'false');
    if (refocus) m.btn.focus();
  }
  function menu(btn, itemsFn) {
    var box = h('div', { class: 'menu__box', role: 'menu', hidden: true });
    var wrap = h('div', { class: 'menu' }, [btn, box]);
    btn.setAttribute('aria-haspopup', 'menu'); btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () {
      if (openM && openM.box === box) { closeMenu(); return; }
      closeMenu();
      box.textContent = '';
      itemsFn().forEach(function (it) {
        var check = it.check !== undefined;
        var b = h('button', { type: 'button', class: 'menu__i' + (it.danger ? ' menu__i--danger' : '') + (it.cls ? ' ' + it.cls : ''), role: check ? 'menuitemcheckbox' : 'menuitem', tabindex: '-1', 'aria-checked': check ? String(it.check) : null },
          [icon(check ? 'check' : it.icon), it.node || h('span', { text: it.text })]);
        b.addEventListener('click', function () { closeMenu(true); it.fn(); });
        box.appendChild(b);
      });
      box.hidden = false; btn.setAttribute('aria-expanded', 'true');
      openM = { box: box, btn: btn, wrap: wrap };
      if (box.firstChild) box.firstChild.focus();
    });
    box.addEventListener('keydown', function (e) {
      var items = Array.prototype.slice.call(box.children), i = items.indexOf(doc.activeElement), n = items.length;
      if (e.key === 'Tab') { closeMenu(true); return; }
      var to = e.key === 'ArrowDown' ? (i + 1) % n : e.key === 'ArrowUp' ? (i + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
      if (to < 0) return;
      e.preventDefault(); items[to].focus();
    });
    return wrap;
  }
  doc.addEventListener('pointerdown', function (e) { if (openM && !openM.wrap.contains(e.target)) closeMenu(); }, true);

  /* ---------- API ---------- */
  var token = lsGet(TKEY) || '';
  var inflight = 0;
  function call(method, path, body, raw) {
    var headers = {};
    if (token) headers.Authorization = 'Bearer ' + token;
    var opt = { method: method, headers: headers };
    if (body !== undefined) { headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
    return fetch(API + path, opt).then(function (r) {
      if (r.status === 401 && path !== '/api/login') { logout('Seans tugadi. Qayta kiring.'); var e1 = new Error('auth'); e1.handled = true; throw e1; }
      if (raw && r.ok) return r;
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || (j && j.ok === false)) { var e = new Error(toNew((j && j.error) || 'Xatolik')); e.status = r.status; throw e; }
        return j;
      });
    }, function () { var e = new Error('Server bilan aloqa yöq'); e.net = true; throw e; });
  }

  /* ---------- testlar (savol matnlari) ---------- */
  var TESTS = {};
  function loadTest(id) {
    return new Promise(function (res) {
      var s = doc.createElement('script');
      s.src = '../assets/tests/' + id + '.js?v=9';
      s.onload = function () { try { TESTS[id] = window.VACANCY_TEST; } catch (e) {} res(); };
      s.onerror = function () { res(); };
      doc.head.appendChild(s);
    });
  }
  // variantli savol (q.opts): q.ok dagi qiymatlar talabga mos ("ha"), qolgani — mos emas
  function ynHolat(q, v) {
    if (v === 'ha' || v === 'yoq') return v;
    if (!v || !q.opts) return '';
    if (!q.ok) return 'bor'; // baho belgilarda (server) chiqadi
    return (q.ok || []).indexOf(v) >= 0 ? 'ha' : 'yoq';
  }
  function ynMatn(q, v) {
    if (v === 'ha') return 'Ha';
    if (v === 'yoq') return 'Yöq';
    var o = (q.opts || []).filter(function (x) { return x[0] === v; })[0];
    return o ? toNew(o[1]) : '—';
  }
  var testsReady = loadTest('hr').then(function () { return loadTest('sotuv'); }).then(function () { return loadTest('amaliyot'); }).then(function () { return loadTest('finansist'); });

  /* ---------- holat ---------- */
  var S = { leads: [], loaded: false, q: '', vac: VAC_NAME[ui.vac] ? ui.vac : '', xul: ui.xul || '', sort: ui.sort === 'new' || ui.sort === 'ball' ? ui.sort : '', fin: finNorm(ui.fin), fopen: false, archived: !!ui.archived, mob: 'yangi', drawer: null, notes: {}, last: 0 };
  var el = {}; // asosiy elementlar
  function byId(id) { for (var i = 0; i < S.leads.length; i++) if (S.leads[i].id === id) return S.leads[i]; return null; }

  /* ================= LOGIN ================= */
  function showSetup() {
    root.textContent = '';
    root.appendChild(h('main', { class: 'login' }, [h('div', { class: 'setup' }, [
      h('h1', { text: 'Kabinet hali sozlanmagan' }),
      h('p', { class: 'login__sub' }, ['assets/config.js içidagi ', h('code', { text: 'apiBase' }), " maydoniga Worker manzilini yozing (masalan https://nomzod-kabinet.xxx.workers.dev). Batafsil: kabinet-api/README.md."])
    ])]));
  }
  function showLogin(msg) {
    if (S.timer) { clearInterval(S.timer); S.timer = null; }
    closeDrawer(true);
    root.textContent = '';
    var err = h('p', { class: 'msg', role: 'alert', hidden: true });
    var info = h('p', { class: 'msg msg--info', hidden: !msg, text: msg || '' });
    var pw = h('input', { class: 'inp', id: 'pw', type: 'password', autocomplete: 'current-password', required: true, 'aria-describedby': 'pw-err' });
    var tgl = h('button', { class: 'pw__t', type: 'button', 'aria-label': "Parolni körsatiş", 'aria-pressed': 'false' }, [icon('eye')]);
    tgl.addEventListener('click', function () {
      var show = pw.type === 'password'; pw.type = show ? 'text' : 'password';
      tgl.setAttribute('aria-pressed', String(show)); tgl.setAttribute('aria-label', show ? 'Parolni yaşiriş' : 'Parolni körsatiş');
      tgl.textContent = ''; tgl.appendChild(icon(show ? 'eyeoff' : 'eye')); pw.focus();
    });
    var btn = h('button', { class: 'btn btn--red btn--block', type: 'submit', text: 'Kiriş' });
    err.id = 'pw-err';
    var form = h('form', { novalidate: true }, [
      info, err,
      h('label', { class: 'field', for: 'pw' }, [h('span', { text: 'Parol' }), h('div', { class: 'pw' }, [pw, tgl])]),
      btn
    ]);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      err.hidden = true; pw.removeAttribute('aria-invalid');
      if (!pw.value) { err.textContent = 'Parolni kiriting'; err.hidden = false; pw.setAttribute('aria-invalid', 'true'); pw.focus(); return; }
      btn.classList.add('is-loading'); btn.disabled = true;
      call('POST', '/api/login', { password: pw.value }).then(function (j) {
        token = j.token; lsSet(TKEY, token); showApp();
      }, function (e2) {
        btn.classList.remove('is-loading'); btn.disabled = false;
        err.textContent = e2.status === 401 ? 'Parol notöğri' : e2.net ? 'Server bilan aloqa yöq. Internetni tekşiring' : e2.message;
        err.hidden = false; pw.setAttribute('aria-invalid', 'true'); pw.select();
      });
    });
    root.appendChild(h('main', { class: 'login' }, [h('div', { class: 'login__card' }, [
      h('img', { class: 'login__logo', src: '../assets/logo.svg', alt: 'Nomzod' }),
      h('h1', { text: 'Kabinet' }),
      h('p', { class: 'login__sub', text: 'Rekruter iş joyi. Davom etiş uçun parolni kiriting.' }),
      form
    ])]));
    pw.focus();
  }
  function logout(msg) {
    token = ''; lsDel(TKEY); S.leads = []; S.loaded = false; S.notes = {}; closeMenu();
    if (S.dd) closeDisc(true);
    if (S.disc) { S.disc.items = []; S.disc.stats = null; S.disc.loaded = false; }
    showLogin(msg || '');
  }

  /* ================= ILOVA ================= */
  function showApp() {
    root.textContent = '';
    S.loaded = false;
    closeMenu();
    var search = h('input', { class: 'inp', type: 'search', id: 'q', placeholder: 'Ism, telefon yoki Telegram', 'aria-label': 'Nomzodni qidiriş', autocomplete: 'off', value: S.q });
    search.addEventListener('input', function () { S.q = search.value; renderBoard(); });
    el.search = search;
    el.fcount = h('span', { class: 'badge', hidden: true });
    el.fbtn = h('button', { class: 'btn btn--line btn--filter', type: 'button', 'aria-expanded': String(S.fopen), 'aria-controls': 'fpanel' }, [icon('filter'), h('span', { class: 'btn__t', text: 'Filtr' }), el.fcount]);
    el.fbtn.addEventListener('click', function () { S.fopen = !S.fopen; syncBar(); });
    el.refreshBtn = h('button', { class: 'btn btn--line btn--icon btn--refresh', type: 'button', title: 'Yangilaş', 'aria-label': 'Yangilaş' }, [icon('refresh')]);
    el.refreshBtn.addEventListener('click', function () { refresh(true); });
    var more = menu(h('button', { class: 'btn btn--line btn--icon', type: 'button', title: 'Yana', 'aria-label': 'Yana amallar' }, [icon('more')]), function () {
      var items = [];
      if (mq.matches) items.push({ icon: 'refresh', text: 'Yangilaş', fn: function () { refresh(true); } });
      items.push({ icon: 'download', text: 'CSV yuklab oliş', fn: downloadCsv });
      items.push({ check: S.archived, text: 'Arxivni körsatiş', fn: function () { S.archived = !S.archived; ui.archived = S.archived; saveUi(); refresh(); } });
      return items;
    });
    var addBtn = h('button', { class: 'btn btn--red btn--add', type: 'button', 'aria-label': 'Nomzod qöşiş' }, [icon('plus'), h('span', { class: 'btn__t', text: 'Nomzod qöşiş' })]);
    addBtn.addEventListener('click', openAdd);
    var out = h('button', { class: 'btn btn--ghost btn--sm btn--out', type: 'button', 'aria-label': 'Çiqiş' }, [icon('logout'), h('span', { text: 'Çiqiş' })]);
    out.addEventListener('click', function () { logout(''); });

    el.banner = h('div', { class: 'banner', role: 'alert', hidden: true });
    el.tabs = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Bosqiçlar' });
    el.board = h('div', { class: 'board', 'aria-label': 'Nomzodlar doskasi' });
    el.none = h('div', { class: 'none', hidden: true });
    el.secBtns = [['rec', 'Rekruting'], ['disc', 'DISC']].map(function (x) {
      var b = h('button', { type: 'button', 'data-sec': x[0], 'aria-pressed': String((ui.sec === 'disc') === (x[0] === 'disc')), text: x[1] });
      b.addEventListener('click', function () { setSection(x[0]); });
      return b;
    });
    el.disc = h('div', { class: 'dview', hidden: true }, discShell());
    el.rec = h('div', { class: 'rec' }, [
      el.banner,
      h('div', { class: 'tools' }, [
        h('div', { class: 'search' }, [icon('search'), search]),
        el.fbtn,
        h('div', { class: 'tools__sp' }), el.refreshBtn, more, addBtn
      ]),
      buildFilters(), buildVacTabs(), buildFinBar(), el.tabs,
      h('div', { class: 'boardwrap' }, [el.board, el.none])
    ]);
    root.appendChild(h('div', { class: 'app' }, [
      h('header', { class: 'topbar' }, [
        h('div', { class: 'topbar__brand' }, [h('img', { src: '../assets/logo-white.svg', alt: 'Nomzod' }), h('span', { class: 'topbar__tag', text: 'Kabinet' })]),
        h('div', { class: 'seg seg--dark secsw', role: 'group', 'aria-label': 'Bölim' }, el.secBtns),
        h('div', { class: 'topbar__sp' }), bellEl(), out
      ]),
      el.rec, el.disc
    ]));
    bindBoard();
    renderBoard();
    refresh();
    applySection();
    checkNotif(true);
    if (S.timer) clearInterval(S.timer);
    S.timer = setInterval(function () { autoRefresh(); }, 60000);
  }

  /* ---------- yuklash ---------- */
  function refresh(manual) {
    var reqs = [call('GET', '/api/leads?archived=0')];
    if (S.archived) reqs.push(call('GET', '/api/leads?archived=1'));
    if (el.refreshBtn) el.refreshBtn.disabled = true;
    return Promise.all(reqs).then(function (rs) {
      var all = [];
      rs.forEach(function (r) { all = all.concat(r.leads || []); });
      S.leads = all.map(normLead); S.loaded = true; S.last = Date.now();
      if (el.banner) el.banner.hidden = true;
      if (!S.dragging) renderBoard();
      if (S.drawer) syncDrawerFromList();
      if (manual) toast('Yangilandi');
    }).catch(function (e) {
      if (e.handled) return;
      S.loaded = true;
      showBanner(e.net ? 'Server bilan aloqa yöq. Internetni tekşirib, qayta urinib köring.' : e.message);
      renderBoard();
    }).then(function () { if (el.refreshBtn) el.refreshBtn.disabled = false; });
  }
  function showBanner(msg) {
    el.banner.textContent = '';
    var retry = h('button', { class: 'btn btn--danger btn--sm', type: 'button', text: 'Qayta urinib köriş' });
    retry.addEventListener('click', function () { refresh(true); });
    el.banner.appendChild(h('span', { text: msg })); el.banner.appendChild(retry);
    el.banner.hidden = false;
  }
  function autoRefresh() {
    if (doc.visibilityState !== 'visible' || S.drawer || S.dd || S.dragging || inflight || doc.querySelector('.modal') || !token) return;
    if (ui.sec === 'disc') discRefresh(); else refresh();
  }
  doc.addEventListener('visibilitychange', function () { if (doc.visibilityState === 'visible' && token && el.board && Date.now() - S.last > 60000) autoRefresh(); });

  /* ---------- bildirishnomalar: tayyor bo'lgan AI hisobotlar ----------
     O'qilganlar shu brauzerda saqlanadi. Kalit: nomzod + hisobot vaqti, shuning uchun qayta analiz yangi xabar bo'ladi. */
  var NKEY = 'nmzd-bildirishnoma';
  var N = { items: [], at: 0, known: null };
  function nKey(n) { return n.lead_id + '|' + n.report_at; }
  function nRead() { try { var a = JSON.parse(lsGet(NKEY)); return Array.isArray(a) ? a : null; } catch (e) { return null; } }
  function nUnread() { var r = nRead() || []; return N.items.filter(function (n) { return r.indexOf(nKey(n)) < 0; }); }
  function nMark(list) {
    var all = N.items.map(nKey), r = (nRead() || []).concat(list.map(nKey));
    lsSet(NKEY, JSON.stringify(all.filter(function (k) { return r.indexOf(k) >= 0; })));
    paintBell();
  }
  function bellEl() {
    el.bellN = h('span', { class: 'bell__n', hidden: true });
    el.bell = h('button', { class: 'btn btn--ghost btn--icon bell', type: 'button', title: 'Bildirişnomalar' }, [icon('bell'), el.bellN]);
    var m = menu(el.bell, function () {
      if (!N.items.length) return [{ icon: 'bell', text: 'Hali tayyor hisobot yöq', fn: function () {} }];
      var un = nUnread(), out = N.items.map(function (n) {
        var isNew = un.indexOf(n) >= 0, ball = n.report_ball === null || n.report_ball === '' ? '' : ' · ball ' + n.report_ball;
        return { icon: 'spark', cls: 'ntf' + (isNew ? ' ntf--new' : ''), fn: function () { openNotif(n); }, node: h('span', { class: 'ntf__t' }, [
          h('b', { text: n.fullname || 'Nomzod' }), h('small', { text: (isNew ? 'Yangi hisobot tayyor' : 'Hisobot tayyor') + ball + ' · ' + aiDate(n.report_at) })]) };
      });
      if (un.length > 1) out.push({ icon: 'check', text: 'Hammasini öqilgan deb belgilaş', fn: function () { nMark(un); } });
      return out;
    });
    m.classList.add('menu--ntf');
    paintBell();
    return m;
  }
  function paintBell() {
    if (!el.bell) return;
    var c = nUnread().length;
    el.bellN.textContent = c > 9 ? '9+' : String(c); el.bellN.hidden = !c;
    el.bell.classList.toggle('bell--on', !!c);
    el.bell.setAttribute('aria-label', 'Bildirişnomalar' + (c ? ': ' + c + ' ta yangi' : ''));
  }
  function openNotif(n) {
    nMark([n]);
    function go() {
      if (!byId(n.lead_id)) { toast('Nomzod topilmadi', true); return; }
      if (ui.sec === 'disc') setSection('rec');
      ui.tab = 'ai'; saveUi();
      openDrawer(n.lead_id);
    }
    if (byId(n.lead_id)) go(); else refresh().then(go);
  }
  function checkNotif(force) {
    if (!token || !el.bell || (!force && (doc.visibilityState !== 'visible' || Date.now() - N.at < 15000))) return;
    N.at = Date.now();
    call('GET', '/api/notifications').then(function (r) {
      N.items = r.items || [];
      if (nRead() === null) lsSet(NKEY, JSON.stringify(N.items.map(nKey))); // birinchi marta: eskilari yangi deb chiqmaydi
      var un = nUnread(), d = S.drawer;
      var fresh = un.filter(function (n) { return !N.known || N.known.indexOf(nKey(n)) < 0; });
      N.known = N.items.map(nKey);
      paintBell();
      if (!fresh.length) return;
      refreshAnalysis();
      if (doc.querySelector('.modal')) return; // ochiq oyna ustidan boshqa karta ochilmaydi, qo'ng'iroqchada qoladi
      var one = fresh[0];
      if (fresh.length > 1) toast(fresh.length + ' ta hisobot tayyor. Qönğiroqçadan oçing.');
      else if (d && d.id === one.lead_id) toast('Hisobot tayyor');
      else toast('Hisobot tayyor: ' + (one.fullname || 'Nomzod'), false, { label: 'Oçiş', fn: function () { openNotif(one); } });
    }, function () {});
  }
  setInterval(checkNotif, 30000);
  window.addEventListener('focus', function () { checkNotif(); });
  doc.addEventListener('visibilitychange', function () { checkNotif(); });

  /* ---------- filtr ---------- */
  function hasYn() { return S.leads.some(function (l) { return !!l.yn; }); } // eski Worker yn yubormaydi
  function finOn() { return S.vac === 'finansist' && hasYn(); }
  function finCount() { var f = S.fin; return (f.exp ? 1 : 0) + (f.pay ? 1 : 0) + FIN_TG.filter(function (t) { return f[t[0]]; }).length; }
  function finMatch(l) {
    var y = l.yn || {}, f = S.fin;
    if (f.exp && !(EXP_RANK[y.y1] >= EXP_RANK[f.exp])) return false;
    if (f.pay && y.y13 !== f.pay) return false;
    return FIN_TG.every(function (t) { return !f[t[0]] || t[2](y); });
  }
  function visibleLeads() {
    var q = S.q.trim().toLowerCase(), qd = q.replace(/\D/g, ''), fin = finOn();
    return S.leads.filter(function (l) {
      if (!S.archived && l.archived) return false;
      if (S.vac && l.vacancy !== S.vac) return false;
      if (S.xul && xk(l.xulosa) !== S.xul) return false;
      if (fin && !finMatch(l)) return false;
      if (q) {
        var hit = String(l.fullname || '').toLowerCase().indexOf(q) >= 0 || String(l.telegram || '').toLowerCase().indexOf(q) >= 0 ||
          (qd.length >= 3 && String(l.phone || '').replace(/\D/g, '').indexOf(qd) >= 0) || String(l.phone || '').toLowerCase().indexOf(q) >= 0;
        if (!hit) return false;
      }
      return true;
    });
  }
  function sortCol(a, b) { return (a.position - b.position) || (String(b.created_at).localeCompare(String(a.created_at))); }
  function ballOf(l) { return l.ball === null || l.ball === undefined ? -1 : Number(l.ball); }
  // S.sort faqat ko'rsatish tartibi: pozitsiyalar o'zgarmaydi
  function viewCmp(a, b) {
    if (S.sort === 'new') return String(b.created_at).localeCompare(String(a.created_at));
    if (S.sort === 'ball') return (ballOf(b) - ballOf(a)) || sortCol(a, b);
    return sortCol(a, b);
  }
  function colItems(vis, id) { return vis.filter(function (l) { return l.status === id; }).sort(viewCmp); }
  // ustunning eng tepasi (eng kichik position), o'zidan tashqari
  function topOf(status, exceptId) { return S.leads.filter(function (l) { return l.status === status && l.id !== exceptId && !l.archived; }).sort(sortCol)[0] || null; }

  function chipBtn(cls, kids, onClick) {
    var b = h('button', { class: 'fchip' + (cls ? ' ' + cls : ''), type: 'button', 'aria-pressed': 'false' }, kids);
    b.addEventListener('click', onClick);
    return b;
  }
  function filtersChanged() { ui.xul = S.xul; ui.sort = S.sort; ui.fin = S.fin; ui.vac = S.vac; saveUi(); renderBoard(); }
  function resetFin() { S.fin = finNorm(); }
  function buildFilters() {
    el.xulBtns = XUL.map(function (x) {
      return chipBtn('', [x[0] ? h('span', { class: 'dot dot--' + x[0] }) : null, x[1]], function () { S.xul = x[0]; filtersChanged(); });
    });
    el.sortBtns = SORTS.map(function (x) { return chipBtn('', [x[1]], function () { S.sort = x[0]; filtersChanged(); }); });
    el.fclear = h('button', { class: 'linkbtn', type: 'button', text: 'Tozalaş' });
    el.fclear.addEventListener('click', function () { S.xul = ''; S.sort = ''; filtersChanged(); el.fbtn.focus(); });
    el.fpanel = h('div', { class: 'fpanel', id: 'fpanel', role: 'region', 'aria-label': 'Filtr', hidden: true }, [
      h('div', { class: 'fgroup', role: 'group', 'aria-label': 'Xulosa' }, [h('span', { class: 'fgroup__l', text: 'Xulosa' })].concat(el.xulBtns)),
      h('div', { class: 'fgroup', role: 'group', 'aria-label': 'Tartib' }, [h('span', { class: 'fgroup__l', text: 'Tartib' })].concat(el.sortBtns)),
      el.fclear
    ]);
    return el.fpanel;
  }
  function buildVacTabs() {
    el.vacBtns = [{ id: '', t: 'Barçasi' }].concat(VACS).map(function (v) {
      var n = h('small');
      var b = h('button', { class: 'vtab', type: 'button', 'data-vac': v.id, 'aria-pressed': 'false' }, [h('span', { text: v.t }), n]);
      b.addEventListener('click', function () { S.vac = v.id; filtersChanged(); });
      return { id: v.id, b: b, n: n };
    });
    el.new7 = h('span', { class: 'vbar__new' });
    return h('div', { class: 'vbar' }, [h('div', { class: 'vbar__tabs', role: 'group', 'aria-label': 'Vakansiya' }, el.vacBtns.map(function (x) { return x.b; })), el.new7]);
  }
  function selectEl(label, opts, onChange) {
    var s = h('select', { class: 'fsel', 'aria-label': label }, opts.map(function (o) { return h('option', { value: o[0], text: o[1] }); }));
    s.addEventListener('change', function () { onChange(s.value); });
    return s;
  }
  function buildFinBar() {
    el.finExp = selectEl('Tajriba', FIN_EXP, function (v) { S.fin.exp = v; filtersChanged(); });
    el.finPay = selectEl('Kutilayotgan maoş', FIN_PAY, function (v) { S.fin.pay = v; filtersChanged(); });
    el.finBtns = FIN_TG.map(function (t) { return chipBtn('fchip--tg', [icon('check'), t[1]], function () { S.fin[t[0]] = !S.fin[t[0]]; filtersChanged(); }); });
    el.finN = h('span', { class: 'finbar__n', role: 'status' });
    el.finClear = h('button', { class: 'linkbtn', type: 'button', text: 'Tozalaş' });
    el.finClear.addEventListener('click', function () { resetFin(); filtersChanged(); el.finExp.focus(); });
    el.finbar = h('div', { class: 'finbar', role: 'group', 'aria-label': 'Finansist filtrlari', hidden: true },
      [el.finExp].concat(el.finBtns, [el.finPay, el.finN, el.finClear]));
    return el.finbar;
  }
  function syncBar(vis) {
    if (!el.fpanel) return;
    vis = vis || visibleLeads();
    var act = S.leads.filter(function (l) { return !l.archived; });
    el.vacBtns.forEach(function (x) {
      x.b.setAttribute('aria-pressed', String(x.id === S.vac));
      x.n.textContent = S.loaded ? String(x.id ? act.filter(function (l) { return l.vacancy === x.id; }).length : act.length) : '';
    });
    var w7 = Date.now() - 7 * 86400000;
    var n7 = act.filter(function (l) { return (!S.vac || l.vacancy === S.vac) && new Date(l.created_at).getTime() >= w7; }).length;
    el.new7.textContent = S.loaded ? '7 kunda ' + n7 + ' ta yangi' : '';
    var n = (S.xul ? 1 : 0) + (S.sort ? 1 : 0);
    el.fcount.textContent = String(n); el.fcount.hidden = !n;
    el.fbtn.setAttribute('aria-label', 'Filtr' + (n ? ': ' + n + ' ta faol' : ''));
    el.fbtn.setAttribute('aria-expanded', String(S.fopen));
    el.fpanel.hidden = !S.fopen;
    el.xulBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', String(XUL[i][0] === S.xul)); });
    el.sortBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', String(SORTS[i][0] === S.sort)); });
    el.fclear.hidden = !n;
    el.finbar.hidden = !finOn();
    el.finExp.value = S.fin.exp; el.finPay.value = S.fin.pay;
    el.finExp.classList.toggle('is-on', !!S.fin.exp); el.finPay.classList.toggle('is-on', !!S.fin.pay);
    el.finBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', String(S.fin[FIN_TG[i][0]])); });
    el.finN.textContent = vis.length + ' ta nomzod';
    el.finClear.hidden = !finCount();
    el.finbar.classList.toggle('is-active', !!finCount());
  }
  function paintNone(vis) {
    var none = S.loaded && S.leads.length && !vis.length;
    el.none.hidden = !none; el.board.hidden = !!none; el.tabs.hidden = !!none;
    if (!none) return;
    var filtered = S.q || S.xul || (finOn() && finCount());
    el.none.textContent = '';
    var b = h('button', { class: 'btn btn--line', type: 'button', text: filtered ? 'Filtrlarni tozalaş' : 'Barça nomzodlarni körsatiş' });
    b.addEventListener('click', function () {
      if (filtered) { S.q = ''; el.search.value = ''; S.xul = ''; resetFin(); } else S.vac = '';
      filtersChanged(); el.search.focus();
    });
    el.none.appendChild(h('h2', { text: filtered ? 'Bu filtrlarga mos nomzod yöq' : 'Bu vakansiyada hozirça nomzod yöq' }));
    el.none.appendChild(h('p', { text: filtered ? 'Qidiruv yoki filtr şartlarini yumşatib köring.' : 'Yangi ariza kelganda şu yerda körinadi.' }));
    el.none.appendChild(b);
  }

  /* ---------- doska ---------- */
  function finFacts(l) {
    var y = l.yn, out = [];
    if (l.vacancy !== 'finansist') return l.tajriba ? h('div', { class: 'card__facts', text: 'Tajriba: ' + l.tajriba + (l.vacancy === 'hr' ? ' / 6' : '') }) : null;
    if (!y) return null;
    if (EXP_RANK[y.y1]) out.push(y.y1 + ' yil');
    if (y.y3) out.push(y.y3 === 'ha' ? '1C' : '1C yöq');
    var pay = { past: '1 000 $ gaça', mos: '1 000–1 500 $', yuqori: '1 500 $+' }[y.y13];
    if (pay) out.push(pay);
    return out.length ? h('div', { class: 'card__facts', text: out.join(' · ') }) : null;
  }
  /* kartadagi qisqacha ma'lumot: [savol, "ha" bo'lsa, "yo'q" bo'lsa]; muhimi oldin */
  var BRIEF = {
    hr: [['y1', 'CEO bilan işlagan', 'CEO bilan işlamagan'], ['y5', 'HR tizimini qurgan', 'HR tizimini qurmagan'], ['y6', 'jamoa boşqargan', 'jamoa boşqarmagan'], ['y2', 'kadr qarorida qatnaşgan', 'kadr qarorida qatnaşmagan'], ['y4', 'işdan böşatiş suhbatini ötkazgan', 'işdan böşatiş suhbatini ötkazmagan'], ['y3', 'rokirovka qilgan', 'rokirovka qilmagan'], ['y7', 'ofisda işlay oladi', 'ofisda işlay olmaydi']],
    finansist: [['y5', 'hisobot tuzgan', 'hisobot tuzmagan'], ['y11', 'boşqaruv hisobi bor', 'boşqaruv hisobi yöq'], ['y12', 'amaliy savol töğri', 'amaliy savol notöğri'], ['y10', 'ofisda işlay oladi', 'ofisda işlay olmaydi']],
    sotuv: [['s1', 'sotuvda işlagan', 'sotuvda işlamagan'], ['s2', 'reja bilan işlagan', 'reja bilan işlamagan'], ['s3', 'CRM biladi', 'CRM bilmaydi'], ['s4', 'rusça gaplaşadi', 'rusça gaplaşmaydi'], ['c1', '50+ qönğiroq qilgan', '50+ qönğiroq qilmagan'], ['c2', 'sovuq qönğiroq qilgan', 'sovuq qönğiroq qilmagan'], ['r1', 'mijoz kutib olgan', 'mijoz kutib olmagan'], ['r2', 'tölov va şartnoma bilan işlagan', 'tölov va şartnoma bilan işlamagan'], ['c3', 'smenada işlay oladi', 'smenada işlay olmaydi'], ['r3', 'mijozlar oqimiga tayyor', 'mijozlar oqimiga tayyor emas'], ['s5', 'töliq stavkaga tayyor', 'töliq stavkaga tayyor emas']],
    amaliyot: [['y1', 'HR tajribasi bor', 'HR tajribasi yöq'], ['y3', 'notaniş bilan gaplaşa oladi', 'notaniş bilan gaplaşa olmaydi'], ['y4', 'Excel biladi', 'Excel bilmaydi'], ['y5', 'rusça gaplaşadi', 'rusça gaplaşmaydi'], ['y2', 'tadbir taşkil qilgan', 'tadbir taşkil qilmagan'], ['y6', 'ofisga kela oladi', 'ofisga kela olmaydi']]
  };
  function briefSt(id, v) { // finansistdagi variantli javoblar ha/yo'q ga keltiriladi
    if (!v) return '';
    if (id === 'y11') return v === 'ishlamagan' ? 'yoq' : 'ha';
    if (id === 'y12') return v === 'dek' ? 'ha' : 'yoq';
    return v;
  }
  function cardBrief(l) {
    var y = l.yn, ok = [], no = [], out = [];
    if (y) (BRIEF[l.vacancy] || []).forEach(function (f) { var v = briefSt(f[0], y[f[0]]); if (v === 'ha') ok.push(f[1]); else if (v === 'yoq') no.push(f[2]); });
    function line(cls, ic, txt) { out.push(h('div', { class: 'brief__l brief__l--' + cls }, [icon(ic), h('span', { text: txt.charAt(0).toUpperCase() + txt.slice(1) })])); }
    if (ok.length) line('ok', 'check', ok.slice(0, 2).join(', '));
    if (no.length) line('no', 'x', no.slice(0, 2).join(', ') + (no.length > 2 ? ' +' + (no.length - 2) : ''));
    var s = l.sifatlar, ks = s ? Object.keys(s).sort(function (a, b) { return s[b] - s[a]; }) : [];
    if (ks.length) {
      var hi = ks[0], lo = ks[ks.length - 1];
      if (s[hi] >= 4) out.push(h('div', { class: 'brief__t' }, [h('b', { text: 'Kuçli: ' }), toNew(hi) + ' ' + Number(s[hi]).toFixed(1)]));
      if (s[lo] <= 3) out.push(h('div', { class: 'brief__t' }, [h('b', { text: 'Zaif: ' }), toNew(lo) + ' ' + Number(s[lo]).toFixed(1)]));
    }
    return out.length ? h('div', { class: 'brief' }, out) : null;
  }
  function cardEl(l) {
    var x = xk(l.xulosa), hasBall = l.ball !== null && l.ball !== undefined;
    var top = h('div', { class: 'card__top' }, [h('div', { class: 'card__name', text: l.fullname || '—' })]);
    if (hasBall) top.appendChild(h('span', { class: 'pill pill--' + (x || 'none'), title: x ? noEmo(l.xulosa) : 'Ball', text: String(l.ball) }));
    var row = h('div', { class: 'card__row' });
    if (!S.vac) row.appendChild(h('span', { class: 'chip chip--' + (VAC_NAME[l.vacancy] ? l.vacancy : 'hr'), text: VAC_NAME[l.vacancy] || l.vacancy || '' }));
    typesOf(l).forEach(function (t) { row.appendChild(h('span', { class: 'chip chip--t', text: TYPE_NAME[t] })); });
    if (l.belgilar > 0) row.appendChild(h('span', { class: 'chip chip--warn', title: 'Belgilar soni' }, ['⚠ ' + l.belgilar]));
    if ((l.scr_score !== null && l.scr_score !== undefined) || l.scr_verdict) {
      var vd = scrVerdict(l.scr_verdict), sv = (l.scr_score !== null && l.scr_score !== undefined) ? Number(l.scr_score).toFixed(1) : '';
      row.appendChild(h('span', { class: 'scrb scrb--' + (vd ? vd.tone : 'none'), title: 'Saralaş suhbati: ' + (sv ? sv + '/5' : 'baholanmagan') + (vd ? ' · ' + toNew(vd.text) : '') }, ['S' + (sv ? ' ' + sv : '')]));
    }
    if (l.client) row.appendChild(h('span', { class: 'chip chip--client', title: 'Mijoz', text: l.client }));
    var foot = h('div', { class: 'card__foot' }, [h('span', { title: fmtDate(l.created_at), text: rel(l.created_at) })]);
    if (l.has_cv) foot.appendChild(h('span', { class: 'card__cv', title: 'Rezyume bor' }, [icon('clip')]));
    if (l.rating) foot.appendChild(stars(l.rating));
    return h('article', { class: 'card' + (l.archived ? ' card--archived' : ''), 'data-id': l.id, tabindex: '0', role: 'button',
      'aria-label': (l.fullname || '') + '. ' + (COLMAP[l.status] ? COLMAP[l.status].t : '') + (hasBall ? '. Ball ' + l.ball : '') + (l.archived ? '. Arxivda' : '') },
      [top, finFacts(l), cardBrief(l), row.firstChild ? row : null, foot]);
  }
  function renderBoard() {
    if (!el.board) return;
    var scrollL = el.board.scrollLeft, bodies = {};
    Array.prototype.forEach.call(el.board.querySelectorAll('.col'), function (c) { var b = c.querySelector('.col__body'); if (b) bodies[c.getAttribute('data-col')] = b.scrollTop; });
    var vis = visibleLeads();
    el.board.textContent = '';
    if (!S.mob || !COLMAP[S.mob]) S.mob = 'yangi';
    COLS.forEach(function (c) {
      var items = colItems(vis, c.id);
      var collapsed = !!c.side && !!ui.collapsed[c.id];
      var cnt = h('span', { class: 'col__n', text: String(items.length), 'aria-label': items.length + ' ta' });
      var head = h('div', { class: 'col__h' }, [h('span', { class: 'col__t', text: c.t }), cnt]);
      if (c.side) {
        var tg = h('button', { class: 'col__tg', type: 'button', 'aria-expanded': String(!collapsed), 'aria-label': c.t + (collapsed ? ': oçiş' : ': yiğiş') }, [icon('chev')]);
        tg.firstChild.style.transform = collapsed ? 'none' : 'rotate(-90deg)';
        tg.addEventListener('click', function (e) { e.stopPropagation(); ui.collapsed[c.id] = !ui.collapsed[c.id]; saveUi(); renderBoard(); });
        head.insertBefore(tg, head.firstChild);
      }
      var body = h('div', { class: 'col__body' });
      if (!S.loaded) { for (var i = 0; i < (c.id === 'yangi' ? 3 : c.side ? 0 : 1); i++) body.appendChild(h('div', { class: 'skel' })); }
      else if (!items.length) body.appendChild(h('div', { class: 'col__empty', text: S.q || S.vac || S.xul ? 'Topilmadi' : 'Bu bosqiçda nomzod yöq' }));
      items.forEach(function (l) { body.appendChild(cardEl(l)); });
      var col = h('section', { class: 'col' + (c.side ? ' col--side' : '') + (collapsed ? ' col--collapsed' : '') + (c.id === S.mob ? ' is-active' : ''), 'data-col': c.id, 'aria-label': c.t }, [head, body]);
      col.style.setProperty('--acc', c.c);
      if (collapsed) col.addEventListener('click', function () { ui.collapsed[c.id] = false; saveUi(); renderBoard(); });
      el.board.appendChild(col);
      if (bodies[c.id]) body.scrollTop = bodies[c.id];
    });
    el.board.scrollLeft = scrollL;
    renderTabs(vis);
    syncBar(vis);
    paintNone(vis);
    if (S.loaded && !S.leads.length && !S.q) {
      // butunlay bo'sh holat: yangi ustunda ko'rsatma
      var yb = el.board.querySelector('[data-col="yangi"] .col__body');
      if (yb) { yb.textContent = ''; yb.appendChild(h('div', { class: 'col__empty', text: 'Hozirça nomzod yöq. Saytdagi anketa yoki "Nomzod qöşiş" orqali qöşiladi.' })); }
    }
  }
  function renderTabs(vis) {
    el.tabs.textContent = '';
    COLS.forEach(function (c) {
      var n = colItems(vis, c.id).length;
      var t = h('button', { class: 'tab', type: 'button', role: 'tab', 'aria-selected': String(c.id === S.mob) }, [c.t, h('small', { text: String(n) })]);
      t.addEventListener('click', function () { S.mob = c.id; renderBoard(); var a = el.tabs.querySelector('[aria-selected=true]'); if (a && a.scrollIntoView) a.scrollIntoView({ inline: 'center', block: 'nearest' }); });
      el.tabs.appendChild(t);
    });
  }

  /* ---------- ko'chirish (optimistik) ---------- */
  function calcPos(prev, next) {
    if (prev && next) return (prev.position + next.position) / 2;
    if (prev) return prev.position + 1000;
    if (next) return next.position - 1000;
    return 0;
  }
  function patchLead(id, body) {
    inflight++;
    return call('PATCH', '/api/leads/' + id, body).then(function (r) { inflight--; return r; }, function (e) { inflight--; throw e; });
  }
  function moveLead(id, status, prev, next, focus) {
    var l = byId(id); if (!l) return;
    var old = { status: l.status, position: l.position };
    var pos = calcPos(prev, next);
    if (old.status === status && old.position === pos) return;
    l.status = status; l.position = pos;
    renderBoard();
    if (focus) focusCard(id);
    patchLead(id, { status: status, position: pos }).then(function () {
      if (S.drawer && S.drawer.id === id) { S.drawer.lead.status = status; loadDetail(id, true); }
    }, function (e) {
      if (e.handled) return;
      l.status = old.status; l.position = old.position; renderBoard();
      toast('Köçirib bölmadi: ' + e.message, true);
    });
  }
  function focusCard(id) { var c = el.board.querySelector('.card[data-id="' + id + '"]'); if (c) c.focus({ preventScroll: false }); }

  /* ---------- sürish (Pointer Events) ---------- */
  var drag = null, suppressClick = false;
  function bindBoard() {
    el.board.addEventListener('pointerdown', onDown);
    el.board.addEventListener('click', function (e) {
      if (suppressClick) { e.preventDefault(); e.stopPropagation(); return; }
      var c = e.target.closest('.card'); if (c) openDrawer(c.getAttribute('data-id'));
    });
    el.board.addEventListener('keydown', onCardKey);
  }
  function onCardKey(e) {
    var c = e.target.closest && e.target.closest('.card'); if (!c || e.target !== c) return;
    var id = c.getAttribute('data-id'), l = byId(id); if (!l) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDrawer(id); return; }
    if (!e.altKey) return;
    var vis = visibleLeads(), k = e.key, ci = COLS.map(function (x) { return x.id; }).indexOf(l.status);
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      e.preventDefault();
      var ni = ci + (k === 'ArrowLeft' ? -1 : 1); if (ni < 0 || ni >= COLS.length) return;
      var tid = COLS[ni].id, items = colItems(vis, tid);
      moveLead(id, tid, null, S.sort ? topOf(tid, id) : items[0] || null, true); toast('Köçirildi: ' + COLS[ni].t);
    } else if (k === 'ArrowUp' || k === 'ArrowDown') {
      e.preventDefault();
      if (S.sort) { toast('Qölda tartiblaş uçun «Oddiy» tartibni tanlang'); return; }
      var items2 = colItems(vis, l.status), i = items2.indexOf(l);
      if (k === 'ArrowUp' && i > 0) moveLead(id, l.status, items2[i - 2] || null, items2[i - 1], true);
      else if (k === 'ArrowDown' && i >= 0 && i < items2.length - 1) moveLead(id, l.status, items2[i + 1], items2[i + 2] || null, true);
    }
  }
  function onDown(e) {
    if (mq.matches || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
    var card = e.target.closest('.card'); if (!card || e.target.closest('a,button,input,select,textarea')) return;
    drag = { card: card, id: card.getAttribute('data-id'), sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, type: e.pointerType, started: false, timer: null };
    if (e.pointerType !== 'mouse') drag.timer = setTimeout(function () { if (drag && !drag.started) startDrag(); }, 320);
    doc.addEventListener('pointermove', onMove);
    doc.addEventListener('pointerup', onUp);
    doc.addEventListener('pointercancel', onCancel);
    doc.addEventListener('keydown', onDragKey);
  }
  function blockTouch(e) { if (e.cancelable) e.preventDefault(); }
  function startDrag() {
    var d = drag, r = d.card.getBoundingClientRect();
    d.started = true; S.dragging = true; clearTimeout(d.timer);
    d.ox = d.lx - r.left; d.oy = d.ly - r.top;
    d.ghost = d.card.cloneNode(true); d.ghost.classList.add('ghost'); d.ghost.removeAttribute('tabindex');
    d.ghost.style.width = r.width + 'px'; d.ghost.style.left = r.left + 'px'; d.ghost.style.top = r.top + 'px';
    d.ph = h('div', { class: 'ph' }); d.ph.style.height = r.height + 'px';
    d.card.parentNode.insertBefore(d.ph, d.card);
    d.card.classList.add('is-hidden');
    doc.body.appendChild(d.ghost); doc.body.classList.add('is-dragging');
    doc.addEventListener('touchmove', blockTouch, { passive: false });
    d.raf = requestAnimationFrame(autoScroll);
    updateTarget();
  }
  function onMove(e) {
    if (!drag || e.pointerId === undefined) return;
    drag.lx = e.clientX; drag.ly = e.clientY;
    if (!drag.started) {
      var dist = Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy);
      if (drag.type === 'mouse') { if (dist > 6) startDrag(); }
      else if (dist > 10) endDrag(); // barmoq sürildi — bu sahifa aylantirish
      return;
    }
    e.preventDefault();
    drag.ghost.style.left = (drag.lx - drag.ox) + 'px'; drag.ghost.style.top = (drag.ly - drag.oy) + 'px';
    updateTarget();
  }
  function updateTarget() {
    var d = drag, g = d.ghost; g.style.left = (d.lx - d.ox) + 'px'; g.style.top = (d.ly - d.oy) + 'px';
    var t = doc.elementFromPoint(d.lx, d.ly), col = t && t.closest ? t.closest('.col') : null;
    Array.prototype.forEach.call(el.board.querySelectorAll('.col.is-over'), function (c) { if (c !== col) c.classList.remove('is-over'); });
    if (!col) return;
    col.classList.add('is-over'); d.col = col;
    var body = col.querySelector('.col__body'), cards = Array.prototype.filter.call(body.querySelectorAll('.card'), function (c) { return !c.classList.contains('is-hidden'); });
    var before = null;
    for (var i = 0; i < cards.length; i++) { var r = cards[i].getBoundingClientRect(); if (d.ly < r.top + r.height / 2) { before = cards[i]; break; } }
    if (col.classList.contains('col--collapsed')) { before = null; }
    if (S.sort) before = body === d.card.parentNode ? d.card : cards[0] || null; // tartiblanganda ustun ichida joy tanlanmaydi
    var want = before || null;
    if (d.ph.parentNode !== body || d.ph.nextElementSibling !== want) {
      if (want) body.insertBefore(d.ph, want); else body.appendChild(d.ph);
    }
  }
  function autoScroll() {
    var d = drag; if (!d || !d.started) return;
    var br = el.board.getBoundingClientRect(), edge = 70, sp = 0;
    if (d.lx < br.left + edge) sp = -Math.ceil((br.left + edge - d.lx) / 5); else if (d.lx > br.right - edge) sp = Math.ceil((d.lx - (br.right - edge)) / 5);
    if (sp) { el.board.scrollLeft += Math.max(-22, Math.min(22, sp)); updateTarget(); }
    var body = d.col && d.col.querySelector('.col__body');
    if (body && !d.col.classList.contains('col--collapsed')) {
      var r = body.getBoundingClientRect(), vs = 0;
      if (d.ly < r.top + 60) vs = -Math.ceil((r.top + 60 - d.ly) / 4); else if (d.ly > r.bottom - 60) vs = Math.ceil((d.ly - (r.bottom - 60)) / 4);
      if (vs) { body.scrollTop += Math.max(-22, Math.min(22, vs)); updateTarget(); }
    }
    d.raf = requestAnimationFrame(autoScroll);
  }
  function endDrag() {
    var d = drag; if (!d) return;
    clearTimeout(d.timer); if (d.raf) cancelAnimationFrame(d.raf);
    doc.removeEventListener('pointermove', onMove); doc.removeEventListener('pointerup', onUp); doc.removeEventListener('pointercancel', onCancel);
    doc.removeEventListener('keydown', onDragKey); doc.removeEventListener('touchmove', blockTouch);
    if (d.started) {
      if (d.ghost && d.ghost.parentNode) d.ghost.parentNode.removeChild(d.ghost);
      doc.body.classList.remove('is-dragging');
      Array.prototype.forEach.call(el.board.querySelectorAll('.col.is-over'), function (c) { c.classList.remove('is-over'); });
    }
    drag = null; S.dragging = false;
    return d;
  }
  function onCancel() { var d = endDrag(); if (d && d.started) { if (d.ph.parentNode) d.ph.parentNode.removeChild(d.ph); d.card.classList.remove('is-hidden'); } }
  function onDragKey(e) { if (e.key === 'Escape') { e.stopPropagation(); onCancel(); } }
  function onUp() {
    var d = endDrag(); if (!d || !d.started) return;
    suppressClick = true; setTimeout(function () { suppressClick = false; }, 60);
    var ph = d.ph, col = ph.closest ? ph.closest('.col') : null;
    if (!col || !col.getAttribute('data-col')) { if (ph.parentNode) ph.parentNode.removeChild(ph); d.card.classList.remove('is-hidden'); return; }
    var status = col.getAttribute('data-col'), body = col.querySelector('.col__body');
    var prevEl = ph.previousElementSibling, nextEl = ph.nextElementSibling;
    function ld(n) { while (n && !(n.classList && n.classList.contains('card') && !n.classList.contains('is-hidden'))) n = null; return n ? byId(n.getAttribute('data-id')) : null; }
    var prev = ld(prevEl), next = ld(nextEl);
    if (col.classList.contains('col--collapsed')) { var arr = colItems(visibleLeads(), status).sort(sortCol); prev = arr[arr.length - 1] || null; next = prev ? null : topOf(status, d.id); }
    if (S.sort) {
      var cur = byId(d.id);
      if (ph.parentNode) ph.parentNode.removeChild(ph); d.card.classList.remove('is-hidden');
      if (cur && cur.status !== status) moveLead(d.id, status, null, topOf(status, d.id), false);
      return;
    }
    if (ph.parentNode) ph.parentNode.removeChild(ph); d.card.classList.remove('is-hidden');
    if (prev && prev.id === d.id) prev = null; if (next && next.id === d.id) next = null;
    moveLead(d.id, status, prev, next, false);
  }

  /* ================= DRAWER ================= */
  var lastFocus = null;
  function setInert(n, on) { if (!n) return; if (on) n.setAttribute('inert', ''); else n.removeAttribute('inert'); }
  function newState(id, scrim, dw) {
    var l = byId(id);
    return { id: id, lead: Object.assign({}, l), full: false, tab: isTab(ui.tab) && (ui.tab !== 'scr' || SCR) ? ui.tab : 'info', scr: null, scrim: scrim, el: dw };
  }
  function openDrawer(id) {
    if (!byId(id)) return;
    if (S.drawer) closeDrawer(true);
    closeMenu();
    lastFocus = doc.activeElement;
    var scrim = h('div', { class: 'scrim' });
    scrim.addEventListener('click', function () { closeDrawer(); });
    var dw = h('aside', { class: 'drawer drawer--lead', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dw-name', tabindex: '-1' });
    S.drawer = newState(id, scrim, dw);
    doc.body.appendChild(scrim); doc.body.appendChild(dw);
    setInert(root, true);
    buildDrawer();
    loadDetail(id);
    var f = dw.querySelector('[data-f="close"]'); if (f) f.focus();
  }
  // drawer ichida yozilayotgan maydon bo'lsa, saqlanishi uchun fokusni olib qo'yamiz
  function blurInside(d) { var a = doc.activeElement; if (a && d.el.contains(a) && a.tagName === 'INPUT') a.blur(); }
  function closeDrawer(quiet) {
    var d = S.drawer; if (!d) return;
    blurInside(d); closeMenu();
    if (d.scr) scrFlush(d.scr);
    S.drawer = null;
    if (d.scrim && d.scrim.parentNode) d.scrim.parentNode.removeChild(d.scrim);
    if (d.el && d.el.parentNode) d.el.parentNode.removeChild(d.el);
    setInert(root, false);
    if (!quiet) {
      var c = el.board && el.board.querySelector('.card[data-id="' + d.id + '"]');
      if (c) c.focus({ preventScroll: true }); else if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
  }
  function neighbours() {
    var d = S.drawer, list = colItems(visibleLeads(), d.lead.status), i = -1;
    list.forEach(function (l, n) { if (l.id === d.id) i = n; });
    return { prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null };
  }
  function stepLead(dir) {
    var d = S.drawer; if (!d) return;
    var to = neighbours()[dir > 0 ? 'next' : 'prev']; if (!to) return;
    var f = doc.activeElement && doc.activeElement.getAttribute && doc.activeElement.getAttribute('data-f');
    blurInside(d); closeMenu();
    if (d.scr) scrFlush(d.scr);
    S.drawer = newState(to.id, d.scrim, d.el);
    buildDrawer();
    loadDetail(to.id);
    var t = f && d.el.querySelector('[data-f="' + f + '"]');
    if (t && !t.disabled) t.focus(); else d.el.focus();
  }
  function syncDrawerFromList() {
    var d = S.drawer; if (!d) return;
    var l = byId(d.id); if (!l) return;
    Object.keys(l).forEach(function (k) { if (['yn', 'answers', 'scores', 'events'].indexOf(k) < 0) d.lead[k] = l[k]; });
  }
  function loadDetail(id, keepOpen) {
    return call('GET', '/api/leads/' + id).then(function (r) {
      var d = S.drawer; if (!d || d.id !== id) return;
      testsReady.then(function () {
        if (!S.drawer || S.drawer.id !== id) return;
        var cur = S.drawer.lead, keep = { status: cur.status, rating: cur.rating, client: cur.client, archived: cur.archived };
        S.drawer.lead = normLead(Object.assign({}, r.lead, keepOpen ? keep : {})); S.drawer.full = true;
        paintHead(); paintCount(); paintBody();
      });
    }, function (e) {
      if (e.handled) return;
      var d = S.drawer; if (!d || d.id !== id) return;
      var b = d.el.querySelector('.dw__body'); if (b) { b.textContent = ''; b.appendChild(h('div', { class: 'empty' }, [h('h3', { text: 'Yuklab bölmadi' }), h('p', { text: e.message })])); }
    });
  }
  function patchField(body, okMsg) {
    var d = S.drawer, id = d.id, l = byId(id);
    var oldL = l ? Object.assign({}, l) : null, oldD = Object.assign({}, d.lead);
    Object.keys(body).forEach(function (k) { if (l) l[k] = body[k]; d.lead[k] = body[k]; });
    renderBoard();
    paintHead();
    return patchLead(id, body).then(function () {
      if (okMsg) toast(okMsg);
      if (S.drawer && S.drawer.id === id) loadDetail(id, true);
      return true;
    }, function (e) {
      if (e.handled) return false;
      if (l && oldL) Object.keys(body).forEach(function (k) { l[k] = oldL[k]; });
      if (S.drawer && S.drawer.id === id) { S.drawer.lead = oldD; paintHead(); paintBody(); }
      renderBoard();
      toast('Saqlab bölmadi: ' + e.message, true);
      return false;
    });
  }
  /* bosqichni o'zgartirish + qaytarish imkoni */
  function moveStage(to) {
    var d = S.drawer; if (!d || !COLMAP[to] || d.lead.status === to) return;
    var id = d.id, l = byId(id) || d.lead, old = { status: d.lead.status, position: l.position };
    patchField({ status: to, position: calcPos(null, topOf(to, id)) }).then(function (ok) {
      if (ok) toast('Bosqiç: ' + COLMAP[to].t, false, { label: 'Qaytariş', fn: function () { undoMove(id, old); } });
    });
  }
  function undoMove(id, old) {
    if (S.drawer && S.drawer.id === id) { patchField(old, 'Qaytarildi'); return; }
    var l = byId(id); if (!l) return;
    var now = { status: l.status, position: l.position };
    l.status = old.status; l.position = old.position; renderBoard(); if (S.drawer) paintHead();
    patchLead(id, old).then(function () { toast('Qaytarildi'); }, function (e) {
      if (e.handled) return;
      l.status = now.status; l.position = now.position; renderBoard(); toast('Qaytarib bölmadi: ' + e.message, true);
    });
  }
  function nextStage(status) {
    if (status === 'joylashdi' || status === 'zaxira' || status === 'rad') return '';
    var i = COLS.map(function (c) { return c.id; }).indexOf(status);
    return i >= 0 ? COLS[i + 1].id : '';
  }

  /* skelet: bosh qism, tablar, tana */
  function buildDrawer() {
    var d = S.drawer; if (!d) return;
    var dw = d.el;
    dw.textContent = '';
    dw.classList.toggle('dw--scr', d.tab === 'scr');
    dw.appendChild(h('div', { class: 'dw__head lh' }));
    dw.appendChild(drawerTabs(d));
    dw.appendChild(h('div', { class: 'dw__body', role: 'tabpanel', id: 'dw-panel', 'aria-labelledby': 'dwt-' + d.tab }));
    paintHead(); paintCount(); paintBody();
  }
  function iconBtn(f, ic, label, onClick) {
    var b = h('button', { class: 'ib', type: 'button', 'data-f': f, 'aria-label': label, title: label }, [icon(ic)]);
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }
  function removeLead(l) {
    confirmBox("Nomzodni öçirişni xohlaysizmi?", (l.fullname || '') + ' va uning barça tarixi, rezyumesi butunlay öçiriladi. Buni ortga qaytarib bölmaydi.', 'Öçiriş').then(function (ok) {
      if (!ok) return;
      call('DELETE', '/api/leads/' + l.id).then(function () {
        S.leads = S.leads.filter(function (x) { return x.id !== l.id; }); delete S.notes[l.id]; closeDrawer(true); renderBoard(); toast('Öçirildi');
      }, function (e) { if (!e.handled) toast(e.message, true); });
    });
  }
  function toggleArchive(l) {
    var to = l.archived ? 0 : 1;
    patchField({ archived: to }, to ? 'Arxivga olindi' : 'Arxivdan çiqarildi').then(function (ok) { if (ok && to && !S.archived && S.drawer && S.drawer.id === l.id) closeDrawer(); });
  }
  function paintHead() {
    var d = S.drawer; if (!d) return;
    var head = d.el.querySelector('.dw__head'); if (!head) return;
    var l = d.lead, act = doc.activeElement, fk = act && head.contains(act) ? act.getAttribute('data-f') : null;
    closeMenu();
    head.textContent = '';

    var nb = neighbours();
    var prev = iconBtn('prev', 'chev', 'Oldingi nomzod (K)', function () { stepLead(-1); });
    var next = iconBtn('next-lead', 'chevr', 'Keyingi nomzod (J)', function () { stepLead(1); });
    prev.disabled = !nb.prev; next.disabled = !nb.next;
    var more = menu(iconBtn('more', 'more', 'Yana amallar'), function () {
      var items = [];
      if (l.phone) items.push({ icon: 'copy', text: 'Raqamni nusxalaş', fn: function () { copyText(l.phone); } });
      items.push({ icon: 'archive', text: l.archived ? 'Arxivdan çiqariş' : 'Arxivga olış', fn: function () { toggleArchive(l); } });
      items.push({ icon: 'trash', text: 'Öçiriş', danger: true, fn: function () { removeLead(l); } });
      return items;
    });
    var meta = h('div', { class: 'dw__meta' }, [h('span', { class: 'chip chip--' + (VAC_NAME[l.vacancy] ? l.vacancy : 'hr'), text: VAC_NAME[l.vacancy] || l.vacancy || '' })]);
    typesOf(l).forEach(function (t) { meta.appendChild(h('span', { class: 'chip chip--t', text: TYPE_NAME[t] })); });
    if (l.archived) meta.appendChild(h('span', { class: 'chip chip--warn', text: 'Arxivda' }));
    meta.appendChild(h('span', { class: 'lh__date', title: fmtDate(l.created_at), text: fmtDate(l.created_at) + ' · ' + rel(l.created_at) }));
    head.appendChild(h('div', { class: 'lh__top' }, [
      h('span', { class: 'lh__av', 'aria-hidden': 'true', text: initials(l.fullname) }),
      h('h2', { class: 'dw__name', id: 'dw-name', text: l.fullname || '—' }),
      meta,
      h('div', { class: 'lh__nav' }, [prev, next, more, iconBtn('close', 'x', 'Yopiş', function () { closeDrawer(); })])
    ]));

    var contacts = h('div', { class: 'lh__contacts' });
    var tg = tgUser(l.telegram), tel = telHref(l.phone);
    if (tg) contacts.appendChild(h('a', { class: 'btn btn--line btn--sm', 'data-f': 'tg', href: 'https://t.me/' + tg, target: '_blank', rel: 'noopener noreferrer', title: '@' + tg }, [icon('send'), 'Telegram']));
    if (tel) contacts.appendChild(h('a', { class: 'btn btn--line btn--sm lh__tel', 'data-f': 'tel', href: tel }, [icon('phone'), l.phone]));
    else if (l.phone) contacts.appendChild(h('span', { class: 'lh__none', text: l.phone }));
    if (l.has_cv) {
      var cvb = h('button', { class: 'btn btn--line btn--sm', type: 'button', 'data-f': 'cv' }, [icon('file'), 'Rezyume']);
      cvb.addEventListener('click', function () { openCv(l.id, l.fullname); });
      contacts.appendChild(cvb);
    } else contacts.appendChild(h('span', { class: 'lh__none', text: 'Rezyume yöq' }));
    var ai = h('button', { class: 'btn btn--sm btn--ai', type: 'button', 'data-f': 'analiz', 'aria-haspopup': 'dialog' }, [icon('spark'), h('span', { text: "Ma'lumotlar asosida analiz" })]);
    // mousedown'da fokus ko'chmaydi: aks holda "Kompaniya" maydoni blur bo'lib, bosh qism qayta chiziladi va bosish yo'qoladi
    ai.addEventListener('mousedown', function (e) { e.preventDefault(); });
    ai.addEventListener('click', function () { openAnalysis(l.id); });
    head.appendChild(h('div', { class: 'lh__row' }, [contacts, ai]));

    var col = COLMAP[l.status] || COLS[0];
    var sel = h('select', { class: 'sel', id: 'dw-status', 'data-f': 'status', 'aria-label': 'Bosqiç' }, COLS.map(function (c) { return h('option', { value: c.id, text: c.t }); }));
    sel.value = l.status;
    sel.addEventListener('change', function () { moveStage(sel.value); });
    var dot = h('i', { 'aria-hidden': 'true' }); dot.style.background = col.c;
    var stage = h('div', { class: 'lh__stage' }, [h('div', { class: 'stsel' }, [dot, sel])]);
    if (l.status !== 'rad') {
      var rej = h('button', { class: 'btn btn--danger lh__rej', type: 'button', 'data-f': 'reject', text: 'Rad etiş' });
      rej.addEventListener('click', function () { moveStage('rad'); });
      stage.appendChild(rej);
    }
    var ns = nextStage(l.status);
    if (ns) {
      var nxt = h('button', { class: 'btn lh__next ' + (d.tab === 'scr' ? 'btn--line' : 'btn--red'), type: 'button', 'data-f': 'advance', title: 'Keyingi bosqiç: ' + COLMAP[ns].t }, [h('span', { text: 'Keyingi: ' + COLMAP[ns].t }), icon('arrow')]);
      nxt.addEventListener('click', function () { moveStage(ns); });
      stage.appendChild(nxt);
    }
    head.appendChild(stage);

    if (fk) {
      var t = head.querySelector('[data-f="' + fk + '"]');
      if (!t || t.disabled) t = head.querySelector('#dw-status');
      if (t) t.focus({ preventScroll: true });
    }
  }

  /* ---------- tana ---------- */
  function secEl(title, kids) { return h('section', { class: 'sec' }, [h('h3', { class: 'sec__h', text: title })].concat(kids)); }
  function noteForm(d) {
    var id = d.id;
    var ta = h('textarea', { class: 'inp', id: 'note-t', rows: '2', maxlength: '5000', placeholder: 'Eslatma yozing: qönğiroq natijasi, kelişuv…', 'aria-label': 'Yangi eslatma' });
    ta.value = S.notes[id] || '';
    var nb = h('button', { class: 'btn btn--line btn--sm', type: 'button', text: 'Saqlaş' });
    function saveNote() {
      var v = ta.value.trim(); if (!v || nb.disabled) return;
      var raw = ta.value; nb.disabled = true;
      call('POST', '/api/leads/' + id + '/notes', { text: v }).then(function (r) {
        nb.disabled = false;
        if (S.notes[id] === raw) delete S.notes[id];
        var cur = S.drawer; if (!cur || cur.id !== id) return;
        var box = cur.el.querySelector('#note-t'); if (box && box.value === raw) box.value = '';
        var ev = r.event || { at: new Date().toISOString(), type: 'note', text: v };
        cur.lead.events = [ev].concat(cur.lead.events || []); paintHistory(); paintCount(); toast('Eslatma saqlandi');
      }, function (e) { nb.disabled = false; if (!e.handled) toast('Saqlab bölmadi: ' + e.message, true); });
    }
    nb.addEventListener('click', saveNote);
    ta.addEventListener('input', function () { S.notes[id] = ta.value; });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); saveNote(); } });
    return h('div', { class: 'noteform' }, [ta, h('div', { class: 'noteform__r' }, [h('small', { text: 'Ctrl/⌘ + Enter — saqlaş' }), nb])]);
  }
  function ringEl(ball, tone) {
    var R = 27, C = 2 * Math.PI * R, has = ball !== null && ball !== undefined;
    var sv = svgEl('svg', { viewBox: '0 0 64 64', 'aria-hidden': 'true' });
    sv.appendChild(svgEl('circle', { cx: 32, cy: 32, r: R, class: 'ring__bg' }));
    if (has) sv.appendChild(svgEl('circle', { cx: 32, cy: 32, r: R, class: 'ring__fg', 'stroke-dasharray': (C * Math.max(0, Math.min(100, ball)) / 100) + ' ' + C, transform: 'rotate(-90 32 32)' }));
    return h('div', { class: 'ring ring--' + (tone || 'none'), role: 'img', 'aria-label': has ? 'Ball: ' + ball + ' / 100' : 'Ball yöq' }, [sv, h('b', { text: has ? String(ball) : '—' })]);
  }
  function resultCard(l) {
    var x = xk(l.xulosa), sc = l.scores, has = l.ball !== null && l.ball !== undefined;
    var tx = [h('b', { text: l.xulosa ? noEmo(l.xulosa) : 'Ball hisoblanmagan' })];
    if (has) tx.push(h('span', { text: 'Anketa balli: ' + l.ball + ' / 100' }));
    if (sc && sc.tajribaText !== undefined && sc.tajribaText !== null) tx.push(h('span', { text: 'Tajriba: ' + sc.tajribaText + (l.vacancy === 'hr' && String(sc.tajribaText).indexOf('/') < 0 ? ' / 6' : '') }));
    return h('div', { class: 'res res--' + (x || 'none') }, [ringEl(l.ball, x), h('div', { class: 'res__tx' }, tx)]);
  }
  function factEl(label, value, tone, extra) {
    var ic = tone === 'ok' ? 'check' : tone === 'bad' ? 'x' : tone === 'warn' ? 'alert' : 'minus';
    return h('div', { class: 'fact fact--' + (tone || 'na') }, [
      h('dt', { text: label }),
      h('dd', {}, [h('span', { class: 'fact__ic' }, [icon(ic)]), h('span', {}, [value, extra ? h('small', { text: extra }) : null])])
    ]);
  }
  function finGrid(yn, T) {
    var qs = {}; ((T && T.yn) || []).forEach(function (q) { qs[q.id] = q; });
    function bool(id, label, yes, no) { var v = yn[id]; return factEl(label, v === 'ha' ? yes : v === 'yoq' ? no : '—', v === 'ha' ? 'ok' : v === 'yoq' ? 'bad' : ''); }
    var boss = { qurgan: ['Noldan qurgan', 'ok'], tartib: ['Qayta tartiblagan', 'ok'], yuritgan: ['Tayyor tizimda yuritgan', 'warn'], ishlamagan: ['Işlamagan', 'bad'] }[yn.y11] || ['—', ''];
    var task = !yn.y12 ? factEl('Amaliy savol', '—', '') : factEl('Amaliy savol', yn.y12 === 'dek' ? 'Töğri' : 'Notöğri', yn.y12 === 'dek' ? 'ok' : 'bad', 'Javobi: ' + (qs.y12 ? ynMatn(qs.y12, yn.y12) : yn.y12));
    var pay = { past: ['1 000 $ gaça', 'ok'], mos: ['1 000–1 500 $', 'ok'], yuqori: ['1 500 $ dan yuqori', 'warn'] }[yn.y13] || ['—', ''];
    return h('dl', { class: 'facts' }, [
      factEl('Tajriba', EXP_RANK[yn.y1] ? yn.y1 + ' yil' : '—', EXP_RANK[yn.y1] ? (EXP_RANK[yn.y1] >= 3 ? 'ok' : 'bad') : ''),
      bool('y3', '1C', 'Mustaqil işlaydi', 'Bilmaydi'),
      bool('y5', 'Hisobotlar (P&L, balans)', 'Özi tuzgan', 'Tuzmagan'),
      factEl('Boşqaruv hisobi', boss[0], boss[1]),
      task,
      factEl('Kutilayotgan maoş', pay[0], pay[1]),
      bool('y10', 'Ofis, töliq stavka', 'Işlay oladi', 'Işlay olmaydi')
    ]);
  }
  // anketadagi Ha/Yo'q savollar: [{ q, st: ha|yoq|bor|'', v }]
  function ynRows(l) {
    var T = TESTS[l.vacancy] || {}, yn = l.yn || {}, types = typesOf(l);
    if (T.yn && T.yn.length) {
      return T.yn.filter(function (q) { return !q.for || types.indexOf(q.for) >= 0; }).map(function (q) {
        return { q: toNew(q.text), st: ynHolat(q, yn[q.id]), v: ynMatn(q, yn[q.id]) };
      });
    }
    return Object.keys(yn).map(function (k) { var v = yn[k]; return { q: k, st: v === 'ha' || v === 'yoq' ? v : '', v: v === 'ha' ? 'Ha' : v === 'yoq' ? 'Yöq' : v || '—' }; });
  }
  function ynList(rows) {
    return h('ul', { class: 'yn' }, rows.map(function (r) {
      return h('li', { class: r.st === 'yoq' ? 'is-no' : '' }, [h('span', { class: r.st === 'ha' ? 'ha' : r.st === 'yoq' ? 'yoq' : r.st === 'bor' ? '' : 'na' }, [h('b', { text: r.v })]), h('span', { text: r.q })]);
    }));
  }
  function paintInfo(d, body) {
    var l = d.lead, sc = l.scores, yn = l.yn || {}, rows = ynRows(l), answered = rows.some(function (r) { return r.st; });
    body.appendChild(h('div', { class: 'sec sec--res' }, [resultCard(l)]));
    if (answered) {
      if (l.vacancy === 'finansist') body.appendChild(secEl('Asosiy faktlar', [finGrid(yn, TESTS.finansist)]));
      else {
        var ha = rows.filter(function (r) { return r.st === 'ha'; }).length, no = rows.filter(function (r) { return r.st === 'yoq'; });
        body.appendChild(secEl('Asosiy faktlar', [
          h('p', { class: 'hn' }, [h('span', { class: 'chip chip--ok', text: 'Ha ' + ha }), h('span', { class: 'chip chip--bad', text: 'Yöq ' + no.length })]),
          no.length ? ynList(no) : h('p', { class: 'muted', text: '«Yöq» javoblari yöq' })
        ]));
      }
    }
    var flags = (sc && sc.belgilar) || [];
    if (flags.length || (sc && sc.izoh)) {
      var kids = [];
      if (flags.length) kids.push(h('ul', { class: 'flags' }, flags.map(function (b) { return h('li', {}, [icon('alert'), h('span', { text: toNew(b) })]); })));
      if (sc.izoh) kids.push(h('p', { class: 'note-izoh' }, [icon('info'), h('span', { text: toNew(Array.isArray(sc.izoh) ? sc.izoh.join('. ') : sc.izoh) })]));
      body.appendChild(secEl("E'tibor bering", kids));
    }
    if (sc && sc.sifatlar && Object.keys(sc.sifatlar).length) {
      var bars = h('div', { class: 'bars' });
      Object.keys(sc.sifatlar).forEach(function (nm) {
        var v = Number(sc.sifatlar[nm]) || 0, cls = v < 3 ? 'bar--low' : v < 4 ? 'bar--mid' : '';
        var fill = h('i'); fill.style.width = Math.max(0, Math.min(100, v / 5 * 100)) + '%';
        bars.appendChild(h('div', { class: 'bar ' + cls }, [h('span', { text: toNew(nm) }), h('div', { class: 'bar__t', role: 'img', 'aria-label': v.toFixed(1) + ' / 5' }, [fill]), h('b', { text: v.toFixed(1) })]));
      });
      body.appendChild(secEl('Xarakter testi', [bars]));
    }
    body.appendChild(secEl('Sizning bahoyingiz', [ratingBox(l), clientField(d)]));
    body.appendChild(secEl('Tez eslatma', [noteForm(d)]));
  }
  function ratingBox(l) {
    var rg = h('div', { role: 'radiogroup', 'aria-label': 'Baho', class: 'rate' });
    for (var i = 1; i <= 5; i++) (function (n) {
      var b = h('button', { type: 'button', role: 'radio', id: 'rate-' + n, 'aria-checked': String(l.rating === n), 'aria-label': n + ' yulduz', class: 'rate__b' + (l.rating && n <= l.rating ? ' is-on' : '') });
      var sv = svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
      sv.appendChild(svgEl('polygon', { points: '12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26' }));
      b.appendChild(sv);
      b.addEventListener('click', function () { var cur = S.drawer && S.drawer.lead.rating; patchField({ rating: cur === n ? null : n }); paintBody(); });
      rg.appendChild(b);
    })(i);
    return rg;
  }
  function clientField(d) {
    var client = h('input', { class: 'inp', id: 'dw-client', type: 'text', maxlength: '200', placeholder: 'Kompaniya nomi', autocomplete: 'off' });
    client.value = d.lead.client || '';
    function save() {
      var cur = S.drawer; if (!cur || cur !== d || cur.painting) return;
      var v = client.value.trim(); if (v !== (cur.lead.client || '')) patchField({ client: v });
    }
    client.addEventListener('blur', save);
    client.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); client.blur(); } });
    return h('label', { class: 'field', for: 'dw-client' }, [h('span', { text: 'Qaysi kompaniyaga taqdim etildi' }), client]);
  }
  function paintAnswers(d, body) {
    var l = d.lead, T = TESTS[l.vacancy] || {}, an = l.answers || {}, rows = ynRows(l), any = false;
    if (rows.length) { any = true; body.appendChild(secEl('Ha / Yöq javoblar', [ynList(rows)])); }
    if (an.savol || (an.savol !== undefined && T.question)) {
      any = true;
      body.appendChild(secEl('Oçiq savol', [
        T.question && T.question.text ? h('p', { class: 'ans__q', text: toNew(T.question.text) }) : null,
        h('div', { class: 'atext', text: an.savol || '—' })
      ].filter(Boolean)));
    }
    if (an.test && T.test && T.test.items) {
      any = true;
      var tb = h('tbody');
      T.test.items.forEach(function (it, i) {
        var v = Number(an.test[it[0]]) || 0, dots = h('span', { class: 'scale', 'aria-hidden': 'true' });
        for (var n = 1; n <= 5; n++) dots.appendChild(h('i', { class: n <= v ? 'on' : '' }));
        tb.appendChild(h('tr', {}, [h('td', { class: 'qt__n', text: String(i + 1) }), h('td', { text: toNew(it[1]) }), h('td', { class: 'qt__v' }, [h('b', { text: v ? String(v) : '—' }), dots])]));
      });
      body.appendChild(secEl('Xarakter testi javoblari (1–5)', [h('table', { class: 'qt' }, [
        h('thead', {}, [h('tr', {}, [h('th', { text: '№' }), h('th', { text: 'Gap' }), h('th', { text: 'Javob' })])]), tb])]));
    }
    if (!any) body.appendChild(h('div', { class: 'empty' }, [h('h3', { text: 'Anketa javoblari yöq' }), h('p', { text: 'Bu nomzod qölda qöşilgan.' })]));
  }
  function paintBody() {
    var d = S.drawer; if (!d) return;
    var body = d.el.querySelector('.dw__body'); if (!body) return;
    if (d.tab === 'scr' && d.full && d.scr && d.scr.ui && body.contains(d.scr.ui.root) && d.scr.ui.sig === scrSig(d.lead)) return; // yozilayotgan matnni buzmaslik uchun qayta chizilmaydi
    body.classList.toggle('is-scr', d.tab === 'scr');
    var scroll = body.scrollTop;
    // qayta chizishda fokus, kursor va yozilayotgan matn saqlanadi
    var act = doc.activeElement, keep = null;
    if (act && act.id && body.contains(act)) keep = { id: act.id, v: act.value, a: act.selectionStart, b: act.selectionEnd };
    d.painting = true;
    body.textContent = '';
    if (!d.full) {
      ['80px', '140px', '100px'].forEach(function (x) { var s = h('div', { class: 'skel skel--dw' }); s.style.height = x; body.appendChild(s); });
    } else if (d.tab === 'scr') scrMount(d, body);
    else if (d.tab === 'ai') { var ai = h('div', { id: 'dw-ai' }); paintAi(ai, d.lead.analysis); body.appendChild(ai); }
    else if (d.tab === 'ans') paintAnswers(d, body);
    else if (d.tab === 'hist') { body.appendChild(h('div', { class: 'sec' }, [noteForm(d), h('ol', { class: 'tl', id: 'tl' })])); paintHistory(); }
    else paintInfo(d, body);
    d.painting = false;
    body.scrollTop = scroll;
    if (keep) {
      var f = body.querySelector('#' + keep.id);
      if (f) {
        if (keep.v !== undefined && f.tagName === 'INPUT') f.value = keep.v;
        f.focus({ preventScroll: true });
        if (typeof keep.a === 'number' && f.setSelectionRange) f.setSelectionRange(keep.a, keep.b);
      }
    }
  }
  function evText(e) {
    var t = String(e.text || '');
    if (e.type === 'status') return 'Holat: ' + stName(e.from_status) + ' → ' + stName(e.to_status);
    if (e.type === 'create') return t.indexOf("Qo'lda qo'shildi: ") === 0 ? 'Qölda qöşildi: ' + t.slice(18) : 'Anketa yuborildi';
    if (e.type === 'screening') return toNew(t);
    if (t === "Analiz so'raldi") return 'Analiz söraldi';
    if (e.type === 'edit') return t.replace(/^(Ism|Telefon|Telegram) o'zgartirildi: /, '$1 özgartirildi: ');
    return t;
  }
  function paintHistory() {
    var d = S.drawer; if (!d) return;
    var tl = d.el.querySelector('#tl'); if (!tl) return;
    tl.textContent = '';
    (d.lead.events || []).forEach(function (e) {
      tl.appendChild(h('li', { class: 't-' + e.type }, [h('span', { class: 'tl__tx' + (e.type === 'status' ? ' tl__st' : ''), text: evText(e) }), h('span', { class: 'tl__d', title: fmtDate(e.at), text: fmtDate(e.at) + ' · ' + rel(e.at) })]));
    });
    if (!(d.lead.events || []).length) tl.appendChild(h('li', { text: 'Tarix hozirça böş' }));
  }

  /* ================= DRAWER TABLARI ================= */
  function drawerTabs(d) {
    var btns = [];
    var bar = h('div', { class: 'dw__tabs', role: 'tablist', 'aria-label': 'Bölimlar' });
    TABS.forEach(function (t) {
      var on = d.tab === t[0];
      var b = h('button', { class: 'dw__tab', type: 'button', role: 'tab', id: 'dwt-' + t[0], 'aria-selected': String(on), 'aria-controls': 'dw-panel', tabindex: on ? '0' : '-1', 'data-tab': t[0], 'data-f': 'tab-' + t[0] }, [t[1], t[0] === 'hist' || t[0] === 'ai' ? h('small', { hidden: true }) : null]);
      b.addEventListener('click', function () { setTab(t[0]); });
      btns.push(b); bar.appendChild(b);
    });
    bar.addEventListener('keydown', function (e) {
      var i = btns.indexOf(doc.activeElement); if (i < 0) return;
      var n = e.key === 'ArrowRight' ? (i + 1) % btns.length : e.key === 'ArrowLeft' ? (i + btns.length - 1) % btns.length : e.key === 'Home' ? 0 : e.key === 'End' ? btns.length - 1 : -1;
      if (n < 0) return;
      e.preventDefault(); btns[n].focus(); setTab(btns[n].getAttribute('data-tab'));
    });
    return bar;
  }
  function paintCount() {
    var d = S.drawer; if (!d) return;
    var a = d.el.querySelector('#dwt-ai small'), an = d.lead.analysis;
    if (a) { var ok = aiHas(an) && an.report_ball !== null && an.report_ball !== ''; a.textContent = ok ? String(an.report_ball) : ''; a.hidden = !ok; }
    var s = d.el.querySelector('#dwt-hist small'); if (!s) return;
    var n = (d.lead.events || []).filter(function (e) { return e.type === 'note'; }).length;
    s.textContent = String(n); s.hidden = !n;
  }
  function setTab(tab) {
    var d = S.drawer; if (!d || d.tab === tab) return;
    if (tab === 'scr' && !SCR) { toast('Saralaş savollari yuklanmadi', true); return; }
    var was = d.tab;
    blurInside(d);
    if (was === 'scr' && d.scr) scrFlush(d.scr);
    d.tab = tab; ui.tab = tab; saveUi();
    d.el.classList.toggle('dw--scr', tab === 'scr');
    Array.prototype.forEach.call(d.el.querySelectorAll('.dw__tab'), function (b) {
      var on = b.getAttribute('data-tab') === tab;
      b.setAttribute('aria-selected', String(on)); b.setAttribute('tabindex', on ? '0' : '-1');
    });
    var panel = d.el.querySelector('.dw__body'); if (panel) { panel.setAttribute('aria-labelledby', 'dwt-' + tab); panel.textContent = ''; panel.scrollTop = 0; }
    paintHead();
    paintBody();
    if (was === 'scr' && d.scr) loadDetail(d.id, true); // tarixda yangi voqealar ko'rinishi uchun
  }

  /* ================= SARALASH SUHBATI ================= */
  var SCR = window.NOMZOD_SCREENING || null;
  var DKEY = 'nmzd-scr-';
  function scrVerdict(id) { var v = (SCR && SCR.verdicts) || []; for (var i = 0; i < v.length; i++) if (v[i].id === id) return v[i]; return null; }
  function scrBlocks(l, data) {
    var rep = aiReport(l.analysis), seen = {}, out = [], qs = [];
    ((rep && Array.isArray(rep.savollar)) ? rep.savollar : []).forEach(function (r) {
      var t = r && String(r.savol || '').trim(); if (!t) return;
      var q = scrAiQ(scrQid(t), t, r.izoh); if (seen[q.id]) return;
      seen[q.id] = true; qs.push(q);
    });
    if (qs.length) out.push({ title: 'Suhbat uchun savollar', questions: qs });
    // analiz yangilansa savollar almashadi: javob yozilgan oldingi savollar yo'qolmasin
    var ans = (data && data.answers) || {};
    var old = Object.keys(ans).filter(function (k) { return /^ai[0-9a-z]+__q$/.test(k) && !seen[k.slice(0, -3)]; }).map(function (k) { return scrAiQ(k.slice(0, -3), ans[k], ''); });
    if (old.length) out.push({ title: 'Oldingi analiz savollari', questions: old });
    return out;
  }
  /* savol ID si matnidan olinadi: javob boshqa savolga yopishib qolmaydi */
  function scrQid(t) {
    var a = 5381, b = 52711;
    for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; }
    return 'ai' + a.toString(36) + b.toString(36);
  }
  function scrAiQ(id, text, izoh) {
    return { id: id, type: 'single', text: String(text), hint: izoh ? 'Kutiladigan javob: ' + izoh : '', options: [
      { id: 'yaxshi', text: 'Yaxshi javob', tone: 'good' }, { id: 'qisman', text: 'Qisman', tone: 'warn' }, { id: 'yomon', text: 'Javob qoniqarsiz', tone: 'bad' }] };
  }
  function scrKeepText(data, q) {
    if (data.answers[q.id] || data.answers[q.id + '__n']) data.answers[q.id + '__q'] = q.text.slice(0, 3000); else delete data.answers[q.id + '__q'];
  }
  function scrSig(l) { var r = aiReport(l.analysis); return JSON.stringify([aiWaiting(l.analysis), (r && r.savollar) || []]); }
  /* 2026-yil noyabrgacha shablon savollar bilan o'tkazilgan suhbatlar: faqat o'qish uchun */
  function scrOld(l, data) {
    var E = window.NOMZOD_SCREENING_ESKI; if (!E) return null;
    var rows = [], bl = E.common.concat(E.byVacancy[l.vacancy] || []);
    scrQs(bl).forEach(function (q) {
      var ids = scrSel(data, q), t = q.options.filter(function (o) { return ids.indexOf(o.id) >= 0; }).map(function (o) { return o.text; }), n = scrNote(data, q);
      if (n) t.push(n);
      if (t.length) rows.push(h('div', {}, [h('p', { class: 'ans__q', text: toNew(q.text) }), h('div', { class: 'ans', text: toNew(t.join(', ')) })]));
    });
    return rows.length ? h('details', { class: 'scr__sum' }, [h('summary', { text: 'Avvalgi suhbat javoblari (' + rows.length + ')' }), h('div', { class: 'scr__sumb' }, rows)]) : null;
  }
  function scrCriteria(l) { return ((SCR && SCR.criteria) || []).filter(function (c) { return !c.for || c.for === l.vacancy; }); }
  function scrEmpty() { return { v: (SCR && SCR.version) || 1, answers: {}, ratings: {}, verdict: null, comment: '', updated_at: '' }; }
  function scrNorm(o) {
    var r = scrEmpty(); if (!o || typeof o !== 'object') return r;
    if (o.answers && typeof o.answers === 'object') Object.keys(o.answers).forEach(function (k) { if (typeof o.answers[k] === 'string' && o.answers[k].trim()) r.answers[k] = o.answers[k].slice(0, 3000); });
    if (o.ratings && typeof o.ratings === 'object') Object.keys(o.ratings).forEach(function (k) { var n = o.ratings[k]; if (typeof n === 'number' && n >= 1 && n <= 5 && n % 1 === 0) r.ratings[k] = n; });
    if (scrVerdict(o.verdict)) r.verdict = o.verdict;
    if (typeof o.comment === 'string') r.comment = o.comment.slice(0, 3000);
    if (typeof o.updated_at === 'string') r.updated_at = o.updated_at;
    return r;
  }
  function hhmm(iso) { return iso ? fmtDate(iso).slice(11) : ''; }
  function scrInit(d) {
    var srv = d.lead.screening && typeof d.lead.screening === 'object' ? scrNorm(d.lead.screening) : null;
    var sc = { id: d.id, data: srv || scrEmpty(), rev: 0, dirty: false, saving: false, timer: null, status: srv ? 'saved' : 'idle', savedAt: srv ? srv.updated_at : '', draftOffer: null, move: null, ui: null };
    var raw = lsGet(DKEY + d.id), dr = null;
    if (raw) { try { dr = JSON.parse(raw); } catch (e) { dr = null; } }
    if (dr && dr.data) {
      var ld = scrNorm(dr.data);
      if (!srv || String(ld.updated_at) > String(srv.updated_at)) sc.draftOffer = ld; else lsDel(DKEY + d.id);
    } else if (raw) lsDel(DKEY + d.id);
    return sc;
  }
  /* javob formati: answers[qid] = tanlangan variant id'lari "|" bilan; answers[qid + "__n"] = izoh */
  function scrQs(blocks) { var o = []; blocks.forEach(function (b) { b.questions.forEach(function (q) { o.push(q); }); }); return o; }
  function scrSel(data, q) {
    var raw = data.answers[q.id]; if (typeof raw !== 'string' || !raw) return [];
    var ids = raw.split('|'), out = [];
    (q.options || []).forEach(function (o) { if (ids.indexOf(o.id) >= 0) out.push(o.id); });
    return q.type === 'single' ? out.slice(0, 1) : out;
  }
  function scrSetSel(data, q, ids) { if (ids.length) data.answers[q.id] = ids.join('|'); else delete data.answers[q.id]; }
  function scrNote(data, q) { return data.answers[q.id + '__n'] || ''; }
  function scrAnswered(sc, blocks) {
    var n = 0, tot = 0;
    scrQs(blocks).forEach(function (q) { tot++; if (scrSel(sc.data, q).length || scrNote(sc.data, q).trim()) n++; });
    return { n: n, tot: tot };
  }
  function scrTones(sc, blocks) {
    var t = { good: 0, warn: 0, bad: 0 };
    scrQs(blocks).forEach(function (q) { var ids = scrSel(sc.data, q); (q.options || []).forEach(function (o) { if (ids.indexOf(o.id) >= 0 && t[o.tone] !== undefined) t[o.tone]++; }); });
    return t;
  }
  function scrAvg(sc, crit) {
    var v = [], r = sc.data.ratings; crit.forEach(function (c) { if (r[c.id]) v.push(r[c.id]); });
    return v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length * 10) / 10 : null;
  }
  function liveScr(sc) { var d = S.drawer; return !!(d && d.scr === sc && sc.ui && doc.contains(sc.ui.root)); }

  /* --- saqlash --- */
  function scrTouch(sc) {
    sc.data.updated_at = new Date().toISOString(); sc.rev++; sc.dirty = true; sc.status = 'dirty';
    lsSet(DKEY + sc.id, JSON.stringify({ data: sc.data }));
    clearTimeout(sc.timer); sc.timer = setTimeout(function () { scrSave(sc); }, 1200);
    scrPaintMeta(sc);
  }
  function scrSave(sc) {
    clearTimeout(sc.timer); sc.timer = null;
    if (!sc.dirty) return sc.savingP || Promise.resolve();
    if (sc.saving) return sc.savingP;
    sc.saving = true; sc.status = 'saving';
    var rev = sc.rev, payload = JSON.parse(JSON.stringify(sc.data)), sentVerdict = payload.verdict;
    scrPaintMeta(sc);
    sc.savingP = patchLead(sc.id, { screening: payload }).then(function (r) {
      sc.saving = false;
      var saved = (r && r.screening) || payload; sc.savedAt = saved.updated_at || payload.updated_at;
      var l = byId(sc.id);
      if (l) { l.scr_score = saved.score !== undefined ? saved.score : null; l.scr_verdict = saved.verdict || null; renderBoard(); }
      if (sc.rev === rev) { sc.dirty = false; sc.status = 'saved'; lsDel(DKEY + sc.id); }
      else { sc.status = 'dirty'; scrPaintMeta(sc); return scrSave(sc); }
      scrPaintMeta(sc);
    }, function (e) {
      sc.saving = false; if (e.handled) return;
      sc.status = 'error'; sc.err = e.message; scrPaintMeta(sc);
    });
    return sc.savingP;
  }
  function scrFlush(sc) { if (sc.dirty && !sc.saving) scrSave(sc); }
  function scrBeacon(sc) {
    if (!sc.dirty || !API || !token) return;
    try { fetch(API + '/api/leads/' + sc.id, { method: 'PATCH', keepalive: true, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ screening: sc.data }) }); } catch (e) {}
  }

  /* --- yordamchi bo'laklar --- */
  function scrSummary(l) {
    var T = TESTS[l.vacancy] || {}, yn = l.yn || {}, types = typesOf(l), sc = l.scores, ha = 0, yoq = 0, noList = [];
    if (T.yn && T.yn.length) {
      T.yn.forEach(function (q) { if (q.for && types.indexOf(q.for) < 0) return; var st = ynHolat(q, yn[q.id]); if (st === 'ha') ha++; else if (st === 'yoq') { yoq++; noList.push((q.opts ? ynMatn(q, yn[q.id]) : 'Yöq') + ' · ' + toNew(q.text)); } });
    } else Object.keys(yn).forEach(function (k) { if (yn[k] === 'ha') ha++; else if (yn[k] === 'yoq') yoq++; });
    var hasSif = sc && sc.sifatlar && Object.keys(sc.sifatlar).length;
    var hasBall = l.ball !== null && l.ball !== undefined;
    if (!hasBall && !ha && !yoq && !hasSif) return null;
    var sm = h('summary', {}, ['Anketa qisqaça']);
    var bits = []; if (hasBall) bits.push(l.ball + '/100'); if (ha || yoq) bits.push('Ha ' + ha + ' · Yöq ' + yoq);
    if (bits.length) sm.appendChild(h('small', { text: bits.join('  ·  ') }));
    var kids = [];
    var x = xk(l.xulosa);
    if (l.xulosa) kids.push(h('div', { class: 'xul xul--' + (x || 'none') }, [h('span', { class: 'dot dot--' + (x || 'none') }), h('span', { text: noEmo(l.xulosa) })]));
    if (ha || yoq) {
      var r1 = h('div', { class: 'scr__sumr' }, [h('b', { text: 'Ha / Yöq' }), h('span', { class: 'chip chip--ok', text: 'Ha: ' + ha }), h('span', { class: 'chip chip--bad', text: 'Yöq: ' + yoq })]);
      noList.forEach(function (t) { r1.appendChild(h('span', { class: 'chip chip--warn', style: 'white-space:normal;line-height:1.25', text: t })); });
      kids.push(r1);
    }
    if (hasSif) {
      var r2 = h('div', { class: 'scr__sumr' }, [h('b', { text: 'Xarakter testi' })]);
      Object.keys(sc.sifatlar).forEach(function (nm) { var v = Number(sc.sifatlar[nm]) || 0; r2.appendChild(h('span', { class: 'chip ' + (v < 3 ? 'chip--bad' : v < 4 ? 'chip--warn' : 'chip--ok'), text: toNew(nm) + ' ' + v.toFixed(1) })); });
      kids.push(r2);
    }
    if (types.length) kids.push(h('div', { class: 'scr__sumr' }, [h('b', { text: 'Yönaliş' })].concat(types.map(function (t) { return h('span', { class: 'chip chip--t', text: TYPE_NAME[t] }); }))));
    return h('details', { class: 'scr__sum' }, [sm, h('div', { class: 'scr__sumb' }, kids)]);
  }
  function grow(t) { if (!t || t.tagName !== 'TEXTAREA') return; t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }

  /* --- chizish --- */
  function scrMount(d, body) {
    if (!SCR) { body.textContent = ''; body.appendChild(h('div', { class: 'empty' }, [h('h3', { text: 'Saralaş savollari yuklanmadi' }), h('p', { text: 'Sahifani yangilang.' })])); return; }
    if (!d.scr) d.scr = scrInit(d);
    body.textContent = '';
    var root = scrBuild(d);
    body.appendChild(root);
    scrPaintMeta(d.scr);
    requestAnimationFrame(function () { Array.prototype.forEach.call(root.querySelectorAll('textarea'), grow); });
  }
  function scrBuild(d) {
    var sc = d.scr, l = d.lead, data = sc.data, blocks = scrBlocks(l, data), crit = scrCriteria(l);
    var root = h('div', { class: 'scr' }), order = [];
    var U = sc.ui = { root: root, sig: scrSig(l), blocks: blocks, crit: crit, moveBoxes: [], vbtns: [] };

    /* yuqori yopishqoq panel */
    U.prog = h('span', { class: 'scr__prog' }); U.avg = h('span', { class: 'scr__avg' });
    U.stat = h('span', { class: 'scr__stat', role: 'status' });
    U.tone = h('span', { class: 'scr__tone', 'aria-label': 'Belgilangan variantlar' });
    U.retry = h('button', { class: 'btn btn--line btn--sm', type: 'button', text: 'Qayta urinib köriş', hidden: true });
    U.retry.addEventListener('click', function () { scrSave(sc); });
    U.pbar = h('i');
    root.appendChild(h('div', { class: 'scr__bar' }, [h('div', { class: 'scr__barrow' }, [U.prog, U.tone, U.avg, h('span', { class: 'scr__sp' }), U.stat, U.retry]), h('div', { class: 'scr__pb', 'aria-hidden': 'true' }, [U.pbar])]));

    /* qoralama taklifi */
    if (sc.draftOffer) {
      var yes = h('button', { class: 'btn btn--red btn--sm', type: 'button', text: 'Tiklaş' }), no = h('button', { class: 'btn btn--line btn--sm', type: 'button', text: 'Taşlaş' });
      var bn = h('div', { class: 'scr__draft', role: 'alert' }, [h('span', { text: 'Saqlanmagan qoralama bor — tiklaş?' }), yes, no]);
      yes.addEventListener('click', function () {
        sc.data = sc.draftOffer; sc.draftOffer = null; sc.rev++; sc.dirty = true; sc.status = 'dirty';
        var body = d.el.querySelector('.dw__body'); if (body) scrMount(d, body);
        scrSave(sc);
      });
      no.addEventListener('click', function () { sc.draftOffer = null; lsDel(DKEY + sc.id); if (bn.parentNode) bn.parentNode.removeChild(bn); });
      root.appendChild(bn);
    }

    /* anketa qisqacha */
    var sum = scrSummary(l); if (sum) root.appendChild(sum);

    var oldAns = scrOld(l, data); if (oldAns) root.appendChild(oldAns);

    /* savollar AI analizdan keladi */
    if (aiWaiting(l.analysis)) root.appendChild(h('p', { class: 'ai__wait', role: 'status', text: (l.analysis.run_url ? 'Analiz qilinmoqda. ' : 'Analiz navbatda. Boşlaş uçun Claude\'dagi analiz çatiga «tekşir» deb yozing. ') + 'Tayyor bölgaç, savollar şu yerda çiqadi.' }));
    else if (!blocks.length || !aiReport(l.analysis)) {
      var start = h('button', { class: 'btn btn--red btn--sm', type: 'button' }, [icon('spark'), 'Analizni boşlaş']);
      start.addEventListener('click', function () { openAnalysis(l.id); });
      root.appendChild(h('section', { class: 'scr__card' }, [h('div', { class: 'empty' }, [h('h3', { text: 'Suhbat savollari hali yöq' }), h('p', { text: 'AI analiz tugagaç, şu nomzodga mos savollar şu yerda çiqadi.' }), start])]));
    }

    /* savollar bloklari */
    blocks.forEach(function (b) {
      var card = h('section', { class: 'scr__card', 'aria-label': toNew(b.title) }, [h('div', { class: 'scr__ch' }, [h('h3', { text: toNew(b.title) })])]);
      b.questions.forEach(function (q) {
        var id = 'scq-' + q.id, single = q.type === 'single', opts = q.options || [];
        var wrap = h('div', { class: 'scr__q', 'data-qid': q.id });
        wrap.appendChild(h('div', { class: 'scr__qh' }, [h('span', { class: 'scr__chk', 'aria-hidden': 'true' }, [icon('check')]), h('div', { class: 'scr__ql', id: id + '-l', text: toNew(q.text) })]));
        if (q.hint) wrap.appendChild(h('p', { class: 'scr__hint' }, [icon('info'), h('span', { text: toNew(q.hint) })]));

        var group = h('div', { class: 'scr__chips', role: single ? 'radiogroup' : 'group', 'aria-labelledby': id + '-l', 'data-qid': q.id }), chips = [];
        function paint() {
          var sel = scrSel(data, q), tab = -1;
          opts.forEach(function (o, i) { if (tab < 0 && sel.indexOf(o.id) >= 0) tab = i; });
          if (tab < 0) tab = 0;
          chips.forEach(function (c, i) {
            var on = sel.indexOf(opts[i].id) >= 0;
            c.setAttribute(single ? 'aria-checked' : 'aria-pressed', String(on)); c.setAttribute('tabindex', i === tab ? '0' : '-1');
          });
          wrap.classList.toggle('is-done', !!(sel.length || scrNote(data, q).trim()));
        }
        function toggle(i) {
          var sel = scrSel(data, q), oid = opts[i].id, at = sel.indexOf(oid);
          if (single) sel = at >= 0 ? [] : [oid];
          else { if (at >= 0) sel.splice(at, 1); else sel.push(oid); sel = opts.map(function (o) { return o.id; }).filter(function (x) { return sel.indexOf(x) >= 0; }); }
          scrSetSel(data, q, sel); scrKeepText(data, q); paint(); scrTouch(sc);
        }
        opts.forEach(function (o, i) {
          var attrs = { class: 'scr__chip' + (o.tone ? ' scr__chip--' + o.tone : ''), type: 'button', 'data-o': o.id, text: toNew(o.text) };
          if (single) attrs.role = 'radio';
          var c = h('button', attrs);
          c.addEventListener('click', function () { toggle(i); });
          chips.push(c); group.appendChild(c);
        });
        group.addEventListener('keydown', function (e) {
          var i = chips.indexOf(doc.activeElement); if (i < 0) return;
          var k = e.key;
          if ((k === 'Enter') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); scrNext(group); return; }
          if (e.ctrlKey || e.metaKey || e.altKey) return;
          if (/^[1-9]$/.test(k)) { var n = Number(k) - 1; if (n < chips.length) { e.preventDefault(); toggle(n); chips[n].focus(); } return; }
          var to = -1;
          if (k === 'ArrowRight' || k === 'ArrowDown') to = (i + 1) % chips.length; else if (k === 'ArrowLeft' || k === 'ArrowUp') to = (i + chips.length - 1) % chips.length;
          else if (k === 'Home') to = 0; else if (k === 'End') to = chips.length - 1;
          if (to < 0) return;
          e.preventDefault();
          if (single) { scrSetSel(data, q, [opts[to].id]); scrKeepText(data, q); paint(); scrTouch(sc); }
          else { chips.forEach(function (c, j) { c.setAttribute('tabindex', j === to ? '0' : '-1'); }); }
          chips[to].focus();
        });
        wrap.appendChild(group); order.push(group);

        /* ixtiyoriy izoh */
        var note = h('textarea', { class: 'inp scr__in scr__note', id: id + '-n', rows: '1', maxlength: '3000', placeholder: 'Nomzod nima dedi? (ixtiyoriy)', 'aria-label': 'Izoh: ' + toNew(q.text), hidden: true });
        var nl = h('button', { class: 'scr__nl', type: 'button', 'aria-expanded': 'false', 'aria-controls': id + '-n', text: '+ Izoh' });
        function openNote(focus) { note.hidden = false; nl.hidden = true; nl.setAttribute('aria-expanded', 'true'); grow(note); if (focus) note.focus(); }
        nl.addEventListener('click', function () { openNote(true); });
        note.value = scrNote(data, q);
        if (note.value.trim()) { note.hidden = false; nl.hidden = true; nl.setAttribute('aria-expanded', 'true'); }
        note.addEventListener('input', function () {
          var v = note.value, nk = q.id + '__n';
          if (v.trim()) data.answers[nk] = v; else delete data.answers[nk];
          scrKeepText(data, q); paint(); grow(note); scrTouch(sc);
        });
        note.addEventListener('blur', function () { scrFlush(sc); });
        note.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); scrNext(group); }
        });
        wrap.appendChild(nl); wrap.appendChild(note);
        paint();
        card.appendChild(wrap);
      });
      root.appendChild(card);
    });
    function scrNext(group) {
      var i = order.indexOf(group), nx = order[i + 1]; if (!nx) return;
      var t = nx.tagName === 'TEXTAREA' ? nx : (nx.querySelector('[tabindex="0"]') || nx.querySelector('button'));
      if (t) { t.focus(); if (t.scrollIntoView) t.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); }
    }
    if (blocks.length) root.appendChild(h('p', { class: 'scr__hl', text: 'Variantni bosiş yoki 1–9 tugmasi · Ctrl/⌘ + Enter — keyingi savolga ötiş' }));

    /* baholash */
    U.ravg = h('span', { class: 'scr__avg' });
    var rcard = h('section', { class: 'scr__card', 'aria-label': 'Baholaş' }, [h('div', { class: 'scr__ch' }, [h('h3', { text: 'Baholaş' }), U.ravg]), h('p', { class: 'scr__hl', style: 'margin:0 0 4px', text: "1 — zaif, 5 — a'lo. Strelkalar ← → bilan ham tanlash mumkin." })]);
    crit.forEach(function (c) {
      var vl = h('small', { text: '' }), group = h('div', { class: 'scr__rg', role: 'radiogroup', 'aria-label': toNew(c.text) }), bs = [];
      function paint() {
        var cur = data.ratings[c.id] || 0; vl.textContent = cur ? cur + ' / 5' : '—';
        bs.forEach(function (b, i) { var on = cur === i + 1; b.setAttribute('aria-checked', String(on)); b.setAttribute('tabindex', (cur ? on : i === 0) ? '0' : '-1'); });
      }
      function set(n) { if (data.ratings[c.id] === n) delete data.ratings[c.id]; else data.ratings[c.id] = n; paint(); scrTouch(sc); }
      for (var i = 1; i <= 5; i++) (function (n) {
        var b = h('button', { class: 'scr__rb', type: 'button', role: 'radio', 'data-n': String(n), 'aria-label': toNew(c.text) + ': ' + n, text: String(n) });
        b.addEventListener('click', function () { set(n); });
        bs.push(b); group.appendChild(b);
      })(i);
      group.addEventListener('keydown', function (e) {
        var cur = data.ratings[c.id] || 0, k = e.key, n = null;
        if (k === 'ArrowRight' || k === 'ArrowUp') n = Math.min(5, cur + 1); else if (k === 'ArrowLeft' || k === 'ArrowDown') n = Math.max(1, (cur || 2) - 1);
        else if (k === 'Home') n = 1; else if (k === 'End') n = 5; else if (/^[1-5]$/.test(k)) n = Number(k);
        if (n === null) return;
        e.preventDefault(); if (n === cur) { if (bs[n - 1]) bs[n - 1].focus(); return; }
        data.ratings[c.id] = n; paint(); bs[n - 1].focus(); scrTouch(sc);
      });
      paint();
      rcard.appendChild(h('div', { class: 'scr__rr' }, [h('div', { class: 'scr__rl' }, [h('span', { text: toNew(c.text) }), vl]), group]));
    });
    root.appendChild(rcard);

    /* xulosa */
    var comment = h('textarea', { class: 'inp scr__in', id: 'scr-comment', rows: '3', maxlength: '3000', placeholder: 'Umumiy taassurot, kuçli va zaif tomonlari, keyingi qadam…', style: 'margin-left:0;width:100%' });
    comment.value = data.comment || '';
    comment.addEventListener('input', function () { data.comment = comment.value; grow(comment); scrTouch(sc); });
    comment.addEventListener('blur', function () { scrFlush(sc); });
    var vs = h('div', { class: 'scr__vs', role: 'group', 'aria-label': 'Qaror' });
    var moveCard = h('div', { class: 'scr__movebox' });
    U.moveBoxes.push(moveCard);
    ((SCR.verdicts) || []).forEach(function (v) { vs.appendChild(verdictBtn(sc, v)); });
    root.appendChild(h('section', { class: 'scr__card', 'aria-label': 'Xulosa' }, [h('div', { class: 'scr__ch' }, [h('h3', { text: 'Xulosa' })]),
      h('label', { class: 'sr', for: 'scr-comment', text: 'Izoh' }), comment, h('p', { class: 'scr__hl', style: 'margin:12px 0 0', text: 'Qaror' }), vs, moveCard]));
    order.push(comment); // eslatma: baholash tugmalari tab bilan o'tiladi

    /* tozalash */
    var reset = h('button', { class: 'btn btn--danger btn--sm', type: 'button' }, [icon('trash'), 'Tozalaş']);
    reset.addEventListener('click', function () {
      confirmBox('Saralaş suhbatini tozalaysizmi?', 'Barça javoblar, baholar va qaror öçiriladi. Buni ortga qaytarib bölmaydi.', 'Tozalaş').then(function (ok) {
        if (!ok || !S.drawer || S.drawer.scr !== sc) return;
        clearTimeout(sc.timer); sc.timer = null; lsDel(DKEY + sc.id); sc.draftOffer = null; sc.move = null;
        var go = function () {
          sc.data = scrEmpty(); sc.dirty = false; sc.status = 'idle'; sc.savedAt = ''; sc.rev++;
          return patchLead(sc.id, { screening: null }).then(function () {
            var l2 = byId(sc.id); if (l2) { l2.scr_score = null; l2.scr_verdict = null; renderBoard(); }
            if (S.drawer && S.drawer.scr === sc) { var b = S.drawer.el.querySelector('.dw__body'); if (b) scrMount(S.drawer, b); }
            toast('Saralaş tozalandi');
          }, function (e) { if (!e.handled) toast('Tozalab bölmadi: ' + e.message, true); });
        };
        (sc.saving ? sc.savingP : Promise.resolve()).then(go);
      });
    });
    root.appendChild(h('div', { class: 'scr__foot' }, [h('span', { text: 'Javoblar avtomatik saqlanadi' }), reset]));

    /* mobil pastki panel */
    U.bp = h('div', { class: 'scr__bp' });
    var vs2 = h('div', { class: 'scr__vs', role: 'group', 'aria-label': 'Qaror' }), mb = h('div', { class: 'scr__movebox' });
    U.moveBoxes.push(mb);
    ((SCR.verdicts) || []).forEach(function (v) { vs2.appendChild(verdictBtn(sc, v)); });
    root.appendChild(h('div', { class: 'scr__bottom' }, [U.bp, mb, vs2]));

    scrPaintVerdicts(sc); scrPaintMove(sc); scrPaintMeta(sc);
    return root;
  }
  function verdictBtn(sc, v) {
    var b = h('button', { class: 'scr__v scr__v--' + v.tone, type: 'button', 'aria-pressed': 'false', 'data-v': v.id, text: toNew(v.text) });
    b.addEventListener('click', function () {
      if (sc.data.verdict !== v.id) { sc.data.verdict = v.id; scrTouch(sc); scrPaintVerdicts(sc); }
      scrSave(sc);
      var d = S.drawer, to = v.moveTo;
      if (d && d.scr === sc && to && COLMAP[to] && d.lead.status !== to) sc.move = { to: to, done: false };
      else sc.move = null;
      scrPaintMove(sc);
      if (sc.move && sc.ui && sc.ui.moveBoxes) sc.ui.moveBoxes.forEach(function (m) { var y = m.querySelector('.btn--red'); if (y && m.offsetParent) { y.focus({ preventScroll: true }); if (y.scrollIntoView) y.scrollIntoView({ block: 'nearest' }); } });
    });
    if (sc.ui) sc.ui.vbtns.push(b);
    return b;
  }
  function scrPaintVerdicts(sc) {
    if (!sc.ui) return;
    sc.ui.vbtns.forEach(function (b) { b.setAttribute('aria-pressed', String(sc.data.verdict === b.getAttribute('data-v'))); });
  }
  function scrPaintMove(sc) {
    var U = sc.ui; if (!U) return;
    U.moveBoxes.forEach(function (box) {
      box.textContent = '';
      if (!sc.move) return;
      var to = sc.move.to, col = COLMAP[to];
      if (sc.move.done) { box.appendChild(h('div', { class: 'scr__move scr__move--done', role: 'status' }, [h('span', { text: 'Ötkazildi: ' + col.t })])); return; }
      var yes = h('button', { class: 'btn btn--red btn--sm', type: 'button', text: 'Ha, ötkaz' }), no = h('button', { class: 'btn btn--line btn--sm', type: 'button', text: 'Yöq' });
      yes.addEventListener('click', function () { scrDoMove(sc, to); });
      no.addEventListener('click', function () { sc.move = null; scrPaintMove(sc); });
      box.appendChild(h('div', { class: 'scr__move', role: 'group', 'aria-label': 'Statusni ötkazişni tasdiqlaş' }, [h('span', { text: 'Statusni «' + col.t + '» ga ötkazaymi?' }), yes, no]));
    });
  }
  function scrDoMove(sc, to) {
    var d = S.drawer; if (!d || d.scr !== sc) return;
    sc.move = { to: to, done: true }; scrPaintMove(sc);
    moveStage(to);
  }
  function scrPaintMeta(sc) {
    var U = sc.ui; if (!U || !doc.contains(U.root)) return;
    var a = scrAnswered(sc, U.blocks), avg = scrAvg(sc, U.crit);
    U.prog.textContent = a.n + ' / ' + a.tot + ' savol';
    U.avg.textContent = ''; U.avg.appendChild(doc.createTextNode('Ball: ')); U.avg.appendChild(h('b', { text: avg === null ? '—' : avg.toFixed(1) }));
    U.ravg.textContent = avg === null ? '' : 'Örtaça: ' + avg.toFixed(1) + ' / 5';
    var tn = scrTones(sc, U.blocks); U.tone.textContent = '';
    if (tn.good || tn.warn || tn.bad) [['good', '✓'], ['warn', '⚠'], ['bad', '✕']].forEach(function (x) { U.tone.appendChild(h('span', { class: 'scr__tn scr__tn--' + x[0], title: { good: 'Ijobiy', warn: "E'tibor", bad: 'Salbiy' }[x[0]], text: x[1] + ' ' + tn[x[0]] })); });
    U.pbar.style.width = (a.tot ? Math.round(a.n / a.tot * 100) : 0) + '%';
    var st = sc.status, txt = '', cls = 'scr__stat';
    if (st === 'saving') txt = 'Saqlanmoqda…';
    else if (st === 'error') { txt = 'Saqlanmadi' + (sc.err ? ': ' + sc.err : ''); cls += ' is-err'; }
    else if (st === 'dirty') txt = 'Saqlanmagan…';
    else if (st === 'saved') { txt = 'Saqlandi · ' + hhmm(sc.savedAt || new Date().toISOString()); cls += ' is-ok'; }
    else txt = 'Hali saqlanmagan';
    U.stat.className = cls; U.stat.textContent = txt; U.retry.hidden = st !== 'error';
    U.bp.textContent = ''; U.bp.appendChild(h('span', {}, [h('b', { text: a.n + ' / ' + a.tot }), ' savol']));
    if (avg !== null) U.bp.appendChild(h('span', {}, ['Ball: ', h('b', { text: avg.toFixed(1) })]));
    U.bp.appendChild(h('span', { style: 'margin-left:auto', text: st === 'saving' ? 'Saqlanmoqda…' : st === 'error' ? 'Saqlanmadi' : st === 'dirty' ? 'Saqlanmagan…' : st === 'saved' ? 'Saqlandi' : '' }));
  }

  /* ---------- amallar ---------- */
  function copyText(t) {
    function done() { toast('Nusxalandi'); }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done, fallback); } else fallback();
    function fallback() {
      var ta = h('textarea', { style: 'position:fixed;opacity:0' }); ta.value = t; doc.body.appendChild(ta); ta.select();
      try { doc.execCommand('copy'); done(); } catch (e) { toast('Nusxalab bölmadi', true); }
      doc.body.removeChild(ta);
    }
  }
  function openCv(id) {
    var w = null; try { w = window.open('about:blank', '_blank'); } catch (e) {}
    call('GET', '/api/leads/' + id + '/cv', undefined, true).then(function (r) { return r.blob(); }).then(function (b) {
      var url = URL.createObjectURL(b);
      if (w) w.location.href = url; else { var a = h('a', { href: url, target: '_blank', rel: 'noopener' }); doc.body.appendChild(a); a.click(); doc.body.removeChild(a); }
      setTimeout(function () { URL.revokeObjectURL(url); }, 120000);
    }).catch(function (e) { if (w) w.close(); if (!e.handled) toast('Rezyumeni oçib bölmadi' + (e.message ? ': ' + e.message : ''), true); });
  }
  function downloadCsv() {
    call('GET', '/api/export.csv', undefined, true).then(function (r) { return r.blob(); }).then(function (b) {
      var url = URL.createObjectURL(b), a = h('a', { href: url, download: 'nomzodlar.csv' });
      doc.body.appendChild(a); a.click(); doc.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
    }).catch(function (e) { if (!e.handled) toast('Yuklab bölmadi: ' + e.message, true); });
  }

  /* ================= AI ANALIZ ================= */
  var PROJECT_RE = /^https:\/\/claude\.ai\/project\/[0-9a-f-]{36}$/;
  var isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  // vaqt zonasi ko'rsatilmagan sana ("2026-01-01 10:00:00") UTC deb olinadi
  function utcMs(v) {
    v = String(v || '');
    if (/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(v)) v = v.replace(' ', 'T') + 'Z';
    return Date.parse(v);
  }
  function aiDate(v) { var ms = utcMs(v); return isNaN(ms) ? '' : fmtDate(new Date(ms).toISOString()); }
  function reportUrl(a) { return a && typeof a.report_url === 'string' && a.report_url.indexOf('https://claude.ai/') === 0 ? a.report_url : ''; }
  function aiReport(a) { return a && window.NomzodHisobot && window.NomzodHisobot.valid(a.report) ? a.report : null; }
  function aiHas(a) { return !!(aiReport(a) || reportUrl(a)); }
  function aiWaiting(a) { return !!(a && a.requested_at && (!aiHas(a) || utcMs(a.requested_at) > utcMs(a.report_at))); }

  /* "AI analiz" tabi. report_xulosa qatorlari "Sarlavha: matn" ko'rinishida bo'lsa, sarlavha ajratiladi */
  function aiLines(v) {
    return h('div', { class: 'ai__tx' }, String(v).split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) {
      var m = /^([^:.]{2,28}):\s+(.+)$/.exec(x);
      return h('p', {}, m ? [h('b', { text: m[1] }), h('span', { text: m[2] })] : [h('span', { text: x })]);
    }));
  }
  function paintAi(box, a) {
    var hadFocus = box.contains(doc.activeElement), url = reportUrl(a);
    var rep = aiReport(a);
    box.textContent = '';
    if (aiWaiting(a)) box.appendChild(h('p', { class: 'ai__wait', role: 'status', text: a.run_url ?
      'Analiz qilinmoqda, boşlandi: ' + aiDate(a.requested_at) + '. Odatda bir neça daqiqa oladi, hisobot şu yerda özi oçiladi.' :
      (aiHas(a) ? 'Yangi analiz navbatda: ' : 'Analiz navbatda: ') + aiDate(a.requested_at) + '. Boşlaş uçun Claude\'dagi analiz çatiga «tekşir» deb yozing. Tayyor bölgaç, hisobot şu yerda oçiladi.' }));
    if (aiWaiting(a) && String(a.run_url || '').indexOf('https://claude.ai/') === 0) box.appendChild(h('p', { class: 'ai__wait' }, [h('a', { href: a.run_url, target: '_blank', rel: 'noopener noreferrer', text: "Jarayonni Claude'da köriş" })]));
    if (rep) {
      box.appendChild(window.NomzodHisobot.render(rep, { conv: toNew }));
      if (Array.isArray(rep.savollar) && rep.savollar.length) {
        var toQ = h('button', { class: 'btn btn--line', type: 'button', text: 'Suhbat uçun savollar (' + rep.savollar.length + ')' });
        toQ.addEventListener('click', function () { setTab('scr'); });
        box.appendChild(h('p', {}, [toQ]));
      }
      box.appendChild(h('p', { class: 'ai__wait', text: 'Hisobot sanasi: ' + aiDate(a.report_at) }));
    } else if (url) {
      var n = a.report_ball === null || a.report_ball === '' ? NaN : Number(a.report_ball);
      box.appendChild(h('section', { class: 'ai', 'aria-label': 'AI hisobot' }, [
        h('div', { class: 'ai__top' }, [
          h('h3', { class: 'ai__h' }, [icon('spark'), 'AI hisobot']),
          isFinite(n) ? h('span', { class: 'ai__ball' }, [h('b', { text: String(n) }), ' / 100']) : null
        ]),
        a.report_xulosa ? aiLines(a.report_xulosa) : null,
        h('div', { class: 'ai__foot' }, [
          h('span', { text: aiDate(a.report_at) }),
          h('a', { class: 'btn btn--line btn--sm', href: url, target: '_blank', rel: 'noopener noreferrer' }, ['Hisobotni oçiş', icon('arrow')])
        ])
      ]));
    }
    if (!aiHas(a) && !aiWaiting(a)) box.appendChild(h('div', { class: 'empty' }, [h('h3', { text: 'Hali analiz yöq' }), h('p', { text: "Yuqoridagi «Ma'lumotlar asosida analiz» tugmasini bosing. Hisobot şu yerda oçiladi." })]));
    if (hadFocus) { var f = box.querySelector('a'); if (f) f.focus({ preventScroll: true }); }
  }
  /* oynaga qaytilganda tayyor hisobotni tekshirish: faqat shu blok yangilanadi, yozilayotgan maydonlarga tegilmaydi */
  var aiChecked = 0;
  function refreshAnalysis() {
    var d = S.drawer;
    if (!d || !d.full || !token || doc.visibilityState !== 'visible' || !aiWaiting(d.lead.analysis) || Date.now() - aiChecked < 10000) return;
    aiChecked = Date.now();
    var id = d.id;
    call('GET', '/api/leads/' + id).then(function (r) {
      var cur = S.drawer; if (!cur || cur.id !== id) return;
      cur.lead.analysis = r.lead.analysis;
      var box = cur.el.querySelector('#dw-ai'); if (box) paintAi(box, cur.lead.analysis);
      if (cur.tab === 'scr') paintBody();
      paintCount();
    }, function () {});
  }
  setInterval(refreshAnalysis, 15000);
  window.addEventListener('focus', refreshAnalysis);
  doc.addEventListener('visibilitychange', refreshAnalysis);

  /* so'rovni almashish buferiga: avval sinxron (bosish paytida, yangi oyna fokusni olmasidan), so'ng clipboard API */
  function copyPrompt(text) {
    var ok = false, act = doc.activeElement, host = doc.querySelector('.modal') || doc.body;
    var ta = h('textarea', { style: 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0', readonly: true, 'aria-hidden': 'true' });
    ta.value = text; host.appendChild(ta);
    ta.focus({ preventScroll: true }); ta.select(); ta.setSelectionRange(0, text.length);
    try { ok = doc.execCommand('copy'); } catch (e) {}
    host.removeChild(ta);
    if (act && act.focus) act.focus({ preventScroll: true });
    var p = null;
    try { if (navigator.clipboard && navigator.clipboard.writeText) p = navigator.clipboard.writeText(text); } catch (e) {}
    return p ? p.then(function () { return true; }, function () { return ok; }) : Promise.resolve(ok);
  }
  function openLink(href) {
    var a = h('a', { href: href, rel: 'noopener noreferrer' });
    doc.body.appendChild(a); a.click(); doc.body.removeChild(a);
  }
  function fetchCv(id, fallbackName) {
    return call('GET', '/api/leads/' + id + '/cv', undefined, true).then(function (r) {
      var m = /filename\*=UTF-8''([^;]+)/i.exec(r.headers.get('Content-Disposition') || ''), name = '';
      try { name = m ? decodeURIComponent(m[1]) : ''; } catch (e) {}
      return r.blob().then(function (b) { return { blob: b, name: name || fallbackName || 'rezyume' }; });
    });
  }

  function openAnalysis(id) {
    var d = S.drawer; if (!d || d.id !== id) return;
    blurInside(d); // yozib turilgan kompaniya nomi avval saqlanadi
    var lead = d.lead, hasCv = !!lead.has_cv;
    var projects = {}, prep = null, cv = null, busy = false, closed = false;
    var urlDirty = false, urlCleared = false, autofilled = false;

    var company = h('input', { class: 'inp', id: 'an-c', type: 'text', maxlength: '200', list: 'an-list', autocomplete: 'off' });
    var companyOf = function (l) { return (l.analysis && l.analysis.company) || l.client || ''; };
    company.value = companyOf(lead);
    var companyTyped = false;
    var list = h('datalist', { id: 'an-list' });
    var url = h('input', { class: 'inp', id: 'an-u', type: 'text', maxlength: '300', placeholder: 'loyiha kodi yoki töliq havola', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-describedby': 'an-uh an-ue' });
    var urlErr = h('p', { class: 'an__err', id: 'an-ue', role: 'alert', hidden: true, text: "Loyiha kodi notöğri. Brauzerda loyihani oçib, manzilni töliq nusxalab qöying." });
    var fields = h('div', {}, [
      h('label', { class: 'field', for: 'an-c' }, [h('span', { text: 'Kompaniya nomi (ixtiyoriy)' }), company]), list,
      h('details', { class: 'an__alt' }, [
        h('summary', { text: 'Claude loyihasi' }),
        h('label', { class: 'an__lbl', for: 'an-u', text: 'Claude loyihasi havolasi (ixtiyoriy)' }),
        h('div', { class: 'an__url' }, [h('span', { text: 'claude.ai/project/', 'aria-hidden': 'true' }), url]),
        h('small', { class: 'an__hint', id: 'an-uh', text: 'Brauzerda claude.ai saytini oçing, kerakli loyihaga kiring va manzil qatoridagi havolani şu yerga qöying. Bir marta kiritiladi, keyin kompaniya nomi böyiça özi çiqadi.' }), urlErr
      ])
    ]);
    var stTx = h('span'), stExtra = h('div', { class: 'an__extra' });
    var status = h('div', { class: 'an__st', role: 'status' }, [stTx, stExtra]);
    var err = h('p', { class: 'msg', role: 'alert', hidden: true });
    var next = h('div', { class: 'an__next', role: 'status' });
    var no = h('button', { class: 'btn btn--line', type: 'button', text: 'Bekor qiliş' });
    var go = h('button', { class: 'btn btn--red', type: 'submit', text: 'Navbatga qöyiş', disabled: true });
    var mode = 'navbat';
    var alt = h('button', { class: 'btn btn--line', type: 'button', text: "Claude'da oçiş", disabled: true });
    alt.addEventListener('click', function () { mode = 'claude'; form.requestSubmit(); });
    go.addEventListener('click', function () { mode = 'navbat'; });
    var act = h('div', { class: 'modal__act modal__act--wrap' }, [no, alt, go]);
    var form = h('form', { novalidate: true }, [
      h('h2', { id: 'an-h', text: "Ma'lumotlar asosida analiz" }),
      h('p', { text: 'Claude rezyume va anketani analiz qiladi. Hisobot şu kartada, «AI analiz» bölimida oçiladi. Boşlaş uçun Claude\'dagi analiz çatiga «tekşir» deb yozing.' }),
      fields, status, err, next, act
    ]);
    var box = h('div', { class: 'modal__box', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'an-h' }, [form]);
    var m = modal(box, function () {
      closed = true;
      var cur = S.drawer; if (!cur || cur.id !== id) return;
      var b = cur.el.querySelector('[data-f="analiz"]'); if (b) b.focus({ preventScroll: true });
      loadDetail(id, true);
    });
    no.addEventListener('click', function () { m.close(null); });
    company.focus();

    /* --- loyiha havolasi --- */
    var key = function () { return company.value.trim().toLowerCase(); };
    var UUID = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/i;
    // maydonda faqat loyiha kodi turadi; to'liq havola qo'yilsa, kodi ajratib olinadi
    var normUrl = function () { var m = UUID.exec(url.value); return m ? 'https://claude.ai/project/' + m[0].toLowerCase() : url.value.trim(); };
    var showUrl = function (v) { url.value = String(v || '').split('/').pop(); };
    function urlOk() {
      var ok = !url.value.trim() || PROJECT_RE.test(normUrl());
      urlErr.hidden = ok;
      if (ok) url.removeAttribute('aria-invalid'); else url.setAttribute('aria-invalid', 'true');
      return ok;
    }
    function autofill() {
      if (urlDirty) return;
      var k = key();
      if (own(projects, k)) { showUrl(projects[k].url); autofilled = true; urlCleared = false; urlOk(); }
      else if (autofilled) { url.value = ''; autofilled = false; urlOk(); }
    }
    function fillList() {
      list.textContent = '';
      Object.keys(projects).forEach(function (k) { list.appendChild(h('option', { value: projects[k].name })); });
    }
    function saveProject() {
      var name = company.value.trim(), value = url.value.trim() ? normUrl() : '';
      if (!urlDirty || !name || !urlOk()) return;
      var k = key();
      urlDirty = false;
      if (value ? own(projects, k) && projects[k].url === value : !own(projects, k)) return; // o'zgarish yo'q
      call('PUT', '/api/claude-projects', { company: name, url: value }).then(function (j) {
        projects = j.projects || {}; fillList();
        toast(value ? 'Loyiha havolasi saqlandi' : 'Loyiha havolasi olib taşlandi');
      }, function (e) { urlDirty = true; if (!e.handled) toast('Loyiha havolasini saqlab bölmadi: ' + e.message, true); });
    }
    company.addEventListener('input', function () { companyTyped = true; autofill(); });
    // karta hali to'liq yuklanmagan bo'lsa, oldingi analiz kompaniyasi keyinroq keladi
    if (!d.full) call('GET', '/api/leads/' + id).then(function (r) { if (!closed && !companyTyped) { company.value = companyOf(r.lead); autofill(); } }, function () {});
    company.addEventListener('change', saveProject);
    url.addEventListener('input', function () { var m = UUID.exec(url.value); if (m && url.value !== m[0]) url.value = m[0]; urlDirty = true; autofilled = false; urlCleared = !url.value.trim(); if (!urlErr.hidden) urlOk(); });
    url.addEventListener('change', function () { if (urlOk()) saveProject(); });
    call('GET', '/api/claude-projects').then(function (j) { projects = j.projects || {}; fillList(); autofill(); }, function () {});

    /* --- rezyumeni tayyorlash --- */
    function downloadCv() {
      (cv ? Promise.resolve(cv) : fetchCv(id, lead.cv_name)).then(function (f) {
        cv = f;
        var u = URL.createObjectURL(f.blob), a = h('a', { href: u, download: f.name });
        doc.body.appendChild(a); a.click(); doc.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
      }).catch(function (e) { if (!e.handled) toast('Yuklab bölmadi: ' + e.message, true); });
    }
    function ready(r) {
      if (closed) return;
      prep = r;
      status.className = 'an__st an__st--' + r.state;
      stTx.textContent = r.state === 'matn' ? 'Rezyume matni tayyor' : r.state === 'yoq' ? 'Rezyume yöq: faqat anketa javoblari analiz qilinadi.' :
        "Rezyume matnini öqib bölmadi (rasm yoki skaner). Navbatda faqat anketa analiz qilinadi. Rezyume ham kerak bölsa, «Claude'da oçiş»ni bosib, faylni chatga biriktiring.";
      if (r.state === 'fayl') {
        var b = h('button', { class: 'btn btn--line btn--sm', type: 'button' }, [icon('download'), 'Rezyumeni yuklab oliş']);
        b.addEventListener('click', downloadCv); stExtra.appendChild(b);
      }
      go.disabled = alt.disabled = false;
    }
    if (!hasCv) ready({ state: 'yoq', text: '' });
    else {
      stTx.textContent = 'Rezyume öqilmoqda…'; status.className = 'an__st an__st--busy';
      fetchCv(id, lead.cv_name).then(function (f) {
        cv = f;
        return window.NomzodCvText.extract(f.blob, f.name);
      }).then(ready, function (e) { if (!e || !e.handled) ready({ state: 'fayl', text: '' }); else if (!closed) m.close(null); });
    }

    /* --- Claude'ga yuborish --- */
    function done(prompt, project, copied, tab) {
      var app = project ? 'claude://claude.ai/project/' + project.split('/').pop() : 'claude://claude.ai/new?q=' + encodeURIComponent(prompt);
      var web = project || (isMobile ? 'https://claude.ai/new' : 'https://claude.ai/new?q=' + encodeURIComponent(prompt));
      if (!isMobile) openLink(app);
      else if (tab) tab.location.href = web;
      var auto = !isMobile && !project;
      var msg = auto ? 'Claude oçildi, Enter bosing' :
        copied ? "Söröv nusxalandi: Claude'da qöying (⌘V yoki Ctrl+V) va yuboring" : "Sörövni nusxalab bölmadi. «Sörövni nusxalaş» tugmasini bosing, söng Claude'da qöying.";
      next.appendChild(h('b', { text: msg }));
      if (prep.state === 'fayl') next.appendChild(h('span', { text: 'Yuborişdan oldin rezyume faylini ham chatga biriktiring.' }));
      next.appendChild(h('small', { text: 'Claude oçilmagan bölsa, «Brauzerda oçiş»ni bosing. Tayyor xulosa kartadagi «AI analiz» bölimida körinadi.' }));
      var again = h('button', { class: 'btn btn--line', type: 'button' }, [icon('copy'), 'Sörövni nusxalaş']);
      again.addEventListener('click', function () {
        copyPrompt(prompt).then(function (ok) { toast(ok ? 'Nusxalandi' : 'Nusxalab bölmadi', !ok); });
      });
      var browser = h('a', { class: 'btn btn--line', href: web, target: '_blank', rel: 'noopener noreferrer', text: 'Brauzerda oçiş' });
      fields.hidden = true; no.textContent = 'Yopiş';
      act.textContent = ''; [no, again, browser].forEach(function (x) { act.appendChild(x); });
      browser.focus();
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!prep || busy || fields.hidden) return;
      err.hidden = true;
      if (!urlOk()) { url.closest('details').open = true; url.focus(); return; }
      var name = company.value.trim(), typed = url.value.trim() ? normUrl() : '', cleared = urlCleared, prompt;
      try { prompt = window.NomzodAnaliz.prompt({ id: id, company: name, hasText: prep.state === 'matn', hasCv: hasCv }); }
      catch (x) { err.textContent = 'Sörövni tayyorlab bölmadi. Sahifani yangilang.'; err.hidden = false; return; }
      busy = true; go.classList.add('is-loading'); go.disabled = alt.disabled = true;
      var navbat = mode === 'navbat';
      // nusxalaş va yangi oyna — bosish paytida, serverni kutmasdan (brauzer keyin ruxsat bermaydi)
      var copying = navbat ? null : copyPrompt(prompt), tab = null;
      if (isMobile && !navbat) { try { tab = window.open('about:blank', '_blank'); if (tab) tab.opener = null; } catch (x) {} }
      saveProject();
      call('POST', '/api/leads/' + id + '/analysis', { cv_text: prep.text, cv_state: prep.state, company: name, fire: navbat }).then(function (r) {
        if (closed) { if (tab) tab.close(); if (S.drawer && S.drawer.id === id) loadDetail(id, true); return; }
        if (navbat) { m.close(null); setTab('ai'); toast(r.fired ? 'Analiz boşlandi' : r.error ? toNew(r.error) : 'Navbatga qöyildi. Boşlaş uçun Claude\'dagi analiz çatiga «tekşir» deb yozing.', !!r.error); return; }
        return copying.then(function (copied) {
          go.classList.remove('is-loading');
          done(prompt, typed || (!cleared && PROJECT_RE.test(r.project_url || '') ? r.project_url : ''), copied, tab);
        });
      }).catch(function (x) {
        if (tab) tab.close();
        busy = false; go.classList.remove('is-loading'); go.disabled = alt.disabled = false;
        if (x.handled) { if (!closed) m.close(null); return; }
        err.textContent = 'Söröv yuborilmadi: ' + x.message; err.hidden = false; go.focus();
      });
    });
  }

  /* ---------- modal ---------- */
  function modal(box, onClose) {
    var prev = doc.activeElement, m = h('div', { class: 'modal', role: 'presentation' }, [box]);
    var dwEl = (S.drawer && S.drawer.el) || (S.dd && S.dd.el);
    function close(v) {
      if (m.parentNode) m.parentNode.removeChild(m);
      if (dwEl) setInert(dwEl, false); else setInert(root, false);
      var scr0 = (S.drawer && S.drawer.scrim) || (S.dd && S.dd.scrim);
      if (scr0) setInert(scr0, false);
      if (prev && prev.focus && doc.contains(prev)) prev.focus();
      if (onClose) onClose(v);
    }
    m.addEventListener('mousedown', function (e) { if (e.target === m) close(null); });
    m.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(null); } });
    if (dwEl) setInert(dwEl, true); else setInert(root, true);
    var scr1 = (S.drawer && S.drawer.scrim) || (S.dd && S.dd.scrim);
    if (scr1) setInert(scr1, true);
    doc.body.appendChild(m);
    return { el: m, close: close };
  }
  function confirmBox(title, text, okLabel) {
    return new Promise(function (res) {
      var ok = h('button', { class: 'btn btn--red', type: 'button', text: okLabel || 'Ha' });
      var no = h('button', { class: 'btn btn--line', type: 'button', text: 'Bekor qiliş' });
      var box = h('div', { class: 'modal__box', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'cf-t' }, [h('h2', { id: 'cf-t', text: title }), h('p', { text: text }), h('div', { class: 'modal__act' }, [no, ok])]);
      var m = modal(box, function (v) { res(!!v); });
      ok.addEventListener('click', function () { m.close(true); }); no.addEventListener('click', function () { m.close(false); });
      no.focus();
    });
  }
  function openAdd() {
    var name = h('input', { class: 'inp', id: 'ad-n', type: 'text', maxlength: '200', required: true, autocomplete: 'off' });
    var phone = h('input', { class: 'inp', id: 'ad-p', type: 'tel', maxlength: '50', placeholder: '+998 ', autocomplete: 'off' });
    var tg = h('input', { class: 'inp', id: 'ad-t', type: 'text', maxlength: '100', placeholder: '@username', autocomplete: 'off', autocapitalize: 'none' });
    var vac = h('select', { class: 'inp', id: 'ad-v' }, VACS.map(function (v) { return h('option', { value: v.id, text: v.full }); }));
    if (S.vac) vac.value = S.vac;
    var src = h('input', { class: 'inp', id: 'ad-s', type: 'text', maxlength: '300', placeholder: 'Masalan: Instagram, tavsiya, hh.uz', autocomplete: 'off' });
    var err = h('p', { class: 'msg', role: 'alert', hidden: true });
    var ok = h('button', { class: 'btn btn--red', type: 'submit', text: 'Qöşiş' });
    var no = h('button', { class: 'btn btn--line', type: 'button', text: 'Bekor qiliş' });
    var form = h('form', { novalidate: true }, [
      h('h2', { id: 'ad-h', text: 'Nomzod qöşiş' }), h('p', { text: 'Anketa töldirmagan nomzodni qölda qöşiş.' }), err,
      h('label', { class: 'field', for: 'ad-n' }, [h('span', { text: 'Ism familiya *' }), name]),
      h('label', { class: 'field', for: 'ad-p' }, [h('span', { text: 'Telefon' }), phone]),
      h('label', { class: 'field', for: 'ad-t' }, [h('span', { text: 'Telegram' }), tg]),
      h('label', { class: 'field', for: 'ad-v' }, [h('span', { text: 'Vakansiya' }), vac]),
      h('label', { class: 'field', for: 'ad-s' }, [h('span', { text: 'Manba (qayerdan topildi)' }), src]),
      h('div', { class: 'modal__act' }, [no, ok])
    ]);
    var box = h('div', { class: 'modal__box', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ad-h' }, [form]);
    var m = modal(box);
    no.addEventListener('click', function () { m.close(null); });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); err.hidden = true;
      if (name.value.trim().length < 2) { err.textContent = 'Ism familiyani kiriting'; err.hidden = false; name.focus(); return; }
      ok.classList.add('is-loading'); ok.disabled = true;
      call('POST', '/api/leads', { fullname: name.value.trim(), phone: phone.value.trim(), telegram: tg.value.trim(), vacancy: vac.value, source: src.value.trim() }).then(function () {
        m.close(true); toast('Nomzod qöşildi'); S.mob = 'yangi'; refresh();
      }, function (e2) { ok.classList.remove('is-loading'); ok.disabled = false; if (!e2.handled) { err.textContent = e2.message; err.hidden = false; } });
    });
    name.focus();
  }

  /* ================= DISC (test natijalari) ================= */
  var DT = window.DISC_TEST || null;
  var DL = ['D', 'I', 'S', 'C'];
  var DCOL = { D: '#E5484D', I: '#F5B400', S: '#30A46C', C: '#3E63DD' };
  var DTXT = { D: '#B3262B', I: '#8A5F00', S: '#1B7A4C', C: '#2A47B5' };
  var DBG = { D: '#FDEBEC', I: '#FFF4D1', S: '#E3F5EC', C: '#E8EDFD' };
  var DNAME = { D: 'Dominantlik', I: "Ta'sirchanlik", S: 'Barqarorlik', C: 'Muvofiqlik (Puxtalik)' };
  var DINFO = {
    D: { desc: "Natijaga yo'nalgan, qat'iy, tez qaror qabul qiladi.",
      env: "Aniq maqsad va vakolat berilgan, tezkor va raqobatli muhitda; mustaqil qaror qabul qilish imkoni bor joyda yaxshi ishlaydi.",
      care: "Sabrsizlik va qattiqqo'llikka moyil; tafsilotlarga va boshqalarning fikriga yetarli e'tibor bermasligi mumkin." },
    I: { desc: "Muloqotchan, ilhomlantiruvchi, optimist.",
      env: "Odamlar bilan ko'p muloqot, ijodkorlik, e'tirof va erkinlik bor, dinamik jamoaviy muhitda yaxshi ishlaydi.",
      care: "Tartib, nazorat va muddatlarda qiynalishi mumkin; monoton ish va batafsil hisobotlar uni tez zeriktiradi." },
    S: { desc: "Sabrli, jamoaviy, ishonchli, o'zgarishni sekin qabul qiladi.",
      env: "Tinch, bashorat qilinadigan, o'zaro qo'llab-quvvatlaydigan jamoada va aniq jarayonlar bor joyda yaxshi ishlaydi.",
      care: "Keskin o'zgarish va to'qnashuvda qiynaladi; \"yo'q\" deyishi va o'z fikrini ochiq aytishi qiyin bo'lishi mumkin." },
    C: { desc: "Aniq, tahliliy, qoidaga amal qiladi.",
      env: "Aniq qoida va standartlar, sifat talablari hamda tahlil uchun yetarli vaqt bor muhitda yaxshi ishlaydi.",
      care: "Mukammallikka intilib kechikishi, qaror qabul qilishni cho'zishi va tanqidga o'ta sezgir bo'lishi mumkin." }
  };
  function u(s) { return toNew(s); }
  function svgEl(tag, attrs) { var e = doc.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); return e; }
  function letters(p) { return String(p || '').split('/').filter(function (x) { return DCOL[x]; }); }
  function dnorm(r) { r.primary = r.primary_type || r.primary || ''; return r; }
  function pctOf(r, k) { var p = r && r.pct; return p && typeof p[k] === 'number' ? p[k] : 0; }
  function fmtDur(ms) {
    ms = Number(ms) || 0; if (ms <= 0) return '—';
    var m = Math.floor(ms / 60000), s = Math.round((ms % 60000) / 1000);
    if (s === 60) { m++; s = 0; }
    return m ? m + ' daq ' + s + ' s' : s + ' s';
  }
  function dbadge(k, full) {
    var b = h('span', { class: 'dbadge', title: u(DNAME[k]) }, [h('i', { text: k }), full ? h('span', { text: u(DNAME[k]) }) : null]);
    b.style.setProperty('--bg', DBG[k]); b.style.setProperty('--tx', DTXT[k]); b.style.setProperty('--c', DCOL[k]);
    return b;
  }
  function dbadges(p, full) { var w = h('span', { class: 'dbadges' }); letters(p).forEach(function (k) { w.appendChild(dbadge(k, full)); }); return w; }
  function avatarBg(p) {
    var ls = letters(p); if (!ls.length) return '#9A9BB0';
    if (ls.length === 1) return DCOL[ls[0]];
    var step = 360 / ls.length;
    return 'conic-gradient(' + ls.map(function (k, i) { return DCOL[k] + ' ' + (i * step) + 'deg ' + ((i + 1) * step) + 'deg'; }).join(',') + ')';
  }

  S.disc = { items: [], stats: null, loaded: false, q: '', archived: !!ui.dArch, err: '' };
  S.dd = null;
  var dEl = {};

  function setSection(sec) {
    ui.sec = sec === 'disc' ? 'disc' : 'rec'; saveUi(); applySection();
  }
  function applySection() {
    var disc = ui.sec === 'disc';
    if (el.rec) el.rec.hidden = disc;
    if (el.disc) el.disc.hidden = !disc;
    if (el.secBtns) el.secBtns.forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-sec') === 'disc') === disc)); });
    if (disc) { if (!S.disc.loaded) discRefresh(); renderDisc(); }
  }
  function discShell() {
    var search = h('input', { class: 'inp', type: 'search', placeholder: 'Ism, telefon, lavozim yoki kompaniya', 'aria-label': 'DISC natijalarini qidiriş', autocomplete: 'off', value: S.disc.q });
    search.addEventListener('input', function () { S.disc.q = search.value; paintDList(); });
    var arch = h('input', { type: 'checkbox', id: 'darch' }); arch.checked = S.disc.archived;
    arch.addEventListener('change', function () { S.disc.archived = arch.checked; ui.dArch = arch.checked; saveUi(); discRefresh(); });
    dEl.refresh = h('button', { class: 'btn btn--line btn--icon', type: 'button', title: 'Yangilaş', 'aria-label': 'Yangilaş' }, [icon('refresh')]);
    dEl.refresh.addEventListener('click', function () { discRefresh(true); });
    dEl.banner = h('div', { class: 'banner', role: 'alert', hidden: true });
    dEl.kpi = h('div', { class: 'kpis' });
    dEl.dist = h('div', { class: 'ddist' });
    dEl.head = h('div', { class: 'dlist__h' });
    dEl.list = h('div', { class: 'dlist' });
    return [
      dEl.banner,
      h('div', { class: 'tools' }, [
        h('div', { class: 'search' }, [icon('search'), search]),
        h('label', { class: 'sw' }, [arch, h('span', { class: 'sw__k' }), h('span', { text: u('Arxivni körsatiş') })]),
        h('div', { class: 'tools__sp' }), dEl.refresh
      ]),
      h('div', { class: 'dbody' }, [dEl.kpi, dEl.dist, dEl.head, dEl.list])
    ];
  }
  function discRefresh(manual) {
    var reqs = [call('GET', '/api/disc?archived=0'), call('GET', '/api/disc/stats')];
    if (S.disc.archived) reqs.push(call('GET', '/api/disc?archived=1'));
    if (dEl.refresh) dEl.refresh.disabled = true;
    return Promise.all(reqs).then(function (rs) {
      var all = (rs[0].results || []).concat(rs[2] ? (rs[2].results || []) : []).map(dnorm);
      all.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
      S.disc.items = all; S.disc.stats = rs[1]; S.disc.loaded = true; S.disc.err = '';
      if (dEl.banner) dEl.banner.hidden = true;
      renderDisc();
      if (manual) toast('Yangilandi');
    }).catch(function (e) {
      if (e.handled) return;
      S.disc.loaded = true; S.disc.err = e.net ? 'Server bilan aloqa yöq. Internetni tekşirib, qayta urinib köring.' : e.message;
      if (dEl.banner) {
        dEl.banner.textContent = '';
        var retry = h('button', { class: 'btn btn--danger btn--sm', type: 'button', text: 'Qayta urinib köriş' });
        retry.addEventListener('click', function () { discRefresh(true); });
        dEl.banner.appendChild(h('span', { text: S.disc.err })); dEl.banner.appendChild(retry); dEl.banner.hidden = false;
      }
      renderDisc();
    }).then(function () { if (dEl.refresh) dEl.refresh.disabled = false; });
  }
  function renderDisc() {
    if (!dEl.kpi) return;
    paintDKpi(); paintDDist(); paintDList();
  }

  /* --- KPI --- */
  function kpi(label, value, sub, cls) {
    return h('div', { class: 'kpi' + (cls ? ' ' + cls : '') }, [h('span', { class: 'kpi__l', text: label }), value, sub ? h('small', { class: 'kpi__s', text: sub }) : null]);
  }
  function topTypes(st) {
    if (!st || !st.primary) return [];
    var max = 0; DL.forEach(function (k) { if (st.primary[k] > max) max = st.primary[k]; });
    return max ? DL.filter(function (k) { return st.primary[k] === max; }) : [];
  }
  function paintDKpi() {
    var st = S.disc.stats, loading = !S.disc.loaded;
    dEl.kpi.textContent = '';
    var tt = topTypes(st), topV;
    if (tt.length) {
      topV = h('div', { class: 'kpi__top' }, tt.map(function (k) { return dbadge(k, tt.length === 1); }));
    } else topV = h('b', { class: 'kpi__v', text: '—' });
    dEl.kpi.appendChild(kpi(u('Jami testlar'), h('b', { class: 'kpi__v', text: loading ? '…' : String(st ? st.total : 0) }), st && st.last30 ? 'Oxirgi 30 kun: ' + st.last30 : ''));
    dEl.kpi.appendChild(kpi(u('Oxirgi 7 kun'), h('b', { class: 'kpi__v kpi__v--new', text: loading ? '…' : String(st ? st.last7 : 0) }), ''));
    var sub = tt.length ? (tt.length === 1 ? st.primary[tt[0]] + ' ta nomzod' : 'Teng: ' + st.primary[tt[0]] + ' tadan') : '';
    dEl.kpi.appendChild(kpi(u("Eng köp uçraydigan tip"), topV, sub, 'kpi--wide'));
  }

  /* --- taqsimot: donut + o'rtacha foiz --- */
  function donut(parts, total) {
    var svg = svgEl('svg', { viewBox: '0 0 42 42', class: 'donut', role: 'img', 'aria-label': u("Asosiy tiplar taqsimoti") });
    svg.appendChild(svgEl('circle', { cx: '21', cy: '21', r: '15.9155', fill: 'none', stroke: '#ECEDF6', 'stroke-width': '5.5' }));
    var cum = 0;
    if (total > 0) parts.forEach(function (p) {
      if (!p.n) return;
      var pc = p.n / total * 100, gap = parts.filter(function (x) { return x.n; }).length > 1 ? 0.8 : 0;
      svg.appendChild(svgEl('circle', { cx: '21', cy: '21', r: '15.9155', fill: 'none', stroke: p.c, 'stroke-width': '5.5', 'stroke-dasharray': Math.max(0, pc - gap) + ' ' + (100 - Math.max(0, pc - gap)), 'stroke-dashoffset': String(25 - cum) }));
      cum += pc;
    });
    var t1 = svgEl('text', { x: '21', y: '22.5', 'text-anchor': 'middle', class: 'donut__n' }); t1.textContent = String(total);
    var t2 = svgEl('text', { x: '21', y: '27.2', 'text-anchor': 'middle', class: 'donut__l' }); t2.textContent = 'test';
    svg.appendChild(t1); svg.appendChild(t2);
    return svg;
  }
  function paintDDist() {
    var st = S.disc.stats;
    dEl.dist.textContent = '';
    if (!st || !st.total) { dEl.dist.hidden = true; return; }
    dEl.dist.hidden = false;
    var parts = DL.map(function (k) { return { k: k, n: st.primary[k] || 0, c: DCOL[k] }; });
    if (st.mixed) parts.push({ k: 'x', n: st.mixed, c: '#9A9BB0' });
    var legend = h('ul', { class: 'dleg' }, parts.map(function (p) {
      var li = h('li', {}, [h('i'), h('span', { text: p.k === 'x' ? u('Aralaş (teng ball)') : u(DNAME[p.k]) }), h('b', { text: String(p.n) })]);
      li.firstChild.style.background = p.c; return li;
    }));
    var bars = h('div', { class: 'davg' }, DL.map(function (k) {
      var v = st.avg_pct[k] || 0, fill = h('i'); fill.style.width = Math.min(100, v) + '%'; fill.style.background = DCOL[k];
      return h('div', { class: 'davg__r' }, [h('span', { class: 'davg__k', text: k, style: 'background:' + DBG[k] + ';color:' + DTXT[k] }), h('div', { class: 'davg__m' }, [h('span', { class: 'davg__n', text: u(DNAME[k]) }), h('span', { class: 'davg__t' }, [fill])]), h('b', { text: Math.round(v) + '%' })]);
    }));
    dEl.dist.appendChild(h('section', { class: 'dpanel' }, [h('h3', { class: 'dpanel__h', text: u('Asosiy tiplar taqsimoti') }), h('div', { class: 'dpanel__in' }, [donut(parts, st.total), legend])]));
    dEl.dist.appendChild(h('section', { class: 'dpanel' }, [h('h3', { class: 'dpanel__h', text: u("O'rtaça foiz (barça nomzodlar)") }), bars]));
  }

  /* --- ro'yxat --- */
  function dVisible() {
    var q = S.disc.q.trim().toLowerCase(), qd = q.replace(/\D/g, '');
    return S.disc.items.filter(function (r) {
      if (!S.disc.archived && r.archived) return false;
      if (!q) return true;
      return [r.fullname, r.telegram, r.position, r.company, r.phone].some(function (x) { return String(x || '').toLowerCase().indexOf(q) >= 0; }) ||
        (qd.length >= 3 && String(r.phone || '').replace(/\D/g, '').indexOf(qd) >= 0);
    });
  }
  function miniBars(r) {
    var w = h('div', { class: 'mbars', 'aria-hidden': 'true' });
    DL.forEach(function (k) {
      var v = pctOf(r, k), f = h('i'); f.style.width = Math.min(100, v) + '%'; f.style.background = DCOL[k];
      var lab = h('span', { class: 'mb__k', text: k }); lab.style.color = DTXT[k];
      w.appendChild(h('div', { class: 'mb' }, [lab, h('span', { class: 'mb__t' }, [f]), h('b', { text: v + '%' })]));
    });
    return w;
  }
  function dRow(r) {
    var av = h('span', { class: 'drow__av', 'aria-hidden': 'true' }, [h('b', { text: letters(r.primary).length > 1 ? '' : (r.primary || '?') })]);
    av.style.background = avatarBg(r.primary);
    if (letters(r.primary)[0] === 'I' && letters(r.primary).length === 1) av.style.color = '#4B3500';
    var wp = [r.position, r.company].filter(Boolean).join(' · ');
    var sum = u((r.fullname || '') + '. ' + DL.map(function (k) { return k + ' ' + pctOf(r, k) + '%'; }).join(', ') + '. Asosiy tip: ' + (r.primary || ''));
    var b = h('button', { type: 'button', class: 'drow' + (r.archived ? ' drow--archived' : ''), 'data-id': r.id, 'aria-label': sum }, [
      av,
      h('span', { class: 'drow__main' }, [
        h('span', { class: 'drow__name', text: r.fullname || '—' }),
        h('span', { class: 'drow__sub', text: wp || r.phone || '' }),
        h('span', { class: 'drow__time', title: fmtDate(r.created_at), text: rel(r.created_at) + (r.archived ? '  ·  ' + u('Arxivda') : '') })
      ]),
      miniBars(r),
      h('span', { class: 'drow__badge' }, [dbadges(r.primary, false)])
    ]);
    b.addEventListener('click', function () { openDisc(r.id); });
    return b;
  }
  function paintDList() {
    var vis = dVisible();
    dEl.head.textContent = '';
    dEl.list.textContent = '';
    if (!S.disc.loaded) { dEl.list.appendChild(h('div', { class: 'empty' }, [h('p', { text: 'Yuklanmoqda…' })])); return; }
    dEl.head.appendChild(h('h2', { class: 'dlist__t', text: u('Natijalar') }));
    dEl.head.appendChild(h('span', { class: 'dlist__n', text: String(vis.length) }));
    if (!vis.length) {
      var q = S.disc.q.trim();
      dEl.list.appendChild(h('div', { class: 'empty' }, q
        ? [h('h3', { text: u('Hech narsa topilmadi') }), h('p', { text: u("Qidiruv sözini özgartirib körin.") })]
        : [h('h3', { text: S.disc.err ? u("Yuklab bölmadi") : u("Hali test natijalari yöq") }), h('p', { text: S.disc.err ? S.disc.err : u("Nomzodlar /shaxsiyat-testi/ sahifasidagi testni töldirganda natijalar şu yerda körinadi.") })]));
      return;
    }
    vis.forEach(function (r) { dEl.list.appendChild(dRow(r)); });
  }

  /* --- batafsil (drawer) --- */
  function openDisc(id) {
    var r = null; S.disc.items.forEach(function (x) { if (x.id === id) r = x; });
    if (!r) return;
    if (S.dd) closeDisc(true);
    lastFocus = doc.activeElement;
    var scrim = h('div', { class: 'scrim' });
    scrim.addEventListener('click', function () { closeDisc(); });
    var dw = h('aside', { class: 'drawer ddrawer', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dd-name' });
    S.dd = { id: id, data: Object.assign({}, r), full: false, el: dw, scrim: scrim };
    doc.body.appendChild(scrim); doc.body.appendChild(dw);
    setInert(root, true);
    buildDisc();
    var f = dw.querySelector('.dw__close'); if (f) f.focus();
    call('GET', '/api/disc/' + id).then(function (res) {
      if (!S.dd || S.dd.id !== id) return;
      S.dd.data = dnorm(res.result); S.dd.full = true; buildDisc(true);
    }, function (e) {
      if (e.handled || !S.dd || S.dd.id !== id) return;
      var a = S.dd.el.querySelector('.dans'); if (a) { a.textContent = ''; a.appendChild(h('p', { class: 'msg', text: e.message })); }
    });
  }
  function closeDisc(quiet) {
    var d = S.dd; if (!d) return;
    S.dd = null;
    if (d.scrim && d.scrim.parentNode) d.scrim.parentNode.removeChild(d.scrim);
    if (d.el && d.el.parentNode) d.el.parentNode.removeChild(d.el);
    setInert(root, false);
    if (!quiet) {
      var c = dEl.list && dEl.list.querySelector('.drow[data-id="' + d.id + '"]');
      if (c) c.focus({ preventScroll: true }); else if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
  }
  function patchDisc(id, body, okMsg) {
    return call('PATCH', '/api/disc/' + id, body).then(function () {
      S.disc.items.forEach(function (x) { if (x.id === id) Object.keys(body).forEach(function (k) { x[k] = body[k]; }); });
      if (S.dd && S.dd.id === id) Object.keys(body).forEach(function (k) { S.dd.data[k] = body[k]; });
      if (okMsg) toast(okMsg);
    }, function (e) { if (!e.handled) toast('Saqlab bölmadi: ' + e.message, true); throw e; });
  }
  function bigBars(r) {
    var w = h('div', { class: 'bigbars' });
    var cnt = { D: r.d, I: r.i, S: r.s, C: r.c }, prim = letters(r.primary);
    DL.forEach(function (k) {
      var v = pctOf(r, k), f = h('i'); f.style.background = DCOL[k]; f.style.width = '0%';
      var key = h('span', { class: 'bb__k', text: k }); key.style.background = DBG[k]; key.style.color = DTXT[k];
      w.appendChild(h('div', { class: 'bb' + (prim.indexOf(k) >= 0 ? ' bb--top' : '') }, [
        key,
        h('div', { class: 'bb__m' }, [h('div', { class: 'bb__n' }, [h('span', { text: u(DNAME[k]) }), h('small', { text: (cnt[k] == null ? '' : cnt[k] + ' / 17 ball') })]), h('span', { class: 'bb__t' }, [f])]),
        h('b', { class: 'bb__v', text: v + '%' })
      ]));
      var set = function () { f.style.width = Math.min(100, v) + '%'; };
      if (reduce) set(); else setTimeout(set, 30);
    });
    return w;
  }
  function typeInfo(k) {
    var i = DINFO[k];
    var c = h('article', { class: 'tinfo' }, [
      h('div', { class: 'tinfo__h' }, [dbadge(k, false), h('h4', { text: u(DNAME[k]) })]),
      h('p', { class: 'tinfo__d', text: u(i.desc) }),
      h('h5', { text: u('Qanday iş muhitida yaxşi işlaydi') }), h('p', { text: u(i.env) }),
      h('h5', { text: u("E'tibor berişi kerak") }), h('p', { text: u(i.care) })
    ]);
    c.style.setProperty('--c', DCOL[k]);
    return c;
  }
  function optText(qi, letter) {
    if (!DT || !DT.questions[qi]) return '';
    var o = DT.questions[qi].o;
    for (var j = 0; j < o.length; j++) if (o[j][0] === letter) return o[j][1];
    return '';
  }
  function answersList(d) {
    var ol = h('ol', { class: 'ans' });
    for (var q = 1; q <= 15; q++) {
      var a = d.answers && d.answers[q], ls = (d.letters && d.letters[q]) || [], tq = DT && DT.questions[q - 1];
      var chips = h('span', { class: 'ans__t' }, ls.map(function (k) { return dbadge(k, false); }));
      ol.appendChild(h('li', { class: 'ans__i' }, [
        h('span', { class: 'ans__n', text: String(q) }),
        h('div', { class: 'ans__b' }, [
          h('p', { class: 'ans__q', text: tq ? u(tq.q[0]) : u('Savol ') + q }),
          h('p', { class: 'ans__a' }, [h('b', { text: a || '—', 'data-l': a || '' }), ' ', u(optText(q - 1, a))]),
          chips
        ])
      ]));
    }
    return ol;
  }
  /* --- natijani yuklab olish (nomzodga yuboriladigan karta: PNG / PDF) --- */
  var XF = 'Aeonik, "Helvetica Neue", Arial, sans-serif';
  var XINK = '#1E2035', XFAINT = '#6B6D85', XLINE = '#E4E4EC';
  var xLogoP = null;
  function xLogoSvg() { // navy logotip matni (currentColor -> navy), o'lchamlari bilan
    if (!xLogoP) xLogoP = fetch('../assets/logo.svg').then(function (r) { if (!r.ok) throw new Error('logo'); return r.text(); })
      .then(function (t) { return t.replace(/currentColor/g, XINK).replace('<svg ', '<svg width="996" height="154" '); })
      .catch(function () { xLogoP = null; return ''; });
    return xLogoP;
  }
  function xLogoImg() {
    return xLogoSvg().then(function (svg) {
      if (!svg) return null;
      return new Promise(function (res) {
        var im = new Image();
        im.onload = function () { res(im); }; im.onerror = function () { res(null); };
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    });
  }
  function xFonts() {
    var f = doc.fonts; if (!f || !f.load) return Promise.resolve();
    return Promise.all(['400', '500', '700'].map(function (w) { return f.load(w + ' 30px Aeonik', 'AaÖöĞğŞşÇçЯя'); }))
      .then(function () { return f.ready; }).then(function () {}, function () {});
  }
  function xModel(r, lang) {
    var P = window.DISC_PROFILE; if (!P) return null;
    var L = P[lang === 'ru' ? 'ru' : 'uz'], tr = lang === 'ru' ? function (s) { return s; } : u;
    var ls = letters(r.primary);
    if (!ls.length) { var mx = 0; DL.forEach(function (k) { if (pctOf(r, k) > mx) mx = pctOf(r, k); }); ls = mx ? DL.filter(function (k) { return pctOf(r, k) === mx; }) : []; }
    return {
      lang: lang, title: tr(L.title), name: r.fullname || '', date: fmtDate(r.created_at).slice(0, 10),
      bars: DL.map(function (k) { return { k: k, label: tr(L.names[k]), pct: Math.max(0, Math.min(100, pctOf(r, k))), top: ls.indexOf(k) >= 0 }; }),
      lead: tr(ls.length > 1 ? L.leadMany : L.lead),
      types: ls.map(function (k) { var t = L.types[k]; return { k: k, name: tr(L.names[k]), desc: tr(t.desc), strengths: tr(t.strengths), env: tr(t.env), grow: tr(t.grow) }; }),
      lStrengths: tr(L.strengths), lEnv: tr(L.env), lGrow: tr(L.grow), note: tr(L.note), footer: L.footer
    };
  }
  function xFile(r, ext) {
    var n = String(r.fullname || '').replace(/[^A-Za-z0-9À-ɏЀ-ӿ]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60);
    return 'Natija_' + (n || 'nomzod') + '.' + ext;
  }
  /* canvas yordamchilari */
  function xRR(c, x, y, w, hh, rad) {
    rad = Math.min(rad, w / 2, hh / 2);
    c.beginPath(); c.moveTo(x + rad, y); c.arcTo(x + w, y, x + w, y + hh, rad); c.arcTo(x + w, y + hh, x, y + hh, rad);
    c.arcTo(x, y + hh, x, y, rad); c.arcTo(x, y, x + w, y, rad); c.closePath();
  }
  function xWrap(c, text, maxW) {
    var words = String(text || '').split(/\s+/), lines = [], cur = '';
    words.forEach(function (w) {
      if (!w) return;
      var t = cur ? cur + ' ' + w : w;
      if (c.measureText(t).width <= maxW) { cur = t; return; }
      if (cur) { lines.push(cur); cur = ''; }
      while (c.measureText(w).width > maxW && w.length > 1) { // juda uzun so'z
        var n = w.length - 1; while (n > 1 && c.measureText(w.slice(0, n)).width > maxW) n--;
        lines.push(w.slice(0, n)); w = w.slice(n);
      }
      cur = w;
    });
    if (cur) lines.push(cur);
    return lines;
  }
  function xFont(c, w, size) { c.font = w + ' ' + size + 'px ' + XF; }
  /* matn bloki: o'lchaydi (draw=false) yoki chizadi; balandlikni qaytaradi */
  function xPara(c, draw, text, x, y, maxW, w, size, lh, color) {
    xFont(c, w, size); var lines = xWrap(c, text, maxW);
    if (draw) { c.fillStyle = color; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; lines.forEach(function (ln, i) { c.fillText(ln, x, y + i * lh + lh / 2 + size * 0.34); }); }
    return lines.length * lh;
  }
  function xTypeCard(c, draw, t, x, y, w) {
    var k = t.k, pad = 36, iw = w - pad * 2 - 8, ix = x + pad + 8, cy = y + pad, hh;
    function pass(d) {
      var yy = cy;
      if (d) { // belgi + nom
        c.fillStyle = DCOL[k]; xRR(c, ix, yy, 56, 56, 16); c.fill();
        xFont(c, '700', 32); c.fillStyle = k === 'I' ? '#4B3500' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(k, ix + 28, yy + 28 + 11); c.textAlign = 'left';
        xFont(c, '700', 42); c.fillStyle = DTXT[k]; c.fillText(t.name, ix + 76, yy + 28 + 15);
      }
      yy += 56 + 22;
      yy += xPara(c, d, t.desc, ix, yy, iw, '500', 31, 43, XINK) + 12;
      [[t.lStrengths, t.strengths], [t.lEnv, t.env], [t.lGrow, t.grow]].forEach(function (b) {
        yy += 14;
        yy += xPara(c, d, b[0], ix, yy, iw, '700', 24, 32, DTXT[k]) + 2;
        yy += xPara(c, d, b[1], ix, yy, iw, '400', 29, 40, '#2B2D48') + 8;
      });
      return yy - y + pad - 8;
    }
    hh = pass(false);
    if (draw) {
      c.save(); xRR(c, x, y, w, hh, 30); c.clip();
      c.fillStyle = DBG[k]; c.fillRect(x, y, w, hh); c.fillStyle = DCOL[k]; c.fillRect(x, y, 10, hh); c.restore();
      pass(true);
    }
    return hh;
  }
  function xPaint(c, m, logo, draw, H) {
    var W = 1080, M = 36, cardW = W - M * 2, x0 = M + 64, iw = cardW - 128, y;
    if (draw) {
      c.fillStyle = '#EEEFF8'; c.fillRect(0, 0, W, H);
      c.save(); c.shadowColor = 'rgba(20,21,42,.14)'; c.shadowBlur = 40; c.shadowOffsetY = 14; c.fillStyle = '#fff'; xRR(c, M, M, cardW, H - M * 2, 40); c.fill(); c.restore();
      c.save(); xRR(c, M, M, cardW, H - M * 2, 40); c.clip();
      var g = c.createLinearGradient(M, 0, M + cardW, 0);
      g.addColorStop(0, DCOL.D); g.addColorStop(0.36, DCOL.I); g.addColorStop(0.68, DCOL.S); g.addColorStop(1, DCOL.C);
      c.fillStyle = g; c.fillRect(M, M, cardW, 12); c.restore();
    }
    y = M + 12 + 52;
    if (draw) { // logotip + sana
      if (logo) c.drawImage(logo, x0, y, 36 * 498 / 77, 36);
      else { xFont(c, '700', 34); c.fillStyle = XINK; c.textAlign = 'left'; c.fillText('NOMZOD', x0, y + 30); }
      xFont(c, '500', 28); c.fillStyle = XFAINT; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillText(m.date, x0 + iw, y + 29); c.textAlign = 'left';
    }
    y += 36 + 56;
    y += xPara(c, draw, m.title, x0, y, iw, '700', 28, 36, '#D13445') + 8;
    y += xPara(c, draw, m.name, x0, y, iw, '700', 68, 78, XINK) + 40;
    // to'rtta chiziq
    m.bars.forEach(function (b) {
      if (draw) {
        c.fillStyle = DBG[b.k]; xRR(c, x0, y, 64, 64, 18); c.fill();
        xFont(c, '700', 34); c.fillStyle = DTXT[b.k]; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(b.k, x0 + 32, y + 32 + 12); c.textAlign = 'left';
        xFont(c, b.top ? '700' : '500', 32); c.fillStyle = XINK; c.fillText(b.label, x0 + 88, y + 24);
        xFont(c, '700', 36); c.fillStyle = b.top ? DTXT[b.k] : XINK; c.textAlign = 'right'; c.fillText(b.pct + '%', x0 + iw, y + 26); c.textAlign = 'left';
        var bx = x0 + 88, bw = iw - 88;
        c.fillStyle = '#ECEDF5'; xRR(c, bx, y + 40, bw, 20, 10); c.fill();
        if (b.pct > 0) { c.fillStyle = DCOL[b.k]; xRR(c, bx, y + 40, Math.max(20, bw * b.pct / 100), 20, 10); c.fill(); }
      }
      y += 64 + 26;
    });
    y += 22;
    y += xPara(c, draw, m.lead, x0, y, iw, '700', 26, 34, XFAINT) + 18;
    m.types.forEach(function (t, i) {
      t.lStrengths = m.lStrengths; t.lEnv = m.lEnv; t.lGrow = m.lGrow;
      y += xTypeCard(c, draw, t, x0 - 24, y, iw + 48) + (i < m.types.length - 1 ? 24 : 0);
    });
    y += 44;
    if (draw) { c.fillStyle = XLINE; c.fillRect(x0, y, iw, 2); }
    y += 2 + 34;
    y += xPara(c, draw, m.footer, x0, y, iw, '700', 30, 38, XINK) + 8;
    y += xPara(c, draw, m.note, x0, y, iw, '400', 23, 33, XFAINT);
    y += 52;
    return y + M;
  }
  function xCanvas(r, lang) {
    var m = xModel(r, lang); if (!m) return Promise.reject(new Error(u('Matnlar yuklanmadi')));
    return Promise.all([xFonts(), xLogoImg()]).then(function (a) {
      var logo = a[1], sc = 2, W = 1080;
      var probe = doc.createElement('canvas').getContext('2d');
      var H = Math.ceil(xPaint(probe, m, logo, false, 0));
      var cv = doc.createElement('canvas'); cv.width = W * sc; cv.height = H * sc;
      var c = cv.getContext('2d'); c.scale(sc, sc);
      xPaint(c, m, logo, true, H);
      return cv;
    });
  }
  function xBlob(cv) {
    return new Promise(function (res, rej) {
      if (cv.toBlob) cv.toBlob(function (b) { b ? res(b) : rej(new Error('png')); }, 'image/png');
      else { try { var p = cv.toDataURL('image/png').split(',')[1], bin = atob(p), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); res(new Blob([a], { type: 'image/png' })); } catch (e) { rej(e); } }
    });
  }
  function xMobile() { var ua = navigator.userAgent || ''; return /iPhone|iPad|iPod|Android/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); }
  function xSave(blob, name) {
    var file = null;
    try { file = new File([blob], name, { type: 'image/png' }); } catch (e) {}
    if (file && xMobile() && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
      return navigator.share({ files: [file], title: name }).catch(function (e) { if (e && e.name === 'AbortError') return; return xDownload(blob, name); });
    }
    return xDownload(blob, name);
  }
  function xDownload(blob, name) {
    var url = URL.createObjectURL(blob), a = h('a', { href: url, download: name, rel: 'noopener' });
    a.style.display = 'none'; doc.body.appendChild(a);
    if ('download' in a) a.click(); else window.open(url, '_blank');
    setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); URL.revokeObjectURL(url); }, 60000);
  }
  function xPng(r, lang) {
    return xCanvas(r, lang).then(xBlob).then(function (b) { return xSave(b, xFile(r, 'png')); });
  }
  /* PDF: yashirin iframe ichida A4 chop etish ko'rinishi */
  function xEsc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  function xHtml(m, logoSvg, fontBase) {
    var o = [];
    o.push('<!DOCTYPE html><html lang="' + m.lang + '"><head><meta charset="utf-8"><title>' + xEsc(xFile({ fullname: m.name }, 'pdf').replace(/\.pdf$/, '')) + '</title><style>');
    [['400', 'Regular'], ['500', 'Medium'], ['700', 'Bold']].forEach(function (f) { o.push('@font-face{font-family:"Aeonik";src:url(' + fontBase + 'AeonikPro-' + f[1] + '.woff2) format("woff2");font-weight:' + f[0] + ';font-style:normal}'); });
    o.push('@page{size:A4;margin:10mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;padding:0;background:#fff}',
      'body{font-family:' + XF + ';color:' + XINK + ';font-size:13px;line-height:1.45}',
      '#c{width:718px;margin:0 auto;border:1px solid ' + XLINE + ';border-radius:22px;overflow:hidden;background:#fff;page-break-inside:avoid;break-inside:avoid}',
      '.st{height:8px;background:linear-gradient(90deg,#E5484D,#F5B400 36%,#30A46C 68%,#3E63DD)}.in{padding:34px 40px 28px}',
      '.hd{display:flex;justify-content:space-between;align-items:center}.hd svg{height:24px;width:auto;display:block}.hd span{color:' + XFAINT + ';font-weight:500;font-size:14px}',
      '.tt{margin:30px 0 4px;color:#D13445;font-weight:700;font-size:15px}.nm{margin:0 0 24px;font-size:36px;line-height:1.12;font-weight:700;letter-spacing:-.01em;word-break:break-word}',
      '.bar{display:flex;align-items:center;gap:14px;margin-bottom:14px}.bk{flex:none;width:38px;height:38px;border-radius:11px;display:grid;place-items:center;font-weight:700;font-size:19px}',
      '.bm{flex:1;min-width:0}.bl{display:flex;justify-content:space-between;align-items:baseline;font-size:17px;font-weight:500;margin-bottom:5px}.bl b{font-size:19px}.bar.top .bl{font-weight:700}',
      '.tr{height:11px;border-radius:6px;background:#ECEDF5;overflow:hidden}.tr i{display:block;height:100%;border-radius:6px}',
      '.ld{margin:22px 0 10px;color:' + XFAINT + ';font-weight:700;font-size:14px}',
      '.tc{position:relative;border-radius:18px;padding:20px 22px 14px 28px;margin-bottom:12px;overflow:hidden;page-break-inside:avoid;break-inside:avoid}.tc::before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;background:var(--c)}',
      '.th{display:flex;align-items:center;gap:12px;margin-bottom:10px}.th i{flex:none;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;font-style:normal;font-weight:700;font-size:18px}.th b{font-size:23px;line-height:1.1}',
      '.td{margin:0 0 4px;font-size:16px;font-weight:500}.tc h5{margin:10px 0 2px;font-size:12.5px;font-weight:700}.tc p{margin:0;font-size:14px;color:#2B2D48}.tc .td{color:' + XINK + '}',
      '.ft{margin-top:20px;padding-top:16px;border-top:1px solid ' + XLINE + '}.ft b{display:block;font-size:16px;margin-bottom:3px}.ft p{margin:0;font-size:11.5px;color:' + XFAINT + ';line-height:1.45}');
    o.push('</style></head><body><div id="c"><div class="st"></div><div class="in"><div class="hd">' + (logoSvg || '<b>NOMZOD</b>') + '<span>' + xEsc(m.date) + '</span></div>');
    o.push('<div class="tt">' + xEsc(m.title) + '</div><h1 class="nm">' + xEsc(m.name) + '</h1>');
    m.bars.forEach(function (b) {
      o.push('<div class="bar' + (b.top ? ' top' : '') + '"><div class="bk" style="background:' + DBG[b.k] + ';color:' + DTXT[b.k] + '">' + b.k + '</div><div class="bm"><div class="bl"><span>' + xEsc(b.label) + '</span><b style="color:' + (b.top ? DTXT[b.k] : XINK) + '">' + b.pct + '%</b></div><div class="tr"><i style="width:' + b.pct + '%;background:' + DCOL[b.k] + '"></i></div></div></div>');
    });
    o.push('<div class="ld">' + xEsc(m.lead) + '</div>');
    m.types.forEach(function (t) {
      o.push('<div class="tc" style="--c:' + DCOL[t.k] + ';background:' + DBG[t.k] + '"><div class="th"><i style="background:' + DCOL[t.k] + ';color:' + (t.k === 'I' ? '#4B3500' : '#fff') + '">' + t.k + '</i><b style="color:' + DTXT[t.k] + '">' + xEsc(t.name) + '</b></div><p class="td">' + xEsc(t.desc) + '</p>');
      [[m.lStrengths, t.strengths], [m.lEnv, t.env], [m.lGrow, t.grow]].forEach(function (b) { o.push('<h5 style="color:' + DTXT[t.k] + '">' + xEsc(b[0]) + '</h5><p>' + xEsc(b[1]) + '</p>'); });
      o.push('</div>');
    });
    o.push('<div class="ft"><b>' + xEsc(m.footer) + '</b><p>' + xEsc(m.note) + '</p></div></div></div>',
      '<script>(function(){var c=document.getElementById("c"),mx=1030;function fit(){c.style.zoom="";var ch=c.offsetHeight;if(ch>mx)c.style.zoom=String(mx/ch)}fit();window.addEventListener("beforeprint",fit)})();<\/script></body></html>');
    return o.join('');
  }
  function xPdf(r, lang) {
    var m = xModel(r, lang); if (!m) return Promise.reject(new Error(u('Matnlar yuklanmadi')));
    return Promise.all([xFonts(), xLogoSvg()]).then(function (a) {
      var svg = a[1] ? a[1].replace(/ width="996" height="154"/, '') : '';
      var fontBase = new URL('../assets/fonts/', location.href).href;
      return new Promise(function (res, rej) {
        var old = doc.querySelector('iframe.xprint'); if (old && old.parentNode) old.parentNode.removeChild(old);
        var fr = h('iframe', { class: 'xprint', title: 'Natija', 'aria-hidden': 'true', tabindex: '-1' });
        fr.style.cssText = 'position:fixed;right:0;bottom:0;width:794px;height:1123px;border:0;opacity:0;pointer-events:none;z-index:-1';
        var done = false;
        function cleanup() { if (fr.parentNode) fr.parentNode.removeChild(fr); }
        fr.addEventListener('load', function () {
          if (done) return; done = true;
          var w = fr.contentWindow, d = fr.contentDocument;
          var go = function () {
            try {
              w.addEventListener('afterprint', function () { setTimeout(cleanup, 500); });
              w.focus(); w.print(); setTimeout(cleanup, 120000); res();
            } catch (e) { cleanup(); rej(e); }
          };
          var ready = d && d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve();
          Promise.race([ready, new Promise(function (x) { setTimeout(x, 2500); })]).then(function () { setTimeout(go, 150); });
        });
        fr.srcdoc = xHtml(m, svg, fontBase);
        doc.body.appendChild(fr);
      });
    });
  }
  function xPanel(r) {
    var d = S.dd, lang = d.xlang || (r.lang === 'ru' ? 'ru' : 'uz');
    var segB = {};
    var seg = h('div', { class: 'xseg', role: 'group', 'aria-label': u('Karta tili') });
    [['uz', u("O'zbekça")], ['ru', 'Русский']].forEach(function (o) {
      var b = h('button', { class: 'xseg__b', type: 'button', 'aria-pressed': String(o[0] === lang), text: o[1] });
      b.addEventListener('click', function () { d.xlang = o[0]; Object.keys(segB).forEach(function (k) { segB[k].setAttribute('aria-pressed', String(k === o[0])); }); });
      segB[o[0]] = b; seg.appendChild(b);
    });
    function act(label, ic, fn) {
      var b = h('button', { class: 'btn btn--line xact', type: 'button' }, [icon(ic), h('span', { text: label })]);
      b.addEventListener('click', function () {
        if (b.disabled) return; b.disabled = true; b.classList.add('is-busy');
        var cur = d.xlang || lang;
        fn(r, cur).then(null, function (e) { toast(u('Tayyorlab bölmadi') + ': ' + (e && e.message ? e.message : ''), true); })
          .then(function () { b.disabled = false; b.classList.remove('is-busy'); });
      });
      return b;
    }
    return h('div', { class: 'xpanel', id: 'dd-xp', role: 'group', 'aria-label': u('Natijani yuklab olish'), hidden: !d.xopen }, [
      h('div', { class: 'xpanel__r' }, [h('span', { class: 'xpanel__l', text: u('Karta tili') }), seg]),
      h('div', { class: 'xpanel__r xpanel__r--b' }, [act(u('Rasm (PNG)'), 'image', xPng), act('PDF', 'file', xPdf)]),
      h('p', { class: 'xpanel__h', text: u("Karta nomzodga yuborish uchun tayyorlanadi: telefon, izoh va xom ballar kiritilmaydi.") })
    ]);
  }
  function buildDisc(keepScroll) {
    var d = S.dd; if (!d) return;
    var r = d.data, dw = d.el, body0 = dw.querySelector('.dw__body'), prev = body0 ? body0.scrollTop : 0;
    var activeId = doc.activeElement && doc.activeElement.id;
    dw.textContent = '';
    var close = h('button', { class: 'btn btn--line btn--icon dw__close', type: 'button', 'aria-label': 'Yopiş' }, [icon('x')]);
    close.addEventListener('click', function () { closeDisc(); });
    var meta = h('div', { class: 'dw__meta' }, [dbadges(r.primary, true), h('span', { title: fmtDate(r.created_at), text: fmtDate(r.created_at) + ' · ' + rel(r.created_at) })]);
    if (r.archived) meta.appendChild(h('span', { class: 'chip chip--warn', text: u('Arxivda') }));
    var acts = h('div', { class: 'dw__act' });
    var tg = tgUser(r.telegram), tel = telHref(r.phone);
    if (tg) acts.appendChild(h('a', { class: 'btn btn--line btn--sm', href: 'https://t.me/' + tg, target: '_blank', rel: 'noopener noreferrer' }, [icon('send'), 'Telegram']));
    if (tel) acts.appendChild(h('a', { class: 'btn btn--line btn--sm', href: tel }, [icon('phone'), u('Qönğiroq')]));
    var ab = h('button', { class: 'btn btn--line btn--sm', type: 'button' }, [icon('archive'), r.archived ? u('Arxivdan çiqariş') : u('Arxivga olış')]);
    ab.addEventListener('click', function () {
      var to = r.archived ? 0 : 1;
      patchDisc(r.id, { archived: to }, to ? 'Arxivga olindi' : u('Arxivdan çiqarildi')).then(function () {
        if (to && !S.disc.archived) { closeDisc(true); }
        else buildDisc(true);
        discRefresh();
      }, function () {});
    });
    var del = h('button', { class: 'btn btn--danger btn--sm', type: 'button' }, [icon('trash'), u('Öçiriş')]);
    del.addEventListener('click', function () {
      confirmBox(u("Natijani öçirişni xohlaysizmi?"), (r.fullname || '') + u(" natijasi butunlay öçiriladi. Buni ortga qaytarib bölmaydi."), u('Öçiriş')).then(function (ok) {
        if (!ok) return;
        call('DELETE', '/api/disc/' + r.id).then(function () {
          S.disc.items = S.disc.items.filter(function (x) { return x.id !== r.id; });
          closeDisc(true); renderDisc(); toast(u('Öçirildi')); discRefresh();
        }, function (e) { if (!e.handled) toast(e.message, true); });
      });
    });
    var xb = h('button', { class: 'btn btn--line btn--sm', type: 'button', 'aria-expanded': String(!!d.xopen), 'aria-controls': 'dd-xp' }, [icon('download'), u('Natijani yuklab olish')]);
    var xp = xPanel(r);
    xb.addEventListener('click', function () { d.xopen = !d.xopen; xp.hidden = !d.xopen; xb.setAttribute('aria-expanded', String(!!d.xopen)); });
    acts.appendChild(xb); acts.appendChild(ab); acts.appendChild(del); acts.appendChild(xp);
    dw.appendChild(h('div', { class: 'dw__head' }, [h('div', { class: 'dw__row' }, [h('h2', { class: 'dw__name', id: 'dd-name', text: r.fullname || '—' }), close]), meta, acts]));

    var note = h('textarea', { class: 'inp dnote', id: 'dd-note', rows: '3', maxlength: '5000', placeholder: u("Izoh (masalan: suhbatdan keyingi xulosa)"), 'aria-label': 'Izoh' });
    note.value = r.note || '';
    var saved = r.note || '';
    note.addEventListener('blur', function () {
      var v = note.value.trim();
      if (v === saved) return;
      patchDisc(r.id, { note: v }, 'Saqlandi').then(function () { saved = v; }, function () {});
    });
    var ct = h('dl', { class: 'dcontact' });
    function row(k, v) { if (!v) return; ct.appendChild(h('dt', { text: k })); ct.appendChild(typeof v === 'string' ? h('dd', { text: v }) : h('dd', {}, [v])); }
    row('Telefon', tel ? h('a', { href: tel, text: r.phone }) : r.phone);
    row('Telegram', tg ? h('a', { href: 'https://t.me/' + tg, target: '_blank', rel: 'noopener noreferrer', text: r.telegram }) : r.telegram);
    row('Test tili', r.lang === 'ru' ? 'Русский' : u("O'zbekça"));
    row(u('Sarflangan vaqt'), fmtDur(r.total_ms));
    function editInp(key, id, label, ph) {
      var inp = h('input', { class: 'inp', id: id, type: 'text', maxlength: '120', placeholder: ph, autocomplete: 'off', value: r[key] || '' });
      var was = r[key] || '';
      function save() {
        var v = inp.value.trim(); if (v === was) return;
        var b = {}; b[key] = v;
        patchDisc(r.id, b, 'Saqlandi').then(function () { was = v; paintDList(); }, function () {});
      }
      inp.addEventListener('blur', save);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
      return h('label', { class: 'field dedit' }, [h('span', { text: label }), inp]);
    }
    var cedit = h('div', { class: 'dedits' }, [
      editInp('company', 'dd-company', 'Kompaniya', u("Kompaniyani biriktiring")),
      editInp('position', 'dd-position', 'Lavozim', u("Masalan: HR menejer"))
    ]);
    var tinfos = h('div', { class: 'tinfos' }, letters(r.primary).map(typeInfo));
    var body = h('div', { class: 'dw__body' }, [
      secEl(u('Natija'), [bigBars(r), r.primary && letters(r.primary).length > 1 ? h('p', { class: 'dtie', text: u("Bir nechta tipda ball teng — barcha tavsiflarni ko'rib chiqing.") }) : null]),
      secEl(u('Asosiy tip'), [tinfos]),
      secEl(u('Kompaniya va lavozim'), [cedit, h('p', { class: 'dedits__hint', text: u("Nomzod kiritmagan bölsa, özingiz yozib qöying — maydondan çiqqanda saqlanadi.") })]),
      secEl(u("Aloqa ma'lumotlari"), [ct]),
      secEl('Izoh', [note]),
      secEl(u('Javoblar'), [d.full ? answersList(r) : h('div', { class: 'dans' }, [h('p', { class: 'dq-load', text: 'Yuklanmoqda…' })])])
    ]);
    dw.appendChild(body);
    if (keepScroll) body.scrollTop = prev;
    if (activeId) { var fx = dw.querySelector('#' + activeId); if (fx && fx.focus) fx.focus({ preventScroll: true }); }
  }

  /* ---------- umumiy klaviatura ---------- */
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openM) { e.preventDefault(); closeMenu(true); return; }
    if (e.key === 'Escape' && S.dd && !doc.querySelector('.modal')) { e.preventDefault(); closeDisc(); return; }
    if (e.key === 'Escape' && S.drawer && !doc.querySelector('.modal') && !drag) { e.preventDefault(); closeDrawer(); return; }
    // J / K — keyingi / oldingi nomzod
    if (S.drawer && (e.code === 'KeyJ' || e.code === 'KeyK') && !e.ctrlKey && !e.metaKey && !e.altKey && !openM && !doc.querySelector('.modal') &&
      !(e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'))) { e.preventDefault(); stepLead(e.code === 'KeyJ' ? 1 : -1); }
  });
  window.addEventListener('beforeunload', function () { var d = S.drawer; if (d && d.scr) scrBeacon(d.scr); });
  window.addEventListener('pagehide', function () { var d = S.drawer; if (d && d.scr) scrBeacon(d.scr); });
  window.addEventListener('online', function () { var d = S.drawer; if (d && d.scr && d.scr.dirty && !d.scr.saving) scrSave(d.scr); });
  doc.addEventListener('visibilitychange', function () { var d = S.drawer; if (doc.visibilityState === 'hidden' && d && d.scr) scrFlush(d.scr); });
  var mqh = function () { if (el.board) renderBoard(); };
  if (mq.addEventListener) mq.addEventListener('change', mqh); else if (mq.addListener) mq.addListener(mqh);

  /* ---------- boshlash ---------- */
  if (!API) showSetup();
  else if (token) showApp();
  else showLogin('');
})();
