// node test_fallhoyde.mjs: R214 fallhøyde (fallheight_logic.js, fallheight.js): valg, høyde, kant, budsjett, hekter i main.js, index.html, ⚙, lyd og tekster
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FH_VALUES, FH_DEFAULT, FH_K, FH_BUDGET, FH_MIN_H, normLevel, effectiveLevel, logLine, heightOver, depthFactor, windLevel, surfaceBelow, edgeProximity, edgeOpacity, FH_EDGE_MAX } from './fallheight_logic.js';
import { makeFallHeight } from './fallheight.js';

assert.equal(FH_DEFAULT, 'light'); assert.deepEqual(FH_VALUES, ['off', 'light', 'full']);
assert.equal(normLevel('full'), 'full'); assert.equal(normLevel('rart'), 'light');
assert.equal(effectiveLevel('full', { gfxLow: true }), 'off'); assert.equal(effectiveLevel('full', { lowOn: true }), 'light'); assert.equal(effectiveLevel('off', { lowOn: true }), 'off');
assert.equal(logLine('light'), 'fallhoyde: light');
assert.deepEqual(FH_BUDGET, { calls: 0, tris: 0, textures: 0, meshes: 0, lights: 0 });
assert.ok(FH_K.light.depth < FH_K.full.depth && FH_K.light.edge < FH_K.full.edge && FH_K.off.wind === 0, 'lett er roligere enn full');

// høyde: ingenting under 2 enheter, jevnt opp til 1
assert.equal(depthFactor(0), 0); assert.equal(depthFactor(FH_MIN_H), 0); assert.ok(depthFactor(8) > 0 && depthFactor(8) < 1); assert.equal(depthFactor(14), 1); assert.equal(depthFactor(40), 1);
let prev = -1; for (let h = 0; h <= 20; h += 0.5) { const d = depthFactor(h); assert.ok(d >= prev, 'monoton'); prev = d; }
assert.equal(windLevel(1, 'full'), 0); assert.ok(windLevel(10, 'full') > windLevel(10, 'light') && windLevel(10, 'light') > 0 && windLevel(20, 'off') === 0);
assert.ok(windLevel(12, 'full') > windLevel(6, 'full'), 'vinden øker med høyden');
assert.equal(heightOver(5, 3), 2); assert.equal(heightOver(-1, 0), 0);

// kant: hylle 8 over gulvet, 10x10; midt på = 0, ytterst = 1, under 2 enheter oppe = 0
const boxes = [{ type: 'floor', min: [-50, -1, -50], max: [50, 0, 50] }, { type: 'box', min: [0, 0, 0], max: [10, 8, 10] }, { type: 'wall', min: [-50, 0, -51], max: [50, 60, -50] }, { type: 'box', min: [20, 0, 0], max: [24, 1.5, 4] }];
assert.equal(surfaceBelow(boxes, 5, 5, 8.2, 0), 8); assert.equal(surfaceBelow(boxes, 15, 5, 8.2, 0), 0); assert.equal(surfaceBelow(boxes, 5, 5, 3, 0), 0, 'ikke flater over deg');
assert.equal(edgeProximity(boxes, 5, 8, 5, 0), 0, 'midt på hylla'); assert.equal(edgeProximity(boxes, 9.9, 8, 5, 0), 1, 'ytterst på kanten'); assert.equal(edgeProximity(boxes, 9.9, 8, 9.9, 0), 1, 'hjørne');
assert.equal(edgeProximity(boxes, 23.9, 1.5, 2, 0), 0, 'lav kant (under 2 enheter) gir ingen kant');
assert.ok(edgeProximity(boxes, 9.3, 8, 5, 0) < 1 && edgeProximity(boxes, 9.3, 8, 5, 0) >= 0, 'jevn');
assert.equal(edgeOpacity(1, 1, 'full'), 0, 'ikke under 2 enheter'); assert.equal(edgeOpacity(1, 8, 'off'), 0);
assert.ok(edgeOpacity(1, 8, 'full') === FH_EDGE_MAX && edgeOpacity(1, 8, 'light') < edgeOpacity(1, 8, 'full') && edgeOpacity(0, 8, 'full') === 0);
assert.ok(FH_EDGE_MAX <= 0.5, 'rolig: aldri svart skjerm');

// alle brett: deterministisk og endelig
for (const f of fs.readdirSync('levels').filter((x) => x.endsWith('.level.json'))) {
  const L = JSON.parse(fs.readFileSync(`levels/${f}`, 'utf8')), bx = L.boxes || [];
  for (const b of bx.slice(0, 60)) { const e = edgeProximity(bx, (b.min[0] + b.max[0]) / 2, b.max[1], (b.min[2] + b.max[2]) / 2, 0); assert.ok(e >= 0 && e <= 1, `${f}: kantverdi`); }
}

// tegningen
assert.equal(makeFallHeight({ THREE: {}, gfxLow: true }), null);
const mk = () => ({ userData: {}, needsUpdate: false, clone() { return { userData: { ...this.userData }, clone: this.clone }; } });
const fh = makeFallHeight({ THREE: {}, floorY: 0, boxes, level: 'full', doc: null });
assert.equal(fh.level, 'full');
const m = mk(); fh.apply(m); assert.ok(m.userData.fallHeight && m.needsUpdate && m.customProgramCacheKey() === 'fh1');
const m2 = mk(); m2.customProgramCacheKey = () => 'wd1|rl1'; fh.apply(m2); assert.equal(m2.customProgramCacheKey(), 'wd1|rl1|fh1', 'nøkkel settes sammen med romlys');
let calledPrev = 0; const m3 = mk(); m3.onBeforeCompile = () => { calledPrev++; }; fh.apply(m3);
const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>\n' };
m3.onBeforeCompile(sh, {}); assert.equal(calledPrev, 1, 'tidligere utvidelse kjøres også');
assert.ok(sh.vertexShader.includes('vFhP') && sh.fragmentShader.includes('diffuseColor.rgb') && sh.fragmentShader.includes('#include <map_fragment>'));
const bal = (s, a, b) => s.split(a).length === s.split(b).length; assert.ok(bal(sh.fragmentShader, '{', '}') && bal(sh.fragmentShader, '(', ')'), 'balanserte klammer i GLSL');
assert.ok(Object.values(sh.uniforms).every((u) => typeof u.value === 'number'), 'bare tall som uniformer');
assert.ok(m.clone().userData.fallHeight, 'kopi får også utseendet');
// update: på gulvet ingenting; høyt oppe på kanten: dybde, vind og kant; av = alt 0; ikke i spillmodus = 0
let r = fh.update({ x: 5, y: 0, z: 5, standing: true, play: true }, 1); assert.deepEqual([r.depth, r.wind, r.opacity], [0, 0, 0]); assert.equal(sh.uniforms.uFhK.value, 0);
for (let i = 0; i < 90; i++) r = fh.update({ x: 9.9, y: 8, z: 5, standing: true, play: true }, 1 / 30);
assert.ok(r.depth > 0.3 && r.wind > 0.2 && r.edge > 0.9 && r.opacity > 0.3, 'høy kant: alle tre'); assert.ok(sh.uniforms.uFhK.value > 0.3 && sh.uniforms.uFhY.value > 8);
for (let i = 0; i < 90; i++) r = fh.update({ x: 5, y: 8, z: 5, standing: true, play: true }, 1 / 30); assert.ok(r.edge < 0.05 && r.depth > 0.3, 'midt på hylla: dybde men ingen kant');
for (let i = 0; i < 90; i++) r = fh.update({ x: 9.9, y: 8, z: 5, standing: false, play: true }, 1 / 30); assert.ok(r.edge < 0.05, 'i lufta: ingen kant');
r = fh.update({ x: 9.9, y: 8, z: 5, standing: true, play: false }, 1 / 30); assert.deepEqual([r.depth, r.wind, r.opacity], [0, 0, 0], 'ikke i spillmodus');
fh.setLevel('off'); assert.equal(fh.level, 'off'); assert.equal(sh.uniforms.uFhK.value, 0); r = fh.update({ x: 9.9, y: 8, z: 5, standing: true, play: true }, 1); assert.equal(r.wind, 0);
fh.setLevel('full', { lowOn: true }); assert.equal(fh.level, 'light');

// hekter
const idx = fs.readFileSync('index.html', 'utf8'), main = fs.readFileSync('main.js', 'utf8'), su = fs.readFileSync('settings_util.js', 'utf8'), st = fs.readFileSync('settings_text.js', 'utf8'), look = fs.readFileSync('look.js', 'utf8'), au = fs.readFileSync('audio.js', 'utf8');
assert.ok(idx.includes("'fallheight_logic', 'fallheight'"), 'moduler i index.html');
assert.ok(/sl\('fallhoyde', 'spill'.*?'light', FH_STEPS/.test(main) && main.includes("'tlm.fallhoyde', 'light'") && main.includes("logEv('grafikk', fhLog("), 'valg og logging i main.js');
assert.ok(/fhd\.apply\(mat\)[\s\S]*fhd\.apply\(ceilMat\)/.test(main), 'vegg, gulv og tak'); assert.ok(main.includes('audio?.hwind?.('), 'vindlyd hektet');
assert.ok(/grafikk: \[[^\]]*'fallhoyde'/.test(su), 'i Grafikk-gruppa'); assert.ok(/fallhoyde: \['[^']+', '[^']+'\]/.test(st), 'norsk og engelsk tekst');
assert.ok(look.includes('userData.fallHeight'), 'look.js tar med nøkkelen'); assert.ok(au.includes("hwind = (level)") && /reach, fall, hwind/.test(au), 'audio.hwind');
for (const f of ['fallheight.js', 'fallheight_logic.js']) { const s = fs.readFileSync(f, 'utf8'); assert.ok(!/new THREE\.(Mesh|Plane|Box|\w*Light)\b/.test(s), `${f}: ingen ny geometri eller lyskilde`); assert.ok(!/CanvasTexture|new THREE\.Texture/.test(s), `${f}: ingen ny tekstur`); assert.ok(!/camera\./.test(s), `${f}: rører ikke kameraet`); }
console.log('test_fallhoyde: ok');
