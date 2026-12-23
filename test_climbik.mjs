// node test_climbik.mjs: R371, klatring som en klatrer: hender og føtter står stille i veggen mens kroppen flytter seg, én hånd holder alltid, fysikken er urørt.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { createClimbIk, solve2, CK } from './climb_ik_logic.js';
import { createClimbView } from './climb_ik_view.js';
import { P, box, newPlayer } from './physics.js';
registerHooks({ resolve: (sp, ctx, next) => (sp === 'three' ? { url: new URL('./lib/three.module.min.js', import.meta.url).href, shortCircuit: true } : next(sp, ctx)) });   // som importkartet i index.html
const THREE = await import('three'), { buildHero, RIG_S } = await import('./hero.js');

// to ledd: treffer målet når det er innen rekkevidde, og strekker seg rett mot det ellers
{ const o = { u: [0, 0, 0], v: [0, 0, 0], p: [0, 0, 0] };
  for (let i = 0; i < 200; i++) { const a = i * 1.7, r = 0.06 + (i % 17) * 0.011, t = [Math.sin(a) * r, Math.cos(a * 0.7) * r, Math.sin(a * 1.3) * 0.05], b = [Math.cos(i), Math.sin(i), 0.3], L = Math.hypot(...t); solve2(o, t, b, 0.131, 0.131);
    const e = t.map((q, k) => o.u[k] * 0.131 + o.v[k] * 0.131 - q); if (L > 0.041 && L < 0.26) assert.ok(Math.hypot(...e) < 1e-6, 'treffer målet'); assert.ok(o.u.concat(o.v, o.bend).every(Number.isFinite)); }
  solve2(o, [0, 1, 0], [0, 1, 0], 0.13, 0.13); assert.ok(o.u.every(Number.isFinite) && o.miss > 0.7, 'for langt unna og albue rett i målets retning: ingen NaN'); }

// takten: en hånd som holder flytter seg ikke, minst én hånd holder hele tiden, og alle fire kommer med. Opp, ned og sidelengs.
for (const [navn, vx, vy] of [['opp', 0, P.climbUp], ['ned', 0, -P.climbDown], ['side', P.climbSide, 0], ['skrått', P.climbSide, P.climbUp]]) {
  const k = createClimbIk(), b = { s0: -50, s1: 50, top: 100 }, n = [0, 0, 0, 0]; let s = 0, y = 40; const dt = 1 / 60; k.step(dt, { s, y }, b);
  for (let i = 0; i < 600; i++) { const was = k.st.limbs.map((l) => [l.on, l.s, l.y]); s += vx * dt; y += vy * dt; k.step(dt, { s, y }, b, vx * dt, vy * dt);
    assert.ok(k.st.limbs[0].on || k.st.limbs[1].on, `${navn}: minst én hånd holder`);
    k.st.limbs.forEach((l, j) => { if (was[j][0] && l.on) assert.ok(l.s === was[j][1] && l.y === was[j][2], `${navn}: taket står stille`); if (was[j][0] && !l.on) n[j]++; assert.ok(Math.abs(l.y - y) < 1.5 && Math.abs(l.s - s) < 0.9); }); }
  assert.ok(Math.min(...n) >= 10 && Math.max(...n) - Math.min(...n) <= 2, `${navn}: alle fire flyttes likt (${n})`);
}
// smal kabel: hendene holder på kabelen; toppkanten: aldri tak over kanten; stopp: ingen blir hengende i lufta, og i ro byttes tak av og til
{ const k = createClimbIk(), b = { s0: -0.05, s1: 0.05, top: 3 }; let y = 0; k.step(0.016, { s: 0, y }, b);
  for (let i = 0; i < 100; i++) { y += 0.0267; k.step(1 / 60, { s: 0, y }, b, 0, 0.0267); for (const l of k.st.limbs) if (i > 40) assert.ok(Math.abs(l.s) <= 0.051 && l.y <= 3); }
  for (let i = 0; i < 20; i++) k.step(1 / 60, { s: 0, y }, b); assert.ok(k.st.limbs.every((l) => l.on), 'alle har tak kort etter stopp'); const m = k.st.moves; for (let i = 0; i < 400; i++) { k.step(1 / 60, { s: 0, y }, b); assert.ok(k.st.limbs.filter((l) => !l.on).length <= 1); } assert.ok(k.st.moves > m, 'nytt tak i ro'); }

// ekte figur og ekte fysikk: håndleddene og tærne står i ro i verden mens kroppen dras forbi, og rotasjonene hopper ikke
{ const look = new Proxy({ heroLow: true, rep: () => null }, { get: (o, k) => (k in o ? o[k] : null) }), hero = buildHero(look), v = createClimbView(THREE, hero, RIG_S), W = new THREE.Vector3();
  const L = { boxes: [box('floor', -9, 9, -1, 0, -9, 9), box('wall', -3, 3, 0, 9, -2, -1, { grip: true })], bodies: [], events: [] };
  const p = newPlayer(0, 0, -0.6); p.fx = 0; p.fz = -1; 
  let klatret = 0, slip = 0, sum = 0, cnt = 0, miss = 0, hopp = 0, inne = 0, prev = null, pq = null; const ends = [hero.armL.hand, hero.armR.hand, hero.legL.footG, hero.legR.footG], dt = 1 / 60;
  for (let i = 0; i < 420 && klatret < 200; i++) {
    if (p.state !== 'climb') { p.state = 'climb'; p.climb = { box: L.boxes[1], nx: 0, nz: 1 }; p.z = -1 + 0.3; p.y = 1; p.stam = 10; }
    p.y += P.climbUp * dt; p.climbMove = P.climbUp;
    hero.root.position.set(p.x, p.y, p.z); hero.root.rotation.y = Math.PI; hero.body.position.z = hero.legL.top.position.z = hero.legR.top.position.z = CK.bodyIn;
    for (const a of [hero.armL, hero.armR, hero.legL, hero.legR]) { a.top.rotation.set(0, 0, 0); a.mid.rotation.set(0, 0, 0); } hero.legL.footG.rotation.set(0, 0, 0); hero.legR.footG.rotation.set(0, 0, 0); hero.armL.hand.rotation.set(0, 0, 0); hero.armR.hand.rotation.set(0, 0, 0);
    const o = v.frame(p, dt, true); hero.root.updateMatrixWorld(true); klatret++;
    const cur = ends.map((e, j) => { W.set(0, j < 2 ? -0.05 : 0, j < 2 ? 0 : 0.13); e.localToWorld(W); return [W.x, W.y, W.z, o.st.limbs[j].on]; }), q = ends.map((e) => e.parent.getWorldQuaternion(new THREE.Quaternion()));
    if (prev && klatret > 20) cur.forEach((c, j) => { if (c[3] && prev[j][3]) { const e = Math.hypot(c[0] - prev[j][0], c[1] - prev[j][1], c[2] - prev[j][2]); slip = Math.max(slip, e); sum += e; cnt++; } hopp = Math.max(hopp, 2 * Math.acos(Math.min(1, Math.abs(q[j].dot(pq[j]))))); inne = Math.max(inne, -1 - c[2]); });
    if (klatret > 20) miss = Math.max(miss, o.miss); prev = cur; pq = q;
  }
  console.log(`glir snitt ${(sum / cnt * 1000).toFixed(1)}, maks ${(slip * 1000).toFixed(1)} mm per bilde (kroppen ${(P.climbUp * dt * 1000).toFixed(1)}), når ikke fram ${miss.toFixed(3)}, største vridning ${hopp.toFixed(2)} rad per bilde, inn i veggen ${inne.toFixed(3)}`);
  assert.ok(cnt > 200 && sum / cnt < P.climbUp * dt * 0.1, 'taket står i ro i snitt'); assert.ok(slip < P.climbUp * dt * 0.8, 'også idet han slipper'); assert.ok(hopp < 0.9, 'ingen rykk i leddene'); assert.ok(inne < 0.03, 'ikke inn i veggen');
  for (let i = 0; i < 20; i++) v.frame(p, dt, false); assert.equal(v.out.w, 0, 'slipper taket når han ikke klatrer'); }
{ const s = fs.readFileSync('climb_ik_view.js', 'utf8') + fs.readFileSync('climb_ik_logic.js', 'utf8'); assert.ok(!/player\.|p\.(x|y|z|vx|vy|vz|stam|state) = /.test(s), 'rører ikke fysikken'); const m = fs.readFileSync('main.js', 'utf8'); assert.match(m, /climbIk\.frame\(player, dt, player\.state === 'climb' && climbFeelStr > 0/); }
console.log('test_climbik OK');
