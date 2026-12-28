/* HR Group — nomzod oynasidagi «Suhbat» bo'limi: savollar ro'yxati va bandlar bo'yicha baholash. Har foydalanuvchi o'z baholashini yuritadi (nomzod + login),
   boshqalarniki faqat o'qiladi. Boshlang'ich savollar oxirgi AI hisobotdan olinadi; saqlangach bandlar baholashning o'zida qotadi. */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h;
  var MAX = 40;
  var XULOSA = [['tavsiya', 'Keyingi bosqichga tavsiya', 'ok'], ['oylash', "O'ylab ko'rish kerak", 'warn'], ['rad', 'Tavsiya etilmaydi', 'bad']];
  var drafts = {};   // login|nomzod_id -> saqlanmagan baholash (oyna yopilib qayta ochilsa yo'qolmaydi; sahifa yangilanguncha)

  function ballCls(b) { return b >= 70 ? 'ok' : b >= 50 ? 'warn' : 'bad'; }
  function xulosaOf(k) { return XULOSA.filter(function (x) { return x[0] === k; })[0] || null; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function key(s) { return HRG.norm(String(s || '').replace(/\s+/g, ' ').trim().slice(0, 500)); }
  function ser(e) { return JSON.stringify([e.items.map(function (x) { return [x.savol, x.kutilgan, x.manba, x.baho, String(x.izoh || '').trim()]; }), e.xulosa, String(e.izoh || '').trim()]); }
  function fromRec(r) { return { items: clone(r.bandlar || []), xulosa: r.xulosa || '', izoh: r.izoh || '' }; }
  function fromQ(q) { return { savol: q.savol, kutilgan: q.kutilgan, manba: 'ai', baho: null, izoh: '' }; }
  function mapQ(list) { return (list || []).map(function (x) { return { savol: String(x.savol || '').replace(/\s+/g, ' ').trim().slice(0, 500), kutilgan: String(x.izoh || '').replace(/\s+/g, ' ').trim().slice(0, 800) }; }).filter(function (x) { return x.savol; }); }
  // AI savollari + mos kelgan bandlarning baholari; qo'lda qo'shilganlar doim qoladi. keepRated: baholangan eski AI bandlari ham qoladi (saqlanmagan baholash uchun).
  function merge(items, q, keepRated) {
    var old = {}; items.forEach(function (x) { if (x.manba === 'ai') old[key(x.savol)] = x; });
    var next = q.map(function (a) { var p = old[key(a.savol)]; delete old[key(a.savol)]; var n = fromQ(a); if (p) { n.baho = p.baho; n.izoh = p.izoh; } return n; });
    var rest = items.filter(function (x) { return x.manba !== 'ai' || (keepRated && old[key(x.savol)] === x && (x.baho || x.izoh)); });
    return next.slice(0, Math.max(0, MAX - rest.length)).concat(rest).slice(0, MAX);
  }

  /* ---------- Umumiy ball (sinxronlashdagi yengil ro'yxatdan) ---------- */
  function avg(id) {
    var b = HRG.data.list('candint').filter(function (x) { return x.nomzod_id === id && typeof x.ball === 'number'; });
    return b.length ? { ball: Math.round(b.reduce(function (a, x) { return a + x.ball; }, 0) / b.length), n: b.length } : null;
  }
  function badge(id) {   // doskadagi karta uchun: «S 80»
    if (!HRG.perm('kanban.view')) return null;
    var a = avg(id); if (!a) return null;
    return h('span', { class: 'sh-badge ' + ballCls(a.ball), title: 'Suhbat bahosi: ' + a.ball + ' / 100 (' + a.n + ' ta baholash)', text: 'S ' + a.ball });
  }
  function light(r) { return { id: r.id, nomzod_id: r.nomzod_id, login: r.login, ism: r.ism, ball: r.ball, xulosa: r.xulosa, yangilangan: r.yangilangan }; }

  // o: {onChange()} — saqlangach yoki yangi ma'lumot kelgach (sarlavha nishoni, tab ko'rsatkichi). Qaytaradi: {el, setAi(savollar), fit()}
  function section(cand, o) {
    var id = cand.id, me = HRG.user().login, dk = me + '|' + id;
    var canWrite = HRG.perm('kanban.edit') && !HRG.coLock();
    var el = h('div', { class: 'sh' });
    var loading = true, fail = '', mine = null, others = [], aiQ = null, cur = { items: [], xulosa: '', izoh: '' }, base = ser(cur), saving = false, adding = false;
    var ui = {};   // yakun blokining yangilanadigan qismlari

    function initial() { return { items: (aiQ || []).slice(0, MAX).map(fromQ), xulosa: '', izoh: '' }; }
    function isDirty() { return ser(cur) !== base; }
    function track() {
      if (!canWrite) return;
      if (isDirty()) drafts[dk] = clone(cur); else delete drafts[dk];
      paintSum();
    }
    function fit() { HRG.$$('textarea.sh-note', el).forEach(grow); }
    function grow(t) { if (!t.offsetParent) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; }

    function load() {
      loading = true; fail = ''; draw();
      Promise.all([HRG.api('candint.list', { nomzod_id: id }), HRG.ai.questions(id).then(mapQ, function () { return null; })]).then(function (r) {
        var list = r[0] || [];
        loading = false; if (r[1]) aiQ = r[1];
        mine = list.filter(function (x) { return x.login === me; })[0] || null;
        others = canWrite ? list.filter(function (x) { return x.login !== me; }) : list;
        var saved = mine ? fromRec(mine) : initial(), d = canWrite ? drafts[dk] : null;
        cur = d ? clone(d) : saved; base = ser(saved);
        if (d && !mine && aiQ) cur.items = merge(cur.items, aiQ, true);   // hisobotni yuklab bo'lmasa qoralama o'zgarmaydi
        HRG.data.set('candint', HRG.data.list('candint').filter(function (x) { return x.nomzod_id !== id; }).concat(list.map(light)));
        draw(); o.onChange();
      }, function (e) { loading = false; fail = e.message || "Yuklab bo'lmadi."; draw(); });
    }
    // AI bo'limi yangi hisobot olganda: saqlanmagan baholashda savollar almashadi, saqlanganida «yangilash» taklifi chiqadi
    function setAi(list) {
      var q = mapQ(list);
      if (aiQ && JSON.stringify(q) === JSON.stringify(aiQ)) return;
      aiQ = q;
      if (loading || fail) return;
      if (!mine) {
        var clean = !isDirty();
        cur.items = clean ? initial().items : merge(cur.items, aiQ, true);
        base = ser(initial());
        if (!clean && canWrite) drafts[dk] = clone(cur);
      }
      draw();
    }
    function hasNew() {
      if (!mine || !aiQ || !aiQ.length) return false;
      var have = {}; cur.items.forEach(function (x) { have[key(x.savol)] = true; });
      return aiQ.some(function (q) { return !have[key(q.savol)]; });
    }
    function refreshAi() {
      HRG.confirm('AI savollarini yangilash', "Savollar oxirgi AI hisobotdagilarga almashtiriladi. Qo'lda qo'shilgan savollar va mos kelgan savollarning baholari saqlanadi, hisobotda yo'q AI savollari olib tashlanadi.", 'Yangilash').then(function (ok) {
        if (!ok) return;
        cur.items = merge(cur.items, aiQ, false); track(); draw();
      });
    }

    function save() {
      if (saving || !isDirty()) return;
      var sent = ser(cur), payload = { nomzod_id: id, bandlar: clone(cur.items), xulosa: cur.xulosa, izoh: cur.izoh.trim() };
      saving = true; paintSum();
      HRG.mutate('candint.save', payload).then(function (r) {
        saving = false; mine = r; base = ser(fromRec(r));
        var same = ser(cur) === sent;
        if (same) { cur = fromRec(r); delete drafts[dk]; } else drafts[dk] = clone(cur);
        HRG.data.upsert('candint', light(r));
        HRG.toast('Baholash saqlandi' + (typeof r.ball === 'number' ? ': ' + r.ball + ' / 100' : ''));
        if (same) draw(); else paintSum();
        o.onChange();
      }, function (e) { saving = false; paintSum(); HRG.toast(e.message, 'err'); });
    }

    /* ----- Chizish ----- */
    function scoreRow(it, i) {
      var row = h('div', { class: 'sh-seg', role: 'group', 'aria-label': (i + 1) + '-savol bahosi' });
      var btns = [1, 2, 3, 4, 5].map(function (n) {
        var b = h('button', { type: 'button', text: String(n), 'aria-label': n + ' ball', onclick: function () { it.baho = it.baho === n ? null : n; press(); track(); } });
        row.appendChild(b); return b;
      });
      function press() {
        row.className = 'sh-seg' + (it.baho ? ' v' + it.baho : '');
        btns.forEach(function (b, k) { b.setAttribute('aria-pressed', it.baho === k + 1 ? 'true' : 'false'); });
      }
      press();
      return row;
    }
    function itemEl(it, i) {
      var note = h('textarea', { class: 'sh-note', rows: 1, maxlength: 500, placeholder: 'Izoh (ixtiyoriy)', 'aria-label': (i + 1) + '-savolga izoh', oninput: function () { it.izoh = note.value; grow(note); track(); } });
      note.value = it.izoh || '';
      return h('li', { class: 'sh-item' },
        h('span', { class: 'sh-num', 'aria-hidden': 'true', text: String(i + 1) }),
        h('div', { class: 'sh-q' },
          h('div', { class: 'sh-q-top' }, h('p', { class: 'sh-savol', text: it.savol }),
            it.manba === 'qol' ? h('button', { type: 'button', class: 'sh-del', 'aria-label': (i + 1) + "-savolni o'chirish", title: "Savolni o'chirish", onclick: function () { cur.items.splice(i, 1); track(); draw(); } }, '×') : null),
          it.kutilgan ? h('p', { class: 'sh-exp', text: 'Kutiladigan javob: ' + it.kutilgan }) : null,
          h('div', { class: 'sh-rate' }, scoreRow(it, i), note)));
    }
    function addRow() {
      if (cur.items.length >= MAX) return h('p', { class: 'muted sh-lim', text: "Eng ko'pi " + MAX + ' ta savol.' });
      if (!adding) return h('button', { type: 'button', class: 'sh-add', onclick: function () { adding = true; draw(); var i = HRG.$('.sh-new input', el); if (i) i.focus(); } }, "+ Savol qo'shish");
      var inp = h('input', { type: 'text', maxlength: 500, placeholder: "O'z savolingizni yozing…", 'aria-label': 'Yangi savol' });
      function add() {
        var t = inp.value.replace(/\s+/g, ' ').trim(); if (!t) { inp.focus(); return; }
        cur.items.push({ savol: t, kutilgan: '', manba: 'qol', baho: null, izoh: '' }); adding = false; track(); draw();
        var b = HRG.$('.sh-add', el); if (b) b.focus();
      }
      function cancel() { adding = false; draw(); var b = HRG.$('.sh-add', el); if (b) b.focus(); }
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); add(); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); }   // oyna yopilib ketmasin
      });
      return h('div', { class: 'sh-new' }, inp, HRG.btn("Qo'shish", 'primary sm', add), HRG.btn('Bekor qilish', 'ghost sm', cancel));
    }
    function paintSum() {
      if (!ui.ball) return;
      var rated = cur.items.filter(function (x) { return x.baho; }), a = rated.length ? rated.reduce(function (s, x) { return s + x.baho; }, 0) / rated.length : null;
      var ball = a === null ? null : Math.round(a / 5 * 100), dirty = isDirty();
      ui.ball.textContent = ball === null ? "Hali baho yo'q" : String(ball);
      ui.score.className = 'sh-score ' + (ball === null ? 'none' : ballCls(ball));
      ui.fill.style.width = (ball || 0) + '%';
      ui.count.textContent = rated.length + ' / ' + cur.items.length;
      ui.avg.textContent = a === null ? '—' : HRG.fmtNum(a) + ' / 5';
      XULOSA.forEach(function (x, i) { ui.opts[i].setAttribute('aria-pressed', cur.xulosa === x[0] ? 'true' : 'false'); });
      ui.state.textContent = dirty ? "Saqlanmagan o'zgarish bor" : (mine ? 'Saqlangan: ' + HRG.fmtDateTime(mine.yangilangan) : 'Hali saqlanmagan');
      ui.state.className = 'sh-state' + (dirty ? ' dirty' : '');
      ui.save.disabled = saving || !dirty;
      ui.save.textContent = saving ? 'Saqlanmoqda…' : 'Baholashni saqlash';
    }
    function sumEl() {
      ui.ball = h('b'); ui.fill = h('i'); ui.count = h('b'); ui.avg = h('b');
      ui.score = h('div', { class: 'sh-score' }, ui.ball, h('span', { text: '/ 100' }));
      ui.opts = XULOSA.map(function (x) { return h('button', { type: 'button', class: 'sh-opt t-' + x[2], 'aria-pressed': 'false', onclick: function () { cur.xulosa = cur.xulosa === x[0] ? '' : x[0]; track(); } }, h('i', { 'aria-hidden': 'true' }), h('span', { text: x[1] })); });
      var note = h('textarea', { rows: 3, maxlength: 2000, placeholder: "Suhbat bo'yicha umumiy fikringiz…", 'aria-label': 'Umumiy izoh', oninput: function () { cur.izoh = note.value; track(); } });
      note.value = cur.izoh;
      ui.state = h('p', { class: 'sh-state', role: 'status' });
      ui.save = HRG.btn('Baholashni saqlash', 'primary', save);
      return h('aside', { class: 'sh-sum', 'aria-label': 'Yakun' },
        h('h4', { text: 'Yakun' }), ui.score, h('div', { class: 'sh-bar', 'aria-hidden': 'true' }, ui.fill),
        h('dl', { class: 'sh-stats' }, h('dt', { text: 'Baholangan savollar' }), h('dd', null, ui.count), h('dt', { text: "O'rtacha baho" }), h('dd', null, ui.avg)),
        h('div', { class: 'sh-label', text: 'Xulosa' }), h('div', { class: 'sh-opts', role: 'group', 'aria-label': 'Xulosa' }, ui.opts),
        h('div', { class: 'sh-label', text: 'Umumiy izoh' }), note, h('div', { class: 'sh-save' }, ui.state, ui.save));   // saqlash tugmasi past ekranda ham ko'rinib turadi
    }
    // Boshqa baholovchining (yoki faqat o'qiydigan foydalanuvchi uchun hammaning) yozuvi
    function otherEl(r) {
      var x = xulosaOf(r.xulosa), list = r.bandlar || [];
      return h('details', { class: 'sh-other' },
        h('summary', null, h('span', { class: 'avatar xs', text: HRG.initials(r.ism || r.login) }),
          h('span', { class: 'sh-who' }, h('b', { text: r.ism || r.login }), h('small', { class: 'muted', text: HRG.fmtDateTime(r.yangilangan) })),
          x ? HRG.badge(x[1], x[2]) : null,
          typeof r.ball === 'number' ? h('span', { class: 'sh-badge ' + ballCls(r.ball), text: r.ball + ' / 100' }) : HRG.badge('Ballsiz')),
        h('div', { class: 'sh-other-b' },
          r.izoh ? h('p', { class: 'sh-gen', text: r.izoh }) : null,
          list.length ? h('ol', null, list.map(function (b) {
            return h('li', null, h('div', null, h('p', { text: b.savol }), b.izoh ? h('small', { class: 'muted', text: b.izoh }) : null), h('span', { class: 'sh-mark' + (b.baho ? ' v' + b.baho : ''), title: b.baho ? b.baho + ' / 5' : 'Baholanmagan', text: b.baho ? String(b.baho) : '—' }));
          })) : h('p', { class: 'muted', text: 'Bandlar yo\'q.' })));
    }
    function othersEl() {
      if (!others.length) return null;
      return h('section', { class: 'sh-others' }, h('h4', { text: canWrite ? 'Boshqa baholashlar' : 'Baholashlar' }), others.map(otherEl));
    }
    function draw() {
      var at = el.contains(document.activeElement) ? document.activeElement : null;
      HRG.clear(el); ui = {};
      el.className = 'sh' + (canWrite && !loading && !fail ? ' edit' : '');
      if (loading) { el.appendChild(HRG.skeleton(3)); return; }
      if (fail) { el.appendChild(h('div', { class: 'card err-box' }, h('p', { text: fail }), HRG.btn('Qayta urinish', 'sm', load))); return; }
      if (!canWrite) {
        el.appendChild(h('p', { class: 'muted ro-note', text: "Suhbatni baholash huquqi yo'q (faqat ko'rish)." }));
        if (others.length) el.appendChild(othersEl());
        else if (aiQ && aiQ.length) el.appendChild(h('section', null, h('h4', { text: 'Suhbat savollari (AI)' }), h('ol', { class: 'sh-list' }, aiQ.map(function (q, i) {
          return h('li', { class: 'sh-item' }, h('span', { class: 'sh-num', text: String(i + 1) }), h('div', { class: 'sh-q' }, h('p', { class: 'sh-savol', text: q.savol }), q.kutilgan ? h('p', { class: 'sh-exp', text: 'Kutiladigan javob: ' + q.kutilgan }) : null));
        }))));
        else el.appendChild(HRG.empty('Hali baholash yo\'q', 'Suhbat o\'tkazilgach, baholashlar shu yerda ko\'rinadi.'));
        return;
      }
      if (hasNew()) el.appendChild(h('div', { class: 'notice sh-new-ai' }, h('span', { text: 'AI hisobot yangilangan: yangi savollar bor.' }), HRG.btn('AI savollarini yangilash', 'sm', refreshAi)));
      var main = h('div', { class: 'sh-main' });
      if (cur.items.length) main.appendChild(h('ol', { class: 'sh-list' }, cur.items.map(itemEl)));
      else main.appendChild(h('div', { class: 'sh-empty' }, h('p', { class: 'empty-t', text: 'Savollar hali yo\'q' }), h('p', { class: 'muted', text: "Avval AI analiz qiling: savollar shu yerda chiqadi. O'z savolingizni hoziroq qo'shishingiz ham mumkin." })));
      main.appendChild(addRow());
      el.appendChild(h('div', { class: 'sh-grid' }, main, sumEl(), othersEl()));
      paintSum(); fit();
      if (at && !el.contains(document.activeElement)) { var p = el.closest('.nz'); if (p) p.focus({ preventScroll: true }); }   // qayta chizishda fokus oynadan chiqib ketmasin
    }

    load();
    return { el: el, setAi: setAi, fit: fit };
  }

  HRG.suhbat = { section: section, avg: avg, badge: badge, ballCls: ballCls };
})();
