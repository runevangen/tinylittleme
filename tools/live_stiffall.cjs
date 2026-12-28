// R315: stiv Familie-fysikk på alle brobrett, iPhone 14 (Playwright). På Hyllebroen runde 2 (bro2/hylle2) og Kjøkkenbroen runde 2 (kjokkenbro2/kjk2, største spenn):
// fysikkmerket viser Familie, VIS MEG legger ut fasiten (R310/R313), PRØV logger «byggefysikk familie … stiv fysikk på», og broen består med lite nedbøyning. Bilde midt i PRØV og etter.
// Bilder i <utmappe>. node tools/live_stiffall.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen FPS-krav (ingen GPU: ekte FPS testes på iPhone).
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
(async () => {
  const out = process.argv[2] || '.'; await new Promise((ok) => srv.listen(+process.argv[3] || 0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; }; const errs = [];
  const ON = () => { try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.gridlock', 'false'); localStorage.setItem('tlm.gridguide', 'false'); localStorage.setItem('tlm.skole', JSON.stringify({ opened: true, card: 'skipped', done: false })); localStorage.setItem('tlm.intro', '0'); localStorage.setItem('tlm.story', 'false'); localStorage.setItem('tlm.introsweep', 'false'); } catch (e) { /* ok */ } };
  for (const [level, site, nm] of [['bro2', 'hylle2', 'Hyllebroen runde 2'], ['kjokkenbro2', 'kjk2', 'Kjøkkenbroen runde 2']]) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate/.test(m.text()) && errs.push(m.text()));
    await pg.addInitScript(ON); await pg.addInitScript(([lv, id]) => { try { localStorage.setItem('tlm.reqfails', JSON.stringify({ [lv]: { [id]: 5 } })); } catch (e) { /* ok */ } }, [level, site]);
    await pg.goto(`http://localhost:${port}/?level=${level}`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n); await run(60);
    await pg.evaluate((id) => { window.__game.bld.open(id, { force: true }); window.__game.tick(4, 1 / 60); }, site); await run(3); const sk = pg.locator('.skcard button[data-sk="skip"]').first(); if (await sk.count()) await sk.click(); await run(3);
    ok(`${nm}: på stedet ${site}`, (await pg.evaluate(() => window.__game.bld.siteId)) === site);
    for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
    await pg.evaluate(() => window.__game.bld.update(0.05, true)); await run(2);
    const badge = await pg.evaluate(() => { const e = document.querySelector('#bld .bfam'); return { mode: window.__game.bld.fam.mode, on: !!e && e.classList.contains('on'), text: e ? e.textContent : '' }; });
    ok(`${nm}: Familie som standard, merket vises`, badge.mode === 'familie' && badge.on && /Familie/.test(badge.text), JSON.stringify(badge));
    await pg.screenshot({ path: `${out}/stiffall_${site}_merke.png`, timeout: 60000 });
    const btn = pg.locator('#bld .bhelp [data-bh="show"]').first(); ok(`${nm}: VIS MEG finnes`, (await btn.count()) > 0); if (await btn.count()) { await btn.click(); await run(3); }
    await pg.evaluate(() => window.__game.bld.startTry()); await pg.evaluate(() => { for (let q = 0; q < 150 && window.__game.bld.running; q++) window.__game.bld.update(1 / 60, true); }); await run(1);
    await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/stiffall_${site}_prov.png`, timeout: 60000 });
    for (let i = 0; i < 40 && (await pg.evaluate(() => window.__game.bld.running)); i++) await pg.evaluate(() => { for (let q = 0; q < 150 && window.__game.bld.running; q++) window.__game.bld.update(1 / 60, true); }); await run(1);
    const r = await pg.evaluate(() => window.__game.bld.result), ev = await pg.evaluate(() => window.__game.evLog.map((e) => String(e.detail || e.d || '')).filter((d) => /^prøv /.test(d)));
    ok(`${nm}: PRØV logger stiv Familie`, ev.some((d) => /byggefysikk familie .*stiv fysikk på/.test(d)), ev.slice(-1).join(''));
    ok(`${nm}: fasiten består`, r && r.state === 'won', JSON.stringify(r && r.state));
    await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/stiffall_${site}_bestatt.png`, timeout: 60000 });
    await ctx.close();
  }
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
