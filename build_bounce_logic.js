// R339: Brobygging 2.0 del 1: broen står i verdenen etter bestått PRØV (R26, commitWorld i build.js), og ryker den mens tiny går over den
// i verdenen (live-vekt, R49b; ikke i PRØV), hopper tiny tilbake til kanten han kom fra, og broen settes opp igjen som før han gikk. Ingen straff.
// Ren logikk (ingen DOM, ingen three.js, testes i node: test_bounce.mjs). build.js starter hoppet og setter opp broen; main.js lar hoppet styre figuren.
//
// Vakta (createBounceWatch/bounceFeed) husker hvor figuren sist sto på fast grunn som ikke er bygd (sokkelen, gulvet, en hylle):
// det er «kanten han kom fra». Står han på en bygd del, flyttes ikke punktet, så det er kanten før broen, uansett hvor langt ut han har gått.

export const BOUNCE = {
  back: 0.35,     // hvor langt (enheter) bort fra broen landingspunktet flyttes, hvis det fortsatt er fast grunn der (så han ikke lander helt ytterst på kanten)
  peak: 1.1,      // hoppets toppunkt over det høyeste av start og landing (enheter)
  durMin: 0.5,    // hoppets varighet (s): kort når kanten er nær, lengre når han var langt ute på broen
  durMax: 0.95,
  perUnit: 0.035, // ekstra tid per enhet avstand
  tol: 0.15,      // hvor nær toppen av en boks landingspunktet må være for å regnes som fast grunn
  maxAge: 30,     // eldre enn dette (s) uten fast grunn: ikke hopp (figuren har vært borte fra kanten lenge, f.eks. fløyet)
};
export const BOUNCE_SCOPES = ['lab', 'all'];
// R339 punkt 4: først i Byggeskolen (scope 'lab', standard); på de vanlige brettene bare når Rune ber om det (admin: 'all')
export const bounceOn = ({ on = true, lab = false, scope = 'lab' } = {}) => !!on && (scope === 'all' || !!lab);

export const createBounceWatch = () => ({ safe: null, age: 0, onBuilt: null });

// én gang per bilde: s = { onGround, built (id på bygget han står på, eller null), x, y, z, boxId? }, dt (s)
export function bounceFeed(w, s, dt = 0) {
  if (!w || !s) return w;
  w.age += Math.max(0, dt || 0);
  if (!s.onGround) return w;
  if (s.built) { w.onBuilt = s.built; return w; }
  w.safe = { x: s.x, y: s.y, z: s.z }; w.age = 0; w.onBuilt = null;
  return w;
}

// toppen av fast, ubygd grunn rett under (x, z) nær høyden y, eller null
export function groundTop(boxes, x, z, y, tol = BOUNCE.tol) {
  let best = null;
  for (const b of boxes || []) {
    if (!b || b.built || !b.min || !b.max || b.round) continue;
    if (x < b.min[0] || x > b.max[0] || z < b.min[2] || z > b.max[2]) continue;
    const t = b.max[1]; if (Math.abs(t - y) > tol) continue;
    if (best === null || t > best) best = t;
  }
  return best;
}

// hvor hopper han? Kanten han kom fra, flyttet `back` bort fra broen (bort fra stedets midte i x) hvis det fortsatt er fast grunn der.
// site = { x } (byggestedets midte i verden). null når det ikke finnes noe trygt punkt.
export function bounceTarget(w, site, boxes, cfg = BOUNCE) {
  if (!w || !w.safe || w.age > cfg.maxAge) return null;
  const s = w.safe, dir = site && Number.isFinite(site.x) ? Math.sign(s.x - site.x) || -1 : 0;
  if (dir && cfg.back > 0) {
    const x = s.x + dir * cfg.back, t = groundTop(boxes, x, s.z, s.y, cfg.tol);
    if (t !== null) return { x, y: t, z: s.z };
  }
  return { x: s.x, y: s.y, z: s.z };
}

// et hopp fra der han er til målet: en bue (parabel i høyden), jevn fart bortover
export function hopPlan(from, to, cfg = BOUNCE) {
  if (!from || !to) return null;
  const d = Math.hypot(to.x - from.x, to.z - from.z);
  const dur = Math.min(cfg.durMax, Math.max(cfg.durMin, cfg.durMin + d * cfg.perUnit));
  const top = Math.max(from.y, to.y) + cfg.peak;
  return { from: { ...from }, to: { ...to }, dur, top, t: 0, dist: d };
}

// posisjon i hoppet ved tiden t (0..dur). Høyden går gjennom from.y (t=0), top (midt i, omtrent) og to.y (t=dur), uten knekk.
export function hopAt(h, t) {
  const k = Math.min(1, Math.max(0, t / h.dur));
  const x = h.from.x + (h.to.x - h.from.x) * k, z = h.from.z + (h.to.z - h.from.z) * k;
  // kvadratisk Bézier i høyden med kontrollpunkt c slik at toppen blir `top`: y(k) = (1-k)²·a + 2k(1-k)·c + k²·b
  const a = h.from.y, b = h.to.y, c = 2 * h.top - (a + b) / 2;
  const y = (1 - k) * (1 - k) * a + 2 * k * (1 - k) * c + k * k * b;
  return { x, y, z, k, done: k >= 1 };
}

// ett steg: flytter tiden og gir posisjonen
export function hopStep(h, dt) {
  if (!h) return null;
  h.t = Math.min(h.dur, h.t + Math.max(0, dt || 0));
  return hopAt(h, h.t);
}

// loggtekst
export const bounceLine = (siteId, parts, h) => `R339 brudd i verden: ${siteId} (${parts.join(', ')}), tiny hopper tilbake til kanten (${h ? h.dist.toFixed(1) : '?'} enheter, ${h ? h.dur.toFixed(2) : '?'} s), broen settes opp igjen`;
