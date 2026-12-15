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

const sites = labSitesOf(JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8')));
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
for (const q of sites) if (q !== s) assert.equal(GL.extraAnchors(q).length, 0, `${q.id}: ingen ekstra fester (prøves på ett sted først)`);

// 2) festene er faste noder og kan ikke flyttes eller fjernes
{ const B = BL.createBuild(JSON.parse(JSON.stringify(s)), {}, []); GL.setMode(B, 'grid'); const fx = B.rg.nodes.filter((n) => n.fixed); assert.equal(fx.length, 5, 'fem faste punkter'); assert.equal(GL.gRemoveNode(B, fx[2].id), false, 'bakkefestet kan ikke fjernes'); }

// 3) søylen gjør jobben: to deler av tre faller alene, men holder med søyle fra bakken (begge fysikker)
const deck = { nodes: [[0, 0]], rods: [[0, 2, 'wood'], [2, 1, 'wood']] }, pillar = { nodes: [[0, 0], [ground.u, ground.v]], rods: [[0, 2, 'wood'], [2, 1, 'wood'], [3, 2, 'wood']] };
for (const m of ['familie', 'ingenior']) { assert.equal(run(deck, m), false, `${m}: tre-bro uten støtte faller`); assert.equal(run(pillar, m), true, `${m}: samme bro med søyle fra bakken holder`); }
{ const sol = s.grid.solution, gi = 2 + sol.nodes.findIndex((n) => n[0] === ground.u && n[1] === ground.v); assert.ok(gi >= 2 && sol.rods.filter((r) => r[0] === gi || r[1] === gi).length >= 2, 'VIS LØSNING bruker bakkefestet (to skråstøtter)'); assert.ok(gridGhostOf(s), 'løsningen kan tegnes'); for (const m of ['familie', 'ingenior']) assert.equal(run(sol, m), true, `${m}: løsningen holder`); }

// 4) tårn: to tårn med bakstag og snor til midten holder tre-broen i Familie (i Ingeniør er snor for svak her: kjent, står i docs/NIVAER.md)
const tower = { nodes: [[0, 0], [main[0].u, st], [main[1].u, st], [back[0].u, 0], [back[1].u, 0]].map(([u, v]) => [u, v]), rods: [[0, 2, 'wood'], [2, 1, 'wood'], [0, 3, 'wood'], [5, 3, 'rope'], [1, 4, 'wood'], [6, 4, 'rope'], [3, 2, 'rope'], [4, 2, 'rope']] };
{ const bu = back.map((b) => b.u).sort((a, b) => a - b); tower.nodes[3] = [bu[0], 0]; tower.nodes[4] = [bu[1], 0]; }
assert.equal(run(tower, 'familie'), true, 'Familie: tre-bro hengt i to tårn holder');
console.log('test_stotte ok');
