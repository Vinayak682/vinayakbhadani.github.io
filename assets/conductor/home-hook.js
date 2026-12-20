/* Home hero hook loader. Injected by the inline gate in <head> only when the
   Conductor should show (first home visit this session, not ?static=1).
   The hook is a fixed full-viewport overlay above the real hero, so the hero is
   laid out underneath from the first paint: no layout shift when it leaves.
   Plays once per session; scroll / wheel / key / tap / Skip end it; reduced
   motion gets the static final frame. ?hook=1 forces a replay. */
(function () {
  'use strict';
  var D = document, H = D.documentElement, W = window, BASE = '/assets/conductor/';
  var KEY = 'conductor-v2-played', HOLD = 1600, REDUCED_HOLD = 5000;
  var el, api, gone = false, holdT, failT, extraBtn;
  var evs = ['wheel', 'touchstart', 'keydown', 'pointerdown'];

  function onReady(fn) { if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', fn, { once: true }); else fn(); }
  function load(src) {
    return new Promise(function (res, rej) {
      var s = D.createElement('script'); s.src = src; s.async = false;
      s.onload = res; s.onerror = function () { rej(new Error('load ' + src)); };
      D.head.appendChild(s);
    });
  }
  function onHoldInput(e) {
    if (e.type === 'keydown' && (e.key === 'Tab' || e.key === 'Shift' || e.key === 'Enter')) return;
    if (e.target && e.target.closest && e.target.closest('.cd-cta')) return; // let the CTA click through
    dismiss(false);
  }
  function holdOn() { evs.forEach(function (t) { W.addEventListener(t, onHoldInput, { passive: true, capture: true }); }); W.addEventListener('scroll', onHoldInput, { passive: true }); }
  function holdOff() { evs.forEach(function (t) { W.removeEventListener(t, onHoldInput, { capture: true }); }); W.removeEventListener('scroll', onHoldInput); }

  function dismiss(instant, keepScroll) {
    if (gone) return;
    gone = true; clearTimeout(holdT); clearTimeout(failT); holdOff();
    try { W.sessionStorage.setItem(KEY, '1'); } catch (e) {}
    // the wheel/scroll that skipped the intro also moved the page underneath; land on the top of the hero instead
    if (!keepScroll && W.scrollY > 0 && W.scrollY < W.innerHeight * 1.5) { try { W.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { W.scrollTo(0, 0); } }
    var end = function () {
      H.classList.remove('hook-on');
      if (api) { try { api.destroy(); } catch (e) {} }
      if (el) { el.setAttribute('aria-hidden', 'true'); el.classList.remove('hook-out'); }
    };
    if (!el || instant) return end();
    el.classList.add('hook-out');
    setTimeout(end, 480);
  }

  function done(e) {
    var how = e && e.how;
    if (how === 'skip' || how === 'replay') return dismiss(false);
    var cta = el.querySelector('.cd-cta');
    if (cta) cta.addEventListener('click', function () { dismiss(true, true); }); // anchor jump to #systems happens after
    holdOn();
    if (how === 'reduced') {
      extraBtn = D.createElement('button');
      extraBtn.type = 'button'; extraBtn.className = 'cd-skip'; extraBtn.textContent = 'Continue';
      extraBtn.addEventListener('click', function () { dismiss(true); });
      el.appendChild(extraBtn);
      holdT = setTimeout(function () { dismiss(true); }, REDUCED_HOLD);
    } else {
      holdT = setTimeout(function () { dismiss(false); }, HOLD);
    }
  }

  onReady(function () {
    el = D.getElementById('hero-hook');
    if (!el) { H.classList.remove('hook-on'); return; }
    failT = setTimeout(function () { dismiss(true); }, 7000); // never trap the hero behind a stuck intro
    var force = /[?&]hook=1/.test(location.search);
    holdOn(); // input while the hook is still loading also lets the visitor straight through
    load(BASE + 'gsap.min.js').then(function () { return load(BASE + 'conductor.js'); }).then(function () {
      if (gone) return;
      holdOff();
      api = W.mountConductor(el, {
        assetBase: BASE + 'assets/',
        ctaText: 'See it run live',
        ctaHref: '#systems',
        force: force,
        onDone: done
      });
      // after mount (it reads the flag synchronously); also covers reduced motion, where mountConductor never sets it
      try { W.sessionStorage.setItem(KEY, '1'); } catch (e) {}
      api.ready.then(function () { clearTimeout(failT); }, function () { dismiss(true); });
    }).catch(function () { dismiss(true); });
  });
})();
