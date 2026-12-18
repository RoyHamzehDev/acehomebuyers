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

// Homes Ace has closed on (US Census geocoder). Streets stay here for reference;
// the site shows the town only. Stem height (h) and lean (dx) are assigned below
// so photo heads on the same few blocks fan apart instead of stacking.
const CLOSED = [
  { img: 'deal-13', street: "303 E Saddle River Rd", town: "Upper Saddle River", status: "Closed", ll: [-74.0961965, 41.0523719] },
  { img: 'deal-14', street: "54 Wellington Rd", town: "Livingston", status: "Closed", ll: [-74.3247484, 40.7830507] },
  { img: 'deal-15', street: "97 Grand Blvd", town: "Emerson", status: "Closed", ll: [-74.0308684, 40.9740607] },
  { img: 'deal-7', street: "473 Oakdene Ave", town: "Cliffside Park", status: "Closed", ll: [-73.9933193, 40.8270715] },
  { img: 'deal-16', street: "32 Wynnewood Rd", town: "Livingston", status: "Closed", ll: [-74.339666, 40.7891158] },
  { img: 'deal-17', street: "9 Crane Ln", town: "Florham Park", status: "Closed", ll: [-74.3953485, 40.782939] },
  { img: 'deal-18', street: "14 Garrabrant Rd", town: "Clifton", status: "Closed", ll: [-74.1787354, 40.878225] },
  { img: 'deal-19', street: "285 Haywood Dr", town: "Paramus", status: "Closed", ll: [-74.0627294, 40.9397213] },
  { img: 'deal-20', street: "69 Anderson Ave", town: "Bergenfield", status: "Closed", ll: [-74.0022447, 40.9231615] },
  { img: 'deal-8', street: "62 Runyon Rd", town: "Clifton", status: "Closed", ll: [-74.1598468, 40.8624678] },
  { img: 'deal-21', street: "261 10th St", town: "Palisades Park", status: "Closed", ll: [-73.9896818, 40.8423227] },
  { img: 'deal-22', street: "721 Schaefer Ave", town: "Oradell", status: "Closed", ll: [-74.0391498, 40.947622] },
  { img: 'deal-23', street: "724 Paramus Rd", town: "Paramus", status: "Closed", ll: [-74.0896545, 40.9746311] },
  { img: 'deal-24', street: "551 Brandon Pl", town: "Cliffside Park", status: "Closed", ll: [-73.9847158, 40.8202258] },
  { img: 'deal-25', street: "85 Whitman St", town: "Haworth", status: "Closed", ll: [-73.9794173, 40.9574767] },
  { img: 'deal-4', street: "93 Lambert Pl", town: "Paramus", status: "Closed Sep 2026", ll: [-74.073628, 40.9760627] },
  { img: 'deal-26', street: "171 Outwater Lane", town: "Garfield", status: "Closed", ll: [-74.1111245, 40.8819716] },
  { img: 'deal-27', street: "815 Godwin Rd", town: "Paramus", status: "Closed", ll: [-74.0758872, 40.976751] },
  { img: 'deal-9', street: "253 Intervale Rd", town: "Teaneck", status: "Closed", ll: [-73.9901433, 40.90636] },
  { img: 'deal-10', street: "209 Hamilton St", town: "Harrison", status: "Closed", ll: [-74.1603285, 40.7473061] },
  { img: 'deal-28', street: "98 Grove St", town: "Bergenfield", status: "Closed", ll: [-73.9871912, 40.9273883] },
  { img: 'deal-3', street: "100 Oak Dr", town: "Upper Saddle River", status: "Closed 2026", ll: [-74.0807562, 41.0537995] },
  { img: 'deal-11', street: "94 Irving Pl", town: "Garfield", status: "Closed", ll: [-74.0998462, 40.8765566] },
  { img: 'deal-29', street: "34 W Cedar St", town: "Livingston", status: "Closed", ll: [-74.3160986, 40.7906887] },
  { img: 'deal-12', street: "110 Canterbury Ave", town: "North Arlington", status: "Closed", ll: [-74.1216274, 40.7963559] },
  { img: 'deal-5', street: "1022 Anderson Ave", town: "Fort Lee", status: "Closed Oct 2026", ll: [-73.9836991, 40.8343897] },
  { img: 'deal-1', street: "72 Stewart St", town: "Demarest", status: "Closed Feb 2026", ll: [-73.9713493, 40.9594197] },
  { img: 'deal-30', street: "388 Edgewood Ave", town: "Teaneck", status: "Closed", ll: [-74.0098037, 40.906871] },
  { img: 'deal-2', street: "257 10th St", town: "Palisades Park", status: "Closed May 2026", ll: [-73.9897665, 40.8422392] },
  { img: 'deal-31', street: "469 Oakdene Ave", town: "Cliffside Park", status: "Closed", ll: [-73.9931788, 40.8269926] },
  { img: 'deal-32', street: "32 N Browning Ave", town: "Tenafly", status: "Closed", ll: [-73.9801826, 40.9253264] },
  { img: 'deal-33', street: "1 County Rd", town: "Demarest", status: "Closed", ll: [-73.9552382, 40.944656] },
  { img: 'deal-34', street: "10 Melrose", town: "Bergenfield", status: "Closed", ll: [-74.0045688, 40.9239832] },
  { img: 'deal-35', street: "22 Andrew Ave", town: "Oakland", status: "Closed", ll: [-74.2206383, 41.0470626] },
  { img: 'deal-36', street: "133 Phelps Ave", town: "Bergenfield", status: "Closed", ll: [-73.9878766, 40.9342484] },
  { img: 'deal-37', street: "15 Tuttle St", town: "Wallington", status: "Closed", ll: [-74.1095881, 40.8535348] },
  { img: 'deal-6', street: "1051 Harvard Pl", town: "Fort Lee", status: "Just acquired", ll: [-73.98591, 40.83635] },
  { img: 'deal-38', street: "62 Selvage Ave", town: "Teaneck", status: "Closed Apr 2025", ll: [-74.0047795, 40.8928111] },
  { img: 'deal-39', street: "795 Old Mill Rd", town: "Franklin Lakes", status: "Closed Apr 2025", ll: [-74.1882667, 41.0209403] },
  { img: 'deal-40', street: "196 Midwood Rd", town: "Paramus", status: "Closed May 2025", ll: [-74.0864227, 40.9551236] },
  { img: null, street: "26 William St", town: "Saddle Brook", status: "Closed Jun 2025", ll: [-74.0856831, 40.8950353] },
  { img: 'deal-42', street: "58 Yantecaw Ave", town: "Bloomfield", status: "Closed Jul 2025", ll: [-74.1913894, 40.8258651] },
  { img: 'deal-43', street: "109 Bogert St", town: "Teaneck", status: "Closed Sep 2025", ll: [-74.0041682, 40.8986541] },
  { img: null, street: "44 Old Stone Church Rd", town: "Upper Saddle River", status: "Closed Oct 2025", ll: [-74.0943594, 41.0724723] },
  { img: 'deal-45', street: "220 Vassar Ave", town: "Newark", status: "Closed Oct 2025", ll: [-74.2171684, 40.7082242] },
  { img: 'deal-46', street: "112 University Pl", town: "Irvington", status: "Closed Nov 2025", ll: [-74.2253622, 40.7371744] },
  { img: null, street: "5 Pinehill Rd", town: "Closter", status: "Closed Dec 2025", ll: [-73.9452231, 40.9577071] },
  { img: 'deal-48', street: "11 Maplewood Dr", town: "Livingston", status: "Closed Dec 2025", ll: [-74.3099923, 40.7989464] },
];
const deg = r => Math.round(r * 1800 / Math.PI) / 10;
const closed = CLOSED.map(c => ({ ...c, p: pt(c.ll) })).sort((a, b) => a.p[1] - b.p[1]);   // back to front
// Place each photo head so it clears the heads already placed. Nearby houses
// get taller or leaning stems; isolated houses stay on a short upright stem.
const placed = [];
const stemHeights = [16, 24, 32, 42];
const leans = [0, -10, 10, -20, 20, -30, 30];
for (const c of closed) {
  let best = null;
  for (const h of stemHeights) {
    for (const dx of leans) {
      const len = Math.hypot(h, dx) || 1;
      const hx = c.p[0] + (h * dx) / len;
      const hy = c.p[1] - (h * h) / len;
      let gap = 999;
      for (const u of placed) gap = Math.min(gap, Math.hypot(hx - u[0], hy - u[1]));
      // Short upright stems win once the heads clear each other.
      const score = Math.min(gap, 18) * 6 - h * 0.45 - Math.abs(dx) * 0.2;
      if (!best || score > best.score) best = { h, dx, hx, hy, score, gap };
    }
  }
  c.h = best.h;
  c.dx = best.dx;
  placed.push([best.hx, best.hy]);
}
const minGap = placed.length ? Math.min(...placed.map((u, i) => Math.min(...placed.map((v, j) => i === j ? 999 : Math.hypot(u[0] - v[0], u[1] - v[1]))))) : 0;
const spots = closed.map(c => `<circle class="njmap__spot" cx="${c.p[0]}" cy="${c.p[1]}" r="2.6"/>`).join('');
const pins = closed.map((c, i) => {
  const len = r1(Math.hypot(c.h, c.dx)), ang = deg(Math.atan2(c.dx, c.h));
  const label = `${c.town}: ${c.status.toLowerCase()}`;   // town only on the site (street kept here for reference)
  const photo = c.img
    ? `<img src="assets/${c.img}.jpg" alt="" width="900" height="600" loading="lazy" decoding="async">`
    : '';
  return `<button class="njpin" type="button" style="--x:${r1(c.p[0] / W * 100)}%;--y:${r1(c.p[1] / H * 100)}%;--h:${len};--a:${ang}deg;--i:${i}" data-title="${c.town}, NJ" data-status="${c.status}" aria-label="${label}"><span class="njpin__stem"><span class="njpin__head">${photo}</span></span></button>`;
}).join('\n  ');

const extrude =[12, 10, 8, 6, 4, 2].map(y => `<use href="#nj-outline" y="${y}"/>`).join('');

const svg = `<svg class="njmap" viewBox="0 0 ${W} ${H}" role="group" aria-labelledby="njmap-title njmap-desc">
    <title id="njmap-title">New Jersey county map</title>
    <desc id="njmap-desc">Counties shaded sky blue are where ACE Home Buyers is buying now. Use arrow keys to move between counties; press Enter to highlight one in the list. Pins mark homes ACE has closed on.</desc>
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
  <div class="njpins" role="group" aria-label="Homes ACE has closed on">
  ${pins}
  </div>`;

let html = readFileSync(INDEX, 'utf8');
const START = '<!-- NJ-MAP:START -->', END = '<!-- NJ-MAP:END -->';
const a = html.indexOf(START), b = html.indexOf(END);
if (a < 0 || b < 0) throw new Error('Markers not found in index.html');
html = html.slice(0, a + START.length) + '\n  ' + svg + '\n  ' + html.slice(b);
writeFileSync(INDEX, html);
console.log(`NJ map: ${counties.length} counties, ${closed.length} pins, closest photo heads ${minGap.toFixed(1)}px, ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB inline SVG written to index.html`);
