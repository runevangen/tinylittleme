// Ny grafikk i Barnerommet (beta): lekene som kan flyttes. Mål mot boksen, budsjett, samme userData.toy som i toys_view.js, og at animateToy virker på de nye.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
registerHooks({ resolve: (s, c, next) => (s === 'three' ? { url: new URL('./lib/three.module.min.js', import.meta.url).href, shortCircuit: true } : next(s, c)) });   // spillet har 'three' i importmap; her peker vi på samme fil
const THREE = await import('three'), { buildNextToy, buildNextPart, buildNextCrumb, NEXT_PARTS, furFade, NEXT_TOYS, nextToyTextures } = await import('./nextgfx_toys.js'), { TOY_BUILDERS, animateToy } = await import('./toys_view.js'), { mergeSkinned, mergeStatic } = await import('./perf_budget.js');

const level = JSON.parse(fs.readFileSync('levels/barnerom.level.json', 'utf8')), list = level.movables.filter((b) => NEXT_TOYS[b.id]);
assert.equal(list.length, 9, 'alle ni lekene finnes i brettet');
const box = (g) => { g.updateMatrixWorld(true); const B = new THREE.Box3(), t = new THREE.Box3(), walk = (o) => { if (!o.visible) return; if (o.isMesh) B.union(t.copy(o.geometry.boundingBox ?? (o.geometry.computeBoundingBox(), o.geometry.boundingBox)).applyMatrix4(o.matrixWorld)); o.children.forEach(walk); }; walk(g); return B; };
const shape = (o) => (o === null || typeof o !== 'object' ? typeof o : Array.isArray(o) ? `[${o.length}]` : o.isObject3D ? 'node' : 'obj'), poses = { rx: 1, rz: 0.4, rock: 1.2, ph: 1, wind: 1, pop: 1, cool: 0.2 };
let tris = 0, calls = 0, clear = 0;
for (const b of list) {
  const s = b.max.map((x, i) => x - b.min[i]), g = buildNextToy(THREE, b); assert.ok(g?.isGroup, `${b.id}: gruppe`);
  assert.ok(g.position.length() === 0 && g.scale.x === 1, `${b.id}: origo i boksens midte`);
  const B = box(g), lo = B.min.toArray(), hi = B.max.toArray();
  for (let i = 0; i < 3; i++) {                                      // 2 %, bortsett fra det som alltid har stukket ut: hestehodet (opp) og sveiven på sprettboksen (x, høyst 0,15)
    const tol = s[i] * 0.02 + 1e-4, over = b.id === 'leke_sprettboks' && i === 0 ? 0.15 : tol;
    assert.ok(Math.abs(lo[i] + s[i] / 2) <= tol, `${b.id}: nedre kant akse ${i}: ${lo[i]} mot ${-s[i] / 2}`);
    if (b.id === 'leke_hest' && i === 1) { const old = box(TOY_BUILDERS.rockinghorse(...s, { color: b.color })).max.y; assert.ok(hi[1] >= s[1] / 2 && hi[1] <= old * 1.02, `hest: hodet ikke høyere enn før (${hi[1]} mot ${old})`); continue; }
    assert.ok(hi[i] >= s[i] / 2 - tol && hi[i] <= s[i] / 2 + over, `${b.id}: øvre kant akse ${i}: ${hi[i]} mot ${s[i] / 2}`);
  }
  // userData.toy: samme nøkler og slag som dagens leke
  const old = TOY_BUILDERS[b.kind]?.(...s, { color: b.color, id: b.id }), u = g.userData.toy;
  assert.deepEqual(Object.keys(u || {}).sort(), Object.keys(old?.userData.toy || {}).sort(), `${b.id}: userData.toy`);
  for (const k of Object.keys(u || {})) { assert.equal(shape(u[k]), shape(old.userData.toy[k]), `${b.id}.${k}`); const a = u[k], o = old.userData.toy[k]; if (typeof a === 'number') assert.equal(a, o, `${b.id}.${k}`); if (a.isObject3D && k !== 'spring') assert.ok(a.position.distanceTo(o.position) < 0.15, `${b.id}.${k}: ledd på samme sted (${a.position.toArray()} / ${o.position.toArray()})`); }
  if (b.kind === 'jackbox') { assert.equal(u.head.visible, false); assert.equal(u.head.children.length, 4); assert.equal(u.head.children[0], u.spring); const sp = new THREE.Box3().setFromBufferAttribute(u.spring.geometry.attributes.position); assert.ok(Math.abs(sp.max.y - sp.min.y - 1) < 0.1, 'fjæra er én enhet høy (animateToy strekker den)'); }
  g.traverse((o) => { if (!o.isMesh) return; const q = o.geometry; tris += q.index.count / 3; for (const k of ['position', 'normal', 'uv', 'color']) assert.ok(q.attributes[k].array.every(Number.isFinite), `${b.id}: ${k}`); assert.ok(q.attributes.position.count < 65536); if (o.material.isMeshPhysicalMaterial) clear++; });
  // sammenslåingen i main.js og animasjonen tåler lekene
  const m = u ? mergeSkinned(THREE, g, { all: true, vcolor: true, skip: new Set(u.head ? [u.head] : []) }) : mergeStatic(THREE, g, { vcolor: true }); calls += m.after;
  if (u) { animateToy(g, b.kind, poses, 1.3); g.updateMatrixWorld(true); g.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite), `${b.id}: animert`)); }
}
assert.ok(tris <= 16000, `trekanter ${tris} <= 16000`); assert.ok(calls <= 22, `tegnekall ${calls} <= 22`); assert.ok(clear <= 3, `klarlakk på ${clear} <= 3`);
{ let n = 0, k = 0; const bad = JSON.parse(fs.readFileSync('levels/bad.level.json', 'utf8')).movables.filter((b) => NEXT_TOYS[b.id]); assert.equal(bad.length + list.length, Object.keys(NEXT_TOYS).length, 'alle står i et brett');   // R476: flaskene i Badet: runde, like høye som boksen og aldri utenfor den
  for (const b of bad) { const s = b.max.map((x, i) => x - b.min[i]), g = buildNextToy(THREE, b), q = box(g), lo = q.min.toArray(), hi = q.max.toArray(); k++; assert.ok(g?.isGroup && !g.userData.toy, b.id);
    for (let i = 0; i < 3; i++) { const t = s[i] * 0.02 + 1e-4; assert.ok(lo[i] >= -s[i] / 2 - t && hi[i] <= s[i] / 2 + t, `${b.id}: innenfor boksen, akse ${i}`); assert.ok(hi[i] - lo[i] >= (i === 1 ? s[i] : Math.min(s[0], s[2])) - 2 * t, `${b.id}: fyller boksen, akse ${i}`); } g.traverse((o) => { if (o.isMesh) n += o.geometry.index.count / 3; }); }
  assert.equal(k, 7); assert.ok(n <= 6000, `Badet: ${n} trekanter`); }
assert.deepEqual(nextToyTextures(), [], 'ingen teksturer uten document');
// teksturminne (RGBA8 + mipmaps): regnet fra størrelsene i modulen
const src = fs.readFileSync('nextgfx_toys.js', 'utf8'), ks = src.match(/const ks = \[([\d, ]+)\]/)[1].split(',').map(Number), fz = +src.match(/function fuzzData\(n = (\d+)\)/)[1], mb = (ks.reduce((a, n) => a + n * n, 0) + 2 * fz * fz) * 4 * 4 / 3 / 1048576;
assert.ok(mb <= 3, `teksturminne ${mb.toFixed(2)} MB <= 3`);
// ukjent, feil slag eller uten mål: null (spillet tegner da som før)
const b0 = list[0]; for (const x of [null, {}, { ...b0, id: 'finnes_ikke' }, { ...b0, id: 'toString' }, { ...b0, kind: 'ball' }, { id: b0.id, kind: b0.kind }, { ...b0, max: b0.min }]) assert.equal(buildNextToy(THREE, x), null);
{ let n = 0; buildNextToy(THREE, b0, { onMaterial: () => n++ }); assert.equal(n, 3, 'onMaterial kalles for hvert materiale'); }
// pelsen: tette flater under, bare ett løst skall, og det er borte på avstand (ellers flimrer det)
{ const g = buildNextToy(THREE, list.find((b) => b.id === 'bamse')), fur = []; g.traverse((o) => { if (o.isMesh && o.material.alphaTest > 0) fur.push(o); }); assert.equal(fur.length, 1); assert.equal(furFade(0), 1); assert.equal(furFade(20), 0);
  const cam = new THREE.PerspectiveCamera(), q = fur[0]; cam.position.z = 30; cam.updateMatrixWorld(); q.onBeforeRender(null, null, cam, q.geometry, q.material); assert.equal(q.geometry.drawRange.count, 0); cam.position.z = 4; cam.updateMatrixWorld(); q.onBeforeRender(null, null, cam, q.geometry, q.material); assert.ok(q.geometry.drawRange.count > 0);
  buildNextToy(THREE, list.find((b) => b.id === 'leke_tennisball')).traverse((o) => assert.ok(!o.isMesh || !(o.material.alphaTest > 0), 'tennisballen er tett')); }
// løse byggedeler: alle slag i brettet, samme boks som i build.js, under 250 trekanter, delt geometri og materiale
const { partType } = await import('./build_logic.js'), mats = new Set();
for (const k of new Set([...level.build.parts.map((p) => p.type), ...NEXT_PARTS])) {
  const t = partType(k), s = [t.w * 0.6, Math.max(0.35, t.h * 0.9), 0.9], g = buildNextPart(THREE, k, s), m = g?.children[0]; assert.ok(m?.isMesh && g.children.length === 1, `${k}: ett mesh`);
  const B = box(g); ['x', 'y', 'z'].forEach((a, i) => { assert.ok(Math.abs(B.max[a] - s[i] / 2) <= Math.max(0.02, s[i] * 0.02) && Math.abs(B.min[a] + s[i] / 2) <= Math.max(0.02, s[i] * 0.02), `${k}: mål ${a} ${B.min[a]}..${B.max[a]} mot ${s[i]}`); });
  assert.ok(m.geometry.index.count / 3 < 250, `${k}: ${m.geometry.index.count / 3} trekanter`); assert.equal(buildNextPart(THREE, k, s).children[0].geometry, m.geometry, `${k}: delt geometri`); mats.add(m.material);
}
assert.equal(mats.size, 1, 'ett materiale for alle delene'); assert.equal(buildNextPart(THREE, 'finnes_ikke', [1, 1, 1]), null); assert.equal(buildNextPart(THREE, 'block', null), null);
{ const a = buildNextCrumb(THREE), b = buildNextCrumb(THREE); let n = 0, geo = null; a.root.traverse((o) => { if (o.isMesh) { n += o.geometry.index.count / 3; geo = o.geometry; } }); assert.ok(n > 0 && n < 250, `smule ${n}`); b.root.traverse((o) => { if (o.isMesh) assert.equal(o.geometry, geo); }); a.update(1, true); assert.equal(a.root.visible, false); a.update(2, false); assert.equal(a.root.visible, true); }
console.log(`nextgfx_toys: ok (${tris} trekanter, ${calls} tegnekall, ${mb.toFixed(2)} MB teksturer)`);
