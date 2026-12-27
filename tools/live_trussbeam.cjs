// R330: trekanter bærer som i virkeligheten. BETA 2 (sted 16, Byggeskolen) i PRØV, Playwright iPhone 14: flat blyantrad (8 staver) og trekantbroen (Warren, fasiten) lagt inn med byggekode.
// node tools/live_trussbeam.cjs <utmappe>   (NODE_PATH=$(npm root -g)). Tar skjermbilder midt på broen og etterpå: den flate raden ryker, fagverket bærer. Ingen feil i konsollen.
// Ingen GPU her (swiftshader): ingen fps-krav; ekte fps og følelse testes på iPhone.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
// byggekoder (node tools/steel_calm.mjs sine bygg): sted 8 = fasiten (4 stål + 3 tre), sted 16 = stål-fagverk over 8 ruter (stål er ikke et valg på sted 16, men koden legges inn som den er)
const SITES = [
  ['flat', 'lab16', 'TLM1.WzIsImxhYjE2IixbWy01MjUwLDBdLFstMzUwMCwwXSxbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzM1MDAsMF0sWzUyNTAsMF1dLFtbMCwyLDBdLFsyLDMsMF0sWzMsNCwwXSxbNCw1LDBdLFs1LDYsMF0sWzYsNywwXSxbNyw4LDBdLFs4LDEsMF1dXQ.if5bvn', 'lost'],
  ['fagverk', 'lab16', 'TLM1.WzIsImxhYjE2IixbWy01MjUwLDBdLFstMzUwMCwwXSxbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzM1MDAsMF0sWzUyNTAsMF0sWy01MjUwLDM1MDBdLFstMTc1MCwzNTAwXSxbMTc1MCwzNTAwXSxbNTI1MCwzNTAwXV0sW1swLDIsMF0sWzIsMywwXSxbMyw0LDBdLFs0LDUsMF0sWzUsNiwwXSxbNiw3LDBdLFs3LDgsMF0sWzgsMSwwXSxbOSwxMCwwXSxbMTAsMTEsMF0sWzExLDEyLDBdLFswLDksMF0sWzMsOSwwXSxbMywxMCwwXSxbNSwxMCwwXSxbNSwxMSwwXSxbNywxMSwwXSxbNywxMiwwXSxbMSwxMiwwXV1d.213qy8', 'won'],
];
(async () => {
  const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  for (const [nm, id, code, want] of SITES) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
    await pg.addInitScript(() => { try { for (const [k, v] of Object.entries({ 'tlm.resq': 'low', 'tlm.gridlock': 'false', 'tlm.gridguide': 'false', 'tlm.intro': '0', 'tlm.introsweep': 'false', 'tlm.story': 'false', 'tlm.buildcine3d': JSON.stringify('off'), 'tlm.skole': JSON.stringify({ opened: true, card: 'skipped', done: false }) })) localStorage.setItem(k, v); } catch (e) { /* ok */ } });
    await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=${id}`);
    await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
    await pg.evaluate((id) => { const g = window.__game; if (!g.bld.active) g.bld.open(id, { force: true }); g.tick(4, 1 / 60); }, id);
    ok(`${id} åpnet`, await pg.evaluate((id) => window.__game.bld.siteId === id, id));
    for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
    ok(`${nm}: broen lagt inn`, await pg.evaluate((c) => window.__game.bld.importText(c), code) !== false);
    ok(`${nm}: radbøying på (R330)`, await pg.evaluate(async () => { const m = await import('./build_materials.js'); return m.RUN_BEAM.on && m.RUN_BEAM.wood === 7000; }));
    await pg.screenshot({ path: path.join(out, `r330_${nm}_0_bygg.png`) });
    ok(`${id}: PRØV`, await pg.evaluate(() => window.__game.bld.startTry()));
    let shotMid = false, t = 0, won = -1, last = null;
    while (t < 60 * 30) {
      const s = await pg.evaluate(() => { const B = window.__game.bld; for (let k = 0; k < 6; k++) B.update(1 / 60); const r = B.result; return { running: !!B.running, st: r?.state || null, marks: r?.marks || 0, hint: r?.hint || '' }; }); if (s.st) last = s;
      t += 6;
      if (!shotMid && t > 60 * 2.2) { await pg.screenshot({ path: path.join(out, `r330_${nm}_1_paa_broen.png`) }); shotMid = true; }
      if (!s.running || s.st === 'won' || s.st === 'lost') { if (won < 0) won = t; if (t - won > 30) break; }
    }
    await pg.screenshot({ path: path.join(out, `r330_${nm}_2_etter.png`) });
    ok(`${nm}: prøven ble ferdig`, won > 0, `etter ${(won / 60).toFixed(1)} s`); ok(`${nm}: ${want === 'won' ? 'bærer' : 'ryker'}`, last?.st === want, JSON.stringify(last));
    ok(`${nm}: ingen feil i konsollen`, errs.length === 0, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(bad ? `live_trussbeam: ${bad} feil` : 'live_trussbeam ok'); process.exit(bad ? 1 : 0);
})();
