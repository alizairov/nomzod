/* HR Group — nomzod oynasi: ekran o'rtasidagi pop-up (sarlavha, bo'limlar/tablar, pastki amallar paneli). Mazmunni js/kanban.js va js/suhbat.js to'ldiradi.
   Fon `.overlay` sinfiga ega: ustida ochilgan modal Escape'ni o'zi oladi va fon sinxronlash oyna yopilguncha qayta chizmaydi. */
(function () {
  'use strict';
  var HRG = window.HRG, h = HRG.h;
  var cur = null;

  // o: {id, label (tablist nomi), title, small (tor oyna), tab (dastlabki bo'lim), onClose}
  HRG.nomzodOyna = function (o) {
    var again = !!(cur && cur.id && cur.id === o.id), prevFocus = null;
    if (cur) { prevFocus = cur.prevFocus; cur.close(true); }
    var replaced = !!prevFocus;
    drawerClose();   // ochiq yon panel (masalan, vakansiya) yopiladi: avvalgi xatti-harakat. U fokusni o'z ochuvchisiga qaytaradi
    if (!replaced) prevFocus = document.activeElement;
    var closed = false, tabs = [], sel = '', titleId = HRG.uid('nzt');
    var title = h('h2', { id: titleId, class: 'nz-title', text: o.title || '' });
    var sub = h('div', { class: 'nz-sub' }), badges = h('div', { class: 'nz-badges' }), chips = h('div', { class: 'nz-chips' });
    var x = h('button', { class: 'icon-btn nz-x', type: 'button', 'aria-label': 'Yopish', onclick: function () { close(); } }, '×');
    var tabList = h('div', { class: 'nz-tabs', role: 'tablist', 'aria-label': o.label || "Bo'limlar" });
    var body = h('div', { class: 'nz-body' }), foot = h('div', { class: 'nz-foot' });
    var box = h('div', { class: 'nz' + (o.small ? ' small' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, tabindex: '-1' },
      h('div', { class: 'nz-head' }, h('div', { class: 'nz-top' }, h('div', { class: 'nz-id' }, title, sub), badges, x), chips), tabList, body, foot);
    var back = h('div', { class: 'overlay nz-back' + (again ? ' still' : ''), onmousedown: function (e) { if (e.target === back) close(); } }, box);

    function topmost() { var all = HRG.$$('.overlay'); return all[all.length - 1] === back; }
    function focusables() { return HRG.$$('button,input,select,textarea,a[href],summary', box).filter(function (el) { return !el.disabled && el.tabIndex >= 0 && el.offsetParent !== null; }); }
    function key(e) {
      if (!topmost()) return;   // ustida modal (analiz, rad sababi, tasdiq) ochiq: u o'zi boshqaradi
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = focusables(); if (!f.length) return;
      var a = f[0], z = f[f.length - 1], at = document.activeElement;
      if (e.shiftKey && (at === a || at === box || !box.contains(at))) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && (at === z || !box.contains(at))) { e.preventDefault(); a.focus(); }
    }
    // silent: o'rniga boshqa oyna ochiladi (fokus qaytarilmaydi)
    function close(silent) {
      if (closed) return; closed = true;
      document.removeEventListener('keydown', key); back.remove(); document.body.classList.remove('nz-open');
      if (cur === api) cur = null;
      if (silent !== true) {
        var el = prevFocus && prevFocus.isConnected ? prevFocus : (o.id ? HRG.$('.kc[data-id="' + o.id + '"]') : null);
        if (el && el.focus) try { el.focus(); } catch (e) { }
      }
      if (o.onClose) o.onClose();
    }
    function select(k, focus) {
      var found = tabs.filter(function (t) { return t.key === k; })[0] || tabs[0]; if (!found) return;
      sel = found.key;
      tabs.forEach(function (t) {
        var on = t === found;
        t.btn.setAttribute('aria-selected', on ? 'true' : 'false'); t.btn.tabIndex = on ? 0 : -1; t.panel.hidden = !on;
      });
      body.scrollTop = 0;
      foot.hidden = !found.foot || !foot.firstChild;
      if (focus) found.btn.focus();
      if (found.btn.scrollIntoView && tabList.scrollWidth > tabList.clientWidth) found.btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (found.onShow) found.onShow();
    }
    tabList.addEventListener('keydown', function (e) {
      var i = -1; tabs.forEach(function (t, n) { if (t.key === sel) i = n; });
      var to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
      if (to === null) return;
      e.preventDefault(); select(tabs[(to + tabs.length) % tabs.length].key, true);
    });
    // t: {key, label, foot (pastki panel shu bo'limda ko'rinadi), onShow}
    function addTab(t) {
      var bid = HRG.uid('nzb'), pid = HRG.uid('nzp');
      var mark = h('span', { class: 'nz-mark' });
      t.btn = h('button', { type: 'button', class: 'nz-tab', role: 'tab', id: bid, 'aria-controls': pid, 'data-tab': t.key, onclick: function () { select(t.key); } }, h('span', { text: t.label }), mark);
      t.panel = h('div', { class: 'nz-panel nz-p-' + t.key, role: 'tabpanel', id: pid, 'aria-labelledby': bid });
      t.panel.hidden = true; t.mark = mark;
      tabs.push(t); tabList.appendChild(t.btn); body.appendChild(t.panel);
      return t.panel;
    }
    // Tab nomidagi kichik ko'rsatkich: '' — yo'q
    function setMark(k, text, cls) {
      tabs.forEach(function (t) { if (t.key === k) { t.mark.textContent = text || ''; t.mark.className = 'nz-mark ' + (cls || ''); } });
    }
    var api = {
      id: o.id || '', el: box, body: body, foot: foot, sub: sub, badges: badges, chips: chips, prevFocus: prevFocus,
      again: again, close: close, addTab: addTab, select: select, setMark: setMark, tab: function () { return sel; },
      setTitle: function (t) { title.textContent = t; },
      // mazmun tayyor bo'lgach: dastlabki bo'limni tanlab, fokusni oynaga o'tkazadi
      ready: function () {
        if (tabs.length) select(o.tab || tabs[0].key); else { tabList.hidden = true; foot.hidden = !foot.firstChild; }
        var f = tabs.length ? null : HRG.$('input,select,textarea', body);
        (f && !f.disabled ? f : (again && tabs.length ? HRG.$('[aria-selected="true"]', tabList) : box)).focus({ preventScroll: true });
      }
    };
    document.addEventListener('keydown', key);
    document.body.appendChild(back); document.body.classList.add('nz-open');
    cur = api;
    return api;
  };
  // Sahifa almashganda / chiqishda yon panel bilan birga nomzod oynasi ham yopiladi (app.js HRG.closeDrawer chaqiradi)
  var drawerClose = HRG.closeDrawer;
  HRG.closeDrawer = function () { drawerClose(); if (cur) cur.close(true); };
  HRG.nomzodTab = function (id) { return cur && cur.id === id ? cur.tab() : ''; };
})();
