/* careers-motion.js: motion layer for the Career Lab page (see careers-motion.css).
   Pure progressive enhancement: no layout or copy changes, no dependencies, off for reduced motion. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  var doc = document.documentElement;
  doc.classList.add('m-on');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fine = window.matchMedia('(pointer:fine)').matches;
  var MARK = '../assets/brand/supplymind-mark.svg';

  function onView(el, fn, opt) {
    if (!el) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { fn(e.target); if (!(opt && opt.repeat)) io.unobserve(e.target); } });
    }, { threshold: (opt && opt.t) || 0.2, rootMargin: (opt && opt.m) || '0px' });
    io.observe(el);
    return io;
  }

  /* 1. intro: brand orb burst, iris open (once per session) */
  var introDone;
  var introP = new Promise(function (res) { introDone = res; });
  (function intro() {
    var seen = false;
    try { seen = sessionStorage.getItem('cl-intro') === '1'; } catch (e) {}
    if (seen || /[?&]nointro\b/.test(location.search) || location.hash) { introDone(); return; }
    try { sessionStorage.setItem('cl-intro', '1'); } catch (e) {}
    var el = document.createElement('div');
    el.className = 'm-intro'; el.setAttribute('aria-hidden', 'true');
    var sparks = '';
    for (var i = 0; i < 14; i++) {
      var a = (i / 14) * Math.PI * 2, r = 140 + Math.random() * 160;
      sparks += '<i class="m-intro-spark" style="--dx:' + Math.cos(a) * r + 'px;--dy:' + Math.sin(a) * r + 'px;animation-delay:' + (0.35 + Math.random() * 0.4) + 's"></i>';
    }
    el.innerHTML = '<div class="m-intro-rays"></div>' + sparks + '<div class="m-intro-orb"><img src="' + MARK + '" alt=""></div><div class="m-intro-word">Career Lab</div>';
    document.body.appendChild(el);
    var out = function () { if (el.classList.contains('is-out')) return; el.classList.add('is-out'); introDone(); setTimeout(function () { el.remove(); }, 1300); };
    el.addEventListener('click', out);
    setTimeout(out, 1750);
  })();

  /* 0. scroll progress bar */
  var bar = document.createElement('div'); bar.className = 'm-progress'; document.body.appendChild(bar);
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var h = doc.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')';
      parallax(); navSpy(); ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true });

  /* 3. kinetic headlines: wrap words in masks */
  function splitWords(el, baseDelay) {
    if (!el || el.dataset.mSplit) return;
    el.dataset.mSplit = '1';
    var i = 0;
    function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span'); w.className = 'm-w';
            var s = document.createElement('span'); s.textContent = part; s.style.setProperty('--i', i++);
            w.appendChild(s); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    }
    walk(el);
    el.classList.add('m-words');
    if (baseDelay) el.style.setProperty('--d', baseDelay + 'ms');
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  }
  var h1 = $('.hero h1');
  splitWords(h1, 0);
  var em = h1 && $('em', h1);
  if (em) {
    var orb = document.createElement('span'); orb.className = 'm-sweep'; orb.setAttribute('aria-hidden', 'true');
    em.appendChild(orb);
    em.style.setProperty('--w', em.offsetWidth + 'px');
  }
  $$('main h2').forEach(function (h) { splitWords(h, 120); onView(h, function (t) { t.classList.add('is-in'); }, { t: 0.4 }); });
  introP.then(function () { setTimeout(function () { h1 && h1.classList.add('is-in'); }, 150); });

  /* 4. floating glass icons + orbit */
  var ICONS = {
    doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    head: '<path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.6"/>',
    cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>'
  };
  var hero = $('.hero');
  var field;
  if (hero) {
    field = document.createElement('div'); field.className = 'm-field'; field.setAttribute('aria-hidden', 'true');
    var spots = [
      { k: 'doc', x: '3%', y: '9%', s: 74, z: 0.9 }, { k: 'chart', x: '41%', y: '5%', s: 58, z: 0.5, b: 2, d: 1 },
      { k: 'head', x: '92%', y: '13%', s: 66, z: 0.7, d: 1 }, { k: 'globe', x: '46%', y: '70%', s: 54, z: 0.4, b: 3, d: 1 },
      { k: 'book', x: '1%', y: '64%', s: 60, z: 0.6, b: 1 }, { k: 'ball', x: '37%', y: '36%', s: 26, z: 0.8 },
      { k: 'check', x: '88%', y: '74%', s: 70, z: 0.85, d: 1 }, { k: 'ball', x: '95%', y: '48%', s: 18, z: 0.3, b: 2 },
      { k: 'cube', x: '28%', y: '86%', s: 48, z: 0.45, b: 2, d: 1 }
    ];
    field.innerHTML = spots.map(function (p, i) {
      var ball = p.k === 'ball';
      return '<span class="m-glass' + (ball ? ' is-ball' : '') + (p.d ? ' m-desk' : '') + '" data-k="' + p.k + '" data-z="' + p.z + '" style="--i:' + i + ';--x:' + p.x + ';--y:' + p.y + ';--s:' + p.s + 'px;--b:' + (p.b || 0) +
        'px;--o:' + (0.35 + p.z * 0.6).toFixed(2) + ';--t:' + (7 + i % 4 * 1.7) + 's;--ad:-' + i * 1.3 + 's;--dx:' + (i % 2 ? 16 : -14) + 'px;--dy:' + (i % 3 ? -20 : 18) + 'px">' +
        (ball ? '' : '<svg viewBox="0 0 24 24">' + ICONS[p.k] + '</svg>') + '</span>';
    }).join('');
    hero.insertBefore(field, hero.firstChild);
    introP.then(function () { setTimeout(function () { field.classList.add('is-in'); }, 250); });
    var art = $('.hero-artifact');
    if (art) {
      var orbit = document.createElement('div'); orbit.className = 'm-orbit'; orbit.setAttribute('aria-hidden', 'true');
      orbit.innerHTML = '<i style="--in:6%;--t:38s"></i><i style="--in:18%;--t:26s;animation-direction:reverse"></i><i style="--in:30%;--t:52s"></i>';
      art.appendChild(orbit);
    }
  }
  var mx = 0, my = 0;
  if (fine) addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; onScroll(); }, { passive: true });
  function parallax() {
    if (!field) return;
    var sy = Math.min(scrollY, 1200);
    $$('.m-glass', field).forEach(function (g) {
      var z = +g.dataset.z;
      g.style.setProperty('--px', (mx * -40 * z).toFixed(1) + 'px');
      g.style.setProperty('--py', (my * -30 * z - sy * 0.25 * z).toFixed(1) + 'px');
    });
  }

  /* 5. cursor demo + 3D tilt on the prep workspace */
  var artifact = $('.hero-artifact');
  if (artifact) {
    var items = $$('.plan-list li', artifact);
    var cur = document.createElement('div'); cur.className = 'm-cursor'; cur.setAttribute('aria-hidden', 'true');
    cur.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 2l15 10-6.5 1.2L16 21l-3 1.4-3.6-7.6L4 19z" fill="#07100e" stroke="#f2efe5" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    artifact.appendChild(cur);
    var step = 0, timer = null, inView = false;
    function demo() {
      if (!inView || !items.length) return;
      var li = items[step % items.length], ar = artifact.getBoundingClientRect(), r = li.getBoundingClientRect();
      cur.style.opacity = 1;
      cur.style.transform = 'translate(' + (r.left - ar.left + r.width * 0.62) + 'px,' + (r.top - ar.top + r.height * 0.45) + 'px)';
      setTimeout(function () {
        cur.classList.remove('is-click'); void cur.offsetWidth; cur.classList.add('is-click');
        items.forEach(function (x) { x.classList.toggle('m-hot', x === li); });
      }, 900);
      step++;
      timer = setTimeout(demo, 2100);
    }
    onView(artifact, function () {}, {});
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        inView = e.isIntersecting;
        clearTimeout(timer);
        if (inView) introP.then(function () { timer = setTimeout(demo, 1400); });
        else { cur.style.opacity = 0; }
      });
    }, { threshold: 0.4 }).observe(artifact);
    if (fine) {
      artifact.classList.add('m-tilt');
      artifact.addEventListener('pointermove', function (e) {
        var r = artifact.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        artifact.style.transform = 'perspective(1200px) rotateY(' + (x * 8).toFixed(2) + 'deg) rotateX(' + (-y * 6).toFixed(2) + 'deg)';
      });
      artifact.addEventListener('pointerleave', function () { artifact.style.transform = ''; });
    }
  }

  /* 6. stats count-up + charts */
  var rail = $('.proof-rail-in');
  if (rail) onView(rail, function (el) {
    el.classList.add('is-in');
    $$('strong', el).forEach(function (s, i) {
      var txt = s.textContent, m = txt.match(/^([^\d]*)(\d+)(.*)$/);
      if (!m) return;
      var to = +m[2], t0 = null, dur = 1300;
      var tick = function (ts) {
        if (!t0) t0 = ts + i * 80;
        var p = Math.max(0, Math.min(1, (ts - t0) / dur)), e = 1 - Math.pow(1 - p, 3);
        s.textContent = m[1] + Math.round(to * e) + m[3];
        if (p < 1) requestAnimationFrame(tick); else s.textContent = txt;
      };
      requestAnimationFrame(tick);
    });
  }, { t: 0.4 });
  $$('.forecast-line polyline').forEach(function (p) { try { p.style.setProperty('--len', Math.ceil(p.getTotalLength())); } catch (e) {} });
  $$('.cell-grid i').forEach(function (c, i) { c.style.setProperty('--i', i); });
  $$('.loop-map span').forEach(function (c, i) { c.style.setProperty('--i', i); });

  /* 7. path tabs: gliding pill, drawn path, panel morph */
  var tabs = $('.path-tabs'), panel = $('#path-panel');
  if (tabs && panel) {
    var pill = document.createElement('span'); pill.className = 'm-pill'; tabs.appendChild(pill);
    var place = function (b) { pill.style.left = b.offsetLeft + 'px'; pill.style.top = b.offsetTop + 'px'; pill.style.width = b.offsetWidth + 'px'; pill.style.height = b.offsetHeight + 'px'; };
    var sel = function () { return $('[aria-selected="true"]', tabs) || $('button', tabs); };
    requestAnimationFrame(function () { place(sel()); });
    addEventListener('resize', function () { place(sel()); });
    var svgNS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('class', 'm-path-svg'); svg.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS(svgNS, 'path'), dot = document.createElementNS(svgNS, 'circle');
    dot.setAttribute('r', '4'); svg.appendChild(path); svg.appendChild(dot); panel.appendChild(svg);
    var draw = function () {
      var w = panel.offsetWidth, h = panel.offsetHeight;
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      var d = 'M0 ' + (h - 1) + ' L0 18 Q0 1 18 1 L' + (w * 0.42) + ' 1';
      path.setAttribute('d', d);
      var len = Math.ceil(path.getTotalLength());
      svg.style.setProperty('--len', len); dot.style.setProperty('--p', 'path("' + d + '")');
      svg.classList.remove('is-draw'); void svg.offsetWidth; svg.classList.add('is-draw');
    };
    onView(panel, draw, { t: 0.5 });
    $$('[data-path]', tabs).forEach(function (b) {
      b.addEventListener('click', function () {
        place(b);
        panel.classList.remove('m-swap'); void panel.offsetWidth; panel.classList.add('m-swap');
        draw();
      });
    });
  }
  var sheet = $('[data-resume-sheet]');
  $$('[data-resume-view]').forEach(function (b) {
    b.addEventListener('click', function () { if (!sheet) return; sheet.classList.remove('m-swap'); void sheet.offsetWidth; sheet.classList.add('m-swap'); });
  });

  /* 8. 3D card fan indices */
  $$('.work-reel .work-card').forEach(function (c, i, all) { c.style.setProperty('--i', i); c.style.setProperty('--k', (i - (all.length - 1) / 2).toFixed(2)); });
  $$('.offer-list .offer').forEach(function (c, i) { c.style.setProperty('--i', i); });

  /* 9. light beam + beacon on the fit check */
  var fit = $('.fit-check'), fitCopy = $('.fit-copy');
  if (fit && fitCopy) {
    var beam = document.createElement('div'); beam.className = 'm-beam'; beam.setAttribute('aria-hidden', 'true');
    fit.insertBefore(beam, fit.firstChild);
    var beacon = document.createElement('span'); beacon.className = 'm-beacon'; beacon.setAttribute('aria-hidden', 'true');
    beacon.innerHTML = '<img src="' + MARK + '" alt="">';
    fitCopy.insertBefore(beacon, fitCopy.firstChild);
    onView(fit, function () { beam.classList.add('is-in'); }, { t: 0.25 });
  }

  /* 10. primary buttons: blur-to-focus pop + magnetic */
  $$('main .btn-primary').forEach(function (b) {
    b.classList.add('m-pop');
    onView(b, function (t) { setTimeout(function () { t.classList.add('is-in'); }, t.closest('.hero') ? 900 : 200); }, { t: 0.6 });
    if (!fine) return;
    b.classList.add('m-mag');
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px)';
    });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });

  /* 11. form submit: fill -> Done + particles, then the existing mailto handler runs */
  var form = $('#fit-form');
  if (form) {
    var btn = $('button[type="submit"]', form), label = btn && btn.innerHTML;
    if (btn) { btn.classList.add('m-submit'); var f = document.createElement('span'); f.className = 'm-fill'; btn.insertBefore(f, btn.firstChild); }
    var go = false;
    form.addEventListener('submit', function (e) {
      if (go) { go = false; return; }
      if (!form.checkValidity()) return;
      e.preventDefault(); e.stopImmediatePropagation();
      btn.classList.add('is-run');
      var txtNode = null;
      Array.prototype.forEach.call(btn.childNodes, function (c) { if (c.nodeType === 3 && c.textContent.trim()) txtNode = c; });
      var n = 0, cnt = setInterval(function () { n = Math.min(100, n + 7); if (txtNode) txtNode.textContent = 'Preparing ' + n + '% '; if (n >= 100) clearInterval(cnt); }, 70);
      setTimeout(function () {
        var done = document.createElement('div'); done.className = 'm-done';
        done.innerHTML = '<div class="m-done-card"><div class="m-done-ring"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><div class="m-done-word">Done</div></div>';
        document.body.appendChild(done); requestAnimationFrame(function () { done.classList.add('is-on'); });
        burst(innerWidth / 2, innerHeight / 2);
        setTimeout(function () {
          done.classList.remove('is-on'); setTimeout(function () { done.remove(); }, 400);
          btn.classList.remove('is-run'); btn.innerHTML = label; var f2 = document.createElement('span'); f2.className = 'm-fill'; btn.insertBefore(f2, btn.firstChild);
          go = true; if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true }));
        }, 1300);
      }, 1100);
    }, true);
  }
  function burst(x, y) {
    for (var i = 0; i < 46; i++) {
      var b = document.createElement('i'); b.className = 'm-bit';
      var a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 280, rot = Math.random() * 360;
      b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.background = i % 3 ? 'var(--mint)' : 'var(--paper)';
      document.body.appendChild(b);
      b.animate([{ transform: 'translate(-50%,-50%) rotate(' + rot + 'deg)', opacity: 1 },
        { transform: 'translate(' + (Math.cos(a) * d) + 'px,' + (Math.sin(a) * d + 60) + 'px) rotate(' + (rot + 240) + 'deg)', opacity: 0 }],
        { duration: 900 + Math.random() * 600, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }).onfinish = (function (el) { return function () { el.remove(); }; })(b);
    }
  }

  /* 12. nav: gliding pill tracks the section in view */
  var nav = $('.hdr-nav');
  var links = nav ? $$('a[href^="#"]', nav).filter(function (a) { return !a.classList.contains('nav-cta'); }) : [];
  var npill;
  if (nav && links.length) { npill = document.createElement('span'); npill.className = 'm-navpill'; nav.appendChild(npill); }
  function navSpy() {
    if (!npill) return;
    var act = null;
    links.forEach(function (a) { var s = $(a.getAttribute('href')); if (s && s.getBoundingClientRect().top < innerHeight * 0.4 && s.getBoundingClientRect().bottom > 80) act = a; });
    links.forEach(function (a) { a.classList.toggle('m-active', a === act); });
    if (act && act.offsetParent) { npill.style.opacity = 1; npill.style.left = act.offsetLeft + 12 + 'px'; npill.style.width = act.offsetWidth - 24 + 'px'; }
    else npill.style.opacity = 0;
  }

  /* 13. footer: mark -> wordmark */
  var fstrong = $('.footer-in strong');
  if (fstrong) {
    var wrap = document.createElement('div'); wrap.className = 'm-sign';
    var img = document.createElement('img'); img.src = MARK; img.alt = '';
    fstrong.parentNode.insertBefore(wrap, fstrong); wrap.appendChild(img); wrap.appendChild(fstrong);
    onView(wrap, function (t) { t.classList.add('is-in'); }, { t: 0.6 });
  }

  onScroll();
})();
