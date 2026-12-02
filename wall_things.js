// R207: ting på veggene (tegningen). Én mesh per vegg (høyst fire tegnekall) med hjørnefarger og ett delt materiale; ingen kollisjon.
// En vegg som toner ut (kamera bak den) skjuler pynten sin i samme slengen. Logikken ligger i wall_things_logic.js.
import { thingsFor, selectThings, piecesOf, triCount, effectiveLevel, normLevel } from './wall_things_logic.js';

export function makeWallThings({ THREE, scene, levelId, level, gfxLow = false, lowOn = false, setting = 'few' }) {
  const set = thingsFor(levelId, level); if (!set) return null;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  let meshes = new Map(), cur = 'off', things = [], vis = true;
  const clear = () => { for (const m of meshes.values()) { scene.remove(m); m.geometry.dispose(); } meshes = new Map(); };
  const build = () => {
    clear();
    const byWall = new Map(); for (const p of piecesOf(things)) { if (!byWall.has(p.wall)) byWall.set(p.wall, []); byWall.get(p.wall).push(p); }
    const tmp = new THREE.Color();
    for (const [wall, list] of byWall) {
      const pos = [], nor = [], col = [], idx = [];
      for (const p of list) {
        const g = new THREE.BoxGeometry(p.sx, p.sy, p.sz); g.translate(p.x, p.y, p.z);
        const base = pos.length / 3, a = g.attributes.position, n = g.attributes.normal; tmp.setHex(p.c);
        for (let i = 0; i < a.count; i++) { pos.push(a.getX(i), a.getY(i), a.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(tmp.r, tmp.g, tmp.b); }
        for (const i of g.index.array) idx.push(base + i);
        g.dispose();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
      const mesh = new THREE.Mesh(geo, mat); mesh.userData.noDetail = true; mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = 'veggting_' + wall; mesh.visible = vis;
      scene.add(mesh); meshes.set(wall, mesh);
    }
  };
  const setLevel = (s, o = {}) => {
    const next = effectiveLevel(s, { gfxLow, lowOn, ...o }), want = selectThings(set, next);
    if (next !== cur || want.length !== things.length) { cur = next; things = want; build(); }
    return cur;
  };
  setLevel(setting);
  return {
    key: set.key, get level() { return cur; }, get count() { return things.length; }, get tris() { return triCount(things); }, get calls() { return meshes.size; }, get meshes() { return meshes; }, mat, set,
    setLevel,
    update(visible, fadeOf) { vis = visible; for (const [w, m] of meshes) m.visible = visible && !(fadeOf && fadeOf(w) > 0.3); },   // skjules i plan-visning og når veggen toner ut
  };
}
export { normLevel };
