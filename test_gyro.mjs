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
const feed = (fn, sec, hz = 60, opt = {}) => { const g = createGyro(opt); let Y = 0, P = 0, m = 0, fast = 0; for (let i = 0; i <= sec * hz; i++) { const t = i / hz, o = fn(t); g.push({ alpha: o[0], beta: o[1], gamma: o[2] || 0 }, 0, 1000 + t * 1000); const q = g.take(1); Y += q.yaw; P += q.pitch; m = Math.max(m, Math.abs(q.yaw), Math.abs(q.pitch)); fast += q.fast; } return { Y: Y / D, P: P / D, m: m / D, fast }; };
{ const r = feed((t) => [Math.min(t, 1) * 20, 70], 1.5); near(r.Y, 20, 1, '20 grader vridning gir 20 grader (styrke 1)'); assert.ok(r.fast > 30, 'autokameraet venter mens du vrir'); }
{ const r = feed((t) => [359 + Math.min(t, 1) * 4 - (t > 0.25 ? 360 : 0), 70], 1.2); assert.ok(r.Y > 1.5 && r.Y < 4.2 && r.m < 0.2, 'ingen rykk når kompasset går fra 360 til 0'); }
{ const r = feed((t) => [0.02 * Math.sin(t * 50), 70 + 0.02 * Math.cos(t * 61)], 10); assert.ok(Math.abs(r.Y) < 0.05 && Math.abs(r.P) < 0.05 && r.m < 0.02 && r.fast === 0, 'skjelvende hånd: bildet står'); }
{ const a = feed((t) => [Math.min(t, 1) * 20, 70], 1.5, 30), b = feed((t) => [Math.min(t, 1) * 20, 70], 1.5, 60); near(a.Y, b.Y, 1, 'likt ved 30 og 60 målinger i sekundet'); }
{ const g = createGyro(); g.push({ alpha: 0, beta: 70, gamma: 0 }, 0, 0); g.push({ alpha: 90, beta: 70, gamma: 0 }, 0, 16); assert.equal(g.take(1).yaw, 0, 'hopp i målingen overses'); g.push({ alpha: 95, beta: 70, gamma: 0 }, 0, 2000); assert.equal(g.take(1).yaw, 0, 'pause overses'); g.push({ alpha: 97, beta: 70, gamma: 0 }, 90, 2016); assert.equal(g.take(1).yaw, 0, 'snudd skjerm overses'); g.push({ alpha: null, beta: 1, gamma: 1 }, 90, 2032); assert.equal(g.n, 4); }
// R360: svingen blir stående når telefonen rettes opp; små vridninger virker begge veier
{ const path = (...k) => (t) => { for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [a, x] = k[i - 1], [b, y] = k[i]; return [x + (y - x) * (t - a) / (b - a), 70]; } return [k.at(-1)[1], 70]; };
  for (const s of [1, -1]) { near(s * feed(path([0, 0], [0.8, 36 * s], [1.6, 36 * s], [2.4, 0]), 3).Y, 36, 1.5, 'ut og tilbake: svingen står'); near(s * feed(path([0, 0], [0.8, 36 * s], [1.6, 0], [3, 0]), 3).Y, 36, 2, 'rett tilbake uten å vente'); }
  near(feed(path([0, 0], [0.4, 6], [0.8, 0]), 1.2).Y, 0, 0.6, 'liten vridning: begge veier som før');
  near(feed(path([0, 0], [0.8, 36], [1.6, -4], [3, -4]), 3).Y, 36, 2, 'litt for langt tilbake: blikket står');
  near(feed(path([0, 0], [0.8, 30], [1.4, 3], [2.4, 3], [2.7, 8], [3, 3]), 3.5).Y, 30, 2, 'etterpå virker finsiktet begge veier igjen');
  near(feed(path([0, 0], [0.8, 36], [1.6, 0], [2.4, 0], [3.2, 36], [4, 0], [5, 0]), 5).Y, 72, 4, 'to svinger etter hverandre legges sammen');
  near(feed(path([0, 0], [0.8, 30], [2, -30], [2.8, 0], [4, 0]), 4).Y, 30 - 22, 3, 'rett over til den andre siden svinger dit');
  { const r = feed((t) => [t < 0.8 ? t * 37.5 : 30 + 1.2 * Math.sin((t - 0.8) * 5), 70], 9); near(r.Y, 30, 2.5, 'holdt til siden med svaiende hånd: blikket kryper ikke'); }
  { const f = path([0, 0], [0.8, 36], [1.6, 0], [3, 0]); assert.ok(Math.abs(feed((t) => [70 * 0 + 10, 70 + f(t)[0] * 0.5], 3).P) < 1, 'opp og ned er som før (begge veier)'); } }
// R365: raskt svar. Forsinkelsen måles som hvor mange grader blikket ligger etter midt i en rask vridning, delt på farten
{ const lag = (rate, quick) => { const g = createGyro({ quick: () => quick }); let Y = 0; for (let i = 0; i <= 18; i++) { g.push({ alpha: rate * i / 60, beta: 70, gamma: 0 }, 0, 1000 + i * 1000 / 60); Y += g.take(1).yaw / D; } return (rate * 18 / 60 - Y) / rate * 1000; };
  const ny = lag(60, true), gml = lag(60, false); assert.ok(gml > 30, `før: ${gml.toFixed(0)} ms`); assert.ok(ny < 3, `rask vridning: uten forsinkelse (${ny.toFixed(1)} ms, før ${gml.toFixed(0)} ms)`);
  near(lag(20, true), 0, 5, 'vanlig vridning'); console.log(`forsinkelse ved 60 grader/s: ${gml.toFixed(0)} -> ${ny.toFixed(1)} ms`);
  // ingen sperre nederst: 1 grad/s ga ingenting før, nå litt; og mer fart gir alltid mer utslag
  const still = (rate, quick) => feed((t) => [rate * t, 70], 4, 60, { quick: () => quick }).Y; assert.ok(Math.abs(still(1, false)) < 0.01); assert.ok(still(1, true) > 0.8 && still(1, true) < 2, `1 grad/s i 4 s: ${still(1, true).toFixed(2)} grader`);
  let last = 0; for (const r of [0.5, 1, 2, 3, 5, 8, 12, 20]) { const y = feed((t) => [r * t, 70], 0.35).Y / 0.35; assert.ok(y > last, `${r} grader/s gir mer enn farten under`); last = y; }
  // skjelving i hånden (1–2 grader/s, ulik takt) blir ikke tydeligere enn før
  const sk = (quick) => feed((t) => [0.03 * Math.sin(t * 50) + 0.02 * Math.sin(t * 33), 70 + 0.03 * Math.cos(t * 61)], 10, 60, { quick: () => quick }); const s = sk(true); assert.ok(s.m < 0.02 && Math.abs(s.Y) < 0.1 && s.fast === 0, `skjelving: høyst ${s.m.toFixed(3)} grader per bilde`); }
// R367: styrke etter fart
{ const Y = (rate, on) => feed((t) => [Math.min(t, 0.5) * rate, 70], 0.8, 60, { accel: () => on }).Y / feed((t) => [Math.min(t, 0.5) * rate, 70], 0.8).Y;
  near(Y(6, true), 0.6, 0.02, 'sakte: fint'); assert.ok(Y(100, true) > 1.4 && Y(100, true) <= 1.6, `rask: ${Y(100, true).toFixed(2)}`); near(Y(100, false), 1, 0.001, 'av: som før');
  let last = 0; for (const r of [5, 15, 30, 45, 60, 90]) { const y = Y(r, true); assert.ok(y >= last - 1e-6, `styrken går aldri ned når farten øker (${r})`); last = y; }
  const a = feed((t) => [Math.min(t, 0.5) * 72, 70], 1, 30, { accel: () => true }).Y, b = feed((t) => [Math.min(t, 0.5) * 72, 70], 1, 60, { accel: () => true }).Y; near(a, b, 3, 'likt ved 30 og 60 målinger i sekundet');
  const s = feed((t) => [0.03 * Math.sin(t * 50), 70 + 0.03 * Math.cos(t * 61)], 10, 60, { accel: () => true }); assert.ok(s.m < 0.02, 'skjelving er ikke tydeligere'); }
// R368: jevnt fra bilde til bilde når målingene kommer i utakt med skjermen (noen bilder får ingen, andre to)
{ const kjor = (even) => { const g = createGyro(), v = []; let k = 0, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, ev = Array.from({ length: 60 }, (_, i) => ({ t: i / 60, at: i / 60 + 0.01 + rnd() * 0.01 }));
    for (let f = 1; f <= 90; f++) { while (k < ev.length && ev[k].at <= f / 60) { const u = ev[k].t; g.push({ alpha: 30 * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI)), beta: 70, gamma: 0 }, 0, 1000 + u * 1000); k++; } v.push(g.take(1, even ? 1 / 60 : 0).yaw / D); }
    let s = 0; for (let i = 1; i < v.length; i++) s += (v[i] - v[i - 1]) ** 2; return { hopp: Math.sqrt(s / v.length), sum: v.reduce((a, b) => a + b, 0) }; };
  const a = kjor(false), b = kjor(true); console.log(`hopp mellom bildene: ${a.hopp.toFixed(3)} -> ${b.hopp.toFixed(3)} grader`); assert.ok(b.hopp < a.hopp * 0.5, 'minst halvert'); near(a.sum, b.sum, 0.01, 'hele vridningen kommer med');
  const mj = fs.readFileSync('main.js', 'utf8'); assert.ok(/gyroaccel2', false\)/.test(mj), 'styrke etter fart er av som standard'); }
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
