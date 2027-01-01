// R451 (fra Rune): lik plankestyrke som i Verkstedet på alle 21 steder i Byggeskolen, og delene har hver sin rolle: fasiten holder, og med feil del på samme plass ryker broen.
// node test_roller.mjs [lab6 lab9 …]: bare disse stedene
import assert from 'node:assert/strict'; import { labSites, buildSpec, G, GS, BB } from './tools/lab_measure.mjs';
import { runSim } from './build_phys.js'; import { famOptsOf } from './build_family.js'; import { VERK } from './verk_logic.js';
const only = process.argv.slice(2), sites = labSites(), SWAP = { lab6: ['steel', 'wood'], lab7: ['steel', 'wood'], lab8: ['steel', 'wood'], lab9: ['steel', 'wood'], lab11: ['steel', 'wood'], lab12: ['steel', 'wood'], lab13: ['steel', 'wood'], lab14: ['steel', 'wood'], lab15: ['steel', 'wood'], lab16: ['steel', 'wood'], lab20: ['steel', 'wood'], lab10: ['cable', 'rope'], lab18: ['cable', 'rope'] };
const run = (s, spec) => { const st = GS.stageOf(s), B = buildSpec(s, spec), d = G.simDefAuto(B).def, c = BB.starsFor(s, B.placed, B.links); const rs = st.loads.map((load) => runSim(d, { load, massK: st.massK, ...famOptsOf('bro'), walk: true })); return { won: rs.every((r) => r.result === 'won'), hel: rs.every((r) => !r.breaks.length && !r.linkBreaks.length), cost: c.cost, stars: c.stars, n: B.rg.rods.length, st }; };
assert.ok(Object.keys(SWAP).length >= 5);
const bad = [];
for (const s of sites) {
  const r = s.grid.road; for (const k of ['wood', 'steel', 'sup']) assert.equal(r[k], VERK.road[k], `${s.id}: ${k} som i Verkstedet`);
  if (only.length && !only.includes(s.id)) continue;
  const f = run(s, s.grid.solution); if (!f.won || f.stars !== 3 || f.cost > f.st.budget || (f.st.maxRods && f.n > f.st.maxRods)) bad.push(`${s.id} fasit: holdt ${f.won}, ${f.stars} stjerner, pris ${f.cost} av ${f.st.budget}, ${f.n} deler`);
  if (!f.hel) bad.push(`${s.id}: fasiten kommer over, men noe ryker underveis (R454: den spillet viser fram skal holde hel)`);
  const w = SWAP[s.id]; if (!w) continue; for (const m of w) assert.ok(G.allowedMats(s).includes(m), `${s.id}: spilleren kan velge ${m}`);
  if (run(s, { ...s.grid.solution, rods: s.grid.solution.rods.map(([a, b, m]) => [a, b, m === w[0] ? w[1] : m]) }).won) bad.push(`${s.id}: holder også med ${w[1]} der det skal være ${w[0]}`);
}
assert.deepEqual(bad, []); console.log('roller: ok');
