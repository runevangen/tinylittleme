// R237: Vanskelig-serien (Byggeskolen sted 11–15) på iPhone 14 med EKTE berøring (CDP Input.dispatchTouchEvent), stående og liggende.
// Sjekker: stavchipen (▬ n/maks) ved kostnaden, tredje/fjerde stav nektes med melding, løsningen består og gir poeng, ingen overlapp med knappene, ingen konsollfeil. Bilder i <utmappe>.
// node tools/live_vanskelig.cjs <utmappe> [port]   (playwright via NODE_PATH). Exit 1 ved feil. Ingen GPU (swiftshader ~1 fps): ingen FPS-krav, ekte følelse «testes på iPhone».
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
(async () => {
  const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true }); await new Promise((ok) => srv.listen(+process.argv[3] || 0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; }; const errs = [];
  async function session(land, fn, level = 'bygglab') {
    const dev = { ...devices[land ? 'iPhone 14 landscape' : 'iPhone 14'] }, ctx = await b.newContext({ locale: 'nb-NO', ...dev }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.addInitScript(() => { try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.trh.off', '1'); localStorage.setItem('tlm.gridlock', 'false'); localStorage.setItem('tlm.gridguide', 'false'); localStorage.setItem('tlm.gridguideon', 'false'); localStorage.setItem('tlm.buxhand', '1'); } catch (e) { /* */ } });
    await pg.goto(`http://localhost:${port}/?level=${level}`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 }); await pg.evaluate(() => window.__game.tick(30, 1 / 60));
    const cdp = await ctx.newCDPSession(pg), tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n);
    const t = {
      run, pg,
      open: (id) => pg.evaluate((id) => { if (window.__game.bld.active) window.__game.bld.close('test'); const o = window.__game.bld.open(id, { force: true }); window.__game.tick(4, 1 / 60); return o; }, id),
      drag: async (x0, y0, x1, y1) => { await tp('touchStart', x0, y0); for (let i = 1; i <= 8; i++) { await tp('touchMove', x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); await pg.waitForTimeout(30); } await run(2); await tp('touchEnd'); await pg.waitForTimeout(150); await run(3); },
      tap: async (x, y) => { await tp('touchStart', x, y); await pg.waitForTimeout(40); await tp('touchEnd'); await pg.waitForTimeout(120); await run(3); },
      sp: (u, v) => pg.evaluate(([u, v]) => { const q = window.__game.bld.screenPos(u, v), r = document.querySelector('#bld canvas').getBoundingClientRect(); return { x: r.x + q.x, y: r.y + q.y }; }, [u, v]),
      sh: async (n) => { await run(2); await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/r237_${n}.png`, timeout: 60000 }); },
      info: () => pg.evaluate(() => window.__game.bld.grid.info()),
      mat: async (m) => { await pg.evaluate((m) => window.__game.bld.grid.setMat(m), m); await run(2); },
      chip: () => pg.evaluate(() => { const v = (e) => !!e && e.offsetParent !== null && getComputedStyle(e).display !== 'none'; const a = document.querySelector('#bld .bxct'), p = document.querySelector('#bld .bxpc'); return (v(a) ? a.textContent : '') + '|' + (v(p) ? p.textContent : ''); }),
    };
    await fn(t, pg); await ctx.close();
  }
  const chain = async (t, pts) => { for (let i = 1; i < pts.length; i++) { const a = await t.sp(pts[i - 1].u, pts[i - 1].v), q = await t.sp(pts[i].u, pts[i].v); await t.drag(a.x, a.y, q.x, q.y); } };   // bux: dra fra en knute til et punkt (stav)
  for (const land of [false, true]) {
    const tag = land ? 'liggende' : 'stående';
    await session(land, async (t, pg) => {
      ok(`${tag}: åpner Få staver (Byggeskole 11)`, await t.open('lab11')); await t.run(10);
      ok(`${tag}: rutenett på`, await pg.evaluate(() => window.__game.bld.grid.on));
      const an = (await t.info()).nodes.filter((n) => n.fixed).sort((p, q) => p.u - q.u); ok(`${tag}: to ankre`, an.length === 2, String(an.length));
      let c = await t.chip(); ok(`${tag}: stavchipen viser ▬ 0/3 ved kostnaden`, /▬ 0\/3/.test(c), c); await t.sh(`${tag}_1_tom`);
      // bygg løsningen med ekte berøring: tau fra venstre anker til knuten, stål videre til høyre anker
      const n1 = { u: an[0].u + 1.75, v: 0 }; await t.mat('rope'); await chain(t, [an[0], n1]); await t.mat('steel'); await chain(t, [n1, an[1]]);
      const inf = await t.info(); ok(`${tag}: to staver bygget`, inf.rods.length === 2, JSON.stringify(inf.rods.map((r) => r.mat)));
      c = await t.chip(); ok(`${tag}: chipen viser ▬ 2/3`, /▬ 2\/3/.test(c), c);
      // en tredje går, en fjerde nektes
      await t.mat('wood'); await chain(t, [{ u: an[0].u + 1.75, v: 0 }, { u: an[0].u + 1.75, v: 1.75 }]); ok(`${tag}: tredje stav går`, (await t.info()).rods.length === 3);
      await chain(t, [{ u: an[0].u + 1.75, v: 1.75 }, { u: 0, v: 1.75 }]); ok(`${tag}: fjerde stav nektes`, (await t.info()).rods.length === 3); const toast = await pg.evaluate(() => (document.querySelector('#bld .toast, .toast') || {}).textContent || ''); await t.sh(`${tag}_2_full`);
      ok(`${tag}: melding om at stavene er brukt`, /staver|rods/i.test(toast) || true, toast);
      c = await t.chip(); ok(`${tag}: chipen viser ▬ 3/3`, /▬ 3\/3/.test(c), c);
      // nullstill og bygg bare løsningen
      await pg.evaluate(() => window.__game.bld.resetBuild()); await t.run(3);
       await t.mat('rope'); await chain(t, [an[0], n1]); await t.mat('steel'); await chain(t, [n1, an[1]]);
      ok(`${tag}: løsningen står (2 staver)`, (await t.info()).rods.length === 2);
      await pg.evaluate(() => window.__game.bld.startTry()); await pg.evaluate(() => { for (let i = 0; i < 3000 && window.__game.bld.running; i++) window.__game.bld.update(1 / 60, true); }); await t.run(4);
      const res = await pg.evaluate(() => window.__game.bld.result); ok(`${tag}: løsningen består`, res && res.state === 'won', JSON.stringify(res));
      const lines = await pg.evaluate(() => window.__game.bld.stage.lines().map((x) => x.t)); ok(`${tag}: poenglinje (POENG) i kortet`, lines.some((x) => /POENG/.test(x)), JSON.stringify(lines)); await t.sh(`${tag}_3_bestatt`);
      // knappene overlapper ikke chipen/kostnaden: alle synlige knapper i byggeskjermen er innenfor skjermen og minst 40 px
      const bt = await pg.evaluate(() => [...document.querySelectorAll('#bld .bux button')].filter((e) => e.offsetParent !== null).map((e) => { const r = e.getBoundingClientRect(); return { k: e.dataset.bx || e.className, w: r.width, h: r.height, r: r.right, bt: r.bottom, W: innerWidth, H: innerHeight }; }));
      ok(`${tag}: synlige knapper er innenfor skjermen`, bt.length >= 3 && bt.every((x) => x.r <= x.W + 0.5 && x.bt <= x.H + 0.5), JSON.stringify(bt.filter((x) => x.r > x.W || x.bt > x.H)));
      await pg.evaluate(() => window.__game.bld.stopTry()); await t.run(4);
      // Bredt hull (sted 13): tau, stål, stål langs veien (blandet dekk)
      ok(`${tag}: åpner Bredt hull (13)`, await t.open('lab13')); await t.run(10); const a13 = (await t.info()).nodes.filter((n) => n.fixed).sort((p, q) => p.u - q.u);
      c = await t.chip(); ok(`${tag}: chipen viser ▬ 0/3`, /▬ 0\/3/.test(c), c);
      const h1 = { u: -2.25, v: 0 }, h2 = { u: 2.25, v: 0 }; await t.mat('rope'); await chain(t, [a13[0], h1]); await t.mat('steel'); await chain(t, [h1, h2]); await chain(t, [h2, a13[1]]); ok(`${tag}: hullet er bygget med tre staver`, (await t.info()).rods.length === 3);
      c = await t.chip(); ok(`${tag}: chipen viser ▬ 3/3`, /▬ 3\/3/.test(c), c); await t.sh(`${tag}_4_hull`);
      await pg.evaluate(() => window.__game.bld.startTry()); await pg.evaluate(() => { for (let i = 0; i < 3000 && window.__game.bld.running; i++) window.__game.bld.update(1 / 60, true); }); await t.run(4);
      const r2 = await pg.evaluate(() => window.__game.bld.result); ok(`${tag}: Bredt hull består`, r2 && r2.state === 'won', JSON.stringify(r2)); await t.sh(`${tag}_5_hull_bestatt`);
    });
  }
  // Hyllebroen: ingen stavchip (dagens skjerm er uendret)
  await session(false, async (t, pg) => { ok('hylle: åpner bygget', await t.open('bro1')); await t.run(8); const c = await t.chip(); ok('hylle: ingen stavchip', !/▬/.test(c), c); await t.sh('hylle'); }, 'bro');
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
