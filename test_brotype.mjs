// R453: BROTYPER i Verkstedet: hver tegning er en ekte bro som holder den tyngste sekken hel, den kjennes igjen som sin egen type, og vanlige broer får ikke merke.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BT_IDS, BT_SOL, BT_KINDS, BT_WALL, BT_PIVOT, SWING, swingAt, swingPose, typeOf, addType, cleanTypes, typeSvg, typesHtml } from './brotype_logic.js';
import { VT_TASKS } from './verktask_logic.js';
import { verkSites, readVerk, writeVerk, VERK_IDS, saveGrid } from './verk_logic.js';
import { createBuild } from './build_logic.js';
import { setMode, gAddRod, gSetKind, simDefAuto, latticePoints, maxLenOf, roadRodIds } from './grid_logic.js';
import { looseRods } from './grid_brace_logic.js';
import { createSim, LEAP } from './build_phys.js';
import { leapCrouch } from './build_walk_logic.js';
import { famOpts } from './build_family.js';
import { sackK } from './build_sack_logic.js';
import { headlines } from './avis_logic.js';
import { tl } from './i18n.js';

const S = verkSites(JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')).build.sites), half = (s) => Math.abs(s.anchors[0].u);
function build(s, rods, kinds = []) {
  const B = createBuild(s, {}, []), pts = latticePoints(s); setMode(B, 'grid'); const G = B.rg, near = (q, p) => Math.abs(q.u - p[0]) < 0.01 && Math.abs(q.v - p[1]) < 0.01;
  const at = (p) => { const n = G.nodes.find((q) => near(q, p)); if (n) return n.id; assert.ok(pts.some((q) => near(q, p)), `${s.id}: ${p} finnes i rutenettet`); const id = 'kn' + G.n++; G.nodes.push({ id, u: p[0], v: p[1] }); return id; };
  for (const [a, b, m] of rods) { const r = gAddRod(B, at(a), at(b), m, undefined, maxLenOf(B)); assert.ok(r.ok, `${s.id} ${a} ${b} ${m}: ${r.why}`); } for (const [p, k] of kinds) gSetKind(B, at(p), k); return B;
}
let jump = null;
function run(B, lv, leap = false) {
  const h = half(B.site), sim = createSim(simDefAuto(B).def, { load: 'figure', walk: true, ...famOpts(B.site), massK: sackK(lv), ...(leap ? { leap: { u: -h - LEAP.before } } : {}) }); let n = 0, breaks = 0; jump = { top: 0, ev: [], land: 0, low: 9 };
  while (sim.state.state === 'run' && n++ < 2400) { sim.step(); const f = sim.pose().figure; if (f.leap !== undefined) jump.top = Math.max(jump.top, f.v); else if (jump.land) jump.low = Math.min(jump.low, f.v); for (const e of sim.drain()) { if (/break/.test(e.type)) breaks++; if (e.type === 'leap' || e.type === 'land') jump.ev.push(e.type); if (e.type === 'land') jump.land = e.u; } } return sim.state.state === 'won' && !breaks;
}
assert.deepEqual(Object.keys(BT_SOL), VERK_IDS);
for (const s of S) {
  const h = half(s), w = BT_WALL[s.id]; assert.equal(w.h, h); assert.deepEqual(s.grid.extra.at(-1), BT_PIVOT, 'søylefestet sist'); assert.equal(s.grid.extra.slice(-3, -1).every((e) => Math.abs(e.u) === h && e.v === w.v), true, 'fester i veggen, sist');
  for (const t of BT_IDS) { const B = build(s, BT_SOL[s.id][t], BT_KINDS[s.id][t]); assert.equal(typeOf(B.rg, h), t, `${s.id} ${t}`); assert.deepEqual(looseRods(B, roadRodIds(B)), [], `${s.id} ${t}: ingen løs støtte`); assert.ok(run(B, 3, t === 'fjaer'), `${s.id} ${t}: holder MONSTERSEKK hel`); if (t === 'fjaer') { assert.deepEqual(jump.ev, ['leap', 'land'], 'ett hopp'); assert.ok(jump.top > 1.6 && jump.land > -h + 0.5 && jump.land < 0 && jump.low < 0.35, `${s.id}: høyt, ned på broen, og veien gir etter ${JSON.stringify(jump)}`); } else assert.deepEqual(jump.ev, [], 'ellers går han'); assert.match(typeSvg(s.id, t), /^<svg.*<\/svg>$/); }
  // en flat vei får ikke merke, og ryker fortsatt på den tyngste
  const flat = BT_SOL[s.id].bue.filter(([a, b]) => !a[1] && !b[1]), F = build(s, flat); assert.equal(typeOf(F.rg, h), null); assert.equal(run(F, 3), false, `${s.id}: flat vei ryker`);
  // en blanding er ingen av dem
  const mix = build(s, [...BT_SOL[s.id].heng, ...BT_SOL[s.id].bue.filter(([a, b]) => a[1] || b[1])]); assert.equal(typeOf(mix.rg, h), null, 'bue og kabler');
}
// oppdragene: hengebroen er en hengebro, vindebroen og fagverket er det ikke
{ const of = (id) => { const t = VT_TASKS.find((q) => q.id === id), s = S.find((q) => q.id === t.gap); return typeOf(build(s, t.sol, t.kinds || []).rg, half(s)); }; assert.equal(of('hang'), 'heng'); assert.equal(of('spring'), 'fjaer'); { const t = VT_TASKS.find((q) => q.id === 'spring'), s = S.find((q) => q.id === t.gap); assert.ok(run(build(s, t.sol), t.lv, true), 'oppdraget FJÆRBRO tåler hoppet'); } assert.equal(of('winch'), 'vinde'); for (const id of ['stiff', 'few']) assert.equal(of(id), null, id); }
// søyler fra bunnen på det middels gapet er ikke en bue, og én skråstøtte er ikke en kran
{ const s = S[1], rd = BT_SOL.verk2.bue.filter(([a, b]) => !a[1] && !b[1]); assert.equal(typeOf(build(s, [...rd, [[-2.25, -3.5], [-2.25, 0], 'steel'], [[2.25, -3.5], [2.25, 0], 'steel']]).rg, 4.5), null); assert.equal(typeOf(build(s, [...rd, [[-4.5, -2.25], [-2.25, 0], 'steel']]).rg, 4.5), null); }
assert.equal(typeOf(null, 3), null);
// merkene
{ let r = addType({}, 'verk1', 'kran'); assert.ok(r.isNew); r = addType(r.types, 'verk1', 'bue'); assert.deepEqual(r.types, { verk1: ['bue', 'kran'], verk2: [], verk3: [] }); assert.equal(addType(r.types, 'verk1', 'bue').isNew, false); assert.equal(addType(r.types, 'x', 'bue').isNew, false); assert.deepEqual(cleanTypes({ verk2: ['heng', 'tull', 'heng'], verk3: 4 }).verk2, ['heng']);
  const mem = {}, store = { get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), set: (k, v) => { mem[k] = JSON.stringify(v); } }, st = readVerk(store); st.types = r.types; writeVerk(store, st); assert.deepEqual(readVerk(store).types, r.types); }
// en bro lagret før festene kom (rutenettet uten dem) passer fortsatt
{ const old = { id: 'x', gap: 'verk1', g: { nodes: [['kn1', -1.75, 0], ['kn2', 0, 0], ['kn3', 1.75, 0]], rods: [['st1', 'a1', 'kn1', 'wood'], ['st2', 'kn1', 'kn2', 'wood'], ['st3', 'kn2', 'kn3', 'wood'], ['st4', 'kn3', 'a2', 'wood']] } }; assert.ok(saveGrid(S[0], old)); }
// en støtte av TRE i tillegg: ikke lenger en fjærbro
{ const m = build(S[1], [...BT_SOL.verk2.fjaer, [[-4.5, -2.25], [-2.25, 0], 'wood']]); assert.equal(typeOf(m.rg, 4.5), null); }
assert.equal(leapCrouch({ u: 0, leapAt: 1 }), 0); assert.ok(leapCrouch({ u: 0.9, leapAt: 1 }) > 0.7 && leapCrouch({ u: 2, leapAt: 1 }, 0.1) > 0.5); assert.equal(leapCrouch({ u: 2, leapAt: 1, leap: 0.3 }, 0), 0); assert.equal(leapCrouch({ u: 2, leapAt: 1 }, 1), 0);
// vindebro: uten VINSJ, eller med en støtte som holder veien fast, blir den ikke heist
for (const s of S) { const sol = BT_SOL[s.id].vinde, kd = BT_KINDS[s.id].vinde; assert.notEqual(typeOf(build(s, sol, kd.filter(([, k]) => k === 'wheel')).rg, half(s)), 'vinde'); }
assert.equal(typeOf(build(S[1], [...BT_SOL.verk2.vinde, [[-2.25, -3.5], [-2.25, 0], 'wood']], BT_KINDS.verk2.vinde).rg, 4.5), null);
{ const B = build(S[2], BT_SOL.verk3.vinde, BT_KINDS.verk3.vinde), sim = createSim(simDefAuto(B).def, { load: 'figure', walk: true, ...famOpts(B.site) }); sim.step(); assert.ok(sim.state.hoist?.on, 'heises ved PRØV'); }
// svingbro: en støtte til kanten, et annet feste eller bare én arm stopper svingen
{ const on = (i, more) => typeOf(build(S[i], [...BT_SOL[S[i].id].sving, ...more]).rg, half(S[i])); assert.notEqual(on(0, [[[-3.5, -1.75], [-1.75, 0], 'wood']]), 'sving'); assert.notEqual(on(1, [[[2.25, -3.5], [2.25, 0], 'wood']]), 'sving');
  const one = BT_SOL.verk1.sving.filter(([a, b]) => !(a[1] < 0 && b[0] > 0)); assert.equal(typeOf(build(S[0], one).rg, 3.5), null); }
{ const a = swingAt(0), T1 = SWING.wait + SWING.turn, z = swingAt(T1 + SWING.down); assert.equal(a.ang, Math.PI / 2); assert.equal(a.lift, SWING.lift); assert.ok(!a.done && z.done && !z.ang && !z.lift); assert.ok(!swingAt(T1).ang && swingAt(T1).lift === SWING.lift, 'senkes først når den ligger langs gapet');
  let p = 9; for (let t = 0; t < 4; t += 0.05) { const q = swingAt(t).ang; assert.ok(q <= p); p = q; } const P = { parts: [{ id: 'a', pts: [{ u: 2, v: 0 }], segs: [[{ u: 2, v: 0 }]] }], links: [{ a: { u: -2, v: 0 }, b: { u: 2, v: 0 } }] }; assert.deepEqual(swingPose(P, { ang: 0, lift: 0 }), P); assert.ok(swingPose(P, a).parts[0].segs[0][0].u < 0.1); assert.equal(P.parts[0].pts[0].u, 2, 'posen er urørt'); }
// avisen og tekstene
assert.deepEqual(headlines({ lv: 3, type: 'bue' }), ['avis.bue', 'avis.sack3']); assert.deepEqual(headlines({ type: 'kran', stars: 3 }), ['avis.kran']); assert.deepEqual(headlines({ over: true, type: 'bue' }), ['avis.over']);
for (const l of ['nb', 'en']) { for (const k of ['brot.head', 'brot.won', ...BT_IDS.flatMap((t) => ['brot.name.' + t, 'brot.say.' + t])]) { const x = tl(l, k); assert.ok(x && x !== k, `${l} ${k}`); } const html = typesHtml('verk1', ['bue'], (k, v) => tl(l, k, v)); assert.equal(html.split('<svg').length, 7); assert.equal(html.split('★ ').length, 2); }
console.log('brotyper ok');
