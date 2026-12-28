// node test_buildsag.mjs: R421, broen bøyer seg i rommet som én sammenhengende bro
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { SAG, supportsOf, spanOf, sagAmp, sagAt, boxU, loadCenter, sagState, sagStep, splitBox } from './build_sag_logic.js';
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≈ ${b}`), seg = (a, b, c, d) => ({ a: { u: a, v: b }, b: { u: c, v: d } });
// festene: bare ankere bygget sitter i
assert.deepEqual(supportsOf([{ u: 3, v: 0 }, { u: -3, v: 0 }, { u: 0, v: -4 }], [seg(-3, 0, 0, 0), seg(0, 0, 3, 0)]), [-3, 3]);
assert.deepEqual(supportsOf([{ u: 3, v: 0 }, { u: -3, v: 0 }, { u: 0, v: -4 }], [seg(-3, 0, 3, 0), seg(0, 0, 0, -4)]), [-3, 0, 3], 'en søyle fra bakken holder oppe midten');
// bøyelinja: null i festene, sammenhengende, størst nær lasten, symmetrisk, aldri utenfor spennet
const sup = [-3, 3];
for (const u0 of [-2.9, -1, 0, 1.7, 2.99]) { near(sagAt(sup, -3, u0, 0.5), 0); near(sagAt(sup, 3, u0, 0.5), 0); near(sagAt(sup, 3.5, u0, 0.5), 0); let p = 0; for (let u = -3; u <= 3; u += 0.01) { const d = sagAt(sup, u, u0, 0.5); assert.ok(d >= -1e-12 && d <= 0.52 && Math.abs(d - p) < 0.02, `jevn ved ${u0}/${u}: ${d}`); p = d; } }
near(sagAt(sup, 0, 0, 0.5), 0.5, 1e-9); near(sagAt(sup, 1, -1, 0.5), sagAt(sup, -1, 1, 0.5)); assert.ok(sagAt(sup, -2.8, -2.8, 0.5) < 0.12, 'nesten ingenting ved kanten');
for (let u = -3; u < 3; u += 0.05) assert.ok(Math.abs(sagAt(sup, u + 0.05, u + 0.05, 0.5) - sagAt(sup, u, u, 0.5)) < 0.05, 'figuren går jevnt');
assert.equal(sagAt([-3, 0, 3], 1.5, -1.5, 0.5), 0, 'nabospennet er stille');
// mengden: mer last og svakere bro gir mer, sterk bro lite, aldri uendelig
assert.ok(sagAmp(1, 2, 6) > sagAmp(1, 8, 6) && sagAmp(2, 8, 6) > sagAmp(1, 8, 6) && sagAmp(1, 4, 9) > sagAmp(1, 4, 4)); assert.equal(sagAmp(0, 3, 6), 0); assert.ok(sagAmp(9, 1, 40, 2) <= 0.35 * 1.25 * 2 + 1e-9);
// fjæra: når målet, svinger lite, og går helt til ro
const s = sagState(); let top = 0; for (let i = 0; i < 120; i++) { sagStep(s, 0.4, 0, 1 / 60); top = Math.max(top, s.amp); } near(s.amp, 0.4, 0.003); assert.ok(top > 0.405 && top < 0.46, `litt etterslep: ${top}`);
let live = true, n = 0; while (live && n < 200) { live = sagStep(s, 0, null, 1 / 60); n++; } assert.ok(!live && s.amp === 0 && n < 120, `i ro etter ${n} bilder`);
const a = sagState(), b = sagState(); for (let i = 0; i < 60; i++) sagStep(a, 0.4, 0, 1 / 60); for (let i = 0; i < 20; i++) sagStep(b, 0.4, 0, 1 / 20); near(a.amp, b.amp, 0.01);
// boksene: samme høyde der figuren står, også over en skjøt
near(boxU(-3, 0, -0.1), -0.1); near(boxU(0, 3, -0.1), -0.1); near(boxU(2, 3, -2), 2); assert.ok(boxU(1, 3, 0) > 0 && boxU(1, 3, 0) < 1);
assert.deepEqual(loadCenter([{ u: 0, load: 1 }, { u: 3, load: 2 }]), { load: 3, u: 2 }); assert.equal(loadCenter([]), null);
// en lang planke deles i skiver uten å endre formen; knotter følger med
const P = [], I = []; for (let f = 0; f < 6; f++) { for (const [x, y] of [[-2, 1], [2, 1], [-2, -1], [2, -1]]) P.push(x, y, f); const o = f * 4; I.push(o, o + 2, o + 1, o + 2, o + 3, o + 1); } P.push(9, 9, 9, 8, 8, 8, 7, 7, 7); I.push(24, 25, 26);
const r = splitBox({ position: { size: 3, array: P } }, I, 4), nv = r.attrs.position.length / 3; assert.ok(Math.max(...r.index) === nv - 1 && r.index.length > I.length); const tri = r.index.slice(-3).map((i) => r.attrs.position[i * 3]); assert.deepEqual(tri, [9, 8, 7]);
const area = (p, ix) => { let t = 0; for (let i = 0; i < ix.length; i += 3) { const [A, B, C] = [0, 1, 2].map((k) => ix[i + k] * 3); t += (p[B] - p[A]) * (p[C + 1] - p[A + 1]) - (p[C] - p[A]) * (p[B + 1] - p[A + 1]); } return t; }; near(area(r.attrs.position, r.index), area(P, I), 1e-6);
// koblingen
const bd = fs.readFileSync('build.js', 'utf8'); for (const x of [/sagSite\(site\)/, /sagDraw\(e, site, G\.st\.amp/, /sagBoxes\(\[b\]/]) assert.ok(x.test(bd), String(x));
assert.ok(spanOf(sup, 9) === null && fs.readFileSync('index.html', 'utf8').includes("'build_sag_logic'")); console.log('test_buildsag ok');
