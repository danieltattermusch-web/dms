/* Hides the ways out of messages and adds DMS's own controls to Instagram's inbox header. */
(function () {
  if (window.top !== window || window.__dmka) return;
  if (!/(^|\.)instagram\.com$/.test(location.hostname)) return;
  window.__dmka = true;
  var app = window.DMSApp || { reload: function () { location.reload(); }, settings: function () {}, color: function () {} };
  var REFRESH = "M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z";
  var GEAR = "M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z";
  function mask(d, line) { return 'url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'><path ' + (line ? 'fill=\'none\' stroke=\'black\' stroke-width=\'1.7\' stroke-linejoin=\'round\' ' : '') + 'd=\'' + d + '\'/></svg>") center/contain no-repeat'; }
  var icon = 'content:"";display:block;width:var(--dms-s,24px);height:var(--dms-s,24px);background:currentColor;';
  var css = 'a[href="/"],a[href^="/explore/"],a[href^="/reels/"],a[href^="/create/"],a[href^="intent:"],' +
    'a[href^="instagram:"],a[href*="play.google.com"],a[href*="apps.apple.com"],[data-dmka-hide]{display:none!important}' +
    'html,body{overscroll-behavior-y:none}' +
    '[data-dms-refresh]>*{display:none!important}' +
    '[data-dms-refresh]::after{' + icon + '-webkit-mask:' + mask(REFRESH) + '}' +
    '[data-dms-gear]{display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none}' +
    '[data-dms-gear]::after{' + icon + '-webkit-mask:' + mask(GEAR, true) + '}' +
    '[data-dms-gear]{position:relative}[data-dms-gear].dms-upd::before{content:"";position:absolute;top:6px;right:6px;width:8px;height:8px;border-radius:4px;background:#ff3b30}' +
    '#dms-float{position:fixed;top:10px;right:10px;width:40px;height:40px;border-radius:20px;z-index:2147483646;background:rgba(127,127,127,.25)}' +
    '#dms-pull{position:fixed;left:50%;top:-44px;width:36px;height:36px;margin-left:-18px;border-radius:18px;z-index:2147483647;' +
    'background:rgba(127,127,127,.3);display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0}' +
    '#dms-pull::after{content:"";width:22px;height:22px;background:currentColor;-webkit-mask:' + mask(REFRESH) + '}' +
    '#dms-pull.spin::after{animation:dmsspin .8s linear infinite}@keyframes dmsspin{to{transform:rotate(360deg)}}';
  css += 'html.dms-reel,html.dms-reel body,html.dms-reel body *{touch-action:pan-x pinch-zoom!important;overscroll-behavior:none!important}' +
    'html.dms-reel [role="dialog"],html.dms-reel [role="dialog"] *{touch-action:auto!important}';
  function onReel() { return document.documentElement.classList.contains('dms-reel'); }
  var rx = 0, ry = 0;
  window.addEventListener('touchstart', function (e) { if (e.touches.length) { rx = e.touches[0].clientX; ry = e.touches[0].clientY; } }, { capture: true, passive: true });
  window.addEventListener('touchmove', function (e) {
    if (!onReel() || e.touches.length !== 1 || (e.target.closest && e.target.closest('[role="dialog"]'))) return;
    if (Math.abs(e.touches[0].clientY - ry) >= Math.abs(e.touches[0].clientX - rx)) { if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation(); }
  }, { capture: true, passive: false });
  window.addEventListener('wheel', function (e) { if (onReel() && !(e.target.closest && e.target.closest('[role="dialog"]'))) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true, passive: false });
  function inDirect() { return location.pathname.indexOf('/direct') === 0; }
  function inInbox() { return /^\/direct\/(inbox\/?)?$/.test(location.pathname); }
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

  // ---- header: the back arrow becomes refresh, a gear goes next to "new message"
  var upd = false, inboxSince = 0;
  function clickable(svg) { return svg.closest('a,button,[role="button"],[role="link"]') || svg.parentElement; }
  function find(re) {
    var s = document.querySelectorAll('svg[aria-label]');
    for (var i = 0; i < s.length; i++) {
      var r = s[i].getBoundingClientRect();
      if (re.test(s[i].getAttribute('aria-label')) && r.top < 140 && r.width > 0) return s[i];
    }
    return null;
  }
  function header() {
    var flt = document.getElementById('dms-float');
    if (!inInbox()) { inboxSince = 0; if (flt) flt.remove(); return; }
    if (!inboxSince) inboxSince = Date.now();
    var back = find(/^(zpět|back|předchozí|go back)$/i), compose = find(/nov(á|ou) zpráv|new message|napsat zprávu|compose/i);
    var ok = false;
    if (back) {
      var b = clickable(back);
      if (!b.hasAttribute('data-dms-refresh')) { b.style.setProperty('--dms-s', Math.round(back.getBoundingClientRect().width || 24) + 'px'); b.setAttribute('data-dms-refresh', ''); b.setAttribute('aria-label', 'Načíst znovu'); }
      ok = true;
    }
    var anchor = back ? clickable(back) : compose ? clickable(compose) : null;
    if (anchor) {
      var g = document.querySelector('[data-dms-gear]:not(#dms-float)');
      var place = back ? anchor.nextElementSibling : anchor.previousElementSibling;
      if (!g || place !== g) {
        if (g) g.remove();
        g = document.createElement('div');
        g.setAttribute('data-dms-gear', ''); g.setAttribute('role', 'button'); g.setAttribute('aria-label', 'Nastavení DMS');
        var r = anchor.getBoundingClientRect(), w = Math.round((back || compose).getBoundingClientRect().width || 24);
        g.style.cssText = 'width:' + Math.max(r.width, 40) + 'px;height:' + Math.max(r.height, 40) + 'px;--dms-s:' + w + 'px';
        anchor.parentNode.insertBefore(g, back ? anchor.nextSibling : anchor);
      }
      g.classList.toggle('dms-upd', upd);
      ok = true;
    }
    if (ok && flt) flt.remove();
    // Instagram changed its header: a floating gear, so settings stay reachable.
    if (!ok && !flt && Date.now() - inboxSince > 2500) {
      flt = document.createElement('div'); flt.id = 'dms-float'; flt.setAttribute('data-dms-gear', ''); flt.setAttribute('role', 'button');
      document.body.appendChild(flt);
    }
    if (flt) flt.classList.toggle('dms-upd', upd);
  }
  window.__dmsUpd = function (v) { upd = !!v; header(); };
  window.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    if (t.closest('[data-dms-refresh]')) { e.preventDefault(); e.stopImmediatePropagation(); app.reload(); return; }
    if (t.closest('[data-dms-gear]')) { e.preventDefault(); e.stopImmediatePropagation(); app.settings(); return; }
    var a = t.closest('a[href]');
    if (!a || !inDirect()) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (!/^(www\.)?instagram\.com$/.test(u.hostname) || ok.test(u.pathname) || media.test(u.pathname)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var prof = /^\/([A-Za-z0-9._]{1,30})\/?$/.exec(u.pathname);
    if (prof && reserved.indexOf(prof[1].toLowerCase()) < 0) location.assign('/stories/' + prof[1] + '/'); // a profile picture opens only their story
  }, true);
  var media = /^\/((p|reel|reels|tv)\/[A-Za-z0-9_-]{5,}|[A-Za-z0-9._]+\/(p|reel|tv)\/[A-Za-z0-9_-]{5,}|stories\/[A-Za-z0-9._]+)(\/|$)/;
  var reserved = ['direct', 'accounts', 'explore', 'reels', 'reel', 'p', 'tv', 'stories', 'challenge', 'about', 'developer', 'legal', 'privacy', 'terms', 'web', 'emails', 'session', 'oauth', 'create'];
  var ok = /^\/(direct|accounts|challenge|auth_platform|two_factor|consent|privacy|terms|legal|call|oauth|fxcal|security)(\/|$)/;

  // ---- pull down to refresh (chat list only; in a chat, pulling loads older messages)
  var y0 = null, x0 = 0, pulling = false, dist = 0, ind = null;
  function atTop(t) {
    for (var el = t; el && el.nodeType === 1; el = el.parentElement) if (el.scrollTop > 0) return false;
    return (document.scrollingElement || document.documentElement).scrollTop <= 0;
  }
  function indicator() {
    if (!ind || !ind.isConnected) { ind = document.getElementById('dms-pull') || document.createElement('div'); ind.id = 'dms-pull'; document.body.appendChild(ind); }
    return ind;
  }
  function show(d, spin) {
    var i = indicator();
    i.style.transform = 'translateY(' + (d + 44) + 'px) rotate(' + (d * 3) + 'deg)';
    i.style.opacity = Math.min(1, d / 60);
    i.classList.toggle('spin', !!spin);
  }
  window.addEventListener('touchstart', function (e) {
    y0 = null; pulling = false; dist = 0;
    if (!inInbox() || e.touches.length !== 1 || !atTop(e.target)) return;
    y0 = e.touches[0].clientY; x0 = e.touches[0].clientX;
  }, { capture: true, passive: true });
  window.addEventListener('touchmove', function (e) {
    if (y0 === null) return;
    var dy = e.touches[0].clientY - y0, dx = e.touches[0].clientX - x0;
    if (!pulling) {
      if (dy > 12 && dy > Math.abs(dx) * 1.5) pulling = true;
      else { if (dy < -6 || Math.abs(dx) > 12) y0 = null; return; }
    }
    dist = Math.min(dy * 0.5, 110);
    show(dist, false);
    if (e.cancelable) e.preventDefault();
  }, { capture: true, passive: false });
  function end() {
    if (pulling && dist >= 65) { show(60, true); app.reload(); }
    else if (pulling) show(0, false);
    y0 = null; pulling = false; dist = 0;
  }
  window.addEventListener('touchend', end, true);
  window.addEventListener('touchcancel', function () { y0 = null; if (pulling) show(0, false); pulling = false; }, true);

  // ---- bar colours follow the page
  var lastBg = '';
  function bg() {
    var c = '';
    for (var el = document.body; el && !c; el = el === document.body ? document.documentElement : null) {
      var v = getComputedStyle(el).backgroundColor;
      if (v && !/rgba\(.*,\s*0\)|transparent/.test(v)) c = v;
    }
    if (c && c !== lastBg) { lastBg = c; app.color(c); }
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
  function mediaCode(path) { var m = /\/(?:p|reel|reels|tv)\/([A-Za-z0-9_-]{5,})/.exec(path || ''); return m ? m[1] : null; }
  function single() {
    var code = mediaCode(location.pathname), reel = /\/(reel|reels)\/[A-Za-z0-9_-]{5,}/.test(location.pathname);
    document.documentElement.classList.toggle('dms-reel', reel);
    if (!code) return;
    var links = document.querySelectorAll('a[href*="/p/"],a[href*="/reel/"],a[href*="/reels/"],a[href*="/tv/"]');
    for (var i = 0; i < links.length; i++) {
      var c = mediaCode(links[i].getAttribute('href'));
      if (c && c !== code && !links[i].hasAttribute('data-dmka-hide')) links[i].setAttribute('data-dmka-hide', '');
    }
  }
  function scan() { queued = false; try { style(); nav(); header(); single(); if (document.body) bg(); } catch (e) {} }
  function queue() { if (!queued) { queued = true; setTimeout(scan, 100); } }
  scan();
  setInterval(scan, 1500);
  new MutationObserver(queue).observe(document, { childList: true, subtree: true });
})();
