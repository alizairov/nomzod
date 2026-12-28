/* HR Group — ma'lumotlar ombori (store): bitta `sync` so'rovi, localStorage surati, fonda yangilash va optimistik yozuvlar uchun yordamchilar.
   Ko'rinishlar HRG.data.get(nom) orqali o'qiydi (API shakli eski bilan bir xil), lekin javob serverdan emas, ombordan keladi. */
(function () {
  'use strict';
  var HRG = window.HRG;
  var OB_NAMES = ['obTemplates', 'obTplTasks', 'obPlans', 'obTasks', 'obTests', 'obFeedback', 'obKont', 'obKun', 'obNaz', 'obProg', 'obNat'];   // Onboarding (faqat admin/hr uchun serverdan keladi)
  var LY_NAMES = ['loyiha', 'loyihaSet'];   // Shartnoma ishlari (faqat admin/hr uchun serverdan keladi)
  var ORG_NAMES = ['orgFil', 'orgBol', 'orgLav', 'orgYor', 'orgTpl', 'orgNom', 'orgUse', 'orgCfg', 'orgFilShtat', 'orgFilFakt'];   // Tashkiliy tuzilma: filiallar, bo'limlar, lavozimlar, yo'riqnomalar, onboarding shablon nomlari, tuzilmada yo'q lavozimlar, filial ishlatilishi (orgUse: {id, lav, emp, cand, vak}), sozlamalar (orgCfg: {id, v}),
  // Filial shtati: limitlar (orgFilShtat: {kompaniya, filial_id, lavozim_id, limit}) va fakt (orgFilFakt: {kompaniya, filial_id ('' = filiali aniqlanmagan), fakt, other, lav:{lavozim_id: n}}) (server: out.org)
  var ORG_KEYS = ['filiallar', 'bolimlar', 'lavozimlar', 'yoriqnomalar', 'shablonlar', 'nomalum', 'filUsage', 'sozlamalar', 'filshtat', 'filfakt'];
  var NAMES = ['candidates', 'events', 'vacancies', 'tasks', 'employees', 'ai', 'candint'].concat(OB_NAMES, LY_NAMES, ORG_NAMES);
  var PFX = HRG.demo ? 'd_' : '';
  var S = { lists: {}, enps: null, rahbar: null, boot: null, loaded: false, lastSync: 0, serverTime: '', status: 'idle', pending: 0, seq: 0, resync: false };
  NAMES.forEach(function (n) { S.lists[n] = []; });
  var readyRes, ready = newReady();
  function newReady() { return new Promise(function (r) { readyRes = r; }); }
  function noop() { }

  /* ---------- Saqlash va tozalash ---------- */
  function tag() { return String(HRG.session.token || '').slice(-10); }
  function snapKey(login) { return PFX + 'snap_' + login; }
  var saveT = 0;
  function saveNow() {
    clearTimeout(saveT); saveT = 0;
    var u = HRG.session.user;
    if (!S.loaded || !u || !HRG.session.token || !S.boot) return;
    try {
      HRG.store.set(snapKey(u.login), JSON.stringify({
        v: 1, login: u.login, tag: tag(), t: S.lastSync, boot: S.boot,
        candidates: S.lists.candidates, events: S.lists.events.filter(function (e) { return !e._tmp; }),
        vacancies: S.lists.vacancies, tasks: S.lists.tasks, employees: S.lists.employees, ai: S.lists.ai, candint: S.lists.candint,
        ob: OB_NAMES.map(function (n) { return S.lists[n]; }), ly: LY_NAMES.map(function (n) { return S.lists[n]; }), org: ORG_NAMES.map(function (n) { return S.lists[n]; }), enps: S.enps, rahbar: S.rahbar
      }));
      HRG.store.set(PFX + 'snap_user', u.login);
    } catch (e) { try { HRG.store.del(snapKey(u.login)); } catch (x) { } }
  }
  function saveSoon() { if (!saveT) saveT = setTimeout(saveNow, 900); }
  HRG.snapshot = {
    load: function () {
      try {
        var last = HRG.store.get(PFX + 'snap_user'); if (!last) return null;
        var s = JSON.parse(HRG.store.get(snapKey(last)) || 'null');
        if (!s || s.v !== 1 || s.login !== last || s.tag !== tag() || !s.boot || !s.boot.user || s.boot.user.login !== last) return null;
        return s;
      } catch (e) { return null; }
    },
    clear: function () {
      clearTimeout(saveT); saveT = 0;
      try {
        var del = [];
        for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('hrg_' + PFX + 'snap_') === 0) del.push(k); }
        del.forEach(function (k) { localStorage.removeItem(k); });
      } catch (e) { }
    }
  };
  window.addEventListener('pagehide', function () { if (saveT) saveNow(); });
  window.addEventListener('beforeunload', function () { if (saveT) saveNow(); });

  /* ---------- Ro'yxatlar ---------- */
  function replaceIn(arr, items) { arr.length = 0; for (var i = 0; i < items.length; i++) arr.push(items[i]); }
  function keyOf(name) { return name === 'employees' || name === 'loyihaSet' ? 'key' : (name === 'ai' ? 'nomzod_id' : 'id'); }
  function stable(o) {
    if (Array.isArray(o)) return '[' + o.map(stable).join(',') + ']';
    if (o && typeof o === 'object') return '{' + Object.keys(o).sort().map(function (k) { return JSON.stringify(k) + ':' + stable(o[k]); }).join(',') + '}';
    return JSON.stringify(o === undefined ? null : o);
  }
  // eNPS izohlari serverda har keshda qayta aralashtiriladi: imzoga faqat qatorlar va izohlar soni kiradi (tartib o'zgarishi qayta chizishga sabab bo'lmasin)
  function enpsSig(e) { return e ? { r: e.rows || [], n: (e.comments || []).length, ok: !!e.ready } : null; }
  // Rahbar kabineti: «generated» (keshga yozilgan vaqt) imzoga kirmaydi — aks holda har 2 daqiqada keraksiz qayta chizilardi
  function rahbarSig(r) { if (!r) return null; var o = Object.assign({}, r); delete o.generated; return o; }
  function sigOf(boot, lists, enps, rahbar) {
    return stable([boot, enpsSig(enps), rahbarSig(rahbar), lists.candidates, (lists.events || []).filter(function (e) { return !e._tmp; }), lists.vacancies, lists.tasks, lists.employees || [], lists.ai || [], lists.candint || []].concat(OB_NAMES.concat(LY_NAMES, ORG_NAMES).map(function (n) { return lists[n] || []; })));
  }
  // Profil nomlari (HRG.ROLES) va ruxsatlar imzosi: o'zgarsa menyu qayta quriladi
  function accessSig(b) { return b ? JSON.stringify([b.perms || [], b.profiles || []]) : ''; }
  function syncProfiles(b) {
    if (!b || !b.profiles) return;
    Object.keys(HRG.ROLES).forEach(function (k) { delete HRG.ROLES[k]; });
    b.profiles.forEach(function (p) { HRG.ROLES[p.key] = p.label; });
  }
  // Server javobi: out.org = {filiallar, ...} -> ombor nomlari (orgFil, ...)
  function flat(d) {
    var o = Object.assign({}, d), g = d.org || {};
    ORG_NAMES.forEach(function (n, i) { o[n] = g[ORG_KEYS[i]] || []; });
    return o;
  }
  function applyData(d) {
    d = flat(d);
    var prevRole = HRG.session.user && HRG.session.user.rol, prevSig = accessSig(S.boot);
    S.boot = d.bootstrap; HRG.state.boot = d.bootstrap; syncProfiles(d.bootstrap);
    if (d.bootstrap.user) HRG.session.user = d.bootstrap.user;
    replaceIn(S.lists.candidates, d.candidates || []); replaceIn(S.lists.events, d.events || []); replaceIn(S.lists.vacancies, d.vacancies || []);
    replaceIn(S.lists.tasks, d.tasks || []); replaceIn(S.lists.employees, d.employees || []); replaceIn(S.lists.ai, d.ai || []); replaceIn(S.lists.candint, d.candint || []);
    OB_NAMES.concat(LY_NAMES, ORG_NAMES).forEach(function (n) { replaceIn(S.lists[n], d[n] || []); });
    S.enps = d.enps || null; S.rahbar = d.rahbar || null;
    S.serverTime = d.serverTime || '';
    S.loaded = true; readyRes();
    if (HRG.ai) setTimeout(HRG.ai.notify, 0);   // o'zim so'ragan AI hisobot tayyor bo'lsa xabar
    return !!(prevRole && HRG.session.user && (prevRole !== HRG.session.user.rol || (prevSig && prevSig !== accessSig(S.boot))));
  }

  // orgMapName javobi: yangilangan tuzilma (out.org) va (emp.view bo'lsa) xodimlar ro'yxati — ombor qayta yuklanmasdan yangilanadi
  function applyOrgResult(r) {
    if (!r) return;
    var g = r.org || {};
    ORG_NAMES.forEach(function (n, i) { replaceIn(S.lists[n], g[ORG_KEYS[i]] || []); });
    if (r.employees) replaceIn(S.lists.employees, r.employees);
    saveSoon();
  }
  HRG.data = {
    applyOrg: applyOrgResult,
    ready: function () { return ready; },
    loaded: function () { return S.loaded; },
    enps: function () { return S.enps || { rows: [], comments: [], ready: false }; },   // eNPS dashboard (anonim, serverda tayyorlangan)
    rahbar: function () { return S.rahbar; },   // Rahbar kabineti: serverda hisoblangan yig'indilar va xulosalar (rahbar ruxsati bilan)
    list: function (name) { return S.lists[name] || []; },           // sinxron: ombordagi asosiy massiv (joyida o'zgartiriladi)
    get: function (name, force) {
      if (force) return HRG.sync({ force: true }).then(function () { return S.lists[name]; });
      return S.loaded ? Promise.resolve(S.lists[name]) : ready.then(function () { return S.lists[name]; });
    },
    all: function (names) { return Promise.all(names.map(function (n) { return HRG.data.get(n); })); },
    set: function (name, val) { if (val !== S.lists[name]) replaceIn(S.lists[name], val); saveSoon(); },
    invalidate: function () { return HRG.sync({ force: true }).catch(noop); },
    touch: function () { saveSoon(); },
    upsert: function (name, obj, key) {
      var k = key || keyOf(name), arr = S.lists[name], i;
      for (i = 0; i < arr.length; i++) if (arr[i][k] === obj[k]) { arr[i] = obj; saveSoon(); return obj; }
      arr.push(obj); saveSoon(); return obj;
    },
    remove: function (name, id, key) {
      var k = key || keyOf(name), arr = S.lists[name], i;
      for (i = 0; i < arr.length; i++) if (arr[i][k] === id) { arr.splice(i, 1); break; }
      saveSoon();
    },
    merge: function (name, objs) { objs.forEach(function (o) { HRG.data.upsert(name, o); }); },
    // Optimistik yozuvdan oldin: ro'yxatlarning nusxasi. restore() — xatoda qaytarish.
    snapshot: function (names) {
      var s = {}; names.forEach(function (n) { s[n] = JSON.parse(JSON.stringify(S.lists[n])); }); return s;
    },
    restore: function (snap) { Object.keys(snap).forEach(function (n) { replaceIn(S.lists[n], snap[n]); }); saveSoon(); },
    // Nomzodlar o'zgarganda vakansiyalardagi nomzodlar sonini mahalliy hisoblash (serverdagi qoida bilan bir xil)
    recount: function () {
      var by = {};
      S.lists.candidates.forEach(function (c) {
        if (!c.vakansiya_id || c.arxiv) return;
        var n = by[c.vakansiya_id] || (by[c.vakansiya_id] = { total: 0 });
        n.total++; n[c.bosqich] = (n[c.bosqich] || 0) + 1;
      });
      S.lists.vacancies.forEach(function (v) { v.nomzodlar = by[v.id] || { total: 0 }; });
    },
    // Statistika uchun bosqich o'zgarishlari (events): vaqtinchalik (_tmp) yozuvlar server javobi kelganda almashtiriladi
    addTmpEvent: function (ev) { ev._tmp = true; S.lists.events.push(ev); },
    settleEvents: function (candId, evs) {
      var arr = S.lists.events, i;
      for (i = arr.length - 1; i >= 0; i--) if (arr[i]._tmp && arr[i].nomzod_id === candId) arr.splice(i, 1);
      (evs || []).forEach(function (e) { arr.push(e); });
      saveSoon();
    },
    // Server javobini omborga qo'shish. Boshqa yozuvlar hali yo'lda bo'lsa (tartib qoidasi buzilmasligi uchun) o'tkazib yuboriladi
    // va oxirgi yozuv tugagach fon sinxronlash bo'ladi.
    settle: function (name, objs) {
      if (S.pending > 0) { S.resync = true; return false; }
      HRG.data.merge(name, objs); return true;
    },
    status: function () { return { loaded: S.loaded, lastSync: S.lastSync, status: S.status, pending: S.pending, serverTime: S.serverTime }; }
  };
  HRG.data.hydrate = function (snap) {
    S.boot = snap.boot; HRG.state.boot = snap.boot; HRG.session.user = snap.boot.user; syncProfiles(snap.boot);
    replaceIn(S.lists.candidates, snap.candidates || []); replaceIn(S.lists.events, snap.events || []); replaceIn(S.lists.vacancies, snap.vacancies || []);
    replaceIn(S.lists.tasks, snap.tasks || []); replaceIn(S.lists.employees, snap.employees || []); replaceIn(S.lists.ai, snap.ai || []); replaceIn(S.lists.candint, snap.candint || []);
    OB_NAMES.forEach(function (n, i) { replaceIn(S.lists[n], (snap.ob && snap.ob[i]) || []); });
    LY_NAMES.forEach(function (n, i) { replaceIn(S.lists[n], (snap.ly && snap.ly[i]) || []); });
    ORG_NAMES.forEach(function (n, i) { replaceIn(S.lists[n], (snap.org && snap.org[i]) || []); });
    S.enps = snap.enps || null; S.rahbar = snap.rahbar || null;
    S.lastSync = snap.t || 0; S.loaded = true; readyRes();
  };
  HRG.data.apply = function (d) { var r = applyData(d); S.lastSync = Date.now(); saveNow(); setStatus('ok'); return r; };
  HRG.data.reset = function () {
    NAMES.forEach(function (n) { S.lists[n].length = 0; });
    S.enps = null; S.rahbar = null; S.boot = null; HRG.state.boot = null; S.loaded = false; S.lastSync = 0; S.pending = 0; S.resync = false; S.status = 'idle';
    ready = newReady(); HRG.snapshot.clear();
  };

  /* ---------- Yozuvlar (optimistik) ---------- */
  // Yozuv so'rovi: yo'ldagi yozuvlar hisoblanadi (fon sinxronlash ularni buzmasligi uchun).
  HRG.mutate = function (action, payload) {
    S.pending++; S.seq++;
    function done() { S.pending = Math.max(0, S.pending - 1); afterWrites(); }
    return HRG.api(action, payload).then(function (r) { done(); return r; }, function (e) { S.resync = true; done(); throw e; });
  };
  HRG.pending = function () { return S.pending; };
  function afterWrites() {
    if (S.pending === 0 && S.resync) { S.resync = false; setTimeout(function () { HRG.sync().catch(noop); }, 400); }
  }

  /* ---------- Sinxronlash ---------- */
  var inflight = null, retryT = 0;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function setStatus(k) {
    S.status = k;
    var el = document.getElementById('sync-ind'); if (!el) return;
    el.classList.toggle('busy', k === 'busy'); el.classList.toggle('err', k === 'err');
    var t = el.querySelector('.sync-t'), d = S.lastSync ? new Date(S.lastSync) : null;
    if (k === 'busy') t.textContent = 'Yangilanmoqda…';
    else if (k === 'err') t.textContent = "Yangilab bo'lmadi";
    else t.textContent = d ? 'Yangilandi ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) : '';
    var b = document.getElementById('sync-btn'); if (b) b.disabled = k === 'busy';
  }
  HRG.syncUI = function () { setStatus(S.status === 'busy' ? 'busy' : (S.status === 'err' ? 'err' : 'ok')); };

  function onSynced(d, startSeq) {
    if (S.pending > 0 || S.seq !== startSeq) {            // sinxronlash paytida yozuv bo'lgan: eski ma'lumot yangisini bosib ketmasin
      setStatus('ok'); clearTimeout(retryT); retryT = setTimeout(function () { HRG.sync().catch(noop); }, 4000); return false;
    }
    var same = S.loaded && sigOf(S.boot, S.lists, S.enps, S.rahbar) === sigOf(d.bootstrap, flat(d), d.enps, d.rahbar);
    S.lastSync = Date.now();
    if (same) { S.serverTime = d.serverTime || ''; saveSoon(); setStatus('ok'); return false; }
    var roleChanged = applyData(d); saveSoon(); setStatus('ok');
    if (HRG.afterSync) HRG.afterSync(roleChanged);
    return true;
  }
  HRG.sync = function (o) {
    o = o || {};
    if (inflight) {
      if (!o.force || inflight._force) return inflight;
      return inflight.then(function () { return HRG.sync(o); }, function () { return HRG.sync(o); });
    }
    var startSeq = S.seq; setStatus('busy');
    var p = HRG.api('sync', o.force ? { force: true } : {}).then(function (d) { return onSynced(d, startSeq); }, function (e) {
      setStatus('err'); if (o.toast && e && e.code !== 'UNAUTH') HRG.toast(e.message, 'err'); throw e;
    });
    p._force = !!o.force; inflight = p;
    var clear = function () { if (inflight === p) inflight = null; afterWrites(); };
    p.then(clear, clear);
    return p;
  };
  // Boshlang'ich kirish (login javobi bilan birga kelgan sync yoki surat)
  HRG.data.inflight = function () { return !!inflight; };

  /* ---------- Fonda yangilash ---------- */
  var bgOn = false;
  function active() { return !!(HRG.session.user && HRG.session.token && S.loaded); }
  HRG.startBackground = function () {
    if (bgOn) return; bgOn = true;
    function wake() { if (document.visibilityState === 'visible' && active() && Date.now() - S.lastSync > 60000) HRG.sync().catch(noop); }
    document.addEventListener('visibilitychange', wake); window.addEventListener('focus', wake);
    setInterval(function () { if (document.visibilityState === 'visible' && active() && Date.now() - S.lastSync > 60000) HRG.sync().catch(noop); }, 180000);
  };

  /* ---------- Yangilangach ko'rinishni qayta chizish (ochiq panel/modal yopilgandan keyin) ---------- */
  var wantRender = false;
  function busy() {
    if (document.querySelector('.drawer-back, .overlay, .dragging')) return true;
    var a = document.activeElement, view = document.getElementById('view');
    if (a && view && view.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(checkbox|radio|button)$/.test(a.type || '')) return true;
    return false;
  }
  function tryRender() {
    if (!wantRender) return;
    if (!document.getElementById('view') || !HRG.session.user) { wantRender = false; return; }
    if (busy()) return;
    wantRender = false;
    var y = window.scrollY, boards = HRG.$$('.board, .tbl-wrap').map(function (b) { return [b.className, b.scrollLeft, b.scrollTop]; });
    HRG.go();
    setTimeout(function () {
      window.scrollTo(0, y);
      HRG.$$('.board, .tbl-wrap').forEach(function (b, i) { if (boards[i] && boards[i][0] === b.className) { b.scrollLeft = boards[i][1]; b.scrollTop = boards[i][2]; } });
    }, 0);
  }
  HRG.rerender = function () { wantRender = true; tryRender(); };
  try { new MutationObserver(function () { if (wantRender) setTimeout(tryRender, 60); }).observe(document.body, { childList: true }); } catch (e) { }
  document.addEventListener('focusout', function () { if (wantRender) setTimeout(tryRender, 250); }, true);
  HRG.afterSync = function (roleChanged) { if (roleChanged && HRG.rebuildShell) HRG.rebuildShell(); else HRG.rerender(); };
})();
