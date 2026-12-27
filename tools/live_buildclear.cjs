// R239: «Slett alt» i byggeskjermen (Playwright, iPhone 14 stående og liggende; Byggeskolen Bro og Trapp, og Hyllebroen). Ingen GPU: ingen FPS-krav.
// Sjekker: ikonet skjult når tomt, synlig (>= 44 px, ingen overlapp) etter første stav, bekreftelse, SLETT tømmer, ANGRE gir tilbake, AVBRYT beholder.
// node tools/live_buildclear.cjs <utmappe> [port]   (playwright via NODE_PATH; serveren må kjøre). Exit 1 ved feil.
const { chromium, devices } = require('playwright');
(async () => {
  const out = process.argv[2] || '.', port = process.argv[3] || 8539;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const cases = [['Byggeskolen Bro', 'bygglab', 'lab1'], ['Byggeskolen Trapp', 'bygglab', 'lab2'], ['Hyllebroen', 'bro', 'bro1']];
  for (const [vn, opts] of [['stående', devices['iPhone 14']], ['liggende', devices['iPhone 14 landscape']]]) for (const [ln, level, site] of cases) {
    const tag = `${ln} ${vn}`, ctx = await b.newContext({ locale: 'nb-NO', ...opts }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message));
    await pg.addInitScript(() => { try { localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.skole', JSON.stringify({ opened: true, card: 'skipped', done: [] })); } catch (e) {} });
    await pg.goto(`http://localhost:${port}/?level=${level}`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n); await run(30);
    await pg.evaluate((id) => { window.__game.bld.open(id, { force: true }); window.__game.tick(6, 1 / 60); }, site); await run(6);
    const box = (sel) => pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return cs.display !== 'none' && r.width > 0 ? { x: r.x, y: r.y, w: r.width, h: r.height } : null; }, sel);
    ok(`${tag}: skjult når tomt`, !(await box('#bld .clrbtn')));
    const cdp = await ctx.newCDPSession(pg), tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const tap = async (x, y) => { await tp('touchStart', x, y); await pg.waitForTimeout(40); await tp('touchEnd'); await pg.waitForTimeout(200); await run(4); };
    const nodes = () => pg.evaluate(() => window.__game.bld.gridNodes().map((n) => ({ ...n, s: window.__game.bld.screenPos(n.u, n.v) })));
    const n0 = (await nodes()).filter((n) => n.fixed), a = n0[0], tx = a.s.x + 60, ty = a.s.y - 40;
    await tp('touchStart', a.s.x, a.s.y); for (let i = 1; i <= 8; i++) { await tp('touchMove', a.s.x + (tx - a.s.x) * i / 8, a.s.y + (ty - a.s.y) * i / 8); await pg.waitForTimeout(30); } await tp('touchEnd'); await pg.waitForTimeout(200); await run(4);
    const n1 = (await nodes()).length; ok(`${tag}: en stav er lagt`, n1 > n0.length, `${n1} knuter`);
    const bx = await box('#bld .clrbtn'); ok(`${tag}: ikonet vises etter bygging`, !!bx);
    if (bx) {
      ok(`${tag}: treffflate minst 44 px`, bx.w >= 43.5 && bx.h >= 43.5, `${Math.round(bx.w)}x${Math.round(bx.h)}`);
      const others = await pg.evaluate(() => [...document.querySelectorAll('#bld .litei,#bld .bxback,#bld .bxmore,#bld .bxname,#bld .bxlock,#bld .bxundo,#bld .bxgo,#bld .bxmat button,#bld .zoom button,#bld .cnrgrid,#bld .btpl,#bld [data-tp],#bld .bxflag,#bld .bxtop button')].map((e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 ? { c: e.className.toString().split(' ')[0], x: r.x, y: r.y, w: r.width, h: r.height } : null; }).filter(Boolean));
      const ov = others.filter((q) => bx.x < q.x + q.w - 1 && q.x < bx.x + bx.w - 1 && bx.y < q.y + q.h - 1 && q.y < bx.y + bx.h - 1).map((q) => q.c);
      ok(`${tag}: ikke i veien for andre knapper`, ov.length === 0, ov.join(' ') + ' ' + JSON.stringify(bx));
      await pg.screenshot({ path: `${out}/clr_${ln.replace(/ /g, '_')}_${vn}.png` });
      await tap(bx.x + bx.w / 2, bx.y + bx.h / 2);
      ok(`${tag}: bekreftelse vises`, !!(await box('#bld .clrdlg .box')) && /Slette alt/.test(await pg.evaluate(() => document.querySelector('.clrq').textContent)));
      await pg.screenshot({ path: `${out}/clr_${ln.replace(/ /g, '_')}_${vn}_ask.png` });
      const no = await box('#bld [data-clr="no"]'); await tap(no.x + no.w / 2, no.y + no.h / 2);
      ok(`${tag}: AVBRYT beholder byggingen`, (await nodes()).length === n1 && !(await box('#bld .clrdlg .box')));
      const bx2 = await box('#bld .clrbtn'); await tap(bx2.x + bx2.w / 2, bx2.y + bx2.h / 2);
      const yes = await box('#bld [data-clr="yes"]'); ok(`${tag}: SLETT-knapp >= 44 px`, yes && yes.h >= 43.5 && yes.w >= 43.5);
      await tap(yes.x + yes.w / 2, yes.y + yes.h / 2);
      ok(`${tag}: SLETT tømmer`, (await nodes()).length === n0.length, `${(await nodes()).length} knuter`);
      ok(`${tag}: ikonet skjules igjen`, !(await box('#bld .clrbtn')));
      await pg.evaluate(() => document.querySelector('#bld [data-a="undo"]') && 0);
      const undone = await pg.evaluate(() => { const u = document.querySelector('#bld .bxundo'); if (u) u.click(); return !!u; });
      await run(4); ok(`${tag}: ANGRE gir tilbake`, undone && (await nodes()).length === n1, `${(await nodes()).length} knuter`);
    }
    ok(`${tag}: ingen sidefeil`, errs.length === 0, errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
