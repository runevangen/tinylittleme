// R285 (fra Rune): lasten klatrer over en kant. Byggeskolen sted 8 med to jernlister og en støtte: ELEFANTSEKKEN (sekk-stigen, trinn 4) bøyer den høyre staven ned ved festet,
// så det blir en kant på over én rute ved klippen. Før ble sekken stående fast der (tap «stuck»); nå blir hvert hopp på samme sted høyere (CLIMB i build_phys.js), og den kommer i mål.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
const OLDK = [1, 1.5, 2.5, 4, 7, 12];   // R319: vektene fra fem-trinnsstigen (testene måler fysikken ved disse vektene)
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js'), SK = await import('./build_sack_logic.js');
const lab = JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', import.meta.url), 'utf8')), site = lab.build.sites.find((s) => s.id === 'lab8');
const enc = (o) => { const b = BL.toB64(JSON.stringify(o)); return BL.CODE_PREFIX + b + '.' + BL.fnv(b); };
const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods;
const r = G.gridImport(enc([2, 'lab8', [[0, 0]], [[0, 2, 1], [2, 1, 1], [2, 3, 1]]]), B); assert.ok(r && r.ok !== false, 'byggekoden leses'); G.gApplyImport(B, r);
const def = G.simDefAuto(B).def, st = GS.stageIn(GS.stageOf(site), true);
// R309: kanten finnes bare fordi staven bøyer seg ned ved festet i den gamle, myke fysikken; med stiv fysikk (standard) blir det ingen slik kant. Klatringen prøves derfor med setStiff(false).
BP.setStiff(false);
const run = (lv) => { const sim = BP.createSim(def, { load: st.loads[0], massK: st.massK * OLDK[lv], ...F.famOpts(site) }); let climb = 0; while (sim.state.state === 'run' && sim.t < 30) { sim.step(); for (const e of sim.drain()) if (e.type === 'hop' && e.climb) climb = Math.max(climb, e.climb); } return { res: sim.state.state, why: sim.state.reason, t: sim.t, climb }; };
assert.ok(BP.CLIMB.k > 0 && BP.CLIMB.h > 0 && BP.CLIMB.h <= 1.5 && BP.CLIMB.depth > 1 && BP.CLIMB.depth < 1.75 && BP.CLIMB.near > 0, 'klatring er på, med tak på ekstra høyde');
const lv3 = run(3), lv4 = run(4);
assert.equal(lv3.res, 'won', 'MONSTERSEKK kommer over som før'); assert.equal(lv3.climb, 0, 'uten kant: ingen klatring (vanlige hopp er uendret)');
assert.equal(lv4.res, 'won', `ELEFANTSEKK klatrer opp kanten og kommer i mål (var: fast): ${JSON.stringify(lv4)}`); assert.ok(lv4.climb >= 1, 'den klatret');
assert.equal(run(4).t, lv4.t, 'deterministisk');
BP.setStiff(true); { const r4 = run(4); assert.notEqual(r4.why, 'stuck', `stiv fysikk: ELEFANTSEKKEN blir ikke stående fast (${JSON.stringify(r4)})`); assert.equal(run(3).res, 'won', 'stiv fysikk: MONSTERSEKK kommer over'); }
console.log('klatring over kant (R285) grønn');
