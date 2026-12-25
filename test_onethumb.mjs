// R376: Én tommel (stikka svinger tiny og kameraet sammen) og PRØVEBENK (oppsett A og B)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ONE, oneNorm, createOneThumb } from './onethumb_logic.js';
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

// prøvebenken
const live = { steermode: 'std', camdist: 5.5 }; let { st } = benchLoad(null, live); assert.equal(st.cur, 'A'); assert.equal(st.B.steermode, 'one');
let o = benchSwap(st, 'B', { ...live, camdist: 6 }); assert.deepEqual(o.set, [['steermode', 'one'], ['camdist', 5.5]]); assert.equal(o.st.A.camdist, 6, 'det du endret i A huskes'); assert.equal(o.st.cur, 'B');
o = benchSwap(o.st, 'A', { steermode: 'one', camdist: 5.5 }); assert.deepEqual(o.set, [['steermode', 'std'], ['camdist', 6]]); assert.match(benchLine(o.st), /oppsett A; A\/B: steermode std\/one, camdist 6\/5\.5/);
assert.deepEqual(benchLoad({ A: 1 }, live).st, st, 'ødelagt lagring: ny start');
// R377: B får gyro fra start, også når prøvebenken er brukt før; A er urørt, og velger du den bort i B, blir den borte
{ const L = { steermode: 'std', gyro: 'av', onelook: true }, a = benchLoad(null, L); assert.equal(a.st.A.gyro, 'av'); assert.equal(a.st.B.gyro, 'normal'); assert.equal(a.gyro, null);
  const o = benchLoad({ cur: 'B', A: L, B: { ...L, steermode: 'one', oneturn: 1.3 } }, { ...L, steermode: 'one' }); assert.equal(o.gyro, 'normal'); assert.equal(o.st.B.oneturn, 1.3, 'det du har justert, beholdes'); assert.equal(o.st.A.gyro, 'av');
  const off = { ...o.st, B: { ...o.st.B, gyro: 'av' } }; assert.equal(benchLoad(off, { ...L, steermode: 'one' }).st.B.gyro, 'av'); assert.equal(benchLoad(off, { ...L, steermode: 'one' }).gyro, null); }
const rg = { type: 'range', min: 0, max: 1, step: 0.1, pct: true }; assert.equal(benchStep(rg, 0.95, 1), 1); assert.equal(benchStep(rg, 0, -1), 0); assert.equal(benchStep({ type: 'bool' }, true, 1), false); assert.equal(benchText(rg, 0.5), '50 %'); assert.equal(benchText({ type: 'range' }, 5.5), '5,5');
const sl = { type: 'select', options: ONE.steps }; assert.equal(benchStep(sl, 'one', 1), 'std'); assert.equal(benchText(sl, 'one'), 'Én tommel');
const m = readFileSync('main.js', 'utf8'); for (const [id] of BENCH.rows) assert.ok(m.includes(`('${id}', '`), `${id} finnes i SETTINGS`);
assert.match(m, /const \[gx, gz\] = steerStick\(ix, iz\)/); assert.ok(m.includes('id=\\"mBench\\"') || m.includes('id="mBench"'), 'knappen i SPILLUTVIKLING');
console.log('test_onethumb OK');
