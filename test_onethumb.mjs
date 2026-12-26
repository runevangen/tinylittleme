// R376: Én tommel (stikka svinger tiny og kameraet sammen) og PRØVEBENK (oppsett A og B)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ONE, oneNorm, createOneThumb, roomAround, roomSmall } from './onethumb_logic.js';
import { BENCH, benchStep, benchText, benchLoad, benchSwap, benchLine } from './bench_logic.js';
const R = Math.PI / 180, dt = 1 / 60, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// går med stikka i `deg` (0 fram, + høyre) i `s` sekunder; gir kameraets og tinys samlede dreining (høyre +) og posisjon
function run(G, w, deg, s, o = {}) {
  const m = o.m ?? 1; let jerk = 0, last = G.rate, sep = 0;
  for (let i = 0; i < s * 60; i++) {
    const ix = Math.sin(deg * R) * m, iz = Math.cos(deg * R) * m, d = G.step(dt, { enabled: true, state: 'ground', ix, iz, ...o }); w.yaw += d;
    const [x, z] = G.stick(ix, iz), sp = Math.hypot(x, z) * 4.2, h = Math.atan2(x, z), dir = -w.yaw + h; w.x += Math.sin(dir) * sp * dt; w.z += Math.cos(dir) * sp * dt; w.h = dir;
    jerk = Math.max(jerk, Math.abs(G.rate - last) / dt); last = G.rate; sep = Math.max(sep, Math.abs(h));
  }
  return { jerk, sep };
}
const W = () => ({ yaw: 0, x: 0, z: 0, h: 0 });
for (const d of [0, 6, -8]) { const w = W(); run(createOneThumb(), w, d, 2); assert.equal(w.yaw, 0, `${d}°: rett fram, ingen sving`); assert.ok(w.z > 8 && Math.abs(w.x) < 0.6); }
for (const s of [1, -1]) {
  const w = W(), G = createOneThumb(), r = run(G, w, 90 * s, 1); assert.ok(-w.yaw * s > 1.9 && -w.yaw * s < 2.4, 'full sving: ca. 130° i sekundet, til riktig side');
  assert.ok(r.jerk <= ONE.acc + 1e-6, 'myk start'); assert.ok(r.sep <= ONE.veerMax + 1e-9, 'tiny er aldri mer enn ca. 35° fra kameraets retning');
  const a = W(), b = W(); run(createOneThumb(), a, 30 * s, 1); run(createOneThumb(), b, 60 * s, 1); assert.ok(Math.abs(a.yaw) < Math.abs(b.yaw) && Math.abs(b.yaw) < Math.abs(w.yaw), 'mer til siden gir skarpere sving');
  const y = w.yaw; run(G, w, 0, 0, {}); for (let i = 0; i < 30; i++) w.yaw += G.step(dt, { enabled: true, state: 'ground', ix: 0, iz: 0 }); assert.ok(Math.abs(w.yaw - y) < 0.15 && G.rate === 0, 'slipp: svingen stopper mykt og raskt');
}
{ const w = W(); let zmin = 9, zmax = -9, xmax = 0; const G = createOneThumb(); for (let i = 0; i < 30; i++) { run(G, w, 90, 0.1); if (i > 5) { zmin = Math.min(zmin, w.z); zmax = Math.max(zmax, w.z); } xmax = Math.max(xmax, w.x); } assert.ok(zmax - zmin < 3.6, `svingen er trang nok (${(zmax - zmin).toFixed(2)})`); }
for (const d of [180, 170, -165]) {   // rett ned: snu helt om, én gang, og gå rett fram etterpå så lenge stikka holdes
  const w = W(), G = createOneThumb(); run(G, w, d, 1.3); const y = w.yaw; assert.ok(Math.abs(Math.abs(y) - Math.abs(d) * R) < 0.12, `${d}°: kameraet er bak tiny etter vendingen (${(y / R).toFixed(0)}°)`);
  run(G, w, d, 1.5); assert.ok(Math.abs(w.yaw - y) < 0.02, 'snur ikke en gang til'); assert.ok(w.z < -5, 'tiny gikk tilbake mot der han kom fra'); run(G, w, 0, 0.5); assert.ok(Math.abs(w.yaw - y) < 0.05, 'stikka fram igjen: rett fram');
}
{ const G = createOneThumb(); assert.equal(G.step(dt, { enabled: true, state: 'climb', ix: 1, iz: 0 }), 0); assert.deepEqual(G.stick(1, 0), [1, 0], 'klatring: stikka som før'); assert.equal(G.step(dt, { enabled: false, state: 'ground', ix: 1, iz: 0 }), 0);
  const a = W(), b = W(); run(createOneThumb(), a, 90, 0.6, { state: 'air' }); run(createOneThumb(), b, 90, 0.6); assert.ok(Math.abs(a.yaw) < 0.5 * Math.abs(b.yaw), 'i lufta svinger det mindre'); }
assert.equal(oneNorm('x'), 'std'); assert.equal(ONE.def, 'std', 'dagens styring er standard til Rune har valgt');

// R378: finstyring på små flater
{ const L = [{ min: [-10, -1, -10], max: [10, 0, 10] }, { min: [-1, 0, -1], max: [1, 3, 1] }, { min: [5, 0, -10], max: [6, 4, 10], type: 'wall' }], sm = (x, y, z, w = false) => roomSmall(roomAround(L, x, y, z), w);
  assert.ok(!sm(-5, 0, 0), 'stort gulv'); assert.ok(!sm(4.6, 0, 0), 'inntil en vegg er ikke en kant'); assert.ok(sm(0, 3, 0), 'på en liten kloss'); assert.ok(sm(-9.5, 0, 0), 'nær kanten av et stort bord'); assert.ok(!sm(-8.8, 0, 0) && sm(-8.8, 0, 0, true), 'blinker ikke på grensen'); }
for (const d of [0, 60, 90, -135, 180]) { const w = W(), G = createOneThumb(); run(G, w, d, 0.8, { fine: true }); assert.equal(w.yaw, 0, `${d}°: kameraet står`); assert.ok(Math.abs(wrap(w.h - d * R)) < 0.01, `${d}°: tiny går rett dit stikka peker`); }
{ const sp = (d) => { const G = createOneThumb(); run(G, W(), d, 0.5, { fine: true }); return Math.hypot(...G.stick(0, 0)); }; assert.ok(sp(0) > 0.99, 'fullt tilløp rett fram'); assert.ok(sp(90) < 0.65 && sp(180) < 0.65, 'rolig når du justerer'); const G = createOneThumb(); G.step(dt, { enabled: true, state: 'air', ix: 1, iz: 0, fine: true }); assert.ok(Math.hypot(...G.stick(0, 0)) > 0.99, 'full fart i lufta: sidehopp blir ikke kortere'); }
{ // slipp: kameraet glir rolig bak; rygget du unna kanten, står det; ser du deg rundt, venter det
  const rel = (deg, o = {}) => { const w = W(), G = createOneThumb(); run(G, w, deg, 0.4, { fine: true }); let f = deg * R, v = 0; for (let i = 0; i < 150; i++) { const d = G.step(dt, { enabled: true, state: 'ground', ix: 0, iz: 0, fine: true, face: f, ...o }); f += d; w.yaw += d; v = Math.max(v, Math.abs(d) / dt); if (i === 20) assert.equal(w.yaw, 0, 'venter litt først'); } return { f: f / R, yaw: w.yaw, v }; };
  for (const d of [90, -60]) { const r = rel(d); assert.ok(Math.abs(r.f) < 3, `kameraet bak tiny (${r.f.toFixed(1)}°)`); assert.ok(r.v <= ONE.glideRate + 1e-6); } assert.equal(rel(180).yaw, 0); assert.equal(rel(90, { free: false }).yaw, 0); }
{ const w = W(), G = createOneThumb(); run(G, w, 90, 0.5, { fine: true }); const h0 = w.h; run(G, w, 90, 0.7); assert.ok(Math.abs(wrap(w.h - h0)) < 0.05, 'ut på stort gulv: samme kurs'); assert.ok(-w.yaw > 1.4, 'og kameraet svinger bak'); }

// prøvebenken
const live = { steermode: 'std', camdist: 5.5 }; let { st } = benchLoad(null, live); assert.equal(st.cur, 'A'); assert.equal(st.B.steermode, 'calm'); assert.equal(st.B.camdist, 9);
let o = benchSwap(st, 'B', { ...live, camdist: 6 }); assert.deepEqual(o.set, [['steermode', 'calm'], ['camdist', 9]]); assert.equal(o.st.A.camdist, 6, 'det du endret i A huskes'); assert.equal(o.st.cur, 'B');
o = benchSwap(o.st, 'A', { steermode: 'calm', camdist: 9 }); assert.deepEqual(o.set, [['steermode', 'std'], ['camdist', 6]]); assert.match(benchLine(o.st), /oppsett A; A\/B: steermode std\/calm, camdist 6\/9/);
assert.deepEqual(benchLoad({ A: 1 }, live).st, st, 'ødelagt lagring: ny start');
// R382: B blir «Rolig kamera» én gang, også når prøvebenken er brukt før; A er urørt, og det du velger i B etterpå, blir stående
{ const L = { steermode: 'std', gyro: 'normal', camdist: 8, pitchbase: 0.11 }, old = { v: 2, cur: 'B', A: L, B: { ...L, steermode: 'one', oneturn: 1.3 } }, o = benchLoad(old, { ...L, steermode: 'one' });
  assert.deepEqual(o.set, [['steermode', 'calm'], ['camdist', 9], ['pitchbase', 0.6]]); assert.deepEqual(o.st.A, L); assert.equal(o.st.B.oneturn, 1.3); assert.equal(o.st.B.gyro, 'normal'); assert.deepEqual(benchLoad({ ...old, cur: 'A' }, L).set, [], 'står du i A, endres ingenting nå');
  const own = { ...o.st, B: { ...o.st.B, steermode: 'one' } }; assert.equal(benchLoad(own, { ...L, steermode: 'one' }).st.B.steermode, 'one'); assert.deepEqual(benchLoad(own, { ...L, steermode: 'one' }).set, []); }
const rg = { type: 'range', min: 0, max: 1, step: 0.1, pct: true }; assert.equal(benchStep(rg, 0.95, 1), 1); assert.equal(benchStep(rg, 0, -1), 0); assert.equal(benchStep({ type: 'bool' }, true, 1), false); assert.equal(benchText(rg, 0.5), '50 %'); assert.equal(benchText({ type: 'range' }, 5.5), '5,5');
const sl = { type: 'select', options: ONE.steps }; assert.equal(benchStep(sl, 'one', 1), 'calm'); assert.equal(benchStep(sl, 'calm', 1), 'std'); assert.equal(benchText(sl, 'one'), 'Én tommel');
const m = readFileSync('main.js', 'utf8'); for (const [id] of BENCH.rows) assert.ok(m.includes(`('${id}', '`), `${id} finnes i SETTINGS`);
assert.match(m, /const \[gx, gz\] = steerStick\(ix, iz\)/); assert.ok(m.includes('id=\\"mBench\\"') || m.includes('id="mBench"'), 'knappen i SPILLUTVIKLING');
{ const v = readFileSync('bench_view.js', 'utf8'); assert.match(v, /body\.benchup #btnBuild\{top:var\(--benchb\)\}/, 'BYGG-knappen under prøvebenken, ikke bak'); assert.match(v, /textContent = css \+ css2/); }
console.log('test_onethumb OK');
