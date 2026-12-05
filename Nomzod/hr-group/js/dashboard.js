/* HR Group — Dashboardlar (Xodimlar va Rekruting statistikasi) + PDF eksport */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h, C = HRG.charts;
  var PDF_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';

  /* ---------- PDF eksport ---------- */
  function loadLib() {
    if (window.html2pdf) return Promise.resolve();
    return new Promise(function (res, rej) {
      var s = document.createElement('script'), done = false;
      s.src = (window.HRG_CONFIG && window.HRG_CONFIG.pdfLib) || PDF_LIB;
      s.onload = function () { done = true; res(); }; s.onerror = function () { done = true; rej(new Error('PDF kutubxonasi yuklanmadi')); };
      document.head.appendChild(s); setTimeout(function () { if (!done) rej(new Error('PDF kutubxonasi vaqtida yuklanmadi')); }, 20000);
    });
  }
  function stamp() { var d = new Date(); return HRG.p2(d.getDate()) + '.' + HRG.p2(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + HRG.p2(d.getHours()) + ':' + HRG.p2(d.getMinutes()); }
  function raster(src, w, hh) {
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () { try { var c = document.createElement('canvas'); c.width = w * 3; c.height = hh * 3; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/png')); } catch (e) { res(src); } };
      im.onerror = function () { res(src); }; im.src = src;
    });
  }
  function pdfRoot(title, filters, content, logos, opts) {
    opts = opts || {};
    var u = HRG.user();
    var head = h('header', { class: 'pdf-head' },
      h('div', { class: 'pdf-logos' }, h('img', { src: logos[0], alt: '', width: 57, height: 30 }), h('span', { class: 'vdiv' }), h('img', { src: logos[1], alt: '', width: 98, height: 32 })),
      h('h1', { text: opts.fullTitle || ('HR Group — ' + title) }),
      h('p', { class: 'pdf-meta' }, h('span', { text: 'Filtrlar: ' + filters }), h('span', { text: 'Sana: ' + stamp() }), h('span', { text: 'Eksport qildi: ' + u.ism + ' (' + (HRG.ROLES[u.rol] || u.rol) + ')' })));
    var clone = content.cloneNode(true), root = h('div', { class: 'pdf-root' + (opts.landscape ? ' land' : '') }, opts.plain ? null : head, clone);
    // html2canvas uchun SVG: aniq o'lcham va inline uslublar (CSS sinflari rasmga o'tmaydi)
    var src = HRG.$$('svg', content), dst = HRG.$$('svg', clone);
    src.forEach(function (s, i) {
      var r = s.getBoundingClientRect(), t = dst[i]; if (!t || !r.width) return;
      t.setAttribute('width', Math.round(r.width)); t.setAttribute('height', Math.round(r.height)); t.style.maxHeight = 'none';
      var so = HRG.$$('text,circle,rect,line', s), to = HRG.$$('text,circle,rect,line', t);
      so.forEach(function (e, j) {
        var cs = getComputedStyle(e), x = to[j]; if (!x) return;
        if (e.tagName === 'text') { x.setAttribute('fill', cs.fill); x.setAttribute('font-size', cs.fontSize); x.setAttribute('font-weight', cs.fontWeight); x.setAttribute('font-family', 'Arial, Helvetica, sans-serif'); x.removeAttribute('class'); }
        else if (/var\(/.test(x.getAttribute('fill') || '')) x.setAttribute('fill', cs.fill);
      });
    });
    return root;
  }
  // A4 sahifalarga qo'lda bo'lish: diagramma kartasi sahifa chegarasida hech qachon kesilmaydi
  var PAGE_H = 1030;
  function paginate(root) {
    var head = HRG.$('.pdf-head', root), kp = HRG.$('.kpis', root), cards = HRG.$$('.chart-card', root), pages = h('div', { class: 'pdf-pages' });
    var cur = null;
    function newPage() { cur = h('div', { class: 'pdf-page' }); pages.appendChild(cur); root.appendChild(pages); }
    HRG.clear(root); root.appendChild(pages); newPage();
    cur.appendChild(head); if (kp) cur.appendChild(kp);
    for (var i = 0; i < cards.length; i++) {
      var row = h('div', { class: 'pdf-row' }), c = cards[i];
      row.appendChild(c);
      if (!c.classList.contains('wide') && cards[i + 1] && !cards[i + 1].classList.contains('wide')) { row.appendChild(cards[i + 1]); i++; } else row.classList.add('one');
      cur.appendChild(row);
      if (cur.offsetHeight > PAGE_H && cur.children.length > 1) { newPage(); cur.appendChild(row); }
    }
    HRG.$$('.pdf-page', pages).forEach(function (p) { p.classList.add('fixed'); });
  }
  // opts (ixtiyoriy): { landscape: A4 yotiq, plain: dashboard sarlavhasisiz (kontent o'z sarlavhasiga ega), fullTitle: sarlavha butunlay almashadi, flow: true — diagramma kartalariga bo'lmasdan, tabiiy oqim (jadvallar), avoid: html2pdf uchun qo'shimcha selektorlar }
  HRG.exportPdf = function (title, slug, filters, content, btn, opts) {
    opts = opts || {};
    var label = btn.textContent; btn.disabled = true; btn.textContent = 'Tayyorlanmoqda…';
    var name = 'HR-Group-' + slug + '-' + HRG.today() + '.pdf';
    var scrollY = window.scrollY; window.scrollTo(0, 0);
    var holder = h('div', { class: 'pdf-holder' }), root;
    function done() { holder.remove(); window.scrollTo(0, scrollY); btn.disabled = false; btn.textContent = label; }
    Promise.all([loadLib(), raster('logos/savod.svg', 57, 30), raster('logos/avtoakbar.svg', 98, 32)]).then(function (r) {
      root = pdfRoot(title, filters, content, [r[1], r[2]], opts); holder.appendChild(root); document.body.appendChild(holder); if (!opts.flow) paginate(root);
      if (opts.landscape) holder.classList.add('land');
      return new Promise(function (r2) { setTimeout(r2, 80); }).then(function () {
        return window.html2pdf().set({
          margin: [8, 8, 10, 8], filename: name, image: { type: 'jpeg', quality: 0.95 },
          html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
          jsPDF: { unit: 'mm', format: 'a4', orientation: opts.landscape ? 'landscape' : 'portrait' }, pagebreak: { mode: ['css', 'legacy'], avoid: ['.chart-card'].concat(opts.avoid || []) }
        }).from(root).save();
      });
    }).then(function () { done(); HRG.toast('PDF yuklab olindi'); }, function (e) {
      console.warn('PDF:', e);
      // zaxira: brauzer chop etish (PDF sifatida saqlash mumkin)
      HRG.toast("PDF yaratib bo'lmadi — chop etish oynasi ochilmoqda (PDF sifatida saqlang).", 'warn');
      if (!root) { root = pdfRoot(title, filters, content, ['logos/savod.svg', 'logos/avtoakbar.svg'], opts); holder.appendChild(root); document.body.appendChild(holder); if (!opts.flow) paginate(root); }
      holder.classList.add('print-only'); document.body.classList.add('printing');
      var after = function () { window.removeEventListener('afterprint', after); document.body.classList.remove('printing'); done(); };
      window.addEventListener('afterprint', after);
      setTimeout(function () { try { window.print(); } catch (x) { after(); } }, 150);
      setTimeout(function () { if (document.body.classList.contains('printing')) after(); }, 60000);
    });
  };
  function pdfButton(title, slug, getFilters, getContent) {
    var b = HRG.btn('PDF yuklab olish', '', function () { HRG.exportPdf(title, slug, getFilters(), getContent(), b); }); b.prepend(HRG.icon('down', 16)); b.id = 'pdf-btn';
    if (!HRG.perm('pdf')) b.hidden = true;   // «pdf» ruxsati yo'q: tugma ko'rinmaydi (kod uning mavjudligiga tayanadi)
    return b;
  }
  function grid() { return h('div', { class: 'charts-grid' }); }
  HRG.pdfButton = pdfButton; HRG.dashGrid = grid;   // eNPS dashboard (js/enps.js) ham shu PDF tugmasi va setkadan foydalanadi

  /* ================= XODIMLAR STATISTIKASI ================= */
  var DF = { filial: '', holat: 'Faol' };
  var AGE_G = [['18–24', 18, 24], ['25–34', 25, 34], ['35–44', 35, 44], ['45–54', 45, 54], ['55+', 55, 200]];
  var TEN_G = [['< 3 oy', 0, 2], ['3–12 oy', 3, 11], ['1–3 yil', 12, 35], ['3+ yil', 36, 9999]];
  function mean(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
  function tenure(e) { return HRG.monthsBetween(e.kirgan, e.ish_holati === 'Ishdan ketgan' && e.ketgan_sana ? e.ketgan_sana : null); }

  function empDash(emps, content) {
    var T = HRG.today(), yearAgo = HRG.addDays(T, -365);
    var base = emps.filter(function (e) { return HRG.coOk(e.companies) && (!DF.filial || e.filial === DF.filial); });
    var set = base.filter(function (e) { return !DF.holat || e.ish_holati === DF.holat; });
    var kp = h('div', { class: 'kpis' }), g = grid();
    var only = function (k) { return set.filter(function (e) { return e.companies.length === 1 && e.companies[0] === k; }).length; }, both = set.filter(function (e) { return e.companies.length > 1; }).length;
    var ages = set.filter(function (e) { return e.tugilgan; }).map(function (e) { return HRG.age(e.tugilgan); }), tens = set.filter(function (e) { return e.kirgan; }).map(tenure);
    var stud = set.filter(function (e) { return e.talaba_ha; }).length;
    var hired = base.filter(function (e) { return e.kirgan && e.kirgan.slice(0, 7) === T.slice(0, 7); }).length;
    var left12 = base.filter(function (e) { return e.ish_holati === 'Ishdan ketgan' && e.ketgan_sana && e.ketgan_sana >= yearAgo; }).length;
    var endHC = base.filter(function (e) { return e.ish_holati !== 'Ishdan ketgan'; }).length;
    var startHC = base.filter(function (e) { return e.kirgan && e.kirgan <= yearAgo && (e.ish_holati !== 'Ishdan ketgan' || !e.ketgan_sana || e.ketgan_sana > yearAgo); }).length;
    var avgHC = (startHC + endHC) / 2, turn = avgHC ? Math.round(left12 / avgHC * 1000) / 10 : null;
    kp.appendChild(C.kpi('Jami xodim', String(set.length), DF.holat ? 'holat: ' + DF.holat : 'barcha holatlar'));
    kp.appendChild(C.kpi('Faqat Savod', String(only('savod')), HRG.pct(only('savod'), set.length) + '%'));
    kp.appendChild(C.kpi('Faqat Avto Akbar', String(only('avto')), HRG.pct(only('avto'), set.length) + '%'));
    kp.appendChild(C.kpi('Ikkalasida', String(both), HRG.pct(both, set.length) + '%'));
    kp.appendChild(C.kpi("O'rtacha yosh", ages.length ? HRG.fmtNum(mean(ages)) : '—', ages.length ? 'yosh' : ''));
    kp.appendChild(C.kpi("O'rtacha staj", tens.length ? HRG.fmtTenure(mean(tens)) : '—', ''));
    kp.appendChild(C.kpi('Talabalar ulushi', set.length ? HRG.pct(stud, set.length) + '%' : '—', stud + ' ta xodim'));
    kp.appendChild(C.kpi('Bu oy qabul qilingan', String(hired), HRG.MONTHS[+T.slice(5, 7) - 1]));
    kp.appendChild(C.kpi('Ketganlar (12 oy)', String(left12), turn == null ? 'almashinuv: —' : 'kadrlar almashinuvi: ' + HRG.fmtNum(turn) + '%', { tone: left12 ? 'warn' : '' }));
    content.appendChild(kp); content.appendChild(g);
    var add = function (title, body, o) { g.appendChild(C.card(title, body, o)); };
    var sub = DF.holat ? 'Ish holati: ' + DF.holat : 'Barcha ish holatlari';

    add('Kompaniya bo\'yicha', C.donut([{ label: 'Savod', value: only('savod'), color: HRG.CO.savod.color }, { label: 'Avto Akbar', value: only('avto'), color: HRG.CO.avto.color }, { label: 'Ikkalasida', value: both, color: '#8A939C' }], { label: 'Kompaniya', centerLabel: 'xodim' }), { sub: sub });
    var br = C.countBy(set, function (e) { return e.filial; });
    add('Filial bo\'yicha', C.bars(br, { limit: 14 }), { sub: br.length + ' ta filial', wide: br.length > 8 });
    add("Bo'lim bo'yicha", C.bars(C.countBy(set, function (e) { return e.bolim; }), { limit: 10 }));
    add('Top-10 lavozim', C.bars(C.countBy(set, function (e) { return e.lavozim; }).sort(function (a, b) { return b.value - a.value; }).slice(0, 10), {}));
    add('Jins', C.donut([{ label: 'Erkak', value: set.filter(function (e) { return e.jins === 'Erkak'; }).length, color: '#4F7FD9' }, { label: 'Ayol', value: set.filter(function (e) { return e.jins === 'Ayol'; }).length, color: '#C2557A' }], { label: 'Jins', centerLabel: 'xodim' }));
    add('Yosh guruhlari', C.columns(AGE_G.map(function (g) { return { label: g[0], value: set.filter(function (e) { return e.tugilgan && HRG.age(e.tugilgan) >= g[1] && HRG.age(e.tugilgan) <= g[2]; }).length }; }), { pctLabels: true, label: 'Yosh guruhlari' }));
    add('Staj guruhlari', C.columns(TEN_G.map(function (g) { return { label: g[0], value: set.filter(function (e) { if (!e.kirgan) return false; var m = tenure(e); return m >= g[1] && m <= g[2]; }).length }; }), { pctLabels: true, label: 'Staj guruhlari' }));
    add('Oilaviy holat', C.donut(['Oilali', 'Oilasiz'].map(function (k) { return { label: k, value: set.filter(function (e) { return e.oilaviy === k; }).length }; }), { label: 'Oilaviy holat', centerLabel: 'xodim' }));
    add('Farzandlar soni', C.columns([0, 1, 2, 3, 4].map(function (n) { return { label: n === 4 ? '4+' : String(n), value: set.filter(function (e) { return n === 4 ? e.farzand >= 4 : e.farzand === n; }).length }; }), { pctLabels: true, label: 'Farzandlar soni' }));
    add('Yashash tumani (top-10)', C.bars(C.countBy(set, function (e) { return (e.tuman || '').split(' — ')[0]; }), { limit: 10 }));
    add('Talabalar', C.donut([{ label: 'Talaba', value: stud, color: '#8E6BD1' }, { label: 'Talaba emas', value: set.length - stud, color: '#C9D1CC' }], { label: 'Talaba', centerLabel: 'xodim' }));
    var forms = C.countBy(set.filter(function (e) { return e.talaba_ha; }), function (e) { var m = /,\s*([^,]+)$/.exec(e.talaba); return m ? m[1].trim().replace(/^./, function (c) { return c.toUpperCase(); }) : 'Noma\'lum'; });
    add("Ta'lim shakli (talabalar)", C.bars(forms, { color: '#8E6BD1' }));
    var smena = set.filter(function (e) { return /smena/i.test(e.vaqt); }).length;
    add('Ish grafigi', C.donut([{ label: 'Standart', value: set.length - smena, color: '#1F7A63' }, { label: 'Smenali', value: smena, color: '#E3A12F' }], { label: 'Ish grafigi', centerLabel: 'xodim' }));
    add('Ish kunlari soni (haftasiga)', C.columns([1, 2, 3, 4, 5, 6, 7].map(function (n) { return { label: n + ' kun', value: set.filter(function (e) { return e.kunlar_soni === n; }).length }; }), { pctLabels: true, label: 'Ish kunlari soni' }));
    var months = HRG.lastMonths(12), byM = {}; base.forEach(function (e) { if (e.kirgan) byM[e.kirgan.slice(0, 7)] = (byM[e.kirgan.slice(0, 7)] || 0) + 1; });
    add('Oylik qabul dinamikasi (12 oy)', C.columns(months.map(function (m) { return { label: m.label, sub: m.label === 'Yan' || m === months[0] ? String(m.year) : '', value: byM[m.key] || 0 }; }), { label: 'Oylik qabul' }), { wide: true, sub: 'Barcha ish holatlari (ketganlar ham hisobga olinadi)' });
  }

  HRG.views['stat-xodim'] = {
    render: function (root, tok) {
      var content = h('div', { class: 'dash-content' }), filtersTxt = function () { return 'Kompaniya: ' + HRG.coName() + ' · Filial: ' + (DF.filial || 'Hammasi') + ' · Ish holati: ' + (DF.holat || 'Hammasi'); };
      var pdf = pdfButton('Xodimlar statistikasi', 'xodimlar-statistikasi', filtersTxt, function () { return content; });
      root.appendChild(HRG.pageHead('Xodimlar statistikasi', 'Xodimlar anketasi asosida', pdf));
      var bar = h('div', { class: 'filters' }); root.appendChild(bar); root.appendChild(content); content.appendChild(HRG.skeleton(5)); pdf.disabled = true;
      HRG.data.get('employees').then(function (emps) {
        if (HRG.stale(tok)) return; pdf.disabled = false;
        var co = HRG.select([{ value: 'all', label: 'Kompaniya: Hammasi' }, { value: 'savod', label: 'Kompaniya: Savod' }, { value: 'avto', label: 'Kompaniya: Avto Akbar' }], HRG.state.company, { 'aria-label': 'Kompaniya', onchange: function (e) { HRG.setCompany(e.target.value); } });
        var fil = emps.filter(function (e) { return HRG.coOk(e.companies); }).map(function (e) { return e.filial; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).sort();
        var fs = HRG.select([{ value: '', label: 'Filial: Hammasi' }].concat(fil.map(function (f) { return { value: f, label: f }; })), DF.filial, { 'aria-label': 'Filial', onchange: function (e) { DF.filial = e.target.value; paint(); } });
        var hs = HRG.select([{ value: '', label: 'Ish holati: Hammasi' }].concat(HRG.state.boot.empStatuses.map(function (s) { return { value: s, label: 'Ish holati: ' + s }; })), DF.holat, { 'aria-label': 'Ish holati', onchange: function (e) { DF.holat = e.target.value; paint(); } });
        bar.appendChild(co); bar.appendChild(fs); bar.appendChild(hs);
        function paint() { HRG.clear(content); empDash(emps, content); }
        paint();
      }, function (e) { if (!HRG.stale(tok)) { HRG.clear(content); content.appendChild(HRG.errBox(e)); } });
    }
  };

  /* ================= REKRUTING STATISTIKASI ================= */
  var STC = { 'Yangi': '#4F7FD9', 'Ishda': '#E3A12F', 'Nomzodlar yuborildi': '#8E6BD1', 'Suhbat bosqichida': '#D9703A', 'Yopildi': '#1F9D55', "To'xtatildi": '#8A939C', 'Bekor qilindi': '#C0392B' };
  var MAIN = ['yangi', 'saralash', 'telefon', 'suhbat', 'sinov', 'taklif', 'qabul'];

  function recDash(vacs, cands, events, content) {
    var kp = h('div', { class: 'kpis' }), g = grid(), T = HRG.today();
    var openV = vacs.filter(HRG.isOpenVac), overdue = openV.filter(function (v) { return v.qolgan_kun != null && v.qolgan_kun < 0; });
    var closeDays = vacs.filter(function (v) { return v.holat === 'Yopildi' && v.yopilgan; }).map(function (v) { return HRG.dayDiff(v.yuborilgan.slice(0, 10), HRG.isoOf(new Date(v.yopilgan))); }).filter(function (x) { return x != null && x >= 0; });
    // har nomzod yetgan eng yuqori asosiy bosqich
    var visited = {}; events.forEach(function (e) { (visited[e.nomzod_id] = visited[e.nomzod_id] || {})[e.ga] = 1; });
    var maxIdx = function (c) { var v = visited[c.id] || {}, m = MAIN.indexOf('yangi'); v[c.bosqich] = 1; MAIN.forEach(function (s, i) { if (v[s] && i > m) m = i; }); return m; };
    var idxs = {}; cands.forEach(function (c) { idxs[c.id] = maxIdx(c); });
    var reached = MAIN.map(function (s, i) { return cands.filter(function (c) { return idxs[c.id] >= i; }).length; });
    var hired = cands.filter(function (c) { return c.bosqich === 'qabul'; }).length, rej = cands.filter(function (c) { return c.bosqich === 'rad'; }).length;
    kp.appendChild(C.kpi("Jami so'rovlar", String(vacs.length), openV.length + ' tasi ochiq'));
    kp.appendChild(C.kpi("Muddati o'tgan", String(overdue.length), 'ochiq so\'rovlar ichida', { tone: overdue.length ? 'bad' : '' }));
    kp.appendChild(C.kpi('Yopish muddati (o\'rtacha)', closeDays.length ? HRG.fmtNum(mean(closeDays)) + ' kun' : '—', closeDays.length ? closeDays.length + ' ta yopilgan so\'rov' : 'ma\'lumot yo\'q'));
    kp.appendChild(C.kpi('Jami nomzod', String(cands.length), cands.filter(function (c) { return c.arxiv; }).length + ' tasi arxivda'));
    kp.appendChild(C.kpi('Ishga qabul', String(hired), 'konversiya ' + HRG.pct(hired, cands.length) + '%'));
    kp.appendChild(C.kpi('Rad etilgan', String(rej), HRG.pct(rej, cands.length) + '%'));
    content.appendChild(kp); content.appendChild(g);
    var add = function (t, b, o) { g.appendChild(C.card(t, b, o)); };
    add("So'rovlar holat bo'yicha", C.bars(C.countBy(vacs, function (v) { return v.holat; }).map(function (x) { x.color = STC[x.label]; return x; }), {}));
    add("So'rovlar kompaniya bo'yicha", C.donut([{ label: 'Savod', value: vacs.filter(function (v) { return v.company === 'savod'; }).length, color: HRG.CO.savod.color }, { label: 'Avto Akbar', value: vacs.filter(function (v) { return v.company === 'avto'; }).length, color: HRG.CO.avto.color }], { centerLabel: "so'rov" }));
    add("So'rovlar filial bo'yicha", C.bars(C.countBy(vacs, function (v) { return v.filial; }), { limit: 8 }));
    add("Nomzodlar bosqichlar bo'yicha (hozir)", C.bars(HRG.state.boot.stages.map(function (s) { return { label: s.label, value: cands.filter(function (c) { return c.bosqich === s.key; }).length, color: HRG.STAGE_COLOR[s.key] }; }), { sort: false, keepZero: false }));
    add('Voronka: bosqichga yetganlar', C.funnel(MAIN.map(function (s, i) { return { label: HRG.stageLabel(s), value: reached[i], conv: i ? HRG.pct(reached[i], reached[i - 1]) : null, color: HRG.STAGE_COLOR[s] }; })), { sub: 'Har bosqichga yetgan nomzodlar. ↳ — oldingi bosqichdan konversiya', wide: true });
    var src = {}; cands.forEach(function (c) { var k = c.manba || "Ko'rsatilmagan"; var o = src[k] = src[k] || { n: 0, iv: 0, q: 0 }; o.n++; if (idxs[c.id] >= 3) o.iv++; if (c.bosqich === 'qabul') o.q++; });
    var srcRows = Object.keys(src).sort(function (a, b) { return src[b].q - src[a].q || src[b].n - src[a].n; }).map(function (k) { return [k, src[k].n, src[k].iv, src[k].q, HRG.pct(src[k].q, src[k].n) + '%']; });
    add('Manbalar samaradorligi', C.table(['Manba', 'Nomzod', 'Suhbatgacha', 'Qabul', 'Konversiya'], srcRows), { sub: 'Konversiya = qabul / nomzod' });
    add("Manbalar bo'yicha nomzodlar", C.bars(C.countBy(cands, function (c) { return c.manba || "Ko'rsatilmagan"; }), {}));
    var ms = {}; cands.forEach(function (c) { var k = c.masul || ''; var o = ms[k] = ms[k] || { n: 0, p: 0, q: 0, r: 0 }; o.n++; if (['qabul', 'zaxira', 'rad'].indexOf(c.bosqich) < 0 && !c.arxiv) o.p++; if (c.bosqich === 'qabul') o.q++; if (c.bosqich === 'rad') o.r++; });
    add("Mas'ul bo'yicha", C.table(["Mas'ul", 'Jami', 'Jarayonda', 'Qabul', 'Rad'], Object.keys(ms).sort(function (a, b) { return ms[b].n - ms[a].n; }).map(function (k) { return [k ? HRG.userName(k) : 'Biriktirilmagan', ms[k].n, ms[k].p, ms[k].q, ms[k].r]; })));
    var months = HRG.lastMonths(12), byM = {}; cands.forEach(function (c) { var k = (c.yaratilgan || '').slice(0, 7); byM[k] = (byM[k] || 0) + 1; });
    add('Oylik yangi nomzodlar (12 oy)', C.columns(months.map(function (m, i) { return { label: m.label, sub: m.label === 'Yan' || i === 0 ? String(m.year) : '', value: byM[m.key] || 0 }; }), { label: 'Oylik yangi nomzodlar' }), { wide: true });
  }

  HRG.views['stat-rekrut'] = {
    render: function (root, tok) {
      var content = h('div', { class: 'dash-content' });
      var pdf = pdfButton('Rekruting statistikasi', 'rekruting-statistikasi', function () { return 'Kompaniya: ' + HRG.coName(); }, function () { return content; });
      root.appendChild(HRG.pageHead('Rekruting statistikasi', "So'rovlar va nomzodlar bo'yicha", pdf));
      var bar = h('div', { class: 'filters' }); root.appendChild(bar); root.appendChild(content); content.appendChild(HRG.skeleton(5)); pdf.disabled = true;
      HRG.data.all(['vacancies', 'candidates', 'events']).then(function (r) {
        if (HRG.stale(tok)) return; pdf.disabled = false;
        bar.appendChild(HRG.select([{ value: 'all', label: 'Kompaniya: Hammasi' }, { value: 'savod', label: 'Kompaniya: Savod' }, { value: 'avto', label: 'Kompaniya: Avto Akbar' }], HRG.state.company, { 'aria-label': 'Kompaniya', onchange: function (e) { HRG.setCompany(e.target.value); } }));
        var vacs = r[0].filter(function (v) { return HRG.coOk(v.company); }), cands = r[1].filter(function (c) { return HRG.coOk(c.kompaniya); });
        HRG.clear(content); recDash(vacs, cands, r[2], content);
      }, function (e) { if (!HRG.stale(tok)) { HRG.clear(content); content.appendChild(HRG.errBox(e)); } });
    }
  };
})();
