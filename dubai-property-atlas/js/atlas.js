/* Atlas home: auto tour of priority areas, project pins, filters and list. Config in js/city.js. */
(function () {
  const C = window.CITY, $ = s => document.querySelector(s);
  const state = { data: null, filtered: [], shown: 60, paused: false, stop: -1, timer: null, userMoved: false };
  const GROUP_RANK = {};
  C.priority.concat(C.blueLineGroups).forEach((g, i) => GROUP_RANK[g] = i);

  $('#tagline').textContent = C.tagline;

  U.getJSON('data/index.json').then(init).catch(err => {
    $('#count').innerHTML = '<span class="err">Could not load project data (' + U.esc(err.message) + ').</span>';
  });

  function init(d) {
    state.data = d;
    d.projects.forEach(p => { p.dev = d.developers[p.dv]; p.area = d.areas[p.a]; p.price = p.pp != null ? p.pp : p.ap; p.pbasis = p.pp != null ? 'project' : (p.ap != null ? 'area' : null); });
    d.projects.sort((a, b) => (rank(a) - rank(b)) || a.n.localeCompare(b.n));
    $('#meta').innerHTML = U.num(d.count) + ' projects from the ' + U.src('DLD project status register', C.regulator.statusUrl, d.checked) +
      '. Deals and rents: ' + U.src('DLD Open Data, 2026 to date', C.regulator.openDataUrl, d.checked) + '.';
    $('#foot').innerHTML = '<p>' + U.esc(C.attribution) + '</p><p>Unknown values are shown as "not published". Nothing on this page is estimated unless it says so. Built by <a href="' + C.maker.url + '" target="_blank" rel="noopener">' + U.esc(C.maker.name) + '</a>.</p>';
    buildFilters(d);
    buildPanels();
    buildHistory();
    readHash();
    applyFilters(false);
    buildMap(d);
  }
  const rank = p => p.g == null ? 99 : (GROUP_RANK[p.g] ?? 50);

  // ------------------------------------------------------------ filters
  function buildFilters(d) {
    const groups = {}; d.projects.forEach(p => { if (p.g) groups[p.g] = (groups[p.g] || 0) + 1; });
    const others = {}; d.projects.forEach(p => { if (!p.g) others[p.area] = (others[p.area] || 0) + 1; });
    let h = '<option value="">All areas (' + U.num(d.count) + ')</option><optgroup label="Priority areas">';
    C.priority.forEach(g => groups[g] && (h += '<option value="g:' + U.esc(g) + '">' + U.esc(g) + ' (' + groups[g] + ')</option>'));
    h += '</optgroup><optgroup label="Blue Line corridor (2029)">';
    C.blueLineGroups.forEach(g => groups[g] && (h += '<option value="g:' + U.esc(g) + '">' + U.esc(g.replace('Blue Line: ', '')) + ' (' + groups[g] + ')</option>'));
    h += '</optgroup><optgroup label="Other DLD areas">';
    Object.keys(others).sort().forEach(a => h += '<option value="a:' + U.esc(a) + '">' + U.esc(a) + ' (' + others[a] + ')</option>');
    $('#area').innerHTML = h + '</optgroup>';
    const ys = d.projects.map(p => p.h).filter(Boolean), y0 = Math.min(...ys), y1 = Math.max(...ys);
    let yo = '<option value="">Any</option>'; for (let y = y0; y <= y1; y++) yo += '<option>' + y + '</option>';
    $('#hfrom').innerHTML = yo; $('#hto').innerHTML = yo;
    ['#q', '#area', '#status', '#hfrom', '#hto', '#pmin', '#pmax', '#own', '#hwy'].forEach(s => $(s).addEventListener(s === '#q' || s === '#pmin' || s === '#pmax' ? 'input' : 'change', () => applyFilters(s === '#area')));
    $('#clear').addEventListener('click', () => { $('#filters').reset(); applyFilters(true); });
    $('#more').addEventListener('click', () => { state.shown += 60; renderList(); });
  }

  function readHash() {
    const q = new URLSearchParams(location.hash.slice(1));
    const set = (k, s) => { if (q.has(k)) { const el = $(s); if (el.type === 'checkbox') el.checked = q.get(k) === '1'; else el.value = q.get(k); } };
    set('q', '#q'); set('area', '#area'); set('status', '#status'); set('from', '#hfrom'); set('to', '#hto'); set('min', '#pmin'); set('max', '#pmax'); set('own', '#own'); set('hw', '#hwy');
  }
  function writeHash() {
    const q = new URLSearchParams();
    const put = (k, v) => v && q.set(k, v);
    put('q', $('#q').value.trim()); put('area', $('#area').value); put('status', $('#status').value); put('from', $('#hfrom').value);
    put('to', $('#hto').value); put('min', $('#pmin').value); put('max', $('#pmax').value); put('own', $('#own').checked ? '1' : ''); put('hw', $('#hwy').value);
    history.replaceState(null, '', q.toString() ? '#' + q : location.pathname);
  }

  function applyFilters(fly) {
    const d = state.data; if (!d) return;
    const q = $('#q').value.trim().toLowerCase(), area = $('#area').value, st = $('#status').value;
    const hw = +$('#hwy').value || 0, hf = +$('#hfrom').value || 0, ht = +$('#hto').value || 9999, pmin = +$('#pmin').value || 0, pmax = +$('#pmax').value || Infinity, own = $('#own').checked;
    state.filtered = d.projects.filter(p => {
      if (q && !(p.n.toLowerCase().includes(q) || p.dev.toLowerCase().includes(q) || String(p.id) === q)) return false;
      if (area.startsWith('g:') && p.g !== area.slice(2)) return false;
      if (area.startsWith('a:') && p.area !== area.slice(2)) return false;
      if (st && p.s !== st) return false;
      if ((hf || ht < 9999) && (p.h == null || p.h < hf || p.h > ht)) return false;
      if (own && p.pp == null) return false;
      if (hw && (p.hk == null || p.hk > hw)) return false;
      if ((pmin || pmax < Infinity) && (p.price == null || p.price < pmin || p.price > pmax)) return false;
      return true;
    });
    state.shown = 60;
    writeHash();
    renderList();
    if (state.map && state.map.getSource('projects')) {
      state.map.getSource('projects').setData(toGeo(state.filtered));
      if (fly) fitFiltered();
    }
  }

  function renderList() {
    const f = state.filtered, n = f.length;
    const pins = f.filter(p => p.lat != null).length;
    $('#count').innerHTML = '<b>' + U.num(n) + '</b> project' + (n === 1 ? '' : 's') + (n !== pins ? ' <span class="muted">(' + (n - pins) + ' without a usable DLD map pin)</span>' : '');
    $('#list').innerHTML = f.slice(0, state.shown).map(item).join('') || '<li class="empty">No project matches these filters.</li>';
    $('#more').hidden = n <= state.shown;
  }

  function item(p) {
    const s = C.status[p.s];
    const price = p.price == null ? U.np : U.aed(p.price) + '<small>/sq ft' + (p.pbasis === 'area' ? ', area' : '') + '</small>';
    const hand = p.h ? (p.s === 'F' ? 'Done ' : 'Due ') + p.h : 'Handover ' + U.np;
    return '<li><a href="' + C.projectUrl(p.id) + '"><span class="li-n">' + U.esc(p.n) + (p.m ? ' <em class="tag">video</em>' : '') + '</span>' +
      '<span class="li-d">' + U.esc(p.dev) + ' · ' + U.esc(p.g || p.area) + '</span>' +
      '<span class="li-r"><i style="--c:' + s.color + '"></i>' + s.short + (p.s === 'A' ? ' ' + Math.round(p.pc) + '%' : '') + ' · ' + hand + '<b>' + price + '</b></span></a>' +
      (p.lat != null ? '<button type="button" class="li-map" data-id="' + p.id + '" aria-label="Show ' + U.esc(p.n) + ' on the map">Map</button>' : '') + '</li>';
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.li-map'); if (!b || !state.map) return;
    const p = state.data.projects.find(x => x.id === +b.dataset.id); if (!p) return;
    stopTour();
    state.map.flyTo({ center: [p.lng, p.lat], zoom: 15, pitch: 60, duration: 2200 });
    state.map.once('moveend', () => openPopup(p));
    if (U.mobile()) document.querySelector('.mapwrap').scrollIntoView({ behavior: 'smooth' });
  });

  // ------------------------------------------------------------ Dubai price history + areas by 5-year growth (DLD bulk export)
  function buildHistory() {
    const el = $('#histPanel');
    U.getJSON('data/history.json').then(H => {
      const D = H.dubai, last = D.y['2026'], first = D.y['2021'];
      el.innerHTML = '<h2>Dubai prices since 2015</h2><p class="xl">Median AED per sq ft of residential sales registered with DLD (line) and the number of deals (bars). 2026 so far: AED ' + U.num(last[0]) + '/sq ft over ' + U.num(last[1]) + ' deals; 2021: AED ' + U.num(first[0]) + ' over ' + U.num(first[1]) + '.</p>' +
        '<div class="seg" role="group" aria-label="Period"><button type="button" class="on" data-hh="y">Yearly</button><button type="button" data-hh="q">Quarterly</button></div>' +
        '<div class="hchart" id="hcDubai"></div><div class="gchips">' + U.growthChips(D.g) + '</div>' +
        '<p class="xs">Residential = flats, villas and hotel apartments with Residential usage; Sales group only (no gifts or mortgages); 1st to 99th percentile of AED/sq ft per area and year kept. All DLD Sales-group deals of every property type in 2024: ' + U.num(D.all_sales_group['2024'][0]) + ' (DLD reported about 180,000).</p>' + U.histSource().replace('class="hsrc"', 'class="xs hsrc"') +
        '<h2 class="h2s">Areas by 5-year growth</h2><p class="xl">Yearly rate (CAGR) of the median AED per sq ft, 2021 to 2026 year to date, by DLD registry area. Thin areas swing with which buildings sold, so the default view needs 100 or more deals in both years.</p>' +
        '<div class="seg" role="group" aria-label="Minimum deals"><button type="button" class="on" data-min="100">100+ deals both years</button><button type="button" data-min="10">10+ deals (minimum)</button></div>' +
        '<ol class="rank" id="rank5"></ol><button type="button" class="more" id="rankMore">Show all</button>' +
        '<p class="xs">n = residential deals in 2021 and in 2026. A rise in the median can come from a richer mix (more new or off-plan units, different buildings) as well as from prices; the off-plan share at both ends shows how far the mix moved. ' + U.esc(U.HIST_SRC) + '.</p>';
      let min = 100, all = false;
      const draw = per => {
        const cats = per === 'q' ? U.QUARTERS(2020, 2026) : U.YEARS(2015, 2026);
        U.chart($('#hcDubai'), { cats, h: 200, unit: ' AED/sq ft', aria: 'Dubai median AED per square foot', series: [{ label: 'Dubai median AED/sq ft', color: '#d9b47a', vals: U.pick(D[per], cats, 0, 1, 5), ns: U.picN(D[per], cats, 1) }],
          bars: { label: 'deals', vals: U.picN(D[per], cats, 1) } });
      };
      const list = () => {
        const rows = H.rank5.filter(r => r.n0 >= min && r.n1 >= min), show = all ? rows : rows.slice(0, 10);
        const max = Math.max(...rows.map(r => Math.abs(r.c5)), 1);
        $('#rank5').innerHTML = show.map(r => '<li><div class="rk-h">' + (r.in ? '<a href="#area=' + encodeURIComponent('a:' + r.a) + '">' + U.esc(r.a) + '</a>' : U.esc(r.a)) +
          '<b class="' + (r.c5 >= 0 ? 'up' : 'dn') + '">' + U.pct(r.c5, true) + '/yr</b></div><span class="bar" style="--w:' + Math.round(100 * Math.abs(r.c5) / max) + '%"></span>' +
          '<div class="rk-d">AED ' + U.num(r.m0) + ' to ' + U.num(r.m1) + '/sq ft (' + U.pct(r.p5, true) + ' total) · n ' + U.num(r.n0) + ' to ' + U.num(r.n1) + ' · off-plan ' + Math.round(r.o0 * 100) + '% to ' + Math.round(r.o1 * 100) + '%</div></li>').join('');
        $('#rankMore').hidden = rows.length <= 10;
        $('#rankMore').textContent = all ? 'Show top 10' : 'Show all ' + rows.length;
      };
      draw('y'); list();
      el.querySelectorAll('[data-hh]').forEach(b => b.addEventListener('click', () => { el.querySelectorAll('[data-hh]').forEach(x => x.classList.toggle('on', x === b)); draw(b.dataset.hh); }));
      el.querySelectorAll('[data-min]').forEach(b => b.addEventListener('click', () => { el.querySelectorAll('[data-min]').forEach(x => x.classList.toggle('on', x === b)); min = +b.dataset.min; list(); }));
      $('#rankMore').addEventListener('click', () => { all = !all; list(); });
      $('#rank5').addEventListener('click', e => { const a = e.target.closest('a'); if (a) setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 0); });
    }).catch(err => { el.innerHTML = '<p class="err">Could not load the price history (' + U.esc(err.message) + ').</p>'; });
  }

  // ------------------------------------------------------------ roads, landmarks, evidence panels
  function buildPanels() {
    const L = U.LM, roadsC = C.roads;
    const swatch = (c, cls) => '<i class="' + (cls || 'sw') + '" style="--c:' + c + '"></i>';
    $('#mapkey').innerHTML = '<div class="mk-row"><b>E-roads</b>' + Object.entries(roadsC).map(([r, o]) => '<span class="shd" style="--c:' + o.colour + '">' + r + '</span>').join('') +
      '<span class="mk-d">' + swatch('#c9ced6', 'ln') + 'D-roads</span><span class="mk-d"><i class="jn"></i>Junction</span></div>' +
      '<div class="mk-row"><b>Places</b><span>' + swatch(L.landmark.colour, 'ic star') + 'Landmark</span><span>' + swatch(L.attraction.colour, 'ic dia') + 'Attraction</span><span>' + swatch(L.hotel.colour, 'ic hot') + 'Luxury hotel</span></div>';
    Promise.all([U.getJSON('data/layers/highways.geojson'), U.getJSON('data/sources.json'), U.getJSON('data/evidence.json'), U.getJSON('data/layers/landmarks.geojson')]).then(([hw, src, ev, lm]) => {
      Object.assign(U.sources, src);
      const S = id => src[id] ? U.src(srcShort(src[id].title), src[id].url, src[id].checked) : '';
      function srcShort(t) { const m = t.match(/^Wikipedia: (E \d+)/); return m ? 'Wikipedia ' + m[1] : t.startsWith('UAE Government') ? 'u.ae (UAE Government)' : t.startsWith('OpenStreetMap') ? 'OpenStreetMap' : t.split(':')[0]; }
      $('#roadsPanel').innerHTML = '<h2>Roads that connect emirates</h2><p class="xl">Six E-routes run through Dubai. E11, E311 and E611 run side by side up the coast; E44, E66 and E77 head inland. Being near one is an access fact (commute time, reach to other emirates, freight routes), not a promise about prices.</p>' +
        Object.entries(hw.routes).map(([ref, r]) => '<div class="rt"><div class="rt-h"><span class="shd" style="--c:' + r.colour + '">' + ref + '</span><b>' + U.esc(r.label) + '</b></div>' +
          '<div class="rt-l"><span>Links</span>' + U.esc(r.links.join(' · ')) + '</div><p>' + U.esc(r.access) + '</p><p class="rt-s">' + r.sources.map(S).join(' ') + '</p></div>').join('') +
        '<p class="xs">Lines, refs and names: ' + S('OSM_ROADS') + '. Junction names and exit numbers are OSM tags. D-routes are Dubai city arterials (RTA numbering, ' + S('WIKI_DXB_ROUTES') + ').</p>';
      const tops = lm.features.filter(f => f.properties.top).map(f => f.properties.name);
      const nH = lm.features.filter(f => f.properties.hotel).length;
      $('#lmPanel').innerHTML = '<h2>Landmarks and luxury hotels</h2><p class="xl">' + lm.features.filter(f => f.properties.cat !== 'hotel').length + ' landmarks and tourism anchors and ' + nH + ' luxury hotels, all positioned from OpenStreetMap. Top 12, always labelled: ' + U.esc(tops.join(', ')) + '.</p>' +
        '<p class="xs">Luxury hotel = OSM tourism=hotel tagged 5 stars, or one of these brands: Address, Armani, Bulgari, Four Seasons, Ritz-Carlton, Jumeirah, One&amp;Only, Mandarin Oriental, St. Regis. Burj Al Arab is often called "7-star": a marketing phrase, not an official rating. ' + S('OSM_LANDMARKS') + '.</p>';
      $('#evidence').innerHTML = evTable('2026 prices by distance to the nearest E-road', ev.roads, ev) + evTable('2026 prices by distance to the nearest top-12 landmark', ev.landmarks, ev) +
        '<p class="ev-c"><b>Correlation in 2026 sales, not cause; location, project age and mix also matter.</b> Most projects 3 km or more from an E-road are in island and waterfront DLD areas (' + U.esc(ev.roads.far_areas.map(x => x.area + ', ' + x.n).join('; ')) + ' projects), which sell high. That is why the road bands do not fall in a straight line.</p>' +
        '<p class="xs">' + U.esc(ev.sample) + '. ' + U.esc(ev.value) + '. ' + U.esc(ev.distance) + '. Bands with fewer than ' + ev.min_band_n + ' projects are not shown. ' + U.src('DLD Open Data, 2026 to date', C.regulator.openDataUrl, ev.checked) + '; ' + S('OSM_ROADS') + '.</p>';
    }).catch(err => { $('#evidence').innerHTML = '<p class="err">Could not load the road and evidence data (' + U.esc(err.message) + ').</p>'; });
  }
  function evTable(title, blk, ev) {
    const max = Math.max(...blk.bands.map(b => b.median_aed_per_sqft || 0));
    return '<h2>' + title + '</h2><table class="ev"><thead><tr><th>Distance</th><th>Median AED/sq ft</th><th class="n">Projects</th><th class="n">Deals</th></tr></thead><tbody>' +
      blk.bands.map(b => '<tr><td>' + b.band + '</td><td>' + (b.median_aed_per_sqft == null ? '<span class="np">too few (n&lt;' + ev.min_band_n + ')</span>' :
        '<span class="bar" style="--w:' + Math.round(100 * b.median_aed_per_sqft / max) + '%"></span>' + U.num(b.median_aed_per_sqft)) + '</td><td class="n">' + U.num(b.n) + '</td><td class="n">' + U.num(b.deals) + '</td></tr>').join('') + '</tbody></table>';
  }

  const toGeo = list => ({ type: 'FeatureCollection', features: list.filter(p => p.lat != null).map(p => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [p.lng, p.lat] }, properties: { id: p.id, n: p.n, s: p.s, cc: p.cc } })) });

  // ------------------------------------------------------------ map
  function buildMap(d) {
    const mob = U.mobile(), ov = mob ? C.overviewMobile : C.overview;
    let map;
    try {
      map = new maplibregl.Map({ container: 'map', style: C.style, center: ov.center, zoom: ov.zoom, pitch: ov.pitch, bearing: ov.bearing, maxPitch: 75, attributionControl: { compact: true } });
    } catch (e) { $('#map').innerHTML = '<p class="maperr">The map needs WebGL, which this browser has turned off. The project list still works.</p>'; return; }
    state.map = map; window.__map = map; // __map: QA hook only
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    map.on('load', () => {
      U.addOverlays(map, '', { onClickTop: e => {
        const f = map.queryRenderedFeatures(e.point, { layers: ['proj'] })[0];
        if (!f) return false;
        openPopup(state.data.projects.find(p => p.id === f.properties.id)); return true;
      } });
      map.addSource('projects', { type: 'geojson', data: toGeo(state.filtered) });
      map.addLayer({ id: 'proj', type: 'circle', source: 'projects', paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 2.6, 13, 5.5, 16, 9],
        'circle-color': ['match', ['get', 's'], 'F', C.status.F.color, C.status.A.color],
        'circle-opacity': ['case', ['==', ['get', 'cc'], 'low'], 0.15, 0.92],
        'circle-stroke-color': ['case', ['==', ['get', 'cc'], 'low'], '#f0f0f0', '#0b0c0e'],
        'circle-stroke-width': ['case', ['==', ['get', 'cc'], 'low'], 1.4, 0.8] } });
      map.addLayer({ id: 'proj-label', type: 'symbol', source: 'projects', minzoom: 14.2, layout: { 'text-field': ['get', 'n'], 'text-font': C.font, 'text-size': 11.5, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-optional': true },
        paint: { 'text-color': '#f1efe8', 'text-halo-color': '#0b0c0e', 'text-halo-width': 1.4 } });
      // road shields and the top-12 landmarks sit above the project pins so they stay readable
      ['hw-shield', 'lm-top'].forEach(id => map.getLayer(id) && map.moveLayer(id));
      map.on('mouseenter', 'proj', () => map.getCanvas().style.cursor = 'pointer');
      map.on('mouseleave', 'proj', () => map.getCanvas().style.cursor = '');
      buildLayerToggles(map);
      buildTour(d.tour.filter(t => C.priority.includes(t.group)));
      document.body.classList.add('map-ready');
      if ($('#area').value) { fitFiltered(); stopTour(); } else map.once('idle', () => !state.paused && go(0));
    });
    ['mousedown', 'touchstart', 'wheel'].forEach(ev => map.getCanvasContainer().addEventListener(ev, () => stopTour(), { passive: true }));
  }

  function fitFiltered() {
    const pts = state.filtered.filter(p => p.lat != null && p.cc !== 'low');
    if (!pts.length || !state.map) return;
    stopTour();
    const b = new maplibregl.LngLatBounds(); pts.forEach(p => b.extend([p.lng, p.lat]));
    state.map.fitBounds(b, { padding: U.mobile() ? 40 : { top: 80, bottom: 120, left: 60, right: 60 }, maxZoom: 15, pitch: 50, duration: 1800 });
  }

  function openPopup(p) {
    if (!p) return;
    const s = C.status[p.s];
    const price = p.price == null ? U.np : U.aed(p.price) + ' per sq ft <small>(' + (p.pbasis === 'area' ? 'DLD area median' : 'own deals') + ', 2026)</small>';
    const h = '<b>' + U.esc(p.n) + '</b><div class="pk">' + U.esc(p.dev) + '</div>' +
      '<div class="pn">' + s.label + (p.s === 'A' ? ', ' + p.pc + '% complete' : '') + '. ' + (p.h ? (p.s === 'F' ? 'Completed ' : 'Planned completion ') + p.h : 'Completion date ' + U.np) + '.</div>' +
      '<div class="pn">' + price + '</div>' +
      (p.cc === 'low' ? '<div class="pw">Pin confidence low: DLD coordinate is far from the other projects in this area.</div>' : '') +
      '<a class="pbtn" href="' + C.projectUrl(p.id) + '">Open project</a>';
    new maplibregl.Popup({ maxWidth: '290px', className: 'pop' }).setLngLat([p.lng, p.lat]).setHTML(h).addTo(state.map);
  }

  function buildLayerToggles(map) {
    $('#layers').innerHTML = C.layers.map(l => '<button type="button" data-l="' + l.id + '" aria-pressed="' + l.on + '">' + U.esc(l.label) + '</button>').join('');
    $('#layers').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on); U.setLayer(map, b.dataset.l, on);
    });
  }

  // ------------------------------------------------------------ auto tour of priority areas
  function buildTour(stops) {
    state.stops = stops;
    $('#chips').innerHTML = stops.map((t, i) => '<button type="button" role="tab" data-i="' + i + '">' + U.esc(t.group) + '</button>').join('');
    $('#chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.paused = false; go(+b.dataset.i); });
    $('#pp').addEventListener('click', () => {
      if (state.paused) { state.paused = false; go((state.stop + 1) % stops.length); }
      else stopTour();
    });
  }

  function go(i) {
    const t = state.stops[i]; if (!t || !state.map) return;
    clearTimeout(state.timer);
    state.stop = i; state.paused = false;
    $('#pp').textContent = 'Pause tour'; $('#pp').setAttribute('aria-pressed', 'false');
    document.querySelectorAll('#chips button').forEach((b, j) => b.classList.toggle('on', j === i));
    const cb = document.querySelector('#chips button.on'); cb && cb.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    caption(t);
    const mob = U.mobile(), map = state.map;
    const bearing = (map.getBearing() + 35) % 360;
    map.flyTo({ center: t.center, zoom: mob ? C.stopZoomMobile : C.stopZoom, pitch: C.stopPitch, bearing, duration: 4200, essential: true });
    map.once('moveend', () => {
      if (state.paused || state.stop !== i) return;
      map.easeTo({ bearing: bearing + 25, duration: C.stopSeconds * 1000, easing: x => x });
      state.timer = setTimeout(() => !state.paused && go((i + 1) % state.stops.length), C.stopSeconds * 1000);
    });
  }

  function stopTour() {
    if (state.paused) return;
    state.paused = true; clearTimeout(state.timer);
    state.map && state.map.stop();
    $('#pp').textContent = 'Play tour'; $('#pp').setAttribute('aria-pressed', 'true');
  }

  function caption(t) {
    const m = t.sample || {};
    const mins = [['downtown', 'Downtown'], ['dxb', 'DXB'], ['dwc', 'DWC'], ['marina', 'Marina']].filter(([k]) => m[k] != null)
      .map(([k, l]) => '<li><span>' + l + '</span><b>' + m[k] + ' min</b></li>').join('');
    $('#cap').innerHTML = '<div class="c-k">Priority area ' + (state.stop + 1) + ' of ' + state.stops.length + '</div>' +
      '<h2>' + U.esc(t.group) + '</h2>' +
      '<ul class="c-f"><li><span>DLD projects (active + finished since 2024)</span><b>' + t.projects + '</b></li>' +
      '<li><span>Under construction</span><b>' + t.active + '</b></li>' +
      '<li><span>Area median 2026, per sq ft</span><b>' + (t.area_ppsf ? U.aed(t.area_ppsf) : U.np) + '</b></li>' +
      '<li><span>Area median rent 2026, a year</span><b>' + (t.area_rent ? U.aed(t.area_rent) : U.np) + '</b></li></ul>' +
      (mins ? '<div class="c-m"><div class="c-k2">Drive from a sample point in the area, free-flow</div><ul>' + mins + '</ul></div>' : '') +
      (t.gold ? '<p class="c-w">Gold Line area nearby: ' + U.esc(t.gold) + ' (approximate, target 2032, stations not published).</p>' : '') +
      (t.blue ? '<p class="c-w">Blue Line station within ' + t.blue.km + ' km: ' + U.esc(t.blue.name) + (t.blue.name_status === 'official' ? '' : ' (name unofficial)') + ', target 2029.</p>' : '') +
      '<p class="c-s">DLD registry area ' + U.esc(t.dld_area) + '. Medians from ' + U.num(t.area_ppsf_n) + ' deals and ' + U.num(t.area_rent_n) + ' Ejari contracts, checked ' + U.date(state.data.checked) + '.</p>' +
      '<div class="c-p"><i style="animation-duration:' + (C.stopSeconds + 4.2) + 's"></i></div>';
  }
})();
