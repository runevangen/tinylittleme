// node test_stiff.mjs: R297 (fra Rune: «fysikk, fysikk og fysikk»), stiv fysikk (prøve) i Byggeskolen. Med STIFF på får staver og ledd ekstra runder i løseren (build_phys.js),
// så et fagverk (trekanter) bøyer seg nesten ikke over et langt spenn, mens en flat rad henger. Av som standard: da er alt som før (de andre testene).
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js'), GP = await import('./grid_play.js');
const sites = JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8')).build.sites;
const build = (s, spec) => { const B = BL.createBuild(JSON.parse(JSON.stringify(s)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); if (!B.rg) return null; delete B.rg.maxRods; return GP.applySpec(B, spec).ok ? G.simDefAuto(B).def : null; };
assert.equal(BP.STIFF.on, false, 'av som standard');
{ // valget: bare bygg i rutenettet i Byggeskolen
  const lab8 = sites.find((s) => s.id === 'lab8'), def = build(lab8, lab8.grid.solution);
  assert.equal(BP.solverOf(def).xb || 0, 0, 'av: ingen ekstra runder'); BP.setStiff(true);
  assert.ok(BP.solverOf(def).xb > 0, 'på: ekstra runder i Byggeskolen'); assert.equal(BP.solverOf({ ...def, site: { ...def.site, lab: undefined } }).xb || 0, 0, 'på: vanlige brett er som før');
  BP.setStiff(false);
}
// langt spenn (8 ruter à 1,75 på sted 8 sin form): fagverk mot flat rad, figur med sekk
const base = sites.find((s) => s.id === 'lab8'), N = 8, step = 1.75, A = N * step / 2, s = JSON.parse(JSON.stringify(base));
s.w = 2 * A + 13; s.anchors = [{ u: -A, v: 0 }, { u: A, v: 0 }]; s.deck = [{ u0: -A - 6, u1: -A }, { u0: A, u1: A + 6 }]; s.start = { u: -A - 4.5, v: 0 }; s.goal = { u: A + 4.5, v: 0 }; s.grid = { ...s.grid, extra: [], stage: { ...s.grid.stage, budget: 999 } }; delete s.grid.solution;
const deck = []; for (let i = 1; i < N; i++) deck.push([-A + i * step, 0]); const ix = (i) => (i === 0 ? 0 : i === N ? 1 : 1 + i);
const flat = { nodes: deck, rods: Array.from({ length: N }, (_, i) => [ix(i), ix(i + 1), 'steel']) };
const top = Array.from({ length: N }, (_, i) => [-A + (i + 0.5) * step, step]), T = (i) => 2 + (N - 1) + i, rods = [];
for (let i = 0; i < N; i++) { rods.push([ix(i), ix(i + 1), 'steel'], [ix(i), T(i), 'steel'], [T(i), ix(i + 1), 'steel']); if (i + 1 < N) rods.push([T(i), T(i + 1), 'steel']); }
const truss = { nodes: [...deck, ...top], rods };
const sag = (spec) => { const def = build(s, spec); const sim = BP.createSim(def, { load: 'figure', massK: s.grid.stage.massK, ...F.famOpts(s), walk: true }); let lo = 0, at1 = 0;
  while (sim.state.state === 'run' && sim.t < 40) { sim.step(); const p = sim.pose(); let m = 0; for (const q of p.parts) if (q.kind === 'chain' && !q.broken) for (const pt of q.pts) if (Math.abs(pt.u) < A - 0.5 && pt.v < m) m = pt.v; if (sim.t > 0.9 && sim.t < 1.0) at1 = m; lo = Math.min(lo, m); }
  return { res: sim.state.state, self: -at1, max: -lo }; };
BP.setStiff(true);
const f = sag(flat), t = sag(truss); console.log('stiv: flat stål', JSON.stringify(f), 'fagverk', JSON.stringify(t));
assert.equal(t.res, 'won', 'fagverket bærer figuren'); assert.ok(t.max < 0.4, 'fagverket bøyer seg lite: ' + t.max.toFixed(2)); assert.ok(f.max > 3 * t.max, 'en flat rad bøyer seg mye mer enn fagverket under figuren');
// alle fasitene i Byggeskolen holder også med stiv fysikk (Ingeniør og Familie)
const bad = [];
for (const site of sites) { if (!site.grid?.solution) continue; const def = build(site, site.grid.solution); if (!def) continue; const st = GS.stageIn(GS.stageOf(site), true);
  for (const fam of [false, true]) for (const l of st.loads) { const r = BP.runSim(def, fam ? { load: l, massK: st.massK, ...F.famOpts(site), walk: true } : { load: l, massK: st.massK }); if (r.result !== 'won') bad.push(`${site.id} ${fam ? 'familie' : 'ingeniør'} ${l} (${r.reason})`); } }
{ // sted 16 (langt spenn): en flat rad av tre ryker også med stiv fysikk
  const l16 = sites.find((q) => q.id === 'lab16'), st = GS.stageIn(GS.stageOf(l16), true), d = []; for (let i = 1; i < 8; i++) d.push([-7 + i * 1.75, 0]); const ix = (i) => (i === 0 ? 0 : i === 8 ? 1 : 1 + i);
  const def = build(l16, { nodes: d, rods: Array.from({ length: 8 }, (_, i) => [ix(i), ix(i + 1), 'wood']) });
  for (const fam of [false, true]) assert.equal(BP.runSim(def, fam ? { load: 'car', massK: st.massK, ...F.famOpts(l16), walk: true } : { load: 'car', massK: st.massK }).result, 'lost', 'sted 16: flat trebro ryker');
}
BP.setStiff(false);
assert.deepEqual(bad, [], 'fasitene holder med stiv fysikk');
console.log('test_stiff ok');
