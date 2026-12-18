// R263: Dagens bro kan bestås på alle 16 steder (R296: sted 16). Hvert sted har et kjent bygg i rutenett som gir minst ★★
// innen budsjettet og får alle stedets laster over (samme fysikk som spillet: Familie). Kolonne-dagene er prøvd med kolonnen.
// Endres stjernegrenser, budsjett eller fysikk så en dag blir umulig, blir denne testen rød.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as GL from './grid_logic.js';
import * as GS from './grid_stage.js';
import * as BL from './build_logic.js';
import * as BP from './build_phys.js';
import { starsFor } from './build_budget.js';
import { famOptsOf } from './build_family.js';
import { gridSolutionOf } from './labhint_logic.js';
import { labSitesOf } from './bygglab_logic.js';
import { DAILY, reqMet } from './dagens_logic.js';

const W = 'wood', S = 'steel';
// 0 og 1 er ankrene, 2.. er nodene i rekkefølge (samme form som grid.solution). null = bruk stedets egen løsning.
export const KNOWN = {
  lab1: { nodes: [[-1.75, 0]], rods: [[0, 2, W], [2, 1, W]] },
  lab2: { nodes: [[-0.75, 1.25]], rods: [[0, 2, W], [2, 1, W]] },
  lab3: { nodes: [[-1.625, 1.625]], rods: [[0, 2, W], [2, 1, W]] },
  lab4: { nodes: [], rods: [[0, 1, W]] },
  lab5: null,
  lab6: null,
  lab7: { nodes: [], rods: [[0, 1, S]] },
  lab8: { nodes: [[-1.75, 0]], rods: [[0, 2, S], [2, 1, S]] },
  lab9: { nodes: [[-1.75, 0]], rods: [[0, 2, S], [2, 1, S]] },
  lab10: { nodes: [[-1.75, 0], [0, 0], [1.75, 0], [0, 1.75]], rods: [[0, 4, W], [4, 5, W], [5, 6, W], [6, 1, W], [0, 7, W], [7, 1, W], [7, 5, W]] },   // R309: med stiv fysikk henger en flat rad av tre ikke lenger over 7 ruter; en kongestolpe av tre gjør det (fortsatt bare tre, ★★★)
  lab11: { nodes: [[-1.75, 0]], rods: [[0, 2, S], [2, 1, S]] },
  lab12: { nodes: [[-1.75, 0]], rods: [[0, 2, S], [2, 1, S]] },
  lab13: { nodes: [[0, 0]], rods: [[0, 2, S], [2, 1, S]] },
  lab14: { nodes: [[-1.625, 1.625]], rods: [[0, 2, S], [2, 1, S]] },
  lab15: { nodes: [[0, 0]], rods: [[0, 2, S], [2, 1, S]] },
  lab16: { nodes: [[-5.25, 0], [-3.5, 0], [-1.75, 0], [0, 0], [1.75, 0], [3.5, 0], [5.25, 0], [-5.25, 3.5], [-1.75, 3.5], [1.75, 3.5], [5.25, 3.5]], rods: [[0, 2, W], [2, 3, W], [3, 4, W], [4, 5, W], [5, 6, W], [6, 7, W], [7, 8, W], [8, 1, W], [9, 10, W], [10, 11, W], [11, 12, W], [0, 9, W], [3, 9, W], [3, 10, W], [5, 10, W], [5, 11, W], [7, 11, W], [7, 12, W], [1, 12, W]] },   // R296: Warren-fagverk av tre (bare tre og tau på stedet)
};
const sites = labSitesOf(JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8'))), fam = famOptsOf('familie');
assert.deepEqual(sites.map((s) => s.id), DAILY.sites, 'Dagens bro bruker akkurat stedene i Byggeskolen');
for (const s of sites) {
  assert.equal(DAILY.names[s.id], s.lab.key, `${s.id}: navnet i Dagens bro følger stedet`);
  const sol = KNOWN[s.id] || gridSolutionOf(s); assert.ok(sol, `${s.id}: har et kjent bygg`);
  const B = BL.createBuild(JSON.parse(JSON.stringify(s)), {}, []); B.gridDeck = false; GL.setMode(B, 'grid');
  const ids = GL.mainAnchors(s).map((_, i) => 'a' + (i + 1)); for (const [u, v] of sol.nodes) ids.push(GL.gAddNode(B, u, v).node.id);
  for (const [a, b, m] of sol.rods) assert.ok(GL.gAddRod(B, ids[a], ids[b], m).ok, `${s.id}: staven kan bygges`);
  const st = starsFor(s, B.placed, B.links), stg = GS.stageIn(GS.stageOf(s), true), def   /* Familie: stedets famMassK gjelder (sted 8) */ = GL.simDefAuto(B).def;
  assert.ok(st.stars >= 2, `${s.id}: minst ★★ (fikk ${st.stars}, kostnad ${st.cost})`); assert.ok(st.cost <= stg.budget, `${s.id}: innen budsjett (${st.cost} av ${stg.budget})`);
  for (const l of stg.loads) assert.equal(BP.runSim(def, { load: l, massK: stg.massK, strength: 1, ...fam }).result, 'won', `${s.id}: ${l} kommer over`);
  const mats = sol.rods.map((r) => r[2]), win = { load: stg.loads[0], stars: st.stars, over: false, mats };
  assert.ok(reqMet('stars2', win), `${s.id}: dagens krav ★★ er nådd`); assert.ok(reqMet('stars3', win), `${s.id}: dagens krav ★★★ kan nås (fikk ${st.stars})`);
  if (DAILY.woodOk.includes(s.id)) assert.ok(reqMet('wood', win), `${s.id}: kan bestås med bare tre (${mats})`);
  if (DAILY.convoyOk.includes(s.id)) assert.equal(BP.runSim(def, { load: 'convoy', massK: stg.massK, strength: 1, ...fam }).result, 'won', `${s.id}: kolonnen kommer over (kolonne-dag)`);
}
console.log('test_dagens_steder: ok (16 steder kan bestås)');
