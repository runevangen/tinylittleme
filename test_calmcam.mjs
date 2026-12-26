// node test_calmcam.mjs (R382): «Rolig kamera»: dreier aldri av seg selv, ett sveip = én kvart omgang, stikka går dit den peker, myk og lik bane ved 30 og 60 fps.
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { CALM, createCalmCam, axisStick, quarter, cutPlane, obliqueNear } from './calmcam_logic.js';
const Q = CALM.Q, near = (a, b, e, m) => assert.ok(Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < e, `${m}: ${a} mot ${b}`), base = { settled: true, dist: 9, pitch: 0.6 };
const mk = (yaw = 0.35) => { const C = createCalmCam(); C.start({ yaw, pitch: 0.6, dist: 9, at: [0, 0, 0] }, true); return C; };
const go = (C, n, o = {}, dt = 1 / 60) => { let r; for (let i = 0; i < n; i++) r = C.step(dt, { x: 0, y: 0, z: 0, ...base, ...o }); return r; };
{ // går i ring, hopper og klatrer: retningen er helt stille
  const C = mk(); let vmax = 0, l = null; for (let i = 0; i < 1200; i++) { const t = i / 60, r = C.step(1 / 60, { ...base, x: 6 * Math.sin(t), z: 6 * Math.cos(t) - 6, y: Math.max(0, 1.2 * Math.sin(t * 5)), settled: Math.sin(t * 5) <= 0 }); assert.equal(r.yaw, 0); assert.ok(Math.abs(r.pitch - 0.6) < 1e-9 && Math.abs(r.dist - 9) < 1e-9); if (l) vmax = Math.max(vmax, Math.hypot(r.x - l.x, r.z - l.z) * 60); l = r; }
  assert.ok(vmax < 6.6, `kameraet er aldri raskere enn tiny (${vmax})`); }
{ const C = mk(); assert.equal(go(C, 60, { x: 0.4 }).x, 0, 'små justeringer: helt stille bilde'); const r = go(C, 120, { x: 3 }); assert.ok(Math.abs(r.x - (3 - CALM.dead)) < 0.02); }
{ const C = mk(); let m = 0; for (let i = 0; i < 60; i++) m = Math.max(m, C.step(1 / 60, { ...base, x: 0, z: 0, y: 1.4 * Math.sin(Math.PI * i / 60), settled: false }).y); assert.equal(m, 0, 'et vanlig hopp gynger ikke bildet'); assert.ok(go(C, 120, { y: -8, settled: false }).y < -6, 'et langt fall følges'); }
{ // sveip
  const C = mk(); C.begin(); let n = 0; for (let i = 0; i < 40; i++) n += Math.abs(C.drag(10, 0)); assert.equal(n, 1, 'ett sveip, uansett lengde = én kvart omgang'); C.end(); let o = 0; for (let i = 0; i < 90; i++) o = Math.min(o, C.step(1 / 60, { x: 0, y: 0, z: 0, ...base }).yaw); near(go(C, 30).yaw, -Q, 0.01, 'en kvart omgang'); assert.ok(o >= -Q - 1e-6, 'svinger ikke forbi');
  for (let k = 0; k < 2; k++) { C.begin(); C.drag(80, 0); C.end(); } near(go(C, 120).yaw, -3 * Q, 0.01, 'to raske sveip = to kvarte'); C.begin(); C.drag(-80, 0); C.end(); near(go(C, 120).yaw, -2 * Q, 0.01, 'og tilbake');
  const D = mk(); D.begin(); D.drag(30, 0); const lean = go(D, 40).yaw; assert.ok(lean < -0.05 && lean > -0.17, 'rommet følger fingeren litt'); D.end(); near(go(D, 90).yaw, 0, 0.001, 'og legger seg tilbake');
  D.begin(); D.drag(0, 100); assert.equal(D.drag(200, 0), 0, 'opp/ned dreier ikke rommet'); assert.ok(go(D, 200).pitch > 0.8); }
{ // 30 og 60 fps
  const a = mk(), b = mk(); for (const C of [a, b]) { C.begin(); C.drag(90, 0); C.end(); } const x = go(a, 30, { x: 4 }), y = go(b, 15, { x: 4 }, 1 / 30); near(x.yaw, y.yaw, 1e-6, 'sving'); assert.ok(Math.abs(x.x - y.x) < 1e-6); }
{ // stikka
  const deg = (v) => Math.atan2(v[0], v[1]) * 180 / Math.PI, st = (d) => axisStick(Math.sin(d * Math.PI / 180), Math.cos(d * Math.PI / 180)); for (const d of [0, 8, -9, 90, 97, 180, -84]) near(deg(st(d)) * Math.PI / 180, Math.round(d / 90) * Q, 1e-9, `${d}° er helt rett`); near(deg(st(45)) * Math.PI / 180, Q / 2, 1e-9, '45° er 45°'); assert.ok(Math.abs(Math.hypot(...axisStick(0.3, 0.4)) - 0.5) < 1e-9);
  let l = st(0); for (let d = 0.5; d < 360; d += 0.5) { const n = st(d); assert.ok(Math.hypot(n[0] - l[0], n[1] - l[1]) < 0.02, 'jevnt'); l = n; }
  // verdensretning = høyre·x + fram·z
  const W = ([x, z], y) => Math.atan2(Math.cos(y) * x - Math.sin(y) * z, -Math.sin(y) * x - Math.cos(y) * z), C = mk(); near(W(C.stick(0, 1, 0), 0), Math.PI, 1e-9, 'opp = innover'); const w0 = W(C.stick(1, 0, 0), 0); C.begin(); C.drag(90, 0); C.end();
  for (let i = 0; i < 120; i++) { const y = go(C, 1).yaw; near(W(C.stick(1, 0, y), y), w0, 1e-6, 'tiny holder kursen mens rommet dreier'); } const y = go(C, 1).yaw; C.stick(0, 0, y); near(W(C.stick(1, 0, y), y), w0 - Q, 0.01, 'ny kurs når stikka tas på nytt');
  assert.deepEqual(mk().stick(0, 1, 0, [0, 1]).map((v) => Math.round(v)), [0, -1], 'flaten vender mot deg: opp på stikka er opp'); assert.deepEqual(mk().stick(0, 1, 0, [0, -1]).map((v) => Math.round(v)), [0, 1]); }
{ const C = mk(); const r = go(C, 1, { x: 40 }); assert.equal(r.x, 40, 'respawn: rett dit'); assert.equal(quarter(0.35), 0); }
{ // snittet
  const Rm = { x0: -26, x1: 26, z0: -25, z1: 25 }; assert.equal(cutPlane(Rm, [0, 5, 10], [0, 0, 3]), null, 'inne i rommet: ingenting skjæres'); let c = cutPlane(Rm, [0, 5, 27], [0, 0, 19]); assert.deepEqual([c.a, c.s, c.at], [2, -1, 24]); c = cutPlane(Rm, [0, 5, 32], [0, 0, 24.6]); assert.ok(c.at > 24.6 && c.at <= 25.3, 'aldri inn på tiny'); assert.equal(cutPlane(Rm, [-30, 5, 0], [-20, 0, 0]).a, 0);
  const n = 0.05, f = 400, m = [1.8, 0, 0, 0, 0, 1.2, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0], C = [0, -0.56, -0.83, -3], M = obliqueNear([...m], C), clip = (v) => { const r = [0, 1, 2, 3].map((i) => M[i] * v[0] + M[4 + i] * v[1] + M[8 + i] * v[2] + M[12 + i]); return r[2] / r[3]; }, side = (v) => C[0] * v[0] + C[1] * v[1] + C[2] * v[2] + C[3];
  for (const v of [[0, 0, -1], [1, 1, -4], [0, -2, -3], [2, 1, -9], [0, 0, -60]]) assert.equal(clip(v) >= -1, side(v) >= 0, `bare det foran planet er borte (${v})`); assert.deepEqual([0, 1, 3, 4, 5, 7].map((i) => M[i]), [0, 1, 3, 4, 5, 7].map((i) => m[i]), 'plassen i bildet er uendret'); }
{ const m = readFileSync('main.js', 'utf8'); assert.match(m, /else if \(calmFrame\(dt\)\)/); assert.match(m, /if \(calmWant\(\)\) \{ gyro\.clear\(\)/); assert.match(m, /autoCam && steerMode === 'std'/); }
console.log('test_calmcam OK');
