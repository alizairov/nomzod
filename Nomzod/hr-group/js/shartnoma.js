/* HR Group — Shartnoma ishlari: shartnoma 1-ilovasidagi kelishilgan ishlar ro'yxati (checklist), tahrirlash va PDF eksport. Admin va HR uchun. */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h;
  var SEED = window.HRG_LOYIHA_SEED || { bosqichlar: [], ishlar: [] };
  var STAGES = SEED.bosqichlar;
  var HOLAT = [{ value: '', label: 'Yangi' }, { value: 'jarayonda', label: 'Jarayonda' }, { value: 'bajarildi', label: 'Bajarildi' }];
  var PDF_TITLE = "Shartnoma ishlari — HR bo'limini tashkil etish (Savod · Avto Akbar)";
  var FILTERS = [['all', 'Hammasi'], ['jar', 'Jarayonda'], ['new', 'Boshlanmagan'], ['done', 'Bajarildi']];
  var F = { f: 'all', q: '' };
  var tmpN = 0, body = null, tok0 = 0, segBtns = [], qInput = null;

  /* ---------- Yordamchilar ---------- */
  function items() { return HRG.data.list('loyiha'); }
  function isTmp(it) { return it && String(it.id).indexOf('tmp-') === 0; }
  function isDone(it) { return it.holat === 'bajarildi'; }
  function isJar(it) { return it.holat === 'jarayonda'; }
  function isNew(it) { return !isDone(it) && !isJar(it); }
  function startDate() {
    var s = HRG.data.list('loyihaSet').filter(function (x) { return x.key === 'boshlanish'; })[0];
    return s && s.qiymat ? s.qiymat : '';
  }
  function setStart(v) {
    var arr = HRG.data.list('loyihaSet'), s = arr.filter(function (x) { return x.key === 'boshlanish'; })[0];
    if (s) s.qiymat = v; else arr.push({ key: 'boshlanish', qiymat: v });
    HRG.data.touch();
  }
  function stageOf(key) { return STAGES.filter(function (s) { return s.key === key; })[0]; }
  function stageTitle(st) { return st.key === 'M' ? st.nomi : st.key + '-bosqich. ' + st.nomi; }
  function dayRange(st) { return st.dan + '–' + st.gacha + '-kun'; }
  function stageEnd(st) { var s = startDate(); return s ? HRG.addDays(s, st.gacha - 1) : ''; }
  function dateRange(st) {
    var s = startDate(); if (!s) return '';
    return HRG.fmtDate(HRG.addDays(s, st.dan - 1)) + ' – ' + HRG.fmtDate(HRG.addDays(s, st.gacha - 1));
  }
  function overdue(it, st) { var e = stageEnd(st); return !!e && !isDone(it) && HRG.today() > e; }
  function natCmp(a, b) {   // 2.2 < 2.10
    var x = String(a).split('.'), y = String(b).split('.');
    for (var i = 0; i < Math.max(x.length, y.length); i++) {
      var p = x[i], q = y[i];
      if (p === undefined) return -1; if (q === undefined) return 1;
      var n = /^\d+$/.test(p) && /^\d+$/.test(q);
      if (n) { if (+p !== +q) return +p - +q; } else if (p !== q) return p < q ? -1 : 1;
    }
    return 0;
  }
  function sorted(list) {
    return list.slice().sort(function (a, b) { return natCmp(a.raqam, b.raqam) || (a.tartib || 0) - (b.tartib || 0); });
  }
  function stageItems(st, list) { return sorted((list || items()).filter(function (it) { return it.bosqich === st.key; })); }
  function counts(list) {
    var d = list.filter(isDone).length, j = list.filter(isJar).length, n = list.length;
    return { done: d, jar: j, yangi: n - d - j, total: n, pct: n ? Math.round(d / n * 100) : 0, jpct: n ? Math.round(j / n * 100) : 0 };
  }
  function matches(it) {
    if (F.f === 'open' && isDone(it)) return false;
    if (F.f === 'done' && !isDone(it)) return false;
    if (F.f === 'jar' && !isJar(it)) return false;
    if (F.f === 'new' && !isNew(it)) return false;
    var q = HRG.norm(F.q).trim();
    return !q || HRG.norm([it.raqam, it.ish, it.dod, it.isbot, it.guruh, it.izoh, it.masul].join(' ')).indexOf(q) >= 0;
  }
  function groups(list) {   // [{name, items}], tartib saqlanadi
    var out = [], map = {};
    list.forEach(function (it) {
      var g = it.guruh || '', o = map[g];
      if (!o) { o = map[g] = { name: g, items: [] }; out.push(o); }
      o.items.push(it);
    });
    return out;
  }
  function bar(pct, cls, jpct) {   // jpct: jarayondagi ishlar ulushi (ko'k qism)
    return h('div', { class: 'ly-bar' + (cls ? ' ' + cls : ''), role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct, 'aria-valuetext': pct + '% bajarildi' + (jpct ? ', ' + jpct + '% jarayonda' : '') },
      h('i', { style: { width: pct + '%' } }), jpct ? h('i', { class: 'jar', style: { width: jpct + '%' } }) : null);
  }
  function stamp(it) { var y = String(it.yangilangan || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(y) ? y : ''; }
  function stageShort(key) { var st = stageOf(key); return st ? (st.key === 'M' ? st.nomi : st.key + '-bosqich') : ''; }
  function userLabel(login) { return login ? HRG.userName(login) : ''; }

  /* ---------- Yozuvlar (optimistik) ---------- */
  function paint() {
    if (!body) return;
    var y = window.scrollY; HRG.clear(body); drawBody(body); window.scrollTo(0, y);
  }
  function guardTmp(it) { if (isTmp(it)) { HRG.toast("Ish hali saqlanmoqda. Bir ozdan keyin urinib ko'ring.", 'warn'); return true; } return false; }
  function toggle(it, on) {
    if (guardTmp(it)) { paint(); return; }
    var snap = HRG.data.snapshot(['loyiha']);
    if (on) { it.holat = 'bajarildi'; it.bajarildi_sana = HRG.today(); it.bajardi = HRG.user().login; }
    else { it.holat = ''; it.bajarildi_sana = ''; it.bajardi = ''; }
    HRG.data.touch(); paint();
    HRG.mutate('loyihaToggle', { id: it.id, bajarildi: !!on }).then(function (n) {
      HRG.data.settle('loyiha', [n]); paint();
    }, function (e) { HRG.data.restore(snap); paint(); HRG.toast(e.message, 'err'); });
  }
  function setHolat(it, holat) {   // Yangi <-> Jarayonda (bajarildi — checkbox orqali)
    if (guardTmp(it)) return;
    var snap = HRG.data.snapshot(['loyiha']);
    it.holat = holat; it.bajarildi_sana = ''; it.bajardi = ''; it.yangilangan = new Date().toISOString(); it.yangilagan = HRG.user().login;
    HRG.data.touch(); paint();
    var payload = { id: it.id, bosqich: it.bosqich, guruh: it.guruh, raqam: it.raqam, ish: it.ish, dod: it.dod, isbot: it.isbot, isbot_havola: it.isbot_havola, holat: holat, masul: it.masul, izoh: it.izoh };
    HRG.mutate('loyihaSave', { item: payload }).then(function (n) {
      HRG.data.settle('loyiha', [n]); paint(); HRG.toast(holat === 'jarayonda' ? '«' + it.raqam + '» jarayonda deb belgilandi' : '«' + it.raqam + '» jarayondan olindi');
    }, function (e) { HRG.data.restore(snap); paint(); HRG.toast(e.message, 'err'); });
  }
  function jumpTo(id) {
    var go = function () {
      var el = body && body.querySelector('.ly-item[data-id="' + id + '"]'); if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    };
    if (!(body && body.querySelector('.ly-item[data-id="' + id + '"]'))) { F.q = ''; if (qInput) qInput.value = ''; setFilter('all'); }
    go();
  }
  function nextTartib() { return items().reduce(function (m, x) { return Math.max(m, x.tartib || 0); }, 0) + 1; }
  function saveItem(d, isNew, dr, errBox) {
    var now = new Date().toISOString(), me = HRG.user().login;
    var payload = { id: d.id, bosqich: d.bosqich, guruh: d.guruh, raqam: d.raqam, ish: d.ish, dod: d.dod, isbot: d.isbot, isbot_havola: d.isbot_havola, holat: d.holat, masul: d.masul, izoh: d.izoh };
    if (isNew) delete payload.id;
    var local = Object.assign({}, payload, { yangilangan: now, yangilagan: me });
    function stampDone(o, prevHolat) {
      if (o.holat === 'bajarildi') { if (prevHolat !== 'bajarildi') { o.bajarildi_sana = HRG.today(); o.bajardi = me; } } else { o.bajarildi_sana = ''; o.bajardi = ''; }
    }
    if (isNew) {
      var tmp = Object.assign({ id: 'tmp-' + (++tmpN), tartib: nextTartib(), bajarildi_sana: '', bajardi: '' }, local); stampDone(tmp, '');
      HRG.data.upsert('loyiha', tmp); paint(); dr.close();
      HRG.mutate('loyihaSave', { item: payload }).then(function (n) {
        HRG.data.remove('loyiha', tmp.id); HRG.data.upsert('loyiha', n); paint(); HRG.toast("Ish qo'shildi");
      }, function (e) { HRG.data.remove('loyiha', tmp.id); paint(); HRG.toast(e.message, 'err'); openEdit(null, Object.assign({}, d), e.message); });
      return;
    }
    var cur = items().filter(function (x) { return x.id === d.id; })[0];
    if (!cur) { errBox.textContent = 'Ish topilmadi.'; return; }
    var prev = JSON.parse(JSON.stringify(cur));
    delete local.id; Object.assign(cur, local); stampDone(cur, prev.holat);
    HRG.data.touch(); paint(); dr.close();
    HRG.mutate('loyihaSave', { item: payload }).then(function (n) { HRG.data.settle('loyiha', [n]); paint(); HRG.toast('Saqlandi'); },
      function (e) { HRG.data.upsert('loyiha', prev); paint(); HRG.toast(e.message, 'err'); openEdit(Object.assign({}, prev, local), null, e.message); });
  }
  function removeItem(it, dr) {
    HRG.confirm("Ishni o'chirish", '«' + it.raqam + ' ' + it.ish + '» ro\'yxatdan o\'chiriladi.', "O'chirish", true).then(function (ok) {
      if (!ok) return;
      var snap = HRG.data.snapshot(['loyiha']);
      HRG.data.remove('loyiha', it.id); paint(); if (dr) dr.close();
      HRG.mutate('loyihaDelete', { id: it.id }).then(function () { HRG.toast("O'chirildi"); }, function (e) { HRG.data.restore(snap); paint(); HRG.toast(e.message, 'err'); });
    });
  }
  function saveStart(v) {
    var prev = startDate(); setStart(v); paint();
    HRG.mutate('loyihaSettings', { key: 'boshlanish', qiymat: v }).then(function () { HRG.toast(v ? 'Boshlanish sanasi saqlandi' : 'Boshlanish sanasi olib tashlandi'); },
      function (e) { setStart(prev); paint(); HRG.toast(e.message, 'err'); });
  }

  /* ---------- Tahrirlash paneli ---------- */
  function openEdit(it, preset, errMsg) {
    if (it && guardTmp(it)) return;
    var isNew = !it;
    var d = it ? JSON.parse(JSON.stringify(it)) : Object.assign({ bosqich: (STAGES[0] || {}).key || '1', guruh: '', raqam: '', ish: '', dod: '', isbot: '', isbot_havola: '', holat: '', masul: '', izoh: '' }, preset || {});
    var dr = HRG.drawer({ title: isNew ? "Yangi ish qo'shish" : 'Ishni tahrirlash', subtitle: isNew ? '' : d.id });
    var raqam = h('input', { type: 'text', maxlength: 20, value: d.raqam, placeholder: 'Masalan: 2.14' });
    var bosqich = HRG.select(STAGES.map(function (s) { return { value: s.key, label: stageTitle(s) }; }), d.bosqich);
    var dlId = HRG.uid('lyg');
    var guruh = h('input', { type: 'text', maxlength: 120, value: d.guruh, list: dlId, placeholder: "Bo'sh = guruhsiz" });
    var dl = h('datalist', { id: dlId });
    function fillGroups() { HRG.clear(dl); var seen = {}; items().forEach(function (x) { if (x.bosqich === bosqich.value && x.guruh && !seen[x.guruh]) { seen[x.guruh] = 1; dl.appendChild(h('option', { value: x.guruh })); } }); }
    bosqich.addEventListener('change', fillGroups); fillGroups();
    var ish = h('input', { type: 'text', maxlength: 300, value: d.ish });
    var dod = h('textarea', { rows: 3, maxlength: 1000 }); dod.value = d.dod || '';
    var isbot = h('textarea', { rows: 2, maxlength: 500 }); isbot.value = d.isbot || '';
    var havola = h('input', { type: 'url', maxlength: 500, value: d.isbot_havola || '', placeholder: 'https://…', inputmode: 'url' });
    var holat = HRG.select(HOLAT, d.holat);
    var masul = h('input', { type: 'text', maxlength: 120, value: d.masul || '', placeholder: 'Ism yoki lavozim' });
    var izoh = h('textarea', { rows: 3, maxlength: 2000 }); izoh.value = d.izoh || '';
    var err = h('div', { class: 'form-err', role: 'alert', text: errMsg || '' });
    dr.body.appendChild(h('div', { class: 'form-grid' },
      HRG.field('Raqam', raqam, { req: true }), HRG.field('Bosqich', bosqich, { req: true }),
      HRG.field('Guruh (kichik sarlavha)', guruh, { wide: true }), dl,
      HRG.field('Ish nomi', ish, { req: true, wide: true }),
      HRG.field('Bajarildi, qachonki (DoD)', dod, { wide: true }),
      HRG.field('Isbot (nima topshiriladi)', isbot, { wide: true }),
      HRG.field('Isbot havolasi', havola, { wide: true, hint: "Hujjat yoki fayl havolasi (http/https). Ro'yxatda havola sifatida ko'rinadi." }),
      HRG.field('Holat', holat), HRG.field("Mas'ul", masul),
      HRG.field('Izoh', izoh, { wide: true })));
    if (!isNew && d.holat === 'bajarildi' && d.bajarildi_sana) dr.body.appendChild(h('p', { class: 'muted ly-doneinfo', text: 'Bajarilgan sana: ' + HRG.fmtDate(d.bajarildi_sana) + (d.bajardi ? ' · ' + userLabel(d.bajardi) : '') }));
    dr.body.appendChild(err);
    dr.foot.appendChild(HRG.btn('Saqlash', 'primary', function () {
      err.textContent = '';
      if (!raqam.value.trim()) { err.textContent = 'Raqamni kiriting.'; raqam.focus(); return; }
      if (ish.value.trim().length < 2) { err.textContent = 'Ish nomini kiriting.'; ish.focus(); return; }
      var u = havola.value.trim(); if (u && !HRG.safeUrl(u)) { err.textContent = "Havola http:// yoki https:// bilan boshlanishi kerak."; havola.focus(); return; }
      saveItem({ id: d.id, bosqich: bosqich.value, guruh: guruh.value.replace(/\s+/g, ' ').trim(), raqam: raqam.value.trim(), ish: ish.value.replace(/\s+/g, ' ').trim(), dod: dod.value.trim(), isbot: isbot.value.trim(), isbot_havola: u, holat: holat.value, masul: masul.value.trim(), izoh: izoh.value.trim() }, isNew, dr, err);
    }));
    if (!isNew) dr.foot.appendChild(HRG.btn("O'chirish", 'danger ghost', function () { removeItem(it, dr); }));
  }

  /* ---------- Ro'yxat ---------- */
  function chip(text, cls) { return h('span', { class: 'ly-chip ' + (cls || ''), text: text }); }
  function itemRow(it, st) {
    var done = isDone(it), late = overdue(it, st), jar = isJar(it), can = HRG.perm('ly.edit') && !isTmp(it);
    var cb = h('input', { type: 'checkbox', checked: done ? true : null, 'aria-label': 'Bajarildi: ' + it.raqam + ' ' + it.ish, disabled: isTmp(it) || !HRG.perm('ly.edit') ? true : null, onchange: function (e) { toggle(it, e.target.checked); } });
    var title = h('div', { class: 'ly-title' }, h('span', { class: 'ly-num', text: it.raqam }), h('b', { text: it.ish }),
      jar ? chip('● Jarayonda', 'info') : null, late ? chip("Muddati o'tgan", 'bad') : null, isTmp(it) ? chip('Saqlanmoqda…', '') : null);
    var proof = h('div', { class: 'ly-proof' }, h('span', { class: 'ly-k', text: 'Isbot: ' }), it.isbot || '—',
      HRG.safeUrl(it.isbot_havola) ? h('a', { class: 'ly-link', href: it.isbot_havola, target: '_blank', rel: 'noopener noreferrer', text: ' Havola ↗' }) : null);
    var meta = [];
    if (it.masul) meta.push("Mas'ul: " + it.masul);
    if (done && it.bajarildi_sana) meta.push('✓ ' + HRG.fmtDate(it.bajarildi_sana) + (it.bajardi ? ' · ' + userLabel(it.bajardi) : ''));
    if (jar && stamp(it)) meta.push('Oxirgi yangilanish: ' + HRG.fmtDate(stamp(it)) + (it.yangilagan ? ' · ' + userLabel(it.yangilagan) : ''));
    var acts = h('div', { class: 'ly-acts' },
      can && !done && !jar ? h('button', { type: 'button', class: 'btn sm ly-start', title: 'Bu ish ustida ish boshlandi', 'aria-label': 'Boshlash: ' + it.raqam, onclick: function () { setHolat(it, 'jarayonda'); } }, '▶ Boshlash') : null,
      can && jar ? h('button', { type: 'button', class: 'btn ghost sm ly-stop', title: "Jarayondan olish (Boshlanmagan holatiga qaytarish)", 'aria-label': "Jarayondan olish: " + it.raqam, onclick: function () { setHolat(it, ''); } }, "To'xtatish") : null,
      HRG.perm('ly.edit') ? h('button', { type: 'button', class: 'btn ghost sm ly-edit', 'aria-label': 'Tahrirlash: ' + it.raqam, onclick: function () { openEdit(it); } }, 'Tahrirlash') : null);
    return h('div', { class: 'ly-item' + (done ? ' done' : '') + (jar ? ' jar' : '') + (late ? ' late' : ''), 'data-id': it.id },
      h('label', { class: 'ly-cb' }, cb),
      h('div', { class: 'ly-main' }, title,
        it.dod ? h('p', { class: 'ly-dod muted' }, h('span', { class: 'ly-k', text: 'Bajarildi, qachonki: ' }), it.dod) : null,
        proof,
        it.izoh ? h('p', { class: 'ly-note' }, h('span', { class: 'ly-k', text: 'Izoh: ' }), it.izoh) : null,
        meta.length ? h('p', { class: 'ly-meta muted', text: meta.join('  ·  ') }) : null),
      acts);
  }
  function stageCard(st, all, shown) {
    var c = counts(all), full = c.total > 0 && c.done === c.total, range = dateRange(st);
    var closing = st.yopilish ? h('p', { class: 'ly-close' }, h('b', { text: 'Bosqich yopilishi: ' }), st.yopilish) : null;
    var head = h('div', { class: 'ly-stage-h' },
      h('div', { class: 'ly-stage-t' }, h('h2', { text: stageTitle(st) }),
        h('p', { class: 'muted' }, dayRange(st) + (range ? ' · ' + range : ''), st.natija ? ' · Natija: ' + st.natija : '')),
      h('div', { class: 'ly-prog' }, h('div', { class: 'ly-prog-t' }, h('b', { text: c.done + ' / ' + c.total }), ' bajarildi · ' + c.pct + '%',
        c.jar ? h('span', { class: 'ly-jar-n', text: ' · ' + c.jar + ' jarayonda' }) : null), bar(c.pct, full ? 'full' : '', c.jpct)));
    var list = h('div', { class: 'ly-list' });
    if (!shown.length) list.appendChild(h('p', { class: 'ly-none muted', text: all.length ? 'Filtrga mos ish yo\'q.' : "Bu bosqichda ish yo'q." }));
    groups(shown).forEach(function (g) {
      if (g.name) list.appendChild(h('h3', { class: 'ly-group', text: g.name }));
      g.items.forEach(function (it) { list.appendChild(itemRow(it, st)); });
    });
    return h('section', { class: 'card ly-stage', 'aria-label': stageTitle(st) }, head, closing, list);
  }
  function nowPanel(all) {   // «Hozir jarayonda» — joriy ishlar bir joyda
    var list = sorted(all.filter(isJar)), can = HRG.perm('ly.edit');
    var box = h('section', { class: 'card ly-now', 'aria-label': 'Hozir jarayonda' },
      h('div', { class: 'ly-now-h' }, h('h2', null, h('span', { class: 'ly-dot' }), 'Hozir jarayonda', h('span', { class: 'ly-now-n', text: String(list.length) })),
        h('p', { class: 'muted', text: list.length ? 'Boshlangan, lekin hali tugamagan ishlar' : '' })));
    if (!list.length) {
      box.appendChild(h('p', { class: 'ly-now-empty muted', text: can ? "Hozir jarayonda ish yo'q. Ish ustida ishlay boshlaganingizda ro'yxatdagi «▶ Boshlash» tugmasini bosing — u shu yerda ko'rinadi." : "Hozir jarayonda ish yo'q." }));
      return box;
    }
    var ul = h('div', { class: 'ly-now-list' });
    list.forEach(function (it) {
      var st = stageOf(it.bosqich), late = st ? overdue(it, st) : false, meta = [stageShort(it.bosqich)];
      if (it.masul) meta.push("Mas'ul: " + it.masul);
      if (stamp(it)) meta.push('Yangilangan: ' + HRG.fmtDate(stamp(it)));
      if (st && stageEnd(st) && !late) meta.push('Muddat: ' + HRG.fmtDate(stageEnd(st)));
      ul.appendChild(h('div', { class: 'ly-now-it' + (late ? ' late' : '') },
        h('div', { class: 'ly-now-main' },
          h('div', { class: 'ly-title' }, h('span', { class: 'ly-num', text: it.raqam }),
            h('button', { type: 'button', class: 'ly-now-link', title: "Ro'yxatda ko'rsatish", onclick: function () { jumpTo(it.id); } }, it.ish),
            late ? chip("Muddati o'tgan", 'bad') : null),
          it.izoh ? h('p', { class: 'ly-now-note' }, h('span', { class: 'ly-k', text: 'Izoh: ' }), it.izoh) : null,
          h('p', { class: 'ly-meta muted', text: meta.filter(Boolean).join('  ·  ') })),
        can ? h('div', { class: 'ly-acts' },
          h('button', { type: 'button', class: 'btn sm ly-done-btn', disabled: isTmp(it) ? true : null, 'aria-label': 'Bajarildi: ' + it.raqam, onclick: function () { toggle(it, true); } }, '✓ Bajarildi'),
          h('button', { type: 'button', class: 'btn ghost sm', 'aria-label': 'Izoh / tahrirlash: ' + it.raqam, onclick: function () { openEdit(it); } }, 'Izoh')) : null));
    });
    box.appendChild(ul);
    return box;
  }
  function setFilter(f) {
    F.f = f;
    segBtns.forEach(function (y) { var on = y.getAttribute('data-f') === F.f; y.classList.toggle('on', on); y.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    paint();
  }
  function segCounts() {
    var c = counts(items()), n = { all: c.total, jar: c.jar, 'new': c.yangi, done: c.done };
    segBtns.forEach(function (b) { var k = b.getAttribute('data-f'), s = b.querySelector('.ly-seg-n'); if (s) s.textContent = n[k]; });
  }
  function drawBody(root) {
    segCounts();
    var all = items(), tot = counts(all), start = startDate();
    var dateIn = h('input', { type: 'date', value: start, disabled: HRG.perm('ly.edit') ? null : true, 'aria-label': 'Loyiha boshlangan sana', onchange: function (e) { saveStart(e.target.value); } });
    function stat(f, n, label, cls) {
      return h('button', { type: 'button', class: 'ly-stat ' + cls + (F.f === f ? ' on' : ''), 'aria-pressed': F.f === f ? 'true' : 'false', title: 'Filtr: ' + label, onclick: function () { setFilter(F.f === f ? 'all' : f); } },
        h('b', { text: String(n) }), h('span', { text: label }));
    }
    root.appendChild(h('div', { class: 'card ly-sum' },
      h('div', { class: 'ly-sum-l' }, h('div', { class: 'ly-big' }, h('b', { text: tot.done + ' / ' + tot.total }), ' bajarildi', h('span', { class: 'ly-pct', text: ' · ' + tot.pct + '%' })),
        bar(tot.pct, tot.total && tot.done === tot.total ? 'full' : '', tot.jpct),
        h('div', { class: 'ly-stats' }, stat('done', tot.done, 'Bajarildi', 'd'), stat('jar', tot.jar, 'Jarayonda', 'j'), stat('new', tot.yangi, 'Boshlanmagan', 'n'))),
      h('div', { class: 'ly-sum-r' }, HRG.field('Loyiha boshlangan sana', dateIn, { hint: start ? 'Bosqichlarning kalendar sanalari shundan hisoblanadi.' : "Sanani kiritsangiz, bosqich sanalari va «Muddati o'tgan» belgisi paydo bo'ladi." }))));
    if (F.f !== 'done' && F.f !== 'new') root.appendChild(nowPanel(all));
    var shownAny = 0;
    STAGES.forEach(function (st) {
      var sa = stageItems(st, all), shown = sa.filter(matches), filtering = F.f !== 'all' || F.q.trim();
      if (filtering && !shown.length) return;
      shownAny += shown.length; root.appendChild(stageCard(st, sa, shown));
    });
    var orphans = all.filter(function (it) { return !stageOf(it.bosqich); });
    if (orphans.length) root.appendChild(h('p', { class: 'muted', text: orphans.length + " ta ish noma'lum bosqichga tegishli (tahrirlab bosqichni tanlang)." }));
    if (!shownAny) root.appendChild(HRG.empty('Ish topilmadi', "Filtr yoki qidiruvni o'zgartirib ko'ring."));
  }

  /* ---------- PDF ---------- */
  function filterText() {
    var f = { all: 'Hammasi', open: 'Bajarilmagan', jar: 'Jarayonda', 'new': 'Boshlanmagan', done: 'Bajarildi' }[F.f];
    return 'Holat: ' + f + (F.q.trim() ? ' · Qidiruv: «' + F.q.trim() + '»' : '') + (startDate() ? ' · Loyiha boshi: ' + HRG.fmtDate(startDate()) : '');
  }
  function holatText(it) { return it.holat === 'bajarildi' ? '✓ Bajarildi' : it.holat === 'jarayonda' ? 'Jarayonda' : '—'; }
  function pdfContent() {
    var all = items(), tot = counts(all), root = h('div', { class: 'ly-pdf' });
    var shownTotal = all.filter(matches).length;
    root.appendChild(h('div', { class: 'ly-pdf-sum' }, h('div', null, h('b', { text: tot.done + ' / ' + tot.total }), ' bajarildi · ' + tot.pct + '%' + ' · Jarayonda: ' + tot.jar + ' · Boshlanmagan: ' + tot.yangi, h('span', { class: 'ly-pdf-sub', text: shownTotal === tot.total ? '' : '   (jadvalda ko\'rsatilgan: ' + shownTotal + ' ta ish)' })), bar(tot.pct, '', tot.jpct)));
    STAGES.forEach(function (st) {
      var sa = stageItems(st, all), shown = sa.filter(matches); if (!shown.length) return;
      var c = counts(sa), range = dateRange(st);
      var tb = h('tbody');
      groups(shown).forEach(function (g) {
        if (g.name) tb.appendChild(h('tr', { class: 'ly-pdf-g' }, h('td', { colspan: 6, text: g.name })));
        g.items.forEach(function (it) {
          var late = overdue(it, st);
          tb.appendChild(h('tr', null, h('td', { class: 'nw', text: it.raqam }), h('td', null, h('b', { text: it.ish }), it.izoh ? h('div', { class: 'ly-pdf-sub', text: 'Izoh: ' + it.izoh }) : null),
            h('td', { text: it.dod || '—' }), h('td', null, it.isbot || '—', HRG.safeUrl(it.isbot_havola) ? h('div', { class: 'ly-pdf-url', text: it.isbot_havola }) : null),
            h('td', { class: 'nw' }, holatText(it), late ? h('div', { class: 'ly-pdf-late', text: "Muddati o'tgan" }) : null),
            h('td', { class: 'nw', text: it.bajarildi_sana ? HRG.fmtDate(it.bajarildi_sana) : '—' })));
        });
      });
      root.appendChild(h('section', { class: 'ly-pdf-stage' },
        h('div', { class: 'ly-pdf-sh' }, h('h2', { text: stageTitle(st) }),
          h('p', { class: 'ly-pdf-sub', text: dayRange(st) + (range ? ' · ' + range : '') + ' · Bajarildi: ' + c.done + ' / ' + c.total + ' (' + c.pct + '%)' + (c.jar ? ' · Jarayonda: ' + c.jar : '') }),
          st.yopilish ? h('p', { class: 'ly-pdf-close' }, h('b', { text: 'Bosqich yopilishi: ' }), st.yopilish) : null),
        h('table', { class: 'ly-pdf-tbl' },
          h('thead', null, h('tr', null, ['№', 'Ish', 'Bajarildi qachonki (DoD)', 'Isbot', 'Holat', 'Sana'].map(function (t) { return h('th', { text: t }); }))), tb)));
    });
    return root;
  }

  /* ---------- Sahifa ---------- */
  HRG.views.shartnoma = {
    render: function (root, tok) {
      tok0 = tok;
      var add = null, pdf = null;
      if (HRG.perm('ly.edit')) { add = HRG.btn("Ish qo'shish", 'primary', function () { openEdit(null); }); add.prepend(HRG.icon('plus', 16)); }
      if (HRG.perm('pdf')) {
        pdf = HRG.btn('PDF yuklab olish', '', function () { HRG.exportPdf('Shartnoma ishlari', 'shartnoma-ishlari', filterText(), pdfContent(), pdf, { fullTitle: PDF_TITLE, flow: true, avoid: ['tr', '.ly-pdf-sh'] }); });
        pdf.prepend(HRG.icon('down', 16)); pdf.id = 'pdf-btn';
      }
      root.appendChild(HRG.pageHead('Shartnoma ishlari', "Shartnoma 1-ilovasi: HR bo'limini 90 kunda tashkil etish bo'yicha kelishilgan ishlar", h('div', { class: 'page-actions' }, add, pdf)));
      var bar0 = h('div', { class: 'filters' }), seg = h('div', { class: 'switch ly-seg', role: 'group', 'aria-label': 'Holat filtri' });
      if (F.f === 'open') F.f = 'all';
      segBtns = [];
      FILTERS.forEach(function (x) {
        var b = h('button', { type: 'button', 'data-f': x[0], class: F.f === x[0] ? 'on' : '', 'aria-pressed': F.f === x[0] ? 'true' : 'false', onclick: function () { setFilter(x[0]); } },
          x[0] === 'jar' ? h('i', { class: 'ly-seg-dot' }) : null, x[1], h('span', { class: 'ly-seg-n' }));
        segBtns.push(b); seg.appendChild(b);
      });
      var q = h('input', { type: 'search', placeholder: 'Qidirish: raqam, ish, isbot…', value: F.q, 'aria-label': 'Qidirish', oninput: HRG.debounce(function (e) { F.q = e.target.value; paint(); }, 150) });
      qInput = q; bar0.appendChild(seg); bar0.appendChild(q);
      body = h('div', { class: 'ly-body' }, HRG.skeleton(4));
      root.appendChild(bar0); root.appendChild(body);
      HRG.data.get('loyiha').then(function () {
        if (HRG.stale(tok)) return; paint();
      }, function (e) { if (!HRG.stale(tok)) { HRG.clear(body); body.appendChild(HRG.errBox(e)); } });
    }
  };
})();
