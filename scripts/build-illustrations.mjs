// Generates every illustration in ../assets/illustrations/ from one shared system:
//   palette: navy + sky from the logo, the site's off-white, and a few tints of each (no other hues)
//   line:    2px navy strokes on screen everywhere (vector-effect: non-scaling-stroke)
//   shape:   3-unit corner radius on windows, doors and signs
//   light:   from the upper left: shade falls on right-hand faces, cast shadows fall down-right
// Run:  cd scripts && npm run illustrations
import { writeFileSync, mkdirSync } from 'node:fs';

const OUT = new URL('../assets/illustrations/', import.meta.url);
mkdirSync(OUT, { recursive: true });

/* ---------------- palette ---------------- */
const DAY = {
  sky: '#e3f1fa', ground: '#ebe4d6', walk: '#f7f4ee', street: '#d9dcec',
  ink: '#232562', shade: '#232562',
  wallA: '#ffffff', wallB: '#f7f4ee', wallC: '#a9d2ee', wallD: '#d9dcec',
  roof: '#232562', roofB: '#31367a', roofC: '#5b5f94', trim: '#ffffff',
  accent: '#4ea4dc', accentD: '#2672a6', glass: '#e3f1fa', glassHi: '#ffffff',
  tree: '#a9d2ee', treeB: '#d9dcec', trunk: '#31367a', brick: '#d9dcec',
};
const DUSK = {
  sky: '#232562', ground: '#1d2050', walk: '#2a2e66', street: '#171a3d',
  ink: '#171a3d', shade: '#0d0f26',
  wallA: '#3a3f86', wallB: '#31367a', wallC: '#2e5f8f', wallD: '#454a91',
  roof: '#171a3d', roofB: '#1d2050', roofC: '#262a63', trim: '#5b5f94',
  accent: '#4ea4dc', accentD: '#2672a6', glass: '#f7f4ee', glassHi: '#ffffff',
  tree: '#1d2050', treeB: '#262a63', trunk: '#171a3d', brick: '#3a3f86',
};

/* ---------------- primitives ---------------- */
let C = DAY;                       // current palette
const DEFS = new Map();            // patterns used by the file being built (flushed by svg())
const def = (id, markup) => { if (!DEFS.has(id)) DEFS.set(id, markup); return `url(#${id})`; };
const pid = (...a) => a.map(n => String(+(+n).toFixed(1)).replace('.', '_')).join('-');
const f = n => Math.round(+n);             // whole units: invisible at these sizes, much smaller files
const st = (fill, extra = '') => `fill="${fill}"${extra}`;                 // stroke comes from the file's <style>
const rect = (x, y, w, h, fill, rx = 0, extra = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${rx ? ` rx="${rx}"` : ''} ${st(fill, extra)}/>`;
const flat = (x, y, w, h, fill, rx = 0, op = 1) => `<rect class="n" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${rx ? ` rx="${rx}"` : ''} fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
const poly = (pts, fill, extra = '') => `<polygon points="${pts.map(p => p.map(f).join(',')).join(' ')}" ${st(fill, extra)}/>`;
const flatPoly = (pts, fill, op = 1) => `<polygon class="n" points="${pts.map(p => p.map(f).join(',')).join(' ')}" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
const line = (x1, y1, x2, y2, op = 1, color) => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"${color ? ` style="stroke:${color}"` : ''}${op < 1 ? ` stroke-opacity="${op}"` : ''}/>`;
const circle = (cx, cy, r, fill, extra = '') => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" ${st(fill, extra)}/>`;
const path = (d, fill = 'none', extra = '') => `<path d="${d}" ${st(fill, extra)}/>`;
const text = (x, y, s, size, fill, weight = 700, ls = 0.5) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="Arial,Helvetica,sans-serif" font-size="${size}" font-weight="${weight}" letter-spacing="${ls}" text-anchor="middle" fill="${fill}">${s}</text>`;
const SPADE = 'M0-6C-1.4-4-4.2-2.4-4.2 0A2.2 2.2 0 0 0-.4 1.5L-1.1 4.4H1.1L.4 1.5A2.2 2.2 0 0 0 4.2 0C4.2-2.4 1.4-4 0-6Z';
const spade = (x, y, s = 1, fill = C.accent) => `<path class="n" d="${SPADE}" transform="translate(${f(x)} ${f(y)}) scale(${s})" fill="${fill}"/>`;

// soft cast shadow down-right of a footprint (light from upper left)
const castShadow = (x, y, w, depth = 14, op = 0.12) => flatPoly([[x + 6, y], [x + w + depth + 10, y], [x + w + 10, y + depth], [x - 4, y + depth]], C.shade, op);

/* ---------------- building parts ---------------- */
function windowUnit(x, y, w, h, { panes = '2x2', shutters = false, sill = true, frame = C.trim } = {}) {
  let s = '';
  if (shutters) s += rect(x - w * 0.42, y, w * 0.34, h, C.roofB, 2) + rect(x + w + w * 0.08, y, w * 0.34, h, C.roofB, 2);
  s += rect(x, y, w, h, frame, 3);
  const g = 3;
  s += rect(x + g, y + g, w - 2 * g, h - 2 * g, C.glass, 2);
  s += flatPoly([[x + g + 1, y + g + 1], [x + w * 0.55, y + g + 1], [x + g + 1, y + h * 0.55]], C.glassHi, 0.7);
  if (panes === '2x2') s += line(x + w / 2, y + g, x + w / 2, y + h - g) + line(x + g, y + h / 2, x + w - g, y + h / 2);
  if (panes === '6/6') { for (const t of [1 / 3, 2 / 3]) s += line(x + w * t, y + g, x + w * t, y + h - g); s += line(x + g, y + h / 2, x + w - g, y + h / 2); s += line(x + g, y + h / 4, x + w - g, y + h / 4, 0.5) + line(x + g, y + h * 3 / 4, x + w - g, y + h * 3 / 4, 0.5); }
  if (panes === '1') {}
  if (sill) s += rect(x - 3, y + h, w + 6, 4, frame, 1);
  return s;
}
function door(x, y, w, h, fill = C.accent, { glass = true, knob = true } = {}) {
  let s = rect(x - 4, y - 4, w + 8, h + 4, C.trim, 3) + rect(x, y, w, h, fill, 2);
  if (glass) s += rect(x + w * 0.22, y + h * 0.12, w * 0.56, h * 0.28, C.glass, 2);
  s += rect(x + w * 0.2, y + h * 0.52, w * 0.6, h * 0.36, 'none', 2, ' stroke-opacity="0.5"');
  if (knob) s += `<circle class="n" cx="${f(x + w * 0.8)}" cy="${f(y + h * 0.5)}" r="1.8" fill="${C.ink}"/>`;
  return s;
}
function siding(x, y, w, h, step = 9) {           // aluminum / vinyl clapboard lines (pattern fill)
  const id = 'sd' + pid(step, y % step);
  const url = def(id, `<pattern id="${id}" width="20" height="${f(step)}" y="${f(y)}" patternUnits="userSpaceOnUse"><path d="M0 0H20" stroke="${C.ink}" stroke-opacity="0.16"/></pattern>`);
  return `<rect x="${f(x)}" y="${f(y + 1)}" width="${f(w)}" height="${f(h - 2)}" fill="${url}"/>`;
}
function stoop(x, y, w, n = 3, step = 7) {          // front steps, y = threshold
  let s = '';
  for (let i = 0; i < n; i++) s += rect(x - i * 6, y + i * step, w + i * 12, step, C.walk);
  return s;
}
function chimney(x, y, w, h) { return rect(x, y, w, h, C.roofC) + rect(x - 3, y - 5, w + 6, 6, C.roofB, 1); }
function chainLink(x, y, w, h, id) {               // posts + top rail + diamond mesh
  let s = `<defs><pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V10M0 0H10" stroke="${C.ink}" stroke-opacity="0.35" fill="none"/></pattern></defs>`;
  s += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="url(#${id})"/>`;
  s += line(x, y, x + w, y);
  for (let px = x; px <= x + w + 0.1; px += Math.max(40, w / Math.round(w / 60))) s += line(px, y - 3, px, y + h);
  return s;
}
function mailbox(x, y, { flagUp = false } = {}) {   // x,y = ground point of post
  let s = rect(x - 2, y - 34, 4, 34, C.trunk);
  s += path(`M${f(x - 12)} ${f(y - 34)}V${f(y - 46)}a12 9 0 0 1 24 0V${f(y - 34)}Z`, C.accent);
  s += spade(x, y - 40, 0.7, C.trim);               // the hidden spade
  s += flagUp ? rect(x + 12, y - 58, 3, 18, C.trim) + rect(x + 15, y - 58, 9, 6, C.trim, 1)
              : rect(x + 12, y - 42, 3, 10, C.trim);
  return s;
}
function soldSign(x, y, scale = 1, label = 'SOLD') { // x,y = ground point of post
  const k = scale;
  let s = rect(x - 2 * k, y - 70 * k, 4 * k, 70 * k, C.trim);
  s += rect(x - 2 * k, y - 70 * k, 44 * k, 4 * k, C.trim);
  s += line(x + 12 * k, y - 66 * k, x + 12 * k, y - 60 * k) + line(x + 34 * k, y - 66 * k, x + 34 * k, y - 60 * k);
  s += rect(x + 4 * k, y - 60 * k, 38 * k, 24 * k, C.accent, 3);
  s += text(x + 23 * k, y - 43.5 * k, label, 11 * k, '#ffffff', 700, 1);
  return s;
}
function tree(x, y, r, color = C.tree) {           // x,y = ground point
  return castShadow(x - r * 0.6, y, r * 1.2, 8, 0.1) + rect(x - 3, y - r * 1.1, 6, r * 1.1, C.trunk)
    + circle(x, y - r * 1.5, r, color) + `<path d="M${f(x - r * 0.45)} ${f(y - r * 1.9)}a${f(r * 0.6)} ${f(r * 0.6)} 0 0 1 ${f(r * 0.5)}-${f(r * 0.35)}" fill="none" stroke="#ffffff" stroke-opacity="0.6"/>`;
}
function shrub(x, y, w) { return path(`M${f(x)} ${f(y)}a${f(w / 4)} ${f(w / 4)} 0 0 1 ${f(w / 2)} 0a${f(w / 4)} ${f(w / 4)} 0 0 1 ${f(w / 2)} 0Z`, C.treeB); }
function gableShade(pts) { return flatPoly(pts, C.shade, 0.18); }   // right-hand roof plane

/* ---------------- NJ house types (base at ground y) ---------------- */
// 1. Center-hall colonial: two stories, side-gable roof, portico, shutters, end chimney
function colonial(x, g, s = 1, o = {}) {
  const W = 260 * s, H = 150 * s, R = 62 * s;
  let out = castShadow(x, g, W);
  out += chimney(x + 22 * s, g - H - R - 4 * s, 20 * s, R + 10 * s);
  out += poly([[x - 12 * s, g - H], [x + 30 * s, g - H - R], [x + W - 30 * s, g - H - R], [x + W + 12 * s, g - H]], C.roof);
  out += gableShade([[x + W * 0.5, g - H - R], [x + W - 30 * s, g - H - R], [x + W + 12 * s, g - H], [x + W * 0.5, g - H]]);
  out += rect(x, g - H, W, H, o.wall || C.wallA) + siding(x, g - H, W, H, 10 * s);
  out += flat(x + W - 18 * s, g - H, 18 * s, H, C.shade, 0, 0.08);
  for (const wx of [0.12, 0.42, 0.72]) out += windowUnit(x + W * wx, g - H + 16 * s, 36 * s, 46 * s, { panes: '6/6', shutters: true });
  for (const wx of [0.12, 0.72]) out += windowUnit(x + W * wx, g - H * 0.45, 36 * s, 46 * s, { panes: '6/6', shutters: true });
  // portico
  out += poly([[x + W * 0.36, g - 64 * s], [x + W * 0.5, g - 84 * s], [x + W * 0.64, g - 64 * s]], C.trim);
  out += rect(x + W * 0.37, g - 64 * s, 4 * s, 64 * s, C.trim) + rect(x + W * 0.63 - 4 * s, g - 64 * s, 4 * s, 64 * s, C.trim);
  out += door(x + W * 0.45, g - 56 * s, W * 0.1, 50 * s, o.door || C.accent);
  out += stoop(x + W * 0.42, g - 6 * s, W * 0.16, 1, 6 * s);
  out += spade(x + W * 0.5, g - 72 * s, 0.8 * s, C.accent);          // spade in the pediment
  return out;
}
// 2. Cape Cod: 1.5 stories, steep side gable, two dormers, centered door
function cape(x, g, s = 1, o = {}) {
  const W = 230 * s, H = 78 * s, R = 78 * s;
  let out = castShadow(x, g, W);
  out += chimney(x + W * 0.5 - 9 * s, g - H - R - 2 * s, 18 * s, 40 * s);
  out += poly([[x - 10 * s, g - H], [x + 56 * s, g - H - R], [x + W - 56 * s, g - H - R], [x + W + 10 * s, g - H]], o.roof || C.roof);
  out += gableShade([[x + W * 0.5, g - H - R], [x + W - 56 * s, g - H - R], [x + W + 10 * s, g - H], [x + W * 0.5, g - H]]);
  for (const dx of [0.22, 0.62]) {                                   // dormers
    const dxp = x + W * dx;
    out += rect(dxp, g - H - 52 * s, 40 * s, 36 * s, o.wall || C.wallB);
    out += poly([[dxp - 6 * s, g - H - 52 * s], [dxp + 20 * s, g - H - 74 * s], [dxp + 46 * s, g - H - 52 * s]], o.roof || C.roof);
    out += windowUnit(dxp + 9 * s, g - H - 46 * s, 22 * s, 24 * s, { sill: false });
  }
  out += rect(x, g - H, W, H, o.wall || C.wallB) + siding(x, g - H, W, H, 9 * s);
  out += flat(x + W - 16 * s, g - H, 16 * s, H, C.shade, 0, 0.08);
  out += windowUnit(x + W * 0.12, g - H + 18 * s, 34 * s, 40 * s, { panes: '6/6', shutters: true });
  out += windowUnit(x + W * 0.73, g - H + 18 * s, 34 * s, 40 * s, { panes: '6/6', shutters: true });
  out += door(x + W * 0.44, g - 58 * s, W * 0.12, 52 * s, o.door || C.roofB);
  out += stoop(x + W * 0.4, g - 6 * s, W * 0.2, 1, 6 * s);
  return out;
}
// 3. Split-level: raised two-level section with garage under, plus a one-story wing
function splitLevel(x, g, s = 1, o = {}) {
  const Wa = 150 * s, Ha = 128 * s, Wb = 150 * s, Hb = 76 * s;
  const xb = x + Wa;
  let out = castShadow(x, g, Wa + Wb);
  // tall section (left)
  out += poly([[x - 10 * s, g - Ha], [x + Wa / 2, g - Ha - 44 * s], [x + Wa + 10 * s, g - Ha]], C.roof);
  out += gableShade([[x + Wa / 2, g - Ha - 44 * s], [x + Wa + 10 * s, g - Ha], [x + Wa / 2, g - Ha]]);
  out += rect(x, g - Ha, Wa, Ha, o.wall || C.wallC) + siding(x, g - Ha, Wa, Ha * 0.5, 8 * s);
  out += rect(x, g - Ha * 0.5, Wa, Ha * 0.5, C.brick) + brickLines(x, g - Ha * 0.5, Wa, Ha * 0.5, s);
  out += windowUnit(x + 22 * s, g - Ha + 16 * s, 46 * s, 34 * s) + windowUnit(x + 84 * s, g - Ha + 16 * s, 46 * s, 34 * s);
  out += rect(x + 22 * s, g - 52 * s, 108 * s, 52 * s, C.trim, 3);                    // garage door
  for (let i = 1; i < 4; i++) out += line(x + 22 * s, g - 52 * s + i * 13 * s, x + 130 * s, g - 52 * s + i * 13 * s, 0.5);
  // low wing (right)
  out += poly([[xb, g - Hb], [xb + 20 * s, g - Hb - 30 * s], [xb + Wb - 10 * s, g - Hb - 30 * s], [xb + Wb + 10 * s, g - Hb]], o.roof || C.roofB);
  out += rect(xb, g - Hb, Wb, Hb, o.wall || C.wallC) + siding(xb, g - Hb, Wb, Hb, 8 * s);
  out += flat(xb + Wb - 14 * s, g - Hb, 14 * s, Hb, C.shade, 0, 0.08);
  out += windowUnit(xb + 70 * s, g - Hb + 16 * s, 60 * s, 34 * s, { panes: '6/6' });
  out += door(xb + 20 * s, g - 60 * s, 28 * s, 52 * s, o.door || C.trim);
  out += stoop(xb + 14 * s, g - 8 * s, 40 * s, 1, 8 * s);
  return out;
}
function brickLines(x, y, w, h, s = 1) {           // running-bond brick (pattern fill)
  const bw = 18 * s, bh = 8 * s, id = 'bk' + pid(s, x, y);
  const url = def(id, `<pattern id="${id}" width="${f(bw)}" height="${f(bh * 2)}" x="${f(x)}" y="${f(y)}" patternUnits="userSpaceOnUse"><path d="M0 ${f(bh)}H${f(bw)}M0 ${f(bh * 2)}H${f(bw)}M${f(bw)} 0V${f(bh)}M${f(bw / 2)} ${f(bh)}V${f(bh * 2)}" stroke="${C.ink}" stroke-opacity="0.18" fill="none"/></pattern>`);
  return `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${url}"/>`;
}
// 4. Jersey two-family: tall and narrow, front gable, stacked porches, two front doors, chain-link
function twoFamily(x, g, s = 1, o = {}) {
  const W = 170 * s, H = 190 * s, R = 66 * s;
  let out = castShadow(x, g, W);
  out += poly([[x - 10 * s, g - H], [x + W / 2, g - H - R], [x + W + 10 * s, g - H]], C.roof);
  out += gableShade([[x + W / 2, g - H - R], [x + W + 10 * s, g - H], [x + W / 2, g - H]]);
  out += rect(x, g - H, W, H, o.wall || C.wallD) + siding(x, g - H, W, H, 8 * s);
  out += flat(x + W - 14 * s, g - H, 14 * s, H, C.shade, 0, 0.08);
  out += windowUnit(x + W / 2 - 14 * s, g - H - 36 * s, 28 * s, 26 * s, { sill: false });  // attic
  out += spade(x + W / 2, g - H - 46 * s, 0.6 * s, C.ink);
  // two stacked porches
  for (const [py, ph] of [[g - H + 14 * s, 76 * s], [g - 92 * s, 92 * s]]) {
    out += rect(x - 8 * s, py - 6 * s, W + 16 * s, 6 * s, C.trim);                         // porch roof
    out += windowUnit(x + 18 * s, py + 14 * s, 40 * s, 44 * s) + windowUnit(x + W - 58 * s, py + 14 * s, 40 * s, 44 * s);
    for (const px of [0, 0.5, 1]) out += rect(x - 4 * s + px * (W + 2 * s), py, 5 * s, ph - (py > g - 100 * s ? 14 * s : 0), C.trim);
    out += rect(x - 6 * s, py + ph - 30 * s, W + 12 * s, 4 * s, C.trim);                     // rail
  }
  out += door(x + W * 0.42, g - 62 * s, 24 * s, 50 * s, o.door || C.accent);
  out += stoop(x + W * 0.36, g - 12 * s, 44 * s, 2, 6 * s);
  return out;
}
// 5. Shore bungalow: raised on piles with lattice, hip roof, full-width porch
function bungalow(x, g, s = 1, o = {}) {
  const W = 230 * s, H = 82 * s, lift = 34 * s, R = 46 * s;
  const b = g - lift;
  let out = castShadow(x, g, W);
  out += flat(x, b, W, lift, C.roofB, 0, 1);                                               // under-house
  out += `<defs><pattern id="lat${o.id || 0}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V8M0 0H8" style="stroke:${C.trim}" stroke-opacity="0.7" fill="none"/></pattern></defs>`;
  out += `<rect x="${f(x)}" y="${f(b)}" width="${f(W)}" height="${f(lift)}" fill="url(#lat${o.id || 0})" stroke="${C.ink}"/>`;
  out += poly([[x - 14 * s, b - H], [x + 40 * s, b - H - R], [x + W - 40 * s, b - H - R], [x + W + 14 * s, b - H]], o.roof || C.roof);
  out += gableShade([[x + W * 0.5, b - H - R], [x + W - 40 * s, b - H - R], [x + W + 14 * s, b - H], [x + W * 0.5, b - H]]);
  out += rect(x, b - H, W, H, o.wall || C.wallC) + siding(x, b - H, W, H, 8 * s);
  out += flat(x + W - 14 * s, b - H, 14 * s, H, C.shade, 0, 0.08);
  out += windowUnit(x + 24 * s, b - H + 18 * s, 44 * s, 40 * s) + windowUnit(x + W - 68 * s, b - H + 18 * s, 44 * s, 40 * s);
  out += door(x + W / 2 - 14 * s, b - 62 * s, 28 * s, 56 * s, o.door || C.trim);
  out += rect(x - 8 * s, b - H - 4 * s, W + 16 * s, 6 * s, C.trim);                         // porch roof edge
  for (const px of [0, 0.25, 0.75, 1]) out += rect(x - 4 * s + px * (W), b - H + 2 * s, 5 * s, H - 2 * s, C.trim);
  out += rect(x - 6 * s, b - 22 * s, W + 12 * s, 4 * s, C.trim);                            // rail
  for (let i = 0; i < 4; i++) out += rect(x + W / 2 - 22 * s - i * 5 * s, b + i * 8.5 * s, 44 * s + i * 10 * s, 8.5 * s, C.walk); // steps
  return out;
}
// 6. Raised ranch (bi-level): brick lower level, siding above, center entry, bay window
function raisedRanch(x, g, s = 1, o = {}) {
  const W = 280 * s, Hl = 54 * s, Hu = 66 * s, R = 36 * s;
  let out = castShadow(x, g, W);
  out += poly([[x - 14 * s, g - Hl - Hu], [x + 46 * s, g - Hl - Hu - R], [x + W - 46 * s, g - Hl - Hu - R], [x + W + 14 * s, g - Hl - Hu]], o.roof || C.roof);
  out += gableShade([[x + W / 2, g - Hl - Hu - R], [x + W - 46 * s, g - Hl - Hu - R], [x + W + 14 * s, g - Hl - Hu], [x + W / 2, g - Hl - Hu]]);
  out += rect(x, g - Hl - Hu, W, Hu, o.wall || C.wallA) + siding(x, g - Hl - Hu, W, Hu, 9 * s);
  out += rect(x, g - Hl, W, Hl, C.brick) + brickLines(x, g - Hl, W, Hl, s);
  out += flat(x + W - 14 * s, g - Hl - Hu, 14 * s, Hl + Hu, C.shade, 0, 0.08);
  out += windowUnit(x + 24 * s, g - Hl - Hu + 14 * s, 70 * s, 38 * s, { panes: '6/6' });
  out += windowUnit(x + W - 94 * s, g - Hl - Hu + 14 * s, 70 * s, 38 * s, { panes: '6/6' });
  out += windowUnit(x + 30 * s, g - Hl + 14 * s, 50 * s, 26 * s) + windowUnit(x + W - 80 * s, g - Hl + 14 * s, 50 * s, 26 * s);
  out += door(x + W / 2 - 15 * s, g - Hl - 30 * s, 30 * s, 58 * s, o.door || C.accent);
  out += stoop(x + W / 2 - 26 * s, g - Hl + 28 * s, 52 * s, 3, 8.6 * s);
  return out;
}

/* ---------------- scenes ---------------- */
const STYLE = () => `<style>*{vector-effect:non-scaling-stroke;stroke:${C.ink};stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.n,text{stroke:none}</style>`;
const svg = (w, h, body, title) => {
  const defs = DEFS.size ? `<defs>${[...DEFS.values()].join('')}</defs>` : '';
  DEFS.clear();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}">${STYLE()}${defs}${body}</svg>`;
};

function dealScene(builder, { x, s = 1, extras = '', wall, door } = {}) {
  const W = 600, H = 400, g = 330;
  let b = flat(0, 0, W, H, C.sky);
  b += `<circle class="n" cx="248" cy="58" r="24" fill="#ffffff"/>`;            // sun upper left = the light source for all shading
  b += tree(60, g, 34) + tree(560, g, 28, C.treeB);
  b += flat(0, g, W, H - g, C.ground) + flat(0, g + 30, W, 22, C.walk) + line(0, g + 30, W, g + 30, 0.25) + line(0, g + 52, W, g + 52, 0.25);
  b += flat(0, g + 52, W, H - g - 52, C.street);
  b += builder(x, g, s, { wall, door, id: Math.round(x) });
  b += extras;
  return b;
}

const files = {};
C = DAY;
files['house-colonial.svg'] = svg(600, 400, dealScene(colonial, { x: 170, extras: soldSign(470, 352, 1) + mailbox(130, 352) + shrub(176, 330, 40) + shrub(388, 330, 40) }), 'Illustration of a center-hall colonial with a SOLD sign');
files['house-cape.svg'] = svg(600, 400, dealScene(cape, { x: 185, extras: chainLink(100, 300, 400, 30, 'cl1') + mailbox(520, 352, { flagUp: true }) }), 'Illustration of a Cape Cod house behind a chain-link fence');
files['house-split.svg'] = svg(600, 400, dealScene(splitLevel, { x: 150, extras: ladder(160, 330) + paintCan(470, 330) + mailbox(110, 352) }), 'Illustration of a split-level house being renovated');
files['house-twofamily.svg'] = svg(600, 400, dealScene(twoFamily, { x: 215, extras: chainLink(80, 302, 120, 28, 'cl2') + chainLink(405, 302, 115, 28, 'cl3') + soldSign(450, 352, 0.9) }), 'Illustration of a two-family house with stacked porches');
files['house-bungalow.svg'] = svg(600, 400, dealScene(bungalow, { x: 185, wall: C.wallC, extras: duneFence(20, 330) + mailbox(470, 352) }), 'Illustration of a raised shore bungalow');
files['house-ranch.svg'] = svg(600, 400, dealScene(raisedRanch, { x: 110, extras: dumpster(448, 330) + shrub(120, 330, 36) + shrub(350, 330, 36) }), 'Illustration of a raised ranch with a dumpster in the driveway');

function ladder(x, g) { let s = line(x, g, x + 40, g - 120) + line(x + 18, g, x + 58, g - 120); for (let i = 1; i < 7; i++) { const t = i / 7; s += line(x + 40 * t, g - 120 * t, x + 18 + 40 * t, g - 120 * t); } return s; }
function paintCan(x, g) { return rect(x, g - 22, 20, 22, C.accent, 2) + path(`M${x} ${g - 22}q10 -12 20 0`) + flat(x + 2, g - 16, 16, 5, '#ffffff', 1, 0.8); }
function dumpster(x, g) { return castShadow(x, g, 92, 10) + poly([[x, g - 40], [x + 92, g - 40], [x + 86, g], [x + 6, g]], C.roofB) + line(x + 30, g - 40, x + 28, g) + line(x + 62, g - 40, x + 64, g) + rect(x + 8, g - 52, 18, 12, C.wallD, 2) + rect(x + 34, g - 50, 30, 10, C.accent, 2); }
function duneFence(x, g) { let s = line(x, g - 26, x + 110, g - 22); for (let i = 0; i < 12; i++) s += line(x + i * 10, g, x + i * 10 + 2, g - 30); return s; }

/* -------- hero: dusk street scene (navy-dominant so white headline stays readable) -------- */
C = DUSK;
{
  const W = 1600, H = 900, g = 720;
  let b = flat(0, 0, W, H, C.sky);
  b += flat(0, 420, W, 300, '#262a63');                                            // low sky band
  for (const [sx, sy] of [[880, 90], [1040, 160], [1220, 70], [1400, 140], [1530, 60], [960, 250], [1320, 230], [1480, 300]]) b += `<circle class="n" cx="${sx}" cy="${sy}" r="2" fill="#f7f4ee" opacity="0.7"/>`;
  b += `<circle class="n" cx="760" cy="150" r="34" fill="#f7f4ee" opacity="0.9"/>`;               // moon upper left (light source)
  b += tree(560, g, 64) + tree(1590, g, 70);
  // utility pole + wires (very Jersey)
  b += rect(618, 250, 10, 470, C.trunk) + rect(588, 280, 70, 8, C.trunk) + line(0, 300, 588, 282, 0.6, '#5b5f94') + line(658, 282, 1600, 330, 0.6, '#5b5f94') + line(0, 320, 592, 290, 0.4, '#5b5f94') + line(654, 290, 1600, 350, 0.4, '#5b5f94');
  b += flat(0, g, W, H - g, C.ground) + flat(0, g + 40, W, 36, C.walk) + flat(0, g + 76, W, H - g - 76, C.street);
  b += line(0, g + 40, W, g + 40, 0.5, '#5b5f94');
  for (let x = 40; x < W; x += 160) b += flat(x, g + 120, 80, 6, '#5b5f94', 0, 0.6);    // lane dashes
  b += twoFamily(660, g, 1.55, { wall: C.wallD, door: C.accent });
  b += cape(960, g, 1.28, { wall: C.wallB });
  b += colonial(1268, g, 1.16, { wall: C.wallA });
  b += chainLink(650, g - 40, 290, 40, 'hcl') + mailbox(1252, g + 24) + soldSign(1470, g + 30, 1.4);
  // lit windows glow (cream glass already); a few porch lights
  b += `<circle class="n" cx="1110" cy="${g - 80}" r="5" fill="#f7f4ee"/>`;                      // porch light
  files['hero-street.svg'] = svg(W, H, b, 'Illustration of a New Jersey street at dusk: a two-family house, a Cape Cod and a colonial with a SOLD sign');
}

/* -------- before / after (identical framing) -------- */
C = DAY;
function kitchen(after) {
  const W = 800, H = 600, floorY = 440;
  let b = flat(0, 0, W, H, after ? '#ffffff' : C.ground);
  // wall
  if (!after) { b += path('M610 40q30 18 22 60q-6 30 18 52', 'none', ' stroke-opacity="0.35"'); b += `<ellipse class="n" cx="190" cy="250" rx="60" ry="34" fill="#a9b0cf" opacity="0.35"/><ellipse cx="660" cy="270" rx="40" ry="22" fill="#a9b0cf" opacity="0.3"/>`; b += poly([[700, 0], [800, 0], [800, 90], [760, 60], [730, 72]], C.wallD, ' stroke-opacity="0.5"'); }
  // floor
  b += flat(0, floorY, W, H - floorY, after ? C.walk : C.wallD);
  if (after) { for (let x = 0; x < W; x += 100) b += line(x, floorY, x - 40, H, 0.25); for (let y = floorY + 40; y < H; y += 40) b += line(0, y, W, y, 0.12); }
  else { b += `<rect x="0" y="${floorY}" width="${W}" height="${H - floorY}" fill="${def('checker', `<pattern id="checker" width="100" height="80" y="${floorY}" patternUnits="userSpaceOnUse"><rect class="n" width="50" height="40" fill="#ffffff" opacity="0.8"/><rect class="n" x="50" y="40" width="50" height="40" fill="#ffffff" opacity="0.8"/></pattern>`)}"/>`; b += path('M220 470l30 30l-10 30l40 50', 'none') + path('M560 450l-20 40l30 20', 'none'); }
  b += line(0, floorY, W, floorY);
  // window (same box both)
  b += rect(310, 90, 180, 150, '#ffffff', 3) + rect(320, 100, 160, 130, C.glass, 2) + line(400, 100, 400, 230) + line(320, 165, 480, 165);
  b += flatPoly([[322, 102], [400, 102], [322, 160]], '#ffffff', 0.8);
  if (!after) b += path('M330 210l30-26l20 8', 'none');                                // cracked pane
  // backsplash (after)
  if (after) { b += flat(60, 210, 680, 110, C.sky); b += `<rect x="60" y="210" width="680" height="110" fill="${def('subway', `<pattern id="subway" width="40" height="30" x="60" y="210" patternUnits="userSpaceOnUse"><path d="M0 15H40M0 30H40M20 0V15M0 15V30M40 15V30" stroke="${C.ink}" stroke-opacity="0.18" fill="none"/></pattern>`)}"/>`; b += rect(310, 90, 180, 150, '#ffffff', 3) + rect(320, 100, 160, 130, C.glass, 2) + line(400, 100, 400, 230) + line(320, 165, 480, 165); }
  // upper cabinets (same boxes both)
  for (const x0 of [60, 520]) {
    for (let i = 0; i < 2; i++) {
      const cx = x0 + i * 110;
      if (after) { b += rect(cx, 40, 110, 160, '#ffffff', 3) + rect(cx + 14, 54, 82, 132, '#ffffff', 2) + rect(cx + (i ? 18 : 84), 150, 4, 26, C.ink, 2); }
      else {
        const skew = (x0 === 520 && i === 1);
        b += skew ? poly([[cx, 40], [cx + 110, 52], [cx + 110, 212], [cx, 200]], C.wallB) + rect(cx + 6, 46, 98, 148, C.ground, 2, ' stroke-opacity="0.5"')
                  : rect(cx, 40, 110, 160, C.wallB, 3) + rect(cx + 18, 58, 74, 124, 'none', 2, ' stroke-opacity="0.4"');
        b += `<circle class="n" cx="${cx + (i ? 20 : 90)}" cy="${skew ? 140 : 130}" r="4" fill="${C.ink}"/>`;
      }
    }
  }
  // counter + base cabinets (same boxes both)
  b += rect(50, 320, 700, 16, after ? '#ffffff' : C.wallD, 2);
  for (let i = 0; i < 6; i++) {
    const cx = 60 + i * 113.3;
    b += rect(cx, 336, 113.3, 104, after ? C.ink : C.wallB, after ? 2 : 0);
    if (after) b += rect(cx + 12, 348, 89, 80, C.ink, 2, ' style="stroke:#5b5f94"') + rect(cx + 50, 356, 14, 4, '#ffffff', 2);
    else b += rect(cx + 14, 348, 85, 78, 'none', 2, ' stroke-opacity="0.4"') + `<circle class="n" cx="${cx + 56}" cy="${356}" r="4" fill="${C.ink}"/>`;
  }
  // sink + faucet
  b += rect(340, 316, 120, 8, after ? C.wallD : C.ground, 3);
  b += after ? path('M400 318v-46a22 22 0 0 1 44 0v12', 'none') : path('M392 318v-26h20v8', 'none') + `<circle class="n" cx="378" cy="300" r="5" fill="${C.ink}"/>`;
  if (!after) b += flat(250, 322, 26, 4, C.ink, 0, 0.35) + flat(600, 322, 40, 4, C.ink, 0, 0.35);  // chipped counter
  // lighting
  if (after) { for (const lx of [300, 500]) b += line(lx, 0, lx, 120) + path(`M${lx - 30} 150a30 30 0 0 1 60 0Z`, C.ink) + `<ellipse class="n" cx="${lx}" cy="152" rx="20" ry="4" fill="${C.accent}"/>` + flatPoly([[lx - 26, 156], [lx + 26, 156], [lx + 60, 300], [lx - 60, 300]], C.sky, 0.25); }
  else { b += path('M400 0c-6 40 12 70 2 110', 'none') + circle(402, 122, 12, '#f7f4ee') + rect(395, 104, 14, 10, C.roofC, 2); }
  b += spade(400, 470, 1.1, after ? C.wallD : C.wallB);                              // hidden in the floor
  return svg(W, H, b, after ? 'Illustration of the same kitchen renovated: new cabinets, counters and pendant lights' : 'Illustration of a dated kitchen with cracked tiles, worn cabinets and a bare hanging bulb');
}
function bath(after) {
  const W = 800, H = 600, floorY = 450;
  let b = flat(0, 0, W, H, after ? '#ffffff' : C.ground);
  if (!after) { b += `<ellipse class="n" cx="560" cy="110" rx="70" ry="40" fill="#a9b0cf" opacity="0.35"/>`; b += poly([[440, 0], [520, 0], [510, 40], [470, 60], [455, 30]], C.wallD, ' stroke-opacity="0.5"') + poly([[700, 300], [760, 280], [800, 330], [800, 380], [740, 360]], C.wallD, ' stroke-opacity="0.5"'); }
  b += flat(0, floorY, W, H - floorY, after ? C.wallD : '#ffffff');
  for (let x = 0; x <= W; x += after ? 100 : 50) b += line(x, floorY, x, H, 0.2);
  for (let y = floorY + (after ? 50 : 50); y < H; y += 50) b += line(0, y, W, y, 0.2);
  if (!after) b += path('M120 480l40 40l-6 40', 'none') + path('M620 460l30 50', 'none');
  b += line(0, floorY, W, floorY);
  // left: tub (before) / tiled shower (after), same footprint x 60..400
  if (after) {
    b += flat(60, 40, 340, 410, C.sky);
    b += `<rect x="60" y="40" width="340" height="410" fill="${def('tile', `<pattern id="tile" width="60" height="60" x="60" y="40" patternUnits="userSpaceOnUse"><path d="M0 30H60M0 60H60M30 0V30M0 30V60M60 30V60" stroke="${C.ink}" stroke-opacity="0.2" fill="none"/></pattern>`)}"/>`;
    b += rect(60, 430, 340, 20, '#ffffff', 2);                                     // curb
    b += path('M150 40v40h40', 'none') + rect(180, 72, 40, 12, C.ink, 3);            // shower head
    for (let i = 0; i < 5; i++) b += line(186 + i * 7, 90, 180 + i * 9, 150, 0.35, C.accentD);
    b += rect(392, 60, 8, 390, C.glass, 2) + line(398, 70, 398, 440, 0.3);           // glass panel edge
    b += rect(80, 300, 50, 6, C.ink, 2) + rect(84, 290, 16, 10, '#ffffff', 2);     // niche shelf
  } else {
    b += line(60, 70, 400, 70) + path('M80 70v220l20 10v-230', C.wallD, ' stroke-opacity="0.8"') + path('M110 70q10 120 -6 220', 'none', ' stroke-opacity="0.5"');  // rod + torn curtain
    b += rect(60, 320, 340, 130, '#ffffff', 10) + rect(74, 300, 312, 30, '#ffffff', 10);
    b += `<ellipse class="n" cx="330" cy="318" rx="30" ry="6" fill="#a9b0cf" opacity="0.6"/>` + path('M340 330q-4 40 4 70', 'none', ' stroke-opacity="0.4"');    // stain
    b += path('M370 290v-30h14', 'none') + `<circle class="n" cx="384" cy="272" r="5" fill="${C.ink}"/>`;
    for (const tx of [90, 360]) b += rect(tx, 450, 14, 10, C.wallB, 2);           // clawless feet
  }
  // right: vanity area, same box x 470..730
  if (after) {
    b += circle(600, 180, 80, C.glass) + flatPoly([[540, 130], [600, 110], [550, 200]], '#ffffff', 0.7);     // round mirror
    b += rect(470, 300, 260, 70, C.ink, 3) + rect(486, 314, 108, 42, C.ink, 2, ' style="stroke:#5b5f94"') + rect(606, 314, 108, 42, C.ink, 2, ' style="stroke:#5b5f94"');
    b += rect(530, 330, 20, 4, '#ffffff', 2) + rect(650, 330, 20, 4, '#ffffff', 2);
    b += rect(540, 280, 120, 22, '#ffffff', 10) + path('M600 280v-26h16', 'none');
    b += rect(700, 120, 16, 40, C.accent, 6) + line(708, 100, 708, 120);                                     // sconce
    b += rect(746, 250, 8, 120, C.wallD, 2) + rect(738, 260, 24, 70, C.sky, 3);                              // towel
  } else {
    b += rect(530, 80, 140, 150, C.wallD, 3) + rect(542, 92, 116, 126, C.glass, 2) + path('M560 110l30 30', 'none', ' stroke-opacity="0.5"');  // medicine cabinet
    b += path('M600 300v150', 'none') + path('M560 450h80l-10-150h-60Z', '#ffffff') + rect(530, 270, 140, 36, '#ffffff', 10);  // pedestal sink
    b += path('M596 306q4 30 -2 60', 'none', ' style="stroke:#a9b0cf"') + path('M592 270v-22h14', 'none');
    b += circle(610, 50, 10, '#f7f4ee') + line(610, 0, 610, 40);                                              // bare bulb
  }
  b += spade(760, 520, 1, after ? '#ffffff' : C.wallD);
  return svg(W, H, b, after ? 'Illustration of the same bathroom renovated: tiled walk-in shower and a floating vanity' : 'Illustration of a dated bathroom with a stained tub, peeling paint and a pedestal sink');
}
files['kitchen-before.svg'] = kitchen(false);
files['kitchen-after.svg'] = kitchen(true);
files['bath-before.svg'] = bath(false);
files['bath-after.svg'] = bath(true);

/* -------- spot illustrations (240 x 180) -------- */
const spotBase = (body, title) => svg(240, 180, `<ellipse class="n" cx="128" cy="160" rx="84" ry="10" fill="${C.ink}" opacity="0.1"/>` + body, title);
files['step-address.svg'] = spotBase(
  rect(84, 18, 72, 136, C.ink, 12) + rect(90, 30, 60, 108, C.sky, 4)
  + line(90, 62, 150, 62, 0.25) + line(90, 98, 150, 98, 0.25) + line(112, 30, 112, 138, 0.25) + line(132, 30, 132, 138, 0.25)
  + path('M120 44c-9 0-15 6-15 14 0 10 15 26 15 26s15-16 15-26c0-8-6-14-15-14Z', C.accent) + circle(120, 58, 5, '#ffffff')
  + rect(96, 108, 48, 8, '#ffffff', 3) + rect(96, 120, 34, 6, '#ffffff', 3) + rect(112, 142, 16, 4, C.wallD, 2)
  + rect(30, 100, 46, 40, C.wallA) + poly([[24, 100], [53, 76], [82, 100]], C.roof) + rect(48, 116, 12, 24, C.accent, 2), 'Phone showing a map pin on a house address');
files['step-review.svg'] = spotBase(
  rect(60, 24, 110, 136, C.roofB, 8) + rect(70, 38, 90, 114, '#ffffff', 3) + rect(96, 16, 38, 18, C.wallD, 4)
  + rect(84, 52, 40, 30, C.wallB) + poly([[80, 52], [104, 36], [128, 52]], C.roof) + rect(100, 64, 8, 18, C.accent, 1)
  + path('M84 100l5 5 9-10', 'none') + rect(104, 98, 44, 5, C.wallD, 2) + path('M84 118l5 5 9-10', 'none') + rect(104, 116, 38, 5, C.wallD, 2) + path('M84 136l5 5 9-10', 'none') + rect(104, 134, 30, 5, C.wallD, 2)
  + circle(176, 112, 22, C.glass, '') + line(192, 128, 210, 146) + flatPoly([[162, 100], [176, 94], [164, 112]], '#ffffff', 0.8), 'Clipboard with a house and a checklist, under a magnifying glass');
files['step-offer.svg'] = spotBase(
  rect(66, 30, 92, 100, '#ffffff', 3) + text(112, 76, '$', 34, C.ink, 700, 0) + rect(80, 88, 64, 5, C.wallD, 2) + rect(80, 98, 50, 5, C.wallD, 2)
  + rect(46, 74, 140, 82, C.wallB, 4) + path('M46 78l70 44 70-44', 'none') + path('M46 156l52-40M186 156l-52-40', 'none', ' stroke-opacity="0.5"')
  + circle(116, 122, 13, C.accent) + spade(116, 123, 1.3, '#ffffff'), 'Envelope with a cash offer letter and a spade seal');
files['step-close.svg'] = spotBase(
  // title office
  rect(14, 46, 104, 100, C.wallD) + rect(8, 34, 116, 16, C.roofB, 2) + text(66, 46, 'TITLE', 10, '#ffffff', 700, 2)
  + windowUnit(26, 62, 28, 28, {}) + windowUnit(78, 62, 28, 28, {}) + door(54, 106, 24, 40, C.accent)
  // handshake: navy sleeve from the left, sky sleeve from the right, clasped hands in the middle
  + rect(120, 104, 34, 20, C.ink, 3) + rect(196, 108, 34, 20, C.accent, 3)
  + rect(150, 100, 32, 22, '#ffffff', 8)
  + rect(166, 106, 32, 22, C.wallB, 8) + line(174, 110, 174, 126, 0.5) + line(181, 110, 181, 126, 0.5) + line(188, 110, 188, 126, 0.5)
  + rect(154, 94, 18, 9, '#ffffff', 4)
  // keys on a ring
  + circle(164, 150, 8, 'none') + rect(171, 147, 32, 6, C.accent, 2) + rect(193, 153, 4, 6, C.accent, 1) + rect(199, 153, 4, 4, C.accent, 1)
  , 'Handshake outside a title office, with house keys');
files['success-mailbox.svg'] = spotBase(
  rect(110, 96, 8, 64, C.trunk)
  + path('M76 98V66a30 30 0 0 1 60 0v32Z', C.accent) + path('M76 98V66a30 30 0 0 1 14-25', 'none', ' stroke-opacity="0.4"')
  + spade(110, 76, 1.5, '#ffffff')
  + rect(140, 40, 4, 44, C.trim) + rect(144, 40, 20, 13, C.trim, 2)
  + rect(34, 68, 54, 34, '#ffffff', 3) + path('M34 70l27 18 27-18', 'none'), 'Mailbox with its flag up and a letter going in');
files['what-we-do.svg'] = svg(360, 240, (() => { let b = `<ellipse class="n" cx="180" cy="214" rx="150" ry="12" fill="${C.ink}" opacity="0.1"/>`; b += cape(60, 206, 0.9) + soldSign(290, 214, 0.95) + mailbox(40, 214); return b; })(), 'A Cape Cod house with a SOLD sign out front');
files['not-found.svg'] = svg(360, 240, (() => {
  let b = `<ellipse class="n" cx="180" cy="214" rx="150" ry="12" fill="${C.ink}" opacity="0.1"/>`;
  b += cape(150, 206, 0.75) + rect(70, 80, 6, 134, C.trunk);
  b += rect(28, 80, 92, 26, C.accent, 3) + text(74, 98, 'DEAD END', 12, '#ffffff', 700, 1.5);
  b += rect(40, 112, 70, 22, '#ffffff', 3) + text(75, 128, '404', 14, C.ink, 700, 2);
  return b;
})(), 'A dead-end street sign reading 404 in front of a small house');

/* ---------------- write ---------------- */
let total = 0;
for (const [name, content] of Object.entries(files)) {
  const out = content.replace(/\s{2,}/g, ' ')
    // square-cornered rects and lines → equivalent short paths (same geometry, fewer bytes)
    .replace(/<rect( class="n")? x="(-?\d+)" y="(-?\d+)" width="(\d+)" height="(\d+)"(?! rx)/g, (m, c, x, y, w, h) => `<path${c || ''} d="M${x} ${y}h${w}v${h}h-${w}z"`)
    .replace(/<line x1="(-?\d+)" y1="(-?\d+)" x2="(-?\d+)" y2="(-?\d+)"/g, (m, a, b, c, d) => `<path d="M${a} ${b}L${c} ${d}"`);
  writeFileSync(new URL(name, OUT), out);
  const kb = Buffer.byteLength(out) / 1024; total += kb;
  console.log(name.padEnd(22), kb.toFixed(1).padStart(5), 'KB', kb > 15 ? '  <-- over 15KB' : '');
}
console.log('total', total.toFixed(1), 'KB in', Object.keys(files).length, 'files');
