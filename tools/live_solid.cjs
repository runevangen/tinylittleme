// R250: solide staver (Playwright, iPhone 14): Byggeskolen sted 8 (Familie). Bygger løsningen med LEGG TIL NESTE BIT, kjører PRØV og tar skjermbilder under kjøringen.
// node tools/live_solid.cjs <utmappe>. Miljøet har ingen GPU: ingen FPS-krav.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MIME[path.extname(p)] || 'application/octet-stream'); r.end(fs.readFileSync(p)); });
(async () => {
  const out = process.argv[2] || '.'; await new Promise((o) => srv.listen(0, o)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const LAB = JSON.parse(fs.readFileSync(path.join(root, 'levels/bygglab.level.json'), 'utf8')).build.sites.filter((x) => x.lab), n = LAB[7].grid.solution.rods.length;
  for (const [vn, dev] of [['staaende', 'iPhone 14'], ['liggende', 'iPhone 14 landscape']]) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices[dev] }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.addInitScript(() => { try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.gridlock', 'false'); localStorage.setItem('tlm.labfails', JSON.stringify({ lab8: 1 })); localStorage.setItem('tlm.buildlite', 'false'); } catch {} });
    await pg.goto(`http://localhost:${port}/?level=bygglab`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 120000 });
    const run = (k) => pg.evaluate((k) => window.__game.tick(k, 1 / 60), k); await run(30);
    await pg.evaluate(() => { for (let i = 0; i < 7; i++) window.__game.bld.lab.go(1); window.__game.tick(6, 1 / 60); }); await run(8);
    const click = (sel) => pg.locator(sel).first().evaluate((e) => e.click());
    await click('#bld .lhint.on'); await run(6);
    for (let i = 1; i <= n; i++) { await click('#bld .lhpc.on'); await run(4); }
    await click('#bld button[data-bx="try"], #bld button[data-a="try"]'); await run(2);
    let k = 0, shots = 0;
    for (let i = 0; i < 400 && (await pg.evaluate(() => window.__game.bld.running)); i++) {
      await pg.evaluate(() => window.__game.bld.update(1 / 30, true)); k++;
      if (k % 12 === 0 && shots < 4) { shots++; await pg.screenshot({ path: `${out}/solid_${vn}_${shots}.png`, timeout: 60000 }); }
    }
    const res = await pg.evaluate(() => window.__game.bld.result); ok(`${vn}: PRØV vinner`, res && res.state === 'won', JSON.stringify(res));
    await pg.screenshot({ path: `${out}/solid_${vn}_slutt.png`, timeout: 60000 });
    ok(`${vn}: ingen konsollfeil`, errs.length === 0, errs.slice(0, 3).join(' | ')); await ctx.close();
  }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
