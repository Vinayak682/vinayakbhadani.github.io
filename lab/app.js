// Interaction layer. One dominant interaction per viewport; everything has a keyboard path and a reduced-motion fallback.
(function () {
  const SKIP = {};
  const $ = (s, r = document) => [...r.querySelectorAll(s)];
  const qs = new URLSearchParams(location.search);
  const STATIC = qs.has('static');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  document.documentElement.classList.add('js');
  if (STATIC) { document.body.classList.add('static'); const o = qs.get('off'); if (o) document.querySelector('main').style.marginTop = (-o) + 'px'; }
  const G = window.gsap, ST = window.ScrollTrigger; const motion = G && ST && !STATIC && !RM;
  if (G && ST) G.registerPlugin(ST);

  // ---- E1 hero entrance
  try { if (!document.querySelector('#hero')) throw SKIP;
  const TYPE_TEXT = "Hi, I'm Vinayak";
  const typeHook = document.getElementById('typeHook'), typeTxt = document.getElementById('typeTxt'), typeHand = document.getElementById('typeHand');
  const runTypewriter = (onDone) => {
    if (!typeTxt) { onDone(); return; }
    if (RM) { typeTxt.textContent = TYPE_TEXT; typeHook.classList.add('done'); onDone(); return; }
    let i = 0;
    const tick = () => {
      i++;
      typeTxt.textContent = TYPE_TEXT.slice(0, i);
      if (i === TYPE_TEXT.length) {
        typeHand.classList.add('show');
        setTimeout(() => { typeHook.classList.add('done'); onDone(); }, 650);
        return;
      }
      setTimeout(tick, 42 + Math.random() * 55);
    };
    setTimeout(tick, 250);
  };
  if (motion) {
    G.set('.display .l>span', { yPercent: 105 });
    G.set('.lede,.actions,.legend', { opacity: 0, y: 16 });
    (window.__introDone || Promise.resolve()).then(() => runTypewriter(() => {
      G.timeline()
        .from('.hero .label', { opacity: 0, y: 10, duration: .6, ease: 'power3.out' })
        .to('.display .l>span', { yPercent: 0, duration: 1.05, ease: 'expo.out', stagger: .1 }, '-=.3')
        .to('.lede,.actions,.legend', { opacity: 1, y: 0, duration: .8, ease: 'power3.out', stagger: .08 }, '-=.6')
        .from('.hero-foot', { opacity: 0, duration: .8 }, '-=.4');
    }));
  } else {
    runTypewriter(() => {});
  }

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: E1 hero entrance', err.message); }
  // ---- header: solid after hero, hide on scroll down
  try {
  const top = document.getElementById('top'); let lastY = 0;
  addEventListener('scroll', () => { const y = scrollY; top.classList.toggle('solid', y > 40); top.classList.toggle('hide', y > lastY && y > 600); lastY = y;
    let cur = ''; ['about', 'system', 'simulator', 'work', 'career', 'contact'].forEach(id => { const s = document.getElementById(id); if (s && s.getBoundingClientRect().top < innerHeight * .45) cur = id; });
    $('.menu a[href^="#"]').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur)); }, { passive: true });
  const burger = document.getElementById('burger'), menu = document.getElementById('menu');
  burger.addEventListener('click', () => { const o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
  $('.menu a').forEach(a => a.addEventListener('click', () => { menu.classList.remove('open'); burger.setAttribute('aria-expanded', false); }));

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: header: solid after hero, hide on scroll', err.message); }
  // ---- blade transition for in-page jumps (the green panel from the reference)
  try {
  const blade = document.getElementById('blade');
  $('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); const el = document.querySelector(id); if (!el) return; e.preventDefault();
    if (!motion) { el.scrollIntoView(); return; }
    G.timeline().to(blade, { x: '0%', duration: .45, ease: 'power3.in' })
      .add(() => { scrollTo({ top: el.getBoundingClientRect().top + scrollY, behavior: 'instant' }); history.replaceState(null, '', id); })
      .to(blade, { x: '101%', duration: .5, ease: 'power3.out' }).set(blade, { x: '-101%' });
  }));

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: blade transition for in-page jumps (the ', err.message); }
  // ---- E2 planning-signal cursor with labels
  try {
  if (FINE && !RM) {
    const c = document.getElementById('cursor'), lab = document.getElementById('clabel'), dot = c.querySelector('.dot'), ring = c.querySelector('.ring');
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; dot.style.transform = `translate(${x}px,${y}px)`; });
    (function loop() { rx += (x - rx) * .16; ry += (y - ry) * .16; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); })();
    $('[data-cursor]').forEach(el => { el.addEventListener('mouseenter', () => { lab.textContent = el.dataset.cursor; c.classList.add('on'); }); el.addEventListener('mouseleave', () => c.classList.remove('on')); });
  }

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: E2 planning-signal cursor with labels', err.message); }
  // ---- magnetic buttons (2-8px clamp)
  try {
  if (FINE && !RM) $('.bl').forEach(b => { b.addEventListener('mousemove', e => { const r = b.getBoundingClientRect(); const dx = Math.max(-8, Math.min(8, (e.clientX - r.left - r.width / 2) * .15)); const dy = Math.max(-6, Math.min(6, (e.clientY - r.top - r.height / 2) * .3)); b.style.transform = `translate(${dx}px,${dy}px)`; }); b.addEventListener('mouseleave', () => b.style.transform = ''); });

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: magnetic buttons (2-8px clamp)', err.message); }
  // ---- reveals
  try {
  const rise = ['.intro .label', '.cols', '.facts', '.sec-h', '.os', '.sim-grid', '.index li', '.more', '.svc', '.tline li', '.notes li', '.quote', '.contact-row', '.print'];
  if (motion) { $(rise.join(',')).forEach(el => { el.classList.add('rise'); G.to(el, { opacity: 1, y: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }); }); }

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: reveals', err.message); }
  // ---- about statement lights up word by word
  try { if (!document.querySelector('.statement')) throw SKIP;
  const st = document.querySelector('.statement');
  if (st) { st.innerHTML = st.innerHTML.replace(/(<em>.*?<\/em>)|([^\s<]+)/g, (m, em, w) => `<span class="w">${em || w}</span>`);
    if (motion) G.to('.statement .w', { opacity: 1, stagger: .06, ease: 'none', scrollTrigger: { trigger: st, start: 'top 78%', end: 'bottom 50%', scrub: true } });
    else $('.statement .w').forEach(w => w.style.opacity = 1); }

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: about statement lights up word by word', err.message); }
  // ---- E8 counters, once
  try {
  $('[data-count]').forEach(el => { const n = +el.dataset.count, p = el.dataset.prefix || '', s = el.dataset.suffix || ''; if (!motion) return; const o = { v: 0 };
    G.to(o, { v: n, duration: 1.4, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%' }, onUpdate: () => el.textContent = p + Math.round(o.v) + s }); });

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: E8 counters, once', err.message); }
  // ---- portrait print: slight parallax rotate
  try { if (!document.querySelector('.print')) throw SKIP;
  if (motion && document.querySelector('.print')) G.fromTo(['.print .frame', '.print figcaption'], { rotate: -3, y: 40 }, { rotate: 0, y: -20, ease: 'none', scrollTrigger: { trigger: '.print', start: 'top bottom', end: 'bottom top', scrub: true } });

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: portrait print: slight parallax rotate', err.message); }
  // ---- E4/E5 operating system: tabs + data-flow packets (pinned once on desktop)
  try { if (!document.querySelector('.os-nodes')) throw SKIP;
  const OS = [
    { t: 'What is demand actually doing?', m: 'Clean sell-out, separate promotions and calendar shifts like Ramadan, flag stock-outs that hide demand.', d: 'Which signals go into the baseline and which get handled as overrides.', p: ['Ramadan demand planning', 'https://vinayakbhadani.com/ramadan-demand-planning-gcc.html'], tag: 'SIGNAL', hot: [0, 1], warn: [] },
    { t: 'What will it do next, and how sure are we?', m: 'Statistical baseline first, ML challengers second, every model scored out of sample against a seasonal naive.', d: 'Which model owns the forecast this cycle, and the error band planners commit to.', p: ['ML demand forecasting', 'https://vinayakbhadani.com/ml-demand-forecasting.html'], tag: 'FORECAST', hot: [0, 1, 3], warn: [] },
    { t: 'How much stock protects service without trapping cash?', m: 'Safety stock from variability and lead time, ABC/XYZ segmentation, multi-echelon placement.', d: 'Service target per segment and where buffers sit: plant, hub or store.', p: ['Multi-echelon optimizer', 'https://vinayakbhadani.com/multi-echelon-inventory-optimizer.html'], tag: 'INVENTORY', hot: [3], warn: [2] },
    { t: 'Who decides when sales and supply disagree?', m: 'A monthly cycle that ends in decisions: consensus number, gap list, owners, deadlines.', d: 'The committed plan, plus the explicit risks the business accepts.', p: ['S&OP playbook', 'https://vinayakbhadani.com/sop-process-playbook.html'], tag: 'S&OP', hot: [0, 1, 2, 3, 4], warn: [] },
    { t: 'What ships where, and what happens when a lane breaks?', m: 'Replenishment rules, OTIF tracking and disruption scoring by revenue impact.', d: 'Which orders get protected first when capacity or a route fails.', p: ['OTIF Copilot', 'https://vinayak682.github.io/ai-supply-chain-platform/'], tag: 'DISTRIBUTION', hot: [2, 3], warn: [4] },
  ];
  const tabs = $('.os-nodes button'); const lanes = [0, 1, 2, 3, 4].map(i => document.getElementById('ln' + i)); const pg = document.getElementById('packets');
  let osI = 0; let packets = [];
  function setOS(i) {
    osI = i; const o = OS[i];
    tabs.forEach((b, k) => b.setAttribute('aria-selected', k === i));
    const card = document.querySelector('.os-card');
    const apply = () => { osQ.textContent = 'Question 0' + (i + 1); osT.textContent = o.t; osM.textContent = o.m; osD.textContent = o.d; osP.innerHTML = `<a class="tl light" href="${o.p[1]}">${o.p[0]}</a>`; coreTag.textContent = o.tag; };
    if (motion) G.timeline().to(card, { opacity: 0, y: 8, duration: .18 }).add(apply).to(card, { opacity: 1, y: 0, duration: .3, ease: 'power2.out' }); else apply();
    lanes.forEach((l, k) => { l.classList.toggle('hot', o.hot.includes(k)); l.classList.toggle('warn', o.warn.includes(k)); });
    // packets: run on entry, then stop (E5)
    pg.innerHTML = ''; packets = [];
    [...o.hot, ...o.warn].forEach(k => { for (let n = 0; n < 3; n++) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 3.2); if (o.warn.includes(k)) c.style.fill = 'var(--warn)'; pg.appendChild(c); packets.push({ c, l: lanes[k], t: -n * .22, len: lanes[k].getTotalLength() }); } });
    runPackets();
  }
  let raf; function runPackets() { cancelAnimationFrame(raf); const t0 = performance.now(); (function step(now) { const e = (now - t0) / 2600; let alive = false;
    packets.forEach(p => { const t = p.t + e; const tt = Math.max(0, Math.min(1, t)); const pt = p.l.getPointAtLength(tt * p.len); p.c.setAttribute('cx', pt.x); p.c.setAttribute('cy', pt.y); p.c.style.opacity = t < 0 || t > 1 ? 0 : 1; if (t < 1) alive = true; });
    if (alive && !RM) raf = requestAnimationFrame(step); else packets.forEach(p => { const pt = p.l.getPointAtLength(p.len); p.c.setAttribute('cx', pt.x); p.c.setAttribute('cy', pt.y); p.c.style.opacity = 1; }); })(t0); }
  tabs.forEach((b, k) => { b.addEventListener('click', () => setOS(k)); b.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); const n = (k + 1) % 5; setOS(n); tabs[n].focus(); } if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); const n = (k + 4) % 5; setOS(n); tabs[n].focus(); } }); });
  setOS(0);
  if (motion && innerWidth > 1080) {
    ST.create({ trigger: '.system', start: 'top top', end: '+=' + innerHeight * 3, pin: true, onUpdate: s => { const i = Math.min(4, Math.floor(s.progress * 5)); if (i !== osI) setOS(i); } });
  }

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: E4/E5 operating system: tabs + data-flow', err.message); }
  // ---- E7 simulator
  try { if (!document.querySelector('#simf')) throw SKIP;
  const z = p => { // inverse normal CDF (Acklam approximation)
    const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924], b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857], c = [-.00778489400243029, -.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878], d = [.00778469570904146, .32246712907004, 2.445134137143, 3.75440866190742];
    const pl = .02425; let q, r; if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p <= 1 - pl) { q = p - .5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
    q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); };
  const ids = ['d', 'cv', 'lt', 'sl', 'pr', 'c']; const defaults = {}; ids.forEach(i => defaults[i] = document.getElementById(i).value);
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const disp = {}; // tweened display values
  function tweenTo(id, v, money) { const el = document.getElementById(id); const from = disp[id] ?? v; disp[id] = v; if (!motion) { el.textContent = fmt(v); return; } const o = { v: from }; G.to(o, { v, duration: .35, ease: 'power2.out', onUpdate: () => el.textContent = fmt(o.v) }); }
  function sim() {
    const D = +d.value, CV = +cv.value / 100, LT = +lt.value, SL = +sl.value / 100, PR = +pr.value / 100, C = +c.value;
    ids.forEach(i => document.getElementById('o_' + i).textContent = document.getElementById(i).value);
    const Z = z(SL), sigma = D * CV, ss = Z * sigma * Math.sqrt(LT);
    const promoWeeks = Math.min(4, LT); const ltDemand = D * LT + D * PR * promoWeeks;
    const rop = ltDemand + ss, cash = ss * C;
    tweenTo('r_ss', ss); tweenTo('r_rop', rop); tweenTo('r_cash', cash);
    // chart: 16 weeks demand, band = ±Z*sigma
    const W = 640, H = 260, L = 40, R = 10, T = 18, B = 26, N = 16;
    const wk = [...Array(N)].map((_, i) => D * (1 + (i < 4 ? PR : 0)) * (1 + .06 * Math.sin(i * .9)));
    const hi = wk.map(v => v + Z * sigma), lo = wk.map(v => Math.max(0, v - Z * sigma));
    const maxV = Math.max(...hi, rop / LT) * 1.15; const X = i => L + i * (W - L - R) / (N - 1), Y = v => H - B - v / maxV * (H - T - B);
    band.setAttribute('d', 'M' + hi.map((v, i) => `${X(i)},${Y(v)}`).join('L') + 'L' + lo.map((v, i) => `${X(N - 1 - i)},${Y(lo[N - 1 - i])}`).join('L') + 'Z');
    line.setAttribute('d', 'M' + wk.map((v, i) => `${X(i)},${Y(v)}`).join('L'));
    const ry = Y(rop / LT); ropl.setAttribute('d', `M${L},${ry}L${W - R},${ry}`); ropt.setAttribute('y', ry - 6);
    let gh = ''; for (let k = 0; k <= 4; k++) { const v = maxV * k / 4, yy = Y(v); gh += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text x="${L - 6}" y="${yy + 3}" text-anchor="end">${fmt(v)}</text>`; }
    for (let i = 0; i < N; i += 3) gh += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle">W${i + 1}</text>`; grid.innerHTML = gh;
    const ssW = ss / D; let msg = `At ${(SL * 100).toFixed(1)}% service you carry about ${ssW.toFixed(1)} weeks of safety stock, ${fmt(cash)} AED of cash. `;
    if (SL >= .99) msg += 'The last percent of service is the most expensive one; check whether every SKU deserves it.';
    else if (LT >= 10) msg += 'Lead time is doing most of the damage here. Shortening it beats adding stock.';
    else if (CV >= .6) msg += 'Variability is high. Better demand sensing will cut this buffer faster than negotiating price.';
    else if (PR > 0) msg += `The promotion lifts the reorder point to ${fmt(rop)}. Order before the uplift, not during it.`;
    else msg += 'A balanced position. Try raising the service target to 99% to see the cost curve bend.';
    explain.textContent = msg;
  }
  ids.forEach(i => document.getElementById(i).addEventListener('input', sim));
  reset.addEventListener('click', () => { ids.forEach(i => document.getElementById(i).value = defaults[i]); sim(); });
  sim();

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: E7 simulator', err.message); }
  // ---- E6 work index: cursor-follow preview with clip reveal
  try { if (!document.querySelector('#index')) throw SKIP;
  const pv = document.getElementById('preview'), pvv = pv.querySelector('video'), pvi = pv.querySelector('img');
  if (FINE && !RM) {
    let px = 0, py = 0, cx = 0, cy = 0, on = false;
    addEventListener('pointermove', e => { px = e.clientX + 30; py = e.clientY - 110; });
    (function loop() { cx += (px - cx) * .12; cy += (py - cy) * .12; pv.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); })();
    $('.index a').forEach(a => { a.addEventListener('mouseenter', () => { if (a.dataset.media) { pvi.style.display = 'none'; pvv.style.display = 'block'; if (pvv.getAttribute('src') !== a.dataset.media) pvv.src = a.dataset.media; pvv.play().catch(() => { }); } else { pvv.pause(); pvv.style.display = 'none'; pvi.style.display = 'block'; pvi.src = a.dataset.img; } pv.classList.add('on'); });
      a.addEventListener('mouseleave', () => { pv.classList.remove('on'); pvv.pause(); }); });
  }

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: E6 work index: cursor-follow preview wit', err.message); }
  // ---- film: clip-path opens on scroll, dialog plays
  try { if (!document.querySelector('#filmBtn')) throw SKIP;
  if (motion) G.to('.film', { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.film', start: 'top 85%', end: 'top 25%', scrub: true } });
  const fv = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => { }) : e.target.pause()), { threshold: .2 });
  $('video[data-auto]').forEach(v => fv.observe(v));
  const dlg = document.getElementById('filmDlg'), dv = dlg.querySelector('video');
  filmBtn.addEventListener('click', () => { dlg.showModal(); dv.play().catch(() => { }); });
  filmClose.addEventListener('click', () => { dv.pause(); dlg.close(); });
  dlg.addEventListener('close', () => dv.pause());

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: film: clip-path opens on scroll, dialog ', err.message); }
  // ---- services tabs with sliding ink
  try { if (!document.querySelector('.tabs')) throw SKIP;
  const tb = $('.tabs button'), ink = document.getElementById('tabInk');
  function setTab(btn) { tb.forEach(b => { b.setAttribute('aria-selected', b === btn); b.tabIndex = b === btn ? 0 : -1; }); ink.style.left = btn.offsetLeft + 'px'; ink.style.width = btn.offsetWidth + 'px';
    const show = document.getElementById('tp-' + btn.dataset.tab); $('.tabp').forEach(p => p.hidden = p !== show);
    if (motion) G.from(show.querySelectorAll('.svc'), { opacity: 0, y: 14, duration: .45, stagger: .06, ease: 'power2.out' }); }
  tb.forEach((b, i) => {
    b.addEventListener('click', () => setTab(b));
    b.addEventListener('keydown', e => {
      let n;
      if (e.key === 'ArrowRight') n = (i + 1) % tb.length;
      else if (e.key === 'ArrowLeft') n = (i - 1 + tb.length) % tb.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = tb.length - 1;
      if (n !== undefined) { e.preventDefault(); setTab(tb[n]); tb[n].focus(); }
    });
  });
  $('[data-service]').forEach(a => a.addEventListener('click', () => setTab(tb.find(b => b.dataset.tab === a.dataset.service))));
  if (tb.length) requestAnimationFrame(() => setTab(tb[0]));
  if (tb.length) addEventListener('resize', () => setTab(tb.find(b => b.getAttribute('aria-selected') === 'true')));

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: services tabs with sliding ink', err.message); }
  // ---- career line fills
  try { if (!document.querySelector('#tline')) throw SKIP;
  if (motion) ST.create({ trigger: '#tline', start: 'top 70%', end: 'bottom 60%', scrub: true, onUpdate: s => document.getElementById('tline').style.setProperty('--fill', (s.progress * 100) + '%') });
  else document.getElementById('tline').style.setProperty('--fill', '100%');

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: career line fills', err.message); }
  // ---- portrait role-swap (About): name + "I'm <Role>" live under the photo, revealed on scroll, roles roll in sync
  try { if (!document.querySelector('#roleSwap')) throw SKIP;
  const rsRole = document.getElementById('rsRole');
  if (rsRole) {
    // article follows the sound of the role
    const ROLES = [['a', 'Demand Planner'], ['an', 'AI Builder'], ['a', 'Forecast Validator'], ['an', 'S&amp;OP Strategist']];
    let rsI = 0, timer = null;
    const words = $('.print .rs-w');
    const start = () => { if (!RM && !timer) timer = setInterval(rsNext, 2400); };
    if (motion) {
      G.set(words, { opacity: 0, y: 14 }); G.set('.print .rs-name', { opacity: 0, y: 8 });
      G.timeline({ scrollTrigger: { trigger: '.print', start: 'top 70%', once: true }, onComplete: start })
        .to('.print .rs-name', { opacity: 1, y: 0, duration: .5, ease: 'power2.out' })
        .to(words, { opacity: 1, y: 0, duration: .45, ease: 'power2.out', stagger: .12 }, '-=.2');
    } else { words.forEach(w => { w.style.opacity = 1; w.style.transform = 'none'; }); start(); }
    function rsNext() {
      rsI = (rsI + 1) % ROLES.length;
      rsRole.classList.add('swap-out');
      setTimeout(() => {
        rsRole.innerHTML = '<span class="art">' + ROLES[rsI][0] + '</span> ' + ROLES[rsI][1];
        rsRole.classList.remove('swap-out'); rsRole.classList.add('swap-in'); void rsRole.offsetWidth; rsRole.classList.remove('swap-in');
      }, 320);
    }
  }
  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: portrait role-swap (About): name + "Im <', err.message); }
  // ---- work stages (Websites section): autoplaying real footage + stills, wipe transitions, timed thumbnails
  try { if (!document.querySelector('[data-stage]')) throw SKIP;
  $('[data-stage]').forEach(st => {
    const layers = $('.st-layer', st), tb = $('.st-thumbs button', st), wipe = st.querySelector('.st-wipe'),
      num = st.querySelector('.st-n'), frame = st.querySelector('.st-frame');
    let cur = 0, t = 0, last = 0, hover = false, vis = false, busy = false;
    const pad = n => String(n + 1).padStart(2, '0');
    const isV = el => el.tagName === 'VIDEO';
    function show(i, user) {
      if (i === cur || busy) return;
      const prev = layers[cur], next = layers[i];
      busy = true;
      tb.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); b.style.setProperty('--p', 0); });
      if (isV(next)) { next.preload = 'auto'; try { next.currentTime = 0; } catch (e) { } if (vis) next.play().catch(() => { }); }
      prev.classList.remove('is-on'); prev.classList.add('is-out');
      void next.offsetWidth; next.classList.add('is-on');
      if (wipe && !RM) { wipe.classList.remove('go'); void wipe.offsetWidth; wipe.classList.add('go'); }
      num.textContent = pad(i);
      setTimeout(() => { prev.classList.remove('is-out'); if (isV(prev)) prev.pause(); busy = false; }, RM ? 300 : 1100);
      cur = i; t = 0;
    }
    tb.forEach((b, k) => b.addEventListener('click', () => show(k, true)));
    layers.forEach((l, k) => { if (isV(l)) l.addEventListener('ended', () => { if (k === cur && !RM) show((cur + 1) % layers.length); }); });
    new IntersectionObserver(es => es.forEach(e => {
      vis = e.isIntersecting; const l = layers[cur];
      if (isV(l)) vis ? l.play().catch(() => { }) : l.pause();
    }), { threshold: .25 }).observe(st);
    st.addEventListener('mouseenter', () => hover = true);
    st.addEventListener('mouseleave', () => { hover = false; frame.style.setProperty('--rx', '0deg'); frame.style.setProperty('--ry', '0deg'); });
    if (FINE && !RM) st.addEventListener('pointermove', e => {
      const r = frame.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      frame.style.setProperty('--ry', ((x - .5) * 5).toFixed(2) + 'deg'); frame.style.setProperty('--rx', ((.5 - y) * 4).toFixed(2) + 'deg');
      frame.style.setProperty('--mx', (x * 100) + '%'); frame.style.setProperty('--my', (y * 100) + '%');
    });
    // progress loop: videos report their own time; stills run on their data-dur. Pauses offscreen; hover pauses stills only.
    (function loop(now) {
      const dt = last ? (now - last) / 1000 : 0; last = now;
      const l = layers[cur], b = tb[cur], dur = +b.dataset.dur || 5;
      if (vis && !busy) {
        if (isV(l)) { if (l.duration) b.style.setProperty('--p', Math.min(1, l.currentTime / l.duration)); }
        else if (!RM && !hover) { t += dt; b.style.setProperty('--p', Math.min(1, t / dur)); if (t >= dur) show((cur + 1) % layers.length); }
      }
      requestAnimationFrame(loop);
    })(0);
  });

  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: work stages (Websites section): autoplay', err.message); }
  // ---- case rows: frame unmasks on scroll, copy rises in sequence
  try { if (!document.querySelector('.case-row')) throw SKIP;
  if (motion) $('.case-row').forEach(row => {
    G.fromTo(row.querySelector('.st-frame'), { clipPath: 'inset(10% 12% 10% 12% round 10px)' }, { clipPath: 'inset(0% 0% 0% 0% round 10px)', ease: 'none', scrollTrigger: { trigger: row, start: 'top 90%', end: 'top 35%', scrub: true } });
    G.from(row.querySelectorAll('.cr-index,.case-meta,h3,.case-summary,.case-details>div,.bl'), { opacity: 0, y: 22, duration: .8, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: row, start: 'top 70%', once: true } });
  });
  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: case rows: frame unmasks on scroll, copy', err.message); }
  // ---- analytics: About reached, and how the visitor got there (completed, partial, skipped, jumped, or no_route when the voyage is off)
  try { const about = document.getElementById('about'); if (!about || STATIC || !window.IntersectionObserver) throw SKIP;
  const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); const v = window.vbVoyage;
    if (window.vbAnalytics) window.vbAnalytics.track('lab_about_reached', { route_status: !v ? 'no_route' : v.furthest >= v.stops ? 'completed' : v.skipped ? 'skipped' : v.furthest ? 'partial' : 'jumped', furthest_stop: v ? v.furthest : 0 });
  }, { rootMargin: '0px 0px -35% 0px' }); io.observe(about);
  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: about analytics', err.message); }
  // ---- page lane: after the hero voyage, the sections are the ports and a small vessel tracks the scroll
  try { if (!document.querySelector('#voyage') || STATIC) throw SKIP;
  const LANE = [['about', 'About'], ['system', 'Operating system'], ['simulator', 'Try it'], ['work', 'Work'], ['career', 'Career'], ['contact', 'Contact']].map(([id, n]) => ({ el: document.getElementById(id), id, n })).filter(o => o.el);
  const nav = document.createElement('nav'); nav.className = 'lane'; nav.setAttribute('aria-label', 'Page sections');
  nav.innerHTML = '<i class="ln-track"></i><i class="ln-done"></i><svg class="ln-ship" viewBox="0 0 14 26" aria-hidden="true"><path d="M7 25 L12 18 V2 H2 V18 Z"/><path d="M4 5h6M4 9h6M4 13h6"/></svg>' + LANE.map(o => `<a href="#${o.id}"><span>${o.n}</span></a>`).join('');
  document.body.appendChild(nav);
  const as = $('a', nav), ship = nav.querySelector('.ln-ship'); let on = -1, prev = 0;
  as.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); scrollTo({ top: tops()[i], behavior: motion ? 'smooth' : 'auto' }); history.replaceState(null, '', '#' + LANE[i].id); }));
  // pinned sections sit inside a spacer, so measure the spacer when there is one
  const tops = () => LANE.map(o => { const p = o.el.parentElement; return (p.classList.contains('pin-spacer') ? p : o.el).getBoundingClientRect().top + scrollY; });
  let queued = false; const upd = () => { queued = false; const y = scrollY + innerHeight * .4, T = tops(), end = document.documentElement.scrollHeight - innerHeight * .6;
    nav.classList.toggle('in', y > T[0]); let i = 0; while (i < T.length - 1 && y >= T[i + 1]) i++;
    const k = Math.max(0, Math.min(1, (y - T[i]) / ((T[i + 1] || end) - T[i]))), pos = Math.min(LANE.length - 1, i + k) / (LANE.length - 1);
    nav.style.setProperty('--p', pos.toFixed(4)); if (Math.abs(scrollY - prev) > 2) ship.classList.toggle('back', scrollY < prev); prev = scrollY;
    if (i !== on) { on = i; as.forEach((a, k) => { a.classList.toggle('on', k === i); a.classList.toggle('done', k < i); }); } };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(upd); } }, { passive: true }); addEventListener('resize', upd); upd();
  } catch (err) { if (err !== SKIP) console.warn('[lab] skipped: page lane', err.message); }
})();
