// node test_skapninger.mjs: R426. Maur, edderkopper, bille, veps og sjef tegnes med få kall OG beina beveger seg: etter sammenslåingen ligger hvert punkt der det ville ligget uten.
import assert from 'node:assert/strict'; import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)}, shortCircuit: true } : n(s, c); }`));
globalThis.document ||= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {}, data: new Uint8ClampedArray(4) })), set: (t, k, v) => ((t[k] = v), true) }) }) };
const THREE = await import('three'), { mergeCreature, mergeSkinned } = await import('./perf_budget.js'), P = await import('./props.js'), C = await import('./creatures_view.js'), W = await import('./wasp_view.js'), B = await import('./boss_model.js');
const points = (root) => { root.updateMatrixWorld(true); const v = new THREE.Vector3(), out = []; root.traverse((o) => { if (!o.isMesh || o.material.transparent) return; for (let q = o; q; q = q.parent) if (!q.visible) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { if (o.isSkinnedMesh) o.getVertexPosition(i, v); else v.fromBufferAttribute(p, i); v.applyMatrix4(o.matrixWorld); out.push([v.x, v.y, v.z]); } }); return out; };
const key = (a) => a.map((p) => p.map((x) => Math.round(x * 50))).sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]);
const gap = (a, b) => { assert.equal(a.length, b.length, 'like mange punkter'); const set = new Set(key(b).map(String)); let miss = 0; for (const [x, y, z] of key(a)) { let hit = false; for (let i = -1; i < 2 && !hit; i++) for (let j = -1; j < 2 && !hit; j++) for (let k = -1; k < 2 && !hit; k++) hit = set.has([x + i, y + j, z + k].join(',')); if (!hit) miss++; } return miss; };
const calls = (r) => { let n = 0; r.traverse((o) => { if (o.isMesh) n++; }); return n; };
const T = [{}, { carry: false, crouchK: 0.8, mode: 'leap' }, { crouchK: 0.3, mode: 'crouch' }, { crouchK: 1, mode: 'roll', y: 3 }, { mode: 'plunge', y: 2, shake: 1 }];
const poses = (a) => [[0, 0, 0, false, 0], [1.7, 2, 0, true, 1], [3.9, 1, 0.5, false, 2], [5.2, 0.5, 0, true, 1], [2.2, 7, 0, true, 3], [4.1, 0, 0, true, 4]].map(([p, s, q, l, i]) => () => a.update(p, s, q, l, T[i]));
for (const [name, make, cap] of [['maur', () => P.buildAnt({ color: 0x9a3a1e }), 6], ['bærer', () => P.buildCarrier(), 8], ['edderkopp', () => P.buildSpider(), 7], ['bille', () => C.buildRoller(), 11], ['trådedderkopp', () => C.buildDangler({}), 10], ['veps', () => W.buildWasp(), 12]]) {
  const a = make(), b = make(), before = calls(a.root); mergeCreature(THREE, a.root, poses(a)); assert.ok(calls(a.root) <= cap, `${name}: ${before} til ${calls(a.root)} tegnekall (tak ${cap})`);
  for (const [ph, sp, i] of [[0, 3, 0], [1.5, 3, 0], [2.6, 4, 0], [1, 0, 2]]) { a.update(ph, sp, 0, false, T[i]); b.update(ph, sp, 0, false, T[i]); assert.equal(gap(points(a.root), points(b.root)), 0, `${name}: likt uten sammenslåing i fase ${ph}`); }
  a.update(0, 3, 0, false, {}); const p0 = points(a.root); a.update(1.5, 3, 0, false, {}); const p1 = points(a.root); let m = 0; p0.forEach((p, i) => { m = Math.max(m, Math.hypot(p[0] - p1[i][0], p[1] - p1[i][1], p[2] - p1[i][2])); });
  if (name !== 'trådedderkopp') assert.ok(m > 0.05, `${name}: beina beveger seg (${m.toFixed(3)})`); console.log(`${name}: ${before} til ${calls(a.root)} tegnekall, beveger ${m.toFixed(2)}`);
}
{ // sjefen: krona og stjernene slås av og på; strålene fra kameraet treffer ham fortsatt
  const s = { mode: 'patrol', wind: 0.5, mt: 0.1, stunK: 0, anim: 1, speedNow: 2, alerted: false, gone: false }, mk = () => B.buildBoss(), a = mk(), b = mk(), before = calls(a.root), rnd = Math.random; Math.random = () => 0.5;
  mergeCreature(THREE, a.root, [{}, { anim: 1.4 }, { mode: 'windup' }, { mode: 'stunned', anim: 2.2 }, { mode: 'dead', mt: 1.5 }].map((o) => () => a.update({ ...s, ...o }, 0)));
  for (const o of [{}, { anim: 1.3 }, { mode: 'stunned', stunK: 0.7 }]) { a.update({ ...s, ...o }, 0); b.update({ ...s, ...o }, 0); assert.equal(gap(points(a.root), points(b.root)), 0, `sjefen lik (${o.mode || 'går'})`); }
  a.update(s, 0); a.root.updateMatrixWorld(true); const ray = new THREE.Raycaster(new THREE.Vector3(-20, 1.6, 0), new THREE.Vector3(1, 0, 0)); assert.ok(ray.intersectObject(a.root, true).length > 0, 'strålen treffer sjefen'); assert.ok(calls(a.root) < before / 2, `sjefen: ${before} til ${calls(a.root)}`); Math.random = rnd; console.log(`sjefen: ${before} til ${calls(a.root)} tegnekall`);
}
{ // utsilingskula dekker alt i alle stillinger
  const a = P.buildAnt({ color: 1 }); mergeCreature(THREE, a.root, poses(a)); for (const f of poses(a)) { f(); a.root.updateMatrixWorld(true); a.root.traverse((o) => { if (!o.isSkinnedMesh) return; const v = new THREE.Vector3(), p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 5) { o.getVertexPosition(i, v); assert.ok(v.length() <= o.boundingSphere.radius, 'innenfor kula'); } }); }
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial())); assert.deepEqual(mergeSkinned(THREE, g, { all: true }), { before: 1, after: 1 });
}
console.log('ok test_skapninger');
