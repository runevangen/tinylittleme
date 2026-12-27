// node test_draug.mjs: R369 Dodraugen (Titteren)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DRAUG, DRAUG_THINGS, draugMode, draugRoll, draugSpot, clearSight, behindTiny, createDraug } from './draug_logic.js';
const lv = (n) => JSON.parse(fs.readFileSync(`levels/${n}.level.json`, 'utf8')), bad = lv('bad'), S = draugSpot(bad);
assert.ok(Math.abs(S.x + 13.5) < 0.01 && Math.abs(S.y - 8.4) < 0.01 && S.z < -15 && S.z > -18); assert.ok(draugSpot(lv('bad2'))); assert.equal(S.home, 'do'); assert.equal(draugSpot(lv('leke')), null, 'uten do og bøtte: ingen draug');
assert.equal(draugMode('x'), 'sjelden'); assert.equal(draugRoll('av', false), false); assert.equal(draugRoll('alltid', true, () => 0.99), true); assert.equal(draugRoll('sjelden', false, () => 0.99), true, 'første gang kommer den alltid'); assert.equal(draugRoll('sjelden', true, () => 0.99), false); assert.equal(draugRoll('sjelden', true, () => 0.1), true);
// stedene ruta går over ser ned på doen
const on = (id) => { const r = bad.route.find((q) => q.id === id && !q.grip); return { x: (r.x0 + r.x1) / 2, y: r.top, z: (r.z0 + r.z1) / 2, onGround: true }; }, kurv = on('kurv_knagg'), skap = on('medisinskap');
for (const p of [kurv, skap]) { const d = Math.hypot(p.x - S.x, p.y - S.y, p.z - S.z); assert.ok(p.y >= DRAUG.high && d > DRAUG.near + 3 && d < DRAUG.far, 'høyt nok og passe langt unna'); }
assert.equal(clearSight(bad.boxes, [skap.x - 3, skap.y + 6, skap.z], [S.x, S.y + 1.5, S.z]), true, 'doen synes fra medisinskapet'); assert.equal(clearSight([{ min: [0, 0, 0], max: [1, 1, 1] }], [-1, 0.5, 0.5], [2, 0.5, 0.5]), false); assert.equal(clearSight([{ min: [0, 0, 0], max: [1, 1, 1] }], [-1, 2, 0.5], [2, 2, 0.5]), true);
assert.equal(behindTiny({ x: 0, y: 0 }, { x: 0.1, y: 0.05 }, 0.5), true); assert.equal(behindTiny({ x: 0, y: 0 }, { x: 0.4, y: 0 }, 0.5), false);
const run = (d, sec, o) => { const e = []; for (let i = 0; i < sec * 60; i++) e.push(...d.step(1 / 60, o)); return e; };
{ const d = createDraug(S); d.reset(true); assert.deepEqual(run(d, 5, { p: { ...kurv, y: 0 }, look: true }), [], 'ikke fra gulvet'); assert.deepEqual(run(d, 5, { p: kurv, look: true, ok: false }), [], 'ikke i menyer og film'); assert.deepEqual(run(d, 5, { p: kurv, look: true, wet: true }), [], 'ikke når doen er under vann'); assert.deepEqual(run(d, 5, { p: kurv, look: true, view: false }), [], 'ikke når noe står i veien for doen');
  assert.deepEqual(run(d, 12, { p: kurv, look: true }), ['opp', 'sett', 'plask'], 'opp, sett, blunk og plask'); assert.equal(d.active, false); assert.equal(d.up, 0); assert.deepEqual(run(d, 60, { p: kurv, look: true }), [], 'høyst én gang per runde'); d.reset(true); assert.equal(run(d, 12, { p: kurv, look: true })[0], 'opp', 'ny runde'); }
{ const d = createDraug(S); d.reset(true); const e = run(d, 200, { p: kurv }); assert.ok(e.length === DRAUG.tries && e.every((q) => q === 'opp'), 'ikke sett: prøver igjen noen ganger, uten plask'); }
{ const d = createDraug(S); d.reset(true); run(d, 2.5, { p: kurv }); assert.equal(d.state, 'titter'); const e = run(d, 1.5, { p: { x: S.x + 5, y: 8, z: S.z + 6, onGround: true } }); assert.deepEqual(e, ['plask'], 'går du nærmere, dukker den'); assert.equal(d.active, false); }
{ const d = createDraug(S); d.reset(true); const e = []; for (let i = 0; i < 6; i++) { e.push(...run(d, 0.2, { p: kurv }), ...run(d, 0.3, { p: kurv, view: false })); } assert.deepEqual(e, ['opp'], 'korte glimt telles sammen'); }
{ const d = createDraug(S); d.reset(false); assert.deepEqual(run(d, 20, { p: kurv, look: true }), [], 'ikke denne runden'); }
const mj = fs.readFileSync('main.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8'); for (const f of ['draug_logic', 'draug_view']) assert.ok(idx.includes(`'${f}'`), f); assert.match(mj, /sl\('draug', 'spill'/); assert.match(mj, /draugTick\(dt\)/);
// R414: «noen» er Dodraugen: i alle seks rommene sitter den i doen, lekebøtta eller kjøkkenvasken med én ting den har tatt, og synes fra minst ett sted høyt oppe i ruta
{ const T = (await import('./i18n.js')).makeT, want = { bad: 'do', barnerom: 'leke', kjokken: 'vask', bad2: 'do', barnerom2: 'leke', kjokken2: 'vask' }; assert.deepEqual(Object.keys(DRAUG_THINGS), Object.keys(want)); assert.equal(new Set(Object.values(DRAUG_THINGS)).size, 6, 'ulike ting');
  for (const [id, home] of Object.entries(want)) { const L = lv(id), s = draugSpot(L); assert.equal(s.home, home, id); assert.ok(s.own.length && s.own.every((b) => L.boxes.includes(b)));
    const see = (r) => [0.1, 0.5, 0.9].some((a) => [0.1, 0.5, 0.9].some((c) => { const p = [r.x0 + (r.x1 - r.x0) * a, r.top + 0.9, r.z0 + (r.z1 - r.z0) * c], d = Math.hypot(p[0] - s.x, r.top - s.y, p[2] - s.z); return d > DRAUG.near + 3 && d < DRAUG.far && clearSight(L.boxes, p, [s.x, s.y + 2.4, s.z], s.own); }));
    const n = L.route.filter((r) => !r.grip && r.top >= DRAUG.high && see(r)).length; assert.ok(n >= 1, `${id}: synes fra ${n} steder i ruta`);
    for (const l of ['nb', 'en']) for (const k of ['draug.saw.' + DRAUG_THINGS[id], home === 'do' ? 'draug.cue' : 'draug.cue.' + home]) assert.notEqual(T(() => l).T(k), k); } }
assert.ok(/store\.set\(DRAUG\.seenKey, \{ \.\.\.store\.get\(DRAUG\.seenKey, \{\}\), \[levelId\]: 1 \}\)/.test(mj), 'husker hvert rom for seg');
console.log('test_draug: ok');
