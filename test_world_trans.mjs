// R305: Bygg i verden: overgang inn og ut (kamerafart). Ren logikk i build_world_trans.js + hektene i build.js og main.js.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WTRANS, easeIO, transBegin, transAt, blendCam, gameLook, clampDur, transBusy, transLog, viewH } from './build_world_trans.js';

const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;
// ease: endene eksakt, monoton, symmetrisk, myk i endene
assert.equal(easeIO(0), 0); assert.equal(easeIO(1), 1); assert.equal(easeIO(0.5), 0.5);
assert.equal(easeIO(-1), 0); assert.equal(easeIO(2), 1); assert.equal(easeIO(NaN), 1);
{ let prev = -1; for (let i = 0; i <= 1000; i++) { const t = i / 1000, e = easeIO(t); assert.ok(e >= prev, `monoton ved ${t}`); assert.ok(near(e + easeIO(1 - t), 1, 1e-12), 'symmetrisk'); prev = e; } }
assert.ok(easeIO(0.05) < 0.05 && easeIO(0.95) > 0.95, 'myk start og slutt');

// varighet: standard 0,7 s, grenser
assert.equal(WTRANS.dur, 0.7); assert.equal(clampDur(undefined), 0.7); assert.equal(clampDur(-1), 0.7); assert.equal(clampDur(99), WTRANS.maxDur); assert.equal(clampDur(0.001), WTRANS.minDur);

// inn: start og slutt treffer eksakt, varighet 0,7 s, monoton
{ const tr = transBegin('in', 0, 0.7);
  assert.equal(tr.delay, 0);
  let a = transAt(tr, 0); assert.equal(a.cam, 0); assert.equal(a.done, false);
  a = transAt(tr, 0.35); assert.ok(near(a.cam, 0.5, 1e-9) && !a.done, 'midt i');
  a = transAt(tr, 0.7); assert.equal(a.cam, 1); assert.equal(a.done, true);
  a = transAt(tr, 0.6999); assert.equal(a.done, false);
  let prev = -1; for (let i = 0; i <= 140; i++) { const b = transAt(tr, i * 0.005); assert.ok(b.cam >= prev, 'inn monoton'); prev = b.cam; } }
// ut: knappene toner først (delay), kameraet står stille så lenge, flyr så tilbake til 0
{ const tr = transBegin('out', 0, 0.7);
  assert.equal(tr.delay, WTRANS.fade);
  assert.equal(transAt(tr, 0).cam, 1); assert.equal(transAt(tr, WTRANS.fade).cam, 1, 'står stille mens knappene toner ut');
  const end = transAt(tr, WTRANS.fade + 0.7 + 1e-9); assert.equal(end.cam, 0); assert.equal(end.done, true);
  let prev = 2; for (let i = 0; i <= 200; i++) { const b = transAt(tr, i * 0.005); assert.ok(b.cam <= prev, 'ut monoton'); prev = b.cam; } }
// kan ikke henge: ugyldig tid, tid baklengs, for lang tid eller ingen overgang hopper til slutten
{ const tr = transBegin('in', 1, 0.7);
  for (const t of [NaN, Infinity, 0, 1 + 50]) { const a = transAt(tr, t); assert.equal(a.done, true, `slutt ved ${t}`); assert.equal(a.cam, 1); }
  const o = transBegin('out', 1, 0.7); assert.equal(transAt(o, NaN).cam, 0); assert.equal(transAt(o, -5).done, true);
  assert.equal(transAt(null, 3).done, true); assert.equal(transBegin('in', NaN).t0, 0); }
assert.equal(transBusy(null), false); assert.equal(transBusy(transBegin('in', 0)), true);
assert.ok(/^R305 overgang inn: 0\.70 s/.test(transLog(transBegin('in', 0))) && /ut/.test(transLog(transBegin('out', 0), 'tilbake')));

// kameraet: k = 0 er spillkameraet, k = 1 er sidevisningen (eksakt), synsvinkelen glir jevnt
{ const g = { pos: [1, 2, 3], look: [1, 2, -2], fov: 60, fog: { near: 10, far: 40 } }, w = { pos: [4, 1, 80], look: [4, 1, 0], fov: 10, fog: { near: 95, far: 230 } };
  const a = blendCam(g, w, 0), b = blendCam(g, w, 1);
  assert.deepEqual(a.pos, g.pos); assert.deepEqual(a.look, g.look); assert.equal(a.fov, 60); assert.deepEqual(a.fog, g.fog);
  assert.deepEqual(b.pos, w.pos); assert.deepEqual(b.look, w.look); assert.equal(b.fov, 10); assert.deepEqual(b.fog, w.fog);
  const ha = viewH(g), hb = viewH(w);
  let pz = -1, ph = ha; for (let i = 0; i <= 100; i++) { const m = blendCam(g, w, i / 100), h = viewH(m); assert.ok(m.pos[2] >= pz, 'kameraet trekker seg jevnt bakover'); assert.ok(near(h, ha + (hb - ha) * (i / 100), 1e-6), 'utsnittet ved blikkpunktet glir jevnt'); assert.ok(Math.sign(hb - ha) * (h - ph) >= -1e-9, 'monotont utsnitt'); assert.ok(m.fov >= 1 && m.fov <= 120); pz = m.pos[2]; ph = h; }
  const m = blendCam(g, w, 0.5); assert.ok(m.fov > 1 && m.fov < 60, 'midt i: smalere enn spillkameraet');
  assert.deepEqual(blendCam(null, w, 0.3).pos, w.pos, 'uten spillkamera: rett til sluttbildet');
  assert.deepEqual(blendCam({ pos: [NaN, 0, 0], look: [0, 0, 0] }, w, 0.3).pos, w.pos);
  assert.equal(blendCam(g, null, 0.5), null); }
// spillkameraets blikkpunkt ligger rett fram, like langt unna som byggekameraets blikkpunkt
{ const L = gameLook([0, 0, 0], [0, 0, -2], [3, 4, 0]); assert.ok(near(L[0], 0) && near(L[1], 0) && near(L[2], -5));
  assert.equal(gameLook([0, 0, 0], [0, 0, 0], [1, 1, 1]), null); assert.deepEqual(gameLook([0, 0, 0], [1, 0, 0], null), [5, 0, 0]); }

// hektene
const b = fs.readFileSync('build.js', 'utf8'), main = fs.readFileSync('main.js', 'utf8'), html = fs.readFileSync('index.html', 'utf8');
assert.ok(html.includes("'build_world_trans'"), 'modulen står i files i index.html');
assert.ok(/#bld\.wtrans\{opacity:0\}/.test(b), 'knappene skjules mens kameraet flyr');
assert.ok(/if \(wtr\) \{ e\.stopImmediatePropagation\(\);/.test(b) && b.indexOf("if (wtr) { e.stopImmediatePropagation();") < b.indexOf("cv.addEventListener('pointerdown'"), 'trykk ignoreres under overgangen (lytteren ligger først)');
assert.ok(/if \(active && wtr\) \{ e\.preventDefault\(\); e\.stopImmediatePropagation\(\); return; \}/.test(b), 'taster ignoreres under overgangen');
assert.ok(/if \(transOn\(\)\) wtrStart\('in'\)/.test(b), 'BYGG starter overgangen inn');
assert.ok(/wtrStart\('out', why\); return;/.test(b) && /close\(r \|\| 'tilbake', true\)/.test(b), 'TILBAKE flyr ut før skjermen lukkes');
assert.ok(/if \(lab && \(lab\.moved \|\| labFar\(active, player\)\)\) logEv\('bygg', 'R305 overgang ut: ingen flytur/.test(b), 'ingen flytur tilbake til et annet sted (◀ ▶ eller hurtiglenke)');
assert.ok(/setTimeout\(\(\) => \{ if \(wtr === t\) wtrEnd\('tidsfrist'\); \}/.test(b), 'tidsfrist: kan ikke henge');
assert.ok(/get trans\(\) \{ return wtrNow\(\); \}/.test(b), 'bld.world.trans');
assert.ok(/if \(tr && !worldSaved\.noGame\)/.test(main) && /updateCarryButton\(\); worldPlayed = true;/.test(main), 'ingen flytur fra et spillkamera som aldri ble brukt (byggeskjerm åpnet ved start)');
assert.ok(/if \(!worldSaved\) \{ renderer\.render\(scene, camera\); return; \}/.test(main), 'overgangen ut lukker midt i rammen uten feil');
assert.ok(/v = bwBlend\(w\.game, v, tr\.cam\) \|\| v;/.test(main), 'main blander kameraet');
assert.ok(/fl\('buildworldtrans', 'bygging'/.test(main) && /rg\('buildworldtransdur', 'admin'/.test(main), 'valg i SETTINGS');
console.log('overgang inn og ut (R305) grønn');
