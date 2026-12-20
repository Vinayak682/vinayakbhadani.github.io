/* Relaunch motion layer (Dec 2026). Vanilla JS, no framework.
   Every effect checks reduced motion and ?static=1 first, and each block
   fails on its own so one missing element never stops the rest. */
(() => {
  const D = document, H = D.documentElement;
  const STATIC = /static=1/.test(location.search);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const MOTION = !STATIC && !RM;
  const $ = (s, r = D) => [...r.querySelectorAll(s)];
  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('[relaunch] ' + name, e.message); } };
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---- splash: first visit in a session, desktop only, skippable
  safe('splash', () => {
    const el = D.getElementById('rlSplash'); if (!el) return;
    let seen = false; try { seen = sessionStorage.getItem('vb-splash') === '1'; sessionStorage.setItem('vb-splash', '1'); } catch (e) { }
    if (!MOTION || seen || innerWidth < 760) { el.remove(); return; }
    el.hidden = false;
    const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 550); removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', onKey);
    el.querySelector('button').addEventListener('click', close);
    setTimeout(close, 1200);
  });

  // ---- scroll progress bar
  safe('progress', () => {
    const bar = D.querySelector('.rl-progress'); if (!bar || STATIC) return;
    let tick = false;
    const set = () => { const max = H.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')'; tick = false; };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(set); } }, { passive: true }); set();
  });

  // ---- cursor dot + ring (fine pointers only)
  safe('cursor', () => {
    const c = D.querySelector('.rl-cursor'); if (!c || !FINE || !MOTION) return;
    H.classList.add('rl-fine');
    const d = c.querySelector('.d'), r = c.querySelector('.r');
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; d.style.transform = `translate(${x}px,${y}px)`; }, { passive: true });
    D.addEventListener('pointerover', e => { c.classList.toggle('hot', !!e.target.closest('a,button,input,[role=tab]')); });
    (function loop() { rx = lerp(rx, x, .18); ry = lerp(ry, y, .18); r.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); })();
  });

  // ---- Lenis smooth scroll (desktop, fine pointer, motion allowed)
  safe('lenis', () => {
    if (!MOTION || !FINE || innerWidth < 1024) return;
    const s = D.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js'; s.async = true;
    s.onload = () => {
      if (!window.Lenis) return;
      H.style.scrollBehavior = 'auto';
      const l = new window.Lenis({ duration: 1.05, smoothWheel: true });
      (function raf(t) { l.raf(t); requestAnimationFrame(raf); })(performance.now());
      $('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        const id = a.getAttribute('href'); if (id.length < 2 || a.hasAttribute('data-film-open')) return;
        const t = D.querySelector(id); if (!t) return; e.preventDefault(); l.scrollTo(t, { offset: -64 });
      }));
    };
    D.head.appendChild(s);
  });

  // ---- typed role line
  safe('typed', () => {
    const el = D.querySelector('.typed .tw'); if (!el) return;
    const roles = JSON.parse(el.dataset.roles || '[]'); if (!roles.length) return;
    if (!MOTION) { el.textContent = roles[0]; return; }
    // The first role is already in the HTML, so start by holding it, then delete: no half-typed fragment on first paint.
    let i = 0, n = roles[0].length, del = true;
    el.textContent = roles[0];
    setTimeout(function step() {
      const w = roles[i];
      n += del ? -1 : 1; el.textContent = w.slice(0, n);
      let wait = del ? 28 : 52;
      if (!del && n === w.length) { del = true; wait = 1900; }
      else if (del && n === 0) { del = false; i = (i + 1) % roles.length; wait = 320; }
      setTimeout(step, wait);
    }, 4000);
  });

  // ---- portrait card: tilt + specular sheen
  safe('tilt', () => {
    const card = D.querySelector('.pcard'); if (!card || !MOTION || !FINE) return;
    const inner = card.querySelector('.pcard-in'), sheen = card.querySelector('.pcard-sheen');
    card.addEventListener('pointermove', e => {
      const b = card.getBoundingClientRect(), px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
      inner.style.transform = `rotateY(${(px - .5) * 10}deg) rotateX(${(.5 - py) * 8}deg)`;
      sheen.style.setProperty('--sx', px * 100 + '%'); sheen.style.setProperty('--sy', py * 100 + '%');
    });
    card.addEventListener('pointerleave', () => { inner.style.transform = ''; });
  });

  // ---- magnetic CTAs (2 to 8px)
  safe('magnetic', () => {
    if (!MOTION || !FINE) return;
    $('.hero .btn, .cta .btn, .labdoor .btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const dx = Math.max(-8, Math.min(8, (e.clientX - r.left - r.width / 2) * .18));
        const dy = Math.max(-6, Math.min(6, (e.clientY - r.top - r.height / 2) * .25));
        b.style.transform = `translate(${dx}px,${dy}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  });

  // ---- reveal new elements (the page's own observer runs before this file)
  safe('reveal', () => {
    const els = $('.cred, .mstep');
    if (STATIC || RM) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .2 });
    els.forEach(e => io.observe(e));
  });

  // ---- audit method: line fills with scroll, steps light up
  safe('method', () => {
    const m = D.querySelector('.method'); if (!m) return;
    const steps = $('.mstep', m);
    if (STATIC || RM) { m.style.setProperty('--mfill', '100%'); steps.forEach(s => s.classList.add('on')); return; }
    let tick = false;
    const set = () => {
      const r = m.getBoundingClientRect(), mid = innerHeight * .62;
      const p = Math.max(0, Math.min(1, (mid - r.top) / r.height));
      m.style.setProperty('--mfill', (p * 100).toFixed(1) + '%');
      steps.forEach(s => { const sr = s.getBoundingClientRect(); s.classList.toggle('on', sr.top + 20 < mid); });
      tick = false;
    };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(set); } }, { passive: true }); set();
  });

  // ---- route band: ship sails the lane while in view, video plays only then
  safe('route', () => {
    const sec = D.getElementById('route'); if (!sec) return;
    const path = sec.querySelector('.live'), base = sec.querySelector('.base'), ship = sec.querySelector('.ship-g'), vid = sec.querySelector('video');
    const len = base.getTotalLength();
    path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
    const place = p => { const pt = base.getPointAtLength(p * len), pt2 = base.getPointAtLength(Math.min(len, p * len + 1)); const a = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180 / Math.PI; ship.setAttribute('transform', `translate(${pt.x},${pt.y}) rotate(${a})`); path.style.strokeDashoffset = len * (1 - p); };
    if (STATIC || RM) { place(1); return; }
    place(0);
    let run = false, t0 = 0;
    const loop = now => { if (!run) return; const p = ((now - t0) / 7000) % 1; place(p < .92 ? p / .92 : 1); requestAnimationFrame(loop); };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !run) {
        run = true; t0 = performance.now(); requestAnimationFrame(loop);
        if (vid && innerWidth >= 760) { if (!vid.src && vid.dataset.src) vid.src = vid.dataset.src; vid.play().catch(() => { }); }
      } else if (!e.isIntersecting && run) { run = false; vid && vid.pause(); }
    }, { threshold: .25 }).observe(sec);
  });

  // ---- project index filter chips
  safe('filter', () => {
    const idx = D.querySelector('#projects .idx'), chips = $('.idx-chips button'); if (!idx || !chips.length) return;
    const cols = [...idx.children];
    chips.forEach(b => b.addEventListener('click', () => {
      const f = b.dataset.f;
      chips.forEach(c => c.setAttribute('aria-pressed', c === b));
      idx.dataset.f = f;
      cols.forEach((c, i) => c.classList.toggle('show', f === 'all' || String(i) === f));
    }));
  });

  // ---- cursor-follow glow on cards
  safe('glow', () => {
    if (!FINE || !MOTION) return;
    $('.card').forEach(c => {
      c.classList.add('glow');
      c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px'); });
    });
  });
})();
