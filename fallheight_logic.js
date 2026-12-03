// R214: tydeligere fallhøyde (ren logikk uten three; testes i node, test_fallhoyde.mjs). Tegningen og vignetten ligger i fallheight.js.
// Tre ting, alle uten ny geometri, tekstur, lyskilde eller skyggekart: (1) dybde: gulv og vegger under deg blir mørkere og får svak blå tåke jo lenger ned det er,
// (2) lett vindsus som vokser med høyden (egen lyd, ikke fallvinden), (3) en rolig mørk kant rundt bildet når du står helt ytterst på en høy kant.
// «Lett» er den rolige varianten (ingen kamerabevegelse, svak kant); «Full» er tydeligere. Kameraet beveges aldri her (R213 eier kameraet).
export const FH_VALUES = ['off', 'light', 'full'];
export const FH_STEPS = [['off', 'Av'], ['light', 'Lett'], ['full', 'Full']];
export const FH_DEFAULT = 'light';
export const FH_BUDGET = { calls: 0, tris: 0, textures: 0, meshes: 0, lights: 0 };   // alt skjer i fargen på eksisterende flater + ett DOM-element
export const FH_MIN_H = 2;                                                              // effekter først fra mer enn 2 enheter over gulvet
export const FH_K = { off: { depth: 0, wind: 0, edge: 0 }, light: { depth: 0.55, wind: 0.5, edge: 0.45 }, full: { depth: 1, wind: 1, edge: 1 } };
export const FH_EDGE_MAX = 0.42;                                                        // høyeste dekning for kantvignetten (full, ytterst på en kant)

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const normLevel = (v) => (FH_VALUES.includes(v) ? v : FH_DEFAULT);
// Enkel grafikk = av; Lav profil «På» (medium grafikk) gir høyst lett. Lyd og kant følger samme nivå.
export function effectiveLevel(setting, { gfxLow = false, lowOn = false } = {}) {
  const v = normLevel(setting); if (gfxLow) return 'off';
  return lowOn && v === 'full' ? 'light' : v;
}
export const logLine = (level) => `fallhoyde: ${level}`;

export const heightOver = (y, floorY) => Math.max(0, (+y || 0) - (+floorY || 0));
// 0 ved eller under FH_MIN_H, 1 fra ca. 14 enheter og oppover (jevn overgang)
export const depthFactor = (h) => smooth(FH_MIN_H, 14, h);
// vindsus (0..1 i lydkanalen, main gir ganger 0.05): bare når du står eller går, ikke på gulvet
export const windLevel = (h, level) => depthFactor(h) * (FH_K[level] || FH_K.off).wind;

// Øverste flate under (x, z) som ligger høyst maxY + 0.05; gulvet hvis ingen
export function surfaceBelow(boxes, x, z, maxY, floorY = 0) {
  let best = floorY;
  for (const b of boxes || []) {
    if (b.type === 'wall' || b.dyn || b.carried) continue;
    if (x < b.min[0] || x > b.max[0] || z < b.min[2] || z > b.max[2]) continue;
    const t = b.max[1]; if (t <= maxY + 0.05 && t > best) best = t;
  }
  return best;
}
const DIRS = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);
// Hvor langt ute på en høy kant står du? 0..1. Telles som antall av åtte retninger (0,9 enheter ut) der det er mer enn 2 enheter ned; tre eller flere gir 1.
// Står du på en flate hvor ingen retning har fall (midt på hylla), eller er under 2 enheter oppe, er svaret 0.
export function edgeProximity(boxes, x, y, z, floorY = 0, reach = 0.9, drop = FH_MIN_H) {
  if (heightOver(y, floorY) <= FH_MIN_H) return 0;
  let n = 0;
  for (const [dx, dz] of DIRS) { const s = surfaceBelow(boxes, x + dx * reach, z + dz * reach, y + 0.4, floorY); if (y - s > drop) n++; }
  return clamp(n / 3, 0, 1);
}
// vignettens dekning (0..1 opasitet) fra glattet kantverdi, høyde og nivå
export const edgeOpacity = (edge, h, level) => (FH_K[level] ? clamp(edge, 0, 1) * smooth(FH_MIN_H, 5, h) * FH_K[level].edge * FH_EDGE_MAX : 0);
// glatting mot mål (dt i sekunder; rate = 1/sekund)
export const approach = (cur, tgt, dt, rate = 4) => cur + (tgt - cur) * clamp(dt * rate, 0, 1);
