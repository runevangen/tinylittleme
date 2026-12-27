// R220: synlig bøyning og «Svakest her» i byggeskjermen (iPhone 14, Bygglab sted 1 og Hyllebroen). node tools/live_buildbend.cjs <utmappe> [port] [bro|bygglab] [k]
// Bygger en tre-bro på rutenettet (ekte berøring), kjører PRØV steg for steg, tar bilde midt i prøven og leser hintlinja. Ingen FPS-krav (swiftshader).
const { chromium, devices } = require('playwright');
(async () => {
  const out = process.argv[2] || '.', port = process.argv[3] || 8472, lvl = process.argv[4] || 'bygglab', K = process.argv[5] || '2';
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await pg.addInitScript((K) => { try { localStorage.setItem('tlm.buildgriddeck', 'false'); localStorage.setItem('tlm.gridstage', 'false'); localStorage.setItem('tlm.boyning', K); localStorage.setItem('tlm.buildstrength', String(window.__str || 1)); } catch (e) { /* ok */ } }, K);
  await pg.goto(`http://localhost:${port}/?level=${lvl}`);
  await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 });
  const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n);
  await run(60);
  if (lvl !== 'bygglab') { await pg.evaluate(() => { const g = window.__game; g.bld.open ? g.bld.open(g.LEVEL.build.sites[0].id) : 0; }); await run(30); }
  const cdp = await ctx.newCDPSession(pg);
  const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const ttap = async (x, y) => { await tp('touchStart', x, y); await pg.waitForTimeout(40); await tp('touchEnd'); await pg.waitForTimeout(120); await run(2); };
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const sp = (u, v) => pg.evaluate(([u, v]) => { const q = window.__game.bld.screenPos(u, v), r = document.querySelector('#bld canvas').getBoundingClientRect(); return { x: r.x + q.x, y: r.y + q.y }; }, [u, v]);
  const tapUV = async (u, v) => { const p = await sp(u, v); await ttap(p.x, p.y); };
  const tapSel = async (sel) => { const r = await pg.locator(sel).first().boundingBox(); await ttap(r.x + r.width / 2, r.y + r.height / 2); };
  const modeBtn = pg.locator('#bld button[data-a="mode"]'); if (await modeBtn.isVisible()) await tapSel('#bld button[data-a="mode"]');
  ok('rutenett på', await pg.evaluate(() => window.__game.bld.grid.on));
  ok('eksempelbro (SÅ SLIK)', await pg.evaluate(() => window.__game.bld.grid.example() !== false)); await run(2);
  await pg.screenshot({ path: `${out}/bend_${lvl}_${K}_0for.png` });
  await pg.evaluate(() => window.__game.bld.startTry());
  let seenWeak = false, shots = 0;
  for (let i = 0; i < 400; i++) {
    await pg.evaluate(() => { for (let k = 0; k < 6; k++) window.__game.bld.update(1 / 60); });
    const h = await pg.evaluate(() => (document.querySelector('#bld .hint, #bld [data-hint]') || {}).textContent || document.querySelector('#bld').innerText);
    
    if (i % 4 === 0 && shots < 6) { await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/bend_${lvl}_${K}_${++shots}.png`, timeout: 60000 }); }
    if (!(await pg.evaluate(() => window.__game.bld.running))) break;
  }
  const logs = await pg.evaluate(() => window.__game.evLog.map((e) => e.detail || e).filter((s) => /bøyning|svakest/i.test(String(s))).slice(0, 5));
  console.log('logg', JSON.stringify(logs)); console.log( 'resultat', JSON.stringify(await pg.evaluate(() => window.__game.bld.result)));
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
