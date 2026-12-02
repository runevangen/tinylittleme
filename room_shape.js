// R206: romform (tegningen). Slår alle delene fra room_shape_logic.js sammen til ÉN mesh (ett tegnekall, hjørnefarger, ett materiale). Ingen kollisjon.
import { shapeFor, effectiveOn, triCount } from './room_shape_logic.js';

export function makeRoomShape({ THREE, scene, levelId, room, on = true, gfxLow = false }) {
  const shape = shapeFor(levelId, room); if (!shape) return null;
  const pos = [], nor = [], col = [], idx = [], tmp = new THREE.Color();
  for (const p of shape.pieces) {
    const g = new THREE.BoxGeometry(p.sx, p.sy, p.sz); if (p.ry) g.rotateY(p.ry); g.translate(p.x, p.y, p.z);
    const base = pos.length / 3, a = g.attributes.position, n = g.attributes.normal; tmp.setHex(p.c);
    for (let i = 0; i < a.count; i++) { pos.push(a.getX(i), a.getY(i), a.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(tmp.r, tmp.g, tmp.b); }
    for (const i of g.index.array) idx.push(base + i);
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }));
  mesh.userData.noDetail = true; mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = 'romform';
  mesh.visible = effectiveOn(on, { gfxLow }); scene.add(mesh);
  let want = mesh.visible;
  return {
    key: shape.key, mesh, count: shape.pieces.length, tris: triCount(shape.pieces),
    get on() { return want; },
    setOn(v) { want = !!v; mesh.visible = want; return want; },
    update(visible) { mesh.visible = want && visible; },   // skjules i plan-visning (taket er usynlig ovenfra, så bjelkene ville dekket rommet)
  };
}
