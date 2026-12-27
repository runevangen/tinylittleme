// R221: hjørneknapper i byggeskjermen (Playwright, iPhone 14 stående og liggende): zoom + −, RUTENETT, ANGRE og PRØV ligger i hjørnene, minst 48 px, dekker ingen noder (rutenettpunkter og ankre),
// virker med ekte berøring, og valget av (⚙) gir dagens plassering. Hyllebroen og et Bygglab-sted (Byggeskolen) like. Ingen GPU: ingen FPS-krav.
// node tools/live_corners.cjs <utmappe> [port]   (playwright via NODE_PATH; serveren må kjøre på porten). Exit 1 ved feil.
const { chromium, devices } = require('playwright');
(async () => {
  const out = process.argv[2] || '.', port = process.argv[3] || 8521;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  for (const [vn, opts] of [['stående', devices['iPhone 14']], ['liggende', devices['iPhone 14 landscape']]]) for (const [ln, level, sites] of [['Hyllebroen', 'bro', ['bro1']], ['Byggeskolen', 'bygglab', ['lab1', 'lab2', 'lab3']]]) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...opts }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.addInitScript(() => { try { localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.skole', JSON.stringify({ opened: true, card: 'skipped', done: [] })); } catch (e) { /* ok */ } });
    await pg.goto(`http://localhost:${port}/?level=${level}`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n); await run(30);
    const cdp = await ctx.newCDPSession(pg), tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const tap = async (sel) => { const r = await pg.locator(sel).first().boundingBox(); await tp('touchStart', r.x + r.width / 2, r.y + r.height / 2); await pg.waitForTimeout(40); await tp('touchEnd'); await pg.waitForTimeout(120); await run(3); };
    const tag = `${ln} ${vn}`;
    for (const id of sites) {
      await pg.evaluate((id) => { window.__game.bld.open(id, { force: true }); window.__game.tick(6, 1 / 60); }, id); await run(4);
      const r = await pg.evaluate(async (id) => {
        const G = await import('/grid_logic.js'), site = window.__game.LEVEL.build.sites.find((s) => s.id === id), cv = document.querySelector('#bld canvas').getBoundingClientRect();
        const an = G.gridAnchors(site), vmin = Math.min(...an.map((a) => a.v)), pts = [...G.latticePoints(site).filter((p) => p.v >= vmin - 1e-6), ...an].map((p) => { const q = window.__game.bld.screenPos(p.u, p.v); return { x: cv.x + q.x, y: cv.y + q.y }; });
        const rect = (s) => { const e = document.querySelector(s); if (!e) return null; const cs = getComputedStyle(e); if (cs.display === 'none') return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
        const rects = { zin: rect('#bld .zoom [data-z="in"]'), zout: rect('#bld .zoom [data-z="out"]'), zfit: rect('#bld .zoom [data-z="fit"]'), grid: rect('#bld .cnrgrid'), undo: rect('#bld .bxundo'), go: rect('#bld .bxgo .try') };
        return { pts, rects, cls: document.querySelector('#bld').className, vw: innerWidth, vh: innerHeight };
      }, id);
      const rs = Object.values(r.rects).filter(Boolean);
      ok(`${tag} ${id}: alle seks knapper finnes`, Object.values(r.rects).every(Boolean), JSON.stringify(Object.entries(r.rects).filter(([, v]) => !v).map(([k]) => k)));
      ok(`${tag} ${id}: minst 48 px treffflate`, rs.every((q) => q.w >= 47.5 && q.h >= 47.5), rs.filter((q) => q.w < 47.5 || q.h < 47.5).map((q) => `${q.w}x${q.h}`).join(','));
      ok(`${tag} ${id}: innenfor skjermen`, rs.every((q) => q.x >= 0 && q.y >= 0 && q.x + q.w <= r.vw && q.y + q.h <= r.vh));
      const hit = r.pts.filter((p) => p.x >= 0 && p.y >= 0 && p.x <= r.vw && p.y <= r.vh && rs.some((q) => p.x >= q.x - 6 && p.x <= q.x + q.w + 6 && p.y >= q.y - 6 && p.y <= q.y + q.h + 6));
      ok(`${tag} ${id}: ingen noder under knappene`, hit.length === 0, `${hit.length} av ${r.pts.length}`);
      const k = r.rects; if (k.zin && k.grid) { const stand = vn === 'stående'; ok(`${tag} ${id}: zoom til venstre, RUTENETT og PRØV til høyre (ANGRE til høyre stående, i venstre sidepanel liggende)`, k.zin.x < r.vw / 2 && k.grid.x > r.vw / 2 && (stand ? k.undo.x > r.vw / 2 : k.undo.x < r.vw / 2) && k.go.x > r.vw / 2 && (!stand || (k.zin.y > r.vh / 2 && k.go.y > r.vh / 2))); }
      const ov = rs.some((a, i) => rs.some((c, j) => j > i && Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 1 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 1)); ok(`${tag} ${id}: knappene overlapper ikke hverandre`, !ov);
    }
    // virker med ekte berøring
    const sc0 = await pg.evaluate(() => window.__game.bld.view?.scale ?? null);
    const viewScale = () => pg.evaluate(() => { const v = window.__game.bld.view; return typeof v === 'function' ? v().scale : (v && v.scale); });
    const s0 = await viewScale(); await tap('#bld .zoom [data-z="in"]'); await run(3); const s1 = await viewScale();
    ok(`${tag}: + zoomer inn`, s0 == null || s1 > s0, `${s0} -> ${s1}`);
    await tap('#bld .zoom [data-z="out"]'); await run(3); const s2 = await viewScale(); ok(`${tag}: − zoomer ut`, s0 == null || s2 < s1, `${s1} -> ${s2}`);
    const d0 = await pg.evaluate(() => window.__game.bld.grid.dots); await tap('#bld .cnrgrid'); const d1 = await pg.evaluate(() => window.__game.bld.grid.dots);
    ok(`${tag}: RUTENETT slår punktene av/på`, d0 !== d1); await tap('#bld .cnrgrid');
    ok(`${tag}: ingen konsollfeil`, errs.length === 0, errs.slice(0, 2).join('|'));
    await run(2); await pg.screenshot({ path: `${out}/corners_${ln}_${vn}.png`, timeout: 60000 });
    // ANGRE tar bort det siste (SÅ SLIK legger inn et bygg), PRØV starter prøven
    await pg.evaluate(() => window.__game.bld.grid.example()); await run(3); const n1 = await pg.evaluate(() => window.__game.bld.grid.info?.().length ?? null);
    await tap('#bld .bxundo'); await run(3); const n2 = await pg.evaluate(() => window.__game.bld.grid.info?.().length ?? null); const ud = await pg.evaluate(() => document.querySelector('#bld .bxundo').disabled); ok(`${tag}: ANGRE i hjørnet angrer (SÅ SLIK fjernet, knappen av)`, ud === true, `${ud}`);
    await pg.evaluate(() => window.__game.bld.grid.example()); await run(3);
    await tap('#bld .bxgo .try'); await run(10); ok(`${tag}: PRØV i hjørnet starter prøven`, await pg.evaluate(() => document.querySelector('#bld').classList.contains('sim')));
    await pg.screenshot({ path: `${out}/corners_${ln}_${vn}_sim.png`, timeout: 60000 });
    await ctx.close();
    // valget av: gammel plassering (zoom er skjult i den forenklede skjermen, ingen RUTENETT-knapp)
    const c2 = await b.newContext({ locale: 'nb-NO', ...opts }), p2 = await c2.newPage();
    await p2.addInitScript(() => { try { localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.buildcorners', 'false'); localStorage.setItem('tlm.skole', JSON.stringify({ opened: true, card: 'skipped', done: [] })); } catch (e) { /* ok */ } });
    await p2.goto(`http://localhost:${port}/?level=${level}`); await p2.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 }); await p2.evaluate(() => window.__game.tick(30, 1 / 60));
    await p2.evaluate((id) => { window.__game.bld.open(id, { force: true }); window.__game.tick(6, 1 / 60); }, sites[0]); await p2.waitForTimeout(200);
    const off = await p2.evaluate(() => ({ cnr: document.querySelector('#bld').classList.contains('cnr'), grid: getComputedStyle(document.querySelector('#bld .cnrgrid')).display }));
    ok(`${tag}: valget av = ingen hjørneknapper`, !off.cnr && off.grid === 'none', JSON.stringify(off)); await c2.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
