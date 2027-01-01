// R266 (fra Rune): ekstra fester i Byggeskolen (i bakken under broen, bak på kanten): søyle nedenfra og tårn å henge broen i. Prøves på sted 9 (Bred bro).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as GL from './grid_logic.js';
import * as GS from './grid_stage.js';
import * as BL from './build_logic.js';
import * as BP from './build_phys.js';
import { applySpec } from './grid_play.js';
import { famOptsOf } from './build_family.js';
import { labSitesOf } from './bygglab_logic.js';
import { gridGhostOf } from './labhint_logic.js';

const sites = labSitesOf(JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', import.meta.url), 'utf8')));
const s = sites.find((q) => q.lab.key === 'bred'), st = GL.gridStep(s);
const run = (spec, mode) => { const B = BL.createBuild(JSON.parse(JSON.stringify(s)), {}, []); B.gridDeck = false; GL.setMode(B, 'grid'); const r = applySpec(B, spec); assert.ok(r.ok, 'bygget kan settes opp: ' + r.why); const g = GS.stageIn(GS.stageOf(s), mode === 'familie'); return g.loads.every((l) => BP.runSim(GL.simDefAuto(B).def, { load: l, massK: g.massK, ...famOptsOf(mode) }).result === 'won'); };

// 1) dataene: tre ekstra fester, veien er som før
const ex = GL.extraAnchors(s), main = GL.mainAnchors(s);
assert.equal(main.length, 2, 'to vei-ankre som før'); assert.equal(ex.length, 3, 'tre ekstra fester');
assert.deepEqual(GL.gridAnchors(s), [...main, ...ex], 'ekstra fester kommer ETTER ankrene (byggedata 0 og 1 = ankrene gjelder som før)');
assert.equal(GL.roadLevel(s), 0, 'veien ligger der den lå'); { const dp = GL.deckPoints(s); assert.deepEqual([dp.left.u, dp.right.u], main.map((a) => a.u).sort((a, b) => a - b), 'veien går mellom de to vei-ankrene, ikke ut til festene bak'); }
const ground = ex.find((e) => e.v < 0), back = ex.filter((e) => e.v === 0);
assert.ok(ground && ground.u === 0 && ground.v === -2 * st, 'ett feste i bakken midt under broen'); assert.equal(back.length, 2); assert.deepEqual(back.map((b) => b.u).sort((a, b) => a - b), [main[0].u - st, main[1].u + st], 'ett feste bak på hver kant');
for (const e of ex) assert.ok(GL.latticePoints(s).some((p) => p.u === e.u && p.v === e.v), 'festene kan trykkes på i rutenettet');
assert.deepEqual(sites.filter((q) => GL.extraAnchors(q).length).map((q) => q.id), ['lab5', 'lab6', 'lab8', 'lab9', 'lab13', 'lab14', 'lab15', 'lab17', 'lab18', 'lab19', 'lab20', 'lab21'], 'ekstra fester på sted 6, 8 og 9 (R273), på 5, 13, 14 og 15 (R407), og på 17–21 (R423)'); for (const q of sites) if (['lab6', 'lab8', 'lab9'].includes(q.id)) assert.deepEqual(GL.extraAnchors(q), ex, `${q.id}: samme tre fester som sted 9`);

// 2) festene er faste noder og kan ikke flyttes eller fjernes
{ const B = BL.createBuild(JSON.parse(JSON.stringify(s)), {}, []); GL.setMode(B, 'grid'); const fx = B.rg.nodes.filter((n) => n.fixed); assert.equal(fx.length, 5, 'fem faste punkter'); assert.equal(GL.gRemoveNode(B, fx[2].id), false, 'bakkefestet kan ikke fjernes'); }

// 3) søylen gjør jobben: to deler av tre faller alene, men holder med søyle fra bakken (begge fysikker)
const deck = { nodes: [[0, 0]], rods: [[0, 2, 'wood'], [2, 1, 'wood']] }, pillar = { nodes: [[0, 0], [ground.u, ground.v]], rods: [[0, 2, 'wood'], [2, 1, 'wood'], [3, 2, 'wood']] };
for (const m of ['familie', 'ingenior']) { assert.equal(run(deck, m), false, `${m}: tre-bro uten støtte faller`); assert.equal(run(pillar, m), true, `${m}: samme bro med søyle fra bakken holder`); }
{ const sol = s.grid.solution, gi = 2 + sol.nodes.findIndex((n) => n[0] === ground.u && n[1] === ground.v); assert.ok(gi >= 2 && sol.rods.filter((r) => r[0] === gi || r[1] === gi).length >= 2, 'VIS LØSNING bruker bakkefestet (to skråstøtter)'); assert.ok(gridGhostOf(s), 'løsningen kan tegnes'); for (const m of ['familie', 'ingenior']) assert.equal(run(sol, m), true, `${m}: løsningen holder`); }

// 4) tårn (R267): tre-bro hengt i to tårn av tre med bakstag av tre og snor til alle knutene holder i BEGGE fysikker
{ const bu = back.map((b) => b.u).sort((a, b) => a - b), tower = { nodes: [[-st, 0], [0, 0], [st, 0], [main[0].u, st], [main[1].u, st], [bu[0], 0], [bu[1], 0]], rods: [[0, 2, 'wood'], [2, 3, 'wood'], [3, 4, 'wood'], [4, 1, 'wood'], [0, 5, 'wood'], [7, 5, 'wood'], [1, 6, 'wood'], [8, 6, 'wood'], [5, 2, 'rope'], [5, 3, 'rope'], [6, 3, 'rope'], [6, 4, 'rope']] };
  for (const m of ['familie', 'ingenior']) assert.equal(run(tower, m), true, `${m}: tre-bro hengt i to tårn holder`);
  // leddene i ekstra fester er merket `rock` (stavenden dyttes ikke ut av underlaget); vanlige ankre er som før
  const B = BL.createBuild(JSON.parse(JSON.stringify(s)), {}, []); B.gridDeck = false; GL.setMode(B, 'grid'); assert.ok(applySpec(B, tower).ok);
  const fixedLinks = B.links.filter((l) => l.kind === 'hinge' && !l.b); assert.equal(fixedLinks.filter((l) => l.rock).length, 2, 'to ledd i festene bak på kanten'); assert.ok(fixedLinks.filter((l) => l.rock).every((l) => Math.abs(l.g.u) > main[1].u), 'bare de ekstra festene'); assert.equal(fixedLinks.filter((l) => !l.rock).length, 4, 'vei-ankrene er umerket');
  // et tårn alene med bakstag av tre står i ro uten last (før røk leddet etter 0,3 s i Ingeniør)
  const T = BL.createBuild(JSON.parse(JSON.stringify(s)), {}, []); T.gridDeck = false; GL.setMode(T, 'grid'); assert.ok(applySpec(T, { nodes: [[main[0].u, st], [bu[0], 0]], rods: [[0, 2, 'wood'], [3, 2, 'wood']] }).ok);
  const sim = BP.createSim(GL.simDefAuto(T).def, { load: 'car', massK: 3 }); let broke = 0; for (let i = 0; i < 60; i++) { sim.step(); broke += sim.drain().filter((e) => e.type === 'linkbreak' || e.type === 'break').length; } assert.equal(broke, 0, 'tårn med bakstag ryker ikke av seg selv'); }

// 5) Hengebro (sted 10) har fått fasit som holder i begge fysikker: bærekabel i bue med hengere av tre
{ const h = sites.find((q) => q.lab.key === 'henge'), sol = h.grid.solution; assert.ok(sol && gridGhostOf(h), 'Hengebro har en løsning som kan tegnes'); assert.equal(GL.mainAnchors(h).length, 4); assert.ok(sol.rods.some((r) => r[2] === 'cable' && (r[0] === 2 || r[1] === 3)), 'kabelen henger i tårntoppene (ankre 2 og 3)');
  const hrun = (m) => { const B = BL.createBuild(JSON.parse(JSON.stringify(h)), {}, []); B.gridDeck = false; GL.setMode(B, 'grid'); assert.ok(applySpec(B, sol).ok, 'kan bygges'); const g = GS.stageIn(GS.stageOf(h), m === 'familie'); return g.loads.every((l) => BP.runSim(GL.simDefAuto(B).def, { load: l, massK: g.massK, ...famOptsOf(m) }).result === 'won'); };
  for (const m of ['familie', 'ingenior']) assert.equal(hrun(m), true, `Hengebro ${m}: løsningen holder`); }
// 6) R268: på Hengebro er stive staver boltet i festene. Hengere av bare kabel holder da i begge fysikker; en flat kabel eller en flat rad av tre er fortsatt ikke en bro
{ const h = sites.find((q) => q.lab.key === 'henge'); assert.equal(h.grid.rock, true, 'Hengebro har boltede fester'); for (const q of sites) if (q !== h) assert.ok(!q.grid?.rock, `${q.id}: ikke boltet (som før)`);
  const D4 = [[-st, 0], [0, 0], [st, 0]], deck = (m) => [[0, 4, m], [4, 5, m], [5, 6, m], [6, 1, m]], arc = [[-st, 2 * st], [0, st], [st, 2 * st]], main2 = [[2, 7, 'cable'], [7, 8, 'cable'], [8, 9, 'cable'], [9, 3, 'cable']];
  const hrun = (spec, m) => { const B = BL.createBuild(JSON.parse(JSON.stringify(h)), {}, []); B.gridDeck = false; GL.setMode(B, 'grid'); assert.ok(applySpec(B, spec).ok, 'kan bygges'); const g = GS.stageIn(GS.stageOf(h), m === 'familie'); return { won: g.loads.every((l) => BP.runSim(GL.simDefAuto(B).def, { load: l, massK: g.massK, ...famOptsOf(m) }).result === 'won'), B }; };
  for (const m of ['familie', 'ingenior']) {
    assert.equal(hrun({ nodes: [...D4, ...arc], rods: [...deck('wood'), ...main2, [7, 4, 'cable'], [8, 5, 'cable'], [9, 6, 'cable']] }, m).won, true, `${m}: bærekabel med hengere av kabel holder`);
    assert.equal(hrun({ nodes: D4, rods: deck('cable') }, m).won, false, `${m}: en flat kabel er ikke en bro`); assert.equal(hrun({ nodes: D4, rods: deck('wood') }, m).won, false, `${m}: en flat rad av tre holder ikke`);
  }
  const { B } = hrun({ nodes: D4, rods: [[0, 4, 'wood'], [4, 5, 'wood'], [5, 6, 'wood'], [6, 1, 'cable']] }, 'ingenior'), fx = B.links.filter((l) => l.kind === 'hinge' && !l.b); assert.equal(fx.length, 2); assert.deepEqual(fx.map((l) => !!l.rock), [true, false], 'bare stive staver er boltet; kabel er som før'); }
// 7) R273: byggekoder. En kode laget FØR stedet fikk ekstra fester leses som før, og en kode med stav i et ekstra feste går fram og tilbake
for (const id of ['lab6', 'lab8', 'lab9']) {
  const q = sites.find((z) => z.id === id), old = JSON.parse(JSON.stringify(q)); delete old.grid.extra; delete old.grid.mats;   // R407: uten stedets materialgrense, for å prøve festene alene
 
  const mkB = (site) => { const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; GL.setMode(B, 'grid'); return B; };
  const rodsOf = (G) => G.rods.map((r) => { const a = GL.nodeOf(G, r.a), b = GL.nodeOf(G, r.b); return [a.u, a.v, b.u, b.v, r.mat].join(','); }).sort();
  const O = mkB(old); assert.ok(applySpec(O, { nodes: [[-st, 0], [0, 0], [st, 0], [0, st]], rods: [[0, 2, 'steel'], [2, 3, 'steel'], [3, 4, 'steel'], [4, 1, 'steel'], [0, 5, 'wood'], [5, 1, 'wood'], [5, 3, 'wood']] }).ok);
  const oldCode = GL.gridExport(O), N = mkB(q), r = GL.gridImport(oldCode, N); assert.ok(r && r.ok, `${id}: gammel kode leses`); assert.deepEqual(rodsOf(r.grid), rodsOf(O.rg), `${id}: gammel kode gir samme bygg`);
  const P2 = mkB(q); assert.ok(applySpec(P2, { nodes: [[0, 0], [ground.u, ground.v], [main[0].u, st], [back[0].u, back[0].v]], rods: [[0, 2, 'wood'], [2, 1, 'wood'], [3, 2, 'wood'], [0, 4, 'wood'], [5, 4, 'rope']] }).ok);
  const c2 = GL.gridExport(P2), r2 = GL.gridImport(c2, mkB(q)); assert.ok(r2 && r2.ok, `${id}: ny kode med ekstra fester leses`); assert.deepEqual(rodsOf(r2.grid), rodsOf(P2.rg), `${id}: og gir samme bygg`);
}
console.log('test_stotte ok');
