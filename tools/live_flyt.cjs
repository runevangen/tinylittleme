// R324: flyt-måling. Spiller de viktigste øyeblikkene i iPhone 14-oppløsning (Playwright, swiftshader uten GPU) og måler bildetider og nye shaderprogram:
// oppstart, gange i 3D (Byggeskolen og Hyllebroen runde 2), åpne byggeskjermen (Bygg i verden), PRØV med filmkamera og sakte film.
// Ingen GPU her: tid per bilde er et grovt mål (swiftshader ~ 2–6 fps), så «hakk» regnes relativt (bilde > 2 × median og > 50 ms, se flyt_logic.js).
// Det faste kravet er antall nye shaderprogram etter forvarmingen (deterministisk) og antall hakk per scenario under taket i FLYT.budget.
// Ekte fps og følelse testes på iPhone.
// node tools/live_flyt.cjs [utfil.json]   (NODE_PATH=$(npm root -g)). Exit 1 hvis et tak brytes eller konsollfeil.
// FLYT_LS='tlm.flytfirst=false,tlm.flytmax=20000' legger inn ekstra valg (sammenligning før/etter; 20 s etterligner en telefon som blir ferdig med forvarmingen innen 5 s).
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
(async () => {
  const L = await import(path.join(root, 'flyt_logic.js'));
  const outFile = process.argv[2] || '';
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const rows = [], errs = [];
  for (const [level, site, nm] of [['bygglab', 'lab1', 'Byggeskolen'], ['bro2', 'hylle2', 'Hyllebroen 2']]) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(`${level}: ${e.message}`)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(`${level}: ${m.text()}`));
    const extra = Object.fromEntries((process.env.FLYT_LS || '').split(',').filter(Boolean).map((kv) => kv.split('=')));
    await pg.addInitScript((extra) => { try { for (const [k, v] of Object.entries({ 'tlm.buildinworld': 'true', 'tlm.buildhero3d': 'true', 'tlm.buildcine': 'true', 'tlm.buildslow': 'true', 'tlm.buildux': 'true', 'tlm.buildall': 'true', 'tlm.resq': 'low', 'tlm.lowprofile': 'off', 'tlm.gridlock': 'false', 'tlm.gridguide': 'false', 'tlm.intro': '0', 'tlm.introsweep': 'false', 'tlm.story': 'false', 'tlm.skole': JSON.stringify({ opened: true, card: 'skipped', done: false }) })) localStorage.setItem(k, v); for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v); } catch (e) { /* ok */ } }, extra);
    await pg.goto(`http://localhost:${port}/?level=${level}${level === 'bygglab' ? '&skole=1&sted=' + site : '&start=0'}`);
    await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
    const boot = await pg.evaluate(() => window.__game.frun.probe.summary());
    await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
    const warm = await pg.evaluate(() => window.__game.perfStats().warm);
    const wlog = await pg.evaluate(() => window.__game.evLog.filter((e) => /^flyt|forvarming: \d|første 10/.test(e.detail || '')).map((e) => e.detail));
    console.log(`${level}: ${wlog.join(' | ')}`);
    rows.push({ level, scen: 'oppstart', frames: boot.list.map(Math.round), programs0: 0, programs1: warm.shaders, warmWorst: Math.round(warm.worst), warmSteps: warm.steps, warmMs: warm.ms, hold: warm.hold });
    // måler n ekte bilder (rAF), med shaderprogram før/etter
    const meas = (n, setup) => pg.evaluate(([n, setup]) => new Promise((res) => {
      const g = window.__game, p0 = g.renderer.info.programs.length, fr = []; let last = performance.now(), i = 0;
      if (setup) (0, eval)(setup)(g);
      const f = (t) => { fr.push(Math.round(t - last)); last = t; if (++i < n && !(g.__flytStop && g.__flytStop(g))) requestAnimationFrame(f); else res({ fr: fr.slice(1), p0, p1: g.renderer.info.programs.length, keys: g.shw.tick ? (g.evLog.filter((e) => e.type === 'shadere').slice(-3).map((e) => e.detail)) : [] }); };
      requestAnimationFrame(f);
    }), [n, setup || '']);
    const add = (scen, m) => rows.push({ level, scen, frames: m.fr, programs0: m.p0, programs1: m.p1, keys: m.keys });
    const tickOff = () => pg.evaluate(() => { window.__game.__flytStop = null; });
    if (level === 'bygglab') {
      add('byggeskjerm', await meas(12));
      await pg.evaluate(() => window.__game.bld.grid.example());
      add('prøv film+sakte', await meas(60, '(g) => { g.bld.startTry(); g.__flytStop = (g) => !g.bld.running; }')); await tickOff();
      await pg.evaluate(() => window.__game.bld.close('flyt')); await pg.evaluate(() => window.__game.tick(4, 1 / 60));
      add('gange 3D', await meas(40, '(g) => { g.touch.y = 1; }')); await pg.evaluate(() => { window.__game.touch.y = 0; });
    } else {
      add('gange 3D', await meas(40, '(g) => { g.touch.y = 1; }')); await pg.evaluate(() => { window.__game.touch.y = 0; });
      add('åpne bygg (i verden)', await meas(16, `(g) => { g.bld.open('${site}', { force: true }); }`));
      for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
      const vm = pg.locator('#bld .bhelp [data-bh="show"]').first(); if (await vm.count() && await vm.isVisible()) await vm.click(); else await pg.evaluate(() => window.__game.bld.grid?.example?.());
      add('prøv film+sakte', await meas(60, '(g) => { g.bld.startTry(); g.__flytStop = (g) => !g.bld.running; }')); await tickOff();
    }
    await ctx.close();
  }
  await b.close(); srv.close();
  const res = rows.map((r) => ({ ...r, ...L.frameStats(r.frames) }));
  for (const r of res) console.log(`${r.level.padEnd(8)} ${r.scen.padEnd(22)} bilder ${String(r.n).padStart(3)} · median ${String(r.median).padStart(4)} ms · verste ${String(r.worst).padStart(5)} ms · hakk ${r.hitches} · snitt ${r.fps.toFixed(1)} fps · shadere ${r.programs0}→${r.programs1}${r.warmWorst != null ? ` (forvarming: verste steg ${r.warmWorst} ms, ${r.warmSteps} steg)` : ''}${r.keys && r.keys.length && r.programs1 > r.programs0 ? ' · ' + r.keys.join(' | ') : ''}`);
  const v = L.checkBudget(res);
  for (const m of v) console.log('FEIL', m);
  if (errs.length) console.log('FEIL konsoll:', errs.slice(0, 4).join(' | '));
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(res, null, 1));
  console.log(v.length || errs.length ? 'flyt: FEILET' : 'flyt: ok');
  process.exit(v.length || errs.length ? 1 : 0);
})().catch((e) => { console.error('flyt: FEILET', e.message); process.exit(1); });
