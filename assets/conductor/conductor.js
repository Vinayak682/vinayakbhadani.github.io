/* The Conductor v2: 16 s hero hook built from real agent output.
   Requires GSAP 3 on window.gsap (vendored in ./vendor/gsap.min.js).
   API: mountConductor(el, { onDone, ctaText, ctaHref, force, capture, reduced, assetBase })
   Returns { timeline, skip(), seek(t) -> Promise, destroy(), ready }
   Assets are lazy: nothing is fetched until mount. seek(t) resolves after videos have seeked,
   so frame capture is deterministic. */
(function (root) {
  'use strict';

  var AG = ['Forecast', 'Web Builder', 'Excel', 'Trade Radar', 'Real Estate', 'Content', 'Outreach'];
  var DUR = 16, KEY = 'conductor-v2-played';
  var T0 = 5.0, STEP = 0.86; // agent card beats
  // card: header label, media list ([type, file]); two stills crossfade mid-beat
  var CARDS = [
    ['Forecast · scenario lab', [['img', 'lab-map.webp'], ['img', 'lab-sim.webp']]],
    ['Web Builder · release gate', [['img', 'gate.webp'], ['img', 'site.webp']]],
    ['Excel · ABC-XYZ workbook', [['img', 'xl.webp']]],
    ['Trade Radar · GCC lanes', [['img', 'trade.webp']]],
    ['Real Estate · Dubai atlas', [['vid', 'atlas.mp4']]],
    ['Content · reel draft', [['img', 'reel.webp']]],
    ['Outreach · morning queue', [['img', 'out.webp']]]
  ];
  var CW = 860, CH = 600, BW = 860, BH = 600;

  var LAYOUTS = {
    tall: {
      W: 1080, H: 1920, cx: 540, cy: 520, R: 190, k: 1.25, a0: -90, brain: 640,
      zoom: [540, 1120, 1.16], dock: 0.27,
      slots: [[162, 1552], [414, 1552], [666, 1552], [918, 1552], [288, 1742], [540, 1742], [792, 1742]],
      prompt: { size: 56, ty: 150, ts: 0.6 }, brief: [540, 1150, 1],
      fin: { dim: 0.4, l1: [1080, 62], l2: [1240, 146], l3: [1388, 146], sub: [1490, 30], cta: [1560, 100] }
    },
    land: {
      W: 1600, H: 1000, cx: 420, cy: 470, R: 165, k: 1, a0: -90, brain: 520,
      zoom: [1110, 430, 0.82], dock: 0.19,
      slots: [[242, 868], [428, 868], [614, 868], [800, 868], [986, 868], [1172, 868], [1358, 868]],
      prompt: { size: 40, ty: 58, ts: 0.55 }, brief: [1110, 450, 0.82],
      fin: { dim: 0.1, l1: [338, 54], l2: [462, 128], l3: [588, 128], sub: [664, 21], cta: [716, 66] }
    }
  };
  function pick(w, h) { return w / Math.max(h, 1) < 0.85 ? 'tall' : 'land'; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function f(n) { return Math.round(n * 10) / 10; }
  function kk() { return '<i class="cd-k cd-k1"></i><i class="cd-k cd-k2"></i><i class="cd-k cd-k3"></i><i class="cd-k cd-k4"></i>'; }
  function media(m, base) {
    return m.map(function (x, j) {
      var c = 'cd-med cd-med' + j;
      return x[0] === 'vid'
        ? '<video class="' + c + '" data-src="' + base + x[1] + '" muted playsinline loop preload="none"></video>'
        : '<img class="' + c + '" alt="" data-src="' + base + x[1] + '">';
    }).join('');
  }
  function agentPos(L, i) {
    var a = (L.a0 + i * 360 / 7) * Math.PI / 180;
    return [L.cx + L.R * Math.cos(a), L.cy + L.R * Math.sin(a), Math.cos(a), Math.sin(a)];
  }

  /* ---------------- DOM assembly ---------------- */
  function build(L, o, uid) {
    var s = [], i, k = L.k, P = [];
    for (i = 0; i < 7; i++) P.push(agentPos(L, i));
    L._P = P;
    s.push('<div class="cd-stage" style="width:' + L.W + 'px;height:' + L.H + 'px">');
    s.push('<div class="cd-bggrid"></div>');
    // second brain (real vault video)
    var bw = L.brain;
    s.push('<div class="cd-brain" style="left:' + (L.cx - bw / 2) + 'px;top:' + (L.cy - bw * 0.41) + 'px;width:' + bw + 'px;height:' + f(bw * 0.825) + 'px">' +
      '<video class="cd-bvid" data-src="' + o.assetBase + 'brain.mp4" muted playsinline loop preload="none"></video></div>');
    s.push('<div class="cd-m cd-btag" style="left:' + L.cx + 'px;top:' + f(L.cy - bw * 0.41 - 8) + 'px;font-size:' + f(15 * k) + 'px">Second brain · vault</div>');
    // vector layer
    s.push('<svg class="cd-svg" viewBox="0 0 ' + L.W + ' ' + L.H + '" width="' + L.W + '" height="' + L.H + '" aria-hidden="true">' +
      '<defs><radialGradient id="' + uid + 'g"><stop offset="0" stop-color="#4C7DFF" stop-opacity=".55"/><stop offset="1" stop-color="#4C7DFF" stop-opacity="0"/></radialGradient></defs><g class="cd-net">');
    s.push('<circle class="cd-oglow" cx="' + L.cx + '" cy="' + L.cy + '" r="' + f(L.R * 1.2) + '" fill="url(#' + uid + 'g)"/>');
    s.push('<circle class="cd-orbit" cx="' + L.cx + '" cy="' + L.cy + '" r="' + L.R + '"/>');
    for (i = 0; i < 7; i++) s.push('<line class="cd-spoke" x1="' + L.cx + '" y1="' + L.cy + '" x2="' + f(P[i][0]) + '" y2="' + f(P[i][1]) + '"/>');
    s.push('</g>');
    for (i = 0; i < 7; i++) s.push('<line class="cd-beam" x1="' + f(P[i][0]) + '" y1="' + f(P[i][1]) + '" x2="' + L.zoom[0] + '" y2="' + L.zoom[1] + '"/>');
    s.push('<line class="cd-uplink" x1="' + L.brief[0] + '" y1="' + f(L.brief[1] - BH / 2 * L.brief[2]) + '" x2="' + L.cx + '" y2="' + L.cy + '"/>');
    s.push('<circle class="cd-shock" cx="' + L.cx + '" cy="' + L.cy + '" r="1"/><circle class="cd-shock cd-shock2" cx="' + L.cx + '" cy="' + L.cy + '" r="1"/>');
    s.push('</svg>');
    // data particles brain -> orchestrator
    s.push('<div class="cd-pts">');
    for (i = 0; i < 30; i++) s.push('<i class="cd-pt"></i>');
    s.push('</div>');
    // agents
    var n = Math.round(30 * k), fs = f(16 * k);
    for (i = 0; i < 7; i++) {
      var c = P[i], lx = c[2] * 32 * k, ly = c[3] * 32 * k, al = 'c';
      if (Math.abs(c[2]) > 0.35) al = c[2] > 0 ? 'l' : 'r';
      s.push('<div class="cd-agent" style="left:' + f(c[0]) + 'px;top:' + f(c[1]) + 'px">' +
        '<div class="cd-ai" style="width:' + n + 'px;height:' + n + 'px;margin:' + (-n / 2) + 'px 0 0 ' + (-n / 2) + 'px"><i class="cd-apulse"></i><i class="cd-acore"></i></div>' +
        '<span class="cd-m cd-alabel cd-al-' + al + '" style="font-size:' + fs + 'px;left:' + f(lx) + 'px;top:' + f(ly) + 'px">' + esc(AG[i]) + '</span></div>');
    }
    // orchestrator
    var on = Math.round(66 * k);
    s.push('<div class="cd-orch" style="left:' + L.cx + 'px;top:' + L.cy + 'px"><div class="cd-oi" style="width:' + on + 'px;height:' + on + 'px;margin:' + (-on / 2) + 'px 0 0 ' + (-on / 2) + 'px">' +
      '<i class="cd-opulse"></i><i class="cd-obox2"></i><i class="cd-ocore"></i></div>' +
      '<span class="cd-m cd-olabel" style="top:' + f(on / 2 + 14 * k) + 'px;font-size:' + f(15 * k) + 'px">Orchestrator</span></div>');
    // cron card (scheduled agents)
    s.push('<div class="cd-card cd-cron" style="width:' + CW + 'px;height:' + CH + 'px"><div class="cd-chd"><b></b><span class="cd-m">Scheduled agents · cron</span><em class="cd-m">live</em></div>' +
      '<div class="cd-cbody">' + media([['img', 'cron.webp']], o.assetBase) + '</div>' + kk() + '</div>');
    // agent artifact cards
    for (i = 0; i < 7; i++) {
      s.push('<div class="cd-card cd-acard" data-i="' + i + '" style="width:' + CW + 'px;height:' + CH + 'px"><div class="cd-chd"><b></b><span class="cd-m">' + esc(CARDS[i][0]) + '</span><em class="cd-m">real output</em></div>' +
        '<div class="cd-cbody">' + media(CARDS[i][1], o.assetBase) + '</div>' + kk() + '</div>');
    }
    // daily brief
    var rows = [['Forecast check passed', 'Forecast'], ['Site update staged for approval', 'Web'], ['Outreach drafts ready', 'Outreach']];
    s.push('<div class="cd-brief" style="width:' + BW + 'px;height:' + BH + 'px">' + kk() +
      '<div class="cd-bhd"><span class="cd-m cd-bh"><b></b>Daily brief</span><span class="cd-m cd-bh2">Agent OS</span></div>' +
      '<div class="cd-btitle">3 decisions need you</div>' +
      rows.map(function (r) {
        return '<div class="cd-brow"><i class="cd-cb"><svg viewBox="0 0 24 24"><path class="cd-cbk" d="M5,12.5l4.5,4.5l9.5,-10"/></svg></i>' +
          '<span class="cd-brt">' + r[0] + '</span><span class="cd-m cd-brtag">' + r[1] + '</span></div>';
      }).join('') +
      '<div class="cd-bft"><span class="cd-m cd-btn2">Review</span><span class="cd-m cd-btn"><span class="cd-appr0">Approve</span><span class="cd-appr1">Approved</span></span></div></div>');
    // prompt
    s.push('<div class="cd-prompt" style="top:' + (L.H / 2) + 'px;font-size:' + L.prompt.size + 'px"><span class="cd-prc">&gt; </span><span class="cd-prt"></span><i class="cd-caret"></i></div>');
    // cursor
    s.push('<svg class="cd-cursor" width="40" height="48" viewBox="0 0 30 44"><path d="M1,1L1,37L10.5,28.5L17,43L23.5,40L17,26H29Z" fill="#F4F6F3" stroke="#060A12" stroke-width="2" stroke-linejoin="round"/></svg>');
    // lockup
    var F = L.fin;
    function line(cls, v, txt) { return '<div class="cd-fl cd-d ' + cls + '" style="top:' + f(v[0] - v[1] * 0.86) + 'px;font-size:' + v[1] + 'px">' + txt + '</div>'; }
    s.push('<div class="cd-final">' + line('cd-l1', F.l1, 'I EMBED WITH THE TEAM.') + line('cd-l2', F.l2, 'I SHIP THE AGENTS') + line('cd-l3', F.l3, 'THAT RUN THE WORK.') +
      '<div class="cd-fl cd-m cd-subt" style="top:' + f(F.sub[0] - F.sub[1]) + 'px;font-size:' + F.sub[1] + 'px">AI Forward-Deployed Engineer · Supply Chain</div>' +
      '<div class="cd-fl cd-ctaw" style="top:' + F.cta[0] + 'px"><a class="cd-cta cd-m" href="' + esc(o.ctaHref) + '" style="height:' + F.cta[1] + 'px;font-size:' + f(F.cta[1] * 0.27) + 'px;padding:0 ' + f(F.cta[1] * 0.45) + 'px">' +
      esc(o.ctaText) + '<svg viewBox="0 0 16 12" style="width:' + f(F.cta[1] * 0.24) + 'px"><path d="M0,6h15m-6,-6l6,6l-6,6"/></svg></a></div></div>');
    s.push('<div class="cd-scan"></div></div>');
    return s.join('');
  }

  function lineLen(l) {
    return Math.max(1, Math.hypot(+l.getAttribute('x2') - +l.getAttribute('x1'), +l.getAttribute('y2') - +l.getAttribute('y1')));
  }
  function dash(el, len) { el.style.strokeDasharray = len + ' ' + len; el.style.strokeDashoffset = len; }
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  /* ---------------- timeline ---------------- */
  function timeline(st, L, vids) {
    var g = root.gsap, q = function (c) { return st.querySelector(c); }, qa = function (c) { return Array.prototype.slice.call(st.querySelectorAll(c)); };
    var P = L._P, tl = g.timeline({ paused: true, defaults: { ease: 'power3.out', duration: 0.5 } });
    var STR = 'run the week', prt = q('.cd-prt'), prompt = q('.cd-prompt'), caret = q('.cd-caret');
    var typed = { n: 0 };
    function at(p, w, h) { return { x: p[0] - w / 2, y: p[1] - h / 2 }; }

    g.set(qa('.cd-agent,.cd-orch,.cd-acard,.cd-cron,.cd-oglow,.cd-orbit,.cd-bggrid,.cd-brain,.cd-btag,.cd-shock,.cd-fl,.cd-brow,.cd-appr1,.cd-cursor,.cd-med1,.cd-pt'), { opacity: 0 });
    g.set(q('.cd-brief'), { opacity: 0, x: L.brief[0] - BW / 2, y: L.brief[1] - BH / 2, scale: 0.7 * L.brief[2], transformOrigin: '50% 50%' });
    g.set(prompt, { xPercent: -50, yPercent: -50, left: L.W / 2, transformOrigin: '50% 50%' });
    g.set(qa('.cd-ai'), { scale: 0.4 }); g.set(q('.cd-oi'), { scale: 0.3 });
    g.set(qa('.cd-apulse,.cd-opulse'), { opacity: 0 });
    g.set(q('.cd-brain'), { scale: 0.86, transformOrigin: '50% 50%' });
    qa('.cd-spoke,.cd-beam,.cd-uplink').forEach(function (l) { dash(l, lineLen(l)); });
    qa('.cd-cbk').forEach(function (p) { dash(p, 24); });

    /* 0-2 s: type */
    tl.to(typed, { n: STR.length, duration: 1.05, ease: 'none', onUpdate: function () { prt.textContent = STR.slice(0, Math.round(typed.n)); } }, 0.35);
    tl.to(prompt, { top: L.prompt.ty, scale: L.prompt.ts, opacity: 0.55, duration: 0.6, ease: 'power3.inOut' }, 1.95);
    tl.to(q('.cd-bggrid'), { opacity: 1, duration: 1.2, ease: 'power1.out' }, 1.9);

    /* 2-3 s: orchestrator ignites */
    tl.to(q('.cd-orch'), { opacity: 1, duration: 0.25 }, 2.05);
    tl.to(q('.cd-oi'), { scale: 1, duration: 0.7, ease: 'expo.out' }, 2.05);
    tl.fromTo(q('.cd-opulse'), { opacity: 0.8, scale: 1 }, { opacity: 0, scale: 2.8, duration: 1.1, ease: 'power2.out', immediateRender: false }, 2.1);
    tl.to(q('.cd-oglow'), { opacity: 0.6, duration: 1.0 }, 2.05);
    tl.to(q('.cd-orbit'), { opacity: 1, duration: 1.0 }, 2.4);

    /* 3-5 s: second brain feeds the orchestrator; scheduled agents */
    tl.to(q('.cd-brain'), { opacity: 1, scale: 1, duration: 0.8, ease: 'power2.out' }, 2.75);
    tl.fromTo(q('.cd-btag'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4 }, 3.05);
    tl.to(q('.cd-btag'), { opacity: 0, duration: 0.25 }, 4.1);
    tl.to(q('.cd-brain'), { opacity: 0.28, scale: 0.92, duration: 0.7, ease: 'power2.inOut' }, 4.85);
    var cron = q('.cd-cron'), zs = L.zoom[2], zp = at(L.zoom, CW, CH);
    tl.fromTo(cron, { opacity: 0, x: zp.x, y: zp.y + 40, scale: zs * 0.9, transformOrigin: '50% 50%' }, { opacity: 1, y: zp.y, scale: zs, duration: 0.4, ease: 'expo.out' }, 3.4);
    tl.to(cron, { opacity: 0, scale: zs * 0.94, duration: 0.25, ease: 'power2.in' }, 4.7);
    qa('.cd-agent').forEach(function (a, i) {
      var t = 4.35 + i * 0.07;
      tl.to(qa('.cd-spoke')[i], { strokeDashoffset: 0, duration: 0.3, ease: 'power2.in' }, t - 0.15);
      tl.to(a, { opacity: 1, duration: 0.2 }, t);
      tl.to(a.querySelector('.cd-ai'), { scale: 1, duration: 0.45, ease: 'back.out(2)' }, t);
    });

    /* 5-11 s: each agent fires; its real card zooms large, then docks into the grid */
    var beams = qa('.cd-beam'), cards = qa('.cd-acard'), ds = L.dock;
    cards.forEach(function (card, i) {
      var t = T0 + i * STEP, from = at(P[i], CW, CH), slot = at(L.slots[i], CW, CH);
      tl.set(card, { zIndex: 10 + i }, t - 0.06);
      tl.to(beams[i], { strokeDashoffset: 0, duration: 0.2, ease: 'power2.in' }, t - 0.06);
      tl.to(beams[i], { opacity: 0, duration: 0.25 }, t + 0.7);
      tl.fromTo(qa('.cd-ai')[i], { scale: 1 }, { scale: 1.3, duration: 0.14, yoyo: true, repeat: 1, immediateRender: false }, t - 0.08);
      tl.fromTo(qa('.cd-apulse')[i], { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 2.4, duration: 0.7, immediateRender: false }, t - 0.06);
      tl.fromTo(card, { opacity: 0, x: from.x, y: from.y, scale: 0.08, transformOrigin: '50% 50%' },
        { opacity: 1, x: zp.x, y: zp.y, scale: zs, duration: 0.3, ease: 'expo.out' }, t);
      var m1 = card.querySelector('.cd-med1');
      if (m1) tl.to(m1, { opacity: 1, duration: 0.14, ease: 'none' }, t + 0.36);
      tl.to(card, { x: slot.x, y: slot.y, scale: ds, duration: 0.22, ease: 'power3.inOut' }, t + 0.64);
      tl.to(card.querySelector('.cd-chd'), { opacity: 0.0, duration: 0.15 }, t + 0.7);
    });

    /* 11-13.5 s: grid collapses into the daily brief; approve; shockwave */
    var bp = L.brief;
    cards.forEach(function (card, i) {
      tl.to(card, { x: bp[0] - CW / 2, y: bp[1] - CH / 2, scale: 0.05, opacity: 0, duration: 0.5, ease: 'power3.in' }, 11.05 + i * 0.03);
    });
    tl.to(q('.cd-brief'), { opacity: 1, scale: bp[2], duration: 0.6, ease: 'expo.out' }, 11.4);
    tl.to(qa('.cd-brow'), { opacity: 1, duration: 0.3, stagger: 0.1 }, 11.65);
    var ab = { x: bp[0] + (BW / 2 - 150) * bp[2], y: bp[1] + (BH / 2 - 78) * bp[2] }, cur = q('.cd-cursor'), cs = L.k * 1.3;
    g.set(cur, { x: ab.x + 220 * L.k, y: ab.y + 190 * L.k, scale: cs, transformOrigin: '0% 0%' });
    tl.to(cur, { opacity: 1, duration: 0.25 }, 11.95);
    tl.to(cur, { x: ab.x - 6, y: ab.y - 4, duration: 0.7, ease: 'power2.inOut' }, 11.95);
    tl.to(cur, { scale: cs * 0.84, duration: 0.1, yoyo: true, repeat: 1 }, 12.7);
    tl.to(q('.cd-btn'), { scale: 0.94, duration: 0.1, yoyo: true, repeat: 1 }, 12.7);
    tl.to(q('.cd-btn'), { backgroundColor: '#2FD3A0', duration: 0.2 }, 12.8);
    tl.to(q('.cd-appr0'), { opacity: 0, duration: 0.1 }, 12.8);
    tl.to(q('.cd-appr1'), { opacity: 1, duration: 0.15 }, 12.82);
    tl.to(qa('.cd-cbk'), { strokeDashoffset: 0, duration: 0.2, stagger: 0.06 }, 12.82);
    var up = q('.cd-uplink');
    tl.to(up, { strokeDashoffset: 0, duration: 0.2, ease: 'power2.in' }, 12.82);
    tl.to(up, { opacity: 0, duration: 0.35 }, 13.1);
    var t0 = 13.02, maxR = Math.hypot(Math.max(L.cx, L.W - L.cx), Math.max(L.cy, L.H - L.cy)), sh = qa('.cd-shock');
    tl.fromTo(sh[0], { opacity: 0.9, attr: { r: 10, 'stroke-width': 5 * L.k } }, { opacity: 0, attr: { r: maxR, 'stroke-width': 0.5 }, duration: 1.2, ease: 'expo.out', immediateRender: false }, t0);
    tl.fromTo(sh[1], { opacity: 0.45, attr: { r: 10, 'stroke-width': 2 * L.k } }, { opacity: 0, attr: { r: maxR * 0.8, 'stroke-width': 0.5 }, duration: 1.3, ease: 'expo.out', immediateRender: false }, t0 + 0.12);
    tl.fromTo(q('.cd-oi'), { scale: 1 }, { scale: 1.2, duration: 0.14, yoyo: true, repeat: 1, immediateRender: false }, t0);
    tl.fromTo(q('.cd-opulse'), { opacity: 0.8, scale: 1 }, { opacity: 0, scale: 2.4, duration: 0.8, immediateRender: false }, t0);
    qa('.cd-ai').forEach(function (a) {
      tl.fromTo(a, { scale: 1 }, { scale: 1.3, duration: 0.14, yoyo: true, repeat: 1, immediateRender: false }, t0 + 0.08);
      tl.fromTo(a.querySelector('.cd-acore'), { backgroundColor: '#8DB0FF' }, { backgroundColor: '#2FD3A0', duration: 0.12, immediateRender: false }, t0 + 0.08);
    });

    /* 13.5-16 s: lockup */
    // brief + cursor clear out (lift, shrink, fade) and are fully gone by 13.5 s, before the first lockup line at 13.65 s
    tl.to(q('.cd-brief'), { opacity: 0, y: '-=' + Math.round(60 * L.k), scale: bp[2] * 0.92, duration: 0.35, ease: 'power2.in' }, 13.15);
    tl.to(cur, { opacity: 0, duration: 0.25, ease: 'power2.in' }, 13.15);
    tl.set([q('.cd-brief'), cur], { visibility: 'hidden' }, 13.5);
    tl.to(prompt, { opacity: 0, duration: 0.4, ease: 'power2.in' }, 13.45);
    tl.to([q('.cd-svg .cd-net'), q('.cd-brain')].concat(qa('.cd-agent,.cd-orch')), { opacity: L.fin.dim, duration: 0.5, ease: 'power2.inOut' }, 13.5);
    var fl = qa('.cd-fl');
    tl.fromTo(fl[0], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6 }, 13.65);
    tl.fromTo(fl[1], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.65 }, 13.95);
    tl.fromTo(fl[2], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.65 }, 14.2);
    tl.fromTo(fl[3], { opacity: 0 }, { opacity: 1, duration: 0.5 }, 14.55);
    tl.fromTo(fl[4], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5 }, 14.85);
    tl.set({}, {}, DUR);

    // procedural, time-driven details (deterministic under seek)
    var pts = qa('.cd-pt'), og = q('.cd-oglow'), bw = L.brain;
    tl.eventCallback('onUpdate', function () {
      var t = tl.time();
      caret.style.opacity = t > 2.6 ? 0 : ((t > 0.35 && t < 1.4) || Math.floor(t / 0.45) % 2 === 0 ? 1 : 0);
      if (t > 3.2 && t < 13) og.style.opacity = 0.55 + 0.08 * Math.sin(t * 2.2);
      var env = t < 3.0 ? 0 : t < 3.4 ? (t - 3.0) / 0.4 : t < 5.0 ? 1 : t < 5.6 ? (5.6 - t) / 0.6 : 0;
      for (var i = 0; i < pts.length; i++) {
        var p = ((t - 3.0) * 0.85 + rnd(i)) % 1, a = rnd(i + 50) * Math.PI * 2, rr = (0.22 + 0.2 * rnd(i + 99)) * bw;
        var sx = L.cx + Math.cos(a) * rr, sy = L.cy + Math.sin(a) * rr * 0.8, e = p * p * (3 - 2 * p);
        var x = sx + (L.cx - sx) * e + Math.sin(a + 1.6) * 30 * Math.sin(Math.PI * p), y = sy + (L.cy - sy) * e;
        pts[i].style.transform = 'translate(' + f(x) + 'px,' + f(y) + 'px) scale(' + f(1.4 - p) + ')';
        pts[i].style.opacity = env > 0 ? f(env * Math.sin(Math.PI * p) * 10) / 10 : 0;
      }
      vids.forEach(function (v) { v.live(t); });
    });
    return tl;
  }

  /* ---------------- mount ---------------- */
  function mountConductor(el, opts) {
    opts = opts || {};
    var o = {
      onDone: opts.onDone || function () {},
      ctaText: opts.ctaText || 'See it run live',
      ctaHref: opts.ctaHref || '#work',
      force: !!opts.force, capture: !!opts.capture,
      assetBase: opts.assetBase || 'assets/'
    };
    var reduced = opts.reduced != null ? !!opts.reduced : !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var played = false;
    try { played = root.sessionStorage.getItem(KEY) === '1'; } catch (e) {}
    var uid = 'cd' + Math.random().toString(36).slice(2, 7);
    var api = { timeline: null }, tl, L, layoutKey, done = false, ro, vids = [], evs = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    el.classList.add('cd');
    var skipBtn = document.createElement('button');
    skipBtn.className = 'cd-skip'; skipBtn.type = 'button'; skipBtn.textContent = 'Skip intro';

    function finish(how) {
      if (done) return;
      done = true; unbind(); el.classList.add('cd-done');
      if (skipBtn.parentNode) skipBtn.parentNode.removeChild(skipBtn);
      vids.forEach(function (v) { try { v.el.pause(); } catch (e) {} });
      o.onDone({ how: how });
    }
    function skip() { var t = tl; finish('skip'); if (t) t.progress(1); }
    function onEv(e) { if (e.type === 'keydown' && (e.key === 'Tab' || e.key === 'Shift')) return; skip(); }
    function bind() { evs.forEach(function (t) { root.addEventListener(t, onEv, { passive: true, capture: true }); }); root.addEventListener('scroll', onEv, { passive: true }); }
    function unbind() { evs.forEach(function (t) { root.removeEventListener(t, onEv, { capture: true }); }); root.removeEventListener('scroll', onEv); }

    function fitStage() {
      var st = el.querySelector('.cd-stage'); if (!st) return;
      var r = el.getBoundingClientRect(), s = Math.min(r.width / L.W, r.height / L.H);
      st.style.transform = 'translate(' + f((r.width - L.W * s) / 2) + 'px,' + f((r.height - L.H * s) / 2) + 'px) scale(' + s + ')';
    }
    // video clock map: brain loops from 2.6 s; atlas plays through its card beat
    function vclock(name, t, d) {
      if (name === 'brain') return t < 2.6 ? 0 : ((t - 2.6) % d);
      var s = T0 + 4 * STEP - 0.1; return Math.max(0, Math.min(d - 0.05, t - s));
    }
    function loadAssets(st) {
      var jobs = [];
      Array.prototype.forEach.call(st.querySelectorAll('[data-src]'), function (m) {
        jobs.push(new Promise(function (res) {
          var to = setTimeout(res, 8000);
          var ok = function () { clearTimeout(to); res(); };
          if (m.tagName === 'VIDEO') { m.addEventListener('loadeddata', ok, { once: true }); m.addEventListener('error', ok, { once: true }); m.preload = 'auto'; }
          else { m.addEventListener('load', ok, { once: true }); m.addEventListener('error', ok, { once: true }); m.decoding = 'async'; }
          m.src = m.getAttribute('data-src');
          if (m.tagName === 'VIDEO') m.load();
        }));
      });
      vids = Array.prototype.map.call(st.querySelectorAll('video'), function (v) {
        var name = /brain/.test(v.getAttribute('data-src')) ? 'brain' : 'atlas';
        return {
          el: v, name: name,
          target: function (t) { return vclock(name, t, v.duration || (name === 'brain' ? 4.4 : 3.2)); },
          live: function (t) {
            if (o.capture || done) return;
            var want = this.target(t);
            if (Math.abs(v.currentTime - want) > 0.3) { try { v.currentTime = want; } catch (e) {} }
            if (v.paused && v.readyState >= 2) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
          }
        };
      });
      return Promise.all(jobs);
    }
    function seekVideos(t) {
      return Promise.all(vids.map(function (v) {
        return new Promise(function (res) {
          var want = v.target(t), el2 = v.el;
          if (el2.readyState < 1 || Math.abs(el2.currentTime - want) < 0.001) return res();
          var to = setTimeout(res, 2000);
          el2.addEventListener('seeked', function () { clearTimeout(to); res(); }, { once: true });
          el2.currentTime = want;
        });
      })).then(function () { return new Promise(function (r) { root.requestAnimationFrame(function () { root.requestAnimationFrame(r); }); }); });
    }
    function render(progress) {
      var r = el.getBoundingClientRect();
      layoutKey = pick(r.width || 1600, r.height || 1000);
      L = Object.assign({}, LAYOUTS[layoutKey]);
      el.innerHTML = build(L, o, uid);
      el.setAttribute('data-layout', layoutKey);
      var st = el.querySelector('.cd-stage');
      fitStage();
      Array.prototype.forEach.call(st.querySelectorAll('.cd-fl.cd-d,.cd-subt'), function (t) {
        var max = L.W * 0.9, fs = parseFloat(t.style.fontSize);
        t.style.right = 'auto'; var w = t.offsetWidth; t.style.right = '';
        if (w > max) { var nf = fs * max / w; t.style.fontSize = f(nf) + 'px'; t.style.top = f(parseFloat(t.style.top) + (fs - nf) * 0.86) + 'px'; }
      });
      var loaded = loadAssets(st);
      tl = timeline(st, L, vids);
      api.timeline = tl;
      if (progress != null) tl.progress(progress);
      return loaded;
    }

    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    api.ready = fontsReady.then(function () {
      var loaded = render(null);
      if (o.capture) { tl.time(0); return loaded.then(function () { return seekVideos(0); }).then(function () { return api; }); }
      if (reduced || (played && !o.force)) { tl.progress(1); finish(reduced ? 'reduced' : 'replay'); }
      else {
        try { root.sessionStorage.setItem(KEY, '1'); } catch (e) {}
        el.appendChild(skipBtn);
        skipBtn.addEventListener('click', skip);
        tl.eventCallback('onComplete', function () { finish('complete'); });
        bind();
        tl.play(0);
      }
      return api;
    }).then(function (a) {
      if (root.ResizeObserver) {
        ro = new ResizeObserver(function () {
          var r = el.getBoundingClientRect(), nk = pick(r.width, r.height);
          if (nk !== layoutKey && tl) {
            var p = tl.progress(), playing = !tl.paused();
            tl.kill(); render(p);
            if (done) tl.progress(1);
            else if (playing) { tl.eventCallback('onComplete', function () { finish('complete'); }); tl.play(); }
            if (skipBtn.parentNode !== el && !done && !o.capture) el.appendChild(skipBtn);
          } else fitStage();
        });
        ro.observe(el);
      }
      return a;
    });
    api.skip = skip;
    api.seek = function (t) { if (!tl) return Promise.resolve(); tl.time(t, false); return seekVideos(t); };
    api.destroy = function () { unbind(); if (ro) ro.disconnect(); if (tl) tl.kill(); el.innerHTML = ''; };
    return api;
  }

  root.mountConductor = mountConductor;
})(window);
