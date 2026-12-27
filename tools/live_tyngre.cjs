// R405/R406: node tools/live_tyngre.cjs <utmappe> (NODE_PATH=$(npm root -g)). iPhone 14, sted 1 (løsningen) og sted 16 (fasit): «Bestått» etter første tur, knappen TYNGRE SEKK,
// én runde per trykk med trollmannen, og stedets resultat uendret etterpå. Sted 1 har en bro som til slutt ryker: «!» ved staven. Bilder i <utmappe>.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.ROOT || path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const CODE16 = 'TLM1.WzIsImxhYjE2IixbWy01MjUwLDBdLFstMzUwMCwwXSxbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzM1MDAsMF0sWzUyNTAsMF0sWy01MjUwLDM1MDBdLFstMTc1MCwzNTAwXSxbMTc1MCwzNTAwXSxbNTI1MCwzNTAwXV0sW1swLDIsMF0sWzIsMywwXSxbMyw0LDBdLFs0LDUsMF0sWzUsNiwwXSxbNiw3LDBdLFs3LDgsMF0sWzgsMSwwXSxbOSwxMCwwXSxbMTAsMTEsMF0sWzExLDEyLDBdLFswLDksMF0sWzMsOSwwXSxbMywxMCwwXSxbNSwxMCwwXSxbNSwxMSwwXSxbNywxMSwwXSxbNywxMiwwXSxbMSwxMiwwXV1d.213qy8';
(async () => {
  const out = process.argv[2] || '.', sid = process.argv[3] || 'lab16', world = process.argv[4] !== '2d', lang = process.argv[5] || 'nb', lvl = process.argv[6]; fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port, b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const errs = [], ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', sid, k, d); if (!c) bad++; };
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices[process.env.LAND ? 'iPhone 14 landscape' : 'iPhone 14'] }), pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push(e.message));
    await pg.addInitScript(([world, lang]) => { try { const fails = {}; for (let i = 1; i <= 16; i++) fails['lab' + i] = 3; for (const [k, v] of Object.entries({ 'tlm.lang': JSON.stringify(lang), 'tlm.buildinworld': String(world), 'tlm.buildhero3d': 'true', 'tlm.buildcine': 'true', 'tlm.buildux': 'true', 'tlm.buildall': 'true', 'tlm.labfails': JSON.stringify(fails), 'tlm.resq': 'low', 'tlm.gridlock': 'false', 'tlm.gridguide': 'false', 'tlm.intro': '0', 'tlm.introsweep': 'false', 'tlm.story': 'false', 'tlm.muted': 'true', 'tlm.skole': JSON.stringify({ opened: true, card: 'skipped', done: false }) })) localStorage.setItem(k, v); } catch (e) { /* ok */ } }, [world, lang]);
  await pg.goto(`http://localhost:${port}/?level=${lvl || 'bygglab&skole=1&sted=' + sid}`);
  await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 }); await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
  await pg.evaluate((sid) => { const g = window.__game; if (!g.bld.active || g.bld.siteId !== sid) g.bld.open(sid, { force: true }); g.tick(4, 1 / 60); }, sid);
  for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
  if (sid === 'lab16') await pg.evaluate((c) => window.__game.bld.importText(c), CODE16); else await pg.evaluate(() => window.__game.bld.testSolution());
  const raf = () => pg.evaluate(() => new Promise((ok) => { let i = 0; const f = () => (++i > 3 ? ok() : requestAnimationFrame(f)); f(); }));
  const run = (bang) => pg.evaluate((bang) => { const B = window.__game.bld; let n = 0, top = 0; const live = () => B.running; while (n < 60 * 60 && live()) { B.update(1 / 60); n++; const q = B.bangs(); top = Math.max(top, q); if (bang && q) return { n, top, stopped: true }; } return { n, top, s: B.sack() }; }, bang);
  const card = () => pg.evaluate(() => { const e = document.querySelector('#bld .bnres'); return { on: !!e && e.getBoundingClientRect().height > 0, t: e ? e.innerText.replace(/\n+/g, ' | ') : '', b: [...(e?.querySelectorAll('button') || [])].map((q) => q.dataset.bn) }; });
  ok('PRØV', await pg.evaluate(() => window.__game.bld.startTry())); let r = await run(); await pg.evaluate(() => { for (let i = 0; i < 90; i++) window.__game.bld.update(1 / 60); }); await raf(); let c = await card();
  for (let i = 0; i < 3 && !c.b.includes('heavier') && !c.b.includes('next') && !c.b.includes('finish'); i++) { await pg.evaluate(() => { const B = window.__game.bld; B.stopTry(); B.startTry(); }); r = await run(); await pg.evaluate(() => { for (let k = 0; k < 90; k++) window.__game.bld.update(1 / 60); }); await raf(); c = await card(); }   // vanlige brett: flere laster før stedet er bestått
  await pg.screenshot({ path: path.join(out, `r405_${sid}_${lang}_1.png`) }); ok('«Bestått» etter første tur, med TYNGRE SEKK', c.on && c.b.includes('heavier') && r.n < 60 * 20, JSON.stringify({ n: r.n, ...c }));
  const first = await pg.evaluate(() => JSON.stringify(window.__game.bld.sack())); let k = 1;
  while (c.b.includes('heavier') && k < 5) {
    k++; await pg.click('#bld [data-bn="heavier"]', { timeout: 20000 }); await pg.evaluate(() => { for (let i = 0; i < 45; i++) window.__game.bld.update(1 / 60); }); await raf(); await pg.screenshot({ path: path.join(out, `r405_${sid}_${lang}_${k}a.png`) });
    r = await run(true); if (r.stopped) { await raf(); await pg.screenshot({ path: path.join(out, `r405_${sid}_${lang}_${k}b.png`) }); ok('«!» ved staven', true); r = await run(); }
    await pg.evaluate(() => { for (let i = 0; i < 90; i++) window.__game.bld.update(1 / 60); }); await raf(); c = await card(); await pg.screenshot({ path: path.join(out, `r405_${sid}_${lang}_${k}c.png`) }); ok(`runde ${k - 1}: fortsatt bestått`, c.on && /Bestått|Passed|Klar/.test(c.t), JSON.stringify(c));
  }
  ok('ingen sidefeil', !errs.length, errs.join(' | ')); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
