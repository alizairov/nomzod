/* Onboarding — ESKI rejim xodim sahifasi (kunlik reja yo'q, faqat topshiriqlar ro'yxati). xodim.js shu faylni eski rejalar uchun yuklaydi.
   Token: window.XD_TOKEN (havola tokeni yoki sessiya tokeni). */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h;
  var TOKEN = '', DEMO = false;   // xodim.js tomonidan o'rnatiladi (window.XD_TOKEN)
  var ENDPOINT = String((window.HRG_CONFIG || {}).endpoint || '').trim();
  var app = document.getElementById('app');
  TOKEN = String(window.XD_TOKEN || ''); DEMO = !!window.XD_DEMO;
  var D = null;                                   // {today, plan, tasks, tests, sorovnoma_soni}
  var LOGOS = { avto: '../logos/avtoakbar.svg', savod: '../logos/savod.svg' };
  var MASUL_TXT = { HR: 'HR bajaradi', Rahbar: 'Rahbar tasdiqlaydi', Mentor: 'Mentor tasdiqlaydi', Xodim: 'Mentor tasdiqlaydi' };

  /* ---------- API ---------- */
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

  /* ---------- Yordamchilar ---------- */
  function isDone(t) { return t.holat === 'Bajarildi'; }
  function isSurvey(t) { return t.masul === 'Xodim' && t.yopilish === 'belgi' && /so.?rovnoma/i.test(t.nomi); }
  function dayNo() { return HRG.dayDiff(D.plan.boshlanish, D.today); }
  function errBox(title, text, retry) {
    HRG.clear(app); document.body.removeAttribute('data-brand');
    app.appendChild(h('div', { class: 'xd-wrap' }, h('div', { class: 'xd-card xd-err', role: 'alert' }, h('h1', { text: title }), h('p', { text: text }), retry ? HRG.btn('Qayta urinish', 'primary', retry) : null)));
  }
  function fail(e) {
    var c = e && e.code;
    if (c === 'BAD_LINK') errBox("Havola noto'g'ri yoki eskirgan", "Havolani to'liq nusxalaganingizni tekshiring yoki HR xodimidan yangi havola so'rang.");
    else if (c === 'REVOKED') errBox('Havola faol emas', "Bu havola o'chirilgan. Savollaringiz bo'lsa, HR xodimiga murojaat qiling.");
    else if (c === 'RATE_LIMIT') errBox("Juda ko'p so'rov", "Bir ozdan keyin qayta urinib ko'ring.", load);
    else errBox('Yuklab bo\'lmadi', (e && e.message) || 'Xatolik yuz berdi.', load);
  }
  function dueChip(t) {
    var d = HRG.dayDiff(D.today, t.muddat);
    if (isDone(t) || d == null) return null;
    if (d < 0) return h('span', { class: 'due bad', text: 'Kechikkan: ' + (-d) + ' kun' });
    if (d === 0) return h('span', { class: 'due warn', text: 'Bugun' });
    return h('span', { class: 'due', text: 'Muddat: ' + HRG.fmtDate(t.muddat).slice(0, 5) });
  }

  /* ---------- Sahifa ---------- */
  function load() {
    HRG.clear(app); app.appendChild(h('div', { class: 'xd-wrap' }, HRG.skeleton(3)));
    if (!TOKEN) { errBox('Havola topilmadi', "Manzilda xodim kodi yo'q. HR xodimi yuborgan havolani to'liq oching."); return; }
    var pre = DEMO && !window.HRG.mock ? loadScript('../js/ob-seed.js?v=26').then(function () { window.HRG_MOCK_LAT = 350; return loadScript('../js/mock.js?v=26'); }) : Promise.resolve();
    pre.then(function () { return api('obEmployeeView'); }).then(function (d) { D = d; render(); }, fail);
  }
  function render() {
    var p = D.plan, T = D.today, all = D.tasks, done = all.filter(isDone).length, pct = all.length ? Math.round(done / all.length * 100) : 0, day = dayNo();
    HRG.clear(app); document.body.setAttribute('data-brand', p.kompaniya);
    var co = HRG.CO[p.kompaniya];
    var wrap = h('div', { class: 'xd-wrap' });
    app.appendChild(h('div', null, DEMO ? h('div', { class: 'xd-demo', text: "Demo rejimi — ma'lumotlar xayoliy" }) : null,
      h('header', { class: 'xd-top' }, h('div', { class: 'xd-top-in' }, LOGOS[p.kompaniya] ? h('img', { src: LOGOS[p.kompaniya], alt: co ? co.full : '' }) : null, h('span', { text: 'Onboarding' }))), wrap));
    wrap.appendChild(h('section', { class: 'xd-hero' },
      h('h1', { text: 'Salom, ' + p.ism }), h('p', { text: p.lavozim + (co ? ' · ' + co.full : '') }),
      h('div', { class: 'xd-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct, 'aria-label': 'Onboarding progressi' }, h('i', { style: { width: pct + '%' } })),
      h('div', { class: 'xd-prog' }, h('span', { text: done + ' / ' + all.length + ' topshiriq bajarildi' }), h('b', { text: pct + '%' })),
      h('div', { class: 'xd-facts' },
        h('span', null, 'Mentor: ', h('b', { text: p.mentor || 'belgilanmagan' })),
        h('span', null, day < 0 ? 'Ishga chiqishgacha ' : '', h('b', { text: day < 0 ? (-day) + ' kun' : 'Kun ' + day + ' / ' + p.sinov_kun })),
        h('span', null, 'Boshlanish: ', h('b', { text: HRG.fmtDate(p.boshlanish) })))));
    if (p.holat === 'Yakunlandi') wrap.appendChild(h('div', { class: 'notice' }, h('b', { text: 'Sinov muddati yakunlandi. ' }), 'Tabriklaymiz va jamoamizga xush kelibsiz!'));

    var surveyDue = all.filter(function (t) { return isSurvey(t) && !isDone(t) && t.muddat <= T; })[0];
    var rest = all.filter(function (t) { return !(surveyDue && t === surveyDue); });
    var now = rest.filter(function (t) { return !isDone(t) && t.muddat <= T; }), next = rest.filter(function (t) { return !isDone(t) && t.muddat > T; }), fin = rest.filter(isDone);
    var byDue = function (a, b) { return a.muddat < b.muddat ? -1 : a.muddat > b.muddat ? 1 : a.bosqich - b.bosqich || a.tartib - b.tartib; };
    now.sort(byDue); next.sort(byDue);

    wrap.appendChild(section('Bugun va kechikkanlar', now, now.length ? null : (next.length || fin.length ? "Hozircha bajariladigan topshiriq yo'q. Yaxshi ish!" : "Topshiriqlar yo'q.")));
    if (next.length) wrap.appendChild(section('Keyingi', next));
    if ((surveyDue || (day >= 7 && !D.sorovnoma_soni)) && p.holat !== 'Xayrlashildi') wrap.appendChild(surveyCard(surveyDue));
    if (fin.length) {
      var det = h('details', { class: 'xd-det' }, h('summary', null, 'Bajarilgan ', h('span', { class: 'pill', text: String(fin.length) })), h('div', { class: 'xd-list' }, fin.sort(byDue).reverse().map(taskCard)));
      wrap.appendChild(det);
    }
  }
  function section(title, list, emptyText) {
    return h('section', { class: 'xd-sec' }, h('h2', null, title, list.length ? h('span', { class: 'pill', text: String(list.length) }) : null),
      list.length ? h('div', { class: 'xd-list' }, list.map(taskCard)) : h('div', { class: 'xd-empty', text: emptyText || "Bo'sh" }));
  }

  /* ---------- Topshiriq kartasi ---------- */
  function taskCard(t) {
    var T = D.today, done = isDone(t), late = !done && t.muddat < T, test = t.test_id ? D.tests[t.test_id] : null;
    var act = h('div', { class: 'xd-act' });
    if (done) {
      act.appendChild(h('span', { class: 'xd-ok', text: '✓ Bajarildi' + (t.bajarildi_sana ? ' · ' + HRG.fmtDate(t.bajarildi_sana).slice(0, 5) : '') + (t.yopilish === 'test' && t.ball != null ? ' · ' + t.ball + '%' : '') }));
    } else if (isSurvey(t)) {
      act.appendChild(h('div', { class: 'xd-ro', text: "So'rovnoma " + HRG.fmtDate(t.muddat).slice(0, 5) + " kuni ochiladi" }));
    } else if (t.masul === 'Xodim' && t.yopilish === 'belgi') {
      var b = HRG.btn('Bajardim', 'primary', function () {
        b.disabled = true; b.textContent = 'Saqlanmoqda…';
        api('obEmployeeDone', { taskId: t.id }).then(function (n) { Object.assign(t, n); render(); HRG.toast('Ajoyib! Topshiriq bajarildi'); },
          function (e) { b.disabled = false; b.textContent = 'Bajardim'; if (e.code === 'BAD_LINK' || e.code === 'REVOKED') fail(e); else HRG.toast(e.message, 'err'); });
      });
      act.appendChild(b);
    } else if (t.masul === 'Xodim' && t.yopilish === 'test' && test) {
      var left = test.max_urinish - t.urinish;
      act.appendChild(h('div', { class: 'xd-info', text: 'Testdan o\'tish: ' + test.otish_bali + '% · ' + test.vaqt_daqiqa + ' daqiqa · ' + test.savol_soni + ' savol' + (t.ball != null ? ' · oxirgi natija: ' + t.ball + '%' : '') }));
      if (left > 0) act.appendChild(HRG.btn(t.urinish ? 'Qayta urinish (' + left + ' ta qoldi)' : 'Testni boshlash', 'primary', function () { openTest(t); }));
      else act.appendChild(h('div', { class: 'xd-ro', text: "Urinishlar tugagan. HR xodimiga murojaat qiling." }));
    } else {
      act.appendChild(h('div', { class: 'xd-ro', text: MASUL_TXT[t.masul] || 'Mas\'ul tasdiqlaydi' }));
    }
    return h('article', { class: 'xd-task' + (late ? ' late' : '') + (done ? ' done' : '') },
      h('h3', { text: t.nomi }), t.tavsif ? h('p', { text: t.tavsif }) : null,
      h('div', { class: 'xd-meta' }, dueChip(t), !done && t.masul !== 'Xodim' ? HRG.badge(t.masul, '') : null),
      HRG.safeUrl(t.material_url) ? h('div', null, h('a', { class: 'btn sm', href: HRG.safeUrl(t.material_url), target: '_blank', rel: 'noopener noreferrer', text: 'Materialni ochish ↗' })) : null, act);
  }

  /* ---------- So'rovnoma ---------- */
  function surveyCard(task) {
    var ball = 0, ta = h('textarea', { rows: 3, maxlength: 1000, placeholder: 'Fikringiz: nima yaxshi, nima yetishmayapti? (ixtiyoriy)' }), err = h('div', { class: 'form-err', role: 'alert' });
    var stars = h('div'), paint = function () { HRG.clear(stars); stars.appendChild(HRG.stars(ball, function (n) { ball = n; paint(); })); }; paint();
    var send = HRG.btn('Yuborish', 'primary', function () {
      err.textContent = ''; if (!ball) { err.textContent = 'Iltimos, bahoni tanlang (1–5 yulduz).'; return; }
      send.disabled = true; send.textContent = 'Yuborilmoqda…';
      api('obEmployeeSurvey', { ball: ball, matn: ta.value, taskId: task ? task.id : undefined }).then(function () {
        if (task) { task.holat = 'Bajarildi'; task.bajarildi_sana = D.today; }
        D.sorovnoma_soni = (D.sorovnoma_soni || 0) + 1; render(); HRG.toast('Rahmat! Fikringiz yuborildi');
      }, function (e) { send.disabled = false; send.textContent = 'Yuborish'; if (e.code === 'BAD_LINK' || e.code === 'REVOKED') fail(e); else err.textContent = e.message; });
    });
    return h('section', { class: 'xd-card xd-survey' }, h('h2', { text: task ? task.nomi : 'Qanday ketyapti?' }),
      h('p', { class: 'muted', text: "Ishga chiqqaningizga bir hafta bo'ldi. Tajribangizni 1 dan 5 gacha baholang." }), stars, ta, err, send);
  }

  /* ---------- Test ---------- */
  function openTest(task) {
    var ov = h('div', { class: 'xd-test', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Test' }, h('div', { class: 'xd-test-in' }, HRG.skeleton(2)));
    document.body.appendChild(ov); document.body.style.overflow = 'hidden';
    var timer = 0, cur = 0, answers = [], deadline = 0, qs = [], busy = false, finished = false;
    function guard(e) { if (!finished) { e.preventDefault(); e.returnValue = ''; } }
    window.addEventListener('beforeunload', guard);
    function close() { clearInterval(timer); window.removeEventListener('beforeunload', guard); ov.remove(); document.body.style.overflow = ''; render(); }
    function start() {
      api('obTestStart', { taskId: task.id }).then(function (r) {
        qs = r.savollar; answers = qs.map(function () { return null; }); cur = 0; deadline = Date.now() + r.qolgan_sek * 1000; finished = false;
        draw(r.test); timer = setInterval(tick, 500);
      }, function (e) {
        if (e.code === 'BAD_LINK' || e.code === 'REVOKED') { close(); fail(e); return; }
        HRG.clear(ov); ov.appendChild(h('div', { class: 'xd-test-in' }, h('div', { class: 'xd-card xd-result' }, h('h2', { text: "Testni boshlab bo'lmadi" }), h('p', { text: e.message }), HRG.btn('Yopish', 'primary', close))));
      });
    }
    function fmt(s) { s = Math.max(0, s); return HRG.p2(Math.floor(s / 60)) + ':' + HRG.p2(s % 60); }
    function tick() {
      var s = Math.ceil((deadline - Date.now()) / 1000), el = document.getElementById('xd-timer');
      if (el) { el.textContent = fmt(s); el.classList.toggle('low', s <= 60); }
      if (s <= 0 && !busy) { clearInterval(timer); HRG.toast('Vaqt tugadi. Javoblar yuborilmoqda…', 'warn'); submit(); }
    }
    function draw(test) {
      HRG.clear(ov);
      var q = qs[cur], last = cur === qs.length - 1;
      var dots = h('div', { class: 'xd-dots', role: 'group', 'aria-label': 'Savollar' }, qs.map(function (_, i) {
        return h('button', { type: 'button', class: (answers[i] != null ? 'ans ' : '') + (i === cur ? 'cur' : ''), 'aria-label': (i + 1) + '-savol' + (answers[i] != null ? ' (javob berilgan)' : ''), onclick: function () { cur = i; draw(test); } }, String(i + 1));
      }));
      var opts = h('div', { class: 'xd-opts', role: 'radiogroup', 'aria-label': q.q }, q.options.map(function (o, i) {
        return h('button', { type: 'button', role: 'radio', 'aria-checked': answers[cur] === i ? 'true' : 'false', class: 'xd-opt' + (answers[cur] === i ? ' on' : ''), onclick: function () { answers[cur] = i; draw(test); } }, h('i'), h('span', { text: o }));
      }));
      var nav = h('div', { class: 'xd-nav' },
        HRG.btn('← Oldingi', '', function () { cur--; draw(test); }, { disabled: cur === 0 ? true : null }),
        last ? HRG.btn('Yakunlash', 'primary', confirmFinish) : HRG.btn('Keyingi →', 'primary', function () { cur++; draw(test); }));
      ov.appendChild(h('div', { class: 'xd-test-top' }, h('h2', { text: test.nomi }), h('span', { class: 'xd-timer', id: 'xd-timer', 'aria-live': 'off', text: fmt(Math.ceil((deadline - Date.now()) / 1000)) }),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Testdan chiqish', onclick: leave }, '×')));
      ov.appendChild(h('div', { class: 'xd-test-in' }, h('div', { class: 'muted', text: (cur + 1) + ' / ' + qs.length + ' savol' }), dots, h('div', { class: 'xd-card' }, h('p', { class: 'xd-q', text: q.q }), h('div', { style: { height: '12px' } }), opts), nav));
    }
    function leave() {
      HRG.confirm('Testdan chiqish', "Chiqsangiz, vaqt davom etadi. Test tugamasdan qaytib kirsangiz, javoblaringiz saqlanmaydi. Urinish faqat yuborilganda hisoblanadi.", 'Chiqish', true).then(function (ok) { if (ok) close(); });
    }
    function confirmFinish() {
      var miss = answers.filter(function (a) { return a == null; }).length;
      if (!miss) { submit(); return; }
      HRG.confirm('Yakunlaysizmi?', miss + " ta savolga javob bermadingiz. Javobsiz savollar noto'g'ri hisoblanadi.", 'Yakunlash').then(function (ok) { if (ok) submit(); });
    }
    function submit() {
      if (busy) return; busy = true; clearInterval(timer);
      HRG.clear(ov); ov.appendChild(h('div', { class: 'xd-test-in' }, HRG.skeleton(2)));
      api('obTestSubmit', { taskId: task.id, answers: answers }).then(function (r) {
        finished = true; busy = false; if (r.task) Object.assign(task, r.task);
        result(r);
      }, function (e) {
        busy = false; finished = true;
        if (e.code === 'BAD_LINK' || e.code === 'REVOKED') { close(); fail(e); return; }
        HRG.clear(ov); ov.appendChild(h('div', { class: 'xd-test-in' }, h('div', { class: 'xd-card xd-result' }, h('h2', { text: 'Yuborib bo\'lmadi' }), h('p', { text: e.message }),
          h('div', { class: 'row-gap', style: { 'justify-content': 'center' } }, HRG.btn('Qayta yuborish', 'primary', function () { finished = false; submit(); }), HRG.btn('Yopish', 'ghost', close)))));
      });
    }
    function result(r) {
      HRG.clear(ov);
      var title = r.kech ? 'Vaqt tugadi' : r.otdi ? "Tabriklaymiz, testdan o'tdingiz!" : "Afsus, o'tish balliga yetmadingiz";
      var sub = r.kech ? 'Javoblar belgilangan vaqtdan keyin yuborildi. Bu urinish 0% deb hisoblandi.' : 'To\'g\'ri javoblar: ' + r.togri + ' / ' + r.jami + '. O\'tish bali: ' + r.otish_bali + '%.';
      var again = !r.otdi && r.qolgan_urinish > 0;
      ov.appendChild(h('div', { class: 'xd-test-in' }, h('div', { class: 'xd-card xd-result', role: 'status' },
        h('div', { class: 'xd-score ' + (r.otdi ? 'ok' : 'no'), text: r.ball + '%' }), h('h2', { text: title }), h('p', { text: sub }),
        h('p', { text: r.otdi ? 'Topshiriq bajarildi.' : (r.qolgan_urinish > 0 ? 'Qolgan urinishlar: ' + r.qolgan_urinish + '. Materialni qayta ko\'rib chiqing.' : 'Urinishlar tugadi. HR xodimiga murojaat qiling.') }),
        h('div', { class: 'row-gap', style: { 'justify-content': 'center' } }, again ? HRG.btn('Qayta urinish', 'primary', function () { HRG.clear(ov); ov.appendChild(h('div', { class: 'xd-test-in' }, HRG.skeleton(2))); busy = false; start(); }) : null, HRG.btn('Yopish', again ? 'ghost' : 'primary', close)))));
    }
    start();
  }

  window.XodimEski = { start: function () { TOKEN = String(window.XD_TOKEN || ''); DEMO = !!window.XD_DEMO; load(); } };
})();
