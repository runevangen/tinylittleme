// node tools/steel_calm.mjs [--json]: R329 måling av stålbroer i stiv Familie/Bro-fysikk (build_phys.js): svingning og nedbøyning.
// For hvert bygg (sted 8, sted 16 med stål-fagverk, vanlige brett) og hver last (stedets egen og med sekk ×2) kjøres prøven og
//  sag    største nedbøyning av stavene i spennet (enheter)
//  bead   stålkulene som rister: avstanden fra hver kule til linjen mellom stavens ender, RMS rundt et glidende snitt over 0,07 s (enheter)
//  jit    svingning mens lasten er på spennet: RMS av stålkula i midten rundt et glidende snitt over 0,25 s (enheter)
//  amp    det samme de 3 s etter at lasten er i mål (enheter)
//  calm   hvor lenge etter mål midten er mer enn 0,01 fra der den ender (s; 3 = svinger fortsatt etter 3 s)
// jit og bead er for det meste ikke svingning, men bevegelse lasten tvinger fram (tiny/sekken spretter på dekket og hjulene ruller over kulene). Bevis: med nesten overdempet stål
// (FLOOR_KEEP: 1 % av farten igjen etter 1 s, ingen fri svingning kan overleve det) er jit og bead nesten de samme (floor). Den frie svingningen på broen er derfor det som ligger over gulvet:
//  free = jit - floor.jit (og bead - floor.bead). Det er den stålroen kan ta; den tvungne delen er lastens egen sprett (R331 glatter den i 3D-filmen).
// Samme tall brukes i test_steelcalm.mjs (målingen før og etter står i CHANGELOG).
import fs from 'node:fs';
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('../lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const F = await import('../build_family.js'), BL = await import('../build_logic.js'), G = await import('../grid_logic.js'), BP = await import('../build_phys.js'), GS = await import('../grid_stage.js'), GP = await import('../grid_play.js');
const BM = await import('../build_materials.js'), R2M = await import('../round2_logic.js'), { walkOf } = await import('../build_loads.js');

const lv = (f) => JSON.parse(fs.readFileSync(new URL(f === 'bygglab' ? './ref/bygglab_rom.level.json' : `../levels/${f}.level.json`, import.meta.url), 'utf8')).build.sites;
const mkDef = (site, spec) => { const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); if (!B.rg) return null; delete B.rg.maxRods; return GP.applySpec(B, spec).ok ? G.simDefAuto(B).def : null; };
// stål-fagverk over 8 ruter à 1,75 (sted 16 sitt spenn, ankre i ±7)
export function steelTruss(N = 8, step = 1.75) {
  const A = N * step / 2, deck = []; for (let i = 1; i < N; i++) deck.push([-A + i * step, 0]); const ix = (i) => (i === 0 ? 0 : i === N ? 1 : 1 + i);
  const top = Array.from({ length: N }, (_, i) => [-A + (i + 0.5) * step, step]), T = (i) => 2 + (N - 1) + i, rods = [];
  for (let i = 0; i < N; i++) { rods.push([ix(i), ix(i + 1), 'steel'], [ix(i), T(i), 'steel'], [T(i), ix(i + 1), 'steel']); if (i + 1 < N) rods.push([T(i), T(i + 1), 'steel']); }
  return { nodes: [...deck, ...top], rods };
}
export function cases() {
  const lab = lv('bygglab'), l8 = lab.find((s) => s.id === 'lab8'), l16 = lab.find((s) => s.id === 'lab16'), s16 = JSON.parse(JSON.stringify(l16)); s16.grid.stage = { ...s16.grid.stage, budget: 999, famMassK: 7 }; delete s16.grid.mats;   /* R335: sted 16 har nå lasten ×5; stålroen er målt og kalibrert med ×7 (R329), så målingen beholder den */   // sted 16 tillater bare tre og tau: stålet måles på samme spenn
  // R452: målingen gjelder selve stålet i fysikken, så stålbroene fra runde 2 prøves som de ble kalibrert (R329): vanlig styrke og den gamle lasten
  const site = (f, id, massK) => { const s = lv(f).find((q) => q.id === id); delete s.grid.road; s.grid.stage = { ...s.grid.stage, massK, budget: 999 }; return s; };
  return [
    { id: 'lab8', site: l8, spec: l8.grid.solution },
    { id: 'lab16 stål', site: s16, spec: steelTruss() },
    { id: 'hylle2', site: site('bro2', 'hylle2', 18), spec: R2M.warrenSpec(6) },   // R428: Stuen og Verkstedet er bygd uten stål nå; de samme stålbroene måles på Hyllebroen og Kjøkkenbroen runde 2
    { id: 'kjk2', site: site('kjokkenbro2', 'kjk2', 11), spec: R2M.warrenSpec(8) },
    { id: 'barn2', site: site('barnerom2', 'barn2', 28), spec: R2M.SOL40 },
  ];
}
// en prøve; fortsetter 3 s etter mål for å se hvordan broen faller til ro. Følger én stålkule: den som ligger nærmest midten av spennet i dekkshøyde etter 1 s.
// hf(xs) = RMS av utslaget rundt et glidende snitt over 0,25 s (svingningen, ikke den langsomme nedbøyningen)
const hf = (xs, win = 15) => { if (xs.length < win * 2) return 0; let s = 0, n = 0; for (let i = win; i < xs.length - win; i++) { let m = 0; for (let j = i - win; j <= i + win; j++) m += xs[j]; m /= 2 * win + 1; s += (xs[i] - m) ** 2; n++; } return Math.sqrt(s / n); };
export function measure(site, spec, load, massK) {
  const def = mkDef(site, spec); if (!def) return null;
  const opts = { load, massK, ...F.famOpts(site), walk: true }, sim = BP.createSim(def, opts), maxT = BP.MAX_T / (walkOf(def, opts)?.k || 1);
  const xs = def.site?.anchors?.map((a) => a.u) || [-5, 5], u0 = Math.min(...xs), u1 = Math.max(...xs), mid = (u0 + u1) / 2, half = (u1 - u0) / 2;
  let lo = 0, wonT = -1, key = null; const on = [], after = [], bead = new Map();
  while (sim.t < maxT + 3.001) {
    if (sim.state.state !== 'run') { if (sim.state.state === 'won' && wonT < 0) wonT = sim.t; if (sim.state.state === 'lost') break; if (sim.t - wonT > 3) break; sim.state.state = 'run'; }
    sim.step(); sim.drain(); const parts = sim.pose().parts;
    for (const q of parts) if (q.kind === 'chain' && !q.broken) for (const p of q.pts) if (Math.abs(p.u - mid) < half - 0.5 && p.v < lo) lo = p.v;
    if (sim.t >= 1) for (const q of parts) if (q.kind === 'chain' && !q.broken && /^rod_steel_/.test(q.type) && q.pts.length > 2) { // kulene i staven: avstand fra linjen mellom endene (staven som rister)
      const a = q.pts[0], b = q.pts[q.pts.length - 1], dx = b.u - a.u, dy = b.v - a.v, L = Math.hypot(dx, dy) || 1;
      for (let i = 1; i < q.pts.length - 1; i++) { const k = q.id + ':' + i; if (!bead.has(k)) bead.set(k, []); bead.get(k).push(((q.pts[i].u - a.u) * dy - (q.pts[i].v - a.v) * dx) / L); } }
    if (!key && sim.t >= 1) { let bd = 1e9; for (const q of parts) if (q.kind === 'chain' && /^rod_steel_/.test(q.type)) q.pts.forEach((p, i) => { const d = Math.abs(p.u - mid) + Math.abs(p.v) * 0.5; if (d < bd) { bd = d; key = [q.id, i]; } }); }
    if (!key) continue; const q = parts.find((x) => x.id === key[0]); if (!q || q.broken) continue; const v = q.pts[key[1]].v;
    const fu = sim.pose().figure.u; if (wonT < 0 && fu > u0 && fu < u1) on.push(v); else if (wonT >= 0) after.push({ t: sim.t - wonT, v });
  }
  const res = wonT >= 0 ? 'won' : 'lost'; let calm = 0; const end = after.length ? after.slice(-30).reduce((s, m) => s + m.v, 0) / Math.min(30, after.length) : 0;
  for (const m of after) if (Math.abs(m.v - end) > 0.01) calm = m.t;
  let bs = 0, bn = 0; for (const xs of bead.values()) { bs += hf(xs, 4) ** 2; bn++; }
  return { res, bead: +(bn ? Math.sqrt(bs / bn) : 0).toFixed(5), sag: +(-lo).toFixed(3), jit: +hf(on).toFixed(4), amp: +hf(after.map((m) => m.v)).toFixed(4), calm: +calm.toFixed(2) };
}
// det tvungne gulvet: samme prøve med nesten overdempet stål
export const FLOOR_KEEP = 0.01;
export function measureFloor(site, spec, load, massK) { BM.setSteelCalmCfg({ on: true, keep: FLOOR_KEEP }); try { return measure(site, spec, load, massK); } finally { BM.resetSteelCalmCfg(); } }
export const freeOf = (m, floor) => ({ jit: +Math.max(0, m.jit - floor.jit).toFixed(4), bead: +Math.max(0, m.bead - floor.bead).toFixed(5) });
// før = STEEL_CALM av (som før R329), etter = standard, floor = det tvungne gulvet (FLOOR_KEEP)
export function measureAll({ before = true } = {}) {
  const out = [];
  for (const c of cases()) { const st = GS.stageIn(GS.stageOf(c.site), true), load = st.loads.includes('car') ? 'car' : st.loads[0];
    for (const sack of [1, 2]) { const row = { id: c.id, load, sack };
      if (before) { BM.setSteelCalmCfg({ on: false }); row.before = measure(c.site, c.spec, load, st.massK * sack); BM.resetSteelCalmCfg(); }
      row.after = measure(c.site, c.spec, load, st.massK * sack); row.floor = measureFloor(c.site, c.spec, load, st.massK * sack); out.push(row); } }
  return out;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = measureAll();
  const f = (m) => `${m.res.padEnd(4)} nedbøyning ${m.sag.toFixed(2)}  svinger på broen ${m.jit.toFixed(4)}  etter mål ${m.amp.toFixed(4)}  ro etter ${m.calm.toFixed(2)} s  kuler ${m.bead.toFixed(4)}`;
  if (process.argv.includes('--json')) console.log(JSON.stringify(rows));
  else for (const r of rows) { console.log(`${r.id} (${r.load}, sekk ×${r.sack})`); console.log('  før   ' + f(r.before)); console.log('  etter ' + f(r.after)); console.log('  gulv  ' + f(r.floor) + '  (tvunget av lasten, stål nesten overdempet)');
    const a = freeOf(r.before, r.floor), b = freeOf(r.after, r.floor); console.log(`  fri svingning på broen ${a.jit.toFixed(4)} -> ${b.jit.toFixed(4)}  fri kule-risting ${a.bead.toFixed(5)} -> ${b.bead.toFixed(5)}`); }
}
