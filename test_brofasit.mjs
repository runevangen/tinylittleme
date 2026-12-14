// node test_brofasit.mjs: fasitkontroll av fagverkfysikken (fra «Brofysikk – instruksjoner», trinn 3).
// To like staver fra hvert sitt anker til et felles toppunkt, bare egenvekt. I ro følger trykket i stavene en formel som kan regnes ut for hånd:
// vekten av begge halvstavene hviler på toppunktet, så trykket midt på staven er C = m·L / (2·sin v) (m = vekt per lengde, L = lengden, v = vinkelen mot vannrett).
// Vi kjenner ikke enheten på `nc`, så vi sjekker FORHOLDET mellom to høyder (samme materiale): C(h1)/C(h2) = (L1/sin v1)/(L2/sin v2). Toleranse 5 %.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js');
const lab = JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8')), s8 = lab.build.sites.find((s) => s.id === 'lab8');
const code = (n, r) => { const b = BL.toB64(JSON.stringify([2, 'lab8', n, r])); return BL.CODE_PREFIX + b + '.' + BL.fnv(b); };
const half = 3.5;   // ankrene på sted 8 står på ±3,5
const compression = (mat, h) => {
  const B = BL.createBuild(JSON.parse(JSON.stringify(s8)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods;
  const im = G.gridImport(code([[0, Math.round(h * 1000)]], [[0, 2, mat], [1, 2, mat]]), B); assert.ok(im && im.ok !== false, `toppunkt ${h} kan bygges`); G.gApplyImport(B, im);
  const sim = BP.createSim(G.simDefAuto(B).def, { hold: true, strength: 100 }); for (let i = 0; i < 300; i++) sim.step();
  const ax = sim.axial(); assert.equal(ax.length, 2); assert.ok(Math.abs(ax[0].nc - ax[1].nc) / ax[0].nc < 0.01, 'symmetrisk: like stort trykk i begge staver'); assert.ok(ax[0].nc > 1 && ax[0].nt < ax[0].nc / 50, 'i trykk (ikke strekk)');
  return ax[0].nc;
};
const fasit = (h) => { const L = Math.hypot(half, h); return L / (h / L); };   // L / sin v (m og faktor 1/2 går ut i forholdet)
let n = 0;
for (const mat of [0, 1]) {   // tre og stål
  const a = compression(mat, 1.75), b = compression(mat, 3.5), got = a / b, want = fasit(1.75) / fasit(3.5);
  assert.ok(Math.abs(got - want) / want < 0.05, `materiale ${mat}: forholdet ${got.toFixed(3)} skal være ${want.toFixed(3)} (±5 %)`); n++;
}
console.log(`brofasit: ok (${n} kontroller)`);
