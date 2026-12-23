// R371: bøyer armer og bein på figuren dit klatringen sier (climb_ik_logic.js). Legges oppå stillingen fra poseHero med en myk vekt.
// Ingen nye objekter per bilde: vektorene gjenbrukes. Kjører bare mens han klatrer (og et øyeblikk etterpå).
import { createClimbIk, solve2, CK } from './climb_ik_logic.js';
export function createClimbView(THREE, hero, RIG) {
  const ik = createClimbIk(), V = () => new THREE.Vector3(), inv = new THREE.Matrix4(), m4 = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), N = V(), S = V(), T = V(), B = V(), FZ = V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), pq = new THREE.Quaternion();
  const sol = { u: [0, 0, 0], v: [0, 0, 0], p: [0, 0, 0], bend: 0, miss: 0 }, t = [0, 0, 0], b = [0, 0, 0], wall = { s0: 0, s1: 0, top: 0 };
  const parts = [hero.armL, hero.armR, hero.legL, hero.legR], xa = new THREE.Vector3(1, 0, 0);
  let w = 0, plane = 0, ax = 0, last = null;
  const out = { w: 0, st: ik.st, hold: [0, 0, 0, 0], miss: 0 };
  // p: spilleren, on: klatrer han (og er «Levende klatring» på)
  function frame(p, dt, on, scale = 1) {
    const c = on ? p.climb : null;
    if (c && c.box) {
      const bx = c.box; N.set(c.nx, 0, c.nz); S.set(-c.nz, 0, c.nx); ax = c.nx ? 0 : 1;   // S = figurens +x når han ser inn i veggen
      plane = ax === 0 ? (c.nx > 0 ? bx.max[0] : bx.min[0]) : (c.nz > 0 ? bx.max[2] : bx.min[2]);
      const sg = ax === 0 ? S.z : S.x, lo = (ax === 0 ? bx.min[2] : bx.min[0]) * sg, hi = (ax === 0 ? bx.max[2] : bx.max[0]) * sg;
      wall.s0 = Math.min(lo, hi); wall.s1 = Math.max(lo, hi); wall.top = bx.max[1];
      const s = p.x * S.x + p.z * S.z, y = p.y; if (last && last.box !== bx) { ik.stop(); last = null; }
      ik.step(dt, { s, y }, wall, last ? s - last.s : 0, last ? y - last.y : 0, p.exhaust > 0 || (p.climbMove || 0) < 0.05);
      last = last || {}; last.s = s; last.y = y; last.box = bx;
    } else { ik.stop(); last = null; }
    w = Math.max(0, Math.min(1, w + (c ? dt / 0.12 : -dt / 0.13))); out.w = w; out.miss = 0; if (w <= 0) return out;
    const e = w * w * (3 - 2 * w), k = RIG * scale;
    hero.root.updateWorldMatrix(true, false);
    for (const g of [hero.body, hero.chest]) g.updateWorldMatrix(true, false);
    for (let i = 0; i < 4; i++) {
      const L = parts[i], l = ik.st.limbs[i], arm = i < 2, side = l.side;
      // endeleddet (håndledd/ankel) i verden: litt ut fra veggen, så fingertuppene og tåa treffer punktet
      T.copy(S).multiplyScalar(l.s); if (ax === 0) T.x = plane; else T.z = plane; T.y = l.y;
      if (arm) { T.addScaledVector(N, l.o + 0.05 * k); T.y -= 0.05 * k; }
      else {   // foten: tåa på punktet, ankelen bak den. Langt bein = han skyver fra på tå
        const ext = Math.max(0, Math.min(1, (hero.body.position.y * k + p.y - l.y - CK.tipFrom) / CK.tipSpan));
        FZ.copy(N).multiplyScalar(-1).addScaledVector(S, side * 0.3 * (1 - ext)); FZ.y = 0.22 - CK.tip * ext * ext * (3 - 2 * ext) - 0.4 * Math.min(1, l.o / CK.liftFoot); FZ.normalize();
        T.addScaledVector(N, l.o).addScaledVector(FZ, -0.13 * k);
      }
      const par = L.top.parent; par.updateWorldMatrix(false, false); inv.copy(par.matrixWorld).invert();
      T.applyMatrix4(inv).sub(L.top.position); t[0] = T.x; t[1] = T.y; t[2] = T.z;
      B.set(0, 0, 0).addScaledVector(S, side * (arm ? 0.8 : 0.7)).addScaledVector(N, arm ? 0.45 : -0.5); B.y = arm ? -0.55 : 0.3;
      B.transformDirection(inv); b[0] = B.x; b[1] = B.y; b[2] = B.z;
      solve2(sol, t, b, L.l1, L.l2); l.miss = sol.miss; if (sol.miss > out.miss) out.miss = sol.miss;
      Y.set(-sol.u[0], -sol.u[1], -sol.u[2]);                                  // overarm/lår peker langs −y
      Z.set(sol.p[0], sol.p[1], sol.p[2]); if (arm) Z.negate(); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z);
      q.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); L.top.quaternion.slerp(q, e);
      q.setFromAxisAngle(xa, arm ? -sol.bend : sol.bend); L.mid.quaternion.slerp(q, e);
      // hånden flatt mot veggen med fingrene opp; foten med tåa inn, hælen litt ned og knærne ut
      L.top.updateWorldMatrix(false, false); L.mid.updateWorldMatrix(false, false); L.mid.matrixWorld.decompose(X, pq, Y); pq.invert();
      if (arm) { const a = 0.3 - 0.5 * Math.min(1, l.o / CK.liftHand); Y.set(0, -Math.cos(a), 0).addScaledVector(N, Math.sin(a)); X.copy(N).multiplyScalar(side); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); }
      else { Z.copy(FZ); Y.set(0, 1, 0).addScaledVector(Z, -Z.y).normalize(); X.crossVectors(Y, Z); }
      q.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); q2.copy(pq).multiply(q); (arm ? L.hand : L.footG).quaternion.slerp(q2, e);
      if (arm) { const f = l.on ? 0.55 : 0.55 - 0.5 * Math.sin(Math.PI * Math.min(1, l.u)), sg = -side; L.fingers.rotation.z += (sg * f - L.fingers.rotation.z) * e; L.tips.rotation.z += (sg * f * 1.3 - L.tips.rotation.z) * e; }
    }
    return out;
  }
  return { frame, st: ik.st, out };
}
