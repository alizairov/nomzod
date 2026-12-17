/* HR Group — Onboarding bazasi (ob.baza): kontent, kunlik reja, nazorat sozlamalari va qo'ng'iroq chek-listi.
   Ma'lumot: HRG.data (obKont, obKun, obNaz, obTests, obTemplates). Yozuvlar serverga yuboriladi, javob bilan ombor yangilanadi. */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h, OBX = HRG.ob;
  var BOLIM = [{ k: 'orientation', t: 'Kirish qismi' }, { k: 'kompaniya', t: 'Kompaniya haqida' }, { k: 'produkt', t: 'Produkt' }, { k: 'skript', t: 'Sotuv skriptlari' }, { k: 'texnik', t: 'Texnik materiallar' }];
  var BT = {}; BOLIM.forEach(function (b) { BT[b.k] = b.t; });
  var S = { tab: 'kont', co: '', bolim: 'produkt', tpl: '' };
  function L(n) { return HRG.data.list(n); }
  function byId(n, id) { return L(n).filter(function (x) { return x.id === id; })[0]; }
  function err(e) { return e && e.message ? e.message : 'Xatolik yuz berdi.'; }
  function curCo() { if (S.co) return S.co; var c = HRG.state.company; return c && c !== 'all' ? c : 'avto'; }
  function wide(m) { m.el.classList.add('wide'); return m; }
  function ta(rows, max, val, ph) { var t = h('textarea', { rows: rows, maxlength: max, placeholder: ph || '' }); t.value = val || ''; return t; }
  function numIn(v, min, max) { return h('input', { type: 'number', min: min, max: max, value: v }); }

  OBX.baza = function (root) {
    var wrap = h('div'); root.appendChild(wrap); draw(wrap);
  };
  function draw(wrap) {
    HRG.clear(wrap);
    var tabs = [{ k: 'kont', t: 'Kontent' }, { k: 'kun', t: 'Kunlik reja' }, { k: 'naz', t: 'Nazorat (7 · 15 · yakuniy)' }, { k: 'chek', t: "Qo'ng'iroq chek-listi" }];
    var bar = h('div', { class: 'ob-tabs', role: 'tablist' });
    tabs.forEach(function (x) { bar.appendChild(h('button', { type: 'button', role: 'tab', class: 'ob-tab' + (S.tab === x.k ? ' on' : ''), 'aria-selected': S.tab === x.k ? 'true' : 'false', onclick: function () { S.tab = x.k; draw(wrap); } }, x.t)); });
    var co = HRG.select([{ value: 'savod', label: HRG.CO.savod.full }, { value: 'avto', label: HRG.CO.avto.full }], curCo(), { 'aria-label': 'Kompaniya', onchange: function (e) { S.co = e.target.value; S.tpl = ''; draw(wrap); } });
    wrap.appendChild(h('div', { class: 'row-between ob-baza-bar' }, bar, h('div', { class: 'row-gap' }, h('span', { class: 'muted', text: 'Kompaniya:' }), co)));
    var body = h('div'); wrap.appendChild(body);
    if (S.tab === 'kont') drawKont(body, wrap); else if (S.tab === 'kun') drawKun(body, wrap); else if (S.tab === 'naz') drawNaz(body, wrap); else drawChek(body, wrap);
  }
  function redo(wrap) { draw(wrap); }

  /* ---------- Kontent ---------- */
  function drawKont(body, wrap) {
    var co = curCo(), sub = h('div', { class: 'ob-tabs ob-sub-tabs', role: 'tablist' });
    BOLIM.forEach(function (b) { sub.appendChild(h('button', { type: 'button', role: 'tab', class: 'ob-tab' + (S.bolim === b.k ? ' on' : ''), 'aria-selected': S.bolim === b.k ? 'true' : 'false', onclick: function () { S.bolim = b.k; redo(wrap); } }, b.t)); });
    var add = HRG.btn("Material qo'shish", 'primary', function () { editKont(null, wrap); }); add.prepend(HRG.icon('plus', 16));
    body.appendChild(h('div', { class: 'row-between' }, sub, add));
    var items = L('obKont').filter(function (k) { return k.kompaniya === co && k.bolim === S.bolim; }).sort(function (a, b) { return a.tartib - b.tartib; });
    if (S.bolim === 'kompaniya') body.appendChild(h('p', { class: 'muted', text: "Filiallar, manzillar va tashkiliy tuzilma «Tashkiliy tuzilma» modulidan xodim kabinetiga avtomatik chiqadi; bu yerda faqat qo'shimcha matnlar (kuchli takliflar, ta'sis sanasi, rahbarlar)." }));
    if (!items.length) { body.appendChild(HRG.empty("Bu bo'limda material yo'q", "«Material qo'shish» tugmasini bosing.")); return; }
    var tb = h('tbody');
    items.forEach(function (k) {
      tb.appendChild(h('tr', { class: 'clickable', tabindex: '0', onclick: function () { editKont(k, wrap); }, onkeydown: function (e) { if (e.key === 'Enter') editKont(k, wrap); } },
        h('td', null, h('b', { text: k.nomi }), k.qisqa ? h('div', { class: 'muted ob-sub', text: k.qisqa }) : null),
        h('td', { text: [k.narx, k.davomiylik].filter(Boolean).join(' · ') || '—' }), h('td', { class: 'n', text: k.ochilish_kun ? k.ochilish_kun + '-kundan' : '—' }), h('td', null, HRG.badge(k.faol ? 'Faol' : 'Yashirin', k.faol ? 'ok' : '')),
        h('td', { class: 'n', text: String(k.faq ? k.faq.length : 0) }), h('td', { class: 'muted ob-sub', text: k.yangilangan ? HRG.fmtDate(k.yangilangan) : '' })));
    });
    body.appendChild(h('div', { class: 'card flush' }, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Nomi', 'Narx · davomiyligi', 'Ochilishi', 'Holat', 'FAQ', 'Yangilangan'].map(function (t) { return h('th', { text: t }); }))), tb))));
  }
  function editKont(k, wrap) {
    var isNew = !k, d = k ? HRG.ob.clone(k) : { kompaniya: curCo(), shablon_id: '', bolim: S.bolim, nomi: '', qisqa: '', matn: '', video_url: '', havola: '', narx: '', davomiylik: '', faq: [], ochilish_kun: S.bolim === 'texnik' ? 15 : 0, tartib: 1, faol: true };
    var f = {
      nomi: h('input', { type: 'text', maxlength: 160, value: d.nomi }), bolim: HRG.select(BOLIM.map(function (b) { return { value: b.k, label: b.t }; }), d.bolim), qisqa: h('input', { type: 'text', maxlength: 300, value: d.qisqa, placeholder: 'Karta ostidagi qisqa tavsif' }),
      matn: ta(10, 20000, d.matn, "Matn. **qalin**, «- » bilan ro'yxat. ⚠️ belgisi — HR to'ldirishi kerak degani."), video: h('input', { type: 'url', maxlength: 500, value: d.video_url, placeholder: 'YouTube (unlisted) havolasi' }), havola: h('input', { type: 'url', maxlength: 500, value: d.havola, placeholder: 'https://…' }),
      narx: h('input', { type: 'text', maxlength: 120, value: d.narx, placeholder: "7 400 000 so'm" }), dav: h('input', { type: 'text', maxlength: 120, value: d.davomiylik, placeholder: '2 oy 20 kun' }),
      och: numIn(d.ochilish_kun, 0, 365), tartib: numIn(d.tartib, 1, 999), faol: h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: d.faol ? true : null }), ' Faol (xodimga ko\'rinadi)')
    };
    var faqBox = h('div', { class: 'ob-faq' }), errEl = h('div', { class: 'form-err', role: 'alert' });
    function paintFaq() {
      HRG.clear(faqBox);
      d.faq.forEach(function (x, i) {
        faqBox.appendChild(h('div', { class: 'ob-faq-r' }, h('input', { type: 'text', maxlength: 300, value: x.q, placeholder: 'Savol', 'aria-label': (i + 1) + '-savol', oninput: function (e) { x.q = e.target.value; } }),
          h('textarea', { rows: 2, maxlength: 2000, placeholder: 'Javob', 'aria-label': (i + 1) + '-javob', oninput: function (e) { x.a = e.target.value; } }, x.a || ''), h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': "FAQ ni o'chirish", onclick: function () { d.faq.splice(i, 1); paintFaq(); } }, '×')));
      });
      faqBox.appendChild(HRG.btn("FAQ qo'shish", 'ghost sm', function () { d.faq.push({ q: '', a: '' }); paintFaq(); }));
    }
    paintFaq();
    var m = wide(HRG.modal({ title: isNew ? "Material qo'shish" : 'Materialni tahrirlash', body: h('div', null, h('div', { class: 'form-grid' },
      HRG.field('Nomi', f.nomi, { req: true, wide: true }), HRG.field("Bo'lim", f.bolim), HRG.field("Qisqa tavsif", f.qisqa, { wide: true }), HRG.field('Matn', f.matn, { wide: true }),
      HRG.field('Video (YouTube)', f.video, { wide: true }), HRG.field('Qo\'shimcha havola', f.havola, { wide: true }), HRG.field('Narx', f.narx), HRG.field('Davomiyligi', f.dav),
      HRG.field('Necha kundan ochiladi (0 — darhol)', f.och, { hint: "Texnik materiallar uchun odatda 15" }), HRG.field('Tartib', f.tartib), HRG.field('Holat', f.faol, { wide: true }),
      HRG.field('Savol-javob (FAQ)', faqBox, { wide: true })), errEl), actions: [
      !isNew ? { label: "O'chirish", kind: 'danger ghost', onClick: function (c) {
        HRG.confirm("Materialni o'chirish", '«' + d.nomi + '» o\'chiriladi.', "O'chirish", true).then(function (ok) { if (!ok) return;
          HRG.mutate('obKontDelete', { id: d.id }).then(function () { HRG.data.remove('obKont', d.id); c(); HRG.toast("O'chirildi"); redo(wrap); }, function (e) { HRG.toast(err(e), 'err'); }); });
      } } : { label: 'Bekor qilish', kind: 'ghost', onClick: function (c) { c(); } },
      { label: 'Saqlash', kind: 'primary', onClick: function (c, btn) {
        errEl.textContent = '';
        if (f.nomi.value.trim().length < 2) { errEl.textContent = 'Nomini kiriting.'; f.nomi.focus(); return; }
        var url = f.video.value.trim(); if (url && !HRG.safeUrl(url)) { errEl.textContent = 'Video havolasi http:// yoki https:// bilan boshlansin.'; return; }
        var hv = f.havola.value.trim(); if (hv && !HRG.safeUrl(hv)) { errEl.textContent = 'Havola http:// yoki https:// bilan boshlansin.'; return; }
        var item = { id: isNew ? undefined : d.id, kompaniya: d.kompaniya, shablon_id: d.shablon_id || '', bolim: f.bolim.value, nomi: f.nomi.value, qisqa: f.qisqa.value, matn: f.matn.value, video_url: url, havola: hv, narx: f.narx.value, davomiylik: f.dav.value,
          faq: d.faq.filter(function (x) { return x.q.trim() || x.a.trim(); }), ochilish_kun: +f.och.value || 0, tartib: +f.tartib.value || 1, faol: HRG.$('input', f.faol).checked };
        btn.disabled = true;
        HRG.mutate('obKontSave', { item: item }).then(function (n) { HRG.data.upsert('obKont', n); S.bolim = n.bolim; c(); HRG.toast('Saqlandi'); redo(wrap); }, function (e) { btn.disabled = false; errEl.textContent = err(e); });
      } }] }));
    return m;
  }

  /* ---------- Shablon tanlash (kunlik reja va nazorat uchun) ---------- */
  function tplPicker(body, wrap) {
    var co = curCo(), tpls = L('obTemplates').filter(function (t) { return t.kompaniya === co; });
    if (!tpls.length) { body.appendChild(HRG.empty("Bu kompaniya uchun shablon yo'q", "Avval «Shablonlar» bo'limida shablon yarating.")); return null; }
    if (!S.tpl || !tpls.some(function (t) { return t.id === S.tpl; })) S.tpl = tpls[0].id;
    var sel = HRG.select(tpls.map(function (t) { return { value: t.id, label: t.nomi }; }), S.tpl, { 'aria-label': 'Shablon', onchange: function (e) { S.tpl = e.target.value; redo(wrap); } });
    body.appendChild(h('div', { class: 'row-gap', style: { margin: '10px 0' } }, h('span', { class: 'muted', text: 'Shablon:' }), sel));
    return S.tpl;
  }

  /* ---------- Kunlik reja ---------- */
  function kontOptions(co) {
    var o = [{ value: '', label: '— material yo\'q —' }].concat(BOLIM.map(function (b) { return { value: 'bolim:' + b.k, label: "Butun bo'lim: " + b.t }; }));
    L('obKont').filter(function (k) { return k.kompaniya === co; }).sort(function (a, b) { return a.bolim < b.bolim ? -1 : 1; }).forEach(function (k) { o.push({ value: k.id, label: BT[k.bolim] + ': ' + k.nomi }); });
    return o;
  }
  function drawKun(body, wrap) {
    var tid = tplPicker(body, wrap); if (!tid) return;
    var days = L('obKun').filter(function (k) { return k.shablon_id === tid; }).sort(function (a, b) { return a.kun - b.kun; });
    var add = HRG.btn("Kun qo'shish", 'primary', function () { editKun(null, tid, wrap, (days.length ? days[days.length - 1].kun : 0) + 1); }); add.prepend(HRG.icon('plus', 16));
    body.appendChild(h('div', { class: 'row-between' }, h('p', { class: 'muted', text: days.length + ' kun · har kunda vazifalar ro\'yxati va (ixtiyoriy) kun oxiri testi.' }), add));
    if (!days.length) { body.appendChild(HRG.empty("Kunlik reja yo'q")); return; }
    var tb = h('tbody');
    days.forEach(function (k) {
      tb.appendChild(h('tr', { class: 'clickable', tabindex: '0', onclick: function () { editKun(k, tid, wrap); }, onkeydown: function (e) { if (e.key === 'Enter') editKun(k, tid, wrap); } },
        h('td', { class: 'n', text: k.kun + '-kun' }), h('td', null, h('b', { text: k.nomi }), k.tavsif ? h('div', { class: 'muted ob-sub', text: k.tavsif }) : null),
        h('td', { class: 'n', text: String(k.vazifalar.length) }), h('td', { text: k.test_id ? (byId('obTests', k.test_id) || { nomi: k.test_id }).nomi : '—' })));
    });
    body.appendChild(h('div', { class: 'card flush' }, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Kun', 'Mavzu', 'Vazifalar', 'Kun oxiri testi'].map(function (t) { return h('th', { text: t }); }))), tb))));
  }
  function editKun(k, tid, wrap, nextKun) {
    var isNew = !k, d = k ? HRG.ob.clone(k) : { shablon_id: tid, kun: nextKun || 1, nomi: '', tavsif: '', vazifalar: [{ id: '', nomi: '', tavsif: '', kont_id: '', havola: '' }], test_id: '' }, co = curCo();
    var kun = numIn(d.kun, 1, 365), nomi = h('input', { type: 'text', maxlength: 160, value: d.nomi }), tav = ta(2, 1000, d.tavsif);
    var tst = HRG.select([{ value: '', label: '— test yo\'q —' }].concat(L('obTests').map(function (t) { return { value: t.id, label: t.nomi }; })), d.test_id);
    var box = h('div', { class: 'ob-vaz' }), errEl = h('div', { class: 'form-err', role: 'alert' });
    function paint() {
      HRG.clear(box);
      d.vazifalar.forEach(function (v, i) {
        var kc = HRG.select(kontOptions(co), v.kont_id, { 'aria-label': 'Material', onchange: function (e) { v.kont_id = e.target.value; } });
        box.appendChild(h('div', { class: 'ob-vaz-r' }, h('div', { class: 'ob-vaz-in' }, h('input', { type: 'text', maxlength: 200, value: v.nomi, placeholder: (i + 1) + '-vazifa', 'aria-label': (i + 1) + '-vazifa nomi', oninput: function (e) { v.nomi = e.target.value; } }),
          h('input', { type: 'text', maxlength: 500, value: v.tavsif || '', placeholder: 'Izoh (ixtiyoriy)', 'aria-label': 'Izoh', oninput: function (e) { v.tavsif = e.target.value; } }), kc,
            h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: v.javob === true ? true : null, onchange: function (e) { v.javob = e.target.checked; } }), ' Yozma javob')),
          h('div', { class: 'ob-vaz-ac' }, h('button', { type: 'button', class: 'icon-btn sm', disabled: i === 0 ? true : null, 'aria-label': 'Yuqoriga', onclick: function () { d.vazifalar.splice(i - 1, 0, d.vazifalar.splice(i, 1)[0]); paint(); } }, '↑'),
            h('button', { type: 'button', class: 'icon-btn sm', disabled: i === d.vazifalar.length - 1 ? true : null, 'aria-label': 'Pastga', onclick: function () { d.vazifalar.splice(i + 1, 0, d.vazifalar.splice(i, 1)[0]); paint(); } }, '↓'),
            h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': "O'chirish", onclick: function () { d.vazifalar.splice(i, 1); paint(); } }, '×'))));
      });
      box.appendChild(HRG.btn("Vazifa qo'shish", 'ghost sm', function () { d.vazifalar.push({ id: '', nomi: '', tavsif: '', kont_id: '', havola: '' }); paint(); }));
    }
    paint();
    wide(HRG.modal({ title: isNew ? "Kun qo'shish" : d.kun + '-kunni tahrirlash', body: h('div', null, h('div', { class: 'form-grid' }, HRG.field('Kun raqami', kun, { req: true }), HRG.field('Mavzu', nomi, { req: true }), HRG.field('Tavsif', tav, { wide: true }),
      HRG.field('Kun oxiri testi', tst, { wide: true, hint: "Test o'rganish uchun: to'g'ri javoblar topshirgandan keyin ko'rsatiladi" }), HRG.field('Vazifalar («Bugun o\'rganishingiz kerak»)', box, { wide: true })), errEl), actions: [
      !isNew ? { label: "O'chirish", kind: 'danger ghost', onClick: function (c) {
        HRG.confirm("Kunni o'chirish", d.kun + '-kun va xodimlarning shu kundagi belgilari o\'chiriladi.', "O'chirish", true).then(function (ok) { if (!ok) return;
          HRG.mutate('obKunDelete', { id: d.id }).then(function () { HRG.data.remove('obKun', d.id); c(); HRG.toast("O'chirildi"); redo(wrap); }, function (e) { HRG.toast(err(e), 'err'); }); });
      } } : { label: 'Bekor qilish', kind: 'ghost', onClick: function (c) { c(); } },
      { label: 'Saqlash', kind: 'primary', onClick: function (c, btn) {
        errEl.textContent = '';
        if (!(+kun.value >= 1 && +kun.value <= 365)) { errEl.textContent = "Kun raqami 1 dan 365 gacha bo'lsin."; return; }
        if (!nomi.value.trim()) { errEl.textContent = 'Mavzuni kiriting.'; nomi.focus(); return; }
        btn.disabled = true;
        HRG.mutate('obKunSave', { item: { id: isNew ? undefined : d.id, shablon_id: tid, kun: +kun.value, nomi: nomi.value, tavsif: tav.value, test_id: tst.value, vazifalar: d.vazifalar } }).then(function (n) { HRG.data.upsert('obKun', n); c(); HRG.toast('Saqlandi'); redo(wrap); },
          function (e) { btn.disabled = false; errEl.textContent = err(e); });
      } }] }));
  }

  /* ---------- Nazorat ---------- */
  function mezEditor(list) {
    var box = h('div', { class: 'ob-vaz' });
    function paint() {
      HRG.clear(box);
      list.forEach(function (m, i) {
        box.appendChild(h('div', { class: 'ob-vaz-r' }, h('div', { class: 'ob-vaz-in' }, h('input', { type: 'text', maxlength: 200, value: m.mezon, placeholder: (i + 1) + '-mezon', 'aria-label': (i + 1) + '-mezon', oninput: function (e) { m.mezon = e.target.value; } }),
          h('input', { type: 'text', maxlength: 500, value: m.savollar || '', placeholder: 'Suhbat savollari / izoh', 'aria-label': 'Savollar', oninput: function (e) { m.savollar = e.target.value; } })),
          h('div', { class: 'ob-vaz-ac' }, h('button', { type: 'button', class: 'icon-btn sm', disabled: i === 0 ? true : null, 'aria-label': 'Yuqoriga', onclick: function () { list.splice(i - 1, 0, list.splice(i, 1)[0]); paint(); } }, '↑'),
            h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': "O'chirish", onclick: function () { list.splice(i, 1); paint(); } }, '×'))));
      });
      box.appendChild(HRG.btn("Mezon qo'shish", 'ghost sm', function () { list.push({ id: '', mezon: '', savollar: '' }); paint(); }));
    }
    paint(); return box;
  }
  function drawNaz(body, wrap) {
    var tid = tplPicker(body, wrap); if (!tid) return;
    var list = L('obNaz').filter(function (n) { return n.shablon_id === tid && n.kun > 0; }).sort(function (a, b) { return a.kun - b.kun; });
    var add = HRG.btn("Nazorat qo'shish", 'primary', function () { editNaz(null, tid, wrap); }); add.prepend(HRG.icon('plus', 16));
    body.appendChild(h('div', { class: 'row-between' }, h('p', { class: 'muted', text: "Har bir nazoratda tasodifiy savollar (test banklaridan) va HR suhbati mezonlari. O'tish mezoni odatda 75%." }), add));
    if (!list.length) { body.appendChild(HRG.empty("Nazorat sozlanmagan")); return; }
    var tb = h('tbody');
    list.forEach(function (n) {
      var tn = String(n.test_id || '').split(',').filter(Boolean).map(function (id) { return (byId('obTests', id.trim()) || { nomi: id }).nomi; }).join('; ');
      tb.appendChild(h('tr', { class: 'clickable', tabindex: '0', onclick: function () { editNaz(n, tid, wrap); }, onkeydown: function (e) { if (e.key === 'Enter') editNaz(n, tid, wrap); } },
        h('td', { class: 'n', text: HRG.ob.kunTxt(n.kun) }), h('td', null, h('b', { text: HRG.ob.nazLabel(n.kun, n.nomi) }), h('div', { class: 'muted ob-sub', text: tn || 'Test banki tanlanmagan' })),
        h('td', { class: 'n', text: n.savol_soni + ' savol · ' + n.vaqt_daqiqa + ' daq' }), h('td', { class: 'n', text: 'test ' + n.otish_foiz + '% · suhbat ' + n.suhbat_otish_foiz + '%' }), h('td', { class: 'n', text: String(n.mezonlar.length) })));
    });
    body.appendChild(h('div', { class: 'card flush' }, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Kun', 'Nomi · test banklari', 'Test', "O'tish", 'Mezonlar'].map(function (t) { return h('th', { text: t }); }))), tb))));
  }
  function editNaz(n, tid, wrap) {
    var isNew = !n, d = n ? HRG.ob.clone(n) : { shablon_id: tid, kun: 7, nomi: '', test_id: '', savol_soni: 10, vaqt_daqiqa: 15, otish_foiz: 75, suhbat_otish_foiz: 75, mezonlar: [{ id: '', mezon: '', savollar: '' }], info: '' };
    var sel = {}; String(d.test_id || '').split(',').forEach(function (x) { if (x.trim()) sel[x.trim()] = true; });
    var kun = numIn(d.kun, 1, 90), nomi = h('input', { type: 'text', maxlength: 160, value: d.nomi, placeholder: HRG.ob.nazLabel(d.kun) });
    var tests = h('div', { class: 'ob-checks' }, L('obTests').map(function (t) { return h('label', { class: 'check' }, h('input', { type: 'checkbox', value: t.id, checked: sel[t.id] ? true : null, onchange: function (e) { if (e.target.checked) sel[t.id] = true; else delete sel[t.id]; } }), ' ' + t.nomi + ' (' + t.savol_soni + ')'); }));
    var sv = numIn(d.savol_soni, 1, 100), vq = numIn(d.vaqt_daqiqa, 1, 180), of = numIn(d.otish_foiz, 1, 100), sf = numIn(d.suhbat_otish_foiz, 1, 100), info = ta(3, 2000, d.info, 'Xodimga ko\'rsatiladigan tushuntirish'), errEl = h('div', { class: 'form-err', role: 'alert' });
    var mez = mezEditor(d.mezonlar);
    wide(HRG.modal({ title: isNew ? "Nazorat qo'shish" : HRG.ob.nazLabel(d.kun, d.nomi), body: h('div', null, h('div', { class: 'form-grid' }, HRG.field('Kun', kun, { req: true, hint: "30 — yakuniy nazorat (25–26-kunlarda o'tkaziladi)" }), HRG.field('Nomi', nomi), HRG.field('Test banklari (tanlanganlardan tasodifiy savollar olinadi)', tests, { wide: true }),
      HRG.field('Savollar soni', sv), HRG.field('Vaqt (daqiqa)', vq), HRG.field("Test o'tish foizi", of), HRG.field("Suhbat o'tish foizi", sf), HRG.field('Xodimga tushuntirish', info, { wide: true }), HRG.field('Suhbat mezonlari (0–3 ball)', mez, { wide: true })), errEl), actions: [
      !isNew ? { label: "O'chirish", kind: 'danger ghost', onClick: function (c) {
        HRG.confirm("Nazoratni o'chirish", HRG.ob.nazLabel(d.kun, d.nomi) + " sozlamasi o'chiriladi (xodimlarning natijalari saqlanadi).", "O'chirish", true).then(function (ok) { if (!ok) return;
          HRG.mutate('obNazDelete', { id: d.id }).then(function () { HRG.data.remove('obNaz', d.id); c(); HRG.toast("O'chirildi"); redo(wrap); }, function (e) { HRG.toast(err(e), 'err'); }); });
      } } : { label: 'Bekor qilish', kind: 'ghost', onClick: function (c) { c(); } },
      { label: 'Saqlash', kind: 'primary', onClick: function (c, btn) {
        errEl.textContent = '';
        if (!(+kun.value >= 1 && +kun.value <= 90)) { errEl.textContent = "Kun 1 dan 90 gacha bo'lsin."; return; }
        var ids = Object.keys(sel); if (!ids.length) { errEl.textContent = 'Kamida bitta test bankini tanlang.'; return; }
        btn.disabled = true;
        HRG.mutate('obNazSave', { item: { id: isNew ? undefined : d.id, shablon_id: tid, kun: +kun.value, nomi: nomi.value, test_id: ids.join(','), savol_soni: +sv.value, vaqt_daqiqa: +vq.value, otish_foiz: +of.value, suhbat_otish_foiz: +sf.value, mezonlar: d.mezonlar.filter(function (m) { return m.mezon.trim(); }), info: info.value } })
          .then(function (r) { HRG.data.upsert('obNaz', r); c(); HRG.toast('Saqlandi'); redo(wrap); }, function (e) { btn.disabled = false; errEl.textContent = err(e); });
      } }] }));
  }

  /* ---------- Qo'ng'iroq chek-listi ---------- */
  function drawChek(body, wrap) {
    var co = curCo(), sid = 'kompaniya:' + co, cur = L('obNaz').filter(function (n) { return n.shablon_id === sid && n.kun === 0; })[0];
    var list = cur ? HRG.ob.clone(cur.mezonlar) : [], errEl = h('div', { class: 'form-err', role: 'alert' });
    body.appendChild(h('p', { class: 'muted', text: "Real qo'ng'iroqni baholash mezonlari (" + HRG.CO[co].full + "). Qo'ng'iroq zapisini AI shu ro'yxat bo'yicha 0–3 ball bilan baholaydi." }));
    var ed = mezEditor(list);
    var save = HRG.btn('Saqlash', 'primary', function () {
      errEl.textContent = '';
      var clean = list.filter(function (m) { return m.mezon.trim(); }); if (!clean.length) { errEl.textContent = 'Kamida bitta mezon kiriting.'; return; }
      save.disabled = true;
      HRG.mutate('obNazSave', { item: { id: cur ? cur.id : undefined, shablon_id: sid, kun: 0, nomi: "Qo'ng'iroq chek-listi", test_id: '', savol_soni: 10, vaqt_daqiqa: 15, otish_foiz: 75, suhbat_otish_foiz: 75, mezonlar: clean, info: '' } })
        .then(function (r) { HRG.data.upsert('obNaz', r); HRG.toast('Saqlandi'); redo(wrap); }, function (e) { save.disabled = false; errEl.textContent = err(e); });
    });
    body.appendChild(h('div', { class: 'card' }, ed, errEl, h('div', { class: 'row-end' }, save)));
  }
})();
