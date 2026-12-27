// R393 (fra Rune): byggestedet i rommet er en påbegynt bro: en stump på hver side av gapet (logikk i buildspan_logic.js, stubBoxes). De erstatter de lysende FRA- og TIL-skiltene fra R118.
// Lavt tegnebudsjett: begge stumpene på et sted er ett mesh med farge per hjørne. Bare pynt: ingen kollisjon. Borte når byggeskjermen er åpen og når broen din står der.
import * as THREE from 'three';
import { STUB, spanOf, spanSite, spanVisible, stubBoxes } from './buildspan_logic.js';

export function stubGeometry(boxes) {
  const pos = [], nor = [], col = [], idx = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), c = new THREE.Color(), g0 = new THREE.BoxGeometry(1, 1, 1);
  const P = g0.attributes.position, N = g0.attributes.normal, I = g0.index;
  for (const b of boxes) {
    const base = pos.length / 3; q.setFromEuler(e.set(0, b.r, b.a, 'ZYX')); m.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.l, b.h, b.d)); c.set(b.c);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyQuaternion(q); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
    for (let i = 0; i < I.count; i++) idx.push(base + I.getX(i));
  }
  g0.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}

export function createSpanView({ scene, sites, getOn = () => true, isDone = () => false }) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a2a1a });
  const items = sites.map((s) => {
    const sp = spanOf(s), g = new THREE.Group(); g.visible = false; g.name = 'spanStubs:' + s.id;
    const mesh = new THREE.Mesh(stubGeometry(stubBoxes(sp, { halfZ: Math.max(0.6, Math.min(STUB.halfZ, (s.d || 4) / 2)) })), mat); mesh.userData.noDetail = true; mesh.castShadow = false; mesh.receiveShadow = false;
    g.add(mesh); scene.add(g); return { s, sp, g };
  });
  let shown = null;
  // Kalles hver ramme. Stumpene står på alle steder som ikke er bygd ferdig. Retur: id på stedet nærmest tiny (eller null), så kalleren kan logge og veilede.
  function update(dt, { player, playing, buildOpen, expert, help }) {
    const on = getOn() && !buildOpen; for (const it of items) { const v = on && !isDone(it.s); if (it.g.visible !== v) it.g.visible = v; }
    const near = spanSite(sites, player), vis = near && !isDone(near) && spanVisible({ on, buildOpen, playing, expert, help, inRange: true });
    shown = vis ? near.id : null; return shown;
  }
  // For test og rapport: hva som tegnes nå (ingen skygge)
  function stats() { let draw = 0, shadow = 0; for (const it of items) if (it.g.visible) it.g.traverse((o) => { if (o.isMesh) { draw++; if (o.castShadow || o.receiveShadow) shadow++; } }); return { shown, draw, shadow, sites: items.length }; }
  return { update, stats, get shown() { return shown; }, groups: items.map((q) => q.g), dispose() { for (const it of items) scene.remove(it.g); } };
}
