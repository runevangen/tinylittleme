// node test_brotekstur.mjs: R372, tydelig materiale på broen i PRØV: ett bilde, ett materiale og ett tegnekall som før, og riktig del av bildet per stav.
import assert from 'node:assert/strict';
import * as THREE from './lib/three.module.min.js';
import * as A from './build_atlas.js';
import { createCine3dView, C3_MAX } from './build_cine3d_view.js';
import { rodType } from './build_materials.js';
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } }), laget = [], make = (w, h) => { laget.push([w, h]); return { width: w, height: h, getContext: () => ctx }; };
// båndene dekker atlaset uten å overlappe
{ const b = Object.values(A.BAND).sort((p, q) => p[0] - q[0]); let y = 0; for (const [a, h] of b) { assert.equal(a, y); y += h; } assert.equal(y, A.AT); }
// shaderen: tilføyelsene treffer (three kan ha byttet navn på delene ved en oppgradering), og ny nøkkel så den ikke blandes med andre materialer
{ const m = A.patchMaterial(new THREE.MeshStandardMaterial(), new THREE.Texture()), s = { vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; m.onBeforeCompile(s);
  assert.match(s.vertexShader, /attribute vec2 aT/); assert.match(s.vertexShader, /vMapUv = vec2\(x \/ tu/); assert.match(s.fragmentShader, /roughnessFactor = vTR/); assert.equal(m.customProgramCacheKey(), 'r372-atlas'); assert.equal((s.fragmentShader.match(/map_fragment/g) || []).length > 0, true); }
const del = (id, type, u) => ({ id, type, kind: 'body', u, v: 0, rot: 0, stress: 0 }), pose = { parts: [del('a', rodType('wood', 4), 0), del('b', rodType('steel', 4), 4), del('c', rodType('rope', 4), 8), del('d', 'lego', 12)], links: [] }, site = { id: 's', x: 0, y: 0, z: 0 };
let paa = true; const scene = new THREE.Scene(), v = createCine3dView({ THREE, scene, make, texOn: () => paa });
assert.ok(v.atlas); assert.equal(laget.length, 1, 'ett bilde'); assert.equal(scene.children.filter((o) => o.isInstancedMesh).length, 2, 'ingen flere tegnekall enn før'); assert.equal(v.mesh.material, v.sMesh.material);
const kinds = () => { v.drawBridge(site, pose, null, 4); const a = v.mesh.geometry.attributes.aT; return [0, 1, 2, 3].map((i) => a.getX(i)); };
assert.deepEqual(kinds(), [A.KIND.wood, A.KIND.steel, A.KIND.rope, A.KIND.plain]); const ver = v.mesh.geometry.attributes.aT.version; kinds(); assert.equal(v.mesh.geometry.attributes.aT.version, ver, 'sendes bare til skjermkortet når noe er endret');
paa = false; assert.deepEqual(kinds(), [3, 3, 3, 3], '⚙ av = ensfarget'); assert.equal(v.mesh.geometry.attributes.aT.count, C3_MAX);
for (let i = 0; i < v.sMesh.geometry.attributes.aT.count; i++) assert.equal(v.sMesh.geometry.attributes.aT.getX(i), A.KIND.plain); // sprekker og gnister er alltid ensfarget
assert.ok(createCine3dView({ THREE, scene: new THREE.Scene(), make: null }).atlas === false, 'uten lerret: som før');
{ const m0 = laget.length; createCine3dView({ THREE, scene: new THREE.Scene(), make, texLow: true }); assert.deepEqual(laget[m0 + 1], [A.AT / 2, A.AT / 2], 'Enkel grafikk: halv oppløsning'); }
console.log('test_brotekstur OK');
