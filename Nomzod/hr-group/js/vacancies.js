/* HR Group — Vakansiyalar (So'rovlar jadvalidan) */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h;
  function noop() { }
  var VF = { holat: 'open', q: '' }, vacs = [], tableBox = null, tokKeep = 0;
  var PRIO = { 'Shoshilinch': 'bad', 'Yuqori': 'warn', 'Oddiy': 'info', 'Past': '' };
  var STATUS_CLS = { 'Yangi': 'info', 'Ishda': 'warn', 'Nomzodlar yuborildi': 'violet', 'Suhbat bosqichida': 'orange', 'Yopildi': 'ok', "To'xtatildi": '', 'Bekor qilindi': 'bad' };

  function remainCell(v) {
    var d = v.qolgan_kun;
    if (d == null) return h('span', { class: 'muted', text: '—' });
    return h('span', { class: 'remain' + (d < 0 ? ' bad' : d <= 3 ? ' warn' : ''), text: d < 0 ? '−' + Math.abs(d) + ' (o\'tgan)' : String(d) });
  }
  function stageChips(v) {
    var n = v.nomzodlar || { total: 0 };
    var chips = HRG.state.boot.stages.filter(function (s) { return n[s.key]; }).map(function (s) { return h('span', { class: 'sc', title: s.label + ': ' + n[s.key] }, h('i', { style: { background: HRG.STAGE_COLOR[s.key] } }), String(n[s.key])); });
    return h('div', { class: 'stg' }, h('b', { text: String(n.total || 0) }), chips);
  }
  function masulSelect(v, onChange) {
    var users = HRG.state.boot.users, opts = [{ value: '', label: '—' }].concat(users.map(function (u) { return { value: u.login, label: u.ism }; }));
    if (v.masul_matn && !v.masul) opts.push({ value: '__x', label: v.masul_matn });
    var s = HRG.select(opts, v.masul || (v.masul_matn ? '__x' : ''), { 'aria-label': "Mas'ul HR" });
    s.addEventListener('change', function () { if (s.value === '__x') return; onChange(s.value, s); });
    return s;
  }
  function holatSelect(v, onChange) {
    var s = HRG.select(HRG.state.boot.vacancyStatuses, v.holat, { 'aria-label': 'Holat', class: 'st-sel st-' + (STATUS_CLS[v.holat] || 'x') });
    s.addEventListener('change', function () { onChange(s.value, s); });
    return s;
  }
  // Optimistik: o'zgarish darhol jadvalda; so'rov fonda; server javobi omborga qo'shiladi; xatoda qaytariladi.
  function update(v, patch, label) {
    var vac = HRG.data.list('vacancies').filter(function (x) { return x.id === v.id; })[0] || v;
    var prev = { holat: vac.holat, qolgan_kun: vac.qolgan_kun, yopilgan: vac.yopilgan, masul: vac.masul, masul_matn: vac.masul_matn, hr_izohi: vac.hr_izohi };
    if (patch.holat !== undefined) {
      var closed = patch.holat === 'Yopildi' || patch.holat === 'Bekor qilindi';
      vac.holat = patch.holat; vac.qolgan_kun = closed || !vac.deadline ? null : HRG.dayDiff(HRG.today(), vac.deadline);
      if (patch.holat === 'Yopildi' && prev.holat !== 'Yopildi') vac.yopilgan = new Date().toISOString();
    }
    if (patch.masul !== undefined) { vac.masul = patch.masul; vac.masul_matn = patch.masul ? HRG.userName(patch.masul) : ''; }
    if (patch.hr_izohi !== undefined) vac.hr_izohi = patch.hr_izohi;
    HRG.data.touch(); renderTable();
    return HRG.mutate('vacancies.update', Object.assign({ id: v.id }, patch)).then(function (n) {
      HRG.data.upsert('vacancies', n); renderTable(); HRG.toast(label || 'Saqlandi'); return n;
    }, function (e) { Object.assign(vac, prev); HRG.data.touch(); renderTable(); HRG.toast(e.message, 'err'); throw e; });
  }

  // O'chirish: tasdiq oynasi -> ekranda darhol olinadi -> serverda; xatoda qaytariladi. Nusxasi jadvaldagi «O'chirilgan so'rovlar» varag'ida qoladi.
  function askDelete(v, after) {
    var n = (v.nomzodlar && v.nomzodlar.total) || 0;
    HRG.confirm("Vakansiya so'rovini o'chirish", v.id + ' · «' + v.vakansiya + '» (' + v.filial + ") ro'yxatdan o'chiriladi." + (n ? ' Unga ' + n + " ta nomzod bog'langan: nomzodlar saqlanadi, lekin vakansiyasiz qoladi." : '') + " Nusxasi Google Sheets'dagi «O'chirilgan so'rovlar» varag'ida qoladi.", "O'chirish", true).then(function (ok) {
      if (!ok) return;
      var snap = HRG.data.snapshot(['vacancies']);
      HRG.data.remove('vacancies', v.id); vacs = HRG.data.list('vacancies'); renderTable(); if (after) after();
      HRG.mutate('vacancies.delete', { id: v.id }).then(function () { HRG.toast(v.id + " o'chirildi"); },
        function (e) { HRG.data.restore(snap); vacs = HRG.data.list('vacancies'); renderTable(); HRG.toast(e.message, 'err'); });
    });
  }

  function filtered() {
    var q = HRG.norm(VF.q);
    return vacs.filter(function (v) {
      if (!HRG.coOk(v.company)) return false;
      if (VF.holat === 'open' ? !HRG.isOpenVac(v) : (VF.holat !== 'all' && v.holat !== VF.holat)) return false;
      return !q || HRG.norm([v.id, v.vakansiya, v.filial, v.sorovchi].join(' ')).indexOf(q) >= 0;
    });
  }
  function renderTable() {
    if (!tableBox) return;
    var list = filtered(); HRG.clear(tableBox);
    var cnt = document.getElementById('vk-count'); if (cnt) cnt.textContent = list.length + ' ta so\'rov';
    if (!list.length) { tableBox.appendChild(HRG.empty("So'rov topilmadi", "Filtrni o'zgartirib ko'ring.")); return; }
    var head = ['ID', 'Kompaniya', 'Filial', 'Vakansiya', 'Soni', 'Deadline', 'Qolgan kun', 'Ustuvorlik', 'Holat', "Mas'ul HR", 'Nomzodlar'];
    var canDel = HRG.perm('vak.delete'); if (canDel) head.push('');
    var tb = h('tbody');
    list.forEach(function (v) {
      var tr = h('tr', { class: 'clickable' + (v.qolgan_kun != null && v.qolgan_kun < 0 ? ' row-bad' : ''), tabindex: '0', 'aria-label': v.id + ' ' + v.vakansiya });
      var open = function () { openDetail(v); };
      tr.addEventListener('click', function (e) { if (!/^(SELECT|OPTION|A|BUTTON|INPUT)$/.test(e.target.tagName)) open(); });
      tr.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target === tr) open(); });
      var hs = holatSelect(v, function (val) { update(v, { holat: val }, 'Holat yangilandi').then(renderTable, noop); });
      var ms = masulSelect(v, function (val) { update(v, { masul: val }, "Mas'ul yangilandi").catch(noop); });
      if (!HRG.perm('vak.edit')) { hs.disabled = true; ms.disabled = true; }
      tr.appendChild(h('td', { class: 'nowrap' }, h('b', { text: v.id })));
      tr.appendChild(h('td', null, HRG.coDot(v.company), ' ', HRG.CO[v.company] ? HRG.CO[v.company].name : v.kompaniya));
      tr.appendChild(h('td', { text: v.filial }));
      tr.appendChild(h('td', null, h('b', { text: v.vakansiya })));
      tr.appendChild(h('td', { class: 'n', text: String(v.soni) }));
      tr.appendChild(h('td', { class: 'nowrap', text: HRG.fmtDate(v.deadline) }));
      tr.appendChild(h('td', { class: 'n' }, remainCell(v)));
      tr.appendChild(h('td', null, v.ustuvorlik ? HRG.badge(v.ustuvorlik, PRIO[v.ustuvorlik] || '') : ''));
      tr.appendChild(h('td', null, hs)); tr.appendChild(h('td', null, ms)); tr.appendChild(h('td', null, stageChips(v)));
      if (canDel) tr.appendChild(h('td', null, HRG.btn("O'chirish", 'danger ghost sm', function () { askDelete(v); })));
      tb.appendChild(tr);
    });
    tableBox.appendChild(h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, head.map(function (x, i) { return h('th', { text: x, class: i === 4 || i === 6 ? 'n' : '' }); }))), tb)));
  }

  function dl(rows) {
    return h('dl', { class: 'dl' }, rows.filter(function (r) { return r[1] !== '' && r[1] != null; }).map(function (r) { return [h('dt', { text: r[0] }), h('dd', { text: String(r[1]) })]; }));
  }
  function openDetail(v0) {
    var v = vacs.filter(function (x) { return x.id === v0.id; })[0] || v0;
    var dr = HRG.drawer({ title: v.vakansiya, subtitle: v.id + ' · ' + (HRG.CO[v.company] ? HRG.CO[v.company].full : v.kompaniya) + ' · ' + v.filial });
    var sal = v.maosh_dan || v.maosh_gacha ? (HRG.fmtMoney(v.maosh_dan) || '…') + ' – ' + (HRG.fmtMoney(v.maosh_gacha) || '…') + " so'm" : '';
    var hs = HRG.select(HRG.state.boot.vacancyStatuses, v.holat, { id: 'vd-h' });
    var ms = HRG.select([{ value: '', label: '—' }].concat(HRG.state.boot.users.map(function (u) { return { value: u.login, label: u.ism }; })), v.masul, { id: 'vd-m' });
    var note = h('textarea', { rows: 3, maxlength: 2000 }); note.value = v.hr_izohi || '';
    var canEdit = HRG.perm('vak.edit'), save = HRG.btn('Saqlash', 'primary', function () {
      update(v, { holat: hs.value, masul: ms.value, hr_izohi: note.value }).catch(noop);
      dr.close();
    });
    if (!canEdit) hs.disabled = ms.disabled = note.disabled = true;
    else dr.foot.appendChild(save);
    if (HRG.perm('vak.delete')) dr.foot.appendChild(HRG.btn("O'chirish", 'danger ghost', function () { askDelete(v, function () { dr.close(); }); }));
    dr.body.appendChild(h('div', { class: 'box-hr' }, h('h4', { text: 'HR boshqaruvi' }), h('div', { class: 'form-grid' }, HRG.field('Holat', hs), HRG.field("Mas'ul HR", ms), HRG.field('HR izohi', note, { wide: true })), h('p', { class: 'muted', text: canEdit ? "Faqat shu 3 ta maydon So'rovlar jadvaliga yoziladi." : "Sizda vakansiya holatini o'zgartirish huquqi yo'q (faqat ko'rish)." })));
    dr.body.appendChild(h('h4', { class: 'sec-sm', text: "So'rov tafsilotlari" }));
    dr.body.appendChild(dl([['Deadline', HRG.fmtDate(v.deadline) + (v.qolgan_kun != null ? ' (' + (v.qolgan_kun < 0 ? Math.abs(v.qolgan_kun) + ' kun o\'tgan' : v.qolgan_kun + ' kun qoldi') + ')' : '')], ['Soni', v.soni], ['Ustuvorlik', v.ustuvorlik], ['Yuborilgan', HRG.fmtDateTime(v.yuborilgan)], ["So'rovchi", v.sorovchi + (v.sorovchi_lavozimi ? ' (' + v.sorovchi_lavozimi + ')' : '')], ['Sabab', v.sabab], ["Kim o'rniga", v.kim_orniga], ['Bandlik turi', v.bandlik], ['Ish jadvali', v.jadval], ['Maosh', sal], ['Vazifalar', v.vazifalar], ['Tajriba', v.tajriba], ["Ma'lumoti", v.malumot], ['Tillar', v.tillar], ["Qo'shimcha talablar", v.qoshimcha], ['Suhbatda qatnashadi', v.suhbat], ['Izoh', v.izoh]]));
    var list = h('div', { class: 'cand-list' });
    if (HRG.perm('kanban.view')) dr.body.appendChild(h('div', { class: 'hist-box' }, h('div', { class: 'row-between' }, h('h4', { text: 'Bog\'langan nomzodlar' }),
      HRG.perm('kanban.edit') ? HRG.btn("Nomzod qo'shish", 'primary sm', function () { HRG.openCandidate(null, { vakansiya_id: v.id, kompaniya: v.company, filial: v.filial, lavozim: v.vakansiya }); }) : null), list));
    if (HRG.perm('kanban.view')) HRG.data.get('candidates').then(function (cs) {
      var mine = cs.filter(function (c) { return c.vakansiya_id === v.id && !c.arxiv; });
      if (!mine.length) { list.appendChild(h('p', { class: 'muted', text: "Hali nomzod bog'lanmagan." })); return; }
      mine.forEach(function (c) {
        list.appendChild(h('button', { type: 'button', class: 'cand-row', onclick: function () { HRG.openCandidate(c); } }, h('b', { text: c.fio }), h('span', { class: 'chip', style: { '--c': HRG.STAGE_COLOR[c.bosqich] }, text: HRG.stageLabel(c.bosqich) }), HRG.stars(c.baho)));
      });
    });
  }

  HRG.views.vakansiyalar = {
    refresh: function () { vacs = HRG.data.list('vacancies'); renderTable(); },
    render: function (root, tok) {
      root.appendChild(HRG.pageHead('Vakansiyalar', "Filial menejerlari yuborgan so'rovlar (Google Sheets: «So'rovlar»)"));
      var bar = h('div', { class: 'filters' });
      var q = h('input', { type: 'search', placeholder: 'Qidirish: ID, vakansiya, filial…', value: VF.q, 'aria-label': 'Qidirish', oninput: HRG.debounce(function (e) { VF.q = e.target.value; renderTable(); }, 150) });
      var hf = HRG.select([{ value: 'open', label: 'Ochiq so\'rovlar' }, { value: 'all', label: 'Barcha holatlar' }].concat(HRG.state.boot.vacancyStatuses.map(function (s) { return { value: s, label: s }; })), VF.holat, { 'aria-label': 'Holat bo\'yicha', onchange: function (e) { VF.holat = e.target.value; renderTable(); } });
      bar.appendChild(q); bar.appendChild(hf); bar.appendChild(h('span', { class: 'muted', id: 'vk-count' }));
      tableBox = h('div', { class: 'card flush' }, HRG.skeleton(5));
      root.appendChild(bar); root.appendChild(tableBox);
      HRG.data.all(['vacancies', 'candidates']).then(function (r) {
        if (HRG.stale(tok)) return;
        vacs = r[0]; renderTable();
        var m = /[?&]open=([\w-]+)/.exec(location.hash), id = HRG.state.openVac || (m && m[1]); HRG.state.openVac = null;
        var v = id && vacs.filter(function (x) { return x.id === id; })[0]; if (v) openDetail(v);
      }, function (e) { if (!HRG.stale(tok)) { HRG.clear(tableBox); tableBox.appendChild(HRG.errBox(e)); } });
    }
  };
})();
