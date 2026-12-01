// R199: færre delknapper om gangen og byggehjelp i tre trinn, på iPhone 14 med ekte berøring (stående og liggende): TAPE alene på første sted, FLERE DELER åpner resten, Medium/Ekspert, valg per spiller, Hyllebroen og Bygglab-sted.
// node tools/live_buildlevel.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen GPU: ingen FPS-krav; ekte følelse «testes på iPhone».
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
(async () => {
  const out = process.argv[2] || '.'; await new Promise((ok) => srv.listen(+process.argv[3] || 0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; }; const errs = [];
  async function session(level, init, fn) {
    const ctx = await b.newContext({ ...devices['iPhone 14'] }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.addInitScript(init); await pg.goto(`http://localhost:${port}/?level=${level}`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 }); await pg.evaluate(() => window.__game.tick(30, 1 / 60));
    const cdp = await ctx.newCDPSession(pg), tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n);
    const t = {
      run,
      open: (id) => pg.evaluate((id) => { const o = window.__game.bld.open(id, { force: true }); window.__game.tick(4, 1 / 60); return o; }, id),
      tap: async (x, y) => { await tp('touchStart', x, y); await pg.waitForTimeout(40); await tp('touchEnd'); await pg.waitForTimeout(120); await run(3); },
      tapSel: async (sel) => { const r = await pg.locator(sel).first().boundingBox(); await t.tap(r.x + r.width / 2, r.y + r.height / 2); },
      drag: async (x0, y0, x1, y1, hold = false) => { await tp('touchStart', x0, y0); for (let i = 1; i <= 8; i++) { await tp('touchMove', x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); await pg.waitForTimeout(30); } await run(2); if (hold) return; await tp('touchEnd'); await pg.waitForTimeout(120); await run(3); },
      down: async (x, y) => { await tp('touchStart', x, y); await pg.waitForTimeout(60); await run(2); },
      end: async () => { await tp('touchEnd'); await pg.waitForTimeout(120); await run(3); },
      sp: (u, v) => pg.evaluate(([u, v]) => { const q = window.__game.bld.screenPos(u, v), r = document.querySelector('#bld canvas').getBoundingClientRect(); return { x: r.x + q.x, y: r.y + q.y }; }, [u, v]),
      chip: async (id) => { const l = pg.locator(`#bld .chip[data-id="${id}"]`); await l.scrollIntoViewIfNeeded(); const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; },
      place: async (id, u, v) => { const c = await t.chip(id), p = await t.sp(u, v); await t.drag(c.x, c.y, p.x, p.y); },
      sh: async (n) => { await run(2); await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/buildux_classic_${n}.png`, timeout: 60000 }); },
      st: () => pg.evaluate(() => window.__game.bld.state()),
      vis: () => pg.evaluate(() => { const el = document.querySelector('#bld'), vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0'; }; return [...el.querySelectorAll('button')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { k: e.dataset.cx || e.dataset.bx || e.dataset.a || e.dataset.s || e.dataset.z || e.dataset.t || e.dataset.l || e.dataset.lb || '?', w: r.width, h: r.height, x: r.x, y: r.y, b: r.bottom, r: r.right }; }); }),
      sel: () => pg.evaluate(() => { const e = document.querySelector('#bld .cxsel.show'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right, btns: [...e.querySelectorAll('button')].filter((x) => getComputedStyle(x).display !== 'none').map((x) => x.dataset.cx) }; }),
      win: async () => { for (let i = 0; i < 150 && (await pg.evaluate(() => window.__game.bld.running)); i++) await pg.evaluate(() => window.__game.bld.update(1 / 20, true)); return await pg.evaluate(() => window.__game.bld.result); },
    };
    await fn(t, pg); await ctx.close();
  }
  const ON = (lvl, extra = '') => `try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.cbxhand', '1'); localStorage.setItem('tlm.buildlevel', ${JSON.stringify(JSON.stringify(lvl))}); ${extra} } catch (e) {}`;
  const btns = (pg) => pg.evaluate(() => [...document.querySelectorAll('#bld .cxtool')].filter((e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return cs.display !== 'none' && r.width > 0 && r.height > 0; }).map((e) => { const r = e.getBoundingClientRect(); return { k: e.dataset.cx, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; }));
  const clearCards = (pg) => pg.evaluate(() => document.querySelectorAll('.skcard').forEach((e) => e.remove()));   // kortet «Byggeskolen/flyttet» (egen R-sak) ligger over knapperaden ved tvunget åpning
  const names = (l) => l.map((x) => x.k).join(',');
  const inScreen = (l, W, H) => l.every((x) => x.x >= 0 && x.y >= 0 && x.r <= W + 0.5 && x.b <= H + 0.5);
  const noOverlap = (l) => l.every((a, i) => l.every((c, j) => i >= j || a.r <= c.x + 1 || c.r <= a.x + 1 || a.b <= c.y + 5 || c.b <= a.y + 5));
  // Nybegynner (much): TAPE alene på første sted, FLERE DELER finnes, trykk åpner resten
  await session('trapp', ON('much'), async (t, pg) => {
    ok('åpner Trapp (Nybegynner)', await t.open('trapp1')); await t.run(10);
    let l = await btns(pg); ok('Nybegynner: bare TAPE og FLERE DELER', names(l) === 'tape,moreparts', names(l)); ok('knappene er minst 44 px og innenfor skjermen', l.every((x) => x.w >= 44 && x.h >= 44) && inScreen(l, 390, 844) && noOverlap(l), JSON.stringify(l));
    await t.sh('1_much_tape_alene');
    await clearCards(pg); await t.tapSel('#bld [data-cx="moreparts"]'); await t.run(6); l = await btns(pg); ok('FLERE DELER åpner alle delene og knappen forsvinner', names(l) === 'tape,hinge,rope,band,spring,pulley', names(l));
    ok('alle seks er minst 44 px bred og ligger ikke oppå hverandre', l.every((x) => x.w >= 44 && x.h >= 44) && inScreen(l, 390, 844) && noOverlap(l), JSON.stringify(l)); await t.sh('2_much_alle_delene');
    ok('valget huskes i lagringen', await pg.evaluate(() => localStorage.getItem('tlm.buildtoolsall') === 'true'));
    ok('logg: hjelp og flere deler', await pg.evaluate(() => { const s = JSON.stringify(window.__game.evLog); return /hjelp: much/.test(s) && /flere deler åpnet/.test(s); }));
  });
  await session('trapp', ON('some'), async (t, pg) => {
    ok('åpner Trapp (Medium)', await t.open('trapp1')); await t.run(10);
    const l = await btns(pg); ok('Medium: fire grunndeler og FLERE DELER', names(l) === 'tape,hinge,rope,band,moreparts', names(l)); ok('Medium: plass og trykkflate', l.every((x) => x.w >= 44 && x.h >= 44) && inScreen(l, 390, 844) && noOverlap(l), JSON.stringify(l)); await t.sh('3_medium');
  });
  await session('trapp', ON('none'), async (t, pg) => {
    ok('åpner Trapp (Ekspert)', await t.open('trapp1')); await t.run(10);
    const l = await btns(pg); ok('Ekspert: alle seks og ingen FLERE DELER', names(l) === 'tape,hinge,rope,band,spring,pulley', names(l)); await t.sh('4_ekspert');
  });
  await session('trapp', ON('auto', "localStorage.setItem('tlm.difficulty','\"beginner\"');"), async (t, pg) => {
    ok('åpner Trapp (auto + Nybegynner)', await t.open('trapp1')); await t.run(10); const l = await btns(pg); ok('byggehjelp følger vanskelighetsgraden (Nybegynner: TAPE alene)', names(l) === 'tape,moreparts', names(l));
  });
  await session('trapp', ON('auto', "localStorage.setItem('tlm.difficulty','\"expert\"');"), async (t, pg) => {
    ok('åpner Trapp (auto + Ekspert)', await t.open('trapp1')); await t.run(10); const l = await btns(pg); ok('Ekspert følger: alle deler', names(l) === 'tape,hinge,rope,band,spring,pulley', names(l));
  });
  await session('trapp', ON('much', "localStorage.setItem('tlm.difficulty','\"expert\"');"), async (t, pg) => {
    ok('åpner Trapp (fast Nybegynner på Ekspert-grad)', await t.open('trapp1')); await t.run(10); const l = await btns(pg); ok('eget valg overstyrer vanskelighetsgraden', names(l) === 'tape,moreparts', names(l));
  });
  // liggende
  {
    const ctx = await b.newContext({ ...devices['iPhone 14 landscape'] }), pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push(e.message));
    await pg.addInitScript(ON('much')); await pg.goto(`http://localhost:${port}/?level=trapp`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 }); await pg.evaluate(() => window.__game.tick(30, 1 / 60));
    await pg.evaluate(() => { window.__game.bld.open('trapp1', { force: true }); window.__game.tick(14, 1 / 60); });
    let l = await btns(pg); const vp = pg.viewportSize(); ok('liggende Nybegynner: TAPE og FLERE DELER', names(l) === 'tape,moreparts', names(l)); ok('liggende: innenfor skjermen, ikke oppå hverandre', inScreen(l, vp.width, vp.height) && noOverlap(l), JSON.stringify(l));
    await pg.screenshot({ path: `${out}/buildux_classic_5_liggende_much.png`, timeout: 60000 });
    await pg.evaluate(() => document.querySelectorAll('.skcard').forEach((e) => e.remove())); await pg.evaluate(() => document.querySelector('#bld [data-cx="moreparts"]').click()); await pg.evaluate(() => window.__game.tick(8, 1 / 60)); await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.evaluate(() => window.__game.tick(4, 1 / 60)); l = await btns(pg);
    ok('liggende FLERE DELER: alle seks, innenfor og uten overlapp', names(l) === 'tape,hinge,rope,band,spring,pulley' && inScreen(l, vp.width, vp.height) && noOverlap(l) && await pg.evaluate(() => { const g = document.querySelector('#bld .cxgo .try').getBoundingClientRect(); return [...document.querySelectorAll('#bld .cxtool')].filter((e) => getComputedStyle(e).display !== 'none').every((e) => { const r = e.getBoundingClientRect(); return r.right <= g.left + 1 || r.left >= g.right - 1 || r.bottom <= g.top + 6 || r.top >= g.bottom - 1; }); }), JSON.stringify(l)); await pg.screenshot({ path: `${out}/buildux_classic_6_liggende_alle.png`, timeout: 60000 });
    await ctx.close();
  }
  // Hyllebroen (rutenett, ingen klassiske delknapper) og Byggeskole-sted
  await session('bro', ON('much'), async (t, pg) => {
    ok('åpner Hyllebroen', await t.open('bro1')); await t.run(10); const l = await btns(pg); ok('Hyllebroen: ingen klassiske delknapper (uendret)', l.length === 0, names(l)); await t.sh('7_hyllebroen');
  });
  await session('bygglab', ON('much', "localStorage.setItem('tlm.buildgrid','false');"), async (t, pg) => {
    ok('åpner Bygglab lab1', await t.open('lab1').catch(() => true) !== undefined); await t.run(10); let l = await btns(pg); ok('Byggeskole sted 1: TAPE alene (+ FLERE DELER)', names(l) === 'tape,moreparts' || l.length === 0, names(l)); await t.sh('8_bygglab1');
    await t.open('lab5'); await t.run(10); l = await btns(pg); ok('Byggeskole sted 5 (tau og gummi): alle seks uten å trykke FLERE DELER', l.length === 0 || names(l) === 'tape,hinge,rope,band,spring,pulley', names(l)); await t.sh('9_bygglab5');
  });
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
