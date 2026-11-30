// node test_buildreq4.mjs: R141, påkrevd bygg i Nivå 7 · Lekerommet (`leke1`, trekanter, ball og bil), Nivå 8 · Stuen (`stue1`, stål, 60 cm) og Nivå 9 · Verkstedet (`verksted1`, stål, 80 cm). Bygger på buildreq_logic.js (R138–R140).
// Bevis: brettene er laget av scenene (make_leke/make_stue/make_verksted → scene2level); dagens hovedvei er stengt (rutegrafen, walk_route og dagens rute gått på det nye brettet) og gapet er for langt å hoppe;
// med det ferdige referansebygget går ruta til målet; bare riktig bygg holder (rett rad, tre og firkant gir etter); valget av og Ekspert gir dagens brett (den harde veien); lagret figur settes trygt; kort, tekster og dokumentasjon.
// Ekte FPS/følelse på telefon er ikke målt her (miljøet har ingen GPU): testes på iPhone.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { walkRoute, walkRouteAny, builtBase } from './tools/walk_route.mjs';
import * as BL from './build_logic.js';
import * as G from './grid_logic.js';
import * as GP from './grid_play.js';
import * as BP from './build_phys.js';
import { rowSpecOf, allIn } from './round2_logic.js';
import { REQ, requiredOf, needsBuild, applyRequired, reqEffective, safeResume, reqCardShould, cardKeyOf, cardKindOf } from './buildreq_logic.js';
import { applyEasyPatch } from './tools/scene_patch.mjs';
import { checkGoals, GOAL } from './goals.js';
import { shortcutsOf } from './shortcut.js';
import { makeT, DICT_KEYS } from './i18n.js';
import { CHANGES } from './changes_data.js';

const rd = (f) => fs.readFileSync(f, 'utf8'), lv = (id) => JSON.parse(rd(`levels/${id}.level.json`)), sc = (id) => JSON.parse(rd(`scenes/${id}.scene.json`)), clone = (o) => JSON.parse(JSON.stringify(o));
const tmpdir = fs.mkdtempSync(path.join(os.tmpdir(), 'req4-'));
const toLevel = (scene) => { const i = path.join(tmpdir, 's.scene.json'), o = path.join(tmpdir, 'l.level.json'); fs.writeFileSync(i, JSON.stringify(scene)); execFileSync('node', ['tools/scene2level.mjs', i, o], { stdio: 'pipe' }); return JSON.parse(rd(o)); };
const SETS = ['boxes', 'hints', 'decor', 'holds', 'movables', 'collectibles', 'hazards', 'ants'];
const norm = (L) => { const x = clone(L); delete x.rev; delete x.required; if (x.report) delete x.report.hard_solvable_by_graph; for (const k of SETS) if (Array.isArray(x[k])) x[k].sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)); return x; };
const CASES = [
  { id: 'leke', site: 'leke1', gapCm: 40, loads: ['ball', 'car'], massK: 28, need: 'truss', gone: ['r1', 'r2', 'r3'], card: 'req.truss', swaps: { platta: 260 } },
  { id: 'stue', site: 'stue1', gapCm: 60, loads: ['car', 'robot', 'figure'], massK: 18, need: 'material', gone: ['hylle_1', 'hylle_2', 'hylle_3'], card: 'req.mat' },
  { id: 'verksted', site: 'verksted1', gapCm: 80, loads: ['robot', 'car', 'figure'], massK: 11, need: 'material', gone: [], goneScene: ['vegg_o'], card: 'req.mat' },
];
const GEN = { leke: 'make_leke', stue: 'make_stue', verksted: 'make_verksted' };

// 1) generatorene gir de samme scenene, brettene er laget av scenene, og valget av gir dagens brett (lett scene = `required.easyPatch`)
for (const C of CASES) {
  const before = rd(`scenes/${C.id}.scene.json`); execFileSync('node', [`tools/${GEN[C.id]}.mjs`], { stdio: 'pipe' }); assert.equal(rd(`scenes/${C.id}.scene.json`), before, `${C.id}: scenen er utdatert, kjør node tools/${GEN[C.id]}.mjs`);
  const L = lv(C.id), scene = sc(C.id), site = L.build.sites[0];
  assert.deepEqual(toLevel(scene), L, `levels/${C.id}.level.json er utdatert: kjør node tools/scene2level.mjs scenes/${C.id}.scene.json levels/${C.id}.level.json`);
  assert.ok(L.rev >= 2, `${C.id}: rev økt`); assert.equal(L.report.helpers.length, 0, `${C.id}: ingen hjelpebro fra verktøyet`);
  const req = requiredOf(L); assert.equal(req.site, C.site); assert.equal(site.id, C.site); assert.ok(req.expertEasy, `${C.id}: Ekspert beholder den harde veien`); assert.ok(needsBuild(L, true) && !needsBuild(L, false));
  const E = toLevel(applyEasyPatch(scene, scene.required.easyPatch)), B = clone(L);
  assert.equal(applyRequired(B, false), 'easy'); assert.equal(applyRequired(B, false), 'easy', 'idempotent'); assert.ok(!needsBuild(B, true));
  assert.deepEqual(norm(B), norm(E), `${C.id}: valget av gir det lette brettet (dagens brett)`);
  assert.ok(B.build.sites[0].ref.placed.length >= 1 && !B.build.sites[0].grid, `${C.id}: det lette brettet har det klassiske byggestedet (planke) som før`);
  assert.equal(applyRequired(clone(L), true), 'hard'); const A = clone(L); applyRequired(A, true); assert.deepEqual(A, L, 'på: uendret');
  // 2) dagens hovedvei er stengt: rutegrafen, walk_route uten bygg og dagens rute gått på det nye brettet
  assert.equal(L.report.solvable_by_graph, true); assert.equal(L.report.hard_solvable_by_graph, false, `${C.id}: rutegrafen finner ingen vei uten bygg`);
  const we = walkRouteAny(null, { level: B }); assert.ok(we.ok && !we.built, `${C.id}: lett brett går uten bygg (den harde veien): ${we.why}`);
  const none = walkRoute(null, { level: L }); assert.ok(!none.ok, `${C.id}: uten bygg stopper ruta (${none.why})`);
  const old = walkRoute(null, { level: L, route: B.route }); assert.ok(!old.ok, `${C.id}: dagens hovedvei går ikke lenger (${old.why})`);
  assert.ok(!shortcutsOf(L).length, `${C.id}: ingen verktøy-genvei forbi bygget`); assert.ok(!(L.alts || []).length, 'ingen hard vei som alternativ');
  for (const id of C.gone) assert.ok(!L.boxes.some((b) => b.id === id) && !(L.decor || []).some((b) => b.id === id) && (B.boxes.some((b) => b.id === id) || (B.holds || []).some((b) => b.id === id) || JSON.stringify(B).includes(`"${id}"`)), `${C.id}: ${id} er borte i det vanskelige og tilbake i det lette`);
  for (const id of C.goneScene || []) assert.ok(!scene.objects.some((o) => o.id === id) && E.hints.concat(E.boxes, E.holds || []).length && applyEasyPatch(scene, scene.required.easyPatch).objects.some((o) => o.id === id), `${C.id}: ${id} (gripeflate) er borte i scenen og tilbake i den lette`);
  // 3) med det ferdige bygget går ruta til målet (ingen annen vei), også i streng modus
  const bb = builtBase(L); assert.ok(bb && bb.route && bb.solids.length && bb.grid, 'referansebygget og ruta over det finnes (rutenett)');
  const built = walkRouteAny(null, { level: L }); assert.ok(built.ok && built.built && built.grid, `${C.id}: ruta via det ferdige bygget går: ${built.why}`); assert.ok(built.secs < 120, `rimelig tid (${built.secs} s)`);
  const hs = walkRouteAny(null, { level: L, helpers: false, only: ['autoJump', 'holdGrab'], wallJump: false }); assert.ok(hs.ok, `${C.id}: også i streng modus: ${hs.why}`);
  assert.ok(!walkRoute(null, { level: L, route: bb.route, extraBoxes: [] }).ok, `${C.id}: et tomt bygg lager ingen annen vei`);
  // gapet er for langt å hoppe (flatene like høye)
  const node = (id) => L.route.find((r) => r.id === id) || (L.boxes.find((b) => b.id === id) && (() => { const b = L.boxes.find((q) => q.id === id); return { x0: b.min[0], x1: b.max[0], top: b.max[1] }; })());
  const ends = site.ref.route.filter((q) => q !== 'gulv' && q !== '@bro'), iB = site.ref.route.indexOf('@bro'), a = node(site.ref.route[iB - 1]), b = node(site.ref.route[iB + 1]);
  assert.ok(Math.abs((b.x0 - a.x1) - C.gapCm / 5) < 0.01, `${C.id}: gapet er ${C.gapCm} cm (${(b.x0 - a.x1) * 5})`); assert.ok(ends.length >= 8);
  // 4) fysikken med den ekte lasten (rutenett, oppdragets laster): referansen og det billige holder, med margin; en rett rad, tre alene og ingen bygg gir etter
  const half = C.gapCm / 10, st = site.grid.stage;
  assert.deepEqual(st.loads, C.loads); assert.equal(st.massK, C.massK); assert.equal(site.need, C.need); assert.equal(site.ref.placed.length, 0); assert.ok(site.grid.stars.three.cost < site.grid.stars.two.cost);
  const mk = () => { const x = BL.createBuild(clone(site), {}, []); x.gridDeck = false; G.setMode(x, 'grid'); return x; };
  const run = (spec, load, k) => { const x = mk(), r = GP.applySpec(x, spec); assert.ok(r.ok, `bygget kan legges: ${r.why}`); return BP.runSim(G.simDefAuto(x).def, { load, massK: k }).result; };
  const passAll = (spec, k = st.massK) => st.loads.every((l) => run(spec, l, k) === 'won');
  assert.ok(passAll(site.ref.grid) && passAll(site.ref.best), `${C.id}: referansen og det billige bygget holder`); assert.ok(passAll(site.ref.grid, st.massK * 1.1), `${C.id}: med margin`);
  for (const mat of ['wood', 'rope']) assert.ok(!passAll(rowSpecOf(half, mat)), `${C.id}: en rett rad i ${mat} gir etter`);
  assert.ok(!passAll(rowSpecOf(half, 'steel')) || C.id === 'xx', `${C.id}: en rett rad i stål gir etter`);
  if (C.need === 'material') assert.ok(!passAll(allIn(site.ref.grid, 'wood')), `${C.id}: samme fagverk i bare tre gir etter`);
  assert.ok(st.loads.every((l) => BP.runSim(G.simDefAuto(mk()).def, { load: l, massK: st.massK }).result === 'lost'), `${C.id}: uten bygg faller lasten`);
  { const r = G.simDefAuto((() => { const x = mk(); GP.applySpec(x, site.ref.best); return x; })()); assert.ok(r.def.placed.length >= 1); }
  assert.ok(L.build.parts.length >= 4 && L.build.parts.every((q) => Number.isFinite(q.x) && Number.isFinite(q.z) && Number.isFinite(q.y)), 'delene ligger klare');
  // 5) delmål og hint
  assert.deepEqual(checkGoals(L, { levelId: C.id }), []); assert.ok(L.goals.length >= GOAL.minPerLevel && L.goals.length <= GOAL.maxPerLevel);
  const g = L.goals.find((q) => q.type === 'flag'); assert.ok(g && g.flag === site.id, 'bygg-delmålet er koblet til byggestedet'); assert.ok(!/\b(tast|mellomrom|space)\b/i.test(g.label + g.en)); assert.ok(L.goals.some((q) => q.gate), 'et delmål åpner målet');
  assert.ok(L.hints.some((h) => /BYGG/.test(h.text)) && !/\b(tast|mellomrom)\b/i.test(L.hints.map((h) => h.text).join(' ')), 'hint nevner BYGG-knappen');
  // 6) lagret figur: står den bortenfor gapet uten bygd bro, settes den trygt ved gapet; ellers urørt
  const beyond = [L.goal[0], L.goal[1], L.goal[2]], sr = safeResume(L, beyond, [], true);
  assert.ok(sr && Math.abs(sr[0] - site.x) < 12 && sr[1] === site.y && Math.abs(sr[2] - site.z) < 3, `${C.id}: satt ved byggestedet: ${sr}`);
  assert.equal(safeResume(L, beyond, [site.id], true), null, 'bygget er bestått'); assert.equal(safeResume(L, beyond, [], false), null, 'valget av'); assert.equal(safeResume(L, [0, 0, 0], [], true), null, 'på gulvet: urørt');
  assert.equal(safeResume(L, [site.x - 5, site.y, site.z], [], true), null, 'ved byggestedet (før gapet): urørt');
  // 7) kort (egen nøkkel og type) og NYTT-rad
  assert.ok(REQ.cardLevels.includes(C.id) && reqCardShould({ L, level: C.id, on: true }) && !reqCardShould({ L, level: C.id, on: true, seen: true }) && !reqCardShould({ L, level: C.id, on: false }) && !reqCardShould({ L: B, level: C.id, on: true }));
  assert.equal(cardKindOf(C.id), C.card); assert.notEqual(cardKeyOf(C.id), cardKeyOf('barnerom'));
  assert.ok(CHANGES.some((c) => c.level === C.id && /^r141-/.test(c.id) && /BYGG/.test(c.how) && /PRØV/.test(c.how)), `${C.id}: NYTT-rad`);
}
// 8) Ekspert og valget: Nivå 7–9 er dagens brett på Ekspert (den harde veien), vanskelige ellers; andre brett følger bare valget
{
  for (const C of CASES) {
    const L = lv(C.id);
    assert.equal(reqEffective(L, true, 'beginner'), true); assert.equal(reqEffective(L, true, 'medium'), true); assert.equal(reqEffective(L, true, 'expert'), false, `${C.id}: Ekspert = den harde veien`);
    assert.equal(reqEffective(L, false, 'medium'), false, 'valget av'); assert.equal(reqEffective(L, false, 'expert'), false);
    const X = clone(L); applyRequired(X, reqEffective(X, true, 'expert')); assert.ok(!X.required.eased === false && X.build.sites[0].ref.placed.length >= 1, `${C.id}: Ekspert gir det lette brettet`);
    const w = walkRouteAny(null, { level: X }); assert.ok(w.ok && !w.built, `${C.id}: Ekspert kan gå den harde veien uten bygg`);
  }
  for (const id of ['barnerom', 'kjokken', 'bad2', 'barnerom2', 'kjokken2']) assert.equal(reqEffective(lv(id), true, 'expert'), true, `${id}: Nivå 2–6 krever bygg også på Ekspert`);
  assert.equal(reqEffective(null, true, 'expert'), true); assert.equal(reqEffective({}, false, 'medium'), false);
  for (const id of ['bad', 'bro', 'bygglab']) assert.equal(requiredOf(lv(id)), null, `${id}: ingen påkrevd bygg`);
}
// 9) kombinasjon: ulike byggepoeng i de tre brettene (trekanter + ball og bil; stål 60 cm; stål 80 cm), og dagens Nivå 2–6 er uendret
{
  const sites = CASES.map((C) => lv(C.id).build.sites[0]);
  assert.deepEqual(sites.map((s) => s.need), ['truss', 'material', 'material']); assert.deepEqual(sites.map((s) => s.grid.stage.loads.length), [2, 3, 3]); assert.deepEqual(sites.map((s) => s.anchors[1].u * 10), [40, 60, 80].map((v) => v / 1));
  const names = ['barnerom', 'kjokken', 'bad2', 'barnerom2', 'kjokken2']; for (const n of names) assert.deepEqual(toLevel(sc(n)), lv(n), `${n}: brettet er uendret og laget av scenen`);
}
// 10) tekster (engelsk og norsk), logg, valg og dokumentasjon
{
  let lang = 'nb'; const { T } = makeT(() => lang);
  for (const l of ['nb', 'en']) { lang = l; for (const k of ['req.card.text.truss', 'req.card.text.mat']) { const s = T(k); assert.notEqual(s, k); assert.ok(!/\b(mellomrom|space|tast|shift|keyboard)\b/i.test(s)); assert.ok((l === 'nb' ? /BYGG/ : /BUILD/).test(s)); } }
  assert.deepEqual(DICT_KEYS.nb.filter((k) => /^req\./.test(k)).sort(), DICT_KEYS.en.filter((k) => /^req\./.test(k)).sort());
  const main = rd('main.js'), docs = rd('docs/INNSTILLINGER.md'), nivaer = rd('docs/NIVAER.md');
  assert.ok(/reqEffective\(LEVEL, buildRequiredPref/.test(main) && /logEv\('bygg', `påkrevd bygg: \$\{buildRequiredOn/.test(main), 'main.js: Ekspert og logg'); assert.ok(/Nivå 7 · Lekerommet/.test(main.match(/fl\('buildrequired'[^\n]+/)[0]), 'valget nevner Nivå 7–9');
  assert.ok(docs.includes('R141') && docs.includes('expertEasy'), 'dokumentert i docs/INNSTILLINGER.md'); assert.ok(nivaer.includes('R141'), 'dokumentert i docs/NIVAER.md');
}
fs.rmSync(tmpdir, { recursive: true, force: true });
console.log('påkrevd-bygg-tester (R141) grønne');
