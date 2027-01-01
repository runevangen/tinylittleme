// R442 (fra Rune): i Verkstedet holder ikke en flat rad planker monstersekken; teknikkene (støtter, trekanter, tau, fjær, trinse) gjør det. Fra R452 gjelder det alle byggesteder.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VERK, verkSites } from './verk_logic.js';
import { createBuild } from './build_logic.js';
import { setMode, gAddRod, gSetKind, simDefAuto } from './grid_logic.js';
import { createSim } from './build_phys.js';
import { famOpts } from './build_family.js';
import { whyBroke } from './build_stress.js';
import { SACK } from './build_sack_logic.js';

for (const f of fs.readdirSync('levels').filter((q) => q.endsWith('.level.json')))   /* R452: skolen, rommene og Verkstedet har lik styrke. Steder uten rutenett-oppgave (klassiske og `grid.play`) har ingen tall i fila */
  for (const s of JSON.parse(fs.readFileSync('levels/' + f, 'utf8')).build?.sites || []) if (s.grid?.solution) assert.deepEqual(s.grid.road, VERK.road, `${f} ${s.id}: lik styrke`);
const rom = JSON.parse(fs.readFileSync('tools/ref/bygglab_rom.level.json', 'utf8')).build.sites;
const lab = JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')).build.sites, S = verkSites(lab), w = 'wood', MON = SACK.k.at(-1); for (const s of S) assert.deepEqual(s.grid.road, VERK.road);
function gaa(site, rods, kinds, massK) {
  const B = createBuild(site, {}, []); setMode(B, 'grid'); const G = B.rg, at = ([u, v]) => { const n = G.nodes.find((q) => Math.abs(q.u - u) < 0.01 && Math.abs(q.v - v) < 0.01); if (n) return n.id; const id = 'kn' + G.n++; G.nodes.push({ id, u, v }); return id; };
  for (const [a, b, m] of rods) assert.ok(gAddRod(B, at(a), at(b), m).ok); for (const [p, k] of kinds) assert.ok(gSetKind(B, at(p), k)); const sim = createSim(simDefAuto(B).def, { load: 'figure', walk: true, ...famOpts(site), massK }); let n = 0; while (sim.state.state === 'run' && n++ < 60 * 30) sim.step(); return sim.state.state === 'won';
}
const vei = (h, d, m = w) => Array.from({ length: Math.round(2 * h / d) }, (_, i) => [[-h + i * d, 0], [-h + (i + 1) * d, 0], m]), h = 4.5, d = 2.25, M = S[1], side = (f) => [-1, 1].flatMap(f);
const taarn = side((k) => [[[k * h, 0], [k * h, d], w], [[k * h, d], [k * h, 2 * d], w], [[k * h, d], [k * (h + d), 0], w], [[k * (h + d), 0], [k * (h + d), d], w], [[k * (h + d), d], [k * h, 2 * d], w], [[k * d, 0], [k * h, 2 * d], 'rope']]), under = (m) => side((k) => [[[k * d, -3.5], [k * d, 0], m]]);
for (const [s, a, b] of [[S[0], 3.5, 1.75], [S[1], 4.5, 2.25], [S[2], 7, 1.75]]) { for (const l of [0, 1]) assert.ok(gaa(s, vei(a, b), [], SACK.k[l]), `${s.id}: lett å komme i gang (sekk ${l})`); for (const m of [w, 'steel']) assert.ok(!gaa(s, vei(a, b, m), [], MON), `${s.id}: bare ${m} holder ikke monstersekken`); }
const teknikk = { støtter: [under(w), []], fjær: [under('spring'), []], tau: [taarn, []], trekanter: [[[[-d, d], [0, d], w], [[0, d], [d, d], w], ...side((k) => [[[k * h, 0], [k * d, d], w], [[k * d, d], [k * d, 0], w], [[k * d, d], [0, 0], w]]), [[0, 0], [0, d], w]], []], 'trinse og lodd': [[...taarn, ...side((k) => [[[k * h, 2 * d], [k * (h + d), 2 * d], 'rope']])], side((k) => [[[k * h, 2 * d], 'wheel'], [[k * (h + d), 2 * d], 'load']])] };
for (const [n, [rods, kinds]] of Object.entries(teknikk)) assert.ok(gaa(M, [...vei(h, d), ...rods], kinds, MON), `${n} holder monstersekken`);
assert.ok(!gaa(M, [...vei(h, d), ...[-d, 0, d].map((u) => [[u, 0], [u, d], w])], [], MON), 'løse pinner er ikke støtte');
assert.ok(gaa(rom.find((s) => s.id === 'lab13'), vei(h, d), [], MON), 'steder uten disse tallene er som før');
const brudd = [{ kind: 'tear', id: 'st3', t: 1, u: 0, v: 0 }]; assert.equal(whyBroke(brudd, true).key, 'build.why.roadtear', 'rådet er en støtte'); assert.equal(whyBroke(brudd).key, 'build.why.tear', 'andre steder som før');
console.log('teknikk ok');
