// R220: synlig bøyning (build_bend_logic.js) og «Svakest her»: forsterkning, gjenfødt hvile, falling fases ut, svakeste stang, farge, hekter og delt kode.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bendOf, kEff, ampPt, captureRest, bendPose, weakest, showWeak, weakRGB, weakCss, BEND_DEF, BEND_MAX, WEAK_MIN } from './build_bend_logic.js';
import { liveState, liveStep, deflection, DEFL_MAX, antStanding } from './build_live_logic.js';
assert.equal(bendOf(2), 2); assert.equal(bendOf(1), 1); assert.equal(bendOf(0), 1); assert.equal(bendOf('x'), BEND_DEF); assert.equal(bendOf(99), BEND_MAX);
assert.equal(kEff(1, 0.1), 1); assert.equal(kEff(2, 0.1), 2); assert.equal(kEff(2, 5), 1); assert.ok(kEff(2, 1) > 1 && kEff(2, 1) < 2);
const r0 = { u: 0, v: 0 };
assert.deepEqual(ampPt(r0, { u: 0, v: -0.2 }, 2), { u: 0, v: -0.4 }); assert.deepEqual(ampPt(r0, { u: 0, v: -0.2 }, 1), { u: 0, v: -0.2 });
const mk = (dv) => ({ parts: [{ id: 'a', kind: 'chain', type: 'plank_l', pts: [{ u: 0, v: 0 }, { u: 4, v: dv }], segs: [[{ u: 0, v: 0 }, { u: 2, v: dv }, { u: 4, v: 0 }]], broken: false, stress: 0 }, { id: 'b', kind: 'rect', type: 'block', u: 2, v: 1, rot: 0, pts: [{ u: 1, v: 0.5 }, { u: 3, v: 1.5 }] }],
  figure: { u: 2, v: 0.6 + dv, r: 0.5 }, links: [{ id: 'l1', kind: 'hinge', a: { u: 2, v: dv }, b: { u: 2, v: 1 } }] });
const rest = captureRest(mk(0)), cur = mk(-0.2);
assert.equal(bendPose(cur, rest, 1), cur, '1× = samme objekt (som før)');
const bp = bendPose(cur, rest, 2);
assert.ok(Math.abs(bp.parts[0].segs[0][1].v - -0.4) < 1e-9, 'midten av dekket er dobbelt så langt nede');
assert.equal(bp.parts[0].segs[0][0].v, 0, 'festene står i ro');
assert.ok(Math.abs(bp.links[0].a.v - -0.4) < 1e-9, 'leddet følger dekket (samme punkt = samme flytting)');
assert.ok(bp.figure.v < cur.figure.v - 0.1, 'lasten følger dekket ned');
assert.equal(cur.parts[0].segs[0][1].v, -0.2, 'fysikkens pose røres ikke');
// brudd: stor forskyvning fases ut
assert.equal(bendPose(mk(-3), rest, 2).parts[0].segs[0][1].v, -3);
// svakeste
const loads = new Map([['a', { r: 0.2 }], ['b', { r: 0.9 }], ['c', { r: 0.9 }]]);
assert.deepEqual(weakest(loads), { id: 'b', r: 0.9 }); assert.equal(weakest(new Map()), null); assert.equal(weakest(null), null);
assert.ok(showWeak({ id: 'x', r: WEAK_MIN })); assert.ok(!showWeak({ id: 'x', r: 0.1 })); assert.ok(!showWeak(null));
const g = weakRGB(0), y = weakRGB(0.55), r = weakRGB(1); assert.ok(g[1] > g[0], 'grønn'); assert.ok(y[0] > 200 && y[1] > 200, 'gul'); assert.ok(r[0] > 200 && r[1] < 80, 'rød'); assert.match(weakCss(0.5), /^rgb\(/);
// verden: samme faktor på nedbøyningen, 1× uendret
const plank = { id: 'p1', type: 'plank_l', u: 0, v: 1, rot: 0 };
const run = (k) => { const st = liveState(); let q; for (let i = 0; i < 200; i++) q = liveStep(st, [plank], [{ part: 'p1', u: 0, v: 1.25 }], 3, 0.05, { k }); return q.maxDefl; };
assert.ok(Math.abs(run(1) - run(undefined)) < 1e-12, 'k=1 som før'); assert.ok(run(2) > run(1) * 1.9 && run(2) <= DEFL_MAX * 2 + 1e-9, '2× i verdenen');
assert.equal(antStanding([{ x: 0, y: 1.25 + 0.6, z: 0 }], [{ part: 'p1', min: [-1, 0, -1], max: [1, 1.25, 1] }], 0.15, undefined, undefined, DEFL_MAX * 2).length, 1, 'maur på dypere nedbøyning teller'); assert.equal(antStanding([{ x: 0, y: 1.85, z: 0 }], [{ part: 'p1', min: [-1, 0, -1], max: [1, 1.25, 1] }]).length, 0);
// hekter og delt kode
const bd = fs.readFileSync('build.js', 'utf8'), mn = fs.readFileSync('main.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8');
assert.ok(bd.includes("from './build_bend_logic.js'") && bd.includes('bendPose(') && bd.includes('weakest(') && bd.includes("T('build.weak')"), 'build.js (Brobygger og Byggeskolen) bruker modulen');
assert.ok(bd.includes("logEv('bygg', `svakest her") && bd.includes('bøyning forsterket'), 'logges');
assert.ok(mn.includes("'boyningsforsterkning'") && mn.includes("'tlm.boyning'") && mn.includes('getBend: () => buildBend'), 'valget i main.js');
assert.ok(idx.includes("'build_bend_logic'"), 'i files i index.html');
for (const f of ['i18n.js']) assert.ok(fs.readFileSync(f, 'utf8').split("'build.weak'").length === 3, 'norsk og engelsk tekst');
assert.ok(fs.readFileSync('settings_text.js', 'utf8').includes('boyningsforsterkning:'), 'tekst for valget');
console.log('buildbend ok');
