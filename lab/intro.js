// Opening sequence (~13s). Kinetic-type intro adapted from the reference reel's grammar:
// measured "H" -> "Hello" + waving pixel hand -> profile silhouette "I'm" -> HEAD ROTATES (bows) ->
// name typed -> collapses to "o" -> "Your" -> o becomes pupil -> eye opens, iris dilates to slit ->
// "Supply Chain" through the eye -> role carousel with icons -> name -> wordmark -> panel lifts into hero.
// Skip: button, Esc. Off for ?static and prefers-reduced-motion.
// ux-fixes-20261220: the visitor sees a ~2 s cut of it (eye -> role burst -> lift), hard-capped at 2.5 s,
// once per session; any wheel, scroll, touch, pointer or key press dismisses it at once. ?intro=full plays all 13 s.
(function () {
  const qs = new URLSearchParams(location.search);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = window.gsap;
  let resolveDone; window.__introDone = new Promise(r => (resolveDone = r));
  if (!G || qs.has('static') || qs.has('nointro') || RM) { resolveDone(); return; }
  // Plays once per browser session, and never on phones (keeps first words fast there).
  let seen = false; try { seen = sessionStorage.getItem('vb-lab-intro') === '1'; sessionStorage.setItem('vb-lab-intro', '1'); } catch (e) { }
  if ((seen && !qs.has('intro')) || innerWidth < 760) { resolveDone(); return; }
  if (performance.now() > 1500 && qs.get('intro') !== 'full') { resolveDone(); return; } // slow load: content first

  const root = document.documentElement;
  root.classList.add('intro-on');

  // ---------- pixel hand bitmap
  const HAND = [
    '......XX..........', '...XX.XX.XX.......', '...XX.XX.XX.......', '...XX.XX.XX.XX....',
    '...XX.XX.XX.XX....', '...XX.XX.XX.XX....', '...XX.XX.XX.XX....', '...XXXXXXXXXXX..XX',
    '...XXXXXXXXXXX.XX.', '...XXXXXXXXXXXXXX.', '...XXXXXXXXXXXXX..', '...XXXXXXXXXXXX...',
    '....XXXXXXXXXXX...', '....XXXXXXXXXX....', '.....XXXXXXXXX....', '.....XXXXXXXX.....'];
  let handRects = '';
  HAND.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'X') handRects += `<rect x="${x * 6}" y="${y * 6}" width="4.6" height="4.6" rx="1"/>`; }));

  // ---------- iris fibres
  let fibres = '';
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2, r1 = 44 + (i % 3) * 6, r2 = 104;
    fibres += `<line x1="${400 + Math.cos(a) * r1}" y1="${200 + Math.sin(a) * r1}" x2="${400 + Math.cos(a) * r2}" y2="${200 + Math.sin(a) * r2}"/>`;
  }

  let ticks = '';
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, r1 = i % 6 ? 176 : 168, r2 = 182;
    ticks += `<line x1="${400 + Math.cos(a) * r1}" y1="${200 + Math.sin(a) * r1}" x2="${400 + Math.cos(a) * r2}" y2="${200 + Math.sin(a) * r2}"/>`; }

  const el = document.createElement('div');
  el.id = 'intro'; el.className = 'vb-intro'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
  <div class="in-bg"></div>
  <svg class="in-guides" preserveAspectRatio="none"><g class="gl">
    <line class="g g1"/><line class="g g2"/><line class="g g3"/><line class="g g4"/></g></svg>
  <span class="in-dim d-w"></span><span class="in-dim d-h"></span>
  <div class="in-stage">
    <div class="in-type" id="inType"><span class="in-txt" id="inTxt"></span><i class="in-caret" id="inCaret"></i></div>
    <svg class="in-hand" id="inHand" viewBox="0 0 108 96">${handRects}</svg>

    <div class="in-sil" id="inSil">
      <div class="sil-floor"></div>
      <div class="sil-rig" id="inHead">
        <div class="cube">
          <i class="f ft"></i><i class="f bk"></i><i class="f lf"></i><i class="f rt"></i><i class="f tp"></i><i class="f bt"></i>
          <i class="core"></i><span class="sil-rim"></span>
        </div>
      </div>
      <span class="im" id="inIm">I'm</span>
    </div>

    <div class="in-eye" id="inEye">
      <svg viewBox="0 0 800 400">
        <defs>
          <clipPath id="eyeClip"><path d="M40,200 Q400,-60 760,200 Q400,460 40,200 Z"/></clipPath>
          <clipPath id="wordClip"><rect id="wordRect" x="60" y="120" width="0" height="160"/></clipPath>
        </defs>
        <g id="dial" class="dial">${ticks}</g>
        <g class="dial-lb"><text x="400" y="14">SIGNAL</text><text x="400" y="396">DECISION</text><text x="4" y="204" text-anchor="start">DEMAND</text><text x="796" y="204" text-anchor="end">SUPPLY</text></g>
        <path class="sclera" d="M40,200 Q400,-60 760,200 Q400,460 40,200 Z"/>
        <path class="lid" d="M90,200 Q400,-18 710,200"/>
        <g clip-path="url(#eyeClip)">
          <g id="iris">
            <circle class="iris-ghost" id="irisGhost" cx="400" cy="200" r="110"/>
            <circle class="iris" cx="400" cy="200" r="108"/>
            <g class="fibres">${fibres}</g>
            <circle class="ring r1" cx="400" cy="200" r="106"/><circle class="ring r2" cx="400" cy="200" r="84"/><circle class="ring r3" cx="400" cy="200" r="64"/>
            <ellipse class="pupil" id="pupil" cx="400" cy="200" rx="58" ry="58"/>
            <circle class="glint" cx="436" cy="160" r="8"/>
          </g>
          <g clip-path="url(#wordClip)"><text class="eye-word" id="eyeWord" x="400" y="232"><tspan>Supply </tspan><tspan class="ch">Chain</tspan></text></g>
        </g>
        <path class="outline" d="M40,200 Q400,-60 760,200 Q400,460 40,200 Z"/>
      </svg>
    </div>

    <div class="in-roles" id="inRoles">
      <span class="r-fixed">Supply Chain<svg class="squig" viewBox="0 0 200 14" preserveAspectRatio="none"><path d="M2,8 Q12,1 22,8 T42,8 T62,8 T82,8 T102,8 T122,8 T142,8 T162,8 T182,8 T198,8"/></svg></span>
      <span class="r-role"><b id="inRole">Planner</b><i class="r-ico" id="inIco"></i></span>
    </div>

    <div class="in-name" id="inName">Vinayak <b>Bhadani</b></div>
    <div class="in-logo" id="inLogo"><span>V</span><span>I</span><span>N</span><span>A</span><span>Y</span><span>A</span><span>K</span><em>·</em><span>B</span><span>H</span><span>A</span><span>D</span><span>A</span><span>N</span><span>I</span></div>
  </div>
  <button class="in-skip" id="inSkip" type="button" aria-label="Skip intro">Skip intro <kbd>Esc</kbd></button>`;
  document.body.prepend(el);
  const T0 = performance.now(); window.__introT0 = T0;

  const $ = id => document.getElementById(id);
  const txt = $('inTxt'), caret = $('inCaret'), type = $('inType');
  const icons = {
    dot: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="currentColor"/></svg>',
    chart: '<svg viewBox="0 0 20 20"><rect x="2" y="11" width="4" height="7"/><rect x="8" y="6" width="4" height="12"/><rect x="14" y="2" width="4" height="16"/></svg>',
    chip: '<svg viewBox="0 0 20 20"><rect x="5" y="5" width="10" height="10" rx="1.5"/><path d="M8 1v3M12 1v3M8 16v3M12 16v3M1 8h3M1 12h3M16 8h3M16 12h3" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>',
    web: '<svg viewBox="0 0 20 20"><rect x="1.5" y="3" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M1.5 7h17" stroke="currentColor" stroke-width="1.8"/></svg>',
    link: '<svg viewBox="0 0 20 20"><path d="M3 10l4 4 10-10" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>'
  };

  // ---------- guides geometry (in px, relative to viewport)
  const guides = el.querySelectorAll('.g'); const dW = el.querySelector('.d-w'), dH = el.querySelector('.d-h');
  const placeGuides = (box) => {
    const W = innerWidth, H = innerHeight;
    const set = (g, x1, y1, x2, y2) => { g.setAttribute('x1', x1); g.setAttribute('y1', y1); g.setAttribute('x2', x2); g.setAttribute('y2', y2); };
    set(guides[0], 0, box.top, W, box.top); set(guides[1], 0, box.bottom, W, box.bottom);
    set(guides[2], box.left, 0, box.left, H); set(guides[3], box.right, 0, box.right, H);
    dW.style.cssText = `left:${box.left + box.width / 2}px;top:${box.top - 18}px`; dW.textContent = Math.round(box.width) + 'px';
    dH.style.cssText = `left:${box.left - 10}px;top:${box.top + box.height / 2}px`; dH.textContent = Math.round(box.height) + 'px';
  };
  const guideToType = () => { const r = txt.getBoundingClientRect(); const c = caret.getBoundingClientRect();
    const left = r.width ? r.left : c.left, right = r.width ? r.right : c.right + 30;
    placeGuides({ left, right, top: c.top, bottom: c.bottom, width: right - left, height: c.height }); };

  // typing helper: animates el.textContent through str between frames, scrubbable
  const typeTo = (tl, html, at, dur) => { const o = { n: 0 }; const plain = html.replace(/<[^>]+>/g, '');
    tl.to(o, { n: plain.length, duration: dur, ease: 'none', onUpdate: () => { txt.innerHTML = sliceHTML(html, Math.round(o.n)); guideToType(); } }, at); };
  const backTo = (tl, html, keep, at, dur) => { const o = { n: html.replace(/<[^>]+>/g, '').length };
    tl.to(o, { n: keep, duration: dur, ease: 'none', onUpdate: () => { txt.innerHTML = sliceHTML(html, Math.round(o.n)); } }, at); };
  function sliceHTML(html, n) { let out = '', count = 0, i = 0; while (i < html.length && count < n) { if (html[i] === '<') { const j = html.indexOf('>', i); out += html.slice(i, j + 1); i = j + 1; continue; } out += html[i++]; count++; }
    const open = (out.match(/<b>/g) || []).length - (out.match(/<\/b>/g) || []).length; return out + (open > 0 ? '</b>' : ''); }

  // ---------- timeline
  const tl = G.timeline({ paused: true, defaults: { ease: 'power3.out' } });
  const bg = el.querySelector('.in-bg');
  G.set([$('inHand'), $('inSil'), $('inEye'), $('inRoles'), $('inName'), $('inLogo')], { autoAlpha: 0 });
  G.set('.in-guides .gl', { opacity: 0 });
  

  // 0.0 dark, measured caret
  tl.addLabel('a', 0)
    .call(() => { el.dataset.theme = 'dark'; txt.innerHTML = ''; guideToType(); }, null, 0)
    .to('.in-guides .gl', { opacity: 1, duration: .5 }, .1)
    .fromTo([dW, dH], { opacity: 0 }, { opacity: 1, duration: .3 }, .25)
    .call(() => { type.classList.add('big'); }, null, .55);
  typeTo(tl, 'H', .7, .05);
  // 1.1 cut to raised slate, type Hello with ghost trails, hand waves
  tl.call(() => { el.dataset.theme = 'alt'; type.classList.add('trail'); }, null, 1.1);
  typeTo(tl, 'Hello', 1.1, .85);
  tl.fromTo($('inHand'), { autoAlpha: 0, scale: .4, rotation: -20 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: .35, ease: 'back.out(2)' }, 1.3)
    .to($('inHand'), { rotation: 18, duration: .16, yoyo: true, repeat: 5, ease: 'sine.inOut', transformOrigin: '50% 100%' }, 1.6)
    .to(type, { '--trail': 0, duration: .9, ease: 'power2.out' }, 1.2);
  // 2.6 cut: a line-drawn planning container swings in on a 3D turn, "I'm" beside it
  tl.addLabel('sil', 2.6)
    .call(() => { type.classList.remove('trail', 'big'); txt.innerHTML = ''; G.set([type, $('inHand'), '.in-guides .gl', dW, dH], { autoAlpha: 0 }); }, null, 2.6)
    .fromTo($('inSil'), { autoAlpha: 0 }, { autoAlpha: 1, duration: .3, immediateRender: false }, 2.6)
    .fromTo('#inHead', { rotationY: -150, rotationX: -28, z: -300 }, { rotationY: -32, rotationX: -22, z: 0, duration: .75, ease: 'power3.out', immediateRender: false }, 2.6)
    .fromTo('.sil-floor', { scaleX: .4, opacity: 0 }, { scaleX: 1, opacity: 1, duration: .75, immediateRender: false }, 2.6)
    .fromTo('.sil-rim', { opacity: 0 }, { opacity: 1, duration: .4, yoyo: true, repeat: 1, immediateRender: false }, 2.9)
    .fromTo('#inIm', { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: .4, immediateRender: false }, 2.75)
    .call(() => { $('inIm').textContent = "I'"; }, null, 3.25)
    .call(() => { $('inIm').textContent = 'I'; }, null, 3.33)
    // 3.3 THE ROTATION: head turns and bows in 3D (perspective), motion blur, cast shadow follows
    .to('#inHead', { rotationY: 58, rotationX: 34, duration: .8, ease: 'power3.inOut' }, 3.3)
    .to('#inSil', { keyframes: [{ filter: 'blur(0px)', duration: 0 }, { filter: 'blur(5px)', duration: .38, ease: 'power2.in' }, { filter: 'blur(0px)', duration: .38, ease: 'power2.out' }] }, 3.3)
    .to('.sil-floor', { scaleX: .6, x: 40, opacity: .6, duration: .8, ease: 'power3.inOut' }, 3.3)
    .to($('inSil'), { scale: .5, yPercent: 30, duration: .8, ease: 'power3.inOut' }, 3.35)
    .to('#inIm', { opacity: 0, duration: .15 }, 3.45)
    // 4.1 name typed above the bowed head
    .call(() => { G.set(type, { autoAlpha: 1 }); type.classList.add('above'); txt.innerHTML = ''; }, null, 4.05);
  typeTo(tl, 'Vinayak <b>Bhadani</b>', 4.1, .75);
  // 5.3 name deletes back to "a", which becomes an amber "o"
  backTo(tl, 'Vinayak <b>Bhadani</b>', 0, 5.3, .35);
  tl.call(() => { txt.innerHTML = '<span class="o">o</span>'; }, null, 5.7)
    .fromTo('.in-type', { scale: 1 }, { scale: 1.6, duration: .3, ease: 'back.out(3)' }, 5.7)
    .call(() => { txt.innerHTML = '<span class="yy">Y</span><span class="o">o</span><span class="yy">ur</span>'; G.from('.in-type .yy', { opacity: 0, x: (i) => i ? -16 : 16, duration: .35 }); }, null, 6.0)
    .call(() => { const o = el.querySelector('.in-type .o'); o && o.classList.add('fill'); }, null, 6.55)
    // 6.8 the "o" becomes the pupil: zoom through it
    .to(type, { scale: 9, duration: .35, ease: 'power3.in' }, 6.8)
    .to($('inSil'), { autoAlpha: 0, duration: .2 }, 6.85);
  // 7.15 cut to dark, line-drawn eye opens; dial rotates, pupil narrows, "Supply Chain" wipes in
  tl.addLabel('eye', 7.15)
    .call(() => { el.dataset.theme = 'dark'; G.set(type, { autoAlpha: 0, scale: 1 }); type.classList.remove('above'); txt.innerHTML = ''; }, null, 7.15)
    .set($('inEye'), { autoAlpha: 1 }, 7.15)
    .fromTo($('inEye'), { scaleY: .03 }, { scaleY: 1, duration: .55, ease: 'expo.out', immediateRender: false }, 7.15)
    .fromTo('#dial', { rotation: -40, opacity: 0, svgOrigin: '400 200' }, { rotation: 30, opacity: 1, duration: 2.0, ease: 'power2.out', immediateRender: false }, 7.2)
    .fromTo('.dial-lb text', { opacity: 0 }, { opacity: 1, duration: .3, stagger: .08, immediateRender: false }, 7.5)
    .fromTo('#iris', { y: -60, scale: .75, svgOrigin: '400 200' }, { y: 0, scale: 1, duration: .6, ease: 'power3.out', immediateRender: false }, 7.2)
    .to('#iris', { x: -56, duration: .35, ease: 'sine.inOut' }, 7.8)
    .to('#iris', { x: 0, duration: .45, ease: 'sine.inOut' }, 8.15)
    .fromTo('#irisGhost', { attr: { cx: 340, cy: 160 }, opacity: .4 }, { attr: { cx: 400, cy: 200 }, opacity: 0, duration: .5, immediateRender: false }, 7.9)
    .to('#pupil', { attr: { rx: 10, ry: 92 }, duration: .45, ease: 'power2.inOut' }, 8.0)
    .fromTo('.ring', { scale: .6, svgOrigin: '400 200' }, { scale: 1, duration: .6, stagger: .06, immediateRender: false }, 7.9)
    .to('#wordRect', { attr: { width: 680 }, duration: .8, ease: 'power3.inOut' }, 8.3)
    .to($('inEye'), { scale: 1.08, duration: 1.0, ease: 'power1.inOut' }, 8.2);
  // 9.2 cut to raised slate: role carousel
  const ROLES = [['Planner', 'dot'], ['Strategist', 'chart'], ['AI Builder', 'chip'], ['Validator', 'web'], ['Partner', 'link']];
  tl.addLabel('roles', 9.2)
    .call(() => { el.dataset.theme = 'alt'; G.set($('inEye'), { autoAlpha: 0 }); }, null, 9.2)
    .fromTo($('inRoles'), { autoAlpha: 0 }, { autoAlpha: 1, duration: .01 }, 9.2)
    .fromTo('.in-roles .r-role', { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: .25 }, 9.35)
    .fromTo('.squig path', { strokeDashoffset: 260 }, { strokeDashoffset: 0, duration: .8, ease: 'power2.inOut' }, 9.4);
  ROLES.forEach(([word, ico], i) => {
    const t = 9.35 + i * .48;
    tl.call(() => { $('inRole').textContent = word; $('inIco').innerHTML = icons[ico]; }, null, t)
      .fromTo('#inRole', { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .22 }, t)
      .fromTo('#inIco', { scale: 0, rotation: -45 }, { scale: 1, rotation: 0, duration: .3, ease: 'back.out(3)' }, t + .04);
  });
  // 11.9 roles collapse into the name, then 12.5 dark wordmark, 13.3 lift into hero
  tl.to($('inRoles'), { scaleX: .2, autoAlpha: 0, filter: 'blur(4px)', duration: .28, ease: 'power3.in' }, 11.85)
    .fromTo($('inName'), { autoAlpha: 0, scale: 1.25 }, { autoAlpha: 1, scale: 1, duration: .35 }, 12.05)
    .to($('inName'), { scale: .82, duration: .5, ease: 'power1.inOut' }, 12.3)
    .call(() => { el.dataset.theme = 'dark'; G.set($('inName'), { autoAlpha: 0 }); }, null, 12.8)
    .fromTo($('inLogo'), { autoAlpha: 0 }, { autoAlpha: 1, duration: .01, immediateRender: false }, 12.8)
    .fromTo('#inLogo > *', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .35, stagger: .025 }, 12.8)
    .addLabel('lift', 13.7)
    .to(el, { yPercent: -100, duration: 1.0, ease: 'expo.inOut' }, 13.7)
    .call(finish, null, 14.25);

  let done = false;
  function finish() {
    if (done) return; done = true;
    root.classList.remove('intro-on'); root.classList.add('intro-played');
    resolveDone();
    clearTimeout(capTimer); window.__introEnd = performance.now();
    ['wheel', 'touchstart', 'pointerdown', 'keydown', 'scroll'].forEach(t => removeEventListener(t, skip, OPT));
    setTimeout(() => { tl.kill(); el.remove(); }, 400);
  }
  // Immediate dismissal: no lift animation, the page is usable on the same frame.
  let master = null;
  const skip = (e) => { if (done) return; window.__introSkippedBy = e ? e.type : 'cap'; master && master.kill(); tl.pause(); G.to(el, { autoAlpha: 0, duration: .12, overwrite: true }); finish();
    if (e && e.type === 'wheel' && e.deltaY) scrollBy(0, e.deltaY); };  // the dismissing wheel still scrolls the page
  $('inSkip').addEventListener('click', skip);
  const OPT = { passive: true, capture: true };
  ['wheel', 'touchstart', 'pointerdown', 'keydown', 'scroll'].forEach(t => addEventListener(t, skip, OPT));
  // Hard cap: the overlay is never on screen for more than 2.4 s (measured from when it was inserted).
  const CAP = 2400;
  const capTimer = setTimeout(skip, Math.max(0, CAP - (performance.now() - T0)));
  addEventListener('resize', () => { if (!done) guideToType(); });
  window.__intro = tl; // debug/QA: __intro.seek(t)

  // Short cut: eye opens and "Supply Chain" wipes in (1.15 s), three roles flash (0.5 s), panel lifts (0.3 s).
  const start = () => {
    if (done) return;
    if (qs.get('intro') === 'full') { clearTimeout(capTimer); tl.play(0); return; }
    tl.seek('eye', false); tl.pause();
    const left = CAP - (performance.now() - T0) - 80;     // time budget still available
    const k = Math.min(1, Math.max(.5, left / 1950));     // squeeze a little if fonts were slow
    master = G.timeline({ onComplete: finish })
      .add(tl.tweenFromTo('eye', 8.95, { duration: 1.15 * k, ease: 'none' }))
      .call(() => tl.seek(9.2, false))
      .add(tl.tweenFromTo(9.2, 10.4, { duration: .5 * k, ease: 'none' }))
      .call(() => tl.seek('lift', false))
      .add(tl.tweenFromTo('lift', 14.2, { duration: .3 * k, ease: 'none' }));
  };
  if (qs.has('introAt')) { clearTimeout(capTimer); tl.seek(parseFloat(qs.get('introAt')), false); tl.pause(); return; }
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise(r => setTimeout(r, 350))]).then(() => setTimeout(start, 30));
})();
