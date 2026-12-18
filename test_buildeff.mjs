// R237: node test_buildeff.mjs: Vanskelig-serien i Byggeskolen (sted 11–15: faa, tung, hull, skraa, slutt): faste begrensninger (stavbudsjett `maxRods`, trangt budsjett, tung last, bredt hull, skrå grunn),
// poeng for effektiv bygging (build_eff_logic.js), en rett rad av én type (tre, stål, tau) vinner ikke, kjente løsninger vinner innenfor begrensningene, og byggeskjermen mot en DOM-stubb. Ekte følelse og FPS: testes på iPhone.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), BB = await import('./build_budget.js'), GS = await import('./grid_stage.js'), EF = await import('./build_eff_logic.js'), I18 = await import('./i18n.js'), RO = await import('./build_roles.js');
const lab = JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8'));
const sites = lab.build.sites, site = (k) => sites.find((s) => s.lab.key === k);
const KEYS = ['faa', 'tung', 'hull', 'skraa', 'slutt'];

const mk = (k) => { const B = BL.createBuild(JSON.parse(JSON.stringify(site(k))), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); return B; };
const build = (k, spec, free = false) => { const B = mk(k); if (free) delete B.rg.maxRods; const ids = G.mainAnchors(site(k)).map((_, i) => 'a' + (i + 1)); for (const [u, v] of spec.nodes || []) ids.push(G.gAddNode(B, u, v).node.id); for (const [a, b, m] of spec.rods) { const r = G.gAddRod(B, ids[a], ids[b], m); assert.ok(r.ok, `${k}: ${JSON.stringify(r)}`); } return B; };
const run = (k, B) => { const st = GS.stageOf(site(k)); return st.loads.map((l) => BP.runSim(G.simDefAuto(B).def, { load: l, massK: st.massK }).result); };   // som i spillet (PRØV): lasten kjører bare på veien
const wins = (k, B) => run(k, B).every((x) => x === 'won');
const judge = (k, B) => GS.judge(B.site, GS.stageOf(site(k)), B.placed, B.links, { loadsDone: wins(k, B) });

// kjente løsninger (rutenettpunkter; 0 og 1 er ankrene, 2.. er nodes i rekkefølge)
const SOL = {   // R246: tau er ikke vei lenger, så løsningene er stål: på gap 7 én kort og én lang stav (1,75 + 5,25, kostnad 11), på gap 9 to like staver midt over (kostnad 14)
  faa: { nodes: [[-1.75, 0]], rods: [[0, 2, 'steel'], [2, 1, 'steel']] },
  tung: { nodes: [[-1.75, 0]], rods: [[0, 2, 'steel'], [2, 1, 'steel']] },
  hull: { nodes: [[0, 0]], rods: [[0, 2, 'steel'], [2, 1, 'steel']] },
  skraa: { nodes: [[-1.625, 0]], rods: [[2, 0, 'steel'], [2, 1, 'steel']] },
  slutt: { nodes: [[0, 0]], rods: [[0, 2, 'steel'], [2, 1, 'steel']] },
};

// ---------- 1) stedene som data ----------
{
  assert.deepEqual(sites.slice(10, 15).map((s) => s.lab.key), KEYS, 'sted 11–15 i rekkefølge'); assert.deepEqual(sites.slice(10, 15).map((s) => s.lab.n), [11, 12, 13, 14, 15]);
  assert.ok(sites.every((s) => s.lab.of === 16), 'of = 16 på alle (R296: sted 16 Langt spenn)');
  for (const k of KEYS) {
    const s = site(k), st = GS.stageOf(s); assert.ok(st && st.maxRods >= 2 && st.maxRods <= 5, `${k}: stavbudsjett`); assert.ok(st.budget <= 14, `${k}: trangt budsjett`);   // R246: uten tau som vei er stål eneste som holder; billigste stål-løsning koster 11 (gap 7) og 14 (gap 9), så budsjettet er satt like over
    assert.ok(s.grid.stars.three.cost <= s.grid.stars.two.cost && s.grid.stars.two.cost <= st.budget, `${k}: stjerner innenfor budsjettet`); assert.ok(s.grid.stars.two.parts <= st.maxRods, `${k}: stjerner innenfor stavbudsjettet`);
    assert.ok(s.lab.solutions.length >= 2 && s.ref.placed.length >= 1, `${k}: klassiske løsninger finnes`); assert.equal(s.d, 4); assert.ok(sites.some((q) => q.id === s.id));
  }
  assert.ok(GS.stageOf(site('bro')).maxRods === undefined, 'gamle steder har ikke stavbudsjett'); assert.equal(EF.hasEff(GS.stageOf(site('bro'))), false); assert.equal(EF.hasEff(GS.stageOf(site('faa'))), true);
  assert.equal(GS.stageOf({ id: 'x', grid: { stage: { loads: ['car'], budget: 5, maxRods: 99 } } }).maxRods, GS.STAGE.rodsMax, 'stavbudsjettet begrenses'); assert.equal(GS.stageOf({ id: 'x', grid: { stage: { loads: ['car'], budget: 5, maxRods: -2 } } }).maxRods, undefined); assert.equal(GS.stageScaled(site('faa'), { budgetK: 2 }).maxRods, 3, 'admin-faktor rører ikke staver');
  // gap og grunn: bredt hull, og skrå grunn med høyere høyre side
  for (const k of ['hull', 'slutt']) { const a = G.mainAnchors(site(k)); assert.ok(a[1].u - a[0].u > G.MAX_LEN, `${k}: ingen stav rekker over alene (${a[1].u - a[0].u} > ${G.MAX_LEN})`); }
  { const a = G.mainAnchors(site('skraa')); assert.ok(a[1].v - a[0].v >= 3, 'skrå grunn: høyre side ligger høyere'); }
  // mer og mer krevende: tyngre last, flere laster og færre staver mot slutten
  assert.ok(GS.stageOf(site('tung')).massK > GS.stageOf(site('faa')).massK && GS.stageOf(site('tung')).loads.length > 1, 'tung last er tyngre'); assert.ok(GS.stageOf(site('slutt')).maxRods <= GS.stageOf(site('faa')).maxRods && GS.stageOf(site('slutt')).maxRods < GS.stageOf(site('hull')).maxRods, 'siste prøve er trangest (færrest staver)');
}

// ---------- 2) kjente løsninger vinner innenfor alle begrensninger ----------
for (const k of KEYS) {
  const B = build(k, SOL[k]), j = judge(k, B), st = GS.stageOf(site(k)); assert.ok(wins(k, B), `${k}: kjent løsning kommer over med alle lastene (${run(k, B)})`);
  assert.ok(j.passed && j.cost <= st.budget && B.rg.rods.length <= st.maxRods, `${k}: innenfor budsjett (${j.cost} av ${st.budget}) og stavbudsjett`); assert.equal(j.stars, 3, `${k}: tre stjerner`);
  assert.equal(JSON.stringify(run(k, build(k, SOL[k]))), JSON.stringify(run(k, B)), `${k}: deterministisk`);
}

// ---------- 3) én enkelt planke (rett rad av én type) holder ikke, og én stav rekker ikke over ----------
for (const k of KEYS) {
  const s = site(k), a = G.mainAnchors(s), st = GS.stageOf(s), mid = G.latticePoints(s).filter((p) => p.v === a[0].v && p.u > a[0].u + 1e-6 && p.u < a[1].u - 1e-6).sort((p, q) => p.u - q.u); let n = 0, steelOk = 0;
  if (a[0].v === a[1].v) for (let mask = 0; mask < (1 << mid.length); mask++) {
    const ns = mid.filter((_, i) => (mask >> i) & 1), chain = [0, ...ns.map((_, i) => i + 2), 1], pts = [a[0], ...ns, a[1]]; if (pts.some((p, i) => i && Math.abs(p.u - pts[i - 1].u) > G.MAX_LEN + 1e-6)) continue;
    for (const m of ['wood', 'steel', 'rope']) {
      const B = build(k, { nodes: ns.map((p) => [p.u, p.v]), rods: chain.slice(1).map((c, i) => [chain[i], c, m]) }, true); n++;   // uten stavbudsjett: det er fysikken og budsjettet som stopper den, ikke bare antall staver
      const ok = wins(k, B) && judge(k, B).passed;
      if (m === 'steel' && ok) { steelOk++; assert.equal(judge(k, B).cost, st.budget, `${k}: bare den billigste stål-raden (kostnad ${st.budget}) består, ikke ${ns.length + 1} staver til ${judge(k, B).cost}`); }   // R246: tre og tau alene taper alltid; stål består bare i den billigste delingen
      else assert.ok(!ok, `${k}: rett rad av ${m} (${ns.length + 1} staver) består ikke`);
    }
  }
  if (a[0].v === a[1].v) { assert.ok(n >= 3, `${k}: prøvde ${n} rette rader`); assert.ok(steelOk >= 1 && steelOk <= 2, `${k}: én eller to like billige stål-deling(er) består (${steelOk})`); }
  // en enkelt stav mellom ankrene: for lang (maks ${MAX_LEN}) eller for dyr
  const B = mk(k), r = G.gAddRod(B, 'a1', 'a2', 'steel'); assert.equal(r.ok, false, `${k}: én stav rekker ikke mellom ankrene`); assert.equal(r.why, 'far');
  // tomt rutenett vinner ikke
  assert.ok(!wins(k, mk(k)), `${k}: tomt rutenett vinner ikke`); void st;
}
// skrå grunn: ingen rett rad finnes (ankrene ligger ikke på samme rutenettlinje); tre og tau alene (én knute, to staver) holder ikke
{
  const s = site('skraa'), pts = G.latticePoints(s).filter((p) => p.v <= 3.3 && Math.abs(p.u) <= 3.3 && !G.mainAnchors(s).some((a) => a.u === p.u && a.v === p.v)); let n = 0, steelOk = 0;
  for (const m of ['wood', 'rope']) for (const p of pts) { let B; try { B = build('skraa', { nodes: [[p.u, p.v]], rods: [[0, 2, m], [2, 1, m]] }, true); } catch { continue; } n++; assert.ok(!(wins('skraa', B) && judge('skraa', B).passed), `skraa: ${m} alene (node ${p.u},${p.v}) består ikke`); }
  assert.ok(n >= 6, 'skraa: prøvde ' + n);
}
// stål hele veien (alle knutepunkt på veien, like staver): for dyrt
for (const k of KEYS) { const s = site(k), a = G.mainAnchors(s); if (a[0].v !== a[1].v) continue; const mids = G.latticePoints(s).filter((p) => p.v === a[0].v && p.u > a[0].u + 1e-6 && p.u < a[1].u - 1e-6).sort((p, q) => p.u - q.u); const B = build(k, { nodes: mids.map((p) => [p.u, p.v]), rods: [0, ...mids.map((_, i) => i + 2), 1].slice(1).map((c, i, arr) => [i ? arr[i - 1] : 0, c, 'steel']) }, true); const j = judge(k, B); assert.ok(j.over || !wins(k, B), `${k}: stål hele veien er over budsjett eller holder ikke (${j.cost} av ${j.budget})`); }

// ---------- 4) stavbudsjettet stopper nye staver (grunn 'rods'), og går an å slå av ----------
{
  const B = mk('faa'); assert.equal(B.rg.maxRods, 3); const ids = ['a1', 'a2']; for (const [u, v] of [[-1.75, 0], [0, 0], [1.75, 0]]) ids.push(G.gAddNode(B, u, v).node.id);
  assert.ok(G.gAddRod(B, 'a1', ids[2], 'wood').ok && G.gAddRod(B, ids[2], ids[3], 'wood').ok && G.gAddRod(B, ids[3], ids[4], 'wood').ok, 'tre staver går');
  const r = G.gAddRod(B, ids[4], 'a2', 'wood'); assert.deepEqual([r.ok, r.why], [false, 'rods'], 'fjerde stav nektes'); const r2 = G.gAddRodTo(B, ids[4], 3.5, 0, 'wood'); assert.equal(r2.ok, false);
  assert.equal(B.rg.rods.length, 3); assert.ok(G.gRemoveRod(B, B.rg.rods[0].id), 'slett en stav'); assert.ok(G.gAddRod(B, ids[4], 'a2', 'wood').ok, 'ny stav går etter sletting');
  const U = BL.undo(B); assert.ok(U && B.rg.maxRods === 3, 'angre beholder stavbudsjettet');
  delete B.rg.maxRods; assert.ok(G.gAddRod(B, 'a1', ids[2], 'wood').ok && G.gAddRod(B, ids[4], 'a2', 'wood').ok && B.rg.rods.length >= 4, 'uten stavbudsjett (oppdrag av) er byggingen fri');
  assert.equal(mk('bro').rg.maxRods, undefined, 'steder uten stavbudsjett er uendret');
  // rodCheck selv (brukes av speil, hjelp og spøkelsesstav): grunnen er 'rods'
  const G2 = { nodes: [{ id: 'p', u: 0, v: 0 }, { id: 'q', u: 2, v: 0 }, { id: 'r', u: 4, v: 0 }], rods: [{ id: 's1', a: 'p', b: 'q', mat: 'wood' }], maxRods: 1 }; assert.equal(G.rodCheck(G2, 'q', 'r').why, 'rods'); G2.maxRods = 2; assert.equal(G.rodCheck(G2, 'q', 'r').ok, true);
}

// ---------- 5) poeng for effektiv bygging ----------
{
  const s3 = EF.effScore({ stars: 3, rods: 2, maxRods: 3, peak: 0.5 }), s1 = EF.effScore({ stars: 1, rods: 3, maxRods: 3, peak: 1 }), s2 = EF.effScore({ stars: 3, rods: 2, maxRods: 3, peak: 0.2 });
  assert.deepEqual([s3.points, s3.base, s3.star, s3.rods, s3.strain], [100 + 80 + 15 + 20, 100, 80, 15, 20]); assert.equal(s1.points, 100, 'bare bestått uten staver igjen og full belastning = grunnpoeng');
  assert.ok(s2.points > s3.points && s3.points > s1.points, 'lavere belastning og flere stjerner gir flere poeng'); assert.ok(EF.effScore({ stars: 3, rods: 1, maxRods: 3, peak: 0.5 }).points > s3.points, 'færre staver gir flere poeng');
  assert.equal(EF.effScore({ stars: 3, rods: 2, maxRods: 3, peak: null }).strain, 0, 'ukjent belastning gir ingen belastningspoeng'); assert.equal(EF.effScore({ stars: 9, rods: 99, maxRods: 3, peak: 5 }).points, 100 + 80, 'ugyldige tall begrenses'); assert.ok(EF.effMax(3) >= s2.points);
  const mem = new Map(), st = { get: (k, d) => (mem.has(k) ? mem.get(k) : d), set: (k, v) => mem.set(k, v) };
  assert.equal(EF.effBest(st, 'bygglab', 'lab11'), 0); assert.deepEqual(EF.effRecord(st, 'bygglab', 'lab11', 180), { best: 180, first: true, improved: true }); assert.deepEqual(EF.effRecord(st, 'bygglab', 'lab11', 150), { best: 180, first: false, improved: false }); assert.equal(EF.effRecord(st, 'bygglab', 'lab11', 200).improved, true);
  assert.equal(EF.effBest(st, 'bygglab', 'lab11'), 200); assert.equal(EF.effBest(st, 'annet', 'lab11'), 0, 'per brett'); mem.set(EF.EFF.key, 'rot'); assert.equal(EF.effBest(st, 'bygglab', 'lab11'), 0, 'ødelagt lagring ignoreres'); assert.equal(EF.effRecord(st, 'bygglab', 'lab11', 120).improved, true);
  assert.equal(EF.effRecord(st, '', 'x', 99).improved, false); assert.equal(EF.effRecord(st, 'bygglab', 'lab11', NaN).improved, false); assert.ok(EF.effClear(st, 'bygglab') && !EF.effClear(st, 'bygglab'));
  assert.equal(EF.effRecord({ get() { throw new Error('x'); }, set() { throw new Error('y'); } }, 'bygglab', 'lab11', 100).best, 100, 'lagring som kaster stopper ikke spillet');
}

// ---------- 6) klassisk modus: stedene kan gås (walk_route) og én lang planke rekker ikke over de bredeste hullene ----------
{
  for (const k of ['hull', 'slutt']) { const s = site(k), pl = [{ id: 'p1', type: 'plank_l', u: 0, v: 0.25, rot: 0 }]; assert.equal(BP.runSim(RO.classicDef(s, pl, []), { load: 'ball' }).result, 'lost', `${k}: lang planke (8) rekker ikke over gapet (9) i klassisk modus`); }
  for (const k of KEYS) for (const q of site(k).lab.solutions) assert.equal(BP.runSim(RO.classicDef(site(k), q.placed, q.links), site(k).loads?.length ? { load: site(k).loads[0] } : {}).result, 'won', `${k}: «${q.name}» vinner i klassisk modus`);
}

// ---------- 7) tekster (norsk og engelsk), ingen taster ----------
{
  for (const l of ['nb', 'en']) {
    const { T } = I18.makeT(() => l);
    for (const k of KEYS) for (const p of ['lab.name.', 'lab.task.']) { const x = T(p + k); assert.ok(x && x !== p + k && !/\{\w+\}/.test(x), `${l}: ${p}${k}`); if (p === 'lab.task.') assert.ok(l === 'nb' ? /PRØV/.test(x) : /TRY/.test(x), `${l}: ${k} nevner knappen`); assert.ok(!/\b(Enter|Esc|tast|key)\b/i.test(x), 'ingen taster'); }
    for (const kk of ['bux.rods', 'bux.rodsAria', 'grid.err.rods', 'bg.r.rods', 'gstage.rodsCap', 'gstage.eff', 'gstage.effNew', 'gstage.effBest']) { const x = T(kk, { n: 2, max: 3, used: 2, pts: 180, strain: '50 %', best: 190 }); assert.ok(x && x !== kk && !/\{\w+\}/.test(x), `${l}: ${kk}`); }
    assert.ok(/2\/3/.test(T('bux.rods', { n: 2, max: 3 })), 'chip: ikon og tall');
    const st = GS.stageOf(site('faa')), base = { st, cost: 9, parts: 2, stars: 3, next: null, over: false, on: true, ran: true, won: true, passed: true, loadsLeft: [], peak: '', done: false, eff: { pts: 195, used: 2, max: 3, strain: '40 %', best: 0, improved: true } };
    const ls = GS.stageLines(base, T).map((x) => x.t); assert.ok(ls.some((t) => /195/.test(t)) && ls.some((t) => /▬/.test(t)), `${l}: poenglinjen står i kortet: ${ls}`); assert.ok(GS.stageLines({ ...base, eff: null }, T).every((t) => !/195/.test(t.t)), 'uten poeng ingen linje');
    assert.ok(GS.stageLines({ ...base, ran: false, passed: false, eff: null }, T)[0].t.includes('▬'), 'målet nevner stavbudsjettet');
  }
  const idx = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8'); assert.ok(idx.includes("'build_eff_logic'"), 'build_eff_logic ligger i files');
  const src = fs.readFileSync(new URL('./buildux_view.js', import.meta.url), 'utf8') + fs.readFileSync(new URL('./buildux_land_view.js', import.meta.url), 'utf8'); assert.ok((src.match(/bux\.rods/g) || []).length >= 2, 'stavchipen står i både stående og liggende');
  assert.ok(Object.keys((await import('./buildux_logic.js')).BUX.labExceptions).length === 0, 'BUX.labExceptions er tom');
}

// ---------- 8) byggeskjermen mot en DOM-stubb: stavbudsjett, nekting, bestått med poeng ----------
{
  const mkEl = () => { const el = { style: { setProperty() {} }, dataset: {}, children: [], _l: {}, _html: '', classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c, f) { (f === undefined ? !this._s.has(c) : f) ? this._s.add(c) : this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    appendChild(c) { this.children.push(c); return c; }, addEventListener(t, f) { (this._l[t] ||= []).push(f); }, removeEventListener() {}, setPointerCapture() {}, releasePointerCapture() {}, setAttribute() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844, right: 390, bottom: 844 }), closest: () => null, remove() {},
    getContext: () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 80 }) : () => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) }),
    querySelector: () => mkEl(), querySelectorAll: () => [], set innerHTML(v) { this._html = v; }, get innerHTML() { return this._html; }, width: 0, height: 0 }; return el; };
  const body = mkEl(); globalThis.document = { body, createElement: mkEl, head: mkEl(), getElementById: () => null, querySelector: () => mkEl() };
  globalThis.window = globalThis; globalThis.innerWidth = 390; globalThis.innerHeight = 844; globalThis.devicePixelRatio = 2; globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {}; globalThis.requestAnimationFrame = () => 0; globalThis.cancelAnimationFrame = () => {};
  const { createBuildMode } = await import('./build.js');
  const mem = new Map(), store = { get: (k, d) => (mem.has(k) ? mem.get(k) : d), set: (k, v) => mem.set(k, v) };
  const mkSite = (key) => { const s = JSON.parse(JSON.stringify(site(key))); s.x = 60; s.y = 2; s.z = 0; return s; };
  const L = { boxes: [], build: { sites: [mkSite('faa')], parts: [] } }, player = { x: 60, y: 2, z: 0, onGround: true, state: 'ground' }, log = [];
  const cfg = { on: true, lock: false, massK: 1, budgetK: 1 };
  const bm = createBuildMode({ scene: { add() {}, remove() {} }, LEVEL: JSON.parse(JSON.stringify(L)), player: { ...player }, $: () => mkEl(), T: (k, v) => k + (v ? JSON.stringify(v) : ''), logEv: (t, d) => log.push([t, d]), toast: (m) => log.push(['toast', m]), TOUCH: true, buzz() {}, audio: {}, isPlay: () => true, isMenu: () => false, isBoss: () => false, isWon: () => false, isOv: () => false, getSnap: () => true, setSnap() {}, allParts: () => true, onChange() {}, store, levelId: 'etest', getStage: () => cfg });
  bm.update(0.016, true); assert.ok(bm.open('lab11', { force: true })); assert.ok(bm.grid.toggle() && bm.grid.on);
  assert.equal(bm.stage.now.maxRods, 3, 'oppdraget har stavbudsjett'); assert.equal(bm.stage.now.budget, 11); assert.ok(bm.stage.lines()[0].t.includes('gstage.rodsCap'), 'kortet nevner stavbudsjettet'); assert.equal(bm.grid.info().rods.length, 0);
  const tapAt = (u, v) => { const p = bm.screenPos(u, v); bm.grid.tap(p.x, p.y); };
  const an = bm.grid.info().nodes.filter((n) => n.fixed).sort((p, q) => p.u - q.u);
  // bygg to staver (stål, en kort og en lang) som i den kjente løsningen
  tapAt(an[0].u, an[0].v); bm.grid.setMat('steel'); tapAt(-1.75, 0); bm.grid.setMat('steel'); tapAt(an[1].u, an[1].v);
  assert.equal(bm.grid.info().rods.length, 2, JSON.stringify(bm.grid.info().rods)); assert.equal(bm.stage.now.maxRods - bm.grid.info().rods.length, 1, 'én stav igjen');
  // en tredje går, en fjerde nektes med forklaring
  tapAt(-1.75, 0); bm.grid.setMat('wood'); tapAt(0, 1.75); assert.equal(bm.grid.info().rods.length, 3); tapAt(1.75, 0);
  assert.equal(bm.grid.info().rods.length, 3, 'fjerde stav nektes'); assert.ok(log.some(([t, m]) => t === 'toast' && /grid\.err\.rods/.test(m)), 'forklaring (toast): ' + JSON.stringify(log.filter(([t]) => t === 'toast').slice(-2)));
  // PRØV med en stav for mye (tre-stav i veien) feiler ikke av seg selv, men den rene løsningen gir bestått og poeng
  bm.resetBuild(); assert.equal(bm.grid.info().rods.length, 0); tapAt(an[0].u, an[0].v); bm.grid.setMat('steel'); tapAt(-1.75, 0); bm.grid.setMat('steel'); tapAt(an[1].u, an[1].v);
  assert.ok(bm.startTry()); for (let i = 0; i < 6000 && bm.running; i++) bm.update(1 / 60, true); assert.equal(bm.result.state, 'won', 'løsningen vinner i byggeskjermen'); assert.equal(bm.stage.state.passed, true);
  const ls = bm.stage.lines().map((x) => x.t); assert.ok(ls.some((t) => /gstage\.eff/.test(t)), 'poenglinje i kortet: ' + ls); assert.ok(log.some(([t, d]) => t === 'bygg' && /^poeng lab11: \d+ \(3 stjerner, 2 av 3 staver, belastning/.test(d)), 'poeng logges: ' + JSON.stringify(log.filter(([, d]) => /poeng/.test(String(d)))));
  assert.ok(EF.effBest(store, 'etest', 'lab11') >= 100 + 80 + 15, 'beste poeng lagres'); assert.deepEqual(bm.stage.passed, ['lab11']);
  // oppdrag av: fri bygging uten stavbudsjett
  bm.stopTry(); cfg.on = false; assert.equal(bm.stage.now, null, 'oppdrag av'); bm.resetBuild(); tapAt(an[0].u, an[0].v); for (const [u, v] of [[-1.75, 0], [0, 0], [1.75, 0]]) { bm.grid.setMat('wood'); tapAt(u, v); } bm.grid.setMat('wood'); tapAt(an[1].u, an[1].v);
  assert.ok(bm.grid.info().rods.length >= 4, 'uten oppdrag er det ingen grense på staver: ' + bm.grid.info().rods.length);
}
console.log('Vanskelig-serien (R237) tester grønne');
