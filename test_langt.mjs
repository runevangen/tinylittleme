// R296 (fra Rune): node test_langt.mjs: sted 16 i Byggeskolen, Langt spenn (lab16, nøkkel `langt`). Målet er FYSIKK, ikke pris:
// over et spenn på 14 enheter (8 ruter, dobbelt så langt som sted 8) taper en flat bro fordi den bøyer seg for mye eller ryker, uansett hva den koster,
// mens en trekantbro (fagverk) holder. Budsjettet er romslig (over alle bygg som prøves her), så kostnaden er aldri grunnen til at en bro taper.
// Stedet har bare tre og tau (`grid.mats`): en flat stålbjelke er så stiv i fysikken at den holder for all last (se docs/NIVAER.md).
// Alt prøves i alle tre byggefysikkene (Bro, Familie, Ingeniør), både i gangfart (slik spillet kjører Byggeskolen) og i vanlig fart (slik testene måler).
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js'), GP = await import('./grid_play.js'), F = await import('./build_family.js'), BB = await import('./build_budget.js');
const lab = JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8'));
const site = lab.build.sites.find((s) => s.lab?.key === 'langt'), s8 = lab.build.sites.find((s) => s.lab?.key === 'materialer');
const W = 'wood';

// ---------- 1) stedet som data ----------
assert.ok(site, 'sted 16 finnes'); assert.equal(site.id, 'lab16'); assert.equal(site.lab.n, 16); assert.equal(site.lab.of, 16);
const a = G.mainAnchors(site), a8 = G.mainAnchors(s8), span = a[1].u - a[0].u;
assert.equal(span, 14, 'spennet er 14 enheter'); assert.equal(span, 2 * (a8[1].u - a8[0].u), 'dobbelt så langt som sted 8'); assert.equal(G.gridStep(site), 1.75, '8 ruter à 1,75');
assert.ok(span > G.MAX_LEN * 2, 'ingen to staver rekker over alene');
assert.deepEqual(site.grid.mats, ['wood', 'rope'], 'bare tre og tau (en stålbjelke holder for alt i fysikken)');
const st = GS.stageOf(site); assert.deepEqual(st.loads, ['car']); assert.ok(st.famMassK > st.massK, 'tyngre last i Bro/Familie (der tre er sterkere)');
assert.ok(site.lab.story?.key === 'langt' && site.grid.loseKey === 'lab.lose.langt', 'oppdrag og tapsmelding');

const mk = (spec) => { const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods; const r = GP.applySpec(B, spec); assert.ok(r.ok, JSON.stringify(r)); return B; };
const MODES = ['bro', 'familie', 'ingenior'];
const runAll = (B) => { const d = G.simDefAuto(B).def, out = []; for (const m of MODES) for (const walk of [true, false]) { const g = GS.stageIn(st, m !== 'ingenior'); for (const l of g.loads) { const r = BP.runSim(d, { load: l, massK: g.massK, ...F.famOptsOf(m), ...(walk ? { walk: true } : {}) }); out.push({ m, walk, res: r.result, why: r.reason }); } } return out; };
const costOf = (B) => BB.starsFor(site, B.placed, B.links).cost;
let maxCost = 0;

// ---------- 2) flate broer taper (brudd eller for mye bøy), billige og dyre ----------
// alle rette rader av tre mellom ankrene (alle delinger på rutenettet der ingen stav er lengre enn maks)
const xs = []; for (let x = a[0].u + 1.75; x < a[1].u - 1e-6; x += 1.75) xs.push(+x.toFixed(3));
let nRows = 0; const why = new Set();
for (let mask = 0; mask < (1 << xs.length); mask++) {
  const pts = xs.filter((_, i) => mask & (1 << i)), all = [a[0].u, ...pts, a[1].u]; if (all.some((x, i) => i && x - all[i - 1] > G.MAX_LEN)) continue;
  const rods = all.slice(1).map((_, i) => [i === 0 ? 0 : i + 1, i === all.length - 2 ? 1 : i + 2, W]);
  const B = mk({ nodes: pts.map((x) => [x, 0]), rods }); maxCost = Math.max(maxCost, costOf(B));
  for (const r of runAll(B)) { assert.equal(r.res, 'lost', `rett rad av tre ${JSON.stringify(all)} (${r.m}, gange ${r.walk}) skal tape`); why.add(r.why); }
  nRows++;
}
assert.ok(nRows >= 60, `alle delinger prøvd (${nRows})`);
// stiger: to rader med stolper mellom, uten diagonaler (firkanter): mye dyrere, men fortsatt ingen trekanter
const ladder = (pts, h) => { const all = [a[0].u, ...pts, a[1].u], n = all.length, nodes = [...pts.map((x) => [x, 0]), ...all.map((x) => [x, h])], bi = (i) => (i === 0 ? 0 : i === n - 1 ? 1 : i + 1), ti = (i) => n + i, rods = [];
  for (let i = 0; i < n - 1; i++) rods.push([bi(i), bi(i + 1), W], [ti(i), ti(i + 1), W]); for (let i = 0; i < n; i++) rods.push([bi(i), ti(i), W]); return { nodes, rods }; };
for (const pts of [[-1.75, 1.75], [-3.5, 0, 3.5], xs]) for (const h of [1.75, 3.5]) {
  const B = mk(ladder(pts, h)); maxCost = Math.max(maxCost, costOf(B));
  for (const r of runAll(B)) { assert.equal(r.res, 'lost', `stige uten diagonaler (${pts.length + 1} felt, ${h} høy, kostnad ${costOf(B)}; ${r.m}, gange ${r.walk}) skal tape`); why.add(r.why); }
}
assert.ok([...why].every((w) => w === 'fell' || w === 'stuck'), `de flate broene taper av brudd eller bøy, aldri av tid eller pris (${[...why]})`);

// ---------- 3) trekantbroen (fasit) holder i alle fysikkene, innenfor budsjettet ----------
const sol = site.grid.solution; assert.ok(sol, 'VIS LØSNING finnes'); const B = mk(sol), j = BB.starsFor(site, B.placed, B.links);
for (const r of runAll(B)) assert.equal(r.res, 'won', `fagverket holder (${r.m}, gange ${r.walk}): ${r.why}`);
assert.equal(j.stars, 3, `fasiten gir tre stjerner (kostnad ${j.cost}, ${j.parts} staver)`); assert.ok(j.cost <= st.budget);
// romslig budsjett: over fagverket og over den dyreste flate broen som prøves her, så prisen avgjør aldri
assert.ok(st.budget > j.cost && st.budget > maxCost, `budsjettet (${st.budget}) er over fagverket (${j.cost}) og den dyreste flate broen (${maxCost})`);
console.log(`test_langt: ok (${nRows} rette rader og 6 stiger taper av ${[...why].join('/')}, fagverket (kostnad ${j.cost}) holder, budsjett ${st.budget})`);
