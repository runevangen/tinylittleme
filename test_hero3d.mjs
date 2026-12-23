// R304: ekte 3D-tiny går over broen i PRØV i «Bygg i verden»: ren logikk (fysikkfigur → 3D-posisjon/retning) og koblingen i build.js/main.js
import assert from 'node:assert/strict';
import fs from 'node:fs';
const H = await import('./build_hero3d_logic.js');
const Wl = await import('./build_world_logic.js');
const Wk = await import('./build_walk_logic.js');
const THREE = await import('./lib/three.module.min.js');
const sites = JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')).build.sites;
const s2 = sites[1];

// bare i bygg i verden, med valget på, og ikke for bil/kolonne
assert.equal(H.heroOn({}), false); assert.equal(H.heroOn({ world: true }), true); assert.equal(H.heroOn({ world: true, on: false }), false);
assert.equal(H.heroOn({ world: true, load: 'car' }), false); assert.equal(H.heroOn({ world: true, load: 'convoy' }), false); assert.equal(H.heroOn({ world: true, load: 'robot' }), true);

// posisjon: føttene på (site.x + u, site.y + v − r, site.z)
assert.deepEqual(H.heroPos(s2, { u: 1.5, v: 2.4, r: 0.4 }), [s2.x + 1.5, s2.y + 2.0, s2.z || 0]);
assert.equal(H.heroPos(null, { u: 0, v: 0 }), null);

// føttene står på stavens overflate: med fot-høyden fra build_walk_logic.js (surfTop/feetV, R298) går han aldri gjennom en stav
{ const rod = { kind: 'chain', segs: [[{ u: -3, v: 1 }, { u: 3, v: 1.6 }]] }, r = 0.4, w = Wk.createWalker();
  for (let i = 0; i <= 60; i++) { const u = -2.5 + i * 0.08, top = Wk.surfTop(u, 10, [rod], 0.25), f = { u, v: top + r, r, supported: true }, v = Wk.feetV(w, f, i / 60, 1 / 60, top + r);
    const p = H.heroPos(s2, { u, v, r }), deck = s2.y + 1 + (u + 3) * 0.1 + 0.25;
    assert.ok(p[1] >= deck - 1e-6, `føttene over staven ved u=${u.toFixed(2)}: ${p[1].toFixed(3)} ≥ ${deck.toFixed(3)}`); }
  // et hopp i fysikken over staven holdes aldri nede under den
  const w2 = Wk.createWalker(), top = 1.25; Wk.feetV(w2, { u: 0, v: top + r, supported: true }, 0, 1 / 60, top + r);
  for (let i = 1; i <= 20; i++) { const fv = top + r + 0.5 * Math.sin(i / 20 * Math.PI), v = Wk.feetV(w2, { u: 0.05 * i, v: fv, supported: false }, i / 60, 1 / 60, top + r); assert.ok(v - r >= top - 1e-9, 'hopp: ikke gjennom staven'); } }

// figuren havner der byggeskjermen tegnet ham: projisert med worldCam (R303) treffer føttene samme skjermpunkt som 2D-føttene (innen 1 px)
{ const view = { scale: 30, cu: 0, cv: 3, oy: 0 }, W = 390, Hh = 664, fov = Wl.WORLD.fov, c = Wl.worldCam(s2, view, W, Hh, fov);
  const cam = new THREE.PerspectiveCamera(fov, W / Hh, 0.05, 4000); cam.position.set(...c.pos); cam.lookAt(...c.look); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  for (const [u, v] of [[-8, 0.4], [0, 2.1], [7.6, 5.4]]) {
    const p = new THREE.Vector3(...H.heroPos(s2, { u, v, r: 0.4 })).project(cam), sx = (p.x + 1) / 2 * W, sy = (1 - p.y) / 2 * Hh;
    const tx = W / 2 + (u - view.cu) * view.scale, ty = Hh / 2 - (v - 0.4 - view.cv) * view.scale;
    assert.ok(Math.hypot(sx - tx, sy - ty) < 1, `føttene på samme sted (${u}, ${v})`);
  } }

// retning mot målet (sted 2: målet til høyre), beholdes i mål, ellers etter farten
assert.equal(H.heroDir(s2, { u: -8 }), 1); assert.equal(H.heroDir({ goal: { u: -5 } }, { u: 2 }), -1);
assert.equal(H.heroDir({ goal: { u: 8 } }, { u: 8, vx: 0 }, -1), -1, 'i mål uten kjent start: beholder retningen');
// R374 (fra Rune): litt forbi målet snur han seg ikke tilbake, og blikket går mot trollmannen
{ const r = { start: { u: -8 }, goal: { u: 8 } }, l = { start: { u: 8 }, goal: { u: -8 } };
  for (const o of [0, 0.03, 0.2, 1.5]) { assert.equal(H.heroDir(r, { u: 8 + o, vx: -0.2 }, 1), 1, `høyrevei, ${o} forbi`); assert.equal(H.heroDir(l, { u: -8 - o, vx: 0.2 }, -1), -1, `venstrevei, ${o} forbi`); }
  assert.equal(H.heroDir(r, { u: 7 }, 1), 1); assert.equal(H.heroDir(l, { u: 0 }, -1), -1);
  assert.ok(Math.abs(H.lookYaw([0, 0, 0], [2, 0, 0]) - Math.PI / 2) < 1e-9 && Math.abs(H.lookYaw([0, 0, 0], [0, 0, 1.2])) < 1e-9 && Math.abs(H.lookYaw([0, 0, 0], [-2, 0, 0]) + Math.PI / 2) < 1e-9, 'mot trollmannen, også til siden');
  assert.equal(H.lookYaw([0, 0, 0], null), null); assert.equal(H.lookYaw([1, 0, 1], [1, 3, 1]), null);
  const bj = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8'), mj = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8'); assert.ok(/wizLook: \(\) => wzLook\(\)/.test(bj) && /h3Look\(h3Pos\(site, fig\), bld\.world\.wizLook\?\.\(\)\)/.test(mj), 'koblet'); } assert.equal(H.heroDir({}, { u: 0, vx: -2 }), -1); assert.equal(H.heroDir({}, { u: 0, vx: 0 }), 1);
{ const y = H.heroYaw(1); assert.ok(Math.sin(y) > 0.9 && Math.cos(y) > 0, 'ser mot +x, litt mot kameraet (+z)'); const y2 = H.heroYaw(-1); assert.ok(Math.sin(y2) < -0.9 && Math.cos(y2) > 0, 'ser mot −x, litt mot kameraet'); }
{ let y = H.heroYaw(1); for (let i = 0; i < 120; i++) y = H.turnTo(y, H.heroYaw(-1), 1 / 60); assert.ok(Math.abs(y - H.heroYaw(-1)) < 1e-3, 'snur seg helt rundt'); assert.equal(H.turnTo(1, 2, 0), 1); }

// skrittfasen følger 2D-beina: sin(fase) = sin(legT(u)·8), og ett skritt = WALKV.stride
for (const u of [0, 0.2, 0.45, 1.3, 7.77, -2.1]) assert.ok(Math.abs(Math.sin(H.heroPhase(u)) - Math.sin(Wk.legT(u) * 8)) < 1e-9, `fase ved u=${u}`);
assert.ok(Math.abs(H.heroPhase(Wk.WALKV.stride) - Math.PI) < 1e-9, 'ett skritt = en halv periode (ett bein)');

// sekken og kroppsspråket
assert.equal(H.packScale(1), 1); assert.ok(H.packScale(2.2) > 1.3); assert.equal(H.packScale(6), H.HERO3D.packMax); assert.equal(H.packScale(NaN), 1);
assert.equal(H.heroMood({ state: 'won' }), 'happy'); assert.equal(H.heroMood({ state: 'lost' }), 'worry'); assert.equal(H.heroMood({ face: 'shock' }), 'worry'); assert.equal(H.heroMood({ face: 'cheer' }), 'happy'); assert.equal(H.heroMood({ face: 'tense' }), '');

// spiller-lik figur til poseHero: gange på broen, hopp/fall i lufta, ser dit kroppen er vendt
{ const p = H.heroProxy(s2, { u: 1, v: 2, r: 0.4, supported: true, vx: 2, vy: 3 }, { dir: 1 }); assert.equal(p.state, 'ground'); assert.equal(p.onGround, true); assert.equal(p.vy, 0); assert.equal(p.vx, 2); assert.deepEqual([p.x, p.y, p.z], H.heroPos(s2, { u: 1, v: 2, r: 0.4 })); assert.ok(p.fx > 0.9);
  const a = H.heroProxy(s2, { u: 1, v: 2, r: 0.4, supported: false, vx: 2, vy: -9 }, { dir: -1 }); assert.equal(a.state, 'air'); assert.equal(a.onGround, false); assert.equal(a.vy, -9); assert.ok(a.fx < -0.9); assert.equal(a.carry, null); }
assert.ok(/^R304 3D-tiny lab2: i mål \(1\.00, 2\.50, 0\.00\)$/.test(H.heroLog('lab2', 'i mål', [1, 2.5, 0])));

// koblingen: build.js tegner ikke 2D-tiny når 3D-tiny er på, og main.js tar figuren tilbake etterpå
const b = fs.readFileSync('build.js', 'utf8'), m = fs.readFileSync('main.js', 'utf8');
assert.ok(/else if \(fi === 0 && heroOn\(\{ world: inWorld\(\), on: getHero3d\(\), load: f\.load \}\)\) \{[^\n]*heroFig = \{/.test(b), 'build.js: figuren gis til 3D i stedet for å tegnes');
assert.ok(/fig: \(\) => \(inWorld\(\) && sim && heroFig && heroFig\.sim === sim \? heroFig : null\)/.test(b), 'bld.world.fig()');
assert.ok(/hero3dFrame\(site, bld\.world\.fig\?\.\(\) \|\| null, dt\);/.test(m) && /function hero3dFrame\(/.test(m), 'main.js: worldFrame plasserer 3D-tiny');
assert.ok(/R304: figuren tilbake der og slik den sto/.test(m), 'worldLeave setter figuren tilbake');
assert.ok(/heroParts\.has\(o\)/.test(m), 'figurens egne deler skjules aldri av worldHide');
assert.ok(!/hero3dFrame[^\n]*player\.(x|y|z|vx|vy) =/.test(m), 'spillets player røres ikke');
assert.ok(/fl\('buildhero3d', 'bygging'/.test(m) && /'buildhero3d'/.test(fs.readFileSync('settings_util.js', 'utf8')), 'valget under Bygging');
assert.ok((await import('./settings_text.js')).SETTING_TEXT.buildhero3d?.length >= 2, 'tekst nb+en');
assert.ok(/'build_hero3d_logic'/.test(fs.readFileSync('index.html', 'utf8')), 'index.html laster modulen');
console.log('test_hero3d: ok');
