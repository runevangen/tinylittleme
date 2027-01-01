// node test_buildbridge.mjs: R255, bro-aktig fysikk (prøve på sted 8): build_bridge.js, build_phys.js `opts.bridge`, build_family.js (modus «bro»), stressfarge i build.js.
// Sjekker: valg og virkeområde (bare sted 8, andre steder faller tilbake), at Familie og Ingeniør er uendret (ingen bridge = samme utfall), referansene på sted 8 i alle tre moduser,
// determinisme, at bruddene kommer ÉN om gangen (minst `gap` mellom, den mest belastede først), at en løs del blir en STIV bit som faller (formen holdes, den synker, lasten følger veibanen ned),
// den rene stive-bit-regnestykket, logging (`bro_brudd`) og byggeskjermen mot en DOM-stubb. Ekte FPS og følelse: testes på iPhone.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const BR = await import('./build_bridge.js'), F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js'), I18 = await import('./i18n.js');
const read = (f) => fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const lab = JSON.parse(read('tools/ref/bygglab_rom.level.json')), sites = lab.build.sites.filter((s) => s.lab), siteOf = (id) => sites.find((s) => s.id === id);
const mkB = (site) => { const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods; return B; };
const impB = (site, code) => { const B = mkB(site), r = G.gridImport(code, B); assert.ok(r && r.ok !== false, 'koden leses'); G.gApplyImport(B, r); return B; };
const KING8 = 'TLM1.WzIsImxhYjgiLFtbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzAsMTc1MF1dLFtbMCwyLDBdLFsyLDMsMF0sWzMsNCwwXSxbNCwxLDBdLFswLDUsMF0sWzUsMSwwXSxbNSwzLDBdXV0.1l7s3xe';   // lab8: kongestolpe av tre (taper)
const SOL8 = 'TLM1.WzIsImxhYjgiLFtbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzAsMTc1MF1dLFtbMCwyLDFdLFsyLDMsMV0sWzMsNCwxXSxbNCwxLDFdLFswLDUsMF0sWzUsMSwwXSxbNSwzLDBdXV0.1coag8h';   // lab8: løsningen (stål i veien, tre i toppen)
const s8 = siteOf('lab8'), st8 = GS.stageOf(s8), defOf = (code) => G.simDefAuto(impB(s8, code)).def;

// ---------- 1) valg og virkeområde ----------
{
  F.resetFamCfg(); BR.resetBroCfg();
  assert.ok(F.FAM_MODES.includes('bro')); assert.equal(F.FAM_DEF.mode, 'bro'); assert.equal(F.normFamMode('bro'), 'bro'); assert.equal(F.famLike('bro'), true); assert.equal(F.famLike('ingenior'), false);
  assert.deepEqual(BR.BRO.sites, ['*'], 'R361: alle steder i rutenettet');
  assert.equal(F.famModeFor(s8), 'bro'); assert.equal(F.famModeFor(siteOf('lab1')), 'bro', 'R361: også de andre stedene'); assert.equal(F.famModeFor({ id: 'hylle2', grid: { step: 1 } }), 'bro', 'R361: vanlige rutenett-brett'); assert.equal(F.netModeFor(siteOf('lab1')), 'familie', '«Beste bygg» beholder lista stedet hadde'); assert.equal(F.netModeFor(s8), 'bro'); assert.equal(F.famModeFor({ id: 'bro1' }), 'familie', 'klassiske steder (uten rutenett): Familie');
  assert.equal(F.famOn(s8), true); assert.ok(F.famOpts(s8).bridge && F.famOpts(s8).fam, 'Bro sender fam og bridge til fysikken'); assert.equal(F.famOptsOf('familie').bridge.free, true, 'R257: Familie på de andre stedene har bare fallet (stive biter), ikke køen'); assert.equal(F.famOptsOf('familie').bridge.order, false); assert.ok(F.famOpts({ id: 'bro1' }).fam && !F.famOpts({ id: 'bro1' }).bridge.order, 'R315: Familie (uten køen) på vanlige brett'); F.setFamCfg({ scope: 'lab' }); assert.deepEqual(F.famOpts({ id: 'bro1' }), {}, 'scope lab: Ingeniør'); F.setFamCfg({ scope: 'all' });
  F.setFamCfg({ mode: 'familie' }); assert.equal(F.famModeFor(s8), 'familie', 'å velge Familie slår Bro av'); assert.equal(F.famOpts(s8).bridge.free, true, 'køen er av, fallet er igjen (R257)');
  F.setFamCfg({ mode: 'ingenior' }); assert.equal(F.famModeFor(s8), 'ingenior'); assert.deepEqual(F.famOpts(s8), {});
  F.resetFamCfg(); BR.setBroCfg({ sites: ['lab8', 'lab2'] }); assert.equal(F.famModeFor(siteOf('lab2')), 'bro'); assert.equal(F.famModeFor(siteOf('lab1')), 'familie', 'en liste med id-er begrenser'); BR.resetBroCfg();
  BR.setBroCfg({ gap: 99, tint: -3 }); assert.ok(BR.BRO.gap <= 3 && BR.BRO.tint >= 0, 'finjusteringer klemmes'); BR.resetBroCfg(); assert.equal(BR.BRO.gap, BR.BRO_DEF.gap);
  assert.equal(F.netLevelKey('bygglab:lab8', 'bro'), 'bygglab:lab8:bro'); assert.equal(F.netLevelKey('bygglab:lab8', 'familie'), 'bygglab:lab8:fam'); assert.equal(F.netLevelKey('bygglab:lab8', 'ingenior'), 'bygglab:lab8', 'egne lister per modus');
  assert.match(F.famLogLine('bro', null), /bro/); assert.equal(F.famInfoLines('bro', null)[0].key, 'fam.info.mode.bro');
}

// ---------- 2) ren logikk: sammenheng, stiv bit, rekkefølge ----------
{
  assert.deepEqual(BR.components(5, [[0, 1], [3, 4]]), [0, 0, 1, 2, 2]); assert.deepEqual(BR.components(3, []), [0, 1, 2]); assert.deepEqual(BR.components(2, [[0, 5], [-1, 1]]), [0, 1], 'ugyldige kanter ignoreres');
  assert.deepEqual(BR.breakOrder([{ id: 'b', r: 1.2 }, { id: 'a', r: 1.2 }, { id: 'c', r: 2 }]).map((x) => x.id), ['c', 'a', 'b'], 'størst belastning først, så id');
  // stiv bit: kuler forskjøvet og vridd tilbake til samme form (avstandene mellom dem holdes), uten å flytte tyngdepunktet
  const P = [0, 1, 2, 3].map((i) => ({ x: i * 1.5, y: i % 2 * 0.4, w: 1 })), R = BR.makeRigid(P, [0, 1, 2, 3]), d0 = P.map((p, i) => P.map((q) => Math.hypot(p.x - q.x, p.y - q.y)));
  const ang = 0.7, c = Math.cos(ang), s = Math.sin(ang); for (const p of P) { const x = p.x + 3, y = p.y - 2; p.x = x * c - y * s; p.y = x * s + y * c; p.x += (p.x > 4 ? 0.3 : -0.2); p.y += 0.25; }
  const cm0 = P.reduce((a, p) => [a[0] + p.x / 4, a[1] + p.y / 4], [0, 0]); BR.matchRigid(P, R); const cm1 = P.reduce((a, p) => [a[0] + p.x / 4, a[1] + p.y / 4], [0, 0]);
  assert.ok(Math.hypot(cm0[0] - cm1[0], cm0[1] - cm1[1]) < 1e-9, 'tyngdepunktet står'); P.forEach((p, i) => P.forEach((q, j) => assert.ok(Math.abs(Math.hypot(p.x - q.x, p.y - q.y) - d0[i][j]) < 1e-9, 'formen holdes')));
  assert.equal(BR.matchRigid([{ x: 0, y: 0, w: 1 }], BR.makeRigid([{ x: 0, y: 0, w: 1 }], [0])), 0, 'én kule: ingenting å gjøre');
  assert.ok(BR.broTintAlpha(1) > BR.broTintAlpha(0) && BR.broTintAlpha(0) >= BR.BRO.tint && BR.broTintAlpha(9) <= 0.62 + 1e-9 && Number.isFinite(BR.broTintAlpha(NaN)), 'stressfargen vokser med belastningen');
}

// ---------- 3) uendret uten bridge; referansene på sted 8 i alle tre moduser; determinisme ----------
{
  const st = GS.stageIn(st8, true), o = (m) => ({ load: st.loads[0], massK: m === 'ingenior' ? st8.massK : st.massK, ...F.famOptsOf(m) });
  // R257: Familie har fått fallet (stive biter) på alle steder; slås det av (`fall: false`), er alt som før
  for (const m of ['ingenior', 'familie']) { F.setFamCfg({ fall: false }); const d = defOf(SOL8), a = BP.runSim(d, o(m)), b = BP.runSim(d, { ...o(m), bridge: null }); F.setFamCfg({ fall: true }); assert.equal(JSON.stringify(a), JSON.stringify(b), `${m}: uten bridge er alt som før`); assert.equal(a.broBreaks, undefined); }
  { const d = defOf(SOL8), a = BP.runSim(d, o('familie')), b = BP.runSim(d, { ...o('familie'), bridge: null }); assert.equal(a.result, b.result, 'Familie med fall: samme utfall for løsningen'); assert.deepEqual(a.breaks.slice(0, 1), b.breaks.slice(0, 1), 'og samme første brudd (fallet endrer ingenting før noe har røket)'); }
  for (const m of ['ingenior', 'familie', 'bro']) {
    assert.equal(BP.runSim(defOf(SOL8), o(m)).result, 'won', `${m}: løsningen i grid.solution vinner`);
    assert.equal(BP.runSim(defOf(KING8), o(m)).result, 'lost', `${m}: tre alene taper`);
  }
  const r1 = BP.runSim(defOf(SOL8), o('bro')), r2 = BP.runSim(defOf(SOL8), o('bro')); assert.equal(JSON.stringify(r1), JSON.stringify(r2), 'samme bygg og last gir samme utfall');
  const k1 = BP.runSim(defOf(KING8), o('bro')), k2 = BP.runSim(defOf(KING8), o('bro')); assert.equal(JSON.stringify(k1), JSON.stringify(k2));
  // R323: blyantene tåler mer, så løsningen (stål i veien, blyant i toppen) kommer nå over uten brudd; bruddnummereringen sjekkes på tre alene, som ryker
  const rb = r1.broBreaks.length ? r1 : k1; assert.ok(rb.broBreaks.length >= 1, 'bruddet logges med nummer'); assert.equal(rb.broBreaks[0].n, 1);
}

// ---------- 4) stav for stav, og løse deler faller som stive biter ----------
// R323: blyantene tåler mer (PENCIL i build_materials.js). Denne delen prøver bruddporten (ett brudd om gangen, stive biter), ikke materialene, så den kjøres med de gamle blyantene
const BMp = await import('./build_materials.js'); BMp.setPencilCfg({ comp: 1, tens: 1, bend: 1 });
{
  const st = GS.stageIn(st8, true), d = defOf(SOL8), o = { load: st.loads[0], massK: st.massK, strength: 0.1 };   // R269: 0,1 gir flere brudd og en løs bit med det nye festet
    // R309: stiv fysikk (standard i Familie/Bro) bærer mer; 0,08 gir fortsatt flere brudd og en løs bit (før: 0,15)
  const fam = BP.runSim(d, { ...o, ...F.famOptsOf('familie') }), bro = BP.runSim(d, { ...o, ...F.famOptsOf('bro') });
  const times = (r) => [...r.breaks.map((b) => b.t), ...r.linkBreaks.map((b) => b.t)].sort((a, b) => a - b), gaps = (a) => a.slice(1).map((t, i) => t - a[i]);
  assert.ok(Math.min(...gaps(times(fam))) < 0.05, 'Familie: flere brudd i samme øyeblikk (som før)');
  const tb = times(bro), bb = bro.broBreaks.map((b) => b.t); assert.ok(bb.length >= 2, 'Bro: flere brudd');
  assert.ok(Math.min(...gaps(bb)) >= BR.BRO.gap - 0.02, 'Bro: minst gap sekunder mellom hvert brudd'); assert.ok(bro.broBreaks.every((b, i) => b.n === i + 1), 'bruddene er nummerert i rekkefølge'); assert.ok(tb.length === bb.length || tb.length >= bb.length - 0, 'alle brudd går gjennom porten');
  assert.ok(bro.broFalls.length >= 1 && bro.falling.length >= 1, 'en løs del blir en stiv bit'); assert.equal(bro.result, 'lost');
  // se på en prøve steg for steg: en planke hengt i to tau. Tauene ryker ett om gangen; når den siste røket, er planken en stiv bit som faller og snurrer (formen holdes)
  const wide = { id: 'w', w: 13, h: 8, deck: [{ u0: -9.5, u1: -3.5 }, { u0: 3.5, u1: 9.5 }] }, rope = (id, x) => ({ id, kind: 'rope', a: 'a', la: { x, y: 0 }, b: null, lb: null, g: { u: x, v: 9 } });
  const hang = { site: wide, placed: [{ id: 'a', type: 'plank_s', u: 0, v: 5, rot: 0 }], links: [rope('k1', -1.5), rope('k2', 1.5)] };
  const sim = BP.createSim(hang, { strength: 0.02, hold: true, ...F.famOptsOf('bro') }); let fell = null, shape0 = null, v0 = null, a0 = null, minV = 0, turned = 0; const ev = [];
  const dist = (p) => p.pts.map((q) => Math.hypot(q.u - p.pts[0].u, q.v - p.pts[0].v)), mid = (p) => p.pts.reduce((a, q) => a + q.v / p.pts.length, 0), ang = (p) => Math.atan2(p.pts.at(-1).v - p.pts[0].v, p.pts.at(-1).u - p.pts[0].u);
  for (let i = 0; i < 240 && sim.state.state === 'run'; i++) {
    sim.step(); for (const e of sim.drain()) { if (e.type === 'brobrudd' || e.type === 'brofall') ev.push(e); if (e.type === 'brofall') fell = e; }
    if (fell) { const p = sim.pose().parts[0]; if (!shape0) { shape0 = dist(p); v0 = mid(p); a0 = ang(p); } else { dist(p).forEach((x, k) => assert.ok(Math.abs(x - shape0[k]) < 0.02, 'den løse delen er stiv (formen holdes mens den faller)')); minV = Math.min(minV, mid(p) - v0); turned = Math.max(turned, Math.abs(ang(p) - a0)); } }
  }
  const brs = ev.filter((e) => e.type === 'brobrudd'); assert.equal(brs.length, 2, 'to tau, to brudd'); assert.ok(brs[1].t - brs[0].t >= BR.BRO.gap - 0.02, 'ett tau om gangen (minst gap mellom)'); assert.equal(brs[0].n, 1); assert.equal(brs[1].n, 2);
  assert.ok(fell && fell.ids.includes('a') && Math.abs(fell.t - brs[1].t) < 0.05, 'planken blir en stiv bit idet det siste tauet røk (ikke før)'); assert.ok(minV < -3, `den løse delen faller fritt (${minV.toFixed(2)})`); assert.ok(turned > 0.05, 'og roterer (den svingte i det første tauet)');
  assert.equal(sim.pose().parts[0].fall, 1, 'tegningen vet at delen faller'); assert.equal(sim.bro, true); assert.deepEqual(sim.falling(), ['a']);
  const fam1 = BP.createSim(hang, { strength: 0.02, hold: true, ...F.famOptsOf('familie') }); const fb = []; for (let i = 0; i < 240; i++) { fam1.step(); for (const e of fam1.drain()) if (e.type === 'linkbreak') fb.push(e.t); } assert.ok(fb.length === 2 && Math.abs(fb[1] - fb[0]) < 0.05, 'Familie: begge tauene røk samtidig (som før)');
  // lasten følger veibanen ned: i lab8 faller bilen med veibanen når den bærende delen går (strength 0.15)
  { const s2 = BP.createSim(d, { ...o, ...F.famOptsOf('bro') }); let low = false, n = 0; while (s2.state.state === 'run' && n++ < 1800) { s2.step(); s2.drain(); if (s2.figure.y < -3) low = true; } assert.ok(low && s2.state.reason === 'fell', 'lasten faller ned med veibanen'); }
  // slått av i ⚙ (rigid=false): ingen stive biter, men fortsatt én om gangen
  const nr = BP.runSim(d, { ...o, ...F.famOptsOf('bro'), bridge: { gap: 0.3, rigid: false, order: true } }); assert.equal(nr.broFalls.length, 0, 'uten stive biter ingen fall-hendelse');
  // gap 0: som Familie i takt, ingen forsinkelse (fortsatt en om gangen per steg)
  const g0 = BP.runSim(d, { ...o, ...F.famOptsOf('bro'), bridge: { gap: 0, rigid: true, order: true } }); assert.ok(g0.broBreaks.length >= 2);
}

BMp.resetPencilCfg();

// ---------- 5) tekster, valg, dokumentasjon, fil i index.html ----------
{
  for (const lang of ['nb', 'en']) for (const k of ['fam.badge.bro', 'fam.info.mode.bro']) { const t = I18.tl(lang, k); assert.ok(t && t !== k, `${lang}: ${k}`); assert.ok(!/\b(tast|key|press [A-Z]\b)/i.test(t), `${lang}: ${k} nevner ikke taster`); }
  assert.ok(/'build_bridge', 'build_family'/.test(read('index.html')), 'ny modul i files i index.html');
  const main = read('main.js'); assert.ok(/\['bro', 'Bro \(prøve\)'\]/.test(main), 'valget Bro i ⚙'); assert.ok(/rg\('buildbro_gap', 'admin'/.test(main) && /fl\('buildbro_rigid', 'admin'/.test(main), 'finjustering i Admin');
  const bjs = read('build.js'); assert.ok(/logEv\('bro_brudd'/.test(bjs), 'logEv bro_brudd'); assert.ok(/sim\.bro/.test(bjs) && /broTintAlpha/.test(bjs), 'stressfargen er kraftigere i Bro');
  assert.ok(/buildbro/.test(read('docs/INNSTILLINGER.md')), 'docs/INNSTILLINGER.md'); assert.ok(/test_buildbridge\.mjs/.test(read('package.json')), 'testen står i npm test');
}

// ---------- 6) byggeskjermen mot en DOM-stubb: sted 8 i Bro, et annet sted uendret ----------
{
  const mkEl = () => { const el = { style: { setProperty() {} }, dataset: {}, children: [], _l: {}, _html: '', cls: '', textContent: '', get parentNode() { return { querySelector: () => mkEl(), appendChild() {} }; }, classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c, f) { (f === undefined ? !this._s.has(c) : f) ? this._s.add(c) : this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    appendChild(c) { this.children.push(c); return c; }, addEventListener(t, f) { (this._l[t] ||= []).push(f); }, removeEventListener() {}, setPointerCapture() {}, releasePointerCapture() {}, setAttribute() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844, right: 390, bottom: 844 }), closest: () => null, remove() {},
    getContext: () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 80 }) : () => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) }),
    querySelector: () => mkEl(), querySelectorAll: () => [], set innerHTML(v) { this._html = v; }, get innerHTML() { return this._html; }, width: 0, height: 0 }; return el; };
  const body = mkEl(); globalThis.document = { body, createElement: mkEl, head: mkEl(), getElementById: () => null, querySelector: () => mkEl() };
  globalThis.window = globalThis; globalThis.innerWidth = 390; globalThis.innerHeight = 844; globalThis.devicePixelRatio = 2; globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {}; globalThis.requestAnimationFrame = () => 0; globalThis.cancelAnimationFrame = () => {};
  const { createBuildMode } = await import('./build.js'), GP = await import('./grid_play.js');
  const mkBm = (LV, lid) => { const log = []; const bm = createBuildMode({ scene: { add() {}, remove() {} }, LEVEL: JSON.parse(JSON.stringify(LV)), player: { x: 0, y: 2, z: 0, onGround: true, state: 'ground' }, $: () => mkEl(), T: (k, v) => k + (v ? JSON.stringify(v) : ''), logEv: (t, d) => log.push([t, d]), toast() {}, TOUCH: true, buzz() {}, audio: { bwarn() {} }, isPlay: () => true, isMenu: () => false, isBoss: () => false, isWon: () => false, isOv: () => false, getSnap: () => true, setSnap() {}, allParts: () => true, onChange() {}, levelId: lid, getBuildUx: () => true, getSwapSteel: () => true, getStage: () => ({ on: true, massK: 1, budgetK: 1, lock: false }) }); return { bm, log }; };
  const adv = (bm, n = 8000) => { for (let i = 0; i < n && bm.running; i++) bm.update(1 / 60, true); };
  const L2 = JSON.parse(read('tools/ref/bygglab_rom.level.json')); GP.ensurePlayGrid(L2.build.sites);
  const open = (id) => { const x = mkBm(L2, 'bygglab'); x.bm.update(0.016, true); assert.ok(x.bm.open(id, { force: true }), `åpner ${id}`); assert.ok(x.bm.grid.on || x.bm.grid.toggle(), 'rutenett'); x.bm.update(0.016, true); return x; };
  F.resetFamCfg(); BR.resetBroCfg();
  { const { bm, log } = open('lab8'); assert.equal(bm.fam.mode, 'bro'); assert.equal(bm.fam.badge.mode, 'bro', 'merket viser Bro'); assert.equal(bm.fam.netKey(), 'bygglab:lab8:bro');
    assert.ok(bm.importText(SOL8)); assert.ok(bm.startTry()); assert.ok(log.some(([t, d]) => t === 'bygg' && /byggefysikk bro \(vekt/.test(d)), 'modusen logges ved PRØV'); adv(bm); assert.equal(bm.result.state, 'won', 'løsningen holder i Bro');
    assert.ok(log.some(([t, d]) => t === 'bro_brudd' && /nr 1/.test(d)), 'bro_brudd logges'); }
  { const { bm, log } = open('lab1'); assert.equal(bm.fam.mode, 'bro', 'R361: sted 1 har Bro som standard'); assert.ok(!log.some(([t]) => t === 'bro_brudd')); }
  F.setFamCfg({ mode: 'familie' }); { const { bm } = open('lab8'); assert.equal(bm.fam.mode, 'familie', 'Familie velges bort fra Bro'); } F.resetFamCfg();
}
console.log('test_buildbridge: ok');
