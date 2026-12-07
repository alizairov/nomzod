/* HR Group — HR ish muhiti: Vazifalar kanbani va Xodimlar ro'yxati */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h;
  var TASK_COLOR = { qilinadi: '#6B7C93', jarayonda: '#4F7FD9', tekshiruvda: '#E3A12F', bajarildi: '#1F9D55' };
  var PRIO = { 'Shoshilinch': 'bad', 'Yuqori': 'warn', 'Oddiy': 'info', 'Past': '' };

  /* ================= VAZIFALAR ================= */
  var TF = { mine: false, q: '', masul: '' }, tasks = [], tboard = null;
  function tFiltered() {
    var q = HRG.norm(TF.q), me = HRG.user().login;
    return tasks.filter(function (t) {
      if (!HRG.coOk(t.kompaniya)) return false;
      if (TF.mine && t.masul !== me) return false;
      if (TF.masul && t.masul !== TF.masul) return false;
      return !q || HRG.norm([t.sarlavha, t.tavsif, t.bogliq].join(' ')).indexOf(q) >= 0;
    });
  }
  function tRefresh() { if (tboard) tboard.refresh(tFiltered()); }
  function taskCard(t) {
    var T = HRG.today(), over = t.muddat && t.holat !== 'bajarildi' && t.muddat < T, soon = t.muddat && t.holat !== 'bajarildi' && !over && HRG.dayDiff(T, t.muddat) <= 2;
    return h('article', { class: 'k-card task' + (over ? ' overdue' : ''), 'aria-label': t.sarlavha },
      h('div', { class: 'kc-top' }, t.kompaniya ? HRG.coDot(t.kompaniya) : null, h('b', { class: 'kc-name', text: t.sarlavha })),
      t.bogliq ? h('div', { class: 'kc-pos' }, h('span', { class: 'chip', text: t.bogliq })) : null,
      h('div', { class: 'kc-foot' }, HRG.badge(t.ustuvorlik, PRIO[t.ustuvorlik] || ''),
        t.muddat ? h('span', { class: 'due' + (over ? ' bad' : soon ? ' warn' : ''), title: 'Muddat', text: HRG.fmtDate(t.muddat).slice(0, 5) + (over ? ' · kechikkan' : '') }) : null,
        t.masul ? h('span', { class: 'avatar xs', title: HRG.userName(t.masul), text: HRG.initials(HRG.userName(t.masul)) }) : null));
  }
  var tmpT = 0;
  function isTmp(t) { return t && String(t.id).indexOf('tmp-') === 0; }
  function tMove(t, to, idx) {
    if (isTmp(t)) { HRG.toast("Vazifa hali saqlanmoqda. Bir ozdan keyin urinib ko'ring.", 'warn'); return Promise.resolve(); }
    tasks = HRG.data.list('tasks');
    var snap = HRG.data.snapshot(['tasks']);
    var col = tasks.filter(function (x) { return x.holat === to && x !== t; }).sort(function (a, b) { return a.tartib - b.tartib; });
    t.holat = to; idx = Math.max(0, Math.min(col.length, idx == null ? col.length : idx)); col.splice(idx, 0, t); col.forEach(function (x, i) { x.tartib = i + 1; });
    HRG.data.touch(); tRefresh();                                  // darhol
    return HRG.mutate('tasks.move', { id: t.id, holat: to, tartib: idx }).then(function (n) {
      var ch = n.changed || []; delete n.changed;
      HRG.data.settle('tasks', [n].concat(ch)); tRefresh();        // server javobi omborga (qayta yuklash yo'q)
    }, function (e) { HRG.data.restore(snap); tRefresh(); HRG.toast(e.message, 'err'); });
  }
  function openTask(t, preset, errMsg) {
    if (isTmp(t)) { HRG.toast("Vazifa hali saqlanmoqda. Bir ozdan keyin urinib ko'ring.", 'warn'); return; }
    var boot = HRG.state.boot, isNew = !t, ro = !HRG.perm('task.edit'), d = t ? JSON.parse(JSON.stringify(t)) : Object.assign({ sarlavha: '', tavsif: '', masul: HRG.user().login, muddat: '', ustuvorlik: 'Oddiy', kompaniya: HRG.state.company !== 'all' ? HRG.state.company : '', bogliq: '', holat: 'qilinadi' }, preset || {});
    var dr = HRG.drawer({ title: isNew ? 'Yangi vazifa' : 'Vazifa', subtitle: isNew ? '' : d.id });
    var title = h('input', { type: 'text', maxlength: 160, value: d.sarlavha }), desc = h('textarea', { rows: 4, maxlength: 3000 }); desc.value = d.tavsif || '';
    var masul = HRG.select([{ value: '', label: '— tanlanmagan —' }].concat(boot.users.map(function (u) { return { value: u.login, label: u.ism }; })), d.masul);
    var due = h('input', { type: 'date', value: d.muddat || '' }), pr = HRG.select(boot.priorities, d.ustuvorlik);
    var co = HRG.select([{ value: '', label: 'Umumiy' }, { value: 'savod', label: HRG.CO.savod.full }, { value: 'avto', label: HRG.CO.avto.full }], d.kompaniya);
    var link = h('input', { type: 'text', maxlength: 200, value: d.bogliq || '', placeholder: 'Masalan: VS-0003 yoki xodim ismi' });
    var st = HRG.select(boot.taskStatuses.map(function (s) { return { value: s.key, label: s.label }; }), d.holat);
    var err = h('div', { class: 'form-err', role: 'alert', text: errMsg || '' });
    dr.body.appendChild(h('div', { class: 'form-grid' }, HRG.field('Sarlavha', title, { req: true, wide: true }), HRG.field('Tavsif', desc, { wide: true }), HRG.field("Mas'ul", masul), HRG.field('Muddat', due), HRG.field('Ustuvorlik', pr), HRG.field('Kompaniya', co), HRG.field("Bog'liq (xodim / vakansiya)", link, { wide: true }), isNew ? null : HRG.field("Holat (mobil uchun: bosqichga o'tkazish)", st, { wide: true })));
    dr.body.appendChild(err);
    if (ro) { HRG.$$('input,select,textarea', dr.body).forEach(function (x) { x.disabled = true; }); dr.body.appendChild(h('p', { class: 'muted ro-note', text: "Sizda vazifani tahrirlash huquqi yo'q (faqat ko'rish)." })); }
    var save = HRG.btn('Saqlash', 'primary', function () {
      err.textContent = ''; if (title.value.trim().length < 2) { err.textContent = 'Sarlavhani kiriting.'; title.focus(); return; }
      var o = { id: d.id, sarlavha: title.value, tavsif: desc.value, masul: masul.value, muddat: due.value, ustuvorlik: pr.value, kompaniya: co.value, bogliq: link.value }; if (isNew) delete o.id;
      var now = new Date().toISOString(), local = Object.assign({}, o, { sarlavha: o.sarlavha.trim(), yangilangan: now });
      tasks = HRG.data.list('tasks');
      if (isNew) {                                                // vaqtinchalik ID bilan darhol doskada
        var tmp = Object.assign({ id: 'tmp-' + (++tmpT), yaratilgan: now, holat: 'qilinadi', yaratgan: HRG.user().login,
          tartib: tasks.filter(function (x) { return x.holat === 'qilinadi'; }).length + 1 }, local);
        HRG.data.upsert('tasks', tmp); tRefresh(); dr.close();
        HRG.mutate('tasks.save', { task: o }).then(function (n) {
          HRG.data.remove('tasks', tmp.id); HRG.data.upsert('tasks', n); tRefresh(); HRG.toast("Vazifa qo'shildi");
        }, function (e) { HRG.data.remove('tasks', tmp.id); tRefresh(); HRG.toast(e.message, 'err'); openTask(null, Object.assign({}, o), e.message); });
        return;
      }
      var cur = tasks.filter(function (x) { return x.id === d.id; })[0]; if (!cur) { err.textContent = 'Vazifa topilmadi.'; return; }
      var prev = JSON.parse(JSON.stringify(cur)), wantSt = st.value;
      delete local.id; Object.assign(cur, local); HRG.data.touch(); tRefresh(); dr.close();
      HRG.mutate('tasks.save', { task: o }).then(function (n) {
        HRG.data.settle('tasks', [n]); tRefresh(); HRG.toast('Saqlandi');
        var live = HRG.data.list('tasks').filter(function (x) { return x.id === n.id; })[0];
        if (live && wantSt !== live.holat) return tMove(live, wantSt, null);
      }, function (e) { HRG.data.upsert('tasks', prev); tRefresh(); HRG.toast(e.message, 'err'); openTask(Object.assign({}, prev, local), null, e.message); });
    });
    if (!ro) dr.foot.appendChild(save);
    if (!isNew && !ro) dr.foot.appendChild(HRG.btn("O'chirish", 'danger ghost', function () {
      HRG.confirm("Vazifani o'chirish", '«' + d.sarlavha + '» o\'chiriladi.', "O'chirish", true).then(function (ok) {
        if (!ok) return;
        var snap = HRG.data.snapshot(['tasks']);
        HRG.data.remove('tasks', d.id); tasks = HRG.data.list('tasks'); tRefresh(); dr.close();
        HRG.mutate('tasks.delete', { id: d.id }).then(function () { HRG.toast("O'chirildi"); }, function (e) { HRG.data.restore(snap); tRefresh(); HRG.toast(e.message, 'err'); });
      });
    }));
  }
  HRG.views.vazifalar = {
    render: function (root, tok) {
      var canEdit = HRG.perm('task.edit'), seeAll = HRG.perm('task.all'), add = null;
      if (canEdit) { add = HRG.btn("Vazifa qo'shish", 'primary', function () { openTask(null); }); add.prepend(HRG.icon('plus', 16)); }
      root.appendChild(HRG.pageHead('Vazifalar', !seeAll ? "Sizga biriktirilgan yoki siz yaratgan vazifalar" : 'HR bo\'limi ichki vazifalari', add));
      var bar = h('div', { class: 'filters' }), area = h('div', { class: 'board-area' }, HRG.skeleton(4));
      root.appendChild(bar); root.appendChild(area);
      HRG.data.get('tasks').then(function (l) {
        if (HRG.stale(tok)) return; tasks = l;
        var q = h('input', { type: 'search', placeholder: 'Qidirish…', value: TF.q, 'aria-label': 'Qidirish', oninput: HRG.debounce(function (e) { TF.q = e.target.value; tRefresh(); }, 150) });
        var mine = h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: TF.mine ? true : null, onchange: function (e) { TF.mine = e.target.checked; tRefresh(); } }), ' Mening vazifalarim');
        bar.appendChild(q); bar.appendChild(mine);
        if (seeAll) bar.appendChild(HRG.select([{ value: '', label: "Barcha mas'ullar" }].concat(HRG.state.boot.users.map(function (u) { return { value: u.login, label: u.ism }; })), TF.masul, { 'aria-label': "Mas'ul", onchange: function (e) { TF.masul = e.target.value; tRefresh(); } }));
        tboard = HRG.board({
          columns: HRG.state.boot.taskStatuses.map(function (s) { return { key: s.key, label: s.label, color: TASK_COLOR[s.key] }; }),
          colOf: function (t) { return t.holat; }, id: function (t) { return t.id; }, sort: function (a, b) { return a.tartib - b.tartib; },
          card: taskCard, onOpen: openTask, emptyText: "Vazifa yo'q", onMove: tMove, readonly: !canEdit
        });
        HRG.clear(area); area.appendChild(tboard.el); tRefresh();
      }, function (e) { if (!HRG.stale(tok)) { HRG.clear(area); area.appendChild(HRG.errBox(e)); } });
    }
  };

  /* ================= XODIMLAR ================= */
  var EF = { q: '', tur: '', filial: '', bolim: '', lavozim: '', moslash: '', holat: '', sort: 'fio', dir: 1, page: 1 }, emps = [], eBox = null;
  var HST = { 'Faol': 'ok', "Ta'tilda": 'info', 'Dekretda': 'violet', 'Ishdan ketgan': 'bad' };
  var PAGE = 100;
  // Ustoz: lavozim nomida o'qituvchi / ustoz / instruktor / muallim / mentor / repetitor / teacher bo'lsa (rahbar, metodist emas)
  var USTOZ_RE = /(o'?qituvchi|ustoz|instrukt|muallim|mudarris|repetitor|mentor|teacher|tutor|преподав|учитель|инструкт)/, NOT_USTOZ_RE = /(rahbar|boshlig|mudir|direktor|menejer|metodist|koordinator)/;
  function isUstoz(e) { var l = HRG.norm(e.lavozim); return USTOZ_RE.test(l) && !NOT_USTOZ_RE.test(l); }
  HRG.isUstoz = isUstoz;
  // Standartlash (serverdagi empOut_): bolim/lavozim/filial — tuzilmadagi standart nom (moslashmasa asl matn), *_asl — anketada yozilgani, *_ok — moslashganmi.
  // Eski server (maydonlar yo'q) bo'lsa — hammasi moslashgan deb hisoblanadi.
  var UNM = { lavozim: 'Tuzilmadagi lavozimga moslanmagan', bolim: "Tuzilmadagi bo'limga moslanmagan", filial: 'Tuzilmadagi filialga moslanmagan' };
  function bad(e, k) { return !!e[k + '_asl'] && e[k + '_ok'] === false; }
  function unmatched(e) { return bad(e, 'lavozim') || bad(e, 'bolim') || bad(e, 'filial'); }
  function aslOf(e, k) { return e[k + '_asl'] != null ? e[k + '_asl'] : e[k]; }
  function staj(e) { return HRG.monthsBetween(e.kirgan, e.ish_holati === 'Ishdan ketgan' && e.ketgan_sana ? e.ketgan_sana : null); }
  function eFiltered() {
    var q = HRG.norm(EF.q);
    var l = emps.filter(function (e) {
      if (!HRG.coOk(e.companies)) return false;
      if (EF.tur === 'ustoz' && !isUstoz(e)) return false;
      if (EF.tur === 'boshqa' && isUstoz(e)) return false;
      if (EF.filial && e.filial !== EF.filial) return false;
      if (EF.bolim && e.bolim !== EF.bolim) return false;
      if (EF.lavozim && e.lavozim !== EF.lavozim) return false;
      if (EF.moslash === 'bad' && !unmatched(e)) return false;
      if (EF.holat && e.ish_holati !== EF.holat) return false;
      return !q || HRG.norm([e.fio, e.telefon, e.lavozim, e.lavozim_asl, e.telegram].join(' ')).indexOf(q) >= 0;
    });
    var k = EF.sort, dir = EF.dir;
    l.sort(function (a, b) {
      var x, y;
      if (k === 'yosh') { x = HRG.age(a.tugilgan) || 0; y = HRG.age(b.tugilgan) || 0; } else if (k === 'staj') { x = staj(a) || 0; y = staj(b) || 0; } else { x = HRG.norm(a[k]); y = HRG.norm(b[k]); }
      return (x < y ? -1 : x > y ? 1 : 0) * dir;
    });
    return l;
  }
  function eRender() {
    if (!eBox) return;
    var list = eFiltered(), shown = list.slice(0, EF.page * PAGE); HRG.clear(eBox);
    var cnt = document.getElementById('em-count'); if (cnt) cnt.textContent = list.length + ' ta xodim';
    if (!list.length) { eBox.appendChild(HRG.empty('Xodim topilmadi', "Filtrni o'zgartirib ko'ring.")); return; }
    var cols = [['fio', 'F.I.Sh'], ['kompaniya', 'Kompaniya'], ['filial', 'Filial'], ['bolim', "Bo'lim"], ['lavozim', 'Lavozim'], ['yosh', 'Yosh'], ['staj', 'Staj'], ['ish_holati', 'Ish holati'], ['telefon', 'Telefon']];
    var tb = h('tbody');
    shown.forEach(function (e) {
      var tr = h('tr', { class: 'clickable', tabindex: '0', 'aria-label': e.fio }); var open = function () { openEmp(e); };
      tr.addEventListener('click', function (ev) { if (ev.target.tagName !== 'A') open(); }); tr.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') open(); });
      tr.appendChild(h('td', null, h('b', { text: e.fio.split(' ').slice(0, 2).join(' ') })));
      tr.appendChild(h('td', null, HRG.coChips(e.companies))); tr.appendChild(stdCell(e, 'filial')); tr.appendChild(stdCell(e, 'bolim')); tr.appendChild(stdCell(e, 'lavozim'));
      tr.appendChild(h('td', { class: 'n', text: e.tugilgan ? String(HRG.age(e.tugilgan)) : '—' })); tr.appendChild(h('td', { class: 'nowrap', text: HRG.fmtTenure(staj(e)) }));
      tr.appendChild(h('td', null, HRG.badge(e.ish_holati, HST[e.ish_holati] || '')));
      tr.appendChild(h('td', { class: 'nowrap' }, HRG.telHref(e.telefon) ? h('a', { href: HRG.telHref(e.telefon), text: e.telefon }) : e.telefon));
      tb.appendChild(tr);
    });
    var head = h('tr', null, cols.map(function (c) {
      var sortable = ['fio', 'yosh', 'staj', 'filial', 'bolim', 'lavozim'].indexOf(c[0]) >= 0, on = EF.sort === c[0];
      var th = h('th', { class: c[0] === 'yosh' ? 'n' : '', 'aria-sort': on ? (EF.dir > 0 ? 'ascending' : 'descending') : null });
      if (sortable) th.appendChild(h('button', { type: 'button', class: 'th-btn' + (on ? ' on' : ''), onclick: function () { if (EF.sort === c[0]) EF.dir = -EF.dir; else { EF.sort = c[0]; EF.dir = 1; } eRender(); } }, c[1] + (on ? (EF.dir > 0 ? ' ↑' : ' ↓') : '')));
      else th.textContent = c[1];
      return th;
    }));
    eBox.appendChild(h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, head), tb)));
    if (shown.length < list.length) eBox.appendChild(h('div', { class: 'more' }, HRG.btn('Yana ko\'rsatish (' + (list.length - shown.length) + ')', '', function () { EF.page++; eRender(); })));
  }
  // Standart nom + (asl yozuv boshqacha bo'lsa) ostida kichik kulrang «anketada: …»; moslashmagan bo'lsa sariq ⚠
  function stdCell(e, k) {
    var std = e[k], asl = e[k + '_asl'], td = h('td');
    td.appendChild(document.createTextNode(std || ''));
    if (bad(e, k)) td.appendChild(h('span', { class: 'emp-warn', title: UNM[k], 'aria-label': UNM[k], text: ' ⚠' }));
    if (asl && asl !== std) td.appendChild(h('div', { class: 'emp-asl', title: 'Anketada yozilgan: ' + asl, text: 'anketada: ' + asl }));
    return td;
  }
  function exportCsv() {
    var list = eFiltered();
    var head = ['№', 'F.I.Sh', 'Jinsi', "Tug'ilgan sana", 'Yosh', 'Telefon', 'Telegram', 'Yashash tumani', 'Oilaviy holati', 'Farzandlar soni', 'Talaba', 'Kompaniya', 'Filial', "Bo'lim", 'Lavozim', 'Ishga kirgan sana', 'Staj', 'Ish kunlari', 'Ish vaqti', 'Tushlik vaqti', 'Ish holati', 'Ketgan sana', 'Sabab', 'HR izohi', 'Filial (anketada)', "Bo'lim (anketada)", 'Lavozim (anketada)'];
    var rows = list.map(function (e) { return [e.num, e.fio, e.jins, HRG.fmtDate(e.tugilgan), e.tugilgan ? HRG.age(e.tugilgan) : '', e.telefon, e.telegram, e.tuman, e.oilaviy, e.farzand, e.talaba, e.kompaniya, e.filial, e.bolim, e.lavozim, HRG.fmtDate(e.kirgan), HRG.fmtTenure(staj(e)), e.kunlar, e.vaqt, e.tushlik, e.ish_holati, e.ketgan_sana ? HRG.fmtDate(e.ketgan_sana) : '', e.sabab, e.hr_izohi, aslOf(e, 'filial'), aslOf(e, 'bolim'), aslOf(e, 'lavozim')]; });
    HRG.download('xodimlar-' + HRG.today() + '.csv', '﻿' + HRG.toCsv([head].concat(rows)), 'text/csv;charset=utf-8');
    HRG.toast(list.length + ' ta xodim yuklab olindi');
  }
  function openEmp(e) {
    var dr = HRG.drawer({ title: e.fio, subtitle: e.lavozim + ' · ' + e.filial }), ro = !HRG.perm('emp.edit');
    var hs = HRG.select(HRG.state.boot.empStatuses, e.ish_holati, { id: 'em-h' }), gone = h('input', { type: 'date', value: e.ketgan_sana || '', id: 'em-g' }), why = h('input', { type: 'text', maxlength: 300, value: e.sabab || '' });
    var note = h('textarea', { rows: 3, maxlength: 2000 }); note.value = e.hr_izohi || '';
    var goneF = HRG.field('Ketgan sana', gone, { req: true }), whyF = HRG.field('Ketish sababi', why);
    function vis() { var l = hs.value === 'Ishdan ketgan'; goneF.style.display = whyF.style.display = l ? '' : 'none'; if (l && !gone.value) gone.value = HRG.today(); }
    hs.addEventListener('change', vis); vis();
    var err = h('div', { class: 'form-err', role: 'alert' });
    dr.body.appendChild(h('div', { class: 'box-hr' }, h('h4', { text: 'HR holati' }), h('div', { class: 'form-grid' }, HRG.field('Ish holati', hs), goneF, whyF, HRG.field('HR izohi', note, { wide: true })), err, h('p', { class: 'muted', text: "Bu ma'lumot «HR Group — Platforma» jadvalida saqlanadi. Anketa jadvaliga yozilmaydi." })));
    if (ro) { HRG.$$('input,select,textarea', dr.body).forEach(function (x) { x.disabled = true; }); dr.body.appendChild(h('p', { class: 'muted ro-note', text: "Sizda xodim holatini o'zgartirish huquqi yo'q (faqat ko'rish)." })); }
    var yosh = e.tugilgan ? HRG.age(e.tugilgan) : null;
    dr.body.appendChild(h('h4', { class: 'sec-sm', text: "Shaxsiy ma'lumotlar" }));
    dr.body.appendChild(dl2([['Jinsi', e.jins], ["Tug'ilgan sana", e.tugilgan ? HRG.fmtDate(e.tugilgan) + (yosh != null ? ' (' + yosh + ' yosh)' : '') : ''], ['Telefon', e.telefon, HRG.telHref(e.telefon)], ['Telegram', e.telegram, HRG.tgHref(e.telegram)], ['Yashash tumani', e.tuman], ['Oilaviy holati', e.oilaviy], ['Farzandlar soni', e.farzand], ['Talaba', e.talaba]]));
    dr.body.appendChild(h('h4', { class: 'sec-sm', text: 'Ish ma\'lumotlari' }));
    dr.body.appendChild(dl2([['Kompaniya', e.kompaniya], ['Filial', e.filial], ["Bo'lim", e.bolim], ['Lavozim', e.lavozim], ['Ishga kirgan sana', HRG.fmtDate(e.kirgan) + ' (staj: ' + HRG.fmtTenure(staj(e)) + ')'], ['Ish kunlari', e.kunlar], ['Ish vaqti', e.vaqt], ['Tushlik vaqti', e.tushlik], ['Grafik izohi', e.grafik], ['Anketa yuborilgan', HRG.fmtDate(e.yuborilgan)]]));
    if (e.lavozim_asl != null) {
      dr.body.appendChild(h('div', { class: 'emp-asl-box' }, h('b', { text: 'Anketada yozilgan: ' }),
        'Filial ', h('i', { text: e.filial_asl || '—' }), bad(e, 'filial') ? h('span', { class: 'emp-warn', title: UNM.filial, text: ' ⚠' }) : null, ", Bo'lim ", h('i', { text: e.bolim_asl || '—' }), bad(e, 'bolim') ? h('span', { class: 'emp-warn', title: UNM.bolim, text: ' ⚠' }) : null,
        ', Lavozim ', h('i', { text: e.lavozim_asl || '—' }), bad(e, 'lavozim') ? h('span', { class: 'emp-warn', title: UNM.lavozim, text: ' ⚠' }) : null,
        h('div', { class: 'muted', text: unmatched(e) ? "Tuzilmadagi nomga moslanmagan qismlar bor: «Nomlarni standartlash» orqali moslang." : "Platformada standart (tuzilmadagi) nom ko'rsatiladi; anketa jadvaliga hech narsa yozilmaydi." })));
    }
    var save = HRG.btn('Saqlash', 'primary', function () {
      err.textContent = ''; if (hs.value === 'Ishdan ketgan' && !gone.value) { err.textContent = 'Ketgan sanani kiriting.'; return; }
      var patch = { ish_holati: hs.value, ketgan_sana: hs.value === 'Ishdan ketgan' ? gone.value : '', sabab: why.value, hr_izohi: note.value };
      var prev = { ish_holati: e.ish_holati, ketgan_sana: e.ketgan_sana, sabab: e.sabab, hr_izohi: e.hr_izohi };
      Object.assign(e, patch); HRG.data.touch(); eRender(); dr.close();                  // darhol
      HRG.mutate('employees.updateStatus', { key: e.key, ish_holati: hs.value, ketgan_sana: gone.value, sabab: why.value, hr_izohi: note.value }).then(function (r) {
        if (r && r.fio) HRG.data.upsert('employees', r, 'key'); else Object.assign(e, r);    // server qaytargan to'liq xodim yozuvi
        emps = HRG.data.list('employees'); eRender(); HRG.toast('Saqlandi');
      }, function (ex) { Object.assign(e, prev); HRG.data.touch(); eRender(); HRG.toast(ex.message, 'err'); });
    });
    if (!ro) dr.foot.appendChild(save);
  }
  function dl2(rows) {
    return h('dl', { class: 'dl' }, rows.filter(function (r) { return r[1] !== '' && r[1] != null && r[1] !== '—'; }).map(function (r) {
      return [h('dt', { text: r[0] }), h('dd', null, r[2] ? h('a', { href: r[2], target: r[2].indexOf('http') === 0 ? '_blank' : null, rel: 'noopener noreferrer', text: String(r[1]) }) : String(r[1]))];
    }));
  }
  /* ---------- Nomlarni standartlash (HR: org.edit) ----------
     Xodimlar anketasidagi (o'zlari yozgan, xatolari bilan) lavozim / bo'lim / filial matnlari kompaniya bo'yicha unikal ro'yxatda chiqadi;
     har biri tuzilmadagi yozuvga bog'lanadi (server: orgMapName — yozuvning «Muqobil nomlar»iga qo'shiladi). Anketa jadvaliga hech narsa yozilmaydi. */
  var SD = { kind: 'lavozim', only: null }, SKINDS = [['lavozim', 'Lavozimlar'], ['bolim', "Bo'limlar"], ['filial', 'Filiallar']];
  var SDATA = { lavozim: 'orgLav', bolim: 'orgBol', filial: 'orgFil' };
  function nkey(kind, t) { return kind === 'filial' ? HRG.filial.key(t) : HRG.nameKey(t); }
  // Kompaniya bo'yicha unikal matnlar (kalit bo'yicha guruhlangan). Bo'lim: faqat lavozimi moslashmagan xodimlar hisobga olinadi (lavozim moslashsa, bo'lim lavozimdan olinadi).
  function stdGroups(kind) {
    var map = {}, list = [];
    emps.forEach(function (e) {
      var asl = aslOf(e, kind); if (!asl) return;
      (e.companies || []).forEach(function (co) {
        if (!HRG.coOk([co])) return;
        if (kind === 'bolim' && HRG.filial.resolveName('lavozim', co, aslOf(e, 'lavozim'))) return;
        var key = nkey(kind, asl); if (!key) return;
        var gk = co + '|' + key, g = map[gk];
        if (!g) { g = map[gk] = { co: co, key: key, vars: {}, n: 0 }; list.push(g); }
        g.vars[asl] = (g.vars[asl] || 0) + 1; g.n++;
      });
    });
    list.forEach(function (g) {
      var vs = Object.keys(g.vars).sort(function (a, b) { return g.vars[b] - g.vars[a] || (a < b ? -1 : 1); });
      g.main = vs[0]; g.others = vs.slice(1);
      g.cur = HRG.filial.resolveName(kind, g.co, g.main);
      g.official = !!g.cur && nkey(kind, g.cur.nomi) === g.key;   // asosiy nomiga teng: «uzib» bo'lmaydi
    });
    return list;
  }
  function stdUnmatched() { var n = 0; SKINDS.forEach(function (k) { n += stdGroups(k[0]).filter(function (g) { return !g.cur; }).length; }); return n; }
  function stdOpts(kind, co, g) {
    var arr = HRG.data.list(SDATA[kind]).filter(function (r) { return HRG.filial.has(r, co) && (r.faol !== false || (g.cur && g.cur.id === r.id)); }).slice().sort(function (a, b) { return (a.tartib || 0) - (b.tartib || 0); });
    var bols = HRG.data.list('orgBol');
    return [{ value: '', label: '— moslanmagan' }].concat(arr.map(function (r) {
      var b = kind === 'lavozim' ? bols.filter(function (x) { return x.id === r.bolim_id; })[0] : null;
      return { value: r.id, label: r.nomi + (b ? ' · ' + b.nomi : '') };
    }));
  }
  var stdBadge = null;
  function updStdBadge() { if (!stdBadge) return; var n = stdUnmatched(); stdBadge.textContent = n ? String(n) : ''; stdBadge.hidden = !n; stdBadge.title = n ? n + " ta yozuv tuzilmadagi nomga moslanmagan" : ''; }
  var drawBar = null;
  function openStd() {
    var dr = HRG.drawer({ title: 'Nomlarni standartlash', subtitle: 'Anketadagi lavozim, bo\'lim va filial matnlarini tuzilmadagi nomga moslash' });
    var panel = dr.body.closest('.drawer'); if (panel) panel.classList.add('wide');
    if (SD.only === null) SD.only = stdUnmatched() > 0;
    var tabs = h('div', { class: 'cm-tabs', role: 'tablist', 'aria-label': 'Nom turi' }), top = h('div', { class: 'std-top' }), list = h('div', { class: 'std-list' });
    dr.body.appendChild(h('p', { class: 'muted', text: "Xodimlar o'zlari to'ldirgan anketada nomlar xato yoki boshqacha yozilgan. Bu yerda ularni tuzilmadagi nomga bog'laysiz: tanlangan nom shu yozuvning «Muqobil nomlar»iga qo'shiladi va barcha shu yozilishdagi xodimlar standart nom bilan ko'rinadi (katta-kichik harf, tutuq belgisi, bo'shliq va kirill/lotin farqsiz). Anketa jadvaliga hech narsa yozilmaydi." }));
    dr.body.appendChild(tabs); dr.body.appendChild(top); dr.body.appendChild(list);
    function draw() {
      HRG.clear(tabs); HRG.clear(top); HRG.clear(list);
      SKINDS.forEach(function (k) {
        var n = stdGroups(k[0]).filter(function (g) { return !g.cur; }).length;
        tabs.appendChild(h('button', { type: 'button', role: 'tab', class: SD.kind === k[0] ? 'on' : '', 'aria-selected': SD.kind === k[0] ? 'true' : 'false', onclick: function () { SD.kind = k[0]; draw(); } }, k[1], h('em', { text: n ? n + ' ta moslanmagan' : 'hammasi moslangan' })));
      });
      var only = h('input', { type: 'checkbox', checked: SD.only ? true : null, onchange: function (e) { SD.only = e.target.checked; draw(); } });
      var addTxt = SD.kind === 'lavozim' ? 'Tashkiliy tuzilmada yangi lavozim qo\'shish' : SD.kind === 'bolim' ? "Tashkiliy tuzilmada yangi bo'lim qo'shish" : "Tashkiliy tuzilmada yangi filial qo'shish";
      top.appendChild(h('label', { class: 'check' }, only, ' Faqat moslanmaganlar'));
      top.appendChild(h('a', { href: '#/org', class: 'std-add', onclick: function () { dr.close(); } }, addTxt + ' →'));
      if (SD.kind === 'bolim') list.appendChild(h('div', { class: 'notice' }, "Bo'lim faqat lavozimi tuzilmadagi lavozimga moslanmagan xodimlar uchun muhim. Lavozim moslashsa, bo'lim lavozimdan olinadi (shuning uchun bu yerda faqat shu xodimlarning bo'limlari ko'rsatiladi)."));
      var gs = stdGroups(SD.kind).sort(function (a, b) { return (a.cur ? 1 : 0) - (b.cur ? 1 : 0) || b.n - a.n || (a.main < b.main ? -1 : 1); });
      if (SD.only) gs = gs.filter(function (g) { return !g.cur; });
      if (!gs.length) { list.appendChild(HRG.empty(SD.only ? "Moslanmagan yozuv yo'q" : "Yozuv yo'q", SD.only ? "Hammasi tuzilmadagi nomga moslangan. Hammasini ko'rish uchun «Faqat moslanmaganlar»ni o'chiring." : '')); return; }
      var tb = h('tbody');
      gs.forEach(function (g) {
        var sel = HRG.select(stdOpts(SD.kind, g.co, g), g.cur ? g.cur.id : '', { 'aria-label': 'Moslash: ' + g.main, disabled: g.official ? true : null, title: g.official ? "Tuzilmadagi asosiy nomga teng — o'zgartirib bo'lmaydi" : null });
        var stt = h('span', { class: 'std-st' });
        sel.addEventListener('change', function () {
          var id = sel.value, prev = g.cur ? g.cur.id : '';
          sel.disabled = true; stt.textContent = 'Saqlanmoqda…';
          HRG.mutate('orgMapName', { kind: SD.kind, kompaniya: g.co, text: g.main, id: id }).then(function (r) {
            HRG.data.applyOrg(r); emps = HRG.data.list('employees');
            var nm = id ? (HRG.data.list(SDATA[SD.kind]).filter(function (x) { return x.id === id; })[0] || {}).nomi : '';
            HRG.toast(id ? '«' + g.main + '» → ' + nm : "Bog'lanish olib tashlandi"); draw(); eRender(); updStdBadge(); if (drawBar) drawBar();
          }, function (e) { sel.value = prev; sel.disabled = false; stt.textContent = ''; HRG.toast(e.message, 'err'); });
        });
        tb.appendChild(h('tr', { class: g.cur ? '' : 'std-bad' },
          h('td', null, h('b', { text: g.main }), HRG.coChips([g.co]), g.others.length ? h('div', { class: 'muted std-oth', title: g.others.join(' · '), text: 'boshqa yozilishlar: ' + g.others.join(' · ') }) : null),
          h('td', { class: 'n', text: String(g.n) }),
          h('td', null, g.cur ? h('span', { text: g.cur.nomi }) : HRG.badge('— moslanmagan', 'warn')),
          h('td', null, sel, stt)));
      });
      list.appendChild(h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl std-tbl' }, h('thead', null, h('tr', null, [['Anketadagi yozuv', ''], ['Xodim', 'n'], ['Hozirgi standart', ''], ['Moslash', '']].map(function (t) { return h('th', { text: t[0], class: t[1] }); }))), tb)));
    }
    draw();
  }

  HRG.views.xodimlar = {
    render: function (root, tok) {
      var csv = null;
      if (HRG.perm('emp.export')) { csv = HRG.btn('CSV yuklash', '', exportCsv); csv.prepend(HRG.icon('down', 16)); }
      var std = null; stdBadge = null;
      if (HRG.perm('org.edit')) {
        stdBadge = h('span', { class: 'std-badge', hidden: true, 'aria-label': 'Moslanmagan yozuvlar soni' });
        std = HRG.btn('Nomlarni standartlash', '', openStd); std.appendChild(stdBadge);
      }
      root.appendChild(HRG.pageHead('Xodimlar', 'Xodimlar anketasi ma\'lumotlari (Google Sheets: «Xodimlar», faqat o\'qiladi). Bo\'lim, lavozim va filial tuzilmadagi standart nom bilan ko\'rsatiladi.', [std, csv]));
      var bar = h('div', { class: 'filters' }); eBox = h('div', { class: 'card flush' }, HRG.skeleton(6));
      root.appendChild(bar); root.appendChild(eBox);
      HRG.data.get('employees').then(function (l) {
        if (HRG.stale(tok)) return; emps = l;
        var inCo = l.filter(function (e) { return HRG.coOk(e.companies); });
        var uniq = function (k) { return inCo.map(function (e) { return e[k]; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).sort(); };
        var q = h('input', { type: 'search', placeholder: 'Qidirish: ism, telefon, lavozim…', value: EF.q, 'aria-label': 'Qidirish', oninput: HRG.debounce(function (e) { EF.q = e.target.value; EF.page = 1; eRender(); }, 150) });
        var mk = function (key, all, vals) { return HRG.select([{ value: '', label: all }].concat(vals), EF[key], { 'aria-label': all, onchange: function (e) { EF[key] = e.target.value; EF.page = 1; eRender(); } }); };
        var tabs = h('div', { class: 'cm-tabs em-tabs', role: 'tablist', 'aria-label': 'Xodim turi' });
        var nU = inCo.filter(isUstoz).length;
        [['', 'Hammasi', inCo.length], ['ustoz', 'Ustozlar', nU], ['boshqa', 'Boshqa xodimlar', inCo.length - nU]].forEach(function (t) {
          tabs.appendChild(h('button', { type: 'button', role: 'tab', class: EF.tur === t[0] ? 'on' : '', 'aria-selected': EF.tur === t[0] ? 'true' : 'false', title: t[0] === 'ustoz' ? "Lavozimida o'qituvchi, ustoz, instruktor, muallim, mentor bo'lganlar" : null,
            onclick: function () { EF.tur = t[0]; EF.page = 1; HRG.$$('button', tabs).forEach(function (b, i) { var on = i === ['', 'ustoz', 'boshqa'].indexOf(t[0]); b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); }); eRender(); } }, t[1], h('em', { text: String(t[2]) })));
        });
        root.insertBefore(tabs, bar);
        drawBar = function () {   // filtr ro'yxatlari standart nomlardan (moslashgandan keyin qayta quriladi)
          inCo = emps.filter(function (e) { return HRG.coOk(e.companies); }); HRG.clear(bar);
          bar.appendChild(q); bar.appendChild(mk('filial', 'Barcha filiallar', uniq('filial'))); bar.appendChild(mk('bolim', "Barcha bo'limlar", uniq('bolim'))); bar.appendChild(mk('lavozim', 'Barcha lavozimlar', uniq('lavozim')));
          bar.appendChild(HRG.select([{ value: '', label: 'Moslash: Hammasi' }, { value: 'bad', label: 'Moslash: Moslanmaganlar' }], EF.moslash, { 'aria-label': 'Moslash holati', onchange: function (e) { EF.moslash = e.target.value; EF.page = 1; eRender(); } }));
          bar.appendChild(mk('holat', 'Barcha holatlar', HRG.state.boot.empStatuses));
          bar.appendChild(h('span', { class: 'muted', id: 'em-count' }));
          eRender();
        };
        drawBar(); updStdBadge();
      }, function (e) { if (!HRG.stale(tok)) { HRG.clear(eBox); eBox.appendChild(HRG.errBox(e)); } });
    }
  };
})();
