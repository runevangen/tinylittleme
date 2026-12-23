// 22_sprettboks: sprettboksen på barnerommet kaster figuren (R34, ekte fysikk). Kameraet står lavt ved boksen og følger ham opp i lufta.
const V = require('./_staaende.cjs'); let l = null;
module.exports = { id: '22_sprettboks', format: V.FORMAT, ticksPerFrame: 2, shot: V.shot('barnerom', 57),
  async setup({ page, cine }) { await cine.seed(1); await page.evaluate(() => { window.__game.cam.yaw = 0; }); await cine.setHero({ x: 6.0, y: 4.2, z: -4.6, yaw: 0.6 }); l = { x: 6.2, y: 3.2, z: -4.6 }; },
  async frame({ page, cine }, i, n) {
    const p = await cine.get('hero'); l = { x: V.mix(l.x, p.x, 0.16), y: V.mix(l.y, p.y + 0.4, 0.2), z: V.mix(l.z, p.z, 0.16) };
    await cine.setCam({ ...V.pose({ x: V.mix(9.0, l.x + 2.6, 0.4), y: V.mix(2.2, l.y, 0.35), z: V.mix(0.4, l.z + 4.2, 0.4) }, { x: V.mix(8.2, l.x + 1.6, 0.5), y: V.mix(2.0, l.y - 0.3, 0.5), z: V.mix(-1.4, l.z + 3.0, 0.5) }, V.seg(i, 20, 46)), tx: l.x, ty: l.y, tz: l.z, fov: 64 }); await V.text(page, i, [{ t: 'Alt lever.', a: 6, b: 54 }]);
    if (process.env.CLIP_DEBUG && i % 8 === 0) console.log(i, JSON.stringify(p));
  } };
