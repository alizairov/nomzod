/* HR Group — Umumiy kanban doskasi (HTML5 drag&drop) + Nomzodlar kanbani va nomzod paneli */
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
      card.setAttribute('draggable', 'true'); card.setAttribute('tabindex', '0'); card.setAttribute('role', 'button');
      card.addEventListener('dragstart', function (e) { dragId = o.id(it); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(dragId)); } catch (x) { } setTimeout(function () { card.classList.add('dragging'); }, 0); });
      card.addEventListener('dragend', function () { dragId = null; card.classList.remove('dragging'); ph.remove(); HRG.$$('.col-body.over', el).forEach(function (b) { b.classList.remove('over'); }); HRG.$$('.col-empty', el).forEach(function (b) { b.style.display = ''; }); });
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
  var F = { vak: '', masul: '', manba: '', q: '', arxiv: false };
  var cands = [], vacs = [], boardApi = null;

  function stages() { return HRG.state.boot.stages; }
  function applyMoveLocal(c, to, idx, extra) {
    var col = cands.filter(function (x) { return x.bosqich === to && !x.arxiv && x !== c; }).sort(function (a, b) { return a.tartib - b.tartib; });
    if (c.bosqich !== to) { c.bosqich = to; c.bosqich_vaqt = new Date().toISOString(); if (extra) Object.assign(c, extra); }
    idx = idx == null ? col.length : Math.max(0, Math.min(col.length, idx));
    col.splice(idx, 0, c); col.forEach(function (x, i) { x.tartib = i + 1; });
  }
  function replaceLocal(n) {
    var i = cands.findIndex(function (x) { return x.id === n.id; });
    if (i >= 0) cands[i] = n; else cands.push(n);
    HRG.data.set('candidates', cands);
  }
  function refreshBoard() { if (boardApi) boardApi.refresh(filtered()); updateCount(); }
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
    function send(extra) {
      var snapshot = JSON.parse(JSON.stringify(cands));
      applyMoveLocal(c, to, idx, extra); refreshBoard();
      HRG.api('candidates.move', Object.assign({ id: c.id, bosqich: to, tartib: idx }, extra || {})).then(function (n) {
        return HRG.data.get('candidates', true);
      }).then(function (list) { cands = list; HRG.data.set('candidates', cands); refreshBoard(); if (done) done(cands.filter(function (x) { return x.id === c.id; })[0]); if (from !== to) HRG.toast('«' + c.fio + '» — ' + HRG.stageLabel(to)); },
        function (e) { cands = snapshot; HRG.data.set('candidates', cands); refreshBoard(); HRG.toast(e.message, 'err'); });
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
      h('div', { class: 'kc-foot' }, HRG.stars(c.baho), h('span', { class: 'muted kc-days', title: 'Bosqichda', text: days === 0 ? 'bugun' : days + ' kun' }),
        c.masul ? h('span', { class: 'avatar xs', title: HRG.userName(c.masul), text: HRG.initials(HRG.userName(c.masul)) }) : null));
  }

  HRG.views.kanban = {
    render: function (root, tok) {
      var sel = {};
      var add = HRG.btn('Nomzod qo\'shish', 'primary', function () { HRG.openCandidate(null); }); add.prepend(HRG.icon('plus', 16));
      root.appendChild(HRG.pageHead('Nomzodlar kanbani', 'Kartani bosqichlar orasida sudrang yoki kartani ochib «Bosqichga o\'tkazish» ni tanlang.', add));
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
          onMove: function (c, to, idx) { HRG.moveCandidate(c, to, idx); }
        });
        HRG.clear(area); area.appendChild(boardApi.el); refreshBoard();
      }, function (e) { if (!HRG.stale(tok)) { HRG.clear(area); area.appendChild(HRG.errBox(e)); } });
    }
  };

  /* ---------- Nomzod paneli ---------- */
  // preset: {vakansiya_id, kompaniya, filial, lavozim} (yangi nomzod uchun)
  HRG.openCandidate = function (c, preset) {
    HRG.data.get('candidates').then(function (l) { cands = l; openCandidateImpl(c, preset); }, function (e) { HRG.toast(e.message, 'err'); });
  };
  function openCandidateImpl(c, preset) {
    var boot = HRG.state.boot, isNew = !c, d = c ? JSON.parse(JSON.stringify(c)) : Object.assign({ fio: '', telefon: '', telegram: '', kompaniya: HRG.state.company !== 'all' ? HRG.state.company : '', filial: '', vakansiya_id: '', lavozim: '', manba: '', rezyume_link: '', baho: 0, masul: HRG.user().login, maosh_kutilmasi: '', izoh: '', rad_sababi: '', ishga_chiqish_sana: '', bosqich: 'yangi' }, preset || {});
    var dr = HRG.drawer({ title: isNew ? 'Yangi nomzod' : d.fio, subtitle: isNew ? '' : d.id + ' · ' + HRG.stageLabel(d.bosqich) });
    var F_ = {}, err = h('div', { class: 'form-err', role: 'alert' });
    function inp(k, attrs) { var e = h('input', Object.assign({ type: 'text', value: d[k] || '', maxlength: 200 }, attrs || {})); F_[k] = e; return e; }
    var coSel = HRG.select([{ value: '', label: 'Tanlang…' }, { value: 'savod', label: HRG.CO.savod.full }, { value: 'avto', label: HRG.CO.avto.full }], d.kompaniya, { id: 'cd-ko' }); F_.kompaniya = coSel;
    var vakSel = h('select', { id: 'cd-vak' }); F_.vakansiya_id = vakSel;
    var filDl = h('datalist', { id: 'cd-fil' }), posDl = h('datalist', { id: 'cd-pos' });
    function fillLists() {
      var co = coSel.value, lists = boot.lists || { companies: [], positions: {} };
      HRG.clear(filDl); HRG.clear(posDl);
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
    function paintStars() { HRG.clear(stars); stars.appendChild(HRG.stars(baho, function (n) { baho = n; paintStars(); })); }
    paintStars();
    var masul = HRG.select([{ value: '', label: '— tanlanmagan —' }].concat(boot.users.map(function (u) { return { value: u.login, label: u.ism + ' (' + (HRG.ROLES[u.rol] || u.rol) + ')' }; })), d.masul, { id: 'cd-ms' }); F_.masul = masul;
    var manba = HRG.select([{ value: '', label: 'Tanlang…' }].concat(boot.sources), d.manba, { id: 'cd-mn' }); F_.manba = manba;
    var izoh = h('textarea', { rows: 3, maxlength: 3000 }); izoh.value = d.izoh || ''; F_.izoh = izoh;
    var form = h('div', { class: 'form-grid' },
      HRG.field('F.I.Sh', inp('fio', { autocomplete: 'off' }), { req: true, wide: true }),
      HRG.field('Telefon', inp('telefon', { type: 'tel', placeholder: '+998 90 123 45 67' })),
      HRG.field('Telegram', inp('telegram', { placeholder: '@username' })),
      HRG.field('Kompaniya', coSel, { req: true }),
      HRG.field('Vakansiya (so\'rov)', vakSel),
      HRG.field('Filial', inp('filial', { list: 'cd-fil' })), HRG.field('Lavozim', inp('lavozim', { list: 'cd-pos' })),
      HRG.field('Manba', manba), HRG.field('Baho', stars),
      HRG.field("Mas'ul", masul), HRG.field('Maosh kutilmasi', inp('maosh_kutilmasi', { placeholder: 'Masalan: 5 000 000' })),
      HRG.field('Rezyume havolasi', inp('rezyume_link', { type: 'url', placeholder: 'https://…', maxlength: 500 }), { wide: true }),
      d.bosqich === 'rad' ? HRG.field('Rad etish sababi', inp('rad_sababi'), { wide: true }) : null,
      d.bosqich === 'qabul' ? HRG.field('Ishga chiqish sanasi', inp('ishga_chiqish_sana', { type: 'date' }), { wide: true }) : null,
      HRG.field('Izoh', izoh, { wide: true }), filDl, posDl);
    fillLists();
    var top = h('div');
    function quick() {
      HRG.clear(top); if (isNew) return;
      var l = [];
      if (d.telefon && HRG.telHref(d.telefon)) l.push(h('a', { class: 'btn ghost sm', href: HRG.telHref(d.telefon) }, '☎ ' + d.telefon));
      if (HRG.tgHref(d.telegram)) l.push(h('a', { class: 'btn ghost sm', href: HRG.tgHref(d.telegram), target: '_blank', rel: 'noopener noreferrer' }, 'Telegram ' + d.telegram));
      if (HRG.safeUrl(d.rezyume_link)) l.push(h('a', { class: 'btn ghost sm', href: HRG.safeUrl(d.rezyume_link), target: '_blank', rel: 'noopener noreferrer' }, 'Rezyume'));
      if (d.arxiv) l.push(HRG.badge('Arxivda', 'warn'));
      top.appendChild(h('div', { class: 'quick' }, l));
    }
    quick();
    dr.body.appendChild(top);
    var moveBox = h('div');
    if (!isNew) {
      var ms = HRG.select(stages().map(function (s) { return { value: s.key, label: s.label }; }), d.bosqich, { id: 'cd-st' });
      var mb = HRG.btn("O'tkazish", 'primary sm', function () {
        if (ms.value === d.bosqich) { HRG.toast('Nomzod allaqachon shu bosqichda.', 'warn'); return; }
        var cc = cands.filter(function (x) { return x.id === d.id; })[0] || c;
        HRG.moveCandidate(cc, ms.value, null, function (n) { if (n) { HRG.openCandidate(n); } });
      });
      moveBox.appendChild(h('div', { class: 'move-box' }, h('label', { for: 'cd-st', text: "Bosqichga o'tkazish" }), h('div', { class: 'move-row' }, ms, mb)));
    }
    dr.body.appendChild(moveBox);
    dr.body.appendChild(form); dr.body.appendChild(err);

    var hist = h('div', { class: 'hist' });
    if (!isNew) {
      var note = h('textarea', { rows: 2, maxlength: 2000, placeholder: 'Izoh yozing (suhbat natijasi, kelishuv…)' });
      var nb = HRG.btn("Izoh qo'shish", 'sm', function () {
        if (!note.value.trim()) { note.focus(); return; }
        nb.disabled = true;
        HRG.api('candidates.addNote', { id: d.id, matn: note.value.trim() }).then(function () { note.value = ''; nb.disabled = false; loadHist(); }, function (e) { nb.disabled = false; HRG.toast(e.message, 'err'); });
      });
      dr.body.appendChild(h('div', { class: 'hist-box' }, h('h4', { text: 'Izohlar va tarix' }), note, h('div', { class: 'row-end' }, nb), hist));
      var loadHist = function () {
        HRG.api('candidates.history', { id: d.id }).then(function (list) {
          HRG.clear(hist);
          if (!list.length) { hist.appendChild(h('p', { class: 'muted', text: 'Tarix bo\'sh.' })); return; }
          list.forEach(function (e) {
            var t = e.tur, text;
            if (t === 'bosqich') text = HRG.stageLabel(e.dan) + ' → ' + HRG.stageLabel(e.ga) + (e.matn ? ' (' + e.matn + ')' : '');
            else if (t === 'yaratildi') text = 'Nomzod qo\'shildi (' + HRG.stageLabel(e.ga) + ')';
            else if (t === 'izoh') text = e.matn;
            else if (t === 'tahrir') text = 'Tahrirlandi: ' + e.matn;
            else text = e.matn || t;
            hist.appendChild(h('div', { class: 'tl tl-' + t }, h('i'), h('div', null, h('p', { class: t === 'izoh' ? 'tl-note' : '', text: text }), h('small', { class: 'muted', text: HRG.userName(e.login) + ' · ' + HRG.fmtDateTime(e.vaqt) }))));
          });
        }, function () { HRG.clear(hist); hist.appendChild(h('p', { class: 'muted', text: 'Tarixni yuklab bo\'lmadi.' })); });
      };
      loadHist();
    }

    // Tugmalar
    var save = HRG.btn('Saqlash', 'primary', function () {
      err.textContent = '';
      var o = { id: d.id };
      ['fio', 'telefon', 'telegram', 'kompaniya', 'filial', 'vakansiya_id', 'lavozim', 'manba', 'rezyume_link', 'masul', 'maosh_kutilmasi', 'izoh', 'rad_sababi', 'ishga_chiqish_sana'].forEach(function (k) { if (F_[k]) o[k] = F_[k].value; else if (d[k] !== undefined) o[k] = d[k]; });
      o.baho = baho; if (isNew) { o.bosqich = 'yangi'; delete o.id; }
      if (o.fio.trim().length < 2) { err.textContent = 'F.I.Sh ni kiriting.'; F_.fio.focus(); return; }
      if (!o.kompaniya) { err.textContent = 'Kompaniyani tanlang.'; coSel.focus(); return; }
      save.disabled = true;
      HRG.api('candidates.save', { candidate: o }).then(function (n) {
        save.disabled = false; replaceLocal(n); refreshBoard(); HRG.toast(isNew ? 'Nomzod qo\'shildi' : 'Saqlandi');
        HRG.data.invalidate('vacancies'); if (isNew) dr.close(); else HRG.openCandidate(n);
        if (HRG.state.view === 'vakansiyalar' && HRG.views.vakansiyalar.refresh) HRG.views.vakansiyalar.refresh();
      }, function (e) { save.disabled = false; err.textContent = e.message; });
    });
    dr.foot.appendChild(save);
    if (!isNew) {
      dr.foot.appendChild(HRG.btn(d.arxiv ? 'Arxivdan chiqarish' : 'Arxivga olish', 'ghost', function () {
        HRG.api('candidates.archive', { id: d.id, arxiv: !d.arxiv }).then(function (n) { replaceLocal(n); refreshBoard(); HRG.data.invalidate('vacancies'); HRG.toast(n.arxiv ? 'Arxivga olindi' : 'Arxivdan chiqarildi'); dr.close(); }, function (e) { HRG.toast(e.message, 'err'); });
      }));
      if (HRG.can(['admin', 'hr'])) dr.foot.appendChild(HRG.btn("O'chirish", 'danger ghost', function () {
        HRG.confirm("Nomzodni o'chirish", '«' + d.fio + '» butunlay o\'chiriladi. Qaytarib bo\'lmaydi. Arxivga olish xavfsizroq.', "O'chirish", true).then(function (ok) {
          if (!ok) return;
          HRG.api('candidates.delete', { id: d.id }).then(function () { cands = cands.filter(function (x) { return x.id !== d.id; }); HRG.data.set('candidates', cands); refreshBoard(); HRG.data.invalidate('vacancies'); HRG.toast("O'chirildi"); dr.close(); }, function (e) { HRG.toast(e.message, 'err'); });
        });
      }));
    }
  }
})();
