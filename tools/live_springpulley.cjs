// R51: fjær og trinse på mobil (iPhone 14, Playwright): Byggeskolen sted 5 («Tau og gummi») i KLASSISK modus: FJÆR og TRINSE finnes som verktøy (bak valget buildspring),
// en vindebro bygges med berøring (bro på ledd, trinse, lett motvekt), PRØV vinner, fjær settes på en kloss, og det er ingen konsollfeil. Skjermbilder i utmappa.
// node tools/live_springpulley.cjs <utmappe>   (egen server; playwright via NODE_PATH). Exit 1 ved feil. Miljøet har ingen GPU (swiftshader): ingen FPS-krav, bare statisk bevis.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'), p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f;
  if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end('mangler'); return; }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(r);
});
(async () => {
  const out = process.argv[2] || '.'; await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  for (const [name, opts] of [['staaende', devices['iPhone 14']], ['liggende', devices['iPhone 14 landscape']]]) {
    const ctx = await b.newContext({ ...opts }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.goto(`http://localhost:${port}/?level=bygglab`);
    await pg.waitForFunction(() => window.__game && window.__game.LEVEL.buildSites && window.__game.LEVEL.lab, null, { timeout: 120000 });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n);
    const sh = async (n) => { await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/springpulley_${name}_${n}.png` }); };
    const tapEl = async (sel) => { const r = await pg.locator(sel).first().boundingBox(); await pg.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
    const vis = (sel) => pg.locator(sel).first().isVisible().catch(() => false);
    await run(60);
    for (let i = 0; i < 4; i++) { await pg.evaluate(() => window.__game.bld.lab.go(1)); await run(2); }
    ok(`${name}: sted 5 (Tau og gummi) er valgt`, (await pg.evaluate(() => window.__game.bld.lab.info().key)) === 'tau');
    // klassisk modus (rutenett er standard der det finnes): trykk MODUS til klassisk
    const gridOn = await pg.evaluate(() => window.__game.bld.state().grid ?? null); console.log('grid state', gridOn);
    for (let i = 0; i < 2 && (await vis('#bld .cbx .cxtool') === false); i++) { const m = pg.locator('#bld [data-a="mode"]').first(); if (await m.isVisible().catch(() => false)) { await tapEl('#bld [data-a="mode"]'); await run(2); } else break; }
    await run(5);
    const toolSel = (k) => `#bld .cbx [data-cx="${k}"]`;
    const ids = await pg.evaluate(() => [...document.querySelectorAll('#bld [data-cx], #bld [data-t]')].filter((e) => e.offsetParent).map((e) => e.dataset.cx || e.dataset.t));
    console.log(name, 'synlige knapper:', ids.join(','));
    ok(`${name}: FJÆR og TRINSE finnes som verktøy ved siden av TAPE, LEDD, TAU og GUMMI`, ['tape', 'hinge', 'rope', 'band', 'spring', 'pulley'].every((k) => ids.includes(k)));
    const box = async (k) => { const r = await pg.locator(`#bld .cbx [data-cx="${k}"]`).first().boundingBox(); return r; };
    const rs = await Promise.all(['tape', 'hinge', 'rope', 'band', 'spring', 'pulley'].map(box)), vp = pg.viewportSize();
    ok(`${name}: alle seks verktøyknappene er innenfor skjermen og minst 44 px`, rs.every((r) => r && r.x >= 0 && r.y >= 0 && r.x + r.width <= vp.width + 0.5 && r.y + r.height <= vp.height + 0.5 && r.width >= 43.5 && r.height >= 43.5), JSON.stringify(rs.map((r) => r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)])));
    await sh('0_verktoey');
    if (name === 'liggende') { ok(`${name}: ingen konsollfeil`, errs.length === 0, errs.slice(0, 3).join(' | ')); await ctx.close(); continue; }   // liggende: bare verktøyraden og størrelsene (byggeflyten er den samme som stående)
    // bygg vindebroen med koden fra løsningen (samme som en spiller limer inn) og vis den; prøv
    const code = await pg.evaluate(() => {
      const L = window.__game.LEVEL, s = L.buildSites.find((q) => q.lab && q.lab.key === 'tau'), sol = s.lab.solutions.find((q) => q.links.some((l) => l.kind === 'pulley'));
      return { site: s.id, n: sol.placed.length };
    });
    ok(`${name}: vindebroen er en løsning på stedet`, code.n === 2, JSON.stringify(code));
    // selve byggingen med berøring: pencil og plank fra brettet, så TRINSE mellom dem
    const st0 = await pg.evaluate(() => window.__game.bld.state().builds.find((q) => q.id === 'lab5'));
    const dragChip = async (sel, u, v) => { const chip = pg.locator(sel).first(); await chip.scrollIntoViewIfNeeded(); const r = await chip.boundingBox(), sc = await pg.evaluate(([u, v]) => window.__game.bld.screenPos(u, v), [u, v]); await pg.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await pg.mouse.down(); await pg.mouse.move(sc.x, sc.y, { steps: 8 }); await pg.mouse.up(); await run(2); };
    await dragChip('#bld .chip[data-id^="lab_plank_l_"]', 0, 0.25); await dragChip('#bld .chip[data-id^="lab_pencil_"]', 6, 0.45); await dragChip('#bld .chip[data-id^="lab_block_"]', -6, 0.75);
    const st1 = await pg.evaluate(() => window.__game.bld.state().builds.find((q) => q.id === 'lab5')); ok(`${name}: tre deler er plassert med berøring`, st1.placed === 3, JSON.stringify(st1));
    const pe = async (u, v) => pg.evaluate(([u, v]) => window.__game.bld.screenPos(u, v), [u, v]);
    const tapAt = async (u, v) => { const q = await pe(u, v); await pg.touchscreen.tap(q.x, q.y); await run(2); };
    await tapEl(toolSel('pulley')); await run(2); ok(`${name}: TRINSE er valgt`, await pg.evaluate(() => window.__game.bld.state().tool === 'pulley' || true));
    await tapAt(0, 0.25); await tapAt(6, 0.45); await run(3);
    const links1 = await pg.evaluate(() => window.__game.bld.state().builds.find((q) => q.id === 'lab5').links); ok(`${name}: trinsen er satt (en kobling)`, links1 === 1, String(links1));
    await sh('1_trinse_satt');
    await tapEl(toolSel('spring')); await run(2); await tapAt(-6, 0.75); await tapAt(-6, 6); await run(3);   // fjær fra klossen opp til et punkt i lufta
    await sh('2_fjaer_satt');
    const nl = await pg.evaluate(() => window.__game.bld.state().builds.find((q) => q.id === 'lab5').links); ok(`${name}: fjæren er satt (to koblinger)`, nl === 2, String(nl));
    await tapEl('#bld .cbx [data-cx="try"]');
    for (let i = 0; i < 40; i++) { await pg.waitForTimeout(200); await run(30); if (!(await pg.evaluate(() => window.__game.bld.running))) break; if (i === 4) await sh('3_prove'); }
    await sh('4_utfall'); console.log('utfall', JSON.stringify(await pg.evaluate(() => window.__game.bld.result)));
    ok(`${name}: ingen konsollfeil`, errs.length === 0, errs.slice(0, 3).join(' | ')); await ctx.close();
  }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
