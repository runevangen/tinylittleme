// R375 (fra Rune): tiny opp en bratt bro. Før: samme bøy uansett bratthet, så han lå vannrett over planken, og hendene traff den ikke.
// Nå: opp til ca. 45° går han framoverbøyd med tunge skritt og hendene på lårene; brattere setter han hender og føtter på planken og flytter dem én om gangen.
// Takten er den samme som i klatringen (climb_ik_logic.js): et punkt står stille på planken mens kroppen går forbi. Bare tegning: fysikken røres ikke.
// Planet: t = oppover langs planken, n = ut fra planken, S = figurens +x. Lengder i figurens egne mål (ganges med k = skalaen).
import { createClimbIk, solve2 } from './climb_ik_logic.js';

export const SLOPE = {
  from: 9, handFrom: 18, handTo: 28,    // grader: her begynner han å lene seg, og her havner hendene på lårene
  climb0: 38, climb1: 44,               // grader: overgangen fra framoverbøyd gange til hender og føtter på planken
  off: [0, 0.5, 0.62, 0.12],
  walk: { foot: 0.03, footD: 0.6, cyc: 0.42, hip: 0.455, hipSin: 0.13, fwd: 0.03, lean: 0.12, leanK: 0.72 },
  crawl: { foot: -0.17, footD: 0.45, hand: 0.262, handD: 0.55, cyc: 0.42, hip: 0.262, hipSteep: 0.02, nose: -0.05 },   // nose: overkroppen peker litt ned mot planken (radianer), så hendene når fram
  ankle: 0.036, wrist: 0.034, heel: 0.45,   // ankel og håndledd over planken, og hvor mye hælen løftes når han er på alle fire
  inT: 0.16, outT: 0.2, angV: 9,
};
const D = 180 / Math.PI, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
// 0 = framoverbøyd gange, 1 = hender og føtter på planken. a = helningen oppover (radianer)
export const climbShare = (a) => sm((a * D - SLOPE.climb0) / (SLOPE.climb1 - SLOPE.climb0));
export const thighShare = (a) => sm((a * D - SLOPE.handFrom) / (SLOPE.handTo - SLOPE.handFrom));
// kroppen for helningen a: hofta (fram og opp fra føttene) og hvor mye overkroppen lener seg fram fra loddrett
export function slopeBody(a, out = {}) {
  const c = climbShare(a), s = Math.sin(a), q = Math.cos(a), W = SLOPE.walk, C = SLOPE.crawl, hn = C.hip - C.hipSteep * cl((a * D - 50) / 25);
  out.c = c; out.z = mix(W.fwd, -hn * s, c); out.y = mix(W.hip - W.hipSin * s, hn * q, c); out.lean = mix(W.lean + W.leanK * a, Math.max(0, Math.PI / 2 - a - C.nose), c); return out;
}

export function createSlopeView(THREE, hero, RIG) {
  const K = { cycleV: 0.42, cycleS: 0.42, hand: { s: 0.13, y: 0.262, duty: 0.55 }, foot: { s: 0.075, y: 0, duty: 0.6 }, off: SLOPE.off, liftHand: 0.07, liftFoot: 0.06, settle: 0.18, maxHand: 0.2, maxFoot: 0.24, restAfter: 0.6, restEvery: 2.4 };
  const ik = createClimbIk(K), V = () => new THREE.Vector3(), t = V(), n = V(), S = V(), T = V(), B = V(), X = V(), Y = V(), Z = V(), FZ = V(), KN = V(), TH = V(), NT = V(), inv = new THREE.Matrix4(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), pq = new THREE.Quaternion(), xa = new THREE.Vector3(1, 0, 0);
  const sol = { u: [0, 0, 0], v: [0, 0, 0], p: [0, 0, 0], bend: 0, miss: 0 }, ta = [0, 0, 0], ba = [0, 0, 0], wall = { s0: -9, s1: 9, top: Infinity }, bd = {}, L4 = [hero.legL, hero.legR, hero.armL, hero.armR], idx = [2, 3, 0, 1];
  let w = 0, a = 0, y = 0, px = null, py = 0;
  const out = { w: 0, c: 0, a: 0, miss: 0, st: ik.st, pts: [V(), V(), V(), V()] };   // pts: der hvert lem skal treffe (til tester): venstre hånd, høyre hånd, venstre fot, høyre fot
  const reset = () => { ik.stop(); w = 0; px = null; out.w = out.c = 0; };
  // P = føttene [x, y, z] i verden, dir = gangretning (±1 langs x), ang = helningen oppover (radianer), on = i en bakke, top(x) = høyden på planken i verden (eller null)
  function frame(P, dt, { on = false, ang = 0, dir = 1, top = null, scale = 1 } = {}) {
    on = on && ang * D > SLOPE.from;
    if (on && w <= 0) { a = ang; ik.stop(); px = null; }
    if (on) a += (ang - a) * (1 - Math.exp(-SLOPE.angV * dt));
    w = cl(w + (on ? dt / SLOPE.inT : -dt / SLOPE.outT)); out.w = w; out.miss = 0; if (w <= 0) { out.c = 0; px = null; ik.stop(); return out; }
    const e = sm(w), k = RIG * scale, d = dir < 0 ? -1 : 1, W = SLOPE.walk, C = SLOPE.crawl, si = Math.sin(a), co = Math.cos(a); slopeBody(a, bd); const c = bd.c; out.c = c * e; out.a = a;
    t.set(d * co, si, 0); n.set(-d * si, co, 0); S.set(0, 0, -d);
    K.foot.y = mix(W.foot, C.foot, c) * k; K.foot.duty = mix(W.footD, C.footD, c); K.hand.y = C.hand * k; K.cycleV = K.cycleS = mix(W.cyc, C.cyc, c) * k; K.foot.s = mix(0.07, 0.1, c) * k; K.hand.s = 0.15 * k;
    const dy = px === null ? 0 : (P[0] - px) * t.x + (P[1] - py) * t.y; px = P[0]; py = P[1]; y += dy; ik.step(dt, { s: 0, y }, wall, 0, dy);
    // kroppen: hofta og leningen etter bratthet; et lite drag og vri i takt
    const B0 = hero.body, hy = mix(B0.position.y, bd.y, e), hz = mix(B0.position.z, bd.z, e), st = ik.st;
    B0.position.y = hy; B0.position.z = hz; B0.position.x = mix(B0.position.x, st.shift * 0.018, e); B0.rotation.x = mix(B0.rotation.x, bd.lean, e); B0.rotation.y = mix(B0.rotation.y, 0, e); B0.rotation.z = mix(B0.rotation.z, st.shift * 0.05, e);
    hero.chest.rotation.x = mix(hero.chest.rotation.x, 0.06 * (1 - c), e); hero.chest.rotation.y = mix(hero.chest.rotation.y, st.reach * 0.14 * c, e); hero.head.rotation.x = mix(hero.head.rotation.x, -bd.lean * 0.7, e);
    for (const l of [hero.legL, hero.legR]) { l.top.position.y = hy; l.top.position.z = hz; }
    hero.root.updateWorldMatrix(true, false); hero.body.updateWorldMatrix(true, false); hero.chest.updateWorldMatrix(true, false);
    const t0 = top ? top(P[0]) : null, th = thighShare(a) * (1 - c);
    for (let j = 0; j < 4; j++) {   // føttene først (hendene på lårene følger dem)
      const L = L4[j], i = idx[j], l = st.limbs[i], arm = j > 1, side = l.side, we = arm ? e * Math.max(th, c) : e; if (we <= 0) continue;
      const F = T.set(P[0], P[1], P[2]).addScaledVector(t, l.y - y).addScaledVector(S, l.s);
      if (t0 !== null) { const h = top(F.x); if (h !== null && Math.abs(h - t0 + P[1] - F.y) < 0.35) F.y = h - t0 + P[1]; }   // knute eller hylle: på det han faktisk står på
      out.pts[i].copy(F);
      if (arm) {
        F.addScaledVector(n, l.o + SLOPE.wrist * k).addScaledVector(t, -0.04 * k);
        if (th > 0) { const G = L4[j - 2]; G.top.updateWorldMatrix(false, false); G.mid.updateWorldMatrix(false, false); KN.setFromMatrixPosition(G.mid.matrixWorld); X.setFromMatrixPosition(G.top.matrixWorld); TH.subVectors(KN, X).normalize(); KN.lerp(X, 0.4); KN.addScaledVector(S, side * 0.012 * k); KN.addScaledVector(NT.set(-TH.y * d, TH.x * d, 0).normalize(), 0.075 * k); F.lerp(KN, th / Math.max(1e-6, th + c)); }
      } else {
        const back = cl(((y - l.y) + K.foot.y) / (0.3 * k)) * (1 - c), hl = SLOPE.heel * c + 0.75 * back * back + (l.on ? 0 : 0.35 * Math.sin(Math.PI * l.u)); FZ.copy(t).multiplyScalar(Math.cos(hl)).addScaledVector(n, -Math.sin(hl)).addScaledVector(S, side * 0.18).normalize();
        F.addScaledVector(n, l.o + SLOPE.ankle * k).addScaledVector(t, 0.09 * k).addScaledVector(FZ, -0.09 * k);   // hælen løftes rundt tåballen
      }
      const par = L.top.parent; inv.copy(par.matrixWorld).invert(); F.applyMatrix4(inv).sub(L.top.position); ta[0] = F.x; ta[1] = F.y; ta[2] = F.z;
      if (arm) B.copy(S).multiplyScalar(side * 0.9).addScaledVector(t, -0.35).addScaledVector(n, 0.4); else B.copy(S).multiplyScalar(side * mix(0.12, 0.45, c)).addScaledVector(t, 1).addScaledVector(n, 0.35);
      B.transformDirection(inv); ba[0] = B.x; ba[1] = B.y; ba[2] = B.z; solve2(sol, ta, ba, L.l1, L.l2); l.miss = sol.miss; if (sol.miss > out.miss && (!arm || c > 0.99)) out.miss = sol.miss;
      Y.set(-sol.u[0], -sol.u[1], -sol.u[2]); Z.set(sol.p[0], sol.p[1], sol.p[2]); if (arm) Z.negate(); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z);
      q.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); L.top.quaternion.slerp(q, we); q.setFromAxisAngle(xa, arm ? -sol.bend : sol.bend); L.mid.quaternion.slerp(q, we);
      L.top.updateWorldMatrix(false, false); L.mid.updateWorldMatrix(false, false); L.mid.matrixWorld.decompose(X, pq, Y); pq.invert();
      if (arm) {   // flat hånd med fingrene oppover planken; på låret peker de framover og ned
        const f = th / Math.max(1e-6, th + c); Y.copy(t).multiplyScalar(-1).addScaledVector(n, 0.12); if (f > 0) Y.lerp(KN.copy(TH).multiplyScalar(-1), f); Y.normalize(); X.copy(n); if (f > 0) X.lerp(NT, f); X.multiplyScalar(side); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y);
      } else { Z.copy(FZ); Y.copy(n).addScaledVector(Z, -n.dot(Z)).normalize(); X.crossVectors(Y, Z); }
      q.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); q2.copy(pq).multiply(q); (arm ? L.hand : L.footG).quaternion.slerp(q2, we);
      if (arm) { const g = 0.18 * -side; L.fingers.rotation.z = mix(L.fingers.rotation.z, g, we); L.tips.rotation.z = mix(L.tips.rotation.z, g, we); }
    }
    return out;
  }
  return { frame, reset, out };
}
