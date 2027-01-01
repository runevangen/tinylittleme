// R330 (fra Rune, «Fysikk først»): trekanter skal bære som i virkeligheten. Mål fagverk (trekanter) mot flat bjelke av samme materiale, med stiv Familie/Bro-fysikk (standard).
// node tools/truss_beam_measure.mjs [--json] [--quick]   (node, ingen nettleser). Brukes av test_trussbeam.mjs.
// For hvert spenn og materiale: største last (Tung sekk ganger k) bygget bærer over, og hvor dypt stavene synker under en fast last (samme last for begge byggene).
// Byggene: «flat» = flat rad langs veien (billigst), «stige» = flat bjelke med topp- og bunnrad og loddrette staver uten skråstaver (rektangler, omtrent samme pris som fagverket),
// «fagverk» = trekanter (Warren på sted 16, fasiten; Pratt over 7 på sted 8).
import fs from 'node:fs';
import { register } from 'node:module';
const here = new URL('..', import.meta.url);
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', here).href)},shortCircuit:true}; return n(s,c); }`));
const F = await import(new URL('./build_family.js', here)), BL = await import(new URL('./build_logic.js', here)), G = await import(new URL('./grid_logic.js', here)), BP = await import(new URL('./build_phys.js', here)), GP = await import(new URL('./grid_play.js', here)), BM = await import(new URL('./build_materials.js', here));
const sites = JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', here), 'utf8')).build.sites;

// lasten: «Tung sekk» (car) ganger k. Stigen går høyere enn sekkene i spillet, så stål også får et tall.
export const MULTS = [0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 14, 17, 20, 24, 28, 34, 40, 48, 56, 68, 80, 96, 112, 136, 160, 192, 224, 272, 320];
export const MATS = ['wood', 'steel'];   // tre-staven heter BLYANT i Familie/Bro (samme materiale): «tre» og «blyant» er det samme i rutenettet
// alle materialer tillatt (sted 16 har bare tre og tau i spillet), ubegrenset budsjett, ingen fasit
export const site = (id) => { const s = JSON.parse(JSON.stringify(sites.find((q) => q.id === id))); s.grid = { ...s.grid, mats: ['wood', 'steel', 'rope'], stage: { ...s.grid.stage, budget: 999 } }; delete s.grid.solution; return s; };
export function build(s, spec, mat) {
  const B = BL.createBuild(JSON.parse(JSON.stringify(s)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); if (!B.rg) return null; delete B.rg.maxRods;
  return GP.applySpec(B, { nodes: spec.nodes, rods: spec.rods.map(([a, b]) => [a, b, mat]) }).ok ? G.simDefAuto(B).def : null;
}
const row = (us, v) => us.map((u) => [u, v]);
// indeksene: 0 og 1 er ankrene (venstre, høyre), nodes starter på 2
function ladderSpec(us, h) {   // us: knutene mellom ankrene langs veien; toppraden rett over hver knute og over ankrene
  const n = us.length, A = Math.abs(us[0] - (us[1] - us[0]));
  const nodes = [...row(us, 0), ...row([-A, ...us, A], h)], top = (i) => 2 + n + i, rods = [];
  const bot = [0, ...us.map((_, i) => 2 + i), 1];
  for (let i = 0; i + 1 < bot.length; i++) rods.push([bot[i], bot[i + 1]]);
  for (let i = 0; i + 1 < n + 2; i++) rods.push([top(i), top(i + 1)]);
  for (let i = 0; i < n + 2; i++) rods.push([bot[i], top(i)]);
  return { nodes, rods };
}
function flatSpec(us) { const bot = [0, ...us.map((_, i) => 2 + i), 1], rods = []; for (let i = 0; i + 1 < bot.length; i++) rods.push([bot[i], bot[i + 1]]); return { nodes: row(us, 0), rods }; }
function prattSpec(us, h) {   // Pratt: ladder + skråstaver mot midten
  const L = ladderSpec(us, h), n = us.length, top = (i) => 2 + n + i, bot = [0, ...us.map((_, i) => 2 + i), 1], mid = (n + 1) / 2;
  for (let i = 0; i + 1 < n + 2; i++) L.rods.push(i < mid ? [bot[i], top(i + 1)] : [top(i), bot[i + 1]]);
  return L;
}
const U7 = [-1.75, 0, 1.75], U14 = [-5.25, -3.5, -1.75, 0, 1.75, 3.5, 5.25];
const warren = (() => { const s = sites.find((q) => q.id === 'lab16').grid.solution; return { nodes: s.nodes, rods: s.rods.map(([a, b]) => [a, b]) }; })();
export const SPANS = {
  long: { site: 'lab16', name: 'langt spenn 14 (sted 16)', builds: { flat: flatSpec(U14), stige: ladderSpec(U14, 1.75), fagverk: warren } },
  mid: { site: 'lab8', name: 'middels spenn 7 (sted 8)', builds: { flat: flatSpec(U7), stige: ladderSpec(U7, 1.75), fagverk: prattSpec(U7, 1.75) } },
};
export function cost(s, spec, mat) { const at = (i) => (i === 0 ? s.anchors[0] : i === 1 ? s.anchors[1] : { u: spec.nodes[i - 2][0], v: spec.nodes[i - 2][1] }); return spec.rods.reduce((t, [a, b]) => { const A = at(a), B = at(b); return t + BM.rodPrice(mat, Math.hypot(A.u - B.u, A.v - B.v)); }, 0); }

// én prøve: Tung sekk med vekt k (gangfart som i spillet); sag = dypeste punkt på stavene mellom festene (enheter under veien)
export function trial(def, s, k, load = 'car') {
  const sim = BP.createSim(def, { load, massK: k, ...F.famOpts(s), walk: true }), A = Math.abs(s.anchors[0].u) - 0.3; let lo = 0;
  while (sim.state.state === 'run' && sim.t < 40) { sim.step(); for (const q of sim.pose().parts) if (q.kind === 'chain' && !q.broken) for (const pt of q.pts) if (Math.abs(pt.u) < A && pt.v < lo) lo = pt.v; }
  return { won: sim.state.state === 'won', sag: +(-lo).toFixed(3) };
}
// største k (av MULTS, nedenfra uten hull)
export function capacity(def, s, mults = MULTS) { let best = 0; for (const k of mults) { if (!trial(def, s, k).won) break; best = k; } return best; }
// nedbøyningen måles under samme last for alle byggene: den tyngste lasten den flate raden bærer (så alle står), minst x0.5
export function measure(spans = Object.keys(SPANS), mats = MATS) {
  const out = {};
  for (const sp of spans) {
    const S = SPANS[sp], s = site(S.site); out[sp] = { name: S.name };
    for (const m of mats) {
      const defs = Object.fromEntries(Object.entries(S.builds).map(([bn, spec]) => [bn, build(s, spec, m)])), q = (out[sp][m] = {});
      for (const [bn, def] of Object.entries(defs)) q[bn] = def ? { cost: cost(s, S.builds[bn], m), rods: S.builds[bn].rods.length, max: capacity(def, s) } : null;
      const kSag = Math.max(0.5, q.flat?.max || 0);
      for (const [bn, def] of Object.entries(defs)) if (def) { const one = trial(def, s, kSag); Object.assign(q[bn], { sag: one.sag, sagK: kSag, sagWon: one.won }); }
    }
  }
  return out;
}
export function report(r) {
  const lines = [];
  for (const [sp, q] of Object.entries(r)) for (const m of MATS) if (q[m]) {
    const f = q[m];
    lines.push(`${q.name} ${{ wood: 'BLYANT/tre', steel: 'JERNLIST/stål' }[m]}: ` + Object.entries(f).map(([bn, x]) => (x ? `${bn} (pris ${x.cost}) bærer x${x.max}, synker ${x.sag}${x.sagWon ? '' : ' (ryker)'} under x${x.sagK}` : `${bn} -`)).join(' | ')
      + (f.fagverk && f.flat ? `  => fagverk/flat ${(f.fagverk.max / Math.max(0.25, f.flat.max)).toFixed(1)}x last` : '') + (f.fagverk && f.stige ? `, fagverk/stige ${(f.fagverk.max / Math.max(0.25, f.stige.max)).toFixed(1)}x last` : ''));
  }
  return lines.join('\n');
}
if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) {
  if (process.argv.includes('--old')) { BM.setRunBeamCfg({ on: false }); console.log('(fysikken som før R330)'); }
  const r = measure();
  console.log(process.argv.includes('--json') ? JSON.stringify(r, null, 1) : report(r));
}
