// node test_trussbeam.mjs: R330 (fra Rune, backlog «Fysikk først»): trekanter bærer som i virkeligheten. Med stiv Familie/Bro-fysikk bærer et fagverk (trekanter) minst omtrent
// dobbelt så mye som en flat rad (og en stige av rektangler uten skråstaver) av samme materiale, og synker mindre. Stavene er festet med ledd, så en flat rad kunne før henge seg ned og
// bære som et tau (stål: flat x56 mot fagverk x80 over 14). Nå bøyer en rett rad seg som en bjelke (build_phys.js checkRuns, RUN_BEAM i build_materials.js).
// Alle tallene: node tools/truss_beam_measure.mjs (og --old for før). Ekte følelse i PRØV: testes på iPhone (Byggeskolen, BETA 2 = sted 16).
import fs from 'node:fs';
import assert from 'node:assert/strict';
const T = await import('./tools/truss_beam_measure.mjs');   // registrerer three-oppslaget
const BM = await import('./build_materials.js'), BP = await import('./build_phys.js'), F = await import('./build_family.js');
const read = (f) => fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8');

// 1) tallene og valgene
assert.deepEqual({ ...BM.RUN_BEAM_DEF }, { on: true, wood: 7000, steel: 48000 });
BM.setRunBeamCfg({ wood: -1, steel: 'x' }); assert.deepEqual({ ...BM.RUN_BEAM }, { ...BM.RUN_BEAM_DEF }, 'ugyldige verdier forkastes');
BM.setRunBeamCfg({ on: false, steel: 30000 }); assert.equal(BM.RUN_BEAM.on, false); assert.equal(BM.runBeamCap('steel'), 30000); BM.resetRunBeamCfg(); assert.deepEqual({ ...BM.RUN_BEAM }, { ...BM.RUN_BEAM_DEF });
assert.equal(BM.runBeamCap('rope'), Infinity, 'tau og kabel er ingen rad');

// 2) radene: en flat rad og en stige er lange rader (hele spennet), i et fagverk er radene korte (mellom trekantene)
const S16 = T.site('lab16'), S8 = T.site('lab8'), L = T.SPANS.long.builds, M = T.SPANS.mid.builds;
const defs = { flat: T.build(S16, L.flat, 'steel'), stige: T.build(S16, L.stige, 'steel'), fagverk: T.build(S16, L.fagverk, 'steel') };
const runsOf = (def, s) => BP.createSim(def, { load: 'car', ...F.famOpts(s), walk: true }).runs();
assert.deepEqual(runsOf(defs.flat, S16).map((r) => r.L), [14], 'flat rad: én rad over hele spennet');
assert.ok(runsOf(defs.stige, S16).filter((r) => r.L === 14).length === 2, 'stige uten skråstaver: topp og bunn er lange rader (rektangler avstiver ikke)');
assert.ok(Math.max(...runsOf(defs.fagverk, S16).map((r) => r.L)) < 4, 'fagverket (Warren, fasiten på sted 16): ingen rad lengre enn ett felt');
assert.ok(Math.max(...runsOf(T.build(S8, M.fagverk, 'steel'), S8).map((r) => r.L)) < 2.5, 'fagverk over 7: korte rader');
assert.deepEqual(BP.createSim(defs.flat, { load: 'car', walk: true }).runs(), [], 'Ingeniør (uten Familie/Bro): uendret');
BP.setStiff(false); assert.deepEqual(runsOf(defs.flat, S16), [], 'stiv fysikk av: uendret'); BP.setStiff(true);

// 3) sted 16 (langt spenn 14), stål: fagverket bærer minst dobbelt så mye som flat rad og stige, og synker mindre
const won = (def, s, k) => T.trial(def, s, k).won;
assert.equal(won(defs.flat, S16, 28), true, 'flat rad av stål bærer x28');
assert.equal(won(defs.flat, S16, 40), false, 'men ryker på x40 (bøyer seg som en bjelke)');
assert.equal(won(defs.stige, S16, 40), false, 'stigen uten skråstaver ryker også på x40');
assert.equal(won(defs.fagverk, S16, 80), true, 'fagverket bærer x80 (minst 2 ganger x40)');
BM.setRunBeamCfg({ on: false }); assert.equal(won(defs.flat, S16, 56), true, 'før R330: flat rad hang som et tau og bar x56'); BM.resetRunBeamCfg();
{ const f = T.trial(defs.flat, S16, 28), t = T.trial(defs.fagverk, S16, 28); assert.ok(f.won && t.won && t.sag < 0.5 * f.sag, `stål x28: fagverket synker ${t.sag} mot flat ${f.sag}`); }
// tre (BLYANT, stedets materiale): fagverket bærer x14, den flate raden ryker over x2
{ const fl = T.build(S16, L.flat, 'wood'), tr = T.build(S16, L.fagverk, 'wood');
  assert.equal(won(fl, S16, 2), true, 'flat blyantrad bærer x2'); assert.equal(won(fl, S16, 4), false, 'flat blyantrad ryker på x4');
  assert.equal(won(tr, S16, 14), true, 'blyant-fagverket (fasiten) bærer x14 (STOR SEKK på sted 16)');
  const f = T.trial(fl, S16, 2), t = T.trial(tr, S16, 2); assert.ok(t.sag < 0.5 * f.sag, `tre x2: fagverket synker ${t.sag} mot flat ${f.sag}`); }

// 4) middels spenn 7 (sted 8), stål: fagverket bærer minst dobbelt så mye som flat rad og stige
{ const fl = T.build(S8, M.flat, 'steel'), sg = T.build(S8, M.stige, 'steel'), tr = T.build(S8, M.fagverk, 'steel');
  assert.equal(won(fl, S8, 96), false, 'flat stålrad over 7 ryker på x96'); assert.equal(won(sg, S8, 96), false, 'stige over 7 ryker på x96');
  assert.equal(won(tr, S8, 160), true, 'fagverket over 7 bærer x160'); }
// 5) en flat bjelke på et kort spenn kan fortsatt holde: to blyanter over 5 (den gamle fasiten på sted 4) bærer ×4
{ const s4 = T.site('lab4'), sol = { nodes: [[0, 0]], rods: [[0, 2, 'wood'], [2, 1, 'wood']] } /* R407: den gamle fasiten; sted 4 har nå tyngre last, så der ryker den (test_ideer.mjs) */, d = T.build(s4, { nodes: sol.nodes, rods: sol.rods }, 'wood');
  assert.deepEqual(runsOf(d, s4).map((r) => r.L), [5], 'to blyanter over 5 er én rad'); assert.equal(won(d, s4, 4), true, 'kort flat rad bærer STOR SEKK (x4)'); }

// 6) innstillinger, logg, tekster og dokumentasjon
const main = read('main.js');
assert.match(main, /fl\('runbeam', 'admin'/); for (const id of ['runbeamsteel', 'runbeamwood']) assert.ok(new RegExp(`rg\\('${id}', 'admin'`).test(main), `${id} i SETTINGS (admin)`);
for (const id of ['runbeam', 'runbeamsteel', 'runbeamwood']) assert.ok(read('settings_text.js').includes(id + ':'), `${id}: tekst`);
assert.ok(/setRunBeamCfg\(\{ on: store\.get\('tlm\.runbeam'/.test(main) && /logEv\('bygg', `R330 radbøying/.test(main), 'verdiene settes ved oppstart og logges');
assert.ok(/radbøying \$\{RUN_BEAM\.on/.test(read('build.js')) && /e\.run \?/.test(read('build.js')), 'PRØV-loggen sier hvordan radbøyingen står, og når en rad ryker');
assert.ok(/runbeam/.test(read('docs/INNSTILLINGER.md')), 'docs/INNSTILLINGER.md');
assert.ok(/test_trussbeam\.mjs/.test(read('package.json')), 'i npm test');
console.log('trekanter bærer (R330) grønn');
