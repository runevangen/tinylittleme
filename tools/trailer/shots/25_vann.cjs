// 25_vann: badet med stigende vann (rask). Figuren klatrer opp vaskekurven med GREP mens vannet stiger rett under føttene. Kameraet ser ned på ham, så vannet kommer etter nedenfra.
const V = require('./_staaende.cjs'); let l = null;
module.exports = { id: '25_vann', format: V.FORMAT, ticksPerFrame: 3, shot: V.shot('bad2', 120),
  async setup({ page, cine }) { await cine.seed(1); await cine.set('flood', 'rask'); await cine.set('floodrate', 2.5); l = null;
    await page.evaluate(() => { const g = window.__game, c = g.cine, F = g.variant; F.restartFlood && F.restartFlood(); let n = 0; const vann = () => F.floorY + F.water; while (vann() < 1.6 && n++ < 3000) c.step(1, 1 / 60); c.setHero({ x: 5.2, y: 2.6, z: 13, yaw: Math.PI }); g.cam.yaw = 0; g.touch.x = 0; g.touch.y = 1; g.touch.grab = true; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' })); c.step(70, 1 / 60); }); },
  async frame({ page, cine }, i, n) {
    const h = await page.evaluate(() => { const g = window.__game, p = g.player; g.cam.yaw = 0; g.touch.x = 0; g.touch.y = 1; g.touch.grab = true; return { x: p.x, y: p.y, z: p.z, w: g.variant.floorY + g.variant.water, s: p.state }; }), e = V.sm(i / (n - 1)); l = l ? { x: h.x, y: V.mix(l.y, h.y, 0.2), z: V.mix(l.z, h.z, 0.2) } : { x: h.x, y: h.y, z: h.z };
    await cine.setCam({ x: l.x - V.mix(2.3, 1.7, e), y: l.y + V.mix(2.7, 3.4, e), z: l.z + V.mix(2.3, 2.0, e), tx: l.x + 0.2, ty: l.y - V.mix(0.2, 0.8, e), tz: l.z, fov: 66 }); await V.text(page, i, [{ t: 'Og vannet stiger.', a: 8, b: 88 }]);
    if (process.env.CLIP_DEBUG && i % 12 === 0) console.log(i, JSON.stringify(h));
  } };
