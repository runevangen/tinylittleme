// R362: felles hjelp for testene av rutenett-stedene: bygg en løsning i rutenettet og prøv den med oppdraget til stedet (lastene og den tunge vekta).
import * as BL from '../build_logic.js';
import * as G from '../grid_logic.js';
import * as GP from '../grid_play.js';
import * as BP from '../build_phys.js';
import { stageOf } from '../grid_stage.js';
import { famOpts } from '../build_family.js';
export { gridBuiltRoute } from '../tools/walk_route.mjs';
export function inGrid(site, spec) { const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); if (spec && !GP.applySpec(B, spec).ok) throw new Error(`${site.id}: løsningen kan ikke legges`); return B; }
export function buildSpecs(site, spec, opts = {}) { const st = stageOf(site), def = G.simDefAuto(inGrid(site, spec)).def; return st.loads.map((load) => { const r = BP.runSim(def, { load, massK: st.massK, ...famOpts(site), walk: true, ...opts }); return { load, result: r.result, reason: r.reason, breaks: r.breaks.length }; }); }
export const winsAll = (site, spec, opts) => buildSpecs(site, spec, opts).every((r) => r.result === 'won' && r.breaks === 0);
