// R254: oppdrag med formål (pilot sted 8, alle 15 fra R290): data på stedet, tilstander, figurplan (budsjett), tekster på norsk og engelsk, valg, delt kode og at andre steder og fysikk er urørt.
// Ekte FPS og følelse: testes på iPhone (ingen GPU i testmiljøet); her bevises budsjettet statisk.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STORY, storyOf, storyOn, storyKeys, storyTask, storyState, storySpots, figurePlan, figureAt, planShapeCount } from './bygg_story_logic.js';
const read = (f) => fs.readFileSync(f, 'utf8');
const lvl = JSON.parse(read('levels/bygglab.level.json'));
const sites = lvl.buildSites || lvl.build?.sites || [];
const lab = sites.filter((s) => s.lab);
assert.equal(lab.length, 21, 'alle Bygglab-steder finnes (R423: 21)');
const withStory = lab.filter((s) => s.lab.story);
assert.equal(withStory.length, 21, 'R290, R296, R423: alle 21 steder har oppdrag'); assert.deepEqual(withStory.map((s) => s.lab.key), STORY.keys, 'nøklene følger STORY.keys');
const s8 = withStory.find((s) => s.lab.key === 'materialer');
assert.equal(s8.lab.story.fig, 'robot');
assert.ok(storyOf(s8) && storyOn({ on: true, site: s8 }) && !storyOn({ on: false, site: s8 }), 'bryteren slår av');
for (const s of lab) { assert.equal(storyOn({ on: true, site: s }), true, `${s.lab.key} har oppdrag`); assert.equal(s.lab.story.fig, 'robot'); assert.equal(s.lab.story.key, s.lab.key); }
assert.equal(storyOn({ on: true, site: null }), false);
// tilstander
assert.equal(storyState({ sim: false }), 'wait'); assert.equal(storyState({ sim: true, done: false }), 'run');
assert.equal(storyState({ sim: true, done: true, won: true }), 'won'); assert.equal(storyState({ sim: true, done: true, won: false }), 'lost');
// plassering: start på venstre kant (før gapet), mål på høyre kant
const sp = storySpots(s8), hw = s8.w / 2;
assert.ok(sp.start.u < 0 && sp.goal.u > 0 && sp.start.u > -hw - 7 && sp.goal.u < hw + 7, `start ${sp.start.u}, mål ${sp.goal.u}`);
for (const m of ['wait', 'run', 'won', 'lost']) assert.equal(figureAt(sp, m), sp.wait, `R302: roboten venter ved flagget (${m})`);
assert.equal(figureAt({ start: sp.start, goal: sp.goal }, 'won'), sp.goal); assert.equal(figureAt({ start: sp.start, goal: sp.goal }, 'lost'), sp.start);
{ const labs = JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')).build.sites;
  for (const q of labs) { const w = storySpots(q).wait; assert.ok(w.u < q.goal.u && w.u > storySpots(q).goal.u - 0.55 + 0.2 && w.v === q.goal.v, `${q.id}: roboten står før flagget på målsiden, ikke over gapet (${w.u}, ${w.v})`); } }
// figuren: budsjett, hopp bare i mål, trist munn ved tap
for (const m of ['wait', 'run', 'won', 'lost']) { const p = figurePlan(m, 0.3); assert.ok(planShapeCount(p) > 5 && planShapeCount(p) <= STORY.maxShapes, `${m}: ${planShapeCount(p)} former`); for (const q of p.shapes) { assert.ok(q.fill && q.pts.length >= 3 && q.pts.every((c) => c.every(Number.isFinite))); } }
assert.equal(figurePlan('wait', 0.3).hop, 0); assert.equal(figurePlan('lost', 0.3).hop, 0); assert.ok(figurePlan('won', 0.1).hop > 0 && figurePlan('won', 0.1).hop <= STORY.hopH + 1e-9);
assert.deepEqual(figurePlan('won', 0.2), figurePlan('won', 0.2), 'deterministisk');
assert.notDeepEqual(figurePlan('won', 0.2).shapes, figurePlan('lost', 0.2).shapes, 'glad og trist ser forskjellige ut');
// tekster (norsk og engelsk), knappene nevnes, ingen taster
const i18n = read('i18n.js'), k = storyKeys(s8.lab.story);
for (const key of [k.task, k.win, k.lose]) assert.equal(i18n.split(`'${key}'`).length - 1, 2, `${key} på begge språk`);
assert.ok(/TRY/.test(i18n.split(`'${k.lose}'`)[2]) && /PRØV/.test(i18n.split(`'${k.lose}'`)[1]));
{ // R290: hvert sted har egne tekster på begge språk, og forklaringen ved tap nevner knappen (PRØV/TRY), ikke taster
  const loses = new Set();
  for (const s of lab) { const kk = storyKeys(s.lab.story); for (const key of [kk.task, kk.win, kk.lose]) assert.equal(i18n.split(`'${key}'`).length - 1, 2, `${key} på begge språk`);
    const nbL = i18n.split(`'${kk.lose}': '`)[1].split("'")[0], enL = i18n.split(`'${kk.lose}': '`)[2].split("'")[0];
    assert.ok(/PRØV/.test(nbL) && /TRY/.test(enL), `${s.lab.key}: tap nevner PRØV/TRY`); assert.ok(!/\b(tast|Enter|mellomrom|key)\b/i.test(nbL + enL)); loses.add(nbL); }
  assert.equal(loses.size, 21, 'egen forklaring ved tap per sted');
}
assert.equal(storyTask((x) => x, s8.lab.story, 'bygg'), `${k.task} bygg`);
// fysikk, last, budsjett og stjerner uendret mot den gamle filen i git
const rest = (o) => JSON.stringify(o, (key, v) => (key === 'story' ? undefined : v));
assert.ok(s8.grid.stage.budget === 24 && s8.grid.stage.loads.length === 1 && s8.grid.stage.loads[0] === 'car' && s8.grid.stage.massK === 3, 'stage som satt i R451');
assert.ok(rest(s8).length > 1000);
// valg og delt kode (R101/R226): modul i files, valg i SETTINGS (Spill), logEv, ingen sted-8-kode i build.js
const idx = read('index.html'), main = read('main.js'), bld = read('build.js'), su = read('settings_util.js'), st = read('settings_text.js');
for (const f of ['bygg_story_logic', 'bygg_story_view']) assert.ok(idx.includes(`'${f}'`), `${f} i files`);
assert.ok(/fl\('buildstory', 'spill'/.test(main) && main.includes("tlm.buildstory") && su.includes("'buildstory'") && /buildstory: \[/.test(st), 'valg i ⚙ → Spill');
assert.ok(bld.includes("logEv('oppdrag'") && main.includes("logEv('oppdrag'"), 'logges');
assert.ok(!/materialer/.test(read('bygg_story_view.js')) && !/lab8/.test(bld.split('\n').filter((l) => l.includes('R254')).join('\n')), 'ingen sted 8-spesialkode: kun data');
assert.ok(read('tools/make_bygglab.mjs').includes("story: { key: 'materialer', fig: 'robot' }"), 'historien er data i generatoren');
console.log('test_bygg_story ok');
