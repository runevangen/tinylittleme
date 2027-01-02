// R324: flyt (fjern rykk og napp). Ren logikk i flyt_logic.js, og at hektene i main.js, logo_view.js, build_cine_logic.js og index.html finnes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FLYT, median, isHitch, frameStats, checkBudget, smoothK, lerpDt, slowTempo, SLOW_OUT } from './flyt_logic.js';
import { LOGO } from './logo_logic.js';
import { createCineCam, CINE2 } from './build_cine_logic.js';

// 1. bildestatistikk
assert.equal(median([]), 0); assert.equal(median([3, 1, 2]), 2); assert.equal(median([4, 1, 3, 2]), 2.5);
assert.ok(isHitch(80, 16) && !isHitch(40, 16), 'over 50 ms er hakk når bildene ellers er raske');
assert.ok(!isHitch(300, 250) && isHitch(600, 250), 'uten GPU (alle bilder trege): hakk = over 2 × median');
{ const s = frameStats([16, 17, 16, 120, 16, 17, -3, NaN, 16, 300]); assert.equal(s.n, 8); assert.equal(s.worst, 300); assert.equal(s.hitches, 2); assert.equal(s.over50, 2); assert.ok(s.fps > 10 && s.fps < 60); }
assert.deepEqual(frameStats([]), { n: 0, median: 0, worst: 0, hitches: 0, over50: 0, fps: 0 });

// 2. tak for live_flyt
assert.deepEqual(checkBudget([{ level: 'a', scen: 'gange 3D', programs0: 60, programs1: 60, hitches: 0 }]), []);
assert.equal(checkBudget([{ level: 'a', scen: 'gange 3D', programs0: 60, programs1: 61, hitches: 0 }]).length, 1, 'ny shader etter forvarming = brudd');
assert.equal(checkBudget([{ level: 'a', scen: 'oppstart', programs0: 0, programs1: 70, hitches: 0 }]).length, 0, 'oppstarten lager shaderne');
assert.equal(checkBudget([{ level: 'a', scen: 'prøv film+sakte', programs0: 1, programs1: 1, hitches: FLYT.budget.hitches['prøv film+sakte'] + 1 }]).length, 1, 'for mange hakk = brudd');
for (const k of ['oppstart', 'gange 3D', 'byggeskjerm', 'åpne bygg (i verden)', 'prøv film+sakte']) assert.ok(Number.isInteger(FLYT.budget.hitches[k]), `tak for ${k}`);
assert.equal(FLYT.budget.newShaders, 0);

// 3. dt-uavhengig utjevning: to bilder på 1/60 s = ett bilde på 1/30 s, og et langt bilde går aldri forbi målet
{ let a = 0; a = lerpDt(a, 10, 0.08, 1 / 60); a = lerpDt(a, 10, 0.08, 1 / 60); const b = lerpDt(0, 10, 0.08, 1 / 30); assert.ok(Math.abs(a - b) < 1e-9, `${a} = ${b}`); }
assert.ok(Math.abs(smoothK(0.08, 1 / 60) - 0.08) < 1e-12, 'ved 60 fps: samme som før');
assert.ok(lerpDt(0, 10, 0.5, 5) <= 10 && lerpDt(0, 10, 0.5, 5) > 9.9, 'langt bilde: nær målet, aldri forbi');
assert.equal(smoothK(0.3, 0), 0); assert.equal(smoothK(1, 1 / 60), 1); assert.equal(smoothK(-1, 1 / 60), 0);
assert.ok(FLYT.firstMaxMs <= LOGO.splashMaxMs - 1000 && FLYT.maxOptions.includes(FLYT.firstMaxMs), 'ventetiden er under lasteskjermens frist');

// 4. sakte film glir ut
assert.equal(slowTempo(0, 0.35), 1); assert.equal(slowTempo(1.6, 0.35), 0.35); assert.equal(slowTempo(SLOW_OUT, 0.35), 0.35);
{ let prev = 0.35; for (let l = SLOW_OUT; l >= 0; l -= 0.01) { const t = slowTempo(l, 0.35); assert.ok(t >= prev - 1e-12 && t <= 1, 'tempoet stiger jevnt mot 1'); prev = t; } }
{ const cam = createCineCam({ base: { scale: 40, cu: 0, cv: 0, oy: 0 }, seed: 5, mid: 0 }); cam.step(1 / 60, { fig: { u: -1, v: 1 } }); cam.step(1 / 60, { fig: { u: 0.01, v: 1 } });
  assert.equal(cam.tempo, CINE2.slowK, 'midt på: sakte film med en gang (R318)');
  const seen = []; for (let i = 0; i < 200; i++) { cam.step(1 / 60, { fig: { u: 0.5 + i * 0.01, v: 1 } }); seen.push(cam.tempo); }
  assert.equal(seen.at(-1), 1, 'ferdig: full fart'); assert.ok(seen.some((t) => t > CINE2.slowK + 0.05 && t < 0.95), 'mellomtrinn: glir ut'); }

// hektene
const m = fs.readFileSync('main.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8'), lv = fs.readFileSync('logo_view.js', 'utf8');
assert.ok(idx.includes("'flyt_logic'"), 'flyt_logic i files i index.html');
for (const id of ['flytfirst', 'flytmax', 'flytcam']) assert.ok(new RegExp(`(sl|fl)\\('${id}', 'admin'`).test(m), `SETTINGS: ${id} (admin)`);
assert.ok(/function flytRelease/.test(m) && /logoUi\.ready\(/.test(m) && /function ready\(/.test(lv), 'lasteskjermen lukkes når forvarmingen er ferdig');
assert.ok(/logEv\('ytelse', `flyt: første bilde etter/.test(m), 'logEv: første bilde etter forvarmingen');
assert.ok(/warmNext = fn/.test(m) && /if \(warmNext\) \{ const f = warmNext; warmNext = null; f\(\); \}/.test(m), 'forvarmingssteg i frame() før bildet');
assert.ok(/renderer\.setScissor\(0, 0, 1, 1\)/.test(m), 'prøvetegning i én piksel');
assert.ok(/const was = new Map\(\); const hidden = \[\];\s*scene\.traverse\(\(o\) => \{ if \(!o\.visible && !o\.isLight\) hidden\.push\(o\); \}\);/.test(m) && !/hiddenAll/.test(m), 'forvarmingen viser det som er skjult nå (figuren skjules av Bygg i verden mens den pågår)');
assert.ok(/const fl0 = floorTop\(\), ev = vcStep\(/.test(m), 'gulvhøyden regnes ikke hvert bilde (kameraet)');
assert.ok(!/return new THREE\.Vector3\(Math\.sin\(yawV\)/.test(m), 'kameraets retningsvektor gjenbrukes');
assert.ok(/function renderDry\(now, dt\) \{ const rr = renderer\.render; renderer\.render = \(\) => \{\}; try \{ render\(now, dt\); \} finally \{ renderer\.render = rr; \} \}/.test(m) && /renderDry\(now, dt\); last = performance\.now\(\); requestAnimationFrame\(frame\); return;/.test(m), 'mens forvarmingen pågår: render() uten selve tegningen');
assert.ok(fs.existsSync('tools/live_flyt.cjs'), 'testskriptet finnes');
console.log('test_flyt: ok');
