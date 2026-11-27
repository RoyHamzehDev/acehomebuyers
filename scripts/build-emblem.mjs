// Builds the Ace emblem (house + chimney + ground line with the spade cut out, as in the logo)
// as one even-odd vector path. Writes assets/emblem.svg and prints a CSS data-URI for the watermark.
// Run: cd scripts && node build-emblem.mjs
import { writeFileSync } from 'node:fs';

const r = n => Math.round(n * 100) / 100;
// spade (24-unit icon path), scaled and moved into the house body as a cut-out
const k = 1.62, tx = 50 - 12 * k, ty = 44.5;
const P = (x, y) => `${r(tx + x * k)} ${r(ty + y * k)}`;
const A = 4.4 * k;
const spade = `M${P(12, 1.5)}C${P(9.2, 5.4)} ${P(3.5, 8.6)} ${P(3.5, 13.2)}A${r(A)} ${r(A)} 0 0 0 ${P(11.1, 16.2)}L${P(9.8, 22)}H${r(tx + 14.2 * k)}L${P(12.9, 16.2)}A${r(A)} ${r(A)} 0 0 0 ${P(20.5, 13.2)}C${P(20.5, 8.6)} ${P(14.8, 5.4)} ${P(12, 1.5)}Z`;
// house: roof + walls, chimney on the left roof slope, ground line
const house = 'M6 44L50 6L94 44H86V84H14V44Z';
const chimney = 'M22 11H30V23.3L22 30.2Z';
const ground = 'M2 87H98V90H2Z';
const d = `${house}${chimney}${ground}${spade}`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 92"><path fill-rule="evenodd" d="${d}"/></svg>`;
writeFileSync(new URL('../assets/emblem.svg', import.meta.url), svg);
const uri = 'data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29');
console.log(uri);
