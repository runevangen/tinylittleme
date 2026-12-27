// R325: vei-merket over kløften (Playwright, iPhone 14): Byggeskolen sted 8 (BETA 1) og sted 5, og Hyllebroen runde 2.
// Før bygging: tynn stiplet linje + lappen «VEI» (roadTag satt). Etter noen deler (LEGG TIL NESTE BIT i VIS LØSNING): lappen borte. Under PRØV: ingen lapp.
// Skjermbilder i utmappa. node tools/live_roadhint.cjs <utmappe>   (NODE_PATH=$(npm root -g))
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MIME[path.extname(p)] || 'application/octet-stream'); r.end(fs.readFileSync(p)); });
const PLACES = [['lab8', '/?level=bygglab&skole=1&sted=lab8', true], ['lab5', '/?level=bygglab&skole=1&sted=lab5', true], ['hyllebroen2', '/?level=bro2&start=0', false]];
(async () => {
  const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true }); await new Promise((o) => srv.listen(0, o)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  for (const [pn, url, lab] of PLACES) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.addInitScript(() => { try { localStorage.setItem('tlm.labfails', JSON.stringify({ lab5: 1, lab8: 1 })); localStorage.setItem('tlm.schoolcard', 'false'); localStorage.setItem('tlm.fagverkcard', 'false'); localStorage.setItem('tlm.buildlite', 'false'); } catch {} });
    await pg.goto(`http://localhost:${port}${url}`); await pg.waitForFunction(() => window.__game && window.__game.LEVEL, null, { timeout: 120000 });
    if (!(await pg.evaluate(() => window.__game.bld.active))) await pg.evaluate(() => { const s = window.__game.LEVEL.buildSites?.[0], p = window.__game.player; if (s) { p.x = s.x; p.y = s.y + 1; p.z = s.z; p.vx = p.vz = p.vy = 0; p.onGround = true; } window.__game.tick(30); window.__game.bld.open(s?.id, { force: true }); });
    await pg.waitForTimeout(2500);
    const frame = () => pg.evaluate(() => new Promise((q) => requestAnimationFrame(() => requestAnimationFrame(q))));
    const st = () => pg.evaluate(() => { const g = window.__game.bld; return { tag: g.grid.roadTag, rods: (g.grid.info()?.rods || []).length }; });
    await frame(); let s = await st();
    if (lab) ok(`${pn}: før bygging: lappen «VEI» vises`, !!s.tag && s.rods === 0, JSON.stringify(s));
    else console.log(`info ${pn}: før bygging`, JSON.stringify(s));
    await pg.screenshot({ path: `${out}/vei_${pn}_1_for.png` });
    if (lab) {
      await pg.locator('#bld .lhint.on').first().evaluate((e) => e.click()); await pg.waitForTimeout(400);
      for (let i = 0; i < 3; i++) { await pg.locator('#bld .lhpc.on').first().evaluate((e) => e.click()); await pg.waitForTimeout(250); }
      await pg.locator('#bld .lhint').first().evaluate((e) => e.click()); await pg.waitForTimeout(500); await frame();
      s = await st(); ok(`${pn}: etter noen deler: lappen borte`, !s.tag && s.rods > 0, JSON.stringify(s));
      await pg.screenshot({ path: `${out}/vei_${pn}_2_deler.png` });
      await pg.evaluate(() => window.__game.bld.grid.example()); await pg.waitForTimeout(400); await frame();
      await pg.screenshot({ path: `${out}/vei_${pn}_3_eksempel.png` });
    } else {   // vanlig brett: SÅ SLIK legger inn eksempelbroen
      await pg.evaluate(() => window.__game.bld.grid.example()); await pg.waitForTimeout(400); await frame();
      s = await st(); ok(`${pn}: etter eksempelbroen: lappen borte`, !s.tag && s.rods > 0, JSON.stringify(s));
      await pg.screenshot({ path: `${out}/vei_${pn}_3_eksempel.png` });
    }
    await pg.evaluate(() => window.__game.bld.startTry()); await pg.waitForTimeout(1500); await frame();
    s = await st(); ok(`${pn}: under PRØV: ingen lapp`, !s.tag, JSON.stringify(s));
    await pg.screenshot({ path: `${out}/vei_${pn}_4_prov.png` });
    ok(`${pn}: ingen konsollfeil`, errs.length === 0, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await b.close(); srv.close(); console.log(bad ? `${bad} FEIL` : 'live_roadhint ok'); process.exit(bad ? 1 : 0);
})();
