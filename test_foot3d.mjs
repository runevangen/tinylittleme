// R436/R437: gangen til 3D-tiny over broen (fot på planken, takt, hofter), sekken som vokser, planker helt ut til knutene, og trollmannen ved «Bestått»
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as F from './build_foot3d_logic.js'; import { endParts, groundAt } from './build_gait_logic.js'; import { createRide, rideLift } from './build_r388_logic.js';
import { packScale } from './build_hero3d_logic.js'; import { wizWide } from './build_wizard_logic.js';
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
// takten følger distansen: en fot i bakken flyttes like langt bakover i kroppen som kroppen går fram, også når farten varierer
{ const s = F.createStride(); let x = 0, bad = 0, n = 0; s.step(1 / 60, 0, { v0: 2 });
  for (let i = 0; i < 600; i++) { const v = 2.5 + Math.sin(i / 40), dt = [1, 1, 2, 1, 3][i % 5] / 60, p0 = s.st.ph; x += v * dt; s.step(dt, x); let d = s.st.ph - p0; if (d < 0) d += Math.PI * 2; n++; if (!near(d * s.st.len / Math.PI, v * dt, 1e-9)) bad++; }
  assert.equal(bad, 0); assert.ok(n === 600);
  const p = s.st.ph; s.step(1 / 60, x + 9); assert.equal(s.st.ph, p, 'ny runde (flyttet langt): ingen skritt'); s.step(1 / 60, x + 9.1, { ground: false }); assert.equal(s.st.ph, p, 'i lufta står beina'); }
assert.ok(F.stepLenOf(3, 1 - F.FOOT3D.stepLoad) < F.stepLenOf(3)); assert.equal(F.loadOf(1), 0); assert.equal(F.loadOf(9), 1); assert.ok(F.loadOf(3.6) > F.loadOf(2.2));
// føttene: på planken der hver fot står, også i en bakke og over en knekk, aldri under den, og hofta rykker ikke når broen rister
{ const k = 1.07, top = (x) => (x < 1 ? 0 : (x - 1) * 0.2), P = F.createFootPlant(), a = { z: 0.2, y: 0, pitch: 0 }, b = { z: -0.2, y: 0, pitch: 0 }, arg = { dt: 1 / 60, on: true, dir: 1, k, hip: 0.4, paths: [a, b], top, reach: 0.44, ankle: 0.037 };
  for (let x = 0; x < 3; x += 0.03) { const r = P.step({ ...arg, x, rootY: top(x) }); for (let i = 0; i < 2; i++) { const L = r.legs[i], fx = x + L.z * k, sole = top(x) + (L.y - 0.037) * k; for (const e of [F.FOOT3D.heel, F.FOOT3D.toe]) assert.ok(sole + Math.tan(-L.pitch) * e * k >= top(fx + e * k) - 0.02, `sålen over planken ved ${x.toFixed(2)}`); assert.ok(sole < top(fx) + 0.05, 'og ikke svevende'); } }
  assert.equal(P.out.w, 1);
  const Q = F.createFootPlant(); let py = null, pv = null, worst = 0, raw = 0, ry = null, rv = null; const flat = { z: 0.02, y: 0, pitch: 0 };
  for (let i = 0; i < 240; i++) { const y = 0.06 * Math.sin(i * 0.9), r = Q.step({ ...arg, paths: [flat, flat], x: 0, rootY: y, top: () => y }), h = y + r.hip * k; if (py !== null) { const v = (h - py) * 60, w = (y - ry) * 60; if (pv !== null && i > 30) { worst = Math.max(worst, Math.abs(v - pv)); raw = Math.max(raw, Math.abs(w - rv)); } pv = v; rv = w; } py = h; ry = y; }
  assert.ok(worst < raw * 0.35, `hoftene fjærer (${worst.toFixed(2)} mot ${raw.toFixed(2)})`);
  for (let i = 0; i < 20; i++) P.step({ ...arg, on: false, x: 3, rootY: 0 }); assert.equal(P.out.w, 0); }
assert.deepEqual(F.underFoot({}, () => null, 0, 1, 1, 5), { y: 5, a: 0 });
// sekken: tydelig større for hver runde, forsiden blir mot ryggen og den vokser mest opp og bakover
{ const s = [1.2, 2.2, 3.6, 6].map(packScale); assert.ok(s[1] / s[0] > 1.4 && s[2] / s[1] > 1.35 && s[3] / s[2] > 1.3, s.join()); for (const q of s) { const p = F.packPose(q); assert.ok(near(0.034 * p.z + p.dz, 0.034), 'forsiden står'); assert.ok(p.x < p.y && p.y < p.z || q === 1); assert.ok(p.dy - 0.175 * p.y > -0.32, 'bunnen går ikke ned i beina'); } }
// knutene: ingen glipe mellom to planker (tiny ble tegnet på gulvet under broen der)
{ const parts = [{ id: 'a', kind: 'chain', segs: [[{ u: 0, v: 0 }, { u: 0.4, v: 0.4 }]] }, { id: 'b', kind: 'chain', segs: [[{ u: 0.8, v: 0.8 }, { u: 1.2, v: 1.2 }]] }, { id: 'c', kind: 'chain', broken: true, segs: [[{ u: 5, v: 0 }, { u: 6, v: 0 }]] }], e = endParts(parts);
  assert.equal(groundAt(0.7, 1, parts), null); assert.ok(groundAt(0.5, 1, e) && groundAt(0.7, 1, e)); assert.equal(e[2], parts[2]); assert.equal(parts[0].segs[0][0].u, 0, 'originalen røres ikke');
  const r = createRide(); for (let u = 0.1; u <= 1.1; u += 0.05) assert.ok(near(rideLift(r, u, u + 0.25 - 0.2, e), 0.2, 0.13), `på planken ved ${u.toFixed(2)}`); }
// trollmannen ved «Bestått»: bildet trekkes ut så både start og trollmann er med, dekket står i samme høyde
{ const v = { scale: 20, cu: 0, cv: 3, oy: 0 }, W = 390, o = { spotU: 10.4, farU: -8, deckV: 0 }, a = wizWide(v, W, o), x = (u) => W / 2 + (u - a.cu) * a.scale; assert.ok(x(10.4) < W - 16 && x(-8) >= 15.9); assert.ok(near((0 - a.cv) * a.scale, (0 - v.cv) * v.scale)); assert.deepEqual(wizWide(v, W, { ...o, k: 0 }), v);
  const m = wizWide(v, W, { spotU: -10.4, farU: 8 }); assert.ok(W / 2 + (-10.4 - m.cu) * m.scale > 16); const s = wizWide({ ...v, scale: 8 }, W, o); assert.equal(s.scale, 8, 'er det plass, zoomes det ikke'); }
const b = readFileSync('build.js', 'utf8'), m = readFileSync('main.js', 'utf8');
assert.match(b, /const wzHere = \(\) => !!\(WIZ\.on && sim && !replaying && sim\.state\.state === 'won' && \(simDone \? sackOffer\(\)/); assert.match(b, /const want = wz \|\| wzHere\(\) \? 1 : 0/); assert.match(b, /view = wzWide\(nv, dt\)/);
assert.match(b, /ep = endParts\(sim\.pose\(\)\.parts\)/); assert.match(m, /h3Feet\(fp, gp, gd/); assert.match(m, /h3PackPose\(h3Pack\(fig\.size\)\)/);
console.log('gangen over broen, sekken og trollmannen (R436/R437) grønn');
