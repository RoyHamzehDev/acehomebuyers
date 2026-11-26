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

const extrude = [12, 10, 8, 6, 4, 2].map(y => `<use href="#nj-outline" y="${y}"/>`).join('');

const svg = `<svg class="njmap" viewBox="0 0 ${W} ${H}" role="group" aria-labelledby="njmap-title njmap-desc">
    <title id="njmap-title">New Jersey county map</title>
    <desc id="njmap-desc">Counties shaded sky blue are where Ace Home Buyers is buying now. Use arrow keys to move between counties; press Enter to highlight one in the list.</desc>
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
  </svg>`;

let html = readFileSync(INDEX, 'utf8');
const START = '<!-- NJ-MAP:START -->', END = '<!-- NJ-MAP:END -->';
const a = html.indexOf(START), b = html.indexOf(END);
if (a < 0 || b < 0) throw new Error('Markers not found in index.html');
html = html.slice(0, a + START.length) + '\n  ' + svg + '\n  ' + html.slice(b);
writeFileSync(INDEX, html);
console.log(`NJ map: ${counties.length} counties, ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB inline SVG written to index.html`);
