// R407: prøver bygg på et (endret) byggested med spillets egen fysikk. Brukes av test_ideer.mjs og ved måling: node tools/lab_measure.mjs
import fs from 'node:fs'; import { register } from 'node:module';
const U = new URL('../', import.meta.url);
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('lib/three.module.min.js', U).href)},shortCircuit:true}; return n(s,c); }`));
const I = (f) => import(new URL(f, U)), BL = await I('build_logic.js'), G = await I('grid_logic.js'), BP = await I('build_phys.js'), F = await I('build_family.js'), BB = await I('build_budget.js'), GS = await I('grid_stage.js'), GP = await I('grid_play.js');
export const romSites = () => JSON.parse(fs.readFileSync(new URL('tools/ref/bygglab_rom.level.json', U), 'utf8')).build.sites;   // R451: skolen slik rommene fortsatt følger den (til R452)
export const labSites = () => JSON.parse(fs.readFileSync(new URL('levels/bygglab.level.json', U), 'utf8')).build.sites;
export const withGrid = (s, patch = {}) => { const q = JSON.parse(JSON.stringify(s)); Object.assign(q.grid, patch); return q; };
// rods: [[u,v],[u,v],mat] i enheter
export function buildRods(s, rods) { const B = BL.createBuild(s, {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods; const id = (p) => { const r = G.gAddNode(B, p[0], p[1]); if (!r.ok) throw Error('knute ' + p + ' ' + r.why); return r.node.id; }; for (const [a, b, m] of rods) { const r = G.gAddRod(B, id(a), id(b), m); if (!r.ok) throw Error(`stav ${a}>${b} ${r.why}`); } return B; }
export function buildSpec(s, spec) { const B = BL.createBuild(s, {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods; const r = GP.applySpec(B, spec); if (!r.ok) throw Error(JSON.stringify(r)); return B; }
// gir { cost, parts, stars, over, won: { bro, familie, ingenior } }; massK overstyrer (til måling)
export function tryBuild(s, B, { modes = F.modesFor(s), walks = [true], k = 1 } = {}) {
  const st = GS.stageOf(s), d = G.simDefAuto(B).def, c = BB.starsFor(s, B.placed, B.links), won = {};
  for (const m of modes) { const g = GS.stageIn(st, m !== 'ingenior'); won[m] = walks.every((w) => g.loads.every((l) => BP.runSim(d, { load: l, massK: g.massK * k, ...F.famOptsOf(m), ...(w ? { walk: true } : {}) }).result === 'won')); }
  return { cost: c.cost, parts: c.parts, stars: c.stars, over: c.cost > st.budget, won };
}
// høyeste massK bygget tåler i en fysikk (trinnvis)
export function maxLoad(s, B, mode = 'bro', loads = ['car'], list = [1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 17, 20, 25, 30, 40]) { const d = G.simDefAuto(B).def; let best = 0; for (const k of list) { if (!loads.every((l) => BP.runSim(d, { load: l, massK: k, ...F.famOptsOf(mode), walk: true }).result === 'won')) break; best = k; } return best; }
export { G, GS, BB };
