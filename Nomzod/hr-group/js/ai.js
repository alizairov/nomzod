/* HR Group — «AI analiz»: tugma foydalanuvchining o'z Claude'ini tayyor so'rov bilan ochadi (ulash shart emas); ixtiyoriy avtomatik rejim — Claude vazifasi (routine). Hisobot js/ai-report.js bilan chiziladi.
   Claude kaliti va manzili brauzerda saqlanmaydi: faqat serverga yuboriladi. */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h;
  var POLL_MS = HRG.demo ? 3000 : 20000, POLL_MAX = 15 * 60 * 1000, FILE_MAX = 5 * 1024 * 1024, TEXT_MAX = 45000;
  var MIME = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', doc: 'application/msword', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
  var ACCEPT = '.pdf,.docx,.doc,.jpg,.jpeg,.png';
  var repCache = {};   // nomzod_id -> {at, report}: panel qayta ochilganda darhol ko'rsatiladi

  function item(id) { return HRG.data.list('ai').filter(function (x) { return x.nomzod_id === id; })[0] || null; }
  function ms(v) { return Date.parse(v || ''); }
  function waiting(x) { return !!(x && x.soralgan && (!x.bor || ms(x.soralgan) > ms(x.hisobot_vaqt))); }
  function canAsk() { return HRG.perm('kanban.ai') && !HRG.coLock(); }   // kompaniyaga biriktirilgan hisob serverda yoza olmaydi
  function ballCls(b) { return b >= 70 ? 'ok' : b >= 50 ? 'warn' : 'bad'; }
  // Ro'yxatga faqat qisqa maydonlar tushadi (hisobot JSON omborda va suratda saqlanmaydi)
  function keep(x) {
    var o = {}; ['id', 'nomzod_id', 'soragan', 'soralgan', 'run_url', 'hisobot_vaqt', 'ball', 'xulosa', 'bor'].forEach(function (k) { o[k] = x[k]; });
    HRG.data.upsert('ai', o);
  }
  function refreshBoard() { if (HRG.kanbanRefresh) HRG.kanbanRefresh(); }

  /* ---------- Doskadagi nishon ---------- */
  function badge(id) {
    if (!HRG.perm('kanban.view')) return null;
    var x = item(id); if (!x) return null;
    if (waiting(x)) return h('span', { class: 'ai-badge wait', title: 'AI analiz qilinmoqda', text: 'AI …' });
    if (!x.bor) return null;
    var n = typeof x.ball === 'number';
    return h('span', { class: 'ai-badge ' + (n ? ballCls(x.ball) : 'wait'), title: n ? 'AI bahosi: ' + x.ball + ' / 100' : 'AI hisobot bor', text: n ? 'AI ' + x.ball : 'AI ✓' });
  }

  /* ---------- Bildirishnoma ---------- */
  var demoSeen = null;   // demoda ma'lumot har yuklashda yangidan yaratiladi: xotirada saqlash yetarli
  function seenGet() {
    if (HRG.demo) return demoSeen;
    try { var v = JSON.parse(HRG.store.get('ai_seen_' + HRG.user().login) || 'null'); return Array.isArray(v) ? v : null; } catch (e) { return null; }
  }
  function seenSet(a) { a = a.slice(-500); if (HRG.demo) demoSeen = a; else HRG.store.set('ai_seen_' + HRG.user().login, JSON.stringify(a)); }
  function seenKey(x) { return x.nomzod_id + '|' + x.hisobot_vaqt; }
  function markSeen(x) { var a = seenGet() || [], k = seenKey(x); if (a.indexOf(k) < 0) { a.push(k); seenSet(a); } }
  // Sinxronlashdan keyin: o'zim so'ragan yangi tayyor hisobotlar. Birinchi yuklanishda mavjudlari jimgina «ko'rilgan» bo'ladi.
  function notify() {
    var u = HRG.user(); if (!u || !HRG.perm('kanban.view')) return;
    var seen = seenGet(), first = seen === null, fresh = [];
    seen = seen || [];
    HRG.data.list('ai').forEach(function (x) {
      if (x.soragan !== u.login || !x.bor || waiting(x) || seen.indexOf(seenKey(x)) >= 0) return;
      seen.push(seenKey(x)); fresh.push(x);
    });
    seenSet(seen);
    if (first) return;
    fresh.slice(0, 3).forEach(function (x) {
      var c = HRG.data.list('candidates').filter(function (y) { return y.id === x.nomzod_id; })[0];
      HRG.toast('AI hisobot tayyor: ' + (c ? c.fio : x.nomzod_id));
    });
  }

  /* ---------- Nusxalash ---------- */
  function copy(text) {
    var ok = false, act = document.activeElement, host = HRG.$$('.overlay .modal').pop() || document.body;
    var ta = h('textarea', { class: 'ai-copy', readonly: true, 'aria-hidden': 'true' });
    ta.value = text; host.appendChild(ta); ta.focus({ preventScroll: true }); ta.select();
    try { ok = document.execCommand('copy'); } catch (e) { }
    ta.remove(); if (act && act.focus) act.focus({ preventScroll: true });
    var p = null;
    try { if (navigator.clipboard && navigator.clipboard.writeText) p = navigator.clipboard.writeText(text); } catch (e) { }
    return p ? p.then(function () { return true; }, function () { return ok; }) : Promise.resolve(ok);
  }

  /* ---------- Claude'ni tayyor so'rov bilan ochish (ulashsiz yo'l) ---------- */
  function claudeUrl(q) { return 'https://claude.ai/new?q=' + encodeURIComponent(q); }
  function claudeLink(q, label, kind) { return h('a', { class: 'btn ' + (kind || 'sm'), href: claudeUrl(q), target: '_blank', rel: 'noopener noreferrer', text: label }); }

  /* ---------- Rezyume yuklash ---------- */
  function extOf(name) { var m = /\.([a-z0-9]+)$/i.exec(name || ''); return m ? m[1].toLowerCase() : ''; }
  function readB64(file) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { var s = String(r.result); res(s.slice(s.indexOf(',') + 1)); };
      r.onerror = function () { rej(new Error("Faylni o'qib bo'lmadi.")); };
      r.readAsDataURL(file);
    });
  }
  // Fayl bilan birga matni ham yuboriladi (brauzerda ajratiladi): keyingi analizlar faylni qayta so'ramaydi
  function upload(candId, file) {
    var mime = MIME[extOf(file.name)];
    if (!mime) return Promise.reject(new Error('Faqat PDF, DOCX, DOC, JPG yoki PNG fayl yuklash mumkin.'));
    if (file.size > FILE_MAX) return Promise.reject(new Error('Fayl juda katta (5 MB gacha).'));
    var text = window.NomzodCvText ? window.NomzodCvText.extract(file, file.name).then(function (r) { return r.state === 'matn' ? r.text.slice(0, TEXT_MAX) : ''; }, function () { return ''; }) : Promise.resolve('');
    return Promise.all([readB64(file), text]).then(function (a) { return HRG.mutate('candidates.cvUpload', { id: candId, name: file.name, mime: mime, b64: a[0], matn: a[1] }); }).then(function (n) {
      HRG.data.settle('candidates', [n]); refreshBoard(); return n;
    });
  }
  // «Rezyume yuklash» tugmasi (nomzod oynasidagi havola maydoni yonida). done(nomzod) — havola yangilanadi.
  function uploadButton(candId, done) {
    var inp = h('input', { type: 'file', accept: ACCEPT, hidden: true, 'aria-label': 'Rezyume fayli' });
    var btn = HRG.btn('Rezyume yuklash', 'sm', function () { inp.click(); });
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      btn.disabled = true; btn.textContent = 'Yuklanmoqda…';
      var end = function () { btn.disabled = false; btn.textContent = 'Rezyume yuklash'; inp.value = ''; };
      upload(candId, f).then(function (n) { end(); done(n); HRG.toast('Rezyume yuklandi'); }, function (e) { end(); HRG.toast(e.message, 'err'); });
    });
    return h('div', { class: 'ai-upload' }, btn, inp);
  }

  /* ---------- Nomzod oynasidagi «AI analiz» bo'limi ---------- */
  // Oxirgi hisobotdagi suhbat savollari (Suhbat bo'limi ko'rsatadi)
  function savollar(rep) { return rep && Array.isArray(rep.savollar) ? rep.savollar.filter(function (x) { return x && x.savol; }).slice(0, 40) : []; }
  var inflight = {};   // nomzod_id -> yo'ldagi ai.get (bo'lim va savollar bitta so'rovni ishlatadi)
  function fetchAi(id) {
    if (inflight[id]) return inflight[id];
    var p = inflight[id] = HRG.api('ai.get', { nomzod_id: id });
    var clear = function () { if (inflight[id] === p) delete inflight[id]; };
    p.then(function (r) { if (r && r.report) repCache[id] = { at: r.hisobot_vaqt, report: r.report }; clear(); }, clear);
    return p;
  }
  function questions(id) {
    var x = item(id), c = repCache[id];
    if (c && x && c.at === x.hisobot_vaqt) return Promise.resolve(savollar(c.report));
    return fetchAi(id).then(function (r) { return savollar(r && r.report); });
  }
  function drawReport(x, rep) {
    var box = h('div');
    if (rep && window.NomzodHisobot && window.NomzodHisobot.valid(rep)) box.appendChild(window.NomzodHisobot.render(rep));   // h.savollar chizilmaydi: ular «Suhbat» bo'limida
    else {
      if (typeof x.ball === 'number') box.appendChild(h('p', { class: 'ai-plain' }, h('b', { text: String(x.ball) }), ' / 100'));
      if (x.xulosa) box.appendChild(h('p', { class: 'ai-plain', text: x.xulosa }));
    }
    return box;
  }
  // onState({waiting, bor, ball, savollar}) — tab ko'rsatkichi, sarlavha nishoni va Suhbat bo'limi uchun. savollar: hisobot hali yuklanmagan bo'lsa null.
  function block(cand, onState) {
    var id = cand.id, x = item(id), rep = null, t0 = Date.now(), timer = 0, loading = false, gen = 0;
    var cached = repCache[id]; if (cached && x && cached.at === x.hisobot_vaqt) rep = cached.report;
    var head = h('div', { class: 'ai-head' }), status = h('div', { class: 'ai-status', role: 'status' }), body = h('div', { class: 'ai-body' });
    var box = h('section', { class: 'ai-box', 'aria-label': 'AI analiz' }, head, status, body);

    function ask() {
      openAnalysis(cand, x, function (next) { if (next) { gen++; delete inflight[id]; loading = false; x = next; keep(next); t0 = Date.now(); paint(); refreshBoard(); schedule(); } });
    }
    function paint() {
      var w = waiting(x), has = !!(x && x.bor);
      HRG.clear(head); HRG.clear(status); HRG.clear(body);
      head.appendChild(h('h4', { text: 'AI analiz' }));
      if (has && typeof x.ball === 'number') head.appendChild(h('span', { class: 'ai-badge ' + ballCls(x.ball), text: x.ball + ' / 100' }));
      if (has) head.appendChild(h('span', { class: 'muted ai-date', text: (w ? 'Oldingi hisobot · ' : 'Hisobot sanasi: ') + HRG.fmtDateTime(x.hisobot_vaqt) }));
      head.appendChild(h('span', { class: 'grow' }));
      if (canAsk() && (has || w)) head.appendChild(HRG.btn(has ? 'Qayta analiz' : "Ma'lumotlar asosida analiz", 'primary sm ai-go', ask));
      if (w) {
        status.appendChild(h('p', { text: x.run_url ? 'Analiz qilinmoqda, boshlandi: ' + HRG.fmtDateTime(x.soralgan) + '. Odatda bir necha daqiqa oladi, hisobot shu yerda o\'zi ochiladi.'
          : "So'rov Claude'da yuborilishini kutmoqda (so'ralgan: " + HRG.fmtDateTime(x.soralgan) + "). Yuborgan bo'lsangiz, hisobot bir necha daqiqada shu yerda chiqadi." }));
        if (!x.run_url && x.qisqa && canAsk()) status.appendChild(h('p', null, claudeLink(x.qisqa, "Claude'da ochish va yuborish", 'sm')));
        if (String(x.run_url || '').indexOf('https://claude.ai/') === 0) status.appendChild(h('p', null, h('a', { href: x.run_url, target: '_blank', rel: 'noopener noreferrer', text: "Jarayonni Claude'da ko'rish" })));
      }
      if (has) body.appendChild(rep ? drawReport(x, rep) : (loading ? HRG.skeleton(3) : drawReport(x, null)));
      else if (!w) body.appendChild(h('div', { class: 'ai-empty' },
        h('p', { class: 'empty-t', text: loading ? 'Tekshirilmoqda…' : "Hali analiz yo'q" }),
        loading ? null : h('p', { class: 'muted', text: canAsk() ? "Claude nomzod ma'lumoti, vakansiya so'rovi va lavozim yo'riqnomasini birga tahlil qilib, ball, kuchli tomonlar, xavflar va suhbat savollarini tayyorlaydi."
          : "Bu nomzod bo'yicha AI hisobot hali tayyorlanmagan." }),
        !loading && canAsk() ? HRG.btn("Ma'lumotlar asosida analiz", 'primary ai-go', ask) : null));
      if (onState) onState({ waiting: w, bor: has, ball: has && typeof x.ball === 'number' ? x.ball : null, savollar: !has ? [] : (rep ? savollar(rep) : null) });
    }
    // ai.get: eng yangi holat va hisobot. Hisobot shu paytda tayyor bo'lgan bo'lsa xabar beriladi.
    function load() {
      var was = waiting(x), my = gen;
      return fetchAi(id).then(function (r) {
        if (my !== gen) return;   // so'rov yuborilishidan oldingi eskirgan javob
        loading = false;
        if (!r) { x = null; rep = null; paint(); return; }
        var changed = !x || x.id !== r.id || x.hisobot_vaqt !== r.hisobot_vaqt || x.bor !== r.bor || x.run_url !== r.run_url, hadRep = !!rep;
        x = r; rep = r.report || null;
        if (was && !waiting(r) && r.bor) {
          if (box.isConnected) { HRG.toast('AI hisobot tayyor'); markSeen(r); }
          changed = true;
        }
        keep(r);
        if (changed) { refreshBoard(); paint(); } else if (!hadRep && rep) paint();
      }, function () { if (loading) { loading = false; paint(); } });
    }
    // Kutilayotganda qayta so'rash; oyna yopilsa yoki 15 daqiqadan keyin to'xtaydi
    function schedule() {
      clearTimeout(timer);
      if (!waiting(x) || Date.now() - t0 > POLL_MAX) return;
      timer = setTimeout(function () { if (!box.isConnected) return; load().then(schedule, schedule); }, POLL_MS);
    }
    loading = true; paint();
    load().then(schedule, schedule);
    return box;
  }

  /* ---------- «Ma'lumotlar asosida analiz» oynasi ---------- */
  function radio(name, value, label) {
    var inp = h('input', { type: 'radio', name: name, value: value });
    return { input: inp, el: h('label', { class: 'ai-radio' }, inp, h('span', { text: label })) };
  }
  // done(element) — so'rov yozilgach «AI analiz» bo'limini yangilaydi
  function openAnalysis(cand, x, done) {
    var name = HRG.uid('aisrc'), hasCard = !!cand.rezyume_link, hasPrev = !hasCard && !!(x && x.cv_bor), cv = { text: '', reading: false }, sent = false, m, seq = 0;
    // Kartada rezyume bo'lsa o'sha olinadi: qayta yuklash so'ralmaydi
    var rCard = hasCard ? radio(name, 'karta', 'Kartadagi rezyume') : null, rFile = radio(name, 'file', hasCard ? 'Boshqa rezyume (fayl yoki matn)' : 'Yangi rezyume (fayl yoki matn)'), rPrev = hasPrev ? radio(name, 'oldingi', 'Oldingi rezyume matnidan foydalanish') : null, rNone = radio(name, 'yoq', "Rezyumesiz (faqat kartadagi ma'lumot)");
    (rCard || rPrev || rFile).input.checked = true;
    var file = h('input', { type: 'file', accept: ACCEPT, 'aria-label': 'Rezyume fayli' });
    var fileSt = h('p', { class: 'ai-hint', role: 'status' }), upSt = h('p', { class: 'ai-hint', role: 'status' });
    var area = h('textarea', { rows: 5, maxlength: TEXT_MAX, placeholder: "Rezyume matnini shu yerga qo'ying", 'aria-label': 'Rezyume matni' });
    var connBox = h('div', { class: 'ai-conn', role: 'status' }), err = h('div', { class: 'form-err', role: 'alert' });
    var form = h('div', { class: 'ai-form' },
      h('p', { class: 'muted', text: "Claude nomzod ma'lumoti, vakansiya so'rovi, lavozim yo'riqnomasi va kompaniya hujjatlarini birga tahlil qiladi." }),
      h('fieldset', null, h('legend', { text: 'Rezyume manbai' }), rCard ? rCard.el : null, rPrev ? rPrev.el : null, rFile.el, h('div', { class: 'ai-file' }, file, fileSt, upSt), rNone.el,
        h('details', null, h('summary', { text: "Matnni qo'lda qo'yish (ixtiyoriy)" }), area)),
      connBox, err);
    function pick(r) { r.input.checked = true; showFile(); }
    // Fayl tanlash va matn maydoni faqat «boshqa/yangi rezyume» tanlanganda ko'rinadi
    var fileBox = form.querySelector('.ai-file'), manual = form.querySelector('fieldset details');
    function showFile() { var on = rFile.input.checked; fileBox.hidden = !on; manual.hidden = !on; }
    [rCard, rPrev, rFile, rNone].forEach(function (r) { if (r) r.input.addEventListener('change', showFile); });
    showFile();
    area.addEventListener('input', function () { if (area.value.trim()) pick(rFile); });
    file.addEventListener('change', function () {
      var f = file.files && file.files[0], my = ++seq;
      cv.text = ''; fileSt.textContent = ''; upSt.textContent = ''; err.textContent = '';
      if (!f) { cv.reading = false; setGo(); return; }
      pick(rFile); cv.reading = true; setGo(); fileSt.textContent = "Rezyume o'qilmoqda…";
      window.NomzodCvText.extract(f, f.name).then(function (r) {
        if (my !== seq) return;
        cv.reading = false; cv.text = r.state === 'matn' ? r.text.slice(0, TEXT_MAX) : ''; setGo();
        fileSt.textContent = cv.text ? 'Rezyume matni tayyor (' + cv.text.length + ' belgi)' : "Matnni o'qib bo'lmadi (rasm yoki skaner)";
      });
      if (!HRG.perm('kanban.edit')) return;   // yuklash huquqi yo'q: faqat matni ishlatiladi
      upSt.textContent = 'Fayl yuklanmoqda…';
      upload(cand.id, f).then(function (n) {
        if (my === seq) upSt.textContent = 'Fayl nomzod kartasiga yuklandi.';
        if (HRG.ai.onUploaded) HRG.ai.onUploaded(n);
      }, function (e) { if (my === seq) upSt.textContent = "Fayl yuklanmadi: " + e.message; });
    });

    var goBtn = null, auto = false;   // auto: foydalanuvchi avtomatik rejimni (Claude vazifasi) ulagan
    function setGo() { if (goBtn) goBtn.disabled = cv.reading || sent; }
    function payload() {
      var src = rNone.input.checked ? 'yoq' : (rCard && rCard.input.checked ? 'karta' : (rPrev && rPrev.input.checked ? 'oldingi' : 'file')), text = '';
      if (src === 'file') {
        text = area.value.trim() || cv.text;
        if (!text && !(file.files && file.files[0])) { err.textContent = "Rezyume faylini tanlang, matnini qo'ying yoki «Rezyumesiz» ni belgilang."; return null; }
        src = text ? 'matn' : 'yoq';
      }
      return { nomzod_id: cand.id, cv_text: text, cv_state: src };
    }
    function foot() { return m.el.querySelector('.modal-foot'); }
    function footBtn(label, kind, fn) { var b = HRG.btn(label, kind, function () { fn(b); }); foot().appendChild(b); return b; }
    // So'rov yozilgach: Claude yangi oynada tayyor so'rov bilan ochilgan (yoki ochib bo'lmagan — havola beriladi)
    function showSent(r, opened) {
      HRG.clear(foot()); goBtn = null; footBtn('Yopish', 'primary', function () { m.close(); });
      HRG.clear(connBox);
      connBox.appendChild(h('div', { class: 'notice ok', role: 'status' },
        h('b', { text: opened ? "Claude yangi oynada ochildi." : "So'rov tayyor." }),
        h('span', { text: opened ? " U yerda so'rov yozilgan turibdi: yuborish (Enter) ni bosing. Hisobot bir necha daqiqada shu kartada o'zi chiqadi."
          : " Quyidagi tugma bilan Claude'ni oching va so'rovni yuboring (Enter). Hisobot bir necha daqiqada shu kartada o'zi chiqadi." })));
      connBox.appendChild(h('div', { class: 'row-gap' }, claudeLink(r.qisqa, opened ? "Claude'ni qayta ochish" : "Claude'ni ochish", opened ? 'sm' : 'primary sm'),
        HRG.btn("So'rovni nusxalash", 'sm', function () { copy(r.qisqa).then(function (ok) { HRG.toast(ok ? "So'rov nusxalandi" : "Nusxalab bo'lmadi", ok ? 'ok' : 'err'); }); })));
      connBox.appendChild(h('p', { class: 'muted ai-hint', text: "Claude'ingizda Google Sheets va Google Drive ulangan bo'lishi kerak (bir marta)." }));
    }
    function start(b) {
      err.textContent = '';
      var p = payload(); if (!p) return;
      // Yangi oyna bosish paytida ochiladi (keyin ochilsa brauzer to'sadi); manzil so'rov yozilgach beriladi
      var w = null; if (!auto) { try { w = window.open('', '_blank'); } catch (e) { w = null; } }
      sent = true; b.disabled = true;
      HRG.mutate('ai.request', p).then(function (r) {
        done(r.item);
        if (r.fired) { if (w) w.close(); m.close(); HRG.toast(r.already ? 'Analiz allaqachon boshlangan' : 'Analiz boshlandi'); return; }
        var ok = false;
        if (w && r.qisqa) { try { w.opener = null; w.location.href = claudeUrl(r.qisqa); ok = true; } catch (e) { ok = false; } } else if (w) w.close();
        if (r.error) err.textContent = r.error + ". So'rov saqlandi, Claude'da qo'lda yuboring.";
        showSent(r, ok);
      }, function (e) { if (w) w.close(); sent = false; b.disabled = false; err.textContent = "So'rov yuborilmadi: " + e.message; });
    }
    function paintFoot() {
      if (sent) return;
      HRG.clear(foot());
      footBtn('Bekor qilish', 'ghost', function () { m.close(); });
      goBtn = footBtn(auto ? 'Analizni boshlash' : "Claude'da analiz qilish", 'primary', start);
      setGo();
      HRG.clear(connBox);
      connBox.appendChild(h('p', { class: 'muted ai-hint', text: auto ? "Avtomatik rejim yoqilgan: Claude'ingiz o'zi ishga tushadi."
        : "Tugmani bossangiz Claude tayyor so'rov bilan yangi oynada ochiladi, sizga faqat yuborish qoladi." }));
      connBox.appendChild(h('details', { class: 'ai-adv' }, h('summary', { text: auto ? 'Avtomatik rejim sozlamasi' : 'Avtomatik rejim (ixtiyoriy)' }),
        h('p', { class: 'muted ai-hint', text: "Claude'ni har safar ochmasdan, tugma bosilishi bilan o'zi ishlashi uchun bir marta sozlanadi." }),
        HRG.btn('Sozlash', 'sm', function () { openConnect(refreshConn); })));
    }
    function refreshConn() {
      if (sent) return;
      HRG.api('ai.conn.get').then(function (r) { if (!sent) { auto = !!r.connected; paintFoot(); } }, function () { });
    }
    m = HRG.modal({ title: "Ma'lumotlar asosida analiz", body: form, actions: [] });
    paintFoot();
    refreshConn();
  }

  /* ---------- «Claude'ni ulash» oynasi (har foydalanuvchi o'zi uchun) ---------- */
  function openConnect(onClose) {
    var st = h('p', { class: 'ai-state', role: 'status', text: 'Tekshirilmoqda…' }), err = h('div', { class: 'form-err', role: 'alert' });
    var vazifa = '', connected = false;
    var pre = h('textarea', { rows: 8, readonly: true, 'aria-label': "Vazifa uchun ko'rsatma" });
    var copyBtn = HRG.btn("Ko'rsatmani nusxalash", 'sm', function () {
      copy(vazifa).then(function (ok) { HRG.toast(ok ? "Ko'rsatma nusxalandi" : "Nusxalab bo'lmadi. Matnni pastdan qo'lda nusxalang.", ok ? 'ok' : 'err'); });
    });
    copyBtn.disabled = true;
    var url = h('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: 'https://api.anthropic.com/v1/claude_code/routines/trig_…/fire' });
    var key = h('input', { type: 'password', autocomplete: 'off', spellcheck: 'false', placeholder: 'sk-ant-…' });
    var off = HRG.btn('Uzish', 'ghost sm danger', function () {
      HRG.confirm('Claude ulanishini uzish', "Analiz tugmasi Claude'ni avtomatik ishga tushirmaydi. Qayta ulash uchun manzil va kalit yana kerak bo'ladi.", 'Uzish', true).then(function (ok) {
        if (ok) save('', '', 'Ulanish uzildi');
      });
    });
    off.hidden = true;
    function paint(r) {
      connected = r.connected; off.hidden = !connected;
      st.className = 'ai-state' + (connected ? ' on' : '');
      st.textContent = connected ? 'Ulangan' + (r.yangilangan ? ' · ' + HRG.fmtDateTime(r.yangilangan) : '') : 'Ulanmagan';
    }
    function save(u, k, msg, b) {
      err.textContent = ''; if (b) b.disabled = true;
      HRG.mutate('ai.conn.set', { url: u, token_claude: k }).then(function (r) {   // «token» nomi sessiya tokeni bilan to'qnashadi
        if (b) b.disabled = false; url.value = ''; key.value = ''; paint(r); HRG.toast(msg);
      }, function (e) { if (b) b.disabled = false; err.textContent = e.message; });
    }
    var body = h('div', { class: 'ai-form' }, st,
      h('p', { class: 'muted', text: "Bu shart emas: analiz tugmasi busiz ham ishlaydi (Claude yangi oynada ochiladi). Avtomatik rejimda Claude'ni ochish va yuborish kerak bo'lmaydi." }),
      h('ol', { class: 'ai-steps' },
        h('li', { text: "Claude'da (claude.ai) Google Sheets va Google Drive ulangan bo'lsin. Google akkauntingizga AI analiz jadvali va umumiy papkaga ruxsat berilgan bo'lishi kerak." }),
        h('li', null, h('span', { text: "Claude'da yangi vazifa (routine) oching, ko'rsatma sifatida quyidagi matnni qo'ying." }), h('div', null, copyBtn),
          h('details', null, h('summary', { text: "Ko'rsatmani o'qish" }), pre)),
        h('li', { text: "Vazifaga API orqali ishga tushirish (API trigger) qo'shing, berilgan manzil (…/fire) va kalitni (sk-ant-…) shu yerga kiriting." })),
      HRG.field('Fire manzili', url), HRG.field('Kalit', key),
      h('p', { class: 'muted ai-hint', text: "Kalit serverda saqlanadi, hech kimga ko'rsatilmaydi va faqat siz bosgan analizlar uchun ishlatiladi." }),
      off, err);
    var m = HRG.modal({ title: "Avtomatik rejim (ixtiyoriy)", body: body, onClose: onClose, actions: [
      { label: 'Yopish', kind: 'ghost', onClick: function (c) { c(); } },
      { label: 'Saqlash', kind: 'primary', onClick: function (c, b) {
        var u = url.value.trim(), k = key.value.trim();
        if (!u || !k) { err.textContent = 'Fire manzili va kalitni kiriting.'; (u ? key : url).focus(); return; }
        save(u, k, "Claude ulandi", b);
      } }] });
    HRG.api('ai.conn.get').then(function (r) { paint(r); vazifa = r.vazifa || ''; pre.value = vazifa; copyBtn.disabled = !vazifa; }, function (e) { st.textContent = ''; err.textContent = e.message; });
    return m;
  }

  HRG.ai = { badge: badge, block: block, questions: questions, uploadButton: uploadButton, openConnect: openConnect, notify: notify, waiting: waiting, canAsk: canAsk, onUploaded: null };
})();
