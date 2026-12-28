// node test_steelcalm.mjs: R329 (fra Rune, «Fysikk først»): stålbroen roligere i selve fysikken (ikke bare tegningen som i R295).
// Med stiv løser dempes farten til kulene i hele stålstaver (build_materials.js STEEL_CALM, build_phys.js). Målingen før/etter: node tools/steel_calm.mjs.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const T = await import('./tools/steel_calm.mjs');   // registrerer three-oppslaget
const BM = await import('./build_materials.js'), BP = await import('./build_phys.js'), F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), GP = await import('./grid_play.js'), GS = await import('./grid_stage.js'), LH = await import('./labhint_logic.js'), SK = await import('./build_sack_logic.js');
const read = (f) => fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8');

// 1) verdiene
assert.deepEqual({ ...BM.STEEL_CALM }, { on: true, keep: 0.1 }, 'standard: på, 10 % av farten igjen etter 1 s');
BM.setSteelCalmCfg({ keep: 0 }); BM.setSteelCalmCfg({ keep: 'x' }); BM.setSteelCalmCfg({ keep: 2 }); assert.equal(BM.STEEL_CALM.keep, 0.1, 'ugyldige verdier forkastes');
BM.setSteelCalmCfg({ keep: 0.5, on: false }); assert.deepEqual({ ...BM.STEEL_CALM }, { on: false, keep: 0.5 }); BM.resetSteelCalmCfg(); assert.deepEqual({ ...BM.STEEL_CALM }, { ...BM.STEEL_CALM_DEF });
const h4 = BP.DT / 4, h2 = BP.DT / 2;
assert.ok(Math.abs(BM.steelCalmSub(h4) ** 240 - 0.1) < 1e-9, 'keep er farten som er igjen etter 1 s (240 delsteg à 1/240 s)');
assert.ok(Math.abs(BM.steelCalmSub(h4) ** 4 - BM.steelCalmSub(h2) ** 2) < 1e-12, 'samme demping per bilde med 4 og 2 delsteg');
assert.equal(BM.steelCalmSub(h4, { on: false, keep: 0.1 }), 1, 'av: ingen demping'); assert.equal(BM.steelCalmSub(h4, { on: true, keep: 1 }), 1, 'keep 1: ingen demping');

// 2) svingningene etter at lasten er i mål og den frie svingningen mens lasten er på broen minst halvert, og broen raskt i ro (sted 8, sted 16 med stål-fagverk, Kjøkkenbroen runde 2), uten å endre utfallet
const cs = T.cases(), pick = (id) => cs.find((c) => c.id === id), log = [];
for (const [id, sack] of [['lab8', 2], ['lab16 stål', 1], ['lab16 stål', 2], ['kjk2', 2]]) {
  const c = pick(id), st = GS.stageIn(GS.stageOf(c.site), true), mk = st.massK * sack;
  BM.setSteelCalmCfg({ on: false }); const a = T.measure(c.site, c.spec, 'car', mk); BM.resetSteelCalmCfg(); const b = T.measure(c.site, c.spec, 'car', mk);
  log.push(`${id} sekk×${sack}: etter mål ${a.amp.toFixed(4)} -> ${b.amp.toFixed(4)}, ro etter ${a.calm} -> ${b.calm} s, nedbøyning ${a.sag.toFixed(2)} -> ${b.sag.toFixed(2)}`);
  assert.equal(b.res, a.res, `${id}: samme utfall`); assert.equal(b.res, 'won');
  assert.ok(b.amp <= 0.5 * a.amp, `${id} sekk×${sack}: svingningen etter mål minst halvert (${a.amp} -> ${b.amp})`);
  assert.ok(b.calm <= 0.8, `${id} sekk×${sack}: i ro innen 0,8 s etter mål (${b.calm} s)`);
  assert.ok(Math.abs(b.sag - a.sag) < 0.1, `${id}: nedbøyningen er nesten den samme (stålet blir ikke sterkere): ${a.sag} -> ${b.sag}`);
  // mens lasten er på broen: jit/bead er for det meste tvunget av lasten (tiny spretter, hjulene ruller over kulene), ikke svingning. Gulvet (nesten overdempet stål) viser det;
  // den frie svingningen over gulvet skal minst halveres (eller være under 10 % av gulvet, altså ikke synlig)
  const f = T.measureFloor(c.site, c.spec, 'car', mk), fa = T.freeOf(a, f), fb = T.freeOf(b, f);
  log.push(`  på broen ${a.jit.toFixed(4)} -> ${b.jit.toFixed(4)} (tvunget gulv ${f.jit.toFixed(4)}), fri svingning ${fa.jit.toFixed(4)} -> ${fb.jit.toFixed(4)}, fri kule-risting ${fa.bead.toFixed(5)} -> ${fb.bead.toFixed(5)}`);
  assert.ok(f.jit >= 0.6 * a.jit, `${id} sekk×${sack}: svingningen på broen er for det meste tvunget av lasten (${f.jit} av ${a.jit})`);
  assert.ok(fb.jit <= Math.max(0.5 * fa.jit, 0.1 * f.jit), `${id} sekk×${sack}: fri svingning på broen minst halvert (${fa.jit} -> ${fb.jit})`);
  assert.ok(fb.bead <= Math.max(0.5 * fa.bead, 0.1 * f.bead), `${id} sekk×${sack}: fri risting i stålkulene minst halvert (${fa.bead} -> ${fb.bead})`);
}
console.log('  ' + log.join('\n  '));

// 3) fasitene: samme utfall med og uten stålro, med stedets laster og sekk-trinn 1 (STOR), og trinn 0 i Byggeskolen (vanlige brett: trinn 0 i test_boardfasit.mjs). R329-målingen: på trinn 2 (KJEMPE, ×5) bar hylle2/kjk6/stue1 (samme fasit) med ett brudd før og ryker nå; den bar heller ikke ×4,5 eller ×5,5 før, så grensen er den samme (tilfeldig på kanten), se node tools/steel_calm.mjs
const files = ['bygglab', 'barnerom2', 'bro2', 'kjokkenbro2'] /* R428: de fire stedene i spillet som har stål; Stuen, Verkstedet og Badebroen bygges i tre og tau nå */, changed = []; let n = 0;
for (const f of files) for (const site of JSON.parse(read(`levels/${f}.level.json`)).build.sites) {
  const sol = site.grid && LH.gridSolutionOf(site); if (!sol || !sol.rods.some((r) => r[2] === 'steel')) continue;
  const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); if (B.rg) delete B.rg.maxRods; if (!GP.applySpec(B, sol).ok) continue;
  const def = G.simDefAuto(B).def, st = GS.stageIn(GS.stageOf(site), true);
  for (const l of st.loads) for (const lv of [0, 1]) { if (lv === 0 && !site.lab) continue; const o = { load: l, massK: st.massK * SK.sackK(lv), ...F.famOpts(site), walk: true };
    BM.setSteelCalmCfg({ on: false }); const a = BP.runSim(def, o); BM.resetSteelCalmCfg(); const b = BP.runSim(def, o); n++;
    if (a.result !== b.result) changed.push(`${site.id} ${l} sekk ${lv}: ${a.result} -> ${b.result}`); }
  // Ingeniør (uten Familie) er helt uendret
  const e = { load: st.loads[0], massK: GS.stageOf(site).massK }; BM.setSteelCalmCfg({ on: false }); const a = BP.runSim(def, e); BM.resetSteelCalmCfg(); const b = BP.runSim(def, e);
  assert.deepEqual([b.result, b.t, b.figure], [a.result, a.t, a.figure], `${site.id}: Ingeniør er nøyaktig som før`);
}
assert.ok(n >= 12, 'nok prøver: ' + n); assert.deepEqual(changed, [], 'ingen fasit endrer utfall');

// 4) bare stive løsere (Familie/Bro i rutenett) og bare hele staver; ⚙ og logg
const phys = read('build_phys.js'), main = read('main.js');
assert.ok(/const SCALM = XB > 0 \? steelCalmSub\(DT \/ NSUB\) : 1/.test(phys), 'bare med stiv løser');
assert.ok(/p\.sc && !bodies\[p\.b\]\.broken && !bodies\[p\.b\]\.frozen/.test(phys), 'brukne og fallende biter dempes ikke');
for (const id of ['steelcalm', 'steelkeep']) { assert.ok(new RegExp(`(fl|rg)\\('${id}', 'admin'`).test(main), `${id} i SETTINGS (admin)`); assert.ok(read('settings_text.js').includes(id + ':'), `${id}: tekst`); }
assert.ok(/setSteelCalmCfg\(\{ on: store\.get\('tlm\.steelcalm'/.test(main) && /logEv\('bygg', `R329 stålro/.test(main), 'verdiene settes ved oppstart og logges');
assert.ok(/steelcalm/.test(read('docs/INNSTILLINGER.md')), 'docs/INNSTILLINGER.md');
console.log('stålet roligere i fysikken (R329) grønn');
