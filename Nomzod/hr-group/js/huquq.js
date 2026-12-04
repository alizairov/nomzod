/* HR Group — Huquqlar (faqat admin): profillar (rollar) x ruxsatlar matritsasi.
   Server haqiqat manbai: katalog, standartlar va tekshiruv HRGroup.gs da. Bu yerda faqat tahrirlash interfeysi. */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h;
  var LOCK_TIP = "Administrator hamma narsani ko'radi";
  var SYS_TIP = 'Faqat administrator uchun';

  // Moduldagi holat: bo'limdan chiqib qaytsangiz yoki fon yangilanishi sahifani qayta chizsa, saqlanmagan o'zgarishlar yo'qolmaydi.
  var cfg = null;            // server: {profiles:[{key,label,builtin,perms,count}], groups, deps}
  var draft = null;          // {profilKey: [ruxsatlar]} — tahrirlanayotgan nusxa
  var UI = null;             // joriy chizilgan sahifa: {cells, gbox, ...}

  function saved(key) { var p = cfg.profiles.filter(function (x) { return x.key === key; })[0]; return p ? p.perms : []; }
  function has(key, perm) { return draft[key].indexOf(perm) >= 0; }
  function editable() { return cfg.profiles.filter(function (p) { return p.key !== 'admin'; }); }
  function permsOfGroup(g) { return g.items.map(function (i) { return i.key; }); }
  function labelOf(perm) { var l = perm; cfg.groups.forEach(function (g) { g.items.forEach(function (i) { if (i.key === perm) l = i.label; }); }); return l; }
  function countText(n) { return n + ' foydalanuvchi'; }

  function adopt(next, keepDraft) {   // serverdan kelgan sozlamani qabul qilish; mavjud tahrirlarni saqlab qolish
    var old = draft || {};
    cfg = next; draft = {};
    editable().forEach(function (p) { draft[p.key] = keepDraft && old[p.key] ? old[p.key].slice() : p.perms.slice(); });
  }
  function setPerm(key, perm, on) {
    var a = draft[key], i = a.indexOf(perm);
    if (on && i < 0) a.push(perm); else if (!on && i >= 0) a.splice(i, 1);
  }
  // Bog'liqlik: edit/delete/all/export belgilansa ko'rish ham belgilanadi; ko'rish olib tashlansa, unga bog'liqlar ham olinadi.
  function toggle(key, perm, on) {
    var note = '';
    if (on) {
      setPerm(key, perm, true);
      var par = cfg.deps[perm];
      if (par && !has(key, par)) { setPerm(key, par, true); note = "«" + labelOf(perm) + "» ko'rishni ham o'z ichiga oladi: «" + labelOf(par) + '» ham belgilandi.'; }
    } else {
      setPerm(key, perm, false);
      var dep = Object.keys(cfg.deps).filter(function (d) { return cfg.deps[d] === perm && has(key, d); });
      dep.forEach(function (d) { setPerm(key, d, false); });
      if (dep.length) note = "«" + labelOf(perm) + '» olib tashlangani uchun unga bog\'liq ' + dep.length + ' ta ruxsat ham olib tashlandi.';
    }
    return note;
  }
  function dirtyCells() {
    var n = 0;
    if (!cfg || !draft) return 0;
    editable().forEach(function (p) {
      var a = draft[p.key] || [], b = p.perms;
      a.forEach(function (k) { if (b.indexOf(k) < 0) n++; });
      b.forEach(function (k) { if (a.indexOf(k) < 0) n++; });
    });
    return n;
  }
  window.addEventListener('beforeunload', function (e) { if (dirtyCells() > 0) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- Kichik UI qismlari ---------- */
  function checkSvg() {
    return HRG.svg('svg', { viewBox: '0 0 24 24', width: 16, height: 16, fill: 'none', stroke: 'currentColor', 'stroke-width': 3.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'hq-ic' },
      HRG.svg('path', { d: 'M5 12.5l4.5 4.5L19 7.5', class: 'hq-tick' }), HRG.svg('path', { d: 'M6 12h12', class: 'hq-dash' }));
  }
  // Maxsus checkbox: haqiqiy <input type=checkbox> (klaviatura/ekran o'quvchi), ustida chiroyli quti
  function cbox(o) {
    var inp = h('input', { type: 'checkbox', 'aria-label': o.aria, disabled: o.locked ? true : null, onchange: o.onChange });
    var lockIc = o.locked ? HRG.icon('lock', 13) : null;
    var lab = h('label', { class: 'hq-cb' + (o.locked ? ' locked' : '') + (o.group ? ' grp' : ''), title: o.locked ? LOCK_TIP : null }, inp, h('span', { class: 'hq-box', 'aria-hidden': 'true' }, o.locked ? lockIc : checkSvg()));
    return { el: lab, input: inp };
  }
  function dashCell(aria) { return h('span', { class: 'hq-na', title: SYS_TIP, 'aria-label': aria || SYS_TIP, role: 'img', text: '—' }); }

  /* ---------- Jadval ---------- */
  function buildTable() {
    UI.cells = {}; UI.tds = {}; UI.gbox = {}; UI.cbox = {};
    var profs = cfg.profiles, head = h('tr', null, h('th', { class: 'hq-corner', scope: 'col' }, h('span', { text: 'Ruxsat' }), h('small', { text: 'Profillar bo\'yicha' })));
    profs.forEach(function (p) {
      var isAdm = p.key === 'admin', actions = null;
      if (!isAdm) {
        var all = h('button', { type: 'button', class: 'hq-link', title: 'Barcha ruxsatlarni belgilash / tozalash (Tizim bundan mustasno)', 'aria-label': p.label + ": hammasini belgilash yoki tozalash", onclick: function () { colAll(p.key); } }, 'Hammasi');
        var ren = h('button', { type: 'button', class: 'icon-btn sm', title: "Nomini o'zgartirish", 'aria-label': p.label + ": nomini o'zgartirish", onclick: function () { renameProfile(p); } }, HRG.icon('pencil', 15));
        var del = p.builtin ? null : h('button', { type: 'button', class: 'icon-btn sm danger', title: "Profilni o'chirish", 'aria-label': p.label + ": profilni o'chirish", onclick: function () { deleteProfile(p); } }, HRG.icon('trash', 15));
        actions = h('div', { class: 'hq-pa' }, all, ren, del);
      }
      head.appendChild(h('th', { class: 'hq-col' + (isAdm ? ' adm' : ''), scope: 'col', 'data-key': p.key },
        h('div', { class: 'hq-pn' }, isAdm ? HRG.icon('lock', 14) : null, h('b', { text: p.label }), p.builtin && !isAdm ? h('span', { class: 'hq-tag', text: "o'rnatilgan" }) : null),
        h('div', { class: 'hq-pc', text: isAdm ? 'Doim to\'liq huquq' : countText(p.count || 0) }), actions));
    });
    var tb = h('tbody');
    cfg.groups.forEach(function (g) {
      var sys = !!g.admin, keys = permsOfGroup(g);
      var gtr = h('tr', { class: 'hq-g' + (sys ? ' sys' : ''), 'data-group': g.key });
      gtr.appendChild(h('th', { scope: 'row', class: 'hq-gh' }, h('div', { class: 'hq-ghi' }, h('span', { class: 'hq-gi' }, HRG.icon(g.icon || 'gear', 16)), h('b', { text: g.label }), h('span', { class: 'hq-gc', text: keys.length + ' ta' }), sys ? h('span', { class: 'hq-tag adm', text: 'faqat administrator' }) : null)));
      profs.forEach(function (p) {
        var td = h('td', { class: 'hq-c' });
        if (p.key === 'admin') td.appendChild(cbox({ locked: true, group: true, aria: p.label + ': ' + g.label + ' (hammasi)' }).el);
        else if (sys) td.appendChild(dashCell());
        else { var cb = cbox({ group: true, aria: p.label + ': ' + g.label + ' — hammasini belgilash', onChange: function () { groupToggle(p.key, g); } }); UI.gbox[p.key + '|' + g.key] = cb.input; td.appendChild(cb.el); }
        gtr.appendChild(td);
      });
      tb.appendChild(gtr);
      g.items.forEach(function (it, idx) {
        var tr = h('tr', { class: 'hq-r' + (idx % 2 ? ' alt' : ''), 'data-perm': it.key });
        tr.appendChild(h('th', { scope: 'row', class: 'hq-p' }, h('div', { class: 'hq-pl', text: it.label }), h('div', { class: 'hq-pd', text: it.desc || '' })));
        profs.forEach(function (p) {
          var td = h('td', { class: 'hq-c' });
          if (p.key === 'admin') td.appendChild(cbox({ locked: true, aria: p.label + ': ' + it.label }).el);
          else if (sys) td.appendChild(dashCell());
          else {
            var cb = cbox({ aria: p.label + ': ' + it.label, onChange: function () { var note = toggle(p.key, it.key, cb.input.checked); refresh(note); } });
            UI.cells[p.key + '|' + it.key] = cb.input; UI.tds[p.key + '|' + it.key] = td; td.appendChild(cb.el);
          }
          tr.appendChild(td);
        });
        tb.appendChild(tr);
      });
    });
    return h('table', { class: 'hq-tbl' }, h('thead', null, head), tb);
  }
  function groupToggle(key, g) {
    var keys = permsOfGroup(g), all = keys.every(function (k) { return has(key, k); });
    keys.forEach(function (k) { setPerm(key, k, !all); });
    refresh(all ? '' : (g.label + ': hamma ruxsat belgilandi.'));
  }
  function colAll(key) {
    var keys = [];
    cfg.groups.forEach(function (g) { if (!g.admin) keys = keys.concat(permsOfGroup(g)); });
    var all = keys.every(function (k) { return has(key, k); });
    keys.forEach(function (k) { setPerm(key, k, !all); });
    refresh(all ? 'Barcha ruxsatlar tozalandi.' : 'Barcha ruxsatlar belgilandi.');
  }

  var hintT = 0;
  function hint(text) {
    if (!UI || !UI.hint) return;
    clearTimeout(hintT);
    UI.hintText.textContent = text || UI.defHint;
    UI.hint.classList.toggle('on', !!text);
    if (text) hintT = setTimeout(function () { UI.hintText.textContent = UI.defHint; UI.hint.classList.remove('on'); }, 5200);
  }
  // Holatni DOMga yozish: belgilar, guruh tri-state, o'zgargan katakchalar, saqlash paneli
  function refresh(note) {
    if (!UI) return;
    editable().forEach(function (p) {
      cfg.groups.forEach(function (g) {
        if (g.admin) return;
        var n = 0, keys = permsOfGroup(g);
        keys.forEach(function (k) {
          var id = p.key + '|' + k, on = has(p.key, k), inp = UI.cells[id], was = saved(p.key).indexOf(k) >= 0;
          if (inp) { inp.checked = on; UI.tds[id].classList.toggle('chg', on !== was); }
          if (on) n++;
        });
        var gb = UI.gbox[p.key + '|' + g.key];
        if (gb) { gb.checked = n === keys.length; gb.indeterminate = n > 0 && n < keys.length; }
      });
    });
    var n = dirtyCells();
    UI.bar.hidden = n === 0;
    UI.barText.textContent = n + " ta o'zgarish saqlanmagan";
    if (note !== undefined) hint(note);
  }

  /* ---------- Amallar ---------- */
  function finish(next, msg, keep) {
    adopt(next, keep);
    if (UI) { rebuild(); }
    if (msg) HRG.toast(msg);
    HRG.sync({ force: true }).catch(function () { });    // menyu, profil nomlari va ruxsatlar yangilansin
  }
  function save() {
    var matrix = {}; editable().forEach(function (p) { matrix[p.key] = draft[p.key].slice(); });
    UI.saveBtn.disabled = true; UI.cancelBtn.disabled = true; UI.saveBtn.textContent = 'Saqlanmoqda…';
    HRG.mutate('huquq.save', { matrix: matrix }).then(function (r) {
      finish(r, "Saqlandi. Foydalanuvchilarda o'zgarish keyingi yangilanishda ko'rinadi.", false);
    }, function (e) { HRG.toast(e.message, 'err'); }).then(function () { if (UI) { UI.saveBtn.disabled = false; UI.cancelBtn.disabled = false; UI.saveBtn.textContent = 'Saqlash'; } });
  }
  function cancel() { adopt(cfg, false); refresh(''); HRG.toast("O'zgarishlar bekor qilindi", 'warn'); }
  function resetAll() {
    HRG.confirm('Standartga qaytarish', "O'rnatilgan HR va Rekruter profillari boshlang'ich ruxsat va nomlariga qaytadi. Qo'shilgan profillarda faqat «Bosh sahifa» qoladi. Saqlanmagan o'zgarishlar ham yo'qoladi.", 'Qaytarish', true).then(function (ok) {
      if (!ok) return;
      HRG.mutate('huquq.reset', {}).then(function (r) { finish(r, 'Standart ruxsatlar tiklandi.', false); }, function (e) { HRG.toast(e.message, 'err'); });
    });
  }
  function nameModal(title, label, value, okLabel, run) {
    var inp = h('input', { type: 'text', maxlength: 40, value: value || '', placeholder: 'Masalan: Rahbar', autocomplete: 'off' }), err = h('div', { class: 'form-err', role: 'alert' });
    HRG.modal({
      title: title, body: h('div', { class: 'form-grid' }, HRG.field(label, inp, { req: true, wide: true, hint: 'Istalgan tilda yozish mumkin. Ichki kalit avtomatik yaratiladi.' }), err),
      actions: [{ label: 'Bekor qilish', kind: 'ghost', onClick: function (c) { c(); } }, { label: okLabel, kind: 'primary', onClick: function (c, b) {
        err.textContent = ''; if (inp.value.trim().length < 2) { err.textContent = 'Nomni kiriting (kamida 2 ta belgi).'; inp.focus(); return; }
        b.disabled = true; run(inp.value.trim()).then(function () { c(); }, function (e) { b.disabled = false; err.textContent = e.message; });
      } }]
    });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var b = HRG.$('.modal-foot .btn.primary'); if (b) b.click(); } });
  }
  function addProfile() {
    nameModal("Profil qo'shish", 'Profil nomi', '', "Qo'shish", function (label) {
      return HRG.mutate('huquq.addProfile', { label: label }).then(function (r) {
        var key = r.key; delete r.key; finish(r, '«' + label + "» profili qo'shildi. Hozircha faqat «Bosh sahifa» belgilangan.", true);
        setTimeout(function () { var th = HRG.$('.hq-col[data-key="' + key + '"]'); if (th) { th.classList.add('flash'); th.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); setTimeout(function () { th.classList.remove('flash'); }, 2400); } }, 60);
      });
    });
  }
  function renameProfile(p) {
    nameModal("Profil nomini o'zgartirish", 'Yangi nom', p.label, 'Saqlash', function (label) {
      return HRG.mutate('huquq.renameProfile', { key: p.key, label: label }).then(function (r) { finish(r, 'Nom yangilandi.', true); });
    });
  }
  function deleteProfile(p) {
    HRG.confirm("Profilni o'chirish", '«' + p.label + "» profili o'chiriladi. Unda faol foydalanuvchi bo'lmasligi kerak.", "O'chirish", true).then(function (ok) {
      if (!ok) return;
      HRG.mutate('huquq.deleteProfile', { key: p.key }).then(function (r) { finish(r, "Profil o'chirildi.", true); }, function (e) { HRG.toast(e.message, 'err'); });
    });
  }

  /* ---------- Sahifa ---------- */
  function rebuild() {
    if (!UI) return;
    HRG.clear(UI.tableBox); UI.tableBox.appendChild(buildTable()); refresh();
  }
  function legend() {
    var item = function (ic, t) { return h('li', null, ic, h('span', { text: t })); };
    return h('section', { class: 'card hq-legend', 'aria-label': 'Belgilar izohi' }, h('h3', { text: 'Belgilar izohi' }),
      h('ul', null,
        item(h('span', { class: 'hq-cb static' }, h('span', { class: 'hq-box on' }, checkSvg())), "ruxsat bor"),
        item(h('span', { class: 'hq-cb static' }, h('span', { class: 'hq-box' })), "ruxsat yo'q"),
        item(h('span', { class: 'hq-cb static locked' }, h('span', { class: 'hq-box' }, HRG.icon('lock', 13))), "o'zgartirib bo'lmaydi (administrator hamma narsani ko'radi)"),
        item(h('span', { class: 'hq-na', text: '—' }), "Tizim bo'limi faqat administratorga tegishli"),
        item(h('span', { class: 'hq-dot' }), "saqlanmagan o'zgarish")),
      h('p', { class: 'muted' }, HRG.icon('info', 15), ' «Tahrirlash» (yoki o\'chirish, hammasini ko\'rish, eksport) ruxsati «ko\'rish»ni ham o\'z ichiga oladi: uni belgilasangiz «ko\'rish» o\'zi belgilanadi, «ko\'rish»ni olib tashlasangiz unga bog\'liq ruxsatlar ham olib tashlanadi.'),
      h('p', { class: 'muted' }, "Ruxsatlar serverda har so'rovda tekshiriladi, shuning uchun o'zgarish saqlangach darhol amal qiladi; foydalanuvchining menyusi esa keyingi yangilanishda (≈1–3 daqiqa yoki «Yangilash») o'zgaradi."));
  }

  HRG.views.huquqlar = {
    render: function (root, tok) {
      var add = HRG.btn("Profil qo'shish", 'primary', addProfile); add.prepend(HRG.icon('plus', 16));
      var rst = HRG.btn('Standartga qaytarish', '', resetAll); rst.prepend(HRG.icon('undo', 16));
      root.appendChild(HRG.pageHead('Huquqlar', "Qaysi profil platformada nimalarni ko'radi va o'zgartira oladi", [add, rst]));
      var box = h('div', { class: 'card flush hq-card' }, HRG.skeleton(6)); root.appendChild(box);
      HRG.api('huquq.get').then(function (r) {
        if (HRG.stale(tok)) return;
        adopt(r, !!draft && dirtyCells() > 0 ? true : false);
        var defHint = "Katakchani belgilab, so'ng «Saqlash» tugmasini bosing.";
        var hintText = h('span', { text: defHint }), hintEl = h('div', { class: 'hq-hint', role: 'status', 'aria-live': 'polite' }, HRG.icon('info', 16), hintText);
        var tableBox = h('div', { class: 'hq-wrap', tabindex: '-1' });
        var saveBtn = HRG.btn('Saqlash', 'primary', save), cancelBtn = HRG.btn('Bekor qilish', 'ghost', cancel), barText = h('b', { text: '' });
        var bar = h('div', { class: 'hq-bar', role: 'region', 'aria-label': "Saqlanmagan o'zgarishlar", hidden: true }, h('span', { class: 'hq-dot big', 'aria-hidden': 'true' }), h('span', { class: 'hq-bar-t' }, barText), h('span', { class: 'grow' }), cancelBtn, saveBtn);
        UI = { tableBox: tableBox, bar: bar, barText: barText, saveBtn: saveBtn, cancelBtn: cancelBtn, hint: hintEl, hintText: hintText, defHint: defHint };
        HRG.clear(box); box.appendChild(hintEl); box.appendChild(tableBox);
        root.appendChild(bar); root.appendChild(legend());
        rebuild();
      }, function (e) { if (!HRG.stale(tok)) { HRG.clear(box); box.appendChild(HRG.errBox(e)); } });
    }
  };
})();
