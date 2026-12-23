// 24_sjefmaur: sjefen reiser seg, løper mot figuren, som hopper til siden; sjefen smeller i kjøleskapet, og figuren hopper på ryggen (ekte sjefslogikk, styrt med stikke og HOPP).
const V = require('./_staaende.cjs'); const S = { s0: 5, s1: 14, back0: 21, back1: 29, jump: 29, jumpEnd: 33 }; const CUT = 42; let dn = false, up = false, l = null, q = null;
module.exports = { id: '24_sjefmaur', format: V.FORMAT, ticksPerFrame: 2, shot: V.shot('kjokken2', 128),
  async setup({ page, cine }) { await cine.seed(1); await cine.setHero({ x: -25, y: 0, z: -14, yaw: 0 }); await page.evaluate(() => { const g = window.__game; Object.assign(g.LEVEL.bossS, { mode: 'patrol', x: -25, z: -8, cool: 0, hp: 3, mt: 0, misses: 0 }); g.cam.yaw = 0; }); dn = up = false; l = q = null; },
  async frame({ page, cine }, i) {
    const f = i * 0.4, s = await page.evaluate((m) => { const g = window.__game, b = g.LEVEL.bossS, p = g.player; g.cam.yaw = 0; g.touch.x = m; g.touch.y = 0; return { b: [b.x, b.z], m: b.mode, p: [p.x, p.y, p.z] }; }, f >= S.s0 && f < S.s1 ? 1 : f >= S.back0 && f < S.back1 ? -1 : 0);
    if (f >= S.jump && !dn) { dn = true; await V.key(page, 'Space', true); } if (f >= S.jumpEnd && !up) { up = true; await V.key(page, 'Space', false); }
    const A = i < CUT, w = A ? { x: V.mix(s.p[0], s.b[0], 0.5), y: 1.75, z: -8 } : { x: V.mix(s.p[0], s.b[0], 0.5), y: V.mix(1.6, s.p[1] + 0.8, 0.45), z: V.mix(s.p[2], s.b[1], 0.4) }, u = V.sm(V.cl((i - CUT) / 70));
    const cam = A ? { x: -23.9, y: 0.6, z: V.mix(-16.6, -16.8, i / CUT) } : { x: V.mix(-17.4, -18.6, u), y: V.mix(1.0, 1.5, u), z: V.mix(-9.6, -10.6, u) };
    if (i === CUT) l = null; l = l ? { x: V.mix(l.x, w.x, 0.14), y: V.mix(l.y, w.y, 0.14), z: V.mix(l.z, w.z, 0.14) } : w;
    await cine.setCam({ ...cam, tx: l.x, ty: l.y, tz: l.z, fov: A ? 72 : 62 }); await V.text(page, i, [{ t: 'Og noen vokter.', a: 8, b: 41 }]);
    if (process.env.CLIP_DEBUG && i % 10 === 0) console.log(i, JSON.stringify(s));
  } };
