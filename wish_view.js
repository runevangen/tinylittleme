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

export function buildRag([sx, sy, sz], color) {   // en krøllet fille med kant
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(sx, sz, 8, 6); geo.rotateX(-Math.PI / 2); const P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) / sx, z = P.getZ(i) / sz; P.setY(i, sy * (0.35 * Math.sin(x * 9 + z * 4) * Math.cos(z * 7) + 0.3 * (1 - 4 * x * x) - 0.1)); } geo.computeVertexNormals();
  const m = std(color, 0.95); m.side = THREE.DoubleSide; add(g, geo, m); for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(0.1, 0.05, sz), std(0xc2452f, 0.95), s * sx * 0.36, -sy * 0.02); return g;
}
// støvet på ruta: et rutenett der hvert punkt har egen gjennomsiktighet (ingen tekstur). Tørkes stripe for stripe.
export function createDust({ scene, w, cols }) {
  const nx = cols * 2, ny = 12, geo = new THREE.PlaneGeometry(w.x1 - w.x0, w.y1 - w.y0, nx, ny), N = geo.attributes.position.count, C = new Float32Array(N * 4), now = new Float32Array(N), goal = new Float32Array(N), base = new Float32Array(N);
  for (let i = 0; i < N; i++) { const x = i % (nx + 1), y = Math.floor(i / (nx + 1)), r = Math.abs(Math.sin(x * 12.99 + y * 78.23) * 43758.5) % 1, e = Math.min(x / nx, 1 - x / nx, y / ny, 1 - y / ny); base[i] = Math.min(0.97, 0.76 + r * 0.14 + Math.max(0, 0.12 - e) * 1.2); const k = 0.9 + r * 0.14; C.set([0.43 * k, 0.37 * k, 0.28 * k, base[i]], i * 4); now[i] = goal[i] = base[i]; }
  const col = new THREE.BufferAttribute(C, 4); geo.setAttribute('color', col);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); m.position.set((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, w.z); m.renderOrder = 1; m.userData.noShadow = true; scene.add(m); let live = false;
  return { mesh: m,
    set(s, quick = false) { for (let i = 0; i < N; i++) { const x = i % (nx + 1), y = Math.floor(i / (nx + 1)), a = Math.max(0, Math.min(cols - 1, Math.floor((x - 0.5) / 2))), b = Math.max(0, Math.min(cols - 1, Math.floor((x + 0.5) / 2))), q = (s.a[a] + s.b[a] + s.a[b] + s.b[b]) / 4; goal[i] = base[i] * (q >= 1 ? 1 : q * (0.72 + 0.34 * Math.sin(y * 2.3 + x * 0.5))); if (quick) now[i] = goal[i]; } live = true; m.visible = true; },
    tick(dt) { if (!live) return; let most = 0, mv = 0; const k = 1 - Math.exp(-dt * 5); for (let i = 0; i < N; i++) { const d = goal[i] - now[i]; now[i] += Math.abs(d) < 0.004 ? d : d * k; mv = Math.max(mv, Math.abs(d)); most = Math.max(most, now[i]); C[i * 4 + 3] = now[i]; } col.needsUpdate = true; live = mv > 0; m.visible = most > 0.005; },
  };
}

// sola som slipper inn når ruta er ren: varme, skrå striper fra vinduet ned mot benken (ingen tekstur)
export function createSunbeam({ scene, w }) {
  const P = [], C = [], I = [], L = (w.x1 - w.x0) / 3; for (let k = 0; k < 3; k++) { const a = w.x0 + k * L + 0.6, b = a + L - 1.2, n = P.length / 3; for (const [x, t, al] of [[a, 0, 0], [(a + b) / 2, 0, 0.5], [b, 0, 0], [a - 2, 1, 0], [(a + b) / 2 - 2, 1, 0.04], [b - 2, 1, 0]]) { P.push(x, t ? 11.4 : w.y1 - 1.5, t ? w.z + 21 : w.z + 0.3); C.push(1, 0.86, 0.52, al); } I.push(n, n + 1, n + 4, n, n + 4, n + 3, n + 1, n + 2, n + 5, n + 1, n + 5, n + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = 4; m.visible = false; m.userData.noShadow = true; scene.add(m);
  return { mesh: m, tick(dt, on) { const o = m.material.opacity; if (!on && !o) return; m.material.opacity = on ? Math.min(1, o + dt * 0.5) : 0; m.visible = m.material.opacity > 0; } };
}
