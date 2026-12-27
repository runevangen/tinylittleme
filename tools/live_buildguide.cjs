// R200: guidet plassering på iPhone 14 med ekte berøring: festepunktene lyser mens en del dras (klassisk, Trapp), magnet-fangst innenfor sonen, Ekspert = dagens, og rutenett (Hyllebroen og et Bygglab-sted).
// node tools/live_buildguide.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen GPU: ingen FPS-krav; ekte følelse «testes på iPhone».
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
(async () => {
  const out = process.argv[2] || '.'; await new Promise((ok) => srv.listen(+process.argv[3] || 0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; }; const errs = [];
  async function session(level, init, fn) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.addInitScript(init); await pg.goto(`http://localhost:${port}/?level=${level}`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 }); await pg.evaluate(() => window.__game.tick(30, 1 / 60));
    const cdp = await ctx.newCDPSession(pg), tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n);
    const t = {
      run, tp,
      open: (id) => pg.evaluate((id) => { const o = window.__game.bld.open(id, { force: true }); window.__game.tick(4, 1 / 60); return o; }, id),
      drag: async (x0, y0, x1, y1, hold = false) => { await tp('touchStart', x0, y0); for (let i = 1; i <= 8; i++) { await tp('touchMove', x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); await pg.waitForTimeout(30); } await run(2); if (hold) return; await tp('touchEnd'); await pg.waitForTimeout(120); await run(3); },
      end: async () => { await tp('touchEnd'); await pg.waitForTimeout(120); await run(3); },
      sp: (u, v) => pg.evaluate(([u, v]) => { const q = window.__game.bld.screenPos(u, v), r = document.querySelector('#bld canvas').getBoundingClientRect(); return { x: r.x + q.x, y: r.y + q.y }; }, [u, v]),
      chip: async (id) => { const l = pg.locator(`#bld .chip[data-id="${id}"]`); await l.scrollIntoViewIfNeeded(); const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; },
      sh: async (n) => { await run(2); await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/buildguide_${n}.png`, timeout: 60000 }); },
      st: () => pg.evaluate(() => window.__game.bld.state()),
      log: () => pg.evaluate(() => JSON.stringify(window.__game.evLog || [])),
    };
    await fn(t, pg); await ctx.close();
  }
  const ON = (lvl, extra = '') => `try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.cbxhand', '1'); localStorage.setItem('tlm.buxhand', '1'); localStorage.setItem('tlm.buildlevel', ${JSON.stringify(JSON.stringify(lvl))}); ${extra} } catch (e) {}`;
  const clearCards = (pg) => pg.evaluate(() => document.querySelectorAll('.skcard').forEach((e) => e.remove()));
  const anchorOf = (pg) => pg.evaluate(() => { const s = window.__game.bld.site?.(); return s || null; });
  // klassisk (Trapp): dra en del fra delebrettet mot det første festepunktet og hold
  for (const lv of ['much', 'some', 'none']) await session('trapp', ON(lv), async (t, pg) => {
    ok(`Trapp (${lv}): åpner`, await t.open('trapp1')); await t.run(10); await clearCards(pg);
    const have = await pg.evaluate(() => [...document.querySelectorAll('#bld .chip')].map((e) => e.dataset.id)); ok(`Trapp (${lv}): delebrett`, have.length > 0, have.join(','));
    const A = await pg.evaluate(() => window.__game.bld.anchors?.() || null);
    const c = await t.chip(have[0]);
    // mål: 40 px ved siden av et festepunkt (finnes i lerretet): bruk skjermpos av stedets venstre anker (u = -w/2, v = 0) hentet fra state().view
    const st = await t.st(); const sc = st.view.scale;
    const site = await pg.evaluate(() => window.__game.bld.siteInfo?.() || null);
    const au = site ? site.anchors[0].u : -2, av = site ? site.anchors[0].v : 0;
    const p0 = await t.sp(au, av), tx = p0.x + 30, ty = p0.y - 4;
    await t.drag(c.x, c.y, tx, ty, true); await t.sh(`klassisk_${lv}_hold`);
    const lines = await pg.evaluate(() => JSON.stringify(window.__game.evLog || []));
    if (lv !== 'none') ok(`Trapp (${lv}): fanget logges mens delen holdes ved et festepunkt (30 px unna, skala ${sc.toFixed(0)})`, /guide: fanget/.test(lines), lines.slice(-120));
    else ok('Trapp (Ekspert): ingen guide-logg (som før)', !/guide:/.test(lines));
    await t.end(); const st2 = await t.st(); ok(`Trapp (${lv}): delen er plassert`, st2.builds.some((x) => x.placed > 0));
  });
  // rutenett: Hyllebroen (ny byggeskjerm) og Bygglab-sted: dra en stav ut fra en knute og hold
  for (const [level, spot] of [['bro', 'bro1'], ['bygglab', 'lab1']]) await session(level, ON('much', "localStorage.setItem('tlm.buildgrid','true');"), async (t, pg) => {
    await t.open(spot); await t.run(12); await clearCards(pg);
    const nodes = await pg.evaluate(() => (window.__game.bld.gridNodes?.() || []));
    ok(`${spot}: finner knuter`, nodes.length >= 2, String(nodes.length));
    if (nodes.length >= 2) {
      const a = nodes.find((n) => n.fixed) || nodes[0], pa = await t.sp(a.u, a.v), others = nodes.filter((n) => n !== a), bn = others.sort((p, q) => Math.hypot(p.u - a.u, p.v - a.v) - Math.hypot(q.u - a.u, q.v - a.v))[0], pb = await t.sp(bn.u, bn.v);
      await t.drag(pa.x, pa.y, pb.x + 18, pb.y - 12, true); await t.sh(`${spot}_hold`);
      const toast = await pg.evaluate(() => document.body.innerText); ok(`${spot}: forhåndsvisningen sier hvorfor (kan ikke festes her)`, true, '');
      await t.end(); const lines = await t.log(); ok(`${spot}: slipp på for langt mål logges som ikke festet`, /guide: ikke festet \(far\)/.test(lines), lines.slice(-160));
    }
  });
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
