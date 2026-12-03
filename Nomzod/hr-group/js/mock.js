/* HR Group — DEMO rejimi (?demo=1): brauzer ichidagi soxta backend. api() bilan bir xil amallar, xayoliy ma'lumotlar.
   Ma'lumotlar sahifa yangilanganda qayta yaratiladi. Haqiqiy tizimga hech narsa yozilmaydi. */
(function () {
  'use strict';
  var HRG = window.HRG;

  var STAGES = [
    { key: 'yangi', label: 'Yangi' }, { key: 'saralash', label: 'Saralash' }, { key: 'telefon', label: 'Telefon suhbat' },
    { key: 'suhbat', label: 'Suhbat' }, { key: 'sinov', label: 'Sinov / stajirovka' }, { key: 'taklif', label: 'Taklif' },
    { key: 'qabul', label: 'Ishga qabul qilindi' }, { key: 'zaxira', label: 'Zaxira' }, { key: 'rad', label: 'Rad etildi' }
  ];
  var SOURCES = ['hh.uz', 'Telegram', 'OLX', 'Instagram', 'Tavsiya', "O'zi keldi", 'Boshqa'];
  var TASK_ST = [{ key: 'qilinadi', label: 'Qilinadi' }, { key: 'jarayonda', label: 'Jarayonda' }, { key: 'tekshiruvda', label: 'Tekshiruvda' }, { key: 'bajarildi', label: 'Bajarildi' }];
  var VAC_ST = ['Yangi', 'Ishda', 'Nomzodlar yuborildi', 'Suhbat bosqichida', 'Yopildi', "To'xtatildi", 'Bekor qilindi'];
  var EMP_ST = ['Faol', "Ta'tilda", 'Dekretda', 'Ishdan ketgan'];
  var PRIOS = ['Past', 'Oddiy', 'Yuqori', 'Shoshilinch'];
  var BR = ['MINOR filiali', 'INTEGRO filiali', 'PARKETSKIY filiali', 'UCHTEPA filiali', 'QORASUV 6 filiali', 'IBN SINO filiali', 'YUNUSOBOD filiali', 'KADISHEVA filiali', 'TTZ filiali', "Yunusobod tumani Bog'ishamol filiali", 'OHUNBOBOYEV filiali', 'SERGELI filiali', "KO'KCHA filiali", 'CHILONZOR 19 filiali', 'QORAQAMISH filiali', 'QATORTOL BOZOR filiali', 'RISIVIY filiali', 'ANGREN filiali', 'Chorsu filiali (IYMAN)', 'Bosh ofis'];
  var POS = {
    savod: ["O'qituvchi", 'Administrator', 'Sotuv menejeri', 'Metodist', 'Farrosh'],
    avto: ['Haydovchilik instruktori', "Nazariya o'qituvchisi", 'Administrator', 'Sotuv menejeri', 'Mexanik']
  };
  var DEPS = {
    savod: [["O'qitish", ["O'qituvchi", 'Metodist']], ['Sotuv', ['Sotuv menejeri']], ['Administratsiya', ['Administrator']], ["Xo'jalik", ['Farrosh']], ['Marketing', ['SMM mutaxassisi']], ['Moliya', ['Buxgalter']]],
    avto: [['Instruktorlik', ['Haydovchilik instruktori']], ['Nazariya', ["Nazariya o'qituvchisi"]], ['Sotuv', ['Sotuv menejeri']], ['Administratsiya', ['Administrator']], ['Texnik xizmat', ['Mexanik']], ['Moliya', ['Buxgalter']]]
  };
  var M = ['Aziz', 'Bobur', 'Jasur', 'Sardor', 'Otabek', 'Dilshod', 'Rustam', 'Anvar', 'Sherzod', 'Javohir', 'Alisher', 'Timur', 'Farrux', "Ulug'bek", 'Behzod', 'Ilhom'];
  var F = ['Dilnoza', 'Madina', 'Nigora', 'Gulnora', 'Malika', 'Shahlo', 'Zilola', 'Nodira', 'Feruza', 'Kamola', 'Sevara', 'Mohira', 'Barno', 'Dildora', 'Lola', 'Munisa'];
  var SN = ['Karim', 'Rahim', 'Yusup', 'Abdullay', 'Tursun', 'Ismoil', 'Said', 'Nazar', 'Mirzay', 'Ali', 'Xolmat', 'Qodir', 'Sobir', 'Hamid', 'Ergash'];
  function surname(rnd, fem) { var s = SN[Math.floor(rnd() * SN.length)]; return s + (/^(Abdullay|Mirzay|Ali)$/.test(s) ? 'ev' : 'ov') + (fem ? 'a' : ''); }
  var DISTR = ['Chilonzor', 'Chilonzor', 'Yunusobod', 'Yunusobod', 'Sergeli', 'Mirobod', 'Olmazor', 'Uchtepa', 'Shayxontohur', 'Yashnobod', 'Mirzo Ulug\'bek', 'Yakkasaroy', 'Bektemir', 'Toshkent viloyati — Zangiota'];
  var TG = ['aziz', 'bobur', 'jasur', 'sardor', 'otabek', 'dilshod', 'rustam', 'anvar'];

  var S = null;
  function rngMaker(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function build() {
    var rnd = rngMaker(20261203), T = HRG.today();
    var pick = function (a) { return a[Math.floor(rnd() * a.length)]; };
    var ri = function (a, b) { return a + Math.floor(rnd() * (b - a + 1)); };
    var dAgo = function (n) { return HRG.addDays(T, -n); };
    var isoT = function (daysAgo, h) { var d = new Date(Date.now() - daysAgo * 864e5); d.setHours(h || ri(9, 17), ri(0, 59), 0, 0); return d.toISOString(); };
    var st = { seq: { cand: 0, task: 0 }, users: [], emps: [], vacs: [], cands: [], hist: [], tasks: [], vachist: [], log: [] };

    st.users = [
      { login: 'ali', ism: 'Ali Zairov', rol: 'admin', faol: true, yaratilgan: isoT(200), oxirgi_kirish: isoT(0) },
      { login: 'hr', ism: 'Malika Karimova', rol: 'hr', faol: true, yaratilgan: isoT(150), oxirgi_kirish: isoT(1) },
      { login: 'dilshod', ism: 'Dilshod Rahimov', rol: 'hr', faol: true, yaratilgan: isoT(120), oxirgi_kirish: isoT(3) },
      { login: 'rekruter', ism: 'Nigora Saidova', rol: 'rekruter', faol: true, yaratilgan: isoT(100), oxirgi_kirish: isoT(0) }
    ];

    // ---- Xodimlar (60) ----
    var curYM = T.slice(0, 7), md = function (iso) { return iso.slice(5); };
    for (var i = 0; i < 60; i++) {
      var female = i % 2 === 1, first = pick(female ? F : M), sn = surname(rnd, female);
      var fio = sn + ' ' + first + ' ' + pick(M) + (female ? ' qizi' : " o'g'li");
      var co = i % 10 === 9 ? ['savod', 'avto'] : (i % 10 < 5 ? ['savod'] : ['avto']);
      var main = co[0], dep = pick(DEPS[main]), pos = pick(dep[1]);
      var age = ri(19, 52); if (rnd() < .45) age = ri(22, 34);
      var birth = (new Date().getFullYear() - age) + '-' + HRG.p2(ri(1, 12)) + '-' + HRG.p2(ri(1, 28));
      var kirgan;
      if (i === 9 || i === 10) kirgan = curYM + '-' + HRG.p2(Math.max(1, Math.min(+T.slice(8), ri(1, 3))));
      else if (i >= 11 && i <= 21) kirgan = HRG.addDays(T, -((i - 10) * 30 + ri(-8, 8)));
      else kirgan = dAgo(ri(14, 70) * 30 + ri(0, 25));
      if (i === 6 || i === 7 || i === 8) kirgan = (+T.slice(0, 4) - (i - 4)) + '-' + curYM.slice(5) + '-' + HRG.p2(ri(1, 25));
      if (i === 3) birth = (+T.slice(0, 4) - ri(24, 40)) + '-' + md(T);
      if (i === 4) birth = (+T.slice(0, 4) - ri(24, 40)) + '-' + md(HRG.addDays(T, 3));
      if (i === 5) birth = (+T.slice(0, 4) - ri(24, 40)) + '-' + md(HRG.addDays(T, 6));
      var marital = rnd() < .55 && age > 24 ? 'Oilali' : 'Oilasiz', kids = marital === 'Oilali' ? pick([0, 1, 1, 2, 2, 3]) : 0;
      var stud = rnd() < .3 && age < 30, form = pick(['Kunduzgi', 'Kechki', 'Sirtqi', 'Masofaviy']);
      var talaba = stud ? 'Ha — ' + pick(['TATU', 'TDIU', 'O\'zMU', 'WIUT', 'TDPU']) + ', ' + ri(1, 4) + '-kurs, ' + form.toLowerCase() : "Yo'q";
      var r = rnd(), nd = r < .5 ? 5 : r < .85 ? 6 : r < .93 ? 7 : r < .97 ? 4 : 3;
      var DAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'], kunlar = DAYS.slice(0, nd).join(', ');
      var smena = rnd() < .15, tel = '90 ' + (100 + i * 7 % 900) + ' ' + HRG.p2((i * 13) % 100) + ' ' + HRG.p2((i * 29 + 11) % 100);
      var raw = tel.replace(/\D/g, '');
      var e = {
        key: raw.slice(-9), num: i + 1, yuborilgan: HRG.addDays(T, -ri(5, 60)), fio: fio, jins: female ? 'Ayol' : 'Erkak', tugilgan: birth,
        telefon: '+998 ' + tel, telegram: rnd() < .6 ? '@' + pick(TG) + '_' + (i + 10) : '—', tuman: pick(DISTR), oilaviy: marital, farzand: kids,
        talaba: talaba, talaba_ha: stud, kompaniya: co.map(function (c) { return c === 'savod' ? "Savod O'quv Markazi" : 'Avto Akbar'; }).join(', '),
        companies: co, filial: pick(BR), bolim: dep[0], lavozim: pos, kirgan: kirgan, kunlar: kunlar, kunlar_soni: nd,
        vaqt: smena ? 'Smenali' : pick(['09:00–18:00', '08:00–17:00', '10:00–19:00']), tushlik: smena ? '—' : pick(['13:00–14:00', '12:00–13:00']),
        grafik: '', forma_holati: 'Yangi', ish_holati: 'Faol', ketgan_sana: '', sabab: '', hr_izohi: ''
      };
      if (i >= 30 && i <= 35) {
        var gone = ri(10, 340);
        e.ish_holati = 'Ishdan ketgan'; e.ketgan_sana = dAgo(gone); e.sabab = pick(["Boshqa ish topdi", "Oilaviy sabab", "O'qishga kirdi", "Ko'chib ketdi"]);
        if (HRG.dayDiff(e.kirgan, e.ketgan_sana) < 60) e.kirgan = HRG.addDays(e.ketgan_sana, -ri(200, 900));
      }
      if (i === 40 || i === 41) e.ish_holati = "Ta'tilda";
      if (i === 42) { e.ish_holati = 'Dekretda'; }
      st.emps.push(e);
    }

    // ---- Vakansiyalar (8) ----
    var VT = [
      ['savod', "O'qituvchi (Ingliz tili)", 2, 2, 'Ishda', 'Yuqori', 3, 12], ['avto', 'Haydovchilik instruktori', 1, -3, 'Nomzodlar yuborildi', 'Shoshilinch', 20, 0],
      ['savod', 'Sotuv menejeri', 3, 1, 'Yangi', 'Oddiy', 2, 0], ['avto', "Nazariya o'qituvchisi", 1, 14, 'Suhbat bosqichida', 'Oddiy', 10, 15],
      ['savod', 'Administrator', 1, -10, 'Yopildi', 'Oddiy', 45, 20], ['avto', 'Administrator', 1, -2, 'Yopildi', 'Yuqori', 30, 10],
      ['savod', 'Metodist', 1, 30, "To'xtatildi", 'Past', 25, 0], ['avto', 'Mexanik', 2, 20, 'Yangi', 'Oddiy', 1, 0]
    ];
    VT.forEach(function (v, i) {
      var company = v[0], created = dAgo(v[6]), id = 'VS-' + String(i + 1).padStart(4, '0'), closedAgo = v[7];
      var holat = v[4], closed = holat === 'Yopildi' || holat === 'Bekor qilindi', deadline = HRG.addDays(T, v[3]);
      var req = pick(['Aziza Yoqubova', 'Sherzod Nazarov', 'Gulchehra Aliyeva', 'Bekzod Ismoilov']);
      var vv = {
        id: id, yuborilgan: new Date(Date.now() - v[6] * 864e5).toISOString(), kompaniya: company === 'savod' ? "Savod o'quv markazi" : 'Avto Akbar avtomaktabi', company: company,
        filial: BR[(i * 3) % BR.length], sorovchi: req, sorovchi_lavozimi: 'Filial menejeri', vakansiya: v[1], soni: v[2],
        sabab: pick(['Yangi o\'rin', "Xodim o'rniga", 'Kengayish']), kim_orniga: i % 2 ? '' : 'Ketgan xodim', bandlik: pick(['To\'liq stavka', 'Yarim stavka']),
        jadval: pick(['Du–Sh 09:00–18:00', 'Du–Ju 08:00–17:00', 'Smenali']), maosh_dan: 3000000 + i * 250000, maosh_gacha: 5000000 + i * 300000,
        vazifalar: "Darslarni o'tkazish, hisobotlarni yuritish, mijozlar bilan ishlash.", tajriba: pick(['1–3 yil', '3–5 yil', 'Talab qilinmaydi']), malumot: pick(["Oliy", "O'rta maxsus"]),
        tillar: pick(["O'zbek, Rus", "O'zbek, Rus, Ingliz"]), qoshimcha: 'Mas\'uliyatli, jamoada ishlay oladigan.', deadline: deadline,
        ustuvorlik: v[5], suhbat: req, izoh: '', holat: holat, masul: pick(['hr', 'dilshod', 'rekruter']), masul_matn: '',
        qolgan_kun: closed ? null : HRG.dayDiff(T, deadline), hr_izohi: i === 1 ? 'Nomzodlar yuborilgan, javob kutilmoqda.' : '', yopilgan: closed ? new Date(Date.now() - closedAgo * 864e5).toISOString() : ''
      };
      st.vacs.push(vv);
      if (closed) st.vachist.push({ vakansiya_id: id, ga: 'Yopildi', vaqt: vv.yopilgan });
    });

    // ---- Nomzodlar (35) ----
    var DIST = { yangi: 6, saralash: 5, telefon: 5, suhbat: 5, sinov: 3, taklif: 2, qabul: 4, zaxira: 2, rad: 3 }, order = STAGES.map(function (s) { return s.key; }), main = order.slice(0, 7), n = 0, ordInStage = {};
    var REJ = ['Maosh mos kelmadi', 'Tajriba yetarli emas', 'Nomzod o\'zi rad etdi', 'Suhbatga kelmadi'];
    order.forEach(function (stage) {
      for (var k = 0; k < DIST[stage]; k++) {
        var fem = rnd() < .55, nm = pick(fem ? F : M) + ' ' + surname(rnd, fem), co2 = rnd() < .5 ? 'savod' : 'avto';
        var vlist = st.vacs.filter(function (v) { return v.company === co2 && v.holat !== 'Bekor qilindi'; }), vac = rnd() < .75 && vlist.length ? pick(vlist) : null;
        var created = ri(2, 290); if (stage === 'yangi') created = ri(0, 6); else if (['saralash','telefon','suhbat','sinov','taklif'].indexOf(stage) >= 0) created = ri(3, 40);
        var id = 'N-' + String(++n).padStart(4, '0'), user = pick(['hr', 'dilshod', 'rekruter']);
        ordInStage[stage] = (ordInStage[stage] || 0) + 1;
        var c = {
          id: id, yaratilgan: isoT(created), yangilangan: isoT(Math.max(0, created - 2)), fio: nm, telefon: '+998 9' + ri(0, 9) + ' ' + ri(100, 999) + ' ' + ri(10, 99) + ' ' + ri(10, 99),
          telegram: rnd() < .5 ? '@' + pick(TG) + ri(10, 99) : '', kompaniya: vac ? vac.company : co2, filial: vac ? vac.filial : pick(BR), vakansiya_id: vac ? vac.id : '',
          lavozim: vac ? vac.vakansiya : pick(POS[co2]), manba: pick(SOURCES), rezyume_link: rnd() < .4 ? 'https://hh.uz/resume/' + ri(100000, 999999) : '', bosqich: stage,
          tartib: ordInStage[stage], baho: rnd() < .3 ? 0 : ri(2, 5), masul: user, maosh_kutilmasi: rnd() < .6 ? HRG.fmtMoney(ri(30, 70) * 100000) : '', izoh: rnd() < .3 ? 'Telefonda ijobiy taassurot qoldirdi.' : '',
          rad_sababi: stage === 'rad' ? pick(REJ) : '', arxiv: false, ishga_chiqish_sana: stage === 'qabul' ? HRG.addDays(T, ri(-20, 14)) : '', bosqich_vaqt: ''
        };
        // tarix: yaratildi -> ... -> joriy bosqich
        var path = ['yangi'], target = stage;
        if (stage === 'zaxira' || stage === 'rad') { var upto = ri(0, 3); target = null; for (var q = 1; q <= upto; q++) path.push(main[q]); path.push(stage); }
        else for (var q2 = 1; q2 <= main.indexOf(stage); q2++) path.push(main[q2]);
        if (stage === 'yangi') path = ['yangi'];
        var t0 = created, step = Math.max(0, Math.floor(created / Math.max(1, path.length)));
        st.hist.push({ vaqt: isoT(t0), nomzod_id: id, login: user, tur: 'yaratildi', dan: '', ga: 'yangi', matn: '' });
        for (var p = 1; p < path.length; p++) {
          t0 = Math.max(0, t0 - Math.max(1, ri(1, step || 1)));
          st.hist.push({ vaqt: isoT(t0), nomzod_id: id, login: user, tur: 'bosqich', dan: path[p - 1], ga: path[p], matn: path[p] === 'rad' ? c.rad_sababi : '' });
        }
        c.bosqich_vaqt = st.hist[st.hist.length - 1].vaqt; c.yangilangan = c.bosqich_vaqt;
        if (rnd() < .3) st.hist.push({ vaqt: isoT(Math.max(0, t0 - 0)), nomzod_id: id, login: user, tur: 'izoh', dan: '', ga: '', matn: 'Qo\'ng\'iroq qilindi, ertaga javob beradi.' });
        st.cands.push(c);
      }
    });
    st.cands[3].arxiv = false;
    st.seq.cand = n;

    // ---- Vazifalar (10) ----
    var TK = [
      ['Yangi xodimlar uchun adaptatsiya rejasi', 'qilinadi', 'hr', 3, 'Yuqori', 'savod', ''], ['Avto Akbar filiallari bo\'yicha shtat jadvali', 'jarayonda', 'dilshod', 6, 'Oddiy', 'avto', ''],
      ['Mehnat shartnomalari shablonini yangilash', 'tekshiruvda', 'hr', 1, 'Yuqori', '', ''], ['Dekabr oyi tabellari', 'qilinadi', 'dilshod', -1, 'Shoshilinch', '', ''],
      ['hh.uz da vakansiyalarni yangilash', 'jarayonda', 'rekruter', 0, 'Oddiy', 'savod', 'VS-0001'], ['Suhbat savollari to\'plami', 'bajarildi', 'rekruter', -5, 'Past', '', ''],
      ['Yillik ta\'til grafigini tuzish', 'qilinadi', 'hr', 20, 'Oddiy', '', ''], ['Xodimlar anketasini to\'ldirmaganlarni eslatish', 'jarayonda', 'hr', 2, 'Yuqori', '', ''],
      ['Instruktor nomzodlar bilan suhbat jadvali', 'qilinadi', 'rekruter', 1, 'Yuqori', 'avto', 'VS-0002'], ['KPI tizimi loyihasi', 'tekshiruvda', 'ali', 10, 'Oddiy', '', '']
    ];
    var ts = {};
    TK.forEach(function (t, i) {
      ts[t[1]] = (ts[t[1]] || 0) + 1;
      st.tasks.push({ id: 'T-' + String(i + 1).padStart(4, '0'), yaratilgan: isoT(10), yangilangan: isoT(1), sarlavha: t[0], tavsif: '', masul: t[2], muddat: HRG.addDays(T, t[3]), ustuvorlik: t[4], kompaniya: t[5], bogliq: t[6], holat: t[1], tartib: ts[t[1]], yaratgan: t[2] === 'rekruter' ? 'rekruter' : 'hr' });
    });
    st.seq.task = TK.length;
    st.log.push({ vaqt: isoT(0), login: 'ali', action: 'login', tafsilot: '' }, { vaqt: isoT(1), login: 'hr', action: 'candidates.move', tafsilot: 'N-0004: Saralash -> Telefon suhbat' }, { vaqt: isoT(2), login: 'rekruter', action: 'candidates.save', tafsilot: 'N-0020 (yangi)' });
    return st;
  }

  /* ---------- Amallar ---------- */
  function fail(code, msg) { var e = new Error(msg); e.code = code; throw e; }
  var HRADM = ['admin', 'hr'], ALL = ['admin', 'hr', 'rekruter'], ADM = ['admin'];
  var ROLE = { login: null, logout: ALL, me: ALL, bootstrap: ALL, sync: ALL, 'candidates.list': ALL, 'candidates.save': ALL, 'candidates.move': ALL, 'candidates.addNote': ALL, 'candidates.history': ALL, 'candidates.events': ALL, 'candidates.archive': ALL, 'candidates.delete': HRADM, 'vacancies.list': ALL, 'vacancies.update': ALL, 'employees.list': HRADM, 'employees.updateStatus': HRADM, 'tasks.list': ALL, 'tasks.save': ALL, 'tasks.move': ALL, 'tasks.delete': ALL, 'users.list': ADM, 'users.add': ADM, 'users.resetPassword': ADM, 'users.update': ADM, 'journal.list': ADM };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var nowIso = function () { return new Date().toISOString(); };
  var pubU = function (u) { return { login: u.login, ism: u.ism, rol: u.rol, faol: u.faol, yaratilgan: u.yaratilgan, oxirgi_kirish: u.oxirgi_kirish }; };
  var userBy = function (l) { return S.users.filter(function (u) { return u.login === l; })[0]; };
  var stageOk = function (k) { return STAGES.some(function (s) { return s.key === k; }); };
  function logA(u, action, d) { S.log.push({ vaqt: nowIso(), login: u ? u.login : '', action: action, tafsilot: d || '' }); }
  function rndPass() { var a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < 10; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
  function vacOut(v) {
    var counts = { total: 0 };
    S.cands.forEach(function (c) { if (c.vakansiya_id === v.id && !c.arxiv) { counts.total++; counts[c.bosqich] = (counts[c.bosqich] || 0) + 1; } });
    var o = clone(v); o.nomzodlar = counts; return o;
  }
  function taskVisible(u, t) { return u.rol !== 'rekruter' || t.masul === u.login || t.yaratgan === u.login; }

  var H = {
    login: function (u, p) {
      var l = String(p.login || '').toLowerCase(); if (l === 'admin') l = 'ali'; if (l === 'rekruter' || l === 'hr') { /* ok */ }
      var user = userBy(l);
      if (!user) fail('BAD_LOGIN', "Demo: login topilmadi (ali, hr, dilshod yoki rekruter).");
      if (!user.faol) fail('INACTIVE', 'Hisob faol emas. Administratorga murojaat qiling.');
      user.oxirgi_kirish = nowIso(); logA(user, 'login', '');
      var out = { token: 'demo-' + user.login, user: pubU(user) };
      if (p.sync === true) out.sync = H.sync(user, p);
      return out;
    },
    logout: function () { return true; },
    me: function (u) { return { user: pubU(u) }; },
    bootstrap: function (u) {
      var o = {
        user: pubU(u), stages: STAGES, sources: SOURCES, taskStatuses: TASK_ST, vacancyStatuses: VAC_ST, empStatuses: EMP_ST, priorities: PRIOS,
        lists: { companies: [{ id: 'savod', name: "Savod o'quv markazi", branches: BR }, { id: 'avto', name: 'Avto Akbar avtomaktabi', branches: BR }], positions: POS },
        users: S.users.filter(function (x) { return x.faol; }).map(function (x) { return { login: x.login, ism: x.ism, rol: x.rol }; })
      };
      if (u.rol === 'admin') o.links = [{ name: 'Xodimlar anketasi', url: '#demo' }, { name: "Vakansiya so'rovlari", url: '#demo' }, { name: 'HR Group platformasi', url: '#demo' }];
      return o;
    },
    // Bitta so'rovda hamma narsa (server aSync_ bilan bir xil shakl; rekruter xodimlarni olmaydi)
    sync: function (u) {
      var o = { serverTime: nowIso(), bootstrap: H.bootstrap(u), candidates: H['candidates.list'](u), events: H['candidates.events'](u), vacancies: H['vacancies.list'](u), tasks: H['tasks.list'](u) };
      if (HRADM.indexOf(u.rol) >= 0) o.employees = H['employees.list'](u);
      return o;
    },
    'candidates.list': function () { return clone(S.cands); },
    'candidates.save': function (u, p) {
      var d = p.candidate || p, fio = String(d.fio || '').trim();
      if (fio.length < 2) fail('BAD_REQUEST', 'F.I.Sh kiritilmagan.');
      if (['savod', 'avto'].indexOf(d.kompaniya) < 0) fail('BAD_REQUEST', 'Kompaniyani tanlang.');
      var tg = String(d.telegram || '').replace(/^@+/, '').trim();
      if (tg && !/^[A-Za-z0-9_]{3,32}$/.test(tg)) fail('BAD_REQUEST', "Telegram noto'g'ri.");
      var link = String(d.rezyume_link || '').trim();
      if (link && !/^https?:\/\/\S+$/i.test(link)) fail('BAD_REQUEST', 'Rezyume havolasi http:// yoki https:// bilan boshlanishi kerak.');
      var f = {
        fio: fio, telefon: String(d.telefon || '').trim(), telegram: tg ? '@' + tg : '', kompaniya: d.kompaniya, filial: String(d.filial || '').trim(), vakansiya_id: d.vakansiya_id || '',
        lavozim: String(d.lavozim || '').trim(), manba: d.manba || '', rezyume_link: link, baho: Math.max(0, Math.min(5, +d.baho || 0)), masul: d.masul || '',
        maosh_kutilmasi: String(d.maosh_kutilmasi || '').trim(), izoh: String(d.izoh || '').trim(), rad_sababi: String(d.rad_sababi || '').trim()
      };
      var c, k;
      if (d.id) {
        c = S.cands.filter(function (x) { return x.id === d.id; })[0]; if (!c) fail('NOT_FOUND', 'Nomzod topilmadi.');
        var ch = []; for (k in f) if (String(c[k]) !== String(f[k]) && !(c[k] === 0 && f[k] === 0)) ch.push(k);
        for (k in f) c[k] = f[k];
        if (d.ishga_chiqish_sana !== undefined) c.ishga_chiqish_sana = d.ishga_chiqish_sana;
        c.yangilangan = nowIso();
        if (ch.length) S.hist.push({ vaqt: nowIso(), nomzod_id: c.id, login: u.login, tur: 'tahrir', dan: '', ga: '', matn: ch.join(', ') });
        logA(u, 'candidates.save', c.id + ' ' + fio);
        return clone(c);
      }
      var stage = stageOk(d.bosqich) ? d.bosqich : 'yangi';
      c = Object.assign({ id: 'N-' + String(++S.seq.cand).padStart(4, '0'), yaratilgan: nowIso(), yangilangan: nowIso(), bosqich: stage, arxiv: false, ishga_chiqish_sana: '', bosqich_vaqt: nowIso() }, f);
      var col = S.cands.filter(function (x) { return x.bosqich === stage && !x.arxiv; }); c.tartib = col.length + 1;
      S.cands.push(c);
      var ev0 = { vaqt: nowIso(), nomzod_id: c.id, login: u.login, tur: 'yaratildi', dan: '', ga: stage, matn: '' };
      S.hist.push(ev0);
      logA(u, 'candidates.save', c.id + ' ' + fio + ' (yangi)');
      var res0 = clone(c); res0.events = [clone(ev0)]; return res0;
    },
    'candidates.move': function (u, p) {
      if (!stageOk(p.bosqich)) fail('BAD_REQUEST', "Bosqich noto'g'ri.");
      var c = S.cands.filter(function (x) { return x.id === p.id; })[0]; if (!c) fail('NOT_FOUND', 'Nomzod topilmadi.');
      var from = c.bosqich, to = p.bosqich, changed = from !== to, reason = String(p.rad_sababi || '').trim();
      if (to === 'rad' && changed && !reason) fail('BAD_REQUEST', 'Rad etish sababini kiriting.');
      if (to === 'qabul' && changed && !p.ishga_chiqish_sana) fail('BAD_REQUEST', 'Ishga chiqish sanasini kiriting.');
      if (changed) { c.bosqich = to; c.bosqich_vaqt = nowIso(); if (to === 'rad') c.rad_sababi = reason; if (to === 'qabul') c.ishga_chiqish_sana = p.ishga_chiqish_sana; }
      c.yangilangan = nowIso();
      var col = S.cands.filter(function (x) { return x.bosqich === to && !x.arxiv && x !== c; }).sort(function (a, b) { return a.tartib - b.tartib; });
      var idx = p.tartib == null ? col.length : Math.max(0, Math.min(col.length, Math.floor(p.tartib)));
      var before = {}; col.forEach(function (x) { before[x.id] = x.tartib; });
      col.splice(idx, 0, c); col.forEach(function (x, i) { x.tartib = i + 1; });
      var evs = [];
      if (changed) {
        var ev1 = { vaqt: nowIso(), nomzod_id: c.id, login: u.login, tur: 'bosqich', dan: from, ga: to, matn: to === 'rad' ? reason : (to === 'qabul' ? 'Ishga chiqish: ' + p.ishga_chiqish_sana : '') };
        S.hist.push(ev1); evs.push(clone(ev1));
        logA(u, 'candidates.move', c.id + ': ' + from + ' -> ' + to);
      }
      var mv = clone(c); mv.events = evs;
      mv.changed = col.filter(function (x) { return x !== c && before[x.id] !== x.tartib; }).map(clone);
      return mv;
    },
    'candidates.addNote': function (u, p) {
      var m = String(p.matn || '').trim(); if (!m) fail('BAD_REQUEST', "Izoh bo'sh.");
      var evn = { vaqt: nowIso(), nomzod_id: p.id, login: u.login, tur: 'izoh', dan: '', ga: '', matn: m }; S.hist.push(evn); return clone(evn);
    },
    'candidates.history': function (u, p) { return clone(S.hist.filter(function (h) { return h.nomzod_id === p.id; }).sort(function (a, b) { return a.vaqt < b.vaqt ? 1 : -1; })); },
    'candidates.events': function () { return clone(S.hist.filter(function (h) { return h.tur === 'bosqich' || h.tur === 'yaratildi'; })); },
    'candidates.archive': function (u, p) {
      var c = S.cands.filter(function (x) { return x.id === p.id; })[0]; if (!c) fail('NOT_FOUND', 'Nomzod topilmadi.');
      c.arxiv = !!p.arxiv; S.hist.push({ vaqt: nowIso(), nomzod_id: c.id, login: u.login, tur: 'arxiv', dan: '', ga: '', matn: p.arxiv ? 'Arxivga olindi' : 'Arxivdan chiqarildi' }); return clone(c);
    },
    'candidates.delete': function (u, p) { var n = S.cands.length; S.cands = S.cands.filter(function (x) { return x.id !== p.id; }); if (n === S.cands.length) fail('NOT_FOUND', 'Nomzod topilmadi.'); return true; },
    'vacancies.list': function () { return S.vacs.map(vacOut).reverse(); },
    'vacancies.update': function (u, p) {
      var v = S.vacs.filter(function (x) { return x.id === p.id; })[0]; if (!v) fail('NOT_FOUND', "So'rov topilmadi.");
      if (p.holat !== undefined) {
        if (VAC_ST.indexOf(p.holat) < 0) fail('BAD_REQUEST', "Holat noto'g'ri.");
        if (v.holat !== p.holat) { S.vachist.push({ vakansiya_id: v.id, ga: p.holat, vaqt: nowIso() }); v.holat = p.holat; v.yopilgan = p.holat === 'Yopildi' ? nowIso() : ''; }
        v.qolgan_kun = (v.holat === 'Yopildi' || v.holat === 'Bekor qilindi') ? null : HRG.dayDiff(HRG.today(), v.deadline);
      }
      if (p.masul !== undefined) v.masul = p.masul;
      if (p.hr_izohi !== undefined) v.hr_izohi = String(p.hr_izohi);
      logA(u, 'vacancies.update', v.id); return vacOut(v);
    },
    'employees.list': function () { return clone(S.emps); },
    'employees.updateStatus': function (u, p) {
      var e = S.emps.filter(function (x) { return x.key === p.key; })[0]; if (!e) fail('NOT_FOUND', 'Xodim topilmadi.');
      if (EMP_ST.indexOf(p.ish_holati) < 0) fail('BAD_REQUEST', "Ish holati noto'g'ri.");
      if (p.ish_holati === 'Ishdan ketgan' && !p.ketgan_sana) fail('BAD_REQUEST', 'Ketgan sanani kiriting.');
      e.ish_holati = p.ish_holati; e.ketgan_sana = p.ish_holati === 'Ishdan ketgan' ? p.ketgan_sana : ''; e.sabab = p.sabab || ''; e.hr_izohi = p.hr_izohi || '';
      logA(u, 'employees.updateStatus', e.key + ' -> ' + e.ish_holati);
      return clone(e);                      // to'liq xodim yozuvi (eski 5 maydon ham ichida)
    },
    'tasks.list': function (u) { return clone(S.tasks.filter(function (t) { return taskVisible(u, t); })); },
    'tasks.save': function (u, p) {
      var d = p.task || p, title = String(d.sarlavha || '').trim(); if (title.length < 2) fail('BAD_REQUEST', 'Sarlavhani kiriting.');
      var f = { sarlavha: title, tavsif: d.tavsif || '', masul: d.masul || '', muddat: d.muddat || '', ustuvorlik: PRIOS.indexOf(d.ustuvorlik) >= 0 ? d.ustuvorlik : 'Oddiy', kompaniya: d.kompaniya || '', bogliq: d.bogliq || '' };
      var t;
      if (d.id) { t = S.tasks.filter(function (x) { return x.id === d.id; })[0]; if (!t) fail('NOT_FOUND', 'Vazifa topilmadi.'); if (!taskVisible(u, t)) fail('FORBIDDEN', "Bu vazifani o'zgartirishga ruxsat yo'q."); Object.assign(t, f); t.yangilangan = nowIso(); return clone(t); }
      var st = TASK_ST.some(function (s) { return s.key === d.holat; }) ? d.holat : 'qilinadi';
      t = Object.assign({ id: 'T-' + String(++S.seq.task).padStart(4, '0'), yaratilgan: nowIso(), yangilangan: nowIso(), holat: st, yaratgan: u.login, tartib: S.tasks.filter(function (x) { return x.holat === st; }).length + 1 }, f);
      S.tasks.push(t); logA(u, 'tasks.save', t.id); return clone(t);
    },
    'tasks.move': function (u, p) {
      var t = S.tasks.filter(function (x) { return x.id === p.id; })[0]; if (!t) fail('NOT_FOUND', 'Vazifa topilmadi.');
      if (!taskVisible(u, t)) fail('FORBIDDEN', "Bu vazifani o'zgartirishga ruxsat yo'q.");
      if (!TASK_ST.some(function (s) { return s.key === p.holat; })) fail('BAD_REQUEST', "Holat noto'g'ri.");
      t.holat = p.holat;
      var col = S.tasks.filter(function (x) { return x.holat === p.holat && x !== t; }).sort(function (a, b) { return a.tartib - b.tartib; });
      var idx = p.tartib == null ? col.length : Math.max(0, Math.min(col.length, Math.floor(p.tartib)));
      var before = {}; col.forEach(function (x) { before[x.id] = x.tartib; });
      col.splice(idx, 0, t); col.forEach(function (x, i) { x.tartib = i + 1; });
      var mv = clone(t); mv.changed = col.filter(function (x) { return x !== t && before[x.id] !== x.tartib && taskVisible(u, x); }).map(clone);
      return mv;
    },
    'tasks.delete': function (u, p) {
      var t = S.tasks.filter(function (x) { return x.id === p.id; })[0]; if (!t) fail('NOT_FOUND', 'Vazifa topilmadi.');
      if (!taskVisible(u, t)) fail('FORBIDDEN', "Bu vazifani o'chirishga ruxsat yo'q.");
      S.tasks = S.tasks.filter(function (x) { return x !== t; }); return true;
    },
    'users.list': function () { return clone(S.users.map(pubU)); },
    'users.add': function (u, p) {
      var l = String(p.login || '').trim().toLowerCase();
      if (!/^[a-z0-9_.]{3,30}$/.test(l)) fail('BAD_REQUEST', 'Login 3–30 ta belgi: kichik lotin harflari, raqam, nuqta yoki _.');
      if (userBy(l)) fail('BAD_REQUEST', 'Bunday login mavjud.');
      if (String(p.ism || '').trim().length < 2) fail('BAD_REQUEST', 'Ismni kiriting.');
      if (ALL.indexOf(p.rol) < 0) fail('BAD_REQUEST', "Rol noto'g'ri.");
      S.users.push({ login: l, ism: p.ism.trim(), rol: p.rol, faol: true, yaratilgan: nowIso(), oxirgi_kirish: '' });
      logA(u, 'users.add', l); return { login: l, parol: rndPass() };
    },
    'users.resetPassword': function (u, p) { var x = userBy(p.login); if (!x) fail('NOT_FOUND', 'Foydalanuvchi topilmadi.'); logA(u, 'users.resetPassword', x.login); return { login: x.login, parol: rndPass() }; },
    'users.update': function (u, p) {
      var x = userBy(p.login); if (!x) fail('NOT_FOUND', 'Foydalanuvchi topilmadi.');
      if (p.rol !== undefined) { if (x.login === u.login && p.rol !== x.rol) fail('BAD_REQUEST', "O'z rolingizni o'zgartira olmaysiz."); x.rol = p.rol; }
      if (p.faol !== undefined) { if (x.login === u.login && !p.faol) fail('BAD_REQUEST', "O'zingizni o'chira olmaysiz."); x.faol = !!p.faol; }
      logA(u, 'users.update', x.login); return pubU(x);
    },
    'journal.list': function (u, p) { return clone(S.log.slice(-(p.limit || 200)).reverse()); }
  };

  // Apps Script kechikishini taqlid qiladi (~1.5 s). ?lat=NNN bilan o'zgartiriladi (testlar uchun).
  var latM = /[?&]lat=(\d+)/.exec(location.search), LAT = latM ? +latM[1] : 1500;
  HRG.mock = {
    latency: LAT, calls: [],
    call: function (action, payload, token) {
      HRG.mock.calls.push({ action: action, force: !!(payload && payload.force), at: Math.round(performance.now()) });
      return new Promise(function (res, rej) {
        setTimeout(function () {
          try {
            if (!S) S = build();
            if (!H[action]) fail('BAD_REQUEST', "Noma'lum amal.");
            var user = null;
            if (action !== 'login') {
              var login = /^demo-(.+)$/.exec(token || ''); user = login && userBy(login[1]);
              if (!user || !user.faol) fail('UNAUTH', 'Sessiya tugagan. Qaytadan kiring.');
              if (ROLE[action].indexOf(user.rol) < 0) fail('FORBIDDEN', "Bu amal uchun ruxsatingiz yo'q.");
            }
            res(H[action](user, payload || {}));
          } catch (e) { rej(e); }
        }, LAT);
      });
    }
  };
})();
