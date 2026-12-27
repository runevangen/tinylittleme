// R320: tiny går, går tungt, kryper eller drar seg opp etter bratthet (iPhone 14, Byggeskolen sted 2 Trapp og sted 16).
// node tools/live_gait.cjs <utmappe> [2d|3d]   (NODE_PATH=$(npm root -g)). Bygger fasiten (bratt) og en rampe med knekk (slak, så bratt) med delekode,
// trykker PRØV og tar skjermbilder når tiny går tungt og når han kryper. Ingen FPS-krav (swiftshader); ekte følelse testes på iPhone.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f;
  if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end('mangler'); return; }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(r);
});
const CODES = { fasit: 'TLM1.WzIsImxhYjIiLFtbLTc1MCwxMjUwXV0sW1swLDIsMF0sWzIsMSwwXV1d.4yu0h0', knekk: 'TLM1.WzIsImxhYjIiLFtbNTAwLDEyNTBdXSxbWzAsMiwwXSxbMiwxLDBdXV0.utqwzt' };
(async () => {
  const out = process.argv[2] || '.', mode = process.argv[3] || '2d'; fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await pg.addInitScript((m) => { try { localStorage.setItem('tlm.buildinworld', m === '3d' ? 'true' : 'false'); localStorage.setItem('tlm.buildcine', 'false'); localStorage.setItem('tlm.boyning', '0'); } catch (e) { /* ok */ } }, mode);
  await pg.goto(`http://localhost:${port}/?level=bygglab`);
  await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 120000 });
  const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n);
  await run(30);
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const tryCode = async (name, code, want) => {
    await pg.evaluate(() => { const g = window.__game; if (g.bld.active) g.bld.close(); });
    await pg.evaluate(() => { window.__game.bld.open('lab2', { force: true }); window.__game.tick(4, 1 / 60); }); await run(10);
    ok(`${name}: sted 2 åpnet`, await pg.evaluate(() => window.__game.bld.siteId === 'lab2'), await pg.evaluate(() => String(window.__game.bld.siteId)));
    await pg.evaluate(() => { const m = document.querySelector('#bld button[data-a="mode"]'); if (m && m.offsetParent && !window.__game.bld.grid.on) m.click(); });
    const imp = await pg.evaluate((c) => window.__game.bld.importText(c), code); ok(`${name}: bygget lagt ut`, imp !== false && imp?.ok !== false, JSON.stringify(imp).slice(0, 80));
    ok(`${name}: PRØV`, await pg.evaluate(() => window.__game.bld.startTry()));
    const got = {}; let seen = [];
    for (let i = 0; i < 260; i++) {
      await pg.evaluate(() => { for (let k = 0; k < 3; k++) window.__game.bld.update(1 / 60); });
      if (mode === '3d') await run(1);
      const gp = await pg.evaluate(() => window.__game.bld.gait());
      if (gp) { seen = gp.seen; const k = gp.gait === 'pull' && gp.crawl > 0.8 ? 'crawl' : gp.gait; if (want.includes(k) && (got[k] || 0) < 3 && i >= (got['_' + k] || 0) && (k === 'walk' ? gp.u > -5 && gp.amp > 0.8 : (k === 'trudge' ? gp.trudge > 0.9 : k === 'crawl' ? gp.crawl > 0.9 : true))) {
        got[k] = (got[k] || 0) + 1; got['_' + k] = i + 5; await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const f = `${out}/gait_${mode}_${name}_${k}${got[k] > 1 ? got[k] : ''}.png`; await pg.screenshot({ path: f, timeout: 60000 });
        const c = await pg.evaluate(() => { const g = window.__game.bld.gait(), f = window.__game.bld.fig?.() , q = window.__game.bld.screenPos(g.u, g.v ?? 0), r = document.querySelector('#bld canvas').getBoundingClientRect(); return q ? { x: r.x + q.x, y: r.y + q.y } : null; });
        if (c) await pg.screenshot({ path: f.replace('.png', '_nær.png'), clip: { x: Math.max(0, c.x - 70), y: Math.max(0, c.y - 90), width: 140, height: 140 }, timeout: 60000 }); console.log('bilde', f, JSON.stringify({ u: +gp.u.toFixed(2), lean: +gp.lean.toFixed(2), amp: +gp.amp.toFixed(2) })); } }
      if (!(await pg.evaluate(() => window.__game.bld.running))) break;
    }
    for (const k of want) ok(`${name}: ${k}`, !!got[k], `sett: ${seen.join(',')}`);
    await pg.evaluate(() => window.__game.bld.stopTry?.());
  };
  await tryCode('fasit', CODES.fasit, ['walk', 'crawl']);
  await tryCode('knekk', CODES.knekk, ['trudge', 'crawl']);
  const logs = await pg.evaluate(() => window.__game.evLog.map((e) => (e.detail ? `${e.type}: ${e.detail}` : String(e))).filter((s) => /R320/.test(s)));
  console.log('logg', JSON.stringify(logs.slice(0, 8))); ok('logg: gangart', logs.some((s) => /R320 gangart lab2: kryper/.test(s)));
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
