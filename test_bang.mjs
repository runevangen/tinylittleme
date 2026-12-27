// R405/R406: «!» ved staven like før den ryker (2D og 3D), og TYNGRE SEKK som spillerens eget valg etter «Bestått».
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { BANG, setBang, bangOf, drawBang, createBang3d } from './build_bang_view.js';
import { sackAsks, sackNext, SACK } from './build_sack_logic.js';
import { DICT_KEYS } from './i18n.js';
const sp = (id, k, u = 0) => ({ id, k, u, v: 1, h: 0.4 });
{ // plassering, terskel, høyst tre
  assert.deepEqual(bangOf([]), []); assert.deepEqual(bangOf(null), []); assert.deepEqual(bangOf([sp('a', BANG.from - 0.01)]), [], 'svak belastning gir ikke merke');
  const b = bangOf([sp('a', 0.2, 2), sp('b', 1), sp('c', 0.5), sp('d', 0.9)]); assert.equal(b.length, 3, 'høyst tre merker'); assert.equal(b[0].u, 2); assert.ok(b[0].v > 1.2, 'over staven'); assert.ok(b[1].s > b[0].s, 'større jo nærmere brudd');
  setBang(false); assert.deepEqual(bangOf([sp('a', 1)]), [], 'innstillingen slår det av'); setBang(true);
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
