// R313: hjelp og VIS MEG på alle brobrett, iPhone 14 (Playwright). På Hyllebroen runde 2 (bro2/hylle2, rutenett), Hyllebroen (bro1, rutenett i minnet) og Vippe (vippe/vippe1, klassisk), som ikke er påkrevde steder:
// fem mislykkede PRØV uten bygg gir hint etter 3 og VIS MEG etter 5; VIS MEG legger ut løsningen (rutenett: fasiten fra R310), og PRØV består etterpå. I Byggeskolen (lab4) kommer ikke denne linjen.
// Bilder i <utmappe>. node tools/live_helpall.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen FPS-krav (ingen GPU).
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
(async () => {
  const out = process.argv[2] || '.'; await new Promise((ok) => srv.listen(+process.argv[3] || 0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; }; const errs = [];
  const ON = () => { try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.gridlock', 'false'); localStorage.setItem('tlm.gridguide', 'false'); localStorage.setItem('tlm.skole', JSON.stringify({ opened: true, card: 'skipped', done: false })); localStorage.setItem('tlm.intro', '0'); localStorage.setItem('tlm.story', 'false'); } catch (e) { /* ok */ } };
  // [brett, sted, navn, feilforsøk lagret fra før (tlm.reqfails), alle deler åpne]. Hyllebroen: 2 lagret + 3 ekte mislykkede PRØV (en stav som ikke rekker over). Vippe: 5 lagret (tellingen er den samme koden).
  for (const [level, site, nm, pre, allParts] of [['bro2', 'hylle2', 'Hyllebroen runde 2', 2, true], ['bro', 'bro1', 'Hyllebroen (rutenett i minnet)', 5, true], ['vippe', 'vippe1', 'Vippe uten funne deler', 5, false], ['vippe', 'vippe1', 'Vippe', 5, true], ['bygglab', 'lab4', 'Byggeskolen', 5, true]]) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate/.test(m.text()) && errs.push(m.text()));
    await pg.addInitScript(ON); await pg.addInitScript(([lv, id, n, all]) => { try { if (n) localStorage.setItem('tlm.reqfails', JSON.stringify({ [lv]: { [id]: n } })); localStorage.setItem('tlm.buildall', all ? 'true' : 'false'); if (!all) localStorage.setItem('tlm.partsfromstart', 'false'); } catch (e) { /* ok */ } }, [level, site, pre, allParts]); await pg.goto(`http://localhost:${port}/?level=${level}`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n); await run(60);
    if (level === 'bygglab') { await pg.evaluate(() => window.__game.bld.stage.markPassed?.('lab1', 'lab2', 'lab3')); for (let k = 0; k < 9 && (await pg.evaluate(() => window.__game.bld.siteId)) !== site; k++) { await pg.evaluate(() => window.__game.bld.lab.go(1)); await run(3); } }
    else { await pg.evaluate((id) => { window.__game.bld.open(id, { force: true }); window.__game.tick(4, 1 / 60); }, site); await run(3); const sk = pg.locator('.skcard button[data-sk="skip"]').first(); if (await sk.count()) await sk.click(); await run(3); }
    ok(`${nm}: på stedet ${site}`, (await pg.evaluate(() => window.__game.bld.siteId)) === site);
    for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
    const tryIt = async () => { await pg.evaluate(() => window.__game.bld.startTry()); for (let i = 0; i < 40 && (await pg.evaluate(() => window.__game.bld.running)); i++) await pg.evaluate(() => { for (let q = 0; q < 150 && window.__game.bld.running; q++) window.__game.bld.update(1 / 60, true); }); await run(1); const r = await pg.evaluate(() => window.__game.bld.result); await pg.evaluate(() => window.__game.bld.stopTry()); await run(3); return r; };
    const help = () => pg.evaluate(() => { const e = document.querySelector('#bld .bhelp'); return { on: !!e && e.classList.contains('on'), text: e ? e.textContent : '', btn: !!(e && e.querySelector('[data-bh="show"]')) }; });
    const seen = [];
    if (level === 'bro2' || level === 'bygglab') {
      const cdp = await ctx.newCDPSession(pg), tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
      const sp = (u, v) => pg.evaluate(([u, v]) => { const q = window.__game.bld.screenPos(u, v), r = document.querySelector('#bld canvas').getBoundingClientRect(); return { x: r.x + q.x, y: r.y + q.y }; }, [u, v]);
      if (level === 'bro2') ok(`${nm}: ingen hjelp etter 2`, !(await help()).on);
      const info = await pg.evaluate(() => window.__game.bld.grid.info()), a0 = info.nodes.filter((q) => q.fixed).sort((p, q) => p.u - q.u)[0];
      await pg.evaluate(() => window.__game.bld.grid.setMat('wood')); const p = await sp(a0.u, a0.v), q = await sp(a0.u + 2, a0.v);
      await tp('touchStart', p.x, p.y); for (let i = 1; i <= 8; i++) { await tp('touchMove', p.x + (q.x - p.x) * i / 8, p.y + (q.y - p.y) * i / 8); await pg.waitForTimeout(30); } await run(2); await tp('touchEnd'); await pg.waitForTimeout(120); await run(3);
      for (let n = pre + 1; n <= Math.max(5, pre + 1); n++) { const r = await tryIt(); seen.push(`${n}:${r && r.state}`); await pg.evaluate(() => window.__game.bld.update(0.05, true)); await run(2); const h = await help(); if (n === 3 && level === 'bro2') ok(`${nm}: hint etter 3 mislykkede PRØV`, h.on && !h.btn && /trekant/i.test(h.text), h.text); if (n === 4 && level === 'bro2') ok(`${nm}: fortsatt bare hint etter 4`, h.on && !h.btn); }
      if (level === 'bro2') { await pg.evaluate(() => window.__game.bld.resetBuild()); await run(3); }
    } else { await pg.evaluate(() => window.__game.bld.update(0.05, true)); await run(2); }
    const h5 = await help();
    if (!allParts) { ok(`${nm}: tekst om delene, ingen knapp`, h5.on && !h5.btn && /funnet delene/.test(h5.text), h5.text); await pg.screenshot({ path: `${out}/helpall_${site}_udeler.png`, timeout: 60000 }); }
    else if (level === 'bygglab') { ok(`${nm}: VIS MEG-linjen kommer ikke (egen VIS LØSNING)`, !h5.on, JSON.stringify(h5)); ok(`${nm}: VIS LØSNING finnes som før (etter et mislykket forsøk)`, await pg.evaluate(() => !!document.querySelector('#bld .lhint.on')), seen.join(',')); await pg.screenshot({ path: `${out}/helpall_${site}_vislosning.png`, timeout: 60000 }); }
    else {
      ok(`${nm}: VIS MEG etter 5`, h5.on && h5.btn, h5.text + ' ' + seen.join(','));
      await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/helpall_${site}_vismeg.png`, timeout: 60000 });
      const btn = pg.locator('#bld .bhelp [data-bh="show"]').first(); await btn.click(); await run(3);
      const ev = await pg.evaluate(() => window.__game.evLog.map((e) => e.detail || e.d || JSON.stringify(e)).filter((d) => /hjelp: VIS MEG brukt/.test(String(d))));
      ok(`${nm}: VIS MEG brukt og logget`, ev.length >= 1, ev.join(' | '));
      await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/helpall_${site}_lagt.png`, timeout: 60000 });
      const loads = await pg.evaluate(() => window.__game.bld.stage?.now?.loads || []); let r = null;
      for (const l of loads.length > 1 ? loads : [null]) {
        if (l) { await pg.evaluate(() => window.__game.bld.bux.sheet(false)); await run(2); await pg.locator('#bld .bxmore').first().click(); await run(3); await pg.locator(`#bld .bxsheet .loads button[data-l="${l}"]`).first().click(); await run(2); await pg.evaluate(() => window.__game.bld.bux.sheet(false)); await run(2); }
        await pg.evaluate(() => window.__game.bld.startTry()); for (let i = 0; i < 40 && (await pg.evaluate(() => window.__game.bld.running)); i++) await pg.evaluate(() => { for (let q = 0; q < 150 && window.__game.bld.running; q++) window.__game.bld.update(1 / 60, true); }); await run(1);
        r = await pg.evaluate(() => window.__game.bld.result); if (!(r && r.state === 'won')) break; if (l) { await pg.evaluate(() => window.__game.bld.stopTry()); await run(2); }
      }
      ok(`${nm}: løsningen fra VIS MEG består`, r && r.state === 'won', JSON.stringify(r && r.state));
      await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/helpall_${site}_bestatt.png`, timeout: 60000 });
    }
    await ctx.close();
  }
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
