// R414: `thing` er det den har tatt og holder opp; `glow` gir lysende øyne om natta.
// R369: modellen av Dodraugen (Titteren): grønn kuppel med to store øyne, tre tangstrå og fingre på dokanten. Skjult når den ikke er framme. Logikken ligger i draug_logic.js.
import * as THREE from 'three';
// tingene er små figurer av få former, ca. 1 enhet store; de holdes over hodet
const THINGS = {
  borste: (a, M) => { a('box', [0.26, 2.6, 0.26], M(0x3b82f6), 0, 0, 0); a('box', [0.34, 0.75, 0.3], M(0xffffff), 0, 1, 0.26); },
  sokk: (a, M) => { a('cyl', [0.42, 0.42, 1.5], M(0xe5484d), 0, 0.3, 0); a('cyl', [0.45, 0.45, 0.32], M(0xffffff), 0, 1, 0); a('ball', [0.45], M(0xe5484d), 0.05, -0.5, 0); a('ball', [0.42], M(0xffffff), 0.6, -0.6, 0); },
  skje: (a, M) => { a('box', [0.2, 2, 0.12], M(0xd5dde6, 0.2), 0, -0.3, 0); const b = a('ball', [0.55], M(0xe6edf5, 0.2), 0, 1.1, 0); b.scale.set(0.8, 1.15, 0.35); },
  and: (a, M) => { const b = a('ball', [0.8], M(0xffd23f), 0, 0, 0); b.scale.set(1.2, 0.8, 0.9); a('ball', [0.5], M(0xffd23f), 0.6, 0.75, 0); a('box', [0.42, 0.14, 0.34], M(0xf97316), 1.1, 0.7, 0); a('ball', [0.08], M(0x222222), 0.85, 0.95, 0.35); a('ball', [0.08], M(0x222222), 0.85, 0.95, -0.35); },
  bamse: (a, M) => { const f = M(0xa9713c, 0.9); a('ball', [0.62], f, 0, -0.35, 0); a('ball', [0.52], f, 0, 0.55, 0); for (const s of [-1, 1]) { a('ball', [0.2], f, s * 0.42, 1, 0); a('ball', [0.24], f, s * 0.62, -0.1, 0.1); a('ball', [0.26], f, s * 0.36, -0.9, 0.2); a('ball', [0.07], M(0x222222), s * 0.18, 0.66, 0.47); } a('ball', [0.2], M(0xf0d3ab, 0.9), 0, 0.42, 0.42); },
  drops: (a, M) => { a('cyl', [0.75, 0.75, 1.5], M(0xffb31a, 0.3), 0, 0, 0); a('cyl', [0.8, 0.8, 0.3], M(0xc8452f), 0, 0.95, 0); a('box', [0.9, 0.6, 0.1], M(0xffffff), 0, 0.05, 0.74); },
};
export function createDraugView(scene, spot, { thing = null, glow = false } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(), hands = new THREE.Group(); root.position.set(spot.x, spot.y, spot.z); root.add(body, hands); root.visible = false; root.name = 'dodraug'; scene.add(root);
  const M = (color, rough) => new THREE.MeshStandardMaterial({ color, roughness: rough }), green = M(0x4f9d69, 0.45), dark = M(0x2f6b46, 0.6), white = M(0xfffbe6, 0.25), black = M(0x1c2630, 0.2), wet = M(0xbfe6f2, 0.1);
  const add = (g, geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
  const R = spot.home && spot.home !== 'do' ? Math.min(spot.rx * 0.78, spot.rz * 0.62, 1.8) : Math.min(spot.rx * 0.62, spot.rz * 0.5);   // lekebøtta er smalere enn doen, vasken bredere
  if (glow) { white.emissive.setHex(0xfff2b0); white.emissiveIntensity = 0.55; }
  const dome = add(body, new THREE.SphereGeometry(R, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), green); dome.scale.y = 1.15;
  add(body, new THREE.CylinderGeometry(R, R * 0.8, 3, 24, 1, true), green).position.y = -1.5;
  const eyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * R * 0.43, R * 0.62, R * 0.72); body.add(e); add(e, new THREE.SphereGeometry(R * 0.4, 18, 14), white); const p = add(e, new THREE.SphereGeometry(R * 0.2, 12, 10), black), g = add(e, new THREE.SphereGeometry(R * 0.06, 8, 6), white); return { e, p, g }; });
  const weeds = [-1, 0, 1].map((s) => { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(s * 0.2, R * 0.5, 0), new THREE.Vector3(s * R * 0.4 + 0.25, R * 0.6, 0.1)), w = add(body, new THREE.TubeGeometry(c, 8, R * 0.07, 6), dark); w.position.set(s * R * 0.42, R * (s ? 1.0 : 1.12), 0); return w; });
  const fing = Array.from({ length: 6 }, () => { const f = add(hands, new THREE.SphereGeometry(0.34, 10, 8), green); f.scale.set(0.8, 0.8, 1.7); return f; });
  const drops = Array.from({ length: 9 }, () => { const d = add(root, new THREE.SphereGeometry(0.2, 8, 6), wet); d.visible = false; return d; });
  const held = new THREE.Group(); body.add(held); held.position.set(0, R * 1.15 + 1.5, 0.2); held.scale.setScalar(Math.max(0.8, R * 0.62));
  if (THINGS[thing]) { const Mt = (c, r = 0.5) => M(c, r); THINGS[thing]((k, s, mat, x, y, z) => { const m = add(held, k === 'box' ? new THREE.BoxGeometry(...s) : k === 'cyl' ? new THREE.CylinderGeometry(...s, 14) : new THREE.SphereGeometry(s[0], 14, 10), mat); m.position.set(x, y, z); return m; }, Mt);
    for (const s of [-1, 1]) { const arm = add(body, new THREE.CylinderGeometry(R * 0.12, R * 0.14, R * 1.5, 8), green); arm.position.set(s * R * 0.62, R * 1.15, 0); arm.rotation.z = s * 0.42; } }
  let yaw = 0, time = 0, splash = -1; const to = new THREE.Vector3();
  const face = (p) => Math.atan2(p.x - spot.x, p.z - spot.z);
  return {
    root,
    start(p) { yaw = face(p);   // hendene tar tak i kanten på den siden tiny står
      fing.forEach((f, i) => { const s = i < 3 ? -1 : 1, a = yaw + s * (0.75 + (i % 3) * 0.17), x = Math.sin(a) * spot.rx * 0.8, z = Math.cos(a) * spot.rz * 0.76; f.position.set(x, 0.5, z); f.rotation.y = a; }); },
    plask() { splash = 0; },
    update(dt, up, state, p) {
      time += dt; const on = up > 0 || splash >= 0; root.visible = on; if (!on) return;
      const e = up * up * (3 - 2 * up); body.visible = hands.visible = up > 0.01; held.rotation.z = Math.sin(time * 2.6) * 0.16; body.position.y = -R * (THINGS[thing] ? 3.6 : 1.9) * (1 - e) - 0.15 + Math.sin(time * 1.7) * 0.06; hands.position.y = up > 0.45 ? 0 : -1.2; hands.visible = up > 0.45;
      let d = face(p) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * Math.min(1, dt * 4); body.rotation.y = yaw; body.rotation.z = Math.sin(time * 0.9) * 0.06;
      const shut = state === 'blunk' ? 0.08 : state === 'titter' && time % 3.1 < 0.12 ? 0.1 : 1;
      for (const { e: g, p: q, g: s } of eyes) { g.scale.y = shut; to.set(p.x, p.y + 0.6, p.z); g.updateWorldMatrix(true, false); g.worldToLocal(to).normalize(); if (to.z < 0.35) { to.z = 0.35; to.normalize(); } q.position.copy(to).multiplyScalar(R * 0.26); s.position.copy(to).multiplyScalar(R * 0.45); s.position.y += R * 0.07; s.position.x -= R * 0.05; }
      weeds.forEach((w, i) => { w.rotation.z = Math.sin(time * 2 + i * 1.3) * 0.18; });
      if (splash >= 0) { splash += dt; drops.forEach((q, i) => { const a = i * 0.7, k = 2 + (i % 3); q.visible = true; q.position.set(Math.sin(a) * k * splash, 0.4 + (6 + i % 4) * splash - 11 * splash * splash, Math.cos(a) * k * splash); }); if (splash > 0.85) { splash = -1; for (const q of drops) q.visible = false; } }
    },
  };
}
