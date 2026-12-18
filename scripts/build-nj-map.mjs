// Builds the static New Jersey county map and inlines it into ../index.html
// between <!-- NJ-MAP:START --> and <!-- NJ-MAP:END -->.
//
// Source: us-atlas counties-10m (U.S. Census cartographic boundaries), FIPS state 34.
// Run once after changing anything here:   cd scripts && npm install && npm run map
// The live site never loads a map library: this only writes plain SVG.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature, merge } from 'topojson-client';
import { geoTransverseMercator, geoPath } from 'd3-geo';

const require = createRequire(import.meta.url);
const topo = require('us-atlas/counties-10m.json');
const INDEX = new URL('../index.html', import.meta.url);

const W = 440, H = 640;                      // viewBox
const geoms = topo.objects.counties.geometries.filter(g => g.id.startsWith('34'));
if (geoms.length !== 21) throw new Error('Expected 21 NJ counties, got ' + geoms.length);
const counties = geoms.map(g => feature(topo, g)).sort((a, b) => a.properties.name.localeCompare(b.properties.name));
const state = merge(topo, geoms);            // outer outline (for extrusion + shadow)

// Transverse Mercator centered on NJ (what NJ's own State Plane grid uses), fitted with room for labels
const projection = geoTransverseMercator().rotate([74.6, -40.1])
  .fitExtent([[78, 44], [362, 606]], { type: 'FeatureCollection', features: counties });
const path = geoPath(projection).digits(1);

const r1 = n => Math.round(n * 10) / 10;
const pt = ll => projection(ll).map(r1);

// A label placed alongside a line (a→b), pushed `off` px to one side
function along(text, a, b, off, cls) {
  const [x1, y1] = projection(a), [x2, y2] = projection(b);
  let ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  if (ang > 90) ang -= 180; if (ang < -90) ang += 180;          // keep text upright
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const len = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
  const x = r1(mx + nx * off), y = r1(my + ny * off);
  return `<text class="${cls}" x="${x}" y="${y}" transform="rotate(${r1(ang)} ${x} ${y})">${text}</text>`;
}

const countyPaths = counties.map((f, i) => {
  const name = f.properties.name;
  return `<path class="njmap__county" d="${path(f)}" data-county="${name}" tabindex="${i === 0 ? 0 : -1}" role="button" aria-label="${name} County"/>`;
}).join('\n      ');

// Homes Ace has closed on (US Census geocoder, Dec 2026). The pins stand upright on the tilted map
// (CSS counter-rotation); h = stem height and dx = sideways lean, both in viewBox units, hand-tuned
// so pins on the same few blocks fan out instead of stacking.
const CLOSED = [
  { img: 'deal-3',  street: '100 Oak Dr',          town: 'Upper Saddle River', status: 'Closed 2026',     ll: [-74.08076, 41.05380], h: 56, dx: -19 },
  { img: 'deal-4',  street: '93 Lambert Pl',       town: 'Paramus',            status: 'Closed Sep 2026', ll: [-74.07363, 40.97606], h: 33, dx: -28 },
  { img: 'deal-1',  street: '72 Stewart St',       town: 'Demarest',           status: 'Closed Feb 2026', ll: [-73.97135, 40.95942], h: 78, dx: -9 },
  { img: 'deal-9',  street: '253 Intervale Rd',    town: 'Teaneck',            status: 'Closed',          ll: [-73.9901433, 40.90636], h: 62, dx: 18 },
  { img: 'deal-11', street: '94 Irving Pl',        town: 'Garfield',           status: 'Closed',          ll: [-74.0998462, 40.8765566], h: 50, dx: -22 },
  { img: 'deal-8',  street: '62 Runyon Rd',        town: 'Clifton',            status: 'Closed',          ll: [-74.1598468, 40.8624678], h: 70, dx: 14 },
  { img: 'deal-2',  street: '257 10th St',         town: 'Palisades Park',     status: 'Closed May 2026', ll: [-73.98977, 40.84224], h: 91, dx: 21 },
  { img: 'deal-6',  street: '1051 Harvard Pl',     town: 'Fort Lee',           status: 'Just acquired',   ll: [-73.98591, 40.83635], h: 58, dx: 31 },
  { img: 'deal-5',  street: '1022 Anderson Ave',   town: 'Fort Lee',           status: 'Closed Oct 2026', ll: [-73.98370, 40.83439], h: 48, dx: 2 },
  { img: 'deal-7',  street: '473 Oakdene Ave',     town: 'Cliffside Park',     status: 'Closed',          ll: [-73.9933193, 40.8270715], h: 84, dx: -34 },
  { img: 'deal-12', street: '110 Canterbury Ave',  town: 'North Arlington',    status: 'Closed',          ll: [-74.1216274, 40.7963559], h: 46, dx: -16 },
  { img: 'deal-10', street: '209 Hamilton St',     town: 'Harrison',           status: 'Closed',          ll: [-74.1603285, 40.7473061], h: 64, dx: 20 },
];
const deg = r => Math.round(r * 1800 / Math.PI) / 10;
const closed = CLOSED.map(c => ({ ...c, p: pt(c.ll) })).sort((a, b) => a.p[1] - b.p[1]);   // back to front
const spots = closed.map(c => `<circle class="njmap__spot" cx="${c.p[0]}" cy="${c.p[1]}" r="2.6"/>`).join('');
const pins = closed.map((c, i) => {
  const len = r1(Math.hypot(c.h, c.dx)), ang = deg(Math.atan2(c.dx, c.h));
  const label = `${c.town}: ${c.status.toLowerCase()}`;   // town only on the site (street kept here for reference)
  return `<button class="njpin" type="button" style="--x:${r1(c.p[0] / W * 100)}%;--y:${r1(c.p[1] / H * 100)}%;--h:${len};--a:${ang}deg;--i:${i}" data-title="${c.town}, NJ" data-status="${c.status}" aria-label="${label}"><span class="njpin__stem"><span class="njpin__head"><img src="assets/${c.img}.jpg" alt="" width="900" height="600" loading="lazy" decoding="async"></span></span></button>`;
}).join('\n  ');

const extrude =[12, 10, 8, 6, 4, 2].map(y => `<use href="#nj-outline" y="${y}"/>`).join('');

const svg = `<svg class="njmap" viewBox="0 0 ${W} ${H}" role="group" aria-labelledby="njmap-title njmap-desc">
    <title id="njmap-title">New Jersey county map</title>
    <desc id="njmap-desc">Counties shaded sky blue are where Ace Home Buyers is buying now. Use arrow keys to move between counties; press Enter to highlight one in the list. Pins mark homes Ace has closed on.</desc>
    <defs>
      <path id="nj-outline" d="${path(state)}"/>
      <filter id="nj-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
    </defs>
    <use class="njmap__shadow" href="#nj-outline" transform="translate(16 34)" filter="url(#nj-soft)"/>
    <g class="njmap__extrude">${extrude}</g>
    <g class="njmap__counties">
      ${countyPaths}
    </g>
    <g class="njmap__lift" aria-hidden="true"></g>
    <g class="njmap__labels" aria-hidden="true">
      ${along('NEW YORK', [-74.69, 41.36], [-74.0, 41.06], -16, 'njmap__label')}
      ${along('DELAWARE RIVER', [-74.86, 40.30], [-75.40, 39.82], 16, 'njmap__label njmap__label--water')}
      ${along('ATLANTIC OCEAN', [-74.02, 40.10], [-74.55, 39.30], -46, 'njmap__label njmap__label--water')}
      <text class="njmap__label" x="${pt([-75.42, 40.78])[0]}" y="${pt([-75.42, 40.78])[1]}">PA</text>
    </g>
    <g class="njmap__spots" aria-hidden="true">${spots}</g>
  </svg>
  <div class="njpins" role="group" aria-label="Homes Ace has closed on">
  ${pins}
  </div>`;

let html = readFileSync(INDEX, 'utf8');
const START = '<!-- NJ-MAP:START -->', END = '<!-- NJ-MAP:END -->';
const a = html.indexOf(START), b = html.indexOf(END);
if (a < 0 || b < 0) throw new Error('Markers not found in index.html');
html = html.slice(0, a + START.length) + '\n  ' + svg + '\n  ' + html.slice(b);
writeFileSync(INDEX, html);
console.log(`NJ map: ${counties.length} counties, ${closed.length} pins,${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB inline SVG written to index.html`);
