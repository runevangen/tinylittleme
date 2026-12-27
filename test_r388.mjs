// R388 (Fra tester: Rune, v2.479): tiny gikk gjennom broen når en tung sekk fikk den til å fjære. Logikken i build_r388_logic.js, koblingen i build.js.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from './build_r388_logic.js';
import { createLift, resetR352 } from './build_r352_logic.js';
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;
const deck = (v, o = {}) => ({ id: 'st1', kind: 'chain', segs: [[{ u: -4, v }, { u: 0, v }, { u: 4, v }]], ...o });
assert.equal(R.RIDE.on, true);
// 1) toppen av dekket
assert.ok(near(R.deckTop(1, 0, [deck(0)]), 0.25)); assert.equal(R.deckTop(6, 0, [deck(0)]), null, 'forbi enden');
assert.equal(R.deckTop(1, 0, [deck(0, { broken: true })]), null); assert.equal(R.deckTop(1, 0, [deck(0)], { skip: new Set(['st1']) }), null, 'bjelker går han forbi');
assert.ok(near(R.deckTop(1, 3, [deck(0), deck(3, { id: 'st2' })]), 3.25), 'det nærmeste dekket');
// 2) broen fjærer opp 0,8 på 0,2 s. Fysikken blir med opp, men tegningen (glattet) henger igjen: han holdes oppå. Uten rettelsen: 0,5+ nede i planken
{
  const run = (on) => { R.setRide({ on }); const s = R.createRide(); let drawn = 0.25, worst = 0;
    for (let i = 0; i < 60; i++) { const v = i < 10 ? 0 : Math.min(0.8, (i - 10) * 0.065), P = [deck(v)], feet = v + 0.25 + (i > 10 ? 0.3 : 0), up = R.rideLift(s, i * 0.02, feet, P); drawn += (feet - drawn) * 0.04; const y = drawn + up + R.rideHold(s, drawn + up); worst = Math.max(worst, v + 0.25 - y); }
    R.setRide({ on: true }); return worst; };
  assert.ok(run(false) > 0.4, 'fanger feilen'); assert.ok(run(true) < 1e-9, 'alltid oppå planken');
}
// 3) presset dypt ned (0,9) mens dekket henger sammen: løftet opp
{ const s = R.createRide(); for (let i = 0; i <= 10; i++) { const feet = 0.25 - i * 0.09; assert.ok(near(feet + R.rideLift(s, 0, feet, [deck(0)]), 0.25), `${i}`); } }
// 4) faller ekte: planken ryker, tar slutt, eller han er langt under. En som kommer under en bro løftes aldri opp på den
{
  const s = R.createRide(); R.rideLift(s, 0, 0.25, [deck(0)]); assert.equal(R.rideLift(s, 0, 0, [deck(0, { broken: true })]), 0); assert.equal(R.rideHold(s, -1), 0, 'planken røk: slippes');
  assert.equal(R.rideLift(s, 0, -0.8, [deck(0)]), 0, 'under broen: ikke opp på den'); assert.equal(R.rideHold(s, -0.8), 0);
  const q = R.createRide(); R.rideLift(q, 3.9, 0.25, [deck(0)]); assert.equal(R.rideLift(q, 4.6, -0.2, [deck(0)]), 0, 'over kanten');
  const z = R.createRide(); R.rideLift(z, 0, 0.25, [deck(0)]); assert.equal(R.rideLift(z, 0, -1.3, [deck(0)]), 0, 'langt under');
}
// 5) samme dekk som bøyer seg er ikke en kant å gripe, et trinn er det
{
  const s = R.createRide(), bent = [{ id: 'a', kind: 'chain', segs: [[{ u: -1, v: 0 }, { u: 0, v: 0 }, { u: 1, v: 0.6 }]] }]; R.rideLift(s, 0, 0.25, bent); assert.ok(R.sameDeck(s, 0.8, 0.73, bent));
  const step = [{ id: 'a', kind: 'chain', segs: [[{ u: -1, v: 0 }, { u: 0.4, v: 0 }]] }, { id: 'b', kind: 'chain', segs: [[{ u: 0.6, v: 0.6 }, { u: 2, v: 0.6 }]] }]; R.rideLift(s, 0, 0.25, step); assert.ok(!R.sameDeck(s, 0.8, 0.85, step));
}
// 6) beinløftet etter bakke-gangen leser sålene på nytt (base 0), ellers ble det gamle løftet trukket fra
{ resetR352(); const L = createLift(), box = { x: 0, y: 0, z: 0, a: 0, l: 2, h: 0.5, d: 4 }; for (let i = 0; i < 60; i++) L.step(1 / 60, 0.1); assert.equal(L.legFix([[0, 0.2, 0]], [box]), 0); assert.ok(L.legFix([[0, 0.2, 0]], [box], true, 0) >= 0.05); }
// 7) koblet
const b = fs.readFileSync('build.js', 'utf8'), m = fs.readFileSync('main.js', 'utf8');
assert.ok(/rideHold\(w\.ride, f\.v - f\.r \+ dy\)/.test(b) && (b.match(/sameDeck\(/g) || []).length === 2); assert.ok(/h3LegsUp\(ob, true\)/.test(m));
console.log('test_r388: ok');
