// 23_veps: vepsen på kjøkkenet varsler og stuper, figuren hopper unna (ekte spillogikk). Kameraet står lavt bak figuren, så vepsen kommer mot oss.
const V = require('./_staaende.cjs'); const HX = 6, HZ = -1.5; let c = null;
module.exports = { id: '23_veps', format: V.FORMAT, ticksPerFrame: 2, shot: V.shot('kjokken', 66),
  async setup({ page, cine }) { await cine.seed(1); await cine.setHero({ x: HX, y: 0, z: HZ, yaw: -Math.PI / 2 }); await page.evaluate(() => { const t = window.__game.LEVEL.antList.find((a) => a.type === 'wasp'); t.s = 0.276; t.mode = 'patrol'; t.dir = 1; t.wait = 0; window.__game.cam.yaw = 0; }); c = { x: 4.2, y: 1.8, z: -0.2 }; },
  async frame({ page, cine }, i) {
    const f = i * 0.4, s = await page.evaluate((m) => { const g = window.__game, w = g.LEVEL.antList.find((a) => a.type === 'wasp'), p = g.player; g.touch.x = m; g.touch.y = 0; return { w: [w.x, w.y, w.z], m: w.mode, p: [p.x, p.y, p.z] }; }, f >= 13 && f < 20 ? 1 : 0);
    c = { x: V.mix(c.x, V.mix(s.w[0], s.p[0], 0.62), 0.12), y: V.mix(c.y, V.mix(s.w[1], s.p[1] + 0.9, 0.4), 0.12), z: V.mix(c.z, V.mix(s.w[2], s.p[2], 0.5), 0.12) };
    await cine.setCam({ x: s.p[0] + 3.3, y: 0.7, z: s.p[2] + 0.9, tx: c.x, ty: c.y + 0.4, tz: c.z, fov: 70 }); await V.text(page, i);
    if (process.env.CLIP_DEBUG && i % 8 === 0) console.log(i, JSON.stringify(s));
  } };
