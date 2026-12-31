// R446: OPPDRAG i Verkstedet: seks oppdrag, hvert med en løsning som består i ekte fysikk, og en vanlig bro som ikke gjør det.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as VT from './verktask_logic.js';
import { verkSites, readVerk, writeVerk, cleanCh } from './verk_logic.js';
import { createBuild } from './build_logic.js';
import { setMode, gAddRod, gSetKind, simDefAuto, createGrid } from './grid_logic.js';
import { createSim } from './build_phys.js';
import { famOpts } from './build_family.js';
import { sackK } from './build_sack_logic.js';
import { solutionSteps, gridGhostOf } from './labhint_logic.js';
import { stageOf, hasStage } from './grid_stage.js';
import { cardOf } from './buildnext_logic.js';
import { tl } from './i18n.js';

const S = verkSites(JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')).build.sites), site = (t) => S.find((s) => s.id === t.gap), half = (s) => Math.abs(s.anchors[0].u);
assert.equal(VT.VT_IDS.length, 6); assert.equal(new Set(VT.VT_IDS).size, 6);
function build(s, rods, kinds = []) {
  const B = createBuild(s, {}, []); setMode(B, 'grid'); const G = B.rg, at = (p) => { const n = G.nodes.find((q) => Math.abs(q.u - p[0]) < 0.01 && Math.abs(q.v - p[1]) < 0.01); if (n) return n.id; const id = 'kn' + G.n++; G.nodes.push({ id, u: p[0], v: p[1] }); return id; };
  for (const [a, b, m] of rods) { const r = gAddRod(B, at(a), at(b), m); assert.ok(r.ok, `${s.id} ${a} ${b} ${m}: ${r.why}`); } for (const [p, k] of kinds) assert.ok(gSetKind(B, at(p), k), `${p} ${k}`); return B;
}
function prove(t, B) {
  const s = B.site, sim = createSim(simDefAuto(B).def, { load: 'figure', walk: true, ...famOpts(s), massK: sackK(t.lv) }), ids = new Set(VT.roadRods(B.rg, half(s)).map((r) => r.id)); let n = 0, breaks = 0, sag = 0;
  while (sim.state.state === 'run' && n++ < 2400) { sim.step(); if (n % 2 && !sim.state.hoist?.on) sag = Math.max(sag, VT.sagNow(sim.pose().parts, ids)); for (const e of sim.drain()) if (/break/.test(e.type)) breaks++; }
  return { st: sim.state.state, breaks, sag, lack: sim.state.state === 'won' ? VT.vtLack(t.id, { G: B.rg, half: half(s), breaks, sag }) : 'falt' };
}
for (const t of VT.VT_TASKS) {
  const s = site(t); VT.applyTask(s, t.id, null); assert.equal(hasStage(s), !!t.rods, t.id); if (t.rods) assert.equal(stageOf(s).maxRods, t.rods);
  assert.ok(gridGhostOf(s) && solutionSteps(s).length > 0, `${t.id}: VIS LØSNING`); const B = build(s, t.sol, t.kinds), r = prove(t, B); assert.equal(r.lack, null, `${t.id}: ${JSON.stringify(r)}`);
  assert.equal(VT.vtLack(t.id, { G: B.rg, half: half(s), breaks: 1, sag: r.sag }), 'whole');
  // en flat vei av TRE klarer ingen av oppdragene
  const h = half(s), st = s.grid.step * (t.gap === 'verk3' ? 2 : 1), flat = build(s, Array.from({ length: Math.round(2 * h / st) }, (_, i) => [[-h + i * st, 0], [-h + (i + 1) * st, 0], 'wood'])); assert.ok(prove(t, flat).lack, `${t.id}: flat vei holder ikke`);
  VT.applyTask(s, null, null); assert.equal(hasStage(s), false); assert.equal(s.grid.solution, undefined, 'fri bygging igjen');
}
// hengebro: en stolpe av TRE under veien, eller bare ett tau, er ikke nok
{ const t = VT.vtOf('hang'), s = site(t), mast = build(s, [...t.sol, [[0, 0], [0, 2.25], 'wood']]); assert.equal(VT.vtLack('hang', { G: mast.rg, half: 4.5 }), 'hang'); assert.equal(VT.vtLack('spring', { G: mast.rg, half: 4.5 }), 'spring'); assert.equal(VT.vtLack('stiff', { G: mast.rg, half: 4.5, sag: 0.21 }), 'stiff'); assert.equal(VT.vtCm(0.42), 2.1); }
assert.equal(VT.vtLack(null, {}), null);
// oppdraget går foran din egen utfordring, som ligger urørt
{ const ch = cleanCh({ on: true, rods: 5 }); VT.applyTask(S[0], 'few', ch); assert.equal(stageOf(S[0]).maxRods, 5, 'gjelder bare sitt eget gap'); VT.applyTask(S[2], 'few', ch); assert.equal(stageOf(S[2]).maxRods, 10); VT.applyTask(S[2], null, ch); assert.equal(stageOf(S[2]).maxRods, 5); }
// lagring og rekkefølge
{ const mem = {}, store = { get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), set: (k, v) => { mem[k] = JSON.stringify(v); } }, st = readVerk(store); assert.equal(st.task, null); assert.deepEqual(st.done, []); st.task = 'hang'; st.done = ['hang']; writeVerk(store, st); assert.deepEqual([readVerk(store).task, readVerk(store).done], ['hang', ['hang']]); mem['tlm.verk'] = JSON.stringify({ task: 4, done: 'x' }); assert.deepEqual([readVerk(store).task, readVerk(store).done], [null, []]); }
assert.deepEqual(VT.cleanDone(['few', 'x', 'winch', 'few']), ['winch', 'few']); assert.equal(VT.cleanTask('x'), null); assert.equal(VT.vtNext([]), 'winch'); assert.equal(VT.vtNext(['winch'], 'winch'), 'hang'); assert.equal(VT.vtNext(VT.VT_IDS), null);
assert.deepEqual(cardOf({ phase: 'resultat', won: true, solved: true, free: true, task: true }), { kind: 'passed', primary: 'tasks', secondary: 'save', final: false }); assert.equal(cardOf({ phase: 'resultat', won: true, over: true, free: true, task: true }).kind, 'over');
for (const l of ['nb', 'en']) for (const k of ['vt.head', 'vt.sub', 'vt.go', 'vt.stop', 'vt.more', 'vt.where', 'vt.won', 'vt.sackMin', 'vt.dot', 'vt.lack.whole', ...VT.VT_IDS.flatMap((i) => ['vt.name.' + i, 'vt.say.' + i, 'vt.lack.' + i])]) { const x = tl(l, k); assert.ok(x && x !== k, `${l} ${k}`); }
console.log('verkstedoppdrag ok');
