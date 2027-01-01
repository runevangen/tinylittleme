// node test_pencil.mjs: R323 (fra Rune, etter R315): BLYANT (tre-stav i rutenettet) tåler mer med stiv Familie/Bro-fysikk (PENCIL i build_materials.js, brukt i build_phys.js).
// Holder blyanten på det nye nivået: en fornuftig blyantbro (trekanter) bærer mer enn før og minst STOR SEKK på stedene med blyant-fasit, mens dårlige bygg (flat rad, lang stav uten støtte)
// fortsatt ryker, og rekkefølgen JERNLIST > BLYANT > SNOR holder. Måletallene: node tools/pencil_measure.mjs (og --old for før).
import fs from 'node:fs';
import assert from 'node:assert/strict';
const M = await import('./tools/pencil_measure.mjs');   // registrerer three-oppslaget
const BM = await import('./build_materials.js'), BP = await import('./build_phys.js'), F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), GP = await import('./grid_play.js');
const read = (f) => fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const sites = JSON.parse(read('tools/ref/bygglab_rom.level.json')).build.sites;

// 1) tallene og valgene
assert.deepEqual({ ...BM.PENCIL_DEF }, { comp: 2.2, tens: 1.2, bend: 1.2 }, 'blyanten: trykk/knekk mest, strekk og bøy litt');
assert.ok(BM.PENCIL_DEF.comp > BM.PENCIL_DEF.tens && BM.PENCIL_DEF.tens > 1 && BM.PENCIL_DEF.bend > 1);
BM.setPencilCfg({ comp: 99, tens: 'x', bend: 0.1 }); assert.deepEqual({ ...BM.PENCIL }, { ...BM.PENCIL_DEF }, 'ugyldige verdier forkastes');
BM.setPencilCfg({ comp: 1.5 }); assert.equal(BM.PENCIL.comp, 1.5); BM.resetPencilCfg(); assert.deepEqual({ ...BM.PENCIL }, { ...BM.PENCIL_DEF });
// sterkere enn før, men fortsatt svakere enn stål per stav (strekk, trykk og knekk)
{ const w = BM.GRID_MAT.wood, s = BM.GRID_MAT.steel, P = BM.PENCIL_DEF;
  assert.ok(w.st * P.tens < s.st && w.sc * P.comp < s.sc && w.E * P.comp < s.E && w.mcap * P.bend < s.mcap, 'JERNLIST tåler mer enn BLYANT i alt'); }

// 2) bare stiv Familie/Bro: Ingeniør og «Stiv fysikk» av er som før
const site = (id) => { const s = JSON.parse(JSON.stringify(sites.find((q) => q.id === id))); s.grid = { ...s.grid, stage: { ...s.grid.stage, budget: 999 } }; delete s.grid.solution; return s; };
const defOf = (s, spec, mat) => { const B = BL.createBuild(JSON.parse(JSON.stringify(s)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods; assert.ok(GP.applySpec(B, { nodes: spec.nodes, rods: spec.rods.map(([a, b]) => [a, b, mat]) }).ok); return G.simDefAuto(B).def; };
const s8 = site('lab8'), king = defOf(s8, M.BUILDS.kingpost7.spec, 'wood');
assert.ok(BP.solverOf(king, F.famOpts(s8)).pen, 'stiv løser i Familie/Bro: blyanten tåler mer'); assert.equal(BP.solverOf(king, {}).pen, undefined, 'Ingeniør: uendret');
BP.setStiff(false); assert.equal(BP.solverOf(king, F.famOpts(s8)).pen, undefined, 'stiv fysikk av: uendret'); BP.setStiff(true);

// 3) nivået: tung sekk (bil) ganger k på kongestolpen av blyant over 7 (sted 8)
const won = (def, s, k) => M.trial(def, s, k).won;
assert.equal(won(king, s8, 12), true, 'kongestolpe av blyant bærer bil ×12 (før R323: ryker over ×10)');
BM.setPencilCfg({ comp: 1, tens: 1, bend: 1 }); assert.equal(won(king, s8, 12), false, 'med blyanten som før ryker den på ×12'); BM.resetPencilCfg();
assert.equal(won(king, s8, 24), false, 'men ikke uendelig sterk (×24 ryker)');
// rekkefølgen: JERNLIST > BLYANT > SNOR
assert.equal(won(defOf(s8, M.BUILDS.kingpost7.spec, 'steel'), s8, 24), true, 'samme bygg i JERNLIST bærer ×24');
assert.equal(won(defOf(s8, M.BUILDS.kingpost7.spec, 'rope'), s8, 1), false, 'i SNOR holder det ikke (bare strekk)');
// dårlige bygg ryker fortsatt: flat rad og lange staver uten støtte
for (const id of ['long7', 'beam7']) { const b = M.BUILDS[id], s = site(b.site); assert.equal(won(defOf(s, b.spec, 'wood'), s, 4), false, `${b.name}: ryker på ×4`); }
{ const b = M.BUILDS.long5, s = site(b.site); assert.equal(won(defOf(s, b.spec, 'wood'), s, 6), false, `${b.name}: ryker på ×6`); }

// 4) sekk-stigen på stedene med blyant-fasit: minst STOR SEKK (før: sted 4 og sted 16 bare stedets last)
for (const id of ['lab4', 'lab16']) assert.ok(M.ladder(id) >= 1, `${id}: blyant-fasiten bærer STOR SEKK`);
assert.deepEqual(M.WOOD_SITES, ['lab4', 'lab5', 'lab6', 'lab9', 'lab10', 'lab16']);

// 5) innstillinger, logg, tekster og dokumentasjon
const main = read('main.js');
for (const id of ['pencilcomp', 'pencilten', 'pencilbend']) { assert.ok(new RegExp(`rg\\('${id}', 'admin'`).test(main), `${id} i SETTINGS (admin)`); assert.ok(read('settings_text.js').includes(id + ':'), `${id}: tekst`); }
assert.ok(/setPencilCfg\(\{ comp: pencilNum\('comp'\)/.test(main) && /logEv\('bygg', `R323 blyant/.test(main), 'verdiene settes ved oppstart og logges');
assert.ok(/blyant trykk x\$\{PENCIL\.comp\}/.test(read('build.js')), 'PRØV-loggen sier hvor sterk blyanten er');
assert.ok(/pencilcomp/.test(read('docs/INNSTILLINGER.md')), 'docs/INNSTILLINGER.md');
assert.ok(/r323/.test(read('changes_data.js')) && /r323/.test(read('changes_text.js')), 'NYTT-rad (norsk og engelsk)');
assert.ok(/test_pencil\.mjs/.test(read('package.json')), 'i npm test');
console.log('blyanten tåler mer (R323) grønn');
