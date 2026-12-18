// node test_boardfasit.mjs: R310 (fra Rune) fasit for alle de vanlige rutenett-brettene. Før fysikken rulles ut (R315) skal vi vite at hvert brett kan løses.
// Hvert av de 8 stedene har `grid.solution` (samme format som Bygglab), innenfor budsjettet og materialene, med trekanter der stedet krever fagverk og stål der det krever materiale.
// Fasiten kjøres med alle lastene stedet krever, både i Ingeniør (dagens fysikk på brettene) og i stiv Familie (FAM.scope = 'all' midlertidig, stiv løser som om stedet var et Bygglab-sted).
// Nedbøyningen logges. Spillet er uendret: på vanlige brett er det fortsatt Ingeniør, og VIS LØSNING vises ikke (det er R313).
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js'), GP = await import('./grid_play.js');
const LH = await import('./labhint_logic.js'), R2M = await import('./round2_logic.js'), { walkOf } = await import('./build_loads.js');

// de vanlige rutenett-brettene (brett-fil, sted) og fasiten de skal ha (data i round2_logic.js, scenene lages av tools/make_round2b.mjs, req_sites.mjs og make_variants.mjs)
const BOARDS = [['bro2', 'hylle2', R2M.R2.bro2.solution], ['kjokkenbro2', 'kjk2', R2M.R2.kjokkenbro2.solution], ['kjokken2', 'kjk6', R2M.R2.bro2.solution], ['stue', 'stue1', R2M.R2.bro2.solution],
  ['verksted', 'verksted1', R2M.R2.kjokkenbro2.solution], ['badebro', 'bad1', R2M.SOL40], ['barnerom2', 'barn2', R2M.SOL40], ['leke', 'leke1', R2M.SOL40]];
const siteOf = (f, id) => JSON.parse(fs.readFileSync(new URL(`./levels/${f}.level.json`, import.meta.url), 'utf8')).build.sites.find((s) => s.id === id);
const mkB = (site) => { const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); return B; };
// trekanter i fasiten (tre noder som alle er bundet sammen)
const triangles = (spec) => { const e = new Set(spec.rods.map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`))), has = (a, b) => e.has(a < b ? `${a}-${b}` : `${b}-${a}`), n = 2 + spec.nodes.length; let t = 0;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (has(a, b)) for (let c = b + 1; c < n; c++) if (has(a, c) && has(b, c)) t++; return t; };
// prøven slik runSim kjører den, men med største nedbøyning av stavene i spennet og antall brudd (deler og ledd)
function trial(def, opts, half) {
  const sim = BP.createSim(def, opts), maxT = BP.MAX_T / (walkOf(def, opts)?.k || 1); let lo = 0, broke = 0;
  while (sim.state.state === 'run' && sim.t < maxT + 0.001) { sim.step(); for (const e of sim.drain()) if (e.type === 'break' || e.type === 'linkbreak') broke++;
    for (const q of sim.pose().parts) if (q.kind === 'chain' && !q.broken) for (const p of q.pts) if (Math.abs(p.u) < half - 0.5 && p.v < lo) lo = p.v; }
  return { res: sim.state.state === 'won' ? 'won' : 'lost', reason: sim.state.reason, sag: -lo, broke };
}

assert.equal(F.FAM.scope, 'lab', 'Familie gjelder fortsatt bare Byggeskolen (utrulling er R315)');
assert.equal(BOARDS.length, 8);
const bad = [], log = [];
for (const [file, id, want] of BOARDS) {
  const site = siteOf(file, id); assert.ok(site, `${file}: fant ${id}`);
  const sol = LH.gridSolutionOf(site); assert.ok(sol, `${id}: har grid.solution (gyldig, samme format som Bygglab)`);
  assert.deepEqual(sol.nodes, want.nodes, `${id}: fasiten i brettet er den samme som i round2_logic.js (lag brettet på nytt med scene2level)`); assert.deepEqual(sol.rods, want.rods, `${id}: stavene som i round2_logic.js`);
  assert.ok(typeof sol.name === 'string' && sol.name.length > 3, `${id}: fasiten har navn`);
  // spillet er uendret: Ingeniør på vanlige brett, og ingen VIS LØSNING utenfor Byggeskolen
  assert.deepEqual(F.famOpts(site), {}, `${id}: vanlige brett bruker Ingeniør`); assert.equal(LH.hintAvailable({ lab: false, site, fails: 99, grid: true }), false, `${id}: VIS LØSNING vises ikke på vanlige brett (ennå)`);
  // bygget: kan legges, innenfor budsjett, materialer og krav
  const B = mkB(site), ap = GP.applySpec(B, sol); assert.ok(ap.ok, `${id}: fasiten kan bygges (${ap.why || ''})`);
  const st = GS.stageOf(site), j = GS.judge(site, st, B.placed, B.links, { loadsDone: true });
  assert.equal(j.over, false, `${id}: innenfor budsjettet (${j.cost} av ${st.budget})`);
  if (st.mats) for (const r of sol.rods) assert.ok(st.mats.includes(r[2]), `${id}: materialet ${r[2]} er lov her`);
  if (st.maxRods) assert.ok(sol.rods.length <= st.maxRods, `${id}: høyst ${st.maxRods} staver`);
  if (site.need === 'truss') assert.ok(triangles(sol) >= 2, `${id}: krever fagverk, fasiten har trekanter`);
  if (site.need === 'material') assert.ok(sol.rods.some((r) => r[2] === 'steel'), `${id}: krever stål, fasiten har stål`);
  const def = G.simDefAuto(B).def, half = Math.max(...site.anchors.map((a) => Math.abs(a.u)));
  // Ingeniør (dagens fysikk), slik spillet kjører prøven (tiny går)
  const stE = GS.stageIn(st, false), sE = [];
  for (const l of stE.loads) { const r = trial(def, { load: l, massK: stE.massK, walk: true }, half); sE.push(`${l} ${r.sag.toFixed(2)}`); if (r.res !== 'won' || r.broke) bad.push(`${id} ingeniør ${l} (${r.res} ${r.reason}, ${r.broke} brudd)`); }
  // stiv Familie: scope 'all' midlertidig, og løseren som på et Bygglab-sted
  F.setFamCfg({ scope: 'all' });
  try {
    const fo = F.famOpts(site), defL = { ...def, site: { ...def.site, lab: { stiff: true } } }; assert.ok(fo.fam, `${id}: Familie med scope 'all'`); assert.ok(BP.STIFF.on && BP.solverOf(defL, fo).xb > 0, `${id}: stiv løser`);
    const stF = GS.stageIn(st, true), sF = [];
    for (const l of stF.loads) { const r = trial(defL, { load: l, massK: stF.massK, ...fo, walk: true }, half); sF.push(`${l} ${r.sag.toFixed(2)}`); if (r.res !== 'won' || r.broke) bad.push(`${id} stiv familie ${l} (${r.res} ${r.reason}, ${r.broke} brudd)`); }
    log.push(`${id}: ${sol.rods.length} staver, kostnad ${j.cost}/${st.budget}, ${j.stars} stj · nedbøyning ingeniør [${sE.join(', ')}] · stiv familie [${sF.join(', ')}]`);
  } finally { F.setFamCfg({ scope: 'lab' }); }
}
for (const l of log) console.log('  ' + l);
assert.deepEqual(bad, [], 'fasitene består uten brudd i begge fysikkene');
assert.equal(F.FAM.scope, 'lab');
// fasit-hjelperen: Warren-bro over 12 enheter med felt på 4 = 3 felt, 2 noder i veien og 3 i toppen, 11 staver, alle i stål; i cm for scenene
{ const w = R2M.warrenSpec(6); assert.equal(w.nodes.length, 5); assert.equal(w.rods.length, 3 + 2 + 6); assert.equal(triangles(w), 5); assert.ok(w.rods.every((r) => r[2] === 'steel')); assert.equal(w.name, 'trekantbro av stål');
  assert.equal(R2M.warrenSpec(8).rods.length, 4 + 3 + 8); assert.deepEqual(R2M.solutionCm(w).nodes[0], [-10, 0]); assert.deepEqual(R2M.solutionCm(w).rods, w.rods); assert.equal(R2M.warrenSpec(6, { diag: 'wood' }).name, 'trekantbro');
  // 40 cm: Badebroens målte referanse (ref.grid)
  const bb = siteOf('badebro', 'bad1'); assert.deepEqual({ nodes: bb.ref.grid.nodes, rods: bb.ref.grid.rods }, { nodes: R2M.SOL40.nodes, rods: R2M.SOL40.rods }); }
console.log('test_boardfasit ok (8 vanlige rutenett-brett: fasit består i Ingeniør og stiv Familie)');
