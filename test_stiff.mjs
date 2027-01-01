// node test_stiff.mjs: R297 (fra Rune: «fysikk, fysikk og fysikk»), stiv fysikk (prøve) i Byggeskolen. Med STIFF på får staver og ledd ekstra runder i løseren (build_phys.js),
// så et fagverk (trekanter) bøyer seg nesten ikke over et langt spenn, mens en flat rad henger. R309: på som standard (4 delsteg), bare i Familie/Bro; Ingeniør er som før.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js'), GP = await import('./grid_play.js');
const sites = JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', import.meta.url), 'utf8')).build.sites;
const build = (s, spec) => { const B = BL.createBuild(JSON.parse(JSON.stringify(s)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); if (!B.rg) return null; delete B.rg.maxRods; return GP.applySpec(B, spec).ok ? G.simDefAuto(B).def : null; };
assert.equal(BP.STIFF.on, true, 'R309: på som standard'); assert.equal(BP.STIFF.sub, 4, 'R309: 4 delsteg');
BP.setStiff(false);   // først: valget av og på
{ // valget: bare bygg i rutenettet i Byggeskolen
  const lab8 = sites.find((s) => s.id === 'lab8'), def = build(lab8, lab8.grid.solution);
  assert.equal(BP.solverOf(def).xb || 0, 0, 'av: ingen ekstra runder'); BP.setStiff(true);
  const fo = { fam: {} }; assert.ok(BP.solverOf(def, fo).xb > 0, 'på: ekstra runder i Byggeskolen (Familie/Bro)'); assert.ok(BP.solverOf({ ...def, site: { ...def.site, lab: undefined } }, fo).xb > 0, 'R315: på: vanlige rutenett-brett får også stiv løser'); assert.equal(BP.solverOf({ ...def, climb: undefined, site: { ...def.site, lab: undefined, grid: undefined } }, fo).xb || 0, 0, 'R315: klassisk bygging utenfor Byggeskolen (ikke rutenett) er som før');
  assert.equal(BP.solverOf(def).xb || 0, 0, 'R309: Ingeniør (uten opts.fam) er fysikken som før, også i Byggeskolen'); assert.equal(BP.solverOf(def).sub, BP.SUB);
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
for (const site of sites) { if (!site.grid?.solution) continue; const def = build(site, site.grid.solution); if (!def) continue; const stF = GS.stageIn(GS.stageOf(site), true), stE = GS.stageIn(GS.stageOf(site), false);   // R309: Ingeniør med sin egen last (famMassK gjelder bare Familie)
  for (const fam of [false, true]) { const st = fam ? stF : stE; for (const l of st.loads) { const r = BP.runSim(def, fam ? { load: l, massK: st.massK, ...F.famOpts(site), walk: true } : { load: l, massK: st.massK }); if (r.result !== 'won') bad.push(`${site.id} ${fam ? 'familie' : 'ingeniør'} ${l} (${r.reason})`); } } }
{ // sted 16 (langt spenn): en flat rad av tre ryker også med stiv fysikk
  const l16 = sites.find((q) => q.id === 'lab16'), st = GS.stageIn(GS.stageOf(l16), true), d = []; for (let i = 1; i < 8; i++) d.push([-7 + i * 1.75, 0]); const ix = (i) => (i === 0 ? 0 : i === 8 ? 1 : 1 + i);
  const def = build(l16, { nodes: d, rods: Array.from({ length: 8 }, (_, i) => [ix(i), ix(i + 1), 'wood']) });
  for (const fam of [false, true]) assert.equal(BP.runSim(def, fam ? { load: 'car', massK: st.massK, ...F.famOpts(l16), walk: true } : { load: 'car', massK: st.massK }).result, 'lost', 'sted 16: flat trebro ryker');
}
{ // R309 (fra Rune, sted 16 v2.389): «veldig spaghetti». Fagverket hans av tre (toppgurt i 3,5, gulv i 1,75-ruter, 20 staver) synker høyst 0,5 med figuren og høyst 1,0 med bilen, og kommer over
  const RUNE16 = 'TLM1.WzIsImxhYjE2IixbWy04NzUwLDBdLFsxNzUwLDBdLFstNTI1MCwwXSxbLTM1MDAsMF0sWy0xNzUwLDBdLFswLDBdLFszNTAwLDBdLFs1MjUwLDBdLFstNTI1MCwzNTAwXSxbLTE3NTAsMzUwMF0sWzE3NTAsMzUwMF0sWzUyNTAsMzUwMF0sWzE3NTAsMTA1MDBdXSxbWzIsMCwwXSxbMCw0LDBdLFs0LDUsMF0sWzUsNiwwXSxbNiw3LDBdLFs3LDMsMF0sWzMsOCwwXSxbOCw5LDBdLFs5LDEsMF0sWzEwLDExLDBdLFsxMSwxMiwwXSxbMTIsMTMsMF0sWzAsMTAsMF0sWzUsMTAsMF0sWzUsMTEsMF0sWzcsMTEsMF0sWzcsMTIsMF0sWzgsMTIsMF0sWzgsMTMsMF0sWzEsMTMsMF1dXQ.ntwo7i';
  const l16 = sites.find((q) => q.id === 'lab16'), B16 = BL.createBuild(JSON.parse(JSON.stringify(l16)), {}, []); B16.gridDeck = false; G.setMode(B16, 'grid');
  const r16 = G.gridImport(RUNE16, B16); assert.ok(r16 && r16.ok, 'Runes byggekode leses'); G.gApplyImport(B16, r16); const d16 = G.simDefAuto(B16).def, st16 = GS.stageIn(GS.stageOf(l16), true);
  const sag16 = (load) => { const sim = BP.createSim(d16, { load, massK: st16.massK, ...F.famOpts(l16), walk: true }); let lo = 0; while (sim.state.state === 'run' && sim.t < 40) { sim.step(); for (const q of sim.pose().parts) if (q.kind === 'chain' && !q.broken) for (const pt of q.pts) if (Math.abs(pt.u) < 6.5 && pt.v < lo) lo = pt.v; } return { res: sim.state.state, max: -lo }; };
  const fig = sag16('figure'), car = sag16('car'); console.log('Runes bro (sted 16): figur', fig.res, fig.max.toFixed(2), 'bil', car.res, car.max.toFixed(2));
  assert.equal(fig.res, 'won'); assert.ok(fig.max <= 0.5, `figuren: synker høyst 0,5 (${fig.max.toFixed(2)})`);
  assert.equal(car.res, 'won'); assert.ok(car.max <= 1.0, `bilen: synker høyst 1,0 (${car.max.toFixed(2)})`);
  BP.setStiff(false); const old = sag16('car'); BP.setStiff(true); assert.ok(old.max > 2 * car.max, `den gamle, myke fysikken (valget av) gir spaghetti: ${old.max.toFixed(2)}`);
}
BP.setStiff(false);
assert.deepEqual(bad, [], 'fasitene holder med stiv fysikk');
console.log('test_stiff ok');
