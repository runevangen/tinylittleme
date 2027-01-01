// node test_tunnel.mjs: R286 (fra tester: Rune). En last skal aldri gå gjennom en del som ikke har røket.
// Byggeskolen sted 8 med to jernlister og en støtte (koden fra Runes melding v2.366): i sekk-stigen sank den største sekken (FJELLSEKK, ×12) gjennom den hele staven og falt,
// uten noen brudd-hendelse. Nå: presses lastens midtpunkt tvers gjennom en stav (eller åpningen i et knutepunkt mellom to staver), ryker den der (PUNCH i build_phys.js).
// Vanlige laster og bygg er uendret (samme resultat og tid som uten vakten). Ekte følelse og synlig brudd på telefonen: testes på iPhone.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
const OLDK = [1, 1.5, 2.5, 4, 7, 12];   // R319: vektene fra fem-trinnsstigen (testene måler fysikken ved disse vektene)
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js'), SK = await import('./build_sack_logic.js'), LP = await import('./labpieces_logic.js');
const read = (f) => fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const lab = JSON.parse(read('tools/ref/bygglab_rom.level.json')), sites = lab.build.sites.filter((s) => s.lab), site8 = sites.find((s) => s.id === 'lab8');
const mkB = (site) => { const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods; return B; };
const CODE = 'TLM1.WzIsImxhYjgiLFtbMCwwXV0sW1swLDIsMV0sWzIsMSwxXSxbMywyLDFdXV0.y7q8vl';

// kjør en prøve og se om lasten faller uten at noe har røket først
const run = (def, o) => {
  const sim = BP.createSim(def, o); let broke = false, through = false, punch = 0;
  while (sim.state.state === 'run' && sim.t < 30) {
    sim.step();
    for (const e of sim.drain()) { if (e.type === 'break' || e.type === 'linkbreak') { broke = true; if (e.punch) punch++; } if (e.type === 'lose' && e.why === 'fell' && !broke) through = true; }
  }
  return { res: sim.state.state, why: sim.state.reason, t: +sim.t.toFixed(3), through, punch };
};

assert.equal(BP.PUNCH.on, true, 'vakten er på som standard');

// 1) Runes bygg: sekk-trinn 0–5. R309: feilen (lasten glapp gjennom en hel stav) fantes bare i den gamle, myke fysikken (stavene glir fra hverandre), så denne delen kjører
// med setStiff(false) for å gjenskape den. Med stiv fysikk (standard) sjekkes under at broen ryker synlig og ingen last går gjennom en hel stav.
BP.setStiff(false);
const B = mkB(site8), r = G.gridImport(CODE, B); assert.ok(r && r.ok !== false, 'byggekoden leses'); G.gApplyImport(B, r);
const def = G.simDefAuto(B).def, st = GS.stageIn(GS.stageOf(site8), true), opt = (lv, x = {}) => ({ load: st.loads[0], massK: st.massK * OLDK[lv], ...F.famOpts(site8), ...x });
for (let lv = 0; lv <= 5; lv++) {
  const a = run(def, opt(lv)), b = run(def, opt(lv, { punch: false }));
  assert.equal(a.through, false, `trinn ${lv} (×${OLDK[lv]}): lasten faller aldri gjennom en hel bro (${JSON.stringify(a)})`);
  if (lv <= 4) { assert.equal(a.res, 'won', `trinn ${lv}: kommer over som før`); assert.deepEqual({ res: a.res, t: a.t, punch: a.punch }, { res: b.res, t: b.t, punch: 0 }, `trinn ${lv}: uendret`); }
  if (lv === 5) {
    assert.equal(b.through, true, 'uten vakten: gjenskaper feilen (faller gjennom uten brudd)');
    assert.equal(a.res, 'lost'); assert.ok(a.punch >= 1, 'FJELLSEKK: staven ryker synlig (brudd-hendelse) før lasten faller');
    assert.deepEqual(run(def, opt(5)), a, 'deterministisk');
  }
}
// R309: med stiv fysikk (standard) går heller ingen sekk gjennom Runes bro: den ryker synlig (brudd før fallet) eller kommer over
BP.setStiff(true);
for (let lv = 0; lv <= 5; lv++) { const a = run(def, { ...opt(lv), walk: true }); assert.equal(a.through, false, `stiv, trinn ${lv}: ingen fall gjennom hel bro (${JSON.stringify(a)})`); if (lv <= 2) assert.equal(a.res, 'won', `stiv, trinn ${lv}: kommer over`); }
BP.setStiff(false);
// bruddet ligger der lasten var, og staven er brukket i posen (vises som to biter)
{ const sim = BP.createSim(def, opt(5)); let ev = null; while (sim.state.state === 'run' && sim.t < 30 && !ev) { sim.step(); ev = sim.drain().find((e) => e.type === 'break' && e.punch) || null; }
  assert.ok(ev && Number.isFinite(ev.u) && Number.isFinite(ev.v) && Math.abs(ev.u - sim.figure.x) < 1.5, 'bruddet ligger ved lasten');
  const part = sim.pose().parts.find((q) => q.id === ev.id); assert.ok(part.broken && part.segs.length === 2, 'staven er brukket i to'); }

BP.setStiff(true);   // R309: resten med standard (stiv) fysikk
// 2) alle Byggeskolens løsninger (Familie), sekk-trinn 0–5: aldri gjennom en hel bro, og der vakten ikke slår til er alt som før (balansen er uendret)
let n = 0, punched = 0;
for (const site of sites.filter((s) => s.grid && s.grid.solution)) {
  const Bs = mkB(site); let g = 0; while (!LP.pieceState(Bs, site).finished && g++ < 30) LP.addPiece(Bs, LP.nextPiece(LP.pieceState(Bs, site)));
  const d = G.simDefAuto(Bs).def, gst = GS.stageIn(GS.stageOf(site), true);
  for (const l of gst.loads) for (let lv = 0; lv <= 5; lv++) {
    const o = { load: l, massK: gst.massK * OLDK[lv], ...F.famOpts(site) }, a = run(d, o); n++;
    assert.equal(a.through, false, `${site.id} ${l} trinn ${lv}: ingen fall gjennom hel bro`);
    if (a.punch) punched++; else { const b = run(d, { ...o, punch: false }); assert.deepEqual([a.res, a.t], [b.res, b.t], `${site.id} ${l} trinn ${lv}: uendret uten gjennomslag`); }
  }
}
assert.ok(n >= 80 && punched < n / 4, `løsningene: ${n} prøver, ${punched} med gjennomslag`);
// R323: blyantene (tre-staver) tåler mer, så i stigen ryker broene nå før lasten presser seg gjennom en stav. Vakten sjekkes derfor på de to løsningene der den slo til
// med de gamle blyantene (PENCIL comp/tens/bend = 1: sted 8 og sted 10, bil, største sekk): staven ryker synlig ved lasten, og ingen last går gjennom en hel bro.
{ const BM = await import('./build_materials.js'); BM.setPencilCfg({ comp: 1, tens: 1, bend: 1 }); BM.setRunBeamCfg({ on: false }); let p0 = 0;   // R330: radbøyingen (flat rad ryker av momentet) tar bruddet før gjennomslaget; vakten sjekkes uten den
  for (const [id, lv] of [['lab8', 5], ['lab10', 3]]) { const site = sites.find((s) => s.id === id), Bs = mkB(site); let g = 0; while (!LP.pieceState(Bs, site).finished && g++ < 30) LP.addPiece(Bs, LP.nextPiece(LP.pieceState(Bs, site)));
    const gst = GS.stageIn(GS.stageOf(site), true), a = run(G.simDefAuto(Bs).def, { load: 'car', massK: gst.massK * OLDK[lv], ...F.famOpts(site) }); assert.equal(a.through, false, `${id} gamle blyanter: ikke gjennom`); p0 += a.punch ? 1 : 0; }
  BM.resetPencilCfg(); BM.resetRunBeamCfg(); assert.ok(p0 >= 1, `gamle blyanter: vakten slår til (${p0})`); punched += p0; }

// 3) knutepunkt: svært tung last (×300) på Hengebroens to jernlister presser seg gjennom åpningen i midten -> leddet ryker (før: faller uten brudd)
{ const s13 = sites.find((s) => s.id === 'lab13'), Bq = mkB(s13); let g = 0; while (!LP.pieceState(Bq, s13).finished && g++ < 30) LP.addPiece(Bq, LP.nextPiece(LP.pieceState(Bq, s13)));
  const d = G.simDefAuto(Bq).def, o = { load: 'car', massK: 300, ...F.famOptsOf('familie') };
  const a = run(d, o); assert.equal(a.through, false, `lab13 ×300: ikke gjennom (${JSON.stringify(a)})`); }

// 4) innstilling og logg (⚙ → Admin) og hekte i byggeskjermen
const main = read('main.js'), build = read('build.js');
assert.match(main, /fl\('buildpunch', 'admin'/, 'valget ligger i SETTINGS (admin)'); assert.match(main, /getPunch: \(\) => buildPunch/);
assert.match(build, /getPunch\(\) \? \{\} : \{ punch: false \}/, 'PRØV sender valget til fysikken'); assert.match(build, /e\.punch \?/, 'gjennomslag logges med logEv');
console.log(`gjennomslag (R286) grønn: ${n} løsningsprøver, ${punched} med synlig brudd`);
