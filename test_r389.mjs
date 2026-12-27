// R389 (Fra tester: Rune, v2.479): rolig brofilm: ett bilde fra siden, ingen bytter. Logikken i build_calmcine_logic.js. R390: utgang i skrivebordet (nivå 2 og 5).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from './build_calmcine_logic.js';
import { inFrame } from './build_cine3d_logic.js';
assert.equal(C.CALMFILM.on, true, 'standard');
const site = { x: 0, y: 0, z: 0, w: 20, h: 8, d: 4 }, span = { x0: -8, x1: 8, y: 0 }, room = { x0: -60, x1: 60, z0: -20, z1: 60, height: 40 };
const turn = (aspect, dir = 1) => {
  const c = C.createCalmCine({ dir, env: { site, span, room, floorY: -20, boxes: [], aspect } }), rows = []; const wiz = [dir * 10, 0, 0];
  for (let i = 0; i < 60 * 12; i++) {
    const t = i / 60, u = Math.min(8, -8 + t * 1.8) * dir, hop = 0.3 * Math.abs(Math.sin(t * 6)), done = t > 8.9, fig = [u, hop, 0];
    const v = c.step(1 / 60, { fig, wiz: done, wizAt: done ? wiz : null, stress: 1, won: done }); rows.push({ v, fig, done, t });
  }
  return { c, rows, wiz };
};
for (const [a, dir] of [[0.48, 1], [2, 1], [0.48, -1]]) {
  const { c, rows, wiz } = turn(a, dir); let pm = 0, ay = 0, pv = null, acc = 0;
  for (const r of rows) {
    const v = r.v; assert.equal(v.shot, 'side'); assert.ok(!v.cut); assert.ok(v.pos[2] > 7.5, 'alltid på god avstand foran broen'); assert.ok(Math.abs(v.pos[0] - v.look[0]) < 1e-9, 'rett fra siden: snur aldri');
    assert.ok(inFrame(v.pos, v.look, v.fov, a, [r.fig[0], r.fig[1] + 0.9, 0], 0.95) && inFrame(v.pos, v.look, v.fov, a, r.fig, 0.95), `tiny i bildet ${r.t}`);
    if (pv) { const s = v.pos[0] - pv.v.pos[0]; pm = Math.max(pm, Math.abs(s)); acc = Math.max(acc, Math.abs(s - ay)); ay = s; } pv = r;
  }
  assert.ok(pm < 0.06, `rolig fart (${pm})`); assert.ok(acc < 0.006, `ingen rykk (${acc})`);
  const e = rows.at(-1).v; assert.ok(inFrame(e.pos, e.look, e.fov, a, [wiz[0], 0.8, 0], 1), 'trollmannen i det samme bildet');
  assert.deepEqual(c.list, ['side']); assert.equal(c.tempo, 1); assert.equal(c.cuts, 0);
}
// broen som fjærer og små hopp flytter ikke bildet i høyden
{ const { rows } = turn(0.48); const ys = rows.slice(120, 500).map((r) => r.v.pos[1]); assert.ok(Math.max(...ys) - Math.min(...ys) < 0.1); }
// stjernen tilbake til start: ett glid; så ferdig: glir ut uten hopp
{
  const { c, rows } = turn(0.48); let p = rows.at(-1).v.pos; const to = [-8, 0, 0];
  for (let i = 0; i < 130; i++) { const k = Math.min(1, i / 75), v = c.step(1 / 60, { fig: to, xf: { t: i / 60, star: [8 - 16 * k, 1, 0], to } }); assert.ok(Math.hypot(...v.pos.map((q, j) => q - p[j])) < 0.45); p = v.pos; }
  assert.ok(Math.abs(p[0] - to[0]) < 0.6, 'framme ved start'); assert.ok(c.run() && c.active); assert.ok(c.finish()); let v, k = 1; for (let i = 0; i < 60 && (v = c.step(1 / 60, { fig: to })); i++) { assert.ok(v.k <= k + 1e-9); k = v.k; } assert.equal(c.phase, 'off');
}
// spilleren kan fortsatt ta over: bildet hopper ikke
{ const { c, rows } = turn(0.48); const a = rows.at(-1), n = a.v.pos; assert.ok(c.take('dra', a.fig)); const v = c.step(1 / 60, { fig: a.fig }); assert.ok(Math.hypot(...v.pos.map((q, j) => q - n[j])) < 0.15); c.zoom(2); c.orbit(50, 0); assert.ok(c.step(1 / 60, { fig: a.fig }).pos[2] < v.pos[2]); }
// et møbel foran: kortere avstand hele turen, ikke et rykk
{ const c = C.createCalmCine({ env: { site, span, room, floorY: -20, aspect: 0.48, boxes: [{ min: [-1, -20, 9], max: [1, 20, 10] }] } }); const z = []; for (let i = 0; i < 500; i++) z.push(c.step(1 / 60, { fig: [-8 + i * 0.03, 0, 0] }).pos[2]); assert.ok(Math.max(...z) < 9 && Math.max(...z) - Math.min(...z) < 0.05); }
const vw = fs.readFileSync('build_cine3d_view.js', 'utf8'); assert.ok(/CALMFILM\.on \? createCalmCine : createCine3d/.test(vw)); assert.ok(/fl\('calmfilm', 'bygging'/.test(fs.readFileSync('main.js', 'utf8')));
// R390: åpning i skrivebordet: høy og bred nok til å gå rett ut, på begge brettene
for (const n of ['barnerom', 'barnerom2']) { const L = JSON.parse(fs.readFileSync(`levels/${n}.level.json`, 'utf8')); const hit = L.boxes.filter((b) => b.min && b.type !== 'floor' && b.max[1] > 0.1 && b.min[1] < 6 && b.min[0] < 17.2 && b.max[0] > 16 && b.min[2] < 5 && b.max[2] > -10 && !/teppe/.test(b.id)); assert.deepEqual(hit.map((b) => b.id), [], `${n}: fri vei ut`); }
console.log('test_r389: ok');
