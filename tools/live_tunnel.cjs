// R286 (fra tester: Rune): tung last skal ikke synke gjennom en hel bro. Byggeskolen sted 8, Runes bygg (to jernlister og en støtte), sekk-stigen til FJELLSEKK.
// Sjekker på iPhone 14 at staven ryker synlig (brudd, logg «presset seg gjennom») før lasten faller, og at det ikke er konsollfeil. Bilder: <utmappe>/tunnel_*.png.
// node tools/live_tunnel.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen GPU: ingen FPS-krav; ekte følelse «testes på iPhone».
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const CODE = 'TLM1.WzIsImxhYjgiLFtbMCwwXV0sW1swLDIsMV0sWzIsMSwxXSxbMywyLDFdXV0.y7q8vl';
(async () => {
  const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true }); await new Promise((ok) => srv.listen(+process.argv[3] || 0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; }; const errs = [];
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await pg.addInitScript(`try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.skole', JSON.stringify({ opened: true, card: 'skipped', done: false })); } catch (e) { /* ok */ }`);
  await pg.goto(`http://localhost:${port}/?level=bygglab`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 });
  await pg.evaluate(() => { const G = window.__game; G.tick(30, 1 / 60); for (let i = 1; i <= 7; i++) G.bld.stage.markPassed('lab' + i); G.bld.open('lab1', { force: true }); G.tick(4, 1 / 60); for (let i = 0; i < 7; i++) { G.bld.lab.go(1); G.tick(6, 1 / 60); } });
  ok('Byggeskolen sted 8 er åpent', (await pg.evaluate(() => window.__game.bld.state().active)) === 'lab8');
  ok('koden leses inn', await pg.evaluate((c) => window.__game.bld.importText(c), CODE)); await pg.evaluate(() => window.__game.tick(6, 1 / 60));
  const sh = async (n) => { await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/tunnel_${n}.png`, timeout: 60000 }); };
  await sh('1_bygg');
  ok('PRØV starter', await pg.evaluate(() => window.__game.bld.startTry()));
  // kjør til siste sekk-runde, og stopp rett etter bruddet for et bilde
  let shot = false, lastLv = 0;
  for (let i = 0; i < 4000; i++) {
    const s = await pg.evaluate(() => { const B = window.__game.bld; for (let k = 0; k < 3; k++) B.update(1 / 60, true); const L = window.__game.evLog; return { run: B.running, lv: B.sack().lv, res: B.result, punch: L.some((e) => /presset seg gjennom/.test(JSON.stringify(e))) }; });
    if (s.lv !== lastLv) { lastLv = s.lv; console.log('  sekk-runde', s.lv); }
    if (s.punch && !shot) { shot = true; await pg.evaluate(() => { for (let k = 0; k < 8; k++) window.__game.bld.update(1 / 60, true); }); await sh('2_brudd'); }
    if (!s.run) break;
  }
  const L = await pg.evaluate(() => window.__game.evLog.map((e) => JSON.stringify(e)).filter((t) => /bygg|bro_brudd/.test(t)).slice(-25));
  const iPunch = L.findIndex((t) => /presset seg gjennom/.test(t)), sackLv = await pg.evaluate(() => window.__game.bld.sack());
  console.log(L.slice(-12).join('\n'));
  ok('staven ryker synlig (logg: presset seg gjennom) i sekk-stigen', iPunch >= 0); ok('bilde ved bruddet', shot);
  ok('sekk-stigen kom til MONSTERSEKK (største, R319) eller stoppet med brudd', sackLv.lv >= 3 || iPunch >= 0, JSON.stringify(sackLv));
  await sh('3_slutt');
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
