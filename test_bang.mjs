// R405/R406: «!» ved staven like før den ryker (2D og 3D), og TYNGRE SEKK som spillerens eget valg etter «Bestått».
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { BANG, setBang, bangOf, drawBang, createBang3d, createBangHold, HOLD } from './build_bang_view.js';
import { sackAsks, sackNext, SACK } from './build_sack_logic.js';
import { DICT_KEYS } from './i18n.js';
const sp = (id, k, u = 0) => ({ id, k, u, v: 1, h: 0.4 });
{ // plassering, terskel, høyst tre
  assert.deepEqual(bangOf([]), []); assert.deepEqual(bangOf(null), []); assert.deepEqual(bangOf([sp('a', BANG.from - 0.01)]), [], 'svak belastning gir ikke merke');
  const b = bangOf([sp('a', 0.2, 2), sp('b', 1), sp('c', 0.5), sp('d', 0.9)]); assert.equal(b.length, 3, 'høyst tre merker'); assert.equal(b[0].u, 2); assert.ok(b[0].v < 0.8, 'under staven, så det ikke dekker Tiny'); assert.ok(b[1].s > b[0].s, 'større jo nærmere brudd');
  setBang(false); assert.deepEqual(bangOf([sp('a', 1)]), [], 'innstillingen slår det av'); setBang(true);
}
{ // R461: ett merke om gangen som står rolig, også når belastningen svinger
  const h = createBangHold(); let t = 0, on = 0, flips = 0, was = 0, ids = new Set();
  for (let i = 0; i < 600; i++) { t += 1 / 60; const w = Math.sin(t * 25), l = [sp('a', 0.4 + 0.3 * w), sp('b', 0.45 - 0.3 * w, 3)].filter((q) => q.k > 0.2), r = h.step(t, l); assert.ok(r.length <= 1, 'høyst ett merke'); if (r.length !== was) { flips++; was = r.length; } if (r[0]) { on++; ids.add(r[0].id); } }
  assert.equal(flips, 1, 'blinker ikke'); assert.ok(on > 580); assert.equal(ids.size, 1, 'hopper ikke mellom staver');
  h.clear(); assert.deepEqual(h.step(0, [sp('a', 1)]), [], 'venter litt'); assert.equal(h.step(HOLD.wait + 0.01, [sp('a', 1)]).length, 1); assert.equal(h.step(0.5, []).length, 1, 'blir stående'); assert.equal(h.step(2, []).length, 0);
  h.clear(); h.step(0, [sp('a', 0.3)]); h.step(0.2, [sp('a', 0.3)]); assert.equal(h.step(1, [sp('a', 0.3), sp('b', 0.9)])[0].id, 'a', 'bytter ikke med en gang'); assert.equal(h.step(1.7, [sp('a', 0.3), sp('b', 0.9)])[0].id, 'b', 'bytter til en som er klart verre');
}
{ // 2D: ett «!» per stav
  const txt = [], g = new Proxy({}, { get: (_, k) => (k === 'fillText' ? (t) => txt.push(t) : () => {}), set: () => true });
  assert.equal(drawBang(g, [sp('a', 1), sp('b', 0.5)], (u, v) => ({ x: u, y: v })), 2); assert.deepEqual(txt, ['!', '!']);
}
{ // 3D: tre merker som gjenbrukes, skjules
  let made = 0; const T = { CanvasTexture: class {}, SpriteMaterial: class {}, SRGBColorSpace: '', Sprite: class { constructor() { made++; this.position = { set: (...a) => { this.p = a; } }; this.scale = { setScalar: (v) => { this.k = v; } }; } } }, kids = [];
  const ctx = new Proxy({}, { get: () => () => {}, set: () => true }), doc = { createElement: () => ({ getContext: () => ctx }) }, b = createBang3d({ THREE: T, scene: { add: (s) => kids.push(s) }, doc });
  b.show([], 0, 0, 0); assert.equal(made, 0, 'lages først når det trengs'); b.show([sp('a', 1, 2)], 10, 20, 5); assert.equal(b.n, 1); assert.deepEqual(kids.map((k) => k.visible), [true, false, false]); assert.equal(kids[0].p[0], 12); assert.equal(kids[0].p[2], 5);
  b.show([sp('a', 1), sp('b', 1)], 0, 0, 0); assert.equal(made, 3, 'gjenbrukes'); b.hide(); assert.ok(kids.every((k) => !k.visible)); assert.equal(b.n, 0);
}
{ // valget: spør når en ny runde finnes, ikke ellers
  assert.equal(sackAsks(true, 1), true); assert.equal(sackAsks(true, null), false, 'ingen større sekk: ingen knapp'); assert.equal(sackAsks(false, 1), false, 'av: neste runde starter selv, som før');
  assert.equal(sackNext({ on: true, lv: SACK.max, won: true, solved: true, grid: true }), null); assert.equal(sackNext({ on: true, lv: 0, won: false, solved: false, grid: true }), null);
}
{ // koblingen i spillet og tekst på begge språk
  const b = fs.readFileSync('build.js', 'utf8'), m = fs.readFileSync('main.js', 'utf8'), v = fs.readFileSync('buildnext_view.js', 'utf8');
  assert.match(b, /heavier: \(\) => sackMore\(\)/); assert.match(b, /drawBang\(/); assert.match(m, /key: 'tlm\.buildsackask'|tlm\.buildsackask/); assert.match(m, /tlm\.buildbang/); assert.match(v, /data-bn="heavier"/);
  for (const l of ['nb', 'en']) for (const k of ['bn.heavier', 'sack.held']) assert.ok(DICT_KEYS[l].includes(k), `${l} ${k}`);
}
console.log('ok test_bang');
