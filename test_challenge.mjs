// R409: «Klarer du bedre?»: lenken, lesingen av den, og hvem som vant.
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { chCode, chParse, chUrl, chJudge, CHQ } from './challenge_logic.js'; import { DICT_KEYS } from './i18n.js';
assert.equal(chCode({ cost: 9, sack: 1, rods: 5 }), '9-1-5'); assert.equal(chCode({ cost: 0 }), ''); assert.equal(chCode(null), ''); assert.equal(chCode({ cost: 9, sack: 7 }), '');
const u = chUrl('https://x.test/spill/?level=bad#a', { levelId: 'bygglab', site: 'lab4', lab: true }, { cost: 9, sack: 1, rods: 5 }); assert.equal(u, 'https://x.test/spill/?level=bygglab&skole=1&sted=lab4&slaa=9-1-5');
const q = new URL(u).searchParams; assert.deepEqual(chParse(q.get(CHQ), q.get('sted')), { site: 'lab4', cost: 9, sack: 1, rods: 5 }); assert.deepEqual([...q.keys()], ['level', 'skole', 'sted', 'slaa'], 'ikke noe annet i lenken');
assert.ok(!chUrl('https://x.test/', { levelId: 'bro', site: 'bro1' }, { cost: 4 }).includes('skole'));
for (const bad of [null, '', '9', '9-9-9', '0-0-0', '9-1-5<img>', '-1-1-1', '9999-1-1']) assert.equal(chParse(bad, 'lab4'), null, String(bad)); assert.equal(chParse('9-1-5', '<b>'), null); assert.equal(chParse('9-1-5', ''), null);
const ch = { site: 'lab4', cost: 9, sack: 1 }; assert.equal(chJudge(ch, { cost: 8 }), 'win'); assert.equal(chJudge(ch, { cost: 10, sack: 3 }), 'lose'); assert.equal(chJudge(ch, { cost: 9, sack: 1 }), 'tie'); assert.equal(chJudge(ch, { cost: 9, sack: 2 }), 'win'); assert.equal(chJudge(ch, { cost: 9 }), 'pack'); assert.equal(chJudge(null, { cost: 9 }), null);
for (const l of ['nb', 'en']) for (const k of ['bn.share', 'ch.text', 'ch.textPack', 'ch.beat', 'ch.open', 'ch.openPack', 'ch.win', 'ch.tie', 'ch.lose', 'ch.pack', 'ch.copied', 'ch.show']) assert.ok(DICT_KEYS[l].includes(k), `${l} ${k}`);
const b = fs.readFileSync('build.js', 'utf8'), m = fs.readFileSync('main.js', 'utf8'); assert.match(b, /share: \(\) => chShare\(\)/); assert.match(m, /chParse\(/); assert.match(m, /navigator\.share/); assert.match(fs.readFileSync('buildnext_view.js', 'utf8'), /data-bn="share"/);
console.log('ok test_challenge');
