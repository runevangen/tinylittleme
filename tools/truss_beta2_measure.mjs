// R335 (fra tester: Rune, «fagverket i BETA 2 holder ikke»): typiske fagverk slik en spiller tegner dem på sted 16 (BETA 2), med veibanen på (slik spillet starter et nytt bygg),
// stiv Familie/Bro-fysikk og lasten i rundene: stedets last (runde 1), STOR SEKK, KJEMPESEKK. Måler hva som ryker først (stav, ledd i en knute, feste mot kanten).
// Før R335 var lasten på sted 16 ×7 i Familie/Bro (famMassK 7: ×7, ×14, ×35); nå famMassK 5 (×5, ×10, ×25).
// node tools/truss_beta2_measure.mjs [--old] [--steel] [navn,navn] [k,k]   (node, ingen nettleser). --old = rundene som før R335 (famMassK 7). Brukes av test_truss_beta2.mjs.
// Runes eget bygg finnes ikke i rapportene ennå (byggekoden var tom); når det kommer, legg det inn som en rad i TRUSSES (koordinatene til stavene).
import fs from 'node:fs';
import { register } from 'node:module';
const here = new URL('..', import.meta.url);
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', here).href)},shortCircuit:true}; return n(s,c); }`));
const BL = await import(new URL('./build_logic.js', here)), G = await import(new URL('./grid_logic.js', here)), BP = await import(new URL('./build_phys.js', here)), F = await import(new URL('./build_family.js', here)), SK = await import(new URL('./build_sack_logic.js', here));
const S0 = JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', here), 'utf8')).build.sites.find((q) => q.id === 'lab16');
// stedet slik det er i spillet, med stål tillatt i tillegg (for å måle stål; sted 16 har bare blyant og snor i spillet) og uten budsjettgrense
export const site = () => { const s = JSON.parse(JSON.stringify(S0)); s.grid = { ...s.grid, mats: ['wood', 'steel', 'rope'], stage: { ...s.grid.stage, budget: 999 } }; delete s.grid.solution; return s; };
// lasten i hver runde i Familie/Bro: stedets famMassK ganger sekken (SACK.k)
export const OLD_FAM_K = 7;   // før R335
export const roundsOf = (fk) => SK.SACK.k.map((k, lv) => ({ lv, name: ['runde 1 (stedets last)', 'STOR SEKK', 'KJEMPESEKK', 'MONSTERSEKK'][lv], k: fk * k }));
export const ROUNDS = roundsOf(S0.grid.stage.famMassK);
const U = [-7, -5.25, -3.5, -1.75, 0, 1.75, 3.5, 5.25, 7], P = (i, h) => [U[i], h];   // rutenettet på sted 16 (steg 1,75), ankrene i ±7
// fagverk med toppgurt fra knute t0 til t1 i høyde h, loddstaver og skråstaver av typen diag; veibanen er bunngurten
function truss({ h = 1.75, top = [1, 7], diag = 'pratt', verts = true, endV = false } = {}) {
  const R = [], [t0, t1] = top;
  for (let i = t0; i < t1; i++) R.push([P(i, h), P(i + 1, h)]);
  if (endV) R.push([P(t0, 0), P(t0, h)], [P(t1, 0), P(t1, h)]); else R.push([P(t0 - 1, 0), P(t0, h)], [P(t1 + 1, 0), P(t1, h)]);
  if (verts) for (let i = t0 + (endV ? 1 : 0); i <= t1 - (endV ? 1 : 0); i++) R.push([P(i, 0), P(i, h)]);
  for (let i = t0; i < t1; i++) {
    const left = U[i] + U[i + 1] < 0;
    if (diag === 'pratt') R.push(left ? [P(i, h), P(i + 1, 0)] : [P(i, 0), P(i + 1, h)]);
    if (diag === 'howe') R.push(left ? [P(i, 0), P(i + 1, h)] : [P(i, h), P(i + 1, 0)]);
    if (diag === 'warren') R.push(i % 2 === 0 ? [P(i, 0), P(i + 1, h)] : [P(i, h), P(i + 1, 0)]);
  }
  return R;
}
// Warren uten loddstaver: trekanttopper i høyde h over knutene apex
function warren(h, apex) { const R = []; apex.forEach((a, j) => { R.push([P(a - 1, 0), P(a, h)], [P(a, h), P(a + 1, 0)]); if (j + 1 < apex.length) R.push([P(a, h), P(apex[j + 1], h)]); }); return R; }
export const TRUSSES = {
  prattLav: { name: 'Pratt, lav (1,75)', rods: truss() },
  prattHoy: { name: 'Pratt, høy (3,5)', rods: truss({ h: 3.5 }) },
  howeLav: { name: 'Howe, lav', rods: truss({ diag: 'howe' }) },
  warrenVLav: { name: 'Warren med loddstaver, lav', rods: truss({ diag: 'warren' }) },
  warrenVHoy: { name: 'Warren med loddstaver, høy', rods: truss({ diag: 'warren', h: 3.5 }) },
  prattEndeV: { name: 'Pratt med loddrette endestaver på ankrene', rods: truss({ top: [0, 8], endV: true }) },
  warrenLav: { name: 'Warren uten loddstaver, lav', rods: warren(1.75, [1, 3, 5, 7]) },
  warrenHoy: { name: 'Warren uten loddstaver, høy (som fasiten)', rods: warren(3.5, [1, 3, 5, 7]) },
};
export const FLAT = { name: 'bare veibanen (flat rad)', rods: [] };
// bygget: veibanen på (spillets standard), stavene lagt som spilleren tegner dem (en stav langs veibanen finnes fra før)
export function build(rods, mat = 'wood') {
  const B = BL.createBuild(site(), {}, []); B.gridDeck = true; G.setMode(B, 'grid'); delete B.rg.maxRods;
  const id = (u, v) => { const r = G.gAddNode(B, u, v); if (!r.ok) throw new Error(`knute ${u},${v}: ${r.why}`); return r.node.id; };
  for (const [[a, b], [c, d]] of rods) { const r = G.gAddRod(B, id(a, b), id(c, d), mat); if (!r.ok && r.why !== 'dup') throw new Error(`stav ${a},${b}-${c},${d}: ${r.why}`); }
  return G.simDefAuto(B).def;
}
const label = (e) => (e.type === 'linkbreak' ? (e.kind === 'hinge' ? 'ledd i en knute' : e.kind) + ` ${e.id}` : `${e.run ? 'rett rad bøyde seg' : { tear: 'strekk', crush: 'knust', buckle: 'knakk' }[e.mode] || 'bøyd'} ${e.id}${e.member ? ' (fagverksstav)' : ''}`) + ` ved u ${e.u.toFixed(1)} v ${e.v.toFixed(1)}`;
// én prøve med last k: holdt den, og hva røk først (null = ingenting)
export function trial(def, k) {
  const s = site(), sim = BP.createSim(def, { load: 'car', massK: k, ...F.famOpts(s), walk: true }), ev = [];
  while (sim.state.state === 'run' && sim.t < 40) { sim.step(); for (const e of sim.drain()) if (e.type === 'break' || e.type === 'linkbreak') ev.push(e); }
  const first = ev[0] || null, anchor = first && first.type === 'linkbreak' && Math.abs(Math.abs(first.u) - 7) < 0.6 && Math.abs(first.v) < 0.6;
  return { won: sim.state.state === 'won', first, firstText: first ? label(first) : '', anchor, members: sim.members().length };
}
export function measure(names = Object.keys(TRUSSES), ks = ROUNDS.slice(0, 3).map((r) => r.k), mat = 'wood') {   // ks: lastene (Tung sekk ganger k)
  const out = {};
  for (const n of [...names, 'flat']) { const def = build(n === 'flat' ? FLAT.rods : TRUSSES[n].rods, mat); out[n] = ks.map((k) => ({ k, ...trial(def, k) })); }
  return out;
}
if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--')), mat = process.argv.includes('--steel') ? 'steel' : 'wood';
  const R = process.argv.includes('--old') ? roundsOf(OLD_FAM_K) : ROUNDS, names = args[0] ? args[0].split(',') : undefined, ks = args[1] ? args[1].split(',').map(Number) : R.slice(0, 3).map((r) => r.k);
  console.log(`sted 16 (BETA 2), ${mat === 'steel' ? 'JERNLIST (stål)' : 'BLYANT (tre)'}, veibane på. Rundene${R === ROUNDS ? '' : ' (som før R335)'}: ${R.map((r) => `${r.name} ×${r.k}`).join(', ')}`);
  for (const [n, rs] of Object.entries(measure(names, ks, mat))) console.log(`${(n === 'flat' ? FLAT : TRUSSES[n]).name.padEnd(44)} ` + rs.map((r) => `×${r.k}: ${r.won ? 'holdt' : 'RØK'}${r.first ? ` [først: ${r.firstText}${r.anchor ? ', FESTE' : ''}]` : ''}`).join('  '));
}
