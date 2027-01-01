// R451: Byggeskolen starter på nytt én gang fra sted 4; sted 1–3, rommene og lagrede broer røres ikke. node test_skolestart.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { migrateSchool, schoolNote, SKOLE451 } from './skolestart_logic.js'; import { passRead } from './grid_stage.js'; import { getBuildStars } from './rewards.js'; import { makeT } from './i18n.js';
const mem = (o = {}) => { const m = new Map(Object.entries(JSON.parse(JSON.stringify(o)))); return { m, get: (k, d) => (m.has(k) ? JSON.parse(JSON.stringify(m.get(k))) : d), set: (k, v) => m.set(k, JSON.parse(JSON.stringify(v))) }; };
const st3 = { stars: 3, cost: 4, parts: 2 }, old = { 'tlm.gstage': { bygglab: ['lab1', 'lab2', 'lab3', 'lab4', 'lab16'], stue: ['stue_oy'] }, 'tlm.bstars': { bygglab: { lab1: st3, lab4: st3, lab21: st3 }, bro2: { hylle2: st3 } }, 'tlm.best2': { bygglab: { lab5: { got: ['cheap'], list: [] } } }, 'tlm.geff': { bygglab: { lab11: 120 } }, 'tlm.sack': { lab1: 3, lab8: 2, hylle2: 1 }, 'tlm.mybridges': { bygglab: { lab4: [1] } } };
const s = mem(old); assert.equal(migrateSchool(s), 5, 'sted 4, 5, 11, 16 og 21');
assert.deepEqual([...passRead(s, 'bygglab')], ['lab1', 'lab2', 'lab3']); assert.deepEqual([...passRead(s, 'stue')], ['stue_oy']); assert.deepEqual(Object.keys(getBuildStars(s, 'bygglab')), ['lab1']); assert.deepEqual(Object.keys(getBuildStars(s, 'bro2')), ['hylle2']);
assert.deepEqual(s.get('tlm.sack'), { lab1: 3, hylle2: 1 }); assert.deepEqual(s.get('tlm.best2'), { bygglab: {} }); assert.deepEqual(s.get('tlm.mybridges'), old['tlm.mybridges'], 'broene blir liggende');
assert.equal(schoolNote(s, 'stue'), false); assert.equal(schoolNote(s, 'bygglab'), true); assert.equal(schoolNote(s, 'bygglab'), false, 'beskjeden vises én gang');
s.set('tlm.gstage', { bygglab: ['lab4'] }); assert.equal(migrateSchool(s), 0); assert.deepEqual([...passRead(s, 'bygglab')], ['lab4'], 'nye resultater beholdes');
const ny = mem(); assert.equal(migrateSchool(ny), 0); assert.equal(schoolNote(ny, 'bygglab'), false, 'ny spiller får ingen beskjed'); assert.equal(migrateSchool(mem({ 'tlm.gstage': 'rot', 'tlm.bstars': { bygglab: 3 } })), 0, 'ødelagt lagring');
const main = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8'); assert.ok(main.includes('migrateSchool(store)') && main.includes('schoolNote(store, levelId)'));
for (const l of ['nb', 'en']) { const t = makeT(() => l).T(`skole.reset`); assert.ok(t !== 'skole.reset' && t.length < 130, t); } assert.equal(SKOLE451.from, 4);
console.log('skolestart: ok');
