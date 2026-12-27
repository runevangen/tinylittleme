// R329: stålbro i PRØV i BETA 1 (sted 8, fasiten med stål) og BETA 2 (sted 16, stål-fagverk lagt inn med byggekode), Playwright iPhone 14.
// node tools/live_steelcalm.cjs <utmappe>   (NODE_PATH=$(npm root -g)). Tar skjermbilder midt på broen og etter at tiny er i mål, og sjekker at stålroen er på og ingen feil i konsollen.
// Ingen GPU her (swiftshader): ingen fps-krav; ekte fps og følelse testes på iPhone.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
// byggekoder (node tools/steel_calm.mjs sine bygg): sted 8 = fasiten (4 stål + 3 tre), sted 16 = stål-fagverk over 8 ruter (stål er ikke et valg på sted 16, men koden legges inn som den er)
const SITES = [
  ['lab8', 'TLM1.WzIsImxhYjgiLFtbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzAsMTc1MF1dLFtbMCwyLDFdLFsyLDMsMV0sWzMsNCwxXSxbNCwxLDFdLFswLDUsMF0sWzUsMSwwXSxbNSwzLDBdXV0.1coag8h'],
  ['lab16', 'TLM1.WzIsImxhYjE2IixbWy01MjUwLDBdLFstMzUwMCwwXSxbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzM1MDAsMF0sWzUyNTAsMF0sWy01MjUwLDE3NTBdLFstMzUwMCwxNzUwXSxbLTE3NTAsMTc1MF0sWzAsMTc1MF0sWzE3NTAsMTc1MF0sWzM1MDAsMTc1MF0sWzUyNTAsMTc1MF0sWzcwMDAsMTc1MF1dLFtbMCwyLDFdLFswLDksMV0sWzksMiwxXSxbOSwxMCwxXSxbMiwzLDFdLFsyLDEwLDFdLFsxMCwzLDFdLFsxMCwxMSwxXSxbMyw0LDFdLFszLDExLDFdLFsxMSw0LDFdLFsxMSwxMiwxXSxbNCw1LDFdLFs0LDEyLDFdLFsxMiw1LDFdLFsxMiwxMywxXSxbNSw2LDFdLFs1LDEzLDFdLFsxMyw2LDFdLFsxMywxNCwxXSxbNiw3LDFdLFs2LDE0LDFdLFsxNCw3LDFdLFsxNCwxNSwxXSxbNyw4LDFdLFs3LDE1LDFdLFsxNSw4LDFdLFsxNSwxNiwxXSxbOCwxLDFdLFs4LDE2LDFdLFsxNiwxLDFdXV0.1evus7w'],
];
(async () => {
  const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  for (const [id, code] of SITES) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
    await pg.addInitScript(() => { try { for (const [k, v] of Object.entries({ 'tlm.resq': 'low', 'tlm.gridlock': 'false', 'tlm.gridguide': 'false', 'tlm.intro': '0', 'tlm.introsweep': 'false', 'tlm.story': 'false', 'tlm.buildcine3d': JSON.stringify('off'), 'tlm.skole': JSON.stringify({ opened: true, card: 'skipped', done: false }) })) localStorage.setItem(k, v); } catch (e) { /* ok */ } });
    await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=${id}`);
    await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
    await pg.evaluate((id) => { const g = window.__game; if (!g.bld.active) g.bld.open(id, { force: true }); g.tick(4, 1 / 60); }, id);
    ok(`${id} åpnet`, await pg.evaluate((id) => window.__game.bld.siteId === id, id));
    for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
    ok(`${id}: stålbroen lagt inn`, await pg.evaluate((c) => window.__game.bld.importText(c), code) !== false);
    ok(`${id}: stålro på (R329)`, await pg.evaluate(async () => { const m = await import('./build_materials.js'); return m.STEEL_CALM.on && m.STEEL_CALM.keep === 0.1; }));
    await pg.screenshot({ path: path.join(out, `r329_${id}_0_bygg.png`) });
    ok(`${id}: PRØV`, await pg.evaluate(() => window.__game.bld.startTry()));
    let shotMid = false, t = 0, won = -1;
    while (t < 60 * 30) {
      const s = await pg.evaluate(() => { const B = window.__game.bld; for (let k = 0; k < 6; k++) B.update(1 / 60); const sim = B.sim || B.trySim || null; return { running: !!B.running, fig: sim?.figure ? sim.figure.x : null, st: sim?.state?.state || null }; });
      t += 6;
      if (!shotMid && t > 60 * 2.2) { await pg.screenshot({ path: path.join(out, `r329_${id}_1_paa_broen.png`) }); shotMid = true; }
      if (!s.running || s.st === 'won') { if (won < 0) won = t; if (t - won > 30) break; }
    }
    await pg.screenshot({ path: path.join(out, `r329_${id}_2_etter.png`) });
    ok(`${id}: prøven ble ferdig`, won > 0, `etter ${(won / 60).toFixed(1)} s`);
    ok(`${id}: ingen feil i konsollen`, errs.length === 0, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(bad ? `live_steelcalm: ${bad} feil` : 'live_steelcalm ok'); process.exit(bad ? 1 : 0);
})();
