// R323: mål hvor mye en blyantbro (BLYANT = tre-stav i rutenettet) tåler mot JERNLIST (stål) og SNOR (tau), med stiv Familie/Bro-fysikk (standard fra R315).
// node tools/pencil_measure.mjs [--json] [--old]   (--old: blyanten som før R323, PENCIL = 1)   (kjøres i node, ingen nettleser). Brukes også av test_pencil.mjs (measure()).
// For hvert bygg og materiale: største last (testfiguren, «Liten sekk» = 1) broen bærer over, som ganger figurens vekt, og hvor mye den synker med figuren.
// Sekkene: STOR SEKK = 2, KJEMPESEKK = 5, MONSTERSEKK = 12 (build_sack_logic.js).
import fs from 'node:fs';
import { register } from 'node:module';
const here = new URL('..', import.meta.url);
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', here).href)},shortCircuit:true}; return n(s,c); }`));
const F = await import(new URL('./build_family.js', here)), BL = await import(new URL('./build_logic.js', here)), G = await import(new URL('./grid_logic.js', here)), BP = await import(new URL('./build_phys.js', here)), GP = await import(new URL('./grid_play.js', here)), GS = await import(new URL('./grid_stage.js', here));
const sites = JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', here), 'utf8')).build.sites;

export const MULTS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 17, 20, 24, 28, 34, 40];   // lasten: «Tung sekk» (car, 14 figurvekter) ganger k (STAGE.massMax = 40)
const site = (id, budget = 999) => { const s = JSON.parse(JSON.stringify(sites.find((q) => q.id === id))); s.grid = { ...s.grid, stage: { ...s.grid.stage, budget } }; delete s.grid.solution; return s; };
function build(s, spec) { const B = BL.createBuild(JSON.parse(JSON.stringify(s)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); if (!B.rg) return null; delete B.rg.maxRods; return GP.applySpec(B, spec).ok ? G.simDefAuto(B).def : null; }
const swap = (spec, m) => ({ nodes: spec.nodes, rods: spec.rods.map(([a, b]) => [a, b, m]) });

// byggene: span 7 (sted 8), span 5 (sted 4) og langt spenn 14 (sted 16)
export const BUILDS = {
  // fornuftige bygg
  kingpost7: { site: 'lab8', name: 'kongestolpe (trekanter) over 7', good: true, spec: { nodes: [[-1.75, 0], [0, 0], [1.75, 0], [0, 1.75]], rods: [[0, 2], [2, 3], [3, 4], [4, 1], [0, 5], [5, 1], [5, 3]] } },
  truss7: { site: 'lab8', name: 'fagverk (4 trekanter) over 7', good: true, spec: { nodes: [[-1.75, 0], [0, 0], [1.75, 0], [-1.75, 1.75], [0, 1.75], [1.75, 1.75]], rods: [[0, 2], [2, 3], [3, 4], [4, 1], [0, 5], [5, 2], [5, 6], [6, 3], [6, 7], [7, 4], [7, 1], [2, 6], [4, 6]] } },
  warren14: { site: 'lab16', name: 'trekantbro (Warren) over 14, sted 16', good: true, spec: null },
  // dårlige bygg: flate rader uten støtte
  beam7: { site: 'lab8', name: 'flat rad (4 staver) over 7', good: false, spec: { nodes: [[-1.75, 0], [0, 0], [1.75, 0]], rods: [[0, 2], [2, 3], [3, 4], [4, 1]] } },
  beam14: { site: 'lab16', name: 'flat rad (8 staver) over 14, sted 16', good: false, spec: { nodes: [-5.25, -3.5, -1.75, 0, 1.75, 3.5, 5.25].map((u) => [u, 0]), rods: Array.from({ length: 8 }, (_, i) => [i === 0 ? 0 : i + 1, i === 7 ? 1 : i + 2]) } },
  long5: { site: 'lab4', name: 'én lang stav over 5, uten støtte', good: false, spec: { nodes: [], rods: [[0, 1]] } },
  long7: { site: 'lab8', name: 'to lange staver over 7, uten støtte', good: false, spec: { nodes: [[0, 0]], rods: [[0, 2], [2, 1]] } },
};
BUILDS.warren14.spec = (() => { const s = sites.find((q) => q.id === 'lab16').grid.solution; return { nodes: s.nodes, rods: s.rods.map(([a, b]) => [a, b]) }; })();

// én prøve med lasten (standard Tung sekk) som veier k ganger vanlig; gir { won, sag } (sag = dypeste punkt på stavene mellom festene under prøven)
export function trial(def, s, k, load = 'car') {
  const sim = BP.createSim(def, { load, massK: k, ...F.famOpts(s), walk: true }), A = Math.abs(s.anchors[0].u) - 0.3; let lo = 0;
  while (sim.state.state === 'run' && sim.t < 40) { sim.step(); for (const q of sim.pose().parts) if (q.kind === 'chain' && !q.broken) for (const pt of q.pts) if (Math.abs(pt.u) < A && pt.v < lo) lo = pt.v; }
  return { won: sim.state.state === 'won', sag: +(-lo).toFixed(3) };
}
// største k (av MULTS, nedenfra uten hull) broen bærer
export function capacity(def, s) { let best = 0; for (const k of MULTS) { if (!trial(def, s, k).won) break; best = k; } return best; }

export function measure(ids = Object.keys(BUILDS), mats = ['wood', 'steel', 'rope']) {
  const out = {};
  for (const id of ids) {
    const b = BUILDS[id], s = site(b.site); out[id] = { name: b.name, good: b.good };
    for (const m of mats) { const def = build(s, swap(b.spec, m)); if (!def) { out[id][m] = null; continue; } const one = trial(def, s, 1, 'figure'); out[id][m] = { max: capacity(def, s), sag1: one.won ? one.sag : null }; }
  }
  return out;
}
// sekk-stigen slik spillet kjører den (build.js): stedets egne laster med stedets vekt (Familie: famMassK) ganger SACK.k. Gir høyeste trinn alle lastene kom over (0 = bare stedets prøve, -1 = ikke engang den).
export const SACK_K = [1, 2, 5, 12];
export function ladder(id, mat = null) {
  const s0 = sites.find((q) => q.id === id), sol = s0.grid.solution, s = site(id), st = GS.stageIn(GS.stageOf(s0), true);
  const spec = mat ? swap(sol, mat) : sol, def = build(s, spec); if (!def) return null; let best = -1;
  for (let lv = 0; lv < SACK_K.length; lv++) { const ok = st.loads.every((l) => trial(def, s, st.massK * SACK_K[lv], l).won); if (!ok) break; best = lv; }
  return best;
}
export const WOOD_SITES = ['lab4', 'lab5', 'lab6', 'lab9', 'lab10', 'lab16'];

if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) {
  if (process.argv.includes('--old')) { const BM = await import(new URL('./build_materials.js', here)); BM.setPencilCfg({ comp: 1, tens: 1, bend: 1 }); console.log('(blyanten som før R323)'); }
  const r = measure();
  if (process.argv.includes('--json')) console.log(JSON.stringify(r, null, 1));
  else for (const [id, q] of Object.entries(r)) console.log(id.padEnd(10), q.name.padEnd(40), ['wood', 'steel', 'rope'].map((m) => `${{ wood: 'BLYANT', steel: 'JERNLIST', rope: 'SNOR' }[m]} ${q[m] ? `x${q[m].max} (figur synker ${q[m].sag1 ?? '-'})` : '-'}`).join('  '));
  const names = ['stedets last', 'STOR SEKK', 'KJEMPESEKK', 'MONSTERSEKK'], nm = (lv) => (lv == null ? '- (stedet har ikke stål)' : lv < 0 ? 'ryker' : names[lv]);
  for (const id of WOOD_SITES) console.log(`sekk-stige ${id} (fasit av tre/blyant): ${nm(ladder(id))}   samme bygg i JERNLIST: ${nm(ladder(id, 'steel'))}`);
}
