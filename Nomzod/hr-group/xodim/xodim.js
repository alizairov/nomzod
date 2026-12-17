/* Onboarding 2.0 — xodim kabineti. Kirish: telefon + parol (sessiya tokeni obs_…) yoki eski havola (?t=TOKEN). ?t=demo — tarmoqsiz demo (../js/mock.js).
   Eski rejalar (kunlik reja yo'q) uchun eski sahifa: eski.js. Mobil birinchi; rang kompaniyaga qarab (body[data-brand]). */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h;
  var qs = new URLSearchParams(location.search), LINK = (qs.get('t') || '').trim();
  var DEMO = /^demo/i.test(LINK) || qs.get('demo') === '1';
  var ENDPOINT = String((window.HRG_CONFIG || {}).endpoint || '').trim();
  var app = document.getElementById('app');
  var LOGOS = { avto: '../logos/avtoakbar.svg', savod: '../logos/savod.svg' };
  var SKEY = 'hrg_xd_sess' + (DEMO ? '_demo' : '');
  var D = null, TOKEN = LINK, VIA_SESSION = false, busy = {}, FROM = null;   // FROM: kun sahifasidan ochilgan material/bo'lim { day, kun, sec } — Orqaga tugmasi shu kunga qaytaradi
  var SEC = { orientation: 'Kirish qismi', kompaniya: 'Kompaniya haqida', produkt: 'Produkt', skript: 'Sotuv skriptlari', texnik: 'Texnik materiallar' };
  var ICO = { orientation: 'M4 5h16v14H4zM8 9h8M8 13h5', kompaniya: 'M4 20V8l8-4 8 4v12M9 20v-6h6v6', produkt: 'M12 3l8 4v10l-8 4-8-4V7zM12 12l8-5M12 12v9M12 12L4 7', skript: 'M5 4h14v12H9l-4 4zM8 8h8M8 12h5',
    texnik: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', mundarija: 'M5 6h14M5 12h14M5 18h14', nazorat: 'M9 12l2 2 4-4M12 3l8 3v6c0 5-3.5 8-8 9-4.500-1-8-4-8-9V6z', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3', test: 'M8 3h8l3 3v15H5V3zM9 11h6M9 15h6' };

  /* ---------- Yordamchilar ---------- */
  function icon(name, size) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size || 26); s.setAttribute('height', size || 26); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', ICO[name] || ''); s.appendChild(p); return s;
  }
  function ApiError(msg, code) { var e = new Error(msg); e.code = code || 'ERR'; return e; }
  function api(action, payload) {
    var body = Object.assign({ action: action, token: TOKEN }, payload || {});
    if (DEMO) return HRG.mock.call(action, body, '');
    if (!ENDPOINT) return Promise.reject(ApiError('Tizim hali ulanmagan.', 'NO_ENDPOINT'));
    return fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' })
      .then(function (r) { return r.json(); }, function () { throw ApiError("Internetga ulanib bo'lmadi. Aloqani tekshirib, qayta urinib ko'ring.", 'NETWORK'); })
      .then(function (j) { if (j && j.ok) return j.data; throw ApiError((j && j.error) || "Noma'lum xato.", (j && j.code) || 'ERR'); },
        function (e) { if (e && e.code) throw e; throw ApiError("Serverdan noto'g'ri javob keldi.", 'BADRESP'); });
  }
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Demo yuklanmadi')); }; document.head.appendChild(s); }); }
  function loadDemo() {
    if (!DEMO || window.HRG.mock) return Promise.resolve();
    window.HRG_MOCK_LAT = 300;
    return ['filial', 'ob-seed', 'ob2-seed', 'loyiha-seed', 'org-seed', 'perms', 'mock'].reduce(function (p, n) { return p.then(function () { return loadScript('../js/' + n + '.js?v=27'); }); }, Promise.resolve());
  }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; }
  function errBox(title, text, retry, extra) {
    HRG.clear(app); document.body.removeAttribute('data-brand');
    app.appendChild(h('div', { class: 'xd-wrap' }, h('div', { class: 'xd-card xd-err', role: 'alert' }, h('h1', { text: title }), h('p', { text: text }), retry ? HRG.btn('Qayta urinish', 'primary', retry) : null, extra || null)));
  }
  function fatal(e) {
    var c = e && e.code;
    if (c === 'UNAUTH') { logoutLocal(); showLogin(); return; }
    if (c === 'BAD_LINK') errBox("Havola noto'g'ri yoki eskirgan", "Havolani to'liq nusxalaganingizni tekshiring yoki HR xodimidan yangi havola so'rang.");
    else if (c === 'REVOKED') errBox('Kirish faol emas', "Bu hisob o'chirilgan. Savollaringiz bo'lsa, HR xodimiga murojaat qiling.");
    else if (c === 'RATE_LIMIT') errBox("Juda ko'p so'rov", "Bir ozdan keyin qayta urinib ko'ring.", boot);
    else errBox("Yuklab bo'lmadi", (e && e.message) || 'Xatolik yuz berdi.', boot);
  }
  function soft(e) {   // amal xatosi: sahifani buzmasdan
    var c = e && e.code;
    if (c === 'UNAUTH' || c === 'BAD_LINK' || c === 'REVOKED') { fatal(e); return; }
    HRG.toast((e && e.message) || 'Xatolik yuz berdi.', 'err');
  }
  function youtubeId(u) { var m = /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/i.exec(u || ''); return m ? m[1] : ''; }
  function videoEl(url) {
    var u = HRG.safeUrl(url); if (!u) return null; var id = youtubeId(u);
    if (id) return h('div', { class: 'xd-video' }, h('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + id, title: 'Video', loading: 'lazy', referrerpolicy: 'no-referrer', allow: 'accelerometer; encrypted-media; picture-in-picture', allowfullscreen: 'true' }),
      h('a', { class: 'xd-vlink', href: u, target: '_blank', rel: 'noopener noreferrer', text: "YouTube'da ochish ↗" }));
    return h('a', { class: 'btn', href: u, target: '_blank', rel: 'noopener noreferrer', text: 'Videoni ochish ↗' });
  }
  function inline(t) {
    var out = [], parts = String(t).split(/\*\*(.+?)\*\*/g);
    parts.forEach(function (p, i) { if (!p) return; out.push(i % 2 ? h('b', { text: p }) : document.createTextNode(p)); });
    return out;
  }
  function md(text) {   // **qalin**, "- " ro'yxat, bo'sh qator — abzats (xavfsiz: faqat DOM tugunlari)
    var box = h('div', { class: 'xd-md' }), lines = String(text || '').replace(/\r/g, '').split('\n'), ul = null, p = null;
    function flushP() { p = null; }
    lines.forEach(function (ln) {
      var m = /^\s*[-•]\s+(.*)$/.exec(ln);
      if (m) { flushP(); if (!ul) { ul = h('ul'); box.appendChild(ul); } ul.appendChild(h('li', null, inline(m[1]))); return; }
      ul = null;
      if (!ln.trim()) { flushP(); return; }
      if (!p) { p = h('p'); box.appendChild(p); } else p.appendChild(h('br'));
      inline(ln).forEach(function (n) { p.appendChild(n); });
    });
    return box;
  }
  function kont(id) { return (D.kontent || []).filter(function (k) { return k.id === id; })[0]; }
  function kontBy(bolim) { return (D.kontent || []).filter(function (k) { return k.bolim === bolim; }); }
  function setHash(x) { if (location.hash !== '#' + x) location.hash = x; else route(); }
  function back(to, label) { return h('button', { type: 'button', class: 'xd-back', onclick: function () { setHash(to || '/'); } }, label || '‹ Orqaga'); }
  function fromDay() { var f = FROM, k = f && (D.kunlar || []).filter(function (x) { return x.id === f.day; })[0]; return k ? { id: k.id, kun: k.kun } : null; }
  function dayBackLabel(f) { return f.kun + '-kunga qaytish'; }
  function markFrom(k) { return function () { FROM = { day: k.id, kun: k.kun, sec: false }; }; }
  function once(key, fn) { if (busy[key]) return; busy[key] = true; var done = function () { delete busy[key]; }; var r = fn(); if (r && r.then) r.then(done, done); else done(); }
  function merge(st) { if (st) Object.keys(st).forEach(function (k) { D[k] = st[k]; }); }
  function writable() { return D.plan.yozish !== false; }
  function nazNomi(n) { return n.kun === 30 && (!n.nomi || /^30-kun nazorati$/i.test(n.nomi)) ? 'Yakuniy nazorat (25–26-kun)' : n.nomi; }   // ichki kalit kun 30 o'zgarmaydi, ko'rinadigan nom — yakuniy nazorat

  /* ---------- Kirish ---------- */
  function fmtPhone(v) {
    var d = String(v || '').replace(/\D/g, ''); if (d.indexOf('998') === 0) d = d.slice(3); d = d.slice(0, 9);
    var o = '+998'; if (d.length) o += ' ' + d.slice(0, 2); if (d.length > 2) o += ' ' + d.slice(2, 5); if (d.length > 5) o += ' ' + d.slice(5, 7); if (d.length > 7) o += ' ' + d.slice(7, 9); return o;
  }
  function showLogin(msg) {
    HRG.clear(app); document.body.removeAttribute('data-brand');
    var tel = h('input', { type: 'tel', inputmode: 'tel', autocomplete: 'username', placeholder: '+998 90 123 45 67', 'aria-label': 'Telefon raqami', value: '+998 ' });
    var pass = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'Parol', 'aria-label': 'Parol', maxlength: 40 }), err = h('div', { class: 'form-err', role: 'alert', text: msg || '' });
    tel.addEventListener('input', function () { tel.value = fmtPhone(tel.value); });
    var eye = h('button', { type: 'button', class: 'eye', 'aria-label': "Parolni ko'rsatish", onclick: function () { var s = pass.type === 'password'; pass.type = s ? 'text' : 'password'; eye.textContent = s ? 'Yashirish' : "Ko'rsatish"; } }, "Ko'rsatish");
    var go = HRG.btn('Kirish', 'primary', submit);
    function submit() {
      err.textContent = '';
      if (tel.value.replace(/\D/g, '').length < 12) { err.textContent = "Telefon raqamini to'liq kiriting."; tel.focus(); return; }
      if (!pass.value) { err.textContent = 'Parolni kiriting.'; pass.focus(); return; }
      go.disabled = true; go.textContent = 'Tekshirilmoqda…';
      TOKEN = '';
      api('obLogin', { telefon: tel.value, parol: pass.value }).then(function (r) { TOKEN = r.token; VIA_SESSION = true; store(SKEY, r.token); boot(); },
        function (e) { go.disabled = false; go.textContent = 'Kirish'; err.textContent = (e && e.message) || 'Kirib bo\'lmadi.'; if (e && e.code === 'NETWORK') HRG.toast(e.message, 'err'); });
    }
    [tel, pass].forEach(function (i) { i.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); }); });
    app.appendChild(h('div', { class: 'xd-wrap xd-login' }, DEMO ? h('div', { class: 'xd-demo', text: "Demo rejimi — ma'lumotlar xayoliy" }) : null,
      h('form', { class: 'xd-card', onsubmit: function (e) { e.preventDefault(); } }, h('h1', { text: 'Onboarding' }), h('p', { class: 'muted', text: 'HR xodimi bergan telefon raqami va parol bilan kiring.' }),
        h('div', { class: 'field' }, h('label', { text: 'Telefon raqami' }), tel), h('div', { class: 'field' }, h('label', { text: 'Parol' }), h('div', { class: 'pw' }, pass, eye)), err, go,
        DEMO ? h('p', { class: 'muted xd-hint', text: 'Demo: 90 111 22 33 · parol 123456' }) : h('p', { class: 'muted xd-hint', text: 'Parolni unutdingizmi? HR xodimiga murojaat qiling.' }))));
    setTimeout(function () { try { pass.value ? null : tel.focus(); } catch (e) { } }, 50);
  }
  function logoutLocal() { store(SKEY, null); VIA_SESSION = false; TOKEN = ''; D = null; FROM = null; DRAFT = {}; TQ.q.length = 0; }
  function logout() {
    tickWait().then(function () { api('obLogout', {}).then(function () { }, function () { }); logoutLocal(); location.hash = ''; showLogin(); });
  }

  /* ---------- Yuklash ---------- */
  function boot() {
    HRG.clear(app); app.appendChild(h('div', { class: 'xd-wrap' }, HRG.skeleton(3)));
    loadDemo().then(function () {
      if (!LINK) { var s = store(SKEY); if (!s) { showLogin(); return null; } TOKEN = s; VIA_SESSION = true; } else TOKEN = LINK;
      return api('obMe');
    }).then(function (d) {
      if (!d) return;
      if (d.eski_rejim) { window.XD_TOKEN = TOKEN; window.XD_DEMO = DEMO; return loadScript('eski.js?v=27').then(function () { window.XodimEski.start(); }); }
      D = d; window.removeEventListener('hashchange', route); window.addEventListener('hashchange', route); route();
    }, fatal);
  }
  function reload(keepHash) { return api('obMe').then(function (d) { D = d; if (!keepHash) route(); else route(); }, soft); }

  /* ---------- Marshrut ---------- */
  function route() {
    if (!D) return;
    var p = (location.hash || '#/').replace(/^#/, '').split('/').filter(Boolean), a = p[0] || '', id = p[1] || '';
    if (['o', 'k', 'p', 's', 't'].indexOf(a) < 0) FROM = null;   // bosh sahifa, mundarija, kunlar, nazorat: kelib chiqish yodlanmaydi
    document.body.setAttribute('data-brand', D.plan.kompaniya);
    HRG.clear(app);
    var frame = h('div', null, DEMO ? h('div', { class: 'xd-demo', text: "Demo rejimi — ma'lumotlar xayoliy" }) : null, header()), wrap = h('div', { class: 'xd-wrap' });
    frame.appendChild(wrap); app.appendChild(frame);
    if (!a) home(wrap);
    else if (a === 'o') orient(wrap);
    else if (a === 'k') section(wrap, 'kompaniya', id);
    else if (a === 'p') section(wrap, 'produkt', id);
    else if (a === 's') section(wrap, 'skript', id);
    else if (a === 't') section(wrap, 'texnik', id);
    else if (a === 'd') (id ? dayPage(wrap, id) : daysPage(wrap));
    else if (a === 'n') nazoratPage(wrap);
    else home(wrap);
    window.scrollTo(0, 0);
  }
  function header() {
    var p = D.plan, co = HRG.CO[p.kompaniya];
    return h('header', { class: 'xd-top' }, h('div', { class: 'xd-top-in' }, LOGOS[p.kompaniya] ? h('img', { src: LOGOS[p.kompaniya], alt: co ? co.full : '' }) : null, h('span', { text: 'Onboarding' }),
      VIA_SESSION ? h('button', { type: 'button', class: 'xd-out', onclick: logout }, 'Chiqish') : null));
  }

  /* ---------- Bosh sahifa ---------- */
  function ring(pct) {
    var r = 30, c = 2 * Math.PI * r, s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 76 76'); s.setAttribute('class', 'xd-ring'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Progress ' + pct + '%');
    s.innerHTML = '<circle cx="38" cy="38" r="' + r + '" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="7"/><circle cx="38" cy="38" r="' + r + '" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + (c * pct / 100) + ' ' + c + '" transform="rotate(-90 38 38)"/><text x="38" y="43" text-anchor="middle" fill="#fff" font-size="17" font-weight="700">' + pct + '%</text>';
    return s;
  }
  function tile(name, title, sub, to, o) {
    o = o || {};
    var t = h('button', { type: 'button', class: 'xd-tile' + (o.lock ? ' lock' : '') + (o.done ? ' done' : '') + (o.hot ? ' hot' : ''), onclick: function () { if (o.lock && !o.open) { HRG.toast(o.lockText || 'Bu bo\'lim hali ochilmagan.', 'warn'); return; } setHash(to); } },
      h('span', { class: 'xd-ti' }, icon(o.lock ? 'lock' : name)), h('b', { text: title }), h('span', { class: 'xd-ts', text: sub || '' }), o.done ? h('i', { class: 'xd-tick', text: '✓', 'aria-label': 'Bajarilgan' }) : null);
    return t;
  }
  function home(w) {
    var p = D.plan, co = HRG.CO[p.kompaniya], pr = D.progress || { foiz: 0, bajarildi: 0, jami: 0 }, kun = D.kun, sinov = p.sinov_kun || 30;
    w.appendChild(h('section', { class: 'xd-hero xd-hero2' }, h('div', { class: 'xd-hero-t' }, h('h1', { text: 'Salom, ' + p.ism }), h('p', { text: p.lavozim + (co ? ' · ' + co.full : '') }),
      h('div', { class: 'xd-facts' }, h('span', null, kun < 1 ? 'Ishga chiqishgacha ' : '', h('b', { text: kun < 1 ? (1 - kun) + ' kun' : kun + '-kun / ' + sinov })), p.mentor ? h('span', null, 'Mentor: ', h('b', { text: p.mentor })) : null)), ring(pr.foiz)));
    if (!writable()) w.appendChild(h('div', { class: 'notice' }, h('b', { text: 'Onboarding yakunlandi. ' }), "Tabriklaymiz! Materiallar faqat ko'rish uchun ochiq."));
    if (!D.orientatsiya && writable()) w.appendChild(h('div', { class: 'xd-cta' }, h('div', null, h('b', { text: 'Avval «Kirish qismi» bilan tanishing' }), h('p', { text: "Platforma qanday ishlashini bilib oling. Shundan keyin kunlar ochiladi." })), HRG.btn('Boshlash', 'primary', function () { setHash('/o'); })));
    var open = (D.nazorat && D.nazorat.ochiq) || [];
    open.forEach(function (n) {
      w.appendChild(h('div', { class: 'xd-test-card' }, h('div', null, h('b', { text: nazNomi(n) + ': test ochiq' }), h('p', { text: n.savol_soni + ' savol · ' + n.vaqt_daqiqa + ' daqiqa · bir urinish. Tayyor bo\'lganda boshlang.' })), HRG.btn('Testni boshlash', 'primary', function () { nazTest(n); })));
    });
    (D.sorovnoma || []).forEach(function (x) { if (x.ochiq && !x.topshirilgan) w.appendChild(surveyCard(x)); });   // 8-kun va yakuniy so'rovnoma: ochiq va hali topshirilmagan bo'lsa
    var tex = kontBy('texnik'), texLocked = tex.length && tex.every(function (k) { return k.qulf; }), od = tex.reduce(function (m, k) { return k.ochilish_kun ? Math.min(m, k.ochilish_kun) : m; }, 999);
    var grid = h('div', { class: 'xd-grid' });
    grid.appendChild(tile('orientation', 'Kirish qismi', D.orientatsiya ? 'Tanishilgan' : 'Boshlang', '/o', { done: D.orientatsiya, hot: !D.orientatsiya }));
    grid.appendChild(tile('kompaniya', 'Kompaniya haqida', 'Tuzilma, filiallar', '/k'));
    grid.appendChild(tile('produkt', 'Produkt', kontBy('produkt').length + ' ta mahsulot', '/p'));
    grid.appendChild(tile('skript', 'Sotuv skriptlari', 'Namunalar', '/s'));
    grid.appendChild(tile('texnik', 'Texnik materiallar', texLocked ? od + '-kundan ochiladi' : tex.length + ' ta material', '/t', { lock: texLocked, open: false, lockText: "Texnik materiallar " + od + "-kundan ochiladi." }));
    grid.appendChild(tile('mundarija', 'Mundarija', 'Kunlar va vazifalar', '/d'));
    grid.appendChild(tile('nazorat', 'Nazorat kunlari', '7 · 15 · 25–26-kun', '/n'));
    w.appendChild(grid);
    w.appendChild(h('h2', { class: 'xd-h2' }, 'Kunlar'));
    w.appendChild(daysList());
    w.appendChild(h('div', { class: 'xd-foot' }, HRG.btn('Natijalarim (PDF / chop etish)', 'ghost', printResults)));
  }
  function daysList() {
    var list = h('div', { class: 'xd-days' });
    (D.kunlar || []).forEach(function (k) {
      var done = k.holat === 'bajarildi', lock = k.holat === 'qulf', today = D.kun === k.kun, n = (k.vazifalar || []).filter(function (v) { return v.bajarildi; }).length;
      list.appendChild(h('button', { type: 'button', class: 'xd-day' + (done ? ' done' : '') + (lock ? ' lock' : '') + (today ? ' today' : '') + (D.joriy === k.id ? ' cur' : ''), onclick: function () { setHash('/d/' + k.id); } },
        h('span', { class: 'xd-dn', text: done ? '✓' : String(k.kun) }), h('span', { class: 'xd-dt' }, h('b', { text: k.nomi }), h('small', { text: (lock ? 'Qulf' : n + ' / ' + k.vazifalar.length + ' vazifa') + (k.test_bor ? ' · test' : '') + (today ? ' · bugun' : '') })), lock ? h('span', { class: 'xd-lk' }, icon('lock', 18)) : null));
    });
    return list;
  }
  function printResults() {
    var box = h('div', { class: 'xd-print' }, h('h1', { text: 'Onboarding natijalari: ' + D.plan.ism }), h('p', { text: D.plan.lavozim + ' · Boshlanish: ' + HRG.fmtDate(D.plan.boshlanish) + ' · Progress: ' + (D.progress ? D.progress.foiz : 0) + '%' }));
    (D.kunlar || []).forEach(function (k) {
      if (k.holat === 'qulf') return;
      box.appendChild(h('h3', { text: k.kun + '-kun: ' + k.nomi + (k.test && k.test.ball != null ? ' (test: ' + k.test.ball + '%)' : '') }));
      box.appendChild(h('ul', null, k.vazifalar.map(function (v) { return h('li', { text: (v.bajarildi ? '[x] ' : '[ ] ') + v.nomi }); })));
    });
    document.body.appendChild(box); document.body.classList.add('printing');
    var after = function () { window.removeEventListener('afterprint', after); box.remove(); document.body.classList.remove('printing'); };
    window.addEventListener('afterprint', after); setTimeout(function () { try { window.print(); } catch (e) { after(); } }, 100); setTimeout(after, 60000);
  }

  /* ---------- Kirish qismi (orientation) ---------- */
  function orient(w) {
    var f = fromDay(); if (f) FROM.sec = true;
    w.appendChild(f ? back('/d/' + f.id, '‹ ' + dayBackLabel(f)) : back('/')); w.appendChild(h('h1', { class: 'xd-h1', text: 'Kirish qismi' }));
    var items = kontBy('orientation'); if (!items.length) w.appendChild(h('div', { class: 'xd-empty', text: "Hozircha material yo'q." }));
    items.forEach(function (k) {
      var c = h('article', { class: 'xd-card xd-mat' }, h('h2', { text: k.nomi })); if (k.matn) c.appendChild(md(k.matn)); var v = videoEl(k.video_url); if (v) c.appendChild(v);
      if (HRG.safeUrl(k.havola)) c.appendChild(h('a', { class: 'btn', href: k.havola, target: '_blank', rel: 'noopener noreferrer', text: 'Havolani ochish ↗' }));
      w.appendChild(c);
    });
    if (D.orientatsiya) w.appendChild(h('div', { class: 'notice' }, h('b', { text: '✓ Tanishgansiz. ' }), 'Kunlik reja ochiq: mundarijaga o\'ting.'), HRG.btn('Mundarijaga o\'tish', 'primary', function () { setHash('/d'); }));
    else if (writable()) {
      var b = HRG.btn('Tanishdim', 'primary xd-big', function () {
        once('orient', function () { b.disabled = true; b.textContent = 'Saqlanmoqda…';
          return api('obOrientDone').then(function (st) { merge(st); HRG.toast('Ajoyib! Kunlik reja ochildi'); setHash('/'); }, function (e) { b.disabled = false; b.textContent = 'Tanishdim'; soft(e); }); });
      });
      w.appendChild(h('div', { class: 'xd-sticky' }, b));
    }
  }

  /* ---------- Bo'limlar: kompaniya / produkt / skript / texnik ---------- */
  var BACK = { kompaniya: '/k', produkt: '/p', skript: '/s', texnik: '/t' };
  function section(w, bolim, id) {
    if (id) { material(w, bolim, id); return; }
    var f = fromDay(); if (f) FROM.sec = true;   // bo'lim kundan ochilgan: material Orqaga -> bo'lim, bo'lim Orqaga -> kun
    w.appendChild(f ? back('/d/' + f.id, '‹ ' + dayBackLabel(f)) : back('/')); w.appendChild(h('h1', { class: 'xd-h1', text: SEC[bolim] }));
    if (bolim === 'kompaniya') aboutBlock(w);
    var items = kontBy(bolim);
    if (bolim === 'texnik' && items.length && items.every(function (k) { return k.qulf; })) w.appendChild(h('div', { class: 'notice' }, h('b', { text: 'Bu bo\'lim hali yopiq. ' }), 'Texnik materiallar ' + items[0].ochilish_kun + '-kundan ochiladi yoki HR oldinroq ochishi mumkin.'));
    if (!items.length && bolim !== 'kompaniya') w.appendChild(h('div', { class: 'xd-empty', text: "Hozircha material yo'q." }));
    var cards = h('div', { class: bolim === 'produkt' ? 'xd-cards' : 'xd-list' });
    items.forEach(function (k) {
      var chips = h('div', { class: 'xd-chips' }, k.narx ? h('span', { class: 'xd-chip price', text: k.narx }) : null, k.davomiylik ? h('span', { class: 'xd-chip', text: k.davomiylik }) : null, k.qulf ? h('span', { class: 'xd-chip lock', text: k.ochilish_kun + '-kundan ochiladi' }) : null);
      cards.appendChild(h('button', { type: 'button', class: 'xd-mcard' + (k.qulf ? ' lock' : '') + (D.korildi && D.korildi.indexOf(k.id) >= 0 ? ' seen' : ''), onclick: function () { if (k.qulf) { HRG.toast(k.nomi + ': ' + k.ochilish_kun + '-kundan ochiladi.', 'warn'); return; } setHash(BACK[bolim] + '/' + k.id); } },
        h('b', { text: k.nomi }), k.qisqa ? h('span', { class: 'xd-q2', text: k.qisqa }) : null, chips));
    });
    w.appendChild(cards);
  }
  function material(w, bolim, id) {
    var k = kont(id), f = fromDay(), direct = f && !FROM.sec; w.appendChild(direct ? back('/d/' + f.id, '‹ ' + dayBackLabel(f)) : back(BACK[bolim]));
    if (!k || k.qulf) { w.appendChild(h('div', { class: 'xd-empty', text: k ? k.ochilish_kun + '-kundan ochiladi.' : 'Material topilmadi.' })); return; }
    w.appendChild(h('h1', { class: 'xd-h1', text: k.nomi }));
    if (k.narx || k.davomiylik) w.appendChild(h('div', { class: 'xd-chips big' }, k.narx ? h('span', { class: 'xd-chip price', text: k.narx }) : null, k.davomiylik ? h('span', { class: 'xd-chip', text: k.davomiylik }) : null));
    var c = h('article', { class: 'xd-card xd-mat' }); if (k.matn) c.appendChild(md(k.matn));
    var v = videoEl(k.video_url); if (v) c.appendChild(v);
    if (HRG.safeUrl(k.havola)) c.appendChild(h('a', { class: 'btn', href: k.havola, target: '_blank', rel: 'noopener noreferrer', text: 'Havolani ochish ↗' }));
    w.appendChild(c);
    if (k.faq && k.faq.length) {
      w.appendChild(h('h2', { class: 'xd-h2', text: 'Ko\'p beriladigan savollar' }));
      k.faq.forEach(function (f) { w.appendChild(h('details', { class: 'xd-faq' }, h('summary', { text: f.q }), md(f.a))); });
    }
    if (f) w.appendChild(h('div', { class: 'xd-foot' }, HRG.btn(dayBackLabel(f), 'primary xd-big', function () { setHash('/d/' + f.id); })));
    if (writable() && D.korildi && D.korildi.indexOf(k.id) < 0) { D.korildi.push(k.id); api('obKontSeen', { kontId: k.id }).then(null, function () { }); }
  }
  function aboutBlock(w) {
    var a = D.about; if (!a) return;
    var me = a.mening || {}, box = h('div', { class: 'xd-card' }, h('h2', { text: 'Sizning o\'rningiz' }));
    box.appendChild(h('dl', { class: 'xd-dl' }, h('dt', { text: "Bo'lim" }), h('dd', { text: me.bolim || D.plan.bolim || '—' }), h('dt', { text: 'Filial' }), h('dd', { text: me.filial || D.plan.filial || '—' }), h('dt', { text: 'Lavozim' }), h('dd', { text: D.plan.lavozim }),
      me.bolim_rahbari ? h('dt', { text: "Bo'lim rahbari" }) : null, me.bolim_rahbari ? h('dd', { text: me.bolim_rahbari.lavozim + (me.bolim_rahbari.ismlar && me.bolim_rahbari.ismlar.length ? ': ' + me.bolim_rahbari.ismlar.join(', ') : '') }) : null));
    w.appendChild(box);
    var rah = (a.lavozimlar || []).filter(function (l) { return l.toifa === 'rahbar' && l.ismlar && l.ismlar.length; });
    if (rah.length) w.appendChild(h('div', { class: 'xd-card' }, h('h2', { text: 'Rahbarlar' }), h('ul', { class: 'xd-ul' }, rah.map(function (l) { return h('li', null, h('b', { text: l.nomi }), ': ' + l.ismlar.join(', ')); }))));
    if ((a.bolimlar || []).length) w.appendChild(h('div', { class: 'xd-card' }, h('h2', { text: "Bo'limlar" }), h('div', { class: 'xd-chips' }, a.bolimlar.map(function (b) { return h('span', { class: 'xd-chip', text: b.nomi }); }))));
    if ((a.filiallar || []).length) w.appendChild(h('details', { class: 'xd-faq' }, h('summary', { text: 'Filiallar (' + a.filiallar.length + ')' }), h('ul', { class: 'xd-ul' }, a.filiallar.map(function (f) { return h('li', null, h('b', { text: f.nomi }), f.manzil ? ' — ' + f.manzil : ''); }))));
  }

  /* ---------- Mundarija va kun ---------- */
  function daysPage(w) {
    w.appendChild(back('/')); w.appendChild(h('h1', { class: 'xd-h1', text: 'Mundarija' }));
    if (!D.orientatsiya) w.appendChild(h('div', { class: 'notice' }, 'Kunlar ', h('b', { text: 'Kirish qismi' }), ' tugagach ochiladi. ', h('a', { href: '#/o', text: 'Kirish qismiga o\'tish' })));
    w.appendChild(daysList());
  }
  function dayPage(w, id) {
    var k = (D.kunlar || []).filter(function (x) { return x.id === id; })[0]; w.appendChild(back('/d'));
    if (!k) { w.appendChild(h('div', { class: 'xd-empty', text: 'Kun topilmadi.' })); return; }
    w.appendChild(h('h1', { class: 'xd-h1', text: k.kun + '-kun: ' + k.nomi }));
    if (k.holat === 'qulf') {
      w.appendChild(h('div', { class: 'notice' }, h('b', { text: 'Bu kun hali ochilmagan. ' }), D.orientatsiya ? "Oldingi kunning barcha vazifalarini belgilab, testini topshiring." : 'Avval «Kirish qismi» bilan tanishing.'));
      w.appendChild(h('div', { class: 'xd-card xd-lockl' }, h('h2', { text: 'Bu kunning vazifalari' }), h('ul', { class: 'xd-ul' }, k.vazifalar.map(function (v) { return h('li', { text: v.nomi }); }))));
      return;
    }
    if (k.tavsif) w.appendChild(h('p', { class: 'muted', text: k.tavsif }));
    w.appendChild(h('h2', { class: 'xd-h2', text: "Bugun siz quyidagilarni o'rganishingiz kerak" }));
    var list = h('div', { class: 'xd-checks' }), ui = DAYUI = { kid: k.id, rows: {}, tb: null, hint: null };
    k.vazifalar.forEach(function (v) {
      var links = h('div', { class: 'xd-vl' }), mk = markFrom(k);
      if (v.kont_id && /^bolim:/.test(v.kont_id)) { var sec = v.kont_id.slice(6), to = { kompaniya: '/k', produkt: '/p', skript: '/s', texnik: '/t', orientation: '/o' }[sec]; if (to) links.appendChild(h('a', { class: 'btn sm', href: '#' + to, onclick: mk, text: (SEC[sec] || 'Bo\'lim') + ' ›' })); }
      else if (v.kont_id) { var m = kont(v.kont_id); if (m) { var to2 = { kompaniya: '/k/', produkt: '/p/', skript: '/s/', texnik: '/t/' }[m.bolim]; if (to2 && !m.qulf) links.appendChild(h('a', { class: 'btn sm', href: '#' + to2 + m.id, onclick: mk, text: m.nomi + ' ›' })); else if (m.qulf) links.appendChild(h('span', { class: 'muted', text: m.nomi + ': ' + m.ochilish_kun + '-kundan' })); } }
      if (HRG.safeUrl(v.havola)) links.appendChild(h('a', { class: 'btn sm', href: v.havola, target: '_blank', rel: 'noopener noreferrer', text: 'Havola ↗' }));
      if (v.javob) { list.appendChild(answerRow(k, v, links, ui)); return; }
      var cb = h('input', { type: 'checkbox', checked: v.bajarildi ? true : null, disabled: writable() ? null : true, 'aria-label': v.nomi, onchange: function () { if (!writable()) { cb.checked = !!v.bajarildi; return; } tickAdd(k.id, v.id, cb.checked); } });
      var row = h('label', { class: 'xd-chk' + (v.bajarildi ? ' done' : '') }, cb, h('span', { class: 'xd-chk-b' }, h('b', { text: v.nomi }), v.tavsif ? h('small', { text: v.tavsif }) : null, links.childNodes.length ? links : null));
      ui.rows[v.id] = { row: row, cb: cb, btn: null }; list.appendChild(row);
    });
    if (!k.vazifalar.length) list.appendChild(h('div', { class: 'xd-empty', text: "Bu kunda vazifa yo'q." }));
    w.appendChild(list);
    if (k.test) {
      var all = k.vazifalar.every(function (v) { return v.bajarildi; });
      var tb = HRG.btn(k.test.topshirilgan ? 'Testni qayta topshirish' : 'Kun testini boshlash', 'primary xd-big', function () { dayTest(k); }); tb.disabled = !all;
      var hint = h('p', { class: 'xd-hint2', text: 'Test uchun avval hamma vazifani belgilang.' }); hint.hidden = all; ui.tb = tb; ui.hint = hint;
      w.appendChild(h('div', { class: 'xd-card xd-testbox' }, h('h2', { text: 'Kun oxiri testi' }), h('p', { class: 'muted', text: k.test.nomi + ' · ' + k.test.savol_soni + ' savol. Bu o\'rganish uchun: topshirgach to\'g\'ri javoblar ko\'rsatiladi, istagancha qayta urinishingiz mumkin.' }),
        k.test.ball != null ? h('p', null, 'Eng yaxshi natija: ', h('b', { text: k.test.ball + '%' }), ' · urinishlar: ' + k.test.urinish) : null, tb, hint));
    }
    if (k.holat === 'bajarildi') w.appendChild(h('div', { class: 'notice ok' }, h('b', { text: '✓ Kun tugadi. ' }), 'Keyingi kun ochilgan.'));
  }
  function answerRow(k, v, links, ui) {   // yozma javobli vazifa: matn maydoni + saqlash tugmasi (belgi faqat holatni ko'rsatadi)
    var key = k.id + ':' + v.id, W = writable();
    var cb = h('input', { type: 'checkbox', checked: v.bajarildi ? true : null, disabled: true, 'aria-label': v.nomi });
    var ta = h('textarea', { rows: 4, maxlength: 3000, 'data-draft': key, 'aria-label': 'Yozma javob: ' + v.nomi, placeholder: 'Javobingizni shu yerga yozing…', readonly: W ? null : true });
    ta.value = DRAFT[key] != null ? DRAFT[key] : (v.javob_matn || '');
    ta.addEventListener('input', function () { DRAFT[key] = ta.value; });
    var btn = W ? HRG.btn(v.bajarildi ? 'Javobni yangilash' : 'Javobni saqlash', 'primary', function () {
      var t = ta.value.trim(); if (t.length < 10) { HRG.toast('Javob kamida 10 ta belgidan iborat bo\'lsin.', 'warn'); ta.focus(); return; }
      delete DRAFT[key]; tickAdd(k.id, v.id, true, t);
    }) : null;
    var row = h('div', { class: 'xd-chk xd-ans' + (v.bajarildi ? ' done' : '') }, cb, h('span', { class: 'xd-chk-b' }, h('b', { text: v.nomi }), v.tavsif ? h('small', { text: v.tavsif }) : null, links.childNodes.length ? links : null,
      ta, h('small', { class: 'xd-hint2', text: "Yozma javob. HR va rahbaringiz o'qiydi." }), btn));
    ui.rows[v.id] = { row: row, cb: cb, btn: btn }; return row;
  }
  /* Vazifa belgilari: optimistik (UI darrov o'zgaradi) va ketma-ket (bir vaqtda bitta so'rov). Navbat global: sahifa almashsa ham yo'qolmaydi.
     Serverdan qaytgan holat faqat navbat bo'shaganda qo'shiladi — yangi mahalliy belgilarni bekor qilmaydi. */
  var TQ = { q: [], run: false, fail: 0, last: null, w: [] }, DRAFT = {}, DAYUI = null;
  function taskOf(kid, vid) { var k = D && (D.kunlar || []).filter(function (x) { return x.id === kid; })[0]; return k ? (k.vazifalar || []).filter(function (t) { return t.id === vid; })[0] : null; }
  function dayRefresh(kid) {   // joriy kun sahifasini qayta chizmasdan yangilash
    var u = DAYUI, k = D && (D.kunlar || []).filter(function (x) { return x.id === kid; })[0]; if (!u || u.kid !== kid || !k) return;
    Object.keys(u.rows).forEach(function (vid) { var r = u.rows[vid], v = taskOf(kid, vid); if (!v) return; r.row.classList.toggle('done', !!v.bajarildi); r.cb.checked = !!v.bajarildi; if (r.btn) r.btn.textContent = v.bajarildi ? 'Javobni yangilash' : 'Javobni saqlash'; });
    var all = k.vazifalar.every(function (v) { return v.bajarildi; }); if (u.tb) u.tb.disabled = !all; if (u.hint) u.hint.hidden = all;
  }
  function tickAdd(kid, vid, done, javob) {
    var v = taskOf(kid, vid); if (!v) return;
    TQ.q.push({ kid: kid, vid: vid, done: done, javob: javob, prev: !!v.bajarildi, prevText: v.javob_matn || '' });
    v.bajarildi = done; if (javob != null) v.javob_matn = javob;
    dayRefresh(kid); tickRun();
  }
  function tickRun() {
    if (TQ.run) return; var it = TQ.q.shift(); if (!it) { tickDone(); return; }
    TQ.run = true; var pl = { kunId: it.kid, vazifaId: it.vid, done: it.done }; if (it.javob != null) pl.javob = it.javob;
    api('obTaskTick', pl).then(function (st) { TQ.run = false; TQ.last = st; tickRun(); }, function (e) {
      TQ.run = false; TQ.fail++;
      var c = e && e.code; if (c === 'UNAUTH' || c === 'BAD_LINK' || c === 'REVOKED') TQ.q.length = 0;
      if (D && !TQ.q.some(function (x) { return x.kid === it.kid && x.vid === it.vid; })) {   // faqat shu vazifa qaytariladi
        var v = taskOf(it.kid, it.vid); if (v) { v.bajarildi = it.prev; v.javob_matn = it.prevText; if (it.javob != null) DRAFT[it.kid + ':' + it.vid] = it.javob; dayRefresh(it.kid); }
      }
      soft(e); tickRun();
    });
  }
  function rerender() {   // sahifani qayta chizadi: aylantirish joyi va yozilayotgan matn saqlanadi
    var y = window.scrollY, ae = document.activeElement, key = ae && ae.getAttribute && ae.getAttribute('data-draft'), s0 = key ? ae.selectionStart : 0, s1 = key ? ae.selectionEnd : 0;
    route(); window.scrollTo(0, y);
    if (key) HRG.$$('textarea[data-draft]', app).forEach(function (t) { if (t.getAttribute('data-draft') === key) { t.focus(); try { t.setSelectionRange(s0, s1); } catch (e) { } } });
  }
  function tickDone() {
    var st = TQ.last; TQ.last = null;
    if (st && D) { merge(st); var a = (location.hash || '#/').replace(/^#/, '').split('/').filter(Boolean)[0] || ''; if (a === '' || a === 'd') rerender(); }
    var w = TQ.w; TQ.w = []; w.forEach(function (f) { f(); });
  }
  function tickWait() { return (TQ.run || TQ.q.length) ? new Promise(function (res) { TQ.w.push(res); }) : Promise.resolve(); }
  window.addEventListener('beforeunload', function (e) { if (TQ.run || TQ.q.length) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- Kun testi (o'rganish) ---------- */
  function overlay() { var ov = h('div', { class: 'xd-test', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Test' }); document.body.appendChild(ov); document.body.style.overflow = 'hidden'; ov.close = function () { ov.remove(); document.body.style.overflow = ''; }; return ov; }
  function dayTest(k) {
    var ov = overlay(); ov.appendChild(h('div', { class: 'xd-test-in' }, HRG.skeleton(2)));
    function fail2(e) { ov.close(); soft(e); }
    var f0 = TQ.fail;   // navbatdagi belgilar saqlanguncha kutamiz; biri xato bo'lsa test boshlanmaydi
    tickWait().then(function () { if (TQ.fail !== f0 || !D) { ov.close(); return null; } return api('obDayTestStart', { kunId: k.id }).then(function (r) {
      var ans = r.savollar.map(function () { return null; });
      function draw() {
        HRG.clear(ov);
        var sub = HRG.btn('Topshirish', 'primary xd-big', function () {
          var miss = ans.filter(function (a) { return a == null; }).length;
          if (miss) { HRG.confirm('Topshirasizmi?', miss + " ta savolga javob bermadingiz. Javobsiz savollar noto'g'ri hisoblanadi.", 'Topshirish').then(function (ok) { if (ok) send(); }); } else send();
        });
        function send() {
          sub.disabled = true; sub.textContent = 'Yuborilmoqda…';
          api('obDayTestSubmit', { kunId: k.id, answers: ans }).then(function (res) { merge(res.state); result(res); }, function (e) { sub.disabled = false; sub.textContent = 'Topshirish'; soft(e); });
        }
        ov.appendChild(h('div', { class: 'xd-test-top' }, h('h2', { text: r.test.nomi }), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Yopish', onclick: function () { ov.close(); route(); } }, '×')));
        var body = h('div', { class: 'xd-test-in' }, h('p', { class: 'muted', text: 'Hamma savolga javob bering. Bu test o\'rganish uchun: natija ko\'rsatiladi, qayta urinish mumkin.' }));
        r.savollar.forEach(function (q, qi) {
          body.appendChild(h('div', { class: 'xd-card' }, h('p', { class: 'xd-q', text: (qi + 1) + '. ' + q.q }), h('div', { class: 'xd-opts', role: 'radiogroup', 'aria-label': q.q }, q.options.map(function (o, i) {
            var b = h('button', { type: 'button', role: 'radio', 'aria-checked': ans[qi] === i ? 'true' : 'false', class: 'xd-opt' + (ans[qi] === i ? ' on' : ''), onclick: function () { ans[qi] = i; HRG.$$('.xd-opt', b.parentNode).forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); }); b.classList.add('on'); b.setAttribute('aria-checked', 'true'); } }, h('i'), h('span', { text: o }));
            return b; }))));
        });
        body.appendChild(sub); ov.appendChild(body);
      }
      function result(res) {
        HRG.clear(ov);
        ov.appendChild(h('div', { class: 'xd-test-top' }, h('h2', { text: 'Natija' }), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Yopish', onclick: function () { ov.close(); route(); } }, '×')));
        var body = h('div', { class: 'xd-test-in' }, h('div', { class: 'xd-card xd-result', role: 'status' }, h('div', { class: 'xd-score ' + (res.ball >= 70 ? 'ok' : 'no'), text: res.ball + '%' }), h('h2', { text: res.togri + ' / ' + res.jami + " to'g'ri" }),
          h('p', { text: 'Eng yaxshi natija: ' + res.eng_yaxshi + '% · urinish: ' + res.urinish }), h('div', { class: 'row-gap', style: { 'justify-content': 'center' } }, HRG.btn('Qayta urinish', '', function () { ov.close(); dayTest(k); }), HRG.btn('Yopish', 'primary', function () { ov.close(); route(); }))));
        if (!res.tafsilot.length) body.appendChild(h('div', { class: 'xd-card' }, h('p', { text: "Bu test savollari nazorat testida ham uchraydi, shuning uchun to'g'ri javoblar ko'rsatilmaydi. Mavzularni yana bir bor takrorlang." })));
        res.tafsilot.forEach(function (t, i) {
          body.appendChild(h('div', { class: 'xd-card xd-rev ' + (t.togri ? 'ok' : 'no') }, h('p', { class: 'xd-q', text: (i + 1) + '. ' + t.q }), h('div', { class: 'xd-opts' }, t.options.map(function (o, j) {
            var cls = j === t.correct ? ' right' : (j === t.tanlandi ? ' wrong' : ''); return h('div', { class: 'xd-opt rev' + cls }, h('i', { text: j === t.correct ? '✓' : (j === t.tanlandi ? '×' : '') }), h('span', { text: o })); })),
            t.izoh ? h('p', { class: 'xd-izoh', text: t.izoh }) : null));
        });
        ov.appendChild(body);
      }
      draw();
    }, fail2); });
  }

  /* ---------- So'rovnoma (8-kun va yakuniy): baho 1–5 + 3 ta qisqa savol. HR javobni ism bilan ko'radi ---------- */
  function surveyCard(x) {
    var ball = 0, val = {}, err = h('div', { class: 'form-err', role: 'alert' }), card = h('section', { class: 'xd-card xd-survey', 'aria-label': x.nomi });
    var stars = h('div'), paint = function () { HRG.clear(stars); stars.appendChild(HRG.stars(ball, function (n) { ball = n; paint(); })); }; paint();
    var Q = [['kutilma', "Ish o'zingiz kutgandek chiqdimi?"], ['yordam', 'Kim sizga ko\'proq yordam berdi?'], ['tushunarsiz', 'Nima tushunarsiz qoldi?']];
    var send = HRG.btn('Yuborish', 'primary', function () {
      err.textContent = ''; if (!ball) { err.textContent = 'Iltimos, bahoni tanlang (1–5 yulduz).'; return; }
      send.disabled = true; send.textContent = 'Yuborilmoqda…';
      api('obEmployeeSurvey', { davr: x.davr, ball: ball, javoblar: val }).then(function () {
        x.topshirilgan = true; HRG.clear(card);
        card.appendChild(h('h2', { text: 'Rahmat!' })); card.appendChild(h('p', { class: 'muted', text: "Javobingiz qabul qilindi. Fikringiz onboardingni yaxshilashga yordam beradi." }));
        HRG.toast('Rahmat! Javobingiz yuborildi');
      }, function (e) { send.disabled = false; send.textContent = 'Yuborish'; if (e && (e.code === 'UNAUTH' || e.code === 'BAD_LINK' || e.code === 'REVOKED')) fatal(e); else err.textContent = (e && e.message) || 'Yuborib bo\'lmadi.'; });
    });
    card.appendChild(h('h2', { text: x.nomi }));
    card.appendChild(h('p', { class: 'muted', text: x.davr === '8' ? "Ishga chiqqaningizga bir hafta bo'ldi. Onboardingni 1 dan 5 gacha baholang." : "Sinov muddati yakuniga yaqinlashdi. Onboarding qanday o'tdi? 1 dan 5 gacha baholang." }));
    card.appendChild(h('p', { class: 'xd-anon', text: "Diqqat: bu so'rovnoma anonim emas. HR javoblaringizni ismingiz bilan ko'radi." }));
    card.appendChild(stars);
    Q.forEach(function (q) {
      var ta = h('textarea', { rows: 2, maxlength: 500, 'aria-label': q[1], placeholder: 'Ixtiyoriy' }); ta.addEventListener('input', function () { val[q[0]] = ta.value; });
      card.appendChild(h('label', { class: 'xd-sl', text: q[1] })); card.appendChild(ta);
    });
    card.appendChild(err); card.appendChild(send);
    return card;
  }

  /* ---------- Nazorat ---------- */
  function nazoratPage(w) {
    w.appendChild(back('/')); w.appendChild(h('h1', { class: 'xd-h1', text: 'Nazorat kunlari' }));
    var info = (D.nazorat && D.nazorat.info) || []; if (!info.length) w.appendChild(h('div', { class: 'xd-empty', text: 'Nazorat sozlanmagan.' }));
    info.forEach(function (n) {
      var st = { yopiq: ['Hali ochilmagan', ''], ochiq: ['Test ochiq', 'info'], topshirildi: ['Test topshirilgan', 'warn'], baholandi: ['Baholangan', 'ok'] }[n.holat] || ['', ''];
      var c = h('article', { class: 'xd-card' }, h('div', { class: 'row-between' }, h('h2', { text: nazNomi(n) }), HRG.badge(st[0], st[1])), h('p', { class: 'muted', text: n.info }),
        h('div', { class: 'xd-chips' }, h('span', { class: 'xd-chip', text: n.savol_soni + ' savol' }), h('span', { class: 'xd-chip', text: n.vaqt_daqiqa + ' daqiqa' }), h('span', { class: 'xd-chip', text: "o'tish " + n.otish_foiz + '%' })));
      if (n.test_ball != null || n.suhbat_foiz != null) c.appendChild(h('p', null, 'Natija: test ', h('b', { text: n.test_ball != null ? n.test_ball + '%' : '—' }), ', suhbat ', h('b', { text: n.suhbat_foiz != null ? n.suhbat_foiz + '%' : '—' })));
      if (n.holat === 'ochiq' && writable()) c.appendChild(HRG.btn('Testni boshlash', 'primary', function () { nazTest(n); }));
      w.appendChild(c);
    });
  }
  function nazTest(n) {
    HRG.confirm(nazNomi(n), 'Test ' + n.vaqt_daqiqa + " daqiqa davom etadi va bitta urinish beriladi. To'g'ri javoblar ko'rsatilmaydi. Boshlaymizmi?", 'Boshlash').then(function (ok) { if (ok) run(); });
    function run() {
      var ov = overlay(); ov.appendChild(h('div', { class: 'xd-test-in' }, HRG.skeleton(2)));
      var timer = 0, cur = 0, answers = [], deadline = 0, qsx = [], sending = false, finished = false;
      function guard(e) { if (!finished) { e.preventDefault(); e.returnValue = ''; } }
      window.addEventListener('beforeunload', guard);
      function close() { clearInterval(timer); window.removeEventListener('beforeunload', guard); ov.close(); reload(true); }
      api('obNazTestStart', { kun: n.kun }).then(function (r) {
        qsx = r.savollar; answers = qsx.map(function () { return null; }); deadline = Date.now() + r.qolgan_sek * 1000; draw(r.test); timer = setInterval(tick, 500);
      }, function (e) { window.removeEventListener('beforeunload', guard); ov.close(); soft(e); reload(true); });
      function fmt(s) { s = Math.max(0, s); return HRG.p2(Math.floor(s / 60)) + ':' + HRG.p2(s % 60); }
      function tick() { var s = Math.ceil((deadline - Date.now()) / 1000), el = document.getElementById('xd-timer'); if (el) { el.textContent = fmt(s); el.classList.toggle('low', s <= 60); } if (s <= 0 && !sending) { clearInterval(timer); HRG.toast('Vaqt tugadi. Javoblar yuborilmoqda…', 'warn'); send(); } }
      function draw(test) {
        HRG.clear(ov); var q = qsx[cur], last = cur === qsx.length - 1;
        var dots = h('div', { class: 'xd-dots', role: 'group', 'aria-label': 'Savollar' }, qsx.map(function (_, i) { return h('button', { type: 'button', class: (answers[i] != null ? 'ans ' : '') + (i === cur ? 'cur' : ''), 'aria-label': (i + 1) + '-savol', onclick: function () { cur = i; draw(test); } }, String(i + 1)); }));
        var opts = h('div', { class: 'xd-opts', role: 'radiogroup', 'aria-label': q.q }, q.options.map(function (o, i) { return h('button', { type: 'button', role: 'radio', 'aria-checked': answers[cur] === i ? 'true' : 'false', class: 'xd-opt' + (answers[cur] === i ? ' on' : ''), onclick: function () { answers[cur] = i; draw(test); } }, h('i'), h('span', { text: o })); }));
        ov.appendChild(h('div', { class: 'xd-test-top' }, h('h2', { text: test.nomi }), h('span', { class: 'xd-timer', id: 'xd-timer', text: fmt(Math.ceil((deadline - Date.now()) / 1000)) })));
        ov.appendChild(h('div', { class: 'xd-test-in' }, h('div', { class: 'muted', text: (cur + 1) + ' / ' + qsx.length + ' savol' }), dots, h('div', { class: 'xd-card' }, h('p', { class: 'xd-q', text: q.q }), opts),
          h('div', { class: 'xd-nav' }, HRG.btn('← Oldingi', '', function () { cur--; draw(test); }, { disabled: cur === 0 ? true : null }), last ? HRG.btn('Yakunlash', 'primary', finish) : HRG.btn('Keyingi →', 'primary', function () { cur++; draw(test); }))));
      }
      function finish() { var miss = answers.filter(function (a) { return a == null; }).length; if (!miss) { send(); return; } HRG.confirm('Yakunlaysizmi?', miss + " ta savolga javob bermadingiz. Javobsiz savollar noto'g'ri hisoblanadi.", 'Yakunlash').then(function (ok) { if (ok) send(); }); }
      function send() {
        if (sending) return; sending = true; clearInterval(timer); HRG.clear(ov); ov.appendChild(h('div', { class: 'xd-test-in' }, HRG.skeleton(2)));
        api('obNazTestSubmit', { kun: n.kun, answers: answers }).then(function (r) {
          finished = true; HRG.clear(ov);
          ov.appendChild(h('div', { class: 'xd-test-in' }, h('div', { class: 'xd-card xd-result', role: 'status' }, h('h2', { text: r.kech ? 'Vaqt tugadi' : 'Test topshirildi' }),
            h('p', { text: r.kech ? 'Javoblar belgilangan vaqtdan keyin yuborildi.' : "Javoblaringiz qabul qilindi. Natijani HR xodimi suhbatdan keyin e'lon qiladi." }), HRG.btn('Yopish', 'primary', close))));
        }, function (e) { sending = false; finished = true; HRG.clear(ov); ov.appendChild(h('div', { class: 'xd-test-in' }, h('div', { class: 'xd-card xd-result' }, h('h2', { text: "Yuborib bo'lmadi" }), h('p', { text: e.message }),
          h('div', { class: 'row-gap', style: { 'justify-content': 'center' } }, HRG.btn('Qayta yuborish', 'primary', function () { finished = false; send(); }), HRG.btn('Yopish', 'ghost', close))))); });
      }
    }
  }

  boot();
})();
