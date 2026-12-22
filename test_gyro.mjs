// R356: gyro som finsikte
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GYRO, gyroNorm, softDead, rotOf, turnOf, createGyro, createGyroAccess, addFavOnce } from './gyro_logic.js';
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) < e, `${m}: ${a} mot ${b}`), D = Math.PI / 180;
assert.equal(gyroNorm('normal'), 'normal'); assert.equal(gyroNorm('x'), 'av'); assert.equal(gyroNorm('toString'), 'av'); assert.equal(softDead(1), 0); assert.equal(softDead(20), 20); assert.equal(softDead(-20), -20);
// stående, skjermen mot deg (beta 70): alpha øker = mot venstre; beta øker = se opp
{ const t = turnOf(rotOf(10, 70, 0), rotOf(12, 70, 0), 0); near(t.yaw, 2 * D, 1e-4, 'mot venstre'); assert.ok(Math.abs(t.pitch) < 0.002); }
{ const t = turnOf(rotOf(10, 70, 0), rotOf(10, 72, 0), 0); near(t.pitch, 2 * D, 1e-4, 'opp'); assert.ok(Math.abs(t.yaw) < 1e-3); }
// rundt loddrett telefon (beta 90) er vinklene ubestemte, men vridningen er fortsatt glatt
{ const t = turnOf(rotOf(0, 89, 0), rotOf(0, 91, 0), 0); near(t.pitch, 2 * D, 1e-4, 'opp forbi 90'); }
// liggende begge veier: samme vridning av telefonen gir samme retning på skjermen (gamma −70 = toppen til venstre, skjermen mot deg)
{ const t = turnOf(rotOf(0, 0, -70), rotOf(0, 0, -72), 90); near(t.pitch, 2 * D, 1e-4, 'liggende opp'); const u = turnOf(rotOf(0, 0, 70), rotOf(0, 0, 72), 270); near(u.pitch, 2 * D, 1e-4, 'liggende andre vei opp'); near(turnOf(rotOf(0, 0, -70), rotOf(2, 0, -70), 90).yaw, 2 * D, 1e-4, 'liggende venstre'); }
const feed = (fn, sec, hz = 60) => { const g = createGyro(); let Y = 0, P = 0, m = 0, fast = 0; for (let i = 0; i <= sec * hz; i++) { const t = i / hz, o = fn(t); g.push({ alpha: o[0], beta: o[1], gamma: o[2] || 0 }, 0, 1000 + t * 1000); const q = g.take(1); Y += q.yaw; P += q.pitch; m = Math.max(m, Math.abs(q.yaw), Math.abs(q.pitch)); fast += q.fast; } return { Y: Y / D, P: P / D, m: m / D, fast }; };
{ const r = feed((t) => [Math.min(t, 1) * 20, 70], 1.5); near(r.Y, 20, 1, '20 grader vridning gir 20 grader (styrke 1)'); assert.ok(r.fast > 30, 'autokameraet venter mens du vrir'); }
{ const r = feed((t) => [359 + Math.min(t, 1) * 4 - (t > 0.25 ? 360 : 0), 70], 1.2); assert.ok(r.Y > 1.5 && r.Y < 4.2 && r.m < 0.2, 'ingen rykk når kompasset går fra 360 til 0'); }
{ const r = feed((t) => [0.02 * Math.sin(t * 50), 70 + 0.02 * Math.cos(t * 61)], 10); assert.ok(Math.abs(r.Y) < 0.05 && Math.abs(r.P) < 0.05 && r.m < 0.02 && r.fast === 0, 'skjelvende hånd: bildet står'); }
{ const a = feed((t) => [Math.min(t, 1) * 20, 70], 1.5, 30), b = feed((t) => [Math.min(t, 1) * 20, 70], 1.5, 60); near(a.Y, b.Y, 1, 'likt ved 30 og 60 målinger i sekundet'); }
{ const g = createGyro(); g.push({ alpha: 0, beta: 70, gamma: 0 }, 0, 0); g.push({ alpha: 90, beta: 70, gamma: 0 }, 0, 16); assert.equal(g.take(1).yaw, 0, 'hopp i målingen overses'); g.push({ alpha: 95, beta: 70, gamma: 0 }, 0, 2000); assert.equal(g.take(1).yaw, 0, 'pause overses'); g.push({ alpha: 97, beta: 70, gamma: 0 }, 90, 2016); assert.equal(g.take(1).yaw, 0, 'snudd skjerm overses'); g.push({ alpha: null, beta: 1, gamma: 1 }, 90, 2032); assert.equal(g.n, 4); }
// tillatelse: bare et trykk på knappen spør; et svar som aldri kommer sperrer ikke neste trykk (v2.439: iPhone spurte aldri)
{ const L = {}, tgt = { addEventListener: (k, f) => { L[k] = f; }, removeEventListener: (k) => { delete L[k]; } }, S = [], T = []; let n = 0, ans = () => Promise.reject(Object.assign(new Error('x'), { name: 'NotAllowedError' })), data = 0;
  const E = { requestPermission: () => { n++; return ans(); } }, A = createGyroAccess({ getEvent: () => E, onData: () => { data++; }, onState: (s) => S.push(s), target: tgt, later: (f) => T.push(f) }), tick = () => new Promise((r) => setTimeout(r, 0));
  A.ask(); await tick(); assert.equal(A.state, 'venter', 'uten trykk: venter på knappen'); A.ask(true); await tick(); assert.equal(A.state, 'avvist'); assert.equal(A.error, 'NotAllowedError');
  ans = () => new Promise(() => {}); A.ask(true); ans = () => Promise.resolve('granted'); A.ask(true); assert.equal(n, 4, 'hvert trykk spør, også når forrige svar aldri kom'); await tick(); assert.equal(A.state, 'starter');
  L.deviceorientation({ alpha: null }); assert.equal(A.state, 'starter'); L.deviceorientation({ alpha: 1 }); assert.equal(A.state, 'paa'); assert.equal(data, 1); T.forEach((f) => f()); assert.equal(A.state, 'paa'); A.ask(true); assert.equal(n, 4, 'på: spør ikke igjen');
  A.stop(); assert.equal(A.state, 'av'); assert.ok(!L.deviceorientation, 'lytter ikke når den er av'); ans = () => Promise.resolve('denied'); A.ask(true); await tick(); assert.equal(A.state, 'nektet');
  A.stop(); ans = () => Promise.resolve('granted'); A.ask(true); await tick(); T.at(-1)(); assert.equal(A.state, 'stille', 'ingen målinger: sier fra'); A.stop(); A.ask(true); A.stop(); await tick(); assert.equal(A.state, 'av', 'slått av mens spørsmålet står: forblir av');
  const B = createGyroAccess({ getEvent: () => undefined, onData() {}, target: tgt }); B.ask(true); assert.equal(B.state, 'mangler'); }
assert.deepEqual(addFavOnce(['camsens'], 'gyro', false), ['gyro', 'camsens']); assert.equal(addFavOnce(['camsens'], 'gyro', true), null, 'bare én gang: fjernet stjerne kommer ikke tilbake'); assert.equal(addFavOnce(['gyro'], 'gyro', false), null); assert.deepEqual(addFavOnce(null, 'gyro', false), ['gyro']);
{ const mj = fs.readFileSync('main.js', 'utf8'); assert.ok(/sl\('gyro', 'styring'/.test(mj) && /gyroTick\(dt?\)|gyroTick\(\)/.test(mj)); const f = mj.match(/const gyroOk = [^\n]+/)[0]; for (const w of ['bld.active', 'menuOpen', 'ov.active', 'introSweep', 'camAnim', 'bossFighting()', "mode === 'play'"]) assert.ok(f.includes(w), `gyro hviler ved ${w}`); }
console.log('OK test_gyro');
