// R311: meldingen etter første bestått på iPhone 14 (Playwright, ekte berøring via CDP): på et vanlig brobrett (Badebroen, badebro_stang) sier toasten «Bestått! Broen holder.»,
// aldri «Alle rutenett-stedene er bestått!»; i Byggeskolen (lab4) er den som før («Bestått! Sted n er åpnet …»). Bygget er bevisbygget fra stars2_data.js.
// Bilder i <utmappe>. node tools/live_passmsg.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen FPS-krav (ingen GPU).
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
(async () => {
  const out = process.argv[2] || '.'; await new Promise((ok) => srv.listen(+process.argv[3] || 0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; }; const errs = [];
  const { STARS2_DATA } = await import(path.join(root, 'stars2_data.js'));
  const ON = () => { try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.gridlock', 'false'); localStorage.setItem('tlm.gridguide', 'false'); localStorage.setItem('tlm.skole', JSON.stringify({ opened: true, card: 'skipped', done: false })); localStorage.setItem('tlm.intro', '0'); localStorage.setItem('tlm.story', 'false'); } catch (e) { /* ok */ }
    window.__toasts = []; const watch = () => { const t = document.getElementById('toast'); if (!t) return setTimeout(watch, 200); new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.textContent) window.__toasts.push(n.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); }; document.addEventListener('DOMContentLoaded', watch); };
  for (const [level, site, nm, want, never] of [['badebro', 'badebro_stang', 'Badebroen', /Bestått! Broen holder\./, /rutenett-stedene/], ['bygglab', 'lab4', 'Byggeskolen · Fagverk', /Bestått! Sted \d+ er åpnet/, /Broen holder/]]) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate/.test(m.text()) && errs.push(m.text()));
    await pg.addInitScript(ON); await pg.goto(`http://localhost:${port}/?level=${level}`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n); await run(60);
    const cdp = await ctx.newCDPSession(pg), tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const drag = async (x0, y0, x1, y1) => { await tp('touchStart', x0, y0); for (let i = 1; i <= 8; i++) { await tp('touchMove', x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); await pg.waitForTimeout(30); } await run(2); await tp('touchEnd'); await pg.waitForTimeout(120); await run(3); };
    const sp = (u, v) => pg.evaluate(([u, v]) => { const q = window.__game.bld.screenPos(u, v), r = document.querySelector('#bld canvas').getBoundingClientRect(); return { x: r.x + q.x, y: r.y + q.y }; }, [u, v]);
    if (level === 'bygglab') { for (let k = 0; k < 9 && (await pg.evaluate(() => window.__game.bld.siteId)) !== site; k++) { await pg.evaluate(() => window.__game.bld.lab.go(1)); await run(3); } }
    else { await pg.evaluate((id) => { window.__game.bld.open(id, { force: true }); window.__game.tick(4, 1 / 60); }, site); await run(3); const sk = pg.locator('.skcard button[data-sk="skip"]').first(); if (await sk.count()) await sk.click(); await run(3); }
    ok(`${nm}: på stedet ${site}`, (await pg.evaluate(() => window.__game.bld.siteId)) === site);
    for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
    const spec = STARS2_DATA[site].refCheap, info = await pg.evaluate(() => window.__game.bld.grid.info()), an = info.nodes.filter((n) => n.fixed).sort((p, q) => p.u - q.u), pts = [an[0], an[an.length - 1], ...spec.nodes.map(([u, v]) => ({ u, v }))], seen = new Set([0, 1]);
    for (const [a0, c0, m] of spec.rods) { const sw = !seen.has(a0) && seen.has(c0), a = sw ? c0 : a0, c = sw ? a0 : c0; seen.add(a); seen.add(c); await pg.evaluate((m) => window.__game.bld.grid.setMat(m), m); const p = await sp(pts[a].u, pts[a].v), q = await sp(pts[c].u, pts[c].v); await drag(p.x, p.y, q.x, q.y); }
    const loads = await pg.evaluate(() => window.__game.bld.stage.now.loads); let res = null;
    const tryIt = async () => { await pg.evaluate(() => window.__game.bld.startTry()); for (let i = 0; i < 40 && (await pg.evaluate(() => window.__game.bld.running)); i++) await pg.evaluate(() => { for (let q = 0; q < 150 && window.__game.bld.running; q++) window.__game.bld.update(1 / 60, true); }); await run(1); return pg.evaluate(() => window.__game.bld.result); };
    for (const l of loads.length > 1 ? loads : [null]) {
      if (l) { await pg.evaluate(() => window.__game.bld.stopTry()); await run(2); await pg.evaluate(() => window.__game.bld.bux.sheet(false)); await run(2); await pg.locator('#bld .bxmore').first().click(); await run(3); await pg.locator(`#bld .bxsheet .loads button[data-l="${l}"]`).first().click(); await run(2); await pg.evaluate(() => window.__game.bld.bux.sheet(false)); await run(2); }
      res = await tryIt(); if (!(res && res.state === 'won')) break;
    }
    ok(`${nm}: bevisbygget består`, res && res.state === 'won' && (await pg.evaluate((id) => window.__game.bld.stage.passed.includes(id), site)), JSON.stringify(res && res.state));
    await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/passmsg_${site}.png`, timeout: 60000 });
    const toasts = await pg.evaluate(() => window.__toasts), ev = await pg.evaluate(() => window.__game.evLog.filter((e) => /bestått-melding/.test(e.detail || e.d || JSON.stringify(e))).map((e) => JSON.stringify(e)));
    ok(`${nm}: toasten etter første bestått`, toasts.some((t) => want.test(t)), JSON.stringify(toasts));
    ok(`${nm}: ingen feil melding`, !toasts.some((t) => never.test(t)), JSON.stringify(toasts));
    ok(`${nm}: logget`, ev.length >= 1, ev.join(' '));
    await ctx.close();
  }
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
