// 28_raske a-b: to raske klipp: Dodraugen kikker over dokanten (R369) og edderkoppen stuper i tråden. Velges med navnet: 28a_draug, 28b_edderkopp.
const V = require('./_staaende.cjs'); let l = null, dr = null;
const ALL = {
  '28a_draug': { ticksPerFrame: 2, shot: V.shot('bad', 66),
    async setup({ page, cine }) { await cine.seed(1); await cine.set('draug', 'alltid'); const d = dr = await page.evaluate(() => { const b = window.__game.LEVEL.boxes.filter((q) => q.kind === 'toilet_bowl'), f = (g, k, i) => g(...b.map((q) => q[k][i])); return { x: (f(Math.min, 'min', 0) + f(Math.max, 'max', 0)) / 2, y: f(Math.max, 'max', 1), z: (f(Math.min, 'min', 2) + f(Math.max, 'max', 2)) / 2 }; });
      console.log('do', JSON.stringify(d)); await cine.setHero({ x: -5.7, y: 11.5, z: 0.6, yaw: 2.7 }); await cine.setCam({ x: -10.6, y: 13.2, z: -8.4, tx: d.x, ty: d.y + 1.6, tz: d.z, fov: 50 }); await cine.step(24, 1 / 60); },
    async frame({ page, cine }, i, n) { const e = V.sm(i / (n - 1)); await cine.setCam({ x: -10.4, y: V.mix(12.4, 12.0, e), z: V.mix(-7.4, -8.8, e), tx: dr.x, ty: dr.y + 1.5, tz: dr.z, fov: 52 }); await V.text(page, i, [], { black: V.cl(1 - i / 8) }); } },
  '28b_edderkopp': { ticksPerFrame: 1, shot: V.shot('kjokken2', 36),
    async setup({ page, cine }) { await cine.seed(1); await cine.setHero({ x: 21.4, y: 0, z: 3, yaw: Math.PI / 2 }); await page.evaluate(() => { const g = window.__game, d = g.LEVEL.antList.find((a) => a.id === 'traad_kjokken'); let n = 0; while (d.mode !== 'warn' && n++ < 2000) g.cine.step(1, 1 / 60); g.cine.step(38, 1 / 60); }); },
    async frame({ page, cine }, i) { const y = await page.evaluate(() => window.__game.LEVEL.antList.find((a) => a.id === 'traad_kjokken').y); l = i ? V.mix(l, y, 0.3) : y; await cine.setCam({ x: 19.4, y: 0.7, z: 4.2, tx: 23.4, ty: V.mix(1.6, l + 0.6, 0.55), tz: 3, fov: 70 }); } },
};
module.exports = (id) => { const c = ALL[id]; return { id, format: V.FORMAT, ...c, async frame(x, i, n) { await c.frame(x, i, n); if (id !== '28a_draug') await V.text(x.page, i); if (process.env.CLIP_DEBUG && i % 12 === 0) console.log(i, JSON.stringify(await x.cine.get('hero'))); } }; };
