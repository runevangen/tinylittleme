// R250: solide staver i byggeren. Ren logikk (ingen DOM, kjøres i node: test_buildsolid.mjs).
// Årsak til «spaghetti» (målt på sted 8, Familie): (1) tre og stål har lav bøyestivhet i formtilpasningen i fysikken (alpha 0,12 i build_materials.js), så en stav kan bøye 10-40 grader under last uten å brekke;
// (2) R220 overdriver nedbøyningen i tegningen (standard 2×, opptil 4×) og tegner staven som en myk kurve gjennom alle kulene. Fysikken røres IKKE her (utfallet er uendret): i Familie begrenses bare den TEGNEDE bøyen.
// Hver stav (hver bit, også etter brudd) tegnes som en stiv stav med høyst `maxDeg` graders synlig knekk; resten av bøyen vises som varsel (farge mot gult og rødt, risting, knirk) i stedet for en bue.
// Tau er ikke stive og røres ikke (de henger slapt og trekker bare).
export const SOLID_DEF = Object.freeze({ maxDeg: 4, tint: true });
export const SOLID = { ...SOLID_DEF };
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
export function setSolidCfg(c = {}) {
  if (c.maxDeg !== undefined) SOLID.maxDeg = num(c.maxDeg, 0, 45, SOLID_DEF.maxDeg);
  if (c.tint !== undefined) SOLID.tint = !!c.tint;
  return SOLID;
}
export const resetSolidCfg = () => Object.assign(SOLID, SOLID_DEF);
export const isSoft = (type) => /^rod_(rope|cable|spring)_/.test(String(type || ''));

// sidelengs avvik (største) fra linja mellom første og siste punkt; len = linjas lengde
export function sagOf(pts) {
  const n = pts.length; if (n < 3) return { sag: 0, len: n === 2 ? Math.hypot(pts[1].u - pts[0].u, pts[1].v - pts[0].v) : 0 };
  const a = pts[0], b = pts[n - 1], dx = b.u - a.u, dy = b.v - a.v, L = Math.hypot(dx, dy); if (!(L > 1e-9)) return { sag: 0, len: 0 };
  let m = 0; for (const q of pts) m = Math.max(m, Math.abs((q.u - a.u) * dy - (q.v - a.v) * dx) / L);
  return { sag: m, len: L };
}
// synlig knekk (grader) ved midten for en stav med dette avviket: to like biter med vinkel 2·atan(2·sag/len)
export const bendDeg = (sag, len) => (len > 1e-9 ? (2 * Math.atan((2 * sag) / len) * 180) / Math.PI : 0);
// største avvik som gir maxDeg
export const sagAllowed = (len, maxDeg) => (len / 2) * Math.tan(((maxDeg * Math.PI) / 180) / 2);

// en rekke punkter tegnet med høyst maxDeg synlig knekk. Samme objekt tilbake når det allerede er rett nok (ingen kostnad).
export function straighten(pts, maxDeg = SOLID.maxDeg) {
  if (!(maxDeg >= 0) || !pts || pts.length < 3) return pts;
  const { sag, len } = sagOf(pts); if (!(sag > 1e-9)) return pts;
  const ok = sagAllowed(len, maxDeg); if (sag <= ok) return pts;
  const f = ok / sag, a = pts[0], b = pts[pts.length - 1], dx = (b.u - a.u) / len, dy = (b.v - a.v) / len;
  return pts.map((q) => { const t = (q.u - a.u) * dx + (q.v - a.v) * dy, nu = a.u + dx * t, nv = a.v + dy * t; return { u: nu + (q.u - nu) * f, v: nv + (q.v - nv) * f }; });
}
// stillingen slik den tegnes i Familie: hver bit av hver stiv stav er rett nok. k = 0 (maxDeg) gir helt rette staver.
export function solidPose(pose, maxDeg = SOLID.maxDeg) {
  if (!pose || !Array.isArray(pose.parts) || !(maxDeg >= 0)) return pose;
  let changed = false;
  const parts = pose.parts.map((p) => {
    if (p.kind !== 'chain' || isSoft(p.type) || !p.segs) return p;
    const segs = p.segs.map((s) => straighten(s, maxDeg)); if (segs.every((s, i) => s === p.segs[i])) return p;
    changed = true;
    const pts = p.segs.length === 1 ? segs[0] : straighten(p.pts, maxDeg);   // brukket stav: pts er hele kjeden, tegnes ikke; midtpunktet leses av merkene
    return { ...p, segs, pts };
  });
  return changed ? { ...pose, parts } : pose;
}

// varselfarge: fra stavens egen farge (w = 0) via gult til rødt (w = 1). Ren tallfunksjon.
const WSTOPS = [[0, null], [0.45, [255, 205, 50]], [1, [232, 44, 36]]];
export function warnRGB(base, w) {
  const k = Math.min(1, Math.max(0, Number.isFinite(w) ? w : 0)); if (!(k > 0)) return base;
  for (let i = 1; i < WSTOPS.length; i++) if (k <= WSTOPS[i][0] + 1e-9) {
    const [s0, a0] = WSTOPS[i - 1], [s1, b] = WSTOPS[i], a = a0 || base, f = (k - s0) / (s1 - s0);
    return a.map((v, j) => Math.round(v + (b[j] - v) * f));
  }
  return WSTOPS[WSTOPS.length - 1][1].slice();
}
const hexRGB = (hex) => { const n = parseInt(String(hex).replace('#', ''), 16) || 0; return [n >> 16, (n >> 8) & 255, n & 255]; };
export const warnCss = (hex, w) => `rgb(${warnRGB(hexRGB(hex), w).join(',')})`;
