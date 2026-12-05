/* HR Group — filiallar: UMUMIY ro'yxat (Tashkiliy tuzilma > Filiallar) va matnni filialga moslashtirgich (resolver).
   Platformadagi har qanday filial matni (nomzod, vakansiya so'rovi, xodim, eNPS, lavozim) shu orqali umumiy ro'yxatdagi filialga bog'lanadi.
   Qoida (serverdagi orgFilKey_/orgFilialResolve_ bilan BIR XIL bo'lishi shart): katta-kichik harf, ortiqcha bo'shliq va tutuq belgisi farqsiz;
   «filial/filiali» so'zi e'tiborga olinmaydi; nomi yoki muqobil nomlaridan biriga teng bo'lsa moslashadi.
   Ro'yxat manbai: HRG.data 'orgFil' (org.view bilan), aks holda bootstrap.filiallar (faol filiallar, ruxsat talab qilinmaydi). */
(function () {
  'use strict';
  var HRG = window.HRG = window.HRG || {};
  var F = HRG.filial = {};
  var cache = { sig: null, map: null };

  F.TURI = { filial: 'Filial', bosh_ofis: 'Bosh ofis', avtodrom: 'Avtodrom', boshqa: 'Boshqa' };
  F.norm = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/[ʻʼ`´’‘]/g, "'").replace(/\s+/g, ' ').trim(); };
  F.key = function (s) { return F.norm(s).replace(/\bfilial(i)?\b/g, ' ').replace(/\s+/g, ' ').trim(); };
  F.aliases = function (f) {
    var a = f && (f.muqobil_nomlar || f.muqobil) || [];
    if (!Array.isArray(a)) a = String(a).split(/[\n|]/);
    return a.map(function (x) { return String(x).replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  };
  F.cos = function (f) { var c = f && f.kompaniyalar || []; return Array.isArray(c) ? c : String(c).split(',').map(function (x) { return x.trim(); }); };
  F.has = function (f, co) { return !co || F.cos(f).indexOf(co) >= 0; };
  // Joriy ro'yxat (tartib bo'yicha). Faolsizlar ham kiradi (orgFil dan); bootstrap faqat faollarni beradi.
  F.all = function () {
    var l = HRG.data && HRG.data.list ? HRG.data.list('orgFil') : [];
    if (l && l.length) return l.slice().sort(function (a, b) { return (a.tartib || 0) - (b.tartib || 0); });
    return (HRG.state && HRG.state.boot && HRG.state.boot.filiallar) || [];
  };
  F.active = function (co, list) { return (list || F.all()).filter(function (f) { return f.faol !== false && F.has(f, co); }); };
  function index(list) {
    var sig = list.map(function (f) { return f.nomi + '~' + F.aliases(f).join('~'); }).join('|');
    if (cache.sig === sig && cache.list === list.length) return cache.map;
    var map = {};
    list.forEach(function (f) { var k = F.key(f.nomi); if (k && !map[k]) map[k] = f; });          // asosiy nomlar ustun turadi
    list.forEach(function (f) { F.aliases(f).forEach(function (a) { var k = F.key(a); if (k && !map[k]) map[k] = f; }); });
    cache = { sig: sig, map: map, list: list.length };
    return map;
  }
  // Matn -> filial (obyekt) yoki null
  F.resolve = function (text, list) { var k = F.key(text); return k ? (index(list || F.all())[k] || null) : null; };
  // Ko'rsatish uchun: moslashsa joriy nom, aks holda asl matn
  F.display = function (text, list) { var raw = String(text == null ? '' : text).trim(); if (!raw) return raw; var f = F.resolve(raw, list); return f ? f.nomi : raw; };
})();
