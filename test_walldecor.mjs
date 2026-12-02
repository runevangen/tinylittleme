// node test_walldecor.mjs: R205 veggdetaljer (wall_decor_logic.js, wall_decor.js): mønster per rom, deterministisk, valg av/lett/full, ingen ny geometri/tekstur/tegnekall, hekter i main.js og index.html
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WD_VALUES, WD_DEFAULT, WD_K, WD_STYLES, WD_BUDGET, normLevel, effectiveLevel, wallStyle, wallParams, hashStr, logLine } from './wall_decor_logic.js';
import { makeWallDecor } from './wall_decor.js';

// valg: standard lett, ukjent verdi faller tilbake, Enkel grafikk = av, Lav profil gir høyst lett
assert.equal(WD_DEFAULT, 'light'); assert.deepEqual(WD_VALUES, ['off', 'light', 'full']);
assert.equal(normLevel('full'), 'full'); assert.equal(normLevel('rart'), 'light'); assert.equal(normLevel(undefined), 'light');
assert.equal(effectiveLevel('full', { gfxLow: true }), 'off'); assert.equal(effectiveLevel('light', { gfxLow: true }), 'off');
assert.equal(effectiveLevel('full', { lowOn: true }), 'light'); assert.equal(effectiveLevel('full'), 'full'); assert.equal(effectiveLevel('off'), 'off'); assert.equal(effectiveLevel('light', { lowOn: true }), 'light');
assert.ok(WD_K.off === 0 && WD_K.light > 0 && WD_K.light < WD_K.full);
assert.equal(logLine('light'), 'veggdetalj: light');
// budsjett: ingenting ekstra
assert.deepEqual(WD_BUDGET, { calls: 0, tris: 0, textures: 0, meshes: 0 });

// alle brett: stil, deterministisk, ulikt mellom brett med ulik id, nok variasjon mellom rom
const ids = fs.readdirSync('levels').filter((f) => f.endsWith('.level.json')).map((f) => f.replace('.level.json', ''));
const styles = new Set(), seeds = new Map();
for (const id of ids) {
  const L = JSON.parse(fs.readFileSync(`levels/${id}.level.json`, 'utf8')), p = wallParams(id, L.room), p2 = wallParams(id, L.room);
  assert.deepEqual(p, p2, `${id}: deterministisk`);
  assert.ok(WD_STYLES[p.style] > 0 && p.code === WD_STYLES[p.style], `${id}: stil`); assert.ok(p.height > 20 && p.height < 200, `${id}: høyde`);
  styles.add(p.style); seeds.set(p.seed, id);
  if (L.room.walls?.material === 'tile') assert.equal(p.style, 'tile', `${id}: flislinjer i bad`);
}
assert.equal(seeds.size, ids.length, 'ulik flekk-seed per brett');
for (const s of ['tile', 'stripe', 'panel', 'wood', 'paper']) assert.ok(styles.has(s), `stil i bruk: ${s}`);
assert.equal(wallStyle('verksted', {}), 'wood'); assert.equal(wallStyle('barnerom2', {}), 'stripe'); assert.equal(wallStyle('kjokken', {}), 'panel'); assert.equal(wallStyle('stue', {}), 'paper'); assert.equal(wallStyle('bad2', { walls: { material: 'tile' } }), 'tile');
assert.equal(wallParams('x', { walls: { material: 'tile' } }).trim, 1); assert.equal(wallParams('barnerom', { walls: { material: 'plaster' } }).trim, 0, 'ekte list finnes fra før'); assert.equal(wallParams('mittrom', {}, { levelName: 'mittrom' }).trim, 1);
assert.notEqual(hashStr('bad'), hashStr('bad2'));

// tegningen: bare materialet endres (ingen mesh, geometri eller tekstur), Enkel grafikk = ingen
assert.equal(makeWallDecor({ THREE: {}, levelId: 'bad', room: {}, gfxLow: true }), null);
const mk = () => { const m = { userData: {}, needsUpdate: false, clone() { const c = { userData: { ...this.userData }, clone: this.clone }; return c; } }; return m; };
const wd = makeWallDecor({ THREE: {}, levelId: 'barnerom', room: { height: 48, walls: { material: 'plaster' } }, level: 'light' });
assert.equal(wd.level, 'light'); assert.equal(wd.uniforms.uWdK.value, WD_K.light);
const m = mk(); wd.apply(m); assert.ok(m.userData.wallDecor && m.needsUpdate && m.customProgramCacheKey() === wd.KEY, 'materialet utvidet');
const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>\n' };
m.onBeforeCompile(sh, {});
assert.ok(sh.vertexShader.includes('vWdP') && sh.fragmentShader.includes('diffuseColor.rgb *= wdm') && sh.fragmentShader.includes('#include <map_fragment>'), 'shaderen utvidet');
assert.ok(Object.values(sh.uniforms).every((u) => typeof u.value === 'number'), 'bare tall som uniformer: ingen ny tekstur');
const bal = (s, a, b) => s.split(a).length === s.split(b).length; assert.ok(bal(sh.fragmentShader, '{', '}') && bal(sh.fragmentShader, '(', ')'), 'balanserte klammer i GLSL');
const c = m.clone(); assert.ok(c.userData.wallDecor && typeof c.onBeforeCompile === 'function', 'utoningskopi får også utseendet');
// bytte nivå går uten omkompilering: bare uniformer
wd.setLevel('full'); assert.equal(sh.uniforms.uWdK.value, 1); assert.equal(sh.uniforms.uWdFull.value, 1);
wd.setLevel('off'); assert.equal(sh.uniforms.uWdK.value, 0); assert.equal(wd.level, 'off');
wd.setLevel('full', { lowOn: true }); assert.equal(wd.level, 'light');

// hekter: modulen i index.html, innstillingen i main.js, ⚙ Grafikk, tekst på begge språk, logEv, look.js nøkkel
const idx = fs.readFileSync('index.html', 'utf8'), main = fs.readFileSync('main.js', 'utf8'), su = fs.readFileSync('settings_util.js', 'utf8'), st = fs.readFileSync('settings_text.js', 'utf8'), look = fs.readFileSync('look.js', 'utf8');
assert.ok(idx.includes("'wall_decor_logic'") && idx.includes("'wall_decor'"), 'moduler i index.html');
assert.ok(/sl\('walldetail'/.test(main) && main.includes("'tlm.walldetail', 'light'") && main.includes("logEv('grafikk', wdLog("), 'valg og logging i main.js');
assert.ok(/grafikk: \[[^\]]*'walldetail'/.test(su), 'i Grafikk-gruppa'); assert.ok(/walldetail: \['[^']+', '[^']+'\]/.test(st), 'norsk og engelsk tekst');
assert.ok(look.includes("'detail2' + pkey"), 'korn og veggdetaljer deler ikke programnøkkel');
for (const f of ['wall_decor.js', 'wall_decor_logic.js']) { const s = fs.readFileSync(f, 'utf8'); assert.ok(!/new THREE\.(Mesh|Plane|Box)/.test(s), `${f}: ingen ny geometri`); assert.ok(!/CanvasTexture|new THREE\.Texture/.test(s), `${f}: ingen ny tekstur`); }
console.log('test_walldecor: ok');
