// node test_boardfasit.mjs: R310 (fra Rune) fasit for alle de vanlige rutenett-brettene. Før fysikken rulles ut (R315) skal vi vite at hvert brett kan løses.
// Hvert av de 8 stedene har `grid.solution` (samme format som Bygglab), innenfor budsjettet og materialene, med trekanter der stedet krever fagverk og stål der det krever materiale.
// Fasiten kjøres med alle lastene stedet krever, både i Ingeniør (valg i ⚙) og i stiv Familie. R315: stiv Familie/Bro er standard på alle brobrett (FAM.scope = 'all', stiv løser på alle rutenett-steder).
// Nedbøyningen logges. VIS LØSNING vises ikke utenfor Byggeskolen (det er R313).
import { KLASSISK, klassiskText } from './testdata/klassisk.mjs';   // R362
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js'), GP = await import('./grid_play.js');
const RO = await import('./build_roles.js'), LH = await import('./labhint_logic.js'), R2M = await import('./round2_logic.js'), { walkOf } = await import('./build_loads.js');

// de vanlige rutenett-brettene (brett-fil, sted) og fasiten de skal ha (data i round2_logic.js, scenene lages av tools/make_round2b.mjs, req_sites.mjs og make_variants.mjs)
// R428: fem av stedene har de nye gapene fra Byggeskolen; fasiten der er skolens (kjøkkenet speilvendt)
const school = (key, m = 1) => { const s = JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', import.meta.url), 'utf8')).build.sites.find((q) => q.lab?.key === key).grid.solution; return { nodes: s.nodes.map(([u, v]) => [m * u || 0, v]), rods: s.rods }; };
const BOARDS = [['bro2', 'hylle2', R2M.R2.bro2.solution], ['kjokkenbro2', 'kjk2', R2M.R2.kjokkenbro2.solution], ['kjokken2', 'kjk6_enside', school('enside', -1)], ['stue', 'stue_oy', school('oy')],
  ['verksted', 'verksted_skjev', school('skjev')], ['badebro', 'badebro_stang', school('stang')], ['barnerom2', 'barn2', R2M.SOL40], ['leke', 'leke_taarn', school('taarn')]];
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

assert.equal(F.FAM.scope, 'all', 'R315: Familie gjelder alle brett som standard');
assert.equal(BOARDS.length, 8);
// R428: i Ingeniør (valg i ⚙) holder skolens fasit på øya og stangen selv om en støtte ryker; rommet skal oppføre seg likt som skolen, verken bedre eller dårligere
const labBroke = {}; for (const [id, key] of [['stue_oy', 'oy'], ['badebro_stang', 'stang']]) { const s = JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', import.meta.url), 'utf8')).build.sites.find((q) => q.lab?.key === key), B = mkB(s), st = GS.stageIn(GS.stageOf(s), false); assert.ok(GP.applySpec(B, s.grid.solution).ok); labBroke[id] = trial(G.simDefAuto(B).def, { load: st.loads[0], massK: st.massK, walk: true }, 6).broke; assert.ok(labBroke[id] <= 2, `${id}: ${labBroke[id]}`); }
const bad = [], log = [];
for (const [file, id, want] of BOARDS) {
  const site = siteOf(file, id); assert.ok(site, `${file}: fant ${id}`);
  const sol = LH.gridSolutionOf(site); assert.ok(sol, `${id}: har grid.solution (gyldig, samme format som Bygglab)`);
  assert.deepEqual(sol.nodes, want.nodes, `${id}: fasiten i brettet er den samme som i round2_logic.js (lag brettet på nytt med scene2level)`); assert.deepEqual(sol.rods, want.rods, `${id}: stavene som i round2_logic.js`);
  assert.ok(typeof sol.name === 'string' && sol.name.length > 3, `${id}: fasiten har navn`);
  // R315: Familie/Bro på vanlige brett som standard, Ingeniør bare som valg; ingen VIS LØSNING utenfor Byggeskolen
  assert.ok(F.famOpts(site).fam, `${id}: vanlige brett bruker Familie som standard (R315)`); F.setFamCfg({ scope: 'lab' }); assert.deepEqual(F.famOpts(site), {}, `${id}: scope 'lab' gir den gamle oppførselen`); F.setFamCfg({ scope: 'all' });
  F.setFamCfg({ mode: 'ingenior' }); assert.deepEqual(F.famOpts(site), {}, `${id}: Ingeniør i ⚙ gir dagens fysikk`); F.setFamCfg({ mode: F.FAM_DEF.mode }); assert.equal(LH.hintAvailable({ lab: false, site, fails: 99, grid: true }), false, `${id}: VIS LØSNING vises ikke på vanlige brett (ennå)`);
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
  for (const l of stE.loads) { const r = trial(def, { load: l, massK: stE.massK, walk: true }, half); sE.push(`${l} ${r.sag.toFixed(2)}`); if (r.res !== 'won' || r.broke !== (labBroke[id] || 0)) bad.push(`${id} ingeniør ${l} (${r.res} ${r.reason}, ${r.broke} brudd)`); }
  // stiv Familie (standard fra R315): stedet selv gir stiv løser, uten å late som det er et Bygglab-sted
  {
    const fo = F.famOpts(site), defL = def; assert.ok(fo.fam, `${id}: Familie som standard`); assert.ok(BP.STIFF.on && BP.solverOf(defL, fo).xb > 0, `${id}: stiv løser på det vanlige brettet (R315)`);
    BP.setStiff(false); assert.equal(BP.solverOf(defL, fo).xb || 0, 0, `${id}: «Stiv fysikk» av gir den gamle løseren`); BP.setStiff(true);
    const stF = GS.stageIn(st, true), sF = [];
    for (const l of stF.loads) { const r = trial(defL, { load: l, massK: stF.massK, ...fo, walk: true }, half); sF.push(`${l} ${r.sag.toFixed(2)}`); if (r.res !== 'won' || r.broke) bad.push(`${id} stiv familie ${l} (${r.res} ${r.reason}, ${r.broke} brudd)`); }
    log.push(`${id}: ${sol.rods.length} staver, kostnad ${j.cost}/${st.budget}, ${j.stars} stj · nedbøyning ingeniør [${sE.join(', ')}] · stiv familie [${sF.join(', ')}]`);
  }
}
// R315: de klassiske stedene på vanlige brett (bro1, kjokken1, barn1, trapp1, trapp2a, kjokk1, vippe1, vippe2a, bad2, kontroll) får også Familie som standard.
// Referansebygget (`ref`, det VIS MEG legger ut, R313) skal bestå i begge fysikkene, med tiny som går (som i spillet) og uten. trapp2a fikk rampene litt flyttet (R315): de lette plankene i Familie sklei ned.
for (const f of fs.readdirSync(new URL('./levels/', import.meta.url))) { if (!f.endsWith('.level.json')) continue; const L = JSON.parse(fs.readFileSync(new URL(`./levels/${f}`, import.meta.url), 'utf8')); for (const s of L.build?.sites || []) assert.ok(s.grid, `${f} ${s.id}: alle steder i spillet har rutenett (R362, fasitene prøves i test_gridsites.mjs)`); }
{ const classic = [];
  for (const f of KLASSISK) { const L = JSON.parse(klassiskText(f));
    for (const site of L.build?.sites || []) { if (site.grid || !site.ref?.placed?.length) continue; classic.push(`${f.replace('.level.json', '')}/${site.id}`); assert.equal(F.famModeFor(site), 'familie', `${site.id}: Familie som standard (R315)`);
      const defs = [{ site, placed: site.ref.placed, links: site.ref.links || [] }, RO.classicDef(site, site.ref.placed, site.ref.links || [])];   // uten og med rollene (spillet bruker rollene)
      for (const load of site.loads || [undefined]) for (const walk of [true, false]) for (const [m, o] of [['familie', F.famOpts(site)], ['ingeniør', {}]]) for (const def of defs) { const r = BP.runSim(def, { load, walk, ...o }); if (r.result !== 'won' || r.breaks.length) bad.push(`${site.id} klassisk ${m} ${load || 'figur'}${walk ? ' (går)' : ''}: ${r.result} ${r.reason || ''}`); } } }
  assert.ok(classic.length >= 10 && classic.some((c) => c.endsWith('/trapp2a')), `klassiske steder: ${classic.join(', ')}`); log.push(`klassiske steder (ref i Familie og Ingeniør): ${classic.join(', ')}`); }
for (const l of log) console.log('  ' + l);
assert.deepEqual(bad, [], 'fasitene består uten brudd i begge fysikkene');
assert.equal(F.FAM.scope, 'all');
// fasit-hjelperen: Warren-bro over 12 enheter med felt på 4 = 3 felt, 2 noder i veien og 3 i toppen, 11 staver, alle i stål; i cm for scenene
{ const w = R2M.warrenSpec(6); assert.equal(w.nodes.length, 5); assert.equal(w.rods.length, 3 + 2 + 6); assert.equal(triangles(w), 5); assert.ok(w.rods.every((r) => r[2] === 'steel')); assert.equal(w.name, 'trekantbro av stål');
  assert.equal(R2M.warrenSpec(8).rods.length, 4 + 3 + 8); assert.deepEqual(R2M.solutionCm(w).nodes[0], [-10, 0]); assert.deepEqual(R2M.solutionCm(w).rods, w.rods); assert.equal(R2M.warrenSpec(6, { diag: 'wood' }).name, 'trekantbro');
  // 40 cm: Nivå 5s målte referanse (ref.grid)
  const bb = siteOf('barnerom2', 'barn2'); assert.deepEqual({ nodes: bb.ref.grid.nodes, rods: bb.ref.grid.rods }, { nodes: R2M.SOL40.nodes, rods: R2M.SOL40.rods }); }
console.log('test_boardfasit ok (8 vanlige rutenett-brett: fasit består i Ingeniør og stiv Familie, som er standard fra R315)');
