/* HR Group — API qatlami. Bitta api(action, payload) funksiyasi: haqiqiy Apps Script yoki ?demo=1 da brauzer ichidagi mock. */
(function () {
  'use strict';
  var HRG = window.HRG;
  var cfg = window.HRG_CONFIG || {};
  HRG.demo = /[?&]demo=1\b/.test(location.search);
  HRG.endpoint = String(cfg.endpoint || '').trim();
  var TKEY = HRG.demo ? 'token_demo' : 'token';
  HRG.session = { token: HRG.store.get(TKEY) || '', user: null };
  HRG.onUnauth = function () { };

  function ApiError(msg, code) { var e = new Error(msg); e.code = code || 'ERR'; return e; }

  HRG.api = function (action, payload) {
    payload = payload || {};
    if (HRG.demo) {
      return HRG.mock.call(action, payload, HRG.session.token).catch(function (e) { return handle(e); });
    }
    if (!HRG.endpoint) return Promise.reject(ApiError('Tizim hali ulanmagan.', 'NO_ENDPOINT'));
    var body = Object.assign({ action: action, token: HRG.session.token }, payload);
    // Maxsus sarlavhalarsiz (text/plain) — CORS preflight bo'lmaydi
    return fetch(HRG.endpoint, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' })
      .then(function (r) { return r.json(); }, function () { throw ApiError("Tarmoq xatosi. Internetni tekshirib, qayta urinib ko'ring.", 'NETWORK'); })
      .then(function (j) {
        if (j && j.ok) return j.data;
        throw ApiError((j && j.error) || 'Noma\'lum xato.', (j && j.code) || 'ERR');
      }, function (e) { if (e && e.code) throw e; throw ApiError("Serverdan noto'g'ri javob keldi.", 'BADRESP'); })
      .catch(function (e) { return handle(e); });
  };
  function handle(e) {
    if (e && e.code === 'UNAUTH' && action_login_free()) HRG.onUnauth(e);
    throw e;
  }
  function action_login_free() { return !!HRG.session.token; }

  HRG.setSession = function (token, user) {
    HRG.session.token = token || ''; HRG.session.user = user || null;
    if (token) HRG.store.set(TKEY, token); else { HRG.store.del(TKEY); if (HRG.snapshot) HRG.snapshot.clear(); }
  };
})();
