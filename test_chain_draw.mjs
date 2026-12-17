// R293 (fra tester: Rune): staven tegnes helt ut til endene i prøven, så to staver i samme knute ikke ser ut til å ha et hull mellom seg.
import assert from 'node:assert/strict';
import { layout, partPoints } from './build_logic.js';
import { chainEnds } from './build_chain_draw.js';
const p = { type: 'rod_steel_375', u: 0, v: 0, rot: 0 }, pts = partPoints(p).map((q) => ({ u: q.u, v: q.v }));
assert.ok(pts.length >= 4 && pts[0].u > -3.75 / 2 + 1e-6, 'kulene sitter innenfor endene');
const e = chainEnds(pts, pts); assert.ok(Math.abs(e[0].u + 3.75 / 2) < 1e-9 && Math.abs(e[e.length - 1].u - 3.75 / 2) < 1e-9, 'tegnes ut til endene');
const half = chainEnds(pts.slice(0, 3), pts); assert.ok(Math.abs(half[0].u + 3.75 / 2) < 1e-9 && half[2].u === pts[2].u, 'ved et brudd tegnes biten som før');
assert.deepEqual(chainEnds([pts[0]], pts), [pts[0]]); assert.deepEqual(chainEnds([], pts), []);
assert.ok(layout('rod_steel_375').length === pts.length);
console.log('staven tegnes helt ut (R293) grønn');
