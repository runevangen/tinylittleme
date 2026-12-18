// R300: filmkamera i PRØV (Brobygging 2.0 del 2)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const C = await import('./build_cine_logic.js');
assert.equal(C.cineOn({}), false, 'av som standard'); assert.equal(C.cineOn({ on: true }), false, 'bare i Byggeskolen'); assert.equal(C.cineOn({ on: true, lab: true }), true);
for (const prev of [null, ...C.SHOTS]) for (let k = 0; k < 20; k++) { const s = C.pickShot(prev, k / 20); assert.ok(C.SHOTS.includes(s) && s !== prev, `aldri samme bilde to ganger (${prev} → ${s})`); }
const base = { scale: 30, cu: 0, cv: 5, oy: 0 }, fig = { u: -3, v: 1 };
assert.deepEqual(C.shotView('wide', base, fig), base);
const cl = C.shotView('close', base, fig); assert.ok(cl.scale > base.scale && cl.cu === -3, 'tett på følger tiny');
assert.ok(C.shotView('track', base, fig, 1).cu > fig.u && C.shotView('track', base, fig, -1).cu < fig.u, 'følger foran tiny i gangretningen');
assert.ok(C.shotView('low', base, fig).cv < fig.v, 'nedenfra: tiny høyt i bildet');
assert.deepEqual(C.shotView('close', base, { u: NaN, v: 1 }), base, 'ingen figur: hele broen');
// en hel gange: flere bilder, aldri like på rad, første ulikt forrige prøve, ferdig = hele broen
let prevFirst = null;
for (let seed = 1; seed < 12; seed++) {
  const cam = C.createCineCam({ base, seed, prevFirst }); assert.notEqual(cam.first, prevFirst, 'første bilde ulikt forrige prøve'); prevFirst = cam.first;
  let v; for (let i = 0; i < 600; i++) v = cam.step(1 / 60, { fig: { u: -8 + i * 0.02, v: 1 } });
  const L = cam.list; assert.ok(L.length >= 3, `flere bilder på 10 s (${L.join(',')})`); for (let i = 1; i < L.length; i++) assert.notEqual(L[i], L[i - 1]);
  assert.ok(Number.isFinite(v.scale) && Number.isFinite(v.cu) && Number.isFinite(v.cv));
  for (let i = 0; i < 200; i++) v = cam.step(1 / 60, { fig: { u: 4, v: 5 }, done: true });
  assert.equal(cam.shot, 'wide'); assert.ok(Math.abs(v.scale - base.scale) < 0.5 && Math.abs(v.cv - base.cv) < 0.2, 'ferdig: tilbake til hele broen');
}
{ const cam = C.createCineCam({ base, seed: 3, prevFirst: 'close' }); cam.step(1 / 60, { fig, broke: true }); assert.equal(cam.shot, 'close', 'noe røk: tett på'); }
{ const cam = C.createCineCam({ base, seed: 3, prevFirst: 'close' }); cam.step(1 / 60, { fig, fell: true }); assert.equal(cam.shot, 'close', 'faller: tett på'); }
const main = fs.readFileSync('main.js', 'utf8'), b = fs.readFileSync('build.js', 'utf8');
assert.ok(/tlm\.buildcine', false\) === true/.test(main) && /fl\('buildcine', 'bygging'/.test(main), 'valget: Bygging, av som standard');
assert.ok(/cineOn\(\{ on: getCine\(\), lab: !!lab \}\)/.test(b), 'build.js: bare i Byggeskolen');
assert.ok(/camStart\(\);[^\n]*\n[^\n]*root\.classList\.add\('sim'\)/.test(b), 'kameraet startes før startSim returnerer');
console.log('filmkamera (R300) grønn');
