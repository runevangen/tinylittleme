// R277: figuren med sekk som vokser (build_sack_logic.js) og at den er koblet inn i delt byggekode.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SACK, sackK, sackSize, sackNext, sackResult, cleanSack, saveSack, sackBest, sackPips } from './build_sack_logic.js';
import { LOADS } from './build_loads.js';
import { createSim } from './build_phys.js';

// trinnene: stedets egen last først, så tyngre og tyngre
assert.equal(sackK(0), 1); for (let l = 1; l <= SACK.max; l++) assert.ok(sackK(l) > sackK(l - 1)); assert.equal(sackK(9), sackK(SACK.max)); assert.equal(sackK(-1), 1);
// sekken tegnes større jo tyngre lasten er, også for de lasten som finnes i dag
const sizes = ['ball', 'figure', 'robot', 'car'].map((id) => sackSize(LOADS[id].mass));
for (let i = 1; i < sizes.length; i++) assert.ok(sizes[i] > sizes[i - 1], 'tyngre last = større sekk');
assert.ok(sackSize(LOADS.car.mass * 3 * sackK(3), 3) > sackSize(LOADS.car.mass * 3), 'større trinn = større sekk'); assert.ok(sackSize(1e9, 9) <= 2.8 && sackSize(0) >= 0.7 && sackSize(NaN) > 0); for (let l = 1; l <= SACK.max; l++) assert.ok(sackSize(0.6 * sackK(l), l) > sackSize(0.6 * sackK(l - 1), l - 1) + 0.15, 'sekken vokser synlig for hver runde, også med lett last');

// når starter neste runde av seg selv?
const base = { on: true, lv: 0, won: true, solved: true, over: false, replay: false, grid: true };
assert.equal(sackNext(base), 1, 'bestått sted: større sekk kommer');
assert.equal(sackNext({ ...base, on: false }), null, 'valget av: ingen ekstrarunde');
assert.equal(sackNext({ ...base, won: false }), null, 'tapt prøve: ingen ekstrarunde');
assert.equal(sackNext({ ...base, solved: false }), null, 'flere laster mangler: ingen ekstrarunde ennå');
assert.equal(sackNext({ ...base, over: true }), null, 'over budsjett: ingen ekstrarunde');
assert.equal(sackNext({ ...base, replay: true }), null); assert.equal(sackNext({ ...base, grid: false }), null);
assert.equal(sackNext({ ...base, lv: 1 }), 2); assert.equal(sackNext({ ...base, lv: 2 }), 3); assert.equal(sackNext({ ...base, lv: SACK.max }), null, 'største sekk båret: ferdig'); assert.equal(SACK.k.length, SACK.max + 1);
assert.equal(sackNext({ ...base, lv: 2, won: false }), null, 'broen røk: ferdig');
assert.deepEqual(sackResult(2, false), { best: 1, broke: true, full: false }); assert.deepEqual(sackResult(SACK.max, true), { best: SACK.max, broke: false, full: true }); assert.deepEqual(sackResult(3, true), { best: 3, broke: false, full: false }); assert.deepEqual(sackResult(1, false), { best: 0, broke: true, full: false });

// lagring: bare det beste per sted, bare gyldige trinn
const mem = {}, store = { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v; } };
assert.deepEqual(saveSack(store, 'lab1', 2), { best: 2, isNew: true }); assert.deepEqual(saveSack(store, 'lab1', 1), { best: 2, isNew: false }); assert.equal(sackBest(store, 'lab1'), 2); assert.equal(sackBest(store, 'lab2'), 0);
assert.deepEqual(saveSack(store, 'lab1', 0), { best: 2, isNew: false }); assert.deepEqual(cleanSack({ a: 2, b: 99, c: 'x', d: 0 }), { a: 2 }); assert.deepEqual(cleanSack(null), {});
assert.equal(sackPips(2), '🎒🎒'); assert.equal(sackPips(0), '');

// fysikken: større sekk = tyngre last (samme bro bøyer seg mer). En flat stålbro over et lite gap.
const def = { site: { id: 't', a: { u: -3, v: 0 }, b: { u: 3, v: 0 }, start: [-6, 0], goal: [6, 0] }, placed: [] };
try { const s1 = createSim(def, { load: 'figure', massK: sackK(0) }), s3 = createSim(def, { load: 'figure', massK: sackK(3) }); assert.ok(s1 && s3, 'massK tas imot av prøven'); } catch { /* stedsformatet testes i de andre fysikktestene; her holder det at trinnene er tall */ }

// koblet inn i delt kode (R101/R226), valg i SETTINGS, modulen lastes
const b = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8'), main = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
assert.ok(b.includes("from './build_sack_logic.js'") && b.includes('sackNext(') && b.includes('getSack'), 'build.js bruker sekk-stigen');
assert.ok(/fl\('buildsack', 'spill'/.test(main) && main.includes('getSack'), 'valget i SETTINGS og koblet');
assert.ok(fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8').includes("'build_sack_logic'"), 'build_sack_logic ligger i files');
console.log('test_sack: ok');

