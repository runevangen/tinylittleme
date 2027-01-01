// R455: modellene til ønskene (wish_logic.js): batteriet, den tomme fjernkontrollen og TV-bildet.
// TV-en er et lite lerret som tegnes 8 ganger i sekundet, og bare når skjermen er på.
import * as THREE from 'three';
const std = (color, roughness = 0.55, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };

export function buildBattery([sx, sy]) {
  const g = new THREE.Group(), r = sy / 2, cyl = (rad, len, mat, x) => { const m = add(g, new THREE.CylinderGeometry(rad, rad, len, 18), mat, x); m.rotation.z = Math.PI / 2; };
  cyl(r, sx * 0.62, std(0x1d1f26), -sx * 0.14); cyl(r * 1.005, sx * 0.24, std(0xd98a2b, 0.35, 0.5), sx * 0.29); cyl(r * 0.96, sx * 0.05, std(0xc9ced6, 0.3, 0.8), -sx * 0.475); cyl(r * 0.34, sx * 0.09, std(0xc9ced6, 0.3, 0.8), sx * 0.455);
  const w = std(0xffffff), px = sx * 0.3, t = 0.05;   // «+» på begge sider
  for (const s of [1, -1]) { add(g, new THREE.BoxGeometry(0.24, t, 0.03), w, px, 0, s * r); add(g, new THREE.BoxGeometry(t, 0.24, 0.03), w, px, 0, s * r); }
  return g;
}
export function buildRemote([sx, sy, sz], color) {
  const g = new THREE.Group(); add(g, new THREE.BoxGeometry(sx, sy, sz), std(color, 0.5)); const top = sy / 2 + 0.02;
  add(g, new THREE.BoxGeometry(sx * 0.46, 0.04, sz * 0.62), std(0x0b0c10, 0.9), -sx * 0.22, top);   // batterirommet
  for (let i = 0; i < 6; i++) add(g, new THREE.CylinderGeometry(0.13, 0.13, 0.08, 10), std(i ? 0x9aa3b2 : 0xe8453c), sx * (0.14 + 0.13 * (i % 3)), top, (i < 3 ? -1 : 1) * sz * 0.2);
  return g;
}
export function createTv({ scene, at, size }) {
  const W = 160, H = Math.round(W * size[1] / size[0]); let g = null, tex = null;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), new THREE.MeshBasicMaterial({ color: 0x05070c, toneMapped: false })); m.position.set(...at); m.visible = false; m.userData.noShadow = true; scene.add(m);
  function make() {   // lerretet lages først når TV-en slås på (teksturtaket i perf_budget.js)
    const c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    m.material.map = tex; m.material.color.set(0xffffff); m.material.needsUpdate = true;
  }
  let t = 0, next = 0;
  // tegnefilmen: Tiny går over en bro, sola danser, og maur nr. 2 vinker
  function draw() {
    const y = H * 0.62, x = (t * 26) % (W + 30) - 15, hop = Math.abs(Math.sin(t * 7)) * 3, grow = Math.min(1, t / 0.5);
    g.fillStyle = '#8fd3f4'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(W * 0.82, H * 0.2 + Math.sin(t * 2) * 3, 13, 0, 7); g.fill();
    g.fillStyle = '#6fbf73'; g.fillRect(0, y, W * 0.24, H); g.fillRect(W * 0.76, y, W * 0.24, H); g.fillStyle = '#4a90c4'; g.fillRect(W * 0.24, H * 0.88, W * 0.52, H * 0.12);
    g.strokeStyle = '#a5652d'; g.lineWidth = 5; g.beginPath(); g.moveTo(W * 0.22, y + 2); g.lineTo(W * 0.78, y + 2); g.moveTo(W * 0.24, y + 22); g.lineTo(W * 0.5, y + 2); g.lineTo(W * 0.76, y + 22); g.stroke();
    g.fillStyle = '#2f6fe0'; g.fillRect(x - 5, y - 16 - hop, 10, 11); g.fillStyle = '#c98a4b'; g.fillRect(x - 10, y - 16 - hop, 5, 9); g.fillStyle = '#f2c29b'; g.beginPath(); g.arc(x, y - 21 - hop, 6, 0, 7); g.fill(); g.fillStyle = '#5a3518'; g.fillRect(x - 6, y - 28 - hop, 12, 5);
    g.fillStyle = '#22305a'; const s = Math.sin(t * 9) * 3; g.fillRect(x - 4 + s, y - 5 - hop, 3, 5); g.fillRect(x + 1 - s, y - 5 - hop, 3, 5);
    if (grow < 1) { g.fillStyle = '#05070c'; const k = H / 2 * (1 - grow); g.fillRect(0, 0, W, k); g.fillRect(0, H - k, W, k); }   // bildet åpner seg fra midten
    tex.needsUpdate = true;
  }
  return { mesh: m, get on() { return m.visible; }, set(v) { if (v === m.visible) return; if (v && !g) make(); m.visible = v; t = 0; next = 0; }, tick(dt) { if (!m.visible) return; t += dt; if ((next -= dt) <= 0) { next = 0.12; draw(); } } };
}
