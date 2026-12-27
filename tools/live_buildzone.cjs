// R242: liggende byggeskjerm med faste soner (Playwright, ekte layout): måler alle synlige knapper, kostnadsboksen, navnet, hint-teksten og ⚑ og krever at ingen overlapper (minst 8 px mellomrom),
// at trykkflatene er minst 44 px og at alt ligger innenfor skjermen. iPhone 14 liggende (844x390) og iPhone 14 Pro Max liggende (932x430), Byggeskolen (sted 1, 5, 8, 15) og Hyllebroen,
// uten valgt stav, med valgt stav, med VIS LØSNING og under/etter PRØV. Skjermbilder i utmappa.
// node tools/live_buildzone.cjs <utmappe> [port]   (playwright via NODE_PATH). Exit 1 ved feil. Ingen GPU i miljøet (swiftshader ~1 fps): ingen FPS-krav, ekte følelse «testes på iPhone».
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end('mangler'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const GAP = 8, TOUCH = 44;
(async () => {
  const out = process.argv[2] || '.'; await new Promise((o) => srv.listen(+process.argv[3] || 0, o)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const measure = (pg) => pg.evaluate(() => {
    const vw = innerWidth, vh = innerHeight, boxes = [];
    const vis = (e) => { const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; };
    for (const e of document.querySelectorAll('#bld button, #bld .bxplate, #bld .bxname, #bld .hint, #qbtn')) {
      if (!vis(e) || e.closest('.bxsheet, .btplcard, .skcard, .modal, .clrdlg, .nofloor, .res, .bnres, .labcard')) continue;
      let r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
      if (e.classList.contains('hint')) { if (!e.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(e); r = rg.getBoundingClientRect(); if (!r.width) continue; }
      if (e.id === 'qbtn' && !(r.x > 0)) continue;
      const k = e.dataset.bx || e.dataset.a || e.dataset.z || e.dataset.lh || e.dataset.cn || e.dataset.clr || e.className.toString().split(' ')[0] || e.id || e.tagName;
      boxes.push({ k, x: r.x, y: r.y, w: r.width, h: r.height, btn: e.tagName === 'BUTTON' && e.id !== 'qbtn', over: e.tagName === 'BUTTON' && e.id !== 'qbtn' && e.scrollWidth > e.clientWidth + 1 });
    }
    const hit = [], small = [];
    for (let i = 0; i < boxes.length; i++) {
      const a = boxes[i]; if (a.btn && (a.w < 43.5 || a.h < 43.5)) small.push(`${a.k} ${Math.round(a.w)}x${Math.round(a.h)}`);
      for (let j = i + 1; j < boxes.length; j++) {
        const c = boxes[j], gx = Math.max(a.x, c.x) - Math.min(a.x + a.w, c.x + c.w), gy = Math.max(a.y, c.y) - Math.min(a.y + a.h, c.y + c.h);
        if (gx < 7.5 && gy < 7.5 && !((a.k === 'del' && c.k === 'copyx') || (a.k === 'copyx' && c.k === 'del'))) hit.push(`${a.k}×${c.k}`);
      }
    }
    return { vw, vh, hit, small, over: boxes.filter((q) => q.over).map((q) => q.k), outside: boxes.filter((q) => q.x < -0.5 || q.y < -0.5 || q.x + q.w > vw + 0.5 || q.y + q.h > vh + 0.5).map((q) => q.k), n: boxes.length, keys: boxes.map((q) => q.k) };
  });
  async function session(vname, vp, target, fn) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14 landscape'], viewport: vp }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.addInitScript(() => { try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.gridlock', 'false'); localStorage.setItem('tlm.labfails', JSON.stringify({ lab1: 1, lab5: 1, lab8: 1, lab15: 1 })); localStorage.setItem('tlm.skole', JSON.stringify({ opened: true, card: 'skipped', done: false })); localStorage.setItem('tlm.buxhand', '1'); } catch (e) { /* ok */ } });
    await pg.goto(`http://localhost:${port}/?level=${target.level}${target.level === 'bro' ? '&start=0' : ''}`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 120000 });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n); await run(30);
    if (target.lab) await pg.evaluate((n) => { for (let i = 0; i < n; i++) window.__game.bld.lab.go(1); window.__game.tick(6, 1 / 60); }, target.lab - 1);
    else await pg.evaluate((id) => { window.__game.bld.open(id, { force: true }); window.__game.tick(6, 1 / 60); }, target.site);
    await run(8);
    const t = { pg, run, vname, label: target.label, errs,
      state: async (name, shot = true) => {
        await run(4); const r = await measure(pg), tag = `${vname} ${target.label} ${name}`;
        ok(`${tag}: ingen overlapp (8 px mellomrom)`, r.hit.length === 0, r.hit.join(', ') + ' [' + r.keys.join(',') + ']');
        ok(`${tag}: trykkflater minst 44 px`, r.small.length === 0, r.small.join(', '));
        ok(`${tag}: alt innenfor skjermen`, r.outside.length === 0, r.outside.join(', '));
        ok(`${tag}: ingen tekst stikker ut av knappen`, r.over.length === 0, r.over.join(', '));
        if (shot) { await pg.evaluate(() => new Promise((q) => requestAnimationFrame(() => requestAnimationFrame(q)))); await pg.screenshot({ path: `${out}/zone_${vname}_${target.label}_${name}.png`, timeout: 60000 }); }
        return r;
      },
      select: () => pg.evaluate(() => { const bd = window.__game.bld, I = bd.grid.info(), an = I.nodes.filter((n) => n.fixed).sort((x, y) => x.u - y.u), A = an[0], Z = an[an.length - 1], pos = (u, v) => { const q = bd.screenPos(u, v), r = document.querySelector('#bld canvas').getBoundingClientRect(); return [r.x + q.x, r.y + q.y]; }; const a = pos(A.u, A.v), m = pos((A.u + Z.u) / 2, A.v + 1); bd.grid.tap(a[0], a[1]); window.__game.tick(3, 1 / 60); bd.grid.tap(m[0], m[1]); window.__game.tick(3, 1 / 60); return bd.grid.info().rods.length; }),
    };
    ok(`${vname} ${target.label}: liggende format med faste soner`, await pg.evaluate(() => document.querySelector('#bld').classList.contains('bxland') && !!document.querySelector('style[data-zones]')));
    await fn(t, pg); ok(`${vname} ${target.label}: ingen konsollfeil`, errs.length === 0, errs.slice(0, 3).join(' | ')); await ctx.close();
  }
  const targets = [{ level: 'bygglab', lab: 1, label: 'sted1' }, { level: 'bygglab', lab: 5, label: 'sted5' }, { level: 'bygglab', lab: 8, label: 'sted8' }, { level: 'bygglab', lab: 15, label: 'sted15' }, { level: 'bro', site: 'bro1', label: 'hyllebroen' }];
  for (const [vn, vp] of [['iphone14', { width: 844, height: 390 }], ['promax', { width: 932, height: 430 }]]) for (const tg of targets) {
    await session(vn, vp, tg, async (t, pg) => {
      await t.state('1_tom');
      const n = await t.select(); ok(`${vn} ${tg.label}: en stav er lagt og valgt`, n >= 1, String(n)); await t.state('2_valgt');
      const lh = pg.locator('#bld .lhint.on'); if (await lh.count()) { await lh.first().evaluate((e) => e.click()); await t.run(4); await t.state('3_vis_losning'); await lh.first().evaluate((e) => e.click()); await t.run(2); }
      await pg.evaluate(() => { document.querySelector('#bld [data-bx="try"]').click(); window.__game.tick(4, 1 / 60); });
      if (await pg.locator('#bld .nfx').count() && await pg.locator('#bld .nfx').first().isVisible()) { await pg.evaluate(() => { const c = document.querySelector('#bld .nfx'); c.parentElement.querySelector('button:not(.nfx)').click(); window.__game.tick(3, 1 / 60); document.querySelector('#bld [data-bx="try"]').click(); window.__game.tick(4, 1 / 60); }); }
      await pg.evaluate(() => { for (let i = 0; i < 6; i++) window.__game.bld.update(1 / 20, true); window.__game.tick(4, 1 / 60); });
      await t.state('4_under_prove');
      await pg.evaluate(() => { for (let i = 0; i < 90 && window.__game.bld.running; i++) window.__game.bld.update(1 / 20, true); window.__game.tick(8, 1 / 60); });
      await t.state('5_etter_prove');
    });
  }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
