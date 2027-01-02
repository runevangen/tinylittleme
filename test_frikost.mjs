// R468: bygging uten kostnader på Nybegynner og Medium
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { canFree, stageFree, starsFree, stageOf, overBudget, stageLines } from './grid_stage.js'; import { cardOf } from './buildnext_logic.js'; import { recordBuildStars, getBuildStars } from './rewards.js';
assert.deepEqual(['beginner', 'medium', 'expert', undefined].map(canFree), [true, true, false, false]);
const s = { id: 'a', grid: { stage: { loads: ['car'], massK: 2, budget: 10, maxRods: 3 } } }, st = stageOf(s), fr = stageFree(st);
assert.equal(overBudget(st, 11), true); assert.equal(overBudget(fr, 500), false); assert.equal(fr.maxRods, undefined); assert.equal(fr.massK, 2, 'lasten er den samme'); assert.equal(st.maxRods, 3, 'originalen er urørt'); assert.equal(stageFree(null), null);
const r = starsFree({ cost: 20, parts: 9, stars: 3, next: null }); assert.equal(r.stars, 0); assert.equal(r.cost, 20);
const mem = () => { const m = {}; return { get: (k, d) => (k in m ? m[k] : d), set: (k, v) => { m[k] = v; } }; }, store = mem();
recordBuildStars(store, 'x', 'a', { stars: 2, cost: 9, parts: 4 }); recordBuildStars(store, 'x', 'a', r); assert.equal(getBuildStars(store, 'x').a.stars, 2, 'stjernene du har, blir stående');
const T = (k) => k, base = { st: fr, cost: 20, parts: 9, stars: 0, next: null, over: false, on: true, loadsLeft: [] };
for (const x of [{}, { ran: true, won: true, passed: true }, { ran: true, won: false, lose: 'l', peak: 'p' }]) { const k = stageLines({ ...base, ...x }, T).map((l) => l.t); assert.ok(k.length && !k.some((t) => /cost|over$|overNow|nextStar|threeStars|empty/i.test(t)), k.join()); }
assert.equal(cardOf({ phase: 'resultat', won: true, solved: true, over: false, noStars: true, series: { next: {} } }).primary, 'next', 'neste sted åpnes');
const b = fs.readFileSync('build.js', 'utf8'), m = fs.readFileSync('main.js', 'utf8');
assert.ok(b.includes('const costOff = () => !verk && !!getCostOff();')); assert.ok(m.includes('canFree(difficulty) && !dagensVisit && !challenge'));
console.log('bygging uten kostnader (R468): ok');
