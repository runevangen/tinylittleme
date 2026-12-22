// R358: hodet følger blikket med en gang, kroppen rolig etter ca. 60 grader, bare når tiny står stille
import assert from 'node:assert/strict';
import { LOOK, lookNorm, createLookTurn } from './lookturn_logic.js';
const R = Math.PI / 180, dt = 1 / 60;
const run = (L, o, s) => { let r, f = o.face, vmax = 0; for (let i = 0; i < s * 60; i++) { r = L.step(dt, { level: 'kropp', still: true, ...o, face: f }); if (r.face != null) { vmax = Math.max(vmax, Math.abs(r.face - f) / dt); f = r.face; } } return { ...r, f, vmax }; };
{ const L = createLookTurn(); assert.equal(run(L, { face: 0, look: 0 }, 1).head, null, 'ser du ikke rundt, er alt som før'); }
{ const L = createLookTurn(); L.user(40 * R); const r = run(L, { face: 0, look: 40 * R }, 3); assert.ok(Math.abs(r.head - 40 * R) < 1e-9, 'hodet følger med en gang'); assert.equal(r.f, 0, '40 grader: kroppen står'); }
{ const L = createLookTurn(); L.user(-90 * R); const s = L.step(dt, { level: 'kropp', still: true, face: 0, look: -90 * R }); assert.equal(s.head, -LOOK.head); assert.equal(s.face, null, 'kroppen venter litt');
  const r = run(L, { face: 0, look: -90 * R }, 3); assert.ok(Math.abs(r.f + 90 * R) < LOOK.done + 0.01, 'kroppen kommer etter'); assert.ok(r.f < 0 && r.vmax <= LOOK.vMax + 1e-6, 'riktig vei, rolig fart'); assert.ok(!L.turning); }
{ const L = createLookTurn(); L.user(90 * R); assert.equal(run(L, { face: 0, look: 90 * R, body: false }, 2).f, 0, 'bærer noe: bare hodet'); assert.equal(run(L, { face: 0, look: 90 * R, level: 'hode' }, 2).f, 0); assert.equal(run(L, { face: 0, look: 90 * R, level: 'av' }, 2).head, null); }
{ const L = createLookTurn(); L.user(90 * R); run(L, { face: 0, look: 90 * R, still: false }, 0.1); const r = run(L, { face: 0, look: 90 * R }, 2); assert.equal(r.head, null, 'går tiny, glemmes blikket'); assert.equal(r.f, 0); }
{ const L = createLookTurn(); L.user(12 * R); const r = run(L, { face: 0, look: 170 * R }, 2); assert.equal(r.head, null, 'ansiktet mot deg og en liten bevegelse: ingen vridning'); assert.equal(r.f, 0); }
{ const L = createLookTurn(); L.user(80 * R); const r = run(L, { face: 170 * R, look: -110 * R }, 3); assert.ok(r.f > 170 * R || r.f < -100 * R, 'korteste vei over 180 grader'); }
{ const L = createLookTurn(); for (let i = 0; i < 600; i++) L.user((i % 2 ? 1 : -1) * 1.5 * R); assert.equal(run(L, { face: 0, look: 1.5 * R }, 1).head, null, 'skjelving teller ikke'); }
assert.equal(lookNorm('tull'), 'kropp'); assert.equal(lookNorm('av'), 'av');
console.log('OK test_lookturn');
