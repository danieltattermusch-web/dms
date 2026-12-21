/* DMS on Instagram's page: hides the ways out, adds refresh + settings, pull to refresh, swipe to reply. */
(function () {
  if (window.top !== window || window.__dmka) return;
  if (!/(^|\.)instagram\.com$/.test(location.hostname)) return;
  window.__dmka = true;

  // Talk to the app. The bridge object is looked up at call time; if it is missing, a dms:// link does the same.
  function app(cmd) {
    var b = window.DMSApp;
    try { if (b && b[cmd]) { b[cmd](); return; } } catch (e) {}
    if (cmd === 'reload') { location.reload(); return; }
    location.href = 'dms://' + cmd;
  }
  function sendColor(c) { try { if (window.DMSApp) window.DMSApp.color(c); } catch (e) {} }
  function native(m, v) { try { if (window.DMSApp && window.DMSApp[m]) window.DMSApp[m](v); } catch (e) {} }

  var REFRESH = "M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z";
  var GEAR = "M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z";
  var REPLY = "M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z";
  function mask(d, line) { return 'url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'><path ' + (line ? 'fill=\'none\' stroke=\'black\' stroke-width=\'1.7\' stroke-linejoin=\'round\' ' : '') + 'd=\'' + d + '\'/></svg>") center/contain no-repeat'; }
  var icon = 'content:"";display:block;flex:none;width:var(--dms-s,24px);height:var(--dms-s,24px);background:currentColor;';
  var css = 'a[href="/"],a[href^="/explore/"],a[href^="/reels/"],a[href^="/create/"],a[href^="intent:"],' +
    'a[href^="instagram:"],a[href*="play.google.com"],a[href*="apps.apple.com"],[data-dmka-hide]{display:none!important}' +
    'html,body{overscroll-behavior-y:none}' +
    // The inbox's back arrow becomes one control: refresh on the left half, settings on the right half.
    '[data-dms-ctl]{display:flex!important;align-items:center;gap:26px;width:auto!important;max-width:none!important;padding:8px 10px 8px 0;cursor:pointer}' +
    '[data-dms-ctl]>*{display:none!important}' +
    '[data-dms-ctl]::before{' + icon + '-webkit-mask:' + mask(REFRESH) + '}' +
    '[data-dms-ctl]::after{' + icon + '-webkit-mask:' + mask(GEAR, true) + '}' +
    '[data-dms-ctl].dms-upd::after{background:#ff3b30}' +
    '#dms-float{position:fixed;top:10px;left:10px;display:flex;gap:18px;padding:8px 12px;border-radius:22px;z-index:2147483646;background:rgba(127,127,127,.25)}' +
    '#dms-pull,#dms-rep{position:fixed;width:36px;height:36px;border-radius:18px;z-index:2147483647;background:rgba(127,127,127,.3);' +
    'display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0}' +
    '#dms-pull{left:50%;top:-44px;margin-left:-18px}#dms-rep{left:-40px}' +
    '#dms-pull::after,#dms-rep::after{content:"";width:22px;height:22px;background:currentColor}' +
    '#dms-pull::after{-webkit-mask:' + mask(REFRESH) + '}#dms-rep::after{-webkit-mask:' + mask(REPLY) + '}' +
    '#dms-pull.spin::after{animation:dmsspin .8s linear infinite}@keyframes dmsspin{to{transform:rotate(360deg)}}' +
    'html.dms-reel,html.dms-reel body,html.dms-reel body *{touch-action:pan-x pinch-zoom!important;overscroll-behavior:none!important}' +
    'html.dms-reel [role="dialog"],html.dms-reel [role="dialog"] *{touch-action:auto!important}';

  function inDirect() { return location.pathname.indexOf('/direct') === 0; }
  function inInbox() { return /^\/direct\/(inbox\/?)?$/.test(location.pathname); }
  function inThread() { return /^\/direct\/t\//.test(location.pathname); }
  function style() {
    if (!document.documentElement) return;
    var s = document.getElementById('dmka-css');
    if (!s) { s = document.createElement('style'); s.id = 'dmka-css'; s.textContent = css; }
    if (!s.isConnected) (document.head || document.documentElement).appendChild(s);
  }
  function nav() {
    var a = document.querySelector('a[href="/explore/"]') || document.querySelector('a[href="/reels/"]');
    if (!a) return;
    var best = null;
    for (var el = a.parentElement; el && el !== document.body; el = el.parentElement) {
      if (el.querySelector('[role="textbox"],textarea,input,main,[role="main"],a[href^="/direct/t/"]')) break;
      if (el.querySelectorAll('a[href="/explore/"],a[href="/reels/"],a[href="/"],a[href="/direct/inbox/"]').length > 1) best = el;
    }
    if (best && !best.hasAttribute('data-dmka-hide')) best.setAttribute('data-dmka-hide', '');
  }

  // ---- header
  var BACK = /^(zpět|back|předchozí|go back|zavřít|close)$/i, upd = false, inboxSince = 0;
  function clickable(svg) { return svg.closest('a,button,[role="button"],[role="link"]') || svg.parentElement; }
  function backSvg() {
    var s = document.querySelectorAll('svg[aria-label]'), best = null;
    for (var i = 0; i < s.length; i++) {
      var r = s[i].getBoundingClientRect();
      if (BACK.test(s[i].getAttribute('aria-label')) && r.width > 0 && r.top < 140 && r.left < window.innerWidth / 2 && (!best || r.left < best.getBoundingClientRect().left)) best = s[i];
    }
    return best;
  }
  function header() {
    var flt = document.getElementById('dms-float');
    if (!inInbox()) { inboxSince = 0; if (flt) flt.remove(); return; }
    if (!inboxSince) inboxSince = Date.now();
    var have = document.querySelector('[data-dms-ctl]:not(#dms-float)');
    if (have && have.isConnected) { have.classList.toggle('dms-upd', upd); if (flt) flt.remove(); return; }
    var back = backSvg();
    if (back) {
      var b = clickable(back);
      if (!b.hasAttribute('data-dms-ctl')) {
        b.style.setProperty('--dms-s', Math.round(back.getBoundingClientRect().width || 24) + 'px');
        b.setAttribute('data-dms-ctl', ''); b.setAttribute('aria-label', 'Načíst znovu / Nastavení');
      }
      b.classList.toggle('dms-upd', upd);
      if (flt) flt.remove();
    } else if (!flt && Date.now() - inboxSince > 2000) {
      // Instagram changed its header: put the same control over the top left corner.
      flt = document.createElement('div'); flt.id = 'dms-float'; flt.setAttribute('data-dms-ctl', '');
      document.body.appendChild(flt);
    }
    if (flt) flt.classList.toggle('dms-upd', upd);
  }
  window.__dmsUpd = function (v) { upd = !!v; header(); };

  function near(r, x, y, pad) { return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad; }
  var media = /^\/((p|reel|reels|tv)\/[A-Za-z0-9_-]{5,}|[A-Za-z0-9._]+\/(p|reel|tv)\/[A-Za-z0-9_-]{5,}|stories\/[A-Za-z0-9._]+)(\/|$)/;
  var reserved = ['direct', 'accounts', 'explore', 'reels', 'reel', 'p', 'tv', 'stories', 'challenge', 'about', 'developer', 'legal', 'privacy', 'terms', 'web', 'emails', 'session', 'oauth', 'create'];
  var ok = /^\/(direct|accounts|challenge|auth_platform|two_factor|consent|privacy|terms|legal|call|oauth|fxcal|security)(\/|$)/;
  function stop(e) { e.preventDefault(); e.stopImmediatePropagation(); }

  window.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    var ctl = t.closest('[data-dms-ctl]');
    if (ctl) {
      var r = ctl.getBoundingClientRect();
      stop(e);
      app(e.clientX > r.left + r.width / 2 ? 'settings' : 'reload');
      return;
    }
    // In a chat, the arrow top left always goes back to the list (it can sit inside the profile link).
    if (inThread()) {
      var bk = backSvg();
      if (bk && near(bk.getBoundingClientRect(), e.clientX, e.clientY, 8)) { stop(e); app('inbox'); return; }
    }
    var a = t.closest('a[href]');
    if (!a || !inDirect()) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (!/^(www\.)?instagram\.com$/.test(u.hostname) || ok.test(u.pathname) || media.test(u.pathname)) return;
    stop(e);
    var prof = /^\/([A-Za-z0-9._]{1,30})\/?$/.exec(u.pathname);
    if (prof && reserved.indexOf(prof[1].toLowerCase()) < 0) location.assign('/stories/' + prof[1] + '/'); // profile picture: only their story
  }, true);

  // ---- touch: pull down in the list to refresh, swipe right on a message to reply, no swiping on to the next reel
  function bubble(id) {
    var i = document.getElementById(id);
    if (!i) { i = document.createElement('div'); i.id = id; document.body.appendChild(i); }
    return i;
  }
  function atTop(t) {
    for (var el = t; el && el.nodeType === 1; el = el.parentElement) if (el.scrollTop > 0) return false;
    return (document.scrollingElement || document.documentElement).scrollTop <= 0;
  }
  function inHScroller(t) {
    for (var el = t; el && el.nodeType === 1; el = el.parentElement) {
      var o = getComputedStyle(el).overflowX;
      if ((o === 'auto' || o === 'scroll') && el.scrollWidth > el.clientWidth + 4) return true;
    }
    return false;
  }
  function onReel() { return document.documentElement.classList.contains('dms-reel'); }
  var x0 = 0, y0 = 0, tgt = null, mode = null, dist = 0;
  window.addEventListener('touchstart', function (e) {
    mode = null; dist = 0; tgt = null;
    if (e.touches.length !== 1) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; tgt = e.target;
    if (inInbox() && atTop(tgt)) mode = 'pull?';
    else if (inThread() && x0 > 28 && !(tgt.closest && tgt.closest('[role="textbox"],textarea,input')) && !inHScroller(tgt)) mode = 'reply?';
  }, { capture: true, passive: true });
  window.addEventListener('touchmove', function (e) {
    if (e.touches.length !== 1) return;
    var dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
    if (onReel() && !(e.target.closest && e.target.closest('[role="dialog"]')) && Math.abs(dy) >= Math.abs(dx)) { stop(e); return; }
    if (mode === 'pull?') { if (dy > 12 && dy > Math.abs(dx) * 1.5) mode = 'pull'; else if (dy < -6 || Math.abs(dx) > 12) mode = null; }
    if (mode === 'reply?') { if (dx > 14 && dx > Math.abs(dy) * 2) mode = 'reply'; else if (Math.abs(dy) > 10 || dx < -10) mode = null; }
    if (mode === 'pull') {
      dist = Math.min(dy * 0.5, 110);
      var p = bubble('dms-pull');
      p.style.transform = 'translateY(' + (dist + 44) + 'px) rotate(' + (dist * 3) + 'deg)'; p.style.opacity = Math.min(1, dist / 60);
      if (e.cancelable) e.preventDefault();
    } else if (mode === 'reply') {
      dist = Math.min(dx * 0.6, 90);
      var q = bubble('dms-rep');
      q.style.top = (y0 - 18) + 'px'; q.style.transform = 'translateX(' + (dist + 40) + 'px)'; q.style.opacity = Math.min(1, dist / 55);
      if (e.cancelable) e.preventDefault();
    }
  }, { capture: true, passive: false });
  function touchEnd() {
    if (mode === 'pull') {
      var p = bubble('dms-pull');
      if (dist >= 65) { p.classList.add('spin'); p.style.transform = 'translateY(104px)'; app('reload'); }
      else p.style.opacity = 0;
    } else if (mode === 'reply') {
      if (dist >= 55) reply(tgt, x0, y0);
    }
    var q = document.getElementById('dms-rep');
    if (q) { q.style.opacity = 0; q.style.transform = 'translateX(0)'; }
    mode = null; dist = 0;
  }
  window.addEventListener('touchend', touchEnd, true);
  window.addEventListener('touchcancel', function () { dist = 0; touchEnd(); }, true);

  // Instagram's own "Reply" appears when a message is hovered or long-pressed; find it and press it.
  var REP = /^(odpovědět|odpovědět na zprávu|odpovědět na zprávu od .*|reply|reply to message.*)$/i;
  function visible(el) { var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? r : null; }
  function replyControl(y) {
    var c = document.querySelectorAll('[aria-label],svg[aria-label]'), best = null, bd = 1e9;
    for (var i = 0; i < c.length; i++) {
      if (!REP.test((c[i].getAttribute('aria-label') || '').trim())) continue;
      var r = visible(c[i]); if (!r) continue;
      var d = Math.abs((r.top + r.bottom) / 2 - y);
      if (d < bd) { bd = d; best = c[i]; }
    }
    if (best && bd < 160) return best.tagName.toLowerCase() === 'svg' ? clickable(best) : best;
    var t = document.querySelectorAll('[role="menuitem"],[role="button"],button,div,span');
    for (var j = 0; j < t.length; j++) if (!t[j].childElementCount && REP.test(t[j].textContent.trim()) && visible(t[j])) return t[j].closest('[role="menuitem"],[role="button"],button') || t[j];
    return null;
  }
  function hover(t, x, y) {
    for (var el = t, i = 0; el && el !== document.body && i < 14; el = el.parentElement, i++) {
      if (i > 0 && el.querySelector('[role="textbox"],textarea')) break;
      ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'mousemove'].forEach(function (n) {
        try { el.dispatchEvent(new MouseEvent(n, { bubbles: n.indexOf('enter') < 0, clientX: x, clientY: y, view: window })); } catch (e) {}
      });
    }
  }
  function press(t, x, y, phase) {
    var o = { bubbles: true, cancelable: true, clientX: x, clientY: y, screenX: x, screenY: y, view: window };
    try {
      if (phase === 'down') {
        t.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ pointerType: 'touch', isPrimary: true, pointerId: 77 }, o)));
        var touch = new Touch({ identifier: 77, target: t, clientX: x, clientY: y, screenX: x, screenY: y, pageX: x, pageY: y });
        t.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [touch], targetTouches: [touch], changedTouches: [touch] }));
        t.dispatchEvent(new MouseEvent('mousedown', o));
      } else {
        t.dispatchEvent(new PointerEvent('pointercancel', Object.assign({ pointerType: 'touch', isPrimary: true, pointerId: 77 }, o)));
        t.dispatchEvent(new TouchEvent('touchcancel', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [] }));
        t.dispatchEvent(new MouseEvent('contextmenu', o));
      }
    } catch (e) {}
  }
  var replying = false;
  window.__dmsReply = function (el) { var r = el.getBoundingClientRect(); reply(el, r.left + 10, r.top + 5); };
  function reply(t, x, y) {
    if (!t || replying) return;
    replying = true;
    hover(t, x, y);
    setTimeout(function () {
      var c = replyControl(y);
      if (c) return done(c);
      press(t, x, y, 'down'); // no reply button on hover: a long press opens Instagram's message menu
      setTimeout(function () {
        press(t, x, y, 'up');
        setTimeout(function () { done(replyControl(y), t); }, 300);
      }, 650);
    }, 150);
  }
  function done(c, t) {
    replying = false;
    if (c) {
      c.click();
      setTimeout(function () { var box = document.querySelector('[role="textbox"][contenteditable="true"],textarea'); if (box) box.focus(); }, 150);
      return;
    }
    native('diag', diag(t));
    native('toast', 'Odpověď tahem zatím nejde. V ⚙ zkopíruj „Záznam odpovědi“ a pošli ho Claudovi.');
  }
  /** How Instagram builds a message on the page: tags, roles and button labels only, never message text. */
  function diag(t) {
    var out = ['DMS ' + new Date().toISOString().slice(0, 16), 'předci:'];
    for (var el = t, i = 0; el && el !== document.body && i < 14; el = el.parentElement, i++) {
      var r = el.getBoundingClientRect();
      out.push(i + ' ' + el.tagName.toLowerCase() + (el.getAttribute('role') ? ' role=' + el.getAttribute('role') : '') +
        (el.getAttribute('aria-label') ? ' aria="' + el.getAttribute('aria-label').slice(0, 30) + '"' : '') +
        (el.getAttribute('tabindex') ? ' tab=' + el.getAttribute('tabindex') : '') + ' děti=' + el.childElementCount +
        ' ' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
    }
    var seen = {}, labels = [];
    var a = document.querySelectorAll('[aria-label]');
    for (var j = 0; j < a.length; j++) {
      var l = (a[j].getAttribute('aria-label') || '').replace(/ od .*/, ' od …').slice(0, 40);
      if (visible(a[j]) && !seen[l]) { seen[l] = 1; labels.push(a[j].tagName.toLowerCase() + ':' + l); }
    }
    out.push('popisky: ' + labels.join(' | '));
    var m = document.querySelectorAll('[role="menu"] *,[role="dialog"] [role="button"],[role="menuitem"]'), menu = [];
    for (var k = 0; k < m.length && menu.length < 20; k++) if (!m[k].childElementCount && visible(m[k])) menu.push(m[k].textContent.trim().slice(0, 25));
    out.push('menu: ' + menu.join(' | '));
    return out.join('\n').slice(0, 4000);
  }

  // ---- a shared post or reel: hide the others
  function mediaCode(path) { var m = /\/(?:p|reel|reels|tv)\/([A-Za-z0-9_-]{5,})/.exec(path || ''); return m ? m[1] : null; }
  function single() {
    var code = mediaCode(location.pathname);
    document.documentElement.classList.toggle('dms-reel', /\/(reel|reels)\/[A-Za-z0-9_-]{5,}/.test(location.pathname));
    if (!code) return;
    var links = document.querySelectorAll('a[href*="/p/"],a[href*="/reel/"],a[href*="/reels/"],a[href*="/tv/"]');
    for (var i = 0; i < links.length; i++) {
      var c = mediaCode(links[i].getAttribute('href'));
      if (c && c !== code && !links[i].hasAttribute('data-dmka-hide')) links[i].setAttribute('data-dmka-hide', '');
    }
  }
  var lastBg = '';
  function bg() {
    var c = '';
    for (var el = document.body; el && !c; el = el === document.body ? document.documentElement : null) {
      var v = getComputedStyle(el).backgroundColor;
      if (v && !/rgba\(.*,\s*0\)|transparent/.test(v)) c = v;
    }
    if (c && c !== lastBg) { lastBg = c; sendColor(c); }
  }

  window.__dmkaOpen = function (name) {
    var until = Date.now() + 6000;
    (function f() {
      if (!inInbox()) return;
      var hits = [], all = document.querySelectorAll('span,div');
      for (var i = 0; i < all.length; i++) {
        if (all[i].childElementCount || all[i].textContent.trim() !== name) continue;
        var row = all[i].closest('a[href^="/direct/t/"],[role="button"],[role="link"],[role="listitem"]');
        if (row && hits.indexOf(row) < 0 && row.textContent.trim().length > name.length) hits.push(row);
      }
      if (hits.length === 1) { hits[0].click(); return; }
      if (hits.length === 0 && Date.now() < until) setTimeout(f, 200);
    })();
  };
  var queued = false;
  function scan() { queued = false; try { style(); nav(); header(); single(); if (document.body) bg(); } catch (e) {} }
  function queue() { if (!queued) { queued = true; setTimeout(scan, 100); } }
  scan();
  setTimeout(scan, 2100);
  setInterval(scan, 1500);
  new MutationObserver(queue).observe(document, { childList: true, subtree: true });
})();
