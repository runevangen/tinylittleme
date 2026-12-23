// node test_bakke.mjs: R375, tiny opp en bratt bro: framoverbøyd gange, og hender og føtter på planken når det er brattere enn ca. 45°.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({ resolve: (sp, ctx, next) => (sp === 'three' ? { url: new URL('./lib/three.module.min.js', import.meta.url).href, shortCircuit: true } : next(sp, ctx)) });
const THREE = await import('three'), { buildHero, RIG_S } = await import('./hero.js'), { createSlopeView, climbShare, thighShare, slopeBody } = await import('./slope_ik.js');
const R = Math.PI / 180, look = new Proxy({ heroLow: true, rep: () => null }, { get: (o, k) => (k in o ? o[k] : null) });
assert.equal(climbShare(30 * R), 0); assert.equal(climbShare(55 * R), 1); assert.equal(thighShare(10 * R), 0); assert.equal(thighShare(35 * R), 1);
for (const d of [15, 25, 35, 55, 65, 75]) { const l = slopeBody(d * R).lean / R; if (d > 50) assert.ok(Math.abs(l + d - 90) < 6, `${d}°: overkroppen langs planken (${l.toFixed(0)}° fra loddrett)`); else assert.ok(l > 5 && l < 45, `${d}°: lener seg, ligger ikke (${l.toFixed(0)}°)`); }

const dt = 1 / 60, W = new THREE.Vector3();
for (const dir of [1, -1]) for (const deg of [15, 25, 35, 45, 55, 65, 75]) {
  const hero = buildHero(look), v = createSlopeView(THREE, hero, RIG_S), a = deg * R, t = [dir * Math.cos(a), Math.sin(a)], n = [-dir * Math.sin(a), Math.cos(a)], P = [0, 5, 0], vel = 1.3;
  const top = (x) => 5 + x * dir * Math.tan(a), ends = [hero.armL.hand, hero.armR.hand, hero.legL.footG, hero.legR.footG], nn = (q) => (q.x - 0) * n[0] + (q.y - 5) * n[1];
  let prev = null, slip = 0, cnt = 0, miss = 0, low = 9, handN = 0, handC = 0, knee = 9, hopp = 0, pq = null, moves = 0;
  for (let i = 0; i < 360; i++) {
    P[0] += t[0] * vel * dt; P[1] += t[1] * vel * dt; hero.root.position.set(...P); hero.root.rotation.y = dir * Math.PI / 2;
    hero.body.position.set(0, 0.46, 0); hero.body.rotation.set(0, 0, 0); hero.chest.rotation.set(0, 0, 0); hero.head.rotation.set(0, 0, 0);
    for (const l of [hero.armL, hero.armR, hero.legL, hero.legR]) { l.top.rotation.set(0, 0, 0); l.mid.rotation.set(0, 0, 0); (l.hand || l.footG).rotation.set(0, 0, 0); }
    const o = v.frame(P, dt, { on: true, ang: a, dir, top }); hero.root.updateMatrixWorld(true); if (i < 40) continue;
    const climb = o.c > 0.99, cur = ends.map((q, j) => { W.set(0, j < 2 ? -0.04 : -0.03, j < 2 ? 0 : 0.09); q.localToWorld(W); return [W.x, W.y, W.z, o.st.limbs[j].on]; }), rot = ends.map((q) => q.parent.getWorldQuaternion(new THREE.Quaternion()));
    for (let j = climb ? 0 : 2; j < 4; j++) { if (prev && cur[j][3] && prev[j][3]) { slip += Math.hypot(cur[j][0] - prev[j][0], cur[j][1] - prev[j][1], cur[j][2] - prev[j][2]); cnt++; } }
    if (pq) rot.forEach((q, j) => { hopp = Math.max(hopp, q.angleTo(pq[j])); });
    for (const f of [hero.legL.footG, hero.legR.footG]) for (const z of [-0.05, 0.12]) { W.set(0, -0.036, z); f.localToWorld(W); low = Math.min(low, nn(W)); }
    for (const l of [hero.legL, hero.legR]) { l.mid.getWorldPosition(W); knee = Math.min(knee, nn(W)); }
    if (climb) for (let j = 0; j < 2; j++) if (cur[j][3]) { W.set(...cur[j].slice(0, 3)); handN += Math.abs(nn(W)); handC++; }
    miss = Math.max(miss, o.miss); prev = cur; pq = rot; moves = o.st.moves;
  }
  const s = slip / cnt / (vel * dt);
  if (dir > 0) console.log(`${deg}°: glir ${(s * 100).toFixed(0)} % av kroppens fart, når ikke fram ${miss.toFixed(3)}, laveste såle ${low.toFixed(3)}, kne ${knee.toFixed(3)}, hånd fra planken ${handC ? (handN / handC).toFixed(3) : '-'}, vridning ${hopp.toFixed(2)}, ${moves} flytt`);
  assert.ok(s < 0.2, `${deg}°: hender og føtter står i ro (${s.toFixed(2)})`); assert.ok(low > -0.03, `${deg}°: sålen går ikke ned i planken`); assert.ok(knee > 0.03, `${deg}°: knærne over planken`); assert.ok(miss < 0.06, `${deg}°: når fram`); assert.ok(hopp < 0.9, `${deg}°: ingen rykk`);
  if (deg > 50) assert.ok(handC > 200 && handN / handC < 0.045, `${deg}°: hendene på planken`);
  for (let i = 0; i < 20; i++) v.frame(P, dt, {}); assert.equal(v.out.w, 0, 'slipper når bakken er slutt');
}
{ const s = fs.readFileSync('slope_ik.js', 'utf8'); assert.ok(!/player\./.test(s), 'rører ikke fysikken'); }
// koblingen i spillet: 45 grader (rutenettets diagonal) er full klatring, og hero3dFrame bruker stillingen
{ const { readFileSync } = await import('node:fs'), m = readFileSync('main.js', 'utf8'), b = readFileSync('build.js', 'utf8');
  assert.equal(climbShare(45 * R), 1, '45 grader: hender og føtter på planken'); assert.match(m, /h3Slope\.frame\(/, 'main.js'); assert.match(b, /gp\.top = \(x\) => treadAt\(/, 'build.js');
  const { treadAt } = await import('./build_gait_logic.js'); assert.equal(treadAt(0, 1, [], [{ x0: -1, x1: 1, y0: 0, y1: 1 }]), 1); assert.equal(treadAt(3, 1, [], [{ x0: -1, x1: 1, y0: 0, y1: 1 }]), null); }
console.log('test_bakke OK');
