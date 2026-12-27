// R214: fallhøyde i ekte spill (iPhone 14, Playwright): fra en høy hylle, av / lett / full, i to rom; skjermbilder, tegnekall/trekanter og programtall.
// node tools/live_fallhoyde.cjs <utmappe> [port]   (server på porten, f.eks. python3 -m http.server 8365; playwright via NODE_PATH). Ekte FPS/følelse: testes på iPhone.
const { chromium, devices } = require('playwright');
(async () => {
  const out = process.argv[2] || '.', port = process.argv[3] || 8365, rooms = (process.argv[4] || 'stue,kjokken').split(',');
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const errs = [];
  for (const room of rooms) {
    const pg = await (await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] })).newPage();
    pg.on('pageerror', (e) => errs.push(room + ': ' + e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(room + ': ' + m.text()));
    await pg.addInitScript(() => { try { localStorage.setItem('tlm.cues', 'true'); localStorage.setItem('tlm.introsweep', 'false'); localStorage.setItem('tlm.fallhoyde', '"light"'); } catch {} });
    await pg.goto(`http://localhost:${port}/?level=${room}&start=0`);
    await pg.waitForFunction(() => window.__game && window.__game.LEVEL, null, { timeout: 180000 });
    await pg.evaluate(() => { window.__paused = true; });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n);
    await pg.touchscreen.tap(195, 420); await run(20);
    // høyeste flate som er stor nok til å stå på og under 40 enheter
    const spot = await pg.evaluate(() => { const L = window.__game.LEVEL; let best = null; for (const bx of L.boxes) { if (bx.type === 'wall' || bx.type === 'floor' || bx.dyn) continue; const sx = bx.max[0] - bx.min[0], sz = bx.max[2] - bx.min[2], top = bx.max[1]; if (Math.min(sx, sz) < 3 || top < 6 || top > 40) continue; if (!best || top > best.top) best = { top, x: bx.max[0] - 0.35, z: (bx.min[2] + bx.max[2]) / 2, cx: (bx.min[0] + bx.max[0]) / 2 }; } return best; });
    console.log(room, 'høy flate', JSON.stringify(spot)); if (!spot) { bad++; continue; }
    const put = () => pg.evaluate((s) => { const p = window.__game.player; p.x = s.x; p.y = s.top; p.z = s.z; p.vx = p.vz = p.vy = 0; p.onGround = true; p.state = 'ground'; p.fx = -1; p.fz = 0; }, spot);
    const setLv = (v) => pg.evaluate((v) => { const g = window.__game; g.fhd.setLevel(v); }, v);
    for (const lv of ['off', 'light', 'full']) {
      await setLv(lv); await put(); await run(120);
      const m = await pg.evaluate(() => { const g = window.__game, p = g.perfStats(), f = g.fhd; return { calls: p.calls, tris: p.triangles ?? p.tris, programs: g.programCount(), lvl: f.level, uK: f.uniforms.uFhK.value, vig: (document.getElementById('fhVig') || {}).style?.opacity || '' }; });
      console.log(room, lv, JSON.stringify(m)); await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await pg.screenshot({ path: `${out}/${room}_${lv}.png` });
      if (lv !== 'off' && !(m.uK > 0.2)) { bad++; console.log('FEIL: ingen dybde'); }
    }
    await pg.context().close();
  }
  console.log('feil:', errs); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
