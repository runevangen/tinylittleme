// R353: opptrekkstrollmannen, stjernen og stjernedrysset i 3D (build_wizard_logic.js), og en tegnet utgave for byggeskjermen uten 3D.
// Kroppen er én geometri med farge per punkt (ett tegnekall), nøkkelen og staven for seg fordi de beveger seg, drysset er én InstancedMesh.
// Alt ligger skjult i scenen fra start, så forvarmingen i main.js kompilerer det (ingen nye shadere midt i PRØV).
import { newsUp, newsDust, WIZ, wizPhase, starAt, starSize, smoother } from './build_wizard_logic.js';

function merged(THREE, parts) {   // [geometri, farge, (o) => plassering] → én geometri med farger
  const pos = [], nor = [], col = [], o = new THREE.Object3D(), C = new THREE.Color(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const [g0, c, place] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.rotation.order = 'YXZ'; if (place) place(o); o.updateMatrix(); nm.getNormalMatrix(o.matrix); C.set(c);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrix); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(C.r, C.g, C.b); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g;
}
function starGeo(THREE, r, d) {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: r * 0.08, bevelThickness: r * 0.08, bevelSegments: 1 }); g.center(); return g;
}

export function createWizardView({ THREE, scene }) {
  const BLUE = '#2c5fd0', BLUED = '#1d3f96', GOLD = '#ffc93f', SKIN = '#efbd98', WHITE = '#fbf7ee', BLK = '#1d1512', PINK = '#f0908a', WOOD = '#8a4f26';
  const Cy = (a, b, h, s = 20) => new THREE.CylinderGeometry(a, b, h, s), Sp = (r, s = 16) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7)), Cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10), To = (r, t) => new THREE.TorusGeometry(r, t, 8, 20), St = starGeo(THREE, 0.085, 0.02);
  const at = (x, y, z, rx = 0, ry = 0, rz = 0) => (o) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); };
  const body = [[Cy(0.52, 0.56, 0.12), GOLD, at(0, 0.06, 0)], [Cy(0.2, 0.5, 1), BLUE, at(0, 0.6, 0)], [Sp(0.25, 20), SKIN, at(0, 1.28, 0)], [Sp(0.055, 10), PINK, at(0, 1.255, 0.25)],
    [new THREE.ConeGeometry(0.2, 0.5, 18), WHITE, (o) => { o.position.set(0, 0.98, 0.24); o.rotation.set(Math.PI - 0.25, 0, 0); o.scale.set(1, 1, 0.6); }],
    [Cy(0.4, 0.4, 0.05), BLUE, at(0, 1.425, 0)], [new THREE.ConeGeometry(0.27, 0.78, 20), BLUE, at(0, 1.83, 0)], [Cy(0.267, 0.275, 0.1), GOLD, at(0, 1.49, 0)], [Cap(0.075, 0.3), BLUED, at(-0.3, 0.85, 0.12, 0.6, 0, -0.7)], [Sp(0.085, 10), WHITE, at(-0.42, 0.72, 0.24)]];
  for (const s of [-1, 1]) body.push([Sp(0.038, 10), BLK, at(s * 0.095, 1.31, 0.225)], [Cap(0.02, 0.075), WHITE, at(s * 0.1, 1.385, 0.215, 0, 0, Math.PI / 2 + s * 0.3)]);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 - 2.4, y = 0.3 + (i % 3) * 0.24, q = 0.53 - 0.3 * y + 0.02; body.push([St, GOLD, at(Math.sin(a) * q, y, Math.cos(a) * q, -0.29, a, 0)]); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3, y = 0.2 + ((i * 0.37) % 1) * 0.35, q = 0.27 * (1 - y / 0.78) + 0.012; body.push([St, GOLD, (o) => { o.position.set(Math.sin(a) * q, 1.44 + y, Math.cos(a) * q); o.rotation.set(-0.33, a, 0); o.scale.setScalar(0.8); }]); }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.05 });
  const root = new THREE.Group(); root.name = 'r353-trollmann'; const wiz = new THREE.Mesh(merged(THREE, body), mat);
  const key = new THREE.Mesh(merged(THREE, [[Cy(0.03, 0.03, 0.3, 10), GOLD, at(0, 0, 0, Math.PI / 2)], [To(0.1, 0.03), GOLD, at(-0.1, 0, -0.15)], [To(0.1, 0.03), GOLD, at(0.1, 0, -0.15)]]), mat); key.position.set(0, 0.75, -0.42);
  const staff = new THREE.Mesh(merged(THREE, [[Cy(0.03, 0.03, 1.5, 10), WOOD, at(0, 0, 0)], [starGeo(THREE, 0.18, 0.05), GOLD, at(0, 0.85, 0)], [Sp(0.085, 10), WHITE, at(0, 0.05, 0)], [Cap(0.075, 0.3), BLUED, at(-0.13, 0.08, -0.13, 1.1, 0, 0.8)]]), mat); staff.position.set(0.5, 0.78, 0.32);
  root.add(wiz, key, staff); root.scale.setScalar(1e-3); root.visible = false; root.userData.buildFilm = true; scene.add(root);
  for (const m of [wiz, key, staff]) { m.castShadow = true; m.receiveShadow = false; }
  const glow = new THREE.MeshBasicMaterial({ color: 0xffe58a }), star = new THREE.Mesh(starGeo(THREE, 0.34, 0.1), glow); star.visible = false; star.name = 'r353-stjerne'; star.userData.buildFilm = true; scene.add(star);
  const tm = new THREE.InstancedMesh(starGeo(THREE, 0.1, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff }), WIZ_DEF_TRAIL); tm.frustumCulled = false; tm.visible = false; tm.name = 'r353-dryss';
  const C = new THREE.Color(), D = new THREE.Object3D(), q = [0, 0, 0]; for (let i = 0; i < WIZ_DEF_TRAIL; i++) { tm.setColorAt(i, C.set(['#ffd257', '#fff6e6', '#ff8a3c'][i % 3])); D.scale.setScalar(1e-3); D.updateMatrix(); tm.setMatrixAt(i, D.matrix); } tm.userData.buildFilm = true; scene.add(tm);
  const tip = new THREE.Vector3(); let T = 0, shown = 0;
  // ett bilde. s = { spot: [x, y, z], size (0..1, hvor langt han er sprettet fram), t (trollets tid, < 0 = ikke begynt), a, b (stjernens ender), z, side (kameraets side), dir }, eller null = borte
  function frame(dt, s) {
    T += dt > 0 ? dt : 0; if (!s) { if (shown) { root.visible = star.visible = tm.visible = false; shown = 0; } return; }
    shown = 1; const { ph, k } = wizPhase(s.t), size = 0.8 * s.size;
    root.visible = size > 0.02; root.scale.setScalar(Math.max(1e-3, size)); root.position.set(s.spot[0], s.spot[1], s.spot[2]);
    const up = ph === 'cast' ? (k < 0.55 ? smoother(k / 0.55) : 1 - smoother((k - 0.55) / 0.2)) : newsUp(s.news ?? -1), side = s.side < 0 ? -1 : 1;
    root.rotation.y = (side > 0 ? 0 : Math.PI) - side * s.dir * 0.6; root.rotation.z = Math.sin(T * 8) * 0.02; root.position.y += up * 0.08;
    key.rotation.z = T * 3; staff.position.y = 0.78 + up * 0.5; staff.rotation.y = 0;
    const r = ph === 'off' || !s.a ? 0 : starSize(s.t); star.visible = r > 0.02;
    if (star.visible) { starAt(s.a, s.b || s.a, ph === 'cast' ? 0 : ph === 'fly' ? k : 1, s.z || 0, q); star.position.set(q[0], q[1], q[2]); star.rotation.set(0, Math.sin(T * 6) * 0.5, T * 4); star.scale.setScalar(r); }
    const tf = s.t - WIZ.cast; tm.visible = !!s.b && tf > 0 && tf < WIZ.fly + WIZ.gap * WIZ.trail;
    if (tm.visible) {
      for (let j = 0; j < WIZ_DEF_TRAIL; j++) {
        const f = (tf - j * WIZ.gap) / WIZ.fly, g = j / WIZ_DEF_TRAIL; let sc = 1e-3; if (f > 0 && f < 1) { starAt(s.a, s.b, f, s.z || 0, q); sc = 1.25 * (1 - g) + 0.05; }
        D.position.set(q[0] + Math.sin(j * 7) * 0.16 * (0.4 + g), q[1] + Math.cos(j * 5) * 0.16 - g * g * 0.5, q[2] + Math.sin(j * 3) * 0.12); D.rotation.set(0, 0, j + T * 4); D.scale.setScalar(sc); D.updateMatrix(); tm.setMatrixAt(j, D.matrix);
      }
      tm.instanceMatrix.needsUpdate = true;
    } else if (s.news >= 0) {   // R471: stjernedrysset når avisen trylles fram
      let any = false; root.updateMatrixWorld(); tip.set(0, 0.85, 0); staff.localToWorld(tip);
      for (let j = 0; j < WIZ_DEF_TRAIL; j++) { const d = newsDust(s.news, j, WIZ_DEF_TRAIL); any ||= !!d; D.position.set(tip.x + (d ? d[0] : 0), tip.y + (d ? d[1] : 0), tip.z + Math.sin(j * 3) * 0.2); D.rotation.set(0, 0, j + T * 4); D.scale.setScalar(d ? d[2] : 1e-3); D.updateMatrix(); tm.setMatrixAt(j, D.matrix); }
      tm.visible = any; tm.instanceMatrix.needsUpdate = true;
    }
  }
  return { frame, root, star, trail: tm, get visible() { return shown > 0; }, state: () => ({ wiz: root.visible, star: star.visible, trail: tm.visible, scale: root.scale.x, pos: root.position.toArray(), starPos: star.position.toArray() }) };
}
const WIZ_DEF_TRAIL = 26;

// byggeskjermen uten 3D (2D): en liten blå trollmann og stjernen. sx = (u, v) → piksler, sc = piksler per enhet
function star2(g, x, y, r, rot, col) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r; const px = x + Math.sin(a) * q, py = y - Math.cos(a) * q; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); g.fill(); }
export function drawWizard2d(g, s, sx, sc, now = 0) {
  if (!s) return; const { ph, k } = wizPhase(s.t), z = Math.max(16, sc * 0.8) * s.size, p = sx(s.spot[0], s.spot[1]), up = ph === 'cast' ? Math.sin(Math.PI * Math.min(1, k / 0.75)) * 0.4 : newsUp(s.news ?? -1) * 0.4;
  g.save();
  if (z > 1) {
    const tri = (y0, y1, w0, w1, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(p.x - w0 * z, p.y - y0 * z); g.lineTo(p.x + w0 * z, p.y - y0 * z); g.lineTo(p.x + w1 * z, p.y - y1 * z); g.lineTo(p.x - w1 * z, p.y - y1 * z); g.closePath(); g.fill(); };
    g.strokeStyle = '#8a4f26'; g.lineWidth = Math.max(2, z * 0.07); g.beginPath(); g.moveTo(p.x + 0.55 * z, p.y - up * z); g.lineTo(p.x + 0.55 * z, p.y - (1.5 + up) * z); g.stroke(); star2(g, p.x + 0.55 * z, p.y - (1.62 + up) * z, 0.2 * z, 0, '#ffc93f');
    tri(0, 1.1, 0.5, 0.2, '#2c5fd0'); tri(0, 0.12, 0.54, 0.52, '#ffc93f'); g.fillStyle = '#efbd98'; g.beginPath(); g.arc(p.x, p.y - 1.28 * z, 0.26 * z, 0, 7); g.fill(); tri(1.2, 0.72, 0.2, 0.01, '#fbf7ee'); tri(1.42, 2.2, 0.36, 0.01, '#2c5fd0'); tri(1.42, 1.52, 0.38, 0.34, '#ffc93f');
    g.fillStyle = '#1d1512'; for (const e of [-1, 1]) { g.beginPath(); g.arc(p.x + e * 0.1 * z, p.y - 1.32 * z, 0.035 * z, 0, 7); g.fill(); }
  }
  if (s.news >= 0) for (let j = 0; j < 16; j++) { const d = newsDust(s.news, j, 16); if (d) star2(g, p.x + 0.55 * z + d[0] * z, p.y - (1.62 + up) * z - d[1] * z, z * 0.12 * d[2], j, ['#ffd257', '#fff6e6', '#ff8a3c'][j % 3]); }   // R471
  const q = [0, 0, 0], r = Math.max(9, sc * 0.34) * (s.a ? starSize(s.t) : 0);
  if (s.b && s.t > WIZ.cast) for (let j = 1; j < 16; j++) { const f = (s.t - WIZ.cast - j * WIZ.gap * 1.6) / WIZ.fly; if (f <= 0 || f >= 1) continue; starAt(s.a, s.b, f, 0, q); const c = sx(q[0], q[1]); star2(g, c.x + Math.sin(j * 7) * 4, c.y + Math.cos(j * 5) * 4 + j, r * 0.4 * (1 - j / 16) + 1, j, ['#ffd257', '#fff6e6', '#ff8a3c'][j % 3]); }
  if (r > 0.5) { starAt(s.a, s.b || s.a, ph === 'cast' ? 0 : ph === 'fly' ? k : 1, 0, q); const c = sx(q[0], q[1]); star2(g, c.x, c.y, r, now * 4, '#ffe58a'); }
  g.restore();
}

