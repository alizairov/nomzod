/* HR Group — Tashkiliy tuzilma: org sxema, bo'limlar, lavozimlar, yo'riqnomalar, shtat jadvali, filiallar.
   Ma'lumot: HRG.data (orgFil, orgBol, orgLav, orgYor, orgTpl, orgNom, orgFilShtat, orgFilFakt). Server: HRGroup.gs (aOrg*). Band (egallangan o'rin) serverda Xodimlar jadvalidan hisoblanadi.
   Yozuvlar optimistik (yo'riqnomalar bundan mustasno: ularning versiyasi va tasdig'i serverda belgilanadi). */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h, C = HRG.charts;

  var TABS = [['sxema', 'Org sxema'], ['bolimlar', "Bo'limlar"], ['lavozimlar', 'Lavozimlar'], ['yoriqnoma', "Yo'riqnomalar"], ['shtat', 'Shtat jadvali'], ['filiallar', 'Filiallar']];
  var PALETTE = ['#047A3A', '#216BF4', '#B7791F', '#7B3FB5', '#C2410C', '#0E7490', '#BE185D', '#4B5563'];
  var TOIFA = [{ value: 'rahbar', label: 'Rahbar' }, { value: 'mutaxassis', label: 'Mutaxassis' }, { value: 'ishchi', label: 'Ishchi' }];
  var YOR_SEC = [['umumiy', 'Umumiy qoidalar'], ['vazifalar', 'Vazifalar'], ['huquqlar', 'Huquqlar'], ['javobgarlik', 'Javobgarlik'], ['qoshimcha', "Qo'shimcha"]];
  var NW = 212, NH = 106, GX = 24, GY = 64, HEADH = 56;   // sxema kartasi o'lchamlari
  var YO = [['rahbariyat', 'Rahbariyat'], ['front', 'Front-office'], ['back', 'Back-office']];   // yo'nalish (bo'lim maydoni); lavozim o'z bo'limidan meros oladi
  var YO_NAME = { rahbariyat: 'Rahbariyat', front: 'Front-office', back: 'Back-office' };
  var U = { tab: 'sxema', sv: 'lav', xf: {}, xl: {}, edit: false, collapsed: {}, view: null, co: '', gco: null, F: { q: '', bolim: '', filial: '', yo: '', bosh: false }, FF: { q: '', f: '' }, yq: '' };
  var body = null, bar = null, tabsEl = null, noteBox = null, coBar = null, tmpN = 0, dragId = '';

  /* ---------- Ma'lumot yordamchilari ---------- */
  function L() { return HRG.data.list('orgLav'); }
  function B() { return HRG.data.list('orgBol'); }
  function F() { return HRG.data.list('orgFil'); }
  function Y() { return HRG.data.list('orgYor'); }
  function byId(a, id) { if (!id) return null; for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
  function byT(a, b) { return (a.tartib || 0) - (b.tartib || 0); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function isTmp(x) { return x && String(x.id).indexOf('tmp-') === 0; }
  // Modul HAR DOIM bitta kompaniya bilan ishlaydi (sarlavhadagi tugmalar). Oxirgi tanlov localStorage'da eslab qolinadi; global filtr «Hammasi» bo'lsa — shu yoki Avto Akbar.
  function curCo() {
    if (!U.co) { var s = HRG.store.get('org_co'); U.co = s === 'savod' || s === 'avto' ? s : 'avto'; }
    return U.co;
  }
  function setCo(k) { U.co = k; HRG.store.set('org_co', k); U.view = null; U.collapsed = {}; U.F = { q: '', bolim: '', filial: '', yo: '', bosh: false }; U.yq = ''; }
  function coList() { return [curCo()]; }
  function okCo(k) { return k === curCo(); }   // faqat bitta kompaniya kaliti bo'lgan yozuvlar uchun (tuzilmada topilmagan lavozimlar); bo'lim/lavozim uchun covers() ishlating
  /* Umumiy (ikkala kompaniyaga xizmat qiladigan) bo'lim/lavozim: server `kompaniya` = 'savod' | 'avto' | 'umumiy', `kompaniyalar` = massiv. Yangi (saqlanayotgan) qatorda faqat `kompaniya` bo'lishi mumkin. */
  var COS = ['savod', 'avto'];
  function cosOf(x) {
    if (!x) return [];
    if (x.kompaniyalar && x.kompaniyalar.length) return x.kompaniyalar;
    var k = String(x.kompaniya || ''); if (k === 'umumiy') return COS.slice();
    var v = k.split(',').map(function (a) { return a.trim(); }); return COS.filter(function (c) { return v.indexOf(c) >= 0; });
  }
  function cosOfKey(k) { return cosOf({ kompaniya: k }); }
  function covers(x, co) { return cosOf(x).indexOf(co) >= 0; }
  function isShared(x) { return cosOf(x).length > 1; }
  // «Umumiy» uchun ko'rsatish yordamchisi (HRG.CO['umumiy'] yo'q): to'liq nom va qisqa nom
  function coInfo(k) { return k === 'umumiy' ? { key: 'umumiy', name: 'Umumiy', full: 'Umumiy (Savod + Avto Akbar)', color: '#6B7280' } : (HRG.CO[k] || { key: k, name: k, full: k, color: '#9AA39E' }); }
  function ids(v) { return (Array.isArray(v) ? v : String(v || '').split(',')).map(function (x) { return String(x).trim(); }).filter(Boolean); }
  function pickFor(raw, arr, co) { var a = ids(raw); for (var i = 0; i < a.length; i++) { var r = byId(arr, a[i]); if (r && covers(r, co)) return r.id; } return ''; }
  function bossOf(l, co) { return pickFor(l && l.bosh_lavozim_id, L(), co); }   // lavozimning `co` kompaniyadagi boshlig'i (id yoki '')
  function otaOf(b, co) { return pickFor(b && b.ota_id, B(), co); }              // bo'limning `co` kompaniyadagi yuqori bo'limi
  function hasBoss(l, id) { return ids(l.bosh_lavozim_id).indexOf(id) >= 0; }
  function sharedMark() { return h('span', { class: 'oc-sh', title: coInfo('umumiy').full }, HRG.coDot('savod'), HRG.coDot('avto'), 'Umumiy'); }
  function sharedBadge() { return HRG.badge('Umumiy', 'info'); }
  function yonOf(l) { var b = byId(B(), l.bolim_id); return b && b.yonalish ? b.yonalish : 'back'; }
  function bolYon(b) { return b && b.yonalish ? b.yonalish : 'back'; }
  function coName(k) { return coInfo(k).name; }
  function canEdit() { return HRG.perm('org.edit'); }
  function canDoc() { return HRG.perm('org.doc'); }
  function canSal() { return HRG.perm('org.salary'); }
  function defCo() { return curCo(); }
  function vac(l) { return Math.max(0, (l.shtat || 0) - (l.band || 0)); }
  function over(l) { return Math.max(0, (l.band || 0) - (l.shtat || 0)); }
  function filNames(l) { return (l.filial_ids || []).map(function (id) { return byId(F(), id); }).filter(Boolean).map(function (f) { return f.nomi; }); }
  function filText(l) { var n = filNames(l); return n.length ? n.join(', ') : 'Barcha / markaziy'; }
  function filShort(l) { var n = filNames(l); return !n.length ? 'Barcha filial / markaziy' : n.length === 1 ? n[0] : n.length + ' filial'; }
  function bolimName(l) { var b = byId(B(), l.bolim_id); return b ? b.nomi : '—'; }
  function bolimColor(l) { var b = byId(B(), l.bolim_id); return b && b.rang ? b.rang : '#4B5563'; }
  // «Kimga bo'ysunadi» matni: bitta kompaniyali lavozim uchun boshliq nomi; umumiy lavozim uchun («Savod: CEO · Avto Akbar: Direktor»), ikkalasida bir xil bo'lsa — bitta nom
  function bossText(l) {
    var cs = cosOf(l), nm = function (id) { var b = byId(L(), id); return b ? b.nomi : '—'; };
    if (cs.length < 2) return nm(bossOf(l, cs[0] || curCo()));
    var bs = cs.map(function (c) { return bossOf(l, c); });
    if (bs.every(function (x) { return x === bs[0]; })) return nm(bs[0]);
    return cs.map(function (c, i) { return coName(c) + ': ' + nm(bs[i]); }).join(' · ');
  }
  function bossName(l) { return bossText(l); }
  // `id` ning `co` kompaniya zanjiridagi barcha quyi lavozimlari (co berilmasa — istalgan kompaniyada)
  function descSet(id, co) {
    var set = {}, ch = {};
    L().forEach(function (l) { (co ? [bossOf(l, co)] : ids(l.bosh_lavozim_id)).forEach(function (b) { if (b && (!co || covers(l, co))) (ch[b] = ch[b] || []).push(l.id); }); });
    (function walk(i) { (ch[i] || []).forEach(function (c) { if (!set[c]) { set[c] = 1; walk(c); } }); })(id);
    return set;
  }
  function bolimDesc(id, co) {
    var set = {}, ch = {};
    B().forEach(function (b) { (co ? [otaOf(b, co)] : ids(b.ota_id)).forEach(function (o) { if (o && (!co || covers(b, co))) (ch[o] = ch[o] || []).push(b.id); }); });
    (function walk(i) { (ch[i] || []).forEach(function (c) { if (!set[c]) { set[c] = 1; walk(c); } }); })(id);
    return set;
  }
  function bolimOrder(co) {   // [{b, depth}] — ota-bola tartibida (umumiy bo'lim har ikkala kompaniya daraxtida, o'sha kompaniyadagi yuqori bo'limi ostida)
    var all = B().filter(function (b) { return covers(b, co); }), ids = {}, kids = {}, roots = [], out = [], seen = {};
    all.forEach(function (b) { ids[b.id] = b; });
    all.forEach(function (b) { var o = otaOf(b, co); if (o && ids[o] && o !== b.id) (kids[o] = kids[o] || []).push(b); else roots.push(b); });
    (function walk(list, d) { list.slice().sort(byT).forEach(function (b) { if (seen[b.id]) return; seen[b.id] = 1; out.push({ b: b, depth: d }); walk(kids[b.id] || [], d + 1); }); })(roots, 0);
    all.forEach(function (b) { if (!seen[b.id]) out.push({ b: b, depth: 0 }); });
    return out;
  }
  function yorsOf(id) { return Y().filter(function (y) { return y.lavozim_id === id; }).sort(function (a, b) { return b.versiya - a.versiya; }); }
  function yorState(id) {
    var all = yorsOf(id);
    return { all: all, latest: all[0] || null, approved: all.filter(function (y) { return y.holat === 'tasdiqlangan'; })[0] || null, draft: all.filter(function (y) { return y.holat === 'qoralama'; })[0] || null };
  }
  function yorBadge(id) {
    var s = yorState(id);
    if (s.approved) return h('span', null, HRG.badge('Tasdiqlangan v' + s.approved.versiya, 'ok'), s.draft ? [' ', HRG.badge('Qoralama v' + s.draft.versiya, 'warn')] : null);
    if (s.draft) return HRG.badge('Qoralama v' + s.draft.versiya, 'warn');
    return HRG.badge("Yo'q", '');
  }
  function totals(list) {
    var t = { shtat: 0, band: 0, bosh: 0, ortiqcha: 0, n: 0 }, seenL = {};
    // umumiy lavozim bir necha kompaniya ro'yxatida bo'lsa ham bir marta sanaladi
    list.forEach(function (l) { if (!l.faol || seenL[l.id]) return; seenL[l.id] = 1; t.n++; t.shtat += l.shtat || 0; t.band += l.band || 0; t.bosh += vac(l); t.ortiqcha += over(l); });
    return t;
  }
  function scopeLav() { return L().filter(function (l) { return covers(l, curCo()); }); }
  function tplName(id) { var t = byId(HRG.data.list('orgTpl'), id); return t ? t.nomi : ''; }
  function dl(rows) {
    return h('dl', { class: 'dl' }, rows.filter(function (r) { return r[1] !== '' && r[1] != null; }).map(function (r) { return [h('dt', { text: r[0] }), h('dd', null, r[1].nodeType ? r[1] : String(r[1]))]; }));
  }
  function para(t) { return h('p', { class: 'org-txt', text: t }); }
  function setOpts(sel, opts, val) {
    HRG.clear(sel);
    opts.forEach(function (o) { sel.appendChild(h('option', { value: o.value, text: o.label })); });
    var ok = opts.some(function (o) { return String(o.value) === String(val); });
    sel.value = ok ? val : (opts[0] ? opts[0].value : '');
  }
  function coOptions() { return ['avto', 'savod'].map(function (k) { return { value: k, label: HRG.CO[k].full }; }).concat([{ value: 'umumiy', label: 'Ikkala kompaniya (umumiy)' }]); }
  // Kompaniyalar bo'yicha alohida tanlash maydonlari (umumiy bo'lim/lavozim uchun har kompaniyaga bittadan). mk(co) -> {label, opts}; init(co) -> boshlang'ich id.
  function coSelects(box, cs, mk, init) {
    var prev = {}; Object.keys(box._sels || {}).forEach(function (c) { prev[c] = box._sels[c].value; });
    HRG.clear(box); box._sels = {};
    cs.forEach(function (c) {
      var m = mk(c), sel = h('select'); setOpts(sel, m.opts, prev[c] !== undefined ? prev[c] : init(c));
      box._sels[c] = sel; box.appendChild(HRG.field(m.label, sel, { hint: m.hint }));
    });
  }
  function selVals(box) { return Object.keys(box._sels || {}).map(function (c) { return box._sels[c].value; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }); }
  function paint() { if (!body) return; var y = window.scrollY; drawTab(); window.scrollTo(0, y); }
  function errFn(msg) { return function (e) { HRG.toast(e && e.message ? e.message : msg || 'Xatolik', 'err'); }; }

  /* ---------- Yozuvlar: filial (umumiy ro'yxat) ---------- */
  function useOf(id) { return HRG.data.list('orgUse').filter(function (u) { return u.id === id; })[0] || { lav: 0, emp: 0, cand: 0, vak: 0 }; }
  function muqList(v) { return String(v || '').split(/\n|\|/).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }
  function filBody(f, over) { return Object.assign({ nomi: f.nomi, kompaniyalar: (f.kompaniyalar || []).slice(), turi: f.turi || 'filial', manzil: f.manzil || '', muqobil_nomlar: (f.muqobil_nomlar || []).slice(), faol: f.faol !== false, izoh: f.izoh || '' }, over || {}); }
  function saveFil(d, cur, dr, errEl, quick) {
    var isNew = !cur, snap = HRG.data.snapshot(['orgFil']), payload = Object.assign({}, d); if (cur) payload.id = cur.id;
    var local;
    if (isNew) { local = Object.assign({ id: 'tmp-' + (++tmpN), tartib: F().reduce(function (m, x) { return Math.max(m, x.tartib || 0); }, 0) + 1 }, d); HRG.data.upsert('orgFil', local); }
    else {
      var al = (d.muqobil_nomlar || []).slice();   // nomi o'zgarsa eski nom muqobil nomlarga qo'shiladi (server ham shunday qiladi)
      if (HRG.filial.key(cur.nomi) !== HRG.filial.key(d.nomi) && al.map(HRG.filial.key).indexOf(HRG.filial.key(cur.nomi)) < 0) al.push(cur.nomi);
      Object.assign(cur, d, { muqobil_nomlar: al });
    }
    HRG.data.touch(); paint(); if (dr) dr.close();
    HRG.mutate('orgSaveFilial', { item: payload }).then(function (n) {
      if (isNew) HRG.data.remove('orgFil', local.id); HRG.data.upsert('orgFil', n); paint(); HRG.toast(isNew ? "Filial qo'shildi" : (quick ? 'Saqlandi' : 'Saqlandi' + (cur && n.muqobil_nomlar.length > (d.muqobil_nomlar || []).length ? ": eski nom «Muqobil nomlar»ga qo'shildi" : '')));
    }, function (e) { HRG.data.restore(snap); paint(); HRG.toast(e.message, 'err'); if (!quick) openFil(cur, Object.assign({}, d), e.message); });
  }
  function delFil(f, dr) {
    var u = useOf(f.id), n = L().filter(function (l) { return (l.filial_ids || []).indexOf(f.id) >= 0; }).length;
    if (n) {
      HRG.confirm("O'chirib bo'lmaydi", '«' + f.nomi + '» ' + n + " ta lavozimga biriktirilgan. O'chirish o'rniga filialni faolsizlantirish tavsiya etiladi (yangi tanlovlarda chiqmaydi, tarix saqlanadi).", f.faol ? 'Faolsizlantirish' : 'Yopish').then(function (ok) {
        if (ok && f.faol) { saveFil(filBody(f, { faol: false }), f, dr, null, true); }
      });
      return;
    }
    var used = u.emp + u.cand + u.vak;
    HRG.confirm("Filialni o'chirish", '«' + f.nomi + "» filiali o'chiriladi." + (used ? ' Eslatma: unga bog\'langan ' + used + " ta yozuv (xodim, nomzod, so'rov) matn sifatida qoladi." : ''), "O'chirish", true).then(function (ok) {
      if (!ok) return;
      var snap = HRG.data.snapshot(['orgFil']); HRG.data.remove('orgFil', f.id); paint(); if (dr) dr.close();
      HRG.mutate('orgDeleteFilial', { id: f.id }).then(function () { HRG.toast("O'chirildi"); }, function (e) { HRG.data.restore(snap); paint(); HRG.toast(e.message, 'err'); });
    });
  }
  function moveFil(f, dir) {
    if (isTmp(f)) { HRG.toast("Filial hali saqlanmoqda. Bir ozdan keyin urinib ko'ring.", 'warn'); return; }
    var snap = HRG.data.snapshot(['orgFil']), arr = F().slice().sort(byT), at = arr.indexOf(f), to = at + dir;
    if (at < 0 || to < 0 || to >= arr.length) return;
    var x = arr[at]; arr[at] = arr[to]; arr[to] = x; arr.forEach(function (r, i) { r.tartib = i + 1; });
    HRG.data.touch(); paint();
    HRG.mutate('orgReorderFilial', { id: f.id, dir: dir }).then(function (list) {
      list.forEach(function (o) { var r = byId(F(), o.id); if (r) r.tartib = o.tartib; }); HRG.data.touch(); paint();
    }, function (e) { HRG.data.restore(snap); paint(); HRG.toast(e.message, 'err'); });
  }
  function openFil(cur, preset, errMsg) {
    if (cur && isTmp(cur)) { HRG.toast("Filial hali saqlanmoqda. Bir ozdan keyin urinib ko'ring.", 'warn'); return; }
    var isNew = !cur, d = Object.assign({ nomi: '', kompaniyalar: [curCo()], turi: 'filial', manzil: '', muqobil_nomlar: [], faol: true, izoh: '' }, cur ? clone(cur) : {}, preset || {});
    var dr = HRG.drawer({ title: isNew ? "Yangi filial" : 'Filialni tahrirlash', subtitle: isNew ? 'Umumiy ro\'yxat (ikkala kompaniya uchun)' : d.id });
    var nomi = h('input', { type: 'text', maxlength: 120, value: d.nomi, placeholder: 'Masalan: CHILONZOR 19 filiali' });
    var turi = HRG.select(Object.keys(HRG.filial.TURI).map(function (k) { return { value: k, label: HRG.filial.TURI[k] }; }), d.turi);
    var cbS = h('input', { type: 'checkbox', checked: d.kompaniyalar.indexOf('savod') >= 0 ? true : null }), cbA = h('input', { type: 'checkbox', checked: d.kompaniyalar.indexOf('avto') >= 0 ? true : null });
    var cos = h('div', { class: 'org-checks' }, h('label', { class: 'check' }, cbS, ' Savod'), h('label', { class: 'check' }, cbA, ' Avto Akbar'));
    var manzil = h('input', { type: 'text', maxlength: 200, value: d.manzil }), faol = h('input', { type: 'checkbox', checked: d.faol ? true : null });
    var muq = h('textarea', { rows: 3, maxlength: 600, placeholder: "Har bir nom yangi qatorda" }); muq.value = (d.muqobil_nomlar || []).join('\n');
    var izoh = h('textarea', { rows: 2, maxlength: 500 }); izoh.value = d.izoh || '';
    var err = h('div', { class: 'form-err', role: 'alert', text: errMsg || '' });
    var grid = h('div', { class: 'form-grid' }, HRG.field('Filial nomi', nomi, { req: true, wide: true, hint: "Barcha joylarda (nomzod, so'rov, xodim, eNPS, formalar) shu nom ko'rsatiladi. Nomi o'zgartirilsa, eski nom «Muqobil nomlar»ga o'zi qo'shiladi va eski yozuvlar moslashishda davom etadi." }),
      HRG.field('Turi', turi), HRG.field('Qaysi kompaniyalarga tegishli', cos, { req: true, hint: 'Kamida bittasini belgilang (bitta joy ikkala kompaniyaga tegishli bo\'lishi mumkin).' }),
      HRG.field('Manzil', manzil, { wide: true }), HRG.field('Muqobil nomlar', muq, { wide: true, hint: "Eski yoki boshqacha yozilgan nomlar (masalan, «Chilonzor»). «filiali» so'zi, katta-kichik harf e'tiborga olinmaydi." }),
      HRG.field('Izoh', izoh, { wide: true }), h('label', { class: 'check wide-c' }, faol, ' Faol filial (nofaol filial yangi tanlovlarda va formalarda chiqmaydi)'), err);
    dr.body.appendChild(grid);
    if (!isNew) { var u = useOf(d.id); dr.body.appendChild(h('p', { class: 'muted org-bf', text: 'Ishlatilishi: ' + u.lav + ' lavozim · ' + u.emp + ' xodim · ' + u.cand + ' nomzod · ' + u.vak + " vakansiya so'rovi" })); }
    dr.foot.appendChild(HRG.btn('Saqlash', 'primary', function () {
      err.textContent = ''; if (nomi.value.trim().length < 2) { err.textContent = 'Filial nomini kiriting.'; nomi.focus(); return; }
      var kc = []; if (cbS.checked) kc.push('savod'); if (cbA.checked) kc.push('avto');
      if (!kc.length) { err.textContent = 'Kamida bitta kompaniyani belgilang (Savod yoki Avto Akbar).'; return; }
      saveFil({ nomi: nomi.value.replace(/\s+/g, ' ').trim(), kompaniyalar: kc, turi: turi.value, manzil: manzil.value.trim(), muqobil_nomlar: muq.value.split(/\n|\|/).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean), faol: faol.checked, izoh: izoh.value.trim() }, cur, dr, err);
    }));
    if (!isNew) dr.foot.appendChild(HRG.btn("O'chirish", 'danger ghost', function () { delFil(cur, dr); }));
  }

  /* ---------- Yozuvlar: bo'lim ---------- */
  function saveBol(d, cur, dr) {
    var isNew = !cur, snap = HRG.data.snapshot(['orgBol']), payload = Object.assign({}, d); if (cur) payload.id = cur.id;
    var local;
    if (isNew) { local = Object.assign({ id: 'tmp-' + (++tmpN), tartib: B().reduce(function (m, x) { return Math.max(m, x.tartib || 0); }, 0) + 1 }, d); HRG.data.upsert('orgBol', local); }
    else Object.assign(cur, d);
    HRG.data.touch(); paint(); dr.close();
    HRG.mutate('orgSaveBolim', { item: payload }).then(function (n) {
      if (isNew) HRG.data.remove('orgBol', local.id); HRG.data.upsert('orgBol', n); paint(); HRG.toast(isNew ? "Bo'lim qo'shildi" : 'Saqlandi');
    }, function (e) { HRG.data.restore(snap); paint(); HRG.toast(e.message, 'err'); openBol(cur, Object.assign({}, d), e.message); });
  }
  function delBol(b, dr) {
    var nl = L().filter(function (l) { return l.bolim_id === b.id; }).length, nc = B().filter(function (x) { return ids(x.ota_id).indexOf(b.id) >= 0; }).length;
    if (nl) { HRG.toast("Bu bo'limda " + nl + " ta lavozim bor. Avval ularni boshqa bo'limga ko'chiring yoki o'chiring.", 'err'); return; }
    if (nc) { HRG.toast("Bu bo'limning " + nc + " ta quyi bo'limi bor. Avval ularni boshqa bo'limga ko'chiring yoki o'chiring.", 'err'); return; }
    HRG.confirm("Bo'limni o'chirish", '«' + b.nomi + "» bo'limi o'chiriladi.", "O'chirish", true).then(function (ok) {
      if (!ok) return;
      var snap = HRG.data.snapshot(['orgBol']); HRG.data.remove('orgBol', b.id); paint(); if (dr) dr.close();
      HRG.mutate('orgDeleteBolim', { id: b.id }).then(function () { HRG.toast("O'chirildi"); }, function (e) { HRG.data.restore(snap); paint(); HRG.toast(e.message, 'err'); });
    });
  }
  function openBol(cur, preset, errMsg) {
    if (cur && isTmp(cur)) { HRG.toast("Bo'lim hali saqlanmoqda. Bir ozdan keyin urinib ko'ring.", 'warn'); return; }
    var isNew = !cur, d = Object.assign({ kompaniya: defCo(), nomi: '', muqobil_nomlar: [], ota_id: '', rahbar_lavozim_id: '', rang: PALETTE[B().length % PALETTE.length], izoh: '', yonalish: '' }, cur ? clone(cur) : {}, preset || {});
    var dr = HRG.drawer({ title: isNew ? "Yangi bo'lim" : "Bo'limni tahrirlash", subtitle: isNew ? '' : d.id });
    var co = HRG.select(coOptions(), isShared(d) ? 'umumiy' : (cosOf(d)[0] || d.kompaniya), isNew ? null : { disabled: true }), nomi = h('input', { type: 'text', maxlength: 120, value: d.nomi });
    var yon = HRG.select([{ value: '', label: 'Tanlang…' }].concat(YO.map(function (y) { return { value: y[0], label: y[1] }; })), d.yonalish || '');
    var ota = h('div', { class: 'wide-c form-grid' }), head = h('select'), rang = d.rang, izoh = h('textarea', { rows: 3, maxlength: 500 }); izoh.value = d.izoh || '';
    var muq = h('textarea', { rows: 3, maxlength: 600, placeholder: 'Har bir nom yangi qatorda' }); muq.value = (d.muqobil_nomlar || []).join('\n');
    var sw = h('div', { class: 'org-sws', role: 'radiogroup', 'aria-label': "Bo'lim rangi" });
    function drawSw() {
      HRG.clear(sw);
      PALETTE.forEach(function (c) { sw.appendChild(h('button', { type: 'button', class: 'org-sw' + (c === rang ? ' on' : ''), style: { background: c }, 'aria-label': 'Rang ' + c, 'aria-pressed': c === rang ? 'true' : 'false', onclick: function () { rang = c; drawSw(); } })); });
    }
    drawSw();
    function fill() {
      var cs = cosOfKey(co.value);
      coSelects(ota, cs, function (c) {
        var ex = cur ? bolimDesc(cur.id, c) : {};
        return { label: cs.length > 1 ? coName(c) + "'da yuqori bo'lim" : "Yuqori bo'lim", opts: [{ value: '', label: "— Yo'q (eng yuqori bo'lim)" }].concat(B().filter(function (b) { return covers(b, c) && (!cur || (b.id !== cur.id && !ex[b.id])); }).map(function (b) { return { value: b.id, label: b.nomi }; })), hint: cs.length > 1 || !isNew ? null : "Ichma-ich bo'lim bo'lsa tanlang." };
      }, function (c) { return pickFor(d.ota_id, B(), c); });
      setOpts(head, [{ value: '', label: '— Tanlanmagan' }].concat(L().filter(function (l) { return cs.some(function (c) { return covers(l, c); }); }).map(function (l) { return { value: l.id, label: l.nomi + ' · ' + bolimName(l) + (isShared(l) ? ' (umumiy)' : '') }; })), head.value || d.rahbar_lavozim_id);
    }
    co.addEventListener('change', function () { d.rahbar_lavozim_id = ''; head.value = ''; fill(); }); fill();
    var err = h('div', { class: 'form-err', role: 'alert', text: errMsg || '' });
    dr.body.appendChild(h('div', { class: 'form-grid' }, HRG.field('Kompaniya', co, { req: true, hint: isNew ? "«Ikkala kompaniya» — bitta bo'lim Savod va Avto Akbar uchun umumiy (masalan, HR bo'limi). Keyin o'zgartirib bo'lmaydi." : null }), HRG.field("Bo'lim nomi", nomi, { req: true, hint: "Nomi o'zgartirilsa, eski nom «Muqobil nomlar»ga o'zi qo'shiladi." }),
      HRG.field('Muqobil nomlar', muq, { wide: true, hint: "Xodimlar anketasida boshqacha yoki xato yozilgan nomlar (masalan, «Sotuv bolimi»). Katta-kichik harf, tutuq belgisi, bo'shliq va kirill/lotin farqsiz moslashadi. Har qatorda bitta nom." }),
      HRG.field("Yo'nalish", yon, { req: true, hint: "Rahbariyat — yuqori boshqaruv; Front-office — mijoz bilan ishlaydigan (sotuv, o'quv, filiallar); Back-office — qo'llab-quvvatlovchi (HR, buxgalteriya, marketing…). Bo'limdagi lavozimlar shu yo'nalishni meros qilib oladi." }),
      ota, HRG.field('Rahbar lavozimi', head),
      HRG.field('Rang (sxemada kartaning chizig\'i)', sw, { wide: true }), HRG.field('Izoh', izoh, { wide: true }), err));
    dr.foot.appendChild(HRG.btn('Saqlash', 'primary', function () {
      err.textContent = ''; if (nomi.value.trim().length < 2) { err.textContent = "Bo'lim nomini kiriting."; nomi.focus(); return; }
      if (!yon.value) { err.textContent = "Yo'nalishni tanlang (Rahbariyat, Front-office yoki Back-office)."; yon.focus(); return; }
      saveBol({ kompaniya: co.value, nomi: nomi.value.replace(/\s+/g, ' ').trim(), muqobil_nomlar: muqList(muq.value), ota_id: selVals(ota).join(','), rahbar_lavozim_id: head.value, rang: rang, izoh: izoh.value.trim(), yonalish: yon.value }, cur, dr);
    }));
    if (!isNew) dr.foot.appendChild(HRG.btn("O'chirish", 'danger ghost', function () { delBol(cur, dr); }));
  }

  /* ---------- Yozuvlar: lavozim ---------- */
  var SAL_KEYS = ['grade', 'maosh_min', 'maosh_max'];
  function saveLav(d, cur, dr) {
    var isNew = !cur, snap = HRG.data.snapshot(['orgLav']), payload = Object.assign({}, d), local;
    if (cur) payload.id = cur.id;
    if (!canSal()) SAL_KEYS.forEach(function (k) { delete d[k]; delete payload[k]; });
    if (isNew) { local = Object.assign({ id: 'tmp-' + (++tmpN), band: 0, band_filial: {}, x: null, y: null, tartib: L().reduce(function (m, x) { return Math.max(m, x.tartib || 0); }, 0) + 1 }, d); HRG.data.upsert('orgLav', local); }
    else Object.assign(cur, d);
    HRG.data.touch(); paint(); dr.close();
    HRG.mutate('orgSaveLavozim', { item: payload }).then(function (n) {
      if (isNew) HRG.data.remove('orgLav', local.id); HRG.data.upsert('orgLav', n); paint(); HRG.toast(isNew ? "Lavozim qo'shildi" : 'Saqlandi');
    }, function (e) { HRG.data.restore(snap); paint(); HRG.toast(e.message, 'err'); openLav(cur, Object.assign({}, d), e.message); });
  }
  function delLav(l, dr) {
    var ns = L().filter(function (x) { return hasBoss(x, l.id); }).length;
    if (ns) { HRG.toast('Bu lavozimga ' + ns + " ta lavozim bo'ysunadi. Avval ularni boshqa lavozimga ko'chiring yoki o'chiring.", 'err'); return; }
    var ny = yorsOf(l.id).length;
    HRG.confirm("Lavozimni o'chirish", '«' + l.nomi + "» lavozimi o'chiriladi" + (ny ? " (" + ny + " ta yo'riqnoma versiyasi ham o'chadi)" : '') + '. Qaytarib bo\'lmaydi.', "O'chirish", true).then(function (ok) {
      if (!ok) return;
      var snap = HRG.data.snapshot(['orgLav', 'orgYor', 'orgBol']);
      HRG.data.remove('orgLav', l.id);
      Y().filter(function (y) { return y.lavozim_id === l.id; }).forEach(function (y) { HRG.data.remove('orgYor', y.id); });
      B().forEach(function (b) { if (b.rahbar_lavozim_id === l.id) b.rahbar_lavozim_id = ''; });
      HRG.data.touch(); paint(); if (dr) dr.close();
      HRG.mutate('orgDeleteLavozim', { id: l.id }).then(function () { HRG.toast("O'chirildi"); }, function (e) { HRG.data.restore(snap); paint(); HRG.toast(e.message, 'err'); });
    });
  }
  // Umumiy lavozimning eski boshlig'i (shu kompaniyada) ikkala kompaniyani qamrasa va yangisi qamramasa, ikkinchi kompaniyadagi boshliq yo'qolardi — server ham rad etadi.
  function dropBlock(s, newId, co) {
    var old = byId(L(), bossOf(s, co)), nb = byId(L(), newId);
    if (!old || !isShared(s)) return '';
    var lost = cosOf(s).filter(function (c) { return c !== co && covers(old, c) && !(nb && covers(nb, c)); });
    return lost.length ? "Bu lavozim ikkala kompaniyada ham «" + old.nomi + "»ga bo'ysunadi. Boshliqni lavozimni tahrirlash oynasida kompaniyalar bo'yicha alohida o'zgartiring." : '';
  }
  function canDrop(srcId, tgtId) {
    var s = byId(L(), srcId), t = byId(L(), tgtId), co = curCo();
    if (!(s && t && s.id !== t.id && covers(s, co) && covers(t, co) && bossOf(s, co) !== t.id)) return false;
    if (dropBlock(s, t.id, co)) return false;
    return !cosOf(s).some(function (c) { return covers(t, c) && descSet(s.id, c)[t.id]; });   // aylana: t shu lavozimning quyisi bo'lmasin
  }
  function moveBoss(l, bossId) {
    if (isTmp(l)) { HRG.toast("Lavozim hali saqlanmoqda. Bir ozdan keyin urinib ko'ring.", 'warn'); return; }
    var boss = byId(L(), bossId), co = curCo();
    var blk = dropBlock(l, bossId, co); if (blk) { HRG.toast(blk, 'err'); return; }
    if (bossId && !canDrop(l.id, bossId)) { HRG.toast("Bu lavozimni u yerga ko'chirib bo'lmaydi (aylana hosil bo'ladi yoki boshqa kompaniya).", 'err'); return; }
    var q = boss ? '«' + l.nomi + '» endi «' + boss.nomi + '» ga bo\'ysunadi' + (isShared(l) ? ' (' + coName(co) + ' sxemasida)' : '') + '. Davom etasizmi?' : '«' + l.nomi + "» hech kimga bo'ysunmaydigan (eng yuqori) lavozim bo'ladi" + (isShared(l) ? ' (' + coName(co) + ' sxemasida)' : '') + ". Davom etasizmi?";
    HRG.confirm("Lavozimni ko'chirish", q, "Ko'chirish").then(function (ok) {
      if (!ok) return;
      var snap = HRG.data.snapshot(['orgLav']);
      // umumiy lavozimda faqat shu kompaniyadagi boshliq almashadi, ikkinchisiniki saqlanadi (serverdagi aOrgMove_ bilan bir xil)
      var old = bossOf(l, co), keep = isShared(l) ? ids(l.bosh_lavozim_id).filter(function (x) { return x !== old; }) : [];
      l.bosh_lavozim_id = keep.concat(bossId ? [bossId] : []).join(','); if (bossId) U.collapsed[bossId] = false;
      HRG.data.touch(); paint();
      HRG.mutate('orgMove', { id: l.id, bosh_lavozim_id: bossId || '', kompaniya: co }).then(function (n) { HRG.data.upsert('orgLav', n); paint(); HRG.toast("Ko'chirildi"); },
        function (e) { HRG.data.restore(snap); paint(); HRG.toast(e.message, 'err'); });
    });
  }

  /* ---------- Lavozim: tahrirlash formasi ---------- */
  function openLav(cur, preset, errMsg) {
    if (cur && isTmp(cur)) { HRG.toast("Lavozim hali saqlanmoqda. Bir ozdan keyin urinib ko'ring.", 'warn'); return; }
    var isNew = !cur;
    var d = Object.assign({ kompaniya: defCo(), bolim_id: '', nomi: '', muqobil_nomlar: [], bosh_lavozim_id: '', shtat: 1, toifa: 'mutaxassis', filial_ids: [], talablar: '', vazifalar: '', kpi: '', ish_tartibi: '', onboarding_shablon_id: '', faol: true, grade: '', maosh_min: 0, maosh_max: 0 }, cur ? clone(cur) : {}, preset || {});
    var dr = HRG.drawer({ title: isNew ? 'Yangi lavozim' : 'Lavozim kartasini tahrirlash', subtitle: isNew ? '' : d.nomi });
    var co = HRG.select(coOptions(), isShared(d) ? 'umumiy' : (cosOf(d)[0] || d.kompaniya), isNew ? null : { disabled: true }), nomi = h('input', { type: 'text', maxlength: 120, value: d.nomi, placeholder: 'Masalan: Sotuv menejeri' });
    var bol = h('select'), boss = h('div', { class: 'wide-c form-grid' }), shtat = h('input', { type: 'number', min: 0, max: 999, step: 1, value: String(d.shtat) });
    var toifa = HRG.select(TOIFA, d.toifa), faol = h('input', { type: 'checkbox', checked: d.faol ? true : null });
    var checks = h('div', { class: 'org-checks' }), fhint = h('small', { class: 'muted wide-c' });
    var tpl = h('select'), muq = h('textarea', { rows: 3, maxlength: 600, placeholder: 'Har bir nom yangi qatorda' }); muq.value = (d.muqobil_nomlar || []).join('\n');
    var talab = h('textarea', { rows: 3, maxlength: 3000 }), vaz = h('textarea', { rows: 4, maxlength: 3000 }), kpi = h('textarea', { rows: 3, maxlength: 2000 }), tartib = h('textarea', { rows: 2, maxlength: 1000 });
    talab.value = d.talablar || ''; vaz.value = d.vazifalar || ''; kpi.value = d.kpi || ''; tartib.value = d.ish_tartibi || '';
    var grade = h('input', { type: 'text', maxlength: 20, value: d.grade || '', placeholder: 'Masalan: G3' });
    var mmin = h('input', { type: 'number', min: 0, step: 100000, value: d.maosh_min ? String(d.maosh_min) : '', placeholder: "so'm" });
    var mmax = h('input', { type: 'number', min: 0, step: 100000, value: d.maosh_max ? String(d.maosh_max) : '', placeholder: "so'm" });
    var chosen = {}; (d.filial_ids || []).forEach(function (id) { chosen[id] = true; });
    function fillAll(first) {
      var cs = cosOfKey(co.value);
      // bo'lim: lavozimning barcha kompaniyalarini qamrab olgan bo'limlar (bitta kompaniyali lavozim umumiy bo'limda bo'lishi mumkin)
      setOpts(bol, [{ value: '', label: "Bo'limni tanlang" }].concat(bolimOrder(cs[0]).filter(function (x) { return cs.every(function (c) { return covers(x.b, c); }); }).map(function (x) { return { value: x.b.id, label: new Array(x.depth + 1).join('— ') + x.b.nomi + (isShared(x.b) ? ' (umumiy)' : '') }; })), first ? d.bolim_id : bol.value);
      coSelects(boss, cs, function (c) {
        var ex = cur ? descSet(cur.id, c) : {};
        return { label: cs.length > 1 ? coName(c) + "'da kimga bo'ysunadi" : "Kimga bo'ysunadi", opts: [{ value: '', label: "— Yo'q (eng yuqori lavozim)" }].concat(L().filter(function (l) { return covers(l, c) && (!cur || (l.id !== cur.id && !ex[l.id])); }).map(function (l) { return { value: l.id, label: l.nomi + ' · ' + bolimName(l) + (isShared(l) ? ' (umumiy)' : '') }; })) };
      }, function (c) { return pickFor(d.bosh_lavozim_id, L(), c); });
      setOpts(tpl, [{ value: '', label: '— Bog\'lanmagan' }].concat(HRG.data.list('orgTpl').filter(function (t) { return cs.indexOf(t.kompaniya) >= 0; }).map(function (t) { return { value: t.id, label: t.nomi + (cs.length > 1 ? ' · ' + coName(t.kompaniya) : '') }; })), first ? d.onboarding_shablon_id : tpl.value);
      if (!first) chosen = {};
      HRG.clear(checks);
      var fl = F().filter(function (f) { return cs.some(function (c) { return HRG.filial.has(f, c); }) && (f.faol || chosen[f.id]); }).sort(byT);
      fl.forEach(function (f) {
        var cb = h('input', { type: 'checkbox', value: f.id, checked: chosen[f.id] ? true : null, onchange: function () { chosen[f.id] = cb.checked; upd(); } });
        checks.appendChild(h('label', { class: 'check' }, cb, ' ' + f.nomi));
      });
      if (!fl.length) checks.appendChild(h('span', { class: 'muted', text: "Tanlangan kompaniyada filial yo'q («Filiallar» bo'limida qo'shing)." }));
      upd();
    }
    function upd() { var n = Object.keys(chosen).filter(function (k) { return chosen[k]; }).length; fhint.textContent = n ? n + ' ta filial belgilangan (bir nechta filialni boshqaradigan lavozim uchun ham shunday).' : "Hech biri belgilanmagan: «Barcha filiallar / markaziy» deb hisoblanadi."; }
    co.addEventListener('change', function () { fillAll(false); }); fillAll(true);
    var err = h('div', { class: 'form-err', role: 'alert', text: errMsg || '' });
    var grid = h('div', { class: 'form-grid' },
      HRG.field('Kompaniya', co, { req: true, hint: isNew ? "«Ikkala kompaniya» — bitta lavozim Savod va Avto Akbar uchun umumiy (har kompaniyada o'z boshlig'iga bo'ysunadi). Keyin o'zgartirib bo'lmaydi." : null }), HRG.field('Lavozim nomi', nomi, { req: true, hint: "Xodimlar bazasidagi «Lavozim» shu nom yoki «Muqobil nomlar»dan biriga mos kelsa, band o'rinlar avtomatik hisoblanadi. Nomi o'zgartirilsa, eski nom muqobil nomlarga o'zi qo'shiladi." }),
      HRG.field('Muqobil nomlar', muq, { wide: true, hint: "Xodimlar anketasida boshqacha yoki xato yozilgan nomlar (masalan, «Adminstrator», «Avto instruktor»). Katta-kichik harf, tutuq belgisi, bo'shliq va kirill/lotin farqsiz moslashadi. Har qatorda bitta nom." }),
      HRG.field("Bo'lim", bol, { req: true }), boss,
      HRG.field('Shtat (o\'rinlar soni)', shtat, { req: true }), HRG.field('Toifa', toifa),
      HRG.field('Filiallar', checks, { wide: true, hint: null }), fhint,
      HRG.field('Onboarding shabloni', tpl, { wide: true, hint: 'Yangi xodim shu lavozimga olinganda ishlatiladigan moslashuv rejasi.' }));
    if (canSal()) grid.appendChild(h('div', { class: 'org-sal wide-c' }, h('h4', { class: 'sec-sm', text: 'Daraja va maosh (faqat ruxsati borlarga ko\'rinadi)' }), h('div', { class: 'form-grid' }, HRG.field('Daraja (grade)', grade), h('span'), HRG.field("Maosh, dan (so'm)", mmin), HRG.field("Maosh, gacha (so'm)", mmax))));
    grid.appendChild(HRG.field('Talablar', talab, { wide: true })); grid.appendChild(HRG.field('Vazifalar', vaz, { wide: true }));
    grid.appendChild(HRG.field("KPI (ish natijasi ko'rsatkichlari)", kpi, { wide: true })); grid.appendChild(HRG.field('Ish tartibi (grafik, smena)', tartib, { wide: true }));
    grid.appendChild(h('label', { class: 'check wide-c' }, faol, ' Faol lavozim (nofaol lavozim shtatga kirmaydi va so\'rov formasida chiqmaydi)'));
    dr.body.appendChild(grid); dr.body.appendChild(err);
    dr.foot.appendChild(HRG.btn('Saqlash', 'primary', function () {
      err.textContent = '';
      if (nomi.value.trim().length < 2) { err.textContent = 'Lavozim nomini kiriting.'; nomi.focus(); return; }
      if (!bol.value) { err.textContent = "Bo'limni tanlang."; bol.focus(); return; }
      var sh = Math.floor(+shtat.value); if (!(sh >= 0 && sh <= 999)) { err.textContent = "Shtat 0 dan 999 gacha bo'lishi kerak."; shtat.focus(); return; }
      var mn = Math.floor(+mmin.value || 0), mx = Math.floor(+mmax.value || 0);
      if (canSal() && mn && mx && mn > mx) { err.textContent = "Minimal maosh maksimaldan katta bo'lishi mumkin emas."; mmin.focus(); return; }
      var cs = cosOfKey(co.value), bosses = selVals(boss);
      var dup = cs.filter(function (c) { return bosses.filter(function (b) { var r = byId(L(), b); return r && covers(r, c); }).length > 1; })[0];
      if (dup) { err.textContent = coName(dup) + " uchun faqat bitta boshliq tanlanadi (umumiy boshliq ikkala kompaniyani qamraydi)."; return; }
      var fids = F().filter(function (f) { return cs.some(function (c) { return HRG.filial.has(f, c); }) && chosen[f.id]; }).map(function (f) { return f.id; });
      var out = { kompaniya: co.value, bolim_id: bol.value, nomi: nomi.value.replace(/\s+/g, ' ').trim(), muqobil_nomlar: muqList(muq.value), bosh_lavozim_id: bosses.join(','), shtat: sh, toifa: toifa.value, filial_ids: fids,
        talablar: talab.value.trim(), vazifalar: vaz.value.trim(), kpi: kpi.value.trim(), ish_tartibi: tartib.value.trim(), onboarding_shablon_id: tpl.value, faol: faol.checked };
      if (canSal()) { out.grade = grade.value.trim(); out.maosh_min = mn; out.maosh_max = mx; }
      saveLav(out, cur, dr);
    }));
    if (!isNew) dr.foot.appendChild(HRG.btn("O'chirish", 'danger ghost', function () { delLav(cur, dr); }));
  }

  /* ---------- Lavozim kartasi (ko'rish paneli) ---------- */
  function vacCo(l) { return isShared(l) ? curCo() : (cosOf(l)[0] || curCo()); }   // umumiy lavozim uchun so'rov formasi hozirgi kompaniya bilan ochiladi
  function vacancyText(l) {
    var co = coInfo(vacCo(l)).full, n = Math.max(1, vac(l));
    var lines = ['VAKANSIYA: ' + l.nomi, 'Kompaniya: ' + co, "Bo'lim: " + bolimName(l), 'Filial: ' + filText(l), "Kerakli xodimlar soni: " + n];
    if (l.talablar) lines.push('', 'Talablar:', l.talablar);
    if (l.vazifalar) lines.push('', 'Vazifalar:', l.vazifalar);
    if (l.ish_tartibi) lines.push('', 'Ish tartibi:', l.ish_tartibi);
    return lines.join('\n');
  }
  function copyText(t) {
    return new Promise(function (res) {
      function fallback() { var ta = h('textarea', { style: { position: 'fixed', left: '-9999px', top: '0' } }); ta.value = t; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { } ta.remove(); res(ok); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { res(true); }, fallback); else fallback();
    });
  }
  // Vakansiyalar platformada yaratilmaydi (ular so'rov formasidan Google Sheets'ga tushadi), shuning uchun: tayyor vakansiya matni nusxalanadi
  // va so'rov formasi (kompaniya oldindan tanlangan) yangi oynada ochiladi.
  function openVacancy(l) {
    var copied = copyText(vacancyText(l));   // avval nusxalash (yangi oyna fokusni olib qo'ymasin), keyin forma
    window.open('../sorov/?k=' + (vacCo(l) === 'avto' ? 'avtoakbar' : 'savod'), '_blank', 'noopener');
    copied.then(function (ok) { HRG.toast(ok ? "Vakansiya matni nusxalandi. So'rov formasida «Vazifalar» va «Talablar» maydoniga qo'ying." : "Matnni nusxalab bo'lmadi. So'rov formasi ochildi.", ok ? 'ok' : 'warn'); });
  }
  function tile(label, val, tone) { return h('div', { class: 'org-tile' + (tone ? ' ' + tone : '') }, h('b', { text: String(val) }), h('span', { text: label })); }
  function openView(id) {
    var l = byId(L(), id); if (!l) return;
    var dr = HRG.drawer({ title: l.nomi, subtitle: (isShared(l) ? cosOf(l).map(coName).join(' + ') + ' (umumiy)' : coName(l.kompaniya)) + ' · ' + YO_NAME[yonOf(l)] + ' · ' + bolimName(l) });
    var st = yorState(l.id), subs = L().filter(function (x) { return hasBoss(x, l.id) && covers(x, curCo()); }).sort(byT);
    dr.body.appendChild(h('div', { class: 'org-tiles' }, tile('Shtat', l.shtat), tile('Band', l.band || 0), tile("Bo'sh", vac(l), vac(l) ? 'warn' : ''), over(l) ? tile('Ortiqcha', over(l), 'bad') : null));
    var rows = [["Bo'lim", bolimName(l)], ["Yo'nalish", YO_NAME[yonOf(l)]], ["Kimga bo'ysunadi", bossText(l)], ['Toifa', (TOIFA.filter(function (t) { return t.value === l.toifa; })[0] || {}).label], ['Filiallar', filText(l)], ['Holat', l.faol ? 'Faol' : 'Nofaol']];
    if (canSal() && (l.grade || l.maosh_min || l.maosh_max)) { rows.push(['Daraja (grade)', l.grade || '']); rows.push(['Maosh', l.maosh_min || l.maosh_max ? (HRG.fmtMoney(l.maosh_min) || '…') + ' – ' + (HRG.fmtMoney(l.maosh_max) || '…') + " so'm" : '']); }
    if ((l.muqobil_nomlar || []).length) rows.push(['Muqobil nomlar', l.muqobil_nomlar.join(' · ')]);
    rows.push(['Onboarding shabloni', tplName(l.onboarding_shablon_id) || "Bog'lanmagan"]);
    rows.push(["Yo'riqnoma", yorBadge(l.id)]);
    dr.body.appendChild(dl(rows));
    var bf = Object.keys(l.band_filial || {}).filter(function (k) { return l.band_filial[k]; });
    if (bf.length) dr.body.appendChild(h('p', { class: 'muted org-bf', text: 'Filiallar bo\'yicha band: ' + bf.map(function (k) { var f = byId(F(), k); return (f ? f.nomi : k) + ' — ' + l.band_filial[k]; }).join(', ') }));
    [['Talablar', l.talablar], ['Vazifalar', l.vazifalar], ['KPI', l.kpi], ['Ish tartibi', l.ish_tartibi]].forEach(function (s) {
      if (s[1]) { dr.body.appendChild(h('h4', { class: 'sec-sm', text: s[0] })); dr.body.appendChild(para(s[1])); }
    });
    if (subs.length) {
      dr.body.appendChild(h('h4', { class: 'sec-sm', text: "Bo'ysunuvchi lavozimlar" }));
      dr.body.appendChild(h('div', { class: 'org-subs' }, subs.map(function (s) { return h('button', { type: 'button', class: 'org-sub', onclick: function () { openView(s.id); } }, h('i', { style: { background: bolimColor(s) } }), s.nomi, h('em', { text: (s.band || 0) + '/' + s.shtat })); })));
    }
    if (canEdit()) dr.foot.appendChild(HRG.btn('Kartani tahrirlash', 'primary', function () { openLav(l); }));
    dr.foot.appendChild(HRG.btn('Vakansiya ochish', '', function () { openVacancy(l); }));
    dr.foot.appendChild(HRG.btn("Yo'riqnoma", '', function () { openYor(l.id); }));
  }

  /* ---------- Org sxema ---------- */
  var LAY = null, ZPAD = 22, ZHEAD = 58, ZGAP = 40;
  // Tanlangan kompaniya sxemasi: tepada rahbariyat lavozimlari, pastda yonma-yon «Front-office» va «Back-office» zonalari (har biri o'z bo'limlari lavozimlari daraxtlari bilan).
  // Rahbariyat bo'limidagi lavozimdan (Direktor…) pastga bo'ysunuvchilar zonalarga bo'linadi; ulanish chiziqlari direktordan har bir zonaning yuqori lavozimiga tortiladi.
  function layoutAll() {
    var co = curCo(), list = L().filter(function (l) { return covers(l, co); });
    var lay = { nodes: [], links: [], heads: [], zones: [], topLabel: null, W: 0, H: 0, byId: {} };
    if (!list.length) return lay;
    var ids = {}, kids = {}, roots = [], placed = {}, isTop = {};
    list.forEach(function (l) { ids[l.id] = l; });
    list.forEach(function (l) { var b = bossOf(l, co); if (b && ids[b] && b !== l.id) (kids[b] = kids[b] || []).push(l); else roots.push(l); });
    Object.keys(kids).forEach(function (k) { kids[k].sort(byT); });
    roots.sort(byT);
    roots.forEach(function mark(n) { if (isTop[n.id] || yonOf(n) !== 'rahbariyat') return; isTop[n.id] = 1; (kids[n.id] || []).forEach(mark); });
    function kidsOf(n) { if (U.collapsed[n.id]) return []; var ks = kids[n.id] || []; return isTop[n.id] ? ks.filter(function (c) { return isTop[c.id]; }) : ks; }
    function width(n, stack) {
      if (stack[n.id]) return NW;
      stack[n.id] = 1;
      var w = 0; kidsOf(n).forEach(function (k, i) { w += width(k, stack) + (i ? GX : 0); });
      delete stack[n.id];
      return Math.max(NW, w);
    }
    function place(n, left, top, parent) {
      if (placed[n.id]) return; placed[n.id] = 1;
      var w = width(n, {}), nk = isTop[n.id] ? (kids[n.id] || []).filter(function (c) { return isTop[c.id]; }).length : (kids[n.id] || []).length;
      var node = { l: n, x: left + (w - NW) / 2, y: top, nKids: nk };
      lay.nodes.push(node); lay.byId[n.id] = node;
      if (parent) lay.links.push({ from: parent, to: node });
      var cx = left; kidsOf(n).forEach(function (k) { var kw = width(k, {}); place(k, cx, top + NH + GY, node); cx += kw + GX; });
    }
    function allDesc(n, acc, seen) { if (seen[n.id]) return acc; seen[n.id] = 1; acc.push(n); (kids[n.id] || []).forEach(function (c) { allDesc(c, acc, seen); }); return acc; }
    // 1) rahbariyat (yuqori qator)
    var cursor = 0;
    roots.filter(function (r) { return isTop[r.id]; }).forEach(function (r) { var w = width(r, {}); place(r, cursor, HEADH, null); cursor += w + GX * 2; });
    var nTop = lay.nodes.length, topMin = Infinity, topMax = 0, topBottom = HEADH;
    lay.nodes.forEach(function (n) { topMin = Math.min(topMin, n.x); topMax = Math.max(topMax, n.x + NW); topBottom = Math.max(topBottom, n.y + NH); });
    var topW = nTop ? topMax - topMin : 0;
    // 2) zonalar: kirish lavozimlari = rahbariyat lavozimining rahbariyat bo'lmagan bo'ysunuvchilari + boshqa tepa lavozimlar (boshliqsiz)
    var entries = [];
    list.forEach(function (l) {
      if (isTop[l.id]) return;
      var b = bossOf(l, co), par = b && ids[b] && b !== l.id ? ids[b] : null;
      if (!par) entries.push({ n: l, parent: null });
      else if (isTop[par.id] && lay.byId[par.id]) entries.push({ n: l, parent: lay.byId[par.id] });
    });
    var zoneY = nTop ? topBottom + 84 : HEADH, zl = 0, zoneH = ZHEAD + NH + ZPAD;
    var zs = ['front', 'back'].map(function (zk) {
      var es = entries.filter(function (e) { return (yonOf(e.n) === 'front' ? 'front' : 'back') === zk; }).sort(function (a, b) { return byT(a.n, b.n); });
      var start = lay.nodes.length, cur = zl + ZPAD, tot = [];
      es.forEach(function (e) { var w = width(e.n, {}); place(e.n, cur, zoneY + ZHEAD, e.parent); cur += w + GX; allDesc(e.n, tot, {}); });
      var inner = es.length ? cur - GX - (zl + ZPAD) : NW, w = Math.max(NW, inner) + ZPAD * 2;
      lay.nodes.slice(start).forEach(function (n) { zoneH = Math.max(zoneH, n.y + NH + ZPAD - zoneY); });
      var z = { key: zk, title: YO_NAME[zk], x: zl, y: zoneY, w: w, h: 0, from: start, to: lay.nodes.length, tot: totals(tot), empty: !es.length };
      zl += w + ZGAP; return z;
    });
    var zonesW = zl - ZGAP;
    lay.W = Math.max(topW, zonesW);
    var dTop = (lay.W - topW) / 2 - (nTop ? topMin : 0), dZone = (lay.W - zonesW) / 2;
    lay.nodes.forEach(function (n, i) { n.x += i < nTop ? dTop : dZone; });
    zs.forEach(function (z) { z.x += dZone; z.h = zoneH; });
    lay.zones = zs;
    lay.heads.push({ co: co, text: HRG.CO[co].full, x: 0, y: 0 });
    if (nTop) lay.topLabel = { text: 'Rahbariyat', x: topMin + dTop, y: HEADH - 24 };
    lay.H = zoneY + zoneH;
    return lay;
  }
  function badgeFor(l) {
    if (over(l)) return h('span', { class: 'oc-b bad', title: "Band shtatdan ko'p", text: '+' + over(l) + ' ortiqcha' });
    if (vac(l)) return h('span', { class: 'oc-b warn', title: "Bo'sh o'rinlar", text: vac(l) + " bo'sh" });
    return h('span', { class: 'oc-b ok', text: "To'liq" });
  }
  function cardEl(node) {
    var l = node.l, editing = U.edit && canEdit();
    var c = h('div', { class: 'org-card' + (l.faol ? '' : ' off') + (isTmp(l) ? ' tmp' : ''), 'data-id': l.id, tabindex: '0', role: 'button', 'aria-label': l.nomi + (isShared(l) ? ' (umumiy)' : '') + ', ' + bolimName(l) + ', band ' + (l.band || 0) + ' / shtat ' + l.shtat,
      style: { left: node.x + 'px', top: node.y + 'px', '--c': bolimColor(l) }, draggable: editing ? 'true' : null });
    c.appendChild(h('div', { class: 'oc-t', text: l.nomi, title: l.nomi }));
    c.appendChild(h('div', { class: 'oc-d' }, h('i'), h('span', { text: bolimName(l) })));
    c.appendChild(h('div', { class: 'oc-n' }, h('b', { text: (l.band || 0) + '/' + l.shtat }), h('span', { class: 'muted', text: ' band/shtat' }), badgeFor(l)));
    var names = filNames(l);
    c.appendChild(h('div', { class: 'oc-f' }, h('span', { class: 'oc-chip', text: filShort(l), title: names.length ? names.join(', ') : 'Barcha filiallar / markaziy' }), isShared(l) ? sharedMark() : null));
    if (node.nKids) {
      var closed = !!U.collapsed[l.id];
      c.appendChild(h('button', { type: 'button', class: 'oc-col', 'aria-label': closed ? 'Yoyish' : "Yig'ish", title: closed ? 'Yoyish: ' + node.nKids + ' ta quyi lavozim' : "Quyi lavozimlarni yig'ish",
        onclick: function (e) { e.stopPropagation(); U.collapsed[l.id] = !closed; paint(); } }, closed ? '+' + node.nKids : '−'));
    }
    if (editing) {
      c.appendChild(h('div', { class: 'oc-act' },
        h('button', { type: 'button', class: 'oc-ab', title: "Quyi lavozim qo'shish", 'aria-label': "Quyi lavozim qo'shish", onclick: function (e) { e.stopPropagation(); openLav(null, { kompaniya: curCo(), bolim_id: l.bolim_id, bosh_lavozim_id: l.id }); } }, '+'),
        h('button', { type: 'button', class: 'oc-ab del', title: "O'chirish", 'aria-label': "Lavozimni o'chirish", onclick: function (e) { e.stopPropagation(); delLav(l); } }, '×')));
      c.addEventListener('dragstart', function (e) {
        dragId = l.id; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', l.id); } catch (x) { }
        c.classList.add('dragging');
        HRG.$$('.org-card', c.parentNode).forEach(function (o) { if (o !== c && !canDrop(l.id, o.getAttribute('data-id'))) o.classList.add('drop-bad'); });
        var z = HRG.$('.org-zone'); if (z && bossOf(l, curCo())) z.classList.add('on');
      });
      c.addEventListener('dragend', function () { dragId = ''; HRG.$$('.org-card').forEach(function (o) { o.classList.remove('dragging', 'drop-bad', 'drop-ok'); }); var z = HRG.$('.org-zone'); if (z) z.classList.remove('on', 'over'); });
      function accept(e) { if (dragId && canDrop(dragId, l.id)) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; c.classList.add('drop-ok'); } }   // dragenter ham bekor qilinishi shart, aks holda drop kelmaydi
      c.addEventListener('dragenter', accept); c.addEventListener('dragover', accept);
      c.addEventListener('dragleave', function () { c.classList.remove('drop-ok'); });
      c.addEventListener('drop', function (e) {
        e.preventDefault(); c.classList.remove('drop-ok'); var src = byId(L(), dragId || (e.dataTransfer && e.dataTransfer.getData('text/plain')));
        dragId = ''; if (src && canDrop(src.id, l.id)) moveBoss(src, l.id);
      });
    }
    c.addEventListener('click', function () { openView(l.id); });
    c.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === c) { e.preventDefault(); openView(l.id); } });
    return c;
  }
  function linksSvg(lay) {
    var s = HRG.svg('svg', { class: 'org-links', width: lay.W, height: lay.H, viewBox: '0 0 ' + lay.W + ' ' + lay.H });
    lay.links.forEach(function (k) {
      var px = k.from.x + NW / 2, py = k.from.y + NH, cx = k.to.x + NW / 2, cy = k.to.y, my = py + GY / 2;
      s.appendChild(HRG.svg('path', { d: 'M' + px + ' ' + py + 'V' + my + 'H' + cx + 'V' + cy, fill: 'none', stroke: '#B3BDB7', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }));
    });
    return s;
  }
  function legend() {
    var wrap = h('div', { class: 'org-legend', 'aria-label': "Bo'limlar ranglari" });
    coList().forEach(function (co) {
      var bs = bolimOrder(co).map(function (x) { return x.b; }).filter(function (b) { return L().some(function (l) { return l.bolim_id === b.id; }); });
      if (!bs.length) return;
      wrap.appendChild(h('div', { class: 'org-lg' }, h('b', { text: coName(co) + ': ' }), bs.map(function (b) { return h('span', { class: 'org-lg-i' }, h('i', { style: { background: b.rang || '#4B5563' } }), b.nomi + (isShared(b) ? ' (umumiy)' : '')); })));
    });
    return wrap;
  }
  function drawSxema() {
    var scope = scopeLav(), t = totals(scope);
    var vp = null, stage = null, zl = null, V;
    if (canEdit()) {
      var tg = h('button', { type: 'button', class: 'btn sm' + (U.edit ? ' primary' : ''), 'aria-pressed': U.edit ? 'true' : 'false', onclick: function () { U.edit = !U.edit; paint(); } }, HRG.icon('pencil', 15), U.edit ? ' Tahrirlash rejimi: yoniq' : ' Tahrirlash rejimi');
      bar.appendChild(tg);
      if (U.edit) bar.appendChild(HRG.btn("Lavozim qo'shish", 'sm', function () { openLav(null); }));
    }
    bar.appendChild(HRG.btn("Hammasini yoyish", 'ghost sm', function () { U.collapsed = {}; paint(); }));
    bar.appendChild(HRG.btn("Hammasini yig'ish", 'ghost sm', function () { scope.forEach(function (l) { if (scope.some(function (x) { return bossOf(x, curCo()) === l.id; })) U.collapsed[l.id] = true; }); paint(); }));
    bar.appendChild(h('span', { class: 'grow' }));
    bar.appendChild(h('span', { class: 'muted org-sum', text: 'Shtat ' + t.shtat + ' · band ' + t.band + " · bo'sh " + t.bosh }));
    var png = HRG.btn('PNG', 'sm', function () { exportPng(png); }); png.prepend(HRG.icon('down', 15)); bar.appendChild(png);
    if (HRG.perm('pdf')) { var pdf = HRG.btn('PDF', 'sm', function () { exportChartPdf(pdf); }); pdf.prepend(HRG.icon('down', 15)); bar.appendChild(pdf); }
    if (!scope.length) { body.appendChild(h('div', { class: 'card' }, HRG.empty("Hali lavozim kiritilmagan", canEdit() ? "«Tahrirlash rejimi» yoki «Lavozimlar» bo'limida birinchi lavozimni qo'shing." : ''))); return; }
    LAY = layoutAll();
    if (U.edit && canEdit()) {
      var z = h('div', { class: 'org-zone', 'aria-label': "Hech kimga bo'ysunmaydigan qilish" }, "Shu yerga tashlang: lavozim hech kimga bo'ysunmaydi (eng yuqori daraja)");
      function zOver(e) { var s = byId(L(), dragId); if (s && bossOf(s, curCo()) && !dropBlock(s, '', curCo())) { e.preventDefault(); z.classList.add('over'); } }
      z.addEventListener('dragenter', zOver); z.addEventListener('dragover', zOver);
      z.addEventListener('dragleave', function () { z.classList.remove('over'); });
      z.addEventListener('drop', function (e) { e.preventDefault(); z.classList.remove('over'); var s = byId(L(), dragId); dragId = ''; if (s) moveBoss(s, ''); });
      body.appendChild(z);
      body.appendChild(h('p', { class: 'muted org-hint', text: "Tahrirlash rejimi: kartani boshqa kartaning ustiga sudrang — u o'sha lavozimga bo'ysunadi. «+» quyi lavozim qo'shadi, «×» o'chiradi." }));
    }
    stage = h('div', { class: 'org-stage', style: { width: LAY.W + 'px', height: LAY.H + 'px' } });
    LAY.zones.forEach(function (z) { stage.appendChild(h('div', { class: 'org-zn ' + z.key, style: { left: z.x + 'px', top: z.y + 'px', width: z.w + 'px', height: z.h + 'px' } }, z.empty ? h('div', { class: 'org-zn-e', text: "Bu yo'nalishda lavozim yo'q" }) : null)); });
    stage.appendChild(linksSvg(LAY));
    LAY.zones.forEach(function (z) {
      stage.appendChild(h('div', { class: 'org-zn-h ' + z.key, style: { left: z.x + 'px', top: z.y + 'px', width: z.w + 'px' } },
        h('b', { text: z.title }), h('span', { class: 'org-zn-t', text: 'Shtat ' + z.tot.shtat + ' · band ' + z.tot.band + " · bo'sh " + z.tot.bosh + (z.tot.ortiqcha ? ' · ortiqcha ' + z.tot.ortiqcha : '') })));
    });
    if (LAY.topLabel) stage.appendChild(h('div', { class: 'org-top-l', style: { left: LAY.topLabel.x + 'px', top: LAY.topLabel.y + 'px' }, text: LAY.topLabel.text }));
    LAY.heads.forEach(function (hd) { stage.appendChild(h('div', { class: 'org-co-h ' + hd.co, style: { left: hd.x + 'px', top: hd.y + 'px' } }, h('i'), hd.text)); });
    LAY.nodes.forEach(function (n) { stage.appendChild(cardEl(n)); });
    zl = h('span', { class: 'org-zl', 'aria-live': 'polite' });
    vp = h('div', { class: 'org-view' + (U.edit ? ' editing' : ''), tabindex: '-1' }, stage,
      h('div', { class: 'org-ctl' },
        h('button', { type: 'button', class: 'btn sm', 'aria-label': 'Kichraytirish', title: 'Kichraytirish', onclick: function () { zoom(1 / 1.2); } }, '−'), zl,
        h('button', { type: 'button', class: 'btn sm', 'aria-label': 'Kattalashtirish', title: 'Kattalashtirish', onclick: function () { zoom(1.2); } }, '+'),
        h('button', { type: 'button', class: 'btn sm', title: "Sxemani oynaga moslash", onclick: function () { fit(); } }, 'Moslash')));
    body.appendChild(vp); body.appendChild(legend());
    body.appendChild(h('p', { class: 'muted org-hint', text: "Sxemani sudrab suring (fonda), Ctrl + g'ildirak yoki «+ / −» bilan kattalashtiring. Kartani bosib «Lavozim kartasi»ni oching." }));
    V = U.view;
    function apply() { stage.style.transform = 'translate(' + V.x + 'px,' + V.y + 'px) scale(' + V.k + ')'; zl.textContent = Math.round(V.k * 100) + '%'; }
    function fit() {
      var vw = vp.clientWidth || 900, vh = vp.clientHeight || 560;
      var k = Math.max(0.3, Math.min(1, (vw - 40) / Math.max(1, LAY.W), (vh - 40) / Math.max(1, LAY.H)));
      V = U.view = { x: Math.max(20, (vw - LAY.W * k) / 2), y: 20, k: k }; apply();
    }
    function zoom(f, cx, cy) {
      var r = vp.getBoundingClientRect(), px = cx == null ? r.width / 2 : cx, py = cy == null ? r.height / 2 : cy, k = Math.max(0.25, Math.min(2, V.k * f)), real = k / V.k;
      V.x = px - (px - V.x) * real; V.y = py - (py - V.y) * real; V.k = k; apply();
    }
    if (!V) fit(); else apply();
    var pan = null;
    vp.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('.org-card,.org-ctl')) return;
      pan = { x: e.clientX, y: e.clientY, vx: V.x, vy: V.y }; vp.classList.add('pan'); try { vp.setPointerCapture(e.pointerId); } catch (x) { }
    });
    vp.addEventListener('pointermove', function (e) { if (!pan) return; V.x = pan.vx + e.clientX - pan.x; V.y = pan.vy + e.clientY - pan.y; apply(); });
    function endPan() { pan = null; vp.classList.remove('pan'); }
    vp.addEventListener('pointerup', endPan); vp.addEventListener('pointercancel', endPan);
    vp.addEventListener('wheel', function (e) {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) { var r = vp.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - r.left, e.clientY - r.top); }
      else { V.x -= e.shiftKey ? e.deltaY : e.deltaX; V.y -= e.shiftKey ? 0 : e.deltaY; apply(); }
    }, { passive: false });
  }

  /* ---------- Sxemani PNG / PDF ga chiqarish (kutubxonasiz: canvas'ga o'zimiz chizamiz) ---------- */
  function rr(ctx, x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function wrapLines(ctx, text, maxW, maxLines) {
    var words = String(text).split(/\s+/), lines = [], cur = '';
    words.forEach(function (w) {
      var t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); var s = lines[maxLines - 1]; while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1); lines[maxLines - 1] = s + '…'; }
    return lines;
  }
  function chartCanvas(lay, scale) {
    var pad = 28, cv = document.createElement('canvas'), ctx;
    cv.width = Math.ceil((lay.W + pad * 2) * scale); cv.height = Math.ceil((lay.H + pad * 2) * scale);
    ctx = cv.getContext('2d'); ctx.scale(scale, scale); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.translate(pad, pad);
    var FONT = 'Onest, Arial, Helvetica, sans-serif';
    (lay.zones || []).forEach(function (z) {
      var zc = z.key === 'front' ? ['#EEF6F1', '#B8D8C5', '#14683A'] : ['#EEF2FB', '#BCCBEB', '#1D4FB0'];
      ctx.fillStyle = zc[0]; rr(ctx, z.x, z.y, z.w, z.h, 14); ctx.fill(); ctx.strokeStyle = zc[1]; ctx.lineWidth = 1.4; rr(ctx, z.x, z.y, z.w, z.h, 14); ctx.stroke();
    });
    ctx.strokeStyle = '#B3BDB7'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
    lay.links.forEach(function (k) {
      var px = k.from.x + NW / 2, py = k.from.y + NH, cx = k.to.x + NW / 2, cy = k.to.y, my = py + GY / 2;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, my); ctx.lineTo(cx, my); ctx.lineTo(cx, cy); ctx.stroke();
    });
    (lay.zones || []).forEach(function (z) {
      var zc = z.key === 'front' ? '#14683A' : '#1D4FB0', t = z.title, sub = 'Shtat ' + z.tot.shtat + ' · band ' + z.tot.band + " · bo'sh " + z.tot.bosh;
      ctx.textBaseline = 'middle'; ctx.font = '700 15px ' + FONT; var tw = ctx.measureText(t).width + 20;
      ctx.fillStyle = '#fff'; rr(ctx, z.x + 12, z.y + 10, tw, 24, 12); ctx.fill(); ctx.fillStyle = zc; ctx.fillText(t, z.x + 22, z.y + 23);
      ctx.fillStyle = '#5B6660'; ctx.font = '600 11.5px ' + FONT; ctx.fillText(sub, z.x + 12, z.y + 46);
    });
    if (lay.topLabel) { ctx.textBaseline = 'middle'; ctx.fillStyle = '#5B6660'; ctx.font = '700 11px ' + FONT; ctx.fillText(lay.topLabel.text.toUpperCase(), lay.topLabel.x, lay.topLabel.y + 8); }
    lay.heads.forEach(function (hd) {
      ctx.fillStyle = HRG.CO[hd.co].color; ctx.beginPath(); ctx.arc(hd.x + 8, hd.y + 18, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#131815'; ctx.font = '700 19px ' + FONT; ctx.textBaseline = 'middle'; ctx.fillText(hd.text, hd.x + 24, hd.y + 18);
    });
    lay.nodes.forEach(function (n) {
      var l = n.l, x = n.x, y = n.y, col = bolimColor(l);
      ctx.save(); ctx.shadowColor = 'rgba(19,24,21,.14)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2; ctx.fillStyle = '#fff'; rr(ctx, x, y, NW, NH, 10); ctx.fill(); ctx.restore();
      ctx.strokeStyle = '#E1E6E3'; ctx.lineWidth = 1; rr(ctx, x, y, NW, NH, 10); ctx.stroke();
      ctx.save(); rr(ctx, x, y, NW, NH, 10); ctx.clip(); ctx.fillStyle = col; ctx.fillRect(x, y, NW, 5); ctx.restore();
      ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#131815'; ctx.font = '700 13.5px ' + FONT;
      var lines = wrapLines(ctx, l.nomi, NW - 22, 2); lines.forEach(function (t, i) { ctx.fillText(t, x + 11, y + 26 + i * 16); });
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + 15, y + 55, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5B6660'; ctx.font = '500 11px ' + FONT; ctx.fillText(wrapLines(ctx, bolimName(l), NW - 40, 1)[0], x + 24, y + 59);
      ctx.fillStyle = '#131815'; ctx.font = '700 12.5px ' + FONT; var bs = (l.band || 0) + '/' + l.shtat; ctx.fillText(bs, x + 11, y + 78);
      var bx = x + 11 + ctx.measureText(bs).width + 6; ctx.fillStyle = '#5B6660'; ctx.font = '500 11px ' + FONT; ctx.fillText('band/shtat', bx, y + 78);
      var bt = over(l) ? '+' + over(l) + ' ortiqcha' : (vac(l) ? vac(l) + " bo'sh" : "To'liq"), bc = over(l) ? ['#FBE0DD', '#9B1C12'] : (vac(l) ? ['#FFF0C7', '#7A5600'] : ['#DDF3E5', '#14683A']);
      ctx.font = '700 10.5px ' + FONT; var bw = ctx.measureText(bt).width + 14; ctx.fillStyle = bc[0]; rr(ctx, x + NW - bw - 9, y + 66, bw, 17, 8.5); ctx.fill(); ctx.fillStyle = bc[1]; ctx.fillText(bt, x + NW - bw - 2, y + 78);
      ctx.fillStyle = '#EEF1EF'; ctx.font = '600 10.5px ' + FONT; var ft = wrapLines(ctx, filShort(l), NW - 30, 1)[0], fw = ctx.measureText(ft).width + 14; rr(ctx, x + 11, y + 86, fw, 15, 7.5); ctx.fill(); ctx.fillStyle = '#444D48'; ctx.fillText(ft, x + 18, y + 97);
      if (isShared(l)) { ctx.font = '700 9.5px ' + FONT; var st2 = 'Umumiy', sw2 = ctx.measureText(st2).width + 10; ctx.fillStyle = '#F3EEFB'; rr(ctx, x + NW - sw2 - 9, y + 8, sw2, 14, 7); ctx.fill(); ctx.fillStyle = '#5B2F8F'; ctx.fillText(st2, x + NW - sw2 - 4, y + 18); }
      if (n.nKids && U.collapsed[l.id]) { ctx.fillStyle = '#5B6660'; ctx.font = '700 10.5px ' + FONT; ctx.fillText('+' + n.nKids, x + NW - 30, y + 97); }
    });
    return cv;
  }
  function withFonts(fn) { if (document.fonts && document.fonts.ready) return document.fonts.ready.then(fn, fn); return Promise.resolve(fn()); }
  function exportPng(btn) {
    if (!LAY || !LAY.nodes.length) { HRG.toast("Sxema bo'sh.", 'warn'); return; }
    btn.disabled = true;
    withFonts(function () {
      var cv = chartCanvas(LAY, 2);
      cv.toBlob(function (blob) {
        btn.disabled = false;
        if (!blob) { HRG.toast("PNG yaratib bo'lmadi.", 'err'); return; }
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'tashkiliy-tuzilma-' + curCo() + '-' + HRG.today() + '.png'; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 600); HRG.toast('PNG yuklab olindi');
      }, 'image/png');
    });
  }
  function exportChartPdf(btn) {
    if (!LAY || !LAY.nodes.length) { HRG.toast("Sxema bo'sh.", 'warn'); return; }
    withFonts(function () {
      var url = chartCanvas(LAY, 2).toDataURL('image/png');
      var content = h('div', { class: 'org-pdf' }, h('img', { src: url, alt: 'Tashkiliy tuzilma sxemasi' }));
      HRG.exportPdf('Tashkiliy tuzilma', 'tashkiliy-tuzilma', 'Kompaniya: ' + coName(curCo()), content, btn, { fullTitle: 'Tashkiliy tuzilma sxemasi — ' + HRG.CO[curCo()].full, flow: true, landscape: true });
    });
  }

  /* ---------- Bo'limlar ---------- */
  function drawBolimlar() {
    if (canEdit()) bar.appendChild(HRG.btn("Bo'lim qo'shish", 'primary', function () { openBol(null); }));
    var tb = h('tbody'), n = 0, co = curCo(), allOrder = bolimOrder(co);
    YO.forEach(function (yo) {
      var order = allOrder.filter(function (x) { return bolYon(x.b) === yo[0]; }); if (!order.length) return;
      tb.appendChild(h('tr', { class: 'org-grp org-yo ' + yo[0] }, h('td', { colspan: 7 }, h('b', { text: yo[1] }), h('span', { class: 'muted', text: '  ·  ' + order.length + " ta bo'lim" }))));
      var sum = { n: 0, shtat: 0, band: 0, bosh: 0 };
      order.forEach(function (x) {
        var b = x.b, ls = L().filter(function (l) { return l.bolim_id === b.id && covers(l, co); }), t = totals(ls), head = byId(L(), b.rahbar_lavozim_id); n++;
        sum.n += t.n; sum.shtat += t.shtat; sum.band += t.band; sum.bosh += t.bosh;
        var tr = h('tr', { class: canEdit() ? 'clickable' : '', 'data-id': b.id, tabindex: canEdit() ? '0' : null });
        if (canEdit()) { tr.addEventListener('click', function () { openBol(b); }); tr.addEventListener('keydown', function (e) { if (e.key === 'Enter') openBol(b); }); }
        tr.appendChild(h('td', null, h('div', { class: 'org-bn', style: { 'padding-left': x.depth * 22 + 'px' } }, h('i', { style: { background: b.rang || '#4B5563' } }), h('b', { text: b.nomi }), isShared(b) ? sharedBadge() : null, b.izoh ? h('div', { class: 'muted org-bi', text: b.izoh }) : null)));
        tr.appendChild(h('td', { text: head ? head.nomi : '—' }));
        tr.appendChild(h('td', { class: 'n', text: String(t.n) })); tr.appendChild(h('td', { class: 'n', text: String(t.shtat) })); tr.appendChild(h('td', { class: 'n', text: String(t.band) }));
        tr.appendChild(h('td', { class: 'n' }, t.bosh ? HRG.badge(String(t.bosh), 'warn') : '0', t.ortiqcha ? [' ', HRG.badge('+' + t.ortiqcha, 'bad')] : null));
        tr.appendChild(h('td', { class: 'n' }, canEdit() ? h('button', { type: 'button', class: 'btn ghost sm', 'aria-label': 'Tahrirlash: ' + b.nomi, onclick: function (e) { e.stopPropagation(); openBol(b); } }, 'Tahrirlash') : null));
        tb.appendChild(tr);
      });
      tb.appendChild(h('tr', { class: 'org-tot' }, h('td', { text: 'Jami: ' + yo[1] }), h('td'), h('td', { class: 'n', text: String(sum.n) }), h('td', { class: 'n', text: String(sum.shtat) }), h('td', { class: 'n', text: String(sum.band) }), h('td', { class: 'n', text: String(sum.bosh) }), h('td')));
    });
    if (!n) { body.appendChild(h('div', { class: 'card' }, HRG.empty("Bo'lim yo'q", canEdit() ? "«Bo'lim qo'shish» tugmasi bilan boshlang." : ''))); return; }
    body.appendChild(h('div', { class: 'card flush' }, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl org-tbl' },
      h('thead', null, h('tr', null, ["Bo'lim", 'Rahbar lavozimi', 'Lavozimlar', 'Shtat', 'Band', "Bo'sh", ''].map(function (t, i) { return h('th', { text: t, class: i > 1 ? 'n' : '' }); }))), tb))));
  }

  /* ---------- Lavozimlar ---------- */
  function drawLavozimlar() {
    if (canEdit()) bar.appendChild(HRG.btn("Lavozim qo'shish", 'primary', function () { openLav(null); }));
    var fbar = h('div', { class: 'filters org-filters' });
    var q = h('input', { type: 'search', placeholder: "Qidirish: lavozim, bo'lim…", value: U.F.q, 'aria-label': 'Qidirish', oninput: HRG.debounce(function (e) { U.F.q = e.target.value; list(); }, 150) });
    var bols = [{ value: '', label: "Barcha bo'limlar" }], fils = [{ value: '', label: 'Barcha filiallar' }];
    bolimOrder(curCo()).forEach(function (x) { bols.push({ value: x.b.id, label: x.b.nomi }); });
    F().filter(function (f) { return HRG.filial.has(f, curCo()); }).sort(byT).forEach(function (f) { fils.push({ value: f.id, label: f.nomi + (f.faol ? '' : ' (nofaol)') }); });
    var sy = HRG.select([{ value: '', label: "Barcha yo'nalishlar" }].concat(YO.map(function (y) { return { value: y[0], label: y[1] }; })), U.F.yo, { 'aria-label': "Yo'nalish bo'yicha", onchange: function (e) { U.F.yo = e.target.value; list(); } });
    var sb = HRG.select(bols, U.F.bolim, { 'aria-label': "Bo'lim bo'yicha", onchange: function (e) { U.F.bolim = e.target.value; list(); } });
    var sf = HRG.select(fils, U.F.filial, { 'aria-label': "Filial bo'yicha", onchange: function (e) { U.F.filial = e.target.value; list(); } });
    var cb = h('input', { type: 'checkbox', checked: U.F.bosh ? true : null, onchange: function (e) { U.F.bosh = e.target.checked; list(); } });
    var cnt = h('span', { class: 'muted' });
    fbar.appendChild(q); fbar.appendChild(sy); fbar.appendChild(sb); fbar.appendChild(sf); fbar.appendChild(h('label', { class: 'check' }, cb, " Faqat bo'sh o'rinlar")); fbar.appendChild(cnt);
    var box = h('div', { class: 'card flush' });
    body.appendChild(fbar); body.appendChild(box);
    function rows() {
      var s = HRG.norm(U.F.q).trim();
      return scopeLav().filter(function (l) {
        if (U.F.yo && yonOf(l) !== U.F.yo) return false;
        if (U.F.bolim && l.bolim_id !== U.F.bolim) return false;
        if (U.F.filial && (l.filial_ids || []).indexOf(U.F.filial) < 0) return false;
        if (U.F.bosh && !vac(l)) return false;
        return !s || HRG.norm([l.nomi, bolimName(l), YO_NAME[yonOf(l)], bossText(l), filText(l)].join(' ')).indexOf(s) >= 0;
      }).sort(function (a, b) { return a.kompaniya === b.kompaniya ? (byT(byId(B(), a.bolim_id) || {}, byId(B(), b.bolim_id) || {}) || byT(a, b)) : (a.kompaniya < b.kompaniya ? 1 : -1); });
    }
    function list() {
      var rs = rows(); HRG.clear(box); cnt.textContent = rs.length + ' ta lavozim';
      if (!rs.length) { box.appendChild(HRG.empty('Lavozim topilmadi', "Filtr yoki qidiruvni o'zgartirib ko'ring.")); return; }
      var heads = ['Lavozim', "Bo'lim", "Yo'nalish", "Kimga bo'ysunadi", 'Filiallar', 'Shtat', 'Band', "Bo'sh", "Yo'riqnoma"].concat(canSal() ? ['Grade'] : []), tb = h('tbody');
      rs.forEach(function (l) {
        var tr = h('tr', { class: 'clickable' + (l.faol ? '' : ' inactive'), tabindex: '0', 'aria-label': l.nomi });
        tr.addEventListener('click', function () { openView(l.id); }); tr.addEventListener('keydown', function (e) { if (e.key === 'Enter') openView(l.id); });
        tr.appendChild(h('td', null, h('b', { text: l.nomi }), isShared(l) ? [' ', sharedBadge()] : null, l.faol ? null : [' ', HRG.badge('nofaol', '')]));
        tr.appendChild(h('td', null, h('span', { class: 'org-dot', style: { background: bolimColor(l) } }), bolimName(l)));
        tr.appendChild(h('td', null, HRG.badge(YO_NAME[yonOf(l)], yonOf(l) === 'front' ? 'ok' : (yonOf(l) === 'back' ? 'info' : ''))));
        tr.appendChild(h('td', { text: bossText(l) })); tr.appendChild(h('td', { class: 'org-fc', text: filText(l), title: filText(l) }));
        tr.appendChild(h('td', { class: 'n', text: String(l.shtat) })); tr.appendChild(h('td', { class: 'n', text: String(l.band || 0) }));
        tr.appendChild(h('td', { class: 'n' }, vac(l) ? HRG.badge(String(vac(l)), 'warn') : '0', over(l) ? [' ', HRG.badge('+' + over(l), 'bad')] : null));
        tr.appendChild(h('td', null, yorBadge(l.id)));
        if (canSal()) tr.appendChild(h('td', { text: l.grade || '—' }));
        tb.appendChild(tr);
      });
      box.appendChild(h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl org-tbl' }, h('thead', null, h('tr', null, heads.map(function (t, i) { return h('th', { text: t, class: i >= 5 && i <= 7 ? 'n' : '' }); }))), tb)));
    }
    list();
  }

  /* ---------- Yo'riqnomalar ---------- */
  function parseMatn(y) { var m = {}; try { m = JSON.parse(y.matn || '{}') || {}; } catch (e) { m = { umumiy: y.matn || '' }; } return m; }
  function raster(src, w, hh) {
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () { try { var c = document.createElement('canvas'); c.width = w * 3; c.height = hh * 3; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/png')); } catch (e) { res(src); } };
      im.onerror = function () { res(src); }; im.src = src;
    });
  }
  function logoFor(co) {   // umumiy lavozim uchun chaqiruvchi hozirgi kompaniyani beradi (dco)
    return co === 'savod' ? ['logos/savod.svg', 57, 30] : ['logos/avtoakbar.svg', 98, 32]; }
  function docCo(l) { return isShared(l) ? curCo() : (cosOf(l)[0] || curCo()); }   // umumiy lavozim: hozirgi kompaniya logosi va nomi
  // Rasmiy A4 hujjat (ko'rish va PDF uchun bir xil tugun)
  function docNode(l, y, logo) {
    var m = parseMatn(y), dc = docCo(l), co = HRG.CO[dc] || { full: '' }, draft = y.holat !== 'tasdiqlangan', lg = logoFor(dc);
    var root = h('div', { class: 'yr-doc' });
    root.appendChild(h('div', { class: 'yr-head' }, h('div', { class: 'yr-logo' }, h('img', { src: logo || lg[0], alt: co.full, width: lg[1], height: lg[2] })), h('div', { class: 'yr-co', text: co.full })));
    if (draft) root.appendChild(h('div', { class: 'yr-draft', text: y.holat === 'arxiv' ? 'ARXIV — bu versiya eskirgan' : 'QORALAMA — tasdiqlanmagan' }));
    root.appendChild(h('h1', { class: 'yr-title', text: "LAVOZIM YO'RIQNOMASI" }));
    root.appendChild(h('p', { class: 'yr-no', text: '№ ' + y.id + ' · versiya ' + y.versiya }));
    root.appendChild(h('table', { class: 'yr-meta' }, h('tbody', null, [['Lavozim', l.nomi], ["Bo'lim", bolimName(l)], ["Kimga bo'ysunadi", isShared(l) ? bossText(Object.assign({}, l, { kompaniyalar: [docCo(l)] })) : bossText(l)], ['Filial', filText(l)]].map(function (r) { return h('tr', null, h('th', { text: r[0] }), h('td', { text: r[1] })); }))));
    if (y.turi === 'fayl') root.appendChild(h('div', { class: 'yr-sec' }, h('p', { text: "Yo'riqnoma matni alohida faylda: " + (y.havola || '—') })));
    else YOR_SEC.forEach(function (s, i) {
      var t = String(m[s[0]] || '').trim(); if (!t) return;
      root.appendChild(h('section', { class: 'yr-sec' }, h('h2', { text: (i + 1) + '. ' + s[1] }), t.split(/\n+/).map(function (p) { return h('p', { text: p }); })));
    });
    var by = y.tasdiqlagan ? HRG.userName(y.tasdiqlagan) : '';
    root.appendChild(h('div', { class: 'yr-sign' },
      h('div', { class: 'yr-appr' }, h('b', { text: 'TASDIQLAYMAN:' }), h('div', { class: 'yr-line' }, h('span', { text: 'Rahbar' }), h('i'), h('span', { text: '(imzo)' }), h('i'), h('span', { text: '(F.I.Sh.)' })),
        h('div', { class: 'yr-date', text: y.tasdiq_sana ? 'Sana: ' + HRG.fmtDate(y.tasdiq_sana) + (by ? ' · platformada tasdiqladi: ' + by : '') : 'Sana: «___» ____________ 20___ yil' })),
      h('div', { class: 'yr-read' }, h('b', { text: 'TANISHDIM:' }), [1, 2, 3].map(function () {
        return h('div', { class: 'yr-line' }, h('span', { text: 'F.I.Sh.' }), h('i'), h('span', { text: 'Imzo' }), h('i', { class: 's' }), h('span', { text: 'Sana' }), h('i', { class: 's' }));
      }))));
    return root;
  }
  function previewDoc(l, y) {
    var lg = logoFor(docCo(l)), holder = h('div', { class: 'yr-preview' }, docNode(l, y));
    var pdfBtn = null;
    var m = HRG.modal({ title: "Yo'riqnoma: " + l.nomi + ' (v' + y.versiya + ')', body: holder, actions: [
      { label: 'Yopish', kind: 'ghost', onClick: function (c) { c(); } },
      { label: 'PDF yuklab olish', kind: 'primary', onClick: function (c, b) {
        pdfBtn = b;
        raster(lg[0], lg[1], lg[2]).then(function (logo) {
          var node = docNode(l, y, logo);
          HRG.exportPdf("Yo'riqnoma", 'yoriqnoma-' + (l.nomi || '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() + '-v' + y.versiya, '', node, pdfBtn, { plain: true, flow: true, avoid: ['.yr-sec', '.yr-sign', '.yr-meta'] });
        });
      } }] });
    m.el.classList.add('yr-wide');
    return m;
  }
  function drawYoriqnoma() {
    var q = h('input', { type: 'search', placeholder: "Qidirish: lavozim, bo'lim…", value: U.yq, 'aria-label': 'Qidirish', oninput: HRG.debounce(function (e) { U.yq = e.target.value; list(); }, 150) });
    var cnt = h('span', { class: 'muted' }), box = h('div', { class: 'card flush' });
    body.appendChild(h('div', { class: 'filters org-filters' }, q, cnt)); body.appendChild(box);
    function list() {
      var s = HRG.norm(U.yq).trim(), rs = scopeLav().filter(function (l) { return !s || HRG.norm(l.nomi + ' ' + bolimName(l)).indexOf(s) >= 0; });
      HRG.clear(box); cnt.textContent = rs.length + ' ta lavozim';
      if (!rs.length) { box.appendChild(HRG.empty('Lavozim topilmadi', '')); return; }
      var tb = h('tbody');
      rs.sort(function (a, b) { return a.kompaniya === b.kompaniya ? byT(a, b) : (a.kompaniya < b.kompaniya ? 1 : -1); }).forEach(function (l) {
        var st = yorState(l.id), shown = st.approved || st.latest;
        var tr = h('tr', { class: 'clickable', tabindex: '0', 'aria-label': l.nomi });
        tr.addEventListener('click', function () { openYor(l.id); }); tr.addEventListener('keydown', function (e) { if (e.key === 'Enter') openYor(l.id); });
        tr.appendChild(h('td', null, h('b', { text: l.nomi }), isShared(l) ? [' ', sharedBadge()] : null));
        tr.appendChild(h('td', null, h('span', { class: 'org-dot', style: { background: bolimColor(l) } }), bolimName(l)));
        tr.appendChild(h('td', { text: shown ? 'v' + shown.versiya + ' · ' + (shown.turi === 'fayl' ? 'fayl' : 'matn') : '—' }));
        tr.appendChild(h('td', null, yorBadge(l.id)));
        tr.appendChild(h('td', { text: st.approved ? HRG.fmtDate(st.approved.tasdiq_sana) + (st.approved.tasdiqlagan ? ' · ' + HRG.userName(st.approved.tasdiqlagan) : '') : '—' }));
        tr.appendChild(h('td', { class: 'n' }, h('button', { type: 'button', class: 'btn ghost sm', onclick: function (e) { e.stopPropagation(); openYor(l.id); } }, st.all.length ? 'Ochish' : (canDoc() ? 'Yaratish' : 'Ochish'))));
        tb.appendChild(tr);
      });
      box.appendChild(h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl org-tbl' }, h('thead', null, h('tr', null, ['Lavozim', "Bo'lim", 'Oxirgi versiya', 'Holat', 'Tasdiqlangan', ''].map(function (t) { return h('th', { text: t }); }))), tb)));
    }
    list();
  }
  // Yo'riqnoma paneli: versiyalar tarixi + tahrirlash (qoralama) yoki ko'rish. Server javobi kutiladi (versiya va tasdiq serverda belgilanadi).
  function openYor(lavId, selId) {
    var l = byId(L(), lavId); if (!l) return;
    var dr = HRG.drawer({ title: "Yo'riqnoma: " + l.nomi, subtitle: (isShared(l) ? cosOf(l).map(coName).join(' + ') + ' (umumiy)' : coName(l.kompaniya)) + ' · ' + bolimName(l) });
    var panel = HRG.$('.drawer'); if (panel) panel.classList.add('wide');
    var sel = selId || (function () { var s = yorState(lavId); return (s.draft || s.approved || s.latest || {}).id || ''; })();
    function mut(action, payload, done) {
      var btns = HRG.$$('button', dr.foot).concat(HRG.$$('.yr-ed button', dr.body)); btns.forEach(function (b) { b.disabled = true; });
      return HRG.mutate(action, payload).then(function (r) { done(r); }, function (e) { btns.forEach(function (b) { b.disabled = false; }); HRG.toast(e.message, 'err'); });
    }
    function draw() {
      HRG.clear(dr.body); HRG.clear(dr.foot);
      var all = yorsOf(lavId), cur = byId(all, sel) || all[0] || null; if (cur) sel = cur.id;
      if (all.length) {
        var tb = h('tbody');
        all.forEach(function (y) {
          var tr = h('tr', { class: 'clickable' + (cur && y.id === cur.id ? ' cur' : ''), tabindex: '0', onclick: function () { sel = y.id; draw(); }, onkeydown: function (e) { if (e.key === 'Enter') { sel = y.id; draw(); } } },
            h('td', null, h('b', { text: 'v' + y.versiya })), h('td', null, HRG.badge({ tasdiqlangan: 'Tasdiqlangan', qoralama: 'Qoralama', arxiv: 'Arxiv' }[y.holat] || y.holat, { tasdiqlangan: 'ok', qoralama: 'warn', arxiv: '' }[y.holat])),
            h('td', { text: y.turi === 'fayl' ? 'Fayl' : 'Matn' }), h('td', { text: y.tasdiq_sana ? HRG.fmtDate(y.tasdiq_sana) : HRG.fmtDate((y.yaratilgan || '').slice(0, 10)) }), h('td', { text: HRG.userName(y.tasdiqlagan || y.yaratgan) }));
          tb.appendChild(tr);
        });
        dr.body.appendChild(h('h4', { class: 'sec-sm', text: 'Versiyalar tarixi' }));
        dr.body.appendChild(h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl mini-tbl org-vers' }, h('thead', null, h('tr', null, ['Versiya', 'Holat', 'Turi', 'Sana', 'Kim'].map(function (t) { return h('th', { text: t }); }))), tb)));
      } else dr.body.appendChild(HRG.empty("Bu lavozim uchun yo'riqnoma hali yo'q", canDoc() ? "«Yo'riqnoma yaratish» tugmasi bilan boshlang." : ''));
      var st = yorState(lavId);
      if (canDoc() && !st.draft) {
        var fromY = st.approved || st.latest;
        dr.foot.appendChild(HRG.btn(all.length ? 'Yangi versiya' : "Yo'riqnoma yaratish", 'primary', function () {
          var pl = { lavozim_id: lavId, turi: fromY ? fromY.turi : 'matn', havola: fromY ? fromY.havola : '', matn: fromY ? parseMatn(fromY) : {} };
          mut('orgSaveYoriqnoma', { item: pl }, function (r) { HRG.data.upsert('orgYor', r); sel = r.id; paint(); draw(); HRG.toast('Qoralama yaratildi'); });
        }));
      }
      if (!cur) return;
      dr.body.appendChild(h('h4', { class: 'sec-sm', text: 'Versiya ' + cur.versiya + (cur.holat === 'qoralama' ? ' — tahrirlash' : ' — ko\'rish') }));
      var editable = cur.holat === 'qoralama' && canDoc(), m = parseMatn(cur);
      var turi = HRG.select([{ value: 'matn', label: 'Matn (platformada yoziladi, PDF qilinadi)' }, { value: 'fayl', label: 'Fayl (havola)' }], cur.turi, { disabled: !editable });
      var url = h('input', { type: 'url', maxlength: 500, value: cur.havola || '', placeholder: 'https://… (Google Drive, hujjat havolasi)', disabled: !editable ? true : null });
      var tas = {}, secs = h('div', { class: 'yr-secs' });
      YOR_SEC.forEach(function (s) {
        var ta = h('textarea', { rows: s[0] === 'umumiy' ? 3 : 4, maxlength: 5000, disabled: !editable ? true : null }); ta.value = m[s[0]] || ''; tas[s[0]] = ta; secs.appendChild(HRG.field(s[1], ta, { wide: true }));
      });
      function swap() { var f = turi.value === 'fayl'; secs.hidden = f; urlF.hidden = !f; }
      var urlF = HRG.field('Fayl havolasi', url, { wide: true, hint: "http:// yoki https:// bilan boshlanadigan havola." });
      turi.addEventListener('change', swap);
      var err = h('div', { class: 'form-err', role: 'alert' });
      var ed = h('div', { class: 'yr-ed form-grid' }, HRG.field('Turi', turi, { wide: true }), urlF, secs, err);
      if (editable && cur.turi === 'matn') ed.appendChild(h('div', { class: 'wide-c' }, HRG.btn("Lavozim kartasidagi vazifalarni kiritish", 'ghost sm', function () { if (l.vazifalar && !tas.vazifalar.value.trim()) tas.vazifalar.value = l.vazifalar; else if (l.vazifalar) tas.vazifalar.value = tas.vazifalar.value.trim() + '\n' + l.vazifalar; })));
      dr.body.appendChild(ed); swap();
      function collect() { var mm = {}; YOR_SEC.forEach(function (s) { mm[s[0]] = tas[s[0]].value; }); return { id: cur.id, turi: turi.value, havola: url.value.trim(), matn: mm }; }
      function checkUrl(c) { if (c.turi === 'fayl' && c.havola && !HRG.safeUrl(c.havola)) { err.textContent = 'Havola http:// yoki https:// bilan boshlanishi kerak.'; url.focus(); return false; } return true; }
      if (editable) {
        dr.foot.appendChild(HRG.btn('Saqlash', '', function () {
          err.textContent = ''; var c = collect(); if (!checkUrl(c)) return;
          mut('orgSaveYoriqnoma', { item: c }, function (r) { HRG.data.upsert('orgYor', r); paint(); draw(); HRG.toast('Qoralama saqlandi'); });
        }));
        dr.foot.appendChild(HRG.btn('Tasdiqlash', 'primary', function () {
          err.textContent = ''; var c = collect(); if (!checkUrl(c)) return;
          HRG.confirm("Yo'riqnomani tasdiqlash", 'v' + cur.versiya + " tasdiqlanadi" + (st.approved ? ', oldingi tasdiqlangan versiya arxivga o\'tadi' : '') + '. Tasdiqlangandan keyin tahrirlab bo\'lmaydi (yangi versiya yaratiladi).', 'Tasdiqlash').then(function (ok) {
            if (!ok) return;
            mut('orgSaveYoriqnoma', { item: c }, function (r) {
              HRG.data.upsert('orgYor', r);
              mut('orgApproveYoriqnoma', { id: cur.id }, function (list) { list.forEach(function (y) { HRG.data.upsert('orgYor', y); }); paint(); draw(); HRG.toast("Yo'riqnoma tasdiqlandi"); });
            });
          });
        }));
        dr.foot.appendChild(HRG.btn("O'chirish", 'danger ghost', function () {
          HRG.confirm("Qoralamani o'chirish", 'v' + cur.versiya + " qoralamasi o'chiriladi.", "O'chirish", true).then(function (ok) {
            if (!ok) return;
            mut('orgDeleteYoriqnoma', { id: cur.id }, function () { HRG.data.remove('orgYor', cur.id); sel = ''; paint(); draw(); HRG.toast("O'chirildi"); });
          });
        }));
      }
      if (cur.turi === 'matn') dr.foot.appendChild(HRG.btn("A4 ko'rinish / PDF", '', function () { previewDoc(l, editable ? Object.assign({}, cur, { matn: JSON.stringify(collect().matn) }) : cur); }));
      else if (HRG.safeUrl(cur.havola)) dr.foot.appendChild(h('a', { class: 'btn', href: cur.havola, target: '_blank', rel: 'noopener noreferrer', text: 'Faylni ochish ↗' }));
    }
    draw();
  }

  /* ---------- Shtat jadvali ---------- */
  // Lavozim bo'yicha filiallarga qo'yilgan limitlar yig'indisi (hozirgi kompaniya); limit qo'yilmagan bo'lsa null
  function filLimSum(lid) { var n = null; HRG.data.list('orgFilShtat').forEach(function (r) { if (r.kompaniya === curCo() && r.lavozim_id === lid && r.limit != null) n = (n || 0) + r.limit; }); return n; }
  function shtatTable(forPdf) {
    var tb = h('tbody'), grand = { n: 0, shtat: 0, band: 0, bosh: 0, ortiqcha: 0 }, csv = [['Kompaniya', "Yo'nalish", "Bo'lim", 'Lavozim', 'Filiallar', 'Shtat', 'Band', "Bo'sh", 'Ortiqcha']], co = curCo();
    var order = bolimOrder(co);
    tb.appendChild(h('tr', { class: 'org-cg' }, h('td', { colspan: 5 }, HRG.coDot(co), ' ', h('b', { text: HRG.CO[co].full }))));
    YO.forEach(function (yo) {
      var ys = { n: 0, shtat: 0, band: 0, bosh: 0, ortiqcha: 0 }, any = false;
      order.filter(function (x) { return bolYon(x.b) === yo[0]; }).forEach(function (x) {
        var ls = L().filter(function (l) { return l.bolim_id === x.b.id && l.faol && covers(l, co); }).sort(byT); if (!ls.length) return;
        if (!any) { any = true; tb.appendChild(h('tr', { class: 'org-yg ' + yo[0] }, h('td', { colspan: 5 }, h('b', { text: yo[1] })))); }
        tb.appendChild(h('tr', { class: 'org-bg' }, h('td', { colspan: 5 }, h('span', { class: 'org-dot', style: { background: x.b.rang || '#4B5563' } }), h('b', { text: new Array(x.depth + 1).join('— ') + x.b.nomi }))));
        ls.forEach(function (l) {
          var fsum = filLimSum(l.id);
          tb.appendChild(h('tr', null, h('td', { class: 'org-ind' }, l.nomi, isShared(l) ? [' ', sharedBadge()] : null), h('td', { text: filText(l) }),
            h('td', { class: 'n' }, String(l.shtat), fsum != null && !forPdf ? h('div', { class: 'muted org-lim-n', title: "Filiallar bo'yicha qo'yilgan limitlar yig'indisi (Filiallar bo'yicha ko'rinish). Shtat bilan moslikni tekshirish uchun." }, 'filiallar limiti: Σ ' + fsum) : null), h('td', { class: 'n', text: String(l.band || 0) }),
            h('td', { class: 'n' }, vac(l) ? HRG.badge(String(vac(l)), 'warn') : '0', over(l) ? [' ', HRG.badge('+' + over(l) + ' ortiqcha', 'bad')] : null)));
          csv.push([coName(co), yo[1], x.b.nomi, l.nomi + (isShared(l) ? ' (umumiy)' : ''), filText(l), l.shtat, l.band || 0, vac(l), over(l)]);
        });
        var t = totals(ls);
        tb.appendChild(h('tr', { class: 'org-st' }, h('td', { text: 'Jami: ' + x.b.nomi }), h('td'), h('td', { class: 'n', text: String(t.shtat) }), h('td', { class: 'n', text: String(t.band) }), h('td', { class: 'n', text: String(t.bosh) })));
        csv.push([coName(co), yo[1], x.b.nomi, "JAMI (bo'lim)", '', t.shtat, t.band, t.bosh, t.ortiqcha]);
        ['n', 'shtat', 'band', 'bosh', 'ortiqcha'].forEach(function (k) { ys[k] += t[k]; grand[k] += t[k]; });
      });
      if (any) {
        tb.appendChild(h('tr', { class: 'org-yt ' + yo[0] }, h('td', { text: 'JAMI: ' + yo[1] }), h('td'), h('td', { class: 'n', text: String(ys.shtat) }), h('td', { class: 'n', text: String(ys.band) }), h('td', { class: 'n', text: String(ys.bosh) })));
        csv.push([coName(co), yo[1], '', "JAMI (yo'nalish)", '', ys.shtat, ys.band, ys.bosh, ys.ortiqcha]);
      }
    });
    tb.appendChild(h('tr', { class: 'org-ct' }, h('td', { text: 'JAMI: ' + HRG.CO[co].full }), h('td'), h('td', { class: 'n', text: String(grand.shtat) }), h('td', { class: 'n', text: String(grand.band) }), h('td', { class: 'n', text: String(grand.bosh) })));
    csv.push([coName(co), '', '', 'JAMI (kompaniya)', '', grand.shtat, grand.band, grand.bosh, grand.ortiqcha]);
    var table = h('table', { class: 'tbl org-tbl org-shtat' }, h('thead', null, h('tr', null, ['Lavozim', 'Filiallar', 'Shtat', 'Band', "Bo'sh"].map(function (t, i) { return h('th', { text: t, class: i > 1 ? 'n' : '' }); }))), tb);
    return { table: table, csv: csv, grand: grand };
  }
  function kpiRow() {
    var t = totals(scopeLav()), nb = B().filter(function (b) { return coList().some(function (c) { return covers(b, c); }); }).length, kp = h('div', { class: 'kpis' });
    kp.appendChild(C.kpi('Jami shtat', String(t.shtat), t.n + ' ta faol lavozim'));
    kp.appendChild(C.kpi('Band', String(t.band), t.shtat ? HRG.pct(Math.min(t.band, t.shtat), t.shtat) + '% to\'lgan' : ''));
    kp.appendChild(C.kpi("Bo'sh o'rinlar", String(t.bosh), t.bosh ? 'vakansiya ochish mumkin' : "bo'sh o'rin yo'q", { tone: t.bosh ? 'warn' : 'good' }));
    if (t.ortiqcha) kp.appendChild(C.kpi('Ortiqcha', String(t.ortiqcha), 'band shtatdan ko\'p', { tone: 'bad' }));
    kp.appendChild(C.kpi("Bo'limlar", String(nb), coList().map(coName).join(' · ')));
    return kp;
  }
  function drawShtat() {
    var seg = h('div', { class: 'cm-tabs org-seg', role: 'tablist', 'aria-label': "Shtat jadvali ko'rinishi" });
    [['lav', "Lavozimlar bo'yicha"], ['fil', "Filiallar bo'yicha"]].forEach(function (t) {
      seg.appendChild(h('button', { type: 'button', role: 'tab', class: U.sv === t[0] ? 'on' : '', 'aria-selected': U.sv === t[0] ? 'true' : 'false', onclick: function () { if (U.sv !== t[0]) { U.sv = t[0]; paint(); } } }, t[1]));
    });
    if (U.sv === 'fil') { drawShtatFil(seg); return; }
    body.appendChild(seg);
    var csvBtn = HRG.btn('CSV', '', function () { HRG.download('shtat-jadvali-' + curCo() + '-' + HRG.today() + '.csv', '﻿' + HRG.toCsv(shtatTable(false).csv), 'text/csv;charset=utf-8'); }); csvBtn.prepend(HRG.icon('down', 16)); bar.appendChild(csvBtn);
    if (HRG.perm('pdf')) {
      var pdf = HRG.btn('PDF yuklab olish', '', function () {
        var content = h('div', { class: 'org-pdf-shtat' }, kpiRow(), shtatTable(true).table);
        HRG.exportPdf('Shtat jadvali', 'shtat-jadvali', 'Kompaniya: ' + coName(curCo()), content, pdf, { fullTitle: 'Shtat jadvali — ' + HRG.CO[curCo()].full, flow: true, avoid: ['tr', '.kpi'] });
      }); pdf.prepend(HRG.icon('down', 16)); bar.appendChild(pdf);
    }
    body.appendChild(kpiRow());
    if (!scopeLav().length) { body.appendChild(h('div', { class: 'card' }, HRG.empty('Shtat jadvali bo\'sh', 'Avval lavozimlarni kiriting.'))); return; }
    body.appendChild(h('h2', { class: 'sec-t', text: "Bo'limlar bo'yicha shtat" }));
    body.appendChild(h('div', { class: 'card flush' }, h('div', { class: 'tbl-wrap' }, shtatTable(false).table)));
    var nom = HRG.data.list('orgNom').filter(function (x) { return okCo(x.kompaniya); });
    if (nom.length) {
      body.appendChild(h('div', { class: 'notice warn org-nom' }, h('b', { text: "Xodimlar bazasida bor, lekin tuzilmada topilmagan lavozimlar: " }),
        nom.map(function (x) { return coName(x.kompaniya) + ' — ' + x.lavozim + ' (' + x.soni + ')'; }).join('; '),
        h('div', { class: 'muted', text: "Ularni hisobga olish uchun lavozim nomini tuzilmadagi nom bilan bir xil qiling yoki yangi lavozim qo'shing." })));
    }
  }

  /* ---------- Shtat jadvali: Filiallar bo'yicha (fakt vs limit) ---------- */
  // Fakt — Xodimlar jadvalidan serverda hisoblanadi (orgFilFakt: kompaniya + filial bo'yicha, lavozim nomi/muqobil nomi moslashganda). Limit — HR qo'lda qo'yadi (orgFilShtat).
  // Filial limiti = filialning umumiy limiti (lavozim_id bo'sh) bo'lsa o'sha; aks holda lavozim limitlari yig'indisi (Σ); aks holda yo'q.
  function limRows() { return HRG.data.list('orgFilShtat').filter(function (r) { return r.kompaniya === curCo(); }); }
  function limOf(fid, lid) { var r = limRows().filter(function (x) { return x.filial_id === fid && (x.lavozim_id || '') === (lid || ''); })[0]; return r && r.limit != null ? r.limit : null; }
  function faktOf(fid) { return HRG.data.list('orgFilFakt').filter(function (x) { return x.kompaniya === curCo() && x.filial_id === fid; })[0] || { fakt: 0, other: 0, lav: {} }; }
  function filStat(f) {
    var fr = faktOf(f.id), gen = limOf(f.id, ''), sum = 0, nl = 0;
    limRows().forEach(function (r) { if (r.filial_id === f.id && r.lavozim_id && r.limit != null) { sum += r.limit; nl++; } });
    var limit = gen != null ? gen : (nl ? sum : null), fakt = fr.fakt || 0;
    return { f: f, fakt: fakt, other: fr.other || 0, lav: fr.lav || {}, gen: gen, sigma: gen == null && nl > 0, limit: limit, diff: limit == null ? null : fakt - limit };
  }
  function diffText(d) { return d == null ? '—' : (d > 0 ? '+' + d : d < 0 ? '−' + Math.abs(d) : '0'); }
  function stText(st) {
    if (st.diff == null) return { t: 'Limit yo\'q', tone: '' };
    if (st.diff > 0) return { t: 'Limitdan +' + st.diff + ' oshgan', tone: 'bad' };
    if (st.diff < 0) return { t: Math.abs(st.diff) + " bo'sh o'rin", tone: 'warn' };
    return { t: "To'liq", tone: 'ok' };
  }
  // Faol (yoki fakt/limiti bor) filiallar — hozirgi kompaniya uchun
  function filList() {
    var co = curCo();
    return F().filter(function (f) { return HRG.filial.has(f, co) && (f.faol || faktOf(f.id).fakt > 0 || limRows().some(function (r) { return r.filial_id === f.id; })); }).sort(byT);
  }
  // Filial -> [{fio, lav}] (faqat emp.view bo'lsa ro'yxat bor); lav — xodim lavozimi hozirgi kompaniyada moslashgan lavozim id (yoki '')
  function empIx() {
    var co = curCo(), ix = {};
    HRG.data.list('employees').forEach(function (e) {
      if (e.ish_holati === 'Ishdan ketgan' || (e.companies || []).indexOf(co) < 0) return;
      var lr = e.lavozim_asl ? HRG.filial.resolveName('lavozim', co, e.lavozim_asl) : null, fid = e.filial_id || '';
      (ix[fid] = ix[fid] || []).push({ fio: String(e.fio || '').split(' ').slice(0, 2).join(' '), lav: lr ? lr.id : '' });
    });
    return ix;
  }
  function limInput(fid, lid, val) {
    var inp = h('input', { type: 'number', min: 0, max: 999, step: 1, class: 'org-lim', value: val == null ? '' : String(val), placeholder: '—', 'aria-label': 'Limit' });
    inp.addEventListener('click', function (e) { e.stopPropagation(); });
    inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
    inp.addEventListener('change', function () { setLim(fid, lid, inp); });
    return inp;
  }
  function setLim(fid, lid, inp) {
    var co = curCo(), raw = inp.value.trim(), prev = limOf(fid, lid), v = raw === '' ? null : Number(raw);
    if (raw !== '' && (!isFinite(v) || v < 0 || v > 999 || Math.floor(v) !== v)) { HRG.toast("Limit 0 dan 999 gacha butun son bo'lishi kerak.", 'err'); inp.value = prev == null ? '' : String(prev); return; }
    if (v === prev) return;
    var snap = HRG.data.snapshot(['orgFilShtat']), arr = HRG.data.list('orgFilShtat'), at = -1;
    arr.forEach(function (r, i) { if (r.kompaniya === co && r.filial_id === fid && (r.lavozim_id || '') === (lid || '')) at = i; });
    if (v == null) { if (at >= 0) arr.splice(at, 1); } else if (at >= 0) arr[at].limit = v; else arr.push({ kompaniya: co, filial_id: fid, lavozim_id: lid || '', limit: v });
    HRG.data.touch(); paint();
    HRG.mutate('orgSetFilLimit', { kompaniya: co, filial_id: fid, lavozim_id: lid || '', limit: v }).then(function () { HRG.toast(v == null ? 'Limit olib tashlandi' : 'Saqlandi'); },
      function (e) { HRG.data.restore(snap); paint(); HRG.toast(e.message, 'err'); });
  }
  function namesNote(list) {
    if (!list || !list.length) return null;
    var t = list.map(function (x) { return x.fio; }).join(', ');
    return h('div', { class: 'muted org-bi org-nm', title: t, text: t });
  }
  // Filial shtati jadvali. pdf=true: hammasi yoyilgan, boshqaruv elementlarisiz. Qaytaradi: {table, csv}
  function filTable(pdf) {
    var co = curCo(), edit = canEdit() && !pdf, ix = empIx(), hasEmps = HRG.data.list('employees').length > 0;
    var csv = [['Kompaniya', 'Filial', 'Turi', 'Lavozim', 'Xodimlar (fakt)', 'Limit', 'Farq', 'Holat']], tb = h('tbody'), tot = { fakt: 0, limit: 0, lfakt: 0 };
    var lavs = scopeLav().filter(function (l) { return l.faol; }).sort(function (a, b) { return a.kompaniya === b.kompaniya ? byT(a, b) : (a.kompaniya < b.kompaniya ? 1 : -1); });
    filList().forEach(function (f) {
      var st = filStat(f), s = stText(st), open = pdf || !!U.xf[f.id], list = ix[f.id] || [];
      tot.fakt += st.fakt; if (st.limit != null) { tot.limit += st.limit; tot.lfakt += st.fakt; }
      var tr = h('tr', { class: 'clickable org-fr' + (open ? ' open' : '') + (f.faol ? '' : ' inactive'), tabindex: pdf ? null : '0', 'aria-expanded': pdf ? null : (open ? 'true' : 'false'), 'aria-label': f.nomi });
      if (!pdf) { var tg = function () { U.xf[f.id] = !U.xf[f.id]; paint(); }; tr.addEventListener('click', tg); tr.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === tr) { e.preventDefault(); tg(); } }); }
      tr.appendChild(h('td', null, h('span', { class: 'org-car', 'aria-hidden': 'true', text: open ? '▾' : '▸' }), h('b', { text: f.nomi }), f.faol ? null : [' ', HRG.badge('nofaol', '')]));
      tr.appendChild(h('td', { text: HRG.filial.TURI[f.turi] || 'Filial' }));
      tr.appendChild(h('td', { class: 'n', text: String(st.fakt) }));
      tr.appendChild(h('td', { class: 'n' }, st.limit == null ? '—' : String(st.limit), st.sigma ? h('span', { class: 'muted', title: "Lavozim limitlari yig'indisi", text: ' Σ' }) : null));
      tr.appendChild(h('td', { class: 'n' + (st.diff > 0 ? ' org-over' : ''), text: diffText(st.diff) }));
      tr.appendChild(h('td', null, HRG.badge(s.t, s.tone)));
      tb.appendChild(tr);
      csv.push([coName(co), f.nomi, HRG.filial.TURI[f.turi] || 'Filial', '(filial jami)', st.fakt, st.limit == null ? '' : st.limit, st.diff == null ? '' : st.diff, s.t]);
      // lavozimlar bo'yicha qatorlar (fakt > 0 yoki limit qo'yilgan yoki «+ lavozim limiti» bilan qo'shilgan)
      var ids = {}; Object.keys(st.lav).forEach(function (k) { ids[k] = 1; });
      limRows().forEach(function (r) { if (r.filial_id === f.id && r.lavozim_id) ids[r.lavozim_id] = 1; });
      (U.xl[f.id] || []).forEach(function (k) { ids[k] = 1; });
      var rowsL = Object.keys(ids).map(function (k) { return byId(L(), k); }).filter(Boolean).sort(function (a, b) { return a.kompaniya === b.kompaniya ? byT(a, b) : (a.kompaniya < b.kompaniya ? 1 : -1); });
      rowsL.forEach(function (l) {
        var fk = st.lav[l.id] || 0, lm = limOf(f.id, l.id), d = lm == null ? null : fk - lm;
        csv.push([coName(co), f.nomi, HRG.filial.TURI[f.turi] || 'Filial', l.nomi, fk, lm == null ? '' : lm, d == null ? '' : d, d == null ? 'Limit yo\'q' : stText({ diff: d }).t]);
      });
      if (st.other) csv.push([coName(co), f.nomi, HRG.filial.TURI[f.turi] || 'Filial', 'Lavozimi aniqlanmagan', st.other, '', '', '']);
      if (!open) return;
      var inner = h('tbody');
      var gl = h('tr', { class: 'org-gen' }, h('td', null, h('b', { text: 'Filialning umumiy limiti' }), h('div', { class: 'muted org-bi', text: "Qo'yilsa, filial limiti shu bo'ladi; qo'yilmasa — lavozim limitlari yig'indisi." })),
        h('td', { class: 'n', text: String(st.fakt) }), h('td', { class: 'n' }, edit ? limInput(f.id, '', st.gen) : (st.gen == null ? '—' : String(st.gen))), h('td', { class: 'n' + (st.gen != null && st.fakt - st.gen > 0 ? ' org-over' : ''), text: st.gen == null ? '—' : diffText(st.fakt - st.gen) }));
      inner.appendChild(gl);
      rowsL.forEach(function (l) {
        var fk = st.lav[l.id] || 0, lm = limOf(f.id, l.id), d = lm == null ? null : fk - lm;
        inner.appendChild(h('tr', null, h('td', { class: 'org-ind' }, l.nomi, isShared(l) ? [' ', sharedBadge()] : null, namesNote(list.filter(function (x) { return x.lav === l.id; }))),
          h('td', { class: 'n', text: String(fk) }), h('td', { class: 'n' }, edit ? limInput(f.id, l.id, lm) : (lm == null ? '—' : String(lm))), h('td', { class: 'n' + (d > 0 ? ' org-over' : ''), text: diffText(d) })));
      });
      if (st.other) inner.appendChild(h('tr', { class: 'org-oth' }, h('td', { class: 'org-ind' }, 'Lavozimi aniqlanmagan', h('div', { class: 'muted org-bi', text: "Xodimning lavozimi tuzilmadagi lavozimga moslanmagan. «Xodimlar» sahifasida «Nomlarni standartlash» orqali moslang." }), namesNote(list.filter(function (x) { return !x.lav; }))),
        h('td', { class: 'n', text: String(st.other) }), h('td'), h('td')));
      if (edit) {
        var have = {}; rowsL.forEach(function (l) { have[l.id] = 1; });
        var opts = [{ value: '', label: '+ lavozim limiti…' }].concat(lavs.filter(function (l) { return !have[l.id]; }).map(function (l) { return { value: l.id, label: l.nomi }; }));
        var sel = HRG.select(opts, '', { 'aria-label': "Lavozim limiti qo'shish: " + f.nomi, class: 'org-addlim', onchange: function (e) { var v = e.target.value; if (!v) return; (U.xl[f.id] = U.xl[f.id] || []).push(v); paint(); } });
        sel.addEventListener('click', function (e) { e.stopPropagation(); });
        inner.appendChild(h('tr', { class: 'org-add' }, h('td', { colspan: 4 }, sel)));
      }
      tb.appendChild(h('tr', { class: 'org-fd' }, h('td', { colspan: 6 }, h('table', { class: 'tbl org-tbl org-sub-tbl' }, h('thead', null, h('tr', null, ['Lavozim', 'Fakt', 'Limit', 'Farq'].map(function (t, i) { return h('th', { text: t, class: i ? 'n' : '' }); }))), inner))));
    });
    // Filiali aniqlanmagan xodimlar
    var nf = faktOf('');
    if (nf.fakt) {
      tot.fakt += nf.fakt;
      tb.appendChild(h('tr', { class: 'org-nofil' }, h('td', null, h('b', { text: 'Filiali aniqlanmagan' }), h('div', { class: 'muted org-bi', text: "Anketadagi filial tuzilmadagi filialga moslanmagan. «Xodimlar» sahifasida «Nomlarni standartlash» orqali moslang." }), namesNote(ix[''])),
        h('td', { text: '—' }), h('td', { class: 'n', text: String(nf.fakt) }), h('td', { class: 'n', text: '—' }), h('td', { class: 'n', text: '—' }), h('td', null, HRG.badge('Moslanmagan', 'warn'))));
      csv.push([coName(co), 'Filiali aniqlanmagan', '', '', nf.fakt, '', '', 'Moslanmagan']);
    }
    tb.appendChild(h('tr', { class: 'org-ct' }, h('td', { text: 'JAMI: ' + HRG.CO[co].full }), h('td'), h('td', { class: 'n', text: String(tot.fakt) }), h('td', { class: 'n', text: String(tot.limit) }), h('td', { class: 'n', text: tot.limit ? diffText(tot.lfakt - tot.limit) : '—', title: 'Faqat limit qo\'yilgan filiallar bo\'yicha' }), h('td')));
    csv.push([coName(co), 'JAMI', '', '', tot.fakt, tot.limit, tot.limit ? tot.lfakt - tot.limit : '', 'Farq — faqat limit qo\'yilgan filiallar']);
    var table = h('table', { class: 'tbl org-tbl org-ftab' + (pdf ? ' org-shtat' : '') }, h('thead', null, h('tr', null, ['Filial', 'Turi', 'Xodimlar (fakt)', 'Limit', 'Farq', 'Holat'].map(function (t, i) { return h('th', { text: t, class: i >= 2 && i <= 4 ? 'n' : '' }); }))), tb);
    return { table: table, csv: csv, noEmps: !hasEmps };
  }
  function filKpi() {
    var co = curCo(), fl = F().filter(function (f) { return f.faol && HRG.filial.has(f, co); }), kp = h('div', { class: 'kpis' });
    var sts = fl.map(filStat), fakt = HRG.data.list('orgFilFakt').filter(function (x) { return x.kompaniya === co; }).reduce(function (a, x) { return a + (x.fakt || 0); }, 0);
    var lim = sts.reduce(function (a, s) { return a + (s.limit || 0); }, 0), over = sts.filter(function (s) { return s.diff != null && s.diff > 0; }).length, noLim = sts.filter(function (s) { return s.limit == null; }).length;
    var nf = faktOf('').fakt;
    kp.appendChild(C.kpi('Filiallar', String(fl.length), coName(co) + ' · faol'));
    kp.appendChild(C.kpi('Xodimlar (fakt)', String(fakt), nf ? 'shundan filiali aniqlanmagan: ' + nf : 'ishdan ketganlarsiz'));
    kp.appendChild(C.kpi('Limit (jami)', String(lim), sts.length - noLim + ' ta filialda qo\'yilgan'));
    kp.appendChild(C.kpi('Limitdan oshgan filiallar', String(over), over ? 'fakt limitdan ko\'p' : 'oshgani yo\'q', { tone: over ? 'bad' : 'good' }));
    kp.appendChild(C.kpi('Limit qo\'yilmagan filiallar', String(noLim), noLim ? 'limit qo\'yish tavsiya etiladi' : 'hammasida bor', { tone: noLim ? 'warn' : 'good' }));
    return kp;
  }
  function drawShtatFil(seg) {
    var csvBtn = HRG.btn('CSV', '', function () { HRG.download('shtat-filiallar-' + curCo() + '-' + HRG.today() + '.csv', '﻿' + HRG.toCsv(filTable(true).csv), 'text/csv;charset=utf-8'); }); csvBtn.prepend(HRG.icon('down', 16)); bar.appendChild(csvBtn);
    if (HRG.perm('pdf')) {
      var pdf = HRG.btn('PDF yuklab olish', '', function () {
        var content = h('div', { class: 'org-pdf-shtat' }, filKpi(), filTable(true).table);
        HRG.exportPdf('Shtat jadvali — filiallar bo\'yicha', 'shtat-filiallar', 'Kompaniya: ' + coName(curCo()), content, pdf, { fullTitle: "Shtat jadvali (filiallar bo'yicha) — " + HRG.CO[curCo()].full, flow: true, avoid: ['tr', '.kpi'] });
      }); pdf.prepend(HRG.icon('down', 16)); bar.appendChild(pdf);
    }
    body.appendChild(seg);
    body.appendChild(filKpi());
    var ft = filTable(false);
    if (!filList().length) { body.appendChild(h('div', { class: 'card' }, HRG.empty("Bu kompaniyada filial yo'q", "«Filiallar» bo'limida filial qo'shing va uni shu kompaniyaga biriktiring."))); return; }
    body.appendChild(h('h2', { class: 'sec-t', text: "Filiallar bo'yicha shtat (fakt va limit)" }));
    body.appendChild(h('div', { class: 'card flush' }, h('div', { class: 'tbl-wrap' }, ft.table)));
    body.appendChild(h('p', { class: 'muted org-hint', text: "Fakt — «Xodimlar» bazasidan (ishdan ketganlarsiz), lavozim nomi tuzilmadagi nom yoki muqobil nomlar bilan moslashganda hisoblanadi." + (canEdit() ? " Filial qatorini bosib yoying: limitni raqam bilan yozing (Enter yoki boshqa joyni bosing — saqlanadi; bo'sh qoldirsangiz limit olib tashlanadi)." : '') + (ft.noEmps ? " Ism-sharif ro'yxati «Xodimlarni ko'rish» ruxsati bilan ko'rinadi." : '') }));
  }

  /* ---------- Filiallar: umumiy tahrirlanadigan ro'yxat (kompaniya tugmasiga bog'liq emas) ---------- */
  function cfgOf(id) { var c = HRG.data.list('orgCfg').filter(function (x) { return x.id === id; })[0]; return c ? c.v : false; }
  function drawFiliallar() {
    if (canEdit()) bar.appendChild(HRG.btn("Filial qo'shish", 'primary', function () { openFil(null); }));
    if (!cfgOf('filial_tekshirildi')) {
      var nb = h('div', { class: 'notice warn org-fnote' }, h('span', null, h('b', { text: 'Filiallarning qaysi kompaniyaga tegishliligi taxminiy — tekshirib belgilang. ' }), "Hozircha hamma filial ikkala kompaniyada deb belgilangan («Avtodrom» faqat Avto Akbar'da)."));
      if (canEdit()) nb.appendChild(HRG.btn('Tekshirildi', 'sm primary', function () {
        var snap = HRG.data.snapshot(['orgCfg']); HRG.data.upsert('orgCfg', { id: 'filial_tekshirildi', v: true }); paint();
        HRG.mutate('orgFilialCheck', { qiymat: true }).then(function () { HRG.toast('Belgilandi'); }, function (e) { HRG.data.restore(snap); paint(); HRG.toast(e.message, 'err'); });
      }));
      body.appendChild(nb);
    }
    var q = h('input', { type: 'search', placeholder: 'Qidirish: nom, muqobil nom, manzil…', value: U.FF.q, 'aria-label': 'Qidirish', oninput: HRG.debounce(function (e) { U.FF.q = e.target.value; list(); }, 150) });
    var sel = HRG.select([{ value: '', label: 'Hammasi' }, { value: 'savod', label: 'Faqat Savod' }, { value: 'avto', label: 'Faqat Avto Akbar' }, { value: 'ikki', label: 'Ikkalasida' }, { value: 'off', label: 'Faolsiz' }], U.FF.f, { 'aria-label': 'Filtr', onchange: function (e) { U.FF.f = e.target.value; list(); } });
    var cnt = h('span', { class: 'muted' }), box = h('div', { class: 'card flush' });
    body.appendChild(h('div', { class: 'filters org-filters' }, q, sel, cnt)); body.appendChild(box);
    body.appendChild(h('p', { class: 'muted org-hint', text: "Bu umumiy ro'yxat: shu yerda nomini o'zgartirsangiz, nomzodlar, vakansiya so'rovlari, xodimlar, eNPS va tashqi formalar (so'rov, anketa, eNPS) yangi nomni ko'rsatadi. Eski nom «Muqobil nomlar»da saqlanadi. Lavozimga biriktirilgan filialni o'chirib bo'lmaydi — faolsizlantiring. Strelkalar tartibni o'zgartiradi (filtr yoqilmagan bo'lsa)." }));
    function rows() {
      var s = HRG.norm(U.FF.q).trim();
      return F().slice().sort(byT).filter(function (f) {
        var c = f.kompaniyalar || [];
        if (U.FF.f === 'savod' && !(c.length === 1 && c[0] === 'savod')) return false;
        if (U.FF.f === 'avto' && !(c.length === 1 && c[0] === 'avto')) return false;
        if (U.FF.f === 'ikki' && c.length < 2) return false;
        if (U.FF.f === 'off' && f.faol) return false;
        return !s || HRG.norm([f.nomi, (f.muqobil_nomlar || []).join(' '), f.manzil].join(' ')).indexOf(s) >= 0;
      });
    }
    function toggleCo(f, co, on, cb) {
      var cs = (f.kompaniyalar || []).filter(function (c) { return c !== co; }); if (on) cs.push(co);
      cs = ['savod', 'avto'].filter(function (c) { return cs.indexOf(c) >= 0; });
      if (!cs.length) { cb.checked = true; HRG.toast('Kamida bitta kompaniya belgilangan bo\'lishi kerak.', 'warn'); return; }
      saveFil(filBody(f, { kompaniyalar: cs }), f, null, null, true);
    }
    function list() {
      var rs = rows(), canMove = canEdit() && !U.FF.q && !U.FF.f; HRG.clear(box); cnt.textContent = rs.length + ' ta filial';
      if (!rs.length) { box.appendChild(HRG.empty("Filial topilmadi", F().length ? "Filtr yoki qidiruvni o'zgartirib ko'ring." : (canEdit() ? "«Filial qo'shish» tugmasi bilan boshlang." : ''))); return; }
      var all = F().slice().sort(byT), tb = h('tbody');
      rs.forEach(function (f) {
        var u = useOf(f.id), at = all.indexOf(f), tr = h('tr', { class: (canEdit() ? 'clickable' : '') + (f.faol ? '' : ' inactive'), tabindex: canEdit() ? '0' : null, 'data-id': f.id });
        if (canEdit()) { tr.addEventListener('click', function () { openFil(f); }); tr.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target === tr) openFil(f); }); }
        var mv = h('td', { class: 'org-mv' });
        if (canMove) {
          mv.appendChild(h('button', { type: 'button', class: 'btn ghost sm', 'aria-label': 'Yuqoriga: ' + f.nomi, title: 'Yuqoriga', disabled: at === 0 ? true : null, onclick: function (e) { e.stopPropagation(); moveFil(f, -1); } }, '▲'));
          mv.appendChild(h('button', { type: 'button', class: 'btn ghost sm', 'aria-label': 'Pastga: ' + f.nomi, title: 'Pastga', disabled: at === all.length - 1 ? true : null, onclick: function (e) { e.stopPropagation(); moveFil(f, 1); } }, '▼'));
        }
        tr.appendChild(mv);
        tr.appendChild(h('td', null, h('b', { text: f.nomi }), f.manzil ? h('div', { class: 'muted org-bi', text: f.manzil }) : null,
          (f.muqobil_nomlar || []).length ? h('div', { class: 'muted org-bi', text: 'Muqobil: ' + f.muqobil_nomlar.join(' · ') }) : null));
        tr.appendChild(h('td', { text: HRG.filial.TURI[f.turi] || 'Filial' }));
        ['savod', 'avto'].forEach(function (co) {
          var cb = h('input', { type: 'checkbox', checked: (f.kompaniyalar || []).indexOf(co) >= 0 ? true : null, disabled: !canEdit() || isTmp(f) ? true : null, 'aria-label': f.nomi + ': ' + coName(co),
            onclick: function (e) { e.stopPropagation(); }, onchange: function (e) { toggleCo(f, co, cb.checked, cb); } });
          tr.appendChild(h('td', { class: 'c org-co-c', onclick: function (e) { e.stopPropagation(); } }, cb));
        });
        tr.appendChild(h('td', null, f.faol ? HRG.badge('Faol', 'ok') : HRG.badge('Nofaol', '')));
        tr.appendChild(h('td', { class: 'org-use', title: 'lavozim · xodim · nomzod · vakansiya so\'rovi' }, [[u.lav, 'lavozim'], [u.emp, 'xodim'], [u.cand, 'nomzod'], [u.vak, "so'rov"]].map(function (x) { return h('span', { class: 'org-oc' + (x[0] ? '' : ' z'), text: x[0] + ' ' + x[1] }); })));
        tb.appendChild(tr);
      });
      box.appendChild(h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl org-tbl org-ftbl' }, h('thead', null, h('tr', null, ['', 'Filial', 'Turi', 'Savod', 'Avto Akbar', 'Holat', 'Ishlatilishi'].map(function (t, i) { return h('th', { text: t, class: i === 3 || i === 4 ? 'c' : '' }); }))), tb)));
    }
    list();
  }

  /* ---------- Sahifa ---------- */
  function drawTab() {
    HRG.clear(body); HRG.clear(bar);
    if (noteBox) {
      HRG.clear(noteBox);
      var seed = B().filter(function (b) { return covers(b, curCo()) && /taxminiy\s*[—-]\s*tekshiring/i.test(b.izoh || ''); });
      if (seed.length) noteBox.appendChild(h('div', { class: 'notice warn' }, h('b', { text: "Boshlang'ich tuzilma taxminiy — tekshiring. " }), "Uni HR bilan solishtirib to'g'rilang. Bu xabar «" + seed.map(function (b) { return coName(b.kompaniya) + ': ' + b.nomi; }).join('», «') + "» bo'limi izohidan «Taxminiy — tekshiring» yozuvi o'chirilgach yo'qoladi."));
    }
    ({ sxema: drawSxema, bolimlar: drawBolimlar, lavozimlar: drawLavozimlar, yoriqnoma: drawYoriqnoma, shtat: drawShtat, filiallar: drawFiliallar })[U.tab]();
    if (coBar) HRG.$$('button', coBar).forEach(function (b) { var on = b.getAttribute('data-co') === curCo(); b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); b.hidden = false; });
    if (coBar) coBar.classList.toggle('dim', U.tab === 'filiallar');
    HRG.$$('button', tabsEl).forEach(function (b) { var on = b.getAttribute('data-tab') === U.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  }
  HRG.views.org = {
    render: function (root, tok) {
      if (HRG.state.company !== 'all' && U.gco !== HRG.state.company) setCo(HRG.state.company);   // global filtr aniq kompaniya bo'lsa — modul shuni oladi; «Hammasi» bo'lsa oxirgi tanlov (yoki Avto Akbar)
      U.gco = HRG.state.company; curCo();
      root.appendChild(HRG.pageHead('Tashkiliy tuzilma', "Bo'limlar, lavozimlar, shtat va yo'riqnomalar · Modul bir vaqtda bitta kompaniya bilan ishlaydi"));
      coBar = h('div', { class: 'org-cos', role: 'tablist', 'aria-label': 'Kompaniya' });
      ['avto', 'savod'].forEach(function (k) {
        coBar.appendChild(h('button', { type: 'button', role: 'tab', 'data-co': k, class: 'org-co-b ' + k, onclick: function () { if (curCo() !== k) { setCo(k); drawTab(); } } }, h('i'), HRG.CO[k].full));
      });
      root.appendChild(coBar);
      tabsEl = h('div', { class: 'cm-tabs', role: 'tablist', 'aria-label': "Tashkiliy tuzilma bo'limlari" });
      TABS.forEach(function (t) {
        tabsEl.appendChild(h('button', { type: 'button', role: 'tab', 'data-tab': t[0], onclick: function () { if (U.tab !== t[0]) { U.tab = t[0]; drawTab(); } } }, t[1]));
      });
      noteBox = h('div', { class: 'org-note' }); bar = h('div', { class: 'org-bar' }); body = h('div', { class: 'org-body' }, HRG.skeleton(4));
      root.appendChild(h('div', { class: 'cm-bar' }, tabsEl)); root.appendChild(noteBox); root.appendChild(bar); root.appendChild(body);
      HRG.data.all(['orgLav', 'orgBol', 'orgFil', 'orgYor', 'orgTpl', 'orgNom', 'orgUse', 'orgCfg']).then(function () { if (!HRG.stale(tok)) drawTab(); },
        function (e) { if (!HRG.stale(tok)) { HRG.clear(body); body.appendChild(HRG.errBox(e)); } });
    }
  };
})();
