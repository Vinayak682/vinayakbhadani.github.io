/* Developers page: tiers by 2026 DLD market share, price position, product split, master communities, developer cards. */
(function () {
  const $ = s => document.querySelector(s);
  const TC = { 1: '#d9b47a', 2: '#7fb2e5', 3: '#6b6f77' };
  const PK = ['apt', 'villa', 'town', 'hotel'];
  const PL = { apt: 'Apartments', villa: 'Villas (incl. townhouses DLD does not name)', town: 'Named townhouses', hotel: 'Hotel apartments' };
  const PS = { apt: 'Apartments', villa: 'Villas', town: 'Named townhouses', hotel: 'Hotel apts' };
  const PC = { apt: '#7fb2e5', villa: '#86c9a2', town: '#f0b45a', hotel: '#c792ea' };
  const BL = { luxury: 'Luxury', 'upper-mid': 'Upper-mid', mid: 'Mid', value: 'Value' };
  const BC = { luxury: '#e7c88f', 'upper-mid': '#d9b47a', mid: '#a7a59c', value: '#7d8088' };
  const TAGS = { golf: 'Golf communities', waterfront: 'Waterfront', villa: 'Villa and townhouse communities', huge: 'Huge master communities', lagoon: 'Lagoon' };
  const TAGS1 = { golf: 'Golf', waterfront: 'Waterfront', villa: 'Villa / townhouse', huge: 'Huge', lagoon: 'Lagoon' };
  const esc = U.esc, num = U.num;
  const bn = v => v == null ? U.np : 'AED ' + (v >= 1e9 ? (v / 1e9).toFixed(1) + 'bn' : Math.round(v / 1e6) + 'm');
  const pc = (x, d) => (x * 100).toFixed(d == null ? 1 : d) + '%';
  const psf = v => v == null ? U.np : 'AED ' + num(v);
  let D, SRC;

  U.getJSON('../data/developers.json').then(d => { D = d; render(); })
    .catch(e => { $('#devroot').innerHTML = '<p class="err">Could not load the developer figures (' + esc(e.message) + ').</p>'; });

  function src() {
    return '<p class="hsrc">Source: ' + U.src('Dubai Land Department via Data Dubai, Real Estate Transactions (exported 14 Dec 2026)', 'https://data.dubai/', null) +
      ' and ' + U.src('DLD Real Estate Project Status (developer of record)', 'https://dubailand.gov.ae/en/eservices/real-estate-project-status-landing/real-estate-project-status', null) +
      '. Checked ' + U.date(D.meta.checked) + '. 2026 is year to date (deals to 11 Dec). Not financial advice.</p>';
  }
  const devHref = d => '#dev-' + d.id;

  function render() {
    SRC = src();
    const M = D.meta, A = D.attributed, cardDevs = D.developers.filter(d => d.card);
    $('#devroot').innerHTML = tiersSec() + priceSec() + productSec() + commSec() + cardsSec(cardDevs) + methodSec();
    mountScatter();
    mountComm('all');
    cardDevs.forEach(mountCardChart);
    document.querySelectorAll('.cfil button').forEach(b => b.addEventListener('click', () => {
      document.querySelectorAll('.cfil button').forEach(x => x.classList.toggle('on', x === b));
      mountComm(b.dataset.t);
    }));
    $('#rankMore').addEventListener('click', e => { const t = $('#rankT'); const all = t.dataset.all === '1'; t.dataset.all = all ? '0' : '1'; t.innerHTML = rankRows(all ? 30 : 100); e.target.textContent = all ? 'Show top 100' : 'Show top 30'; });
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { mountScatter(); cardDevs.forEach(mountCardChart); }, 200); });
    if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) setTimeout(() => el.scrollIntoView(), 50); }
  }

  // ------------------------------------------------------------ tiers
  function tiersSec() {
    const T = D.tiers, A = D.attributed, M = D.meta;
    const bar = '<div class="tbar" role="img" aria-label="Share of 2026 sales value by tier">' + T.map(t => '<i style="--c:' + TC[t.tier] + ';width:' + (t.share * 100).toFixed(2) + '%"><b>Tier ' + t.tier + '</b><span>' + pc(t.share, 0) + '</span></i>').join('') + '</div>';
    const cards = T.map(t => {
      const m = D.developers.filter(d => d.tier === t.tier);
      const cap = U.mobile() ? 12 : 40, shown = t.tier === 3 ? m.slice(0, 14) : m.slice(0, cap);
      const list = shown.map(d => d.card ? '<a class="dchip" href="' + devHref(d) + '">' + esc(d.name) + '</a>' : '<span class="dchip">' + esc(d.name) + '</span>').join('');
      return '<div class="card tcard" style="--c:' + TC[t.tier] + '"><h3>Tier ' + t.tier + '</h3><div class="big">' + num(t.count) + '<small>brand' + (t.count === 1 ? '' : 's') + '</small></div>' +
        '<dl class="kv"><dt>Share of attributed 2026 value</dt><dd>' + pc(t.share) + '</dd><dt>2026 sales value</dt><dd>' + bn(t.v) + '</dd><dt>2026 deals</dt><dd>' + num(t.n) + '</dd></dl>' +
        '<div class="dchips">' + list + (m.length > shown.length ? '<span class="dchip more">+ ' + num(m.length - shown.length) + ' more in the ranking</span>' : '') + '</div></div>';
    }).join('');
    return '<section class="sec" id="tiers"><h2>Tier split by 2026 market share</h2>' +
      '<p class="lede">' + esc(M.tier_rule) + ' Tiers describe market share, not quality or delivery record.</p>' + bar +
      '<p class="note">Attributed: ' + bn(A.v) + ' of ' + bn(D.dubai.v) + ' in 2026 residential sales (' + pc(A.v / D.dubai.v) + ', ' + num(A.n) + ' of ' + num(D.dubai.n) + ' deals) across ' + num(A.brands) + ' brands. ' + esc(M.attribution) + '</p>' +
      '<div class="tgrid">' + cards + '</div>' +
      '<div class="card rcard"><h3>Ranking, 2026</h3><div class="tscroll"><table class="t rk"><thead><tr><th>#</th><th>Developer</th><th class="hm">Tier</th><th>Deals</th><th>Value</th><th>Share</th><th>Median AED/sq ft</th><th class="hm">Position</th><th class="hm">Off-plan</th></tr></thead><tbody id="rankT" data-all="0">' + rankRows(30) + '</tbody></table></div>' +
      '<button type="button" class="more" id="rankMore">Show top 100</button>' +
      '<p class="note">Value = sum of DLD deal values in projects registered to the brand: off-plan sales and resales by owners both count, so a developer with many older towers gets resale volume too. Off-plan column = share of its 2026 deals that were off-plan. Median shown with ' + M.min_median + '+ deals.</p>' + SRC + '</div></section>';
  }
  function rankRows(k) {
    return D.developers.slice(0, k).map(d => '<tr><td class="n">' + d.rank + '</td><td><span class="tdot" style="--c:' + TC[d.tier] + '"></span>' + (d.card ? '<a href="' + devHref(d) + '">' + esc(d.name) + '</a>' : esc(d.name)) + '</td><td class="hm">' + d.tier + '</td><td>' + num(d.n) + '</td><td>' + bn(d.v) + '</td><td>' + pc(d.share) + '</td><td>' + (d.m == null ? U.np : num(d.m)) + '</td><td class="hm">' + (d.band ? BL[d.band] : U.np) + '</td><td class="hm">' + pc(d.op, 0) + '</td></tr>').join('');
  }

  // ------------------------------------------------------------ price positioning
  function priceSec() {
    const M = D.meta, B = M.bands;
    const cnt = k => D.developers.filter(d => d.band === k).length;
    const vb = k => D.developers.filter(d => d.band === k).reduce((s, d) => s + d.v, 0);
    const rows = ['luxury', 'upper-mid', 'mid', 'value'].map(k => {
      const lo = B[k], hi = k === 'luxury' ? null : B[{ 'upper-mid': 'luxury', mid: 'upper-mid', value: 'mid' }[k]];
      const top = D.developers.filter(d => d.band === k).slice(0, 4).map(d => esc(d.name)).join(', ');
      return '<tr><td><span class="tdot" style="--c:' + BC[k] + '"></span>' + BL[k] + '</td><td>' + (hi ? (lo ? 'AED ' + num(lo) + ' to ' + num(hi - 1) : 'under AED ' + num(hi)) : 'AED ' + num(lo) + '+') + '</td><td>' + num(cnt(k)) + '</td><td>' + bn(vb(k)) + '</td><td class="hm tl">' + top + '</td></tr>';
    }).join('');
    return '<section class="sec" id="price"><h2>Price position: volume and price are separate axes</h2>' +
      '<p class="lede">' + esc(M.band_rule) + ' A brand can be Tier 1 by volume and still sit in the mid band on price.</p>' +
      '<div class="card"><h3>Deals vs median AED per sq ft, 2026</h3><div id="scatter" class="scatter"></div>' +
      '<div class="hlg"><span><i class="dotl" style="--c:' + TC[1] + '"></i>Tier 1</span><span><i class="dotl" style="--c:' + TC[2] + '"></i>Tier 2</span><span><i class="dotl" style="--c:' + TC[3] + '"></i>Tier 3</span><span class="muted">Bubble area = 2026 sales value. Horizontal lines = band thresholds. Brands with ' + M.min_median + '+ deals.</span></div>' +
      '<div class="tscroll"><table class="t"><thead><tr><th>Band</th><th>Median AED/sq ft</th><th>Brands</th><th>2026 value</th><th class="hm">Largest by value</th></tr></thead><tbody>' + rows + '</tbody></table></div>' + SRC + '</div></section>';
  }
  function mountScatter() {
    const el = $('#scatter'); if (!el) return;
    const pts = D.developers.filter(d => d.m != null && d.n >= D.meta.min_median).slice(0, 80);
    const W = Math.max(300, el.clientWidth || 600), H = W < 560 ? 340 : 420, m = { l: 52, r: 14, t: 14, b: 34 };
    const lx = v => Math.log10(v);
    const x0 = Math.floor(lx(Math.min(...pts.map(p => p.n)))), x1 = Math.ceil(lx(Math.max(...pts.map(p => p.n))));
    const ymax = Math.min(8000, Math.ceil(Math.max(...pts.map(p => p.m)) / 1000) * 1000), y0 = 0;
    const X = v => m.l + (W - m.l - m.r) * (lx(v) - x0) / (x1 - x0), Y = v => m.t + (H - m.t - m.b) * (1 - (Math.min(v, ymax) - y0) / (ymax - y0));
    const vmax = Math.max(...pts.map(p => p.v)), R = v => 3 + (W < 560 ? 20 : 30) * Math.sqrt(v / vmax);
    let s = '<svg class="hc sc" viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '" role="img" aria-label="Developers by 2026 deals and median AED per square foot">';
    for (let v = 0; v <= ymax; v += 1000) s += '<line class="hg" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text class="hy" x="' + (m.l - 6) + '" y="' + (Y(v) + 4) + '">' + num(v) + '</text>';
    for (let e = x0; e <= x1; e++) s += '<text class="hx" x="' + X(Math.pow(10, e)) + '" y="' + (H - 12) + '">' + num(Math.pow(10, e)) + '</text>';
    s += '<text class="hx" x="' + ((W + m.l) / 2) + '" y="' + (H) + '">2026 deals (log scale)</text>';
    Object.entries(D.meta.bands).forEach(([k, v]) => { if (v > 0) s += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="bandl"/><text class="hy hr" x="' + (W - m.r - 2) + '" y="' + (Y(v) - 4) + '" style="text-anchor:end">' + BL[k] + ' from ' + num(v) + '</text>'; });
    pts.slice().reverse().forEach(p => {
      s += '<circle cx="' + X(p.n).toFixed(1) + '" cy="' + Y(p.m).toFixed(1) + '" r="' + R(p.v).toFixed(1) + '" style="fill:' + TC[p.tier] + '" class="bub"><title>' + esc(p.name + ': ' + num(p.n) + ' deals, median AED ' + num(p.m) + '/sq ft, ' + bn(p.v).replace(/<[^>]+>/g, '') + ', Tier ' + p.tier) + '</title></circle>';
    });
    const lab = pts.slice(0, W < 560 ? 10 : 18), boxes = [];
    const hit = (a) => a.x0 < m.l - 40 || a.x1 > W - 2 || a.y0 < 0 || boxes.some(b => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0);
    lab.forEach(p => {
      const name = p.name.length > 18 ? p.name.slice(0, 16) + '…' : p.name, tw = name.length * 6.3 + 4, x = X(p.n), y = Y(p.m), r = R(p.v);
      const cand = [[x, y - r - 4], [x, y + r + 12], [x + r + 4 + tw / 2, y + 4], [x - r - 4 - tw / 2, y + 4], [x, y - r - 16], [x, y + r + 24]];
      for (const [cx, cy] of cand) {
        const bx = { x0: cx - tw / 2, x1: cx + tw / 2, y0: cy - 11, y1: cy + 2 };
        if (!hit(bx)) { boxes.push(bx); s += '<text class="blab" x="' + cx.toFixed(1) + '" y="' + cy.toFixed(1) + '">' + esc(name) + '</text>'; break; }
      }
    });
    s += '</svg>';
    el.innerHTML = s;
  }

  // ------------------------------------------------------------ product split
  function mixBar(pr, total, label) {
    const t = total || PK.reduce((s, k) => s + ((pr || {})[k] || [0])[0], 0) || 1;
    return '<div class="mix" role="img" aria-label="' + esc(label || 'Product mix') + '">' + PK.filter(k => (pr || {})[k]).map(k => '<i style="--c:' + PC[k] + ';width:' + (pr[k][0] / t * 100).toFixed(2) + '%" title="' + esc(PL[k] + ': ' + num(pr[k][0]) + ' deals') + '"></i>').join('') + '</div>';
  }
  function mixLine(pr) {
    const t = PK.reduce((s, k) => s + ((pr || {})[k] || [0])[0], 0) || 1;
    return PK.filter(k => (pr || {})[k]).map(k => '<span><i style="--c:' + PC[k] + '"></i>' + PS[k] + ' ' + pc(pr[k][0] / t, 0) + ' <small>' + num(pr[k][0]) + (pr[k][0] >= 5 ? ', AED ' + num(pr[k][1]) + '/sq ft' : '') + '</small></span>').join('');
  }
  function productSec() {
    const M = D.meta, dp = D.dubai.prod;
    const legend = '<div class="hlg">' + PK.map(k => '<span><i class="b" style="background:' + PC[k] + '"></i>' + PL[k] + '</span>').join('') + '</div>';
    const rows = D.developers.filter(d => d.card).slice(0, 24);
    const lead = k => D.developers.filter(d => (d.prod || {})[k]).sort((a, b) => b.prod[k][0] - a.prod[k][0]).slice(0, 5);
    const leaders = k => '<div class="card"><h3>Most ' + PS[k].toLowerCase() + ' sold, 2026</h3><ol class="lead">' + lead(k).map(d => '<li><span>' + (d.card ? '<a href="' + devHref(d) + '">' + esc(d.name) + '</a>' : esc(d.name)) + '</span><b>' + num(d.prod[k][0]) + '</b><small>' + (d.prod[k][0] >= 5 ? 'AED ' + num(d.prod[k][1]) + '/sq ft' : '') + '</small></li>').join('') + '</ol></div>';
    const dt = PK.reduce((s, k) => s + (dp[k] || [0])[0], 0);
    return '<section class="sec" id="product"><h2>Product split: apartments, villas, townhouses</h2>' +
      '<p class="lede">2026 deal counts by product for each brand, with the median AED per sq ft of each product. ' + esc(M.product_rule) + '</p>' +
      '<div class="card"><h3>Dubai, 2026</h3>' + mixBar(dp, dt, 'Dubai product mix') + '<div class="mixl">' + mixLine(dp) + '</div>' + legend +
      '<p class="note warn">Townhouses: DLD records Villa or Unit, not townhouse. Only ' + num((dp.town || [0])[0]) + ' of ' + num((dp.villa || [0])[0] + (dp.town || [0])[0]) + ' villa-type deals in 2026 name a townhouse in the DLD project or building name, so the townhouse figure is a floor. The rest stay inside villas.</p></div>' +
      '<div class="card plist"><h3>By developer (top brands by value)</h3>' + rows.map(d => '<div class="prow"><div class="prow-h"><a href="' + devHref(d) + '">' + esc(d.name) + '</a><span class="muted">' + num(d.n) + ' deals</span></div>' + mixBar(d.prod, null, d.name + ' product mix') + '<div class="mixl">' + mixLine(d.prod) + '</div></div>').join('') + SRC + '</div>' +
      '<div class="grid3">' + leaders('villa') + leaders('town') + leaders('hotel') + '</div></section>';
  }

  // ------------------------------------------------------------ communities
  function commSec() {
    const M = D.meta, C = D.communities;
    const n = t => C.filter(c => c.tags.includes(t)).length;
    const chips = '<div class="chips cfil" role="tablist" aria-label="Community filters"><button type="button" class="on" data-t="all">All (' + C.length + ')</button>' +
      ['golf', 'waterfront', 'villa', 'huge', 'lagoon'].filter(t => n(t)).map(t => '<button type="button" data-t="' + t + '">' + TAGS[t] + ' (' + n(t) + ')</button>').join('') + '</div>';
    return '<section class="sec" id="communities"><h2>Master communities</h2>' +
      '<p class="lede">DLD master projects with 10 or more residential deals in 2026, sorted by 2026 value. ' + esc(M.community_rule) + '</p>' + chips +
      '<p class="note">' + esc(M.tag_rule) + ' OSM data ' + U.src('OpenStreetMap contributors, ODbL', 'https://www.openstreetmap.org/copyright', null) + (M.osm && M.osm.fetched ? ', fetched ' + U.date(M.osm.fetched) : '') + '.</p>' +
      '<div class="cgrid" id="cgrid"></div><button type="button" class="more" id="cmore" hidden>Show all</button>' + SRC + '</section>';
  }
  function mountComm(t, all) {
    const C = D.communities.filter(c => t === 'all' || c.tags.includes(t)), k = all ? C.length : 12;
    $('#cgrid').innerHTML = C.slice(0, k).map(commCard).join('');
    const b = $('#cmore'); b.hidden = C.length <= 12; b.textContent = all ? 'Show fewer' : 'Show all ' + C.length; b.onclick = () => mountComm(t, !all);
  }
  function gtxt(v, lab) { return v == null ? '<span class="gchip na"><b>' + lab + '</b> not enough deals</span>' : '<span class="gchip ' + (v >= 0 ? 'up' : 'dn') + '"><b>' + lab + '</b> ' + U.pct(v, true) + '</span>'; }
  function commCard(c) {
    const td = c.td || {};
    const tags = c.tags.map(t => '<span class="ttag t-' + t + '">' + TAGS1[t] + '</span>').join('');
    const why = Object.entries(td).map(([k, v]) => '<li>' + TAGS1[k] + ': ' + pc(v.share, 0) + ' of ' + v.pins + ' pinned projects within ' + (k === 'golf' ? '1 km' : '500 m') + (v.near && v.near.length ? ' of ' + esc(v.near.join(', ')) : '') + '</li>').join('');
    const devs = (c.devs || []).map(d => esc(d[0]) + ' ' + pc(d[2] / c.v, 0)).join(', ');
    return '<div class="card ccard"><div class="cc-h"><b>' + esc(titleCase(c.mp)) + '</b>' + tags + '</div>' +
      '<dl class="kv"><dt>2026 deals</dt><dd>' + num(c.n) + '</dd><dt>2026 value</dt><dd>' + bn(c.v) + '</dd><dt>Median AED/sq ft</dt><dd>' + (c.m == null ? U.np : num(c.m)) + '</dd><dt>DLD projects with sales since 2015</dt><dd>' + num(c.projects) + '</dd><dt>Off-plan share</dt><dd>' + pc(c.op, 0) + '</dd></dl>' +
      '<div class="gchips">' + gtxt(c.g['1y'], '1y') + gtxt(c.g['3y'], '3y') + '</div>' + mixBar(c.prod, null, c.mp + ' product mix') + '<div class="mixl">' + mixLine(c.prod) + '</div>' +
      (devs ? '<p class="note">Top developers by 2026 value: ' + devs + '</p>' : '') + (why ? '<ul class="why">' + why + '</ul>' : '') + '</div>';
  }
  function titleCase(s) { return /[a-z]/.test(s) ? s : s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()); }

  // ------------------------------------------------------------ developer cards
  function cardsSec(devs) {
    const jump = '<div class="chips djump">' + devs.map(d => '<a href="' + devHref(d) + '">' + esc(d.name) + '</a>').join('') + '</div>';
    return '<section class="sec" id="cards"><h2>Developer cards</h2><p class="lede">The top 30 brands by 2026 value plus the names people ask about. Growth compares yearly medians and needs 10+ deals at both ends. ' + esc(U.HIST_CAVEAT) + '</p>' + jump +
      '<div class="dgrid">' + devs.map(card).join('') + '</div></section>';
  }
  function gchip(lab, g) {
    if (!g || g.pct == null) return '<span class="gchip na"><b>' + lab + '</b> not enough deals <small>(n ' + num((g || {}).n0 || 0) + ' to ' + num((g || {}).n1 || 0) + '; needs 10+ at both ends)</small></span>';
    return '<span class="gchip ' + (g.pct >= 0 ? 'up' : 'dn') + '"><b>' + lab + '</b> ' + U.pct(g.pct, true) + ' <small>AED ' + num(g.m0) + ' to ' + num(g.m1) + '/sq ft, n ' + num(g.n0) + ' to ' + num(g.n1) + '</small></span>';
  }
  function card(d) {
    const top = (d.top || []).slice(0, 5).map(p => '<li><span>' + (p.atlas ? '<a href="../project/?p=' + p.no + '">' + esc(p.name || ('DLD project ' + p.no)) + '</a>' : esc(p.name || ('DLD project ' + p.no))) + '<small>' + esc(p.mp ? titleCase(p.mp) : '') + '</small></span><b>' + num(p.n) + '<small>' + bn(p.v) + '</small></b></li>').join('');
    const com = (d.comm || []).slice(0, 5).map(c => '<li><span>' + esc(titleCase(c.mp)) + '<small>' + (c.m == null ? 'median not published' : 'AED ' + num(c.m) + '/sq ft') + (c.g3 != null ? ', 3y ' + U.pct(c.g3, true) : '') + '</small></span><b>' + num(c.n) + '<small>' + bn(c.v) + '</small></b></li>').join('');
    return '<article class="card dcard" id="dev-' + d.id + '" style="--c:' + TC[d.tier] + '">' +
      '<div class="dc-h"><h3 class="dc-n">' + esc(d.name) + '</h3><span class="ttag tier">Tier ' + d.tier + '</span>' + (d.band ? '<span class="ttag" style="--c:' + BC[d.band] + '">' + BL[d.band] + '</span>' : '') + '<span class="muted dc-r">#' + d.rank + ' by 2026 value</span></div>' +
      '<div class="dc-k"><div><b>' + num(d.n) + '</b><span>2026 deals</span></div><div><b>' + bn(d.v) + '</b><span>2026 value, ' + pc(d.share) + ' share</span></div><div><b>' + (d.m == null ? U.np : num(d.m)) + '</b><span>median AED/sq ft</span></div><div><b>' + pc(d.op, 0) + '</b><span>off-plan share</span></div></div>' +
      '<h4>Product mix, 2026</h4>' + mixBar(d.prod, null, d.name + ' product mix') + '<div class="mixl">' + mixLine(d.prod) + '</div>' +
      '<h4>Price history vs Dubai</h4><div class="gchips">' + gchip('1 year', (d.g || {})['1y']) + gchip('3 years', (d.g || {})['3y']) + '</div><div class="hchart" id="hc-' + d.id + '"></div>' +
      '<div class="grid2 dc-l"><div><h4>Top communities, 2026</h4><ul class="dl">' + (com || '<li class="np">not published</li>') + '</ul></div><div><h4>Top projects, 2026</h4><ul class="dl">' + (top || '<li class="np">not published</li>') + '</ul></div></div>' +
      '<div class="note">' + num(d.np) + ' projects with 2026 deals; ' + num(d.projects_total) + ' projects registered to this brand in DLD Mashrooi. ' +
      '<details class="hnum"><summary>DLD legal entities grouped here (' + num(d.legal_count) + ')</summary><p class="n">' + (d.legal || []).map(esc).join('; ') + (d.legal_count > (d.legal || []).length ? '; and ' + (d.legal_count - d.legal.length) + ' more' : '') + '</p></details></div>' +
      SRC + '</article>';
  }
  function mountCardChart(d) {
    const el = document.getElementById('hc-' + d.id); if (!el || !d.y) return;
    const cats = U.YEARS(2015, 2026);
    U.chart(el, { cats, h: 190, unit: ' AED/sq ft', min: 5, aria: d.name + ' median AED per square foot by year vs Dubai', series: [
      { label: d.name + ' median', color: TC[d.tier] === '#6b6f77' ? '#d9b47a' : TC[d.tier], vals: U.pick(d.y, cats, 0, 1, 5), ns: U.picN(d.y, cats, 1) },
      { label: 'Dubai median', color: '#8d9097', dash: true, vals: U.pick(D.dubai.y, cats, 0, 1, 5), ns: U.picN(D.dubai.y, cats, 1) }],
      bars: { label: d.name + ' deals', vals: U.picN(d.y, cats, 1) } });
  }

  // ------------------------------------------------------------ method
  function methodSec() {
    const M = D.meta, P = D.profile;
    const ex = P.excluded_land_building_2026 || {};
    return '<section class="sec" id="method"><h2>Method and sources</h2><div class="card trust"><ul>' +
      '<li><b>Sales:</b> ' + esc(M.filters) + '</li>' +
      '<li><b>Developer:</b> ' + esc(M.attribution) + ' Brand grouping: DLD contact e-mail domain of the developer of record, else the brand word in the legal name, else the legal name. Joint-venture and holding entities are listed on each card; the full mapping of ' + 'every legal entity is in <a href="../data/developer_brands.json">developer_brands.json</a>.</li>' +
      '<li><b>Tiers:</b> ' + esc(M.tier_rule) + ' A market-share description, not a quality rating.</li>' +
      '<li><b>Price bands:</b> ' + esc(M.band_rule) + '</li>' +
      '<li><b>Products:</b> ' + esc(M.product_rule) + '</li>' +
      '<li><b>Communities and tags:</b> ' + esc(M.community_rule) + ' ' + esc(M.tag_rule) + '</li>' +
      '<li><b>Growth:</b> ' + esc(M.growth_rule) + '</li>' +
      '<li><b>Left out:</b> land plots and whole buildings (' + num(ex.n) + ' deals, ' + bn(ex.v) + ' in 2026), gifts, mortgages, and deals without a DLD project number. Big plot sellers in 2026 include DAMAC and Emaar, so their totals here cover built units only.</li>' +
      '<li><b>Not financial advice.</b> Figures describe registered deals; they are not valuations or forecasts.</li>' +
      '</ul>' + SRC + '</div></section>';
  }
})();
