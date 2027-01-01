// node test_buildfamily.mjs: R247, familiemodus i byggeren (build_family.js, build_family_view.js, build_phys.js `opts.fam`, grid_stage.js `famMassK`).
// Sjekker: valg og virkeområde, at Ingeniør er uendret, lette staver, varsel og nådetid (også determinisme), gulv styrket av støtte, at hvert Bygglab-sted fortsatt er en oppgave i Familie
// (flate rader av tau og tre taper der de taper i Ingeniør), at referansebyggene består i begge, egen bestelisteliste per modus, tekster, og byggeskjermen mot en DOM-stubb (Bygglab-sted og Hyllebroen).
// Ekte lyd, risting og følelse: testes på iPhone.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js'), GP = await import('./grid_play.js'), S2 = await import('./stars2_data.js'), I18 = await import('./i18n.js');
const read = (f) => fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const lvl = (n) => JSON.parse(read(`levels/${n}.level.json`));
const lab = JSON.parse(read('tools/ref/bygglab_rom.level.json')) /* R451: fysikken i vanlig styrke, som rommene har */, sites = lab.build.sites.filter((s) => s.lab), siteOf = (id) => sites.find((s) => s.id === id);
const mkB = (site) => { const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods; return B; };
const impB = (site, code) => { const B = mkB(site), r = G.gridImport(code, B); assert.ok(r && r.ok !== false, 'koden leses'); G.gApplyImport(B, r); return B; };
const defOf = (site, spec) => { const B = mkB(site); return GP.applySpec(B, spec).ok ? G.simDefAuto(B).def : null; };
// en prøve slik spillet kjører den: alle lastene på stedet må over; Familie bruker stedets famMassK der det finnes
const tryAll = (site, spec, mode, walk = false) => { const d = defOf(site, spec); if (!d) return null; const fam = mode !== 'ingenior', st = GS.stageIn(GS.stageOf(site), fam); return st.loads.map((l) => BP.runSim(d, { load: l, massK: st.massK, ...(walk ? { walk: true } : {}), ...F.famOptsOf(mode) })); };
const wins = (rs) => rs && rs.every((r) => r.result === 'won');
// flat rad over gapet i ett materiale (skip = hvor mange ruter hver stav spenner)
const rowSpec = (site, mat, skip = 1) => { const a = G.mainAnchors(site), mid = G.latticePoints(site).filter((p) => p.v === 0 && p.u > a[0].u + 1e-6 && p.u < a[1].u - 1e-6).sort((p, q) => p.u - q.u), keep = mid.filter((_, i) => (i + 1) % skip === 0), chain = [0, ...keep.map((_, i) => i + a.length), 1]; return { nodes: keep.map((p) => [p.u, p.v]), rods: chain.slice(1).map((c, i) => [chain[i], c, mat]) }; };
const KING8 = 'TLM1.WzIsImxhYjgiLFtbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzAsMTc1MF1dLFtbMCwyLDBdLFsyLDMsMF0sWzMsNCwwXSxbNCwxLDBdLFswLDUsMF0sWzUsMSwwXSxbNSwzLDBdXV0.1l7s3xe';   // lab8: kongestolpe av bare tre (taper i Ingeniør; i Familie holder den vanlig bil ×7, men ikke stedets Familie-last ×13)

const SOL8 = 'TLM1.WzIsImxhYjgiLFtbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzAsMTc1MF1dLFtbMCwyLDFdLFsyLDMsMV0sWzMsNCwxXSxbNCwxLDFdLFswLDUsMF0sWzUsMSwwXSxbNSwzLDBdXV0.1coag8h';   // lab8: løsningen (stål i veien, tre i toppen): holder i begge, også med 40 % mer last (R249)

// ---------- 1) valg og virkeområde ----------
{
  F.resetFamCfg();
  assert.deepEqual(F.FAM_MODES, ['familie', 'ingenior', 'bro']); assert.equal(F.FAM_DEF.mode, 'bro', 'Bro (prøve, R255) er standard, men gjelder bare sted 8; andre Bygglab-steder får Familie'); assert.equal(F.FAM_DEF.scope, 'all', 'R315: Familie på alle brobrett (første runde, R227, var bare Bygglab)');
  assert.equal(F.FAM_DEF.mass, 0.15); assert.equal(F.FAM_DEF.grace, 0.6); assert.equal(F.FAM_DEF.floor, 0.15); assert.equal(F.FAM_DEF.floorMax, 3);
  assert.equal(F.normFamMode('tull'), 'bro'); assert.equal(F.normFamMode('ingenior'), 'ingenior');
  const labSite = siteOf('lab1'), other = { id: 'bro1' };
  assert.equal(F.famModeFor(labSite), 'bro', 'R361: Bro på alle rutenett-steder'); assert.equal(F.famModeFor({ ...other, lab: undefined, grid: undefined }), 'familie', 'uten rutenett: Familie'); assert.equal(F.famModeFor(null), 'ingenior');
  F.setFamCfg({ scope: 'lab' }); assert.equal(F.famModeFor(other), 'ingenior', 'scope lab: vanlige brett har Ingeniør (første runde)'); assert.deepEqual(F.famOpts(other), {}, 'Ingeniør sender ingenting til fysikken'); F.setFamCfg({ scope: 'all' }); assert.deepEqual(F.famOptsOf('familie'), { fam: { mass: 0.15, grace: 0.6, hard: F.FAM_DEF.hard, floor: 0.15, floorMax: 3, anchor: true }, bridge: { gap: 0, rigid: true, order: false, free: true } }, 'R257: Familie sender også «løse deler faller som stive biter» (uten kø)'); F.setFamCfg({ fall: false }); assert.deepEqual(F.famOptsOf('familie'), { fam: { mass: 0.15, grace: 0.6, hard: F.FAM_DEF.hard, floor: 0.15, floorMax: 3, anchor: true } }, 'uten `fall`: som før R257'); F.setFamCfg({ fall: true }); assert.equal(F.FAM_DEF.anchor, true, 'faste fester i Familie');
  F.setFamCfg({ scope: 'lab' }); assert.equal(F.famModeFor(other), 'ingenior'); F.setFamCfg({ scope: 'all' }); assert.equal(F.famModeFor(other), 'familie', 'én bryter (scope) slår Familie på overalt');
  F.setFamCfg({ mode: 'ingenior' }); assert.equal(F.famModeFor(labSite), 'ingenior'); assert.equal(F.famOn(labSite), false); assert.deepEqual(F.famOpts(labSite), {});
  F.setFamCfg({ mode: 'familie', mass: 99, grace: -4, hard: 0.2, floor: 9 }); assert.ok(F.FAM.mass <= 1 && F.FAM.grace >= 0 && F.FAM.hard >= 1 && F.FAM.floor <= 1, 'finjusteringene klemmes til trygge verdier');
  F.resetFamCfg(); assert.deepEqual({ ...F.FAM }, { ...F.FAM_DEF });
  assert.equal(F.floorBoost(0), 1); assert.ok(Math.abs(F.floorBoost(2) - 1.3) < 1e-9); assert.ok(Math.abs(F.floorBoost(7) - 1.45) < 1e-9, 'tak på 3 støtter');
  assert.ok(sites.length >= 10 && sites.every((s) => F.isLabSite(s)));
  for (const s of lvl('bygglab').build.sites) for (const mode of F.FAM_MODES) { assert.equal(F.famModeFor(s, { ...F.FAM_DEF, mode }), 'bro', `${s.id}: R451: lik styrke er målt i standardfysikken, så valget i ⚙ gjør ikke stedet umulig`); assert.deepEqual(F.modesFor(s), ['bro']); }
}

// ---------- 2) Ingeniør er uendret; Familie er deterministisk ----------
{
  const s = siteOf('lab8'), d = G.simDefAuto(impB(s, KING8)).def;
  const st = GS.stageOf(s), o = { load: st.loads[0], massK: 7 };   // fast last for kongestolpe-testene (stedets last er endret i R249)
  const e1 = BP.runSim(d, o), e2 = BP.runSim(d, { ...o, fam: null });
  assert.equal(JSON.stringify(e1), JSON.stringify(e2), 'uten fam er alt som før'); assert.equal(e1.warns, undefined, 'Ingeniør har ingen varsler'); assert.equal(e1.result, 'lost', 'kongestolpen av tre ryker i Ingeniør');
  const of = { ...o, massK: 9 };   // R309: med stiv fysikk (standard i Familie) ryker gulvet av tre på ×10; ×9 er rett under, med varsel og nådetid (før: ×12 med den myke fysikken)
  const f1 = BP.runSim(d, { ...of, ...F.famOptsOf('familie') }), f2 = BP.runSim(d, { ...of, ...F.famOptsOf('familie') });
  assert.equal(JSON.stringify(f1), JSON.stringify(f2), 'samme bygg og last gir samme utfall hver gang');
  assert.equal(f1.result, 'won', 'samme bygg holder i Familie'); assert.ok(f1.warns.length >= 1, 'med varsel'); assert.ok(f1.held.length >= 1, 'og «holdt på nådetid»'); assert.ok(f1.supports.some((q) => q.n > 0), 'gulvet er støttet');
  for (const w of f1.warns) { assert.ok(w.id && w.kind && w.r > 1 && w.t >= 0, 'varselet sier hvilken del, hvordan og hvor mye'); }
  for (const h of f1.held) assert.ok(h.secs > 0 && h.secs <= F.FAM.grace + 1e-9 && h.peak > 1 && h.peak < F.FAM.hard, 'holdt: innenfor nådetiden og under «langt over»');
  // posen: varsel 0..1 bare i Familie
  const se = BP.createSim(d, o), sf = BP.createSim(d, { ...of, ...F.famOptsOf('familie') });
  assert.ok(se.pose().parts.every((p) => p.warn === undefined), 'Ingeniør-posen er som før'); assert.ok(sf.pose().parts.filter((p) => p.kind === 'chain').every((p) => p.warn === 0));
  let maxW = 0; for (let i = 0; i < 4000 && sf.state.state === 'run'; i++) { sf.step(); const ps = sf.pose(); for (const p of [...ps.parts, ...ps.links]) if (p.warn > maxW) maxW = p.warn; }
  assert.ok(maxW > 0 && maxW <= 1, 'varselet vises i posen (0..1) mens nådetiden går');
}

// ---------- 3) nådetid og «langt over» ----------
{
  const s = siteOf('lab8'), d = G.simDefAuto(impB(s, KING8)).def, st = GS.stageOf(s), o = { load: st.loads[0], massK: 9.8 };   // R269: ×9,8 (før ×8,9): festet drar ikke lenger i stavene fra før, så de tåler litt mer
    // fast last for kongestolpe-testene (stedets last er endret i R249). R323: ×8,9 (før ×7): blyantene tåler mer, og dette er rett over grensen der gulvstaven alene går uten nådetid
  const run = (c) => BP.runSim(d, { ...o, fam: { mass: 0.15, grace: 0.6, hard: 1.3, floor: 0.15, floorMax: 3, ...c } });
  // R309: med stiv fysikk er det gulvstaven (strekk), ikke festet, som går først på dette bygget (før: festet h1 med den myke fysikken)
  const ok = run({}); assert.equal(ok.result, 'won'); assert.deepEqual([...ok.breaks, ...ok.linkBreaks], [], 'med nådetid ryker ingenting'); assert.ok(ok.held.length >= 1, 'holdt på nådetid');
  const g0 = run({ grace: 0 }); assert.equal(g0.result, 'lost'); assert.deepEqual(g0.breaks.map((b) => b.id + ':' + b.mode), ['st2:tear'], 'uten nådetid ryker gulvstaven med en gang den er over grensen'); assert.equal(g0.held.length, 0); assert.equal(g0.warns.length, 1, 'varselet kommer likevel');
  const h1 = run({ hard: 1 }); assert.deepEqual(h1.breaks, g0.breaks, '«langt over» = 1 er det samme som ingen nådetid');
  // full vekt, ingen nådetid og ingen støtte er Ingeniør: samme utfall og samme brudd (med samme løser: Familie bruker den stive løseren, R309, så Ingeniør kjøres her med den)
  const SV = BP.solverOf(d, { fam: {} }); assert.ok(SV.xb > 0 && SV.sub === BP.STIFF.sub, 'Familie i Byggeskolen bruker den stive løseren'); assert.equal(BP.solverOf(d, {}).xb || 0, 0, 'Ingeniør bruker den vanlige');
  const eng = BP.runSim(d, { ...o, solver: SV }), same = run({ mass: 1, grace: 0, floor: 0 }); assert.equal(same.result, eng.result); assert.equal(same.t, eng.t); assert.deepEqual(same.breaks, eng.breaks); assert.deepEqual(same.linkBreaks, eng.linkBreaks);
  // tyngre last: over grensen for lenge eller langt over, da hjelper ikke nådetiden
  const heavy = BP.runSim(d, { ...o, massK: st.massK * 3, ...F.famOptsOf('familie') }); assert.equal(heavy.result, 'lost', 'tre ganger så tung last ryker også i Familie'); assert.ok(heavy.warns.length >= 1, 'men ikke uten varsel');
}

// ---------- 4) lette staver og gulv styrket av støtte ----------
{
  const s = siteOf('lab8'), st = GS.stageOf(s), o = { load: st.loads[0], massK: st.massK }, row = defOf(s, rowSpec(s, 'wood'));
  const SV = BP.solverOf(row, { fam: {} }), sag = (fam) => { const sim = BP.createSim(row, { ...o, solver: SV, ...(fam ? { fam } : {}) });   /* R309: samme (stive) løser i begge, så bare Familie-verdiene sammenlignes */ let lo = 0; for (let i = 0; i < 20 && sim.state.state === 'run'; i++) { sim.step(); for (const p of sim.pose().parts) if (p.kind === 'chain') for (const q of p.pts) lo = Math.min(lo, q.v); } return lo; };
  const full = { mass: 1, grace: 0, hard: 1, floor: 0, floorMax: 3 };
  assert.ok(sag({ ...full, mass: 0.15 }) > sag(null) + 1e-6, 'lette staver siger mindre av egen vekt enn fulle'); assert.ok(Math.abs(sag(full) - sag(null)) < 1e-9, 'vekt 1, nådetid 0 og gulv 0 er Ingeniør');
  // støtte: flat rad har ingen, kongestolpen har støttet gulv
  const fr = BP.runSim(row, { ...o, ...F.famOptsOf('familie') }); assert.ok(fr.supports.every((q) => q.n === 0) || fr.supports.length === 0, 'en flat rad har ingen støtte');
  const king = G.simDefAuto(impB(s, KING8)).def, sim = BP.createSim(king, { ...o, ...F.famOptsOf('familie') }), sup = sim.supports();
  assert.ok(sup.some((q) => q.n >= 1) && sup.every((q) => q.n <= 3), 'gulvstaver med bjelker i endene telles (opptil 3)');
  assert.ok(sim.pose().parts.some((p) => p.sup >= 1), 'posen sier hvilke gulvdeler som er støttet (til tegning og «Svakest her»)');
  const noFloor = BP.runSim(king, { ...o, fam: { ...F.famOptsOf('familie').fam, floor: 0 } }), withFloor = BP.runSim(king, { ...o, ...F.famOptsOf('familie') });
  assert.ok(withFloor.warns.length <= noFloor.warns.length || noFloor.result === 'lost', 'støtten gjør gulvet sterkere, ikke svakere');
  { const fo = F.famOptsOf('familie').fam, sp = BP.createSim(king, { ...o, fam: fo }).supports(), capOf = (fam) => new Map(BP.createSim(king, { ...o, fam }).moments().map((q) => [q.id, q.cap])), a = capOf({ ...fo, floor: 0 }), b = capOf(fo); assert.ok(sp.length >= 1);
    for (const q of sp) assert.ok(Math.abs(b.get(q.id) / a.get(q.id) - F.floorBoost(q.n)) < 1e-6, `bøyegrensen på ${q.id} er hevet med ${q.n} støtter`); }
}

// ---------- 5) trinn: famMassK i nivå og scene ----------
{
  assert.deepEqual(GS.stageIn({ massK: 2 }, true), { massK: 2 }); assert.equal(GS.stageIn({ massK: 2, famMassK: 4 }, true).massK, 4); assert.equal(GS.stageIn({ massK: 2, famMassK: 4 }, false).massK, 2, 'Ingeniør bruker den vanlige lasten');
  const withK = sites.filter((s) => GS.stageOf(s)?.famMassK).map((s) => s.id); assert.deepEqual(withK, ['lab4', 'lab5', 'lab6', 'lab7', 'lab8', 'lab9', 'lab11', 'lab12', 'lab13', 'lab14', 'lab15', 'lab16', 'lab17', 'lab18', 'lab19', 'lab20', 'lab21'], 'R407: hvert sted fra 4 har tyngre last i Familie (unntatt Hengebro), så en flat vei ryker der også');
  for (const id of withK) { const st = GS.stageOf(siteOf(id)); assert.ok(st.famMassK > st.massK); assert.equal(GS.stageScaled(siteOf(id), { fam: true }).massK, st.famMassK); assert.equal(GS.stageScaled(siteOf(id), {}).massK, st.massK); }
  const scene = JSON.parse(read('tools/ref/bygglab_rom.scene.json')); assert.deepEqual((JSON.stringify(scene).match(/"famMassK":[\d.]+/g) || []).map((x) => +x.split(':')[1]).sort((a, b) => a - b), withK.map((id) => GS.stageOf(siteOf(id)).famMassK).sort((a, b) => a - b), 'scenen har de samme verdiene (make_bygglab)'); assert.equal(GS.stageOf(siteOf('lab8')).famMassK, 14, 'sted 8 har bil ×14 i Familie');
  // sted 8 (Materialer): leksjonen «stål ytterst» gjelder også i Familie: kongestolpen av bare tre taper, løsningen med stål ytterst vinner (med margin på lasten til begge sider)
  { const s8 = siteOf('lab8'), king = G.simDefAuto(impB(s8, KING8)).def, sol = G.simDefAuto(impB(s8, SOL8)).def, run = (d, k) => BP.runSim(d, { load: 'car', massK: k, ...F.famOptsOf('familie') }).result;
    for (const k of [14]) { assert.equal(run(king, k), 'lost', `tre alene taper på sted 8 i Familie (bil ×${k})`); assert.equal(run(sol, k), 'won', `stål ytterst vinner på sted 8 i Familie (bil ×${k})`); } }
  const ru = (d, k, m) => BP.runSim(d, { load: 'car', massK: k, ...F.famOptsOf(m) }).result; const solD = G.simDefAuto(impB(siteOf('lab8'), SOL8)).def;
  assert.equal(ru(solD, 10 * 1.4, 'ingenior'), 'won', 'løsningen på sted 8 tåler 40 % mer last i Ingeniør'); assert.equal(ru(solD, 14 * 1.4, 'familie'), 'won', 'og i Familie');
  assert.ok(!/famMassK/.test(read('levels/bygglab.level.json')), 'R451: én last per sted i skolen');
}

// ---------- 6) hvert sted er fortsatt en oppgave i Familie, og referansebyggene består i begge ----------
{
  const S2R = JSON.parse(read('tools/ref/bygglab_rom.stars2.json')) /* R451: runde 2 fra samme tid som stedene */, flatWin = [], refs = []; let nRef = 0, nRow = 0;
  for (const s of sites) {
    const st = GS.stageOf(s); if (!st) continue; const d = S2R[s.id] || {};
    if (G.deckPoints(s)) {
      // flat taubro: skal ALDRI holde (verken i Ingeniør eller Familie)
      const rope = tryAll(s, rowSpec(s, 'rope'), 'familie'); if (rope) { nRow++; assert.ok(!wins(rope), `${s.id}: flat taubro holder ikke i Familie`); assert.ok(!wins(tryAll(s, rowSpec(s, 'rope'), 'bro')), `${s.id}: og ikke i Bro (R361)`); }
      // flat rad av tre (én rute per stav): taper i Familie der den taper i Ingeniør
      const we = tryAll(s, rowSpec(s, 'wood'), 'ingenior'), wf = tryAll(s, rowSpec(s, 'wood'), 'familie'); if (we) { nRow++; if (wins(wf) && !wins(we)) flatWin.push(s.id); assert.equal(wins(tryAll(s, rowSpec(s, 'wood'), 'bro', true)), wins(tryAll(s, rowSpec(s, 'wood'), 'familie', true)), `${s.id}: flat rad i tre får samme svar i Bro som i Familie (R361)`); }
    }
    for (const k of ['solution', 'refCheap', 'refLight', 'refBonus']) { const spec = k === 'solution' ? s.grid?.solution : d[k]; if (!spec) continue; nRef++; const e = tryAll(s, spec, 'ingenior'), f = tryAll(s, spec, 'familie'); if (!e) continue; refs.push({ id: s.id, k, e: wins(e), f: wins(f) }); }
  }
  assert.ok(nRow >= 10, 'flate rader er prøvd på stedene med gulv'); assert.ok(nRef >= 20, 'referansebyggene er prøvd');
  // R407: det gamle unntaket (lab4) er borte: ingen flate rader i tre holder i Familie der de taper i Ingeniør
  assert.deepEqual(flatWin, [], 'en flat rad av tre vinner ikke i Familie der den taper i Ingeniør');
  assert.deepEqual(refs.filter((r) => !r.e).map((r) => `${r.id}:${r.k}`), [], 'referansebyggene består i Ingeniør (som før)');
  // R309: tools/make_stars2.mjs krever nå at bevisbyggene i Byggeskolen også vinner i Familie (stiv fysikk, med og uten gangfart), så det gamle unntaket (lab4 refBonus) er borte: lab4 har ikke lenger smule i runde 2
  assert.deepEqual(refs.filter((r) => !r.f).map((r) => `${r.id}:${r.k}`), [], 'referansebyggene består i Familie');
  for (const s of sites) if (GS.stageOf(s) && s.grid?.solution) assert.ok(refs.some((r) => r.id === s.id && r.k === 'solution' && r.f && r.e), `${s.id}: løsningen holder i begge`);
}

// ---------- 7) bestelister per modus, delekoder uendret ----------
{
  assert.equal(F.netLevelKey('bygglab:lab1', 'ingenior'), 'bygglab:lab1', 'Ingeniør beholder nøkkelen (gamle bygg står der)'); assert.equal(F.netLevelKey('bygglab:lab1', 'familie'), 'bygglab:lab1:fam');
  assert.notEqual(F.netLevelKey('x', 'familie'), F.netLevelKey('x', 'ingenior'), 'modusene sammenlignes ikke med hverandre');
  const long = 'a'.repeat(60); assert.ok(F.netLevelKey(long, 'familie').length <= 40 && F.netLevelKey(long, 'familie').endsWith(':fam')); assert.equal(F.netLevelKey(long, 'ingenior').length, 40);
  const B = impB(siteOf('lab8'), KING8); assert.equal(G.gridExport(B), KING8, 'delekoden er den samme i begge moduser (ingen modus i koden)');
}

// ---------- 8) oppsummering, tekstnøkler, logglinje, lyd og risting ----------
{
  const run = F.createFamRun(); assert.equal(run.feed({ type: 'break' }), null);
  run.feed({ type: 'warn', id: 'a', kind: 'bend', mat: 'rod_wood_175', t: 1, r: 1.1 }); run.feed({ type: 'held', id: 'a', kind: 'bend', mat: 'rod_wood_175', secs: 0.3, peak: 1.2 });
  run.feed({ type: 'warn', id: 'b', kind: 'tear', mat: 'rod_rope_175', t: 2, r: 1.05 });
  const won = F.famSummary(run, { won: true, broke: [], supports: [{ id: 'a', n: 2 }, { id: 'c', n: 0 }] });
  assert.equal(won.warned, 2); assert.equal(won.held, 2, 'også den som fortsatt var i varsel da prøven sluttet'); assert.equal(won.top.id, 'a'); assert.equal(won.close, true); assert.equal(won.supported, 1); assert.equal(won.supportMax, 2);
  assert.equal(F.famResultKey(won, true), 'fam.close');
  const lost = F.famSummary(run, { won: false, broke: ['b'] }); assert.equal(lost.held, 1); assert.equal(lost.close, false); assert.equal(F.famResultKey(lost, false), 'fam.lostWarn');
  const calm = F.famSummary(F.createFamRun(), { won: true, supports: [{ id: 'x', n: 1 }] }); assert.equal(F.famResultKey(calm, true), 'fam.support'); assert.equal(F.famResultKey(F.famSummary(F.createFamRun(), { won: true }), true), ''); assert.equal(F.famResultKey(null, true), '');
  assert.match(F.famLogLine('familie', won), /^byggefysikk familie/); assert.match(F.famLogLine('familie', won), /2 holdt på nådetid/); assert.equal(F.famLogLine('ingenior', won), 'byggefysikk ingeniør');
  assert.equal(F.warnSound(F.warnMat('rod_wood_175', 'bend')), 'wood'); assert.equal(F.warnSound(F.warnMat('rod_steel_350', 'buckle')), 'steel'); assert.equal(F.warnSound(F.warnMat('rod_rope_175', 'tear')), 'rope'); assert.equal(F.warnSound(F.warnMat('rod_cable_175', 'tear')), 'rope'); assert.equal(F.warnSound(F.warnMat('', 'rope')), 'rope'); assert.equal(F.warnSound(F.warnMat('plank', 'hinge')), 'wood');
  // risting: ren funksjon av tid og varsel, null uten varsel, liten
  assert.deepEqual(F.warnOffset(0, 1.23), { du: 0, dv: 0 }); const o1 = F.warnOffset(0.5, 1.23, 3), o2 = F.warnOffset(0.5, 1.23, 3); assert.deepEqual(o1, o2, 'ingen tilfeldighet'); assert.ok(Math.abs(o1.du) <= F.SHAKE.amp && o1.dv <= F.SHAKE.amp && o1.dv >= -F.SHAKE.amp - F.SHAKE.sag);
  const pose = { parts: [{ id: 'a', kind: 'chain', warn: 0.5, pts: [{ u: 0, v: 0 }, { u: 1, v: 0 }, { u: 2, v: 0 }], segs: [] }, { id: 'b', kind: 'chain', warn: 0, pts: [{ u: 0, v: 0 }] }], links: [] };
  const sh = F.famPose(pose, 0.4); assert.equal(sh.parts[1], pose.parts[1], 'deler uten varsel røres ikke'); assert.notDeepEqual(sh.parts[0].pts[1], pose.parts[0].pts[1], 'midten rister'); assert.deepEqual(sh.parts[0].pts[0], pose.parts[0].pts[0], 'endene står (festet i knutene)'); assert.deepEqual(pose.parts[0].pts[1], { u: 1, v: 0 }, 'fysikkens pose endres ikke');
  assert.equal(F.famPose({ parts: [{ id: 'a', kind: 'chain', pts: [] }], links: [] }, 1).parts[0].warn, undefined, 'Ingeniør-pose går rett gjennom');
  // (i)-knappen
  assert.deepEqual(F.famInfoLines('ingenior', won).map((l) => l.key), ['fam.info.mode.ingenior']); assert.deepEqual(F.famInfoLines('familie', won).map((l) => l.key), ['fam.info.mode.familie', 'fam.info.held', 'fam.info.support']);
  assert.deepEqual(F.famInfoLines('familie', lost).map((l) => l.key).slice(0, 2), ['fam.info.mode.familie', 'fam.info.held']); assert.deepEqual(F.famInfoLines('familie', null).map((l) => l.key), ['fam.info.mode.familie']);
  assert.equal(F.famInfoLines('familie', won)[2].vars.pct, 30, 'to støtter = +30 %');
}

// ---------- 9) tekster (norsk og engelsk), filer, valg, dokumentasjon ----------
{
  const keys = ['fam.badge.familie', 'fam.badge.bro', 'fam.info.mode.bro', 'fam.badge.ingenior', 'fam.badgeAria', 'fam.close', 'fam.support', 'fam.lostWarn', 'fam.info.mode.familie', 'fam.info.mode.ingenior', 'fam.info.held', 'fam.info.support', 'fam.info.warned', 'snd.bwarn'];
  for (const lang of ['nb', 'en']) { for (const k of keys) { const t = I18.tl(lang, k, { n: 2, pct: 30 }); assert.ok(t && t !== k && !/\{|\bundefined\b/.test(t), `${lang}: ${k}`); assert.ok(!/\b(tast|key|press [A-Z]\b)/i.test(t), `${lang}: ${k} nevner ikke taster`); } }
  assert.match(I18.tl('nb', 'fam.close'), /hengende håret/);
  const html = read('index.html'); assert.ok(/'build_family', 'build_family_view'/.test(html), 'nye moduler står i files i index.html');
  const main = read('main.js'); assert.ok(/sl\('buildphys', 'bygging'/.test(main), 'valget Byggefysikk i gruppa Bygging'); for (const k of ['buildfam_mass', 'buildfam_grace', 'buildfam_hard', 'buildfam_floor', 'buildfam_anchor']) assert.ok(new RegExp(`(rg|fl)\\('${k}', 'admin'`).test(main), `${k} er et admin-valg`);
  assert.ok(/tlm\.buildphys/.test(main) && /setFamCfg\(/.test(main));
  const SU = await import('./settings_util.js'); assert.equal(SU.LAYOUT.bygging[0], 'buildphys', 'øverst i Bygging'); const ST = read('settings_text.js'); assert.ok(/buildphys/.test(ST));
  assert.ok((await import('./privacy_logic.js')).ALLOWED_REPORT_FIELDS.includes('buildPhys'), 'modusen står i testrapporten');
  const bjs = read('build.js'); assert.ok(/logEv\('bygg', `varsel /.test(bjs) && /holdt på nådetid/.test(bjs) && /byggefysikk \$\{/.test(bjs), 'modus, varsler og «holdt på nådetid» logges');
  assert.ok(/buildphys/.test(read('docs/INNSTILLINGER.md')), 'docs/INNSTILLINGER.md'); assert.ok(/famMassK/.test(read('docs/NIVAER.md')), 'docs/NIVAER.md'); assert.ok(/bwarn/.test(read('docs/LYD.md')), 'docs/LYD.md');
  const CH = await import('./changes_data.js'), row = (CH.CHANGES || CH.default || Object.values(CH)[0]).find((c) => c.id === 'r247-familiemodus'); assert.ok(row && row.level === 'bygglab', 'NYTT-rad med level i Bygglab');
  assert.ok(/test_buildfamily\.mjs/.test(read('package.json')), 'testen står i npm test');
  const css = (await import('./build_family_view.js')).famCss(); assert.ok(/pointer-events:none/.test(css) && /\.bfam\.on\.hid\{display:none\}/.test(css), 'merket tar ikke trykk og skjules bak resultatkortet');
}

// ---------- 10) byggeskjermen mot en DOM-stubb: Bygglab-sted i Familie og Ingeniør, Hyllebroen ----------
{
  const mkEl = () => { const el = { style: { setProperty() {} }, dataset: {}, children: [], _l: {}, _html: '', cls: '', textContent: '', get parentNode() { return { querySelector: () => mkEl(), appendChild() {} }; }, classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c, f) { (f === undefined ? !this._s.has(c) : f) ? this._s.add(c) : this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    appendChild(c) { this.children.push(c); return c; }, addEventListener(t, f) { (this._l[t] ||= []).push(f); }, removeEventListener() {}, setPointerCapture() {}, releasePointerCapture() {}, setAttribute() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844, right: 390, bottom: 844 }), closest: () => null, remove() {},
    getContext: () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 80 }) : () => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) }),
    querySelector: () => mkEl(), querySelectorAll: () => [], set innerHTML(v) { this._html = v; }, get innerHTML() { return this._html; }, width: 0, height: 0 }; return el; };
  const body = mkEl(); globalThis.document = { body, createElement: mkEl, head: mkEl(), getElementById: () => null, querySelector: () => mkEl() };
  globalThis.window = globalThis; globalThis.innerWidth = 390; globalThis.innerHeight = 844; globalThis.devicePixelRatio = 2; globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {}; globalThis.requestAnimationFrame = () => 0; globalThis.cancelAnimationFrame = () => {};
  const { createBuildMode } = await import('./build.js');
  const mkBm = (LV, lid) => { const log = [], sounds = []; const bm = createBuildMode({ scene: { add() {}, remove() {} }, LEVEL: JSON.parse(JSON.stringify(LV)), player: { x: 0, y: 2, z: 0, onGround: true, state: 'ground' }, $: () => mkEl(), T: (k, v) => k + (v ? JSON.stringify(v) : ''), logEv: (t, d) => log.push([t, d]), toast() {}, TOUCH: true, buzz() {}, audio: { bwarn: (m) => sounds.push(m) }, isPlay: () => true, isMenu: () => false, isBoss: () => false, isWon: () => false, isOv: () => false, getSnap: () => true, setSnap() {}, allParts: () => true, onChange() {}, levelId: lid, getBuildUx: () => true, getSwapSteel: () => true, getStage: () => ({ on: true, massK: 1, budgetK: 1, lock: false }) }); return { bm, log, sounds }; };
  const adv = (bm, n = 8000) => { for (let i = 0; i < n && bm.running; i++) bm.update(1 / 60, true); };
  const has = (log, re) => log.some(([t, d]) => t === 'bygg' && re.test(d));
  const L2 = JSON.parse(read('tools/ref/bygglab_rom.level.json')); GP.ensurePlayGrid(L2.build.sites);
  const open = (id) => { const x = mkBm(L2, 'bygglab'); x.bm.update(0.016, true); assert.ok(x.bm.open(id, { force: true }), `åpner ${id}`); assert.ok(x.bm.grid.on || x.bm.grid.toggle(), 'rutenett'); x.bm.update(0.016, true); return x; };

  // Familie (standard): kongestolpen av tre holder, på hengende håret
  F.resetFamCfg(); F.setFamCfg({ mode: 'familie' });   // R255: standard er nå Bro på sted 8; Familie velges her for å sjekke den som før
  { const { bm, log, sounds } = open('lab8'); assert.equal(bm.fam.mode, 'familie'); assert.equal(bm.fam.badge.mode, 'familie', 'merket viser modusen'); assert.ok(has(log, /^byggefysikk vist: familie/));
    assert.equal(bm.fam.netKey(), 'bygglab:lab8:fam', 'egen besteliste for Familie'); assert.equal(bm.fam.text(), '', 'ingen tekst før prøven');
    assert.ok(bm.importText(SOL8)); assert.ok(bm.startTry()); assert.ok(has(log, /byggefysikk familie \(vekt 0\.15/), 'modusen og verdiene logges ved PRØV'); adv(bm);
    if (process.env.DBG) console.log(log.filter(([t]) => t === 'bygg').map(([, d]) => d).join('\n')); assert.equal(bm.result.state, 'won', 'holder i Familie'); assert.equal(bm.fam.text(), 'fam.close', '«på hengende håret» under resultatet'); assert.ok(bm.fam.sum.close && bm.fam.sum.supported >= 1);
    assert.ok(has(log, /^varsel \S+ \(\w+, wood\) ved [\d.]+ s: \d+ % av grensen/), 'varselet logges'); assert.ok(has(log, /^holdt på nådetid \S+: over grensen i [\d.]+ s/), '«holdt på nådetid» logges'); assert.ok(has(log, /^byggefysikk familie: .*\d+ holdt på nådetid.*\(lab8, holdt\)/), 'oppsummeringen logges');
    assert.ok(sounds.includes('wood') && sounds.every((m) => m === 'wood' || m === 'steel'), 'tre knirker (R309: med stiv fysikk tar stålgulvet også last og kan knirke; lyden følger materialet)'); const info = bm.fam.info(); assert.match(info, /fam\.info\.mode\.familie/); assert.match(info, /fam\.info\.held/); assert.match(info, /fam\.info\.support/, '(i)-knappen sier hvorfor det holdt');
    assert.match(bm.fam.line(), /^byggefysikk familie/, 'linja til testrapporten'); assert.ok(bm.fam.badge.el.classList.contains('hid'), 'merket ligger ikke over resultatkortet');
    bm.stopTry(); bm.update(0.016, true); assert.equal(bm.fam.text(), '', 'tilbake i bygging: teksten er borte'); assert.equal(bm.fam.sum, null); assert.ok(!bm.fam.badge.el.classList.contains('hid'), 'og merket er tilbake');
    // en flat rad av tre feiler også i Familie, og hintet «bytt til stål» kommer som før (R128)
    const B = mkB(siteOf('lab8')); GP.applySpec(B, rowSpec(siteOf('lab8'), 'wood')); assert.ok(bm.importText(G.gridExport(B))); assert.ok(bm.startTry()); adv(bm);
    assert.equal(bm.result.state, 'lost', 'flat rad av tre feiler i Familie'); assert.equal(bm.fam.text(), 'fam.lostWarn', 'teksten sier at den var over grensen for lenge'); assert.ok(bm.swp.hint, 'hintet etter feilet prøve finnes i Familie'); assert.ok(has(log, /\(lab8, tapte\)/)); }

  // Ingeniør: samme bygg ryker, ingen varsler, gammel nøkkel
  F.setFamCfg({ mode: 'ingenior' });
  { const { bm, log, sounds } = open('lab8'); assert.equal(bm.fam.mode, 'ingenior'); assert.equal(bm.fam.badge.mode, 'ingenior'); assert.equal(bm.fam.netKey(), 'bygglab:lab8');
    assert.ok(bm.importText(KING8)); assert.ok(bm.startTry()); assert.ok(has(log, /byggefysikk ingenior/)); adv(bm);
    assert.equal(bm.result.state, 'lost', 'ryker i Ingeniør (fysikken som før)'); assert.equal(bm.fam.text(), ''); assert.equal(sounds.length, 0); assert.ok(!has(log, /^varsel |^holdt på nådetid/)); assert.match(bm.fam.info(), /^fam\.info\.mode\.ingenior/); }

  // R315: Hyllebroen (vanlig brett) har Familie som standard, og fysikkmerket vises; med scope 'lab' (første runde) er det Ingeniør, og merket sier det
  F.resetFamCfg();
  { const bro = lvl('bro'); GP.ensurePlayGrid(bro.build.sites); const { bm } = mkBm(bro, 'bro'); bm.update(0.016, true); assert.ok(bm.open(bro.build.sites[0].id, { force: true })); bm.update(0.016, true); assert.equal(bm.fam.mode, 'bro', 'Hyllebroen har Bro (R361)'); assert.equal(bm.fam.badge.mode, 'bro', 'merket vises på vanlige brett (R315)'); assert.ok(/:fam$/.test(bm.fam.netKey()), 'egen besteliste for Familie'); }
  // R452: rommene har lik styrke, målt i standardfysikken: verken scope 'lab' eller Ingeniør i ⚙ endrer Hyllebroen
  for (const cfg of [{ scope: 'lab' }, { mode: 'ingenior' }]) { F.resetFamCfg(); F.setFamCfg(cfg); const bro = lvl('bro'); GP.ensurePlayGrid(bro.build.sites); const { bm } = mkBm(bro, 'bro'); bm.update(0.016, true); assert.ok(bm.open(bro.build.sites[0].id, { force: true })); bm.update(0.016, true); assert.equal(bm.fam.mode, 'bro', JSON.stringify(cfg)); assert.equal(bm.fam.badge.mode, 'bro'); assert.ok(/:fam$/.test(bm.fam.netKey())); }
  F.resetFamCfg();
}
// ---------- måleren «Tåler» regner i samme byggefysikk som PRØV (v2.314) ----------
{
  F.resetFamCfg(); const C = await import('./build_capacity.js'), s7 = siteOf('lab7'); let more = 0;
  for (const sol of s7.lab.solutions) { const def = { site: s7, placed: sol.placed, links: sol.links }, e = C.capacity(def, {}).n, f = C.capacity(def, { ...F.famOptsOf('familie') }).n; assert.ok(f >= e, `${sol.name}: Familie tåler minst like mye (${f} mot ${e})`); if (f > e) more++; }
  assert.ok(more >= 1, 'lette staver gir utslag i måleren'); assert.ok(/capacity\(.*famOpts\(active\)/.test(read('build.js')), 'byggeskjermen sender byggefysikken til måleren');
}
F.resetFamCfg();
console.log('test_buildfamily: ok');
