// R236: «Lite tekst» i byggeskjermen (Playwright, iPhone 14 stående og liggende; Byggeskolen Bro og Trapp, og Hyllebroen). Ingen GPU: ingen FPS-krav.
// Sjekker: ordene vises i begynnelsen og skjules etter første stav, (i) viser dem, valgt stav gir bare ikoner (ingen overlapp, treffflater >= 44 px),
// «Lite tekst» av gir dagens tekster. node tools/live_buildlite.cjs <utmappe> [port]   (playwright via NODE_PATH; serveren må kjøre). Exit 1 ved feil.
const { chromium, devices } = require('playwright');
(async () => {
  const out = process.argv[2] || '.', port = process.argv[3] || 8523;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const cases = [['Byggeskolen Bro', 'bygglab', 'lab1'], ['Byggeskolen Trapp', 'bygglab', 'lab2'], ['Hyllebroen', 'bro', 'bro1']];
  for (const [vn, opts] of [['stående', devices['iPhone 14']], ['liggende', devices['iPhone 14 landscape']]]) for (const lite of [true, false]) for (const [ln, level, site] of cases) {
    if (!lite && ln !== 'Byggeskolen Bro') continue;
    const tag = `${ln} ${vn}${lite ? '' : ' (lite av)'}`, ctx = await b.newContext({ locale: 'nb-NO', ...opts }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message));
    await pg.addInitScript((lite) => { try { localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.skole', JSON.stringify({ opened: true, card: 'skipped', done: [] })); localStorage.setItem('tlm.buildlite', lite ? 'true' : 'false'); } catch (e) { /* ok */ } }, lite);
    await pg.goto(`http://localhost:${port}/?level=${level}`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n); await run(30);
    await pg.evaluate((id) => { window.__game.bld.open(id, { force: true }); window.__game.tick(6, 1 / 60); }, site); await run(6);
    const vis = (sel) => pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return cs.display !== 'none' && r.width > 0 && r.height > 0; }, sel);
    const txt = (sel) => pg.evaluate((s) => (document.querySelector(s) || {}).textContent || '', sel);
    // begynnelsen: ordene står på skjermen (steglinja eller hjelpelinja)
    const startWords = (await vis('#bld .hint')) || (await vis('#bld .bhstep'));
    ok(`${tag}: i begynnelsen vises hjelpeordene`, startWords);
    ok(`${tag}: (i)-knappen ${lite ? 'finnes' : 'er skjult'}`, (await vis('#bld .litei')) === lite);
    const cdp = await ctx.newCDPSession(pg), tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const nodes = () => pg.evaluate(() => window.__game.bld.gridNodes().map((n) => ({ ...n, s: window.__game.bld.screenPos(n.u, n.v) })));
    const tap = async (x, y) => { await tp('touchStart', x, y); await pg.waitForTimeout(40); await tp('touchEnd'); await pg.waitForTimeout(150); await run(4); };
    const n0 = (await nodes()).filter((n) => n.fixed), a = n0[0], c = n0[n0.length - 1];
    const tx = a.s.x + (c.s.x - a.s.x) * 0.45, ty = a.s.y - 40;
    await tp('touchStart', a.s.x, a.s.y); for (let i = 1; i <= 8; i++) { await tp('touchMove', a.s.x + (tx - a.s.x) * i / 8, a.s.y + (ty - a.s.y) * i / 8); await pg.waitForTimeout(30); } await tp('touchEnd'); await pg.waitForTimeout(200); await run(4);
    const after = (await nodes()); ok(`${tag}: en stav er lagt`, after.length > n0.length, `${after.length} knuter`);
    await run(2);
    const gone = !(await vis('#bld .hint')) && !(await vis('#bld .bhstep'));
    ok(`${tag}: ${lite ? 'banner og hjelpelinje skjules etter første stav' : 'tekstene står som før (lite av)'}`, lite ? gone : !gone);
    // velg staven (trykk midt på)
    await tap((a.s.x + tx) / 2, (a.s.y + ty) / 2); await run(3);
    const boxes = await pg.evaluate(() => [...document.querySelectorAll('#bld .rolebtn,#bld .bxdel,#bld .bxcopy,#bld .gsw,#bld .litei,#bld .gtruss button,#bld [data-tr]')].filter((e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return cs.display !== 'none' && r.width > 0; }).map((e) => { const r = e.getBoundingClientRect(); return { c: e.className.toString().split(' ')[0] || e.tagName, x: r.x, y: r.y, w: r.width, h: r.height, t: (e.textContent || '').trim().slice(0, 14) }; }));
    console.log('   ', JSON.stringify(boxes.map((q) => `${q.c}[${q.t}] ${Math.round(q.x)},${Math.round(q.y)} ${Math.round(q.w)}x${Math.round(q.h)}`)));
    if (lite) {
      const hasRole = boxes.find((q) => q.c === 'rolebtn'); if (hasRole) ok(`${tag}: GULV/BJELKE uten ord`, !/GULV|BJELKE/.test(await txt('#bld .rolebtn')) || !(await pg.evaluate(() => [...document.querySelectorAll('#bld .rolebtn b')].some((e) => getComputedStyle(e).display !== 'none'))));
      let ov = []; for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const p = boxes[i], q = boxes[j]; if (p.x < q.x + q.w - 1 && q.x < p.x + p.w - 1 && p.y < q.y + q.h - 1 && q.y < p.y + p.h - 1) ov.push(`${p.c}/${q.c}`); }
      ok(`${tag}: ingen knapper overlapper hverandre`, ov.length === 0, ov.join(' '));
      const small = boxes.filter((q) => q.w < 43.5 || q.h < 43.5); ok(`${tag}: treffflater minst 44 px`, small.length === 0, small.map((q) => `${q.c} ${Math.round(q.w)}x${Math.round(q.h)}`).join(' '));
      const bxdel = boxes.find((q) => q.c === 'bxdel'); const bxcopy = boxes.find((q) => q.c === 'bxcopy');
      if (bxcopy) ok(`${tag}: KOPIER er et ikon`, bxcopy.t === '' && bxcopy.w <= 70, `${bxcopy.t}`);
      // (i) åpner boble med ordene
      const ib = boxes.find((q) => q.c === 'litei'); ok(`${tag}: (i) synlig`, !!ib);
      if (ib) { await tap(ib.x + ib.w / 2, ib.y + ib.h / 2); await run(3); ok(`${tag}: (i) åpner hjelpen`, (await vis('#bld .litebub')) && (await txt('#bld .litebub')).length > 20, (await txt('#bld .litebub')).slice(0, 60)); await pg.screenshot({ path: `${out}/lite_${ln.replace(/ /g, '_')}_${vn}_i.png` }); await tap(Math.round(ib.x + 150), Math.round(ib.y + 300)); await run(2); ok(`${tag}: trykk utenfor lukker hjelpen`, !(await vis('#bld .litebub'))); }
    }
    await pg.screenshot({ path: `${out}/lite_${ln.replace(/ /g, '_')}_${vn}${lite ? '' : '_av'}.png` });
    ok(`${tag}: ingen sidefeil`, errs.length === 0, errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
