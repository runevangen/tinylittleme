// R337: jevnt når treet sprekker (Fra tester: Rune, v2.419, BETA 2). Logikken i build_brkflow_logic.js og koblingen i build.js / build_cine3d_view.js / main.js,
// og at tiny (2D og 3D) står oppå planken også når fysikkens føtter er presset ned i den. Live-målingen: tools/live_r337_brudd.cjs (Playwright, iPhone 14).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as F from './build_brkflow_logic.js';
import * as S from './build_c3smooth_logic.js';
import { BREAK_HOLD, BREAK_SLOW, BREAK_SLOW_K, breakTempo } from './build_stress.js';

const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;
F.resetBrkFlow();

// 1a) sakte film: laveste gjelder (før: ganget, 0,25 × 0,35 ≈ 0,09 → et fysikksteg hvert ~11. bilde)
assert.equal(F.slowTempo(BREAK_SLOW_K, 0.35), BREAK_SLOW_K, 'bruddets og filmens sakte film ganges ikke');
assert.equal(F.slowTempo(0, 0.35), 0, 'pausen gjelder fortsatt');
assert.equal(F.slowTempo(1, 1), 1);
F.setBrkFlow({ on: false }); assert.ok(near(F.slowTempo(0.25, 0.35), 0.0875), 'av: som før (ganget)'); F.resetBrkFlow();

// 1b) én pause per bruddkjede: Runes 9 brudd kom i tre klynger (1,43/1,45 s, 2,13 s × 3, 2,6 s × 3 i fysikktid)
{
  const win = BREAK_HOLD + BREAK_SLOW; let at = -9, pauses = 0;
  const hit = (now) => { const b = F.nextBreakAt(at, now, win); if (b === now) pauses++; at = b; };
  for (const t of [10, 10.02, 10.3, 10.31, 10.32, 12, 12.01]) hit(t);
  assert.equal(pauses, 2, 'brudd i pausen/sakte filmen starter den ikke på nytt (to kjeder → to pauser)');
  assert.equal(breakTempo(10.3 - 10, true), BREAK_SLOW_K, 'brudd nr. 3 i kjeden: fortsatt sakte film, ingen ny stopp');
  F.setBrkFlow({ onePause: false }); assert.equal(F.nextBreakAt(10, 10.3, win), 10.3, 'av: ny pause for hvert brudd (som før)'); F.resetBrkFlow();
}

// 1c) 3D-broen mellom fysikkstegene: i sakte film (et steg hvert 4. bilde) flytter en bit seg litt i hvert bilde, ikke alt i ett hopp
{
  const ip = F.createBridgeIp(8), key = F.bitKey(3, 0, 1);
  ip.begin(1, 1); ip.put(0, key, 0, 0, 0, 1);   // første bilde: der den er
  let y = 0, drawn = [];
  for (let f = 0; f < 16; f++) {   // fysikken: steg hvert 4. bilde, biten synker 0,2 per steg
    const step = f % 4 === 3; if (step) y -= 0.2; const a = ((f % 4) + 1) / 4 % 1 || 0;
    ip.begin(step ? 1 : 0, step ? 0 : (f % 4 + 1) / 4); drawn.push(ip.put(0, key, 0, y, 0, 1)[1]);
    void a;
  }
  const jumps = drawn.slice(1).map((v, i) => Math.abs(v - drawn[i]));
  assert.ok(Math.max(...jumps) <= 0.2 / 4 + 1e-9, `jevnt: største flytting per bilde ${Math.max(...jumps).toFixed(3)} (uten blanding 0,2)`);
  assert.ok(drawn.every((v, i) => i === 0 || v <= drawn[i - 1] + 1e-12), 'aldri tilbake');
  // ny bit på plassen (brudd): rett dit
  ip.begin(1, 0); const q = ip.put(0, F.bitKey(4), 5, 5, 1, 2); assert.deepEqual([...q], [5, 5, 1, 2], 'ny bit: rett dit'); assert.ok(ip.stats.snaps >= 1);
  // langt (ny sekkrunde): rett dit
  ip.begin(1, 0); ip.put(0, F.bitKey(4), 5, 9, 1, 2); assert.equal(ip.put(0, F.bitKey(4), 5, 9, 1, 2)[1], 9);
  // vinkel over ±π: korteste vei
  ip.begin(1, 1); ip.put(1, 7, 0, 0, 3.1, 1); ip.begin(1, 0.5); const a = ip.put(1, 7, 0, 0, -3.1, 1)[2]; assert.ok(Math.abs(Math.abs(a) - Math.PI) < 0.05, `vinkel ${a.toFixed(3)}`);
  F.setBrkFlow({ ip: false }); ip.begin(1, 0); assert.equal(ip.put(0, F.bitKey(4), 5, 7, 1, 2)[1], 7, 'av: rett fra fysikken'); F.resetBrkFlow();
}

// 2) 2D: fysikkens føtter presset 0,12 ned i en planke → tegnes oppå; under planken (0,5 ned) eller over den: uendret; bjelker (skip) teller ikke
{
  const plank = { id: 'dk1', kind: 'chain', segs: [[{ u: -2, v: 1 }, { u: 2, v: 1 }]] }, beam = { id: 'st1', kind: 'chain', segs: [[{ u: -2, v: 0.5 }, { u: 2, v: 1.5 }]] };
  const top = 1 + F.BRKFLOW.half;
  assert.ok(near(F.plankFloor(0, top - 0.12, [plank]), top), 'føttene i planken: toppen');
  assert.equal(F.plankFloor(0, top - 0.5, [plank]), null, 'godt under planken: ikke løft (han er under den)');
  assert.equal(F.plankFloor(0, top + 0.05, [plank]), null, 'over planken: ingenting');
  assert.equal(F.plankFloor(0, 0.9, [beam], { skip: new Set(['st1']) }), null, 'bjelken går han gjennom');
  assert.ok(near(F.liftFeet(0, top - 0.12, top), 0.12), 'løftet 0,12');
  assert.equal(F.liftFeet(0.3, top - 0.12, top), 0.3, 'allerede tegnet over: uendret');
  assert.equal(F.liftFeet(0, 1, null), 0);
  const steep = { id: 'x', kind: 'chain', segs: [[{ u: 0, v: 0 }, { u: 0.1, v: 2 }]] }; assert.equal(F.plankFloor(0.05, 1.1, [steep]), null, 'bratt stav: ikke noe å stå på');
}

// 2b) 3D: føttene holdes oppå planken også når fysikken ikke regner ham som støttet (planken bøyer seg og ryker)
{
  S.resetC3Smooth(); const deck = { x: 0, y: 0.75, z: 0, a: -0.25, l: 4, h: 0.5, d: 4 }, fs3 = S.createFootSmooth();
  let under = 0;
  for (let i = 0; i < 90; i++) {
    const x = -1 + i * 0.02, g = S.groundAt(x, 0, 0.5, [deck], { below: 1, above: 1 }), raw = [x, g - 0.12, 0];   // fysikken 0,12 nede i planken, ikke «støttet»
    const p = fs3.step(1 / 60, raw, { supported: false, obs: [deck] }); if (i > 5 && p[1] < S.groundAt(p[0], 0, p[1], [deck]) - S.C3SMOOTH.sink - 0.005) under++;
  }
  assert.equal(under, 0, 'aldri med føttene i planken (3D, uten «støttet»)');
  S.setC3Smooth({ liftAir: false }); const f2 = S.createFootSmooth(); let u2 = 0;
  for (let i = 0; i < 30; i++) { const x = i * 0.02, g = S.groundAt(x, 0, 0.5, [deck], { below: 1, above: 1 }), p = f2.step(1 / 60, [x, g - 0.12, 0], { supported: false, obs: [deck] }); if (i > 5 && p[1] < g - 0.05) u2++; }
  assert.ok(u2 > 0, 'av (som før R337): føttene kunne stå i planken'); S.resetC3Smooth();
}

// 3) koblingen: build.js bruker tempo/pause/føtter, 3D-broen får fysikkstegene, main.js har innstillingen, index.html laster modulen
{
  const b = fs.readFileSync('build.js', 'utf8'), v = fs.readFileSync('build_cine3d_view.js', 'utf8'), m = fs.readFileSync('main.js', 'utf8'), h = fs.readFileSync('index.html', 'utf8');
  assert.ok(/slowTempo\((breakTempo|\(KOLLAPS\.on \? softTempo : breakTempo\))\(/.test(b) && /breakAt = brkAt\(tNow\)/.test(b) && /liftFeet\(/.test(b) && /plankFloor\(/.test(b), 'build.js: tempo, pause og føtter');
  assert.ok(/ip: c3PoseIp/.test(b) && /c3PoseIp\.n = simIp\.n/.test(b), 'build.js: 3D-filmen får fysikkstegene for posen den tegner');
  assert.ok(/bip\.put\(n, key/.test(v) && /bitKey\(pi, si, i\)/.test(v), '3D-broen mellom stegene');
  assert.ok(/fl\('buildbrkflow', 'admin'/.test(m) && /setBrkFlow\(\{ on: v \}\)/.test(m) && /'build_brkflow_logic'/.test(h), 'SETTINGS og index.html');
  assert.ok(/logEv\('bygg', brkFlowLog\(/.test(b), 'logget');
}
assert.ok(/^R337 brudd lab16: på, 9 brudd, 3 pauser/.test(F.brkFlowLog('lab16', { breaks: 9, pauses: 3 })));
console.log('R337 jevnt når broen sprekker: grønn');
