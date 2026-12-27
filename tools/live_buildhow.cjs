// R202: vis meg hvordan, på iPhone 14 med ekte berøring: knappen (minst 44 px), kortet, to trykk gir en bro, ANGRE tar den bort i ett trinn, hjelpenivået styrer, Hyllebroen (rutenett) og Bygglab-steder.
// node tools/live_buildhow.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen GPU: ingen FPS-krav; ekte følelse «testes på iPhone».
// node tools/live_buildhow.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen GPU: ingen FPS-krav; ekte følelse «testes på iPhone».
// node tools/live_buildhow.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen GPU: ingen FPS-krav; ekte følelse «testes på iPhone».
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
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage();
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
      sh: async (n) => { await run(2); await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/buildhow_${n}.png`, timeout: 60000 }); },
      st: () => pg.evaluate(() => window.__game.bld.state()),
      vis: () => pg.evaluate(() => { const el = document.querySelector('#bld'), vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0'; }; return [...el.querySelectorAll('button')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { k: e.dataset.cx || e.dataset.bx || e.dataset.a || e.dataset.s || e.dataset.z || e.dataset.t || e.dataset.l || e.dataset.lb || '?', w: r.width, h: r.height, x: r.x, y: r.y, b: r.bottom, r: r.right }; }); }),
      sel: () => pg.evaluate(() => { const e = document.querySelector('#bld .cxsel.show'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right, btns: [...e.querySelectorAll('button')].filter((x) => getComputedStyle(x).display !== 'none').map((x) => x.dataset.cx) }; }),
      win: async () => { for (let i = 0; i < 150 && (await pg.evaluate(() => window.__game.bld.running)); i++) await pg.evaluate(() => window.__game.bld.update(1 / 20, true)); return await pg.evaluate(() => window.__game.bld.result); },
    };
    await fn(t, pg); await ctx.close();
  }
  const ON = (lvl, extra = '') => `try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.cbxhand', '1'); localStorage.setItem('tlm.buxhand', '1'); localStorage.setItem('tlm.buildlevel', ${JSON.stringify(JSON.stringify(lvl))}); localStorage.setItem('tlm.skole', JSON.stringify({ opened: true, card: 'skipped', done: false })); ${extra} } catch (e) { /* ok */ }`;
  const box = (pg, sel) => pg.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { shown: cs.display !== 'none' && r.width > 0, x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom, t: e.textContent.trim() }; }, sel);
  const goLab = (pg, n) => pg.evaluate((n) => { for (let i = 0; i < n; i++) window.__game.bld.lab.go(1); window.__game.tick(6, 1 / 60); }, n);
  // 1) klassisk skjerm (Bygglab sted 5: tau, fjær, trinse), Nybegynner: velg TAPE første gang gir eksempel, FORSTÅTT lukker, steg-linja skifter
  await session('bygglab', ON('much'), async (t, pg) => {
    await t.open('lab1'); await goLab(pg, 4); await t.run(12); await pg.waitForTimeout(250); await t.run(2);
    ok('klassisk skjerm', await pg.evaluate(() => document.querySelector('#bld').classList.contains('cbx')));
    await t.tapSel('#bld [data-cx="tape"]'); await t.run(4); await pg.waitForTimeout(200); await t.run(3);
    let c = await box(pg, '#bld .bhcard'), s = await box(pg, '#bld .bhstep');
    ok('eksempelkortet vises første gang', !!c && c.shown && c.r <= 390.5 && c.x >= 0, JSON.stringify(c)); const ok1 = await box(pg, '#bld .bhcard button'); ok('FORSTÅTT minst 44 px', !!ok1 && ok1.h >= 44 && ok1.w >= 44, JSON.stringify(ok1));
    ok('steg-linja vises og sier hva neste trykk er', !!s && s.shown && /TAPE/.test(s.t), JSON.stringify(s)); await t.sh('1_eksempel');
    await t.tapSel('#bld .bhcard button'); await t.run(3); c = await box(pg, '#bld .bhcard'); ok('FORSTÅTT lukker kortet', !c.shown);
    await t.sh('2_steg'); await t.tapSel('#bld [data-cx="tape"]'); await t.run(2); await t.tapSel('#bld [data-cx="tape"]'); await t.run(4); c = await box(pg, '#bld .bhcard'); ok('andre gang: ikke eksempel igjen', !c.shown);
    // lang trykk på delknappen henter eksempelet fram igjen
    const r = await pg.locator('#bld [data-cx="rope"]').first().boundingBox(); await t.down(r.x + r.width / 2, r.y + r.height / 2); await pg.waitForTimeout(700); await t.run(4); await t.end(); await t.run(3);
    c = await box(pg, '#bld .bhcard'); ok('lang trykk viser eksempelet igjen', c.shown, JSON.stringify(c)); await t.sh('3_langtrykk');
    await t.tapSel('#bld .bhcard button'); await t.run(2);
  });
  // 2) Medium: bare steg-linja. Ekspert: ingenting
  for (const [lvl, expectStep] of [['some', true], ['none', false]]) await session('bygglab', ON(lvl), async (t, pg) => {
    await t.open('lab1'); await goLab(pg, 4); await t.run(12); await pg.waitForTimeout(250); await t.run(2);
    const vis = await pg.evaluate(() => [...document.querySelectorAll('#bld [data-cx]')].filter((e) => e.dataset.cx === 'tape' || e.dataset.cx === 'hinge').map((e) => e.dataset.cx));
    await t.tapSel('#bld [data-cx="tape"]'); await t.run(4); await pg.waitForTimeout(200); await t.run(3);
    const c = await box(pg, '#bld .bhcard'), s = await box(pg, '#bld .bhstep');
    ok(`${lvl}: ingen eksempel`, !c || !c.shown); ok(`${lvl}: steg-linje ${expectStep ? 'vises' : 'skjult'}`, expectStep ? !!s && s.shown : !s || !s.shown, JSON.stringify(s)); await t.sh(`4_${lvl}`);
  });
  // 3) Hyllebroen (rutenett): eksempel for staven første gang, steg-linje, FORSTÅTT. Så et Bygglab-rutenett-sted.
  for (const [lvlId, site, n] of [['bro', 'bro1', 0], ['bygglab', 'lab1', 0]]) await session(lvlId, ON('much'), async (t, pg) => {
    await t.open(site); await t.run(14); await pg.waitForTimeout(300); await t.run(3);
    ok(`${site}: rutenett-skjerm`, await pg.evaluate(() => document.querySelector('#bld').classList.contains('bux')));
    const c = await box(pg, '#bld .bhcard'), s = await box(pg, '#bld .bhstep');
    ok(`${site}: eksempel for staven første gang`, !!c && c.shown && c.r <= 390.5, JSON.stringify(c)); ok(`${site}: steg-linje`, !!s && s.shown && /punkt/.test(s.t), JSON.stringify(s)); await t.sh(`5_${site}_grid`);
    await t.tapSel('#bld .bhcard button'); await t.run(3); const c2 = await box(pg, '#bld .bhcard'); ok(`${site}: FORSTÅTT lukker`, !c2.shown); await t.sh(`6_${site}_steg`);
  });
  // 4) liggende
  {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14 landscape'] }), pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push(e.message));
    await pg.addInitScript(ON('much')); await pg.goto(`http://localhost:${port}/?level=bygglab`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 90000 });
    await pg.evaluate(() => { window.__game.tick(30, 1 / 60); window.__game.bld.open('lab1', { force: true }); window.__game.tick(4, 1 / 60); for (let i = 0; i < 4; i++) window.__game.bld.lab.go(1); window.__game.tick(14, 1 / 60); });
    await pg.waitForTimeout(300); await pg.evaluate(() => window.__game.tick(3, 1 / 60)); await pg.evaluate(() => document.querySelector('#bld [data-cx="tape"]')?.click()); await pg.evaluate(() => window.__game.tick(6, 1 / 60)); await pg.waitForTimeout(200);
    const c = await box(pg, '#bld .bhcard'), s = await box(pg, '#bld .bhstep'); console.log('  liggende', JSON.stringify(c), JSON.stringify(s)); await pg.screenshot({ path: `${out}/buildhow_7_land.png`, timeout: 60000 }); await ctx.close();
  }
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
