/* AI hisobotni nomzod kartasi ichida chizadi. Ma'lumot: lead_analysis.report_json (maydonlar assets/analiz/tayyorla.py da tekshiriladi).
   Matn faqat textContent orqali chiqadi, raqamlar tozalanadi. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', conv = String;
  function mk(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = conv(x); return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function num(v, a, b) { v = Number(v); if (!isFinite(v)) v = a; return Math.max(a, Math.min(b, v)); }
  function arr(v) { return Array.isArray(v) ? v.filter(function (x) { return x && typeof x === 'object'; }).slice(0, 40) : []; }
  function uz(v) { return String(v).replace('.', ','); }
  function ming(v) { return String(Math.round(Number(v) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function rang(b) { return b >= 4 ? 'ok' : b >= 3 ? 'warn' : 'bad'; }
  function tur(t) { return t === 'ok' || t === 'warn' || t === 'bad' ? t : 'na'; }
  function jami(m, k) { return Math.round(m.reduce(function (a, r) { return a + num(r.vazn, 0, 100) * num(r[k], 0, 5) / 5; }, 0)); }
  function sec(title, sub, cls) { var s = mk('section', 'air__s ' + (cls || '')); add(s, mk('h3', '', title), sub ? mk('p', 'air__sub', sub) : null); return s; }
  function meter(b) {
    b = num(b, 0, 5);
    var m = mk('div', 'air__m'), t = mk('div', 'air__tr'), i = mk('i', 'air__f air__f--' + rang(b));
    i.style.width = b / 5 * 100 + '%'; t.appendChild(i);
    return add(m, t, mk('b', '', uz(b)));
  }
  function ring(ball) {
    var C = 2 * Math.PI * 52, s = document.createElementNS(NS, 'svg'), w = mk('div', 'air__ring air__c--' + rang(ball / 20));
    s.setAttribute('viewBox', '0 0 120 120'); s.setAttribute('aria-hidden', 'true');
    ['air__bg', 'air__fg'].forEach(function (c, i) {
      var o = document.createElementNS(NS, 'circle');
      o.setAttribute('class', c); o.setAttribute('cx', 60); o.setAttribute('cy', 60); o.setAttribute('r', 52);
      if (i) { o.setAttribute('stroke-dasharray', C * ball / 100 + ' ' + C); o.setAttribute('transform', 'rotate(-90 60 60)'); }
      s.appendChild(o);
    });
    w.setAttribute('role', 'img'); w.setAttribute('aria-label', 'Ball: ' + ball + ' / 100');
    return add(w, s, mk('b', '', ball));
  }
  function list(tag, a) { var l = mk(tag, 'air__l'); a.forEach(function (r) { var e = mk('li'); add(e, mk('b', '', r.nom), document.createTextNode(' ' + conv(r.izoh || ''))); l.appendChild(e); }); return l; }
  var HOLAT = { mos: ['Mos', 'ok'], qisman: ['Qisman', 'warn'], mos_emas: ['Mos emas', 'bad'], nomalum: ['Aniqlash kerak', 'na'] };

  function valid(h) { return !!(h && typeof h === 'object' && h.qaror && arr(h.mezonlar).length); }
  function render(h, o) {
    conv = (o && o.conv) || String;
    var R = mk('div', 'air'), m = arr(h.mezonlar), s, g;

    s = mk('section', 'air__s air__top');
    add(s, mk('span', 'air__pill air__c--' + tur(h.qaror.tur), h.qaror.matn), mk('p', 'air__lead', h.xulosa),
      mk('p', 'air__sub', [h.kompaniya, h.manba, h.sana].filter(Boolean).join(' · ')));
    R.appendChild(s);

    g = mk('div', 'air__g');
    add(g, add(mk('section', 'air__s'), mk('h3', '', 'Umumiy moslik'), ring(num(jami(m, 'baho'), 0, 100)), mk('p', 'air__sub', "100 dan. AI bahosi, aniq o'lchov emas.")));
    add(g, add(mk('section', 'air__s'), mk('h3', '', "Suhbatdan keyin"),
      mk('p', 'air__big air__c--ok', jami(m, 'yuqori')), mk('p', '', h.yuqori_izoh), mk('p', 'air__big air__c--bad', jami(m, 'past')), mk('p', '', h.past_izoh)));
    arr(h.korsatkichlar).slice(0, 2).forEach(function (k) { add(g, add(mk('section', 'air__s'), mk('h3', '', k.nom), mk('p', 'air__big air__c--' + tur(k.tur), k.qiymat), mk('p', 'air__sub', k.izoh))); });
    R.appendChild(g);

    var t = h.topilma;
    if (t && typeof t === 'object') {
      s = sec(t.sarlavha, '', 'air__s--key'); g = mk('div', 'air__g air__g--2');
      [t.chap, t.ong].forEach(function (x) { if (x) add(g, add(mk('div', 'air__box'), mk('h4', '', x.nom), mk('p', '', x.matn))); });
      R.appendChild(add(s, g, mk('p', '', t.izoh)));
    }
    var f = h.kompaniya_mosligi;
    if (f && arr(f.bandlar).length) {
      s = add(sec('Kompaniyaga moslik'), mk('p', '', f.xulosa));
      arr(f.bandlar).forEach(function (r) {
        var st = (Object.prototype.hasOwnProperty.call(HOLAT, r.holat) && HOLAT[r.holat]) || HOLAT.nomalum;
        add(s, add(mk('div', 'air__fit'), add(mk('div'), mk('b', '', r.nom), mk('p', '', r.izoh), r.manba ? mk('small', '', 'Asos: ' + r.manba) : null), mk('span', 'air__tag air__c--' + st[1], st[0])));
      });
      R.appendChild(s);
    }
    s = sec("Talablar bo'yicha moslik", "Baho 5 dan. Vazni katta mezon ballga ko'proq ta'sir qiladi.");
    m.forEach(function (r) { add(s, add(mk('div', 'air__row'), add(mk('div'), mk('b', '', r.nom), mk('small', '', r.izoh)), add(mk('div'), meter(r.baho), mk('small', '', 'Vazni ' + num(r.vazn, 0, 100) + '%')))); });
    R.appendChild(s);

    g = mk('div', 'air__g air__g--2');
    if (arr(h.kuchli).length) add(g, add(sec('Kuchli tomonlari', '', 'air__s--ok'), list('ul', arr(h.kuchli))));
    if (arr(h.xavflar).length) add(g, add(sec('Xavflar', '', 'air__s--bad'), list('ul', arr(h.xavflar))));
    R.appendChild(g);

    var y = arr(h.yol);
    if (y.length) {
      var turlar = []; y.forEach(function (r) { if (turlar.indexOf(r.tur) < 0) turlar.push(r.tur); });
      s = sec("Ish yo'li", h.yol_izoh); g = mk('div', 'air__key');
      turlar.slice(0, 5).forEach(function (x, i) { add(g, add(mk('span'), mk('i', 'air__t' + i), document.createTextNode(conv(x)))); });
      add(s, g);
      y.forEach(function (r) {
        var oy = Math.round(num(r.oy, 0, 900)), a = Math.floor(oy / 12), b = oy % 12;
        add(s, add(mk('div', 'air__job air__b' + Math.min(4, turlar.indexOf(r.tur))), mk('span', 'air__when', r.davr), add(mk('div'), mk('b', '', r.lavozim), mk('small', '', r.joy)),
          mk('span', 'air__dur', [a ? a + ' yil' : '', b ? b + ' oy' : ''].filter(Boolean).join(' ') || '—')));
      });
      R.appendChild(s);
    }
    g = mk('div', 'air__g air__g--2');
    var p = h.maosh, q = p && arr(p.qatorlar);
    if (q && q.length) {
      var mx = Math.max.apply(null, q.map(function (r) { return num(r.gacha, 0, 1e12); })) * 1.06 || 1;
      s = sec('Maosh', 'Oyiga, ' + (p.valyuta || ''));
      q.forEach(function (r) {
        var b = num(r.gacha, 0, 1e12), a = num(r.dan, 0, b), i = mk('i', 'air__f air__f--' + tur(r.tur)), tr = mk('div', 'air__tr air__tr--pay');
        i.style.left = a / mx * 100 + '%'; i.style.width = (b - a) / mx * 100 + '%'; tr.appendChild(i);
        add(s, add(mk('div', 'air__pay'), add(mk('div'), mk('span', '', r.nom), mk('b', '', (a ? ming(a) + '–' : '') + ming(b))), tr));
      });
      add(g, add(s, mk('p', '', p.izoh)));
    }
    var x = h.test, z = x && arr(x.qatorlar);
    if (z && z.length) {
      s = sec('Xarakter testi', "5 dan. Nomzodning o'z bahosi.");
      z.forEach(function (r) { add(s, add(mk('div', 'air__row'), mk('span', '', r.nom), meter(r.ball))); });
      add(g, add(s, mk('p', '', x.izoh)));
    }
    if (g.childNodes.length) R.appendChild(g);

    if (arr(h.savollar).length) {
      s = sec('Suhbatda beriladigan savollar');
      arr(h.savollar).forEach(function (r, i) { add(s, add(mk('div', 'air__q'), mk('b', '', (i + 1) + '. ' + r.savol), mk('p', '', r.izoh))); });
      R.appendChild(s);
    }
    if (arr(h.tavsiya).length) R.appendChild(add(sec('Tavsiya'), list('ol', arr(h.tavsiya))));
    return R;
  }
  window.NomzodHisobot = { render: render, valid: valid };
})();
