/* Shared helpers: formatting, source chips, map overlay layers. Used by index.html and project/index.html. */
(function () {
  const C = window.CITY;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const U = window.U = {};

  U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.num = n => n == null ? null : Number(n).toLocaleString('en-US');
  U.aed = n => n == null ? null : C.currency + ' ' + U.num(Math.round(n));
  U.date = d => {
    if (!d) return null;
    const [y, m, dd] = String(d).split('-');
    return (dd ? +dd + ' ' : '') + (m ? MONTHS[+m - 1] + ' ' : '') + y;
  };
  U.np = '<span class="np">not published</span>';
  U.or = (v, f) => v == null || v === '' ? U.np : (f ? f(v) : U.esc(v));
  U.src = (label, url, checked) =>
    '<a class="src" href="' + U.esc(url) + '" target="_blank" rel="noopener">' + U.esc(label) +
    (checked ? ', checked ' + U.date(checked) : '') + '</a>';
  U.getJSON = url => fetch(url).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });
  U.mobile = () => window.matchMedia('(max-width: 820px)').matches;
  U.sources = {};
  U.srcId = (id, label) => { const s = U.sources[id]; return s ? U.src(label || s.title, s.url, s.checked) : ''; };
  U.parse = v => { try { return typeof v === 'string' && /^[\[{]/.test(v) ? JSON.parse(v) : v; } catch (e) { return v; } };

  // icons drawn on canvas (no external sprite): road shields and landmark categories
  function shield(map, id, colour) {
    const r = 2, w = 64, h = 40, c = document.createElement('canvas'); // stretchable badge, sized to its text by icon-text-fit c.width = w * r; c.height = h * r;
    const g = c.getContext('2d'); g.scale(r, r);
    g.fillStyle = '#0b0c0e'; rr(g, 1, 1, w - 2, h - 2, 9); g.fill();
    g.fillStyle = colour; rr(g, 4, 4, w - 8, h - 8, 7); g.fill();
    map.addImage(id, { width: w * r, height: h * r, data: g.getImageData(0, 0, w * r, h * r).data },
      { pixelRatio: r, stretchX: [[14 * r, 50 * r]], stretchY: [[16 * r, 24 * r]], content: [9 * r, 6 * r, 55 * r, 34 * r] });
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function icon(map, id, draw, size) {
    const r = 2, s = size || 30, c = document.createElement('canvas'); c.width = c.height = s * r;
    const g = c.getContext('2d'); g.scale(r, r); draw(g, s);
    map.addImage(id, { width: s * r, height: s * r, data: g.getImageData(0, 0, s * r, s * r).data }, { pixelRatio: r });
  }
  U.LM = { landmark: { label: 'Landmark', colour: '#f5c542' }, attraction: { label: 'Attraction / leisure', colour: '#3ddbd9' }, hotel: { label: 'Luxury hotel', colour: '#d9a0ff' } };
  function addIcons(map) {
    const disc = (g, s, fill) => { g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 1.5, 0, 7); g.fillStyle = '#0b0c0e'; g.fill(); g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 3.5, 0, 7); g.fillStyle = fill; g.fill(); };
    icon(map, 'lm-landmark', (g, s) => { // star
      disc(g, s, U.LM.landmark.colour); g.fillStyle = '#0b0c0e'; g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 4.2 : 9.5; g.lineTo(s / 2 + rad * Math.cos(a), s / 2 + rad * Math.sin(a)); }
      g.closePath(); g.fill(); });
    icon(map, 'lm-attraction', (g, s) => { // ticket-like diamond
      g.save(); g.translate(s / 2, s / 2); g.rotate(Math.PI / 4); g.fillStyle = '#0b0c0e'; g.fillRect(-11, -11, 22, 22);
      g.fillStyle = U.LM.attraction.colour; g.fillRect(-8.5, -8.5, 17, 17); g.fillStyle = '#0b0c0e'; g.fillRect(-3, -3, 6, 6); g.restore(); }, 30);
    icon(map, 'lm-hotel', (g, s) => { // H on a rounded square
      g.fillStyle = '#0b0c0e'; rr(g, 2, 2, s - 4, s - 4, 6); g.fill(); g.fillStyle = U.LM.hotel.colour; rr(g, 4, 4, s - 8, s - 8, 4.5); g.fill();
      g.fillStyle = '#0b0c0e'; g.font = '800 14px Manrope, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', s / 2, s / 2 + 1); }, 24);
  }

  // ------------------------------------------------------------ map overlays

  U.addOverlays = function (map, base, opts) {
    opts = opts || {};
    const L = base + 'data/layers/';
    const firstSymbol = (map.getStyle().layers.find(l => l.type === 'symbol') || {}).id;
    const font = C.font;
    map.addSource('sat', { type: 'raster', tiles: C.satellite.tiles, tileSize: 256, maxzoom: C.satellite.maxzoom, attribution: C.satellite.attribution });
    map.addLayer({ id: 'sat', type: 'raster', source: 'sat', layout: { visibility: 'none' }, paint: { 'raster-saturation': -0.15, 'raster-brightness-max': 0.85 } }, firstSymbol);

    // real building heights from OpenStreetMap (OpenMapTiles), plain grey, no styling tricks
    const omt = Object.keys(map.getStyle().sources).find(k => map.getStyle().sources[k].type === 'vector');
    if (omt) {
      map.addLayer({ id: 'bld3d', type: 'fill-extrusion', source: omt, 'source-layer': 'building', minzoom: 13.5,
        paint: { 'fill-extrusion-color': '#30343a', 'fill-extrusion-opacity': 0.82,
          'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0] } }, firstSymbol);
    }

    if (omt && C.terrain) addTerrain(map, omt);

    U.getJSON(base + 'data/sources.json').then(j => Object.assign(U.sources, j)).catch(() => {});
    addIcons(map);
    Object.entries(C.roads).forEach(([ref, r]) => shield(map, 'sh-' + ref, r.colour));

    map.addSource('mega', { type: 'geojson', data: L + 'megaprojects.geojson' });
    map.addLayer({ id: 'mega-fill', type: 'fill', source: 'mega', filter: ['!=', ['geometry-type'], 'Point'],
      paint: { 'fill-color': '#d9b47a', 'fill-opacity': 0.07 } });
    map.addLayer({ id: 'mega-line', type: 'line', source: 'mega', filter: ['!=', ['geometry-type'], 'Point'],
      paint: { 'line-color': '#d9b47a', 'line-opacity': 0.55, 'line-width': 1.2, 'line-dasharray': [3, 2] } });
    map.addLayer({ id: 'mega-pt', type: 'circle', source: 'mega', filter: ['==', ['geometry-type'], 'Point'],
      paint: { 'circle-radius': 5, 'circle-color': '#d9b47a', 'circle-stroke-color': '#111', 'circle-stroke-width': 1 } });
    map.addLayer({ id: 'mega-label', type: 'symbol', source: 'mega', minzoom: 10.5,
      layout: { 'text-field': ['get', 'name'], 'text-font': font, 'text-size': 12, 'symbol-placement': 'point', 'text-max-width': 10 },
      paint: { 'text-color': '#e8cf9f', 'text-halo-color': '#0b0c0e', 'text-halo-width': 1.4 } });

    map.addSource('lines', { type: 'geojson', data: L + 'transit_lines.geojson' });
    const lineLayer = (id, filter, width, dash) => map.addLayer({ id, type: 'line', source: 'lines', filter,
      layout: { 'line-join': 'round', 'line-cap': dash ? 'butt' : 'round' },
      paint: Object.assign({ 'line-color': ['get', 'colour'], 'line-width': width, 'line-opacity': 0.9 }, dash ? { 'line-dasharray': dash } : {}) });
    lineLayer('metro-lines', ['in', ['get', 'line'], ['literal', ['red', 'green', 'route2020', 'tram', 'monorail']]], ['interpolate', ['linear'], ['zoom'], 9, 1.6, 14, 4]);
    // Blue Line is under construction (RTA target 2029): dashed
    lineLayer('blue-lines', ['==', ['get', 'line'], 'blue'], ['interpolate', ['linear'], ['zoom'], 9, 1.8, 14, 4.5], [2, 1.6]);
    lineLayer('rail-lines', ['==', ['get', 'line'], 'etihad'], ['interpolate', ['linear'], ['zoom'], 9, 1.4, 14, 3]);

    map.addSource('gold', { type: 'geojson', data: L + 'gold_line_areas.geojson' });
    map.addLayer({ id: 'gold-area', type: 'circle', source: 'gold',
      paint: { 'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 9, 9, 14, 220], 'circle-color': '#c9a227', 'circle-opacity': 0.12,
        'circle-stroke-color': '#c9a227', 'circle-stroke-width': 1.2, 'circle-stroke-opacity': 0.8, 'circle-pitch-alignment': 'map' } });
    map.addLayer({ id: 'gold-label', type: 'symbol', source: 'gold', minzoom: 11,
      layout: { 'text-field': ['concat', 'Gold Line area: ', ['get', 'name'], '\n(approximate, 2032)'], 'text-font': font, 'text-size': 11, 'text-max-width': 14 },
      paint: { 'text-color': '#e3c867', 'text-halo-color': '#0b0c0e', 'text-halo-width': 1.4 } });

    map.addSource('stations', { type: 'geojson', data: L + 'transit_stations.geojson' });
    const stColor = ['case', ['in', 'blue', ['get', 'lines']], '#2f7fd8', ['in', 'green', ['get', 'lines']], '#2aa84a', ['==', ['get', 'mode'], 'tram'], '#e98b2a', ['==', ['get', 'mode'], 'etihad'], '#8a8f98', '#E21836'];
    const isBlueUC = ['all', ['in', 'blue', ['get', 'lines']], ['!=', ['get', 'status'], 'EXISTING']];
    map.addLayer({ id: 'metro-st', type: 'circle', source: 'stations', filter: ['all', ['!', isBlueUC], ['!=', ['get', 'mode'], 'etihad']],
      paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 2.5, 14, 6], 'circle-color': '#f4f2ec', 'circle-stroke-color': stColor, 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'blue-st', type: 'circle', source: 'stations', filter: isBlueUC,
      paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 2.5, 14, 6], 'circle-color': '#0b0c0e', 'circle-stroke-color': '#2f7fd8', 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'metro-st-label', type: 'symbol', source: 'stations', minzoom: 12, filter: ['all', ['!', isBlueUC], ['!=', ['get', 'mode'], 'etihad']],
      layout: { 'text-field': ['get', 'name'], 'text-font': font, 'text-size': 11, 'text-offset': [0, 1.1], 'text-anchor': 'top' },
      paint: { 'text-color': '#d9dadc', 'text-halo-color': '#0b0c0e', 'text-halo-width': 1.3 } });
    map.addLayer({ id: 'blue-st-label', type: 'symbol', source: 'stations', minzoom: 11, filter: isBlueUC,
      layout: { 'text-field': ['concat', ['get', 'name'], ['case', ['==', ['get', 'name_status'], 'official'], '', '\n(name unofficial)']], 'text-font': font, 'text-size': 11, 'text-offset': [0, 1.1], 'text-anchor': 'top' },
      paint: { 'text-color': '#8fbaf0', 'text-halo-color': '#0b0c0e', 'text-halo-width': 1.3 } });

    map.addSource('rail', { type: 'geojson', data: L + 'etihad_rail_dubai.geojson' });
    map.addLayer({ id: 'rail-st', type: 'circle', source: 'rail',
      paint: { 'circle-radius': 6, 'circle-color': ['case', ['==', ['get', 'status'], 'EXISTING'], '#cfd3d8', '#0b0c0e'], 'circle-stroke-color': '#cfd3d8', 'circle-stroke-width': 2 } });
    map.addLayer({ id: 'rail-label', type: 'symbol', source: 'rail', minzoom: 9,
      layout: { 'text-field': ['concat', ['get', 'name'], ['case', ['==', ['get', 'geometry'], 'approximate'], '\n(approximate location)', '']], 'text-font': font, 'text-size': 11, 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-max-width': 14 },
      paint: { 'text-color': '#cfd3d8', 'text-halo-color': '#0b0c0e', 'text-halo-width': 1.3 } });

    map.addSource('air', { type: 'geojson', data: L + 'air_taxi_vertiports.geojson' });
    map.addLayer({ id: 'air-pt', type: 'circle', source: 'air',
      paint: { 'circle-radius': 6, 'circle-color': '#0b0c0e', 'circle-stroke-color': '#b88cf2', 'circle-stroke-width': 2.2 } });
    map.addLayer({ id: 'air-label', type: 'symbol', source: 'air', minzoom: 9,
      layout: { 'text-field': ['get', 'name'], 'text-font': font, 'text-size': 11, 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-max-width': 14 },
      paint: { 'text-color': '#cfb5f5', 'text-halo-color': '#0b0c0e', 'text-halo-width': 1.3 } });

    map.addSource('poi', { type: 'geojson', data: L + 'pois.geojson' });
    const pc = ['match', ['get', 'c']]; C.poiCats.forEach(c => pc.push(c.key, c.color)); pc.push('#999');
    map.addLayer({ id: 'poi-pt', type: 'circle', source: 'poi', minzoom: 10.5, layout: { visibility: 'none' },
      paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 2.2, 15, 5], 'circle-color': pc, 'circle-opacity': 0.9, 'circle-stroke-color': '#0b0c0e', 'circle-stroke-width': 0.6 } });
    map.addLayer({ id: 'poi-label', type: 'symbol', source: 'poi', minzoom: 14, layout: { visibility: 'none', 'text-field': ['get', 'n'], 'text-font': font, 'text-size': 10.5, 'text-offset': [0, 0.9], 'text-anchor': 'top', 'text-optional': true },
      paint: { 'text-color': pc, 'text-halo-color': '#0b0c0e', 'text-halo-width': 1.2 } });

    // ---------------- highways and arterials (OSM), drawn above transit lines so the E-roads read first
    map.addSource('hw', { type: 'geojson', data: L + 'highways.geojson' });
    map.addLayer({ id: 'hw-d', type: 'line', source: 'hw', filter: ['==', ['get', 'tier'], 'D'], minzoom: 9,
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': '#c9ced6', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 9, 0.35, 13, 0.75], 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.8, 14, 3.2] } }, 'metro-st');
    map.addLayer({ id: 'hw-e-case', type: 'line', source: 'hw', filter: ['==', ['get', 'tier'], 'E'],
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': '#05060a', 'line-opacity': 0.9, 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 3.4, 11, 7, 15, 15] } }, 'metro-st');
    map.addLayer({ id: 'hw-e', type: 'line', source: 'hw', filter: ['==', ['get', 'tier'], 'E'],
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': ['get', 'colour'], 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1.8, 11, 4, 15, 9.5] } }, 'metro-st');
    map.addLayer({ id: 'hw-d-label', type: 'symbol', source: 'hw', filter: ['==', ['get', 'tier'], 'D'], minzoom: 12,
      layout: { 'symbol-placement': 'line', 'symbol-spacing': 420, 'text-field': ['get', 'label'], 'text-font': font, 'text-size': 11, 'text-max-angle': 30 },
      paint: { 'text-color': '#e4e7ec', 'text-halo-color': '#0b0c0e', 'text-halo-width': 1.5 } });
    map.addSource('jn', { type: 'geojson', data: L + 'highway_junctions.geojson' });
    map.addLayer({ id: 'jn-pt', type: 'circle', source: 'jn', minzoom: 11.5,
      paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11.5, 3, 15, 6], 'circle-color': '#0b0c0e', 'circle-stroke-color': ['get', 'colour'], 'circle-stroke-width': 2.2 } });
    map.addLayer({ id: 'jn-label', type: 'symbol', source: 'jn', minzoom: 13,
      layout: { 'text-field': ['get', 'label'], 'text-font': font, 'text-size': 11, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-max-width': 12, 'text-optional': true },
      paint: { 'text-color': ['get', 'colour'], 'text-halo-color': '#0b0c0e', 'text-halo-width': 1.5 } });
    // shield badge with ref + road name, repeating along each E-road from city zoom
    map.addLayer({ id: 'hw-shield', type: 'symbol', source: 'hw', filter: ['==', ['get', 'tier'], 'E'], minzoom: 8.3,
      layout: { 'symbol-placement': 'line', 'symbol-spacing': ['interpolate', ['linear'], ['zoom'], 8, 220, 12, 380, 15, 520],
        'symbol-sort-key': ['get', 'rank'], 'text-field': ['step', ['zoom'], ['get', 'ref'], 10.2, ['get', 'label']],
        'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 10.5, 13, 12.5],
        'icon-image': ['concat', 'sh-', ['get', 'ref']], 'icon-text-fit': 'both', 'icon-text-fit-padding': [2, 5, 2, 5],
        'text-rotation-alignment': 'viewport', 'icon-rotation-alignment': 'viewport', 'text-padding': 6 },
      paint: { 'text-color': '#0b0c0e' } });

    // ---------------- premium landmarks, tourism anchors, luxury hotels (OSM)
    map.addSource('lm', { type: 'geojson', data: L + 'landmarks.geojson' });
    map.addLayer({ id: 'lm-hotel', type: 'symbol', source: 'lm', minzoom: 11, filter: ['==', ['get', 'cat'], 'hotel'],
      layout: { 'icon-image': 'lm-hotel', 'icon-size': ['interpolate', ['linear'], ['zoom'], 11, 0.6, 15, 0.95],
        'text-field': ['step', ['zoom'], '', 14, ['get', 'name']], 'text-font': font, 'text-size': 10.5, 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 10 },
      paint: { 'text-color': U.LM.hotel.colour, 'text-halo-color': '#0b0c0e', 'text-halo-width': 1.4 } });
    map.addLayer({ id: 'lm-other', type: 'symbol', source: 'lm', minzoom: 10.5, filter: ['all', ['!=', ['get', 'cat'], 'hotel'], ['!', ['get', 'top']]],
      layout: { 'icon-image': ['concat', 'lm-', ['get', 'cat']], 'icon-size': 0.78,
        'text-field': ['step', ['zoom'], '', 12, ['get', 'name']], 'text-font': font, 'text-size': 11.5, 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 10 },
      paint: { 'text-color': ['match', ['get', 'cat'], 'landmark', U.LM.landmark.colour, U.LM.attraction.colour], 'text-halo-color': '#0b0c0e', 'text-halo-width': 1.5 } });
    // top 12: always drawn and labelled from city zoom; placed last so other labels give way to them
    map.addLayer({ id: 'lm-top', type: 'symbol', source: 'lm', filter: ['get', 'top'],
      layout: { 'icon-image': ['concat', 'lm-', ['get', 'cat']], 'icon-size': ['interpolate', ['linear'], ['zoom'], 8, 0.7, 13, 1],
        'icon-allow-overlap': true, 'text-allow-overlap': false, 'text-optional': true,
        'text-field': ['step', ['zoom'], ['coalesce', ['get', 'low'], ['get', 'name']], 12.5, ['get', 'name']],
        'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 10.5, 11, 12, 14, 13.5],
        'text-variable-anchor': ['right', 'left', 'top', 'bottom', 'top-right', 'top-left', 'bottom-right', 'bottom-left'],
        'text-radial-offset': 0.95, 'text-justify': 'auto', 'text-max-width': 8, 'text-padding': 1 },
      paint: { 'text-color': ['match', ['get', 'cat'], 'landmark', U.LM.landmark.colour, U.LM.attraction.colour], 'text-halo-color': '#0b0c0e', 'text-halo-width': 1.7 } });

    U.layerGroups = {
      metro: ['metro-lines', 'metro-st', 'metro-st-label'], blue: ['blue-lines', 'blue-st', 'blue-st-label'],
      gold: ['gold-area', 'gold-label'], rail: ['rail-lines', 'rail-st', 'rail-label'], air: ['air-pt', 'air-label'],
      mega: ['mega-fill', 'mega-line', 'mega-pt', 'mega-label'], poi: ['poi-pt', 'poi-label'], sat: ['sat'],
      roads: ['hw-e-case', 'hw-e', 'hw-shield', 'jn-pt', 'jn-label'], droads: ['hw-d', 'hw-d-label'],
      landmarks: ['lm-top', 'lm-other'], hotels: ['lm-hotel']
    };
    C.layers.forEach(l => U.setLayer(map, l.id, opts.state && l.id in opts.state ? opts.state[l.id] : l.on));
    if (map.getLayer('ter-hill')) U.setTerrain(map, TER.start);

    // popups with status, source and check date
    const clickable = ['lm-top', 'lm-other', 'lm-hotel', 'jn-pt', 'hw-shield', 'mega-pt', 'metro-st', 'blue-st', 'rail-st', 'air-pt', 'poi-pt', 'hw-e', 'hw-d', 'mega-fill', 'gold-area'];
    clickable.forEach(id => {
      map.on('mouseenter', id, () => map.getCanvas().style.cursor = 'pointer');
      map.on('mouseleave', id, () => map.getCanvas().style.cursor = '');
    });
    map.on('click', e => {
      if (opts.onClickTop && opts.onClickTop(e)) return;
      const pad = U.mobile() ? 8 : 4, box = [[e.point.x - pad, e.point.y - pad], [e.point.x + pad, e.point.y + pad]];
      const hits = map.queryRenderedFeatures(box, { layers: clickable.filter(id => map.getLayer(id)) });
      hits.sort((a, b) => clickable.indexOf(a.layer.id) - clickable.indexOf(b.layer.id));
      const f = hits[0];
      if (!f) return;
      new maplibregl.Popup({ maxWidth: '300px', className: 'pop' }).setLngLat(e.lngLat).setHTML(U.featureHTML(f)).addTo(map);
    });
  };

  // ------------------------------------------------------------ Terrain basemap mode
  // Same OpenFreeMap vector tiles, recoloured in natural colours, plus a hillshade from AWS Open Data
  // terrain tiles (Terrarium). Atlas overlays stay on top. Choice is kept in localStorage.
  const TER = {
    paint: {
      background: { 'background-color': '#e6d2a6' },
      water: { 'fill-color': '#8ec3e3' }, waterway: { 'line-color': '#8ec3e3' },
      landuse_residential: { 'fill-color': '#ebe2cf' },
      landcover_wood: { 'fill-color': '#b9d79f' }, landuse_park: { 'fill-color': '#bcdba2' },
      building: { 'fill-color': '#d6cab2', 'fill-outline-color': '#c7baa0' },
      'aeroway-area': { 'fill-color': '#ddd3bf' }, 'aeroway-runway': { 'line-color': '#c9bfae' }, 'aeroway-taxiway': { 'line-color': '#d3c9b8' },
      'aeroway-runway-casing': { 'line-color': 'rgba(150,140,120,0.5)' },
      road_area_pier: { 'fill-color': '#eadfc6' }, road_pier: { 'line-color': '#eadfc6' },
      highway_path: { 'line-color': '#d9ccb2' }, highway_minor: { 'line-color': '#fbf7ee' },
      highway_major_casing: { 'line-color': 'rgba(160,148,124,0.7)' }, highway_major_inner: { 'line-color': '#fffaf0' }, highway_major_subtle: { 'line-color': '#f4ecdc' },
      highway_motorway_casing: { 'line-color': 'rgba(150,138,114,0.8)' }, highway_motorway_inner: { 'line-color': '#fff6e2' }, highway_motorway_subtle: { 'line-color': '#f4ecdc' },
      railway_transit: { 'line-color': '#b8ad98' }, railway_minor: { 'line-color': '#b8ad98' }, railway: { 'line-color': '#b8ad98' },
      railway_transit_dashline: { 'line-color': '#eadfc6' }, railway_minor_dashline: { 'line-color': '#eadfc6' }, railway_dashline: { 'line-color': '#eadfc6' },
      water_name: { 'text-color': '#2f6a92', 'text-halo-color': 'rgba(255,255,255,0.7)' },
      highway_name_other: { 'text-color': '#6d6455', 'text-halo-color': 'rgba(255,250,240,0.9)' }, highway_name_motorway: { 'text-color': '#5f5646' },
      boundary_state: { 'line-color': '#b4a68c' }, 'boundary_country_z0-4': { 'line-color': '#a8977a' }, 'boundary_country_z5-': { 'line-color': '#a8977a' },
      bld3d: { 'fill-extrusion-color': '#d2c5ab' },
      'hw-d': { 'line-color': '#8d8676' }
    },
    placeText: { 'text-color': '#4a4031', 'text-halo-color': 'rgba(255,250,238,0.85)' },
    orig: null
  };
  function addTerrain(map, omt) {
    const before = map.getLayer('waterway') ? 'waterway' : (map.getStyle().layers.find(l => l.type === 'line') || {}).id;
    const lc = (id, cls, color, op) => map.addLayer({ id, type: 'fill', source: omt, 'source-layer': 'landcover', filter: ['in', ['get', 'class'], ['literal', cls]],
      layout: { visibility: 'none' }, paint: { 'fill-color': color, 'fill-opacity': op } }, before);
    lc('ter-sand', ['sand'], '#efd9a6', 0.9);
    lc('ter-green', ['grass', 'wood', 'farmland', 'wetland'], '#b3d69a', 0.85);
    map.addLayer({ id: 'ter-golf', type: 'fill', source: omt, 'source-layer': 'landuse', filter: ['in', ['get', 'class'], ['literal', ['pitch', 'stadium', 'cemetery']]],
      layout: { visibility: 'none' }, paint: { 'fill-color': '#c2dca9', 'fill-opacity': 0.8 } }, before);
    map.addLayer({ id: 'ter-park', type: 'fill', source: omt, 'source-layer': 'park', layout: { visibility: 'none' }, paint: { 'fill-color': '#b8d89c', 'fill-opacity': 0.7 } }, before);
    map.addSource('ter-dem', { type: 'raster-dem', tiles: C.terrain.dem, tileSize: 256, maxzoom: C.terrain.maxzoom, encoding: 'terrarium', attribution: C.terrain.attribution });
    map.addLayer({ id: 'ter-hill', type: 'hillshade', source: 'ter-dem', layout: { visibility: 'none' },
      paint: { 'hillshade-exaggeration': 0.55, 'hillshade-shadow-color': '#7a6a4f', 'hillshade-highlight-color': '#fffaf0', 'hillshade-accent-color': '#9c8a68' } }, before);
    let pref = null; try { pref = localStorage.getItem('atlas-base'); } catch (e) {}
    const on = pref ? pref === 'terrain' : !!C.terrain.on;
    map.addControl(new BaseCtl(on), 'top-right');
    TER.start = on;
  }
  U.setTerrain = function (map, on) {
    const st = map.getStyle(); if (!st) return;
    if (!TER.orig) { // remember the dark style's own colours once
      TER.orig = {};
      st.layers.forEach(l => {
        const keys = Object.keys(TER.paint[l.id] || {}).concat(l.type === 'symbol' && l['source-layer'] === 'place' ? Object.keys(TER.placeText) : []);
        keys.forEach(k => { (TER.orig[l.id] = TER.orig[l.id] || {})[k] = map.getPaintProperty(l.id, k); });
      });
    }
    st.layers.forEach(l => {
      const p = l.type === 'symbol' && l['source-layer'] === 'place' ? TER.placeText : TER.paint[l.id];
      if (!p) return;
      Object.keys(p).forEach(k => { const v = on ? p[k] : (TER.orig[l.id] || {})[k]; if (v !== undefined) map.setPaintProperty(l.id, k, v); });
    });
    ['ter-sand', 'ter-green', 'ter-golf', 'ter-park', 'ter-hill'].forEach(id => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'));
    map.getContainer().classList.toggle('terrain', on);
    U.terrainOn = on;
    document.querySelectorAll('.basectl button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.b === 'terrain') === on)));
  };
  class BaseCtl {
    constructor(on) { this.on = on; }
    onAdd(map) {
      const d = document.createElement('div');
      d.className = 'maplibregl-ctrl basectl';
      d.innerHTML = '<button type="button" data-b="map">Map</button><button type="button" data-b="terrain">Terrain</button>';
      d.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        const on = b.dataset.b === 'terrain';
        try { localStorage.setItem('atlas-base', on ? 'terrain' : 'map'); } catch (err) {}
        U.setTerrain(map, on);
      });
      return d;
    }
    onRemove() {}
  }

  U.setLayer = function (map, id, on) {
    (U.layerGroups[id] || []).forEach(l => map.getLayer(l) && map.setLayoutProperty(l, 'visibility', on ? 'visible' : 'none'));
  };

  const STATUS_WORD = { EXISTING: 'Open', 'UNDER CONSTRUCTION': 'Under construction', ANNOUNCED: 'Announced' };
  U.featureHTML = function (f) {
    const p = f.properties;
    const lid = f.layer.id;
    if (lid === 'hw-e' || lid === 'hw-shield' || lid === 'hw-d') {
      const links = U.parse(p.links), srcs = U.parse(p.source_ids) || [];
      let h = '<b><span class="shd" style="--c:' + U.esc(p.colour) + '">' + U.esc(p.ref) + '</span> ' + U.esc(p.osm_name || p.route_name || '') + '</b>';
      if (p.tier === 'E') {
        h += '<div class="pk">Emirates route ' + U.esc(p.ref) + (p.osm_name && p.osm_name.replace(/ Rd$/, '') !== String(p.route_name).replace(/ Rd$/, '') ? ', whole route: ' + U.esc(p.route_name) : '') + '</div>' +
          '<div class="pn"><b class="pl">Connects</b> ' + U.esc((links || []).join(', ')) + '</div>' +
          '<div class="pn">' + U.esc(p.fact) + '</div><div class="pn"><b class="pl">Access</b> ' + U.esc(p.access) + '</div>';
      } else h += '<div class="pk">Dubai D-route (city arterial), OSM highway=' + U.esc((U.parse(p.highway) || []).join('/')) + '</div>';
      h += '<div class="ps">Line: ' + U.srcId('OSM_ROADS', 'OpenStreetMap') + (srcs.length > 1 ? '. Route facts: ' + srcs.slice(1).map(id => U.srcId(id, (U.sources[id] || {}).title ? (U.sources[id].title.split(':')[0]) : id)).join(', ') : '') + '</div>';
      return h;
    }
    if (lid === 'jn-pt') {
      return '<b>' + U.esc(p.label) + '</b><div class="pk">Junction on <span class="shd" style="--c:' + U.esc(p.colour) + '">' + U.esc(p.road) + '</span>' +
        (p.name && p.label.indexOf(p.name) < 0 ? ' · ' + U.esc(p.name) : '') + '</div><div class="pn">Name and exit number as tagged in OpenStreetMap (motorway_junction). Signage on the road may differ.</div>' +
        '<div class="ps">' + U.src('OpenStreetMap node ' + p.osm_id, 'https://www.openstreetmap.org/node/' + p.osm_id, p.checked) + '</div>';
    }
    if (lid.startsWith('lm-')) {
      const cat = U.LM[p.cat] || {};
      let h = '<b>' + U.esc(p.name) + '</b><div class="pk" style="color:' + cat.colour + '">' + U.esc(cat.label) + (p.top ? ' · top-12 anchor' : '') + '</div><div class="pn">' + U.esc(p.what) + '</div>';
      if (p.note) h += '<div class="pw">' + U.esc(p.note) + '</div>';
      if (p.osm_name) h += '<div class="pn muted">Name in OpenStreetMap: ' + U.esc(p.osm_name) + '</div>';
      h += '<div class="ps">Position and name: ' + U.src('OpenStreetMap ' + p.osm, 'https://www.openstreetmap.org/' + p.osm, p.checked) +
        (p.official && p.official !== 'null' ? '. ' + U.src('Official site', p.official, p.checked) : '') + '</div>';
      return h;
    }
    if (lid === 'poi-pt') {
      const cat = C.poiCats.find(c => c.key === p.c);
      return '<b>' + U.esc(p.n) + '</b><div class="pk">' + U.esc(cat ? cat.label : p.c) + '</div><div class="ps">OpenStreetMap, checked 14 Dec 2026' + (p.c === 'school' ? '. KHDA rating: not published here' : '') + '</div>';
    }
    let facts = p.facts; try { facts = typeof facts === 'string' ? JSON.parse(facts) : facts; } catch (e) { facts = null; }
    let lines = p.lines; try { lines = typeof lines === 'string' ? JSON.parse(lines) : lines; } catch (e) { lines = null; }
    const bits = [];
    if (p.status) bits.push(STATUS_WORD[p.status] || p.status);
    if (p.opening_year && p.status !== 'EXISTING') bits.push('target ' + p.opening_year);
    if (lines && lines.length) bits.push(lines.join(' + ') + ' line');
    let h = '<b>' + U.esc(p.name) + '</b><div class="pk">' + U.esc(bits.join(' · ')) + '</div>';
    if (p.name_status === 'unofficial') h += '<div class="pw">Station name is unofficial: RTA has not published it. Working name from OpenStreetMap.</div>';
    if (p.name_status === 'official') h += '<div class="pn">Name used by RTA or Dubai Media Office.</div>';
    if (p.geometry === 'approximate') h += '<div class="pw">Approximate location' + (p.line === 'gold' ? ': RTA named this area, not a station. Station list not published.' : '.') + '</div>';
    if (p.service_status) h += '<div class="pn">' + U.esc(p.service_status) + '</div>';
    if (facts && facts.length) h += '<ul>' + facts.slice(0, 4).map(x => '<li>' + U.esc(x) + '</li>').join('') + '</ul>';
    else if (p.notes) h += '<div class="pn">' + U.esc(String(p.notes).slice(0, 260)) + '</div>';
    if (p.source_url) h += '<div class="ps">' + U.src('Source', p.source_url, p.checked) + '</div>';
    return h;
  };

  // ------------------------------------------------------------ history charts (inline SVG, no library)
  U.HIST_SRC = 'Dubai Land Department via Data Dubai (Real Estate Transactions / Rent Contracts), exported 14 Dec 2026';
  U.HIST_CAVEAT = 'Medians shift with the mix of units sold (size, off-plan vs ready, which buildings trade), so a change is not a like-for-like price move. 2026 is year to date (to 11 Dec).';
  U.YEARS = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
  U.QUARTERS = (a, b) => U.YEARS(a, b).flatMap(y => [1, 2, 3, 4].map(q => y + 'Q' + q));
  U.pct = (v, sign) => v == null ? null : (sign && v > 0 ? '+' : '') + v.toFixed(1) + '%';
  // pick value index k from a {period: [..]} map, null when count (index nk) is under min
  U.pick = (map, cats, k, nk, min) => cats.map(c => { const r = (map || {})[c]; return r && r[k] != null && (nk == null || r[nk] >= min) ? r[k] : null; });
  U.picN = (map, cats, nk) => cats.map(c => ((map || {})[c] || [])[nk] || 0);

  /* el: container; o: {cats, series:[{label, color, dash, vals, ns, nlab}], bars:{label, vals}, fmt, h, unit} */
  U.chart = function (el, o) {
    if (!el) return;
    const W = Math.max(280, Math.round(el.clientWidth || 600)), H = o.h || 220;
    const all = o.series.flatMap(s => s.vals).filter(v => v != null);
    if (!all.length) { el.innerHTML = '<p class="note">No published points: fewer than ' + (o.min || 5) + ' records in every period.</p>'; return; }
    const m = { l: 50, r: o.bars ? 44 : 14, t: 12, b: 24 };
    let lo = Math.min(...all), hi = Math.max(...all);
    if (o.zero) lo = 0;
    const pad = (hi - lo || hi || 1) * 0.1; lo = o.zero ? 0 : Math.max(0, lo - pad); hi += pad;
    const step = niceStep((hi - lo) / 4), y0 = Math.floor(lo / step) * step, y1 = Math.ceil(hi / step) * step;
    const n = o.cats.length, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const X = i => m.l + (n === 1 ? iw / 2 : iw * i / (n - 1)), Y = v => m.t + ih * (1 - (v - y0) / (y1 - y0));
    const fmt = o.fmt || (v => U.num(Math.round(v)));
    let s = '<svg class="hc" viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '" role="img" aria-label="' + U.esc(o.aria || '') + '">';
    for (let v = y0; v <= y1 + 1e-9; v += step) s += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="hg"/><text x="' + (m.l - 6) + '" y="' + (Y(v) + 4) + '" class="hy">' + fmt(v) + '</text>';
    if (o.bars) {
      const bm = Math.max(...o.bars.vals, 1), bw = Math.max(2, iw / n * 0.55), bs = niceStep(bm / 3);
      o.bars.vals.forEach((v, i) => { if (v) s += '<rect x="' + (X(i) - bw / 2) + '" y="' + (m.t + ih * (1 - v / bm)) + '" width="' + bw + '" height="' + (ih * v / bm) + '" class="hb"><title>' + U.esc(o.cats[i] + ': ' + U.num(v) + ' ' + o.bars.label) + '</title></rect>'; });
      for (let v = bs; v <= bm; v += bs) s += '<text x="' + (W - m.r + 4) + '" y="' + (m.t + ih * (1 - v / bm) + 4) + '" class="hy hr">' + (v >= 1000 ? Math.round(v / 1000) + 'k' : v) + '</text>';
    }
    const minGap = 38, every = Math.max(1, Math.ceil(minGap / (iw / Math.max(1, n - 1))));
    const quarterly = /Q\d$/.test(o.cats[0]);
    o.cats.forEach((c, i) => {
      const show = quarterly ? c.endsWith('Q1') && (+c.slice(0, 4)) % Math.max(1, Math.ceil(every / 4)) === 0 : (i % every === 0 && n - 1 - i >= every) || i === n - 1;
      if (show) s += '<text x="' + X(i) + '" y="' + (H - 6) + '" class="hx">' + (quarterly ? c.slice(0, 4) : c) + '</text>';
    });
    o.series.forEach(se => {
      let d = '', pen = false;
      se.vals.forEach((v, i) => { if (v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; });
      s += '<path d="' + d + '" class="hl" style="stroke:' + se.color + (se.dash ? ';stroke-dasharray:5 4' : '') + '"/>';
      se.vals.forEach((v, i) => {
        if (v == null) return;
        const lone = (se.vals[i - 1] == null) && (se.vals[i + 1] == null);
        s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="' + (lone ? 3.6 : 2.6) + '" style="fill:' + se.color + '"><title>' + U.esc(se.label + ', ' + o.cats[i] + ': ' + fmt(v) + (o.unit || '') + (se.ns ? ' (' + U.num(se.ns[i]) + ' ' + (se.nlab || 'deals') + ')' : '')) + '</title></circle>';
      });
    });
    s += '</svg>';
    const leg = '<div class="hlg">' + o.series.filter(se => se.vals.some(v => v != null)).map(se => '<span><i style="--c:' + se.color + (se.dash ? ';--d:dashed' : '') + '"></i>' + U.esc(se.label) + '</span>').join('') +
      (o.bars ? '<span><i class="b"></i>' + U.esc(o.bars.label) + ' (right axis)</span>' : '') + '</div>';
    el.innerHTML = s + leg;
  };
  function niceStep(x) {
    const p = Math.pow(10, Math.floor(Math.log10(x || 1))), f = x / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }
  U.histSource = (checked) => '<p class="hsrc">Source: ' + U.src(U.HIST_SRC, 'https://data.dubai/', null) + '. ' + U.esc(U.HIST_CAVEAT) + '</p>';
  U.growthChip = (label, g, opts) => {
    opts = opts || {};
    if (!g) return '';
    if (g.cagr == null) return '<span class="gchip na"><b>' + label + '</b> not enough deals <small>(n ' + U.num(g.n_from) + ' in ' + g.from + ', ' + U.num(g.n_to) + ' in ' + g.to + '; needs 10+ in both)</small></span>';
    const v = opts.cagr ? g.cagr : g.pct;
    return '<span class="gchip ' + (v >= 0 ? 'up' : 'dn') + '"><b>' + label + '</b> ' + U.pct(v, true) + (opts.cagr ? ' a year' : '') +
      ' <small>' + (opts.cagr ? U.pct(g.pct, true) + ' total, ' : '') + 'AED ' + U.num(g.m_from) + ' to ' + U.num(g.m_to) + '/sq ft, n ' + U.num(g.n_from) + ' to ' + U.num(g.n_to) + '</small></span>';
  };
  U.growthChips = g => g ? U.growthChip('1 year (2025 to 2026)', g['1y']) + U.growthChip('3 years (2023 to 2026)', g['3y']) + U.growthChip('5 years (2021 to 2026)', g['5y'], { cagr: true }) : '';
})();
