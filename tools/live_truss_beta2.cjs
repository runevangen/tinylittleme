// R335 (fra tester: Rune, «fagverket i BETA 2 holder ikke»): BETA 2 (sted 16, Byggeskolen) i PRØV, Playwright iPhone 14, veibanen på (som i spillet): et Pratt-fagverk av blyant slik en
// spiller tegner det, lagt inn med byggekode (tools/truss_beta2_measure.mjs). Det holder runde 1 og STOR SEKK, og når KJEMPESEKKEN tar det, sier teksten at det var en stav i fagverket
// som røk, hvorfor (strekk/trykk) og et fagverkstips. node tools/live_truss_beta2.cjs <utmappe>   (NODE_PATH=$(npm root -g)). Ingen feil i konsollen.
// Ingen GPU her (swiftshader): ingen fps-krav; ekte fps og følelse testes på iPhone.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const CODE = 'TLM1.WzMsImxhYjE2IixbWy01MjUwLDE3NTBdLFstMzUwMCwxNzUwXSxbLTE3NTAsMTc1MF0sWzAsMTc1MF0sWzE3NTAsMTc1MF0sWzM1MDAsMTc1MF0sWzUyNTAsMTc1MF1dLFtbOSwxMCwwXSxbMTAsMTEsMF0sWzExLDEyLDBdLFsxMiwxMywwXSxbMTMsMTQsMF0sWzE0LDE1LDBdLFswLDksMF0sWzEsMTUsMF0sWzIsOSwwXSxbMywxMCwwXSxbNCwxMSwwXSxbNSwxMiwwXSxbNiwxMywwXSxbNywxNCwwXSxbOCwxNSwwXSxbOSwzLDBdLFsxMCw0LDBdLFsxMSw1LDBdLFs1LDEzLDBdLFs2LDE0LDBdLFs3LDE1LDBdXV0.1j9y9fs';   // Pratt, lav (1,75), 21 blyanter + veibanen
(async () => {
  const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [], logs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text())) errs.push(m.text()); });
  await pg.addInitScript(() => { try { for (const [k, v] of Object.entries({ 'tlm.resq': 'low', 'tlm.gridlock': 'false', 'tlm.gridguide': 'false', 'tlm.intro': '0', 'tlm.introsweep': 'false', 'tlm.story': 'false', 'tlm.buildcine3d': JSON.stringify('off'), 'tlm.skole': JSON.stringify({ opened: true, card: 'skipped', done: false }) })) localStorage.setItem(k, v); } catch (e) { /* ok */ } });
  await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab16`);
  await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
  await pg.evaluate(() => { const g = window.__game; if (!g.bld.active) g.bld.open('lab16', { force: true }); g.tick(4, 1 / 60); });
  ok('BETA 2 åpnet', await pg.evaluate(() => window.__game.bld.siteId === 'lab16'));
  for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
  ok('Pratt-fagverket lagt inn', await pg.evaluate((c) => window.__game.bld.importText(c), CODE) !== false);
  ok('lasten på sted 16 er ×5 (R335)', await pg.evaluate(async () => { const r = await fetch('./levels/bygglab.level.json'); const j = await r.json(); return j.build.sites.find((q) => q.id === 'lab16').grid.stage.famMassK === 5; }));
  await pg.screenshot({ path: path.join(out, 'r335_0_bygg.png') });
  ok('PRØV', await pg.evaluate(() => window.__game.bld.startTry()));
  let t = 0, shots = 0, texts = new Set(), end = -1, last = null;
  while (t < 60 * 150) {
    const s = await pg.evaluate(() => { const B = window.__game.bld; for (let k = 0; k < 6; k++) B.update(1 / 60); const r = B.result; const txt = [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && e.offsetParent !== null).map((e) => e.textContent).filter((x) => /SEKK|fagverk|Holdt|Broen/i.test(x)).join(' | '); return { running: !!B.running, st: r?.state || null, txt }; });
    t += 6; if (s.txt) for (const x of s.txt.split(' | ')) texts.add(x.trim());
    if (shots < 3 && t > 60 * (3 + 12 * shots)) { await pg.screenshot({ path: path.join(out, `r335_${shots + 1}_prov.png`) }); shots++; }
    if (/KJEMPE/i.test(s.txt) && /fagverk/i.test(s.txt)) { last = s; if (end < 0) end = t; }
    if (end > 0 && t - end > 60) break;
  }
  await pg.screenshot({ path: path.join(out, 'r335_4_etter.png') });
  const all = [...texts].join(' || ');
  console.log('tekster:', all.slice(0, 900));
  ok('STOR SEKK holdt (figuren kom med KJEMPESEKK)', /KJEMPE/i.test(all), '');
  ok('teksten sier at en stav i fagverket røk og hvorfor', /fagverk/i.test(all) && /(strekk|trykk|knust|knakk)/i.test(all));
  ok('ingen feil i konsollen', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close(); await b.close(); srv.close();
  console.log(bad ? `live_truss_beta2: ${bad} feil` : 'live_truss_beta2 ok'); process.exit(bad ? 1 : 0);
})();
