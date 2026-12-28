// node test_slowpre.mjs: R433: sakte film rett før en stav ryker i PRØV. Kopien av prøven gir samme brudd som den ekte, farten synker mykt til en tredel i tide, bare én gang per prøve, og aldri på broer som holder.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createSlowPre, preTempo, SLOWPRE } from './slowpre_logic.js';
import { createSim } from './build_phys.js'; import * as M from './tools/lab_measure.mjs';
assert.equal(preTempo(null), 1); assert.equal(preTempo(-0.1), 1); assert.equal(preTempo(5), 1); assert.equal(preTempo(0), SLOWPRE.k);
for (let r = 0; r < 1; r += 0.01) assert.ok(preTempo(r) <= preTempo(r + 0.01) + 1e-9, 'farten synker jevnt mot bruddet');
// en liksom-prøve som ryker etter `at` s (null = holder)
const fake = (at, len = 6) => { let n = 0, q = []; const st = { state: 'run' }; return { state: st, get t() { return n / 60; }, step() { n++; if (at !== null && Math.abs(n / 60 - at) < 1e-6) q.push({ type: 'break', id: 's1', t: n / 60 }); if (n / 60 >= len) st.state = 'won'; }, drain: () => q.splice(0) }; };
const run = (sp, at, dt = 1 / 60, first = true) => { const s = fake(at); sp.start(() => fake(at), first); let acc = 0, wall = 0, broke = null, min = 1, slowBefore = 0, last = 1, jump = 0, slowMax = 0;
  while (s.state.state === 'run' && wall < 40) { const k = sp.step(s.t, dt, broke === null ? NaN : wall - broke); assert.ok(k >= SLOWPRE.k - 1e-9 && k <= 1 + 1e-9); jump = Math.max(jump, Math.abs(k - last)); last = k; min = Math.min(min, k); if (k < 0.6 && broke === null) slowBefore += dt; if (k < 0.99) slowMax += dt;
    acc += dt * k; while (acc >= 1 / 60 - 1e-9) { acc -= 1 / 60; s.step(); if (s.drain().length && broke === null) broke = wall; } wall += dt; }
  return { min, slowBefore, jump, slowMax, broke }; };
{ const sp = createSlowPre(), a = run(sp, 3); assert.ok(a.min < 0.36, 'ned til en tredel'); assert.ok(a.slowBefore > 0.6 && a.slowBefore < 2, `merkbart sakte før bruddet (${a.slowBefore.toFixed(2)} s)`); assert.ok(a.jump < 0.09, `mykt (${a.jump.toFixed(3)} per bilde)`); assert.ok(a.slowMax < 2.6); assert.equal(sp.count, 1);
  const b = run(sp, 3, 1 / 60, false); assert.equal(b.min, 1, 'ny sekk i samme prøve: ikke én gang til'); const c = run(sp, 3); assert.ok(c.min < 0.36, 'ny prøve: igjen'); }
{ const sp = createSlowPre(), a = run(sp, null); assert.equal(a.min, 1, 'holder broen, skjer ingenting'); assert.equal(sp.used, false); }
{ const a = run(createSlowPre(), 3, 1 / 30); assert.ok(a.min < 0.4, '30 bilder i sekundet virker også'); }
{ const sp = createSlowPre(); sp.start(() => { throw new Error('x'); }); assert.equal(sp.step(0, 1 / 60, NaN), 1); }
// ekte fysikk: kopien ryker i nøyaktig samme steg som den ekte
{ const B = fs.readFileSync('build.js', 'utf8'); assert.match(B, /slowPre\.start\(\(\) => createSim\(d0, o0\)\)/); assert.match(B, /slowPre\.start\(\(\) => createSim\(d0, o0\), false\)/); assert.match(B, /slowPre\.stop\(\)/); assert.match(B, /Math\.min\(preK, /); assert.match(B, /const preK = !replaying/);
  assert.doesNotMatch(fs.readFileSync('build_phys.js', 'utf8'), /Math\.random|Date\.now|performance\.now/, 'fysikken er forutsigbar'); }
{ const s = M.labSites()[1], B = M.buildSpec(s, s.grid.solution), def = M.G.simDefAuto(B).def, st = M.GS.stageIn(M.GS.stageOf(s), true), mk = () => createSim(def, { load: st.loads[0], massK: st.massK * 6, walk: true }), sim = mk(), sp = createSlowPre(); sp.start(mk);
  let real = null, min = 1, k = 1, acc = 0; const t0 = performance.now(); for (let i = 0; i < 4000 && sim.state.state === 'run' && real === null; i++) { k = sp.step(sim.t, 1 / 60, NaN); min = Math.min(min, k); acc += k; while (acc >= 1 && real === null) { acc--; sim.step(); const e = sim.drain().find((q) => /^(link)?break$/.test(q.type)); if (e) real = e; } }
  assert.ok(real, 'broen ryker med tung last'); assert.equal(sp.brk.t, real.t); assert.equal(sp.brk.id, real.id); console.log(`ekte brudd ved ${real.t.toFixed(2)} s, farten nede i ${min.toFixed(2)}, ${(performance.now() - t0).toFixed(0)} ms for ${sp.steps} steg`); }
console.log('ok test_slowpre');
