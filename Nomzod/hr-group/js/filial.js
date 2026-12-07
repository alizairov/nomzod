/* HR Group — filiallar: UMUMIY ro'yxat (Tashkiliy tuzilma > Filiallar) va matnni filialga moslashtirgich (resolver).
   Platformadagi har qanday filial matni (nomzod, vakansiya so'rovi, xodim, eNPS, lavozim) shu orqali umumiy ro'yxatdagi filialga bog'lanadi.
   Qoida (serverdagi orgNameKey_/orgFilKey_/orgFilialResolve_ bilan BIR XIL bo'lishi shart): nom kaliti HRG.nameKey —
   kichik harf; kirill -> lotin (o'zbek/rus); tutuq belgilari ʻʼ`´’‘'" olib tashlanadi; NFD va diakritikalar olib tashlanadi (ö -> o);
   harf/raqamdan boshqa hammasi bo'shliq, tokenlarga bo'linadi va tokenlar BO'SHLIQSIZ qo'shiladi («Avto instruktor» == «Avtoinstruktor»).
   Filial kaliti: shu tokenlardan «filial/filiali» olib tashlanadi. Nomi yoki muqobil nomlaridan biriga teng bo'lsa moslashadi.
   Ro'yxat manbai: HRG.data 'orgFil' (org.view bilan), aks holda bootstrap.filiallar (faol filiallar, ruxsat talab qilinmaydi). */
(function () {
  'use strict';
  var HRG = window.HRG = window.HRG || {};
  var F = HRG.filial = {};

  // Umumiy nom kaliti (lavozim, bo'lim, filial uchun). Serverdagi orgNameTokens_/orgNameKey_ ning aynan nusxasi.
  var CYR = { 'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'ғ': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'j', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'қ': 'q', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ў': 'o', 'ф': 'f', 'х': 'x', 'ҳ': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sh', 'ъ': '', 'ы': 'i', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya', 'і': 'i', 'ө': 'o', 'ү': 'u', 'ң': 'ng', 'ә': 'a' };
  HRG.nameTokens = function (s) {
    var t = String(s == null ? '' : s).toLowerCase();
    t = t.replace(/[\u0400-\u04FF]/g, function (c) { return CYR.hasOwnProperty(c) ? CYR[c] : c; });
    t = t.replace(/[\u02BB\u02BC`\u00B4\u2019\u2018'"]/g, '');
    try { t = t.normalize('NFD'); } catch (e) { }
    t = t.replace(/[\u0300-\u036f]/g, '');
    return t.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
  };
  HRG.nameKey = function (s) { return HRG.nameTokens(s).join(''); };
  var cache = { sig: null, map: null };

  F.TURI = { filial: 'Filial', bosh_ofis: 'Bosh ofis', avtodrom: 'Avtodrom', boshqa: 'Boshqa' };
  F.norm = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/[ʻʼ`´’‘]/g, "'").replace(/\s+/g, ' ').trim(); };
  F.key = function (s) { return HRG.nameTokens(s).filter(function (t) { return t !== 'filial' && t !== 'filiali'; }).join(''); };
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
  // Lavozim / bo'lim moslashtirgichi (xodim anketasidagi matn -> tuzilmadagi yozuv). Serverdagi orgNameIx_ bilan BIR XIL tartib:
  // faol yozuvning asosiy nomi, faol yozuvning muqobil nomi, so'ng nofaollar; har guruhda birinchi yozuv ustun. Kalit: kompaniya + nomning umumiy kaliti (HRG.nameKey).
  // Umumiy yozuv (kompaniyalar: savod+avto) har ikkala kompaniya kaliti bilan kiradi. Bo'limda `faol` yo'q (hammasi faol).
  var nameIx = {};
  function nameIndex(kind) {
    var list = HRG.data && HRG.data.list ? HRG.data.list(kind === 'lavozim' ? 'orgLav' : 'orgBol') : [];
    var sig = list.map(function (r) { return r.id + '~' + r.nomi + '~' + F.aliases(r).join('~') + '~' + (r.faol === false ? 0 : 1) + '~' + F.cos(r).join(','); }).join('|');
    if (nameIx[kind] && nameIx[kind].sig === sig) return nameIx[kind].map;
    var map = {};
    function put(r, k) { if (!k) return; F.cos(r).forEach(function (c) { var key = c + '|' + k; if (!map[key]) map[key] = r; }); }
    var on = list.filter(function (r) { return kind !== 'lavozim' || r.faol !== false; }), off = list.filter(function (r) { return on.indexOf(r) < 0; });
    [on, off].forEach(function (grp) {
      grp.forEach(function (r) { put(r, HRG.nameKey(r.nomi)); });
      grp.forEach(function (r) { F.aliases(r).forEach(function (a) { put(r, HRG.nameKey(a)); }); });
    });
    nameIx[kind] = { sig: sig, map: map };
    return map;
  }
  // kind: 'lavozim' | 'bolim' | 'filial'; co — kompaniya kaliti (filial uchun e'tiborga olinmaydi). Qaytaradi: yozuv yoki null.
  F.resolveName = function (kind, co, text) {
    if (kind === 'filial') return F.resolve(text);
    var k = HRG.nameKey(text);
    return k ? (nameIndex(kind)[co + '|' + k] || null) : null;
  };
  // Matn -> filial (obyekt) yoki null
  F.resolve = function (text, list) { var k = F.key(text); return k ? (index(list || F.all())[k] || null) : null; };
  // Ko'rsatish uchun: moslashsa joriy nom, aks holda asl matn
  F.display = function (text, list) { var raw = String(text == null ? '' : text).trim(); if (!raw) return raw; var f = F.resolve(raw, list); return f ? f.nomi : raw; };
})();
