// R316: Bygg i verden og 3D-tiny på alle brobrett, iPhone 14 (Playwright). Hyllebroen runde 2 (bro2/hylle2) og Kjøkkenbroen runde 2 (kjokkenbro2/kjk2, stort spenn):
// og Vippe (vippe/vippe1, klassisk sted). BYGG åpner byggeskjermen gjennomsiktig oppå 3D-verdenen (kameraet i sidevisning, hele stedet på skjermen), VIS MEG legger ut fasiten (R310/R313),
// og i PRØV går den ekte 3D-tiny over broen. Byggeskolen (lab1) sjekkes også (uendret). Bilder i <utmappe>.
// node tools/live_world316.cjs <utmappe>  (NODE_PATH=$(npm root -g)). Ingen FPS-krav (swiftshader); ekte følelse testes på iPhone.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
(async () => {
  const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true }); await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; }; const errs = [];
  for (const [level, site, nm] of [...(process.env.ONLY_LAB ? [] : [['bro2', 'hylle2', 'Hyllebroen runde 2'], ['kjokkenbro2', 'kjk2', 'Kjøkkenbroen runde 2'], ['vippe', 'vippe1', 'Vippe (klassisk)']]).filter((q) => !process.env.ONLY || q[0] === process.env.ONLY), ['bygglab', 'lab1', 'Byggeskolen sted 1']]) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(`${site}: ${e.message}`)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate/.test(m.text()) && errs.push(`${site}: ${m.text()}`));
    await pg.addInitScript(([lv, id]) => { try { for (const [k, v] of Object.entries({ 'tlm.buildinworld': 'true', 'tlm.buildhero3d': 'true', 'tlm.buildcine': 'false', 'tlm.buildworldtrans': 'false', 'tlm.buildux': 'true', 'tlm.buildall': 'true', 'tlm.gridlock': 'false', 'tlm.gridguide': 'false', 'tlm.intro': '0', 'tlm.introsweep': 'false', 'tlm.story': 'false', 'tlm.skole': JSON.stringify({ opened: true, card: 'skipped', done: false }) })) localStorage.setItem(k, v); localStorage.setItem('tlm.reqfails', JSON.stringify({ [lv]: { [id]: 5 } })); } catch (e) { /* ok */ } }, [level, site]);
    await pg.goto(`http://localhost:${port}/?level=${level}${level === 'bygglab' ? '&skole=1&sted=' + site : '&start=0'}`);
    await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 120000 });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n); await run(60);
    if (level === 'bygglab') { await pg.evaluate(() => window.__game.bld.stage.markPassed?.('lab1', 'lab2', 'lab3')); for (let k = 0; k < 9 && (await pg.evaluate(() => window.__game.bld.siteId)) !== site; k++) { await pg.evaluate(() => window.__game.bld.lab.go(1)); await run(3); } }
    else { if (!(await pg.evaluate(() => window.__game.bld.active))) await pg.evaluate((id) => { window.__game.bld.open(id, { force: true }); window.__game.tick(4, 1 / 60); }, site); await run(3); const sk = pg.locator('.skcard button[data-sk="skip"]').first(); if (await sk.count()) await sk.click(); await run(3); }
    ok(`${nm}: på stedet ${site}`, (await pg.evaluate(() => window.__game.bld.siteId)) === site, String(await pg.evaluate(() => window.__game.bld.siteId)));
    for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
    await run(4);
    const w = await pg.evaluate(() => { const g = window.__game, c = g.bld.world.cam(); return { on: g.bld.world.on, cls: document.body.classList.contains('bldworld'), d: c ? c.d : null }; });
    ok(`${nm}: bygg i verden på`, w.on && w.cls && w.d > 0, JSON.stringify(w));
    const fades = await pg.evaluate(() => window.__fadeIds()); if (fades.length) console.log('info', nm, 'tonet ut:', fades.join(' '));
    // hele stedet (ankrene på begge sider) ligger på skjermen
    const fit = await pg.evaluate(() => { const g = window.__game, s = g.bld.world.site, r = document.querySelector('#bld canvas').getBoundingClientRect(); const a = g.bld.screenPos(-s.w / 2, 0), z = g.bld.screenPos(s.w / 2, 0); const inf = g.bld.grid?.info?.(); const fx = inf ? inf.nodes.filter((q) => q.fixed).map((q) => g.bld.screenPos(q.u, q.v)) : [a, z]; return { W: r.width, H: r.height, xs: fx.map((p) => Math.round(r.x + p.x)), ys: fx.map((p) => Math.round(r.y + p.y)) }; });
    ok(`${nm}: ankrene synes på skjermen`, fit.xs.every((x) => x >= 0 && x <= fit.W) && fit.ys.every((y) => y >= 0 && y <= fit.H + 60), JSON.stringify(fit));
    await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/world316_${site}_bygg.png`, timeout: 60000 });
    // fasiten: VIS MEG (vanlige brett) eller VIS LØSNING + LEGG TIL (Byggeskolen); ellers PRØV uten bygg
    const vm = pg.locator('#bld .bhelp [data-bh="show"]').first(); if (await vm.count() && await vm.isVisible()) { await vm.click(); await run(3); }
    else if (level === 'bygglab') { await pg.evaluate(() => window.__game.bld.grid.example()); await run(3); }
    ok(`${nm}: PRØV`, !!(await pg.evaluate(() => window.__game.bld.startTry())));
    let fig = null, shot = 0;
    for (let i = 0; i < 120 && (await pg.evaluate(() => window.__game.bld.running)); i++) {
      await pg.evaluate(() => { for (let q = 0; q < 6 && window.__game.bld.running; q++) window.__game.bld.update(1 / 60, true); }); await run(1);
      const f = await pg.evaluate(() => { const g = window.__game, f = g.bld.world.fig(); return f ? { u: +f.u.toFixed(2), v: +f.v.toFixed(2), vis: !!g.hero?.root?.visible } : null; });
      if (f) fig = fig || f;
      if (f && ((shot === 0 && i > 8) || (shot === 1 && i > 40))) { shot++; await pg.screenshot({ path: `${out}/world316_${site}_prov${shot}.png`, timeout: 60000 }); console.log('bilde', site, JSON.stringify(f)); }
    }
    ok(`${nm}: 3D-tiny går i PRØV`, !!fig, JSON.stringify(fig));
    const r = await pg.evaluate(() => window.__game.bld.result); console.log('resultat', site, JSON.stringify(r && { state: r.state, t: r.t }));
    const logs = await pg.evaluate(() => window.__game.evLog.map((e) => (e.detail ? `${e.type}: ${e.detail}` : String(e))).filter((s) => /R303 bygg i verden|R304/.test(s)));
    ok(`${nm}: logget`, logs.some((s) => /R303 bygg i verden /.test(s)), logs.slice(0, 4).join(' | '));
    await ctx.close();
  }
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
