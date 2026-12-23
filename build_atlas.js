// R372: tydelig materiale på broene uten flere tegnekall. Ett bilde (atlas) med tre, stål og tau, og en liten tilføyelse i shaderen som velger
// riktig del av bildet per bit. Broen i PRØV er fortsatt ÉN InstancedMesh med ett materiale og ett teksturoppslag. Malingen brukes også av build_tex.js (broen i rommet).
import { rng, hashStr } from './atmos_logic.js';
export const AT = 512;   // atlaset er AT x AT punkter
// bånd i atlaset: [øverst, høyde] i punkter
export const BAND = { woodTop: [0, 256], wood: [256, 64], steel: [320, 64], steelTop: [384, 64], rope: [448, 32], plain: [480, 32] };
export const TILE_U = { wood: 4, steel: 2, rope: 1 };   // hvor lang en runde av bildet er i verden (enheter)
export const KIND = { wood: 0, steel: 1, rope: 2, plain: 3 };
export const kindOf = (fam) => (fam in KIND ? KIND[fam] : KIND.plain);

// ett bord: årer langs bordet, et par kvister, mørk fuge oppe og nede, spiker i endene. Går rundt i u (helt antall bølger).
export function paintBoard(g, y0, w, h, r, { nails = true, knots = 2, joint = false, ax = 1 } = {}) {
  g.save(); g.beginPath(); g.rect(0, y0, w, h); g.clip();
  const t = 0.9 + r() * 0.1; g.fillStyle = `rgb(${Math.round(250 * t)},${Math.round(236 * t)},${Math.round(214 * t)})`; g.fillRect(0, y0, w, h);
  for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '96,56,20' : '255,240,214'},${0.06 + r() * 0.08})`; g.fillRect(0, y0 + r() * h, w, 2 + r() * h * 0.16); }   // brede, svake striper
  const kn = []; for (let k = 0; k < knots; k++) kn.push([w * (0.18 + 0.64 * r()), y0 + h * (0.28 + 0.44 * r()), 9 + r() * 7, h * (0.09 + r() * 0.05)]);
  for (let i = 0; i < Math.round(h * 0.36); i++) {   // årene bøyer seg rundt kvistene
    const y = y0 + r() * h, amp = 0.5 + r() * h * 0.03, cyc = 1 + Math.floor(r() * 3), ph = r() * 6.28; g.lineWidth = 0.6 + r() * 1.1; g.strokeStyle = `rgba(92,52,20,${0.13 + r() * 0.26})`; g.beginPath();
    for (let x = 0; x <= w; x += 6) { let yy = y + Math.sin(x / w * 6.2832 * cyc + ph) * amp; for (const [kx, ky, rx, ry] of kn) { const q = Math.exp(-((x - kx) ** 2) / (rx * rx * 3.2)); yy += Math.sign(yy - ky || 1) * ry * 1.25 * q * Math.exp(-Math.abs(yy - ky) / (h * 0.2)); } x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
    g.stroke();
  }
  for (const [kx, ky, rx, ry] of kn) { for (let q = 4; q >= 1; q--) { g.fillStyle = `rgba(84,44,16,${0.16 + (4 - q) * 0.08})`; g.beginPath(); g.ellipse(kx, ky, rx * q / 4, ry * q / 4, 0, 0, 6.2832); g.fill(); } }
  const e = Math.max(1.5, h * 0.035); g.fillStyle = 'rgba(48,26,10,.62)'; g.fillRect(0, y0, w, e); g.fillRect(0, y0 + h - e, w, e); g.fillStyle = 'rgba(255,246,226,.45)'; g.fillRect(0, y0 + e, w, e * 0.8);
  if (joint) { const jx = Math.round(w * (0.1 + 0.8 * r())); g.fillStyle = 'rgba(48,26,10,.6)'; g.fillRect(jx, y0, 2.4, h); if (nails) for (const dx of [-9, 11]) nail(g, jx + dx * ax, y0, h, ax); }
  else if (nails) for (const x of [10, w / 2 + 10]) nail(g, x, y0, h, ax);
  g.restore();
}
// ax: hvor mange punkter langs u det er per punkt langs v i verden (så runde ting blir runde på broen)
function nail(g, x, y0, h, ax = 1) { for (const f of [0.26, 0.74]) { const y = y0 + h * f, q = Math.max(1.8, h * 0.045); g.fillStyle = 'rgba(40,24,12,.4)'; g.beginPath(); g.ellipse(x + 0.8, y + 0.9, q * 1.35 * ax, q * 1.35, 0, 0, 6.2832); g.fill(); g.fillStyle = '#8f8a84'; g.beginPath(); g.ellipse(x, y, q * ax, q, 0, 0, 6.2832); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x - q * 0.5 * ax, y - q * 0.6, q * 0.7 * ax, q * 0.6); } }

// stålbjelke fra siden: børstet steg, lys flens oppe og nede med skygge under, og nagler med jevn avstand
export function paintSteel(g, y0, w, h, r, { rivets = 8, ax = 1 } = {}) {
  g.save(); g.beginPath(); g.rect(0, y0, w, h); g.clip(); g.fillStyle = '#d6dbe1'; g.fillRect(0, y0, w, h);
  for (let i = 0; i < Math.round(h * 9); i++) { const y = y0 + r() * h, l = w * (0.08 + r() * 0.4), x = r() * w, v = r() < 0.5 ? 255 : 92; g.fillStyle = `rgba(${v},${v},${v + (v < 255 ? 12 : 0)},${0.03 + r() * 0.07})`; const lh = 0.5 + r() * 0.5; for (const dx of [-w, 0]) g.fillRect(x + dx, y, l, lh); }
  const f = h * 0.2; for (const y of [y0, y0 + h - f]) { g.fillStyle = 'rgba(248,251,255,.6)'; g.fillRect(0, y, w, f); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(0, y, w, Math.max(1, h * 0.03)); }
  g.fillStyle = 'rgba(36,46,62,.5)'; g.fillRect(0, y0 + f, w, h * 0.055); g.fillStyle = 'rgba(36,46,62,.28)'; g.fillRect(0, y0 + h - f - h * 0.04, w, h * 0.04);
  for (let i = 0; i < rivets; i++) for (const y of [y0 + f * 0.52, y0 + h - f * 0.48]) { const x = (i + 0.5) * w / rivets, q = h * 0.062; g.fillStyle = 'rgba(30,38,52,.55)'; g.beginPath(); g.ellipse(x + 0.6, y + 1, q * 1.3 * ax, q * 1.3, 0, 0, 6.2832); g.fill(); g.fillStyle = '#aab4c0'; g.beginPath(); g.ellipse(x, y, q * ax, q, 0, 0, 6.2832); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(x - q * 0.3 * ax, y - q * 0.35, q * 0.4 * ax, q * 0.4, 0, 0, 6.2832); g.fill(); }
  g.restore();
}
// dekket på stålbroen: tåreplate (små, skrå opphøyninger annenhver vei)
export function paintTread(g, y0, w, h, nx = 32, ny = 5) {
  g.save(); g.beginPath(); g.rect(0, y0, w, h); g.clip(); g.fillStyle = '#ccd3db'; g.fillRect(0, y0, w, h);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = (i + 0.5) * w / nx, y = y0 + (j + 0.5) * h / ny, a = (i + j) % 2 ? 0.75 : -0.75; g.fillStyle = 'rgba(40,50,66,.45)'; g.beginPath(); g.ellipse(x + 0.7, y + 0.9, w / nx * 0.34, h / ny * 0.13, a, 0, 6.2832); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(x, y, w / nx * 0.32, h / ny * 0.1, a, 0, 6.2832); g.fill(); }
  g.restore();
}
// flettet tau: tykke kordeler på skrå med lys rygg, tynne tråder og mørke kanter
export function paintRope(g, y0, w, h, n = 12) {
  g.save(); g.beginPath(); g.rect(0, y0, w, h); g.clip(); g.fillStyle = '#7c5a2c'; g.fillRect(0, y0, w, h); const p = w / n; g.lineCap = 'round';
  for (let i = -2; i <= n + 1; i++) { const x = i * p; for (const [c, lw, d] of [['#e9d6aa', p * 0.78, 0], ['rgba(255,248,222,.75)', p * 0.2, -p * 0.12], ['rgba(110,74,30,.45)', 0.9, p * 0.14], ['rgba(110,74,30,.35)', 0.9, p * 0.28]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x + d, y0 + h + 2); g.bezierCurveTo(x + d + p * 0.35, y0 + h * 0.6, x + d + p * 0.85, y0 + h * 0.4, x + d + p * 1.2, y0 - 2); g.stroke(); } }
  g.fillStyle = 'rgba(50,32,10,.32)'; g.fillRect(0, y0, w, h * 0.12); g.fillRect(0, y0 + h * 0.88, w, h * 0.12); g.restore();
}
export function paintAtlas(g) {
  const r = rng(hashStr('r372-atlas')); g.fillStyle = '#ffffff'; g.fillRect(0, 0, AT, AT);
  for (let i = 0; i < 4; i++) paintBoard(g, i * 64, AT, 64, r, { knots: 1 + (i % 2), joint: true, ax: 2 });
  paintBoard(g, BAND.wood[0], AT, BAND.wood[1], r, { knots: 2, nails: false }); paintSteel(g, BAND.steel[0], AT, BAND.steel[1], r, { rivets: 5, ax: 2 });
  paintTread(g, BAND.steelTop[0], AT, BAND.steelTop[1], 24, 8); paintRope(g, BAND.rope[0], AT, BAND.rope[1], 10);
}
export function atlasTexture(THREE, make, low = false) {
  const c = make(AT, AT); paintAtlas(c.getContext('2d')); let o = c;
  if (low) { o = make(AT / 2, AT / 2); o.getContext('2d').drawImage(c, 0, 0, AT / 2, AT / 2); }
  const t = new THREE.CanvasTexture(o); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// v0 og v1 for et bånd (teksturen er snudd: v = 1 øverst), litt innenfor kanten så nabobåndet ikke blør inn
const vv = ([y, h]) => `vec2(${((AT - y - h + 2) / AT).toFixed(5)}, ${((AT - y - 2) / AT).toFixed(5)})`;
// aT = (materiale, hvor langt inn på staven biten starter i enheter). UV regnes av bitens mål, så mønsteret aldri strekkes og går sammenhengende over bitene.
export function patchMaterial(mat, tex) {
  mat.map = tex; mat.customProgramCacheKey = () => 'r372-atlas';
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aT;\nvarying float vTR;').replace('#include <uv_vertex>', `#include <uv_vertex>
{
  vec3 q = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), an = abs(normal);
  float top = step(0.5, an.y), x = (an.x > 0.5 ? position.z * q.z * 0.25 : position.x * q.x) + aT.y, f = (top > 0.5 ? position.z : position.y) + 0.5;
  vec2 b; float tu;
  if (aT.x < 0.5) { b = top > 0.5 ? ${vv(BAND.woodTop)} : ${vv(BAND.wood)}; tu = ${TILE_U.wood.toFixed(1)}; vTR = 0.78; }
  else if (aT.x < 1.5) { b = top > 0.5 ? ${vv(BAND.steelTop)} : ${vv(BAND.steel)}; tu = ${TILE_U.steel.toFixed(1)}; vTR = 0.42; }
  else if (aT.x < 2.5) { b = ${vv(BAND.rope)}; tu = ${TILE_U.rope.toFixed(1)}; vTR = 0.92; }
  else { b = ${vv(BAND.plain)}; tu = 1.0; vTR = 0.7; }
  vMapUv = vec2(x / tu, mix(b.x, b.y, f));
}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTR;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vTR;');
  };
  return mat;
}
