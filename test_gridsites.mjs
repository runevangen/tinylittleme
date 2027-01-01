// R362 (fra Rune): de gamle byggestedene er rutenett-steder med mål, budsjett og prøvd fasit, og tiny går rett opp og over uten hopp.
// Dataene: tools/grid_sites.mjs. Her sjekkes hvert sted i levels/: fasiten kan bygges, består med alle lastene i begge byggefysikkene, gir tre stjerner, og kan gås i 3D-verdenen med stikka rett fram.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), GP = await import('./grid_play.js'), GS = await import('./grid_stage.js'), BP = await import('./build_phys.js');
const BW = await import('./build_world.js'), LH = await import('./labhint_logic.js'), UX = await import('./buildux_logic.js'), PH = await import('./physics.js'), { MOVE } = await import('./hero_move.js'), { GRID_SITES } = await import('./tools/grid_sites.mjs');
const lvl = (f) => JSON.parse(fs.readFileSync(new URL(`./levels/${f}.level.json`, import.meta.url), 'utf8'));

// 1) hvert byggested i hvert brett har rutenett med mål og fasit, og får den nye byggeskjermen: ingen gamle steder igjen
{
  const old = [], total = []; for (const f of fs.readdirSync(new URL('./levels/', import.meta.url)).filter((x) => x.endsWith('.level.json'))) { const id = f.replace('.level.json', ''); for (const s of lvl(id).build?.sites || []) { total.push(s.id); if (!G.siteHasGrid(s) || !GS.stageOf(s) || !UX.buxSite({ levelId: id, site: s })) old.push(`${id}/${s.id}`); } }
  assert.deepEqual(old, [], 'alle byggesteder har rutenett, oppdrag og ny byggeskjerm'); assert.ok(total.length >= 35, `fant ${total.length} steder`);
}
// 2) fasitene
for (const [key, d] of Object.entries(GRID_SITES)) {
  const [file, id] = key.split('/'), L = lvl(file), site = L.build.sites.find((s) => s.id === id), sol = LH.gridSolutionOf(site); assert.ok(sol, `${key}: har fasit`);
  assert.ok(sol.nodes.length === d.solution.nodes.length && sol.nodes.every((n, i) => n.every((v, k) => Math.abs(v - d.solution.nodes[i][k]) < 0.002)), `${key}: brettet har samme fasit som tools/grid_sites.mjs (kjør make_grid_sites og scene2level)`); assert.equal(site.stars, undefined, `${key}: ingen gamle stjernegrenser igjen`);
  const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); const ap = GP.applySpec(B, sol); assert.ok(ap.ok, `${key}: fasiten kan bygges (${ap.why || ''})`);
  const st = GS.stageOf(site), j = GS.judge(site, st, B.placed, B.links, { loadsDone: true }); assert.ok(j.passed && j.stars === 3, `${key}: innenfor budsjettet og tre stjerner (kostnad ${j.cost}/${st.budget}, ${j.stars} stjerner)`);
  const def = G.simDefAuto(B).def;
  for (const mode of F.modesFor(site)) for (const load of st.loads) { const r = BP.runSim(def, { load, massK: st.massK, ...F.famOptsOf(mode), walk: true }); assert.equal(r.result, 'won', `${key}: ${load} kommer over (${mode}: ${r.reason})`); assert.equal((r.breaks || []).length, 0, `${key}: ingen brudd (${mode}, ${load})`); }
  // 3) tiny går rett fram opp på bygget, over og av på den andre siden, uten hopp (spillets egen tråkkegrense)
  PH.applyPreset('mario'); PH.P.edgeGuard = PH.P.autoJump = false; PH.P.stepUp = MOVE.stepOverMax; PH.initBodies(L);
  for (const b of BW.buildSolids(B.site, BP.settledPlaced(G.simDef(B), F.famOpts(site)), { skip: new Set(G.loadPass(B)) })) L.boxes.push(b);
  const [a, b] = G.roadAnchors(site).slice().sort((p, q) => p.u - q.u), p = PH.newPlayer(site.x + a.u - 0.5, site.y + a.v + 0.05, site.z), idle = { mx: 0, mz: 0, jumpPressed: false, jumpHeld: false, grabPressed: false, grabHeld: false };
  let t = 0; for (; t < 600 && !(p.x > site.x + b.u - 0.35 && p.onGround); t++) PH.step(p, { ...idle, mx: 1 }, 1 / 60, L);
  assert.ok(p.x > site.x + b.u - 0.35 && Math.abs(p.y - site.y - b.v) < 0.7, `${key}: tiny går rett over uten hopp (kom til u=${(p.x - site.x).toFixed(1)}, v=${(p.y - site.y).toFixed(1)} etter ${(t / 60).toFixed(1)} s)`);
}
// 4) en gammel, løst bro overlever at BYGG åpnes og lukkes (uten å bygge noe nytt), og et nytt bygg erstatter den
{
  const site = lvl('trapp').build.sites[0], B = BL.createBuild(JSON.parse(JSON.stringify(site)), { k1: 'plank_m' }, ['k1']); B.placed = [{ id: 'k1', type: 'plank_m', u: 1, v: 1, rot: 0 }]; const sig = JSON.stringify(BL.serialize(B).placed);
  assert.equal(G.keepOldBridge(B), false, 'klassisk modus: ingenting å gjøre'); G.setMode(B, 'grid'); assert.equal(B.placed.length, 0);
  assert.ok(G.keepOldBridge(B)); assert.ok(!G.isGrid(B)); assert.equal(JSON.stringify(BL.serialize(B).placed), sig, 'den gamle broen er uendret');
  G.setMode(B, 'grid'); assert.ok(GP.applySpec(B, LH.gridSolutionOf(site)).ok); assert.equal(G.keepOldBridge(B), false, 'nytt bygg: det nye gjelder'); assert.ok(G.isGrid(B));
  const bj = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8'); assert.equal(bj.split('if (committed.has(active.id)) keepOldBridge(B);').length, 3, 'både ut av byggeskjermen og bytte av sted'); assert.match(bj, /solved\.has\(s\.id\) && keepOldBridge\(getB\(s\)\)/);
}
console.log(`gamle byggesteder på rutenett (R362): ok (${Object.keys(GRID_SITES).length} steder)`);
