/* HR Group — Sozlamalar (faqat admin): foydalanuvchilar, jurnal, jadvallar havolalari */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h;

  function showPassword(login, pass, title) {
    var inp = h('input', { type: 'text', value: pass, readonly: true, class: 'mono', 'aria-label': 'Parol', onfocus: function (e) { e.target.select(); } });
    HRG.modal({
      title: title, body: h('div', null, h('p', null, 'Foydalanuvchi: ', h('b', { text: login })), HRG.field('Yangi parol', inp), h('div', { class: 'notice warn', text: 'Bu parol faqat hozir ko\'rsatiladi. Nusxa oling va foydalanuvchiga xavfsiz yo\'l bilan yuboring.' })),
      actions: [{ label: 'Nusxa olish', kind: '', onClick: function (c, b) { inp.select(); try { navigator.clipboard.writeText(pass).then(function () { b.textContent = 'Nusxalandi'; }, function () { document.execCommand('copy'); b.textContent = 'Nusxalandi'; }); } catch (e) { document.execCommand('copy'); b.textContent = 'Nusxalandi'; } } }, { label: 'Yopish', kind: 'primary', onClick: function (c) { c(); } }]
    });
  }
  // Kompaniya tanlagichi: Bosh direktor (ceo) uchun majburiy (Hammasi yo'q); admin/hr/founder uchun kompaniya e'tiborga olinmaydi
  var CO_OPTS = [{ value: '', label: 'Hammasi' }, { value: 'savod', label: 'Savod' }, { value: 'avto', label: 'Avto Akbar' }];
  function coOpts(rol) { return rol === 'ceo' ? [{ value: '', label: '— tanlang —' }].concat(CO_OPTS.slice(1)) : CO_OPTS; }
  function coFree(rol) { return rol === 'admin' || rol === 'hr' || rol === 'founder'; }
  function addUser(done) {
    var login = h('input', { type: 'text', maxlength: 30, autocapitalize: 'none', placeholder: 'masalan: malika' }), ism = h('input', { type: 'text', maxlength: 80 });
    var rol = HRG.select(Object.keys(HRG.ROLES).map(function (k) { return { value: k, label: HRG.ROLES[k] }; }), 'hr'), err = h('div', { class: 'form-err', role: 'alert' });
    var komp = HRG.select(coOpts('ceo'), ''), kField = HRG.field('Kompaniya', komp, { wide: true, req: true, hint: "Bosh direktor faqat shu kompaniya ma'lumotini ko'radi" });
    function syncKomp() { kField.style.display = rol.value === 'ceo' ? '' : 'none'; }
    rol.addEventListener('change', syncKomp); syncKomp();
    HRG.modal({
      title: "Foydalanuvchi qo'shish", body: h('div', { class: 'form-grid' }, HRG.field('Login', login, { req: true, hint: 'kichik lotin harflari, raqam, nuqta, _' }), HRG.field('To\'liq ism', ism, { req: true }), HRG.field('Rol', rol, { wide: true }), kField, err),
      actions: [{ label: 'Bekor qilish', kind: 'ghost', onClick: function (c) { c(); } }, { label: "Qo'shish", kind: 'primary', onClick: function (c, b) {
        err.textContent = '';
        var k = rol.value === 'ceo' ? komp.value : '';
        if (rol.value === 'ceo' && !k) { err.textContent = 'Bosh direktor uchun kompaniyani tanlang.'; return; }
        b.disabled = true;
        HRG.api('users.add', { login: login.value, ism: ism.value, rol: rol.value, kompaniya: k }).then(function (r) { HRG.state.boot.users.push({ login: r.login, ism: ism.value.trim(), rol: rol.value, kompaniya: coFree(rol.value) ? '' : k }); HRG.data.touch(); c(); done(); showPassword(r.login, r.parol, 'Foydalanuvchi yaratildi'); }, function (e) { b.disabled = false; err.textContent = e.message; });
      } }]
    });
  }

  function editUser(u, done) {
    var ism = h('input', { type: 'text', maxlength: 80, value: u.ism }), err = h('div', { class: 'form-err', role: 'alert' });
    HRG.modal({
      title: 'Foydalanuvchini tahrirlash', body: h('div', { class: 'form-grid' }, HRG.field('Login', h('input', { type: 'text', value: u.login, disabled: true }), { hint: "Login o'zgarmaydi (vazifa va nomzodlarga bog'langan)" }), HRG.field("To'liq ism", ism, { req: true }), err),
      actions: [{ label: 'Bekor qilish', kind: 'ghost', onClick: function (c) { c(); } }, { label: 'Saqlash', kind: 'primary', onClick: function (c, b) {
        err.textContent = ''; var v = ism.value.trim(); if (v.length < 2) { err.textContent = 'Ismni kiriting.'; return; }
        if (v === u.ism) { c(); return; }
        b.disabled = true;
        HRG.api('users.update', { login: u.login, ism: v }).then(function () { (HRG.state.boot.users || []).forEach(function (x) { if (x.login === u.login) x.ism = v; }); if (HRG.user().login === u.login) HRG.user().ism = v; HRG.data.touch(); HRG.toast('Saqlandi'); c(); done(); }, function (e) { b.disabled = false; err.textContent = e.message; });
      } }]
    });
    setTimeout(function () { ism.focus(); ism.select(); }, 50);
  }

  HRG.views.sozlamalar = {
    render: function (root, tok) {
      var hq = HRG.btn('Huquqlar', '', function () { HRG.nav('huquqlar'); }); hq.prepend(HRG.icon('shield', 16));
      root.appendChild(HRG.pageHead('Sozlamalar', 'Foydalanuvchilar, jurnal va ma\'lumot manbalari', hq));
      var uBox = h('div', { class: 'card flush' }, HRG.skeleton(3)), jBox = h('div', { class: 'card flush' }, HRG.skeleton(3));
      var links = (HRG.state.boot.links || []);
      var info = h('section', { class: 'card' }, h('h3', { text: "Ma'lumot manbalari (Google Sheets)" }),
        h('ul', { class: 'links' }, links.map(function (l) { return h('li', null, l.url.indexOf('http') === 0 ? h('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer', text: l.name }) : h('span', { text: l.name })); })),
        h('p', { class: 'muted', text: "Xodimlar jadvali faqat o'qiladi. So'rovlar jadvaliga faqat Holat, Mas'ul HR va HR izohi ustunlari yoziladi." }));
      var add = HRG.btn("Foydalanuvchi qo'shish", 'primary', function () { addUser(loadUsers); }); add.prepend(HRG.icon('plus', 16));
      root.appendChild(h('div', { class: 'row-between sec-row' }, h('h2', { class: 'sec-t', text: 'Foydalanuvchilar' }), add)); root.appendChild(uBox);
      root.appendChild(h('div', { class: 'spacer' })); root.appendChild(info);
      root.appendChild(h('h2', { class: 'sec-t', text: 'Jurnal (oxirgi 200 ta yozuv)' })); root.appendChild(jBox);
      var me = HRG.user().login;
      function loadUsers() {
        HRG.api('users.list').then(function (list) {
          if (HRG.stale(tok)) return; HRG.clear(uBox);
          var tb = h('tbody');
          list.forEach(function (u) {
            var self = u.login === me;
            var rs = HRG.select(Object.keys(HRG.ROLES).map(function (k) { return { value: k, label: HRG.ROLES[k] }; }), u.rol, { 'aria-label': 'Rol: ' + u.login, disabled: self ? true : null });
            function setRol(payload) {
              HRG.api('users.update', Object.assign({ login: u.login }, payload)).then(function (r) { HRG.toast('Rol yangilandi'); HRG.state.boot.users.forEach(function (x) { if (x.login === u.login) { x.rol = r.rol; x.kompaniya = r.kompaniya || ''; } }); loadUsers(); }, function (e) { HRG.toast(e.message, 'err'); loadUsers(); });
            }
            rs.addEventListener('change', function () {
              if (rs.value === 'ceo' && !u.kompaniya) {   // Bosh direktor kompaniyasiz bo'lmaydi: avval kompaniyani so'raymiz
                var ks = HRG.select(coOpts('ceo'), ''), kerr = h('div', { class: 'form-err', role: 'alert' });
                HRG.modal({ title: 'Bosh direktor: kompaniyani tanlang', onClose: function () { loadUsers(); }, body: h('div', null, h('p', { text: '«' + u.ism + '» faqat tanlangan kompaniya ma\'lumotini ko\'radi.' }), HRG.field('Kompaniya', ks, { req: true }), kerr),
                  actions: [{ label: 'Bekor qilish', kind: 'ghost', onClick: function (c) { c(); } }, { label: 'Saqlash', kind: 'primary', onClick: function (c) { if (!ks.value) { kerr.textContent = 'Kompaniyani tanlang.'; return; } c(); setRol({ rol: 'ceo', kompaniya: ks.value }); } }] });
                return;
              }
              setRol({ rol: rs.value });
            });
            var ksel = HRG.select(coOpts(u.rol), u.kompaniya || '', { 'aria-label': 'Kompaniya: ' + u.login, disabled: (self || coFree(u.rol)) ? true : null, title: coFree(u.rol) ? "Bu rol uchun kompaniya e'tiborga olinmaydi" : null });
            ksel.addEventListener('change', function () { HRG.api('users.update', { login: u.login, kompaniya: ksel.value }).then(function (r) { HRG.toast('Kompaniya yangilandi'); HRG.state.boot.users.forEach(function (x) { if (x.login === u.login) x.kompaniya = r.kompaniya || ''; }); loadUsers(); }, function (e) { HRG.toast(e.message, 'err'); loadUsers(); }); });
            var tg = HRG.btn(u.faol ? "O'chirish" : 'Faollashtirish', 'ghost sm' + (u.faol ? ' danger' : ''), function () {
              var go = function () { HRG.api('users.update', { login: u.login, faol: !u.faol }).then(function () { var bu = HRG.state.boot.users; if (u.faol) { HRG.state.boot.users = bu.filter(function (x) { return x.login !== u.login; }); } else if (!bu.some(function (x) { return x.login === u.login; })) bu.push({ login: u.login, ism: u.ism, rol: u.rol, kompaniya: u.kompaniya || '' }); HRG.data.touch(); HRG.toast(u.faol ? 'Foydalanuvchi o\'chirildi' : 'Foydalanuvchi faollashtirildi'); loadUsers(); }, function (e) { HRG.toast(e.message, 'err'); }); };
              if (u.faol) HRG.confirm('Foydalanuvchini o\'chirish', '«' + u.ism + '» tizimga kira olmaydi (ma\'lumotlari saqlanadi).', "O'chirish", true).then(function (ok) { if (ok) go(); }); else go();
            }, { disabled: self ? true : null });
            var rp = HRG.btn('Parolni tiklash', 'ghost sm', function () {
              HRG.confirm('Parolni tiklash', '«' + u.ism + '» uchun yangi parol yaratiladi. Eski parol ishlamaydi.', 'Tiklash').then(function (ok) { if (ok) HRG.api('users.resetPassword', { login: u.login }).then(function (r) { showPassword(r.login, r.parol, 'Yangi parol'); }, function (e) { HRG.toast(e.message, 'err'); }); });
            });
            tb.appendChild(h('tr', { class: u.faol ? '' : 'inactive' }, h('td', null, h('b', { text: u.login }), self ? h('span', { class: 'muted', text: ' (siz)' }) : null), h('td', null, h('span', { class: 'row-gap' }, h('span', { text: u.ism }), (function () { var eb = HRG.btn('', 'ghost sm icon', function () { editUser(u, loadUsers); }, { title: 'Ismni tahrirlash', 'aria-label': 'Ismni tahrirlash: ' + u.login }); eb.appendChild(HRG.icon('pencil', 15)); return eb; })())), h('td', null, rs), h('td', null, ksel), h('td', null, HRG.badge(u.faol ? 'Faol' : 'Faol emas', u.faol ? 'ok' : '')), h('td', { class: 'nowrap', text: u.oxirgi_kirish ? HRG.fmtDateTime(u.oxirgi_kirish) : '—' }), h('td', null, h('div', { class: 'row-gap' }, rp, tg))));
          });
          uBox.appendChild(h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Login', 'Ism', 'Rol', 'Kompaniya', 'Holat', 'Oxirgi kirish', 'Amallar'].map(function (x) { return h('th', { text: x }); }))), tb)));
        }, function (e) { HRG.clear(uBox); uBox.appendChild(HRG.errBox(e)); });
      }
      loadUsers();
      HRG.api('journal.list', { limit: 200 }).then(function (list) {
        if (HRG.stale(tok)) return; HRG.clear(jBox);
        if (!list.length) { jBox.appendChild(HRG.empty('Jurnal bo\'sh')); return; }
        jBox.appendChild(h('div', { class: 'tbl-wrap tall' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Vaqt', 'Login', 'Amal', 'Tafsilot'].map(function (x) { return h('th', { text: x }); }))),
          h('tbody', null, list.map(function (r) { return h('tr', null, h('td', { class: 'nowrap', text: HRG.fmtDateTime(r.vaqt) }), h('td', { text: r.login || '—' }), h('td', null, h('code', { text: r.action })), h('td', { text: r.tafsilot })); })))));
      }, function (e) { HRG.clear(jBox); jBox.appendChild(HRG.errBox(e)); });
    }
  };
})();
