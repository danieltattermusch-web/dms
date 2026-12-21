/* Hides the ways out of messages. Blocking itself is done natively; this keeps the page clean. */
(function () {
  if (window.top !== window || window.__dmka) return;
  if (!/(^|\.)instagram\.com$/.test(location.hostname)) return;
  window.__dmka = true;
  var css = 'a[href="/"],a[href^="/explore/"],a[href^="/reels/"],a[href^="/create/"],a[href^="intent:"],' +
    'a[href^="instagram:"],a[href*="play.google.com"],a[href*="apps.apple.com"],[data-dmka-hide]{display:none!important}' +
    'html,body{overscroll-behavior-y:none}';
  function inDirect() { return location.pathname.indexOf('/direct') === 0; }
  function style() {
    if (!document.documentElement) return;
    var s = document.getElementById('dmka-css');
    if (!s) { s = document.createElement('style'); s.id = 'dmka-css'; s.textContent = css; }
    if (!s.isConnected) (document.head || document.documentElement).appendChild(s);
  }
  // The tab bar / side menu: smallest box holding both feed tabs, never one that holds the chat itself.
  function nav() {
    if (!inDirect()) return;
    var a = document.querySelector('a[href="/explore/"]') || document.querySelector('a[href="/reels/"]');
    if (!a) return;
    var best = null;
    for (var el = a.parentElement; el && el !== document.body; el = el.parentElement) {
      if (el.querySelector('[role="textbox"],textarea,input,main,[role="main"],a[href^="/direct/t/"]')) break;
      if (el.querySelectorAll('a[href="/explore/"],a[href="/reels/"],a[href="/"],a[href="/direct/inbox/"]').length > 1) best = el;
    }
    if (best && !best.hasAttribute('data-dmka-hide')) best.setAttribute('data-dmka-hide', '');
  }
  var queued = false;
  function scan() { queued = false; try { style(); nav(); } catch (e) {} }
  function queue() { if (!queued) { queued = true; setTimeout(scan, 100); } }

  var ok = /^\/(direct|accounts|challenge|auth_platform|two_factor|consent|privacy|terms|legal|call|oauth|fxcal|security)(\/|$)/;
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a || !inDirect()) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (/^(www\.)?instagram\.com$/.test(u.hostname) && !ok.test(u.pathname)) {
      e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);

  // Opens a chat from the list by its exact name (used after tapping a notification).
  window.__dmkaOpen = function (name) {
    var until = Date.now() + 6000;
    (function find() {
      if (!/^\/direct\/(inbox\/?)?$/.test(location.pathname)) return;
      var hits = [], all = document.querySelectorAll('span,div');
      for (var i = 0; i < all.length; i++) {
        if (all[i].childElementCount || all[i].textContent.trim() !== name) continue;
        var row = all[i].closest('a[href^="/direct/t/"],[role="button"],[role="link"],[role="listitem"]');
        // A chat row has more in it than the name (a preview or time); a note or header does not.
        if (row && hits.indexOf(row) < 0 && row.textContent.trim().length > name.length) hits.push(row);
      }
      if (hits.length === 1) { hits[0].click(); return; }
      if (hits.length === 0 && Date.now() < until) setTimeout(find, 200); // two same names: leave it to the person
    })();
  };
  scan();
  new MutationObserver(queue).observe(document, { childList: true, subtree: true });
})();
