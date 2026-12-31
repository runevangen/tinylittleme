// R444: «Slik bruker du materialene» i Byggeskolen: åtte steder der materialet avgjør. Filmen er ekte fysikk: uten materialet ryker broen, med holder den. De 21 stedene er urørt.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MC_SITES, MC_IDS, MC_FROM, mcSites, mcSim, mcReels, mcLack, mcUses, mcUrl, mcVisitOf, mcProgress, mcFirst, mcSeen, mcMark, specOf, mcStep, mcBuild } from './matcourse_logic.js';
import { filmFeet, mcMenuHtml } from './matcourse_view.js';
import { schoolProgress } from './byggeskole_logic.js';
import { stageOf, stageLocked, stageLines } from './grid_stage.js';
import { gridGhostOf, solutionSteps } from './labhint_logic.js';
import { starsFor } from './build_budget.js';
import { kindCost, kindChoices } from './grid_wheel_logic.js';
import { verkVisitOf } from './verk_logic.js';
import { cardOf } from './buildnext_logic.js';
import { makeT, tl } from './i18n.js';

const lab = JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')).build.sites, before = JSON.stringify(lab), S = mcSites(lab); assert.equal(JSON.stringify(lab), before, 'stedene i skolen er urørt');
assert.deepEqual(S.map((s) => s.id), ['mat1', 'mat2', 'mat3', 'mat4', 'mat5', 'mat6', 'mat7', 'mat8']); assert.deepEqual(MC_SITES.map((s) => s.need), ['wood', 'steel', 'rope', 'cable', 'spring', 'wheel', 'load', 'winch'], 'alle materialer og deler'); assert.equal(new Set(MC_FROM).size, 8); assert.equal(new Set(S.map((s) => s.x)).size, 8, 'hvert sitt sted i rommet');
for (const id of MC_FROM) { const s = lab.find((q) => q.id === id); assert.deepEqual(s.anchors, [{ u: -3.5, v: 0 }, { u: 3.5, v: 0 }]); }

for (const s of S) {
  const st = stageOf(s), sp = specOf(s.id); assert.ok(st && st.budget && st.massK >= 9, s.id); assert.equal(stageLocked(S, new Set(), s.id), false, 'alle er åpne'); assert.ok(gridGhostOf(s) && solutionSteps(s).length === sp.good.length, 'VIS LØSNING');
  for (const which of mcReels(s.id)) {
    const r = mcSim(s, which), { B, sim } = r; let n = 0, br = 0, hi = -9; while (sim.state.state === 'run' && n++ < 1800) { sim.step(); for (const e of sim.drain()) if (/break/.test(e.type)) br++; if (n % 6 === 0 && which === 'good') hi = Math.max(hi, filmFeet(r)); }
    if (which === 'bad') { assert.ok(br > 0, `${s.id}: uten materialet ryker noe`); assert.ok(mcLack(s.id, B.rg, br)); continue; }
    assert.equal(sim.state.state, 'won', `${s.id} holder`); assert.equal(br, 0, `${s.id} hel`); assert.equal(mcLack(s.id, B.rg, br), null); assert.equal(mcLack(s.id, B.rg, 1), 'whole'); assert.ok(hi < 0.8, `${s.id}: Tiny går på veien, ikke oppå tauet: ${hi}`);
    const c = starsFor(s, B.placed, B.links, kindCost(B.rg)); assert.equal(c.stars, 3, `${s.id} ${c.cost}`); assert.ok(c.cost <= st.budget); if (st.maxRods) assert.ok(B.rg.rods.length <= st.maxRods);
    const ut = { ...B.rg, rods: B.rg.rods.filter((q) => q.mat !== sp.need), nodes: B.rg.nodes.map((q) => ({ ...q, kind: undefined })) }; assert.equal(mcUses(ut, sp.need), false); assert.equal(mcLack(s.id, ut, 0), 'need');
  }
}
assert.equal(mcLack('lab1', { rods: [], nodes: [] }, 3), null, 'gjelder ikke andre steder');

// adresse, fremgang og kort som er sett
assert.ok(mcVisitOf(mcUrl('').slice(0), 'bygglab') && !mcVisitOf('?level=bygglab', 'bygglab') && !mcVisitOf(mcUrl(''), 'bro') && !verkVisitOf(mcUrl(''), 'bygglab')); const p = new Set(['lab1', 'mat1', 'mat2']); assert.deepEqual(mcProgress(p), { n: 2, total: 8, done: false }); assert.equal(mcFirst(p), 'mat3'); assert.equal(mcFirst(new Set(MC_IDS)), 'mat1'); assert.equal(schoolProgress(p).n, 1, 'telles ikke med de 21 stedene');
{ const m = new Map(), store = { get: (k, d) => (m.has(k) ? m.get(k) : d), set: (k, v) => m.set(k, v) }; assert.equal(mcMark(store, 'mat1'), true); assert.equal(mcMark(store, 'mat1'), false); assert.deepEqual([...mcSeen(store)], ['mat1']); m.set('tlm.matkurs', { a: 1 }); assert.equal(mcSeen(store).size, 0, 'tåler ødelagt lagring'); }
// holdt uten materialet: ikke bestått, og grunnen vises i stedet for «for dyrt»
assert.equal(cardOf({ phase: 'resultat', won: true, over: true, solved: false }).kind, 'over'); assert.ok(stageLines({ st: stageOf(S[2]), ran: true, won: true, note: 'Bruk TAU' }, (k) => k).some((l) => l.t === 'Bruk TAU'));
// tekster på begge språk, og knapper, ikke taster
for (const l of ['nb', 'en']) for (const k of ['mc.btn', 'mc.sub', 'mc.subDone', 'mc.all', 'mc.with', 'mc.without', 'mc.with.mtre', 'mc.without.mtre', 'mc.good', 'mc.warn', 'mc.go', 'mc.held', 'mc.need', 'mc.whole', ...MC_SITES.flatMap((s) => ['lab.name.', 'lab.task.', 'mc.good.', 'mc.warn.', 'mc.lose.'].map((q) => q + s.key))]) { const t = tl(l, k); assert.ok(t && t !== k, `${l} ${k}`); assert.ok(!/tast|\bkey\b/i.test(t)); }
assert.ok(mcMenuHtml(makeT ? (k) => k : null, { n: 1, total: 8 }).includes('id="mMat"'));
// R448: steg for steg på TRINSE, LODD og VINSJ: følger du stegene ett for ett, virker delen, og hjelpen er borte
for (const id of ['mat6', 'mat7', 'mat8']) {
  const s = S.find((q) => q.id === id), full = mcBuild(s, specOf(id), 'good').rg, G = { ...full, rods: [], nodes: full.nodes.map((n) => ({ ...n, kind: undefined })) }, find = (p) => G.nodes.find((n) => Math.abs(n.u - p[0]) < 0.01 && Math.abs(n.v - p[1]) < 0.01); let k = 0, st;
  while ((st = mcStep(id, G)) && k++ < 30) { assert.equal(st.n, k); if (st.kind) { assert.ok(kindChoices({ grid: { kinds: true } }, G, find(st.a).id)[st.kind], `${id} steg ${k}: knappen ${st.kind} vises`); find(st.a).kind = st.kind; } else G.rods.push({ id: 'r' + k, a: find(st.a).id, b: find(st.b).id, mat: st.mat }); }
  assert.equal(k, specOf(id).good.length + specOf(id).kinds.length); assert.ok(mcUses(G, specOf(id).need), id);
}
assert.equal(mcStep('mat1', { nodes: [], rods: [] }), null); assert.equal(mcStep('lab1', { nodes: [], rods: [] }), null);
for (const l of ['nb', 'en']) for (const q of ['drag', 'swap', 'tap', 'pick']) assert.ok(/\{name\}/.test(tl(l, 'mc.step.' + q)) || tl(l, 'mc.step.' + q, { name: 'X' }).includes('X'));
console.log('materialkurs ok');
