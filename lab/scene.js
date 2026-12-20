// Fig. 01: an engineering-drawing style 3D network on a real map. Line work only, no glow.
// Natural Earth coastlines (Mercator), halftone land, borders and graticule; sea lanes (solid), road corridors (dashed)
// and air arcs (dotted, lifted) in semantic colour: teal validated / amber watch / red exception.
// Wireframe vessels, trucks and aircraft, a container yard and gantry at Jebel Ali.
import * as THREE from 'three';
import { COAST, BORDER, DOTS, BOX } from './geo-data.js';

const canvas = document.getElementById('map3d');
if (canvas) {
  const STATIC = /static/.test(location.search);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: STATIC });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x060a12, 48, 112);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 200);
  const CLOUD = 0xf4f6f3, DIM = 0x3a4352, SLATE = 0x6b7688, TEAL = 0x2fd3a0, AMBER = 0x8db0ff, RED = 0xf04a3a;
  const root = new THREE.Group(); scene.add(root);
  const draws = []; // lines that draw in: { l, n, delay }

  const mat = (c, o = 1) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o });
  const dashed = (c, o, d, g) => new THREE.LineDashedMaterial({ color: c, transparent: true, opacity: o, dashSize: d, gapSize: g });

  // ---- projection: lon/lat -> map plane (Mercator, north = -z so it reads "up" on screen) ----
  const K = 1.9, LON0 = 54.5, merc = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI, M0 = merc(21);
  const G = (lon, lat, y = 0) => new THREE.Vector3((lon - LON0) * K, y, -(merc(lat) - M0) * K);

  // ---- network data (sea waypoints validated as water-only, road waypoints as land-only: tools/build-geo.py) ----
  const P = { jebel: [55.03, 25.0], dammam: [50.2, 26.5], jeddah: [39.12, 21.5], salalah: [54.0, 16.93], mumbai: [72.9, 18.95],
    riyadh: [46.72, 24.69], muscat: [58.38, 23.58], shanghai: [75.3, 8.1], rotterdam: [32.56, 29.75],
    // airports (real coordinates; air arcs fly airport to airport)
    dwc: [55.17, 24.9], bom: [72.87, 19.09], ruh: [46.7, 24.96], jedA: [39.16, 21.68], mct: [58.28, 23.59] };
  const AP = { dwc: 1, bom: 1, ruh: 1, jedA: 1, mct: 1 };
  const V = k => G(P[k][0], P[k][1]);
  const GATE = { shanghai: 1, rotterdam: 1 };
  const HORMUZ = [[58.6, 24.55], [57.05, 25.9], [56.35, 26.45], [55.6, 25.75], [55.06, 25.02]];
  const SEA = [
    { k: 'sha', to: 'jebel', c: TEAL, w: [[75.3, 8.1], [72.5, 11.0], [68.5, 15.5], [63.5, 20.5], [60.2, 23.2], ...HORMUZ] },
    { k: 'nsa', to: 'jebel', c: TEAL, w: [[72.75, 18.92], [70.5, 19.4], [66.0, 21.0], [61.0, 23.0], ...HORMUZ] },
    { k: 'rtm', to: 'jeddah', c: AMBER, w: [[32.56, 29.75], [32.75, 29.2], [33.4, 28.1], [34.3, 27.2], [36.0, 24.9], [37.5, 23.0], [38.9, 21.5]] },
    { k: 'jed', to: 'salalah', c: TEAL, w: [[38.9, 21.5], [39.8, 19.0], [41.2, 16.5], [42.4, 14.6], [43.35, 12.6], [45.0, 12.2], [48.5, 13.2], [51.5, 14.6], [54.0, 16.75]] },
    { k: 'sll', to: 'jebel', c: TEAL, w: [[54.0, 16.75], [55.6, 16.6], [57.6, 17.6], [59.3, 19.4], [60.3, 21.3], [60.3, 22.8], ...HORMUZ] },
    { k: 'dmm', to: 'dammam', c: RED, w: [[55.06, 25.02], [54.2, 25.35], [53.0, 25.75], [52.0, 26.4], [51.25, 26.75], [50.75, 26.6], [50.22, 26.5]] },
  ];
  const ROAD = [
    { k: 'dmm', to: 'dammam', w: [[55.08, 24.98], [54.65, 24.25], [53.7, 23.8], [52.4, 23.75], [51.4, 24.0], [50.9, 24.3], [49.6, 25.35], [49.95, 26.0], [50.1, 26.38]] },
    { k: 'ruh', to: 'riyadh', w: [[49.6, 25.35], [48.2, 25.0], [46.72, 24.69]] },
    { k: 'jed', to: 'jeddah', w: [[46.72, 24.69], [44.5, 23.6], [42.3, 22.6], [40.42, 21.27], [39.25, 21.52]] },
    { k: 'mct', to: 'muscat', w: [[55.08, 24.98], [55.75, 24.2], [56.45, 24.15], [57.3, 23.6], [58.1, 23.45], [58.35, 23.55]] },
  ];
  const AIR = [['dwc', 'bom', TEAL, 12], ['dwc', 'ruh', TEAL, 6.5], ['dwc', 'jedA', AMBER, 10], ['dwc', 'mct', TEAL, 3.2]];

  const routeCurve = (w, y) => new THREE.CatmullRomCurve3(w.map(([a, b]) => G(a, b, y)), false, 'catmullrom', .25);
  const routes = []; // every moving lane: { cv, c, mode, to, k }
  SEA.forEach(s => routes.push({ cv: routeCurve(s.w, .12), c: s.c, mode: 'sea', to: s.to, k: s.k }));
  ROAD.forEach(r => routes.push({ cv: routeCurve(r.w, .08), c: TEAL, mode: 'road', to: r.to, k: r.k }));
  AIR.forEach(([a, b, c, h]) => { const A = V(a), B = V(b); A.y = B.y = .3; const M = A.clone().lerp(B, .5); M.y = h; routes.push({ cv: new THREE.QuadraticBezierCurve3(A, M, B), c, mode: 'air', to: b, k: 'air-' + b }); });

  // network extent drives both camera fit and the map's soft vignette
  const fitPts = []; Object.keys(P).forEach(k => fitPts.push(V(k))); routes.forEach(r => r.cv.getPoints(24).forEach(p => fitPts.push(p)));
  let nx0 = 1e9, nx1 = -1e9, nz0 = 1e9, nz1 = -1e9; fitPts.forEach(p => { nx0 = Math.min(nx0, p.x); nx1 = Math.max(nx1, p.x); nz0 = Math.min(nz0, p.z); nz1 = Math.max(nz1, p.z); });
  const ncx = (nx0 + nx1) / 2, ncz = (nz0 + nz1) / 2, nhx = (nx1 - nx0) / 2 + 4, nhz = (nz1 - nz0) / 2 + 4;
  const fall = (x, z) => { const d = Math.hypot((x - ncx) / nhx, (z - ncz) / nhz); return Math.max(0, Math.min(1, 1 - (d - .92) / .5)); };
  const J = V('jebel');

  // ---- map layers (one draw call each) ----
  // graticule every 5 degrees, replaces the abstract survey grid
  { const pos = [], col = []; const seg = (a, b) => { pos.push(a.x, 0, a.z, b.x, 0, b.z); col.push(1, 1, 1, fall(a.x, a.z), 1, 1, 1, fall(b.x, b.z)); };
    for (let lo = Math.ceil(BOX[0] / 5) * 5; lo <= BOX[1]; lo += 5) for (let la = BOX[2]; la < BOX[3]; la += 1) seg(G(lo, la), G(lo, la + 1));
    for (let la = Math.ceil(BOX[2] / 5) * 5; la <= BOX[3]; la += 5) for (let lo = BOX[0]; lo < BOX[1]; lo += 1) seg(G(lo, la), G(lo + 1, la));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    const m = mat(DIM, .55); m.vertexColors = true; root.add(new THREE.LineSegments(g, m)); }
  // halftone land: deterministic jitter in alpha gives the printed-map texture
  const dotMat = new THREE.PointsMaterial({ color: CLOUD, size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0, vertexColors: true, depthWrite: false });
  { const n = DOTS.length / 2, pos = new Float32Array(n * 3), col = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const v = G(DOTS[i * 2], DOTS[i * 2 + 1]); pos.set([v.x, 0, v.z], i * 3); const h = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; col.set([1, 1, 1, fall(v.x, v.z) * (.55 + .45 * h)], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    root.add(new THREE.Points(g, dotMat)); }
  // coastlines + borders: segments sorted by distance from Jebel Ali so the map draws outward from the hub
  const ripples = [];
  function rippleLayer(lines, y, material, delay) {
    const segs = [];
    for (const L of lines) for (let i = 0; i < L.length - 2; i += 2) { const a = G(L[i], L[i + 1], y), b = G(L[i + 2], L[i + 3], y); segs.push([Math.hypot((a.x + b.x) / 2 - J.x, (a.z + b.z) / 2 - J.z), a, b]); }
    segs.sort((p, q) => p[0] - q[0]);
    const pos = new Float32Array(segs.length * 6), col = new Float32Array(segs.length * 8);
    segs.forEach(([, a, b], i) => { pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6); col.set([1, 1, 1, fall(a.x, a.z), 1, 1, 1, fall(b.x, b.z)], i * 8); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    material.vertexColors = true; const l = new THREE.LineSegments(g, material); if (material.isLineDashedMaterial) l.computeLineDistances();
    g.setDrawRange(0, 0); root.add(l); ripples.push({ g, d: segs.map(s => s[0]), dmax: segs.length ? segs[segs.length - 1][0] : 1, delay }); return l;
  }
  rippleLayer(BORDER, .02, dashed(SLATE, .5, .45, .35), .25);
  rippleLayer(COAST, 0, mat(CLOUD, .8), 0);
  rippleLayer(COAST, .7, mat(CLOUD, .2), .12); // raised contour duplicate for depth

  function poly(pts, c, o, closed = true, y = 0, delay = 0) {
    const v = pts.map(([x, z]) => new THREE.Vector3(x, y, z)); if (closed) v.push(v[0].clone());
    const g = new THREE.BufferGeometry().setFromPoints(v); const l = new THREE.Line(g, mat(c, o));
    g.setDrawRange(0, 0); draws.push({ l, n: v.length, delay }); root.add(l); return l;
  }
  // port markers: small crosses + square; gateways (off-frame origins) are lighter
  Object.keys(P).forEach((k, i) => {
    const p = V(k), s = k === 'jebel' ? 1.0 : GATE[k] ? .4 : .5, d = .9 + i * .05;
    if (AP[k]) { const a = .55; poly([[p.x, p.z - a], [p.x + a, p.z], [p.x, p.z + a], [p.x - a, p.z]], CLOUD, .85, true, .05, d); return; }
    poly([[p.x - s, p.z - s], [p.x + s, p.z - s], [p.x + s, p.z + s], [p.x - s, p.z + s]], k === 'jebel' ? AMBER : CLOUD, GATE[k] ? .6 : 1, true, 0, d);
    poly([[p.x - s * 2, p.z], [p.x + s * 2, p.z]], CLOUD, .5, false, 0, d); poly([[p.x, p.z - s * 2], [p.x, p.z + s * 2]], CLOUD, .5, false, 0, d);
  });

  // ---- lanes: sea solid, road dashed, air dotted + ground shadow ----
  let redLane = null;
  routes.forEach((r, i) => {
    const pts = r.cv.getPoints(r.mode === 'air' ? 140 : 220); r.pts = pts;
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const m = r.mode === 'sea' ? mat(r.c, .9) : r.mode === 'road' ? dashed(r.c, .75, .38, .26) : dashed(r.c, .85, .14, .3);
    const l = new THREE.Line(g, m); if (r.mode !== 'sea') l.computeLineDistances();
    g.setDrawRange(0, 0); draws.push({ l, n: pts.length, delay: 1.0 + i * .06 }); root.add(l); r.line = l;
    if (r.mode === 'sea' && r.c === RED) redLane = l;
    if (r.mode !== 'road') { // shadow on the plane (sea: a faint wake; air: the ground track)
      const sg = new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(p.x, 0, p.z)));
      const sl = new THREE.Line(sg, dashed(r.c, r.mode === 'air' ? .22 : .3, .6, .6)); sl.computeLineDistances(); root.add(sl);
    }
  });

  // ---- wireframe vehicles (geometries cached and shared) ----
  const wboxG = new Map();
  function wbox(w, h, d, c, o = 1) { const key = w + '|' + h + '|' + d; if (!wboxG.has(key)) wboxG.set(key, new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d))); return new THREE.LineSegments(wboxG.get(key), mat(c, o)); }
  const movers = [];
  function ship(c) { const g = new THREE.Group(); g.add(wbox(2.0, .36, .64, CLOUD)); for (let k = 0; k < 4; k++) { const b = wbox(.36, .28, .46, c, .9); b.position.set(-.62 + k * .41, .34, 0); g.add(b); } g.scale.setScalar(.85); return g; }
  function truck(c) { const g = new THREE.Group(); const tr = wbox(.95, .34, .38, CLOUD, .85); tr.position.set(-.18, .22, 0); g.add(tr); const cab = wbox(.3, .3, .36, c); cab.position.set(.48, .2, 0); g.add(cab); return g; }
  const planeG = new THREE.BufferGeometry().setFromPoints([[0, 0, .65], [0, 0, -.6], [-.68, 0, -.12], [0, 0, .22], [0, 0, .22], [.68, 0, -.12], [-.24, 0, -.58], [.24, 0, -.58], [0, 0, -.45], [0, .22, -.6]].map(p => new THREE.Vector3(...p)));
  function plane() { const g = new THREE.Group(); g.add(new THREE.LineSegments(planeG, mat(CLOUD, .95))); return g; }
  routes.forEach((r, i) => {
    const n = r.mode === 'air' ? 1 : 2;
    for (let j = 0; j < n; j++) {
      const g = r.mode === 'sea' ? ship(r.c) : r.mode === 'road' ? truck(r.c) : plane();
      root.add(g); movers.push({ g, cv: r.cv, t: (j * .5 + i * .17) % 1, sp: (r.mode === 'air' ? .055 : r.mode === 'road' ? .05 : .02) + (i % 3) * .005, mode: r.mode });
    }
  });
  // decision convoy: extra trucks that only run once the switch to road is taken
  const roadDmm = routes.find(r => r.mode === 'road' && r.k === 'dmm');
  const convoy = [0, .07, .14].map(o => { const g = truck(TEAL); g.visible = false; root.add(g); return { g, cv: roadDmm.cv, t: -o, o }; });

  // container yard at Jebel Ali (sits on the land side, south-east of the quay)
  const yard = new THREE.Group();
  for (let r = 0; r < 6; r++) for (let c2 = 0; c2 < 3; c2++) {
    const h = 1 + ((r * 3 + c2) % 3);
    const b = wbox(.8, .45 * h, 1.4, (r + c2) % 5 === 0 ? AMBER : CLOUD, .75);
    b.position.set(2 + r * 1, .225 * h, -2 + c2 * 1.7); yard.add(b);
  }
  yard.scale.setScalar(.55); yard.position.set(J.x + .3, 0, J.z + 1.9); root.add(yard);
  // gantry crane
  const crane = new THREE.Group();
  [[-1, -1.2], [-1, 1.2], [1, -1.2], [1, 1.2]].forEach(([x, z]) => { const l = wbox(.12, 5, .12, AMBER); l.position.set(x, 2.5, z); crane.add(l); });
  const beam = wbox(2.3, .2, 3, AMBER); beam.position.y = 5; crane.add(beam);
  const boom = wbox(6, .15, .3, AMBER); boom.position.set(-2.5, 5.1, 0); crane.add(boom);
  const trolley = wbox(.5, .3, .5, CLOUD); crane.add(trolley);
  const cable = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, -1, 0)]), mat(CLOUD, .6)); crane.add(cable);
  crane.scale.setScalar(.6); crane.position.set(J.x + .2, 0, J.z + 1.2); root.add(crane);

  // packets on sea and air lanes (shared geometry + one material per colour)
  const pkG = new THREE.BoxGeometry(.26, .26, .26), pkM = {};
  const pk = [];
  routes.forEach((r, li) => { if (r.mode === 'road') return; pkM[r.c] = pkM[r.c] || new THREE.MeshBasicMaterial({ color: r.c });
    const n = r.mode === 'air' ? 2 : 3; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(pkG, pkM[r.c]); root.add(m); pk.push({ m, li, cv: r.cv, t: i / n, sp: r.mode === 'air' ? .1 : .06 }); } });

  // ===== signal pulses, port rings, labels, exception -> decision cycle, pointer probe =====
  const pulses = routes.map((r, i) => {
    const g = new THREE.BufferGeometry().setFromPoints(r.pts);
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: r.c === TEAL ? 0x7ff3e6 : r.c, transparent: true, opacity: 0 }));
    l.renderOrder = 2; root.add(l); return { l, g, n: r.pts.length, t: (i * .23) % 1, sp: (r.mode === 'air' ? .24 : .15) + (i % 3) * .03 };
  });
  // ring pool (arrival / alert / probe rings) - one shared circle geometry
  const circ = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2; circ.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); }
  const circG = new THREE.BufferGeometry().setFromPoints(circ);
  const rings = Array.from({ length: 18 }, () => { const m = new THREE.Line(circG, new THREE.LineBasicMaterial({ color: TEAL, transparent: true, opacity: 0 })); m.visible = false; root.add(m); return { m, life: 0, dur: 1, max: 3 }; });
  function ring(pos, color, max = 3, dur = 1.4) { const r = rings.find(r => r.life <= 0) || rings[0]; r.m.material.color.setHex(color); r.m.position.set(pos.x, .05, pos.z); r.life = dur; r.dur = dur; r.max = max; r.m.visible = true; }
  const lastRing = {};
  // HTML port labels in mono, projected from 3D (sit behind the copy, never block clicks)
  const labelLayer = document.createElement('div'); labelLayer.className = 'map-labels'; labelLayer.setAttribute('aria-hidden', 'true'); canvas.after(labelLayer);
  // label layers, in placement priority: hub, seaports, airports, chokepoints, gateways, road hubs, water bodies, countries
  const PL = '\u2708\uFE0E ';
  const LBL = [
    ['jebel', 'hub', 'Jebel Ali · JEA  ' + PL + 'DWC'], ['dammam', 'port', 'Dammam · DMM'], ['jeddah', 'port', 'Jeddah Islamic Port · JED'], ['salalah', 'port', 'Salalah · SLL'], ['mumbai', 'port', 'Nhava Sheva · NSA'],
    ['bom', 'ap', PL + 'BOM Mumbai'], ['ruh', 'ap', PL + 'RUH King Khalid'], ['jedA', 'ap', PL + 'JED King Abdulaziz'], ['mct', 'ap', PL + 'MCT Muscat'],
    [[56.45, 26.62], 'choke', 'Strait of Hormuz'], [[43.4, 12.55], 'choke', 'Bab el-Mandeb'], [[32.45, 30.35], 'choke', 'Suez Canal'],
    ['shanghai', 'gate', 'To Shanghai ↘ via Malacca'], ['rotterdam', 'gate', 'To Rotterdam ↖'],
    ['riyadh', 'road', 'Riyadh dry port'],
    [[50.4, 28.1], 'sea', 'Arabian Gulf'], [[59.3, 25.0], 'sea', 'Gulf of Oman'], [[37.3, 23.0], 'sea', 'Red Sea'], [[48.2, 12.75], 'sea', 'Gulf of Aden'], [[63.5, 15.5], 'sea', 'Arabian Sea'],
    [[45.0, 21.2], 'land', 'Saudi Arabia'], [[56.4, 20.6], 'land', 'Oman'], [[47.5, 15.6], 'land', 'Yemen'], [[56.5, 29.4], 'land', 'Iran'], [[76.0, 21.8], 'land', 'India'], [[30.8, 26.4], 'land', 'Egypt'],
  ];
  const labels = LBL.map(([k, cls, txt]) => { const e = document.createElement('span'); e.textContent = txt; e.className = cls; labelLayer.appendChild(e);
    const geo = Array.isArray(k); return { k: geo ? txt : k, e, cls, c: cls === 'sea' || cls === 'land', pick: !geo, p: geo ? G(k[0], k[1]) : V(k), w: 0 }; });
  addEventListener('resize', () => labels.forEach(L => L.w = 0));
  // chokepoint markers: slow dashed amber rings on the straits
  const chokeG = new THREE.BufferGeometry().setFromPoints(circ.map(v => v.clone().multiplyScalar(1.5)));
  const chokes = labels.filter(L => L.cls === 'choke').map(L => { const m = new THREE.Line(chokeG, dashed(AMBER, 0, .22, .22)); m.computeLineDistances(); m.position.set(L.p.x, .06, L.p.z); root.add(m); return m; });
  const status = document.createElement('div'); status.className = 'map-status'; status.setAttribute('aria-hidden', 'true');
  status.innerHTML = '<i></i><b>Signal</b><span>Lanes nominal</span>'; canvas.after(status);
  const modes = document.createElement('div'); modes.className = 'map-modes'; modes.setAttribute('aria-hidden', 'true');
  modes.innerHTML = '<span><i class="m-sea"></i>Sea</span><span><i class="m-road"></i>Road</span><span><i class="m-air"></i>Air</span><span class="m-hint">' + (matchMedia('(pointer:fine)').matches ? 'Hover a port to explore' : 'Tap the map<span class="m-x"> to explore</span>') + '</span>'; status.after(modes);
  const setStatus = (cls, b, t) => { status.className = 'map-status in ' + cls; status.querySelector('b').textContent = b; status.querySelector('span').textContent = t; };
  // exception -> decision: the Gulf sea lane to DMM flares (berth congestion), the road corridor through the Saudi border
  // lights up as the decision, a convoy runs it, then the sea lane recovers
  const D = V('dammam');
  const reroute = new THREE.Line(new THREE.BufferGeometry().setFromPoints(roadDmm.pts.map(p => new THREE.Vector3(p.x, .16, p.z))), new THREE.LineBasicMaterial({ color: TEAL, transparent: true, opacity: .95 }));
  const rN = roadDmm.pts.length; reroute.geometry.setDrawRange(0, 0); reroute.renderOrder = 3; root.add(reroute);
  const CYCLE = 12; let lastPhase = '';
  // pointer probe: nearest port to the cursor lights up
  const ray = new THREE.Raycaster(), plane0 = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2(9, 9);
  let probe = null, probeCool = 0;
  const FINE = matchMedia('(pointer:fine)').matches, ptr = { x: -1, y: -1 }; let tapT = 0;
  const aim = e => { const r = canvas.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ndc.set(ptr.x / r.width * 2 - 1, -(ptr.y / r.height) * 2 + 1); };
  if (FINE && !RM) { addEventListener('pointermove', aim, { passive: true }); document.documentElement.addEventListener('pointerleave', () => ndc.set(9, 9)); }
  // touch: tap the map to zoom into a place, it eases back out after a few seconds
  if (!FINE && !RM) addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('a,button,input,textarea,dialog')) return; aim(e); tapT = 5; }, { passive: true });
  // hover-to-explore: focus place, smoothed zoom + pan anchor
  let foc = null, focT = 0, zc = 1, fr = null; const focP = new THREE.Vector3(J.x, 0, J.z), camP = new THREE.Vector3();
  const tmp = new THREE.Vector3(), q = new THREE.Vector3(), q2 = new THREE.Vector3();
  // keep-out zones: labels never sit on the headline, copy, CTAs or the photo card
  let zones = [], zoneT = 0; const ZSEL = '.hero .display .l > span,.hero .lede,.hero .actions,.hero .label,.hero-creative,.type-hook,.legend,.hero-foot,.top,.map-status,.map-modes';
  const refreshZones = () => { const c = canvas.getBoundingClientRect(); zones = [...document.querySelectorAll(ZSEL)].map(e => { const r = e.getBoundingClientRect(); return [r.left - c.left - 14, r.top - c.top - 14, r.right - c.left + 14, r.bottom - c.top + 14]; }).filter(z => z[2] - z[0] > 4); };

  // camera: isometric-ish orthographic; panoramic Suez -> Malacca reads left to right, slight yaw keeps the 3D depth
  let zoom = 1;
  const look = new THREE.Vector3(ncx, 0, ncz); const base = look.clone().add(new THREE.Vector3(8, 46, 28));
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false);
    root.position.set(0, 0, 0); cam.position.copy(base); cam.lookAt(look); cam.updateMatrixWorld(); root.updateMatrixWorld();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const v = new THREE.Vector3();
    fitPts.forEach(p => { v.copy(p); root.localToWorld(v); v.applyMatrix4(cam.matrixWorldInverse); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
    // desktop: frame the network in the open space right of the headline; mobile: a full-width band above the copy
    const mob = w < 900; let padL, padR, padT, padB;
    if (mob) { const top = 84, bandH = Math.min(w * .78, 360); padL = .04; padR = .04; padT = top / h; padB = Math.max(0, 1 - (top + bandH) / h); }
    else { const d = document.querySelector('.hero .display'), cr = canvas.getBoundingClientRect(); const right = d ? (d.getBoundingClientRect().right - cr.left) / w : .55;
      padL = Math.min(.5, Math.max(.36, right - .13)); padR = .025; padT = .13; padB = .16; }
    const availW = 1 - padL - padR, availH = 1 - padT - padB;
    const k = Math.max((x1 - x0) / (availW * w), (y1 - y0) / (availH * h)); // world units per pixel
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    cam.left = cx - k * w * (padL + availW / 2); cam.right = cam.left + k * w; cam.top = cy + k * h * (padT + availH / 2); cam.bottom = cam.top - k * h;
    cam.updateProjectionMatrix(); zoom = 1; fr = { l: cam.left, r: cam.right, t: cam.top, b: cam.bottom };
  }
  addEventListener('resize', resize); resize();
  if (document.fonts) document.fonts.ready.then(resize); addEventListener('load', resize);
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (matchMedia('(pointer:fine)').matches && !RM) addEventListener('pointermove', e => { mouse.tx = (e.clientX / innerWidth - .5); mouse.ty = (e.clientY / innerHeight - .5); });
  let sp = 0; addEventListener('scroll', () => { sp = Math.min(1, scrollY / innerHeight); }, { passive: true });

  // vehicles ride their curve; air banks with the arc, ground vehicles stay flat
  const place = (g, cv, t, mode) => { cv.getPointAt(t, q); cv.getPointAt(Math.min(.999, t + .01), q2);
    if (mode === 'air') { g.position.copy(q); if (q2.distanceToSquared(q) < 1e-6) q2.add(q.clone().sub(cv.getPointAt(.98))); g.lookAt(q2); }
    else { g.position.set(q.x, mode === 'sea' ? .2 : .1, q.z); g.lookAt(q2.x, g.position.y, q2.z); g.rotateY(-Math.PI / 2); } };
  const lower = (a, x) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < x) lo = m + 1; else hi = m; } return lo; };

  let visible = true; new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(canvas);
  const clock = new THREE.Clock(); let t = 0, drawT = STATIC || RM ? 99 : 0;
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), .05); t += dt; drawT += dt;
    // map draws outward from the hub, then markers, then lanes (E1)
    ripples.forEach(r => { const p = Math.min(1, Math.max(0, (drawT - r.delay) / 1.7)), e = 1 - Math.pow(1 - p, 2.4); r.g.setDrawRange(0, p >= 1 ? r.d.length * 2 : lower(r.d, e * r.dmax) * 2); });
    dotMat.opacity = .24 * Math.min(1, Math.max(0, (drawT - .3) / 1.4));
    draws.forEach(d => { const p = Math.min(1, Math.max(0, (drawT - d.delay) / 1.4)); const e = 1 - Math.pow(1 - p, 3); d.l.geometry.setDrawRange(0, Math.ceil(d.n * e)); });
    mouse.x += (mouse.tx - mouse.x) * .05; mouse.y += (mouse.ty - mouse.y) * .05;
    const e3 = sp * sp * (3 - 2 * sp), sway = RM || STATIC ? 0 : Math.sin(t * .07) * 2.2;
    cam.position.set(base.x + mouse.x * 1.6 + sway * .5 - e3 * 14, base.y + mouse.y * 1.2 + e3 * 14, base.z - mouse.x * 1.6 - e3 * 9);
    cam.lookAt(look.x, look.y - sp * 2, look.z);
    // zoom toward the focused place: it stays put on screen while the map expands around it
    { const ease = 1 - Math.exp(-dt * 3.2); zc += ((foc && sp < .05 ? (FINE ? 1.65 : 1.6) : 1) - zc) * ease; if (foc) focP.lerp(foc.p, 1 - Math.exp(-dt * 5));
      if (fr) { cam.updateMatrixWorld(); camP.copy(focP).applyMatrix4(cam.matrixWorldInverse); const k2 = 1 - 1 / zc, ox = (camP.x - (fr.l + fr.r) / 2) * k2, oy = (camP.y - (fr.t + fr.b) / 2) * k2;
        cam.left = fr.l + ox; cam.right = fr.r + ox; cam.top = fr.t + oy; cam.bottom = fr.b + oy; cam.zoom = zc; cam.updateProjectionMatrix(); } }
    const live = drawT > 1.8, go = live && !RM ? 1 : 0;
    movers.forEach(s => { s.t = (s.t + s.sp * dt * go) % 1; s.g.visible = live; place(s.g, s.cv, s.t, s.mode); });
    pk.forEach(p => { p.t = (p.t + dt * p.sp * go) % 1; p.cv.getPointAt(p.t, p.m.position); p.m.visible = live; });
    const tx = -2.5 + (Math.sin(t * .6) * .5 + .5) * 4; trolley.position.set(tx - 2.5, 4.85, 0);
    const drop = 1.2 + (Math.sin(t * 1.2) * .5 + .5) * 2.2; cable.position.set(tx - 2.5, 4.7, 0); cable.scale.y = drop;
    if (go) {
      // pulses
      pulses.forEach(p => { p.t = (p.t + p.sp * dt) % 1.35; const head = Math.min(1, p.t), len = 24, st = Math.max(0, Math.floor(head * p.n) - len);
        p.g.setDrawRange(st, Math.min(len, Math.floor(head * p.n) - st)); p.l.material.opacity = p.t < 1 ? .95 : 0; });
      // arrival rings when packets complete a lane (per-port cooldown)
      pk.forEach(p => { if (p.t < p.lastT) { const r = routes[p.li], k = r.to; if (!lastRing[k] || t - lastRing[k] > 2.2) { lastRing[k] = t; ring(V(k), r.c, k === 'jebel' ? 4.4 : 3, 1.8); } } p.lastT = p.t; });
      // exception -> decision cycle
      const c = (t - 2) % CYCLE; const phase = t < 2 ? 'idle' : c < 2.6 ? 'alert' : c < 6.4 ? 'decide' : c < 10.2 ? 'resolved' : 'reset';
      if (phase !== lastPhase) { lastPhase = phase;
        if (phase === 'alert') { setStatus('alert', 'Exception', 'DMM · berth congestion'); ring(D, RED, 4.6, 1.3); setTimeout(() => ring(D, RED, 4.6, 1.3), 600); setTimeout(() => ring(D, RED, 4.6, 1.3), 1200); }
        if (phase === 'decide') { setStatus('decide', 'Decision', 'Switch to road · JEA→DMM'); ring(J, AMBER, 3.6, 1.4); convoy.forEach(v => v.t = -v.o); }
        if (phase === 'resolved') { setStatus('ok', 'Resolved', 'Flow restored'); ring(D, TEAL, 4.2, 1.8); ring(J, TEAL, 3.2, 1.6); }
        if (phase === 'reset' || phase === 'idle') setStatus('', 'Signal', 'Lanes nominal');
      }
      const rp = phase === 'decide' ? Math.min(1, (c - 2.6) / 1.5) : phase === 'resolved' ? 1 : 0;
      reroute.geometry.setDrawRange(0, Math.ceil(rN * (1 - Math.pow(1 - rp, 3))));
      reroute.material.opacity = phase === 'resolved' ? Math.max(0, 1 - (c - 9.2)) * .95 : .95;
      convoy.forEach(v => { const on = (phase === 'decide' && rp > .35) || phase === 'resolved'; if (on) v.t = Math.min(.999, v.t + dt * .085); v.g.visible = on && v.t > 0 && v.t < .999; if (v.g.visible) place(v.g, v.cv, v.t, 'road'); });
      if (redLane) redLane.material.opacity = phase === 'alert' ? .55 + .45 * Math.abs(Math.sin(t * 9)) : phase === 'decide' ? .22 : phase === 'resolved' ? .22 + .68 * Math.min(1, (c - 6.4) / 3) : .9;
      // pointer probe
      if (tapT > 0) { tapT -= dt; if (tapT <= 0) ndc.set(9, 9); }
      probeCool -= dt; focT -= dt;
      const overText = zones.some(z => ptr.x > z[0] && ptr.x < z[2] && ptr.y > z[1] && ptr.y < z[3]);
      if (ndc.x < 2 && !overText && sp < .05) { ray.setFromCamera(ndc, cam); if (ray.ray.intersectPlane(plane0, hit)) { root.worldToLocal(hit);
        const th = 6.5 / Math.sqrt(zc); let best = null, bd = th; labels.forEach(L => { const d = L.p.distanceTo(hit); if (d < bd) { bd = d; best = L; } });
        if (best) { if (best !== foc && probeCool <= 0 && best.pick) { ring(best.p, AMBER, 2.4, 1.1); probeCool = .5; } foc = best; focT = .9; }
        else if (foc && foc.p.distanceTo(hit) < th * 2.2) focT = Math.max(focT, .3); } }
      if (focT <= 0) foc = null; probe = foc;
    }
    chokes.forEach((m, i) => { m.material.opacity = .7 * Math.min(1, Math.max(0, (drawT - 1.2) / 1)) * (RM ? 1 : .75 + .25 * Math.sin(t * 1.6 + i)); if (!RM) m.rotation.y += dt * .25; });
    // rings
    rings.forEach(r => { if (r.life <= 0) return; r.life -= dt; const k = 1 - r.life / r.dur; const s2 = .4 + k * r.max; r.m.scale.set(s2, 1, s2); r.m.material.opacity = (1 - k) * .9; if (r.life <= 0) r.m.visible = false; });
    // labels follow their ports on screen
    if (drawT > 1.3) { const w = canvas.clientWidth, h = canvas.clientHeight;
      zoneT -= dt; if (zoneT <= 0) { refreshZones(); zoneT = .5; }
      const placed = [];
      labels.forEach(L => { tmp.copy(L.p); root.localToWorld(tmp); tmp.project(cam); const x = (tmp.x * .5 + .5) * w, y = (-tmp.y * .5 + .5) * h;
        if (!L.w) L.w = L.e.offsetWidth || 0;
        let b = null, dy = 0;
        if (L.w) for (const o of [0, 13, -13, 26]) { const yy = y + o;
          const c = L.c ? [x - L.w / 2 - 4, yy - 10, x + L.w / 2 + 4, yy + 10] : [x - 2, yy - 26, x + L.w + 14, yy - 8];
          if (!placed.some(p => c[0] < p[2] && c[2] > p[0] && c[1] < p[3] && c[3] > p[1])) { b = c; dy = o; break; } }
        const near = foc && zc > 1.15 && L.p.distanceTo(focP) < 10.5;
        const blocked = !near || !b || b[0] < 4 || b[2] > w - 4 || b[1] < 56 || zones.some(z => b[0] < z[2] && b[2] > z[0] && b[1] < z[3] && b[3] > z[1]);
        if (!blocked) placed.push(b); L.e.classList.toggle('hide', blocked);
        L.e.style.transform = `translate(${x.toFixed(1)}px,${(y + dy).toFixed(1)}px)`; L.e.classList.toggle('on', L === probe); L.e.classList.toggle('alert', L.k === 'dammam' && lastPhase === 'alert'); });
      labelLayer.classList.add('in'); status.classList.add('in'); modes.classList.add('in'); }
    renderer.render(scene, cam);
  }
  if (/qa/.test(location.search)) window.__geoPt = name => { const L = labels.find(l => l.k === name || l.e.textContent === name); if (!L) return null; tmp.copy(L.p).project(cam); const r = canvas.getBoundingClientRect(); return [r.left + (tmp.x * .5 + .5) * r.width, r.top + (-tmp.y * .5 + .5) * r.height]; };
  frame();
}
