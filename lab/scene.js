// Fig. 01: an engineering-drawing style 3D network on a real map. Line work only, no glow.
// Natural Earth coastlines (Mercator), halftone land, borders and graticule; sea lanes (solid), road corridors (dashed)
// and air arcs (dotted, lifted) in semantic colour: teal validated / amber watch / red exception.
// Wireframe vessels, trucks and aircraft; seaport, airport and dry-port models that rise as you reach them.
// Two ways to travel: the cursor moves you across the overview map and pulls you into the nearest port;
// scrolling pins the hero and carries one shipment along nine stops, by sea, road and air.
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

  // ---- port models: hidden-line solids (dark fill + edges), merged to a few draw calls per place ----
  const fillM = new THREE.MeshBasicMaterial({ color: 0x0b1220, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 });
  const edgeM = { c: mat(CLOUD, .8), d: mat(SLATE, .8), t: mat(TEAL, .95), b: mat(AMBER, .95) };
  function kit() {
    const F = [], L = { c: [], d: [], t: [], b: [] };
    const k = {
      seg(c, ...p) { for (let i = 0; i < p.length - 1; i++) L[c].push(...p[i], ...p[i + 1]); return k; },
      flat(poly, y, c) { for (let i = 1; i < poly.length - 1; i++) [poly[0], poly[i], poly[i + 1]].forEach(([x, z]) => F.push(x, y, z)); if (c) k.seg(c, ...poly.map(([x, z]) => [x, y, z]), [poly[0][0], y, poly[0][1]]); return k; },
      prism(poly, y0, y1, c, top = 1) { const n = poly.length;
        for (let i = 0; i < n; i++) { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % n], tx = a => a * top;
          F.push(ax, y0, az, bx, y0, bz, tx(bx), y1, tx(bz), ax, y0, az, tx(bx), y1, tx(bz), tx(ax), y1, tx(az)); k.seg(c, [ax, y0, az], [bx, y0, bz]); k.seg(c, [ax, y0, az], [tx(ax), y1, tx(az)]); }
        return k.flat(poly.map(([x, z]) => [x * top, z * top]), y1, c); },
      box(x, y, z, w, h, d, c) { return k.prism([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], y, y + h, c); },
      build() { const g = new THREE.Group(); const bg = a => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return b; };
        if (F.length) g.add(new THREE.Mesh(bg(F), fillM)); Object.keys(L).forEach(c => { if (L[c].length) g.add(new THREE.LineSegments(bg(L[c]), edgeM[c])); }); return g; } };
    return k;
  }
  const rnd = n => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
  function hull(k, x, z, len, w, c, seed) { // berthed box ship, bow towards +x
    const a = x - len / 2, b = x + len / 2, h = w / 2;
    k.prism([[a, z - h], [b - w * .9, z - h], [b, z], [b - w * .9, z + h], [a, z + h]], 0, .2, 'c');
    k.box(a + .22, .2, z, .2, .42, w * .8, 'c');
    for (let i = 0; i < Math.floor((len - 1) / .3); i++) k.box(a + .52 + i * .3, .2, z, .25, .12 + .1 * Math.floor(rnd(seed + i) * 3), w * .82, i % 3 === 0 ? 'b' : i % 3 === 1 ? 't' : 'c');
  }
  // local axes: quay runs along x, open water is -z, land is +z
  function seaport(seed, bays = 6) {
    const k = kit(); k.box(0, 0, 1.0, 4.6, .07, 1.9, 'c');
    [-1.45, -.1, 1.25].forEach(x => { // ship-to-shore cranes, booms out over the vessel
      [[-.2, .2], [.2, .2], [-.2, .62], [.2, .62]].forEach(([dx, z]) => k.box(x + dx, .07, z, .05, 1.0, .05, 'b'));
      k.box(x, 1.07, .41, .46, .07, .5, 'b'); k.box(x, 1.16, -.18, .1, .06, 1.9, 'b'); k.seg('b', [x, 1.14, .2], [x, 1.62, .3], [x, 1.22, -1.1]); k.seg('b', [x, 1.62, .3], [x, 1.22, .75]);
    });
    for (let r = 0; r < 3; r++) for (let c = 0; c < bays * 2; c++) { const n = seed + r * 17 + c, h = Math.floor(rnd(n) * 4); if (h) k.box(-2.02 + c * (4.04 / (bays * 2 - 1)), .07, 1.02 + r * .34, .27, .13 * h, .22, rnd(n + 5) > .8 ? 'b' : rnd(n + 9) > .72 ? 't' : 'd'); }
    hull(k, .1, -.42, 3.1, .5, 'c', seed);
    for (let i = 0; i < 6; i++) [-.42, .42].forEach(x => k.seg('t', [2.5 + i * .5, .02, -1.0 + x - i * .28], [2.62 + i * .5, .02, -1.07 + x - i * .28])); // buoyed channel
    return k.build();
  }
  const craftPlane = (k, x, y, z, s, c) => { // nose towards +z
    const P2 = a => a.map(([px, pz]) => [x + px * s, z + pz * s]);
    k.prism(P2([[-.06, -.55], [.06, -.55], [.08, .35], [0, .62], [-.08, .35]]), y, y + .13 * s, c);
    k.flat(P2([[.06, .2], [.72, -.12], [.72, -.24], [.06, -.06]]), y + .05 * s, c); k.flat(P2([[-.06, .2], [-.72, -.12], [-.72, -.24], [-.06, -.06]]), y + .05 * s, c);
    k.flat(P2([[0, -.38], [.26, -.54], [.26, -.62], [0, -.55], [-.26, -.62], [-.26, -.54]]), y + .1 * s, c);
    k.seg(c, [x, y + .13 * s, z - .3 * s], [x, y + .38 * s, z - .58 * s], [x, y + .13 * s, z - .55 * s]); };
  // local axes: runway along x, terminal on +z
  function airport(seed) {
    const k = kit(); const R = 2.5; k.flat([[-R, -.2], [R, -.2], [R, .2], [-R, .2]], .02, 'c');
    for (let x = -R + .55; x < R - .5; x += .36) k.seg('c', [x, .03, 0], [x + .18, .03, 0]);
    [-1, 1].forEach(s => { for (let i = -2; i <= 2; i++) k.seg('c', [s * (R - .1), .03, i * .07], [s * (R - .36), .03, i * .07]); for (let i = 1; i < 6; i++) k.seg('b', [s * (R + i * .2), .02, -.1], [s * (R + i * .2), .02, .1]); });
    k.seg('d', [-R + .2, .02, .2], [-R + .5, .02, .62], [R - .5, .02, .62], [R - .2, .02, .2]); k.seg('d', [-.5, .02, .2], [-.2, .02, .62]);
    k.box(0, 0, 1.62, 2.7, .24, .34, 'c'); [-.95, 0, .95].forEach(x => k.box(x, 0, 1.26, .12, .16, .42, 'c'));
    k.seg('d', [-1.35, .24, 1.62], [0, .33, 1.62], [1.35, .24, 1.62]);
    [-1.3, -.55, .45, 1.32].forEach((x, i) => craftPlane(k, x, .03, 1.02, .42, i === (seed % 4) ? 'b' : 'c'));
    k.prism([[1.78, 1.3], [1.9, 1.3], [1.9, 1.42], [1.78, 1.42]], 0, .72, 'c'); k.box(1.84, .72, 1.36, .26, .13, .26, 'b'); k.seg('b', [1.84, .85, 1.36], [1.84, 1.06, 1.36]);
    const g = k.build(), a = kit(); craftPlane(a, 0, 0, 0, .55, 'b'); const jet = a.build(); g.add(jet); g.userData.jet = jet; g.userData.ph = rnd(seed); return g;
  }
  function dryport(seed) {
    const k = kit(); k.box(0, 0, .8, 4.2, .05, 1.5, 'c');
    [-.28, -.12].forEach(z => k.seg('c', [-3.4, .03, z], [3.4, .03, z])); for (let x = -3.4; x <= 3.4; x += .2) k.seg('d', [x, .02, -.34], [x, .02, -.06]);
    for (let i = 0; i < 9; i++) k.box(-2.3 + i * .46, .06, -.2, .4, i ? .16 : .24, .19, i ? (i % 3 ? 't' : 'b') : 'c');
    [-1.1, 1.1].forEach(x => { [[-.18, -.45], [.18, -.45], [-.18, 1.0], [.18, 1.0]].forEach(([dx, z]) => k.box(x + dx, 0, z, .05, .8, .05, 'b')); k.box(x, .8, .28, .42, .08, 1.6, 'b'); });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 11; c++) { const h = Math.floor(rnd(seed + r * 13 + c) * 3.6); if (h) k.box(-1.9 + c * .38, .05, .32 + r * .36, .3, .13 * h, .24, rnd(seed + c + r) > .75 ? 't' : 'd'); }
    return k.build();
  }
  function strait() { // traffic separation scheme: two opposed lanes with chevrons
    const k = kit(); [-1, 1].forEach(s => { for (let i = -5; i < 5; i++) k.seg('b', [i * .7, .03, s * .5], [i * .7 + .4, .03, s * .5]);
      for (let i = -2; i <= 2; i++) { const x = i * 1.35, d = s * .16; k.seg('b', [x - d, .03, s * .82 - .14], [x, .03, s * .82], [x - d, .03, s * .82 + .14]); } });
    k.box(-1.6, 0, -.82, .001, .001, .001, 'd'); return k.build();
  }
  const models = [];
  function put(make, k, dx, dz, sea, sc = 1, always = false) { // `sea`: compass direction [east, north] the model's -z side faces
    const g = make, p = V(k); g.position.set(p.x + dx, 0, p.z + dz); g.rotation.y = Math.atan2(-sea[0], sea[1]); g.userData.sc = sc; g.visible = false; root.add(g);
    models.push({ g, p: g.position.clone(), a: 0, always }); return g.position.clone(); }
  P.bab = [43.35, 12.6];
  const at = {
    jea: put(seaport(3), 'jebel', .35, .35, [-.72, .7], .8, true), dwc: put(airport(1), 'jebel', 1.0, 3.5, [.06, 1], .78),
    dmm: put(seaport(21), 'dammam', -.45, .1, [.93, .36], .8),
    ruh: put(dryport(8), 'riyadh', .1, .9, [.1, 1], .85), ruhA: put(airport(2), 'ruh', .1, -1.7, [.2, -1], .8),
    jed: put(seaport(40), 'jeddah', .5, .1, [-1, .12], .8), jedA: put(airport(3), 'jedA', 2.3, -2.1, [-.85, .5], .75),
    bab: put(strait(), 'bab', 0, 0, [.72, .7], .9),
    sll: put(seaport(66), 'salalah', 0, -.35, [.12, -1], .8),
    mct: put(airport(5), 'mct', .5, 1.1, [.42, .9], .8),
    nsa: put(seaport(90), 'mumbai', .55, .75, [-1, -.1], .75), bom: put(airport(6), 'bom', 1.9, -1.7, [-.9, .4], .8) };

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
  modes.innerHTML = '<span><i class="m-sea"></i>Sea</span><span><i class="m-road"></i>Road</span><span><i class="m-air"></i>Air</span><span class="m-hint">' + (matchMedia('(pointer:fine)').matches ? 'Move the cursor to travel' : 'Scroll<span class="m-x"> to travel</span>') + '</span>'; status.after(modes);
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
  let foc = null, focT = 0, zc = 1, fr = null; const focP = new THREE.Vector3(J.x, 0, J.z), aimP = new THREE.Vector3(J.x, 0, J.z);
  const tmp = new THREE.Vector3(), q = new THREE.Vector3(), q2 = new THREE.Vector3();
  // keep-out zones: labels never sit on the headline, copy, CTAs or the photo card
  let zones = [], zoneT = 0; const ZSEL_V = '.vy-card,.vy-bar,.top,.map-status', ZSEL = '.hero .display .l > span,.hero .lede,.hero .actions,.hero .label,.hero-creative,.type-hook,.legend,.hero-foot,.top,.map-status,.map-modes';
  const refreshZones = () => { const c = canvas.getBoundingClientRect(); zones = [...document.querySelectorAll(vk > .5 ? ZSEL_V : ZSEL)].map(e => { const r = e.getBoundingClientRect(); return [r.left - c.left - 14, r.top - c.top - 14, r.right - c.left + 14, r.bottom - c.top + 14]; }).filter(z => z[2] - z[0] > 4); };

  // camera: isometric-ish orthographic; panoramic Suez -> Malacca reads left to right, slight yaw keeps the 3D depth
  const YAW0 = Math.atan2(8, 28), PIT0 = Math.atan2(46, Math.hypot(8, 28)), DIST = Math.hypot(8, 46, 28);
  const ov = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 200); // the overview frame: cursor picking always reads from this one, so travel never feeds back on itself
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
    cam.updateProjectionMatrix(); fr = { l: cam.left, r: cam.right, t: cam.top, b: cam.bottom };
    ov.position.copy(cam.position); ov.quaternion.copy(cam.quaternion); Object.assign(ov, { left: fr.l, right: fr.r, top: fr.t, bottom: fr.b }); ov.updateMatrixWorld(); ov.updateProjectionMatrix();
    layoutVoyage();
  }
  // ===== the voyage: scroll carries one shipment through nine stops; hero is pinned while it runs =====
  const heroEl = document.getElementById('hero'), wrapEl = document.getElementById('voyage'), VOY = !!wrapEl && !RM && !STATIC;
  const lerp = (a, b, k) => a + (b - a) * k, cl = x => Math.max(0, Math.min(1, x)), sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
  const deg = Math.PI / 180;
  // yaw/pitch in degrees, w = map width (world units) that must stay in frame on arrival
  const STOPS = [
    { at: at.jea.clone().lerp(at.dwc, .25), yaw: 38, pit: 36, w: 13 }, { at: at.dmm, yaw: -24, pit: 36, w: 13 }, { at: at.ruh.clone().lerp(at.ruhA, .45), yaw: 20, pit: 38, w: 14 },
    { at: at.jed.clone().lerp(at.jedA, .3), yaw: 52, pit: 36, w: 14 }, { at: at.bab, yaw: -14, pit: 42, w: 17 }, { at: at.sll, yaw: 24, pit: 34, w: 13 },
    { at: at.mct, yaw: -20, pit: 36, w: 12 }, { at: at.dwc.clone().lerp(at.jea, .3), yaw: 6, pit: 38, w: 13 }, { at: at.bom.clone().lerp(at.nsa, .45), yaw: 40, pit: 36, w: 15 }];
  const NS = STOPS.length;
  ['jebel', 'dammam', 'riyadh', 'jeddah', 'bab', 'salalah', 'mct', 'dwc', 'mumbai'].forEach((k, i) => STOPS[i].ll = V(k)); // real coordinates for the readout
  const STOP_OF = { jebel: 0, dammam: 1, ruh: 2, riyadh: 2, jeddah: 3, jedA: 3, 'Bab el-Mandeb': 4, salalah: 5, mct: 6, muscat: 6, dwc: 7, bom: 8, mumbai: 8 };
  const flat = v => new THREE.Vector3(v.x, .3, v.z);
  const arcTo = (a, b, h) => { const A = flat(a), B = flat(b), M = A.clone().lerp(B, .5); M.y = h; return new THREE.QuadraticBezierCurve3(A, M, B); };
  const JW = SEA.find(s => s.k === 'jed').w, bi = JW.findIndex(w => w[0] === 43.35);
  const LEGS = [
    { mode: 'sea', cv: routeCurve(SEA.find(s => s.k === 'dmm').w, .1) },
    { mode: 'road', cv: routeCurve([[50.1, 26.38], [49.95, 26.0], [49.6, 25.35], [48.2, 25.0], [46.72, 24.69]], .1) },
    { mode: 'road', cv: routeCurve(ROAD.find(r => r.k === 'jed').w, .1) },
    { mode: 'sea', cv: routeCurve(JW.slice(0, bi + 1), .1) }, { mode: 'sea', cv: routeCurve(JW.slice(bi), .1) },
    { mode: 'sea', cv: routeCurve([[54.0, 16.75], [55.6, 16.6], [57.6, 17.6], [59.3, 19.4], [60.35, 21.3], [60.15, 22.9], [59.0, 23.95], [58.4, 23.78]], .1) },
    { mode: 'air', cv: arcTo(at.mct, at.dwc, 4.2) }, { mode: 'air', cv: arcTo(at.dwc, at.bom, 11) }];
  LEGS.forEach(L => { L.len = L.cv.getLength();
    // travelled track: a thin flat ribbon, revealed behind the shipment
    const n = 160, pos = new Float32Array((n + 1) * 6), idx = [], a = new THREE.Vector3(), b = new THREE.Vector3(), hw = .035;
    for (let i = 0; i <= n; i++) { L.cv.getPointAt(i / n, a); L.cv.getPointAt(Math.min(1, i / n + .004), b); if (i === n) L.cv.getPointAt(1 - .004, b).sub(a).multiplyScalar(-1).add(a); const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, ox = -dz / l * hw, oz = dx / l * hw;
      pos.set([a.x + ox, a.y + .02, a.z + oz, a.x - ox, a.y + .02, a.z - oz], i * 6); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.setDrawRange(0, 0);
    L.rib = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: .95, side: THREE.DoubleSide, depthWrite: false })); L.rib.renderOrder = 3; L.n = n; root.add(L.rib); });
  // the shipment itself, one body per mode
  const craft = { sea: (() => { const k = kit(); hull(k, 0, 0, 2.3, .46, 'c', 7); return k.build(); })(),
    road: (() => { const k = kit(); k.box(-.2, .08, 0, 1.0, .34, .34, 'b'); k.box(.48, .06, 0, .26, .3, .32, 'c'); [-.55, -.35, .45].forEach(x => [-.17, .17].forEach(z => k.box(x, 0, z, .12, .1, .05, 'c'))); return k.build(); })(),
    air: (() => { const k = kit(); craftPlane(k, 0, 0, 0, 1.25, 'b'); return k.build(); })() };
  Object.values(craft).forEach(g => { g.visible = false; g.renderOrder = 4; root.add(g); });
  const drop = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]), mat(AMBER, .5)); drop.visible = false; root.add(drop); // altitude line under the aircraft
  // cursor travel: a hop between the last port and the one you moved to
  const hop = { cv: null, p: 9, from: null, l: new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(61 * 3), 3)), mat(AMBER, 1)), g: (() => { const k = kit(); craftPlane(k, 0, 0, 0, .8, 'b'); return k.build(); })() };
  hop.l.frustumCulled = false; hop.l.visible = hop.g.visible = false; root.add(hop.l, hop.g);
  function startHop(a, b) { const d = a.distanceTo(b); if (d < 1.5) return; hop.cv = arcTo(a, b, Math.min(9, 1.2 + d * .28)); hop.p = 0; const arr = hop.l.geometry.attributes.position; hop.cv.getPoints(60).forEach((p, i) => arr.setXYZ(i, p.x, p.y, p.z)); arr.needsUpdate = true; }

  // ---- voyage HUD (markup lives in index.html)
  const $q = s => heroEl ? [...heroEl.querySelectorAll(s)] : [];
  const cards = $q('.vy-stop'), dots = $q('.vy-route button'), segs = $q('.vy-route i'), telem = $q('.vy-telem')[0], ui = $q('.vy-ui')[0];
  const cur = document.getElementById('cursor'), clab = document.getElementById('clabel');
  let sheet = 0, vk = 0, u = 0, uT = 0, lead = 0, step = 1, ew = 0, stopI = -1, legNow = null, flip = 0, uPrev = 0, tween = null;
  const cp = new THREE.Vector3(), view = { T: new THREE.Vector3(ncx, 0, ncz), H: 60 };
  function layoutVoyage() {
    if (!VOY) return; const w = canvas.clientWidth; document.documentElement.classList.add('voyage-on');
    const h = heroEl.clientHeight, foot = heroEl.querySelector('.hero-foot');
    const bottom = foot ? foot.offsetTop + foot.offsetHeight : h; sheet = w < 900 ? bottom : 0;
    // copy taller than the screen scrolls through before the route starts; on phones it slides off as an opaque sheet
    lead = sheet ? sheet - h * .45 : Math.max(h * .12, bottom + 24 - h); step = h * (w < 900 ? .62 : .56);
    const tall = Math.round(h + lead + (NS + .3) * step); if (Math.abs(tall - ew) < 2) return; ew = tall; wrapEl.style.height = tall + 'px'; readScroll();
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }
  const topOf = () => wrapEl.getBoundingClientRect().top + scrollY;
  const readScroll = () => { if (!VOY) return; const s = scrollY - topOf(), h = heroEl.clientHeight; uT = Math.max(0, Math.min(NS + .3, (s - lead) / step));
    const c = Math.max(0, s); heroEl.style.setProperty('--cy', -Math.min(c, sheet || lead + h * .5).toFixed(1) + 'px'); heroEl.style.setProperty('--cp', sheet ? 1 : (1 - cl((c - Math.max(0, lead - h * .12)) / (h * .34))).toFixed(3)); heroEl.classList.toggle('copy-off', c > (sheet || lead + h * .3)); };
  addEventListener('scroll', readScroll, { passive: true });
  const stopTween = () => { if (tween) { cancelAnimationFrame(tween); tween = null; } };
  ['wheel', 'touchstart', 'pointerdown'].forEach(e => addEventListener(e, stopTween, { passive: true, capture: true }));
  function goTo(i) { // travel, not teleport: longer routes take longer, capped
    if (!VOY) return; stopTween(); i = Math.max(0, Math.min(NS - 1, i)); const from = scrollY, to = topOf() + lead + (i + 1) * step, legs = Math.abs(to - from) / step, T = Math.min(3600, 900 + legs * 420), t0 = performance.now();
    (function run(now) { const k = cl((now - t0) / T), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; scrollTo({ top: from + (to - from) * e, behavior: 'instant' }); tween = k < 1 ? requestAnimationFrame(run) : null; })(t0); }
  dots.forEach((b, i) => b.addEventListener('click', () => goTo(i)));
  addEventListener('keydown', e => { if (!VOY || vk < .5 || !visible || e.altKey || e.metaKey || e.ctrlKey || (e.target.closest && e.target.closest('input,textarea,select,[role=tab],dialog'))) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); goTo(Math.round(u) - 1 + (e.key === 'ArrowRight' ? 1 : -1)); } });
  if (VOY && heroEl) heroEl.addEventListener('click', e => { if (e.target.closest('a,button') || !FINE || !foc) return; const i = STOP_OF[foc.k]; if (i !== undefined) goTo(i); });

  // ---- route analytics: a stop only counts after 0.6 s on it, so jumps that fly past the route never register.
  // app.js reads window.vbVoyage when About comes into view.
  const log = { on: VOY, stops: NS, furthest: 0, skipped: false }; let dwell = 0, dwellAt = -1; if (VOY) window.vbVoyage = log;
  const track = (n, p) => { if (window.vbAnalytics) window.vbAnalytics.track(n, p); };
  function stepLog(dt) { if (stopI !== dwellAt) { dwellAt = stopI; dwell = 0; } if (stopI < 0 || dwell > .6 || heroEl.getBoundingClientRect().bottom < innerHeight * .6) return; dwell += dt; if (dwell <= .6) return;
    if (!log.furthest) track('lab_route_start', { stop_number: stopI + 1 }); log.furthest = Math.max(log.furthest, stopI + 1); }
  if (VOY && heroEl) heroEl.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return;
    if (a.classList.contains('vy-skip')) { if (!log.skipped) track('lab_route_skip', { furthest_stop: log.furthest }); if (log.furthest < NS) log.skipped = true; }
    else if (a.classList.contains('scroll')) { e.preventDefault(); e.stopPropagation(); goTo(0); } // "Scroll to set sail" starts the route instead of jumping past it
  }, true);

  const lonlat = p => { const m = -p.z / K + M0; return [p.x / K + LON0, (Math.atan(Math.exp(m * deg)) - Math.PI / 4) * 2 / deg]; };
  const fmtLL = p => { const [lo, la] = lonlat(p); return la.toFixed(2) + '° N  ' + lo.toFixed(2) + '° E'; };
  function stepVoyage(dt) {
    if (!VOY) return; u += (uT - u) * (1 - Math.exp(-dt * 7)); if (Math.abs(uT - u) < .0005) u = uT;
    vk = sm(u); const v = u - uPrev; uPrev = u; if (Math.abs(v) > .0006) flip += ((v < 0 ? 1 : 0) - flip) * (1 - Math.exp(-dt * 9)); else flip += (0 - flip) * (1 - Math.exp(-dt * 3));
    const pos = Math.max(0, Math.min(NS - 1, u - 1)), i = Math.min(NS - 2, Math.floor(pos)), f = sm((pos - i - .14) / .72), L = LEGS[i];
    legNow = { i, f, L };
    LEGS.forEach((l, k) => l.rib.geometry.setDrawRange(0, vk < .3 ? 0 : k < i ? l.n * 6 : k === i ? Math.floor(l.n * f) * 6 : 0));
    // body swaps with a quick scale at each port, where the mode changes
    const raw = pos - i, s = u < 1 ? sm((u - .8) / .2) : Math.min(sm(raw / .1 + (i === 0 ? 1 : 0)), sm((1 - raw) / .1 + (i === NS - 2 ? 1 : 0)));
    Object.keys(craft).forEach(m => { const g = craft[m]; g.visible = m === L.mode && s > .02 && vk > .3; if (!g.visible) return; place(g, L.cv, Math.min(.998, f), m); g.rotateY(flip * Math.PI); g.scale.setScalar(Math.max(.001, s)); });
    L.cv.getPointAt(f, cp); drop.visible = L.mode === 'air' && craft.air.visible && cp.y > .5; if (drop.visible) { drop.position.set(cp.x, 0, cp.z); drop.scale.y = cp.y; }
    // HUD
    const si = u < .55 ? -1 : Math.round(pos);
    if (si !== stopI) { stopI = si; cards.forEach((c, k) => { c.classList.toggle('on', k === si); c.classList.toggle('past', k < si); }); dots.forEach((b, k) => { b.classList.toggle('on', k === si); b.classList.toggle('done', k < si); if (k === si) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      if (si >= 0) { ring(STOPS[si].at, AMBER, 4.2, 1.5); setTimeout(() => ring(STOPS[Math.max(0, stopI)].at, TEAL, 3, 1.3), 260); } heroEl.classList.toggle('sailing', si >= 0); }
    segs.forEach((e, k) => e.style.setProperty('--f', k < i ? 1 : k === i ? f.toFixed(3) : 0));
    if (telem && si >= 0) { const moving = f > .01 && f < .99; L.cv.getPointAt(Math.min(1, f + .01), q); const [a1, b1] = lonlat(cp), [a2, b2] = lonlat(q); const hd = (Math.atan2((a2 - a1) * Math.cos(b1 * deg), b2 - b1) / deg + (flip > .5 ? 540 : 360)) % 360;
      const tx = moving ? { sea: 'At sea', road: 'On the road', air: 'In the air' }[L.mode] + '   ' + fmtLL(cp) + (canvas.clientWidth < 900 ? '' : '   HDG ' + String(Math.round(hd) % 360).padStart(3, '0') + '°') : 'In port   ' + fmtLL(STOPS[si].ll); if (telem.textContent !== tx) telem.textContent = tx; }
  }
  // cursor: on the overview it travels (the map opens up under it and leans into the nearest port); on the route it steers the camera
  const lean = { x: 0, y: 0, on: 0 }; let open = false; // open: cursor is over the map but clear of any port
  let hintT = 0; const hintEl = modes.querySelector('.m-hint'), hint0 = hintEl.innerHTML;
  function stepPointer(dt) {
    const over = zones.some(z => ptr.x > z[0] && ptr.x < z[2] && ptr.y > z[1] && ptr.y < z[3]), inside = ndc.x < 2 && Math.abs(ndc.y) <= 1 && !over; lean.on = inside ? 1 : 0;
    if (vk < .02) { open = false;
      if (inside) { ray.setFromCamera(ndc, ov); if (ray.ray.intersectPlane(plane0, hit)) { let best = null, bd = 7.5; labels.forEach(L => { if (L.c) return; const d = L.p.distanceTo(hit); if (d < bd) { bd = d; best = L; } });
        if (best) { aimP.copy(hit).lerp(best.p, sm(1.25 * (1 - bd / 7.5)) * .92); aimP.y = 0;
          if (best !== foc && best.pick && probeCool <= 0) { ring(best.p, AMBER, 2.6, 1.1); probeCool = .35; if (hop.from && hop.from !== best) startHop(hop.from.p, best.p); hop.from = best; }
          foc = best; focT = .7; }
        open = Math.abs(hit.x - ncx) < nhx * 1.05 && Math.abs(hit.z - ncz) < nhz * 1.05; if (!best && open) aimP.copy(hit); } }
      hintT -= dt; if (hintT <= 0 && FINE) { hintT = .08; const h = foc && inside ? fmtLL(aimP) : ''; if (h) hintEl.textContent = h; else if (hintEl.innerHTML !== hint0) hintEl.innerHTML = hint0; }
    } else { let best = null; if (inside && FINE && vk > .9) { ray.setFromCamera(ndc, cam); if (ray.ray.intersectPlane(plane0, hit)) { let bd = view.H * .14; labels.forEach(L => { if (STOP_OF[L.k] === undefined) return; const d = L.p.distanceTo(hit); if (d < bd) { bd = d; best = L; } }); } }
      if (best && best !== foc) ring(best.p, AMBER, 1.8, .9); foc = best; focT = best ? .2 : 0; }
    // the site cursor says what a click does
    const can = VOY && FINE && inside && foc && STOP_OF[foc.k] !== undefined && focT > 0 && !(vk > .5 && STOP_OF[foc.k] === stopI);
    if (cur && can !== cur._map) { cur._map = can; if (can) clab.textContent = 'Go'; cur.classList.toggle('on', !!can); cur.classList.toggle('map', !!can); }
    heroEl.classList.toggle('exploring', vk < .02 && zc > 1.25);
  }
  const sT = new THREE.Vector3(), oP = new THREE.Vector3();
  function stepCamera(dt) {
    if (!fr) return; const asp = canvas.clientWidth / canvas.clientHeight, mob = canvas.clientWidth < 900, H0 = fr.t - fr.b;
    const near = foc && focT > 0, on = (near || open) && vk < .02 && drawT > 2; zc += ((on ? (!near ? 1.55 : FINE ? 2.5 : 1.9) : 1) - zc) * (1 - Math.exp(-dt * (on ? 2.6 : 3.4))); focP.lerp(aimP, 1 - Math.exp(-dt * 4.2));
    // overview: whatever is under the cursor stays under it while the map opens around that point
    oP.copy(focP).project(ov); let ax = (oP.x + 1) / 2, ay = (1 - oP.y) / 2, H = H0 / zc; const z1 = (zc - 1) / 1.5, sway = RM || STATIC ? 0 : Math.sin(t * .07) * .03;
    let yaw = YAW0 + mouse.x * .05 + sway + z1 * mouse.x * .22, pit = PIT0 - mouse.y * .03 - z1 * .2; view.T.copy(focP);
    if (vk > 0) { const { i, f, L } = legNow, A = STOPS[i], B = STOPS[i + 1], Ha = A.w / asp, Hb = B.w / asp, lo = mob ? 16 : 11.5;
      sT.copy(cp); sT.y *= .55; sT.lerp(A.at, 1 - sm(f / .3)); sT.lerp(B.at, sm((f - .7) / .3));
      let h = Math.exp(lerp(Math.log(Math.max(Ha, lo)), Math.log(Math.max(Hb, lo)), f)); const wide = Math.max(h, L.len * .62 / Math.min(1, asp)); h *= Math.exp(Math.log(wide / h) * Math.sin(Math.PI * f));
      const y2 = lerp(A.yaw, B.yaw, f) * deg + mouse.x * .2, p2 = (lerp(A.pit, B.pit, f) + 9 * Math.sin(Math.PI * f)) * deg - mouse.y * .1;
      // steering: the cursor pushes the frame towards what you are looking at
      const st = 1 - Math.exp(-dt * 3.5), FX = FINE ? lean.on : 0; // resting on the controls recentres the frame
      lean.x += (mouse.tx * FX - lean.x) * st; lean.y += (mouse.ty * FX - lean.y) * st;
      const rx = Math.cos(y2), rz = -Math.sin(y2), px = lean.x * h * asp * .34, py = lean.y * h * .46; sT.x += rx * px - rz * py; sT.z += rz * px + rx * py;
      view.T.lerp(sT, vk); H = Math.exp(lerp(Math.log(H), Math.log(h), vk)); yaw = lerp(yaw, y2, vk); pit = lerp(pit, p2, vk); ax = lerp(ax, mob ? .5 : .63, vk); ay = lerp(ay, mob ? .33 : .47, vk); }
    view.H = H; const T = view.T, W = H * asp; cam.position.set(T.x + DIST * Math.cos(pit) * Math.sin(yaw), T.y + DIST * Math.sin(pit), T.z + DIST * Math.cos(pit) * Math.cos(yaw)); cam.lookAt(T);
    cam.left = -ax * W; cam.right = (1 - ax) * W; cam.top = ay * H; cam.bottom = -(1 - ay) * H; cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  }
  function stepModels(dt, live) {
    const deep = fr && view.H < (fr.t - fr.b) * .68;
    models.forEach(m => { const want = live && (m.always || (deep && m.p.distanceTo(view.T) < Math.max(6, view.H * .62))) ? 1 : 0; m.a += (want - m.a) * (1 - Math.exp(-dt * (want ? 4.2 : 7))); m.g.visible = m.a > .02; if (!m.g.visible) return;
      const s = m.g.userData.sc; m.g.scale.set(s, s * Math.max(.001, m.a), s); const j = m.g.userData.jet;
      if (j) { const c = (t * .13 + m.g.userData.ph) % 1, k = c / .62; j.visible = c < .62 && !RM; if (j.visible) { const e = k * k, x = -2.2 + e * 7.5, y = .05 + Math.max(0, x - .9) * .3; j.position.set(x, y, 0); j.rotation.set(0, Math.PI / 2, 0); j.rotateX(-(x > .9 ? .26 : Math.max(0, (x - .3) / .6) * .2)); j.scale.setScalar(1 - sm((k - .86) / .14)*.999); } } });
    if (hop.p < 2) { hop.p += dt * .95; const e = 1 - Math.pow(1 - cl(hop.p), 3), show = vk < .1; hop.l.visible = show; hop.l.geometry.setDrawRange(0, Math.ceil(61 * e)); hop.l.material.opacity = hop.p < 1 ? 1 : Math.max(0, 2 - hop.p); hop.g.visible = show && hop.p < 1.02; if (hop.g.visible) { place(hop.g, hop.cv, Math.min(.995, e), 'air'); } } else hop.l.visible = hop.g.visible = false;
  }

  addEventListener('resize', resize); resize();
  if (document.fonts) document.fonts.ready.then(resize); addEventListener('load', resize);
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (matchMedia('(pointer:fine)').matches && !RM) addEventListener('pointermove', e => { mouse.tx = (e.clientX / innerWidth - .5); mouse.ty = (e.clientY / innerHeight - .5); });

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
    stepVoyage(dt); if (VOY) stepLog(dt); stepCamera(dt);
    const live = drawT > 1.8, go = live && !RM ? 1 : 0;
    const near = fr ? Math.max(.42, Math.min(1, view.H / (fr.t - fr.b) * 1.5)) : 1; // background traffic shrinks as the camera closes in
    movers.forEach(s => { s.t = (s.t + s.sp * dt * go) % 1; s.g.visible = live; s.g.scale.setScalar(near * (s.mode === 'sea' ? .85 : 1)); place(s.g, s.cv, s.t, s.mode); });
    pk.forEach(p => { p.t = (p.t + dt * p.sp * go) % 1; p.cv.getPointAt(p.t, p.m.position); p.m.visible = live; p.m.scale.setScalar(near * near + .04); });
    stepModels(dt, live);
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
      stepPointer(dt);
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
        const near = (vk > .35 || (foc && zc > 1.15)) && L.p.distanceTo(view.T) < view.H * (vk > .35 ? .62 : .42);
        const blocked = !near || !b || b[0] < 4 || b[2] > w - 4 || b[1] < 56 || zones.some(z => b[0] < z[2] && b[2] > z[0] && b[1] < z[3] && b[3] > z[1]);
        if (!blocked) placed.push(b); L.e.classList.toggle('hide', blocked);
        L.e.style.transform = `translate(${x.toFixed(1)}px,${(y + dy).toFixed(1)}px)`; L.e.classList.toggle('on', L === probe); L.e.classList.toggle('alert', L.k === 'dammam' && lastPhase === 'alert'); });
      labelLayer.classList.add('in'); status.classList.add('in'); modes.classList.add('in'); }
    renderer.render(scene, cam);
  }
  if (/qa/.test(location.search)) window.__geoPt = name => { const L = labels.find(l => l.k === name || l.e.textContent === name); if (!L) return null; tmp.copy(L.p).project(cam); const r = canvas.getBoundingClientRect(); return [r.left + (tmp.x * .5 + .5) * r.width, r.top + (-tmp.y * .5 + .5) * r.height]; };
  if (/qa/.test(location.search)) window.__voy = { goTo, get u() { return u; }, set u(v) { u = v; }, view, t: v => { drawT = 99; }, get foc() { return foc && foc.k; } };
  frame();
}
