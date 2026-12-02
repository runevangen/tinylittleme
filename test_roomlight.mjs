// node test_roomlight.mjs: R208 romlys (room_light_logic.js, room_light.js): retning fra vinduer, valg av/lett/full, ingen ny geometri/tekstur/lys/tegnekall, hekter i main.js, index.html, ⚙ og tekster
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { RL_VALUES, RL_DEFAULT, RL_K, RL_BUDGET, normLevel, effectiveLevel, lightDir, lightParams, sideOf, logLine, hashStr } from './room_light_logic.js';
import { makeRoomLight } from './room_light.js';

assert.equal(RL_DEFAULT, 'light'); assert.deepEqual(RL_VALUES, ['off', 'light', 'full']);
assert.equal(normLevel('full'), 'full'); assert.equal(normLevel('rart'), 'light');
assert.equal(effectiveLevel('full', { gfxLow: true }), 'off'); assert.equal(effectiveLevel('full', { lowOn: true }), 'light'); assert.equal(effectiveLevel('off', { lowOn: true }), 'off'); assert.equal(effectiveLevel('full'), 'full');
assert.ok(RL_K.off === 0 && RL_K.light > 0 && RL_K.light < RL_K.full && RL_K.full <= 1);
assert.deepEqual(RL_BUDGET, { calls: 0, tris: 0, textures: 0, meshes: 0, lights: 0 }); assert.equal(logLine('light'), 'romlys: light');

// retning: fra vindusveggen; uten vinduer faller den på sola; alltid enhetsvektor
assert.deepEqual([lightDir([{ wall: 'N', size: [30, 18] }]).x, lightDir([{ wall: 'N', size: [30, 18] }]).z], [0, -1]);
const dE = lightDir([{ wall: 'E', size: [10, 5] }]); assert.ok(dE.x === 1 && dE.z === 0);
const dS = lightDir([], [30, 60, 0]); assert.ok(dS.fallback && Math.abs(dS.x - 1) < 1e-9);
assert.ok(lightDir([{ wall: 'N', size: [10, 5] }, { wall: 'S', size: [10, 5] }], [0, 1, -5]).fallback, 'motstående like store vinduer: sola avgjør');

const ids = fs.readdirSync('levels').filter((f) => f.endsWith('.level.json')).map((f) => f.replace('.level.json', '')), seeds = new Set();
for (const id of ids) {
  const L = JSON.parse(fs.readFileSync(`levels/${id}.level.json`, 'utf8')), p = lightParams(id, L.room, L.windows, L.sun), p2 = lightParams(id, L.room, L.windows, L.sun);
  assert.deepEqual(p, p2, `${id}: deterministisk`); seeds.add(p.seed);
  assert.ok(Math.abs(Math.hypot(...p.dir) - 1) < 1e-9, `${id}: enhetsretning`); assert.ok(p.hx > 0 && p.hz > 0 && p.height > 20, `${id}: mål`);
  const near = sideOf(p, p.cx + p.dir[0] * p.hx, p.cz + p.dir[1] * p.hz), far = sideOf(p, p.cx - p.dir[0] * p.hx, p.cz - p.dir[1] * p.hz);
  assert.ok(near > 0.9 && far < -0.9, `${id}: varm mot vinduet, kald bort fra det`);
}
assert.ok(seeds.size >= ids.length - 2, 'ulik seed per brett'); assert.notEqual(hashStr('bad'), hashStr('bad2'));

// tegningen: bare materialet endres; Enkel grafikk = ingen
assert.equal(makeRoomLight({ THREE: {}, levelId: 'bad', room: {}, gfxLow: true }), null);
const mk = () => ({ userData: {}, needsUpdate: false, clone() { return { userData: { ...this.userData }, clone: this.clone }; } });
const rl = makeRoomLight({ THREE: {}, levelId: 'stue', room: { x0: -67, x1: 67, z0: -28, z1: 28, height: 52 }, windows: [{ wall: 'N', size: [30, 18] }], sun: [8, 60, -30], level: 'light' });
assert.equal(rl.level, 'light'); assert.equal(rl.uniforms.uRlK.value, RL_K.light);
const m = mk(); rl.apply(m); assert.ok(m.userData.roomLight && m.needsUpdate && m.customProgramCacheKey() === 'rl1');
const m2 = mk(); m2.customProgramCacheKey = () => 'wd1'; rl.apply(m2); assert.equal(m2.customProgramCacheKey(), 'wd1|rl1', 'nøkkel settes sammen med veggdetaljer');
let calledPrev = 0; const m3 = mk(); m3.onBeforeCompile = () => { calledPrev++; }; rl.apply(m3);
const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>\n' };
m3.onBeforeCompile(sh, {}); assert.equal(calledPrev, 1, 'tidligere utvidelse kjøres også');
assert.ok(sh.vertexShader.includes('vRlP') && sh.fragmentShader.includes('diffuseColor.rgb *=') && sh.fragmentShader.includes('#include <map_fragment>'));
const bal = (s, a, b) => s.split(a).length === s.split(b).length; assert.ok(bal(sh.fragmentShader, '{', '}') && bal(sh.fragmentShader, '(', ')'), 'balanserte klammer i GLSL');
assert.ok(Object.values(sh.uniforms).every((u) => typeof u.value === 'number' || (typeof u.value === 'object' && !u.value.isTexture)), 'ingen tekstur som uniform');
const c = m.clone(); assert.ok(c.userData.roomLight && typeof c.onBeforeCompile === 'function', 'utoningskopi får også utseendet');
rl.setLevel('full'); assert.equal(sh.uniforms.uRlK.value, 1); assert.equal(sh.uniforms.uRlFull.value, 1);
rl.setLevel('off'); assert.equal(sh.uniforms.uRlK.value, 0); rl.setLevel('full', { lowOn: true }); assert.equal(rl.level, 'light');

// hekter
const idx = fs.readFileSync('index.html', 'utf8'), main = fs.readFileSync('main.js', 'utf8'), su = fs.readFileSync('settings_util.js', 'utf8'), st = fs.readFileSync('settings_text.js', 'utf8'), look = fs.readFileSync('look.js', 'utf8');
assert.ok(idx.includes("'room_light_logic', 'room_light'"), 'moduler i index.html');
assert.ok(/sl\('romlys', 'spill'.*?'light', RL_STEPS/.test(main) && main.includes("'tlm.romlys', 'light'") && main.includes("logEv('grafikk', rlLog("), 'valg og logging i main.js');
assert.ok(/rlight\.apply\(mat\)[\s\S]*rlight\.apply\(ceilMat\)/.test(main), 'vegg, gulv og tak');
assert.ok(/grafikk: \[[^\]]*'romlys'/.test(su), 'i Grafikk-gruppa'); assert.ok(/romlys: \['[^']+', '[^']+'\]/.test(st), 'norsk og engelsk tekst');
assert.ok(look.includes('userData.roomLight'), 'look.js tar med nøkkelen');
for (const f of ['room_light.js', 'room_light_logic.js']) { const s = fs.readFileSync(f, 'utf8'); assert.ok(!/new THREE\.(Mesh|Plane|Box|\w*Light)\b/.test(s), `${f}: ingen ny geometri eller lyskilde`); assert.ok(!/CanvasTexture|new THREE\.Texture/.test(s), `${f}: ingen ny tekstur`); }
console.log('test_roomlight: ok');
