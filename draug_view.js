// R369: modellen av Dodraugen (Titteren): grønn kuppel med to store øyne, tre tangstrå og fingre på dokanten. Skjult når den ikke er framme. Logikken ligger i draug_logic.js.
import * as THREE from 'three';
export function createDraugView(scene, spot) {
  const root = new THREE.Group(), body = new THREE.Group(), hands = new THREE.Group(); root.position.set(spot.x, spot.y, spot.z); root.add(body, hands); root.visible = false; root.name = 'dodraug'; scene.add(root);
  const M = (color, rough) => new THREE.MeshStandardMaterial({ color, roughness: rough }), green = M(0x4f9d69, 0.45), dark = M(0x2f6b46, 0.6), white = M(0xfffbe6, 0.25), black = M(0x1c2630, 0.2), wet = M(0xbfe6f2, 0.1);
  const add = (g, geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
  const R = Math.min(spot.rx * 0.62, spot.rz * 0.5);
  const dome = add(body, new THREE.SphereGeometry(R, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), green); dome.scale.y = 1.15;
  add(body, new THREE.CylinderGeometry(R, R * 0.8, 3, 24, 1, true), green).position.y = -1.5;
  const eyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * R * 0.43, R * 0.62, R * 0.72); body.add(e); add(e, new THREE.SphereGeometry(R * 0.4, 18, 14), white); const p = add(e, new THREE.SphereGeometry(R * 0.2, 12, 10), black), g = add(e, new THREE.SphereGeometry(R * 0.06, 8, 6), white); return { e, p, g }; });
  const weeds = [-1, 0, 1].map((s) => { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(s * 0.2, R * 0.5, 0), new THREE.Vector3(s * R * 0.4 + 0.25, R * 0.6, 0.1)), w = add(body, new THREE.TubeGeometry(c, 8, R * 0.07, 6), dark); w.position.set(s * R * 0.42, R * (s ? 1.0 : 1.12), 0); return w; });
  const fing = Array.from({ length: 6 }, () => { const f = add(hands, new THREE.SphereGeometry(0.34, 10, 8), green); f.scale.set(0.8, 0.8, 1.7); return f; });
  const drops = Array.from({ length: 9 }, () => { const d = add(root, new THREE.SphereGeometry(0.2, 8, 6), wet); d.visible = false; return d; });
  let yaw = 0, time = 0, splash = -1; const to = new THREE.Vector3();
  const face = (p) => Math.atan2(p.x - spot.x, p.z - spot.z);
  return {
    root,
    start(p) { yaw = face(p);   // hendene tar tak i kanten på den siden tiny står
      fing.forEach((f, i) => { const s = i < 3 ? -1 : 1, a = yaw + s * (0.75 + (i % 3) * 0.17), x = Math.sin(a) * spot.rx * 0.8, z = Math.cos(a) * spot.rz * 0.76; f.position.set(x, 0.5, z); f.rotation.y = a; }); },
    plask() { splash = 0; },
    update(dt, up, state, p) {
      time += dt; const on = up > 0 || splash >= 0; root.visible = on; if (!on) return;
      const e = up * up * (3 - 2 * up); body.visible = hands.visible = up > 0.01; body.position.y = -R * 1.9 * (1 - e) - 0.15 + Math.sin(time * 1.7) * 0.06; hands.position.y = up > 0.45 ? 0 : -1.2; hands.visible = up > 0.45;
      let d = face(p) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * Math.min(1, dt * 4); body.rotation.y = yaw; body.rotation.z = Math.sin(time * 0.9) * 0.06;
      const shut = state === 'blunk' ? 0.08 : state === 'titter' && time % 3.1 < 0.12 ? 0.1 : 1;
      for (const { e: g, p: q, g: s } of eyes) { g.scale.y = shut; to.set(p.x, p.y + 0.6, p.z); g.updateWorldMatrix(true, false); g.worldToLocal(to).normalize(); if (to.z < 0.35) { to.z = 0.35; to.normalize(); } q.position.copy(to).multiplyScalar(R * 0.26); s.position.copy(to).multiplyScalar(R * 0.45); s.position.y += R * 0.07; s.position.x -= R * 0.05; }
      weeds.forEach((w, i) => { w.rotation.z = Math.sin(time * 2 + i * 1.3) * 0.18; });
      if (splash >= 0) { splash += dt; drops.forEach((q, i) => { const a = i * 0.7, k = 2 + (i % 3); q.visible = true; q.position.set(Math.sin(a) * k * splash, 0.4 + (6 + i % 4) * splash - 11 * splash * splash, Math.cos(a) * k * splash); }); if (splash > 0.85) { splash = -1; for (const q of drops) q.visible = false; } }
    },
  };
}
