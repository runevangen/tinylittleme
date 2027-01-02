// node test_settings_search.mjs: søket i ⚙ (R474): skrivefeil, flere ord, lignende ord, norsk og engelsk
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { searchSettings, indexSettings, typoDist, WORDS, fold } from './settings_search.js'; import * as ST from './settings_text.js';
assert.equal(typoDist('kamera', 'kamrea'), 1); assert.equal(typoDist('gyro', 'gyro'), 0); assert.equal(fold(' Æ-Ø å! '), 'æ ø å');
const main = fs.readFileSync('main.js', 'utf8'), su = await import('./settings_util.js');
const defs = [...main.matchAll(/\b(?:fl|sl|rg)\('(\w+)', '(\w+)', '((?:[^'\\]|\\.)*)'/gm)].map((m) => ({ id: m[1], group: m[2], label: m[3] })).filter((d) => d.group !== 'admin'), ids = new Set(defs.map((d) => d.id));
assert.ok(defs.length > 250, `${defs.length}`);
for (const g of WORDS) for (const id of g.ids) assert.ok(ids.has(id), `ordlista peker på en innstilling som ikke finnes: ${id}`);
const grp = (id) => Object.entries(su.LAYOUT).find(([, l]) => l.some((x) => x === id || x.ids?.includes(id)))?.[0] || 'spill';
const ix = (en) => indexSettings(defs.map((d) => ({ id: d.id, name: ST.SETTING_TEXT?.[d.id]?.[en] || d.label, more: d.label, group: ST.PANEL_TEXT['g.' + grp(d.id)]?.[en] || '' })));
const nb = ix(0), en = ix(1), top = (q, I = nb) => searchSettings(I, q);
const has = (q, id, n = 3, I = nb) => assert.ok(top(q, I).slice(0, n).includes(id), `«${q}» skal gi ${id} blant de ${n} første: ${top(q, I).slice(0, 6)}`);
has('gangfart', 'speedscale', 1); has('gangfrat', 'speedscale', 1); has('rask', 'speedscale'); has('tiny går for sakte', 'speedscale', 4); has('mørkt', 'varmood'); has('hakker', 'fps'); has('spillet hakker', 'gfx', 4);
has('gyro', 'gyro', 1); has('gyor', 'gyro'); has('musik', 'music'); has('kamera avstand', 'camdist'); has('avstand kamera', 'camdist'); has('kammera', 'calmspeed', 10); has('barnerom', 'nextgfx'); has('gammelt rom', 'nextgfx'); has('sprak', 'lang', 2); has('kvalm', 'calmspeed', 4); has('kostnader', 'buildcost'); has('edderkopp', 'creatures', 2);
has('walk speed', 'speedscale', 2, en); has('langauge', 'lang', 2, en); has('dark', 'varmood', 3, en); has('camera distance', 'camdist', 2, en);
assert.deepEqual(top(''), []); assert.deepEqual(top('   '), []); assert.deepEqual(top('xqzwv'), []); assert.ok(top('a').length <= 20);
const t0 = performance.now(); for (let i = 0; i < 20; i++) top('kamera følger tregt'); assert.ok((performance.now() - t0) / 20 < 40, 'raskt nok til å søke mens du skriver');
assert.ok(main.indexOf('id="pSearch"') < main.indexOf('id="setMain"'), 'søket står øverst i ⚙'); assert.equal(new Set(ST.PANEL_TEXT.noHit).size, 2);
console.log('søk i ⚙: ok');
