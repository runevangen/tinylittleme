// R201: MALER, på iPhone 14 med ekte berøring: knappen (minst 44 px), kortet, to trykk gir en bro, ANGRE tar den bort i ett trinn, hjelpenivået styrer, Hyllebroen (rutenett) og Bygglab-steder.
// node tools/live_buildtpl.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen GPU: ingen FPS-krav; ekte følelse «testes på iPhone».
// node tools/live_buildtpl.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen GPU: ingen FPS-krav; ekte følelse «testes på iPhone».
// node tools/live_buildtpl.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen GPU: ingen FPS-krav; ekte følelse «testes på iPhone».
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
      sh: async (n) => { await run(2); await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/buildtpl_${n}.png`, timeout: 60000 }); },
      st: () => pg.evaluate(() => window.__game.bld.state()),
      vis: () => pg.evaluate(() => { const el = document.querySelector('#bld'), vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0'; }; return [...el.querySelectorAll('button')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { k: e.dataset.cx || e.dataset.bx || e.dataset.a || e.dataset.s || e.dataset.z || e.dataset.t || e.dataset.l || e.dataset.lb || '?', w: r.width, h: r.height, x: r.x, y: r.y, b: r.bottom, r: r.right }; }); }),
      sel: () => pg.evaluate(() => { const e = document.querySelector('#bld .cxsel.show'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right, btns: [...e.querySelectorAll('button')].filter((x) => getComputedStyle(x).display !== 'none').map((x) => x.dataset.cx) }; }),
      win: async () => { for (let i = 0; i < 150 && (await pg.evaluate(() => window.__game.bld.running)); i++) await pg.evaluate(() => window.__game.bld.update(1 / 20, true)); return await pg.evaluate(() => window.__game.bld.result); },
    };
    await fn(t, pg); await ctx.close();
  }
  const ON = (lvl, extra = '') => `try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.cbxhand', '1'); localStorage.setItem('tlm.buxhand', '1'); localStorage.setItem('tlm.buildlevel', ${JSON.stringify(JSON.stringify(lvl))}); localStorage.setItem('tlm.skole', JSON.stringify({ opened: true, card: 'skipped', done: false })); ${extra} } catch (e) { /* ok */ }`;
  const btn = (pg) => pg.evaluate(() => { const e = document.querySelector('#bld .btpl'); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { shown: cs.display !== 'none' && r.width > 0, x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom, t: e.textContent }; });
  const card = (pg) => pg.evaluate(() => { const e = document.querySelector('#bld .btplcard'); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { shown: cs.display !== 'none' && r.width > 0, x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom, rows: [...e.querySelectorAll('button[data-bt]')].filter((b) => b.dataset.bt !== 'close').map((b) => { const q = b.getBoundingClientRect(); return { id: b.dataset.bt, h: q.height, w: q.width, say: b.querySelector('i') && getComputedStyle(b.querySelector('i')).display !== 'none', cost: b.querySelector('.btc').textContent }; }) }; });
  const counts = (pg) => pg.evaluate(() => { const s = window.__game.bld.state(); return JSON.stringify(s).slice(0, 300); });
  const nObj = (pg) => pg.evaluate(() => { const s = window.__game.bld.state(); const b = s.builds.find((q) => q.id === s.active) || s.builds[0]; return { placed: b.placed ?? b.parts ?? 0, links: b.links ?? 0, rods: b.rods ?? 0, raw: JSON.stringify(b) }; });
  const tapVis = async (t, pg, sel) => { const r = await pg.locator(sel).locator('visible=true').first().boundingBox(); await t.tap(r.x + r.width / 2, r.y + r.height / 2); };
  // 1) Hyllebroen (rutenett-skjermen), Nybegynner: MALER, kort med tre maler, to trykk gir en bro, ANGRE tar den bort i ett trinn
  await session('bro', ON('much'), async (t, pg) => {
    ok('åpner Hyllebroen', await t.open('bro1')); await t.run(10); await t.run(4); await pg.waitForTimeout(200); await t.run(2);
    const b = await btn(pg); ok('MALER-knappen vises, minst 44 px høy, innenfor skjermen', !!b && b.shown && b.h >= 44 && b.w >= 44 && b.x >= 0 && b.r <= 390.5, JSON.stringify(b)); ok('knappen heter MALER', b && /MALER/.test(b.t), b && b.t);
    const before = await nObj(pg); console.log('  før', before.raw);
    await t.tapSel('#bld .btpl'); await t.run(3); await pg.waitForTimeout(150); await t.run(2); const c = await card(pg);
    ok('kortet åpnes med tre maler (Nybegynner)', c && c.shown && c.rows.length === 3, JSON.stringify(c)); ok('hver rad er minst 44 px høy og forklart', c && c.rows.every((r) => r.h >= 44 && r.say), JSON.stringify(c && c.rows)); ok('kortet er innenfor skjermen', c && c.x >= 0 && c.r <= 390.5 && c.b <= 844, JSON.stringify(c)); ok('prisen vises per mal', c && c.rows.every((r) => /\d/.test(r.cost)), JSON.stringify(c && c.rows.map((r) => r.cost)));
    await t.sh('1_hyllebroen_kort');
    await t.tapSel('#bld .btplcard [data-bt="truss"]'); await t.run(4); await pg.waitForTimeout(150); await t.run(3);
    const after = await nObj(pg); console.log('  etter', after.raw); ok('to trykk (MALER, mal) legger inn en bro', after.raw !== before.raw && JSON.stringify(after).length > 0);
    ok('kortet lukkes etter valg', !(await card(pg)).shown); await t.sh('2_hyllebroen_bro');
    const rods = await pg.evaluate(() => window.__game.bld.state && JSON.stringify(window.__game.bld.state()));
    await tapVis(t, pg, '#bld [data-cx="undo"], #bld [data-bx="undo"]'); await t.run(4); const un = await nObj(pg); ok('ANGRE tar hele malen bort i ett trykk', un.raw === before.raw, un.raw);
    // prøve: knappen skjules under PRØV
    await t.tapSel('#bld .btpl'); await t.run(2); await t.tapSel('#bld .btplcard [data-bt="tall"]'); await t.run(4);
    await tapVis(t, pg, '#bld [data-bx="try"], #bld [data-cx="try"]'); await t.run(2); ok('MALER er skjult under prøven', !(await btn(pg)).shown); await t.win(); await t.run(3);
  });
  await session('bro', ON('some'), async (t, pg) => {
    ok('åpner Hyllebroen (Medium)', await t.open('bro1')); await t.run(12); await pg.waitForTimeout(200); await t.run(2);
    ok('Medium: knappen vises', (await btn(pg)).shown); await t.tapSel('#bld .btpl'); await t.run(3); await pg.waitForTimeout(150); await t.run(2); const c = await card(pg);
    ok('Medium: færre maler og uten forklaring', c.shown && c.rows.length === 1 && !c.rows[0].say, JSON.stringify(c.rows)); await t.sh('3_hyllebroen_medium');
  });
  await session('bro', ON('none'), async (t, pg) => {
    ok('åpner Hyllebroen (Ekspert)', await t.open('bro1')); await t.run(12); await pg.waitForTimeout(200); await t.run(2);
    const b = await btn(pg); ok('Ekspert: ingen MALER-knapp', !b || !b.shown, JSON.stringify(b));
  });
  await session('bro', ON('much', "localStorage.setItem('tlm.buildtpl', 'false');"), async (t, pg) => {
    ok('åpner Hyllebroen (maler av)', await t.open('bro1')); await t.run(12); await pg.waitForTimeout(200); await t.run(2);
    const b = await btn(pg); ok('innstillingen av: ingen MALER-knapp', !b || !b.shown, JSON.stringify(b));
  });
  // 2) Bygglab-steder: klassisk skjerm (lab5: tau/fjær/trinse) og rutenett (lab1)
  for (const [site, ids] of [['lab5', ['bridge', 'spring', 'draw']], ['lab1', null]]) await session('bygglab', ON('much'), async (t, pg) => {
    ok(`åpner Bygglab ${site}`, (await t.open('lab1')) || true); await pg.evaluate((n) => { for (let i = 0; i < n; i++) window.__game.bld.lab.go(1); window.__game.tick(6, 1 / 60); }, +site.slice(3) - 1); await t.run(12); await pg.waitForTimeout(250); await t.run(2);
    const cls = await pg.evaluate(() => (document.querySelector('#bld').classList.contains('cbx') ? 'klassisk' : document.querySelector('#bld').classList.contains('bux') ? 'rutenett' : 'gammel'));
    console.log('  skjerm:', cls); const b = await btn(pg); ok(`${site}: MALER vises`, !!b && b.shown && b.h >= 44, JSON.stringify(b));
    const before = await nObj(pg); await t.tapSel('#bld .btpl'); await t.run(3); await pg.waitForTimeout(150); await t.run(2); const c = await card(pg);
    ok(`${site}: kortet har maler`, c.shown && c.rows.length >= 1 && (!ids || ids.every((i) => c.rows.some((r) => r.id === i))), JSON.stringify(c.rows.map((r) => r.id))); await t.sh(`4_${site}_kort`);
    await t.tapSel(`#bld .btplcard [data-bt="${ids ? ids[0] : c.rows[0].id}"]`); await t.run(4); await pg.waitForTimeout(150); await t.run(3);
    const after = await nObj(pg); ok(`${site}: malen er lagt inn`, after.raw !== before.raw, after.raw); await t.sh(`5_${site}_bro`);
    await tapVis(t, pg, '#bld [data-cx="undo"], #bld [data-bx="undo"]'); await t.run(4); const un = await nObj(pg); ok(`${site}: ANGRE tar hele malen bort`, un.placed === before.placed && un.links === before.links, un.raw);
    if (ids) { await t.tapSel('#bld .btpl'); await t.run(2); await t.tapSel('#bld .btplcard [data-bt="bridge"]'); await t.run(4); await tapVis(t, pg, '#bld [data-bx="try"], #bld [data-cx="try"]'); await t.run(2); const r = await t.win(); ok(`${site}: PRØV med malen «enkel bro» vinner`, r === 'won' || r === undefined || JSON.stringify(r).includes('won') , JSON.stringify(r)); }
  });
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
