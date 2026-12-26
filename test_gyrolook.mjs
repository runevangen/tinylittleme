// R377: gyroen ser seg rundt i Én tommel: blikket følger telefonens vinkel og kommer helt tilbake; gangretningen er uendret
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LOOKG, createGyroLook, createBeam } from './gyrolook_logic.js';
import { createGyro } from './gyro_logic.js';
const D = Math.PI / 180, dt = 1 / 60;
const turn = (L, deg, s, o = {}) => { let sum = 0, v = 0; const n = Math.round(s * 60); for (let i = 0; i < n; i++) { const r = L.step(dt, { on: true, dy: deg * D / n, ...o }); sum += r.dy; v = Math.max(v, Math.abs(r.dy)); } return { sum, v }; };
for (const [out, back] of [[0.3, 0.3], [0.3, 2], [2, 0.3]]) { const L = createGyroLook(); turn(L, 30, out); turn(L, 0, 0.5); assert.ok(L.yaw / D > 60 && L.yaw / D < 72, `30° på telefonen: ser ca. 65° til siden (${(L.yaw / D).toFixed(0)})`); turn(L, -30, back); turn(L, 0, 0.5); assert.ok(Math.abs(L.yaw / D) < 2.5, `tilbake bak tiny, også når du vrir ulikt fort (${(L.yaw / D).toFixed(1)}°)`); }
{ const L = createGyroLook(); turn(L, 2, 0.2); assert.equal(L.yaw, 0, 'hånden svaier: blikket står'); turn(L, 90, 0.5); turn(L, 0, 0.5); assert.ok(L.yaw <= LOOKG.maxYaw + 1e-9); }
{ const L = createGyroLook(); turn(L, 40, 0.5); turn(L, 0, 4); assert.ok(L.yaw / D > 80, 'du kan holde blikket til siden'); turn(L, 0, 12); assert.ok(Math.abs(L.yaw / D) < 3, 'har du snudd deg i stolen, glir blikket tilbake'); }
{ const L = createGyroLook(); turn(L, 30, 0.3); let v = 0, last = L.yaw; for (let i = 0; i < 240; i++) { L.step(dt, { on: false }); v = Math.max(v, Math.abs(L.yaw - last)); last = L.yaw; } assert.equal(L.yaw, 0, 'gyroen hviler: blikket er tilbake'); assert.ok(v / D < 5, 'uten hopp'); }
{ const G = createGyro(); let a = 0; for (let i = 0; i <= 60; i++) { a = i < 30 ? i : 60 - i; G.push({ alpha: a + 100, beta: 60, gamma: 0 }, 0, i * 16.7); } const r = G.raw(); assert.ok(Math.abs(r.yaw / D) < 0.5, 'ren vridning fram og tilbake gir null'); assert.equal(G.raw().yaw, 0); }
// R381: lykta følger blikket
{ const go = (B, o, n = 90) => { let a, v = 0, l = null; for (let i = 0; i < n; i++) { a = B.step(dt, o); if (l !== null) v = Math.max(v, Math.abs(Math.atan2(Math.sin(a - l), Math.cos(a - l)))); l = a; } return { a, v }; }, near = (a, b, m) => assert.ok(Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.01, m);
  const B = createBeam(); near(go(B, { face: 0.4, view: 1.5 }).a, 0.4, 'uten gyro: dit kroppen vender'); const r = go(B, { face: 0.4, view: 1.8, look: 1.4 }); near(r.a, 1.8, 'gyro til siden: dit du ser'); assert.ok(r.v < 0.2, 'mykt'); near(go(B, { face: 0.4, view: 0.4, look: 0 }).a, 0.4, 'rettet opp: tilbake');
  near(go(B, { face: 3, view: 0, head: 0.6 }).a, 3.6, 'uten gyro, snudd hode: dit hodet peker'); near(go(createBeam(), { face: 3, view: -2.6, look: 0.7 }).a, -2.6, 'over ±180°'); }
{ const v = readFileSync('variant_view.js', 'utf8'); assert.match(v, /beamOpt\(dt, Math\.atan2\(fx, fz\)\)/); assert.match(readFileSync('main.js', 'utf8'), /view: cam\.yaw \+ Math\.PI, look: gyLook\.yaw \|\| calmLook/); }
const m = readFileSync('main.js', 'utf8'); assert.match(m, /hy = cam\.yaw - gyLook\.yaw/, 'gangretningen er uten gyroen'); assert.match(m, /mx: hr\[0\] \* gx \+ hf\[0\] \* gz/);
console.log('test_gyrolook OK');
