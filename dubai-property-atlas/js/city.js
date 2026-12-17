/* City config: every Dubai-specific value used by the atlas map, the project page and the trust copy.
   Same idea as the Jamshedpur Atlas js/city.js: another city = a new config + data, the page code stays the same.
   Coordinates are [lng, lat]. Facts quoted here come from geo/sources.json and data/README.md (checked dates below). */
window.CITY = {
  name: 'Dubai',
  title: 'Dubai Property Atlas',
  tagline: 'Every residential project the Dubai Land Department lists as active or recently finished, with 2026 deal prices, rents and commute minutes. Sourced, dated, nothing invented.',
  currency: 'AED',
  checked: '2026-12-15',
  maker: { name: 'Vinayak Bhadani', url: 'https://vinayakbhadani.com/' },
  regulator: { name: 'Dubai Land Department', short: 'DLD',
    statusUrl: 'https://dubailand.gov.ae/en/eservices/real-estate-project-status-landing/real-estate-project-status',
    openDataUrl: 'https://dubailand.gov.ae/en/open-data/real-estate-data/' },
  projectUrl: id => 'project/?p=' + encodeURIComponent(id),

  // basemap: OpenFreeMap vector (OSM data) plus an optional satellite layer
  style: 'https://tiles.openfreemap.org/styles/dark',
  satellite: { tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], maxzoom: 18,
    attribution: 'Satellite: Esri World Imagery (preview use; check Esri terms before publishing)' },
  font: ['Noto Sans Regular'],
  // Terrain basemap mode (default): the same OpenFreeMap vector tiles recoloured in natural colours
  // (sand, desert, water, parks and golf) plus hillshade from AWS Open Data terrain tiles (Terrarium encoding)
  terrain: { on: true, dem: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], maxzoom: 15,
    attribution: 'Terrain: Mapzen/AWS Open Data, OSM contributors' },

  overview: { center: [55.24, 25.11], zoom: 9.7, pitch: 50, bearing: -24 },
  overviewMobile: { center: [55.24, 25.08], zoom: 8.7, pitch: 45, bearing: -24 },
  stopZoom: 13.2, stopZoomMobile: 12.4, stopPitch: 58, stopSeconds: 8,

  // priority areas first (owner brief); tour stops and the area filter follow this order
  priority: ['JVC', 'Dubai South / DWC', 'MBR City / Meydan', 'Business Bay', 'Dubai Maritime City', 'Dubai Hills',
             'Dubai Creek Harbour', 'Palm Jebel Ali'],
  blueLineGroups: ['Blue Line: Creek', 'Blue Line: Dubai Silicon Oasis', 'Blue Line: Academic City', 'Blue Line: International City', 'Blue Line: Mirdif'],
  // first phone-panorama shoots suggested in BRIEF.md (15 Dec 2026)
  firstShoot: [2461, 3066, 4198],

  status: { A: { label: 'Under construction (DLD Active)', short: 'Active', color: '#e3a857' },
            F: { label: 'Finished (DLD)', short: 'Finished', color: '#86c9a2' } },

  // map layer toggles (ids used in js/layers.js)
  layers: [
    { id: 'roads', label: 'Highways (E-roads)', on: true },
    { id: 'droads', label: 'City arterials (D)', on: true },
    { id: 'landmarks', label: 'Landmarks', on: true },
    { id: 'hotels', label: 'Luxury hotels', on: true },
    { id: 'metro', label: 'Metro and tram (open)', on: true },
    { id: 'blue', label: 'Blue Line (2029)', on: true },
    { id: 'gold', label: 'Gold Line areas (approx.)', on: true },
    { id: 'rail', label: 'Etihad Rail', on: false },
    { id: 'air', label: 'Air taxi', on: false },
    { id: 'mega', label: 'Growth projects', on: true },
    { id: 'poi', label: 'Places', on: false },
    { id: 'sat', label: 'Satellite', on: false }
  ],
  // E-roads through Dubai: colour per road (same values as geo/scripts/build_roads.py; facts live in the layer file)
  roads: { E11: { colour: '#f97316' }, E311: { colour: '#facc15' }, E611: { colour: '#84cc16' },
           E44: { colour: '#c084fc' }, E66: { colour: '#22d3ee' }, E77: { colour: '#f472b6' } },
  poiCats: [
    { key: 'mall', label: 'Malls', color: '#c7a0ef' },
    { key: 'hospital', label: 'Hospitals', color: '#ef8f8f' },
    { key: 'clinic', label: 'Clinics', color: '#e9b3b3' },
    { key: 'school', label: 'Schools', color: '#86b7ea' },
    { key: 'nursery', label: 'Nurseries', color: '#a9c9ee' },
    { key: 'university', label: 'Universities', color: '#7f9fd8' },
    { key: 'supermarket', label: 'Supermarkets', color: '#e6c36a' },
    { key: 'park', label: 'Parks', color: '#79c48d' },
    { key: 'beach', label: 'Beaches', color: '#6fd3d6' },
    { key: 'ev_charging', label: 'EV charging', color: '#b8e06d' }
  ],

  // commute rows on the project page, minutes first (keys from geo/commute.py)
  commute: [
    ['metro_walk', 'Walk to metro'], ['metro_drive', 'Drive to metro'], ['downtown', 'Downtown / Burj Khalifa'],
    ['business_bay', 'Business Bay'], ['difc', 'DIFC'], ['marina', 'Dubai Marina'], ['dxb', 'DXB airport (T3)'],
    ['dwc', 'DWC, Al Maktoum airport'], ['mall', 'Nearest mall'], ['hospital', 'Nearest hospital'],
    ['school', 'Nearest school'], ['blue_line_2029_drive', 'Blue Line station (opens 2029)']
  ],
  commuteLabel: 'Free-flow drive time from OSRM on OpenStreetMap roads (no traffic). Peak-hour times are longer.',

  attribution: 'Project, sales and rent data: Dubai Land Department (Data Dubai Open Data Licence). No endorsement by DLD or Digital Dubai is stated or implied. Map data (c) OpenStreetMap contributors (ODbL). Basemap: OpenFreeMap.'
};
