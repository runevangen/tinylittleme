// R208: romlys (ren logikk uten three; testes i node, test_roomlight.mjs). Tegningen (en liten shader-utvidelse på vegg, gulv og tak) ligger i room_light.js.
// Tre svake effekter uten ny geometri, tekstur, lyskilde eller skyggekart: (1) varm/kald fargeforskjell fra vindussiden mot skyggesiden,
// (2) mørkere kant der vegg møter gulv, tak og hjørne, (3) rolige variasjoner i lysstyrke på store flater (ikke en gjentatt tekstur).
export const RL_VALUES = ['off', 'light', 'full'];
export const RL_STEPS = [['off', 'Av'], ['light', 'Lett'], ['full', 'Full']];
export const RL_DEFAULT = 'light';
export const RL_BUDGET = { calls: 0, tris: 0, textures: 0, meshes: 0, lights: 0 };   // alt skjer i fargen på eksisterende flater
export const RL_K = { off: 0, light: 0.6, full: 1 };                                   // styrke i skyggeren (0..1)

export const normLevel = (v) => (RL_VALUES.includes(v) ? v : RL_DEFAULT);
// Enkel grafikk = av; Lav profil «På» (medium grafikk) gir høyst lett
export function effectiveLevel(setting, { gfxLow = false, lowOn = false } = {}) {
  const v = normLevel(setting); if (gfxLow) return 'off';
  return lowOn && v === 'full' ? 'light' : v;
}
export function hashStr(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export const logLine = (level) => `romlys: ${level}`;

// Retningen lyset kommer fra (enhetsvektor i x/z): vektet snitt av vindusveggene; uten vinduer faller den tilbake på sola.
const WALL_DIR = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
export function lightDir(windows = [], sun = [28, 60, -24]) {
  let x = 0, z = 0;
  for (const w of windows || []) { const d = WALL_DIR[w.wall]; if (!d) continue; const wt = Math.max(1, +(w.size?.[0]) || 1); x += d[0] * wt; z += d[1] * wt; }
  let l = Math.hypot(x, z), fallback = false;
  if (l < 1e-6) { x = sun[0]; z = sun[2]; l = Math.hypot(x, z) || 1; fallback = true; }
  return { x: x / l, z: z / l, fallback };
}
// alt skyggeren trenger, deterministisk fra brett-id; rommet er fra LEVEL.room
export function lightParams(levelId, room = {}, windows = [], sun = [28, 60, -24], floorY = 0) {
  const x0 = Number.isFinite(room.x0) ? room.x0 : -50, x1 = Number.isFinite(room.x1) ? room.x1 : 50, z0 = Number.isFinite(room.z0) ? room.z0 : -50, z1 = Number.isFinite(room.z1) ? room.z1 : 50;
  const d = lightDir(windows, sun), H = Number.isFinite(room.height) ? room.height : 48;
  return { seed: (hashStr(String(levelId) + ':romlys') % 991) + 0.61, dir: [d.x, d.z], cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hx: Math.max(1, (x1 - x0) / 2), hz: Math.max(1, (z1 - z0) / 2), bounds: [x0, z0, x1, z1], height: H, floorY, windowed: !d.fallback };
}
// samme regning som skyggeren, for test: -1 (skyggesiden) .. +1 (vindussiden)
export function sideOf(p, x, z) { return Math.max(-1, Math.min(1, ((x - p.cx) / p.hx) * p.dir[0] + ((z - p.cz) / p.hz) * p.dir[1])); }
