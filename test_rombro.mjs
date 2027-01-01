// node test_rombro.mjs: R452. En bro som holdt i PRØV, står også når den settes ut i rommet (settledPlaced med samme valg som settleOpts i build.js): hver del ligger der den ble bygd,
// veien er hel fra kant til kant, og ruta finnes. Uten famOpts (enklere fysikk) faller runde 2-broene sammen, så valgene må følge med.
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { inGrid } from './testdata/grid_help.mjs'; import * as G from './grid_logic.js'; import * as BP from './build_phys.js'; import * as BW from './build_world.js'; import { gridRefRoute } from './grid_play.js'; import { famOpts } from './build_family.js';
let n = 0;
for (const f of fs.readdirSync('levels').filter((q) => q.endsWith('.level.json'))) { const L = JSON.parse(fs.readFileSync('levels/' + f, 'utf8'));
  for (const s of L.build?.sites || []) { if (!s.grid?.solution || !s.grid.road) continue;
    const B = inGrid(s, s.grid.solution), def = G.simDef(B), sp = BP.settledPlaced(def, { strength: 1, ...famOpts(s) }); n++;
    const off = Math.max(...sp.map((p, i) => Math.hypot(p.u - def.placed[i].u, p.v - def.placed[i].v))); assert.ok(off < 0.45, `${f} ${s.id}: broen står som bygd (${off.toFixed(2)})`);
    if (!s.ref?.route) continue; const so = BW.buildSolids(B.site, sp, { skip: new Set(G.loadPass(B)) }); assert.ok(gridRefRoute({ ...B.site, ref: s.ref }, so), `${f} ${s.id}: veien er hel`); } }
assert.ok(n >= 35, `alle stedene er med (${n})`); console.log(`ok test_rombro (${n} broer står i rommet)`);
