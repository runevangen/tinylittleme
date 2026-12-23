// 21_klatring: figuren klatrer opp vaskekurven med ekte fysikk (stikke fram, GREP holdt). Kameraet står lavt og ser opp, så kurven blir et fjell.
const V = require('./_staaende.cjs'); let ty = 0, cy = 0;
module.exports = { id: '21_klatring', format: V.FORMAT, ticksPerFrame: 4, shot: V.shot('bad', 135),
  async setup({ cine }) { await cine.seed(1); await cine.setHero({ x: 3.5, y: 0, z: 13.0, yaw: Math.PI }); ty = 1.4; cy = 0.5; },
  async frame({ page, cine }, i, n) {
    await page.evaluate((k) => { const g = window.__game; g.cam.yaw = 0; g.touch.x = 0; g.touch.y = 1; g.touch.grab = true; if (k) { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e' })); setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE', key: 'e' })), 0); } }, i % 5 === 0);
    const p = await cine.get('hero'), e = V.sm(i / (n - 1)); ty = V.mix(ty, p.y + 1.05, 0.16); cy = V.mix(cy, Math.max(0.5, p.y - 0.9), 0.14);
    await cine.setCam({ x: p.x - V.mix(1.9, 1.6, e), y: cy, z: p.z + V.mix(1.9, 1.7, e), tx: p.x + 0.25, ty, tz: p.z - 0.8, fov: 68 }); await V.text(page, i, [{ t: 'Alt er blitt fjell.', a: 8, b: 84 }]);
  } };
