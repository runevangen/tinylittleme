// R331: jevn 3D-film i PRØV. Glattingen (fjær, føtter, mellom fysikkstegene), at tiny står på dekket og aldri har en del i kroppen,
// og at filmkameraet med R331 på hopper mindre enn før på en figur som spretter. node test_c3smooth.mjs
import assert from 'node:assert/strict';
import * as S from './build_c3smooth_logic.js';
import * as C from './build_cine3d_logic.js';
import * as GL from './build_cine3d_glide_logic.js';   // R347: kranen av når R331-fjæra måles alene

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

// 1) smoothDamp: når målet, aldri forbi det, og farten er sammenhengende (ingen rykk når målet hopper)
{
  const v = [0]; let x = 0; const xs = [];
  for (let i = 0; i < 240; i++) { x = S.smoothDamp(x, 1, v, 0, 0.2, 1 / 60); xs.push(x); assert.ok(x <= 1 + 1e-9, 'aldri forbi målet'); }
  assert.ok(near(x, 1, 1e-3), `når målet (${x})`);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] >= xs[i - 1] - 1e-12, 'monoton mot målet (ingen sving)');
  const v2 = [0]; let y = 0, prevD = 0, maxJerk = 0;   // målet hopper 1 enhet: endringen i fart per bilde er liten
  for (let i = 0; i < 120; i++) { const ny = S.smoothDamp(y, i < 30 ? 0 : 1, v2, 0, 0.25, 1 / 60), d = ny - y; if (i > 31) maxJerk = Math.max(maxJerk, Math.abs(d - prevD)); prevD = d; y = ny; }
  const expJerk = 1 - Math.exp(-C.CINE3D.follow / 60);   // før R331: eksponentiell etterfølging, farten hopper med en gang
  assert.ok(maxJerk < 0.015 && maxJerk < expJerk / 4, `farten endres mykt etter et hopp i målet (${maxJerk.toFixed(4)} per bilde, før ${expJerk.toFixed(4)})`);
  assert.equal(S.smoothDamp(5, 9, [0], 0, 0.2, 0), 5, 'dt = 0: ingen endring');
}

// en planke (dekket) som tiny går på: toppen i y = 1 (midten 0,75, tykk 0,5), dybde 4 rundt z = 0
const deck = { x: 0, y: 0.75, z: 0, a: 0, l: 10, h: 0.5, d: 4 };
// 2) groundAt: toppen av planken under føttene (også skrå), ikke noe for bratte deler
{
  assert.ok(near(S.groundAt(1, 0, 0.9, [deck]), 1), 'toppen av dekket');
  assert.equal(S.groundAt(1, 0, 3, [deck]), null, 'for langt over: ikke dekket han står på');
  const slope = { x: 0, y: 0, z: 0, a: 0.3, l: 6, h: 0.2, d: 2 }, g = S.groundAt(1, 0, 0.4, [slope], { hw: 0 });
  assert.ok(near(g, Math.tan(0.3) * 1 + 0.1 / Math.cos(0.3), 1e-6), `skrå planke: toppen på x = 1 (${g})`);
  assert.equal(S.groundAt(0, 0, 0, [{ x: 0, y: 0, z: 0, a: 1.4, l: 2, h: 0.1, d: 1 }]), null, 'en stående stav er ikke noe å stå på');
}

// 3) føttene: sprett i fysikken glattes, aldri under dekket, aldri langt fra fysikken; teleport = rett dit
{
  const fs = S.createFootSmooth(), outY = [], rawY = [];
  for (let i = 0; i < 300; i++) {
    const bounce = (i % 7 === 0 ? 0.06 : 0) + (i % 11 === 3 ? -0.05 : 0), raw = [-4 + i * 0.025, 0.98 + bounce, 0];   // fysikkens sprett: noen bilder litt over, noen litt ned i planken
    const p = fs.step(1 / 60, raw, { supported: true, obs: [deck] }); outY.push(p[1]); rawY.push(raw[1]);
    assert.ok(p[1] >= 1 - S.C3SMOOTH.sink - 1e-9, `aldri ned i dekket (y ${p[1].toFixed(3)})`);
    assert.ok(Math.abs(p[0] - raw[0]) <= S.C3SMOOTH.maxLag + 1e-9, 'aldri langt etter fysikken');
  }
  const jr = S.footJumps(rawY), jo = S.footJumps(outY.slice(5));
  assert.ok(jo.max < jr.max / 3 && jo.n < jr.n / 4, `sprettene glattes (hopp i høyde ${jr.n} → ${jo.n}, største ${jr.max.toFixed(3)} → ${jo.max.toFixed(3)})`);
  assert.ok(fs.stats.lifts > 0, 'løftet opp på dekket (fysikken hadde ham litt nede i planken)');
  const tp = fs.step(1 / 60, [40, 1, 0], { supported: true, obs: [deck] }); assert.ok(near(tp[0], 40) && fs.stats.snaps === 1, 'ny sekkrunde: rett dit (ingen glid over broen)');
  const fa = S.createFootSmooth(); fa.step(1 / 60, [0, 5, 0]); let p; for (let i = 1; i <= 30; i++) p = fa.step(1 / 60, [0, 5 - 0.5 * 9.8 * (i / 60) ** 2, 0], { supported: false });
  assert.ok(Math.abs(p[1] - (5 - 0.5 * 9.8 * 0.25)) <= S.C3SMOOTH.maxLag + 1e-9, 'fall: følger fysikken nesten direkte (høyst maxLag etter)');
  S.setC3Smooth({ on: false }); const off = S.createFootSmooth(); off.step(1 / 60, [0, 0.98, 0]); const q = off.step(1 / 60, [0.1, 0.9, 0], { obs: [deck] }); assert.deepEqual([...q], [0.1, 0.9, 0], 'av: som før (rett fra fysikken)'); S.setC3Smooth({ on: true });
}

// 4) ingen del i kroppen: bodyHits ser en stav gjennom ham, ikke dekket under; dodgeZ finner fri plass i dybden; bjelkestripa er utenfor gangstripa
{
  const beam = { x: 0, y: 1.5, z: 0.2, a: 0.6, l: 3, h: 0.15, d: 0.5 };
  assert.equal(S.bodyHits([0, 1, 0], [deck]), 0, 'dekket han står på teller ikke');
  assert.equal(S.bodyHits([0, 1, 0], [deck, beam]), 1, 'en stav gjennom kroppen');
  const dz = S.dodgeZ([0, 1, 0], [deck, beam]); assert.ok(dz !== 0 && Math.abs(dz) <= S.C3SMOOTH.dodgeMax && S.bodyHits([0, 1, dz], [deck, beam]) === 0, `flyttes i dybden forbi staven (${dz.toFixed(2)})`);
  const fs = S.createFootSmooth(); let p; for (let i = 0; i < 60; i++) p = fs.step(1 / 60, [0, 1, 0], { supported: true, obs: [deck, beam] });
  assert.equal(S.bodyHits(p, [deck, beam]), 0, 'føttene (glatt) havner forbi staven');
  for (const depth of [0.6, 1, 1.6, 4]) {
    const w = S.walkStrip(0, depth); assert.ok(w.z - w.d / 2 >= S.C3SMOOTH.walkHalf - 1e-9, `dybde ${depth}: bjelkestripa er bak gangstripa (${(w.z - w.d / 2).toFixed(2)})`);
    assert.ok(w.d > 0.05 && w.z + w.d / 2 <= depth / 2 + 0.06 + 1e-9, `dybde ${depth}: innenfor broen`);
  }
  const big = S.walkStrip(0, 3.96); assert.ok(near(big.d, 3.96 * 0.36, 1e-9) && near(big.z, (3.96 - 3.96 * 0.36) / 2 - 0.04, 1e-9), 'bred bro: samme stripe som før (R326)');
}

// 5) mellom fysikkstegene: 0-2-0-steg (sakte film, 120 Hz) blir jevn bevegelse
{
  const DT = 1 / 60, ip = S.createIp(); let acc = 0, x = 0; const shown = [], raw = [];
  for (let i = 0; i < 180; i++) {   // tempo 0,35 (sakte film): fysikken steg noen bilder, ikke andre
    acc += DT * 0.35; const x0 = x; let n = 0; while (acc >= DT) { acc -= DT; x += 0.03; n++; }
    S.ipStep(ip, n, x0, 0, x, 0, acc / DT); shown.push(x + ip.du); raw.push(x);
  }
  const d1 = (xs) => xs.slice(1).map((v, i) => v - xs[i]), spread = (xs) => Math.max(...xs) - Math.min(...xs);
  assert.ok(spread(d1(raw).slice(10)) > 0.02, 'uten: figuren står og hopper (0 og 0,03 per bilde)');
  assert.ok(spread(d1(shown).slice(10)) < 0.002, `med: jevn fart (${spread(d1(shown).slice(10)).toFixed(4)})`);
  assert.ok(shown.every((v, i) => !i || v >= shown[i - 1] - 1e-12), 'aldri bakover');
  S.ipStep(ip, 1, 0, 0, 30, 0, 0.5); assert.equal(ip.du, 0, 'teleport (ny runde): ingen blanding');
}

// 6) målingen: et hopp i kameraet telles, et rent klipp ikke
{
  const rows = []; for (let i = 0; i < 20; i++) rows.push({ pos: [i * 0.01, 0, 0], look: [i * 0.01, 0, -1] });
  assert.equal(S.motion(rows).jumps, 0, 'jevn bevegelse: ingen hopp');
  rows[10] = { pos: [0.5, 0, 0], look: [0.5, 0, -1] }; assert.ok(S.motion(rows).jumps >= 2, 'et bilde ved siden av: hopp');
  rows[10].cut = true; rows[11].cut = true; assert.ok(S.motion(rows).jumps < 2, 'et bevisst klipp telles ikke');
}

// 7) filmkameraet: figuren spretter (fysikk) og går i 0-2-0-steg. Med R331 hopper kameraet mye mindre enn før, og det går ikke gjennom rommet
function film(on) {
  S.setC3Smooth({ on }); GL.setGlide({ on: false });   // R347-kranen av: her måles R331-fjæra alene (kranen har egen test i test_c3glide.mjs)
  const site = { x: 0, y: 0, z: 0, w: 12, h: 6, d: 4, drop: 3 }, span = { x0: -5, x1: 5, y: 1 };
  const c3 = C.createCine3d({ seed: 48, dir: 1, env: { site, span, room: { x0: -30, x1: 30, z0: -30, z1: 30, height: 20 }, floorY: -3, boxes: [], aspect: 0.46, mid: 0, side: -1 } });
  const rows = []; let x = -5, acc = 0;
  for (let i = 0; i < 60 * 9 && c3.phase !== 'off'; i++) {
    acc += 1 / 60; let n = 0; while (acc >= 1 / 45) { acc -= 1 / 45; x += 1.4 / 45; n++; }   // fysikken i 45 Hz-steg mot 60 Hz bilder: ujevne steg
    const y = 1 + (i % 9 < 2 ? 0.05 : 0), v = c3.step(1 / 60, { fig: [x, y, 0], done: x > 5 });
    if (x > 5 && c3.phase === 'run') c3.finish();
    if (v && v.phase === 'run') rows.push({ pos: v.pos, look: v.look, cut: v.cut });
  }
  S.setC3Smooth({ on: true }); GL.resetGlide();
  return { m: S.motion(rows), m1: S.motion(rows, { jump: 0.01 }), list: c3.list, n: rows.length };
}
{
  const a = film(false), b = film(true);
  assert.ok(a.n > 200 && b.n > 200, 'filmen gikk');
  assert.ok(b.m.jumps < a.m.jumps / 2 && b.m.p95 < a.m.p95 / 2 && b.m1.jumps < a.m1.jumps, `kameraet hopper mindre (hopp ${a.m.jumps} → ${b.m.jumps}, p95 ${a.m.p95.toFixed(4)} → ${b.m.p95.toFixed(4)})`);
  assert.ok(b.m.angJumps <= a.m.angJumps, `retningen hopper ikke mer (${a.m.angJumps} → ${b.m.angJumps})`);
  assert.ok(!C.repeats(b.list), 'aldri samme bilde to ganger på rad');
  console.log(`   kamera før/etter: hopp ${a.m.jumps} → ${b.m.jumps}, p95 ${a.m.p95.toFixed(4)} → ${b.m.p95.toFixed(4)}, retning ${a.m.ang.toFixed(2)}° → ${b.m.ang.toFixed(2)}°`);
}
assert.match(S.c3SmoothLog('lab16', { lifts: 2, dodges: 1, hits: 0 }), /^R331 jevn 3D-film lab16: 2× løftet/);
console.log('jevn 3D-film (R331) grønn');
