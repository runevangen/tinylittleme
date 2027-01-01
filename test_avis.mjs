// R456: avisen når broen holder: sanne overskrifter som varierer, bildet tas midt på broen og utsnittet ligger inne i bildet, plassen over kortet, tekster på begge språk.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AVIS, AVIS_KEYS, headlines, pickHeadline, SHOT, clearance, wantShot, shotCam, photoRect, paperBox } from './avis_logic.js';
import { WIN_KEYS } from './kunde_logic.js';
import { tl } from './i18n.js';
// det viktigste først: flere laster, mangel og pris går foran; sekken går foran teknikken
assert.deepEqual(headlines({ more: true, stars: 3 }), ['avis.more']); assert.deepEqual(headlines({ over: true, stars: 2 }), ['avis.over']); assert.deepEqual(headlines({ over: true, lack: true }), ['avis.held']);
for (const lv of [1, 2, 3]) assert.deepEqual(headlines({ lv, stars: 3, close: true }), ['avis.sack' + lv]); assert.deepEqual(headlines({ lv: 9 }), ['avis.sack3']);
assert.deepEqual(headlines({ stars: 3, close: true, how: 'kunde.w.prop' }), ['avis.near', 'avis.three', 'avis.prop']); assert.equal(headlines({ stars: 2, how: 'kunde.w.plain' }).length, 3);
assert.deepEqual(headlines({ how: 'spring' }), ['avis.spring']); for (const k of WIN_KEYS) for (const h of headlines({ how: k })) assert.ok(AVIS_KEYS.includes(h), h);
// to turer på rad får ikke samme overskrift når det finnes flere
{ const l = headlines({}); let last = ''; const seen = new Set(); for (let i = 0; i < 3; i++) { const k = pickHeadline(l, last); assert.notEqual(k, last); seen.add(k); last = k; } assert.equal(seen.size, 3); assert.equal(pickHeadline(['a'], 'a'), 'a'); }
// bildet: bare inne på broen, helst uten stav foran Tiny, og bare på nytt når det blir tydelig bedre
assert.equal(clearance(0, 1, [[-1, 0, 1, 0], [5, 5, 6, 6]]), 1); assert.equal(clearance(0, 0, []), 9); assert.ok(clearance(0, 0.75, [[0, 0, 0, 2]]) < 1e-9, 'rett bak en stolpe');
assert.ok(!wantShot(0.1, 9, -1) && wantShot(0.3, 0.05, -1) && !wantShot(0.4, 0.1, 0.05) && wantShot(0.4, 0.3, 0.05) && !wantShot(0.5, 9, SHOT.free) && !wantShot(0.9, 9, -1));
for (const half of [1.75, 3.5, 4.5, 7]) for (const aspect of [390 / 664, 750 / 340]) for (const x of [-half * 0.6, 0, half * 0.6]) { const c = shotCam({ a: -half, b: half, x, v: 0, aspect }), vis = 2 * c.d * Math.tan(SHOT.fov * Math.PI / 360); assert.ok(vis * aspect >= c.w - 1e-6 && vis >= c.w / AVIS.ratio - 1e-6, 'hele utsnittet er med'); assert.ok(Math.abs(x - c.x) < c.w / 2 - 0.5, 'Tiny er i bildet'); }
for (const [W, H] of [[1170, 1992], [2532, 1170]]) { const r = photoRect(W, H); assert.ok(r.x >= 0 && r.y >= 0 && r.w <= W && r.h <= H && Math.abs(r.w / r.h - AVIS.ratio) < 1e-6); }
{ const z = paperBox({ left: 0, right: 390, top: 120, bottom: 440 }); assert.ok(z.w <= AVIS.maxW && z.y >= 120 && z.y + z.h <= 440 && z.photo >= AVIS.minPhoto); assert.equal(paperBox({ left: 0, right: 390, top: 300, bottom: 400 }), null, 'ikke plass: teksten står som før'); }
for (const l of ['nb', 'en']) for (const k of ['avis.name', 'avis.close', ...AVIS_KEYS]) { const x = tl(l, k); assert.ok(x && x !== k, `${l} ${k}`); assert.ok(x.length <= 34, `${l} ${k} er kort: ${x}`); }
// koblingen: bildet tas rett etter at det er tegnet, og avisen viker når en sekk røk
const b = fs.readFileSync('build.js', 'utf8'); assert.match(b, /take: \(src\) => avis\.shoot\(sim, src\)/); assert.match(b, /const newsOn = .*!sack\.done\?\.broke/); assert.match(fs.readFileSync('main.js', 'utf8'), /ns\.take\(renderer\.domElement\)/);
console.log('avis ok');
