// R197: «Hva nå?» etter mål: ren logikk, tekster på nb og en, hekter i main.js/index.html.  node test_whatnow.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { choices, progressOf, buildTarget, labelKey, WN } from './whatnow_logic.js';
import { makeT, DICT_KEYS } from './i18n.js';
let lang = 'nb'; const { T } = makeT(() => lang);

// hovedvalg
assert.deepEqual(choices({ hasNext: true }), { main: 'next', extras: [], menu: 'btn' }, 'neste brett, ellers ingenting');
assert.deepEqual(choices({ hasNext: true, retry: true, build: true }), { main: 'next', extras: ['retry', 'build'], menu: 'link' }, 'maks 2 mindre valg, menyen som lenke');
assert.deepEqual(choices({ hasNext: true, retry: true }), { main: 'next', extras: ['retry'], menu: 'btn' });
// siste brett: ingen «neste», ingen blindvei
assert.deepEqual(choices({ ending: true, school: true }), { main: 'ending', extras: ['school'], menu: 'btn' });
assert.equal(choices({ retry: true, school: true, fixes: true }).main, 'retry', 'mangler noe: prøv igjen er hovedvalget på siste brett');
assert.deepEqual(choices({ school: true, fixes: true }), { main: 'school', extras: ['fixes'], menu: 'btn' });
assert.deepEqual(choices({}), { main: 'menu', extras: [], menu: 'main' }, 'ingenting annet passer: menyen er hovedvalget');
assert.ok(!JSON.stringify(choices({ school: true })).includes('next'), 'ingen neste etter siste brett');
// skole/rettelser bare på siste brett
assert.ok(!choices({ hasNext: true, school: true, fixes: true }).extras.length, 'skole og rettelser bare når det ikke er noe neste brett');
// flymodus: ingen full score
assert.deepEqual(choices({ hasNext: true, retry: true, build: true, flew: true }).extras, []);
// alltid et valg og maks 2 mindre
for (let m = 0; m < 128; m++) {
  const c = choices({ hasNext: !!(m & 1), ending: !!(m & 2), retry: !!(m & 4), build: !!(m & 8), school: !!(m & 16), fixes: !!(m & 32), flew: !!(m & 64) });
  assert.ok(c.main, 'alltid et hovedvalg'); assert.ok(c.extras.length <= WN.extras); assert.ok(!c.extras.includes(c.main));
  assert.ok(c.menu === 'main' ? c.main === 'menu' : !(c.main === 'menu' || c.extras.includes('menu')), 'menyen er ett sted');
}
// framgang
const levels = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
const runs = { a: { crumbs: 10, total: 10 }, b: { crumbs: 1, total: 10 } };
assert.deepEqual(progressOf({ levels, runs, cleared: { a: 5, b: 1 } }), { n: 2, total: 3, stars: 4, max: 9 }, '3 + 1 stjerner av 9');
assert.deepEqual(progressOf({}), { n: 0, total: 0, stars: 0, max: 0 });
// byggested
assert.equal(buildTarget([{ id: 's1' }, { id: 's2' }], { s1: { stars: 3 }, s2: { stars: 2 } }).id, 's2');
assert.equal(buildTarget([{ id: 's1' }], { s1: { stars: 3 } }), null); assert.equal(buildTarget([], {}), null);
// tekster
const ids = ['next', 'retry', 'build', 'menu', 'school', 'fixes', 'ending'];
for (const l of ['nb', 'en']) { lang = l; for (const i of ids) { const t = T(labelKey(i)); assert.ok(t && t !== labelKey(i), `${l} ${i}`); assert.ok(!/\b(tast|key|Enter|Shift|Space)\b/i.test(t)); } assert.match(T('wn.prog', { n: 3, total: 9, stars: 14, max: 30 }), /3.*9.*14.*30/); }
assert.equal(T('wn.prog', { n: 3, total: 9, stars: 14, max: 30 }), '3 of 9 levels, 14 of 30 stars'); lang = 'nb';
assert.equal(T('wn.prog', { n: 3, total: 9, stars: 14, max: 30 }), '3 av 9 brett, 14 av 30 stjerner');
for (const k of DICT_KEYS.nb.filter((x) => x.startsWith('wn.'))) assert.ok(DICT_KEYS.en.includes(k), k);
// hekter
const main = fs.readFileSync('main.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8');
assert.ok(idx.includes("'whatnow_logic', 'whatnow_view'"), 'moduler i index.html');
assert.ok(main.includes("fl('whatnow', 'spill'") && main.includes("store.get('tlm.whatnow', true)"), 'valg i ⚙, på som standard');
assert.ok(main.includes('winNowShow(d, n)') && fs.readFileSync('whatnow_view.js', 'utf8').includes('hva nå:'), 'målskjermen og logg');
assert.ok(idx.includes('id="winExtra"') && idx.includes('id="winMenu"') && idx.includes('id="again"'), 'knappene finnes');
console.log('test_whatnow: ok');
