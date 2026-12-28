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
  var SEED_FIL = (window.HRG_ORG_SEED && window.HRG_ORG_SEED.filiallar) || [];
  var BR = SEED_FIL.map(function (f) { return f.nomi; });   // HAQIQIY filial nomlari (umumiy ro'yxat bilan bir xil)
  function BRC(co) { return SEED_FIL.filter(function (f) { return f.kompaniyalar.indexOf(co) >= 0; }).map(function (f) { return f.nomi; }); }
  // Demoda matnlar ba'zan boshqacha yozilgan (kichik harf, «filiali»siz) — resolver ularni umumiy ro'yxatdagi nomga moslashtirib ko'rsatadi
  function brVar(rnd, n) { var r = rnd(); return r < .18 ? n.replace(/\s*\bfiliali\b\s*/i, ' ').trim() : (r < .3 ? n.toLowerCase() : n); }
  var POS = {
    savod: ["O'qituvchi", 'Administrator', 'Sotuv menejeri', 'Metodist', 'Farrosh'],
    avto: ['Haydovchilik instruktori', "Nazariya o'qituvchisi", 'Administrator', 'Sotuv menejeri', 'Mexanik']
  };
  // Bo'lim va lavozim nomlari tuzilmadagi (org-seed.js) nomlar bilan bir xil; anketadagi xatolar (VAR_*) keyinroq qo'shiladi
  var DEPS = {
    savod: [["O'quv bo'limi", ["Arab tili o'qituvchisi", "Hamshiralik o'qituvchisi"]], ["O'quv bo'limi", ["Arab tili o'qituvchisi"]], ["Ma'muriyat", ['Administrator']], ["Ma'muriyat", ['Buxgalter']], ['Marketing', ['SMM mutaxassisi']], ["O'quv bo'limi", ["Hamshiralik o'qituvchisi"]]],
    avto: [["O'quv bo'limi", ['Instruktor']], ["O'quv bo'limi", ["Nazariya o'qituvchisi"]], ["Sotuv bo'limi", ['Sotuv menejeri']], ["Ma'muriyat", ['Administrator']], ['Filiallar boshqaruvi', ['Filial menejeri']], ["Ma'muriyat", ['Buxgalter']]]
  };
  // Xodimlar anketasidagi (xodimlar o'zlari yozgan) xato/boshqacha yozilishlar — demo uchun. Ba'zilari tuzilmadagi muqobil nomlarda bor (moslashadi), ba'zilari yo'q (⚠ moslanmagan)
  var VAR_LAV = { 'Administrator': ['Adminstrator', 'ADMISTRATOR', 'Админстратор', 'admin'], 'Instruktor': ['Avto instruktor', 'Avtoinstruktor', 'Инуструктр'], 'Sotuv menejeri': ['Sotuv manejeri', 'Call operatr'], 'Buxgalter': ['Buhgalter'] };
  var VAR_BOL = { "O'quv bo'limi": ['Oquv bolimi', "O'quv bo’limi", 'укув булими'], "Sotuv bo'limi": ['Sotuv bolimi', 'SOTUV BOLIMI', 'Sotuv boʻlimi'], "Ma'muriyat": ['Mamuriyat', 'Administratsiya'] };
  // Demo tuzilmaga qo'shiladigan muqobil nomlar (kompaniya|nom -> [...]); VAR_* dagi ba'zi yozilishlar ataylab bu yerda yo'q
  var DEMO_ALIAS = {
    lav: { "avto|Administrator": ['Adminstrator', 'Admistrator', 'Админстратор', 'admin'], 'avto|Instruktor': ['Avtoinstruktor', 'Avto instruktor', 'Инуструктр'], 'avto|Sotuv menejeri': ['Sotuv manejeri'], 'savod|Administrator': ['Adminstrator', 'Admistrator', 'Админстратор', 'admin'], 'savod|Buxgalter': ['Buhgalter'], 'avto|Buxgalter': ['Buhgalter'] },
    bol: { "avto|O'quv bo'limi": ['Oquv bolimi', 'Ukuv bulimi'], "savod|O'quv bo'limi": ['Oquv bolimi', 'Ukuv bulimi'], "avto|Sotuv bo'limi": ['Sotuv bolimi'], "avto|Ma'muriyat": ['Mamuriyat'], "savod|Ma'muriyat": ['Mamuriyat'] },
    fil: { 'Avtodrom': ['Aftadrom', 'Автодром'] }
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
      { login: 'rekruter', ism: 'Nigora Saidova', rol: 'rekruter', faol: true, yaratilgan: isoT(100), oxirgi_kirish: isoT(0) },
      // Rahbariyat (demo): Ta'sischi — ikkala kompaniya; Bosh direktor — bitta kompaniyaga biriktirilgan (kompaniya)
      { login: 'founder', ism: "Ta'sischi (demo)", rol: 'founder', kompaniya: '', faol: true, yaratilgan: isoT(90), oxirgi_kirish: isoT(2) },
      { login: 'ceo-savod', ism: 'Savod direktori (demo)', rol: 'ceo', kompaniya: 'savod', faol: true, yaratilgan: isoT(90), oxirgi_kirish: isoT(2) },
      { login: 'ceo-avto', ism: 'Avto Akbar direktori (demo)', rol: 'ceo', kompaniya: 'avto', faol: true, yaratilgan: isoT(90), oxirgi_kirish: isoT(3) }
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
        companies: co, filial: brVar(rnd, pick(BRC(main))), bolim: dep[0], lavozim: pos, kirgan: kirgan, kunlar: kunlar, kunlar_soni: nd,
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
    // Anketadagi xatolar (rnd ishlatilmaydi: boshqa demo ma'lumotlar o'zgarmasin). e.filial/bolim/lavozim — anketada yozilgani (asl); standart nom serverda (mockda empView) hisoblanadi.
    st.emps.forEach(function (e, i) {
      var lv = VAR_LAV[e.lavozim], bv = VAR_BOL[e.bolim];
      if (lv && i % 3 !== 2) e.lavozim = lv[i % lv.length];
      if (bv && i % 3 === 1) e.bolim = bv[i % bv.length];
      if (i % 11 === 4 && /Avtodrom/.test(e.filial)) e.filial = 'Автодром';
    });
    var firstAvto = st.emps.filter(function (e) { return e.companies[0] === 'avto' && e.ish_holati === 'Faol'; });
    ['OHUNBOBOYEV filiali', 'ohunboboyev filiali', 'Ohunboboyev'].forEach(function (f, k) { if (firstAvto[k]) firstAvto[k].filial = f; });   // Oxunboboyev: fakt 3 (limit 2 — «limitdan oshgan» namunasi)
    var sav = st.emps.filter(function (e) { return e.companies[0] === 'savod' && e.ish_holati === 'Faol' && e.companies.length === 1; });
    if (sav[1]) { sav[1].lavozim = 'Ustoz'; sav[1].bolim = 'Sotuv bolimi'; }   // tuzilmada yo'q lavozim va bo'lim (moslanmagan)
    if (sav[3]) sav[3].filial = 'sampi';                                         // tuzilmada yo'q filial
    if (firstAvto[4]) firstAvto[4].lavozim = 'Instruktr';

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
        filial: brVar(rnd, BRC(company)[(i * 3) % BRC(company).length]), sorovchi: req, sorovchi_lavozimi: 'Filial menejeri', vakansiya: v[1], soni: v[2],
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
          telegram: rnd() < .5 ? '@' + pick(TG) + ri(10, 99) : '', kompaniya: vac ? vac.company : co2, filial: vac ? vac.filial : brVar(rnd, pick(BRC(co2))), vakansiya_id: vac ? vac.id : '',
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
    st.ob = obBuild2(obBuild(T), T); obDemoPlans(st.ob, T);
    st.ly = lyBuild(T);
    st.org = null;   // Tashkiliy tuzilma: demo xodimlar va onboarding shablonlari tayyor bo'lgach (orgBuild) quriladi
    aiSeed(st); intSeed(st);
    st.huquq = initHuquq();
    st.enps = enpsBuild(rnd);
    return st;
  }


  /* ---------- eNPS (demo): serverdagi aEnps_ bilan bir xil shakl — ID/Sana yo'q, kichik filial almashtirilgan, izohlar aralash ---------- */
  var EN_LK = [[3.9, .5], [3.7, .4], [3.4, .5], [3.8, .4], [4.0, .7], [3.5, .8], [3.9, .7], [3.6, .8], [2.4, 1.0], [3.2, .6], [2.9, .8], [4.2, .5], [4.0, .6], [3.9, .6], [3.7, .5],
    [2.6, 1.0], [2.9, .9], [3.0, .8], [3.3, .8], [3.5, .9], [3.3, .6], [3.8, .9], [3.4, .6], [3.6, .4]];   // [asosiy ball, eNPS bilan bog'liqlik kuchi]
  var EN_BLK = [['Maosh past', 5], ['Maosh kechikadi', 1], ["Ish yuklamasi ko'p", 3], ['Ish grafigi noqulay', 2], ['Rahbar munosabati', 2], ['Jamoadagi muhit', 1], ["O'sish imkoni yo'q", 4], ["O'qish/trening yo'q", 2], ['Vazifalar noaniq', 1.5], ['Jihoz va sharoit', 2], ["Ma'lumot yetib kelmaydi", 1.5], ['Jarima/mukofot adolatsiz', 2], ['Ortiqcha byurokratiya', 1], ['Boshqa', .5]];
  var EN_RET = [['Maosh', 3], ['Jamoa', 4], ['Rahbarim', 2], ['Ishning mazmuni', 3], ["O'sish imkoni", 1.5], ['Barqarorlik', 2.5], ['Uyga yaqinligi', 2], ['Qulay grafik', 2], ["Kompaniya obro'si", 1.5], ["Hozircha boshqa variant yo'q", 1.5], ['Boshqa', .3]];
  var EN_COM = [
    ['reason', 'Promoter', 'savod', "Jamoamiz juda ahil, rahbarim doim yordam beradi."], ['reason', 'Promoter', 'savod', "O'quvchilar bilan ishlash menga zavq beradi, o'sish imkoniyati ham bor."],
    ['reason', 'Promoter', 'savod', "Maosh o'z vaqtida beriladi va ishimga hurmat bor."], ['reason', 'Promoter', 'avto', "Instruktorlar jamoasi samimiy, mashinalar yaxshi holatda."],
    ['reason', 'Passiv', 'savod', "Hammasi yomon emas, lekin maosh bozordagidan biroz past."], ['reason', 'Passiv', 'savod', "Ish yaxshi, ammo rivojlanish uchun trening yetishmaydi."],
    ['reason', 'Passiv', 'avto', "Grafik ba'zan oxirgi kunda o'zgaradi, shu qiyin."], ['reason', 'Detractor', 'savod', "Maosh mehnatimga mos emas, bonus tizimi tushunarsiz."],
    ['reason', 'Detractor', 'savod', "Yuklama juda katta, dam olish kunlari ham ishlashga to'g'ri keladi."], ['reason', 'Detractor', 'avto', "Mashinalar tez-tez buziladi, ta'mirlashni uzoq kutamiz."],
    ['reason', 'Detractor', 'avto', "Rahbariyat fikrimizni eshitmaydi, o'zgarish bo'lmayapti."], ['reason', 'Detractor', 'avto', "Maosh kechikadi, jarimalar adolatsiz."],
    ['change', 'Detractor', 'savod', "Maosh tizimini shaffof qiling va ish natijasiga bog'lang."], ['change', 'Passiv', 'avto', "Filialda isitish va jihozlarni yangilash kerak."],
    ['change', 'Passiv', 'savod', "Rahbarlar bilan oyiga bir marta ochiq uchrashuv o'tkazilsa yaxshi bo'lardi."], ['change', 'Detractor', 'avto', "Mashg'ulot grafigini kamida bir hafta oldin e'lon qiling."],
    ['keep', 'Promoter', 'savod', "Jamoadagi samimiy muhitni saqlab qoling."], ['keep', 'Passiv', 'avto', "Maoshning o'z vaqtida berilishi — eng yaxshi tomoni."],
    ['keep', 'Promoter', 'savod', "Ustozlar uchun o'tkaziladigan treninglarni to'xtatmang."], ['unfair', 'Detractor', 'avto', "Bir xil ishga turli odamlarga turlicha bonus beriladi."],
    ['unfair', 'Detractor', 'avto', "Jarima sababi tushuntirilmaydi, faqat maoshdan ushlab qolinadi."], ['extra', 'Passiv', 'savod', "So'rovnoma uchun rahmat, natijalar asosida haqiqatan o'zgarish bo'lsin."],
    ['extra', 'Promoter', 'savod', "Yangi kelganlar uchun ustoz biriktirish zarur."], ['blockers', 'Detractor', 'savod', "Dars materiallari kech beriladi."], ['retainers', 'Passiv', 'avto', "Bolalarimning maktabiga yaqinligi."]];
  function enpsBuild(rnd) {
    var pickW = function (list, skip) {   // [[qiymat, vazn]] dan vazn bo'yicha tanlash
      var tot = 0, i; list.forEach(function (x) { if (!skip || skip.indexOf(x[0]) < 0) tot += x[1]; });
      var r = rnd() * tot;
      for (i = 0; i < list.length; i++) { if (skip && skip.indexOf(list[i][0]) >= 0) continue; r -= list[i][1]; if (r <= 0) return list[i][0]; }
      return list[0][0];
    };
    var ri = function (a, b) { return a + Math.floor(rnd() * (b - a + 1)); };
    // [davr, kompaniya, Promoter, Passiv, Detractor, filiallar [[nom, soni]]]
    var SAV = [['CHILONZOR 19 filiali', 11], ['YUNUSOBOD filiali', 10], ['SERGELI filiali', 8], ['minor filiali', 5], ["Aytmaslikni afzal ko'raman", 5], ['UCHTEPA filiali', 1]];
    var AVT = [['CHILONZOR 19 filiali', 10], ['YUNUSOBOD filiali', 8], ["KO'KCHA filiali", 6], ['angren filiali', 3], ["Aytmaslikni afzal ko'raman", 3]];
    var PLAN = [['2026-Q3', 'savod', 14, 14, 12, SAV], ['2026-Q3', 'avto', 6, 13, 11, AVT], ['2026-Q4', 'savod', 17, 12, 11, SAV], ['2026-Q4', 'avto', 8, 13, 9, AVT]];
    var STAY = { Promoter: [['Albatta', .6], ['Ehtimol ha', .35], ['Bilmayman', .05]], Passiv: [['Albatta', .2], ['Ehtimol ha', .4], ['Bilmayman', .3], ["Ehtimol yo'q", .1]], Detractor: [['Ehtimol ha', .1], ['Bilmayman', .25], ["Ehtimol yo'q", .35], ["Yo'q", .3]] };
    var JOB = { Promoter: [["Yo'q", .85], ["Ba'zan o'ylayman", .15]], Passiv: [["Yo'q", .55], ["Ba'zan o'ylayman", .35], ['Faol qidiryapman', .1]], Detractor: [["Yo'q", .2], ["Ba'zan o'ylayman", .45], ['Faol qidiryapman', .35]] };
    var UNF = function (cat) { var p = { Promoter: .01, Passiv: .08, Detractor: .3 }[cat]; var r = rnd(); return r < p ? 'Ha' : (r < p + .05 ? 'Aytishni xohlamayman' : "Yo'q"); };
    var rows = [];
    PLAN.forEach(function (pl) {
      var cats = []; ['Promoter', 'Passiv', 'Detractor'].forEach(function (c, k) { for (var i = 0; i < pl[2 + k]; i++) cats.push(c); });
      var br = []; pl[5].forEach(function (b) { for (var i = 0; i < b[1]; i++) br.push(b[0]); });
      cats.sort(function () { return rnd() - .5; }); br.sort(function () { return rnd() - .5; });
      cats.forEach(function (cat, idx) {
        var enps = cat === 'Promoter' ? (rnd() < .55 ? 9 : 10) : cat === 'Passiv' ? (rnd() < .5 ? 7 : 8) : pickW([[2, .5], [3, 1], [4, 1.5], [5, 2.5], [6, 3]]);
        var snps = cat === 'Promoter' ? ri(8, 10) : cat === 'Passiv' ? ri(6, 9) : ri(3, 8);
        var eff = cat === 'Promoter' ? .6 : cat === 'Detractor' ? -.9 : 0, off = (pl[1] === 'avto' ? -.25 : 0) + (pl[0] === '2026-Q3' ? -.15 : 0);
        var likert = EN_LK.map(function (b) {
          if (rnd() < .05) return null;
          return Math.max(1, Math.min(5, Math.round(b[0] + eff * b[1] + off + (rnd() - .5) * 1.5)));
        });
        var blockers = [], retainers = [], k, nb;
        if (cat === 'Promoter' && rnd() < .35) blockers = ['Hech narsa xalaqit bermaydi'];
        else { nb = cat === 'Promoter' ? ri(0, 2) : cat === 'Passiv' ? ri(1, 3) : ri(2, 4); for (k = 0; k < nb; k++) blockers.push(pickW(EN_BLK, blockers)); }
        var nr = ri(1, 3); for (k = 0; k < nr; k++) retainers.push(pickW(EN_RET, retainers));
        rows.push({ davr: pl[0], kompaniya: pl[1], filial: br[idx], enps: enps, xizmatNps: rnd() < .04 ? null : snps, stay: pickW(STAY[cat]), job: pickW(JOB[cat]), likert: likert, blockers: blockers, retainers: retainers, unfair: UNF(cat) });
      });
    });
    var cnt = {}; rows.forEach(function (r) { var k = r.davr + '|' + r.kompaniya + '|' + r.filial; cnt[k] = (cnt[k] || 0) + 1; });
    rows.forEach(function (r) { if (cnt[r.davr + '|' + r.kompaniya + '|' + r.filial] < 5) r.filial = 'Boshqa filiallar (<5)'; });
    rows.sort(function () { return rnd() - .5; });
    var comments = EN_COM.map(function (c, i) { return { davr: i % 5 === 4 ? '2026-Q3' : '2026-Q4', kompaniya: c[2], toifa: c[1], turi: c[0], matn: c[3] }; });
    comments.sort(function () { return rnd() - .5; });
    return { rows: rows, comments: comments, ready: true };
  }

  var ENPS_LIKERT = ['Vazifalar aniq', 'Jihoz/resurs', 'Ish yuklamasi', 'Grafik', 'Rahbar: hurmat', 'Rahbar: fikr', 'Rahbar: ochiqlik', 'Rahbar: adolat',
    'Maosh mosligi', "Maosh o'z vaqtida", 'Bonus/jarima', 'Hamkorlik', 'Jamoa muhiti', 'Psix. xavfsizlik', "Bo'limlararo", "O'sish", 'Rivojlanish',
    "E'tirof", 'Fikr tinglanadi', 'Rahbariyatga ishonch', "Ma'lumot", 'Faxr', 'Muvozanat', 'Sharoit'];   // serverdagi ENPS_LIKERT bilan bir xil

  // ---------- Rahbar kabineti: hisob-kitob ----------
  // DIQQAT: bu blok apps-script/HRGroup.gs dagi «Rahbar kabineti: hisob-kitob» bloki bilan AYNAN bir xil nusxa (sof funksiyalar). Birini o'zgartirsangiz, ikkinchisini ham yangilang.
  // Faqat YIG'INDILAR qaytariladi: ism, telefon, nomzod yoki alohida xodim ma'lumoti yo'q. Narx/maosh/shartnoma summasi umuman ishlatilmaydi.
  //
  // XULOSALAR QOIDALARI (RK_T chegaralari; daraja: ok | warn | bad):
  //  Qo'nimsizlik (12 oy)     = ketganlar / o'rtacha soni * 100, o'rtacha = (12 oy oldingi + hozirgi faol soni) / 2; o'rtacha soni >= 10 bo'lsa baholanadi.
  //                             >= 25% bad, >= 15% warn, aks holda ok.
  //  Shu oy ketganlar         : ketganlar >= 3 va qabul qilinganlardan ko'p bo'lsa warn.
  //  Shtat to'ldirilganligi   = sum(min(band, shtat)) / sum(shtat) * 100: < 70% bad, < 85% warn, aks holda ok.
  //  Muddati o'tgan vakansiya : >= 3 ta bad, 1-2 ta warn; ochiq so'rovlar bor-u muddati o'tgani yo'q bo'lsa ok.
  //  Nomzodsiz ochiq vakansiya: yuborilganiga > 7 kun bo'lib, hali nomzodi yo'q ochiq so'rovlar (>= 1 ta) warn.
  //  Yopish muddati           : so'nggi 12 oyda yopilgan >= 3 ta so'rov o'rtacha: >= 45 kun bad, >= 30 kun warn.
  //  Sinovdan o'tish (90 kun) = o'tgan / (o'tgan + o'tmagan) * 100, kamida 3 ta qaror bo'lsa: < 60% bad, < 75% warn, aks holda ok.
  //                             (Qaror sanasi saqlanmaydi: «oxirgi 90 kun» sinov tugash sanasi bo'yicha olinadi.)
  //  eNPS darajasi            : <= -10 bad, < 20 warn, aks holda ok (js/enps.js dagi darajalar bilan bir xil). 5 tadan kam javobda ko'rsatilmaydi.
  //  eNPS o'zgarishi          : oldingi davrdan >= +5 ok; <= -5 warn; <= -15 bad.
  //  Eng past jihat (1-5)     : o'rtacha < 2.5 bad, < 3.2 warn (kamida 5 ta javob).
  //  Ish qidiruvchilar ulushi : «Faol qidiryapman» >= 25% bad, >= 15% warn.
  var RK_T = {
    minN: 5, minAvgHC: 10, turnWarn: 15, turnBad: 25, leaveMin: 3, fillWarn: 85, fillBad: 70, overdueBad: 3, noCandDays: 7,
    closeWarn: 30, closeBad: 45, minClosed: 3, passWarn: 75, passBad: 60, minProbation: 3,
    enpsBad: -10, enpsWarn: 20, enpsDrop: 5, enpsDropBad: 15, enpsRise: 5, stmtWarn: 3.2, stmtBad: 2.5, jobWarn: 15, jobBad: 25
  };
  var RK_NAMES = { savod: 'Savod', avto: 'Avto Akbar', all: 'Jami' };
  var RK_OPEN_VAC = ['Yangi', 'Ishda', 'Nomzodlar yuborildi', 'Suhbat bosqichida'];
  var RK_ENPS_GROUPS = [['Ishim', 4], ['Rahbar', 4], ['Maosh', 3], ['Jamoa', 4], ["O'sish", 4], ['Kompaniya', 5]];

  function rkRound_(v, d) { var k = Math.pow(10, d || 0); return Math.round(v * k) / k; }
  function rkPct_(a, b) { return b ? rkRound_(a / b * 100, 1) : null; }
  function rkDay_(s) { s = String(s || ''); return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : ''; }
  function rkMonth_(s) { return rkDay_(s).slice(0, 7); }
  function rkShiftMonth_(key, n) {
    var y = +key.slice(0, 4), m = +key.slice(5, 7) - 1 + n;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    return y + '-' + (m < 9 ? '0' : '') + (m + 1);
  }
  function rkAddDays_(iso, n) { return new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + n)).toISOString().slice(0, 10); }
  function rkDiff_(a, b) { // b - a (kun)
    return Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 86400000);
  }
  function rkNum_(v) { var r = rkRound_(v, 1); return String(r).replace('.', ','); }
  function rkSigned_(v) { return v > 0 ? '+' + v : (v < 0 ? '−' + Math.abs(v) : '0'); }
  function rkMean_(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }

  function rkEmp_(emps, T, lavs, cos) {
    var cm = T.slice(0, 7), pm = rkShiftMonth_(cm, -1), d3 = rkAddDays_(T, -91), d12 = rkAddDays_(T, -365);
    var active = emps.filter(function (e) { return e.ish_holati !== 'Ishdan ketgan'; });
    var o = {
      faol: active.length, tatilda: active.filter(function (e) { return e.ish_holati === "Ta'tilda" || e.ish_holati === 'Dekretda'; }).length,
      qabul_bu_oy: 0, qabul_otgan_oy: 0, ketgan_bu_oy: 0, ketgan_otgan_oy: 0
    };
    emps.forEach(function (e) {
      var k = rkMonth_(e.kirgan);
      if (k === cm) o.qabul_bu_oy++; else if (k === pm) o.qabul_otgan_oy++;
      if (e.ish_holati === 'Ishdan ketgan' && e.ketgan_sana) { var l = rkMonth_(e.ketgan_sana); if (l === cm) o.ketgan_bu_oy++; else if (l === pm) o.ketgan_otgan_oy++; }
    });
    function turn(from) {
      var left = emps.filter(function (e) { return e.ish_holati === 'Ishdan ketgan' && e.ketgan_sana && e.ketgan_sana > from; }).length;
      var start = emps.filter(function (e) { return e.kirgan && e.kirgan <= from && (e.ish_holati !== 'Ishdan ketgan' || !e.ketgan_sana || e.ketgan_sana > from); }).length;
      var avg = (start + active.length) / 2;
      return { left: left, avg: avg, pct: avg >= 1 ? rkRound_(left / avg * 100, 1) : null };
    }
    var t3 = turn(d3), t12 = turn(d12);
    o.ketgan_3 = t3.left; o.ketgan_12 = t12.left; o.qonimsizlik_3 = t3.pct; o.qonimsizlik_12 = t12.pct; o.ortacha_12 = rkRound_(t12.avg, 1);
    var by = {};
    active.forEach(function (e) { var f = String(e.filial || '').trim(); if (f) by[f] = (by[f] || 0) + 1; });
    o.filiallar = Object.keys(by).map(function (f) { return { nomi: f, soni: by[f] }; }).sort(function (a, b) { return b.soni - a.soni || (a.nomi < b.nomi ? -1 : 1); }).slice(0, 8);
    var reja = 0, band = 0, filled = 0, vacant = 0, n = 0;
    (lavs || []).forEach(function (l) {
      var lc = l.kompaniyalar || [l.kompaniya];   // umumiy lavozim har bir kompaniya blokida bor, «jami»da bir marta sanaladi
      if (!l.faol || !l.shtat || !lc.some(function (c) { return cos.indexOf(c) >= 0; })) return;
      n++; reja += l.shtat; band += l.band || 0; filled += Math.min(l.shtat, l.band || 0); vacant += Math.max(0, l.shtat - (l.band || 0));
    });
    o.shtat = n ? { reja: reja, band: band, bosh: vacant, toldirilgan: rkPct_(filled, reja) } : null;
    return o;
  }

  function rkRec_(vacs, cands, events, T, stages) {
    var cm = T.slice(0, 7), y1 = rkAddDays_(T, -365);
    var open = vacs.filter(function (v) { return RK_OPEN_VAC.indexOf(v.holat) >= 0; });
    var overdue = open.filter(function (v) { return v.qolgan_kun != null && v.qolgan_kun < 0; });
    var noCand = open.filter(function (v) { var d = rkDay_(v.yuborilgan); return d && !(v.nomzodlar && v.nomzodlar.total) && rkDiff_(d, T) > RK_T.noCandDays; });
    var closedNow = vacs.filter(function (v) { return v.holat === 'Yopildi' && rkMonth_(v.yopilgan) === cm; });
    var days = [];
    vacs.forEach(function (v) {
      var a = rkDay_(v.yuborilgan), b = rkDay_(v.yopilgan);
      if (v.holat === 'Yopildi' && a && b && b > y1) { var d = rkDiff_(a, b); if (d >= 0) days.push(d); }
    });
    var live = cands.filter(function (c) { return !c.arxiv; }), cnt = {};
    live.forEach(function (c) { cnt[c.bosqich] = (cnt[c.bosqich] || 0) + 1; });
    var hired = {};
    cands.forEach(function (c) { if (c.bosqich === 'qabul' && rkMonth_(c.bosqich_vaqt) === cm) hired[c.id] = true; });
    var ids = {}; cands.forEach(function (c) { ids[c.id] = true; });
    events.forEach(function (e) { if (e.ga === 'qabul' && rkMonth_(e.vaqt) === cm && ids[e.nomzod_id]) hired[e.nomzod_id] = true; });
    return {
      ochiq: open.length, ochiq_oringa: open.reduce(function (a, v) { return a + (v.soni || 1); }, 0), muddati_otgan: overdue.length, nomzodsiz: noCand.length,
      yopilgan_bu_oy: closedNow.length, yopilgan_12: days.length, ortacha_kun: days.length ? rkRound_(rkMean_(days), 1) : null,
      voronka: stages.map(function (s) { return { key: s.key, label: s.label, soni: cnt[s.key] || 0 }; }),
      jarayonda: live.filter(function (c) { return ['qabul', 'zaxira', 'rad'].indexOf(c.bosqich) < 0; }).length,
      qabul_bu_oy: Object.keys(hired).length
    };
  }

  function rkOb_(plans, tasks, T) {
    var d90 = rkAddDays_(T, -90), by = {};
    tasks.forEach(function (t) { if (t.bosqich === 5) return; var b = by[t.reja_id] || (by[t.reja_id] = { n: 0, d: 0 }); b.n++; if (t.holat === 'Bajarildi') b.d++; });   // 5-bosqich (60/90-kun uchrashuvlari) sinov davri bajarilishiga kirmaydi
    var act = plans.filter(function (p) { return p.holat === 'Jarayonda'; });
    var pc = act.map(function (p) { return by[p.id] && by[p.id].n ? by[p.id].d / by[p.id].n * 100 : null; }).filter(function (x) { return x != null; });
    var recent = function (p) { return p.sinov_tugash && p.sinov_tugash >= d90; };
    var pass = plans.filter(function (p) { return p.holat === 'Yakunlandi' && recent(p); }).length;
    var fail = plans.filter(function (p) { return p.holat === 'Xayrlashildi' && recent(p); }).length;
    return {
      jarayonda: act.length, uzaytirilgan: plans.filter(function (p) { return p.holat === 'Uzaytirildi'; }).length, otgan_90: pass, otmagan_90: fail,
      otish_foiz: pass + fail ? rkPct_(pass, pass + fail) : null, ortacha_bajarilish: pc.length ? rkRound_(rkMean_(pc), 0) : null
    };
  }

  function rkEnpsLevel_(v) { return v <= -10 ? 'kritik' : (v < 0 ? 'past' : (v < 20 ? "o'rtacha" : (v <= 40 ? 'yaxshi' : "a'lo"))); }
  function rkEnpsScore_(vals) {
    var p = 0, d = 0;
    vals.forEach(function (v) { if (v >= 9) p++; else if (v < 7) d++; });
    return vals.length ? (p - d) / vals.length * 100 : null;
  }
  // rows: eNPS qatorlari (anonim). dropSmall — «Jami» uchun 5 tadan kam javobli kompaniya hisobga olinmaydi (js/enps.js dagi qoida).
  function rkEnps_(rows, names, dropSmall) {
    var periods = [];
    rows.forEach(function (r) { if (periods.indexOf(r.davr) < 0) periods.push(r.davr); });
    periods.sort();
    var out = { tayyor: periods.length > 0, davr: '', javoblar: 0, ball: null, oldingi_davr: '', oldingi_ball: null, delta: null, daraja: '', ish_qidirish: null, past: [], sohalar: [] };
    if (!periods.length) return out;
    function pick(p) {
      var sel = rows.filter(function (r) { return r.davr === p; });
      if (dropSmall) { var c = {}; sel.forEach(function (r) { c[r.kompaniya] = (c[r.kompaniya] || 0) + 1; }); sel = sel.filter(function (r) { return c[r.kompaniya] >= RK_T.minN; }); }
      return sel;
    }
    var P = periods[periods.length - 1], sel = pick(P);
    out.davr = P; out.javoblar = sel.length;
    var pi = periods.length - 2;
    if (pi >= 0) { var prev = pick(periods[pi]); out.oldingi_davr = periods[pi]; if (prev.length >= RK_T.minN) out.oldingi_ball = Math.round(rkEnpsScore_(prev.map(function (r) { return r.enps; }))); }
    if (sel.length < RK_T.minN) return out;   // anonimlik: 5 tadan kam javobda hech qanday raqam ko'rsatilmaydi
    out.ball = Math.round(rkEnpsScore_(sel.map(function (r) { return r.enps; })));
    if (out.oldingi_ball != null) out.delta = out.ball - out.oldingi_ball;
    out.daraja = rkEnpsLevel_(out.ball);
    out.ish_qidirish = rkPct_(sel.filter(function (r) { return r.job === 'Faol qidiryapman'; }).length, sel.length);
    var stm = [];
    names.forEach(function (nm, k) {
      var v = sel.map(function (r) { return r.likert[k]; }).filter(function (x) { return x != null; });
      if (v.length >= RK_T.minN) stm.push({ nom: nm, ortacha: rkRound_(rkMean_(v), 1), n: v.length, i: k });
    });
    out.past = stm.slice().sort(function (a, b) { return a.ortacha - b.ortacha || a.i - b.i; }).slice(0, 3).map(function (x) { return { nom: x.nom, ortacha: x.ortacha, n: x.n }; });
    var at = 0;
    RK_ENPS_GROUPS.forEach(function (g) {
      var v = [];
      for (var j = at; j < at + g[1]; j++) sel.forEach(function (r) { if (r.likert[j] != null) v.push(r.likert[j]); });
      at += g[1];
      if (v.length >= RK_T.minN) out.sohalar.push({ nom: g[0], ortacha: rkRound_(rkMean_(v), 1) });
    });
    return out;
  }

  // Bitta blok uchun xulosalar: [{daraja, matn}] (prefix — kompaniya nomi, «Jami» blokida ishlatiladi)
  function rkConclusions_(b, label) {
    var out = [], p = label ? label + ': ' : '', x = b.xodimlar, r = b.rekruting, o = b.onboarding, e = b.enps;
    function add(d, t) { out.push({ daraja: d, matn: p + t }); }
    if (x.qonimsizlik_12 != null && x.ortacha_12 >= RK_T.minAvgHC) {
      var t12 = x.qonimsizlik_12;
      if (t12 >= RK_T.turnBad) add('bad', "Kadrlar qo'nimsizligi 12 oyda " + rkNum_(t12) + "% — juda yuqori");
      else if (t12 >= RK_T.turnWarn) add('warn', "Kadrlar qo'nimsizligi 12 oyda " + rkNum_(t12) + "% — me'yordan yuqori");
      else add('ok', "Kadrlar qo'nimsizligi 12 oyda " + rkNum_(t12) + "% — me'yor doirasida");
    }
    if (x.ketgan_bu_oy >= RK_T.leaveMin && x.ketgan_bu_oy > x.qabul_bu_oy) add('warn', 'Shu oy ' + x.ketgan_bu_oy + ' kishi ketdi, ' + x.qabul_bu_oy + ' kishi qabul qilindi');
    if (x.shtat && x.shtat.toldirilgan != null) {
      var f = x.shtat.toldirilgan, tx = "Shtat " + rkNum_(f) + "% to'ldirilgan" + (x.shtat.bosh ? ' (' + x.shtat.bosh + " ta o'rin bo'sh)" : '');
      add(f < RK_T.fillBad ? 'bad' : (f < RK_T.fillWarn ? 'warn' : 'ok'), tx);
    }
    if (r.muddati_otgan >= 1) add(r.muddati_otgan >= RK_T.overdueBad ? 'bad' : 'warn', r.muddati_otgan + " ta vakansiya muddati o'tgan");
    else if (r.ochiq > 0) add('ok', "Barcha ochiq vakansiyalar (" + r.ochiq + " ta) muddatida");
    if (r.nomzodsiz >= 1) add('warn', r.nomzodsiz + " ta ochiq vakansiyaga " + RK_T.noCandDays + " kundan oshdi, hali nomzod yo'q");
    if (r.yopilgan_12 >= RK_T.minClosed && r.ortacha_kun != null && r.ortacha_kun >= RK_T.closeWarn)
      add(r.ortacha_kun >= RK_T.closeBad ? 'bad' : 'warn', "Vakansiyani yopish o'rtacha " + rkNum_(r.ortacha_kun) + ' kun — uzoq');
    if (o.otgan_90 + o.otmagan_90 >= RK_T.minProbation) {
      var pf = o.otish_foiz;
      add(pf < RK_T.passBad ? 'bad' : (pf < RK_T.passWarn ? 'warn' : 'ok'), 'Sinov muddatidan o\'tish ' + rkNum_(pf) + '% (oxirgi 90 kunda ' + o.otgan_90 + ' / ' + (o.otgan_90 + o.otmagan_90) + ')');
    }
    if (e && e.ball != null) {
      add(e.ball <= RK_T.enpsBad ? 'bad' : (e.ball < RK_T.enpsWarn ? 'warn' : 'ok'), 'eNPS ' + rkSigned_(e.ball) + " — «" + e.daraja + "» daraja (" + e.davr + ')');
      if (e.delta != null && e.delta >= RK_T.enpsRise) add('ok', 'eNPS ' + rkSigned_(e.oldingi_ball) + ' → ' + rkSigned_(e.ball) + " ga ko'tarildi");
      else if (e.delta != null && e.delta <= -RK_T.enpsDrop) add(e.delta <= -RK_T.enpsDropBad ? 'bad' : 'warn', 'eNPS ' + rkSigned_(e.oldingi_ball) + ' → ' + rkSigned_(e.ball) + ' ga tushdi');
      if (e.past.length && e.past[0].ortacha < RK_T.stmtWarn) add(e.past[0].ortacha < RK_T.stmtBad ? 'bad' : 'warn', 'Xodimlar eng past baholagan jihat: «' + e.past[0].nom + '» (' + rkNum_(e.past[0].ortacha) + ' / 5)');
      if (e.ish_qidirish != null && e.ish_qidirish >= RK_T.jobWarn) add(e.ish_qidirish >= RK_T.jobBad ? 'bad' : 'warn', rkNum_(e.ish_qidirish) + '% xodim faol ish qidirmoqda');
    }
    return out;
  }
  function rkSort_(list) {
    var w = { bad: 0, warn: 1, ok: 2 };
    return list.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { return w[a.x.daraja] - w[b.x.daraja] || a.i - b.i; }).map(function (o) { return o.x; });
  }

  function rkLoyiha_(items, stages) {
    var tot = 0, done = 0, by = {};
    stages.forEach(function (s) { by[s.key] = { key: s.key, nomi: s.nomi, bajarildi: 0, jami: 0 }; });
    items.forEach(function (r) {
      var b = by[r.bosqich]; if (!b) return;
      b.jami++; tot++;
      if (r.holat === 'bajarildi') { b.bajarildi++; done++; }
    });
    return { jami: tot, bajarildi: done, foiz: rkPct_(done, tot), bosqichlar: stages.map(function (s) { return by[s.key]; }) };
  }

  // D: { today, cos:[kompaniyalar], withAll, emps, cands, events, vacs, plans, obTasks, enps:{rows}, lavs:[{kompaniya,kompaniyalar,shtat,band,faol}], stages:[{key,label}], enpsNames, loyiha:{items, stages}|null }
  function rkBuild_(D) {
    var T = D.today, blocks = {}, per = {};
    function block(co) {
      var isAll = co === 'all', cos = isAll ? D.cos : [co];
      var emps = D.emps.filter(function (e) { return isAll || (e.companies || []).indexOf(co) >= 0; });
      var cands = D.cands.filter(function (c) { return isAll || c.kompaniya === co; }), ids = {};
      cands.forEach(function (c) { ids[c.id] = true; });
      var events = D.events.filter(function (v) { return isAll || ids[v.nomzod_id]; });
      var vacs = D.vacs.filter(function (v) { return isAll || v.company === co; });
      var plans = D.plans.filter(function (p) { return isAll || p.kompaniya === co; }), pid = {};
      plans.forEach(function (p) { pid[p.id] = true; });
      var tasks = D.obTasks.filter(function (t) { return pid[t.reja_id]; });
      var rows = D.enps.rows.filter(function (r) { return isAll || r.kompaniya === co; });
      var b = {
        kompaniya: co, nomi: RK_NAMES[co], xodimlar: rkEmp_(emps, T, D.lavs, cos), rekruting: rkRec_(vacs, cands, events, T, D.stages),
        onboarding: rkOb_(plans, tasks, T), enps: rkEnps_(rows, D.enpsNames, isAll)
      };
      return b;
    }
    D.cos.forEach(function (co) { blocks[co] = block(co); per[co] = rkSort_(rkConclusions_(blocks[co], '')); blocks[co].xulosalar = per[co]; });
    if (D.withAll) {
      var all = block('all'), list = [];
      if (D.cos.length > 1) {
        D.cos.forEach(function (co) { list = list.concat(rkConclusions_(blocks[co], RK_NAMES[co])); });
        list = rkSort_(list);
        var bw = list.filter(function (x) { return x.daraja !== 'ok'; }), oks = list.filter(function (x) { return x.daraja === 'ok'; });
        list = bw.concat(oks.slice(0, Math.max(4, 12 - bw.length))).slice(0, 14);
      } else list = per[D.cos[0]] || [];
      all.xulosalar = list; blocks.all = all;
    }
    var res = { kompaniyalar: D.cos.slice(), bloklar: blocks };
    if (D.loyiha) res.loyiha = rkLoyiha_(D.loyiha.items, D.loyiha.stages);
    return res;
  }

  /* ---------- Amallar ---------- */
  function fail(code, msg) { var e = new Error(msg); e.code = code; throw e; }
  // Har bir amal uchun ruxsat (serverdagi ACTIONS.perm bilan bir xil). null — har qanday kirgan foydalanuvchi.
  var PERM = { login: null, logout: null, me: null, bootstrap: null, sync: null, 'candidates.list': ['kanban.view', 'stat.rek'], 'candidates.save': 'kanban.edit', 'candidates.move': 'kanban.edit', 'candidates.addNote': 'kanban.edit', 'candidates.history': 'kanban.view', 'candidates.events': ['kanban.view', 'stat.rek'], 'candidates.archive': 'kanban.edit', 'candidates.delete': 'kanban.delete', 'candidates.cvUpload': 'kanban.edit', 'candint.list': 'kanban.view', 'candint.save': 'kanban.edit',
    'ai.conn.get': 'kanban.ai', 'ai.conn.set': 'kanban.ai', 'ai.request': 'kanban.ai', 'ai.get': 'kanban.view',
    'vacancies.list': ['vak.view', 'stat.rek', 'kanban.view'], 'vacancies.update': 'vak.edit', 'vacancies.delete': 'vak.delete', 'employees.list': ['emp.view', 'stat.emp'], 'employees.updateStatus': 'emp.edit',
    'enps.get': 'stat.enps', 'rahbar.get': 'rahbar',
    'tasks.list': 'task.view', 'tasks.save': 'task.edit', 'tasks.move': 'task.edit', 'tasks.delete': 'task.edit',
    'users.list': 'sys.settings', 'users.add': 'sys.settings', 'users.resetPassword': 'sys.settings', 'users.update': 'sys.settings', 'journal.list': 'sys.journal',
    'huquq.get': 'sys.huquq', 'huquq.save': 'sys.huquq', 'huquq.reset': 'sys.huquq', 'huquq.addProfile': 'sys.huquq', 'huquq.renameProfile': 'sys.huquq', 'huquq.deleteProfile': 'sys.huquq',
    obMove: 'ob.edit', obSetPassword: 'ob.edit', obNazOpen: 'ob.edit', obNazGrade: 'ob.edit', obTexnikOpen: 'ob.edit', obNote: ['ob.edit', 'ob.izoh'], obAudioUpload: ['ob.edit', 'ob.izoh'], obAiAnalyze: ['ob.edit', 'ob.izoh'],
    obKontSave: 'ob.baza', obKontDelete: 'ob.baza', obKunSave: 'ob.baza', obKunDelete: 'ob.baza', obNazSave: 'ob.baza', obNazDelete: 'ob.baza',
    obCreatePlan: 'ob.edit', obUpdateTask: 'ob.edit', obAddFeedback: 'ob.edit', obSetPlanStatus: 'ob.edit', obRegenerateToken: 'ob.edit', obDeletePlan: 'ob.delete', obSaveTemplate: 'ob.edit', obDeleteTemplate: 'ob.edit', obSaveTemplateTask: 'ob.edit', obDeleteTemplateTask: 'ob.edit', obSaveTest: 'ob.edit', obDeleteTest: 'ob.edit',
    loyihaSave: 'ly.edit', loyihaToggle: 'ly.edit', loyihaDelete: 'ly.edit', loyihaSettings: 'ly.edit',
    orgSaveFilial: 'org.edit', orgDeleteFilial: 'org.edit', orgReorderFilial: 'org.edit', orgFilialCheck: 'org.edit', orgSaveBolim: 'org.edit', orgDeleteBolim: 'org.edit', orgSaveLavozim: 'org.edit', orgDeleteLavozim: 'org.edit', orgMove: 'org.edit', orgMapName: 'org.edit', orgSetFilLimit: 'org.edit',
    orgSaveYoriqnoma: 'org.doc', orgApproveYoriqnoma: 'org.doc', orgDeleteYoriqnoma: 'org.doc', orgPublic: null };
  /* ---------- Huquqlar (profil -> ruxsatlar), serverdagi huquqCfg_ ning nusxasi ---------- */
  var PG = HRG.PERMS;
  function permKeys(withSys) { var o = []; PG.groups.forEach(function (g) { g.items.forEach(function (it) { if (withSys || !g.admin) o.push(it.key); }); }); return o; }
  function permClose(list) {
    var set = {}, valid = permKeys(false), out = [];
    (list || []).forEach(function (k) { set[String(k)] = true; });
    Object.keys(PG.deps).forEach(function (k) { if (set[k] && valid.indexOf(PG.deps[k]) >= 0) set[PG.deps[k]] = true; });
    valid.forEach(function (k) { if (set[k]) out.push(k); });
    return out;
  }
  function initHuquq() {
    return ['hr', 'rekruter', 'founder', 'ceo'].map(function (k) { return { key: k, label: PG.labels[k], builtin: true, perms: PG.defaults[k].slice() }; });
  }
  function profiles() { return [{ key: 'admin', label: PG.labels.admin, builtin: true, perms: permKeys(true) }].concat(S.huquq); }
  function profileOf(k) { return profiles().filter(function (p) { return p.key === k; })[0] || null; }
  function userPerms(u) { var p = profileOf(u.rol); return p ? p.perms.slice() : []; }
  function can(u, perm) {
    if (!perm) return true;
    if (u.rol === 'admin') return true;
    var need = Array.isArray(perm) ? perm : [perm], have = userPerms(u);
    return need.some(function (k) { return k.indexOf('sys.') !== 0 && have.indexOf(k) >= 0; });
  }
  function huquqOut() {
    var cnt = {}; S.users.forEach(function (u) { if (u.faol) cnt[u.rol] = (cnt[u.rol] || 0) + 1; });
    return { profiles: profiles().map(function (p) { return { key: p.key, label: p.label, builtin: p.builtin, perms: p.perms.slice(), count: cnt[p.key] || 0 }; }), groups: PG.groups, deps: PG.deps };
  }
  var WRITE = /^(candidates\.(save|move|addNote|archive|delete|cvUpload)|candint\.save|ai\.(conn\.set|request)|vacancies\.(update|delete)|employees\.updateStatus|tasks\.(save|move|delete)|users\.(add|resetPassword|update)|huquq\.(save|reset|addProfile|renameProfile|deleteProfile)|ob(Create|Update|Add|Set|Regenerate|Delete|Save|Move|NazOpen|NazGrade|TexnikOpen|KontSave|KontDelete|KunSave|KunDelete|NazSave|NazDelete)\w*|loyiha\w+|org(Save|Delete|Reorder|Move|Approve|FilialCheck|MapName|SetFilLimit)\w*)$/;
  var PUB = { orgPublic: 1, obEmployeeView: 1, obEmployeeDone: 1, obTestStart: 1, obTestSubmit: 1, obEmployeeSurvey: 1, obLogin: 1, obLogout: 1, obMe: 1, obOrientDone: 1, obTaskTick: 1, obKontSeen: 1, obDayTestStart: 1, obDayTestSubmit: 1, obNazTestStart: 1, obNazTestSubmit: 1 };   // xodim sahifasi: login yo'q, faqat havola tokeni
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var nowIso = function () { return new Date().toISOString(); };
  var pubU = function (u) { return { login: u.login, ism: u.ism, rol: u.rol, kompaniya: cof(u), faol: u.faol, yaratilgan: u.yaratilgan, oxirgi_kirish: u.oxirgi_kirish }; };
  // Kompaniya doirasi (serverdagi scopeCo_ nusxasi): kompaniyaga biriktirilgan foydalanuvchi uchun uning kompaniyasi, aks holda ''
  function cof(u) { return u && (u.kompaniya === 'savod' || u.kompaniya === 'avto') ? u.kompaniya : ''; }
  // Foydalanuvchi kompaniyasi qoidasi (serverdagi userKompaniya_): ceo majburiy; admin/hr/founder uchun ''
  function userKomp(rol, raw) {
    var k = String(raw == null ? '' : raw).trim();
    if (k && ['savod', 'avto'].indexOf(k) < 0) fail('BAD_REQUEST', "Kompaniya noto'g'ri.");
    if (rol === 'ceo' && !k) fail('BAD_REQUEST', "Bosh direktor uchun kompaniyani tanlang (Savod yoki Avto Akbar).");
    if (rol === 'admin' || rol === 'hr' || rol === 'founder') k = '';
    return k;
  }
  var vacIn = function (v, co) { return !co || HRG.coFromRaw(v.kompaniya).indexOf(co) >= 0; };
  var userBy = function (l) { return S.users.filter(function (u) { return u.login === l; })[0]; };
  var stageOk = function (k) { return STAGES.some(function (s) { return s.key === k; }); };
  function logA(u, action, d) { S.log.push({ vaqt: nowIso(), login: u ? u.login : '', action: action, tafsilot: d || '' }); }
  function rndPass() { var a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < 10; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
  function vacOut(v) {
    var counts = { total: 0 };
    S.cands.forEach(function (c) { if (c.vakansiya_id === v.id && !c.arxiv) { counts.total++; counts[c.bosqich] = (counts[c.bosqich] || 0) + 1; } });
    var o = clone(v); o.nomzodlar = counts; o.filial = filDisp(v.filial); return o;
  }
  function taskVisible(u, t) { return can(u, 'task.all') || t.masul === u.login || t.yaratgan === u.login; }

  // Filial moslashtirgichi (serverdagi orgFilDisplay_ nusxasi): matn -> umumiy ro'yxatdagi joriy nom
  function filDisp(t) { return S && S.org ? HRG.filial.display(t, S.org.fil) : t; }
  function candView(c) { var o = clone(c), d = filDisp(c.filial); if (c.filial && d !== c.filial) o.filial_raw = c.filial; o.filial = d; return o; }
  // Xodim ko'rinishi (serverdagi empOut_ nusxasi): e.filial/bolim/lavozim — anketadagi asl matn; ko'rinishda standart nom, *_asl, *_id, *_ok
  function empView(e, rv) {
    rv = rv || nmRes();
    var o = clone(e), cos = e.companies || [], lav = null, bol = null, ci;
    for (ci = 0; ci < cos.length && !lav; ci++) lav = rv.lav(cos[ci], e.lavozim);
    if (lav) bol = S.org.bol.filter(function (b) { return b.id === lav.bolim_id; })[0] || null;
    for (ci = 0; ci < cos.length && !bol; ci++) bol = rv.bol(cos[ci], e.bolim);
    var fil = rv.fil(e.filial);
    o.filial_asl = e.filial || ''; o.bolim_asl = e.bolim || ''; o.lavozim_asl = e.lavozim || '';
    o.filial = fil ? fil.nomi : o.filial_asl; o.filial_id = fil ? fil.id : ''; o.filial_ok = !!fil;
    o.bolim = bol ? bol.nomi : o.bolim_asl; o.bolim_id = bol ? bol.id : ''; o.bolim_ok = !!bol;
    o.lavozim = lav ? lav.nomi : o.lavozim_asl; o.lavozim_id = lav ? lav.id : ''; o.lavozim_ok = !!lav;
    return o;
  }
  // Lavozim/bo'lim moslashtirgichi (serverdagi orgNameIx_): faol asosiy nom, faol muqobil nom, so'ng nofaollar; kalit = kompaniya|HRG.nameKey
  function nmIx(kind) {
    var rows = kind === 'lav' ? S.org.lav : S.org.bol, map = {};
    function put(r, k) { if (!k) return; orgCosOf(r).forEach(function (c) { var key = c + '|' + k; if (!map[key]) map[key] = r; }); }
    var on = rows.filter(function (r) { return kind !== 'lav' || r.faol !== false; }), off = rows.filter(function (r) { return on.indexOf(r) < 0; });
    [on, off].forEach(function (g) {
      g.forEach(function (r) { put(r, HRG.nameKey(r.nomi)); });
      g.forEach(function (r) { (r.muqobil_nomlar || []).forEach(function (a) { put(r, HRG.nameKey(a)); }); });
    });
    return map;
  }
  function nmRes() {
    var Lx = nmIx('lav'), Bx = nmIx('bol');
    return {
      lav: function (co, t) { var k = HRG.nameKey(t); return k ? (Lx[co + '|' + k] || null) : null; },
      bol: function (co, t) { var k = HRG.nameKey(t); return k ? (Bx[co + '|' + k] || null) : null; },
      fil: function (t) { return HRG.filial.resolve(t, S.org.fil); }
    };
  }
  function enpsView(u) {
    var o = clone(S.enps), co = cof(u); o.rows.forEach(function (r) { r.filial = filDisp(r.filial); });
    if (co) { o.rows = o.rows.filter(function (r) { return r.kompaniya === co; }); o.comments = o.comments.filter(function (c) { return c.kompaniya === co; }); }
    return o;
  }
  function orgPubFils(co) {
    return S.org.fil.filter(function (f) { return f.faol && (!co || f.kompaniyalar.indexOf(co) >= 0); }).sort(function (a, b) { return a.tartib - b.tartib; })
      .map(function (f) { return { nomi: f.nomi, turi: f.turi, kompaniyalar: f.kompaniyalar.slice(), muqobil: f.muqobil_nomlar.slice() }; });
  }

  /* ----- AI analiz (demo ombori: S.ai — jadval qatorlari o'rnida) ----- */
  function aiCand(u, id) { var co = cof(u), c = S.cands.filter(function (x) { return x.id === id && (!co || x.kompaniya === co); })[0]; if (!c) fail('NOT_FOUND', 'Nomzod topilmadi.'); return c; }
  function aiConn(login) { return S.aiConn.hasOwnProperty(login) ? S.aiConn[login] : null; }   // demoda ham standart yo'l: ulashsiz (Claude yangi oynada ochiladi)
  function aiQisqa(row) { return 'HR Group: nomzod tahlili. analiz_id: ' + row.id + " | qator: " + (S.ai.indexOf(row) + 2) + "\n\nDemo: haqiqiy tizimda Claude jadvaldagi «Ko'rsatma» varag'ini o'qib, tahlilni bajaradi."; }
  function aiRows(candId) {
    var list = S.ai.filter(function (r) { return r.nomzod_id === candId; });
    list.forEach(function (r) {
      if (r.report || r.readyAt > Date.now()) return;
      var c = S.cands.filter(function (x) { return x.id === r.nomzod_id; })[0]; if (!c) return;
      aiFill(r, c, 0, nowIso());
    });
    return list;
  }
  function aiFill(r, c, shift, when) {
    r.report = aiDemoReport(c, shift); r.hisobot_vaqt = when;
    r.ball = Math.round(r.report.mezonlar.reduce(function (a, m) { return a + m.vazn * m.baho / 5; }, 0));
    r.xulosa = r.report.xulosa;
  }
  function aiFold(list) {
    var last = list[list.length - 1], done = list.filter(function (r) { return r.report; }).pop() || null;
    return { report: done ? done.report : null, item: { id: last.id, nomzod_id: last.nomzod_id, soragan: last.soragan, soralgan: last.soralgan, run_url: last.run_url,
      hisobot_vaqt: done ? done.hisobot_vaqt : '', ball: done ? done.ball : null, xulosa: done ? done.xulosa : '', bor: !!done } };
  }
  function aiList(u) {
    var co = cof(u), out = [];
    S.cands.forEach(function (c) { if (co && c.kompaniya !== co) return; var l = aiRows(c.id); if (l.length) out.push(aiFold(l).item); });
    return out;
  }
  // Boshidan tayyor hisobot: telefon suhbat va suhbat bosqichidagi bittadan nomzod
  function aiSeed(st) {
    st.ai = []; st.aiConn = {}; st.aiAt = new Date(Date.now() - 3 * 864e5).toISOString();
    [['suhbat', 'ali', 0], ['telefon', 'rekruter', -1]].forEach(function (x) {
      var c = st.cands.filter(function (y) { return y.bosqich === x[0] && !y.arxiv; })[0]; if (!c) return;
      var r = { id: 'A-' + String(st.ai.length + 1).padStart(4, '0'), nomzod_id: c.id, soragan: x[1], soralgan: new Date(Date.now() - 72e5).toISOString(), cv: 'Demo rezyume matni', run_url: 'https://claude.ai/code/demo', report: null, hisobot_vaqt: '', ball: null, xulosa: '', readyAt: 0 };
      aiFill(r, c, x[2], new Date(Date.now() - 69e5).toISOString()); st.ai.push(r);
    });
  }
  // Xayoliy, lekin to'liq hisobot (barcha bo'limlar; assets/analiz/tayyorla.py tekshiruvidan o'tadi). shift: baholarni siljitadi.
  function aiDemoReport(c, shift) {
    var co = c.kompaniya === 'savod' ? "Savod o'quv markazi" : 'Avto Akbar', pos = c.lavozim || 'Administrator';
    function b(v) { return Math.max(0, Math.min(5, v + (shift || 0))); }
    function mz(nom, vazn, baho, izoh) { return { nom: nom, vazn: vazn, baho: b(baho), past: b(baho - 1), yuqori: b(baho + .5), izoh: izoh }; }
    var good = !(shift < 0);
    return {
      nomzod: c.fio, lavozim: pos, kompaniya: co, manba: c.manba || "Ko'rsatilmagan", sana: HRG.today(),
      qaror: good ? { matn: 'Suhbatga chaqirish', tur: 'ok' } : { matn: 'Avval telefonda aniqlashtirish', tur: 'warn' },
      xulosa: good ? 'Lavozimga asosiy tajribasi mos va muloqoti kuchli. Natija raqamlari ko\'rsatilmagan, suhbatda tekshirish kerak.' : "Tajriba qisman mos, ish joylari qisqa davom etgan. Ketish sabablari aniqlanmaguncha qaror qilish erta.",
      past_izoh: 'Raqamli natija va ketish sababi tasdiqlanmasa.', yuqori_izoh: 'Natijalar aniq misollar bilan tasdiqlansa.',
      korsatkichlar: [{ nom: "Sohadagi tajriba", qiymat: good ? '2 yil 4 oy' : '11 oy', izoh: 'Rezyumedagi davrlar yig\'indisi.', tur: good ? 'ok' : 'warn' }, { nom: "O'rtacha ish davri", qiymat: good ? '14 oy' : '5 oy', izoh: "Oxirgi uch ish joyi bo'yicha.", tur: good ? 'ok' : 'bad' }],
      topilma: { sarlavha: 'Asosiy nomuvofiqlik', chap: { nom: 'Rezyumeda', matn: "«Jamoaga rahbarlik qilganman» deb yozilgan." }, ong: { nom: 'Davrlar bo\'yicha', matn: "Rahbarlik lavozimi ko'rsatilmagan." }, izoh: 'Suhbatda nechta odam va qancha muddat boshqarganini so\'rang.' },
      kompaniya_mosligi: { xulosa: co + ' talablariga umumiy moslik o\'rtachadan yuqori.', bandlar: [
        { nom: 'Ish grafigi', holat: 'mos', izoh: "Smenali ishga tayyorligi ko'rsatilgan.", manba: "Vakansiya so'rovi" },
        { nom: 'Mijoz bilan muloqot', holat: good ? 'mos' : 'qisman', izoh: 'Xizmat sohasida ishlagan.', manba: "Lavozim yo'riqnomasi" },
        { nom: 'CRM bilan ishlash', holat: 'qisman', izoh: 'Faqat jadval bilan ishlagani yozilgan.', manba: 'Onboarding mezonlari' },
        { nom: 'Filialga yetib kelish', holat: 'nomalum', izoh: "Yashash hududi bo'yicha ma'lumot yo'q.", manba: 'Paket: filial' },
        { nom: 'Maosh kutilmasi', holat: good ? 'mos' : 'mos_emas', izoh: "Vakansiya oralig'i bilan solishtirildi.", manba: "Vakansiya so'rovi" }] },
      mezonlar: [mz('Sohadagi tajriba', 20, 4, "Ikki ish joyida shunga o'xshash vazifa bajargan."), mz('Muloqot va xizmat', 20, 4.5, 'Mijozlar bilan kunlik ishlagan.'), mz('Sotuv natijasi', 15, 3, "Raqam ko'rsatilmagan."),
        mz('Tartib va hisobot', 15, 3.5, "Kunlik hisobot yuritganini yozgan."), mz('Kompyuter va CRM', 10, 3, 'Jadvallar bilan ishlaydi.'), mz('Til bilimi', 10, 4, "O'zbek va rus tillari."), mz('Barqarorlik', 10, 3, "Ish joylari muddati har xil.")],
      kuchli: [{ nom: 'Muloqot.', izoh: 'Xizmat sohasida uzluksiz ishlagan.' }, { nom: 'Moslashuvchanlik.', izoh: 'Smenali grafikka tayyor.' }, { nom: 'O\'rganishga intilish.', izoh: 'Ikki qisqa kurs tugatgan.' }],
      xavflar: [{ nom: 'Raqam yo\'q.', izoh: "Natijani o'lchab bo'lmaydi." }, { nom: 'Qisqa ish davri.', izoh: 'Bir joydan 5 oyda ketgan.' }],
      yol_izoh: 'Rezyume bo\'yicha, yangisi birinchi.', yol: [{ davr: '2025 – hozir', oy: good ? 16 : 5, lavozim: pos, joy: 'Xususiy o\'quv markazi', tur: 'Sohada' }, { davr: '2024 – 2025', oy: 12, lavozim: 'Sotuvchi-maslahatchi', joy: "Savdo do'koni", tur: 'Savdo' }, { davr: '2023 – 2024', oy: 6, lavozim: 'Operator', joy: "Qo'ng'iroq markazi", tur: 'Xizmat' }],
      maosh: { valyuta: "so'm", izoh: good ? "Kutilma vakansiya oralig'ida." : "Kutilma oraliqdan yuqori.", qatorlar: [{ nom: 'Vakansiya oralig\'i', dan: 3500000, gacha: 5500000, tur: 'ok' }, { nom: 'Nomzod kutilmasi', dan: good ? 4500000 : 6000000, gacha: good ? 5000000 : 6500000, tur: good ? 'ok' : 'warn' }] },
      test: null,
      savollar: [{ savol: 'Oxirgi ishingizda oyiga nechta mijoz bilan ishlagansiz?', izoh: 'Aniq son va davr.' }, { savol: 'Jamoaga rahbarlik qilganingizni misol bilan ayting.', izoh: "Odam soni, muddat, o'z vazifasi." }, { savol: 'Oldingi ishdan nima sababdan ketgansiz?', izoh: 'Aniq va xotirjam sabab.' },
        { savol: 'Norozi mijoz bilan qanday gaplashasiz?', izoh: 'Tinglaydi, yechim taklif qiladi.' }, { savol: 'Kunlik ishingizni qanday rejalashtirasiz?', izoh: 'Ustuvorlik va nazorat usuli.' }, { savol: 'Smenali grafik sizga mosmi?', izoh: "Qaysi kunlar va soatlar mosligi." }],
      tavsiya: [{ nom: 'Suhbat.', izoh: 'Filial menejeri bilan 30 daqiqalik suhbat.' }, { nom: 'Topshiriq.', izoh: "Mijoz bilan qo'ng'iroq rolli o'yini." }]
    };
  }

  /* ----- Suhbatni baholash (serverdagi aCandint* nusxasi; demo ombori: S.candint) ----- */
  var intN = 0;
  function intBall(list) { var r = list.filter(function (x) { return x.baho !== null; }); return r.length ? Math.round(r.reduce(function (a, x) { return a + x.baho; }, 0) / r.length / 5 * 100) : null; }
  function intClean(list) {
    if (!Array.isArray(list)) fail('BAD_REQUEST', "Bandlar ro'yxati noto'g'ri.");
    if (list.length > 40) fail('BAD_REQUEST', 'Bandlar soni 40 tadan oshmasin.');
    function cut(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n); }
    return list.map(function (x) {
      var savol = cut(x && x.savol, 500), baho = !x || x.baho == null || x.baho === '' ? null : Number(x.baho);
      if (!savol) fail('BAD_REQUEST', "Savol matni bo'sh.");
      if (baho !== null && [1, 2, 3, 4, 5].indexOf(baho) < 0) fail('BAD_REQUEST', "Band bahosi 1 dan 5 gacha bo'lishi kerak.");
      return { savol: savol, kutilgan: cut(x.kutilgan, 800), manba: x.manba === 'ai' ? 'ai' : 'qol', baho: baho, izoh: cut(x.izoh, 500) };
    });
  }
  function intLight(u) {
    var co = cof(u), ids = {}; S.cands.forEach(function (c) { if (!co || c.kompaniya === co) ids[c.id] = true; });
    return S.candint.filter(function (r) { return ids[r.nomzod_id]; }).map(function (r) { return { id: r.id, nomzod_id: r.nomzod_id, login: r.login, ism: r.ism, ball: r.ball, xulosa: r.xulosa, yangilangan: r.yangilangan }; });
  }
  function intRow(candId, u, bandlar, xulosa, izoh, when) {
    return { id: 'S-' + String(++intN).padStart(4, '0'), nomzod_id: candId, login: u.login, ism: u.ism, yaratilgan: when, yangilangan: when, bandlar: bandlar, xulosa: xulosa, izoh: izoh, ball: intBall(bandlar) };
  }
  // Tayyor namunaviy baholashlar: AI hisoboti bor ikki nomzodda
  function intSeed(st) {
    st.candint = []; intN = 0;
    [['hr', [4, 5, 3, 4, null, 5], 'tavsiya', "Muloqoti ochiq, misollar bilan javob berdi. Sotuv raqamlarini yozma aniqlashtirish kerak."], ['rekruter', [3, 2, 3, null, null, 4], 'oylash', "Ketish sababi aniq emas, ikkinchi suhbat kerak."]].forEach(function (x, i) {
      var a = st.ai[i]; if (!a || !a.report) return;
      var u = st.users.filter(function (y) { return y.login === x[0]; })[0]; if (!u) return;
      var b = a.report.savollar.map(function (q, n) { return { savol: q.savol, kutilgan: q.izoh, manba: 'ai', baho: x[1][n] === undefined ? null : x[1][n], izoh: n === 0 && !i ? 'Kuniga 15–20 mijoz, aniq aytdi.' : '' }; });
      st.candint.push(intRow(a.nomzod_id, u, b, x[2], x[3], new Date(Date.now() - (i + 1) * 36e5).toISOString()));
    });
  }

  var H = {
    login: function (u, p) {
      var l = String(p.login || '').toLowerCase(); if (l === 'admin') l = 'ali'; if (l === 'rekruter' || l === 'hr') { /* ok */ }
      var user = userBy(l);
      if (!user) fail('BAD_LOGIN', "Demo: login topilmadi (ali, hr, dilshod, rekruter, founder, ceo-savod yoki ceo-avto).");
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
        user: pubU(u), kompaniya: cof(u), stages: STAGES, sources: SOURCES, taskStatuses: TASK_ST, vacancyStatuses: VAC_ST, empStatuses: EMP_ST, priorities: PRIOS,
        lists: { companies: [{ id: 'savod', name: "Savod o'quv markazi", branches: BR }, { id: 'avto', name: 'Avto Akbar avtomaktabi', branches: BR }].filter(function (c) { return !cof(u) || c.id === cof(u); }), positions: POS },
        users: S.users.filter(function (x) { return x.faol; }).map(function (x) { return { login: x.login, ism: x.ism, rol: x.rol, kompaniya: cof(x) }; }),
        filiallar: orgPubFils(cof(u))
      };
      o.perms = userPerms(u); o.profiles = profiles().map(function (p) { return { key: p.key, label: p.label, builtin: p.builtin }; });
      if (u.rol === 'admin') { o.matrix = {}; profiles().forEach(function (p) { o.matrix[p.key] = p.perms.slice(); }); }
      if (u.rol === 'admin') o.links = [{ name: 'Xodimlar anketasi', url: '#demo' }, { name: "Vakansiya so'rovlari", url: '#demo' }, { name: 'HR Group platformasi', url: '#demo' }];
      return o;
    },
    // Bitta so'rovda hamma narsa (server aSync_ bilan bir xil: har bir blok tegishli ko'rish ruxsati bo'lsa)
    sync: function (u) {
      var o = { serverTime: nowIso(), bootstrap: H.bootstrap(u) };
      if (can(u, ['kanban.view', 'stat.rek'])) { o.candidates = H['candidates.list'](u); o.events = H['candidates.events'](u); }
      if (can(u, 'kanban.view')) { o.ai = aiList(u); o.candint = intLight(u); }
      if (can(u, ['vak.view', 'stat.rek', 'kanban.view'])) o.vacancies = H['vacancies.list'](u);
      if (can(u, 'task.view')) o.tasks = H['tasks.list'](u);
      if (can(u, ['emp.view', 'stat.emp'])) o.employees = H['employees.list'](u);
      if (can(u, 'stat.enps')) o.enps = enpsView(u);
      if (can(u, 'rahbar')) o.rahbar = H['rahbar.get'](u);
      if (can(u, 'ob.view')) { var ob = obScoped(cof(u)); o.obTemplates = clone(ob.tpls); o.obTplTasks = clone(ob.tpltasks); var full = can(u, 'ob.edit'); o.obPlans = ob.plans.map(function (x) { return obPlanOut2(x, !full); }); o.obTasks = clone(ob.tasks); o.obTests = clone(ob.tests); o.obFeedback = clone(ob.fb); obScoped2(cof(u), o); o.obKont = clone(o.obKont); o.obKun = clone(o.obKun); o.obNaz = clone(o.obNaz); o.obProg = clone(o.obProg); o.obNat = clone(o.obNat).map(obNatOut); }
      if (can(u, 'ly.view') && !cof(u)) { o.loyiha = clone(S.ly.items); o.loyihaSet = [{ key: 'boshlanish', qiymat: S.ly.boshlanish }]; }
      if (can(u, 'org.view')) o.org = orgAll(u);
      return o;
    },
    'candidates.list': function (u) { var co = cof(u); return S.cands.filter(function (c) { return !co || c.kompaniya === co; }).map(candView); },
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
        return candView(c);
      }
      var stage = stageOk(d.bosqich) ? d.bosqich : 'yangi';
      c = Object.assign({ id: 'N-' + String(++S.seq.cand).padStart(4, '0'), yaratilgan: nowIso(), yangilangan: nowIso(), bosqich: stage, arxiv: false, ishga_chiqish_sana: '', bosqich_vaqt: nowIso() }, f);
      var col = S.cands.filter(function (x) { return x.bosqich === stage && !x.arxiv; }); c.tartib = col.length + 1;
      S.cands.push(c);
      var ev0 = { vaqt: nowIso(), nomzod_id: c.id, login: u.login, tur: 'yaratildi', dan: '', ga: stage, matn: '' };
      S.hist.push(ev0);
      logA(u, 'candidates.save', c.id + ' ' + fio + ' (yangi)');
      var res0 = candView(c); res0.events = [clone(ev0)]; return res0;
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
    'candidates.history': function (u, p) {
      var co = cof(u); if (co && !S.cands.some(function (c) { return c.id === p.id && c.kompaniya === co; })) fail('NOT_FOUND', 'Nomzod topilmadi.');
      return clone(S.hist.filter(function (h) { return h.nomzod_id === p.id; }).sort(function (a, b) { return a.vaqt < b.vaqt ? 1 : -1; })); },
    'candidates.events': function (u) {
      var co = cof(u), ids = {}; S.cands.forEach(function (c) { if (!co || c.kompaniya === co) ids[c.id] = true; });
      return clone(S.hist.filter(function (h) { return (h.tur === 'bosqich' || h.tur === 'yaratildi') && ids[h.nomzod_id]; }));
    },
    'candidates.archive': function (u, p) {
      var c = S.cands.filter(function (x) { return x.id === p.id; })[0]; if (!c) fail('NOT_FOUND', 'Nomzod topilmadi.');
      c.arxiv = !!p.arxiv; S.hist.push({ vaqt: nowIso(), nomzod_id: c.id, login: u.login, tur: 'arxiv', dan: '', ga: '', matn: p.arxiv ? 'Arxivga olindi' : 'Arxivdan chiqarildi' }); return clone(c);
    },
    'candidates.delete': function (u, p) { var n = S.cands.length; S.cands = S.cands.filter(function (x) { return x.id !== p.id; }); if (n === S.cands.length) fail('NOT_FOUND', 'Nomzod topilmadi.'); S.candint = S.candint.filter(function (r) { return r.nomzod_id !== p.id; }); return true; },
    'candint.list': function (u, p) { var id = aiCand(u, p.nomzod_id).id; return clone(S.candint.filter(function (r) { return r.nomzod_id === id; }).sort(function (a, b) { return a.yangilangan < b.yangilangan ? 1 : -1; })); },
    'candint.save': function (u, p) {
      var id = aiCand(u, p.nomzod_id).id, b = intClean(p.bandlar), x = String(p.xulosa || '');
      if (JSON.stringify(b).length > 45000) fail('BAD_REQUEST', 'Baholash matni juda katta. Savol va izohlarni qisqartiring.');
      if (['', 'tavsiya', 'oylash', 'rad'].indexOf(x) < 0) fail('BAD_REQUEST', "Xulosa noto'g'ri.");
      var izoh = String(p.izoh || '').trim().slice(0, 2000), cur = S.candint.filter(function (r) { return r.nomzod_id === id && r.login === u.login; })[0];
      if (cur) Object.assign(cur, { ism: u.ism, yangilangan: nowIso(), bandlar: b, xulosa: x, izoh: izoh, ball: intBall(b) });
      else { cur = intRow(id, u, b, x, izoh, nowIso()); S.candint.push(cur); }
      S.hist.push({ vaqt: nowIso(), nomzod_id: id, login: u.login, tur: 'tahrir', dan: '', ga: '', matn: 'Suhbat baholandi: ' + (cur.ball === null ? 'ballsiz' : cur.ball) });
      logA(u, 'candint.save', id + ' ' + cur.id);
      return clone(cur);
    },
    'candidates.cvUpload': function (u, p) {
      var c = aiCand(u, p.id), ext = (/\.([a-z0-9]+)$/i.exec(String(p.name || '')) || ['', ''])[1].toLowerCase();
      var T = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', doc: 'application/msword', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
      if (!T.hasOwnProperty(ext) || T[ext] !== p.mime) fail('BAD_REQUEST', 'Faqat PDF, DOCX, DOC, JPG yoki PNG fayl yuklash mumkin.');
      var b64 = String(p.b64 || ''); if (!b64) fail('BAD_REQUEST', "Fayl bo'sh.");
      if (b64.length * 3 / 4 > 5 * 1024 * 1024 + 2) fail('BAD_REQUEST', 'Fayl juda katta (5 MB gacha).');
      c.rezyume_link = 'https://drive.google.com/file/d/demo-cv-' + c.id + '/view'; c.yangilangan = nowIso();
      S.hist.push({ vaqt: nowIso(), nomzod_id: c.id, login: u.login, tur: 'tahrir', dan: '', ga: '', matn: 'Rezyume yuklandi' });
      return candView(c);
    },
    /* ----- AI analiz (demo): Claude o'rniga ~6 s dan keyin namunaviy hisobot. Token/manzil saqlanmaydi. ----- */
    'ai.conn.get': function (u) { var c = aiConn(u.login); return { connected: !!c, yangilangan: c ? c.at : '', vazifa: "Demo: haqiqiy tizimda bu yerda Claude vazifasi uchun to'liq ko'rsatma matni turadi.\n\n1. MA'LUMOT … 5. PLATFORMAGA QAYTARISH" }; },
    'ai.conn.set': function (u, p) {
      var url = String(p.url || '').trim(), token = String(p.token_claude || '').trim();
      if (!url && !token) { S.aiConn[u.login] = null; logA(u, 'ai.conn.set', 'uzildi'); return { connected: false, yangilangan: '' }; }
      if (!/^https:\/\/api\.anthropic\.com\/v1\/claude_code\/routines\/trig_[A-Za-z0-9]{10,60}\/fire$/.test(url)) fail('BAD_REQUEST', "Fire URL noto'g'ri.");
      if (!/^sk-ant-[A-Za-z0-9_-]{20,400}$/.test(token)) fail('BAD_REQUEST', "Token noto'g'ri.");
      S.aiConn[u.login] = { at: nowIso() }; logA(u, 'ai.conn.set', 'ulandi');
      return { connected: true, yangilangan: S.aiConn[u.login].at };
    },
    'ai.request': function (u, p) {
      var st = String(p.cv_state || ''); if (['matn', 'yoq', 'oldingi', 'karta'].indexOf(st) < 0) fail('BAD_REQUEST', "So'rov noto'g'ri.");
      var c = aiCand(u, p.nomzod_id), mine = aiRows(c.id), prev = mine[mine.length - 1];
      if (prev && prev.run_url && !prev.report && Date.now() - Date.parse(prev.soralgan) < 180000 && prev.readyAt > Date.now()) return { item: aiFold(mine).item, connected: true, fired: true, already: true };
      var cv = st === 'matn' ? String(p.cv_text || '').trim().slice(0, 45000) : (st === 'oldingi' && prev ? prev.cv : ''), connected = !!aiConn(u.login);
      var row = { id: 'A-' + String(S.ai.length + 1).padStart(4, '0'), nomzod_id: c.id, soragan: u.login, soralgan: nowIso(), cv: cv, run_url: connected ? 'https://claude.ai/code/demo-' + (S.ai.length + 1) : '', report: null, hisobot_vaqt: '', ball: null, xulosa: '', readyAt: Date.now() + 6000 };
      S.ai.push(row);
      S.hist.push({ vaqt: nowIso(), nomzod_id: c.id, login: u.login, tur: 'tahrir', dan: '', ga: '', matn: "AI analiz so'raldi" });
      logA(u, 'ai.request', row.id + ' ' + c.id);
      var item = aiFold(aiRows(c.id)).item; item.cv_bor = !!cv;
      return { item: item, connected: connected, fired: connected, error: '', sorov: "Demo so'rov: HR Group AI analiz ko'rsatmasi.\n\nanaliz_id: " + row.id + ' | qator: ' + (S.ai.length + 1), qisqa: aiQisqa(row) };
    },
    'ai.get': function (u, p) {
      var c = aiCand(u, p.nomzod_id), mine = aiRows(c.id); if (!mine.length) return null;
      var f = aiFold(mine), o = f.item; o.report = f.report ? clone(f.report) : null; o.cv_bor = !!mine[mine.length - 1].cv;
      var lastRow = mine[mine.length - 1]; if (!o.run_url && !lastRow.report) o.qisqa = aiQisqa(lastRow);
      return o;
    },
    'vacancies.list': function (u) { var co = cof(u); return S.vacs.filter(function (v) { return vacIn(v, co); }).map(vacOut).reverse(); },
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
    'vacancies.delete': function (u, p) {
      var n = S.vacs.length; S.vacs = S.vacs.filter(function (x) { return x.id !== p.id; }); if (n === S.vacs.length) fail('NOT_FOUND', "So'rov topilmadi.");
      logA(u, 'vacancies.delete', p.id); return true;
    },
    'employees.list': function (u) { var co = cof(u), rv = nmRes(); return S.emps.filter(function (e) { return !co || e.companies.indexOf(co) >= 0; }).map(function (e) { return empView(e, rv); }); },
    'enps.get': function (u) { return enpsView(u); },
    'employees.updateStatus': function (u, p) {
      var e = S.emps.filter(function (x) { return x.key === p.key; })[0]; if (!e) fail('NOT_FOUND', 'Xodim topilmadi.');
      if (EMP_ST.indexOf(p.ish_holati) < 0) fail('BAD_REQUEST', "Ish holati noto'g'ri.");
      if (p.ish_holati === 'Ishdan ketgan' && !p.ketgan_sana) fail('BAD_REQUEST', 'Ketgan sanani kiriting.');
      e.ish_holati = p.ish_holati; e.ketgan_sana = p.ish_holati === 'Ishdan ketgan' ? p.ketgan_sana : ''; e.sabab = p.sabab || ''; e.hr_izohi = p.hr_izohi || '';
      logA(u, 'employees.updateStatus', e.key + ' -> ' + e.ish_holati);
      return empView(e);                    // to'liq xodim yozuvi (eski 5 maydon ham ichida)
    },
    'tasks.list': function (u) { var co = cof(u); return clone(S.tasks.filter(function (t) { return taskVisible(u, t) && (!co || !t.kompaniya || t.kompaniya === co); })); },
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
      if (!profileOf(p.rol)) fail('BAD_REQUEST', "Rol noto'g'ri.");
      var komp = userKomp(p.rol, p.kompaniya);
      S.users.push({ login: l, ism: p.ism.trim(), rol: p.rol, kompaniya: komp, faol: true, yaratilgan: nowIso(), oxirgi_kirish: '' });
      logA(u, 'users.add', l + (komp ? ' (' + komp + ')' : '')); return { login: l, parol: rndPass() };
    },
    'users.resetPassword': function (u, p) { var x = userBy(p.login); if (!x) fail('NOT_FOUND', 'Foydalanuvchi topilmadi.'); logA(u, 'users.resetPassword', x.login); return { login: x.login, parol: rndPass() }; },
    'users.update': function (u, p) {
      var x = userBy(p.login); if (!x) fail('NOT_FOUND', 'Foydalanuvchi topilmadi.');
      if (p.rol !== undefined && !profileOf(p.rol)) fail('BAD_REQUEST', "Rol noto'g'ri.");
      if (p.faol && !profileOf(p.rol !== undefined ? p.rol : x.rol)) fail('BAD_REQUEST', "Foydalanuvchining profili o'chirilgan. Avval rolni tanlang.");
      if (p.rol !== undefined && x.login === u.login && p.rol !== x.rol) fail('BAD_REQUEST', "O'z rolingizni o'zgartira olmaysiz.");
      var kNew = (p.rol !== undefined || p.kompaniya !== undefined) ? userKomp(p.rol !== undefined ? p.rol : x.rol, p.kompaniya !== undefined ? p.kompaniya : x.kompaniya) : null;   // avval tekshiriladi, keyin yoziladi
      if (p.rol !== undefined) x.rol = p.rol;
      if (kNew !== null) x.kompaniya = kNew;
      if (p.faol !== undefined) { if (x.login === u.login && !p.faol) fail('BAD_REQUEST', "O'zingizni o'chira olmaysiz."); x.faol = !!p.faol; }
      if (p.ism !== undefined) { var nm = String(p.ism || '').trim().slice(0, 80); if (nm.length < 2) fail('BAD_REQUEST', 'Ismni kiriting.'); x.ism = nm; }
      logA(u, 'users.update', x.login); return pubU(x);
    },
    'huquq.get': function () { return huquqOut(); },
    'huquq.save': function (u, p) {
      var m = p.matrix; if (!m || typeof m !== 'object') fail('BAD_REQUEST', "Ma'lumot noto'g'ri.");
      Object.keys(m).forEach(function (k) { if (k !== 'admin' && !profileOf(k)) fail('BAD_REQUEST', 'Profil topilmadi: ' + k); if (k !== 'admin' && !Array.isArray(m[k])) fail('BAD_REQUEST', "Ruxsatlar ro'yxati noto'g'ri."); });
      var ch = [];
      S.huquq.forEach(function (pr) { if (m[pr.key]) { var n = permClose(m[pr.key]); if (n.join() !== pr.perms.join()) ch.push(pr.key); pr.perms = n; } });
      if (ch.length) logA(u, 'huquq.save', ch.join('; '));
      return huquqOut();
    },
    'huquq.reset': function (u) {
      S.huquq.forEach(function (pr) { if (pr.builtin) { pr.label = PG.labels[pr.key]; pr.perms = PG.defaults[pr.key].slice(); } else pr.perms = ['bosh']; });
      logA(u, 'huquq.reset', 'standartga qaytarildi'); return huquqOut();
    },
    'huquq.addProfile': function (u, p) {
      var label = String(p.label || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (label.length < 2) fail('BAD_REQUEST', 'Profil nomini kiriting (kamida 2 ta belgi).');
      if (profiles().some(function (x) { return x.label.toLowerCase() === label.toLowerCase(); })) fail('BAD_REQUEST', 'Bunday nomli profil mavjud.');
      var base = label.toLowerCase().replace(/[ʻʼ`´’']/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20) || 'profil', key = base, n = 2;
      while (profileOf(key)) key = base.slice(0, 17) + '_' + (n++);
      S.huquq.push({ key: key, label: label, builtin: false, perms: ['bosh'] });
      logA(u, 'huquq.addProfile', key + ' (' + label + ')'); var o = huquqOut(); o.key = key; return o;
    },
    'huquq.renameProfile': function (u, p) {
      var pr = S.huquq.filter(function (x) { return x.key === p.key; })[0], label = String(p.label || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (!pr) fail('BAD_REQUEST', "Bu profilning nomini o'zgartirib bo'lmaydi.");
      if (label.length < 2) fail('BAD_REQUEST', 'Profil nomini kiriting (kamida 2 ta belgi).');
      if (profiles().some(function (x) { return x.key !== pr.key && x.label.toLowerCase() === label.toLowerCase(); })) fail('BAD_REQUEST', 'Bunday nomli profil mavjud.');
      logA(u, 'huquq.renameProfile', pr.key + ': ' + pr.label + ' -> ' + label); pr.label = label; return huquqOut();
    },
    'huquq.deleteProfile': function (u, p) {
      var pr = S.huquq.filter(function (x) { return x.key === p.key; })[0]; if (!pr) fail('NOT_FOUND', 'Profil topilmadi.');
      if (pr.builtin) fail('BAD_REQUEST', "O'rnatilgan profilni o'chirib bo'lmaydi.");
      var n = S.users.filter(function (x) { return x.faol && x.rol === pr.key; }).length;
      if (n) fail('BAD_REQUEST', 'Bu profilda ' + n + " ta faol foydalanuvchi bor. Avval ularning rolini o'zgartiring.");
      S.huquq = S.huquq.filter(function (x) { return x !== pr; }); logA(u, 'huquq.deleteProfile', pr.key + ' (' + pr.label + ')'); return huquqOut();
    },
    // Rahbar kabineti (server aRahbar_ nusxasi): demo ma'lumotlardan hisoblanadi; kompaniyaga biriktirilgan foydalanuvchi uchun faqat o'z kompaniyasi
    'rahbar.get': function (u) {
      var co = cof(u);
      if (u.rol === 'ceo' && !co) fail('FORBIDDEN', "Bosh direktor hisobi kompaniyaga biriktirilmagan. Administratorga murojaat qiling.");
      var band = orgBand(co), bandAll = co ? orgBand('') : band;   // umumiy lavozim: band ikkala kompaniya bo'yicha (Bosh direktorga ham)
      var lavs = S.org.lav.filter(function (l) { return !co || orgHasCo(l, co); }).map(function (l) { var bb = orgShared(l) ? bandAll : band; return { kompaniya: orgCoKey(l), kompaniyalar: orgCosOf(l), shtat: l.shtat || 0, band: bb.lav[l.id] ? bb.lav[l.id].band : 0, faol: l.faol !== false }; });
      var plans = S.ob.plans.filter(function (p) { return !co || p.kompaniya === co; }), pid = {};
      plans.forEach(function (p) { pid[p.id] = true; });
      var D = {
        today: HRG.today(), cos: co ? [co] : ['savod', 'avto'], withAll: !co,
        emps: H['employees.list'](u), cands: H['candidates.list'](u), events: H['candidates.events'](u), vacs: H['vacancies.list'](u),
        plans: clone(plans), obTasks: S.ob.tasks.filter(function (t) { return pid[t.reja_id]; }).map(function (t) { return { reja_id: t.reja_id, holat: t.holat, bosqich: t.bosqich }; }),
        enps: enpsView(u), lavs: lavs, stages: STAGES, enpsNames: ENPS_LIKERT,
        loyiha: (!co && u.rol !== 'ceo') ? { items: S.ly.items, stages: (window.HRG_LOYIHA_SEED || { bosqichlar: [] }).bosqichlar } : null
      };
      var res = rkBuild_(D); res.generated = nowIso(); res.kompaniya = co; return res;
    },
    'journal.list': function (u, p) { return clone(S.log.slice(-(p.limit || 200)).reverse()); }
  };

  /* ---------- Onboarding (demo) ---------- */
  var OB_MASUL = ['HR', 'Rahbar', 'Mentor', 'Xodim'], OB_YOP = ['belgi', 'test', 'mentor'], OB_PLAN_ST = ['Jarayonda', 'Yakunlandi', 'Uzaytirildi', 'Xayrlashildi'];
  function obBuild(T) {
    var seed = window.HRG_OB_SEED || { tests: [], templates: [], tasks: [] }, stamp = new Date().toISOString();
    var ob = { seq: { plan: 0, task: 0, fb: 0, tpl: seed.templates.length, tt: seed.tasks.length, test: seed.tests.length }, starts: {} };
    ob.tests = seed.tests.map(function (t) { return { id: t.id, nomi: t.nomi, otish_bali: +t.otish_bali, vaqt_daqiqa: +t.vaqt_daqiqa, max_urinish: +t.max_urinish, savollar: JSON.parse(t.savollar) }; });
    ob.tpls = seed.templates.map(function (t) { return { id: t.id, kompaniya: t.kompaniya, lavozim: t.lavozim, nomi: t.nomi, sinov_kun: +t.sinov_kun, faol: true, yaratilgan: stamp }; });
    ob.tpltasks = seed.tasks.map(function (t) { return { id: t.id, shablon_id: t.shablon_id, bosqich: +t.bosqich, tartib: +t.tartib, nomi: t.nomi, tavsif: t.tavsif, masul: t.masul, kun: +t.kun, yopilish: t.yopilish, material_url: t.material_url, test_id: t.test_id }; });
    // ob5Qoshimcha() ning demo nusxasi: avto/call centre/administrator shablonlarida yakuniy nazorat vazifalari 30 -> 26-kun; yangi vazifalar (tayyorgarlik — kun -3, 60/90-kun uchrashuvlari)
    var T3 = { 'TP-0001': 1, 'TP-0006': 1, 'TP-0007': 1 }, mx0 = {};
    ob.tpltasks.forEach(function (t) { if (T3[t.shablon_id] && t.bosqich === 4 && t.kun === 30) t.kun = 26; if (t.bosqich === 0) mx0[t.shablon_id] = Math.max(mx0[t.shablon_id] || 0, t.tartib); });
    ((window.HRG_OB2_SEED || {}).ttasks || []).forEach(function (t) {
      if (T3[t.shablon_id] && !ob.tpltasks.some(function (x) { return x.id === t.id; })) ob.tpltasks.push({ id: t.id, shablon_id: t.shablon_id, bosqich: +t.bosqich, tartib: +t.tartib + (+t.bosqich === 0 ? mx0[t.shablon_id] || 0 : 0), nomi: t.nomi, tavsif: t.tavsif, masul: t.masul, kun: +t.kun, yopilish: t.yopilish, material_url: t.material_url, test_id: t.test_id });
    });
    ob.plans = []; ob.tasks = []; ob.fb = [];
    function tplBy(lav) { return ob.tpls.filter(function (t) { return t.lavozim === lav; })[0]; }
    function mk(lav, ism, tel, mentor, daysAgo, token) {
      var tp = tplBy(lav); if (!tp) return null;
      return obCreate(ob, { ism: ism, telefon: tel, kompaniya: tp.kompaniya, shablon_id: tp.id, mentor: mentor, boshlanish: HRG.addDays(T, -daysAgo) }, 'hr', token);
    }
    function finish(r, pred, ball) {   // pred(task) -> bajarilgan deb belgilash
      r.tasks.forEach(function (t) {
        if (!pred(t)) return;
        t.holat = 'Bajarildi'; t.bajarildi_sana = t.muddat <= T ? t.muddat : T; t.kim = t.masul === 'Xodim' ? 'xodim' : 'hr';
        if (t.yopilish === 'test') { t.ball = ball || 85; t.urinish = 1; }
      });
    }
    // 1) Sotuv menejeri, 9-kun (8-kun so'rovnomasi ochiq): muddati kelgan hamma narsa bajarilgan, faqat «Mahsulot testi» kutilmoqda (10/17)
    var a = mk('Sotuv menejeri', 'Sardor Karimov', '+998 90 111 22 33', 'Jasur Aliyev', 8, 'demo');
    if (a) {
      finish(a, function (t) { return t.muddat <= T && !(t.yopilish === 'test' && t.test_id === 'TS-0002'); }, 88);
      ob.fb.push({ id: 'OF-0001', reja_id: a.plan.id, turi: 'mentor', muallif: 'Jasur Aliyev', sana: HRG.addDays(T, -2), ball: 4, matn: "Tez o'rganyapti, Bitrix24 voronkasini yaxshi o'zlashtirdi." });
    }
    // 2) Instruktor, 9-kun: ikkita muddati o'tgan vazifa
    var b = mk('Instruktor', 'Bobur Rahimov', '+998 93 222 33 44', 'Ergash Tursunov', 9, 'demo-instruktor');
    if (b) finish(b, function (t) { return t.muddat <= T && ['Ilovada dars jadvali bilan ishlash', 'Avtodrom va ichki imtihon tartibi'].indexOf(t.nomi) < 0; });
    // 3) Arab tili o'qituvchisi, 20-kun: 11/13 (85%)
    var c = mk("Arab tili o'qituvchisi", 'Madina Yusupova', '+998 97 333 44 55', 'Dilnoza Saidova', 20, 'demo-arabtili');
    if (c) {
      finish(c, function (t) { return t.muddat <= T; }, 90);
      ob.fb.push({ id: 'OF-0002', reja_id: c.plan.id, turi: 'mentor', muallif: 'Dilnoza Saidova', sana: HRG.addDays(T, -13), ball: 5, matn: "Bolalar bilan yaxshi til topishdi, darslari qiziqarli." },
        { id: 'OF-0003', reja_id: c.plan.id, turi: 'mentor', muallif: 'Dilnoza Saidova', sana: HRG.addDays(T, -6), ball: 4, matn: "Metodika bo'yicha bilimi yaxshi, vaqtni boshqarishda biroz mashq kerak." },
        { id: 'OF-0004', reja_id: c.plan.id, turi: 'sorovnoma', muallif: 'Madina Yusupova', sana: HRG.addDays(T, -10), ball: 5, matn: 'Jamoa juda yaxshi kutib oldi.' });
    }
    // 4) Yakunlangan sinov muddatlari (Rahbar kabineti uchun: oxirgi 90 kunda o'tgan / o'tmagan)
    [['Sotuv menejeri', 'Aziza Normatova', 70, 'Yakunlandi', 'd-ok1'], ['Instruktor', 'Sanjar Qosimov', 75, 'Yakunlandi', 'd-ok2'], ["Arab tili o'qituvchisi", 'Zarina Ergasheva', 80, 'Yakunlandi', 'd-ok3'],
      ['Instruktor', 'Doniyor Hasanov', 78, 'Xayrlashildi', 'd-no1'], ['Sotuv menejeri', 'Bekzod Aliyev', 66, 'Xayrlashildi', 'd-no2']].forEach(function (x) {
      var r = mk(x[0], x[1], '+998 90 000 00 00', 'Mentor', x[2], x[4]);
      if (!r) return;
      finish(r, function () { return true; }, 86);
      if (x[3] === 'Xayrlashildi') r.tasks.forEach(function (t, i) { if (i % 3 === 2) { t.holat = 'Kutilmoqda'; t.bajarildi_sana = ''; t.kim = ''; } });
      r.plan.holat = x[3]; r.plan.qaror_izoh = x[3] === 'Yakunlandi' ? 'Sinovdan muvaffaqiyatli o\'tdi.' : "Sinov natijasi qoniqarsiz, hamkorlik to'xtatildi.";
    });
    ob.seq.fb = ob.fb.length;
    return ob;
  }
  function obTokenOf(ob) { var s = 'demo-'; for (var i = 0; i < 12; i++) s += 'abcdef0123456789'[Math.floor(Math.random() * 16)]; return s; }
  function obCreate(ob, d, login, token) {
    var tp = ob.tpls.filter(function (t) { return t.id === d.shablon_id; })[0];
    var plan = { id: 'OB-' + String(++ob.seq.plan).padStart(4, '0'), nomzod_id: d.nomzod_id || '', ism: d.ism, telefon: d.telefon || '', kompaniya: d.kompaniya, lavozim: tp.lavozim, shablon_id: tp.id, mentor: d.mentor || '',
      boshlanish: d.boshlanish, sinov_tugash: HRG.addDays(d.boshlanish, tp.sinov_kun), holat: 'Jarayonda', token: token || obTokenOf(ob), qaror_izoh: '', yaratgan: login, yaratilgan: nowIso() };
    var tasks = ob.tpltasks.filter(function (x) { return x.shablon_id === tp.id; }).sort(function (a, b) { return a.bosqich - b.bosqich || a.tartib - b.tartib; }).map(function (x) {
      return { id: 'OT-' + String(++ob.seq.task).padStart(5, '0'), reja_id: plan.id, bosqich: x.bosqich, tartib: x.tartib, nomi: x.nomi, tavsif: x.tavsif, masul: x.masul, yopilish: x.yopilish, material_url: x.material_url, test_id: x.test_id,
        muddat: HRG.addDays(d.boshlanish, x.kun), holat: 'Kutilmoqda', bajarildi_sana: '', kim: '', ball: null, urinish: 0, izoh: '' };
    });
    ob.plans.push(plan); tasks.forEach(function (t) { ob.tasks.push(t); });
    return { plan: plan, tasks: tasks };
  }
  var obFind = function (arr, id) { return arr.filter(function (x) { return x.id === id; })[0]; };
  // Kompaniyaga qirqilgan onboarding ma'lumoti (serverdagi aObAll_(user) nusxasi); co bo'sh bo'lsa — hammasi
  function obScoped(co) {
    var ob = S.ob;
    if (!co) return ob;
    var tpl = {}, plan = {}, test = {};
    ob.tpls.forEach(function (t) { if (t.kompaniya === co) tpl[t.id] = true; });
    ob.plans.forEach(function (p) { if (p.kompaniya === co) plan[p.id] = true; });
    var tt = ob.tpltasks.filter(function (t) { return tpl[t.shablon_id]; });
    tt.forEach(function (t) { if (t.test_id) test[t.test_id] = true; });
    (ob.kun || []).concat(ob.naz || []).forEach(function (k) { if (tpl[k.shablon_id]) String(k.test_id || '').split(',').forEach(function (id) { if (id.trim()) test[id.trim()] = true; }); });
    return { tpls: ob.tpls.filter(function (t) { return tpl[t.id]; }), tpltasks: tt, plans: ob.plans.filter(function (p) { return plan[p.id]; }), tasks: ob.tasks.filter(function (t) { return plan[t.reja_id]; }),
      tests: ob.tests.filter(function (t) { return test[t.id]; }), fb: ob.fb.filter(function (f) { return plan[f.reja_id]; }) };
  }
  function obPlanBy(token) {
    var p = /^obs_/.test(token || '') ? obSess(token) : S.ob.plans.filter(function (x) { return x.token === token; })[0];
    if (!p) fail('BAD_LINK', "Havola noto'g'ri yoki eskirgan. HR xodimidan yangi havola so'rang.");
    if (p.holat === 'Xayrlashildi') fail('REVOKED', 'Bu havola endi faol emas.');
    return p;
  }
  function obPubTask(t) { var o = clone(t); delete o.kim; delete o.izoh; return o; }
  function obTestMeta(t) { return { id: t.id, nomi: t.nomi, otish_bali: t.otish_bali, vaqt_daqiqa: t.vaqt_daqiqa, max_urinish: t.max_urinish, savol_soni: t.savollar.length }; }
  function obOwn(p, id) { var t = obFind(S.ob.tasks, id); if (!t || t.reja_id !== p.id) fail('NOT_FOUND', 'Topshiriq topilmadi.'); return t; }
  function obDone(t, kim) { t.holat = 'Bajarildi'; t.bajarildi_sana = HRG.today(); t.kim = kim; }
  function obCleanQs(arr) {
    if (!Array.isArray(arr) || !arr.length) fail('BAD_REQUEST', "Kamida bitta savol qo'shing.");
    return arr.map(function (q, i) {
      var text = String(q.q || '').trim(), opts = (q.options || []).map(function (o) { return String(o || '').trim(); });
      if (!text) fail('BAD_REQUEST', (i + 1) + '-savol matnini kiriting.');
      if (opts.length < 2 || opts.length > 6 || opts.some(function (o) { return !o; })) fail('BAD_REQUEST', (i + 1) + "-savolda 2 dan 6 gacha to'ldirilgan javob bo'lishi kerak.");
      if (!(q.correct >= 0 && q.correct < opts.length)) fail('BAD_REQUEST', (i + 1) + "-savol uchun to'g'ri javobni belgilang.");
      return { q: text, options: opts, correct: +q.correct };
    });
  }
  Object.assign(H, {
    obCreatePlan: function (u, p) {
      var ism = String(p.ism || '').trim(); if (ism.length < 2) fail('BAD_REQUEST', 'Xodim ismini kiriting.');
      if (['savod', 'avto'].indexOf(p.kompaniya) < 0) fail('BAD_REQUEST', 'Kompaniyani tanlang.');
      var tp = obFind(S.ob.tpls, p.shablon_id); if (!tp) fail('BAD_REQUEST', 'Shablonni tanlang.');
      if (tp.kompaniya !== p.kompaniya) fail('BAD_REQUEST', 'Shablon boshqa kompaniyaga tegishli.');
      if (!tp.faol) fail('BAD_REQUEST', 'Shablon faol emas.');
      if (p.nomzod_id && S.ob.plans.some(function (x) { return x.nomzod_id === p.nomzod_id && x.holat === 'Jarayonda'; })) fail('BAD_REQUEST', 'Bu nomzod uchun onboarding allaqachon boshlangan.');
      if (!S.ob.tpltasks.some(function (x) { return x.shablon_id === tp.id; })) fail('BAD_REQUEST', "Shablonda vazifalar yo'q.");
      var r = obCreate(S.ob, { ism: ism, telefon: p.telefon, kompaniya: p.kompaniya, shablon_id: tp.id, mentor: p.mentor, boshlanish: p.boshlanish || HRG.today(), nomzod_id: p.nomzod_id }, u.login);
      logA(u, 'obCreatePlan', r.plan.id + ' ' + ism); return clone(r);
    },
    obUpdateTask: function (u, p) {
      var t = obFind(S.ob.tasks, p.id); if (!t) fail('NOT_FOUND', 'Topshiriq topilmadi.');
      if (p.holat !== undefined) {
        if (['Kutilmoqda', 'Bajarildi'].indexOf(p.holat) < 0) fail('BAD_REQUEST', "Holat noto'g'ri.");
        if (p.holat === 'Bajarildi' && t.holat !== 'Bajarildi') obDone(t, u.login); else if (p.holat === 'Kutilmoqda') { t.holat = 'Kutilmoqda'; t.bajarildi_sana = ''; t.kim = ''; }
      }
      if (p.izoh !== undefined) t.izoh = String(p.izoh);
      return clone(t);
    },
    obAddFeedback: function (u, p) {
      var pl = obFind(S.ob.plans, p.reja_id); if (!pl) fail('NOT_FOUND', 'Onboarding rejasi topilmadi.');
      if (p.turi !== 'mentor' && p.turi !== 'baholash') fail('BAD_REQUEST', "Fikr turi noto'g'ri.");
      var ball = Math.round(+p.ball); if (!(ball >= 1 && ball <= 5)) fail('BAD_REQUEST', 'Bahoni 1 dan 5 gacha tanlang.');
      var matn = String(p.matn || '').trim(); if (!matn) fail('BAD_REQUEST', 'Fikr matnini yozing.');
      var f = { id: 'OF-' + String(++S.ob.seq.fb).padStart(4, '0'), reja_id: pl.id, turi: p.turi, muallif: u.ism, sana: HRG.today(), ball: ball, matn: matn };
      S.ob.fb.push(f); return clone(f);
    },
    obSetPlanStatus: function (u, p) {
      var pl = obFind(S.ob.plans, p.id); if (!pl) fail('NOT_FOUND', 'Onboarding rejasi topilmadi.');
      if (OB_PLAN_ST.indexOf(p.holat) < 0) fail('BAD_REQUEST', "Holat noto'g'ri.");
      pl.holat = p.holat; pl.qaror_izoh = String(p.qaror_izoh || ''); logA(u, 'obSetPlanStatus', pl.id + ' -> ' + p.holat); return clone(pl);
    },
    obRegenerateToken: function (u, p) {
      var pl = obFind(S.ob.plans, p.id); if (!pl) fail('NOT_FOUND', 'Onboarding rejasi topilmadi.');
      pl.token = obTokenOf(S.ob); return clone(pl);
    },
    obDeletePlan: function (u, p) {
      var pl = obFind(S.ob.plans, p.id); if (!pl) fail('NOT_FOUND', 'Onboarding rejasi topilmadi.');
      S.ob.plans = S.ob.plans.filter(function (x) { return x !== pl; }); S.ob.tasks = S.ob.tasks.filter(function (x) { return x.reja_id !== pl.id; }); S.ob.fb = S.ob.fb.filter(function (x) { return x.reja_id !== pl.id; });
      return true;
    },
    obSaveTemplate: function (u, p) {
      var nomi = String(p.nomi || '').trim(); if (nomi.length < 2) fail('BAD_REQUEST', 'Shablon nomini kiriting.');
      if (['savod', 'avto'].indexOf(p.kompaniya) < 0) fail('BAD_REQUEST', 'Kompaniyani tanlang.');
      if (!String(p.lavozim || '').trim()) fail('BAD_REQUEST', 'Lavozimni kiriting.');
      var kun = Math.floor(+p.sinov_kun); if (!(kun >= 1 && kun <= 365)) fail('BAD_REQUEST', "Sinov muddati 1 dan 365 kungacha bo'lishi kerak.");
      var f = { kompaniya: p.kompaniya, lavozim: String(p.lavozim).trim(), nomi: nomi, sinov_kun: kun, faol: p.faol !== false }, t;
      if (p.id) { t = obFind(S.ob.tpls, p.id); if (!t) fail('NOT_FOUND', 'Shablon topilmadi.'); Object.assign(t, f); }
      else { t = Object.assign({ id: 'TP-' + String(++S.ob.seq.tpl).padStart(4, '0'), yaratilgan: nowIso() }, f); S.ob.tpls.push(t); }
      return clone(t);
    },
    obDeleteTemplate: function (u, p) {
      var t = obFind(S.ob.tpls, p.id); if (!t) fail('NOT_FOUND', 'Shablon topilmadi.');
      if (S.ob.plans.some(function (x) { return x.shablon_id === t.id; })) fail('BAD_REQUEST', "Bu shablon bo'yicha onboarding rejalari bor. O'chirish o'rniga faolsizlantiring.");
      S.ob.tpls = S.ob.tpls.filter(function (x) { return x !== t; }); S.ob.tpltasks = S.ob.tpltasks.filter(function (x) { return x.shablon_id !== t.id; }); return true;
    },
    obSaveTemplateTask: function (u, p) {
      var tp = obFind(S.ob.tpls, p.shablon_id); if (!tp) fail('NOT_FOUND', 'Shablon topilmadi.');
      var nomi = String(p.nomi || '').trim(); if (nomi.length < 2) fail('BAD_REQUEST', 'Vazifa nomini kiriting.');
      var bosqich = Math.floor(+p.bosqich); if (!(bosqich >= 0 && bosqich <= 5)) fail('BAD_REQUEST', "Bosqich noto'g'ri.");
      if (OB_MASUL.indexOf(p.masul) < 0) fail('BAD_REQUEST', "Mas'ul noto'g'ri.");
      if (OB_YOP.indexOf(p.yopilish) < 0) fail('BAD_REQUEST', "Yopilish turi noto'g'ri.");
      var kun = Math.floor(+p.kun); if (!(kun >= -30 && kun <= 365)) fail('BAD_REQUEST', "Kun -30 (boshlanishidan 30 kun oldin) dan 365 gacha bo'lishi kerak.");
      var url = String(p.material_url || '').trim(); if (url && !/^https?:\/\/\S+$/i.test(url)) fail('BAD_REQUEST', 'Material havolasi http:// yoki https:// bilan boshlanishi kerak.');
      var testId = p.yopilish === 'test' ? String(p.test_id || '') : '';
      if (p.yopilish === 'test') { if (!obFind(S.ob.tests, testId)) fail('BAD_REQUEST', 'Test turi uchun testni tanlang.'); if (p.masul !== 'Xodim') fail('BAD_REQUEST', "Test faqat xodim tomonidan topshiriladi (mas'ul: Xodim)."); }
      var f = { shablon_id: tp.id, bosqich: bosqich, nomi: nomi, tavsif: String(p.tavsif || ''), masul: p.masul, kun: kun, yopilish: p.yopilish, material_url: url, test_id: testId }, t;
      var tartib = p.tartib > 0 ? Math.floor(+p.tartib) : 0;
      if (p.id) { t = obFind(S.ob.tpltasks, p.id); if (!t) fail('NOT_FOUND', 'Shablon vazifasi topilmadi.'); Object.assign(t, f); if (tartib) t.tartib = tartib; }
      else {
        var mx = 0; S.ob.tpltasks.forEach(function (x) { if (x.shablon_id === tp.id && x.bosqich === bosqich && x.tartib > mx) mx = x.tartib; });
        t = Object.assign({ id: 'TT-' + String(++S.ob.seq.tt).padStart(4, '0'), tartib: tartib || mx + 1 }, f); S.ob.tpltasks.push(t);
      }
      return clone(t);
    },
    obDeleteTemplateTask: function (u, p) {
      var t = obFind(S.ob.tpltasks, p.id); if (!t) fail('NOT_FOUND', 'Shablon vazifasi topilmadi.');
      S.ob.tpltasks = S.ob.tpltasks.filter(function (x) { return x !== t; }); return true;
    },
    obSaveTest: function (u, p) {
      var nomi = String(p.nomi || '').trim(); if (nomi.length < 2) fail('BAD_REQUEST', 'Test nomini kiriting.');
      var ball = Math.round(+p.otish_bali), vaqt = Math.round(+p.vaqt_daqiqa), urin = Math.round(+p.max_urinish);
      if (!(ball >= 1 && ball <= 100)) fail('BAD_REQUEST', "O'tish bali 1 dan 100 gacha bo'lishi kerak.");
      if (!(vaqt >= 1 && vaqt <= 180)) fail('BAD_REQUEST', "Vaqt 1 dan 180 daqiqagacha bo'lishi kerak.");
      if (!(urin >= 1 && urin <= 20)) fail('BAD_REQUEST', "Urinishlar soni 1 dan 20 gacha bo'lishi kerak.");
      var f = { nomi: nomi, otish_bali: ball, vaqt_daqiqa: vaqt, max_urinish: urin, savollar: obCleanQs(p.savollar) }, t;
      if (p.id) { t = obFind(S.ob.tests, p.id); if (!t) fail('NOT_FOUND', 'Test topilmadi.'); Object.assign(t, f); }
      else { t = Object.assign({ id: 'TS-' + String(++S.ob.seq.test).padStart(4, '0') }, f); S.ob.tests.push(t); }
      return clone(t);
    },
    obDeleteTest: function (u, p) {
      var t = obFind(S.ob.tests, p.id); if (!t) fail('NOT_FOUND', 'Test topilmadi.');
      if (S.ob.tpltasks.some(function (x) { return x.test_id === t.id; })) fail('BAD_REQUEST', 'Bu test shablon vazifalarida ishlatilmoqda. Avval vazifalardan olib tashlang.');
      S.ob.tests = S.ob.tests.filter(function (x) { return x !== t; }); return true;
    },
    // ---- xodim sahifasi (ochiq, faqat havola tokeni) ----
    obEmployeeView: function (u, p) {
      var pl = obPlanBy(p.token), tasks = S.ob.tasks.filter(function (t) { return t.reja_id === pl.id; }), meta = {};
      tasks.forEach(function (t) { var x = t.test_id && obFind(S.ob.tests, t.test_id); if (x) meta[x.id] = obTestMeta(x); });
      var tp = obFind(S.ob.tpls, pl.shablon_id);
      return { today: HRG.today(), plan: { ism: pl.ism, kompaniya: pl.kompaniya, lavozim: pl.lavozim, mentor: pl.mentor, boshlanish: pl.boshlanish, sinov_tugash: pl.sinov_tugash, sinov_kun: tp ? tp.sinov_kun : HRG.dayDiff(pl.boshlanish, pl.sinov_tugash), holat: pl.holat },
        tasks: tasks.filter(function (t) { return t.bosqich < 5; }).map(obPubTask).sort(function (a, b) { return a.bosqich - b.bosqich || a.tartib - b.tartib; }), tests: meta,
        sorovnoma_soni: S.ob.fb.filter(function (f) { return f.reja_id === pl.id && f.turi === 'sorovnoma'; }).length };
    },
    obEmployeeDone: function (u, p) {
      var pl = obPlanBy(p.token), t = obOwn(pl, p.taskId);
      if (t.masul !== 'Xodim' || t.yopilish !== 'belgi') fail('FORBIDDEN', 'Bu topshiriqni siz belgilay olmaysiz.');
      if (t.holat !== 'Bajarildi') obDone(t, 'xodim');
      return obPubTask(t);
    },
    obTestStart: function (u, p) {
      var pl = obPlanBy(p.token), t = obOwn(pl, p.taskId);
      if (t.masul !== 'Xodim' || t.yopilish !== 'test') fail('BAD_REQUEST', 'Bu topshiriq test emas.');
      if (t.holat === 'Bajarildi') fail('BAD_REQUEST', 'Test allaqachon topshirilgan.');
      var test = obFind(S.ob.tests, t.test_id); if (!test) fail('NOT_FOUND', 'Test topilmadi. HR xodimiga murojaat qiling.');
      if (t.urinish >= test.max_urinish) fail('NO_ATTEMPTS', 'Urinishlar tugagan. HR xodimiga murojaat qiling.');
      var key = pl.id + t.id, limit = test.vaqt_daqiqa * 60000, now = Date.now(), st = S.ob.starts[key];
      if (!st || now - st > limit + 60000) st = S.ob.starts[key] = now;
      return { test: obTestMeta(test), urinish: t.urinish, qolgan_urinish: test.max_urinish - t.urinish, qolgan_sek: Math.max(1, Math.round((st + limit - now) / 1000)),
        savollar: test.savollar.map(function (q) { return { q: q.q, options: q.options.slice() }; }) };
    },
    obTestSubmit: function (u, p) {
      var pl = obPlanBy(p.token), t = obOwn(pl, p.taskId);
      if (t.masul !== 'Xodim' || t.yopilish !== 'test') fail('BAD_REQUEST', 'Bu topshiriq test emas.');
      if (t.holat === 'Bajarildi') fail('BAD_REQUEST', 'Test allaqachon topshirilgan.');
      var test = obFind(S.ob.tests, t.test_id); if (!test) fail('NOT_FOUND', 'Test topilmadi.');
      if (t.urinish >= test.max_urinish) fail('NO_ATTEMPTS', 'Urinishlar tugagan. HR xodimiga murojaat qiling.');
      var key = pl.id + t.id, st = S.ob.starts[key]; if (!st) fail('BAD_REQUEST', "Test boshlanmagan yoki vaqti tugagan. Testni qaytadan boshlang.");
      var late = Date.now() - st > test.vaqt_daqiqa * 60000 + 60000, ans = Array.isArray(p.answers) ? p.answers : [], right = 0;
      if (!late) test.savollar.forEach(function (q, i) { if (ans[i] !== null && ans[i] !== undefined && ans[i] !== '' && Math.floor(+ans[i]) === q.correct) right++; });
      var ball = late ? 0 : Math.round(right / test.savollar.length * 100), passed = !late && ball >= test.otish_bali;
      t.urinish++; t.ball = Math.max(ball, t.ball || 0); if (passed) obDone(t, 'xodim'); delete S.ob.starts[key];
      return { ball: ball, otdi: passed, kech: late, otish_bali: test.otish_bali, urinish: t.urinish, max_urinish: test.max_urinish, qolgan_urinish: test.max_urinish - t.urinish, togri: late ? 0 : right, jami: test.savollar.length, task: obPubTask(t) };
    },
    obEmployeeSurvey: function (u, p) {
      var pl = obAuth(p.token, false), ball = Math.round(+p.ball), matn = String(p.matn || '').trim(), davr = p.davr == null ? '' : String(p.davr);
      if (!(ball >= 1 && ball <= 5)) fail('BAD_REQUEST', 'Bahoni 1 dan 5 gacha tanlang.');
      if (davr) {
        var cfg = OB_SORO.filter(function (x) { return x.davr === davr; })[0]; if (!cfg) fail('BAD_REQUEST', "So'rovnoma davri noto'g'ri.");
        if (obCal(pl) < cfg.dan) fail('BAD_REQUEST', davr === '8' ? "So'rovnoma ishga chiqqaningizning 8-kunidan ochiladi." : "Yakuniy so'rovnoma 25-kundan ochiladi.");
        if (!obSoroOpen(pl, cfg)) fail('BAD_REQUEST', "Bu so'rovnoma endi ochiq emas.");
        if (obSoroDone(pl, davr)) fail('BAD_REQUEST', "Bu so'rovnomani allaqachon topshirgansiz. Rahmat!");
        var jv = p.javoblar && typeof p.javoblar === 'object' ? p.javoblar : {}, lines = [cfg.sarlavha];
        OB_SORO_Q.forEach(function (q) { var v = String(jv[q[0]] == null ? '' : jv[q[0]]).replace(/\s+/g, ' ').trim().slice(0, 500); if (v) lines.push(q[1] + ': ' + v); });
        matn = lines.join('\n');
      } else if (HRG.dayDiff(pl.boshlanish, HRG.today()) < 7) fail('BAD_REQUEST', "So'rovnoma ishga chiqqaningizdan 7 kun o'tgach ochiladi.");
      var f = { id: 'OF-' + String(++S.ob.seq.fb).padStart(4, '0'), reja_id: pl.id, turi: 'sorovnoma', muallif: pl.ism, sana: HRG.today(), ball: ball, matn: matn };
      S.ob.fb.push(f);
      if (p.taskId) { var t = obFind(S.ob.tasks, p.taskId); if (t && t.reja_id === pl.id && t.masul === 'Xodim' && t.yopilish === 'belgi' && t.holat !== 'Bajarildi') obDone(t, 'xodim'); }
      return { ok: true, fikr: clone(f) };
    }
  });

  /* ---------- Shartnoma ishlari ---------- */
  var LY_HOLAT = ['', 'jarayonda', 'bajarildi'];
  function lyBuild(T) {
    var seed = window.HRG_LOYIHA_SEED || { bosqichlar: [], ishlar: [] }, stamp = new Date().toISOString(), start = HRG.addDays(T, -30);
    var items = seed.ishlar.map(function (r, i) {
      return { id: 'LY-' + String(i + 1).padStart(4, '0'), bosqich: r[0], guruh: r[1], raqam: r[2], ish: r[3], dod: r[4], isbot: r[5], isbot_havola: '', holat: '', masul: '', izoh: '', bajarildi_sana: '', bajardi: '', tartib: i + 1, yangilangan: stamp, yangilagan: '' };
    });
    items.forEach(function (it, i) {   // demo: 1-bosqichning boshi bajarilgan, bir nechtasi jarayonda
      if (it.bosqich === '1' && i < 6) { it.holat = 'bajarildi'; it.bajarildi_sana = HRG.addDays(T, -28 + i * 3); it.bajardi = 'hr'; }
      else if (it.raqam === '1.7' || it.raqam === '1.8') { it.holat = 'jarayonda'; it.masul = 'Malika Karimova'; }
      else if (it.raqam === 'M.2') { it.holat = 'bajarildi'; it.bajarildi_sana = HRG.addDays(T, -7); it.bajardi = 'ali'; }
    });
    items[0].isbot_havola = 'https://example.com/bayonnoma'; items[1].izoh = 'Buyurtmachi tasdiqladi.';
    return { items: items, boshlanish: start, seq: items.length };
  }
  function lySave(u, d) {
    d = d || {};
    var st = (window.HRG_LOYIHA_SEED || { bosqichlar: [] }).bosqichlar;
    if (!st.some(function (b) { return b.key === String(d.bosqich); })) fail('BAD_REQUEST', 'Bosqichni tanlang.');
    var ish = String(d.ish || '').replace(/\s+/g, ' ').trim().slice(0, 300); if (ish.length < 2) fail('BAD_REQUEST', 'Ish nomini kiriting.');
    var raqam = String(d.raqam || '').trim().slice(0, 20); if (!raqam) fail('BAD_REQUEST', 'Raqamni kiriting (masalan, 2.14).');
    var havola = String(d.isbot_havola || '').trim().slice(0, 500); if (havola && !/^https?:\/\/[^\s]+$/i.test(havola)) fail('BAD_REQUEST', "Isbot havolasi http:// yoki https:// bilan boshlanishi kerak.");
    var holat = LY_HOLAT.indexOf(d.holat) >= 0 ? d.holat : '';
    var f = { bosqich: String(d.bosqich), guruh: String(d.guruh || '').trim().slice(0, 120), raqam: raqam, ish: ish, dod: String(d.dod || '').trim().slice(0, 1000), isbot: String(d.isbot || '').trim().slice(0, 500), isbot_havola: havola, masul: String(d.masul || '').trim().slice(0, 120), izoh: String(d.izoh || '').trim().slice(0, 2000) };
    var it = d.id ? S.ly.items.filter(function (x) { return x.id === d.id; })[0] : null;
    if (d.id && !it) fail('NOT_FOUND', 'Ish topilmadi.');
    if (!it) { it = { id: 'LY-' + String(++S.ly.seq).padStart(4, '0'), holat: '', bajarildi_sana: '', bajardi: '', tartib: S.ly.items.reduce(function (m, x) { return Math.max(m, x.tartib); }, 0) + 1 }; S.ly.items.push(it); }
    Object.assign(it, f);
    if (holat === 'bajarildi') { if (it.holat !== 'bajarildi') { it.bajarildi_sana = HRG.today(); it.bajardi = u.login; } } else { it.bajarildi_sana = ''; it.bajardi = ''; }
    it.holat = holat; it.yangilangan = nowIso(); it.yangilagan = u.login;
    logA(u, 'loyihaSave', it.id + ' ' + it.raqam); return clone(it);
  }
  Object.assign(H, {
    loyihaSave: function (u, p) { return lySave(u, p.item || p); },
    loyihaToggle: function (u, p) {
      var it = S.ly.items.filter(function (x) { return x.id === p.id; })[0]; if (!it) fail('NOT_FOUND', 'Ish topilmadi.');
      if (p.bajarildi === true) { if (it.holat !== 'bajarildi') { it.holat = 'bajarildi'; it.bajarildi_sana = HRG.today(); it.bajardi = u.login; } }
      else if (it.holat === 'bajarildi') { it.holat = ''; it.bajarildi_sana = ''; it.bajardi = ''; }
      it.yangilangan = nowIso(); it.yangilagan = u.login; logA(u, 'loyihaToggle', it.id); return clone(it);
    },
    loyihaDelete: function (u, p) {
      var n = S.ly.items.length; S.ly.items = S.ly.items.filter(function (x) { return x.id !== p.id; });
      if (n === S.ly.items.length) fail('NOT_FOUND', 'Ish topilmadi.'); logA(u, 'loyihaDelete', p.id); return true;
    },
    loyihaSettings: function (u, p) {
      var v = p.qiymat ? String(p.qiymat).slice(0, 10) : ''; if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) fail('BAD_REQUEST', "Sana noto'g'ri.");
      S.ly.boshlanish = v; logA(u, 'loyihaSettings', 'boshlanish = ' + v); return { key: 'boshlanish', qiymat: v };
    }
  });

  /* ---------- Tashkiliy tuzilma (demo): serverdagi aOrg* funksiyalarining nusxasi ---------- */
  var ORG_TOIFA = ['rahbar', 'mutaxassis', 'ishchi'], ORG_RANG = ['#047A3A', '#216BF4', '#B7791F', '#7B3FB5', '#C2410C', '#0E7490', '#BE185D', '#4B5563'], ORG_BOL = ['umumiy', 'vazifalar', 'huquqlar', 'javobgarlik', 'qoshimcha'];
  function orgNorm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[ʻʼ`´’‘]/g, "'").replace(/\s+/g, ' ').trim(); }
  var ORG_FIL_TURI = ['filial', 'bosh_ofis', 'avtodrom', 'boshqa'], ORG_YO = ['rahbariyat', 'front', 'back'];
  function orgFilKey(n) { return HRG.filial.key(n); }
  function orgFilKeys(f) { return [orgFilKey(f.nomi)].concat((f.muqobil_nomlar || []).map(orgFilKey)).filter(Boolean); }
  function orgYoDef(n) { n = orgNorm(n); return n === 'rahbariyat' ? 'rahbariyat' : (n === "sotuv bo'limi" || n === "o'quv bo'limi" || n === 'filiallar boshqaruvi' ? 'front' : 'back'); }
  function orgFind(arr, id) { id = String(id || ''); return id ? arr.filter(function (x) { return x.id === id; })[0] || null : null; }
  var ORG_COS = ['savod', 'avto'];
  function orgIds(v) { return (Array.isArray(v) ? v : String(v || '').split(',')).map(function (x) { return String(x).trim(); }).filter(Boolean); }
  // Bo'lim/lavozim kompaniyasi: 'savod' | 'avto' | 'savod,avto' (umumiy) — serverdagi orgCosOf2_ nusxasi
  function orgCosOf(r) { var v = Array.isArray(r) ? r : String(r && r.kompaniya !== undefined ? r.kompaniya : r || '').split(','); v = v.map(function (x) { return String(x).trim(); }); return ORG_COS.filter(function (c) { return v.indexOf(c) >= 0; }); }
  function orgHasCo(r, co) { return orgCosOf(r).indexOf(co) >= 0; }
  function orgShared(r) { return orgCosOf(r).length > 1; }
  function orgCoKey(r) { var c = orgCosOf(r); return c.length > 1 ? 'umumiy' : (c[0] || ''); }
  function orgCoList(v) { var arr = Array.isArray(v) ? v : (String(v || '') === 'umumiy' ? ORG_COS.slice() : String(v || '').split(',')), out = orgCosOf(arr); if (!out.length) fail('BAD_REQUEST', 'Kompaniyani tanlang.'); return out; }
  function orgBossFor(arr, l, co, field) { var ids = orgIds(l && l[field || 'bosh_lavozim_id']); for (var i = 0; i < ids.length; i++) { var b = orgFind(arr, ids[i]); if (b && orgHasCo(b, co)) return b.id; } return ''; }
  function orgBossMap(arr, l, field) { var m = {}; orgCosOf(l).forEach(function (c) { m[c] = orgBossFor(arr, l, c, field); }); return m; }
  function orgReachesCo(arr, id, target, field, co) { var seen = {}, cur = orgFind(arr, id); while (cur && !seen[cur.id]) { if (cur.id === target) return true; seen[cur.id] = 1; cur = orgFind(arr, orgBossFor(arr, cur, co, field)); } return false; }
  function orgCosCover(r, cos) { return cos.every(function (c) { return orgHasCo(r, c); }); }
  function orgCosMeet(r, cos) { return cos.some(function (c) { return orgHasCo(r, c); }); }
  // Boshliq (lavozim) / ota (bo'lim) ro'yxatini tekshiradi (serverdagi orgCheckBoss_ nusxasi); tartiblangan vergulli satr qaytaradi
  function orgCheckBoss(arr, cur, cos, bossIn, kind) {
    var isBol = kind === 'bol', field = isBol ? 'ota_id' : 'bosh_lavozim_id';
    var ids = orgIds(bossIn).filter(function (x, i, a) { return a.indexOf(x) === i; });
    if (!ids.length) return '';
    var bs = ids.map(function (id) { var b = orgFind(arr, id); if (!b || !orgCosMeet(b, cos)) fail('BAD_REQUEST', isBol ? "Yuqori bo'limni to'g'ri tanlang." : "Bo'ysunadigan lavozimni to'g'ri tanlang."); return b; });
    cos.forEach(function (c) { if (bs.filter(function (b) { return orgHasCo(b, c); }).length > 1) fail('BAD_REQUEST', (isBol ? "Yuqori bo'lim" : "Bo'ysunadigan lavozim") + ' bitta kompaniya uchun faqat bittadan tanlanadi.'); });
    if (cur) bs.forEach(function (b) { cos.forEach(function (c) { if (orgHasCo(b, c) && orgReachesCo(arr, b.id, cur.id, field, c)) fail('BAD_REQUEST', isBol ? "Bo'lim o'z-o'ziga yoki o'z quyi bo'limiga bo'ysuna olmaydi." : "Lavozim o'z-o'ziga yoki o'z quyi lavozimiga bo'ysuna olmaydi (aylana hosil bo'ladi)."); }); });
    function ord(b) { for (var i = 0; i < cos.length; i++) if (orgHasCo(b, cos[i])) return i; return 9; }
    bs.sort(function (a, b) { return ord(a) - ord(b); });
    return bs.map(function (b) { return b.id; }).join(',');
  }
  function orgBuild() {
    var seed = window.HRG_ORG_SEED || { filiallar: [], bolimlar: [], lavozimlar: [] }, o = { tekshirildi: false, seq: { fil: seed.filiallar.length, bol: seed.bolimlar.length, lav: seed.lavozimlar.length, yor: 0 }, yor: [] };
    o.fil = clone(seed.filiallar); o.bol = clone(seed.bolimlar);
    // Muqobil nomlar (demo): DEMO_ALIAS dagi nomlar tuzilmaga qo'shiladi; boshqalari ataylab yo'q — «moslanmagan» namunasi
    function demoAl(map, r) {
      var out = [];
      orgCosOf(r).forEach(function (c) { (map[c + '|' + r.nomi] || []).forEach(function (a) { if (out.indexOf(a) < 0) out.push(a); }); });
      return out;
    }
    o.bol.forEach(function (b) { b.muqobil_nomlar = demoAl(DEMO_ALIAS.bol, b); });
    o.fil.forEach(function (f) { var al = (DEMO_ALIAS.fil[f.nomi] || []); f.muqobil_nomlar = (f.muqobil_nomlar || []).concat(al.filter(function (a) { return (f.muqobil_nomlar || []).indexOf(a) < 0; })); });
    o.filshtat = [];
    o.lav = seed.lavozimlar.map(function (l) {
      var c = clone(l), tp = (S_ob_tpls() || []).filter(function (t) { return orgCosOf(c.kompaniya).indexOf(t.kompaniya) >= 0 && orgNorm(t.lavozim) === orgNorm(c.shablon); })[0];
      c.onboarding_shablon_id = tp ? tp.id : ''; c.x = null; c.y = null; delete c.shablon; c.muqobil_nomlar = demoAl(DEMO_ALIAS.lav, c); return c;
    });
    // Filial shtati namunasi: Oxunboboyev filiali umumiy limiti 2 (fakt 3 — oshgan), Avtodrom Instruktor limiti 6
    var ox = o.fil.filter(function (f) { return /oxunboboyev|ohunboboyev/.test(HRG.nameKey(f.nomi)); })[0], ad = o.fil.filter(function (f) { return HRG.nameKey(f.nomi) === 'avtodrom'; })[0];
    var inst = o.lav.filter(function (l) { return l.nomi === 'Instruktor' && orgHasCo(l, 'avto'); })[0];
    if (ox) o.filshtat.push({ kompaniya: 'avto', filial_id: ox.id, lavozim_id: '', limit: 2 });
    if (ad && inst) o.filshtat.push({ kompaniya: 'avto', filial_id: ad.id, lavozim_id: inst.id, limit: 6 });
    return o;
  }
  var S_ob_tpls = function () { return S && S.ob ? S.ob.tpls : null; };
  function orgBand(co) {
    var out = { lav: {}, nomatch: {}, empFil: {}, filOther: {}, noFil: 0, byCo: {} }, rv = nmRes();
    S.emps.forEach(function (e) {
      if (e.ish_holati === 'Ishdan ketgan' || (co && e.companies.indexOf(co) < 0)) return;
      var seenLav = {}, other = false, fr = rv.fil(e.filial);   // umumiy lavozimda bitta xodim bir marta sanaladi; e.* — anketadagi asl matn
      if (fr) out.empFil[fr.id] = (out.empFil[fr.id] || 0) + 1; else out.noFil++;
      e.companies.forEach(function (cx) {
        if (co && cx !== co) return;
        var bc = out.byCo[cx] || (out.byCo[cx] = { fil: {}, noFil: { fakt: 0, other: 0, lav: {} } });
        var slot = fr ? (bc.fil[fr.id] || (bc.fil[fr.id] = { fakt: 0, other: 0, lav: {} })) : bc.noFil;
        slot.fakt++;
        var l = e.lavozim ? rv.lav(cx, e.lavozim) : null;
        if (!l) {
          slot.other++; other = true;
          if (e.lavozim) { var kk = cx + '|' + HRG.nameKey(e.lavozim); (out.nomatch[kk] = out.nomatch[kk] || { id: kk, kompaniya: cx, lavozim: e.lavozim, soni: 0 }).soni++; }
          return;
        }
        slot.lav[l.id] = (slot.lav[l.id] || 0) + 1;
        if (seenLav[l.id]) return; seenLav[l.id] = true;
        var b = out.lav[l.id] || (out.lav[l.id] = { band: 0, fil: {}, noFil: 0 }); b.band++;
        if (fr) b.fil[fr.id] = (b.fil[fr.id] || 0) + 1; else b.noFil++;
      });
      if (fr && other) out.filOther[fr.id] = (out.filOther[fr.id] || 0) + 1;
    });
    return out;
  }
  function orgFilFakt(band, co) {
    var out = [];
    Object.keys(band.byCo).forEach(function (cx) {
      if (co && cx !== co) return;
      var bc = band.byCo[cx];
      Object.keys(bc.fil).forEach(function (id) { var o = bc.fil[id]; out.push({ kompaniya: cx, filial_id: id, fakt: o.fakt, other: o.other, lav: o.lav }); });
      if (bc.noFil.fakt) out.push({ kompaniya: cx, filial_id: '', fakt: bc.noFil.fakt, other: bc.noFil.other, lav: bc.noFil.lav });
    });
    return out;
  }
  function orgUsage(band, co) {
    var u = {}; function at(id) { return u[id] || (u[id] = { id: id, lav: 0, emp: 0, cand: 0, vak: 0 }); }
    S.org.lav.forEach(function (l) { if (co && !orgHasCo(l, co)) return; l.filial_ids.forEach(function (id) { at(id).lav++; }); });
    Object.keys(band.empFil).forEach(function (id) { at(id).emp = band.empFil[id]; });
    S.cands.forEach(function (c) { if (c.arxiv || (co && c.kompaniya !== co)) return; var f = HRG.filial.resolve(c.filial, S.org.fil); if (f) at(f.id).cand++; });
    S.vacs.forEach(function (v) { if (!vacIn(v, co)) return; var f = HRG.filial.resolve(v.filial, S.org.fil); if (f) at(f.id).vak++; });
    return Object.keys(u).map(function (k) { return u[k]; });
  }
  function orgLavOut(u, l, band) {
    var b = (band || orgBand()).lav[l.id], o = clone(l);
    o.kompaniya = orgCoKey(l); o.kompaniyalar = orgCosOf(l); o.umumiy = orgShared(l); o.bosh_map = orgBossMap(S.org.lav, l, 'bosh_lavozim_id');
    o.band = b ? b.band : 0; o.band_filial = b ? b.fil : {}; o.band_nofil = b ? b.noFil : 0; o.muqobil_nomlar = (l.muqobil_nomlar || []).slice();
    if (!can(u, 'org.salary')) { delete o.grade; delete o.maosh_min; delete o.maosh_max; }
    return o;
  }
  function orgBolOut(b) { var o = clone(b); o.muqobil_nomlar = (b.muqobil_nomlar || []).slice(); o.kompaniya = orgCoKey(b); o.kompaniyalar = orgCosOf(b); o.umumiy = orgShared(b); o.ota_map = orgBossMap(S.org.bol, b, 'ota_id'); return o; }
  function orgAll(u) {
    var co = cof(u), band = orgBand(co), lavs = S.org.lav.filter(function (l) { return !co || orgHasCo(l, co); }), lavIds = {};
    lavs.forEach(function (l) { lavIds[l.id] = true; });
    return {
      filUsage: orgUsage(band, co), sozlamalar: [{ id: 'filial_tekshirildi', v: !!S.org.tekshirildi }],
      filiallar: clone(S.org.fil.filter(function (f) { return !co || f.kompaniyalar.indexOf(co) >= 0; })), bolimlar: S.org.bol.filter(function (b) { return !co || orgHasCo(b, co); }).map(orgBolOut),
      lavozimlar: lavs.map(function (l) { return orgLavOut(u, l, band); }), yoriqnomalar: clone(S.org.yor.filter(function (y) { return !co || lavIds[y.lavozim_id]; })),
      shablonlar: S.ob.tpls.filter(function (t) { return !co || t.kompaniya === co; }).map(function (t) { return { id: t.id, kompaniya: t.kompaniya, lavozim: t.lavozim, nomi: t.nomi }; }),
      nomalum: Object.keys(band.nomatch).map(function (k) { return band.nomatch[k]; }).sort(function (a, b) { return b.soni - a.soni; }),
      filshtat: clone((S.org.filshtat || []).filter(function (r) { return !co || r.kompaniya === co; })), filfakt: orgFilFakt(band, co)
    };
  }
  function orgTrim(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n); }
  function orgTxt(v, n) { return String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, n); }
  function orgMatn(v) {
    var src = v; if (typeof v === 'string') { try { src = JSON.parse(v); } catch (e) { src = { umumiy: v }; } }
    if (!src || typeof src !== 'object') src = {};
    var o = {}; ORG_BOL.forEach(function (k) { o[k] = orgTxt(src[k], 5000); }); return JSON.stringify(o);
  }
  function orgYorEmpty(y) { if (y.turi === 'fayl') return !y.havola; var m = {}; try { m = JSON.parse(y.matn || '{}'); } catch (e) { } return !ORG_BOL.some(function (k) { return String(m[k] || '').trim(); }); }
  function orgNameKeys(r) { return [r.nomi].concat(r.muqobil_nomlar || []).map(function (x) { return HRG.nameKey(x); }).filter(Boolean); }
  // Muqobil nomlar (bo'lim/lavozim): matn yoki massiv -> tozalangan massiv; boshqa yozuvning nomi/muqobil nomi bilan to'qnashsa xato (serverdagi nusxa)
  function orgAliases(arr, cur, cos, nomi, input, label) {
    var key = HRG.nameKey(nomi), out = [];
    var src = input === undefined ? (cur ? cur.muqobil_nomlar || [] : []) : (Array.isArray(input) ? input : String(input).split(/[\n|]/));
    function add(a) {
      a = orgTrim(a, 120); var k = HRG.nameKey(a); if (!k || k === key || out.some(function (x) { return HRG.nameKey(x) === k; })) return;
      arr.forEach(function (r) { if (orgCosMeet(r, cos) && (!cur || r.id !== cur.id) && orgNameKeys(r).indexOf(k) >= 0) fail('BAD_REQUEST', '«' + a + '» muqobil nomi boshqa ' + label + 'ga tegishli: «' + r.nomi + '».'); });
      out.push(a);
    }
    src.forEach(add);
    if (cur && HRG.nameKey(cur.nomi) !== key) add(cur.nomi);
    return out;
  }
  Object.assign(H, {
    orgMapName: function (u, p) {
      var kind = String(p.kind || ''), co = String(p.kompaniya || ''), text = orgTrim(p.text, 120), id = String(p.id || '').trim();
      var arr = { lavozim: S.org.lav, bolim: S.org.bol, filial: S.org.fil }[kind]; if (!arr) fail('BAD_REQUEST', "Turi noto'g'ri (lavozim, bo'lim yoki filial).");
      if (ORG_COS.indexOf(co) < 0) fail('BAD_REQUEST', 'Kompaniyani tanlang.');
      var isFil = kind === 'filial', key = isFil ? orgFilKey(text) : HRG.nameKey(text); if (!key) fail('BAD_REQUEST', "Moslanadigan matn bo'sh.");
      function inCo(r) { return isFil ? r.kompaniyalar.indexOf(co) >= 0 : orgHasCo(r, co); }
      function kf(x) { return isFil ? orgFilKey(x) : HRG.nameKey(x); }
      var scope = arr.filter(inCo), target = null;
      if (id) { target = orgFind(arr, id); if (!target) fail('NOT_FOUND', 'Tanlangan yozuv topilmadi.'); if (!inCo(target)) fail('BAD_REQUEST', 'Tanlangan yozuv ' + (co === 'savod' ? 'Savod' : 'Avto Akbar') + ' kompaniyasiga tegishli emas.'); }
      var owner = scope.filter(function (r) { return kf(r.nomi) === key; })[0];
      if (owner && !(target && owner.id === target.id)) fail('BAD_REQUEST', target ? '«' + text + "» boshqa yozuvning asosiy nomi: «" + owner.nomi + "». Uni muqobil nom qilib bo'lmaydi." : 'Bu matn «' + owner.nomi + "» yozuvining asosiy nomi — bog'lanishni uzib bo'lmaydi.");
      var n = 0;
      scope.forEach(function (r) {
        if (target && r.id === target.id) return;
        var keep = (r.muqobil_nomlar || []).filter(function (a) { return kf(a) !== key; });
        if (keep.length !== (r.muqobil_nomlar || []).length) { r.muqobil_nomlar = keep; n++; }
      });
      if (target && !owner) { target.muqobil_nomlar = target.muqobil_nomlar || []; if (!target.muqobil_nomlar.some(function (a) { return kf(a) === key; })) { target.muqobil_nomlar.push(text); n++; } }
      logA(u, 'orgMapName', kind + ' ' + co + ' «' + text + '» -> ' + (target ? target.id : 'ajratildi'));
      var res = { org: orgAll(u), changed: n };
      if (can(u, 'emp.view') || can(u, 'stat.emp')) res.employees = H['employees.list'](u);
      return res;
    },
    orgSetFilLimit: function (u, p) {
      var co = String(p.kompaniya || ''), fid = String(p.filial_id || '').trim(), lid = String(p.lavozim_id || '').trim();
      if (ORG_COS.indexOf(co) < 0) fail('BAD_REQUEST', 'Kompaniyani tanlang.');
      var fil = orgFind(S.org.fil, fid); if (!fil || fil.kompaniyalar.indexOf(co) < 0) fail('BAD_REQUEST', "Filialni to'g'ri tanlang (u shu kompaniyaga tegishli bo'lishi kerak).");
      if (lid) { var lv = orgFind(S.org.lav, lid); if (!lv || !orgHasCo(lv, co)) fail('BAD_REQUEST', "Lavozimni to'g'ri tanlang (u shu kompaniyaga tegishli bo'lishi kerak)."); }
      var raw = p.limit, del = raw === null || raw === undefined || String(raw).trim() === '', n = 0;
      if (!del) { n = Number(raw); if (!isFinite(n) || Math.floor(n) !== n || n < 0 || n > 999) fail('BAD_REQUEST', "Limit 0 dan 999 gacha butun son bo'lishi kerak."); }
      var list = S.org.filshtat = S.org.filshtat || [], cur = list.filter(function (r) { return r.kompaniya === co && r.filial_id === fid && r.lavozim_id === lid; })[0];
      if (del) { if (cur) S.org.filshtat = list.filter(function (r) { return r !== cur; }); logA(u, 'orgSetFilLimit', co + ' ' + fid + ' -> olib tashlandi'); return { kompaniya: co, filial_id: fid, lavozim_id: lid, limit: null }; }
      if (cur) cur.limit = n; else { cur = { kompaniya: co, filial_id: fid, lavozim_id: lid, limit: n }; list.push(cur); }
      logA(u, 'orgSetFilLimit', co + ' ' + fid + (lid ? ' ' + lid : '') + ' = ' + n); return clone(cur);
    },
    orgSaveFilial: function (u, p) {
      var d = p.item || p, nomi = orgTrim(d.nomi, 120); if (nomi.length < 2) fail('BAD_REQUEST', 'Filial nomini kiriting.');
      var cur = d.id ? orgFind(S.org.fil, d.id) : null; if (d.id && !cur) fail('NOT_FOUND', 'Filial topilmadi.');
      var cosIn = d.kompaniyalar !== undefined ? d.kompaniyalar : (cur ? cur.kompaniyalar : []);
      var cos = ['savod', 'avto'].filter(function (c) { return (Array.isArray(cosIn) ? cosIn : String(cosIn).split(',')).indexOf(c) >= 0; });
      if (!cos.length) fail('BAD_REQUEST', 'Kamida bitta kompaniyani belgilang (Savod yoki Avto Akbar).');
      var turi = d.turi === undefined ? (cur ? cur.turi : 'filial') : d.turi; if (ORG_FIL_TURI.indexOf(turi) < 0) fail('BAD_REQUEST', "Filial turi noto'g'ri.");
      var key = orgFilKey(nomi);
      S.org.fil.forEach(function (r) { if ((!cur || r.id !== cur.id) && orgFilKeys(r).indexOf(key) >= 0) fail('BAD_REQUEST', 'Bunday nomli filial mavjud: «' + r.nomi + '».'); });
      var alias = [];
      function addAlias(a) {
        a = orgTrim(a, 120); var k = orgFilKey(a); if (!k || k === key || alias.some(function (x) { return orgFilKey(x) === k; })) return;
        S.org.fil.forEach(function (r) { if ((!cur || r.id !== cur.id) && orgFilKeys(r).indexOf(k) >= 0) fail('BAD_REQUEST', '«' + a + '» muqobil nomi boshqa filialga tegishli: «' + r.nomi + '».'); });
        alias.push(a);
      }
      (d.muqobil_nomlar === undefined ? (cur ? cur.muqobil_nomlar : []) : (Array.isArray(d.muqobil_nomlar) ? d.muqobil_nomlar : String(d.muqobil_nomlar).split(/[\n|]/))).forEach(addAlias);
      if (cur && orgFilKey(cur.nomi) !== key) addAlias(cur.nomi);   // nomi o'zgarsa, eski nom avtomatik muqobil nomlarga qo'shiladi
      if (cur) cur.kompaniyalar.forEach(function (c) {
        if (cos.indexOf(c) >= 0) return;
        var n = S.org.lav.filter(function (l) { return orgHasCo(l, c) && l.filial_ids.indexOf(cur.id) >= 0; }).length;
        if (n) fail('BAD_REQUEST', 'Bu filial ' + (c === 'savod' ? 'Savod' : 'Avto Akbar') + ' kompaniyasining ' + n + ' ta lavozimiga biriktirilgan. Avval lavozimlardan olib tashlang.');
      });
      var f = { nomi: nomi, kompaniyalar: cos, turi: turi, manzil: orgTrim(d.manzil, 200), muqobil_nomlar: alias, izoh: orgTxt(d.izoh, 500), faol: d.faol === undefined ? (cur ? cur.faol : true) : !(d.faol === false || d.faol === 'false') };
      if (!cur) { cur = { id: 'FL-' + String(++S.org.seq.fil).padStart(4, '0'), tartib: S.org.fil.reduce(function (m, x) { return Math.max(m, x.tartib); }, 0) + 1 }; S.org.fil.push(cur); }
      Object.assign(cur, f); logA(u, 'orgSaveFilial', cur.id + ' ' + nomi); return clone(cur);
    },
    orgDeleteFilial: function (u, p) {
      var cur = orgFind(S.org.fil, p.id); if (!cur) fail('NOT_FOUND', 'Filial topilmadi.');
      var n = S.org.lav.filter(function (l) { return l.filial_ids.indexOf(cur.id) >= 0; }).length;
      if (n) fail('BAD_REQUEST', 'Bu filial ' + n + " ta lavozimga biriktirilgan. Avval lavozimlardan olib tashlang yoki filialni faolsizlantiring.");
      S.org.fil = S.org.fil.filter(function (x) { return x !== cur; }); logA(u, 'orgDeleteFilial', cur.id); return true;
    },
    orgReorderFilial: function (u, p) {
      var cur = orgFind(S.org.fil, p.id); if (!cur) fail('NOT_FOUND', 'Filial topilmadi.');
      var dir = +p.dir < 0 ? -1 : 1, arr = S.org.fil.slice().sort(function (a, b) { return a.tartib - b.tartib; }), at = arr.indexOf(cur), to = at + dir;
      if (to >= 0 && to < arr.length) { var x = arr[at]; arr[at] = arr[to]; arr[to] = x; }
      arr.forEach(function (r, i) { r.tartib = i + 1; });
      logA(u, 'orgReorderFilial', cur.id); return S.org.fil.map(function (r) { return { id: r.id, tartib: r.tartib }; });
    },
    orgFilialCheck: function (u, p) { S.org.tekshirildi = !(p.qiymat === false || p.qiymat === 'false'); logA(u, 'orgFilialCheck', String(S.org.tekshirildi)); return { filial_tekshirildi: S.org.tekshirildi }; },
    orgSaveBolim: function (u, p) {
      var d = p.item || p, nomi = orgTrim(d.nomi, 120); if (nomi.length < 2) fail('BAD_REQUEST', "Bo'lim nomini kiriting.");
      var cur = d.id ? orgFind(S.org.bol, d.id) : null; if (d.id && !cur) fail('NOT_FOUND', "Bo'lim topilmadi.");
      var cos = cur ? orgCosOf(cur) : orgCoList(d.kompaniya), komp = cos.join(',');
      if (cur && d.kompaniya && orgCoList(d.kompaniya).join(',') !== komp) fail('BAD_REQUEST', "Bo'lim kompaniyasini o'zgartirib bo'lmaydi.");
      S.org.bol.forEach(function (r) { if (orgCosMeet(r, cos) && (!cur || r.id !== cur.id) && orgNameKeys(r).indexOf(HRG.nameKey(nomi)) >= 0) fail('BAD_REQUEST', "Bunday nomli bo'lim mavjud: «" + r.nomi + '».'); });
      var ota = orgCheckBoss(S.org.bol, cur, cos, d.ota_id, 'bol');
      var alB = orgAliases(S.org.bol, cur, cos, nomi, d.muqobil_nomlar, "bo'lim");
      var head = String(d.rahbar_lavozim_id || '');
      if (head) { var hl = orgFind(S.org.lav, head); if (!hl || !orgCosMeet(hl, cos)) fail('BAD_REQUEST', "Rahbar lavozimini to'g'ri tanlang."); }
      var f = { kompaniya: komp, nomi: nomi, ota_id: ota, rahbar_lavozim_id: head, rang: ORG_RANG.indexOf(d.rang) >= 0 ? d.rang : ORG_RANG[S.org.bol.length % ORG_RANG.length], izoh: orgTxt(d.izoh, 500),
        yonalish: d.yonalish === undefined && cur ? (cur.yonalish || orgYoDef(cur.nomi)) : d.yonalish, muqobil_nomlar: alB };
      if (ORG_YO.indexOf(f.yonalish) < 0) fail('BAD_REQUEST', "Yo'nalishni tanlang: Rahbariyat, Front-office yoki Back-office.");
      if (!cur) { cur = { id: 'BL-' + String(++S.org.seq.bol).padStart(4, '0'), tartib: S.org.bol.reduce(function (m, x) { return Math.max(m, x.tartib); }, 0) + 1 }; S.org.bol.push(cur); }
      Object.assign(cur, f); logA(u, 'orgSaveBolim', cur.id + ' ' + nomi); return orgBolOut(cur);
    },
    orgDeleteBolim: function (u, p) {
      var cur = orgFind(S.org.bol, p.id); if (!cur) fail('NOT_FOUND', "Bo'lim topilmadi.");
      var nl = S.org.lav.filter(function (l) { return l.bolim_id === cur.id; }).length;
      if (nl) fail('BAD_REQUEST', "Bu bo'limda " + nl + " ta lavozim bor. Avval ularni boshqa bo'limga ko'chiring yoki o'chiring.");
      var nc = S.org.bol.filter(function (b) { return orgIds(b.ota_id).indexOf(cur.id) >= 0; }).length;
      if (nc) fail('BAD_REQUEST', "Bu bo'limning " + nc + " ta quyi bo'limi bor. Avval ularni boshqa bo'limga ko'chiring yoki o'chiring.");
      S.org.bol = S.org.bol.filter(function (x) { return x !== cur; }); logA(u, 'orgDeleteBolim', cur.id); return true;
    },
    orgSaveLavozim: function (u, p) {
      var d = p.item || p, nomi = orgTrim(d.nomi, 120); if (nomi.length < 2) fail('BAD_REQUEST', 'Lavozim nomini kiriting.');
      var cur = d.id ? orgFind(S.org.lav, d.id) : null; if (d.id && !cur) fail('NOT_FOUND', 'Lavozim topilmadi.');
      var cos = cur ? orgCosOf(cur) : orgCoList(d.kompaniya), komp = cos.join(',');
      if (cur && d.kompaniya && orgCoList(d.kompaniya).join(',') !== komp) fail('BAD_REQUEST', "Lavozim kompaniyasini o'zgartirib bo'lmaydi.");
      S.org.lav.forEach(function (r) { if (orgCosMeet(r, cos) && (!cur || r.id !== cur.id) && orgNameKeys(r).indexOf(HRG.nameKey(nomi)) >= 0) fail('BAD_REQUEST', "Bunday nomli lavozim mavjud: «" + r.nomi + '».'); });
      var bol = orgFind(S.org.bol, d.bolim_id); if (!bol || !orgCosCover(bol, cos)) fail('BAD_REQUEST', "Bo'limni tanlang (u lavozimning barcha kompaniyalarini qamrab olishi kerak).");
      var boss = orgCheckBoss(S.org.lav, cur, cos, d.bosh_lavozim_id, 'lav');
      var alL = orgAliases(S.org.lav, cur, cos, nomi, d.muqobil_nomlar, 'lavozim');
      var shtat = Math.floor(+d.shtat || 0); if (shtat < 0 || shtat > 999) fail('BAD_REQUEST', "Shtat 0 dan 999 gacha bo'lishi kerak.");
      var fids = (Array.isArray(d.filial_ids) ? d.filial_ids : []).filter(function (id, i, a) { var f = orgFind(S.org.fil, id); return f && cos.some(function (c) { return f.kompaniyalar.indexOf(c) >= 0; }) && a.indexOf(id) === i; });
      var tpl = String(d.onboarding_shablon_id || '');
      if (tpl) { var tp = orgFind(S.ob.tpls, tpl); if (!tp || cos.indexOf(tp.kompaniya) < 0) fail('BAD_REQUEST', 'Onboarding shabloni topilmadi.'); }
      var f = { kompaniya: komp, bolim_id: bol.id, nomi: nomi, bosh_lavozim_id: boss, muqobil_nomlar: alL, shtat: shtat, toifa: ORG_TOIFA.indexOf(d.toifa) >= 0 ? d.toifa : 'mutaxassis', filial_ids: fids,
        talablar: orgTxt(d.talablar, 3000), vazifalar: orgTxt(d.vazifalar, 3000), kpi: orgTxt(d.kpi, 2000), ish_tartibi: orgTxt(d.ish_tartibi, 1000), onboarding_shablon_id: tpl,
        x: d.x == null || d.x === '' ? null : Math.round(+d.x), y: d.y == null || d.y === '' ? null : Math.round(+d.y), faol: !(d.faol === false || d.faol === 'false') };
      if (can(u, 'org.salary')) {
        var mn = Math.max(0, Math.floor(+d.maosh_min || 0)), mx = Math.max(0, Math.floor(+d.maosh_max || 0));
        if (mn && mx && mn > mx) fail('BAD_REQUEST', "Minimal maosh maksimaldan katta bo'lishi mumkin emas.");
        f.grade = orgTrim(d.grade, 20); f.maosh_min = mn; f.maosh_max = mx;
      } else if (!cur) { f.grade = ''; f.maosh_min = 0; f.maosh_max = 0; }
      if (!cur) { cur = { id: 'LV-' + String(++S.org.seq.lav).padStart(4, '0'), tartib: S.org.lav.reduce(function (m, x) { return Math.max(m, x.tartib); }, 0) + 1 }; S.org.lav.push(cur); }
      Object.assign(cur, f); logA(u, 'orgSaveLavozim', cur.id + ' ' + nomi); return orgLavOut(u, cur);
    },
    orgDeleteLavozim: function (u, p) {
      var cur = orgFind(S.org.lav, p.id); if (!cur) fail('NOT_FOUND', 'Lavozim topilmadi.');
      var ns = S.org.lav.filter(function (l) { return orgIds(l.bosh_lavozim_id).indexOf(cur.id) >= 0; }).length;
      if (ns) fail('BAD_REQUEST', 'Bu lavozimga ' + ns + " ta lavozim bo'ysunadi. Avval ularni boshqa lavozimga ko'chiring yoki o'chiring.");
      S.org.bol.forEach(function (b) { if (b.rahbar_lavozim_id === cur.id) b.rahbar_lavozim_id = ''; });
      S.org.yor = S.org.yor.filter(function (y) { return y.lavozim_id !== cur.id; });
      S.org.lav = S.org.lav.filter(function (x) { return x !== cur; }); logA(u, 'orgDeleteLavozim', cur.id); return true;
    },
    orgMove: function (u, p) {
      var cur = orgFind(S.org.lav, p.id); if (!cur) fail('NOT_FOUND', 'Lavozim topilmadi.');
      var cos = orgCosOf(cur), f = {}, n = 0;
      if (Object.prototype.hasOwnProperty.call(p, 'bosh_lavozim_id')) {
        var raw = orgIds(p.bosh_lavozim_id), list = raw, kc = String(p.kompaniya || '');
        if (cos.length > 1 && kc) {   // umumiy lavozim: faqat shu kompaniyadagi boshliq almashadi
          if (cos.indexOf(kc) < 0) fail('BAD_REQUEST', 'Lavozim bu kompaniyaga tegishli emas.');
          var oldB = orgFind(S.org.lav, orgBossFor(S.org.lav, cur, kc, 'bosh_lavozim_id')), nb = raw[0] ? orgFind(S.org.lav, raw[0]) : null;
          if (oldB) cos.forEach(function (c) { if (c !== kc && orgHasCo(oldB, c) && !(nb && orgHasCo(nb, c))) fail('BAD_REQUEST', "Bu lavozim ikkala kompaniyada ham «" + oldB.nomi + "»ga bo'ysunadi. Boshliqni lavozimni tahrirlash oynasida kompaniyalar bo'yicha alohida o'zgartiring."); });
          list = orgIds(cur.bosh_lavozim_id).filter(function (id) { return !oldB || id !== oldB.id; }).concat(raw.slice(0, 1));
        }
        f.bosh_lavozim_id = orgCheckBoss(S.org.lav, cur, cos, list, 'lav'); n++;
      }
      if (Object.prototype.hasOwnProperty.call(p, 'bolim_id')) { var bol = orgFind(S.org.bol, p.bolim_id); if (!bol || !orgCosCover(bol, cos)) fail('BAD_REQUEST', "Bo'limni to'g'ri tanlang."); f.bolim_id = bol.id; n++; }
      if (!n) fail('BAD_REQUEST', "Ko'chirish uchun ma'lumot yo'q.");
      Object.assign(cur, f); logA(u, 'orgMove', cur.id); return orgLavOut(u, cur);
    },
    orgSaveYoriqnoma: function (u, p) {
      var d = p.item || p, turi = d.turi === 'fayl' ? 'fayl' : 'matn', havola = orgTrim(d.havola, 500);
      if (havola && !/^https?:\/\/[^\s]+$/i.test(havola)) fail('BAD_REQUEST', "Havola http:// yoki https:// bilan boshlanishi kerak.");
      var matn = orgMatn(d.matn);
      if (d.id) {
        var cur = orgFind(S.org.yor, d.id); if (!cur) fail('NOT_FOUND', "Yo'riqnoma topilmadi.");
        if (cur.holat !== 'qoralama') fail('BAD_REQUEST', "Tasdiqlangan yoki arxivdagi yo'riqnomani tahrirlab bo'lmaydi. Yangi versiya yarating.");
        Object.assign(cur, { turi: turi, havola: havola, matn: matn }); logA(u, 'orgSaveYoriqnoma', cur.id); return clone(cur);
      }
      var lav = orgFind(S.org.lav, d.lavozim_id); if (!lav) fail('BAD_REQUEST', 'Lavozimni tanlang.');
      var mx = 0, draft = false; S.org.yor.forEach(function (y) { if (y.lavozim_id === lav.id) { mx = Math.max(mx, y.versiya); if (y.holat === 'qoralama') draft = true; } });
      if (draft) fail('BAD_REQUEST', "Bu lavozimda tasdiqlanmagan qoralama bor. Avval uni tasdiqlang yoki o'chiring.");
      var y = { id: 'YR-' + String(++S.org.seq.yor).padStart(4, '0'), lavozim_id: lav.id, versiya: mx + 1, turi: turi, havola: havola, matn: matn, holat: 'qoralama', tasdiqlagan: '', tasdiq_sana: '', yaratgan: u.login, yaratilgan: nowIso() };
      S.org.yor.push(y); logA(u, 'orgSaveYoriqnoma', y.id + ' (yangi)'); return clone(y);
    },
    orgApproveYoriqnoma: function (u, p) {
      var cur = orgFind(S.org.yor, p.id); if (!cur) fail('NOT_FOUND', "Yo'riqnoma topilmadi.");
      if (cur.holat !== 'qoralama') fail('BAD_REQUEST', 'Faqat qoralamani tasdiqlash mumkin.');
      if (orgYorEmpty(cur)) fail('BAD_REQUEST', cur.turi === 'fayl' ? 'Fayl havolasini kiriting.' : "Yo'riqnoma matni bo'sh. Kamida bitta bo'limni to'ldiring.");
      var ch = [];
      S.org.yor.forEach(function (y) { if (y.lavozim_id === cur.lavozim_id && y !== cur && y.holat === 'tasdiqlangan') { y.holat = 'arxiv'; ch.push(clone(y)); } });
      cur.holat = 'tasdiqlangan'; cur.tasdiqlagan = u.login; cur.tasdiq_sana = HRG.today(); ch.push(clone(cur));
      logA(u, 'orgApproveYoriqnoma', cur.id); return ch;
    },
    orgDeleteYoriqnoma: function (u, p) {
      var cur = orgFind(S.org.yor, p.id); if (!cur) fail('NOT_FOUND', "Yo'riqnoma topilmadi.");
      if (cur.holat !== 'qoralama') fail('BAD_REQUEST', "Faqat qoralamani o'chirish mumkin.");
      S.org.yor = S.org.yor.filter(function (y) { return y !== cur; }); logA(u, 'orgDeleteYoriqnoma', cur.id); return true;
    },
    orgPublic: function (u, p) {
      var all = {};
      ['savod', 'avto'].forEach(function (co) {
        var bm = {}, fm = {}; S.org.bol.forEach(function (b) { if (orgHasCo(b, co)) bm[b.id] = b; }); S.org.fil.forEach(function (f) { if (f.kompaniyalar.indexOf(co) >= 0 && f.faol) fm[f.id] = f; });
        all[co] = { kompaniya: co, filiallar: orgPubFils(co).map(function (f) { return { nomi: f.nomi, turi: f.turi, kompaniyalar: f.kompaniyalar }; }), bolimlar: S.org.bol.filter(function (b) { return orgHasCo(b, co); }).map(function (b) { return { nomi: b.nomi }; }),
          lavozimlar: S.org.lav.filter(function (l) { return orgHasCo(l, co) && l.faol && bm[l.bolim_id]; }).map(function (l) { return { nomi: l.nomi, bolim: bm[l.bolim_id].nomi, filiallar: l.filial_ids.filter(function (id) { return fm[id]; }).map(function (id) { return fm[id].nomi; }) }; }) };
      });
      var co = String(p.kompaniya || '').toLowerCase(); if (co === 'avtoakbar') co = 'avto';
      return co ? all[co] : { kompaniyalar: all, filiallar: orgPubFils('').map(function (f) { return { nomi: f.nomi, turi: f.turi, kompaniyalar: f.kompaniyalar }; }) };
    }
  });


  /* ---------- Onboarding 2.0 (demo): serverdagi Onboarding 2.0 bo'limining nusxasi ---------- */
  var OB2_BOS = ['jarayonda', 'kun7', 'kun15', 'kun30', 'qabul', 'rad'];
  function obBos(p) { if (OB2_BOS.indexOf(p.bosqich) >= 0) return p.bosqich; return p.holat === 'Yakunlandi' ? 'qabul' : (p.holat === 'Xayrlashildi' ? 'rad' : 'jarayonda'); }
  function obKunLabel(kun, nomi) { nomi = String(nomi || ''); return +kun === 30 && (!nomi || /^30-kun nazorati$/i.test(nomi)) ? 'Yakuniy nazorat (25–26-kun)' : (nomi || kun + '-kun nazorati'); }   // serverdagi obKunLabel_ nusxasi
  // Davrli so'rovnomalar (serverdagi OB_SORO nusxasi)
  var OB_SORO = [{ davr: '8', nomi: "8-kun so'rovnomasi", sarlavha: "8-kun so'rovnomasi", dan: 8 }, { davr: '30', nomi: "Yakuniy so'rovnoma", sarlavha: "30-kun so'rovnomasi", dan: 25, qabulgacha: 45 }];
  var OB_SORO_Q = [['kutilma', "Kutilma to'g'ri keldimi"], ['yordam', 'Kim yordam berdi'], ['tushunarsiz', 'Nima tushunarsiz qoldi']];
  function obSoroDone(p, davr) { var head = ''; OB_SORO.forEach(function (x) { if (x.davr === davr) head = x.sarlavha; }); return !!head && S.ob.fb.some(function (f) { return f.reja_id === p.id && f.turi === 'sorovnoma' && String(f.matn || '').split('\n')[0] === head; }); }
  function obSoroOpen(p, x) { var b = obBos(p), cal = obCal(p); if (b === 'rad' || p.holat === 'Xayrlashildi' || cal < x.dan) return false; return b === 'qabul' ? !!x.qabulgacha && cal <= x.qabulgacha : true; }
  function obSoroList(p) { return OB_SORO.map(function (x) { return { davr: x.davr, nomi: x.nomi, ochiq: obSoroOpen(p, x), topshirilgan: obSoroDone(p, x.davr) }; }); }
  function obPhoneKey(s) { return String(s || '').replace(/\D/g, '').slice(-9); }
  function obCal(p) { var d = HRG.dayDiff(p.boshlanish, HRG.today()); return d == null ? 0 : d + 1; }
  function obJ(s, def) { try { var v = JSON.parse(s); return v == null ? def : v; } catch (e) { return def; } }
  function obNewPass() { var s = ''; for (var i = 0; i < 6; i++) s += Math.floor(Math.random() * 10); return s; }
  function obId(prefix, arr, w) { var m = 0; arr.forEach(function (x) { var n = +String(x.id).replace(prefix, ''); if (n > m) m = n; }); return prefix + String(m + 1).padStart(w, '0'); }
  function obBuild2(ob, T) {
    var sd = window.HRG_OB2_SEED || { tests: [], kont: [], kun: [], naz: [] }, stamp = new Date().toISOString();
    sd.tests.forEach(function (t) { if (!obFind(ob.tests, t.id)) ob.tests.push({ id: t.id, nomi: t.nomi, otish_bali: +t.otish_bali, vaqt_daqiqa: +t.vaqt_daqiqa, max_urinish: +t.max_urinish, savollar: JSON.parse(t.savollar) }); });
    ob.seq.test = Math.max(ob.seq.test, ob.tests.length + 100);
    (sd.tpl || []).forEach(function (t) { if (!obFind(ob.tpls, t.id)) ob.tpls.push({ id: t.id, kompaniya: t.kompaniya, lavozim: t.lavozim, nomi: t.nomi, sinov_kun: +t.sinov_kun, faol: true, yaratilgan: stamp }); });
    ob.seq.tpl = Math.max(ob.seq.tpl, ob.tpls.length);
    ob.kont = sd.kont.map(function (k) { return { id: k.id, kompaniya: k.kompaniya, shablon_id: k.shablon_id, bolim: k.bolim, nomi: k.nomi, qisqa: k.qisqa, matn: k.matn, video_url: k.video_url, havola: k.havola, narx: k.narx, davomiylik: k.davomiylik,
      faq: JSON.parse(k.faq || '[]'), ochilish_kun: +k.ochilish_kun, tartib: +k.tartib, faol: k.faol === 'ha', yangilangan: stamp, yangilagan: 'seed' }; });
    ob.kun = sd.kun.map(function (k) { return { id: k.id, shablon_id: k.shablon_id, kun: +k.kun, nomi: k.nomi, tavsif: k.tavsif, vazifalar: JSON.parse(k.vazifalar || '[]'), test_id: k.test_id, tartib: +k.tartib }; });
    ob.naz = sd.naz.map(function (k) { return { id: k.id, shablon_id: k.shablon_id, kun: +k.kun, nomi: k.nomi, test_id: k.test_id, savol_soni: +k.savol_soni, vaqt_daqiqa: +k.vaqt_daqiqa, otish_foiz: +k.otish_foiz, suhbat_otish_foiz: +k.suhbat_otish_foiz, mezonlar: JSON.parse(k.mezonlar || '[]'), info: k.info }; });
    ob.prog = []; ob.nat = []; ob.sess = {}; ob.fails = {}; ob.nt = {};
    ob.plans.forEach(function (p) {
      var def = { 'Sotuv menejeri': ['Sotuv bo\'limi', 'Chilonzor filiali'], 'Instruktor': ["O'quv bo'limi", 'Avtodrom'], "Arab tili o'qituvchisi": ["O'quv bo'limi", 'Yunusobod filiali'] }[p.lavozim] || ['Ma\'muriyat', 'Bosh ofis'];
      p.bolim = def[0]; p.filial = def[1]; p.bosqich = obBos(p); p.texnik_ochiq = false; p.oxirgi_kirish = ''; p.parol = '';
    });
    return ob;
  }
  function obPlanOut2(p, noTok) {
    var o = clone(p); delete o.parol; o.bosqich = obBos(p); o.parol_bor = !!p.parol; if (noTok) o.token = ''; return o;
  }
  function obPlanActive(phone, exceptId) {
    var k = obPhoneKey(phone); if (!k) return [];
    return S.ob.plans.filter(function (p) { return p.id !== exceptId && obPhoneKey(p.telefon) === k && ['qabul', 'rad'].indexOf(obBos(p)) < 0 && p.holat !== 'Xayrlashildi'; });
  }
  function obSess(token) { var id = S.ob.sess[token]; return id ? obFind(S.ob.plans, id) : null; }
  function obAuth(token, write) {
    var p = null;
    if (/^obs_/.test(token || '')) { p = obSess(token); if (!p) fail('UNAUTH', 'Sessiya tugagan. Qaytadan kiring.'); }
    else { p = S.ob.plans.filter(function (x) { return x.token === token; })[0]; if (!p) fail('BAD_LINK', "Havola noto'g'ri yoki eskirgan. HR xodimidan yangi havola so'rang."); }
    if (p.holat === 'Xayrlashildi' || obBos(p) === 'rad') fail('REVOKED', 'Bu havola endi faol emas.');
    if (write && obBos(p) === 'qabul') fail('READONLY', "Onboarding yakunlangan: faqat ko'rish mumkin.");
    return p;
  }
  function obPm(p) {
    var pm = { orient: false, tasks: {}, tests: {}, kont: {}, javob: {} };
    S.ob.prog.forEach(function (r) {
      if (r.reja_id !== p.id) return;
      if (r.tur === 'orientation') pm.orient = true; else if (r.tur === 'vazifa') { pm.tasks[r.ref] = true; if (String(r.qoshimcha || '').charAt(0) === '{') pm.javob[r.ref] = String(obJ(r.qoshimcha, {}).javob || ''); } else if (r.tur === 'kuntest') pm.tests[r.ref] = r; else if (r.tur === 'kont') pm.kont[r.ref] = true;
    });
    return pm;
  }
  function obProgAdd(p, tur, ref, extra) { var r = Object.assign({ id: obId('PG-', S.ob.prog, 5), reja_id: p.id, tur: tur, ref: ref, holat: 'bajarildi', ball: null, sana: HRG.today(), qoshimcha: '' }, extra || {}); S.ob.prog.push(r); return r; }
  function obDays2(p, pm) {
    var prev = pm.orient, out = [];
    S.ob.kun.filter(function (k) { return k.shablon_id === p.shablon_id; }).sort(function (a, b) { return a.kun - b.kun || a.tartib - b.tartib; }).forEach(function (k) {
      var tasks = k.vazifalar.map(function (v) { return Object.assign({}, v, { done: !!pm.tasks[k.id + ':' + v.id] }); });
      var test = k.test_id ? obFind(S.ob.tests, k.test_id) : null, all = tasks.every(function (t) { return t.done; }), tdone = !test || !!pm.tests[k.id], done = all && tdone, open = !!prev;
      out.push({ row: k, tasks: tasks, test: test, prog: pm.tests[k.id] || null, allTasks: all, done: done, open: open }); prev = open && done;
    });
    return out;
  }
  function obState(p) {
    var pm = obPm(p), days = obDays2(p, pm), total = 1, done = pm.orient ? 1 : 0, cur = '';
    var kunlar = days.map(function (d) {
      var k = d.row, st = !d.open ? 'qulf' : (d.done ? 'bajarildi' : 'ochiq');
      total += d.tasks.length + (d.test ? 1 : 0); done += d.tasks.filter(function (t) { return t.done; }).length + (d.test && d.prog ? 1 : 0);
      if (!cur && st === 'ochiq') cur = k.id;
      var o = { id: k.id, kun: k.kun, nomi: k.nomi, holat: st, test_bor: !!d.test };
      if (st === 'qulf') o.vazifalar = d.tasks.map(function (t) { return { id: t.id, nomi: t.nomi, bajarildi: false, javob: t.javob === true }; });
      else {
        o.tavsif = k.tavsif; o.vazifalar = d.tasks.map(function (t) { return { id: t.id, nomi: t.nomi, tavsif: t.tavsif, kont_id: t.kont_id, havola: t.havola, bajarildi: t.done, javob: t.javob === true, javob_matn: t.javob === true ? String(pm.javob[k.id + ':' + t.id] || '') : '' }; });
        if (d.test) o.test = { nomi: d.test.nomi, savol_soni: d.test.savollar.length, ball: d.prog ? d.prog.ball : null, topshirilgan: !!d.prog, urinish: d.prog ? obJ(d.prog.qoshimcha, {}).urinish || 0 : 0, faol: d.allTasks };
      }
      return o;
    });
    return { orientatsiya: pm.orient, progress: { bajarildi: done, jami: total, foiz: total ? Math.round(done / total * 100) : 0 }, kunlar: kunlar, joriy: cur, korildi: Object.keys(pm.kont) };
  }
  function obKontLocked(k, p) { return k.ochilish_kun > 0 && !(obCal(p) >= k.ochilish_kun || p.texnik_ochiq); }
  function obKontFor(p) { return S.ob.kont.filter(function (k) { return k.faol && k.kompaniya === p.kompaniya && (!k.shablon_id || k.shablon_id === p.shablon_id); }).sort(function (a, b) { return a.tartib - b.tartib; }); }
  function obKontEmp(k, p) {
    var lock = obKontLocked(k, p), o = { id: k.id, bolim: k.bolim, nomi: k.nomi, ochilish_kun: k.ochilish_kun, qulf: lock };
    if (lock) return o;
    o.qisqa = k.qisqa; o.matn = k.matn; o.video_url = k.video_url; o.havola = k.havola; o.narx = k.narx; o.davomiylik = k.davomiylik; o.faq = clone(k.faq); return o;
  }
  function obNazFor(p, kun) { return S.ob.naz.filter(function (r) { return r.shablon_id === p.shablon_id && r.kun === kun; })[0] || null; }
  function obPool(cfg) {
    var out = [];
    String(cfg && cfg.test_id || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (id) { var t = obFind(S.ob.tests, id); if (t) t.savollar.forEach(function (q, i) { out.push(Object.assign({ ref: id + ':' + i }, q)); }); });
    return out;
  }
  function obNatOf(p, kun) { return S.ob.nat.filter(function (n) { return n.reja_id === p.id && n.kun === kun; })[0] || null; }
  function obNatGet(p, kun, holat) {
    var n = obNatOf(p, kun); if (n) return n;
    n = { id: obId('NT-', S.ob.nat, 5), reja_id: p.id, kun: kun, holat: holat || 'yopiq', savollar: [], test_ball: null, test_sana: '', urinish: 0, suhbat: {}, suhbat_foiz: null, xulosa: '', qaror: '', zapis_bor: false, zapis_url: '', protokol: '', ai: null, baholagan: '', baholangan_sana: '' };
    S.ob.nat.push(n); return n;
  }
  function obNatOut(n) { var o = clone(n); o.savol_soni = (n.savollar || []).length; delete o.savollar; delete o.zapis_id; return o; }
  function obNazEmp(p) {
    var qabul = obBos(p) === 'qabul', info = S.ob.naz.filter(function (r) { return r.shablon_id === p.shablon_id && r.kun > 0; }).sort(function (a, b) { return a.kun - b.kun; }).map(function (c) {
      var n = obNatOf(p, c.kun), o = { kun: c.kun, nomi: obKunLabel(c.kun, c.nomi), info: c.info, vaqt_daqiqa: c.vaqt_daqiqa, savol_soni: Math.min(c.savol_soni, obPool(c).length), otish_foiz: c.otish_foiz, suhbat_otish_foiz: c.suhbat_otish_foiz, holat: n ? n.holat : 'yopiq' };
      if (qabul && n) { o.test_ball = n.test_ball; o.suhbat_foiz = n.suhbat_foiz; o.qaror = n.qaror; }
      return o;
    });
    return { info: info, ochiq: info.filter(function (x) { return x.holat === 'ochiq' && obPool(obNazFor(p, x.kun)).length > 0; }) };
  }
  function obAbout(p) {
    var co = p.kompaniya, org = S.org;
    var fil = org.fil.filter(function (f) { return f.faol !== false && (f.kompaniyalar || []).indexOf(co) >= 0; }).map(function (f) { return { nomi: f.nomi, manzil: f.manzil || '', turi: f.turi || 'filial' }; });
    var bols = org.bol.filter(function (b) { return orgHasCo(b, co); }), lavs = org.lav.filter(function (l) { return orgHasCo(l, co) && l.faol; });
    var myLav = lavs.filter(function (l) { return String(l.nomi).toLowerCase() === String(p.lavozim).toLowerCase(); })[0], myBol = bols.filter(function (b) { return String(b.nomi).toLowerCase() === String(p.bolim).toLowerCase(); })[0] || (myLav && bols.filter(function (b) { return b.id === myLav.bolim_id; })[0]);
    var head = null; if (myBol && myBol.rahbar_lavozim_id) { var hl = org.lav.filter(function (l) { return l.id === myBol.rahbar_lavozim_id; })[0]; if (hl) head = { lavozim: hl.nomi, ismlar: [] }; }
    return { filiallar: fil, bolimlar: bols.map(function (b) { return { id: b.id, nomi: b.nomi, ota_id: b.ota_id || '', rahbar_lavozim_id: b.rahbar_lavozim_id || '', yonalish: b.yonalish || '', rang: b.rang || '', tartib: b.tartib || 0 }; }),
      lavozimlar: lavs.map(function (l) { return { id: l.id, bolim_id: l.bolim_id, nomi: l.nomi, bosh_id: l.bosh_lavozim_id || '', toifa: l.toifa || 'mutaxassis' }; }),
      mening: { lavozim_id: myLav ? myLav.id : '', bolim_id: myBol ? myBol.id : '', bolim: myBol ? myBol.nomi : p.bolim, filial: p.filial, bolim_rahbari: head } };
  }
  function obDayOf(p, kunId) {
    var pm = obPm(p), d = obDays2(p, pm).filter(function (x) { return x.row.id === kunId; })[0];
    if (!d) fail('NOT_FOUND', 'Kun topilmadi.'); if (!d.open) fail('LOCKED', 'Bu kun hali ochilmagan.'); return d;
  }
  // HR rejasi/yozuvlari uchun kompaniya qirqimi (serverdagi aObAll2_)
  function obScoped2(co, res) {
    var ob = S.ob;
    if (!co) { res.obKont = ob.kont; res.obKun = ob.kun; res.obNaz = ob.naz; res.obProg = ob.prog; res.obNat = ob.nat; return res; }
    var tpl = {}, plan = {}; ob.tpls.forEach(function (t) { if (t.kompaniya === co) tpl[t.id] = true; }); ob.plans.forEach(function (p) { if (p.kompaniya === co) plan[p.id] = true; });
    res.obKont = ob.kont.filter(function (k) { return k.kompaniya === co; }); res.obKun = ob.kun.filter(function (k) { return tpl[k.shablon_id]; });
    res.obNaz = ob.naz.filter(function (k) { return tpl[k.shablon_id] || k.shablon_id === 'kompaniya:' + co; }); res.obProg = ob.prog.filter(function (r) { return plan[r.reja_id]; }); res.obNat = ob.nat.filter(function (r) { return plan[r.reja_id]; });
    return res;
  }
  // Demo ma'lumot: kanbanning har bir ustunida namuna (Sardor — xodim sahifasi demosi: xodim/?t=demo, telefon 90 111 22 33, parol 123456)
  function obDemoPlans(ob, T) {
    var tp = ob.tpls.filter(function (t) { return t.id === 'TP-0001'; })[0]; if (!tp) return;
    var pn = function () { return 'PG-' + String(ob.prog.length + 1).padStart(5, '0'); };
    function prog(p, tur, ref, extra) { ob.prog.push(Object.assign({ id: pn(), reja_id: p.id, tur: tur, ref: ref, holat: 'bajarildi', ball: null, sana: T, qoshimcha: '' }, extra || {})); }
    function days(p, upto, partial, tpId, konts) {   // 1..upto kun to'liq (vazifalar + test); partial: keyingi kunda nechta vazifa; tpId/konts: boshqa shablon (Savod demo)
      prog(p, 'orientation', '');
      ob.kun.filter(function (k) { return k.shablon_id === (tpId || tp.id); }).sort(function (a, b) { return a.kun - b.kun; }).forEach(function (k) {
        var full = k.kun <= upto, part = k.kun === upto + 1 ? partial : 0;
        k.vazifalar.forEach(function (v, i) { if (full || i < part) prog(p, 'vazifa', k.id + ':' + v.id); });
        if (full && k.test_id) prog(p, 'kuntest', k.id, { ball: 70 + (k.kun * 7) % 30, qoshimcha: JSON.stringify({ urinish: 1 + k.kun % 2, oxirgi: 80 }) });
      });
      (konts || ['KN-0006', 'KN-0007', 'KN-0004']).forEach(function (id) { prog(p, 'kont', id); });
    }
    function mk(ism, tel, ago, pass, bos, token) {
      var r = obCreate(ob, { ism: ism, telefon: tel, kompaniya: 'avto', shablon_id: tp.id, mentor: 'Jasur Aliyev', boshlanish: HRG.addDays(T, -ago) }, 'hr', token);
      Object.assign(r.plan, { bolim: 'Sotuv bo\'limi', filial: 'Chilonzor filiali', parol: pass, bosqich: bos, texnik_ochiq: false, oxirgi_kirish: '' }); return r.plan;
    }
    function nat(p, kun, o) { var n = Object.assign({ id: 'NT-' + String(ob.nat.length + 1).padStart(5, '0'), reja_id: p.id, kun: kun, holat: 'yopiq', savollar: [], test_ball: null, test_sana: '', urinish: 0, suhbat: {}, suhbat_foiz: null, xulosa: '', qaror: '', zapis_bor: false, zapis_url: '', protokol: '', ai: null, baholagan: '', baholangan_sana: '' }, o); ob.nat.push(n); return n; }
    function mz(kun, v) { var o = {}, c = ob.naz.filter(function (n) { return n.shablon_id === tp.id && n.kun === kun; })[0]; if (c) c.mezonlar.forEach(function (m, i) { o[m.id] = v[i % v.length]; }); return o; }
    // Savod demo: xodim/?t=demo-savod (call centre, TP-0007) va xodim/?t=demo-savod-admin (administrator, TP-0006); parol 123456
    function mkSavod(tpId, ism, tel, lav, bolim, filial, ago, token) {
      var r = obCreate(ob, { ism: ism, telefon: tel, kompaniya: 'savod', shablon_id: tpId, mentor: 'Mentor (demo)', boshlanish: HRG.addDays(T, -ago) }, 'hr', token);
      Object.assign(r.plan, { bolim: bolim, filial: filial, parol: '123456', bosqich: 'jarayonda', texnik_ochiq: false, oxirgi_kirish: '' }); return r.plan;
    }
    if (ob.tpls.some(function (t) { return t.id === 'TP-0007'; })) {
      var sc = mkSavod('TP-0007', 'Malika (Savod demo)', '+998 90 555 01 01', 'Sotuvchi operator', 'Sotuv bo\'limi', 'Call centre', 3, 'demo-savod'); days(sc, 2, 1, 'TP-0007', ['KN-0102', 'KN-0110', 'KN-0104']);
      var sa = mkSavod('TP-0006', 'Dilshod (Savod demo)', '+998 90 555 02 02', 'Administrator', 'Ma\'muriyat', 'Chorsu', 3, 'demo-savod-admin'); days(sa, 2, 1, 'TP-0006', ['KN-0102', 'KN-0130', 'KN-0133']);
    }
    var sardor = ob.plans.filter(function (p) { return p.token === 'demo'; })[0];
    if (sardor) { sardor.parol = '123456'; sardor.bosqich = 'jarayonda'; days(sardor, 3, 2); }
    var a = mk('Otabek Rustamov', '+998 90 777 88 99', 10, '777889', 'jarayonda', 'demo-otabek'); days(a, 6, 1);
    var b = mk('Dilnoza Hasanova', '+998 91 444 55 66', 8, '445566', 'kun7', 'demo-dilnoza'); days(b, 7, 0);
    nat(b, 7, { holat: 'topshirildi', test_ball: 80, test_sana: HRG.addDays(T, -1) + 'T10:30:00', urinish: 1, savollar: ['TS-0002:0'] });
    var c = mk('Jamshid Ortiqov', '+998 93 555 66 77', 16, '555667', 'kun15', 'demo-jamshid'); days(c, 14, 3); c.texnik_ochiq = true;
    nat(c, 7, { holat: 'baholandi', test_ball: 85, test_sana: HRG.addDays(T, -9) + 'T11:00:00', urinish: 1, suhbat: mz(7, [2, 3, 2, 2, 3]), suhbat_foiz: 80, xulosa: "Produktlarni yaxshi biladi, e'tirozlarda biroz ikkilanadi.", qaror: 'otdi', zapis_bor: true, zapis_url: 'https://drive.google.com/file/d/demo/view', baholagan: 'hr', baholangan_sana: HRG.addDays(T, -9) + 'T12:00:00',
      protokol: 'HR: Salom, Jamshid. B toifa kursi haqida gapirib bering.\nJamshid: B toifa 2 oy 20 kun, 7 400 000 so\'m, 20 ta vojdeniya.\nHR: «Qimmat» desa nima deysiz?\nJamshid: Ichki imtihondan o\'ta olmasa, bepul qo\'shimcha vojdeniya borligini aytaman.' });
    nat(c, 15, { holat: 'ochiq' });
    var d = mk('Nilufar Saidova', '+998 97 666 77 88', 31, '666778', 'kun30', 'demo-nilufar'); days(d, 28, 1); d.texnik_ochiq = true;
    nat(d, 7, { holat: 'baholandi', test_ball: 90, urinish: 1, suhbat: mz(7, [3, 3, 2, 3, 3]), suhbat_foiz: 93.3, xulosa: "A'lo.", qaror: 'otdi', baholagan: 'hr', baholangan_sana: HRG.addDays(T, -24) + 'T12:00:00' });
    nat(d, 15, { holat: 'baholandi', test_ball: 73, urinish: 1, suhbat: mz(15, [2, 2, 1, 2, 2, 2, 2]), suhbat_foiz: 66.7, xulosa: "Bitrix minimumi bo'yicha qo'shimcha mashq kerak.", qaror: 'imkoniyat', baholagan: 'hr', baholangan_sana: HRG.addDays(T, -16) + 'T12:00:00' });
    nat(d, 30, { holat: 'topshirildi', test_ball: 78, test_sana: HRG.addDays(T, -1) + 'T15:20:00', urinish: 1, savollar: ['TS-0001:0'], zapis_bor: true, zapis_url: 'https://drive.google.com/file/d/demo/view' });
    // Qabul qilingan (58-kun): 60-kun uchrashuvi 2 kundan keyin — kanban kartasida ogohlantirish; xodim kabineti faqat ko'rish rejimida
    var e = mk('Zafar Qodirov', '+998 94 321 00 99', 58, '321009', 'qabul', 'demo-zafar'); days(e, 19, 0); e.holat = 'Yakunlandi'; e.qaror_izoh = "Sinovdan muvaffaqiyatli o'tdi.";
    ob.tasks.forEach(function (t) { if (t.reja_id === e.id && t.bosqich < 5) { t.holat = 'Bajarildi'; t.bajarildi_sana = t.muddat <= T ? t.muddat : T; t.kim = t.masul === 'Xodim' ? 'xodim' : 'hr'; if (t.yopilish === 'test') { t.ball = 88; t.urinish = 1; } } });
    nat(e, 30, { holat: 'baholandi', test_ball: 84, test_sana: HRG.addDays(T, -30) + 'T11:00:00', urinish: 1, suhbat: mz(30, [3, 2, 3, 3, 2]), suhbat_foiz: 83.3, xulosa: "Natija yaxshi, intizomli.", qaror: 'otdi', baholagan: 'hr', baholangan_sana: HRG.addDays(T, -29) + 'T12:00:00' });
    ob.fb.push({ id: 'OF-0103', reja_id: d.id, turi: 'sorovnoma', muallif: d.ism, sana: HRG.addDays(T, -24), ball: 4, matn: "8-kun so'rovnomasi\nKutilma to'g'ri keldimi: Asosan ha, lekin Bitrix24 kutganimdan murakkab chiqdi.\nKim yordam berdi: Mentorim Jasur aka.\nNima tushunarsiz qoldi: Lidlarni stadiyalarga o'tkazish qoidasi." });
    ob.fb.push({ id: 'OF-0100', reja_id: c.id, turi: 'izoh', muallif: 'HR mutaxassisi', sana: HRG.addDays(T, -3), ball: 0, matn: "Texnik bo'limni oldindan ochdik: Bitrix24 bo'yicha tez o'rganyapti." },
      { id: 'OF-0101', reja_id: c.id, turi: 'qongiroq', muallif: 'HR mutaxassisi', sana: HRG.addDays(T, -2) + 'T14:00:00', ball: 0, matn: JSON.stringify({ zapis_id: 'demo', url: 'https://drive.google.com/file/d/demo/view', nomi: 'qongiroq-1.webm',
        ai: { protokol: 'Mijoz: B toifa necha pul?\nJamshid: 7 400 000 so\'m, 2 oy 20 kun.\nMijoz: Qimmat ekan.\nJamshid: Ichki imtihondan o\'ta olmasangiz, bepul qo\'shimcha vojdeniya beramiz.', baholar: [{ mezon_id: 'm1', ball: 3, izoh: 'Salomlashdi va tanishtirdi.' }, { mezon_id: 'm2', ball: 1, izoh: "Ehtiyojni aniqlamadi (yosh, filial so'ralmadi)." }, { mezon_id: 'm3', ball: 3, izoh: "Narx va shartlar to'g'ri." }, { mezon_id: 'm4', ball: 2, izoh: "E'tirozga javob berdi." }], xulosa: "Produkt bo'yicha yaxshi, lekin ehtiyojni aniqlash va filialga taklif yetishmaydi.", tavsiya: "Ehtiyojni aniqlash savollarini mashq qiling.", model: 'demo', sana: HRG.addDays(T, -2) } }) });
    ob.fb.push({ id: 'OF-0102', reja_id: a.id, turi: 'izoh', muallif: 'Mentor', sana: HRG.addDays(T, -1), ball: 0, matn: "Nazoratga ko'chirish vaqti keldi." });
    ob.seq.fb = Math.max(ob.seq.fb, 200);
    ob.plans.forEach(function (p) { p.bosqich = obBos(p); });
  }
  function obStartKey(p, kun) { return p.id + '_' + kun; }
  function obWithPlan(u, p, scoped) {
    var pl = obFind(S.ob.plans, p.reja_id || p.id); if (!pl) fail('NOT_FOUND', 'Onboarding rejasi topilmadi.');
    if (scoped && cof(u) && pl.kompaniya !== cof(u)) fail('FORBIDDEN', 'Bu reja boshqa kompaniyaga tegishli.');
    return pl;
  }
  function obMezClean(arr) {
    var seen = {}, n = 0; return (Array.isArray(arr) ? arr : []).map(function (m) {
      var mezon = String(m && m.mezon || '').trim(); if (!mezon) return null;
      var id = String(m.id || '').trim(); if (!/^m\d+$/.test(id) || seen[id]) { do { id = 'm' + (++n); } while (seen[id]); } seen[id] = true;
      return { id: id, mezon: mezon.slice(0, 200), savollar: String(m.savollar || '').trim().slice(0, 500) };
    }).filter(Boolean);
  }
  Object.assign(H, {
    /* ----- xodim kabineti ----- */
    obLogin: function (u, p) {
      var key = obPhoneKey(p.telefon), pass = String(p.parol || ''); if (key.length < 9 || !pass) fail('BAD_REQUEST', 'Telefon raqami va parolni kiriting.');
      var f = S.ob.fails[key] || 0; if (f >= 5) fail('RATE_LIMIT', "Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring.");
      var pl = S.ob.plans.filter(function (x) { return obPhoneKey(x.telefon) === key && x.parol; }).sort(function (a, b) { return a.id < b.id ? 1 : -1; })[0];
      if (!pl || pl.parol !== pass) { S.ob.fails[key] = f + 1; fail('BAD_LOGIN', "Telefon raqami yoki parol noto'g'ri."); }
      S.ob.fails[key] = 0; pl.oxirgi_kirish = nowIso();
      var tok = 'obs_'; for (var i = 0; i < 40; i++) tok += 'abcdef0123456789'[Math.floor(Math.random() * 16)]; S.ob.sess[tok] = pl.id;
      return { token: tok, plan: { ism: pl.ism, kompaniya: pl.kompaniya, lavozim: pl.lavozim } };
    },
    obLogout: function (u, p) { delete S.ob.sess[p.token]; return true; },
    obMe: function (u, p) {
      var pl = obAuth(p.token, false), hasDays = S.ob.kun.some(function (k) { return k.shablon_id === pl.shablon_id; }), tp = obFind(S.ob.tpls, pl.shablon_id);
      var o = { today: HRG.today(), kun: obCal(pl), eski_rejim: !hasDays && S.ob.tasks.some(function (t) { return t.reja_id === pl.id; }),
        plan: { ism: pl.ism, kompaniya: pl.kompaniya, lavozim: pl.lavozim, bolim: pl.bolim, filial: pl.filial, mentor: pl.mentor, boshlanish: pl.boshlanish, sinov_kun: tp ? tp.sinov_kun : 30, holat: pl.holat, bosqich: obBos(pl), yozish: obBos(pl) !== 'qabul', texnik_ochiq: !!pl.texnik_ochiq },
        kontent: obKontFor(pl).map(function (k) { return obKontEmp(k, pl); }), nazorat: obNazEmp(pl), about: obAbout(pl), sorovnoma: obSoroList(pl) };
      return Object.assign(o, obState(pl));
    },
    obOrientDone: function (u, p) { var pl = obAuth(p.token, true); if (!obPm(pl).orient) obProgAdd(pl, 'orientation', ''); return obState(pl); },
    obTaskTick: function (u, p) {
      var pl = obAuth(p.token, true), d = obDayOf(pl, String(p.kunId || '')), v = d.tasks.filter(function (t) { return t.id === p.vazifaId; })[0]; if (!v) fail('NOT_FOUND', 'Vazifa topilmadi.');
      var ref = d.row.id + ':' + v.id, at = S.ob.prog.filter(function (r) { return r.reja_id === pl.id && r.tur === 'vazifa' && r.ref === ref; })[0], jv = '';
      if (v.javob === true && p.done !== false) { jv = String(p.javob || '').trim().slice(0, 3000); if (jv.length < 10) fail('BAD_REQUEST', 'Javobni yozing (kamida 10 ta belgi).'); }
      if (p.done === false) { if (at) S.ob.prog.splice(S.ob.prog.indexOf(at), 1); }
      else if (!at) obProgAdd(pl, 'vazifa', ref, jv ? { qoshimcha: JSON.stringify({ javob: jv }) } : null);
      else if (jv) { at.qoshimcha = JSON.stringify(Object.assign(obJ(at.qoshimcha, {}) || {}, { javob: jv })); at.sana = HRG.today(); }
      return obState(pl);
    },
    obKontSeen: function (u, p) {
      var pl = obAuth(p.token, true), k = obKontFor(pl).filter(function (x) { return x.id === p.kontId; })[0]; if (!k) fail('NOT_FOUND', 'Material topilmadi.');
      if (obKontLocked(k, pl)) fail('LOCKED', 'Bu material hali ochilmagan.');
      if (!obPm(pl).kont[k.id]) obProgAdd(pl, 'kont', k.id); return { ok: true };
    },
    obDayTestStart: function (u, p) {
      var pl = obAuth(p.token, false), d = obDayOf(pl, String(p.kunId || '')); if (!d.test) fail('BAD_REQUEST', "Bu kunda test yo'q.");
      if (!d.allTasks) fail('BAD_REQUEST', 'Testni boshlashdan oldin kunning barcha vazifalarini belgilang.');
      return { test: { nomi: d.test.nomi, savol_soni: d.test.savollar.length }, eng_yaxshi: d.prog ? d.prog.ball : null, savollar: d.test.savollar.map(function (q) { return { q: q.q, options: q.options.slice() }; }) };
    },
    obDayTestSubmit: function (u, p) {
      var pl = obAuth(p.token, true), d = obDayOf(pl, String(p.kunId || '')); if (!d.test) fail('BAD_REQUEST', "Bu kunda test yo'q.");
      if (!d.allTasks) fail('BAD_REQUEST', 'Testni topshirishdan oldin kunning barcha vazifalarini belgilang.');
      var ans = Array.isArray(p.answers) ? p.answers : [], right = 0;
      var det = d.test.savollar.map(function (q, i) { var a = ans[i], pick = a == null || a === '' ? -1 : Math.floor(+a), ok = pick === q.correct; if (ok) right++; return { q: q.q, options: q.options.slice(), correct: q.correct, tanlandi: pick, togri: ok, izoh: q.izoh || '' }; });
      var ball = Math.round(right / det.length * 100), cur = d.prog, n = 1;
      if (cur) { n = (obJ(cur.qoshimcha, {}).urinish || 0) + 1; cur.ball = Math.max(ball, cur.ball || 0); cur.sana = HRG.today(); cur.qoshimcha = JSON.stringify({ urinish: n, oxirgi: ball }); }
      else obProgAdd(pl, 'kuntest', d.row.id, { ball: ball, qoshimcha: JSON.stringify({ urinish: 1, oxirgi: ball }) });
      return { ball: ball, togri: right, jami: det.length, eng_yaxshi: Math.max(ball, cur && cur.ball || 0), urinish: n, tafsilot: det, state: obState(pl) };
    },
    obNazTestStart: function (u, p) {
      var pl = obAuth(p.token, true), kun = Math.floor(+p.kun), cfg = obNazFor(pl, kun), nat = cfg && obNatOf(pl, kun);
      if (!cfg) fail('NOT_FOUND', 'Nazorat sozlanmagan.'); if (!nat || nat.holat !== 'ochiq') fail('CLOSED', 'Bu test hozir ochiq emas. HR xodimiga murojaat qiling.');
      var pool = obPool(cfg); if (!pool.length) fail('BAD_REQUEST', "Test bazasi bo'sh. HR xodimiga murojaat qiling.");
      var chosen = pool.filter(function (q) { return nat.savollar.indexOf(q.ref) >= 0; });
      if (!chosen.length) { chosen = pool.slice().sort(function () { return Math.random() - .5; }).slice(0, Math.min(cfg.savol_soni || 10, pool.length)); nat.savollar = chosen.map(function (q) { return q.ref; }); }
      var k = obStartKey(pl, kun), now = Date.now(), lim = (cfg.vaqt_daqiqa || 15) * 60000, st = S.ob.nt[k];
      if (!st || now - st > lim + 60000) { st = now; S.ob.nt[k] = st; }
      return { test: { nomi: cfg.nomi, vaqt_daqiqa: cfg.vaqt_daqiqa || 15, savol_soni: chosen.length }, qolgan_sek: Math.max(1, Math.round((st + lim - now) / 1000)), savollar: chosen.map(function (q) { return { q: q.q, options: q.options.slice() }; }) };
    },
    obNazTestSubmit: function (u, p) {
      var pl = obAuth(p.token, true), kun = Math.floor(+p.kun), cfg = obNazFor(pl, kun), nat = cfg && obNatOf(pl, kun);
      if (!cfg) fail('NOT_FOUND', 'Nazorat sozlanmagan.'); if (!nat || nat.holat !== 'ochiq') fail('CLOSED', 'Bu test hozir ochiq emas. HR xodimiga murojaat qiling.');
      var k = obStartKey(pl, kun), st = S.ob.nt[k]; if (!st) fail('BAD_REQUEST', 'Test boshlanmagan yoki vaqti tugagan. Testni qaytadan boshlang.');
      var pool = obPool(cfg), qs = nat.savollar.map(function (r) { return pool.filter(function (q) { return q.ref === r; })[0]; }).filter(Boolean); if (!qs.length) fail('BAD_REQUEST', 'Test boshlanmagan. Testni qaytadan boshlang.');
      var late = Date.now() - st > (cfg.vaqt_daqiqa || 15) * 60000 + 60000, ans = Array.isArray(p.answers) ? p.answers : [], right = 0;
      if (!late) qs.forEach(function (q, i) { if (ans[i] != null && ans[i] !== '' && Math.floor(+ans[i]) === q.correct) right++; });
      nat.test_ball = late ? 0 : Math.round(right / qs.length * 100); nat.test_sana = nowIso(); nat.urinish++; nat.holat = 'topshirildi'; delete S.ob.nt[k];
      return { topshirildi: true, kech: late };
    },
    /* ----- HR: kanban, nazorat, izohlar ----- */
    obMove: function (u, p) {
      var pl = obWithPlan(u, p), b = String(p.bosqich || ''); if (OB2_BOS.indexOf(b) < 0) fail('BAD_REQUEST', "Bosqich noto'g'ri.");
      pl.bosqich = b; if (b === 'qabul') pl.holat = 'Yakunlandi'; else if (b === 'rad') pl.holat = 'Xayrlashildi'; else if (pl.holat === 'Yakunlandi' || pl.holat === 'Xayrlashildi') pl.holat = 'Jarayonda';
      var res = { plan: obPlanOut2(pl) }, kun = { kun7: 7, kun15: 15, kun30: 30 }[b];
      if (kun) { var n = obNatGet(pl, kun, 'ochiq'); if (n.holat === 'yopiq') n.holat = 'ochiq'; res.nat = obNatOut(n); }
      logA(u, 'obMove', pl.id + ' -> ' + b); return res;
    },
    obSetPassword: function (u, p) { var pl = obWithPlan(u, p); pl.parol = obNewPass(); S.ob.fails[obPhoneKey(pl.telefon)] = 0; logA(u, 'obSetPassword', pl.id); return { plan: obPlanOut2(pl), parol: pl.parol }; },
    obNazOpen: function (u, p) {
      var pl = obWithPlan(u, p), kun = Math.floor(+p.kun); if (!(kun >= 1 && kun <= 365)) fail('BAD_REQUEST', "Kun noto'g'ri.");
      var n = obNatGet(pl, kun, 'ochiq'); n.holat = 'ochiq'; n.urinish = 0; n.savollar = []; n.test_ball = null; n.test_sana = ''; delete S.ob.nt[obStartKey(pl, kun)]; return obNatOut(n);
    },
    obNazGrade: function (u, p) {
      var pl = obWithPlan(u, p), kun = Math.floor(+p.kun), cfg = obNazFor(pl, kun); if (!cfg || kun < 1) fail('BAD_REQUEST', "Bu kun uchun nazorat sozlanmagan (Onboarding bazasi > Nazorat).");
      var inp = p.suhbat && typeof p.suhbat === 'object' ? p.suhbat : {}, su = {}, sum = 0, any = false;
      cfg.mezonlar.forEach(function (m) { var v = inp[m.id]; if (v === undefined || v === null || v === '') return; v = Math.floor(+v); if (!(v >= 0 && v <= 3)) fail('BAD_REQUEST', "Ball 0 dan 3 gacha bo'lishi kerak."); su[m.id] = v; sum += v; any = true; });
      var qaror = String(p.qaror || ''); if (qaror && ['otdi', 'otmadi', 'imkoniyat'].indexOf(qaror) < 0) fail('BAD_REQUEST', "Qaror noto'g'ri.");
      var n = obNatGet(pl, kun, 'yopiq'); n.suhbat = any ? su : {}; n.suhbat_foiz = any && cfg.mezonlar.length ? Math.round(sum / (3 * cfg.mezonlar.length) * 1000) / 10 : null;
      n.xulosa = String(p.xulosa || '').trim().slice(0, 3000); n.qaror = qaror; if (qaror && n.holat !== 'ochiq') n.holat = 'baholandi'; n.baholagan = u.login; n.baholangan_sana = nowIso();
      logA(u, 'obNazGrade', pl.id + ' kun' + kun); return obNatOut(n);
    },
    obTexnikOpen: function (u, p) { var pl = obWithPlan(u, p); pl.texnik_ochiq = !!p.ochiq; return obPlanOut2(pl); },
    obNote: function (u, p) {
      var pl = obWithPlan(u, p, true), matn = String(p.matn || '').trim().slice(0, 2000); if (!matn) fail('BAD_REQUEST', 'Izoh matnini yozing.');
      var f = { id: 'OF-' + String(++S.ob.seq.fb).padStart(4, '0'), reja_id: pl.id, turi: 'izoh', muallif: u.ism || u.login, sana: nowIso(), ball: 0, matn: matn }; S.ob.fb.push(f); return clone(f);
    },
    obAudioUpload: function (u, p) {
      var pl = obWithPlan(u, p, true), turi = String(p.turi || ''), kun = Math.floor(+p.kun);
      if (turi !== 'suhbat' && turi !== 'qongiroq') fail('BAD_REQUEST', "Zapis turi noto'g'ri.");
      if (turi === 'suhbat') { if (!can(u, 'ob.edit') || cof(u)) fail('FORBIDDEN', "Suhbat zapisini yuklash uchun ruxsatingiz yo'q."); if (kun < 1) fail('BAD_REQUEST', 'Nazorat kunini tanlang.'); }
      if (String(p.b64 || '').length < 100) fail('BAD_REQUEST', "Audio bo'sh.");
      if (turi === 'suhbat') { var n = obNatGet(pl, kun, 'yopiq'); n.zapis_bor = true; n.zapis_url = 'https://drive.google.com/file/d/demo/view'; n.zapis_id = 'demo'; return { nat: obNatOut(n) }; }
      var f = { id: 'OF-' + String(++S.ob.seq.fb).padStart(4, '0'), reja_id: pl.id, turi: 'qongiroq', muallif: u.ism || u.login, sana: nowIso(), ball: 0, matn: JSON.stringify({ zapis_id: 'demo', url: 'https://drive.google.com/file/d/demo/view', nomi: String(p.nomi || 'zapis').slice(0, 120), ai: null }) };
      S.ob.fb.push(f); return { fb: clone(f) };
    },
    obAiAnalyze: function (u, p) {
      var pl = obWithPlan(u, p, true), mezonlar, fb = null, nat = null;
      if (p.fb_id) { fb = obFind(S.ob.fb, p.fb_id); if (!fb || fb.reja_id !== pl.id || fb.turi !== 'qongiroq') fail('NOT_FOUND', 'Qo\'ng\'iroq topilmadi.'); mezonlar = (S.ob.naz.filter(function (n) { return n.kun === 0 && n.shablon_id === 'kompaniya:' + pl.kompaniya; })[0] || { mezonlar: [] }).mezonlar; }
      else { var kun = Math.floor(+p.kun); nat = obNatOf(pl, kun); if (!nat || !nat.zapis_bor) fail('BAD_REQUEST', 'Avval suhbat zapisini yuklang.'); mezonlar = (obNazFor(pl, kun) || { mezonlar: [] }).mezonlar; }
      var sc = [3, 2, 3, 1, 2, 3, 2, 3], res = { protokol: 'HR: Assalomu alaykum. B toifa bo\'yicha savolingiz bormi?\nXodim: Ha, narxi qancha?\nHR: 7 400 000 so\'m, 2 oy 20 kun.', baholar: mezonlar.map(function (m, i) { return { mezon_id: m.id, ball: sc[i % sc.length], izoh: 'Demo: AI shu mezon bo\'yicha qisqa izoh yozadi.' }; }),
        xulosa: "Demo natija: umumiy yaxshi, ehtiyojni aniqlash va yakunlashda mashq kerak.", tavsiya: nat ? 'otdi' : 'Savollar berishni mashq qiling.', model: 'demo', sana: HRG.today() };
      if (nat) { nat.protokol = res.protokol; nat.ai = res; return { nat: obNatOut(nat) }; }
      var meta = obJ(fb.matn, {}); meta.ai = res; fb.matn = JSON.stringify(meta); return { fb: clone(fb) };
    },
    /* ----- Onboarding bazasi ----- */
    obKontSave: function (u, p) {
      var it = p.item || {}, nomi = String(it.nomi || '').trim(); if (nomi.length < 2) fail('BAD_REQUEST', 'Nomini kiriting.');
      if (['orientation', 'kompaniya', 'produkt', 'skript', 'texnik'].indexOf(it.bolim) < 0) fail('BAD_REQUEST', "Bo'limni tanlang."); if (['savod', 'avto'].indexOf(it.kompaniya) < 0) fail('BAD_REQUEST', 'Kompaniyani tanlang.');
      var f = { kompaniya: it.kompaniya, shablon_id: String(it.shablon_id || ''), bolim: it.bolim, nomi: nomi.slice(0, 160), qisqa: String(it.qisqa || '').trim().slice(0, 300), matn: String(it.matn || '').trim().slice(0, 20000), video_url: String(it.video_url || '').trim(), havola: String(it.havola || '').trim(),
        narx: String(it.narx || '').trim().slice(0, 120), davomiylik: String(it.davomiylik || '').trim().slice(0, 120), faq: (Array.isArray(it.faq) ? it.faq : []).map(function (x) { return { q: String(x.q || '').trim(), a: String(x.a || '').trim() }; }).filter(function (x) { return x.q || x.a; }),
        ochilish_kun: Math.max(0, Math.floor(+it.ochilish_kun || 0)), tartib: Math.floor(+it.tartib || 1), faol: it.faol !== false, yangilangan: nowIso(), yangilagan: u.login }, r;
      if (it.id) { r = obFind(S.ob.kont, it.id); if (!r) fail('NOT_FOUND', 'Kontent topilmadi.'); Object.assign(r, f); } else { r = Object.assign({ id: obId('KN-', S.ob.kont, 4) }, f); S.ob.kont.push(r); }
      return clone(r);
    },
    obKontDelete: function (u, p) { var r = obFind(S.ob.kont, p.id); if (!r) fail('NOT_FOUND', 'Kontent topilmadi.'); S.ob.kont = S.ob.kont.filter(function (x) { return x !== r; }); return true; },
    obKunSave: function (u, p) {
      var it = p.item || {}, tp = obFind(S.ob.tpls, it.shablon_id); if (!tp) fail('BAD_REQUEST', 'Shablonni tanlang.'); var kun = Math.floor(+it.kun); if (!(kun >= 1 && kun <= 365)) fail('BAD_REQUEST', "Kun raqami 1 dan 365 gacha bo'lsin.");
      var nomi = String(it.nomi || '').trim(); if (!nomi) fail('BAD_REQUEST', 'Kun nomini kiriting.'); var n = 0, seen = {};
      var vaz = (Array.isArray(it.vazifalar) ? it.vazifalar : []).map(function (v) { var nm = String(v.nomi || '').trim(); if (!nm) return null; var id = String(v.id || ''); if (!/^v\d+$/.test(id) || seen[id]) { do { id = 'v' + (++n); } while (seen[id]); } seen[id] = true; return { id: id, nomi: nm.slice(0, 200), tavsif: String(v.tavsif || '').trim().slice(0, 500), kont_id: String(v.kont_id || ''), havola: String(v.havola || '').trim(), javob: v.javob === true }; }).filter(Boolean);
      if (S.ob.kun.some(function (k) { return k.shablon_id === tp.id && k.kun === kun && k.id !== it.id; })) fail('BAD_REQUEST', 'Bu kun allaqachon bor.');
      var f = { shablon_id: tp.id, kun: kun, nomi: nomi.slice(0, 160), tavsif: String(it.tavsif || '').trim().slice(0, 1000), vazifalar: vaz, test_id: String(it.test_id || ''), tartib: kun }, r;
      if (f.test_id && !obFind(S.ob.tests, f.test_id)) fail('BAD_REQUEST', 'Test topilmadi.');
      if (it.id) { r = obFind(S.ob.kun, it.id); if (!r) fail('NOT_FOUND', 'Kun topilmadi.'); Object.assign(r, f); } else { r = Object.assign({ id: obId('KU-', S.ob.kun, 4) }, f); S.ob.kun.push(r); }
      return clone(r);
    },
    obKunDelete: function (u, p) { var r = obFind(S.ob.kun, p.id); if (!r) fail('NOT_FOUND', 'Kun topilmadi.'); S.ob.kun = S.ob.kun.filter(function (x) { return x !== r; }); S.ob.prog = S.ob.prog.filter(function (x) { return !(x.ref === r.id || String(x.ref).indexOf(r.id + ':') === 0); }); return true; },
    obNazSave: function (u, p) {
      var it = p.item || {}, sid = String(it.shablon_id || ''), call = /^kompaniya:(savod|avto)$/.test(sid); if (!call && !obFind(S.ob.tpls, sid)) fail('BAD_REQUEST', 'Shablonni tanlang.');
      var kun = call ? 0 : Math.floor(+it.kun); if (!call && !(kun >= 1 && kun <= 90)) fail('BAD_REQUEST', "Kun noto'g'ri.");
      var f = { shablon_id: sid, kun: kun, nomi: String(it.nomi || '').trim().slice(0, 160) || (call ? "Qo'ng'iroq chek-listi" : kun + '-kun nazorati'), test_id: String(it.test_id || ''), savol_soni: Math.max(1, Math.floor(+it.savol_soni || 10)), vaqt_daqiqa: Math.max(1, Math.floor(+it.vaqt_daqiqa || 15)),
        otish_foiz: Math.min(100, Math.max(1, Math.floor(+it.otish_foiz || 75))), suhbat_otish_foiz: Math.min(100, Math.max(1, Math.floor(+it.suhbat_otish_foiz || 75))), mezonlar: obMezClean(it.mezonlar), info: String(it.info || '').trim().slice(0, 2000) }, r;
      if (S.ob.naz.some(function (k) { return k.shablon_id === sid && k.kun === kun && k.id !== it.id; })) fail('BAD_REQUEST', 'Bu kun uchun nazorat allaqachon bor.');
      if (it.id) { r = obFind(S.ob.naz, it.id); if (!r) fail('NOT_FOUND', 'Nazorat topilmadi.'); Object.assign(r, f); } else { r = Object.assign({ id: obId('NZ-', S.ob.naz, 4) }, f); S.ob.naz.push(r); }
      return clone(r);
    },
    obNazDelete: function (u, p) { var r = obFind(S.ob.naz, p.id); if (!r) fail('NOT_FOUND', 'Nazorat topilmadi.'); S.ob.naz = S.ob.naz.filter(function (x) { return x !== r; }); return true; }
  });
  // Eski amallarni yangi maydonlar bilan boyitish (serverdagi o'zgarishlarning nusxasi)
  (function () {
    var oCreate = H.obCreatePlan, oStatus = H.obSetPlanStatus, oDel = H.obDeletePlan, oTest = H.obSaveTest, oTpl = H.obDeleteTest;
    H.obCreatePlan = function (u, p) {
      var key = obPhoneKey(p.telefon); if (key.length < 9) fail('BAD_REQUEST', 'Telefon raqamini kiriting (kamida 9 raqam): xodim shu raqam bilan kiradi.');
      var bolim = String(p.bolim || '').trim(), filial = String(p.filial || '').trim(); if (!bolim) fail('BAD_REQUEST', "Bo'limni kiriting."); if (!filial) fail('BAD_REQUEST', 'Filialni kiriting.');
      if (obPlanActive(p.telefon, '').length) fail('BAD_REQUEST', "Bu telefon raqami bilan jarayondagi onboarding bor.");
      var hasDays = S.ob.kun.some(function (k) { return k.shablon_id === p.shablon_id; });
      if (hasDays && !S.ob.tpltasks.some(function (x) { return x.shablon_id === p.shablon_id; })) S.ob.tpltasks.push({ id: '__tmp', shablon_id: p.shablon_id, bosqich: 0, tartib: 0, nomi: '', tavsif: '', masul: 'HR', kun: 0, yopilish: 'belgi', material_url: '', test_id: '' });
      var r; try { r = oCreate(u, p); } finally { S.ob.tpltasks = S.ob.tpltasks.filter(function (x) { return x.id !== '__tmp'; }); }
      var pl = obFind(S.ob.plans, r.plan.id); r.tasks = r.tasks.filter(function (t) { return t.nomi; }); S.ob.tasks = S.ob.tasks.filter(function (t) { return t.nomi || t.reja_id !== pl.id; });
      Object.assign(pl, { bolim: bolim, filial: filial, bosqich: 'jarayonda', texnik_ochiq: false, oxirgi_kirish: '', parol: obNewPass() });
      return { plan: obPlanOut2(pl), tasks: r.tasks, parol: pl.parol };
    };
    H.obSetPlanStatus = function (u, p) {
      var r = oStatus(u, p), pl = obFind(S.ob.plans, p.id);
      if (p.holat === 'Yakunlandi') pl.bosqich = 'qabul'; else if (p.holat === 'Xayrlashildi') pl.bosqich = 'rad'; else if (['qabul', 'rad'].indexOf(obBos(pl)) >= 0) pl.bosqich = 'jarayonda';
      return obPlanOut2(pl);
    };
    H.obRegenerateToken = (function (o) { return function (u, p) { o(u, p); return obPlanOut2(obFind(S.ob.plans, p.id)); }; })(H.obRegenerateToken);
    H.obDeletePlan = function (u, p) { var r = oDel(u, p); S.ob.prog = S.ob.prog.filter(function (x) { return x.reja_id !== p.id; }); S.ob.nat = S.ob.nat.filter(function (x) { return x.reja_id !== p.id; }); return r; };
    H.obSaveTest = function (u, p) {
      var r = oTest(u, p), t = obFind(S.ob.tests, r.id);
      (Array.isArray(p.savollar) ? p.savollar : []).forEach(function (q, i) { if (t.savollar[i] && q && q.izoh) t.savollar[i].izoh = String(q.izoh).trim().slice(0, 400); else if (t.savollar[i]) delete t.savollar[i].izoh; });
      return clone(t);
    };
    H.obDeleteTest = function (u, p) {
      var used = function (x) { return String(x.test_id || '').split(',').map(function (s) { return s.trim(); }).indexOf(p.id) >= 0; };
      if (S.ob.kun.some(used) || S.ob.naz.some(used)) fail('BAD_REQUEST', 'Bu test kunlik reja yoki nazoratda ishlatilmoqda. Avval ularda almashtiring.');
      return oTpl(u, p);
    };
  })();

  // Apps Script kechikishini taqlid qiladi (~1.5 s). ?lat=NNN bilan o'zgartiriladi (testlar uchun).
  var latM = /[?&]lat=(\d+)/.exec(location.search), LAT = latM ? +latM[1] : (window.HRG_MOCK_LAT || 1500);
  HRG.mock = {
    latency: LAT, calls: [],
    // Demo kirish ekrani uchun: joriy faol foydalanuvchilar va ularning profil nomlari (yangi qo'shilgan foydalanuvchilar ham)
    listUsers: function () { if (!S) S = build(); var pm = {}; profiles().forEach(function (p) { pm[p.key] = p.label; }); return S.users.filter(function (u) { return u.faol; }).map(function (u) { return { login: u.login, ism: u.ism, rol: u.rol, label: pm[u.rol] || u.rol }; }); },
    call: function (action, payload, token) {
      HRG.mock.calls.push({ action: action, force: !!(payload && payload.force), at: Math.round(performance.now()) });
      return new Promise(function (res, rej) {
        setTimeout(function () {
          try {
            if (!S) S = build();
            if (!S.org) S.org = orgBuild();
            if (!H[action]) fail('BAD_REQUEST', "Noma'lum amal.");
            var user = null;
            if (action !== 'login' && !PUB[action]) {
              var login = /^demo-(.+)$/.exec(token || ''); user = login && userBy(login[1]);
              if (!user || !user.faol) fail('UNAUTH', 'Sessiya tugagan. Qaytadan kiring.');
              if (!can(user, PERM[action])) fail('FORBIDDEN', "Bu amal uchun ruxsatingiz yo'q.");
              // Kompaniyaga biriktirilgan hisob faqat ko'ra oladi (serverdagi doPost qoidasi)
              if (cof(user) && WRITE.test(action)) fail('FORBIDDEN', "Kompaniyaga biriktirilgan hisob faqat ko'rish uchun.");
            }
            res(H[action](user, payload || {}));
          } catch (e) { rej(e); }
        }, LAT);
      });
    }
  };
})();
