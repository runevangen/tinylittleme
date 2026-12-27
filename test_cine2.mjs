// R300: filmkamera i PRØV (Brobygging 2.0 del 2)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const C = await import('./build_cine_logic.js');
assert.equal(C.cineOn({}), false, 'ingen sted: av'); assert.equal(C.cineOn({ on: true }), false, 'utenfor byggeskjermen: av'); assert.equal(C.cineOn({ on: true, site: { id: 'lab1', lab: { key: 'bro' } } }), true); assert.equal(C.cineOn({ on: true, site: { id: 'bro2' } }), true, 'R317: alle brobrett'); assert.equal(C.cineOn({ on: false, site: { id: 'bro2' } }), false, 'valget av: av');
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
assert.ok(/tlm\.buildcine', MOT\.cine\) !== false/.test(main) && /fl\('buildcine', 'bygging'/.test(main), 'valget: Bygging, på som standard (R318)');
assert.ok(/cineOn\(\{ on: getCine\(\), site: active \}\)/.test(b), 'build.js: alle brobrett (R317)');
assert.ok(/camStart\(\);[^\n]*\n[^\n]*root\.classList\.add\('sim'\)/.test(b), 'kameraet startes før startSim returnerer');
// R301: i mål: tett på til ferdig, så hele broen
{ const cam = C.createCineCam({ base, seed: 2, prevFirst: 'close' }); cam.step(1 / 60, { fig }); cam.step(1 / 60, { fig, won: true }); assert.equal(cam.shot, 'close');
  for (let i = 0; i < 300; i++) cam.step(1 / 60, { fig, won: true }); assert.equal(cam.shot, 'close', 'holder tett på jubelen'); cam.step(1 / 60, { fig, won: true, done: true }); assert.equal(cam.shot, 'wide'); }
// R301: ansikter
assert.deepEqual(C.faceOf({}), { face: 'calm', k: 0 }, 'liten sekk, rolig bro: rolig');
assert.equal(C.faceOf({ size: 2 }).face, 'tense', 'stor sekk: spent');
assert.ok(C.faceOf({ size: 1.2, stress: 0.9 }).k > C.faceOf({ size: 1.2, stress: 0.2 }).k, 'mer knirk: mer spent');
assert.ok(C.faceOf({ size: 9, stress: 2 }).k <= 1);
assert.equal(C.faceOf({ ev: 'fall', size: 3 }).face, 'shock', 'faller: sjokkert');
assert.equal(C.faceOf({ won: true, ev: 'brudd' }).face, 'cheer', 'i mål: jubel');
{ const cam = C.createCineCam({ base, seed: 5 }); assert.equal(cam.face({ size: 1 }).face, 'calm'); cam.step(1 / 60, { fig, broke: true }); assert.equal(cam.face({ size: 1 }).face, 'shock', 'noe røk: sjokkert'); assert.equal(cam.face({ won: true }).face, 'cheer'); }
{ const V = fs.readFileSync('build_loads_view.js', 'utf8'); assert.ok(/export function drawFace/.test(V) && /if \(o\.face\) drawFace/.test(V), 'figuren tegner ansiktet'); }
assert.equal((b.match(/\.\.\.camFace\(sz, pose\.parts\)/g) || []).length, 2, 'begge figurtegningene får ansiktet');
console.log('filmkamera (R300) grønn');

// R318: sakte film og tett på når tiny passerer midten av broen (én gang per prøve)
{ const cam = C.createCineCam({ base, seed: 5, prevFirst: 'close', mid: 0 }); assert.equal(cam.tempo, 1);
  for (let i = 0; i < 30; i++) cam.step(1 / 60, { fig: { u: -2 + i * 0.01, v: 1 } }); assert.equal(cam.tempo, 1, 'før midten: vanlig fart');
  cam.step(1 / 60, { fig: { u: 0.01, v: 1 } }); assert.equal(cam.shot, 'close', 'midt på: tett på'); assert.equal(cam.tempo, C.CINE2.slowK, 'midt på: sakte film');
  for (let i = 0; i < 200; i++) cam.step(1 / 60, { fig: { u: 0.5 + i * 0.01, v: 1 } }); assert.equal(cam.tempo, 1, 'etter slowT: vanlig fart igjen'); assert.equal(cam.slows, 1, 'bare én gang'); }
{ const cam = C.createCineCam({ base, dir: -1, seed: 5, mid: 0 }); cam.step(1 / 60, { fig: { u: 1, v: 1 } }); assert.equal(cam.tempo, 1); cam.step(1 / 60, { fig: { u: -0.1, v: 1 } }); assert.equal(cam.tempo, C.CINE2.slowK, 'motsatt gangretning'); }
{ const cam = C.createCineCam({ base, seed: 5 }); for (let i = 0; i < 100; i++) cam.step(1 / 60, { fig: { u: -1 + i * 0.05, v: 1 } }); assert.equal(cam.slows, 0, 'uten mid: ingen sakte film'); }
assert.ok(/cam\.tempo/.test(b) && /mid: Number\.isFinite\(S\.start\?\.u\)/.test(b), 'build.js: tempoet og midten brukes');
