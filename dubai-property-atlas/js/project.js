/* Project page: DLD record, 2026 prices and rents, commute minutes, nearby places, official embeds, 360 slot. */
(function () {
  const C = window.CITY, $ = s => document.querySelector(s);
  const id = new URLSearchParams(location.search).get('p');
  const root = $('#proj');
  if (!id || !/^\d+$/.test(id)) { root.innerHTML = '<p>No project chosen. <a href="../">Back to the atlas</a>.</p>'; return; }

  Promise.all([U.getJSON('../data/p/' + id + '.json'), U.getJSON('../data/areas.json'), U.getJSON('../data/panos.json'),
    U.getJSON('../data/history.json').catch(() => null)])
    .then(([p, areas, panos, hist]) => { HIST = hist; render(p, areas.areas[p.area] || {}, (panos.projects || {})[id]); })
    .catch(() => { root.innerHTML = '<p>Project ' + U.esc(id) + ' is not in this dataset. <a href="../">Back to the atlas</a>.</p>'; });
  let HIST = null;

  const DLD = (checked) => U.src('DLD project status', C.regulator.statusUrl, checked);
  const OD = (checked) => U.src('DLD Open Data', C.regulator.openDataUrl, checked);

  function render(p, area, pano) {
    document.title = p.name + ': Dubai Property Atlas';
    const fin = p.status === 'Finished', st = C.status[fin ? 'F' : 'A'];
    const head = '<div class="crumb"><a href="../">Atlas</a> / ' + (p.priority_group ? '<a href="../#area=' + encodeURIComponent('g:' + p.priority_group) + '">' + U.esc(p.priority_group) + '</a>' : '<a href="../#area=' + encodeURIComponent('a:' + p.area) + '">' + U.esc(p.area) + '</a>') + '</div>' +
      '<div class="p-head"><div><h1>' + U.esc(p.name) + '</h1>' +
      '<p class="p-sub">by <b>' + U.esc(p.developer) + '</b> in ' + U.esc(p.priority_group || p.area) + (p.priority_group ? ' <span class="muted">(DLD area ' + U.esc(p.area) + ')</span>' : '') + '</p>' +
      '<span class="chip"><i style="--c:' + st.color + '"></i>' + st.label + '</span>' +
      '<span class="chip">' + (fin ? 'Completed ' : 'Planned completion ') + (U.date(p.completion_date) || 'not published') + '</span>' +
      '<span class="chip">DLD project ' + p.dld_project_no + '</span>' +
      (p.dev_brand ? '<a class="chip dev" href="../developers/' + (p.dev_brand.card ? '#dev-' + p.dev_brand.id : '#tiers') + '">' + U.esc(p.dev_brand.name) + (p.dev_brand.tier ? ', Tier ' + p.dev_brand.tier + ' by 2026 DLD share' : '') + '</a>' : '') +
      (p.coord_code === 'low' ? '<span class="chip warn">Map pin confidence low</span>' : '') +
      '</div><div>' + headPrice(p, area) +
      '<div class="note">' + U.num(p.pct_complete) + '% complete per DLD' + (p.last_inspection_date ? ', last site inspection ' + U.date(p.last_inspection_date) : '') + '</div>' +
      '<div class="progress" role="img" aria-label="' + p.pct_complete + ' percent complete"><i style="width:' + Math.min(100, p.pct_complete || 0) + '%"></i></div></div></div>';

    root.innerHTML = head + mapBlock(p) + numbers(p) + prices(p, area) + histSec(p) + commute(p) + locationSec(p) + nearby(p) + media(p) + panoBlock(p, pano) + photosAmenities(p) + trust(p);
    try { mountHist(p); } catch (e) { console.error('history charts: ' + e.message); }
    if (p.lat != null) buildMap(p);
    root.addEventListener('click', onEmbedClick);
    if (pano && pano.scenes && pano.scenes.length) loadPannellum(pano);
  }

  function headPrice(p, area) {
    const own = p.sales_basis === 'project' && p.sales_2026;
    const v = own ? p.sales_2026.median_aed_per_sqft : (area.sales_2026 || {}).median_aed_per_sqft;
    if (v == null) return '<div class="big">' + U.np + '</div>';
    return '<div class="big">' + U.aed(v) + '<small>per sq ft, 2026 median</small></div>' +
      '<span class="basis ' + (own ? 'own">This project, ' + U.num(p.sales_2026.n) + ' DLD deals' : 'area">DLD area median, not this project') + '</span>';
  }

  // ------------------------------------------------------------ map
  function mapBlock(p) {
    if (p.lat == null) return '<div class="sec"><div class="card"><p class="note warn">No usable DLD coordinate for this project, so it is not on the map.</p></div></div>';
    const conf = { high: 'DLD pin agrees with the land parcel (within 1.5 km).', medium: 'Location is the DLD land or building parcel point, not the building outline.',
      low: 'Low confidence: the DLD coordinate is over 10 km from the other projects in this area. Check before relying on it.' }[p.coord_code] || '';
    return '<div class="sec p-map"><div id="map" class="map"></div><div class="mnote">' + conf + ' Building heights: OpenStreetMap.</div><button type="button" class="mpp" id="mpp">Pause orbit</button></div>';
  }

  function buildMap(p) {
    let map;
    try {
      map = new maplibregl.Map({ container: 'map', style: C.style, center: [p.lng, p.lat], zoom: U.mobile() ? 14.6 : 15.2, pitch: 60, bearing: -20, maxPitch: 75, attributionControl: { compact: true } });
    } catch (e) { $('#map').innerHTML = '<p class="maperr">The map needs WebGL, which this browser has turned off.</p>'; return; }
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    let orbit = true;
    const spin = () => { if (!orbit) return; map.easeTo({ bearing: map.getBearing() + 30, duration: 9000, easing: x => x }); };
    map.on('load', () => {
      U.addOverlays(map, '../', { state: { poi: true, mega: true } });
      map.addSource('me', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'Point', coordinates: [p.lng, p.lat] }, properties: { n: p.name } } });
      map.addLayer({ id: 'me-halo', type: 'circle', source: 'me', paint: { 'circle-radius': 22, 'circle-color': '#d9b47a', 'circle-opacity': 0.18, 'circle-pitch-alignment': 'map' } });
      map.addLayer({ id: 'me', type: 'circle', source: 'me', paint: { 'circle-radius': 7, 'circle-color': '#d9b47a', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
      map.addLayer({ id: 'me-label', type: 'symbol', source: 'me', layout: { 'text-field': ['get', 'n'], 'text-font': C.font, 'text-size': 13, 'text-offset': [0, 1.4], 'text-anchor': 'top' },
        paint: { 'text-color': '#fff', 'text-halo-color': '#0b0c0e', 'text-halo-width': 1.6 } });
      ['hw-shield', 'lm-top'].forEach(id => map.getLayer(id) && map.moveLayer(id, 'me-label'));
      map.once('idle', spin);
    });
    map.on('moveend', () => orbit && setTimeout(spin, 50));
    const stop = () => { orbit = false; map.stop(); $('#mpp').textContent = 'Play orbit'; };
    ['mousedown', 'touchstart', 'wheel'].forEach(ev => map.getCanvasContainer().addEventListener(ev, stop, { passive: true }));
    $('#mpp').addEventListener('click', () => { if (orbit) stop(); else { orbit = true; $('#mpp').textContent = 'Pause orbit'; spin(); } });
  }

  // ------------------------------------------------------------ DLD record + unit mix
  function numbers(p) {
    const fin = p.status === 'Finished';
    const rows = [
      ['Developer', U.esc(p.developer)], ['Master developer', U.or(p.master_developer)],
      ['Status', fin ? 'Finished' : 'Active (under construction)'], ['Complete', U.num(p.pct_complete) + '%'],
      ['Last DLD inspection', U.or(U.date(p.last_inspection_date))], ['Construction start', U.or(U.date(p.start_date))],
      [fin ? 'Completion date' : 'Planned completion', U.or(U.date(p.completion_date))], ['Registered with DLD', U.or(U.date(p.registration_date))],
      ['Total units (all uses)', U.or(U.num(p.total_units))], ['Project area', p.total_area_sqm ? U.num(Math.round(p.total_area_sqm)) + ' sq m' : U.np],
      ['Escrow bank', U.or(p.escrow_agent && p.escrow_agent.replace(/\s+/g, ' '))]
    ];
    const ub = p.units_by_type || {};
    const lab = k => k === 'NA' ? 'Type not stated' : k;
    const res = Object.entries(ub.residential || {}), com = Object.entries(ub.commercial || {});
    const tr = (k, v) => '<tr><td>' + U.esc(lab(k)) + '</td><td>' + U.num(v) + '</td></tr>';
    return '<section class="sec"><h2>The record</h2><p class="lede">From the Dubai Land Department project register. Dates for active projects are the planned dates DLD holds today.</p><div class="grid2">' +
      '<div class="card"><h3>DLD project record</h3><dl class="kv">' + rows.map(r => '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>').join('') + '</dl><p class="note">' + DLD(p.checked) + '</p></div>' +
      '<div class="card"><h3>Unit mix</h3>' + (res.length ? '<table class="t"><thead><tr><th>Residential</th><th>Units</th></tr></thead><tbody>' + res.map(([k, v]) => tr(k, v)).join('') + '</tbody></table>' : '<p>Residential mix ' + U.np + '</p>') +
      (com.length ? '<table class="t"><thead><tr><th>Commercial</th><th>Units</th></tr></thead><tbody>' + com.map(([k, v]) => tr(k, v)).join('') + '</tbody></table>' : '') +
      '<p class="note">Unit counts by type as registered with DLD. ' + DLD(p.checked) + '</p></div></div></section>';
  }

  // ------------------------------------------------------------ prices and rents
  const BR = ['Studio', '1 B/R', '2 B/R', '3 B/R', '4 B/R', '5 B/R', '6 B/R', 'unknown'];
  const sortBr = o => Object.entries(o || {}).sort((a, b) => BR.indexOf(a[0]) - BR.indexOf(b[0]));

  function prices(p, area) {
    const ownS = p.sales_basis === 'project', s = ownS ? p.sales_2026 : area.sales_2026;
    const ownR = p.rents_basis === 'project', r = ownR ? p.rents_2026 : area.rents_2026;
    const fewS = !ownS && p.sales_2026 && p.sales_2026.n ? '<p class="note">This project has ' + p.sales_2026.n + ' DLD deal' + (p.sales_2026.n > 1 ? 's' : '') + ' in 2026: too few for a project median, so the area median is shown.</p>' : '';
    const fewR = !ownR && p.rents_2026 && p.rents_2026.n ? '<p class="note">This project has ' + p.rents_2026.n + ' Ejari contract' + (p.rents_2026.n > 1 ? 's' : '') + ' in 2026: too few for a project median.</p>' : '';
    const basis = own => '<span class="basis ' + (own ? 'own">This project' : 'area">DLD area median (' + U.esc(p.area) + '), not this project') + '</span>';
    let sales = '<div class="card"><h3>Sale prices, 2026 to date</h3>';
    if (s && s.median_aed_per_sqft != null) {
      sales += basis(ownS) + '<div class="big">' + U.aed(s.median_aed_per_sqft) + '<small>per sq ft, median of ' + U.num(s.n) + ' deals</small></div>' +
        '<table class="t"><tbody><tr><td>Off-plan deals</td><td>' + (s.median_aed_per_sqft_offplan != null ? U.aed(s.median_aed_per_sqft_offplan) + '/sq ft' : U.np) + '</td><td class="n">n ' + U.num(s.n_offplan || 0) + '</td></tr>' +
        '<tr><td>Ready deals</td><td>' + (s.median_aed_per_sqft_ready != null ? U.aed(s.median_aed_per_sqft_ready) + '/sq ft' : U.np) + '</td><td class="n">n ' + U.num(s.n_ready || 0) + '</td></tr></tbody></table>' +
        '<table class="t"><thead><tr><th>Bedrooms</th><th>Median price</th><th>Per sq ft</th><th>Deals</th></tr></thead><tbody>' +
        sortBr(s.by_bedrooms).map(([k, v]) => '<tr><td>' + U.esc(k) + '</td><td>' + U.aed(v.median_price_aed) + '</td><td>' + U.num(v.median_aed_per_sqft) + '</td><td class="n">' + v.n + (v.n < 3 ? ' (thin)' : '') + '</td></tr>').join('') + '</tbody></table>';
    } else sales += '<p>2026 sale prices: ' + U.np + '</p>';
    sales += fewS + '<p class="note">Sales, pre-registration, delayed and payment-plan sales of flats, villas and hotel apartments, 2026 to date. ' + OD(p.checked) + '</p></div>';

    let rents = '<div class="card"><h3>Rents, 2026 to date</h3>';
    if (r && r.median_annual_rent_aed != null) {
      const inferred = Object.values(r.by_bedrooms || {}).some(v => v.bedroom_source === 'inferred_from_size');
      rents += basis(ownR) + '<div class="big">' + U.aed(r.median_annual_rent_aed) + '<small>a year, median of ' + U.num(r.n) + ' contracts</small></div>' +
        '<table class="t"><thead><tr><th>Bedrooms</th><th>Median rent a year</th><th>Contracts</th></tr></thead><tbody>' +
        sortBr(r.by_bedrooms).map(([k, v]) => '<tr><td>' + U.esc(k === 'unknown' ? 'Not stated' : k) + (v.bedroom_source === 'inferred_from_size' ? '*' : '') + '</td><td>' + U.aed(v.median_annual_rent_aed) + '</td><td class="n">' + v.n + (v.n < 3 ? ' (thin)' : '') + '</td></tr>').join('') + '</tbody></table>' +
        (inferred ? '<p class="note">* Ejari does not record bedrooms for flats. These buckets are estimated from unit size (cut points from 2026 flat sales), so treat them as estimates.</p>' : '');
    } else rents += '<p>2026 rents: ' + U.np + (p.status === 'Active' ? '. Off-plan buildings have no tenants yet.' : '.') + '</p>';
    rents += fewR + '<p class="note">Ejari single-unit residential contracts, new and renewed' + (r && r.n_new_contracts != null ? ' (' + U.num(r.n_new_contracts) + ' new)' : '') + '. ' + OD(p.checked) + '</p></div>';

    return '<section class="sec"><h2>What it sells and rents for</h2><p class="lede">Medians from DLD transactions and Ejari contracts registered in 2026. Earlier years are in the price history below.</p><div class="grid2">' + sales + rents + '</div></section>';
  }

  // ------------------------------------------------------------ price, rent and yield history (DLD bulk export)
  const COL = { p: '#d9b47a', a: '#7fb2e5', d: '#a3a6ad' };
  const MIN = 5;
  function histSec(p) {
    const h = p.history;
    if (!h) return '';
    const hp = h.p || {}, ha = h.a || {};
    const ownYears = Object.values(hp.y || {}).filter(v => v[1] >= MIN).length;
    const how = hp.match && hp.match.sales === 'name' ? ' Deals matched to this project by name (no DLD project number on the deal).' : '';
    let s = '<section class="sec" id="history"><h2>Price history</h2><p class="lede">Yearly median AED per sq ft of residential sales registered with DLD: this project, its DLD area (' + U.esc(ha.name) +
      ') and all of Dubai. A point needs ' + MIN + ' or more deals in that period.' + how + '</p>';
    s += '<div class="card"><div class="hhead"><h3>' + (ownYears ? 'This project vs ' + U.esc(ha.name) + ' vs Dubai' : U.esc(ha.name) + ' vs Dubai') + '</h3>' +
      '<div class="seg" role="group" aria-label="Period"><button type="button" class="on" data-hp="y">Yearly</button><button type="button" data-hp="q">Quarterly</button></div></div>' +
      (ownYears ? '' : '<p class="note warn">This project has fewer than ' + MIN + ' DLD deals in every year, so only the area and Dubai lines are shown.</p>') +
      '<div class="gchips"><div class="gl">This project</div>' + (ownYears ? U.growthChips(hp.g) : '<span class="gchip na">no deal history yet</span>') + '</div>' +
      '<div class="gchips"><div class="gl">' + U.esc(ha.name) + '</div>' + U.growthChips(ha.g) + '</div>' +
      '<div class="hchart" id="hcPrice"></div>' + numbersTable(hp, ha) + U.histSource() +
      '<p class="note">Growth uses the yearly median AED/sq ft at both ends and needs 10 or more deals in both years; the 5-year figure is a yearly rate (CAGR). 2026 counts as a full year.</p></div>';
    // rents and yield
    const rp = Object.values(hp.r || {}).some(v => v[3] >= MIN);
    s += '<h2 class="h2b">Rent and yield</h2><p class="lede">Ejari residential contracts by start year (new and renewed, single unit). Gross yield estimate = median rent per sq ft a year ÷ median sale price per sq ft in the same year: an estimate, before service charges, vacancy and fees, and the rented and sold units are not the same flats.</p>' +
      '<div class="grid2"><div class="card"><h3>Median rent, AED per sq ft a year</h3>' + (rp ? '' : '<p class="note">Fewer than ' + MIN + ' Ejari contracts with a size for this project in every year: area and Dubai only.</p>') +
      '<div class="hchart" id="hcRent"></div></div><div class="card"><h3>Gross yield estimate, %</h3><div class="hchart" id="hcYield"></div></div></div>' +
      '<p class="note">The rent file in this export holds about 12% of Ejari contracts (one part of a multi-part export), so counts are low; its 2026 area medians line up with the full 2026 DLD feed (median difference 0% across 57 areas). Source: ' + U.src(U.HIST_SRC, 'https://data.dubai/', null) + '. ' + U.esc(U.HIST_CAVEAT) + '</p></section>';
    return s;
  }
  function numbersTable(hp, ha) {
    const ys = U.YEARS(2015, 2026).filter(y => (hp.y || {})[y] || (ha.y || {})[y]);
    const D = (HIST && HIST.dubai.y) || {};
    const c = (r, own) => r ? (r[1] >= MIN ? U.num(r[0]) : '<span class="np">thin</span>') + ' <span class="n">n ' + U.num(r[1]) + '</span>' + (own && r[3] != null ? ' <span class="n">' + Math.round(r[3] * 100) + '% off-plan</span>' : '') : '<span class="np">none</span>';
    return '<details class="hnum"><summary>Show the numbers</summary><table class="t"><thead><tr><th>Year</th><th>This project</th><th>' + U.esc(ha.name) + '</th><th>Dubai</th></tr></thead><tbody>' +
      ys.reverse().map(y => '<tr><td>' + y + '</td><td>' + c((hp.y || {})[y], true) + '</td><td>' + c((ha.y || {})[y], true) + '</td><td>' + c(D[y]) + '</td></tr>').join('') + '</tbody></table></details>';
  }
  function mountHist(p) {
    const h = p.history;
    if (!h) return;
    const hp = h.p || {}, ha = h.a || {}, D = HIST ? HIST.dubai : {};
    const draw = per => {
      const cats = per === 'q' ? U.QUARTERS(2020, 2026) : U.YEARS(2015, 2026);
      const k = per;
      U.chart($('#hcPrice'), { cats, fmt: v => U.num(Math.round(v)), unit: ' AED/sq ft', aria: 'Median AED per square foot by ' + (per === 'q' ? 'quarter' : 'year'), series: [
        { label: 'This project', color: COL.p, vals: U.pick(hp[k], cats, 0, 1, MIN), ns: U.picN(hp[k], cats, 1) },
        { label: ha.name + ' (DLD area)', color: COL.a, vals: U.pick(ha[k], cats, 0, 1, MIN), ns: U.picN(ha[k], cats, 1) },
        { label: 'Dubai', color: COL.d, dash: true, vals: U.pick(D[k], cats, 0, 1, MIN), ns: U.picN(D[k], cats, 1) }] });
    };
    draw('y');
    root.querySelectorAll('[data-hp]').forEach(b => b.addEventListener('click', () => {
      root.querySelectorAll('[data-hp]').forEach(x => x.classList.toggle('on', x === b)); draw(b.dataset.hp);
    }));
    const rc = U.YEARS(2018, 2026);
    U.chart($('#hcRent'), { cats: rc, fmt: v => U.num(Math.round(v)), unit: ' AED/sq ft a year', h: 200, aria: 'Median rent per square foot by year', series: [
      { label: 'This project', color: COL.p, vals: U.pick(hp.r, rc, 1, 3, MIN), ns: U.picN(hp.r, rc, 3), nlab: 'contracts' },
      { label: ha.name, color: COL.a, vals: U.pick(ha.r, rc, 1, 3, MIN), ns: U.picN(ha.r, rc, 3), nlab: 'contracts' },
      { label: 'Dubai', color: COL.d, dash: true, vals: U.pick(D.r, rc, 1, 3, MIN), ns: U.picN(D.r, rc, 3), nlab: 'contracts' }] });
    const yv = m => rc.map(y => (m || {})[y] != null ? m[y] : null);
    U.chart($('#hcYield'), { cats: rc, fmt: v => v.toFixed(1), unit: '%', h: 200, aria: 'Gross yield estimate by year', series: [
      { label: 'This project', color: COL.p, vals: yv(hp.yld) },
      { label: ha.name, color: COL.a, vals: yv(ha.yld) },
      { label: 'Dubai', color: COL.d, dash: true, vals: yv(D.yld) }] });
  }

  // ------------------------------------------------------------ commute
  function commute(p) {
    const cm = p.commute;
    let h = '<section class="sec"><h2>Your day from here, in minutes</h2>';
    if (!cm) {
      h += '<p class="lede">Commute minutes have not been computed for this project yet' + (p.coord_code === 'low' || p.lat == null ? ' (its map pin is not reliable enough to route from)' : '') + '. Straight-line distances to stations are below.</p>';
      return h + highway(p) + transit(p) + '</section>';
    }
    h += '<p class="lede">' + U.esc(C.commuteLabel) + ' ' + (cm.basis === 'project'
      ? 'Routed from this project\'s DLD parcel point on ' + U.date(cm.computed) + '.'
      : '<b class="warnc">Community sample:</b> routed from one sample point in ' + U.esc(cm.sample_name) + ' (' + U.esc(cm.point_note) + '), not from this building. Minutes for this exact project are not computed yet.') + '</p>';
    if (cm.warning) h += '<p class="note warn">' + U.esc(cm.warning) + '</p>';
    h += '<div class="mins">' + C.commute.map(([k, label]) => {
      const d = (cm.details || {})[k];
      let m = (cm.minutes || {})[k];
      if (k === 'blue_line_2029_drive' && m == null) return '';
      // Walk routes from the free foot router sometimes detour hundreds of km; never show those as minutes.
      if (k === 'metro_walk' && d && d.minutes != null) {
        const dr = (cm.details || {}).metro_drive || {};
        if (d.walkable === false || d.km > 5 || (dr.km && d.km > 2.5 * dr.km)) {
          return '<div class="min"><b><span class="np">Not walkable</span></b><span>Walk to metro</span><em>' + (dr.name ? U.esc(dr.name) + ' is ' + dr.km + ' km by road. Drive time is next.' : 'No realistic walking route found.') + '</em></div>';
        }
      }
      let sub = d && d.name ? U.esc(d.name) : '';
      if (d && d.km != null) sub += (sub ? ', ' : '') + d.km + ' km by road';
      if (k === 'metro_walk' && d && d.minutes != null && !d.walkable) sub += '. Not a realistic walk';
      if (k === 'metro_walk' && d && d.note) sub = U.esc(d.note);
      if (k === 'school') sub += (sub ? '. ' : '') + 'KHDA rating not published here';
      if (k === 'blue_line_2029_drive' && d) sub += '. Under construction, RTA target 9 Sep 2029';
      return '<div class="min' + (k === 'blue_line_2029_drive' ? ' fut' : '') + '"><b>' + (m == null ? '<span class="np">n/a</span>' : m + '<small>min</small>') + '</b><span>' + label + (k === 'metro_walk' ? ' (walk)' : '') + '</span><em>' + sub + '</em></div>';
    }).join('') + '</div><p class="note">Routing: OSRM on OpenStreetMap roads (' + U.esc(Object.values(cm.routers || {}).join(', ')) + '). Nearest = fastest of the 5 nearest candidates by air. Malls and hospitals are OSM places, filtered by name.</p>';
    return h + highway(p) + transit(p) + '</section>';
  }

  const shd = ref => '<span class="shd" style="--c:' + ((C.roads[ref] || {}).colour || '#9aa3ad') + '">' + U.esc(ref) + '</span>';
  const OSMR = () => U.src('OpenStreetMap roads', 'https://www.openstreetmap.org/relation/3766483', '2026-12-15');
  function highway(p) {
    const r = p.road;
    if (!r) return '<div class="card hwa" style="margin-top:14px"><h3>Highway access</h3><p class="note">Not computed: this project has no usable DLD map pin.</p></div>';
    const rows = [['Nearest E-road', shd(r.nearest.ref) + U.esc(r.nearest.label.replace(/^E\d+ /, '')), r.nearest.km]];
    if (r.intercity.ref !== r.nearest.ref) rows.push(['Nearest of E11 / E311 / E611', shd(r.intercity.ref) + U.esc(r.intercity.label.replace(/^E\d+ /, '')), r.intercity.km]);
    rows.push(['Nearest junction on E11 / E311 / E611', shd(r.junction.road) + U.esc(r.junction.label), r.junction.km]);
    const others = Object.entries(r.all || {}).filter(([k]) => k !== r.nearest.ref && k !== r.intercity.ref).slice(0, 3);
    return '<div class="card hwa" style="margin-top:14px"><h3>Highway access</h3>' + rows.map(x => '<div class="row"><span>' + x[0] + '<br><b style="color:var(--tx)">' + x[1] + '</b></span><b>' + x[2] + ' km</b></div>').join('') +
      (others.length ? '<p class="note">Other E-roads: ' + others.map(([k, v]) => shd(k) + v + ' km').join(' &nbsp; ') + '</p>' : '') +
      '<p class="note">Straight line from the DLD project point to the road line, not a drive. ' + (p.coord_code === 'low' ? '<b class="warnc">Map pin confidence is low, so treat these distances with care.</b> ' : '') +
      'Roads, refs and junction names: ' + OSMR() + '. What each road connects: see the "Roads that connect emirates" panel on the <a href="../">atlas home</a>.</p></div>';
  }

  function locationSec(p) {
    const l = p.location;
    let h = '<section class="sec"><h2>Location</h2>';
    if (!l) return h + '<p class="lede">Not computed: this project has no usable DLD map pin.</p></section>';
    const L = U.LM || {};
    h += '<p class="lede">Distance to Dubai\'s best-known landmarks and to luxury hotels, straight line from the DLD project point. Positions from OpenStreetMap, checked 15 Dec 2026. A landmark nearby is a location fact, not a price promise.</p><div class="grid2">' +
      '<div class="card hwa"><h3>Landmarks</h3><div class="row"><span>Nearest top-12 landmark<br><b style="color:var(--tx)">' + U.esc(l.top_landmark.name) + '</b></span><b>' + l.top_landmark.km + ' km</b></div>' +
      (l.landmark.name !== l.top_landmark.name ? '<div class="row"><span>Nearest landmark or attraction<br><b style="color:var(--tx)">' + U.esc(l.landmark.name) + '</b></span><b>' + l.landmark.km + ' km</b></div>' : '') +
      '<p class="note">Top 12: Burj Khalifa, The Dubai Mall, Museum of the Future, Burj Al Arab, Atlantis The Palm, Palm Jumeirah, Dubai Marina, Dubai Frame, Expo City Dubai, Global Village, Ain Dubai, Mall of the Emirates.</p></div>' +
      '<div class="card hwa"><h3>Luxury hotels within 2 km</h3><div class="big">' + l.hotels_2km + '<small>hotels</small></div>' +
      (l.hotels.length ? '<ul class="hl">' + l.hotels.map(x => '<li><span>' + U.esc(x.name) + '</span><b>' + x.km + ' km</b></li>').join('') + '</ul>' + (l.hotels_2km > l.hotels.length ? '<p class="note">Nearest ' + l.hotels.length + ' shown.</p>' : '')
        : '<p class="note">None mapped within 2 km. Nearest: ' + (l.nearest_hotel ? U.esc(l.nearest_hotel.name) + ', ' + l.nearest_hotel.km + ' km' : 'not published') + '.</p>') +
      '<p class="note">Luxury = OSM tourism=hotel tagged 5 stars, or a listed luxury brand (Address, Armani, Bulgari, Four Seasons, Ritz-Carlton, Jumeirah, One&amp;Only, Mandarin Oriental, St. Regis). OSM may miss some hotels.</p></div></div>' +
      '<p class="note">' + U.src('OpenStreetMap landmarks and hotels', 'https://www.openstreetmap.org/copyright', '2026-12-15') + '</p>';
    return h + '</section>';
  }

  function transit(p) {
    const n = p.near || {};
    const li = [];
    (n.stations || []).forEach(s => li.push('<li><span>' + U.esc(s.name) + ' <span class="muted">(' + U.esc((s.lines || []).join(' + ')) + ' ' + U.esc(s.mode) + ', open)</span></span><b>' + s.km + ' km</b></li>'));
    (n.blue || []).forEach(s => li.push('<li><span>' + U.esc(s.name) + ' <span class="muted">(Blue Line, under construction, target ' + (s.opening_year || 2029) + (s.name_status === 'official' ? ', RTA name' : ', name unofficial') + ')</span></span><b>' + s.km + ' km</b></li>'));
    (n.gold || []).forEach(s => li.push('<li><span>Gold Line area: ' + U.esc(s.name) + ' <span class="muted">(approximate; RTA announced, target 2032, stations not published)</span></span><b>' + s.km + ' km</b></li>'));
    if (!li.length) return '';
    return '<div class="card near-tr" style="margin-top:14px"><h3>Rail around you, straight line</h3><div class="near"><ul style="grid-column:1/-1">' + li.join('') + '</ul></div><p class="note">Station points: OpenStreetMap, status from RTA and Dubai Media Office (see map popups for sources). Straight-line distance, not a route.</p></div>';
  }

  // ------------------------------------------------------------ nearby places
  function nearby(p) {
    const n = p.near || {};
    const cards = C.poiCats.map(c => {
      const list = n[c.key] || [];
      return '<div class="card"><h3 style="color:' + c.color + '">' + c.label + '</h3>' + (list.length
        ? '<ul>' + list.map(x => '<li><span>' + U.esc(x.name) + '</span><b>' + x.km + ' km</b></li>').join('') + '</ul>'
        : '<p class="note">None mapped in OpenStreetMap within 3 km.</p>') + '</div>';
    }).join('');
    return '<section class="sec"><h2>Around the building</h2><p class="lede">Nearest named places from OpenStreetMap within 3 km, straight-line distance (checked 14 Dec 2026). OSM is incomplete: a missing place may still exist. School ratings (KHDA) are not published here because the KHDA site blocks automated access.</p><div class="near">' + cards + '</div></section>';
  }

  // ------------------------------------------------------------ official embeds
  const embedKind = u => /youtube|vimeo|matterport|facebook/.test(u) ? 'wide' : 'tall';
  function media(p) {
    const groups = p.media || [];
    const items = [];
    groups.forEach(g => g.items.forEach(it => items.push(Object.assign({ scope: g.scope, group: g.group }, it))));
    // landscape players first, then vertical reels, so grid rows line up
    items.sort((a, b) => (embedKind(a.embed) === 'wide' ? 0 : 1) - (embedKind(b.embed) === 'wide' ? 0 : 1));
    let h = '<section class="sec"><h2>See it, from the people who own the footage</h2>';
    if (!items.length) return h + '<p class="lede">No official video or tour has been catalogued for this project yet. Nothing is shown rather than borrowing footage.</p></section>';
    const comm = groups.filter(g => g.scope === 'community').map(g => g.group);
    h += '<p class="lede">Shown only through the owner\'s own embed player (YouTube, Instagram, Vimeo, Facebook, Matterport). Nothing is copied or rehosted. Each clip loads only when you tap it.' +
      (comm.length ? ' These clips cover ' + U.esc(comm.join(', ')) + ' as a whole, not only this building.' : '') + ' Agent clips may not state the tower or floor.</p><div class="embeds">';
    h += items.map((it, i) => {
      const wide = embedKind(it.embed) === 'wide';
      const host = { youtube: 'YouTube', instagram: 'Instagram', vimeo: 'Vimeo', facebook: 'Facebook', matterport: 'Matterport' }[(it.embed.match(/\/\/(?:www\.|my\.|player\.)?([^./]+)/) || [])[1]] || 'the owner';
      return '<div class="emb ' + (wide ? 'wide' : 'tall') + '"><div class="frame" data-src="' + U.esc(it.embed) + '" data-title="' + U.esc(it.shows || it.owner) + '">' +
        '<button type="button" class="load" data-i="' + i + '"><svg viewBox="0 0 10 12"><path d="M0 0l10 6-10 6z"/></svg>Load from ' + host + '</button></div>' +
        '<div class="meta"><span class="own">' + U.esc(it.owner) + '</span> · ' + U.esc(it.type) + (it.date ? ', ' + U.date(it.date) : '') +
        '<b>' + U.esc(it.shows) + '</b><div class="r">' + U.esc(it.rights) + '. <a href="' + U.esc(it.url) + '" target="_blank" rel="noopener">Open original</a></div></div></div>';
    }).join('');
    return h + '</div></section>';
  }

  function onEmbedClick(e) {
    const b = e.target.closest('.load'); if (!b) return;
    const fr = b.parentElement;
    const ifr = document.createElement('iframe');
    ifr.src = fr.dataset.src; ifr.title = fr.dataset.title || 'Embedded video';
    ifr.loading = 'lazy'; ifr.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen; xr-spatial-tracking';
    ifr.setAttribute('allowfullscreen', ''); ifr.referrerPolicy = 'strict-origin-when-cross-origin';
    fr.innerHTML = ''; fr.appendChild(ifr);
  }

  // ------------------------------------------------------------ 360 slot (Pannellum)
  function panoBlock(p, pano) {
    const planned = C.firstShoot.includes(p.dld_project_no);
    let h = '<section class="sec"><h2>Stand on the balcony</h2><p class="lede">Real 360 photos only: balcony views at low, middle and top floors, the roof, the street and the amenities, with the floor and direction written on each one. No simulated or AI views.</p>';
    if (pano && pano.scenes && pano.scenes.length) return h + '<div class="pano has" id="pano"></div><p class="note">Panoramas by ' + U.esc(pano.by || C.maker.name) + ', shot ' + U.esc(pano.shot || '') + '.</p></section>';
    return h + '<div class="pano"><div class="empty"><h3>Not shot yet</h3><p>' + (planned
      ? 'This building is on the first shoot list. Vinayak will add his own phone panoramas here after the visit.'
      : 'Nobody has shot this building for the atlas yet. When real panoramas exist they will appear here.') +
      '</p><p class="muted">Until then there is nothing to show, by design.</p><div class="shots"><span>Balcony, low floor</span><span>Balcony, mid floor</span><span>Balcony, top floor</span><span>Roof</span><span>Street</span><span>Amenities</span></div></div></div></section>';
  }

  function loadPannellum(pano) {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.css'; document.head.appendChild(css);
    const js = document.createElement('script'); js.src = 'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.js';
    js.onload = () => {
      const scenes = {};
      pano.scenes.forEach(s => scenes[s.id] = { type: 'equirectangular', panorama: s.file, title: s.title, autoLoad: true, hotSpots: s.hotSpots || [] });
      window.pannellum.viewer('pano', { default: { firstScene: pano.scenes[0].id, sceneFadeDuration: 600 }, scenes });
    };
    document.head.appendChild(js);
  }

  // ------------------------------------------------------------ photos, amenities, trust
  function photosAmenities(p) {
    const ph = p.photos_note || {};
    return '<section class="sec"><div class="grid2"><div class="card"><h3>Photos</h3><p>DLD holds ' + U.num(ph.dld_photo_count || 0) + ' official project photo' + (ph.dld_photo_count === 1 ? '' : 's') + ' and ' + U.num(ph.inspection_photo_count || 0) + ' site-inspection photos for this project. They are not shown here: photos are excluded from the open data licence, so they need written permission from DLD or the developer first.</p><p class="note">' + DLD(p.checked) + '</p></div>' +
      '<div class="card"><h3>Amenities</h3><p>Amenities: ' + U.np + '. DLD does not record them, and the developer list has not been checked yet.</p></div></div></section>';
  }

  function trust(p) {
    return '<section class="sec"><h2>Sources and checks</h2><div class="card"><ul class="trust">' +
      '<li>Project record, units, dates, escrow bank: ' + DLD(p.checked) + ' (Mashrooi record ' + p.dld_project_no + ').</li>' +
      '<li>Prices and rents: ' + OD(p.checked) + '. Sales are matched to projects by name; deals sold under another building name are missed and only count toward the area median.</li>' +
      '<li>Map pin: ' + U.esc(p.coord_confidence || 'not published') + '.</li>' +
      '<li>Commute: ' + U.esc(C.commuteLabel) + '</li>' +
      '<li>Places, stations and roads: (c) OpenStreetMap contributors, ODbL. Transit status from RTA, Dubai Media Office, Etihad Rail and Joby (sources linked in map popups).</li>' +
      '<li>Licence: Data Dubai Open Data Licence. No endorsement by DLD or Digital Dubai is stated or implied.</li></ul></div>' +
      '<div class="p-foot">Built by <a href="' + C.maker.url + '" target="_blank" rel="noopener">' + U.esc(C.maker.name) + '</a>. If a number here looks wrong, the DLD record wins.</div></section>';
  }
})();
