/* HR Group — Umumiy kanban doskasi (HTML5 drag&drop) + Nomzodlar kanbani va nomzod oynasi (qobiq: js/nomzod.js, «Suhbat»: js/suhbat.js) */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h;

  /* ---------- Umumiy doska ---------- */
  // o: {columns:[{key,label,color}], colOf(item), id(item), sort(a,b), card(item) -> element, onMove(item, toKey, index), onOpen(item), emptyText}
  HRG.board = function (o) {
    var el = h('div', { class: 'board', role: 'list' }), dragId = null, items = [], cols = {};
    var ph = h('div', { class: 'drop-ph' });
    function indexIn(body, y) {
      var kids = HRG.$$('.kc', body).filter(function (k) { return k.getAttribute('data-id') !== String(dragId); }), idx = 0;
      for (var i = 0; i < kids.length; i++) { var r = kids[i].getBoundingClientRect(); if (y > r.top + r.height / 2) idx = i + 1; }
      return { idx: idx, kids: kids };
    }
    function build(list) {
      items = list; HRG.clear(el); cols = {};
      o.columns.forEach(function (c) {
        var its = items.filter(function (x) { return o.colOf(x) === c.key; }).sort(o.sort || function () { return 0; });
        var body = h('div', { class: 'col-body', 'data-col': c.key });
        its.forEach(function (it) { body.appendChild(cardEl(it)); });
        if (!its.length) body.appendChild(h('div', { class: 'col-empty', text: o.emptyText || "Bo'sh" }));
        body.addEventListener('dragover', function (e) {
          if (dragId == null) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move';
          body.classList.add('over');
          var r = indexIn(body, e.clientY), ref = r.kids[r.idx] || null;
          var emp = HRG.$('.col-empty', body); if (emp) emp.style.display = 'none';
          if (ph.parentNode !== body || ph.nextSibling !== ref) body.insertBefore(ph, ref);
        });
        body.addEventListener('dragleave', function (e) { if (!body.contains(e.relatedTarget)) { body.classList.remove('over'); if (ph.parentNode === body) ph.remove(); var emp = HRG.$('.col-empty', body); if (emp) emp.style.display = ''; } });
        body.addEventListener('drop', function (e) {
          if (dragId == null) return; e.preventDefault();
          var idx = 0, n = body.firstChild;
          while (n && n !== ph) { if (n.classList && n.classList.contains('kc') && n.getAttribute('data-id') !== String(dragId)) idx++; n = n.nextSibling; }
          var it = items.filter(function (x) { return String(o.id(x)) === String(dragId); })[0];
          body.classList.remove('over'); ph.remove(); dragId = null;
          if (it) o.onMove(it, c.key, idx);
        });
        var head = h('div', { class: 'col-head' }, h('i', { style: { background: c.color || 'var(--accent)' } }), h('b', { text: c.label }), h('span', { class: 'cnt', text: String(its.length), 'aria-label': its.length + ' ta' }));
        var col = h('section', { class: 'col', role: 'listitem', 'aria-label': c.label }, head, body);
        cols[c.key] = { body: body, head: head };
        el.appendChild(col);
      });
    }
    function cardEl(it) {
      var card = o.card(it); card.classList.add('kc'); card.setAttribute('data-id', o.id(it));
      if (!o.readonly) card.setAttribute('draggable', 'true'); card.setAttribute('tabindex', '0'); card.setAttribute('role', 'button');
      if (!o.readonly) card.addEventListener('dragstart', function (e) { dragId = o.id(it); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(dragId)); } catch (x) { } setTimeout(function () { card.classList.add('dragging'); }, 0); });
      if (!o.readonly) card.addEventListener('dragend', function () { dragId = null; card.classList.remove('dragging'); ph.remove(); HRG.$$('.col-body.over', el).forEach(function (b) { b.classList.remove('over'); }); HRG.$$('.col-empty', el).forEach(function (b) { b.style.display = ''; }); });
      card.addEventListener('click', function () { o.onOpen(it); });
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.onOpen(it); } });
      return card;
    }
    build([]);
    return { el: el, refresh: build };
  };

  /* ---------- Nomzodlar ---------- */
  var STAGE_COLOR = { yangi: '#6B7C93', saralash: '#4F7FD9', telefon: '#2AA1A8', suhbat: '#8E6BD1', sinov: '#E3A12F', taklif: '#D9703A', qabul: '#1F9D55', zaxira: '#8A939C', rad: '#C0392B' };
  HRG.STAGE_COLOR = STAGE_COLOR;
  var noteDraft = {};      // nomzod_id -> yozilayotgan izoh: oyna qayta ochilsa (saqlash, bosqich) yo'qolmaydi
  var F = { vak: '', masul: '', manba: '', q: '', arxiv: false };
  var cands = [], vacs = [], boardApi = null;
  var histCache = {};      // nomzod_id -> to'liq tarix (candidates.history natijasi). Oyna qayta ochilganda darhol ko'rsatiladi.
  function byNewest(a, b) { return a.vaqt < b.vaqt ? 1 : a.vaqt > b.vaqt ? -1 : 0; }
  function histFor(id) { return HRG.data.list('events').filter(function (e) { return e.nomzod_id === id; }).sort(byNewest); }

  function stages() { return HRG.state.boot.stages; }
  function applyMoveLocal(c, to, idx, extra) {
    var col = cands.filter(function (x) { return x.bosqich === to && !x.arxiv && x !== c; }).sort(function (a, b) { return a.tartib - b.tartib; });
    if (c.bosqich !== to) { c.bosqich = to; c.bosqich_vaqt = new Date().toISOString(); if (extra) Object.assign(c, extra); }
    idx = idx == null ? col.length : Math.max(0, Math.min(col.length, idx));
    col.splice(idx, 0, c); col.forEach(function (x, i) { x.tartib = i + 1; });
  }
  function isTmp(c) { return c && String(c.id).indexOf('tmp-') === 0; }
  var tmpN = 0;
  function pendingNote() { HRG.toast("Nomzod hali saqlanmoqda. Bir ozdan keyin urinib ko'ring.", 'warn'); }
  function refreshBoard() { if (boardApi) boardApi.refresh(filtered()); updateCount(); }
  HRG.kanbanRefresh = refreshBoard;
  function filtered() {
    var q = HRG.norm(F.q);
    return cands.filter(function (c) {
      if (!!c.arxiv !== F.arxiv) return false;
      if (!HRG.coOk(c.kompaniya)) return false;
      if (F.vak && c.vakansiya_id !== F.vak) return false;
      if (F.masul && c.masul !== F.masul) return false;
      if (F.manba && c.manba !== F.manba) return false;
      if (q && HRG.norm([c.fio, c.telefon, c.lavozim, c.filial, c.telegram].join(' ')).indexOf(q) < 0) return false;
      return true;
    });
  }
  function updateCount() { var el = document.getElementById('kb-count'); if (el) el.textContent = filtered().length + ' ta nomzod'; }

  /* Bosqichga o'tkazish (rad sababi / ishga chiqish sanasi so'raladi). done(c) — yangilangan nomzod bilan chaqiriladi. */
  HRG.moveCandidate = function (c, to, idx, done) {
    var from = c.bosqich;
    if (isTmp(c)) { pendingNote(); return; }
    function send(extra) {
      cands = HRG.data.list('candidates');
      var snap = HRG.data.snapshot(['candidates', 'events', 'vacancies']);
      applyMoveLocal(c, to, idx, extra);                       // darhol: karta yangi joyda
      if (from !== to) HRG.data.addTmpEvent({ vaqt: new Date().toISOString(), nomzod_id: c.id, login: HRG.user().login, tur: 'bosqich', dan: from, ga: to, matn: '' });
      HRG.data.recount(); HRG.data.touch(); refreshBoard(); delete histCache[c.id];
      if (done) done(c);
      HRG.mutate('candidates.move', Object.assign({ id: c.id, bosqich: to, tartib: idx }, extra || {})).then(function (n) {
        var changed = n.changed || [], evs = n.events || []; delete n.changed; delete n.events;
        HRG.data.settle('candidates', [n].concat(changed));    // server qaytargan nomzodlar (qayta yuklash yo'q)
        HRG.data.settleEvents(c.id, evs);
        HRG.data.recount(); refreshBoard();
        if (from !== to) HRG.toast('«' + c.fio + '» — ' + HRG.stageLabel(to));
        if (from !== to && to === 'qabul' && HRG.afterQabul) HRG.afterQabul(c);   // Onboarding taklifi (js/onboarding.js)
      }, function (e) { HRG.data.restore(snap); refreshBoard(); HRG.toast(e.message, 'err'); });
    }
    if (from === to) { send(null); return; }
    if (to === 'rad') {
      var ta = h('textarea', { rows: 3, maxlength: 300, placeholder: 'Masalan: maosh mos kelmadi' });
      HRG.modal({ title: 'Rad etish sababi', body: HRG.field('Sabab', ta, { req: true }), actions: [
        { label: 'Bekor qilish', kind: 'ghost', onClick: function (cl) { cl(); } },
        { label: 'Rad etish', kind: 'danger', onClick: function (cl) { if (!ta.value.trim()) { ta.focus(); ta.classList.add('bad'); return; } cl(); send({ rad_sababi: ta.value.trim() }); } }] });
    } else if (to === 'qabul') {
      var di = h('input', { type: 'date', value: c.ishga_chiqish_sana || HRG.addDays(HRG.today(), 1) });
      HRG.modal({ title: 'Ishga qabul qilish', body: HRG.field('Ishga chiqish sanasi', di, { req: true }), actions: [
        { label: 'Bekor qilish', kind: 'ghost', onClick: function (cl) { cl(); } },
        { label: 'Qabul qilish', kind: 'primary', onClick: function (cl) { if (!di.value) { di.focus(); return; } cl(); send({ ishga_chiqish_sana: di.value }); } }] });
    } else send(null);
  };

  function cardView(c) {
    var days = HRG.daysSince(c.bosqich_vaqt), v = c.vakansiya_id;
    return h('article', { class: 'k-card' + (c.arxiv ? ' arch' : ''), 'aria-label': c.fio },
      h('div', { class: 'kc-top' }, HRG.coDot(c.kompaniya), h('b', { class: 'kc-name', text: c.fio })),
      h('div', { class: 'kc-pos' }, c.lavozim || 'Lavozim ko\'rsatilmagan', v ? h('span', { class: 'chip', text: v }) : null),
      h('div', { class: 'kc-meta muted', text: [c.filial, c.manba].filter(Boolean).join(' · ') }),
      c.bosqich === 'rad' && c.rad_sababi ? h('div', { class: 'kc-rad', text: c.rad_sababi }) : null,
      h('div', { class: 'kc-foot' }, HRG.stars(c.baho), h('span', { class: 'muted kc-days', title: 'Bosqichda', text: days === 0 ? 'bugun' : days + ' kun' }), scores(c.id),
        c.masul ? h('span', { class: 'avatar xs', title: HRG.userName(c.masul), text: HRG.initials(HRG.userName(c.masul)) }) : null));
  }

  function scores(id) {
    var a = HRG.ai.badge(id), s = HRG.suhbat.badge(id);
    return a || s ? h('span', { class: 'kc-scores' }, a, s) : null;
  }

  HRG.views.kanban = {
    render: function (root, tok) {
      var sel = {};
      var canEdit = HRG.perm('kanban.edit'), add = null;
      if (canEdit) { add = HRG.btn('Nomzod qo\'shish', 'primary', function () { HRG.openCandidate(null); }); add.prepend(HRG.icon('plus', 16)); }
      root.appendChild(HRG.pageHead('Nomzodlar kanbani', canEdit ? 'Kartani bosqichlar orasida sudrang yoki kartani ochib «Bosqichga o\'tkazish» ni tanlang.' : "Nomzodlar bosqichlar bo'yicha (faqat ko'rish).", add));
      var bar = h('div', { class: 'filters' }), area = h('div', { class: 'board-area' }, HRG.skeleton(4));
      root.appendChild(bar); root.appendChild(area);
      HRG.data.all(['candidates', 'vacancies']).then(function (r) {
        if (HRG.stale(tok)) return;
        cands = r[0]; vacs = r[1];
        var boot = HRG.state.boot;
        var q = h('input', { type: 'search', placeholder: 'Qidirish: ism, telefon, lavozim…', value: F.q, 'aria-label': 'Qidirish', oninput: HRG.debounce(function (e) { F.q = e.target.value; refreshBoard(); }, 150) });
        sel.vak = HRG.select([{ value: '', label: 'Barcha vakansiyalar' }].concat(vacs.filter(function (v) { return HRG.coOk(v.company); }).map(function (v) { return { value: v.id, label: v.id + ' — ' + v.vakansiya }; })), F.vak, { 'aria-label': 'Vakansiya', onchange: function (e) { F.vak = e.target.value; refreshBoard(); } });
        sel.masul = HRG.select([{ value: '', label: "Barcha mas'ullar" }].concat(boot.users.map(function (u) { return { value: u.login, label: u.ism }; })), F.masul, { 'aria-label': "Mas'ul", onchange: function (e) { F.masul = e.target.value; refreshBoard(); } });
        sel.manba = HRG.select([{ value: '', label: 'Barcha manbalar' }].concat(boot.sources), F.manba, { 'aria-label': 'Manba', onchange: function (e) { F.manba = e.target.value; refreshBoard(); } });
        var arch = h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: F.arxiv ? true : null, onchange: function (e) { F.arxiv = e.target.checked; refreshBoard(); } }), ' Arxiv');
        bar.appendChild(q); bar.appendChild(sel.vak); bar.appendChild(sel.masul); bar.appendChild(sel.manba); bar.appendChild(arch); bar.appendChild(h('span', { class: 'muted', id: 'kb-count' }));
        boardApi = HRG.board({
          columns: stages().map(function (s) { return { key: s.key, label: s.label, color: STAGE_COLOR[s.key] }; }),
          colOf: function (c) { return c.bosqich; }, id: function (c) { return c.id; }, sort: function (a, b) { return a.tartib - b.tartib; },
          card: cardView, onOpen: function (c) { HRG.openCandidate(c); }, emptyText: 'Nomzod yo\'q',
          onMove: function (c, to, idx) { HRG.moveCandidate(c, to, idx); }, readonly: !canEdit
        });
        HRG.clear(area); area.appendChild(boardApi.el); refreshBoard();
      }, function (e) { if (!HRG.stale(tok)) { HRG.clear(area); area.appendChild(HRG.errBox(e)); } });
    }
  };

  /* ---------- Nomzod oynasi ---------- */
  // preset: {vakansiya_id, kompaniya, filial, lavozim} (yangi nomzod uchun)
  HRG.openCandidate = function (c, preset, errMsg) {
    if (isTmp(c)) { pendingNote(); return; }
    HRG.data.get('candidates').then(function (l) { cands = l; openCandidateImpl(c, preset, errMsg); }, function (e) { HRG.toast(e.message, 'err'); });
  };
  // Shu nomzod oynasi ochiq bo'lsa qayta chizilganda o'sha bo'lim qoladi, aks holda «Asosiy»
  function openCandidateImpl(c, preset, errMsg) {
    var boot = HRG.state.boot, isNew = !c, ro = !HRG.perm('kanban.edit'), d = c ? JSON.parse(JSON.stringify(c)) : Object.assign({ fio: '', telefon: '', telegram: '', kompaniya: HRG.state.company !== 'all' ? HRG.state.company : '', filial: '', vakansiya_id: '', lavozim: '', manba: '', rezyume_link: '', baho: 0, masul: HRG.user().login, maosh_kutilmasi: '', izoh: '', rad_sababi: '', ishga_chiqish_sana: '', bosqich: 'yangi' }, preset || {});
    var dr = HRG.nomzodOyna({ id: isNew ? '' : d.id, title: isNew ? 'Yangi nomzod' : d.fio, label: "Nomzod bo'limlari", small: isNew, tab: isNew ? '' : (HRG.nomzodTab(d.id) || 'asosiy') });
    var canView = HRG.perm('kanban.view'), aiState = null, sh = null;
    var F_ = {}, err = h('div', { class: 'form-err', role: 'alert', text: errMsg || '' });
    function inp(k, attrs) { var e = h('input', Object.assign({ type: 'text', value: d[k] || '', maxlength: 200 }, attrs || {})); F_[k] = e; return e; }
    var coSel = HRG.select([{ value: '', label: 'Tanlang…' }, { value: 'savod', label: HRG.CO.savod.full }, { value: 'avto', label: HRG.CO.avto.full }], d.kompaniya, { id: 'cd-ko' }); F_.kompaniya = coSel;
    var vakSel = h('select', { id: 'cd-vak' }); F_.vakansiya_id = vakSel;
    var filDl = h('datalist', { id: 'cd-fil' }), posDl = h('datalist', { id: 'cd-pos' });
    // Filial: umumiy ro'yxatdan (nomzod kompaniyasining faol filiallari) tanlanadi + «Boshqa» (matn). Saqlanadigan qiymat — filial NOMI (matn), eski format bilan mos.
    var OTHER = '__other', filSel = h('select', { id: 'cd-fil-s', 'aria-label': 'Filial' }), filOth = h('input', { type: 'text', maxlength: 120, placeholder: 'Filial nomini yozing', 'aria-label': 'Boshqa filial nomi' }), filCur = d.filial || '';
    var filOk = false;   // umumiy ro'yxat bor-yo'qligi (yo'q bo'lsa eski matn maydoni + datalist)
    function filFill(init) {
      var co = coSel.value, act = HRG.filial.active(co), keep = init !== undefined ? init : filCtl.value;
      filOk = HRG.filial.all().length > 0; HRG.clear(filSel);
      filSel.appendChild(h('option', { value: '', text: 'Tanlang…' }));
      act.forEach(function (f) { filSel.appendChild(h('option', { value: f.nomi, text: f.nomi })); });
      filSel.appendChild(h('option', { value: OTHER, text: "Boshqa (o'zim yozaman)" }));
      filSet(keep);
    }
    function filSet(v) {
      v = String(v || '').trim(); filCur = v;
      var f = v ? HRG.filial.resolve(v) : null, name = f ? f.nomi : v, has = false;
      Array.prototype.forEach.call(filSel.options, function (o) { if (o.value === name && name) has = true; });
      if (!v) { filSel.value = ''; filOth.value = ''; }
      else if (has) { filSel.value = name; filOth.value = ''; }
      else { filSel.value = OTHER; filOth.value = v; }
      filOth.hidden = filSel.value !== OTHER;
    }
    var filCtl = { get value() { return filSel.value === OTHER ? filOth.value.trim() : filSel.value; }, set value(v) { filSet(v); } };
    filSel.addEventListener('change', function () { filOth.hidden = filSel.value !== OTHER; if (!filOth.hidden) filOth.focus(); });
    F_.filial = filCtl;
    function fillLists() {
      var co = coSel.value, lists = boot.lists || { companies: [], positions: {} };
      HRG.clear(filDl); HRG.clear(posDl);
      filFill();
      var comp = lists.companies.filter(function (x) { return x.id === co; })[0], brs = comp ? comp.branches : lists.companies.reduce(function (a, x) { return a.concat(x.branches); }, []);
      brs.filter(function (b, i) { return brs.indexOf(b) === i; }).forEach(function (b) { filDl.appendChild(h('option', { value: b })); });
      ((lists.positions || {})[co] || []).forEach(function (p) { posDl.appendChild(h('option', { value: p })); });
      HRG.clear(vakSel); vakSel.appendChild(h('option', { value: '', text: 'Bog\'lanmagan' }));
      HRG.data.get('vacancies').then(function (list) {
        list.filter(function (v) { return (!co || v.company === co) && (HRG.isOpenVac(v) || v.id === d.vakansiya_id); }).forEach(function (v) { var o = h('option', { value: v.id, text: v.id + ' — ' + v.vakansiya + ' (' + v.filial + ')' }); if (v.id === d.vakansiya_id) o.selected = true; vakSel.appendChild(o); });
      });
    }
    coSel.addEventListener('change', function () { d.vakansiya_id = ''; fillLists(); });
    vakSel.addEventListener('change', function () {
      d.vakansiya_id = vakSel.value; if (!vakSel.value) return;
      HRG.data.get('vacancies').then(function (list) { var v = list.filter(function (x) { return x.id === vakSel.value; })[0]; if (!v) return; if (v.company) coSel.value = v.company; if (!F_.filial.value) F_.filial.value = v.filial; if (!F_.lavozim.value) F_.lavozim.value = v.vakansiya; });
    });
    var stars = h('div'), baho = d.baho || 0;
    function paintStars() { HRG.clear(stars); stars.appendChild(HRG.stars(baho, ro ? null : function (n) { baho = n; paintStars(); })); }
    paintStars();
    var masul = HRG.select([{ value: '', label: '— tanlanmagan —' }].concat(boot.users.map(function (u) { return { value: u.login, label: u.ism + ' (' + (HRG.ROLES[u.rol] || u.rol) + ')' }; })), d.masul, { id: 'cd-ms' }); F_.masul = masul;
    var manba = HRG.select([{ value: '', label: 'Tanlang…' }].concat(boot.sources), d.manba, { id: 'cd-mn' }); F_.manba = manba;
    var izoh = h('textarea', { rows: 3, maxlength: 3000 }); izoh.value = d.izoh || ''; F_.izoh = izoh;
    function group(t) { return h('h4', { class: 'nz-group wide', text: t }); }
    var form = h('div', { class: 'form-grid nz-form' },
      group("Shaxsiy ma'lumot"),
      HRG.field('F.I.Sh', inp('fio', { autocomplete: 'off' }), { req: true, wide: isNew }),
      HRG.field('Telefon', inp('telefon', { type: 'tel', placeholder: '+998 90 123 45 67' })),
      HRG.field('Telegram', inp('telegram', { placeholder: '@username' })),
      group('Ish joyi va ariza'),
      HRG.field('Kompaniya', coSel, { req: true }),
      HRG.field('Vakansiya (so\'rov)', vakSel),
      HRG.field('Filial', h('div', { class: 'org-filsel' }, filSel, filOth)), HRG.field('Lavozim', inp('lavozim', { list: 'cd-pos' })),
      HRG.field('Manba', manba), HRG.field('Maosh kutilmasi', inp('maosh_kutilmasi', { placeholder: 'Masalan: 5 000 000' })),
      group('Baholash va rezyume'),
      HRG.field("Mas'ul", masul), HRG.field('Baho', stars),
      d.bosqich === 'rad' ? HRG.field('Rad etish sababi', inp('rad_sababi')) : null,
      d.bosqich === 'qabul' ? HRG.field('Ishga chiqish sanasi', inp('ishga_chiqish_sana', { type: 'date' })) : null,
      h('div', { class: 'nz-cv wide' }, HRG.field('Rezyume havolasi', inp('rezyume_link', { type: 'url', placeholder: 'https://…', maxlength: 500 })),
        !isNew && !ro && !HRG.coLock() ? HRG.ai.uploadButton(d.id, resumeDone) : null),
      HRG.field('Izoh', izoh, { wide: true }), filDl, posDl);
    filFill(d.filial);
    fillLists();
    function quick() {
      HRG.clear(dr.chips); if (isNew) return;
      if (d.telefon && HRG.telHref(d.telefon)) dr.chips.appendChild(h('a', { class: 'btn ghost sm', href: HRG.telHref(d.telefon) }, '☎ ' + d.telefon));
      if (HRG.tgHref(d.telegram)) dr.chips.appendChild(h('a', { class: 'btn ghost sm', href: HRG.tgHref(d.telegram), target: '_blank', rel: 'noopener noreferrer' }, 'Telegram ' + d.telegram));
      if (HRG.safeUrl(d.rezyume_link)) dr.chips.appendChild(h('a', { class: 'btn ghost sm', href: HRG.safeUrl(d.rezyume_link), target: '_blank', rel: 'noopener noreferrer' }, 'Rezyume'));
      if (d.arxiv) dr.chips.appendChild(HRG.badge('Arxivda', 'warn'));
    }
    // Sarlavha: ID · kompaniya · filial · lavozim; o'ngda bosqich, AI va suhbat ballari (tablardagi ko'rsatkichlar ham)
    function header() {
      if (isNew) return;
      var co = HRG.CO[d.kompaniya];
      HRG.clear(dr.sub);
      [h('span', { text: d.id }), h('span', { class: 'nz-co' }, HRG.coDot(d.kompaniya), co ? co.full : '—'), d.filial ? h('span', { text: d.filial }) : null, d.lavozim ? h('span', { text: d.lavozim }) : null]
        .forEach(function (n) { if (n) dr.sub.appendChild(n); });
      HRG.clear(dr.badges);
      dr.badges.appendChild(h('span', { class: 'nz-stage' }, h('i', { style: { background: STAGE_COLOR[d.bosqich] } }), HRG.stageLabel(d.bosqich)));
      var a = aiState, s = canView ? HRG.suhbat.avg(d.id) : null;
      if (a && a.ball !== null) dr.badges.appendChild(h('span', { class: 'ai-badge ' + HRG.suhbat.ballCls(a.ball), title: 'AI bahosi', text: 'AI ' + a.ball }));
      if (s) dr.badges.appendChild(h('span', { class: 'sh-badge ' + HRG.suhbat.ballCls(s.ball), title: 'Suhbat bahosi (' + s.n + ' ta baholash)', text: 'Suhbat ' + s.ball }));
      dr.setMark('ai', a ? (a.waiting ? '…' : (a.ball !== null ? String(a.ball) : (a.bor ? '✓' : ''))) : '', a && !a.waiting && a.ball !== null ? HRG.suhbat.ballCls(a.ball) : '');
      dr.setMark('suhbat', s ? String(s.ball) : '', s ? HRG.suhbat.ballCls(s.ball) : '');
    }
    quick();
    // Rezyume yuklangach: havola maydoni va yuqoridagi tugma yangilanadi (keyingi «Saqlash» eski havolani qaytarmasin)
    function resumeDone(n) {
      if (!n || n.id !== d.id) return;
      d.rezyume_link = n.rezyume_link; if (F_.rezyume_link) F_.rezyume_link.value = n.rezyume_link; quick();
    }
    var moveBox = h('div');
    if (!isNew && !ro) {
      var ms = HRG.select(stages().map(function (s) { return { value: s.key, label: s.label }; }), d.bosqich, { id: 'cd-st' });
      var mb = HRG.btn("O'tkazish", 'primary sm', function () {
        if (ms.value === d.bosqich) { HRG.toast('Nomzod allaqachon shu bosqichda.', 'warn'); return; }
        var cc = cands.filter(function (x) { return x.id === d.id; })[0] || c;
        HRG.moveCandidate(cc, ms.value, null, function (n) { if (n) { HRG.openCandidate(n); } });
      });
      moveBox.appendChild(h('div', { class: 'move-box' }, h('label', { for: 'cd-st', text: "Bosqichga o'tkazish" }), h('div', { class: 'move-row' }, ms, mb)));
    }
    // Bo'limlar (yangi nomzodda tablar yo'q: faqat forma)
    var main = isNew ? dr.body : dr.addTab({ key: 'asosiy', label: 'Asosiy', foot: true }), aiPane = null, shPane = null;
    if (!isNew && canView) {
      aiPane = dr.addTab({ key: 'ai', label: 'AI analiz' });
      shPane = dr.addTab({ key: 'suhbat', label: 'Suhbat', onShow: function () { if (sh) sh.fit(); } });
    }
    var histPane = isNew ? null : dr.addTab({ key: 'tarix', label: 'Tarix' });
    main.appendChild(moveBox);
    if (ro) { HRG.$$('input,select,textarea', form).forEach(function (x) { x.disabled = true; }); form.classList.add('ro'); main.appendChild(h('p', { class: 'muted ro-note', text: "Sizda nomzodni tahrirlash huquqi yo'q (faqat ko'rish)." })); }
    main.appendChild(form); main.appendChild(err);

    var hist = h('div', { class: 'hist' });
    if (!isNew) {
      var note = h('textarea', { rows: 3, maxlength: 2000, placeholder: 'Izoh yozing (suhbat natijasi, kelishuv…)', 'aria-label': 'Yangi izoh', oninput: function () { noteDraft[d.id] = note.value; } });
      note.value = noteDraft[d.id] || '';
      var nb = HRG.btn("Izoh qo'shish", 'sm', function () {
        var text = note.value.trim();
        if (!text) { note.focus(); return; }
        // optimistik: izoh ro'yxatda darhol ko'rinadi, so'rov fonda ketadi
        var ev = { vaqt: new Date().toISOString(), nomzod_id: d.id, login: HRG.user().login, tur: 'izoh', dan: '', ga: '', matn: text, _pending: true };
        var base = histCache[d.id] || histFor(d.id), list = [ev].concat(base);
        histCache[d.id] = list; paintHist(list); note.value = ''; delete noteDraft[d.id];
        HRG.mutate('candidates.addNote', { id: d.id, matn: text }).then(function (r) {
          var cur = histCache[d.id] || [], i = cur.indexOf(ev); if (i >= 0) cur[i] = r;
          paintHist(cur);
        }, function (e) {
          var cur = histCache[d.id] || [], i = cur.indexOf(ev); if (i >= 0) cur.splice(i, 1);
          paintHist(cur); if (!note.value) note.value = text; HRG.toast(e.message, 'err');
        });
      });
      histPane.appendChild(h('div', { class: 'hist-box' }, h('h4', { text: 'Izohlar va tarix' }), ro ? null : note, ro ? null : h('div', { class: 'row-end' }, nb), hist));
      var paintHist = function (list) {
        HRG.clear(hist);
        if (!list.length) { hist.appendChild(h('p', { class: 'muted', text: 'Tarix bo\'sh.' })); return; }
        list.forEach(function (e) {
          var t = e.tur, text;
          if (t === 'bosqich') text = HRG.stageLabel(e.dan) + ' → ' + HRG.stageLabel(e.ga) + (e.matn ? ' (' + e.matn + ')' : '');
          else if (t === 'yaratildi') text = 'Nomzod qo\'shildi (' + HRG.stageLabel(e.ga) + ')';
          else if (t === 'izoh') text = e.matn;
          else if (t === 'tahrir') text = /^Suhbat baholandi/.test(e.matn) ? e.matn : 'Tahrirlandi: ' + e.matn;
          else text = e.matn || t;
          hist.appendChild(h('div', { class: 'tl tl-' + t + (e._pending ? ' pending' : '') }, h('i'), h('div', null, h('p', { class: t === 'izoh' ? 'tl-note' : '', text: text }), h('small', { class: 'muted', text: HRG.userName(e.login) + ' · ' + HRG.fmtDateTime(e.vaqt) }))));
        });
      };
      // Avval ombordagi voqealar (bosqich o'zgarishlari) darhol ko'rsatiladi, to'liq tarix fonda yuklanadi
      paintHist(histCache[d.id] || histFor(d.id));
      if (!histCache[d.id] && !histFor(d.id).length) { HRG.clear(hist); hist.appendChild(h('p', { class: 'muted', text: 'Yuklanmoqda…' })); }
      var loadHist = function () { HRG.api('candidates.history', { id: d.id }).then(function (list) {
        var pend = (histCache[d.id] || []).filter(function (x) { return x._pending; });
        histCache[d.id] = pend.concat(list); paintHist(histCache[d.id]);
      }, function () { if (!histCache[d.id] && !histFor(d.id).length) { HRG.clear(hist); hist.appendChild(h('p', { class: 'muted', text: 'Tarixni yuklab bo\'lmadi.' })); } }); };
      loadHist();
    }

    // AI analiz va Suhbat bo'limlari: ai.js holatni beradi, suhbat.js savollarni undan oladi
    if (!isNew && canView) {
      var shSig = '';
      sh = HRG.suhbat.section(d, { onChange: function () {
        header(); refreshBoard();
        var sig = HRG.data.list('candint').filter(function (x) { return x.nomzod_id === d.id; }).map(function (x) { return x.yangilangan; }).sort().join();
        if (shSig && sig !== shSig) loadHist();   // baholash saqlandi: tarixda yangi yozuv
        shSig = sig || '-';
      } });
      shPane.appendChild(sh.el);
      HRG.ai.onUploaded = resumeDone;
      aiPane.appendChild(HRG.ai.block(d, function (st) {
        aiState = st; header();
        if (st.savollar) sh.setAi(st.savollar);
      }));
    }
    header();

    // Tugmalar
    var save = HRG.btn('Saqlash', 'primary', function () {
      err.textContent = '';
      var o = { id: d.id };
      ['fio', 'telefon', 'telegram', 'kompaniya', 'filial', 'vakansiya_id', 'lavozim', 'manba', 'rezyume_link', 'masul', 'maosh_kutilmasi', 'izoh', 'rad_sababi', 'ishga_chiqish_sana'].forEach(function (k) { if (F_[k]) o[k] = F_[k].value; else if (d[k] !== undefined) o[k] = d[k]; });
      o.baho = baho; if (isNew) { o.bosqich = 'yangi'; delete o.id; }
      if (o.fio.trim().length < 2) { err.textContent = 'F.I.Sh ni kiriting.'; F_.fio.focus(); return; }
      if (!o.kompaniya) { err.textContent = 'Kompaniyani tanlang.'; coSel.focus(); return; }
      var now = new Date().toISOString(), tg = String(o.telegram || '').trim().replace(/^@+/, '');
      var local = Object.assign({}, o, { fio: o.fio.trim(), telegram: tg ? '@' + tg : '', yangilangan: now });
      cands = HRG.data.list('candidates');
      if (isNew) {                                              // yangi nomzod: vaqtinchalik ID bilan darhol kanbanda
        var tmp = Object.assign({ id: 'tmp-' + (++tmpN), yaratilgan: now, arxiv: false, bosqich: 'yangi', bosqich_vaqt: now, ishga_chiqish_sana: '', rad_sababi: '',
          tartib: cands.filter(function (x) { return x.bosqich === 'yangi' && !x.arxiv; }).length + 1 }, local);
        HRG.data.upsert('candidates', tmp); HRG.data.recount(); refreshBoard(); dr.close();
        HRG.mutate('candidates.save', { candidate: o }).then(function (n) {
          var evs = n.events || []; delete n.events;
          HRG.data.remove('candidates', tmp.id); HRG.data.upsert('candidates', n);
          evs.forEach(function (e) { HRG.data.list('events').push(e); });
          HRG.data.recount(); HRG.data.touch(); refreshBoard(); HRG.toast("Nomzod qo'shildi");
          if (HRG.state.view === 'vakansiyalar' && HRG.views.vakansiyalar.refresh) HRG.views.vakansiyalar.refresh();
        }, function (e) {
          HRG.data.remove('candidates', tmp.id); HRG.data.recount(); refreshBoard(); HRG.toast(e.message, 'err');
          HRG.openCandidate(null, Object.assign({}, o), e.message);     // kiritilgan ma'lumot yo'qolmasin
        });
        return;
      }
      var cur = cands.filter(function (x) { return x.id === d.id; })[0];
      if (!cur) { err.textContent = 'Nomzod topilmadi.'; return; }
      var prev = JSON.parse(JSON.stringify(cur));
      delete local.id; Object.assign(cur, local);                // mahalliy yangilash
      HRG.data.recount(); HRG.data.touch(); refreshBoard();
      HRG.openCandidate(cur);                                    // oyna yangi ma'lumot bilan qayta ochiladi (bo'lim saqlanadi)
      HRG.mutate('candidates.save', { candidate: o }).then(function (n) {
        HRG.data.settle('candidates', [n]); HRG.data.recount(); refreshBoard(); HRG.toast('Saqlandi');
        if (HRG.state.view === 'vakansiyalar' && HRG.views.vakansiyalar.refresh) HRG.views.vakansiyalar.refresh();
      }, function (e) {
        HRG.data.upsert('candidates', prev); HRG.data.recount(); refreshBoard(); HRG.toast(e.message, 'err');
        HRG.openCandidate(Object.assign({}, prev, local), null, e.message);
      });
    });
    if (!ro) dr.foot.appendChild(save);
    if (!isNew && !ro) {
      dr.foot.appendChild(HRG.btn(d.arxiv ? 'Arxivdan chiqarish' : 'Arxivga olish', 'ghost', function () {
        var cur = HRG.data.list('candidates').filter(function (x) { return x.id === d.id; })[0]; if (!cur) return;
        var prev = JSON.parse(JSON.stringify(cur)), want = !d.arxiv;
        cur.arxiv = want; HRG.data.recount(); HRG.data.touch(); refreshBoard(); dr.close();
        HRG.mutate('candidates.archive', { id: d.id, arxiv: want }).then(function (n) {
          HRG.data.settle('candidates', [n]); HRG.data.recount(); refreshBoard(); delete histCache[d.id]; HRG.toast(n.arxiv ? 'Arxivga olindi' : 'Arxivdan chiqarildi');
        }, function (e) { HRG.data.upsert('candidates', prev); HRG.data.recount(); refreshBoard(); HRG.toast(e.message, 'err'); });
      }));
    }
    if (!isNew && HRG.perm('kanban.delete')) {
      dr.foot.appendChild(HRG.btn("O'chirish", 'danger ghost nz-del', function () {
        HRG.confirm("Nomzodni o'chirish", '«' + d.fio + '» butunlay o\'chiriladi. Qaytarib bo\'lmaydi. Arxivga olish xavfsizroq.', "O'chirish", true).then(function (ok) {
          if (!ok) return;
          var snap = HRG.data.snapshot(['candidates', 'events', 'candint']);
          HRG.data.remove('candidates', d.id); HRG.data.set('candint', HRG.data.list('candint').filter(function (x) { return x.nomzod_id !== d.id; })); HRG.data.recount(); refreshBoard(); dr.close();
          HRG.mutate('candidates.delete', { id: d.id }).then(function () { delete histCache[d.id]; HRG.toast("O'chirildi"); },
            function (e) { HRG.data.restore(snap); HRG.data.recount(); refreshBoard(); HRG.toast(e.message, 'err'); });
        });
      }));
    }
    dr.ready();
  }
})();
