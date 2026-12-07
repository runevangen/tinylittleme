// R237: poeng for effektiv bygging (Vanskelig-serien i Byggeskolen). Ren logikk (ingen DOM, ingen three.js, kjøres i node: test_buildeff.mjs).
// Et sted med stavbudsjett (`stage.maxRods`) belønner ikke bare at broen holder, men at den er effektiv: få staver og lav belastning.
//   poeng = grunn (bestått) + stjerner (kostnad) + staver spart (mot stavbudsjettet) + lav belastning (største belastning i prøven, 0..1)
// Beste poeng per sted ligger i `tlm.geff` = { brett: { sted: poeng } } (store.get/set som grid_stage.js).
export const EFF = { base: 100, perStar: 40, perRod: 15, strain: 40, key: 'tlm.geff' };

const clamp01 = (x) => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0);
// har stedet poeng? (bare steder med stavbudsjett)
export const hasEff = (stage) => !!stage && Number.isInteger(stage.maxRods) && stage.maxRods > 0;
// { points, base, star, rods, strain }: stars 1..3, rods = brukte staver, peak = største belastning 0..1 (null/ukjent = ingen belastningspoeng)
export function effScore({ stars, rods, maxRods, peak }) {
  const st = Math.min(3, Math.max(1, Math.round(stars) || 1)), used = Math.max(0, Math.round(rods) || 0), cap = Math.max(0, Math.round(maxRods) || 0);
  const star = (st - 1) * EFF.perStar, spare = cap ? Math.max(0, cap - used) * EFF.perRod : 0, strain = peak === null || peak === undefined || !Number.isFinite(peak) ? 0 : Math.round(EFF.strain * (1 - clamp01(peak)));
  return { points: EFF.base + star + spare + strain, base: EFF.base, star, rods: spare, strain, spare: cap ? Math.max(0, cap - used) : 0 };
}
// høyeste mulige poeng (alle tre stjerner, bare én stav, ingen belastning): til visning og test
export const effMax = (maxRods) => EFF.base + 2 * EFF.perStar + Math.max(0, maxRods - 1) * EFF.perRod + EFF.strain;

// ---------- lagring (tåler ødelagt data) ----------
const rootOf = (st) => { let o = null; try { o = st.get(EFF.key, {}); } catch { /* ingen lagring */ } return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; };
export function effBest(st, levelId, siteId) { const v = rootOf(st)[levelId]?.[siteId]; return Number.isFinite(v) && v > 0 ? v : 0; }
// legger inn poengene; { best, first, improved } (improved = ny beste; first = første poeng på stedet)
export function effRecord(st, levelId, siteId, points) {
  const old = effBest(st, levelId, siteId), pts = Math.round(points); if (!levelId || typeof siteId !== 'string' || !(pts > 0)) return { best: old, first: false, improved: false };
  if (pts <= old) return { best: old, first: false, improved: false };
  const root = rootOf(st), lv = root[levelId] && typeof root[levelId] === 'object' && !Array.isArray(root[levelId]) ? root[levelId] : {}; lv[siteId] = pts; root[levelId] = lv;
  try { st.set(EFF.key, root); } catch { /* ingen lagring */ }
  return { best: pts, first: old === 0, improved: true };
}
export function effClear(st, levelId) { const root = rootOf(st); if (!root[levelId]) return false; delete root[levelId]; try { st.set(EFF.key, root); } catch { /* */ } return true; }
