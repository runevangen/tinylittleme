// node test_loose_end.mjs: R431 (fra Rune): vei som bare henger i én knute, vises som løs ende i byggeskjermen; ingen fasit har en slik ende
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { looseEnd, looseShown, tiltPx, LOOSE } from './loose_end_logic.js'; import { applySpec } from './grid_play.js'; import { createGrid } from './grid_logic.js'; import { makeT } from './i18n.js';
const lv = (n) => JSON.parse(fs.readFileSync(`levels/${n}.level.json`, 'utf8')), site = (n, id) => lv(n).build.sites.find((s) => s.id === id);
const mk = (s, spec) => { const B = { site: s, rg: createGrid(s), placed: [], links: [] }; const r = applySpec(B, spec); assert.ok(r.ok, JSON.stringify(r)); return B; };
const W = (a, b) => [a, b, 'wood'];
// Runes bygg på sted 20: veien når over, men den ytterste delen henger i knuten midt på
{ const B = mk(site('bygglab', 'lab20'), { nodes: [[0, 0], [4, 0], [-4, -2]], rods: [W(0, 2), W(2, 3), W(4, 2), [1, 2, 'rope']] }), l = looseEnd(B); assert.ok(l && l.whole && l.rods.size === 1); const n = B.rg.nodes.find((q) => q.id === l.pivot), e = B.rg.nodes.find((q) => q.id === l.end); assert.deepEqual([n.u, n.v, e.u], [0, 0, 4]); assert.ok(looseShown(B), 'ser ferdig ut, men er løs: vises'); }
{ const l = looseEnd(mk(site('bygglab', 'lab20'), { nodes: [[-2, 0]], rods: [W(0, 2)] })); assert.ok(l && !l.whole, 'halv vei: løs, men ingen lapp'); }
// R457: mens veien bygges planke for planke, vises ingenting skjevt, heller ikke fra høyre side
for (const k of [-1, 1]) for (let m = 1; m < 4; m++) { const B = mk(site('bygglab', 'lab16'), { nodes: Array.from({ length: m }, (_, i) => [k * (7 - (i + 1) * 1.75), 0]), rods: Array.from({ length: m }, (_, i) => W(i ? 1 + i : k < 0 ? 0 : 1, 2 + i)) }); assert.ok(looseEnd(B)); assert.equal(looseShown(B), null, `${m} planker`); }
let n = 0; for (const f of fs.readdirSync('levels').filter((x) => /\.level\.json$/.test(x))) for (const s of JSON.parse(fs.readFileSync('levels/' + f, 'utf8')).build?.sites || []) { if (!s.grid?.solution?.rods) continue; assert.equal(looseEnd(mk(s, s.grid.solution)), null, `${f} ${s.id}: fasiten har ingen løs ende`); n++; } assert.ok(n >= 20, String(n));
assert.equal(tiltPx(0, 100), 0); assert.ok(tiltPx(100, 100) <= LOOSE.maxPx && tiltPx(50, 100) < tiltPx(100, 100));
for (const l of ['nb', 'en']) { const { T } = makeT(() => l); for (const k of ['grid.looseEnd', 'build.lostLoose']) assert.notEqual(T(k), k); }
console.log(`ok test_loose_end (${n} fasiter uten løs ende)`);
