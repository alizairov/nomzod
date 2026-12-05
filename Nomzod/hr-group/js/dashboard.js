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

  /* ---- Cross-filter: istalgan qator / ustun / donut bo'lagi bosilsa, qolgan hamma ko'rsatkichlar shu tanlovga moslashadi.
     Har bir grafik o'z tanlovini hisobga olmaydi (variantlari ko'rinib turadi, tanlangani ajralib turadi), qolgan tanlovlarni hisobga oladi. */
  var XF = {};   // { o'lcham_id: kalit }
  var N = C.norm;
  function coKey(e) { return e.companies.length > 1 ? 'both' : e.companies[0]; }
  function talimShakli(e) { var m = /,\s*([^,]+)$/.exec(e.talaba || ''); return m ? m[1].trim().replace(/^./, function (c) { return c.toUpperCase(); }) : 'Noma\'lum'; }
  function ageG(e) { if (!e.tugilgan) return null; var a = HRG.age(e.tugilgan); for (var i = 0; i < AGE_G.length; i++) if (a >= AGE_G[i][1] && a <= AGE_G[i][2]) return AGE_G[i][0]; return null; }
  function tenG(e) { if (!e.kirgan) return null; var m = tenure(e); for (var i = 0; i < TEN_G.length; i++) if (m >= TEN_G[i][1] && m <= TEN_G[i][2]) return TEN_G[i][0]; return null; }
  var DIMS = {
    kompaniya: { t: 'Kompaniya', v: coKey, lab: function (k) { return { savod: 'Savod', avto: 'Avto Akbar', both: 'Ikkalasida' }[k] || k; } },
    filial: { t: 'Filial', v: function (e) { return e.filial; } },
    bolim: { t: "Bo'lim", v: function (e) { return N(e.bolim); } },
    lavozim: { t: 'Lavozim', v: function (e) { return N(e.lavozim); } },
    jins: { t: 'Jins', v: function (e) { return e.jins; } },
    yosh: { t: 'Yosh', v: ageG },
    staj: { t: 'Staj', v: tenG },
    oilaviy: { t: 'Oilaviy holat', v: function (e) { return e.oilaviy; } },
    farzand: { t: 'Farzandlar', v: function (e) { return e.farzand == null || e.farzand === '' ? null : (e.farzand >= 4 ? '4+' : String(e.farzand)); } },
    tuman: { t: 'Tuman', v: function (e) { return N((e.tuman || '').split(' — ')[0]); } },
    talaba: { t: 'Talaba', v: function (e) { return e.talaba_ha ? 'Talaba' : 'Talaba emas'; } },
    talim: { t: "Ta'lim shakli", v: function (e) { return e.talaba_ha ? talimShakli(e) : null; } },
    grafik: { t: 'Ish grafigi', v: function (e) { return /smena/i.test(e.vaqt || '') ? 'Smenali' : 'Standart'; } },
    kunlar: { t: 'Ish kunlari', v: function (e) { return e.kunlar_soni ? String(e.kunlar_soni) : null; }, lab: function (k) { return k + ' kun'; } },
    qabul: { t: 'Qabul oyi', v: function (e) { return e.kirgan ? e.kirgan.slice(0, 7) : null; }, lab: function (k) { return HRG.MONTHS[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4); } }
  };
  // except: shu o'lchamdan tashqari barcha tanlovlar qo'llanadi
  function xf(list, except) {
    var ks = Object.keys(XF).filter(function (d) { return d !== except && DIMS[d]; });
    if (!ks.length) return list;
    return list.filter(function (e) { for (var i = 0; i < ks.length; i++) if (String(DIMS[ks[i]].v(e)) !== String(XF[ks[i]])) return false; return true; });
  }
  var xfLabels = {};   // tanlangan kalitning ko'rinadigan nomi (chiplar uchun)
  function xfText() { return Object.keys(XF).map(function (d) { return DIMS[d].t + ': ' + (xfLabels[d] || (DIMS[d].lab ? DIMS[d].lab(XF[d]) : XF[d])); }).join(' · '); }

  function empDash(emps, content, repaint) {
    var T = HRG.today(), yearAgo = HRG.addDays(T, -365);
    var base0 = emps.filter(function (e) { return HRG.coOk(e.companies) && (!DF.filial || e.filial === DF.filial); });
    var set0 = base0.filter(function (e) { return !DF.holat || e.ish_holati === DF.holat; });
    var base = xf(base0), set = xf(set0);
    function toggle(d, label) { return function (k) { if (String(XF[d]) === String(k)) { delete XF[d]; delete xfLabels[d]; } else { XF[d] = k; xfLabels[d] = label ? label(k) : null; } repaint(); }; }
    // o: grafik variantlari; d — o'lcham; items ichidan nomini topish uchun
    function po(d, items, o) {
      o = o || {}; o.active = XF[d] != null ? XF[d] : null;
      o.onPick = toggle(d, function (k) { var f = (items || []).filter(function (x) { return String(x.key) === String(k); })[0]; return f ? f.label : null; });
      return o;
    }
    // chiplar paneli
    var ks = Object.keys(XF);
    var chipsBar = h('div', { class: 'xf-bar' + (ks.length ? '' : ' empty') });
    if (ks.length) {
      chipsBar.appendChild(h('span', { class: 'xf-t', text: 'Tanlangan:' }));
      ks.forEach(function (d) {
        var b = h('button', { type: 'button', class: 'xf-chip', title: 'Olib tashlash', onclick: function () { delete XF[d]; delete xfLabels[d]; repaint(); } },
          h('span', { text: DIMS[d].t + ': ' }), h('b', { text: xfLabels[d] || (DIMS[d].lab ? DIMS[d].lab(XF[d]) : XF[d]) }), h('i', { text: '×', 'aria-hidden': 'true' }));
        chipsBar.appendChild(b);
      });
      chipsBar.appendChild(HRG.btn('Hammasini tozalash', 'ghost sm', function () { XF = {}; xfLabels = {}; repaint(); }));
    } else chipsBar.appendChild(h('span', { class: 'muted', text: "Maslahat: istalgan qator, ustun yoki diagramma bo'lagini bosing — qolgan ko'rsatkichlar shu tanlovga moslashadi. Qayta bossangiz bekor bo'ladi." }));
    content.appendChild(chipsBar);

    var kp = h('div', { class: 'kpis' }), g = grid();
    var only = function (k, L) { L = L || set; return L.filter(function (e) { return e.companies.length === 1 && e.companies[0] === k; }).length; };
    var both = set.filter(function (e) { return e.companies.length > 1; }).length;
    var ages = set.filter(function (e) { return e.tugilgan; }).map(function (e) { return HRG.age(e.tugilgan); }), tens = set.filter(function (e) { return e.kirgan; }).map(tenure);
    var stud = set.filter(function (e) { return e.talaba_ha; }).length;
    var hired = base.filter(function (e) { return e.kirgan && e.kirgan.slice(0, 7) === T.slice(0, 7); }).length;
    var left12 = base.filter(function (e) { return e.ish_holati === 'Ishdan ketgan' && e.ketgan_sana && e.ketgan_sana >= yearAgo; }).length;
    var endHC = base.filter(function (e) { return e.ish_holati !== 'Ishdan ketgan'; }).length;
    var startHC = base.filter(function (e) { return e.kirgan && e.kirgan <= yearAgo && (e.ish_holati !== 'Ishdan ketgan' || !e.ketgan_sana || e.ketgan_sana > yearAgo); }).length;
    var avgHC = (startHC + endHC) / 2, turn = avgHC ? Math.round(left12 / avgHC * 1000) / 10 : null;
    kp.appendChild(C.kpi('Jami xodim', String(set.length), ks.length ? 'tanlov bo\'yicha · jami ' + set0.length + ' dan' : (DF.holat ? 'holat: ' + DF.holat : 'barcha holatlar')));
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
    var S_ = function (d) { return xf(set0, d); };   // shu grafik uchun to'plam (o'z tanlovisiz)
    var it, L;

    L = S_('kompaniya'); it = [{ label: 'Savod', key: 'savod', value: only('savod', L), color: HRG.CO.savod.color }, { label: 'Avto Akbar', key: 'avto', value: only('avto', L), color: HRG.CO.avto.color }, { label: 'Ikkalasida', key: 'both', value: L.filter(function (e) { return e.companies.length > 1; }).length, color: '#8A939C' }];
    add('Kompaniya bo\'yicha', C.donut(it, po('kompaniya', it, { label: 'Kompaniya', centerLabel: 'xodim' })), { sub: sub });
    it = C.countBy(S_('filial'), function (e) { return e.filial; });
    add('Filial bo\'yicha', C.bars(it, po('filial', it, { limit: 14 })), { sub: it.length + ' ta filial', wide: it.length > 8 });
    it = C.countBy(S_('bolim'), function (e) { return e.bolim; }, N);
    add("Bo'lim bo'yicha", C.bars(it, po('bolim', it, { limit: 10 })));
    it = C.countBy(S_('lavozim'), function (e) { return e.lavozim; }, N).sort(function (a, b) { return b.value - a.value; });
    if (XF.lavozim != null && !it.slice(0, 10).some(function (x) { return x.key === XF.lavozim; })) { var sel = it.filter(function (x) { return x.key === XF.lavozim; })[0]; it = it.slice(0, 9); if (sel) it.push(sel); } else it = it.slice(0, 10);
    add('Top-10 lavozim', C.bars(it, po('lavozim', it, {})));
    L = S_('jins'); it = [{ label: 'Erkak', key: 'Erkak', value: L.filter(function (e) { return e.jins === 'Erkak'; }).length, color: '#4F7FD9' }, { label: 'Ayol', key: 'Ayol', value: L.filter(function (e) { return e.jins === 'Ayol'; }).length, color: '#C2557A' }];
    add('Jins', C.donut(it, po('jins', it, { label: 'Jins', centerLabel: 'xodim' })));
    L = S_('yosh'); it = AGE_G.map(function (a) { return { label: a[0], key: a[0], value: L.filter(function (e) { return ageG(e) === a[0]; }).length }; });
    add('Yosh guruhlari', C.columns(it, po('yosh', it, { pctLabels: true, label: 'Yosh guruhlari' })));
    L = S_('staj'); it = TEN_G.map(function (a) { return { label: a[0], key: a[0], value: L.filter(function (e) { return tenG(e) === a[0]; }).length }; });
    add('Staj guruhlari', C.columns(it, po('staj', it, { pctLabels: true, label: 'Staj guruhlari' })));
    L = S_('oilaviy'); it = ['Oilali', 'Oilasiz'].map(function (k) { return { label: k, key: k, value: L.filter(function (e) { return e.oilaviy === k; }).length }; });
    add('Oilaviy holat', C.donut(it, po('oilaviy', it, { label: 'Oilaviy holat', centerLabel: 'xodim' })));
    L = S_('farzand'); it = ['0', '1', '2', '3', '4+'].map(function (k) { return { label: k, key: k, value: L.filter(function (e) { return DIMS.farzand.v(e) === k; }).length }; });
    add('Farzandlar soni', C.columns(it, po('farzand', it, { pctLabels: true, label: 'Farzandlar soni' })));
    it = C.countBy(S_('tuman'), function (e) { return (e.tuman || '').split(' — ')[0]; }, N);
    add('Yashash tumani (top-10)', C.bars(it, po('tuman', it, { limit: 10 })));
    L = S_('talaba'); var st = L.filter(function (e) { return e.talaba_ha; }).length;
    it = [{ label: 'Talaba', key: 'Talaba', value: st, color: '#8E6BD1' }, { label: 'Talaba emas', key: 'Talaba emas', value: L.length - st, color: '#C9D1CC' }];
    add('Talabalar', C.donut(it, po('talaba', it, { label: 'Talaba', centerLabel: 'xodim' })));
    it = C.countBy(S_('talim').filter(function (e) { return e.talaba_ha; }), talimShakli);
    add("Ta'lim shakli (talabalar)", C.bars(it, po('talim', it, { color: '#8E6BD1' })));
    L = S_('grafik'); var sm = L.filter(function (e) { return /smena/i.test(e.vaqt || ''); }).length;
    it = [{ label: 'Standart', key: 'Standart', value: L.length - sm, color: '#1F7A63' }, { label: 'Smenali', key: 'Smenali', value: sm, color: '#E3A12F' }];
    add('Ish grafigi', C.donut(it, po('grafik', it, { label: 'Ish grafigi', centerLabel: 'xodim' })));
    L = S_('kunlar'); it = [1, 2, 3, 4, 5, 6, 7].map(function (n) { return { label: n + ' kun', key: String(n), value: L.filter(function (e) { return e.kunlar_soni === n; }).length }; });
    add('Ish kunlari soni (haftasiga)', C.columns(it, po('kunlar', it, { pctLabels: true, label: 'Ish kunlari soni' })));
    var months = HRG.lastMonths(12), byM = {}; xf(base0, 'qabul').forEach(function (e) { if (e.kirgan) byM[e.kirgan.slice(0, 7)] = (byM[e.kirgan.slice(0, 7)] || 0) + 1; });
    it = months.map(function (m) { return { label: m.label, key: m.key, sub: m.label === 'Yan' || m === months[0] ? String(m.year) : '', value: byM[m.key] || 0 }; });
    add('Oylik qabul dinamikasi (12 oy)', C.columns(it, po('qabul', it, { label: 'Oylik qabul' })), { wide: true, sub: 'Barcha ish holatlari (ketganlar ham hisobga olinadi)' });
  }

  HRG.views['stat-xodim'] = {
    render: function (root, tok) {
      var content = h('div', { class: 'dash-content' }), filtersTxt = function () { return 'Kompaniya: ' + HRG.coName() + ' · Filial: ' + (DF.filial || 'Hammasi') + ' · Ish holati: ' + (DF.holat || 'Hammasi') + (Object.keys(XF).length ? ' · ' + xfText() : ''); };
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
        function paint() { var y = window.scrollY, hh = content.offsetHeight; content.style.minHeight = hh + 'px'; HRG.clear(content); empDash(emps, content, paint); content.style.minHeight = ''; window.scrollTo(0, y); }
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
