/* HR Group — Onboarding 2.0: xodim kartasi bo'limlari (Progress, Nazorat, Izohlar, Qo'ng'iroqlar, Kirish) va umumiy hisob-kitoblar.
   onboarding.js dagi HRG.ob ni to'ldiradi. Ma'lumot: HRG.data (obKun, obProg, obNaz, obNat, obFeedback, obTests). Yozuvlar optimistik. */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h, OBX = HRG.ob;
  var NAT_ST = { yopiq: ['Yopiq', ''], ochiq: ['Test ochiq', 'info'], topshirildi: ['Test topshirildi', 'warn'], baholandi: ['Baholandi', 'ok'] };
  var QAROR = { otdi: ["O'tdi", 'ok'], otmadi: ["O'tmadi", 'bad'], imkoniyat: ['Yana imkoniyat', 'warn'] };
  var recState = { rec: null, chunks: [], stream: null, t0: 0, timer: 0 };
  function L(n) { return HRG.data.list(n); }
  function byId(n, id) { return L(n).filter(function (x) { return x.id === id; })[0]; }
  function err(e) { return e && e.message ? e.message : 'Xatolik yuz berdi.'; }
  function isTmp(o) { return o && String(o.id).indexOf('tmp-') === 0; }
  function fmtDT(s) { return s ? HRG.fmtDate(s) + (String(s).length > 10 ? ' ' + String(s).slice(11, 16) : '') : ''; }

  /* ---------- Umumiy hisob-kitoblar ---------- */
  function daysOf(p) { return L('obKun').filter(function (k) { return k.shablon_id === p.shablon_id; }).sort(function (a, b) { return a.kun - b.kun; }); }
  function progOf(planId) { return L('obProg').filter(function (r) { return r.reja_id === planId; }); }
  // Kunlik reja bo'yicha progress: {has, orient, days:[{k, tasks:[{v, done}], test, prog, done, open}], done, total, pct, cur}
  OBX.dayState = function (p) {
    var days = daysOf(p), prog = progOf(p.id), orient = prog.some(function (r) { return r.tur === 'orientation'; }), tasks = {}, tests = {}, ans = {};
    prog.forEach(function (r) { if (r.tur === 'vazifa') { tasks[r.ref] = true; if (String(r.qoshimcha || '').charAt(0) === '{') { try { ans[r.ref] = String(JSON.parse(r.qoshimcha).javob || ''); } catch (e) { } } } else if (r.tur === 'kuntest') tests[r.ref] = r; });
    var prev = orient, total = 1, done = orient ? 1 : 0, cur = null;
    var out = days.map(function (k) {
      var ts = (k.vazifalar || []).map(function (v) { return { v: v, done: !!tasks[k.id + ':' + v.id], javob: ans[k.id + ':' + v.id] || '' }; }), tp = k.test_id ? tests[k.id] || null : null;
      var all = ts.every(function (t) { return t.done; }), dn = all && (!k.test_id || !!tp), open = !!prev;
      total += ts.length + (k.test_id ? 1 : 0); done += ts.filter(function (t) { return t.done; }).length + (k.test_id && tp ? 1 : 0);
      var row = { k: k, tasks: ts, test: k.test_id ? { id: k.test_id, prog: tp } : null, done: dn, open: open, partial: !dn && (ts.some(function (t) { return t.done; }) || !!tp) };
      if (!cur && open && !dn) cur = row; prev = open && dn; return row;
    });
    return { has: days.length > 0, orient: orient, days: out, done: done, total: total, pct: total ? Math.round(done / total * 100) : 0, cur: cur };
  };
  OBX.calDay = function (p) { var d = HRG.dayDiff(p.boshlanish, HRG.today()); return d == null ? 0 : d + 1; };
  OBX.dayProgress = function (p) {
    var st = OBX.dayState(p); if (!st.has) return OBX.progressBlock(OBX.stats(p), p);
    var late = OBX.overdue(p);
    return h('div', { class: 'ob-prog' + (late ? ' bad' : '') },
      h('div', { class: 'ob-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': st.pct, 'aria-label': 'Progress' }, h('i', { style: { width: st.pct + '%' } })),
      h('div', { class: 'ob-prog-t' }, h('b', { text: st.pct + '%' }), h('span', { class: 'muted', text: ' · ' + OBX.calDay(p) + '-kun' + (st.cur ? ' · ' + st.cur.k.kun + '-kun reja' : '') })),
      late ? h('div', { class: 'ob-late', text: late }) : null);
  };
  // Muddatdan o'tgan nazorat: kanban ustuniga ko'ra HR qilishi kerak bo'lgan ishning kechikishi (matn yoki '')
  OBX.overdue = function (p) {
    var cal = OBX.calDay(p), b = p.bosqich;
    if (b === 'jarayonda' && cal >= 8) return "7-kun nazorati vaqti o'tdi";
    if (b === 'kun7' && cal >= 16) return "15-kun nazorati vaqti o'tdi";
    if (b === 'kun15' && cal >= 27) return OBX.nazLabel(30) + " vaqti o'tdi";   // yakuniy nazorat 25–26-kunlarda (muddat — 26-kun); sinov 30-kunda tugaydi
    if (b === 'kun30' && cal >= 36) return 'Yakuniy qaror kutilmoqda';
    return '';
  };
  // Qabul qilingan xodim: 60/90-kun uchrashuvi (5-bosqich vazifasi) 3 kun ichida yoki o'tib ketgan bo'lsa ogohlantirish matni (yoki '')
  OBX.afterWarn = function (p) {
    var lim = HRG.addDays(HRG.today(), 3);
    return OBX.tasksOf(p.id).filter(function (t) { return t.bosqich === 5 && t.holat !== 'Bajarildi' && t.muddat && t.muddat <= lim; }).sort(function (a, b) { return a.muddat < b.muddat ? -1 : a.muddat > b.muddat ? 1 : 0; })
      .map(function (t) { return HRG.dayDiff(p.boshlanish, t.muddat) + '-kun uchrashuvi: ' + HRG.fmtDate(t.muddat).slice(0, 5) + (t.muddat < HRG.today() ? ' (kechikdi)' : ''); }).join(' · ');
  };
  OBX.natOf = function (planId, kun) { return L('obNat').filter(function (n) { return n.reja_id === planId && n.kun === kun; })[0] || null; };
  OBX.nazCfg = function (p, kun) { return L('obNaz').filter(function (c) { return c.shablon_id === p.shablon_id && c.kun === kun; })[0] || null; };
  function upsertLocal(name, row) { HRG.data.upsert(name, row); }

  /* ---------- Progress ---------- */
  OBX.paneProgress = function (pane, c) {
    var p = c.plan(), st = OBX.dayState(p);
    if (!st.has) { pane.appendChild(HRG.empty("Bu shablonda kunlik reja yo'q", "Eski rejim: «Tashkiliy topshiriqlar» bo'limiga qarang yoki «Onboarding bazasi > Kunlik reja» da kunlarni qo'shing.")); return; }
    var seen = progOf(p.id).filter(function (r) { return r.tur === 'kont'; }).length;
    pane.appendChild(h('div', { class: 'kpis ob-mini' }, OBX.kpi('Progress', st.pct + '%', st.done + ' / ' + st.total), OBX.kpi('Kirish qismi', st.orient ? 'Tayyor' : 'Kutilmoqda', '', st.orient ? '' : 'warn'),
      OBX.kpi("Ko'rilgan materiallar", seen, ''), OBX.kpi('Joriy kun', st.cur ? st.cur.k.kun : '—', st.cur ? st.cur.k.nomi : 'Hammasi bajarilgan')));
    var list = h('div', { class: 'ob-days' });
    st.days.forEach(function (d) {
      var ok = d.tasks.filter(function (t) { return t.done; }).length, cls = d.done ? 'done' : (!d.open ? 'lock' : (d.partial ? 'part' : ''));
      var row = h('details', { class: 'ob-day ' + cls }, h('summary', null, h('b', { text: d.k.kun + '-kun' }), h('span', { text: d.k.nomi }), h('span', { class: 'muted', text: ok + '/' + d.tasks.length + (d.test ? ' · test' + (d.test.prog ? ': ' + d.test.prog.ball + '%' : ': —') : '') }),
        HRG.badge(d.done ? 'Tayyor' : (!d.open ? 'Qulf' : (d.partial ? 'Jarayonda' : 'Ochiq')), d.done ? 'ok' : (!d.open ? '' : 'info'))));
      d.tasks.forEach(function (t) { row.appendChild(h('div', { class: 'ob-dt' + (t.done ? ' done' : '') }, h('i', { text: t.done ? '✓' : '○' }), h('span', null, t.v.nomi, t.v.javob ? h('small', { class: 'muted', text: ' · yozma javob' }) : null, t.javob ? h('div', { class: 'ob-ans', text: t.javob }) : null))); });
      list.appendChild(row);
    });
    pane.appendChild(list);
  };

  /* ---------- Nazorat ---------- */
  function mezonlarOf(cfg) { return (cfg && cfg.mezonlar) || []; }
  function natUpd(nat) { upsertLocal('obNat', nat); }
  OBX.paneNazorat = function (pane, c) {
    var p = c.plan(), cfgs = L('obNaz').filter(function (x) { return x.shablon_id === p.shablon_id && x.kun > 0; }).sort(function (a, b) { return a.kun - b.kun; });
    if (!cfgs.length) { pane.appendChild(HRG.empty('Nazorat sozlanmagan', "«Onboarding bazasi > Nazorat» bo'limida 7/15/yakuniy nazoratni sozlang.")); return; }
    cfgs.forEach(function (cfg) { pane.appendChild(nazCard(c, p, cfg)); });
  };
  function nazCard(c, p, cfg) {
    var nat = OBX.natOf(p.id, cfg.kun), st = nat ? nat.holat : 'yopiq', bs = NAT_ST[st] || NAT_ST.yopiq, EDIT = c.EDIT, root = h('section', { class: 'card ob-naz' });
    var mez = mezonlarOf(cfg), draft = { suhbat: Object.assign({}, nat && nat.suhbat || {}), xulosa: nat ? nat.xulosa : '', qaror: nat ? nat.qaror : '' };
    root.appendChild(h('div', { class: 'row-between' }, h('h3', { class: 'ob-h3', text: OBX.nazLabel(cfg.kun, cfg.nomi) }), HRG.badge(bs[0], bs[1])));
    root.appendChild(h('p', { class: 'muted', text: 'Test: ' + cfg.savol_soni + ' savol · ' + cfg.vaqt_daqiqa + ' daqiqa · o\'tish ' + cfg.otish_foiz + '% · suhbat ' + cfg.suhbat_otish_foiz + '%' }));
    // test natijasi
    var box = h('div', { class: 'ob-naz-test' });
    if (nat && nat.test_ball != null) {
      var okT = nat.test_ball >= cfg.otish_foiz;
      box.appendChild(h('div', null, h('b', { text: 'Test natijasi: ' }), HRG.badge(nat.test_ball + '%', okT ? 'ok' : 'bad'), h('span', { class: 'muted', text: ' ' + (okT ? "o'tish bali bajarilgan" : "o'tish balidan past") + (nat.test_sana ? ' · ' + fmtDT(nat.test_sana) : '') })));
    } else box.appendChild(h('p', { class: 'muted', text: st === 'ochiq' ? 'Xodim testni hali topshirmagan.' : 'Test hali ochilmagan.' }));
    if (EDIT) {
      var open = HRG.btn(st === 'yopiq' ? 'Testni ochish' : 'Testni qayta ochish', 'sm', function () {
        function go() {
          open.disabled = true;
          HRG.mutate('obNazOpen', { reja_id: p.id, kun: cfg.kun }).then(function (n) { natUpd(n); HRG.toast('Test ochildi'); c.repaint(); }, function (e) { open.disabled = false; HRG.toast(err(e), 'err'); });
        }
        if (st === 'yopiq' || st === 'ochiq') go(); else HRG.confirm('Testni qayta ochish', "Xodim yangi tasodifiy savollar bilan qayta topshiradi. Oldingi test natijasi o'chadi.", 'Qayta ochish').then(function (ok) { if (ok) go(); });
      });
      box.appendChild(open);
    }
    root.appendChild(box);
    // suhbat zapisi
    root.appendChild(h('h4', { class: 'sec-sm', text: 'Suhbat zapisi va AI tahlili' }));
    root.appendChild(zapisBox(c, p, cfg, nat, draft));
    // suhbat mezonlari
    root.appendChild(h('h4', { class: 'sec-sm', text: 'Suhbat baholash (0–3)' }));
    var foizEl = h('span', { class: 'badge', text: '—' });
    function recalc() {
      var vals = mez.map(function (m) { return draft.suhbat[m.id]; }).filter(function (v) { return v !== undefined && v !== null && v !== ''; });
      if (!vals.length || !mez.length) { foizEl.textContent = '—'; foizEl.className = 'badge'; return; }
      var f = Math.round(vals.reduce(function (a, b) { return a + (+b); }, 0) / (3 * mez.length) * 1000) / 10;
      foizEl.textContent = f + '%'; foizEl.className = 'badge ' + (f >= cfg.suhbat_otish_foiz ? 'ok' : 'bad');
    }
    var tbl = h('div', { class: 'ob-mez' });
    mez.forEach(function (m) {
      var btns = h('div', { class: 'ob-score', role: 'radiogroup', 'aria-label': m.mezon });
      function paint() {
        HRG.clear(btns);
        [0, 1, 2, 3].forEach(function (v) {
          btns.appendChild(h('button', { type: 'button', role: 'radio', 'aria-checked': draft.suhbat[m.id] === v ? 'true' : 'false', class: 'ob-sc' + (draft.suhbat[m.id] === v ? ' on s' + v : ''), disabled: EDIT ? null : true,
            onclick: function () { draft.suhbat[m.id] = draft.suhbat[m.id] === v ? undefined : v; paint(); recalc(); } }, String(v)));
        });
      }
      paint();
      tbl.appendChild(h('div', { class: 'ob-mz' }, h('div', { class: 'ob-mz-t' }, h('b', { text: m.mezon }), m.savollar ? h('div', { class: 'muted ob-sub', text: m.savollar }) : null), btns));
    });
    if (!mez.length) tbl.appendChild(h('p', { class: 'muted', text: "Bu nazoratda mezonlar yo'q (Onboarding bazasi > Nazorat)." }));
    root.appendChild(tbl); root.appendChild(h('div', { class: 'row-gap' }, h('span', { class: 'muted', text: 'Suhbat natijasi:' }), foizEl, nat && nat.suhbat_foiz != null ? h('span', { class: 'muted', text: '(saqlangan: ' + nat.suhbat_foiz + '%)' }) : null)); recalc();
    // xulosa va qaror
    var xu = h('textarea', { rows: 3, maxlength: 3000, placeholder: 'Xulosa (ixtiyoriy)', disabled: EDIT ? null : true, oninput: function (e) { draft.xulosa = e.target.value; } }); xu.value = draft.xulosa || '';
    var qr = HRG.select([{ value: '', label: 'Qaror yo\'q' }, { value: 'otdi', label: "O'tdi" }, { value: 'otmadi', label: "O'tmadi" }, { value: 'imkoniyat', label: 'Yana imkoniyat berish' }], draft.qaror, { 'aria-label': 'Qaror', disabled: EDIT ? true : null, onchange: function (e) { draft.qaror = e.target.value; } });
    if (EDIT) qr.disabled = false;
    root.appendChild(h('div', { class: 'form-grid' }, HRG.field('Xulosa', xu, { wide: true }), HRG.field('Qaror', qr)));
    if (nat && nat.qaror && QAROR[nat.qaror]) root.appendChild(h('div', { class: 'row-gap' }, h('span', { class: 'muted', text: 'Saqlangan qaror:' }), HRG.badge(QAROR[nat.qaror][0], QAROR[nat.qaror][1]), nat.baholagan ? h('span', { class: 'muted', text: HRG.userName(nat.baholagan) + ' · ' + fmtDT(nat.baholangan_sana) }) : null));
    if (EDIT) {
      var save = HRG.btn('Baholashni saqlash', 'primary', function () {
        var su = {}; Object.keys(draft.suhbat).forEach(function (k) { if (draft.suhbat[k] !== undefined) su[k] = draft.suhbat[k]; });
        save.disabled = true;
        HRG.mutate('obNazGrade', { reja_id: p.id, kun: cfg.kun, suhbat: su, xulosa: draft.xulosa, qaror: draft.qaror }).then(function (n) { natUpd(n); HRG.toast('Baholash saqlandi'); c.repaint(); HRG.ob.redraw(); }, function (e) { save.disabled = false; HRG.toast(err(e), 'err'); });
      });
      root.appendChild(h('div', { class: 'row-end' }, save));
    }
    return root;
  }
  function zapisBox(c, p, cfg, nat, draft) {
    var box = h('div', { class: 'ob-zapis' }), EDIT = c.EDIT && !HRG.state.boot.user.kompaniya;
    if (nat && nat.zapis_bor) {
      var url = HRG.safeUrl(nat.zapis_url);
      box.appendChild(h('div', { class: 'row-gap' }, HRG.badge('Zapis yuklangan', 'ok'), url ? h('a', { class: 'btn ghost sm', href: url, target: '_blank', rel: 'noopener noreferrer', text: "Drive'da ochish ↗" }) : null));
      box.appendChild(h('p', { class: 'muted ob-sub', text: "Fayl Drive'da shaxsiy saqlanadi: havolani faqat skript egasi yoki papkaga ruxsat berilgan hisoblar ocha oladi." }));
    } else box.appendChild(h('p', { class: 'muted', text: 'Suhbat zapisi yuklanmagan.' }));
    if (EDIT) {
      box.appendChild(recorder(function (blob, name) { return upload(c, p, { turi: 'suhbat', kun: cfg.kun }, blob, name).then(function (r) { natUpd(r.nat); c.repaint(); }); }));
      if (nat && nat.zapis_bor) {
        var ai = HRG.btn('AI tahlil', 'sm', function () {
          ai.disabled = true; ai.textContent = 'Tahlil qilinmoqda…';
          HRG.mutate('obAiAnalyze', { reja_id: p.id, kun: cfg.kun }).then(function (r) { natUpd(r.nat); HRG.toast('AI tahlil tayyor'); c.repaint(); }, function (e) { ai.disabled = false; ai.textContent = 'AI tahlil'; HRG.toast(err(e), 'err'); });
        });
        box.appendChild(ai);
      }
    }
    if (nat && nat.ai) box.appendChild(aiBlock(nat.ai, mezonlarOf(cfg), EDIT ? function (baholar) {
      baholar.forEach(function (b) { draft.suhbat[b.mezon_id] = b.ball; }); if (nat.ai.xulosa && !draft.xulosa) draft.xulosa = nat.ai.xulosa; HRG.toast("AI baholari qo'llandi. «Baholashni saqlash» ni bosing."); c.repaint();
    } : null));
    if (nat && nat.protokol && !(nat.ai && nat.ai.protokol === nat.protokol)) box.appendChild(protokolEl(nat.protokol));
    return box;
  }
  function protokolEl(t) { return h('details', { class: 'ob-prot' }, h('summary', { text: 'Suhbat protokoli (matn)' }), h('pre', { text: t })); }
  function aiBlock(ai, mez, apply) {
    var el = h('div', { class: 'ob-ai' }, h('div', { class: 'row-between' }, h('b', { text: 'AI tahlili' }), h('span', { class: 'muted ob-sub', text: (ai.model || '') + (ai.sana ? ' · ' + HRG.fmtDate(ai.sana) : '') })));
    el.appendChild(h('p', { class: 'muted ob-sub', text: "AI xato qilishi mumkin: baholarni tekshirib, o'zingiz tasdiqlang." }));
    if (ai.xulosa) el.appendChild(h('p', { text: ai.xulosa }));
    var bm = {}; mez.forEach(function (m) { bm[m.id] = m.mezon; });
    var bl = ai.baholar || [];
    if (bl.length) el.appendChild(h('div', { class: 'ob-ai-l' }, bl.map(function (b) { return h('div', { class: 'ob-ai-r' }, h('span', { class: 'badge s' + b.ball, text: String(b.ball) }), h('div', null, h('b', { text: bm[b.mezon_id] || b.mezon_id }), b.izoh ? h('div', { class: 'muted ob-sub', text: b.izoh }) : null)); })));
    if (ai.tavsiya) el.appendChild(h('p', { class: 'muted', text: 'Tavsiya: ' + ai.tavsiya }));
    if (ai.protokol) el.appendChild(protokolEl(ai.protokol));
    if (apply && bl.length) el.appendChild(h('div', { class: 'row-end' }, HRG.btn("AI bahosini qo'llash", 'sm', function () { apply(bl); })));
    return el;
  }

  /* ---------- Yozib olish va yuklash ---------- */
  function fileToB64(blob) {
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { var s = String(r.result), i = s.indexOf(','); res(i >= 0 ? s.slice(i + 1) : s); }; r.onerror = function () { rej(new Error("Faylni o'qib bo'lmadi.")); }; r.readAsDataURL(blob); });
  }
  function upload(c, p, o, blob, name) {
    if (blob.size > 22 * 1024 * 1024) return Promise.reject(new Error('Fayl juda katta (22 MB gacha).'));
    HRG.toast('Yuklanmoqda…');
    return fileToB64(blob).then(function (b64) { return HRG.mutate('obAudioUpload', Object.assign({ reja_id: p.id, b64: b64, mime: blob.type || 'audio/webm', nomi: name }, o)); }).then(function (r) { HRG.toast('Zapis yuklandi'); return r; }, function (e) { HRG.toast(err(e), 'err'); throw e; });
  }
  function recorder(onBlob) {
    var wrap = h('div', { class: 'ob-rec' }), info = h('span', { class: 'muted', text: '' }), file = h('input', { type: 'file', accept: 'audio/*,video/webm,video/mp4', 'aria-label': 'Audio fayl tanlash', style: { display: 'none' } });
    var rec = HRG.btn('Yozib olish', 'sm', start), stop = HRG.btn("To'xtatish va yuklash", 'sm danger', stopRec), pick = HRG.btn('Fayl yuklash', 'ghost sm', function () { file.click(); });
    stop.style.display = 'none';
    function busy(on) { rec.disabled = on; pick.disabled = on; }
    function start() {
      if (!navigator.mediaDevices || !window.MediaRecorder) { HRG.toast("Brauzer yozib olishni qo'llamaydi. Fayl yuklang.", 'warn'); return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        recState.stream = stream; recState.chunks = []; recState.rec = new MediaRecorder(stream);
        recState.rec.ondataavailable = function (e) { if (e.data && e.data.size) recState.chunks.push(e.data); };
        recState.rec.onstop = function () {
          clearInterval(recState.timer); stream.getTracks().forEach(function (t) { t.stop(); });
          var type = recState.rec.mimeType || 'audio/webm', blob = new Blob(recState.chunks, { type: type });
          stop.style.display = 'none'; rec.style.display = ''; info.textContent = ''; busy(true);
          onBlob(blob, 'zapis.' + (/mp4/.test(type) ? 'm4a' : 'webm')).then(function () { busy(false); }, function () { busy(false); });
        };
        recState.rec.start(); recState.t0 = Date.now(); rec.style.display = 'none'; stop.style.display = ''; pick.disabled = true;
        recState.timer = setInterval(function () { var s = Math.floor((Date.now() - recState.t0) / 1000); info.textContent = '● ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }, 500);
      }, function () { HRG.toast('Mikrofonga ruxsat berilmadi.', 'err'); });
    }
    function stopRec() { if (recState.rec && recState.rec.state !== 'inactive') recState.rec.stop(); }
    file.addEventListener('change', function () { var f = file.files && file.files[0]; if (!f) return; busy(true); onBlob(f, f.name).then(function () { busy(false); }, function () { busy(false); }); file.value = ''; });
    wrap.appendChild(rec); wrap.appendChild(stop); wrap.appendChild(pick); wrap.appendChild(info); wrap.appendChild(file);
    return wrap;
  }

  /* ---------- Izohlar ---------- */
  OBX.noteBox = function (c) {
    var p = c.plan(), notes = L('obFeedback').filter(function (f) { return f.reja_id === p.id && f.turi === 'izoh'; }).sort(function (a, b) { return a.sana < b.sana ? 1 : a.sana > b.sana ? -1 : 0; });
    var items = h('div', { class: 'ob-fb-list' }, notes.length ? notes.map(function (f) {
      return h('div', { class: 'ob-fb' + (isTmp(f) ? ' pending' : '') }, h('div', { class: 'ob-fb-h' }, HRG.badge('Izoh', 'info'), h('b', { text: f.muallif }), h('span', { class: 'muted', text: fmtDT(f.sana) })), h('p', { text: f.matn }));
    }) : h('p', { class: 'muted', text: "Hali izoh yo'q." }));
    var box = h('div', { class: 'hist-box' }, h('h4', { text: 'Kuzatuv izohlari' }), items);
    if (c.NOTE) {
      var ta = h('textarea', { rows: 3, maxlength: 2000, placeholder: "Xodim haqida izoh: kuzatuv, kelishuv, ogohlantirish…" }), errEl = h('div', { class: 'form-err', role: 'alert' });
      var add = HRG.btn("Izoh qo'shish", 'sm', function () {
        errEl.textContent = ''; var t = ta.value.trim(); if (!t) { errEl.textContent = 'Izoh matnini yozing.'; ta.focus(); return; }
        var f = { id: 'tmp-n' + Date.now(), reja_id: p.id, turi: 'izoh', muallif: HRG.user().ism, sana: HRG.today(), ball: 0, matn: t };
        HRG.data.upsert('obFeedback', f); ta.value = ''; c.repaint();
        HRG.mutate('obNote', { reja_id: p.id, matn: t }).then(function (n) { HRG.data.remove('obFeedback', f.id); HRG.data.upsert('obFeedback', n); c.repaint(); HRG.toast("Izoh qo'shildi"); },
          function (e) { HRG.data.remove('obFeedback', f.id); c.repaint(); HRG.toast(err(e), 'err'); });
      });
      box.appendChild(h('div', { class: 'ob-fb-form' }, HRG.field('Yangi izoh', ta, { wide: true }), errEl, h('div', { class: 'row-end' }, add)));
    }
    return box;
  };

  /* ---------- Qo'ng'iroqlar ---------- */
  OBX.paneCalls = function (pane, c) {
    var p = c.plan(), calls = L('obFeedback').filter(function (f) { return f.reja_id === p.id && f.turi === 'qongiroq'; }).sort(function (a, b) { return a.sana < b.sana ? 1 : a.sana > b.sana ? -1 : 0; });
    var chk = L('obNaz').filter(function (n) { return n.kun === 0 && n.shablon_id === 'kompaniya:' + p.kompaniya; })[0], mez = chk ? chk.mezonlar : [];
    pane.appendChild(h('p', { class: 'muted', text: "Xodimning real qo'ng'iroqlari: zapisni yuklang, AI chek-list bo'yicha tahlil qiladi" + (mez.length ? ' (' + mez.length + ' mezon).' : ". Chek-list «Onboarding bazasi > Qo'ng'iroq chek-listi» da sozlanadi.") }));
    if (c.NOTE) pane.appendChild(recorder(function (blob, name) { return upload(c, p, { turi: 'qongiroq' }, blob, name).then(function (r) { HRG.data.upsert('obFeedback', r.fb); c.repaint(); }); }));
    if (!calls.length) { pane.appendChild(HRG.empty("Qo'ng'iroq zapisi yo'q")); return; }
    calls.forEach(function (f) {
      var meta; try { meta = JSON.parse(f.matn || '{}'); } catch (e) { meta = {}; }
      var url = HRG.safeUrl(meta.url), card = h('div', { class: 'card ob-call' }, h('div', { class: 'row-between' }, h('div', null, h('b', { text: meta.nomi || "Qo'ng'iroq" }), h('div', { class: 'muted ob-sub', text: f.muallif + ' · ' + fmtDT(f.sana) })),
        h('div', { class: 'row-gap' }, url ? h('a', { class: 'btn ghost sm', href: url, target: '_blank', rel: 'noopener noreferrer', text: "Drive'da ochish ↗" }) : null)));
      if (c.NOTE) {
        var ai = HRG.btn(meta.ai ? 'Qayta tahlil' : 'AI tahlil', 'sm', function () {
          ai.disabled = true; ai.textContent = 'Tahlil qilinmoqda…';
          HRG.mutate('obAiAnalyze', { reja_id: p.id, fb_id: f.id }).then(function (r) { HRG.data.upsert('obFeedback', r.fb); HRG.toast('AI tahlil tayyor'); c.repaint(); }, function (e) { ai.disabled = false; ai.textContent = 'AI tahlil'; HRG.toast(err(e), 'err'); });
        });
        card.querySelector('.row-gap').appendChild(ai);
      }
      if (meta.ai) card.appendChild(aiBlock(meta.ai, mez, null));
      pane.appendChild(card);
    });
  };

  /* ---------- Kirish ---------- */
  OBX.paneAccess = function (pane, c) {
    var p = c.plan();
    pane.appendChild(h('div', { class: 'box-hr' }, h('h4', { text: 'Parol va texnik bo\'lim' }),
      h('p', { class: 'muted', text: 'Xodim telefon raqami (' + (p.telefon || '—') + ') va parol bilan kiradi. ' + (p.parol_bor ? 'Parol o\'rnatilgan' : 'Parol hali o\'rnatilmagan') + (p.oxirgi_kirish ? ' · oxirgi kirish: ' + fmtDT(p.oxirgi_kirish) : ' · hali kirmagan') + '.' })));
    if (!c.EDIT) return;
    var reset = HRG.btn('Yangi parol yaratish', 'sm', function () {
      HRG.confirm('Yangi parol', "Eski parol ishlamay qoladi. Yangi parol faqat bir marta ko'rsatiladi.", 'Yaratish').then(function (ok) {
        if (!ok) return; reset.disabled = true;
        HRG.mutate('obSetPassword', { id: p.id }).then(function (r) { HRG.data.upsert('obPlans', r.plan); reset.disabled = false; HRG.ob.showAccess(r.plan, r.parol); c.repaint(); }, function (e) { reset.disabled = false; HRG.toast(err(e), 'err'); });
      });
    });
    var tex = h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: p.texnik_ochiq ? true : null, onchange: function (e) {
      var on = e.target.checked, prev = p.texnik_ochiq; p.texnik_ochiq = on; HRG.data.touch();
      HRG.mutate('obTexnikOpen', { id: p.id, ochiq: on }).then(function (n) { HRG.data.upsert('obPlans', n); HRG.toast(on ? 'Texnik bo\'lim ochildi' : 'Texnik bo\'lim yopildi'); c.repaint(); }, function (er) { p.texnik_ochiq = prev; HRG.data.touch(); c.repaint(); HRG.toast(err(er), 'err'); });
    } }), " Texnik bo'limni muddatidan oldin ochish");
    pane.appendChild(h('div', { class: 'box-hr', style: { 'margin-top': '12px' } }, h('div', { class: 'row-gap' }, reset), h('div', { style: { 'margin-top': '10px' } }, tex)));
  };

  /* ---------- PDF: Onboarding natijalari ---------- */
  OBX.pdfBtn = function (c) {
    var p = c.plan();
    var b = HRG.btn('PDF: natijalar', '', function () {
      var st = OBX.dayState(p), ct = h('div');
      ct.appendChild(h('p', null, h('b', { text: p.ism }), ' · ' + p.lavozim + ' · ' + (p.bolim || '') + ' · ' + (p.filial || '')));
      ct.appendChild(h('p', { text: 'Boshlanish: ' + HRG.fmtDate(p.boshlanish) + ' · Progress: ' + st.pct + '%' + ' · Holat: ' + p.holat }));
      L('obNaz').filter(function (x) { return x.shablon_id === p.shablon_id && x.kun > 0; }).sort(function (a, b2) { return a.kun - b2.kun; }).forEach(function (cfg) {
        var n = OBX.natOf(p.id, cfg.kun);
        ct.appendChild(h('h3', { text: OBX.nazLabel(cfg.kun, cfg.nomi) }));
        ct.appendChild(h('p', { text: 'Test: ' + (n && n.test_ball != null ? n.test_ball + '%' : '—') + ' · Suhbat: ' + (n && n.suhbat_foiz != null ? n.suhbat_foiz + '%' : '—') + ' · Qaror: ' + (n && QAROR[n.qaror] ? QAROR[n.qaror][0] : '—') }));
        if (n && n.xulosa) ct.appendChild(h('p', { text: 'Xulosa: ' + n.xulosa }));
      });
      HRG.exportPdf('Onboarding natijalari', 'onboarding-' + p.id, 'Xodim: ' + p.ism, ct, b, { fullTitle: 'Onboarding natijalari: ' + p.ism });
    });
    return b;
  };
})();
