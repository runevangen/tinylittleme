// R231: byggeskjermen mot synlig viewport, trykkdiagnose og Trykkjustering (Playwright, iPhone 14 stående og liggende, Hyllebroen og Byggeskolen).
// Emulerer Safari-verktøylinje: visualViewport.height = innerHeight − 47, offsetTop = 47. Ingen GPU: ingen FPS-krav.
// node tools/live_viewport.cjs <utmappe> [port]   (playwright via NODE_PATH; serveren må kjøre). Exit 1 ved feil.
const { chromium, devices } = require('playwright');
(async () => {
  const out = process.argv[2] || '.', port = process.argv[3] || 8523;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  for (const [vn, opts] of [['stående', devices['iPhone 14']], ['liggende', devices['iPhone 14 landscape']]]) for (const [ln, level, site] of [['Hyllebroen', 'bro', 'bro1'], ['Byggeskolen', 'bygglab', 'lab1']]) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...opts }), pg = await ctx.newPage(), errs = [], tag = `${ln} ${vn}`;
    pg.on('pageerror', (e) => errs.push(e.message));
    await pg.addInitScript(() => {
      try { localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.skole', JSON.stringify({ opened: true, card: 'skipped', done: [] })); } catch (e) { /* ok */ }
      const vv = new EventTarget(); window.__off = 0; Object.defineProperties(vv, { width: { get: () => innerWidth }, height: { get: () => innerHeight - window.__off }, offsetTop: { get: () => window.__off }, pageTop: { get: () => window.__off }, offsetLeft: { value: 0 }, pageLeft: { value: 0 }, scale: { value: 1 } });
      Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true }); window.__vv = vv;
    });
    await pg.goto(`http://localhost:${port}/?level=${level}`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n); await run(30);
    await pg.evaluate((id) => { window.__game.bld.open(id, { force: true }); window.__game.tick(6, 1 / 60); }, site); await run(4);
    const box = () => pg.evaluate(() => { const r = document.querySelector('#bld').getBoundingClientRect(), c = document.querySelector('#bld canvas'), cb = c.getBoundingClientRect(); return { top: r.top, h: r.height, w: r.width, cvTop: cb.top, cvH: cb.height, ih: innerHeight }; });
    const b0 = await box(); ok(`${tag}: uten avvik fyller byggeskjermen vinduet`, b0.top === 0 && Math.abs(b0.h - b0.ih) < 1, JSON.stringify(b0));
    await pg.evaluate(() => { __off = 47; __vv.dispatchEvent(new Event('resize')); }); await run(4);
    const b1 = await box(); ok(`${tag}: med verktøylinje (avvik 47) følger byggeskjermen synlig viewport`, Math.abs(b1.top - 47) < 1 && Math.abs(b1.h - (b1.ih - 47)) < 1 && Math.abs(b1.cvH - b1.h) < 1, JSON.stringify(b1));
    const r = await pg.evaluate(() => [...document.querySelectorAll('#bld button')].filter((e) => e.offsetWidth && !e.closest('.modal')).map((e) => { const q = e.getBoundingClientRect(); return { y: q.y, h: q.height, b: q.bottom }; }));
    ok(`${tag}: knappene ligger innenfor synlig viewport`, r.every((q) => q.y >= 46.5 && q.b <= b1.ih + 0.5), `${r.length} knapper`);
    await pg.evaluate(() => scrollTo(0, 30)); await pg.waitForTimeout(100); await run(2); ok(`${tag}: scroll nullstilles`, await pg.evaluate(() => scrollY === 0));
    // diagnose: trykk 45 px under en knapp
    const zin = await pg.locator('#bld .zoom [data-z="in"]').first().boundingBox(); const cdp = await ctx.newCDPSession(pg);
    const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const scale = () => pg.evaluate(() => window.__game.bld.state().view.scale);
    const tapAt = async (x, y) => { await tp('touchStart', x, y); await pg.waitForTimeout(40); await tp('touchEnd'); await pg.waitForTimeout(150); await run(3); };
    const probe = await pg.evaluate(() => { for (const e of document.querySelectorAll('#bld button')) { if (!e.offsetWidth || e.closest('.modal')) continue; const q = e.getBoundingClientRect(), x = q.x + q.width / 2, y = q.bottom + 25, t = document.elementFromPoint(x, y); if (y < innerHeight - 2 && t && !t.closest('button')) return { x, y }; } return null; });
    ok(`${tag}: fant et punkt rett under en knapp`, !!probe); await tapAt(probe.x, probe.y); await run(2);
    const line = await pg.evaluate(() => window.__game.bld.tapLine?.() || '');
    ok(`${tag}: trykk under knapp telles som forskyvning i rapportlinja`, /for lavt under knapp: [1-9]/.test(line), line);
    // justering: -42 flytter treffpunktet opp, så et trykk 42 px for lavt treffer knappen
    await pg.evaluate(() => { localStorage.setItem('tlm.buildtapadj', '-42'); });
    await pg.reload(); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 }); await run(30);
    await pg.evaluate((id) => { window.__game.bld.open(id, { force: true }); window.__game.tick(6, 1 / 60); }, site); await run(4);
    const z2 = await pg.locator('#bld .zoom [data-z="in"]').first().boundingBox(), s0 = await scale();
    await tapAt(z2.x + z2.width / 2, z2.y + z2.height / 2 + 42); await run(3); const s1 = await scale();
    ok(`${tag}: Trykkjustering −42: trykk 42 px for lavt zoomer likevel inn`, s1 > s0, `${s0} -> ${s1}`);
    ok(`${tag}: loggført i hendelseslogg`, await pg.evaluate(() => window.__game.evLog.some((e) => /trykkjustering -42 px: trykk flyttet til/.test(e.detail))));
    ok(`${tag}: ingen sidefeil`, errs.length === 0, errs.join(' | ').slice(0, 200));
    if (ln === 'Byggeskolen') await pg.screenshot({ path: `${out}/viewport_${vn}.png` });
    await ctx.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
