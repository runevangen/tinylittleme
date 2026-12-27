// R323: BLYANT tåler mer, iPhone 14 (Playwright) i Byggeskolen. Sted 16 (Langt spenn): trekantbroen av bare BLYANT (stedets fasit, lagt inn med byggekoden) bærer
// stedets tunge sekk rolig og deretter STOR SEKK i sekk-stigen; PRØV-loggen sier hvor sterk blyanten er. Bilde før, midt i PRØV og etter.
// Bilder i <utmappe>. node tools/live_pencil.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen FPS-krav (ingen GPU: ekte FPS og følelse testes på iPhone).
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const CODE16 = 'TLM1.WzIsImxhYjE2IixbWy01MjUwLDBdLFstMzUwMCwwXSxbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzM1MDAsMF0sWzUyNTAsMF0sWy01MjUwLDM1MDBdLFstMTc1MCwzNTAwXSxbMTc1MCwzNTAwXSxbNTI1MCwzNTAwXV0sW1swLDIsMF0sWzIsMywwXSxbMyw0LDBdLFs0LDUsMF0sWzUsNiwwXSxbNiw3LDBdLFs3LDgsMF0sWzgsMSwwXSxbOSwxMCwwXSxbMTAsMTEsMF0sWzExLDEyLDBdLFswLDksMF0sWzMsOSwwXSxbMywxMCwwXSxbNSwxMCwwXSxbNSwxMSwwXSxbNywxMSwwXSxbNywxMiwwXSxbMSwxMiwwXV1d.213qy8';   // sted 16: fasiten, trekantbro (Warren) av bare tre/BLYANT
(async () => {
  const out = process.argv[2] || '.'; await new Promise((ok) => srv.listen(+process.argv[3] || 0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; }; const errs = [];
  const ON = () => { try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.gridlock', 'false'); localStorage.setItem('tlm.gridguide', 'false'); localStorage.setItem('tlm.skole', JSON.stringify({ opened: true, card: 'skipped', done: false })); localStorage.setItem('tlm.intro', '0'); localStorage.setItem('tlm.story', 'false'); localStorage.setItem('tlm.introsweep', 'false'); } catch (e) { /* ok */ } };
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate/.test(m.text()) && errs.push(m.text()));
  await pg.addInitScript(ON);
  await pg.goto(`http://localhost:${port}/?level=bygglab`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 });
  const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n); await run(60);
  await pg.evaluate(() => { const G = window.__game; for (let i = 1; i <= 15; i++) G.bld.stage.markPassed('lab' + i); G.bld.open('lab1', { force: true }); G.tick(4, 1 / 60); for (let i = 0; i < 15; i++) { G.bld.lab.go(1); G.tick(6, 1 / 60); } });   // som tools/live_tunnel.cjs: sted 1 og bla fram til sted 16 await run(3); const sk = pg.locator('.skcard button[data-sk="skip"]').first(); if (await sk.count()) await sk.click(); await run(3);
  ok('Byggeskolen sted 16 er åpen', (await pg.evaluate(() => window.__game.bld.siteId)) === 'lab16');
  for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
  ok('byggekoden (trekantbro av BLYANT) legges inn', await pg.evaluate((c) => window.__game.bld.importText(c), CODE16)); await pg.evaluate(() => window.__game.bld.update(0.05, true)); await run(2);
  await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/pencil_lab16_bygg.png`, timeout: 60000 });
  ok('PRØV starter', await pg.evaluate(() => window.__game.bld.startTry()));
  await pg.evaluate(() => { for (let q = 0; q < 170 && window.__game.bld.running; q++) window.__game.bld.update(1 / 60, true); }); await run(1);
  await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/pencil_lab16_prov.png`, timeout: 60000 });
  // kjør prøven ferdig (og sekk-stigen som starter av seg selv etter bestått)
  let first = null;
  for (let i = 0; i < 120; i++) {
    const st = await pg.evaluate(() => ({ running: window.__game.bld.running, res: window.__game.bld.result?.state, sack: window.__game.bld.sack() }));
    if (!first && !st.running && st.res && st.res !== 'run') { first = st.res; await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/pencil_lab16_bestatt.png`, timeout: 60000 }); }
    if (!st.running && st.sack.done) break;
    if (!st.running) await pg.evaluate(() => { window.__game.bld.update(0.5, true); });
    await pg.evaluate(() => { for (let q = 0; q < 150 && window.__game.bld.running; q++) window.__game.bld.update(1 / 60, true); });
  }
  const r = await pg.evaluate(() => ({ res: window.__game.bld.result?.state, sack: window.__game.bld.sack() })), ev = await pg.evaluate(() => window.__game.evLog.map((e) => String(e.detail || e.d || '')).filter((d) => /^prøv |sekk-stige/.test(d)));
  ok('blyantbroen bærer stedets tunge sekk', first === 'won', String(first));
  ok('og STOR SEKK i sekk-stigen', r.sack.done && r.sack.done.best >= 1, JSON.stringify(r.sack.done));
  ok('PRØV-loggen sier hvor sterk blyanten er', ev.some((d) => /stiv fysikk på \(blyant trykk x2\.2, strekk x1\.2, bøy x1\.2\)/.test(d)), ev.filter((d) => /^prøv /.test(d)).slice(-1).join('').slice(-200));
  await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/pencil_lab16_sekk.png`, timeout: 60000 });
  await ctx.close();
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
