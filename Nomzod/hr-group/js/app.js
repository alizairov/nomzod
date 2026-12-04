/* HR Group — ilova yadrosi: ma'lumotlar keshi, kompaniya filtri, kirish, maket va marshrutlash. */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h;
  var ALL = ['admin', 'hr', 'rekruter'], HRADM = ['admin', 'hr'], ADM = ['admin'];

  /* ---------- Holat ---------- */
  HRG.state = { company: HRG.store.get('company') || 'all', boot: null, view: null };
  HRG.user = function () { return HRG.session.user; };
  HRG.role = function () { return HRG.session.user ? HRG.session.user.rol : ''; };
  HRG.can = function (roles) { return roles.indexOf(HRG.role()) >= 0; };
  HRG.userName = function (login) {
    var u = ((HRG.state.boot && HRG.state.boot.users) || []).filter(function (x) { return x.login === login; })[0];
    return u ? u.ism : (login || '—');
  };
  HRG.stageLabel = function (k) { var s = ((HRG.state.boot && HRG.state.boot.stages) || []).filter(function (x) { return x.key === k; })[0]; return s ? s.label : k; };
  HRG.coOk = function (keys) { // keys: massiv yoki bitta kalit; bo'sh = barcha kompaniya uchun
    var c = HRG.state.company; if (c === 'all') return true;
    if (!keys || (Array.isArray(keys) && !keys.length) || keys === '') return true;
    return Array.isArray(keys) ? keys.indexOf(c) >= 0 : keys === c;
  };
  HRG.coName = function () { return HRG.state.company === 'all' ? 'Hammasi' : HRG.CO[HRG.state.company].full; };
  HRG.setCompany = function (c) {
    HRG.state.company = c; HRG.store.set('company', c); applyBrand(); syncSwitcher(); HRG.go();
  };
  function applyBrand() { var c = HRG.state.company; if (c === 'all') document.body.removeAttribute('data-brand'); else document.body.setAttribute('data-brand', c); }

  /* ---------- Ma'lumotlar ombori: js/store.js (HRG.data, HRG.sync, HRG.mutate) ---------- */

  /* ---------- Ikonlar ---------- */
  var ICONS = {
    home: 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', kanban: 'M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z',
    brief: 'M3 8h18v12H3zM9 8V5h6v3', check: 'M4 12l5 5L20 6', users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 0 1 0 7M22 21c0-3-2-5-4-5.6',
    chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2', trend: 'M3 3v18h18M7 14l4-4 3 3 5-6', gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    menu: 'M3 6h18M3 12h18M3 18h18', out: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9', plus: 'M12 5v14M5 12h14', down: 'M12 3v12M7 10l5 5 5-5M4 21h16',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3', flag: 'M5 21V3M5 4h12l-2.5 4L17 12H5',
    clipcheck: 'M9 4h6v3H9zM8 5.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6.5a1 1 0 0 0-1-1h-2M9 14l2 2 4-4'
  };
  HRG.icon = function (n, size) {
    return HRG.svg('svg', { viewBox: '0 0 24 24', width: size || 18, height: size || 18, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'ico' }, HRG.svg('path', { d: ICONS[n] || ICONS.home }));
  };

  /* ---------- Marshrutlar ---------- */
  var ROUTES = [
    { id: 'bosh', label: 'Bosh sahifa', icon: 'home', roles: ALL },
    { group: 'Rekruting' },
    { id: 'kanban', label: 'Kanban', icon: 'kanban', roles: ALL },
    { id: 'vakansiyalar', label: 'Vakansiyalar', icon: 'brief', roles: ALL },
    { group: 'HR ish muhiti' },
    { id: 'vazifalar', label: 'Vazifalar', icon: 'check', roles: ALL },
    { id: 'xodimlar', label: 'Xodimlar', icon: 'users', roles: HRADM },
    { id: 'onboarding', label: 'Onboarding', icon: 'flag', roles: HRADM },
    { id: 'shartnoma', label: 'Shartnoma ishlari', icon: 'clipcheck', roles: HRADM },
    { group: 'Dashboard' },
    { id: 'stat-xodim', label: 'Xodimlar statistikasi', icon: 'chart', roles: HRADM },
    { id: 'stat-rekrut', label: 'Rekruting statistikasi', icon: 'trend', roles: ALL },
    { group: 'Tizim', roles: ADM },
    { id: 'sozlamalar', label: 'Sozlamalar', icon: 'gear', roles: ADM }
  ];
  HRG.views = {};
  var renderTok = 0;
  HRG.beginRender = function () { return ++renderTok; };
  HRG.stale = function (t) { return t !== renderTok; };
  HRG.route = function () { return (location.hash || '').replace(/^#\/?/, '').split('?')[0] || 'bosh'; };
  HRG.nav = function (id) { location.hash = '#/' + id; };

  HRG.go = function () {
    var root = document.getElementById('view'); if (!root || !HRG.session.user) return;
    var id = HRG.route(), def = ROUTES.filter(function (r) { return r.id === id; })[0];
    if (!def || !HRG.can(def.roles) || !HRG.views[id]) { if (id !== 'bosh') { if (def) HRG.toast('Bu bo\'limga ruxsatingiz yo\'q.', 'err'); HRG.nav('bosh'); return; } }
    HRG.closeDrawer();
    var tok = HRG.beginRender(); HRG.state.view = id;
    document.title = (def ? def.label + ' — ' : '') + 'HR Group';
    HRG.$$('.nav-i').forEach(function (a) { var on = a.getAttribute('data-id') === id; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.getElementById('side').classList.remove('open'); document.body.classList.remove('nav-open');
    HRG.clear(root); root.className = 'view v-' + id;
    try { HRG.views[id].render(root, tok); } catch (e) { console.error(e); root.appendChild(errBox(e)); }
  };
  function errBox(e) { return h('div', { class: 'card err-box' }, h('p', { text: e && e.message ? e.message : 'Xatolik yuz berdi.' }), HRG.btn('Qayta urinish', '', function () { HRG.data.invalidate(); HRG.go(); })); }
  HRG.errBox = errBox;
  HRG.pageHead = function (title, sub, actions) {
    return h('div', { class: 'page-head' }, h('div', null, h('h1', { text: title }), sub ? h('p', { class: 'muted', text: sub }) : null), actions ? h('div', { class: 'page-actions' }, actions) : null);
  };

  /* ---------- Kirish ekrani ---------- */
  var DEMO_USERS = [['ali', 'Administrator (Ali Zairov)'], ['hr', 'HR mutaxassisi (Malika Karimova)'], ['rekruter', 'Rekruter (Nigora Saidova)']];
  function logoBand() {
    return h('div', { class: 'logos' }, h('img', { src: 'logos/savod.svg', alt: "Savod O'quv Markazi", height: 34 }), h('span', { class: 'vdiv', 'aria-hidden': 'true' }), h('img', { src: 'logos/avtoakbar.svg', alt: 'Avto Akbar', height: 34 }));
  }
  function showLogin(msg) {
    var app = document.getElementById('app'); HRG.clear(app); document.body.classList.remove('in-app'); document.body.removeAttribute('data-brand');
    var notConnected = !HRG.demo && !HRG.endpoint;
    var err = h('div', { class: 'form-err', role: 'alert', text: msg || '' });
    var login = h('input', { id: 'lg-login', type: 'text', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', required: true, value: HRG.store.get('last_login') || '' });
    var pass = h('input', { id: 'lg-pass', type: 'password', autocomplete: 'current-password', required: true });
    var eye = h('button', { type: 'button', class: 'eye', 'aria-label': "Parolni ko'rsatish", onclick: function () { var s = pass.type === 'password'; pass.type = s ? 'text' : 'password'; eye.textContent = s ? 'Yashirish' : "Ko'rsatish"; eye.setAttribute('aria-label', s ? 'Parolni yashirish' : "Parolni ko'rsatish"); } }, "Ko'rsatish");
    var roleSel = null;
    if (HRG.demo) { roleSel = HRG.select(DEMO_USERS.map(function (u) { return { value: u[0], label: u[1] }; }), 'ali', { id: 'lg-role' }); }
    var btn = h('button', { type: 'submit', class: 'btn primary lg', text: 'Kirish' });
    if (notConnected) { login.disabled = pass.disabled = btn.disabled = true; }
    var form = h('form', { class: 'login-card', novalidate: true, onsubmit: function (e) {
      e.preventDefault(); err.textContent = '';
      var l = roleSel ? roleSel.value : login.value.trim(), p = roleSel ? 'demo' : pass.value;
      if (!l || !p) { err.textContent = 'Login va parolni kiriting.'; return; }
      btn.disabled = true; btn.textContent = 'Kirilmoqda…';
      HRG.api('login', { login: l, parol: p, sync: true }).then(function (r) {
        HRG.store.set('last_login', roleSel ? '' : l); HRG.data.reset(); HRG.setSession(r.token, r.user); start(r);
      }, function (ex) { err.textContent = ex.message || 'Xatolik'; btn.disabled = false; btn.textContent = 'Kirish'; if (pass) { pass.value = ''; pass.focus(); } });
    } },
      h('h2', { text: 'Tizimga kirish' }),
      notConnected ? h('div', { class: 'notice warn', role: 'status' }, h('b', { text: 'Tizim hali ulanmagan. ' }), 'config.js faylida endpoint ko\'rsatilmagan. Ulash tartibi README.md da. ', h('a', { href: '?demo=1', text: 'Demo rejimini ko\'rish' })) : null,
      HRG.demo ? h('div', { class: 'notice', role: 'status' }, h('b', { text: 'Demo rejimi. ' }), "Ma'lumotlar xayoliy, hech narsa saqlanmaydi. Rolni tanlang, parol shart emas.") : null,
      roleSel ? HRG.field('Rol', roleSel) : HRG.field('Login', login),
      roleSel ? null : h('div', { class: 'field' }, h('label', { for: 'lg-pass', text: 'Parol' }), h('div', { class: 'pw' }, pass, eye)),
      err, btn);
    app.appendChild(h('div', { class: 'login-page' },
      h('div', { class: 'login-band' }, logoBand(), h('h1', { text: 'HR Group' }), h('p', { text: 'Savod · Avto Akbar HR platformasi' })), form,
      h('p', { class: 'login-foot muted', text: '© Savod · Avto Akbar HR bo\'limi' })));
    setTimeout(function () { (roleSel || login).focus(); }, 40);
  }

  /* ---------- Maket ---------- */
  var switcherEls = [];
  function syncSwitcher() {
    switcherEls.forEach(function (b) { var on = b.getAttribute('data-c') === HRG.state.company; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  function buildShell() {
    var app = document.getElementById('app'); HRG.clear(app); document.body.classList.add('in-app'); switcherEls = [];
    var u = HRG.user();
    var nav = h('nav', { class: 'nav', 'aria-label': 'Asosiy menyu' });
    ROUTES.forEach(function (r) {
      if (r.group) { if (!r.roles || HRG.can(r.roles)) nav.appendChild(h('div', { class: 'nav-g', text: r.group })); return; }
      if (!HRG.can(r.roles)) return;
      nav.appendChild(h('a', { class: 'nav-i', href: '#/' + r.id, 'data-id': r.id }, HRG.icon(r.icon), h('span', { text: r.label })));
    });
    var side = h('aside', { class: 'side', id: 'side' },
      h('div', { class: 'side-brand' }, h('div', { class: 'logos sm' }, h('img', { src: 'logos/savod.svg', alt: "Savod O'quv Markazi", height: 26 }), h('span', { class: 'vdiv' }), h('img', { src: 'logos/avtoakbar.svg', alt: 'Avto Akbar', height: 26 })),
        h('div', { class: 'side-t' }, 'HR Group'), h('div', { class: 'side-s', text: 'Savod · Avto Akbar HR platformasi' })), nav,
      h('div', { class: 'side-foot muted', text: HRG.demo ? 'Demo rejimi' : 'v1.0' }));
    var sw = h('div', { class: 'switch', role: 'group', 'aria-label': 'Kompaniya filtri' });
    [['all', 'Hammasi'], ['savod', 'Savod'], ['avto', 'Avto Akbar']].forEach(function (c) {
      var b = h('button', { type: 'button', 'data-c': c[0], class: 'sw-' + c[0], onclick: function () { HRG.setCompany(c[0]); } }, c[0] !== 'all' ? h('i', { style: { background: HRG.CO[c[0]].color } }) : null, c[1]);
      switcherEls.push(b); sw.appendChild(b);
    });
    var top = h('header', { class: 'top' },
      h('button', { class: 'icon-btn menu-btn', type: 'button', 'aria-label': 'Menyuni ochish', onclick: function () { side.classList.toggle('open'); document.body.classList.toggle('nav-open'); } }, HRG.icon('menu', 22)),
      sw, h('div', { class: 'grow' }),
      h('div', { class: 'sync', id: 'sync-ind', role: 'status', 'aria-live': 'polite' }, h('i', { class: 'spin', 'aria-hidden': 'true' }), h('span', { class: 'sync-t hide-sm' })),
      h('button', { class: 'btn ghost sm', id: 'sync-btn', type: 'button', title: "Ma'lumotlarni serverdan qayta yuklash", 'aria-label': 'Yangilash', onclick: function () { HRG.sync({ force: true, toast: true }).then(function () { HRG.toast('Yangilandi'); }, function () { }); } }, h('span', { 'aria-hidden': 'true', text: '↻' }), h('span', { class: 'hide-sm', text: ' Yangilash' })),
      h('div', { class: 'user' }, h('span', { class: 'avatar', text: HRG.initials(u.ism) }), h('div', { class: 'user-t' }, h('b', { text: u.ism }), h('span', { text: HRG.ROLES[u.rol] || u.rol }))),
      h('button', { class: 'btn ghost sm', type: 'button', onclick: logout }, HRG.icon('out', 16), h('span', { class: 'hide-sm', text: ' Chiqish' })));
    app.appendChild(h('div', { class: 'shell' }, side, h('div', { class: 'main' }, HRG.demo ? h('div', { class: 'demo-bar', text: "Demo rejimi — ma'lumotlar xayoliy va saqlanmaydi" }) : null, top, h('main', { id: 'view', tabindex: '-1' })),
      h('div', { class: 'nav-back', onclick: function () { side.classList.remove('open'); document.body.classList.remove('nav-open'); } })));
    syncSwitcher(); applyBrand(); HRG.syncUI();
  }
  HRG.rebuildShell = function () { buildShell(); HRG.go(); };
  function logout() {
    HRG.api('logout').catch(function () { });     // token so'rov yuborilishi bilanoq olingan; javobni kutmaymiz
    HRG.setSession('', null); HRG.data.reset(); HRG.closeDrawer(); showLogin();
  }
  HRG.onUnauth = function () {
    if (!HRG.session.user && !document.getElementById('view')) return;
    HRG.setSession('', null); HRG.data.reset(); HRG.closeDrawer(); showLogin('Sessiya tugagan. Qaytadan kiring.');
  };

  /* ---------- Ishga tushirish ---------- */
  function enter() {
    buildShell();
    if (!location.hash) location.hash = '#/bosh'; else HRG.go();
    HRG.startBackground();
  }
  // r — login javobi ({user, sync}); bo'lmasa mavjud token bilan sahifa ochilgan.
  function start(r) {
    var app = document.getElementById('app');
    if (r && r.sync) { HRG.data.apply(r.sync); enter(); return; }          // kirish javobida hamma narsa bor: qo'shimcha so'rov yo'q
    var snap = !r && HRG.snapshot.load();
    if (snap) {                                                             // oldingi suratdan darhol chizamiz, fonda yangilaymiz
      HRG.data.hydrate(snap); enter();
      HRG.sync().catch(function () { });
      return;
    }
    HRG.clear(app); app.appendChild(h('div', { class: 'boot' }, HRG.skeleton(3)));
    HRG.sync().then(enter, function (e) {
      HRG.setSession('', null);
      if (e.code === 'UNAUTH') showLogin(''); else showLogin(e.message);
    });
  }
  window.addEventListener('hashchange', function () { HRG.go(); });
  document.addEventListener('DOMContentLoaded', function () {
    document.body.classList.toggle('demo', HRG.demo);
    if (HRG.session.token && (HRG.demo || HRG.endpoint)) start(); else showLogin();
  });
})();
