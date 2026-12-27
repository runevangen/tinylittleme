// R389 (Fra tester: Rune, v2.479): brofilmen i PRØV var slitsom (mye bevegelse, nærbilder, bytter). Rolig brofilm: ett bilde rett fra siden på god
// avstand som glir med tiny hele veien. Ingen bytter, nærbilder, bilder nedenfra eller sakte film. Trollmannen kommer inn i det samme bildet:
// bildet trekker seg litt ut, og følger stjernen rolig tilbake til start. Ren logikk (ingen DOM, ingen three.js; testes i test_r389.mjs).
// Samme grensesnitt som createCine3d (build_cine3d_logic.js), så build_cine3d_view.js kan bruke begge. Filmen fra før velges i ⚙ (tlm.calmfilm av).
import { CINE3D, safeCam } from './build_cine3d_logic.js';
import { smoothDamp } from './build_c3smooth_logic.js';
import { WIZ, quint } from './build_wizard_logic.js';

export const CALMFILM_DEF = Object.freeze({
  on: true,
  fov: 40,          // smal vinkel på god avstand: lite perspektiv, rolig bilde
  view: 5.2,        // så mye (enheter) av broen vises i bredden der tiny går (stående); han er ca. 1 høy
  viewH: 5.6,       // … og minst så mye i høyden (liggende skjerm)
  min: 8, max: 24,  // avstand til broen (enheter)
  up: 0.16,         // litt ovenfra: så mye (av avstanden) over dekket
  look: 0.7,        // blikkpunktet over føttene
  lead: 0.35,       // litt foran ham i gangretningen
  tX: 0.55, tY: 0.9, tD: 1.1,   // hvor rolig bildet følger (s): langs broen, i høyden, avstanden
  tFall: 0.45,      // faller han, følger høyden litt raskere
  dead: 0.35,       // små høydeendringer (broen som fjærer, hopp) flytter ikke bildet
  wizPad: 1.3, wizMax: 1.45,    // trollmannen i samme bilde: luft rundt, og høyst så mye lenger unna
});
export const CALMFILM = { ...CALMFILM_DEF };
export function setCalmFilm(c = {}) { if (c.on !== undefined) CALMFILM.on = !!c.on; return CALMFILM; }

const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, io = (x) => { const t = cl(x, 0, 1); return t * t * (3 - 2 * t); };
const ok3 = (p) => Array.isArray(p) && p.length >= 3 && p.every(Number.isFinite), sd = (c, t, v, i, T, dt) => (dt > 0 ? smoothDamp(c, t, v, i, T, dt) : c);
// avstanden som viser w × h enheter der tiny går
export function calmDist(aspect, w = CALMFILM.view, h = CALMFILM.viewH) { const tn = Math.tan((CALMFILM.fov * Math.PI) / 360); return cl(Math.max(w / (2 * tn * Math.max(0.3, aspect)), h / (2 * tn)), CALMFILM.min, CALMFILM.max); }

export function createCalmCine({ dir = 1, env = {} } = {}) {
  const D = dir < 0 ? -1 : 1, O = CALMFILM, asp = env.aspect || 0.46, tn = Math.tan((O.fov * Math.PI) / 360), sz = env.site?.z || 0, hd = (env.site?.d ?? 4) / 2;
  const v = [0, 0, 0, 0, 0], st = { phase: 'in', pt: 0, k: 0, x: null, y: 0, d: calmDist(asp), yT: 0, fig: null, cur: null, taken: null, take: null, trip: null, runs: 1, maxStep: 0 };
  const view = () => (st.cur && st.phase !== 'off' ? { pos: st.cur.pos.slice(), look: st.cur.look.slice(), fov: st.cur.fov, k: st.k, phase: st.phase, shot: st.taken ? 'spiller' : 'side', cut: false, hard: false, why: '', sw: false, side: st.cur.pos[2] >= sz ? 1 : -1, vr: 0 } : null);
  // fri plass foran broen: et møbel eller en vegg i veien gir kortere avstand (sjekkes langs hele turen med en gang, så avstanden ikke endrer seg underveis)
  const room = { ...env, site: null, span: null }; let dMax = O.max * O.wizMax;
  { const s = env.span; if (s) for (let i = 0; i <= 8; i++) { const x = lerp(s.x0 - 2, s.x1 + 2, i / 8), L = [x, s.y + O.look, sz], p = safeCam([x, L[1] + O.up * dMax, sz + hd + dMax], L, room); dMax = Math.min(dMax, Math.max(CINE3D.minDist, p[2] - sz - hd)); } }
  const place = () => { const d = Math.min(st.d, dMax), L = [st.x, st.y + O.look, sz], p = safeCam([st.x, L[1] + O.up * d, sz + hd + d], L, room); st.cur = { pos: p, look: L, fov: O.fov }; };
  // reisen tilbake til start i takt med stjernen: ett steg, gir plassen langs broen (samme fart inn, i ro ut)
  const ride = (q, dt) => { q.t = Math.min(WIZ.fly, q.t + dt); return quint(q.x, q.v, q.tx, q.t / WIZ.fly, WIZ.fly); };
  function step(dt, { fig = null, xf = null, wiz = false, wizAt = null, fell = false } = {}) {
    dt = cl(Number.isFinite(dt) ? dt : 0, 0, 0.1); st.pt += dt;
    if (st.phase === 'in') { st.k = io(st.pt / CINE3D.inDur); if (st.pt >= CINE3D.inDur) { st.phase = 'run'; st.k = 1; } }
    else if (st.phase === 'out') { st.k = st.k0 * (1 - io(st.pt / CINE3D.outDur)); if (st.pt >= CINE3D.outDur) { st.phase = 'off'; st.k = 0; } return view(); }
    else if (st.phase === 'off') return null;
    if (!ok3(fig)) return view();
    st.fig = fig;
    if (st.taken) {   // spilleren styrer: bue rundt tiny (dra) og avstand (klyp), som i filmen fra før
      const T = st.take, H = CINE3D.head * 0.7, c = Math.cos(T.pitch), q = st.trip; for (let i = q ? 1 : 0; i < 3; i++) T.f[i] = sd(T.f[i], fig[i], T.v, i, O.tX, dt);
      if (Math.abs(T.vd) > 1e-3) { T.dist = cl(T.dist + T.vd * dt, CINE3D.takeMin, CINE3D.takeMax); T.vd *= Math.exp(-3 * dt); }   // avstanden var på vei et sted: ebber ut
      if (q) { const a = T.f[0]; T.f[0] = ride(q, dt); if (dt > 0) T.v[0] = (T.f[0] - a) / dt; if (q.t >= WIZ.fly) st.trip = null; }   // tar over midt i reisen: bildet følger stjernen ferdig
      const L = [T.f[0], T.f[1] + H, T.f[2]]; st.cur = { pos: safeCam([L[0] + Math.sin(T.yaw) * c * T.dist, L[1] + Math.sin(T.pitch) * T.dist, L[2] + Math.cos(T.yaw) * c * T.dist], L, env), look: L, fov: lerp(st.cur.fov, CINE3D.fov, 1 - Math.exp(-4 * dt)) }; return view();
    }
    let tx = fig[0] + D * O.lead, ty = fig[1], td = calmDist(asp);
    if (xf && ok3(xf.star) && ok3(xf.to) && st.x !== null) {   // ett glid i takt med stjernen: samme tid som den flyr, fra farten bildet alt har, og i ro ved start
      if (!st.trip) st.trip = { x: st.x, v: v[0], t: 0, tx: xf.to[0] + D * O.lead };
      tx = st.trip.tx; ty = xf.to[1]; td *= O.wizMax;
    } else if (wiz && ok3(wizAt)) {
      st.trip = null; tx = (fig[0] + wizAt[0]) / 2; td = cl((Math.abs(wizAt[0] - fig[0]) / 2 + O.wizPad) / (tn * asp), td, td * O.wizMax);   // begge i bildet
    } else st.trip = null;
    td = Math.min(td, dMax);
    if (st.x === null) { st.x = tx; st.y = st.yT = ty; st.d = td; place(); return view(); }
    if (Math.abs(ty - st.yT) > O.dead) st.yT = ty - Math.sign(ty - st.yT) * O.dead;   // ligger stille til han er utenfor
    const p = st.cur.pos, q = st.trip; if (q) { const a = st.x; st.x = ride(q, dt); if (dt > 0) v[0] = (st.x - a) / dt; } else st.x = sd(st.x, tx, v, 0, O.tX, dt);
    st.y = sd(st.y, st.yT, v, 1, fell || st.yT < st.y - 1 ? O.tFall : O.tY, dt); st.d = sd(st.d, td, v, 2, O.tD, dt); place();
    st.maxStep = Math.max(st.maxStep, Math.hypot(st.cur.pos[0] - p[0], st.cur.pos[1] - p[1], st.cur.pos[2] - p[2])); return view();
  }
  function finish() { if (st.phase === 'out' || st.phase === 'off') return false; if (!(st.k > 1e-3) || !st.cur) { st.phase = 'off'; st.k = 0; return true; } st.k0 = st.k; st.phase = 'out'; st.pt = 0; return true; }
  function take(kind, fig) {
    if (st.taken || !st.cur || st.phase === 'off' || st.phase === 'out') return false; const f = ok3(fig) ? fig : st.fig || st.cur.look, c = st.cur.pos, H = CINE3D.head * 0.7, L = st.cur.look, w = [c[0] - L[0], c[1] - L[1], c[2] - L[2]], d = Math.hypot(...w) || 5;
    st.taken = kind || 'dra'; st.take = { yaw: Math.atan2(w[0], w[2]), pitch: cl(Math.asin(cl(w[1] / d, -1, 1)), -0.15, 1.2), dist: cl(d, CINE3D.takeMin, CINE3D.takeMax), v: [v[0], v[1], 0], vd: v[2], f: [L[0], L[1] - H, L[2]] }; st.fig = f; return true;
  }
  return {
    step, finish, take, first: 'side', run: () => { if (st.phase === 'off' || st.phase === 'out') return false; st.runs++; return true; }, stop: () => { st.phase = 'off'; st.k = 0; },
    orbit: (dx, dy) => { if (!st.taken) return; st.take.yaw -= (dx || 0) * CINE3D.takeRot; st.take.pitch = cl(st.take.pitch + (dy || 0) * CINE3D.takePitch, -0.15, 1.2); }, zoom: (f) => { if (st.taken && f > 0) st.take.dist = cl(st.take.dist / f, CINE3D.takeMin, CINE3D.takeMax); },
    get phase() { return st.phase; }, get k() { return st.k; }, get shot() { return 'side'; }, get list() { return ['side']; }, get taken() { return st.taken; }, get slows() { return 0; }, get sight() { return { variant: 0, shot: 0, blind: 0 }; },
    cuts: 0, planCuts: 0, glides: 0, gSnaps: 0, arcs: 0, roundGlides: 0, catches: 0, sightCuts: 0, tempo: 1, leaving: false, calm: true, get maxStep() { return st.maxStep; }, get runs() { return st.runs; }, get active() { return st.phase === 'in' || st.phase === 'run'; },
  };
}
