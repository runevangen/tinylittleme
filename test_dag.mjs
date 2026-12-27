// node test_dag.mjs: R412–R415: seks rom på ett døgn, ekstrarom, dråper, slutten og brobrett per rom
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { mainOf, extrasOf, DAY, dayVariant, BRIDGE_OF, openBridges, shortName, afterRoom } from './dag_logic.js';
import { MOODS, checkVariant } from './variant.js'; import { unlockedLevels } from './difficulty.js'; import { endingPanels } from './opening_view.js'; import { makeT } from './i18n.js'; import { LEVEL_NAMES_EN } from './levels_lang.js';
const M = fs.readFileSync('main.js', 'utf8'), LV = eval(M.slice(M.indexOf('const LEVELS = [') + 15, M.indexOf('\n];', M.indexOf('const LEVELS = [')) + 2));
assert.deepEqual(mainOf(LV).map((l) => l.id), ['bad', 'barnerom', 'kjokken', 'bad2', 'barnerom2', 'kjokken2']); assert.deepEqual(extrasOf(LV).map((l) => l.id), ['leke', 'stue', 'verksted']);
// døgnet: seks ulike stemninger som finnes, og brettfila stemmer der den har egen variant
assert.equal(new Set(Object.values(DAY).map((d) => d.mood)).size, 6); for (const [id, d] of Object.entries(DAY)) { assert.ok(MOODS[d.mood], id); const v = JSON.parse(fs.readFileSync(`levels/${id}.level.json`)).variant; if (v) { assert.equal(v.mood, d.mood, id); assert.equal(dayVariant(id, v), v); } else if (d.mood !== 'day') assert.deepEqual(checkVariant(dayVariant(id, v)).filter((e) => /stemning/.test(e)), []); }
assert.equal(dayVariant('bad', undefined), null); assert.equal(dayVariant('bro', undefined), null); assert.equal(MOODS.night.lamp, 1); assert.ok(['afternoon', 'late', 'dawn'].every((k) => MOODS[k].lamp === 0));
// hva kommer etter rommet
{ const L = LV, on = (...a) => (id) => a.includes(id), six = mainOf(LV).map((l) => l.id), go = (id, lit, endSeen) => { const r = afterRoom({ levels: L, id, lit, endSeen }); return r.ending ? 'slutt' : r.next?.id || null; };
  assert.equal(go('bad', on()), 'barnerom'); assert.equal(go('kjokken2', on(...six.slice(0, 5))), 'slutt'); assert.equal(go('kjokken2', on('bad')), 'barnerom', 'mangler rom: tilbake til det første som mangler');
  assert.equal(go('kjokken', on('bad', 'barnerom', 'bad2', 'barnerom2', 'kjokken2')), 'slutt', 'siste manglende rom gir slutten'); assert.equal(go('bad', on(...six), true), 'barnerom', 'slutten sett: vanlig omspilling'); assert.equal(go('kjokken2', on(...six), true), 'slutt', 'siste rom viser alltid slutten');
  assert.equal(go('leke', on(...six), true), 'stue'); assert.equal(go('verksted', on(...six, 'stue'), true), 'leke'); assert.equal(go('stue', on(...six, 'leke', 'verksted'), true), null); assert.equal(go('bro', on()), null); }
// Velg brett: ekstrarommene åpnes sammen når rom seks er klart
{ const ids = (c) => unlockedLevels(LV, c).map((l) => l.id); assert.deepEqual(ids({}), ['bad']); const c = Object.fromEntries(mainOf(LV).slice(0, 5).map((l) => [l.id, 1])); assert.equal(ids(c).length, 6); assert.equal(ids({ ...c, kjokken2: 1 }).length, 9); assert.ok(ids({ stue: 1 }).includes('stue'), 'eget klart ekstrarom er åpent'); }
// ett brobrett per rom, alle ni finnes, i begge språk har de et kort navn
assert.deepEqual(Object.keys(BRIDGE_OF), LV.filter((l) => l.n).map((l) => l.id)); assert.equal(new Set(Object.values(BRIDGE_OF)).size, 9);
for (const b of Object.values(BRIDGE_OF)) { const l = LV.find((q) => q.id === b); assert.ok(l && fs.existsSync(`levels/${b}.level.json`), b); for (const n of [shortName(l.label), shortName(LEVEL_NAMES_EN[b][0])]) assert.ok(n.length > 5 && n.length < 46 && !/[():]/.test(n), n); }
assert.equal(shortName('Bygg 1: Hyllebroen (bygg en bro, eller ta den harde veien)'), 'Hyllebroen');
assert.deepEqual(openBridges({}), { open: [], total: 9 }); assert.deepEqual(openBridges({ bad: 5 }).open, ['bro']); assert.deepEqual(openBridges({ bad: 0, badebro: 3 }, { kjokken: { medium: 1 } }).open, ['bro', 'vippe', 'badebro'], 'klart rom, merke eller klar bro');
// slutten på begge språk
for (const l of ['nb', 'en']) { const { T } = makeT(() => l), p = endingPanels(T); assert.equal(p.length, 3); for (const [i, k] of ['end.you', 'end.tickle', 'end.back'].entries()) assert.ok(p[i].includes(T(k)) && T(k) !== k && !/NaN|undefined/.test(p[i])); for (let n = 1; n <= 6; n++) assert.notEqual(T('win.drop.' + n), 'win.drop.' + n); }
assert.ok(/tlm\.endseen/.test(M) && /bridges: bridgePick\(\)/.test(M) && /'dag_logic'/.test(fs.readFileSync('index.html', 'utf8')));
console.log('test_dag: ok');
