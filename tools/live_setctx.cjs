// R332: ⚙ med «Bygging og broer» øverst når du bygger. Playwright iPhone 14: åpner Bygglab-sted 1 (Byggeskolen), trykker ⚙ på byggeskjermen,
// og åpner ⚙ i vanlig spill (Verkstedet). Sjekker rekkefølgen på gruppene og tar skjermbilder. Kjør: node tools/live_setctx.cjs <utmappe> (NODE_PATH=$(npm root -g)).
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const groups = () => [...document.querySelectorAll('#panel > details[data-g]')].map((d) => d.dataset.g + (d.dataset.ctx ? '*' : '') + (d.open ? '(åpen)' : ''));
(async () => {
  const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const init = { 'tlm.resq': 'low', 'tlm.intro': '0', 'tlm.introsweep': 'false', 'tlm.story': 'false', 'tlm.firstrun': 'false', 'tlm.skole': JSON.stringify({ opened: true, card: 'skipped', done: false }) };
  // 1) Byggeskolen, Bygglab-sted 1: ⚙ fra byggeskjermen
  {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
    await pg.addInitScript((o) => { try { for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); } catch (e) { /* ok */ } }, init);
    await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab1`);
    await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 180000 });
    await pg.evaluate(() => { const g = window.__game; if (!g.bld.active) g.bld.open('lab1', { force: true }); g.tick(4, 1 / 60); });
    ok('byggeskjermen er oppe (lab1)', await pg.evaluate(() => window.__game.bld.active));
    const gear = pg.locator('#bld .bxgear:visible').first();
    if (await gear.count()) await gear.tap(); else await pg.evaluate(() => window.__game.bld.bux?.menu?.settings?.());
    await pg.waitForFunction(() => !document.getElementById('panel').classList.contains('hide'), null, { timeout: 20000 });
    const g1 = await pg.evaluate(groups);
    console.log('   ⚙ i Bygglab:', g1.join(' '));
    ok('Bygging og broer øverst (før favoritter)', /^ctx\.build\*\(åpen\)$/.test(g1[0]), g1[0]);
    ok('byggegruppa er ikke dobbel', !g1.some((x) => x.startsWith('bygging')));
    ok('andre grupper under i vanlig rekkefølge', g1.slice(1).map((x) => x.replace(/\*|\(åpen\)/g, '')).join(',').startsWith('fav,top,spill,innhold,styring,figur,kamera,grafikk,hjelp,lyd,test'), g1.slice(1).join(','));
    const ids = await pg.evaluate(() => [...document.querySelectorAll('#panel details[data-ctx] [data-s]')].map((e) => e.dataset.s));
    for (const id of ['buildsack', 'buildhelp', 'labhint', 'buildgait', 'buildinworld', 'buildcine3d']) ok(`«${id}» i Bygging og broer`, ids.includes(id));
    const log = await pg.evaluate(() => window.__game.evLog.filter((e) => /⚙ åpnet: bygging øverst/.test(e.detail || '')).map((e) => e.detail));
    ok('logget', log.length === 1, log[0] || '');
    await pg.screenshot({ path: path.join(out, 'setctx_bygglab.png') });
    ok('ingen konsollfeil', !errs.length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // 2) Vanlig spill: rekkefølgen som før
  {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
    await pg.addInitScript((o) => { try { for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); } catch (e) { /* ok */ } }, init);
    await pg.goto(`http://localhost:${port}/?level=verksted&start=0`);
    await pg.waitForFunction(() => window.__game && window.__game.LEVEL, null, { timeout: 180000 });
    await pg.evaluate(() => { for (const id of ['start', 'story', 'introsw', 'help']) document.getElementById(id)?.classList.add('hide'); document.body.classList.remove('instart'); });
    await pg.locator('#bSet').tap({ force: true });
    await pg.waitForFunction(() => !document.getElementById('panel').classList.contains('hide'), null, { timeout: 20000 });
    const g2 = await pg.evaluate(groups);
    console.log('   ⚙ i spill:', g2.join(' '));
    ok('ingen stedsgruppe i vanlig spill', !g2.some((x) => x.includes('*')));
    ok('vanlig rekkefølge', g2.map((x) => x.replace(/\(åpen\)/g, '')).join(',').startsWith('fav,top,spill,innhold,bygging,styring,figur,kamera,grafikk,hjelp,lyd,test'), g2.join(','));
    await pg.screenshot({ path: path.join(out, 'setctx_spill.png') });
    ok('ingen konsollfeil', !errs.length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(bad ? `R332 live: ${bad} feil` : 'R332 live: ok');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
