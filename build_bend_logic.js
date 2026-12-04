// R220: synlig bøyning under last i byggeskjermen (PRØV) og peker på svakeste stang. Ren logikk (ingen DOM, kjøres i node: test_buildbend.mjs).
// Fysikken (build_phys.js) røres ikke: tegningen får en forsterket nedbøyning. Hvert punkt tegnes på hvilestedet + forsterkning × (virkelig forskyvning).
// Samme funksjon for alle punkter, så ledd som deles av to deler ligger fortsatt på samme sted. Store forskyvninger (deler som faller ved brudd) fases ut
// til 1×, så en bro som brister ikke «flyr». I verdenen (build.js liveStep) brukes samme faktor på nedbøyningen, slik at figuren står på det som tegnes.
export const BEND_MIN = 1, BEND_MAX = 4, BEND_DEF = 2;   // 1× = som før R220
export const BEND_FULL = 0.5, BEND_NONE = 1.5;            // forskyvning (enheter) der forsterkningen begynner å avta / er borte
export const WEAK_MIN = 0.3;                              // under denne belastningen (andel av brudd) sies det ikke noe om «svakest»

export const bendOf = (v) => (Number.isFinite(+v) && +v >= BEND_MIN ? Math.min(BEND_MAX, +v) : v === 0 || v === '0' ? BEND_MIN : BEND_DEF);

// effektiv forsterkning ved forskyvning d
export function kEff(k, d) {
  if (!(k > 1) || !(d > 0)) return 1;
  const f = d <= BEND_FULL ? 1 : d >= BEND_NONE ? 0 : 1 - (d - BEND_FULL) / (BEND_NONE - BEND_FULL);
  return 1 + (k - 1) * f;
}
// ett punkt: rest = hvilested, cur = nå
export function ampPt(rest, cur, k) {
  if (!rest || !cur) return cur;
  const du = cur.u - rest.u, dv = cur.v - rest.v, m = Math.hypot(du, dv), e = kEff(k, m);
  return e === 1 ? { u: cur.u, v: cur.v } : { u: rest.u + du * e, v: rest.v + dv * e };
}

// hvilestedene (kopi av første pose i en prøve)
export function captureRest(pose) {
  const parts = new Map(), links = new Map();
  for (const p of pose.parts || []) parts.set(p.id, { kind: p.kind, u: p.u, v: p.v, segs: p.segs ? p.segs.map((s) => s.map((q) => ({ u: q.u, v: q.v }))) : null, pts: (p.pts || []).map((q) => ({ u: q.u, v: q.v })) });
  for (const l of pose.links || []) links.set(l.id, { a: { ...l.a }, b: { ...l.b }, ...(l.w ? { w: { ...l.w } } : {}) });
  return { parts, links };
}
// ny pose med forsterket nedbøyning. k <= 1 gir samme objekt (ingen kostnad).
export function bendPose(pose, rest, k) {
  if (!(k > 1) || !rest || !pose) return pose;
  const ampAll = [];
  const parts = pose.parts.map((p) => {
    const r = rest.parts.get(p.id); if (!r) return p;
    if (p.kind === 'chain' && r.segs && r.segs.length === p.segs.length && r.segs.every((s, i) => s.length === p.segs[i].length)) {
      const segs = p.segs.map((s, i) => s.map((q, j) => ampPt(r.segs[i][j], q, k)));
      for (const s of segs) for (const q of s) ampAll.push(q);
      return { ...p, segs, pts: p.pts.map((q, i) => (r.pts[i] ? ampPt(r.pts[i], q, k) : q)) };
    }
    if (r.u === undefined || p.u === undefined) return p;
    const c = ampPt({ u: r.u, v: r.v }, { u: p.u, v: p.v }, k), du = c.u - p.u, dv = c.v - p.v;   // kloss: hele delen flyttes med forskyvningen av midten
    return { ...p, u: c.u, v: c.v, pts: p.pts.map((q) => ({ u: q.u + du, v: q.v + dv })) };
  });
  const links = pose.links.map((l) => { const r = rest.links.get(l.id); return r ? { ...l, a: ampPt(r.a, l.a, k), b: ampPt(r.b, l.b, k), ...(l.w && r.w ? { w: ampPt(r.w, l.w, k) } : {}) } : l; });
  return { ...pose, parts, links, figure: sagFigure(pose.figure, ampAll, parts, pose, k) };
}
// lasten følger dekket: flyttes med forskjellen mellom tegnet og virkelig dekke rett under (nærmeste punkt i u)
function sagFigure(fig, amp, parts, pose, k) {
  if (!fig) return fig;
  let best = null, bd = 1.6;
  const raw = [];
  for (const p of pose.parts) if (p.kind === 'chain') for (const s of p.segs) for (const q of s) raw.push(q);
  for (let i = 0; i < raw.length && i < amp.length; i++) {
    const q = raw[i], d = Math.abs(q.u - fig.u); if (d < bd && q.v <= fig.v + 0.8) { bd = d; best = i; }
  }
  if (best == null) return fig;
  return { ...fig, u: fig.u + (amp[best].u - raw[best].u), v: fig.v + (amp[best].v - raw[best].v) };
}

// mest belastede stang: loads = Map(id -> { r, kind, broken }) fra grid_stress.loadsNow. Gir { id, r } eller null
export function weakest(loads) {
  let best = null;
  for (const [id, x] of loads || []) { if (!x || !(x.r > 0)) continue; if (!best || x.r > best.r + 1e-9 || (Math.abs(x.r - best.r) <= 1e-9 && id < best.id)) best = { id, r: x.r }; }
  return best;
}
export const showWeak = (w) => !!w && w.r >= WEAK_MIN;
// grønn -> gul -> rød etter belastning r (0..1, brudd = 1)
const STOPS = [[0, [86, 196, 100]], [0.55, [255, 214, 50]], [1, [226, 48, 40]]];
export function weakRGB(r) {
  const k = Math.min(1, Math.max(0, Number.isFinite(r) ? r : 0));
  for (let i = 1; i < STOPS.length; i++) if (k <= STOPS[i][0] + 1e-9) { const [s0, a] = STOPS[i - 1], [s1, b] = STOPS[i], f = (k - s0) / (s1 - s0); return a.map((v, j) => Math.round(v + (b[j] - v) * f)); }
  return STOPS[STOPS.length - 1][1].slice();
}
export const weakCss = (r) => `rgb(${weakRGB(r).join(',')})`;
