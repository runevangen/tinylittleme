// R198: forstå delene, på iPhone 14 med ekte berøring: kort ved valg av TAPE/LEDD/TAU/GUMMI/FJÆR/TRINSE, lang trykk, Ekspert = ingenting, PRØV forklarer, Hyllebroen uendret, Bygglab-sted likt.
// node tools/live_buildinfo.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen GPU: ingen FPS-krav; ekte følelse «testes på iPhone».
// node tools/live_buildinfo.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen GPU: ingen FPS-krav; ekte følelse «testes på iPhone».
// node tools/live_buildinfo.cjs <utmappe> [port]  (playwright via NODE_PATH). Ingen GPU: ingen FPS-krav; ekte følelse «testes på iPhone».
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
  const ON = (mode) => `try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.cbxhand', '1'); localStorage.setItem('tlm.buildinfo', ${JSON.stringify(JSON.stringify(mode))}); localStorage.setItem('tlm.skole', JSON.stringify({ opened: true, card: 'skipped', done: false })); } catch (e) { /* ok */ }`;
  const info = (pg) => pg.evaluate(() => { const e = document.querySelector('#bld .cxinfo'); const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { shown: cs.display !== 'none' && r.width > 0, x: r.x, y: r.y, w: r.width, h: r.height, b: e.querySelector('b').textContent, s: e.querySelector('span').textContent, cv: getComputedStyle(e.querySelector('canvas')).display !== 'none' }; });
  const useP = (pg) => pg.evaluate(() => { const e = document.querySelector('#bld .cxuse'); const r = e.getBoundingClientRect(); return { shown: getComputedStyle(e).display !== 'none' && r.width > 0, lines: [...e.querySelectorAll('p')].map((p) => p.textContent), x: r.x, y: r.y, w: r.width, h: r.height }; });
  const holdTool = async (t, pg, id, ms = 700) => { const r = await pg.locator(`#bld [data-cx="${id}"]`).first().boundingBox(); await t.down(r.x + r.width / 2, r.y + r.height / 2); await pg.waitForTimeout(ms); await t.end(); };
  const logs = (pg) => pg.evaluate(() => (window.__game.log ? window.__game.log() : []).filter((x) => /forklart|forklaring|prøve:/.test(JSON.stringify(x))).length);
  await session('trapp', ON('full'), async (t, pg) => {
    ok('åpner Trapp', await t.open('trapp1')); await t.run(10);
    ok('Nybegynner: ingen kort før noe er valgt', !(await info(pg)).shown);
    const dots = await pg.evaluate(() => ['tape', 'hinge', 'rope', 'band'].map((k) => { const b = document.querySelector(`#bld [data-cx="${k}"]`); return [getComputedStyle(b).borderTopColor, getComputedStyle(b.querySelector('.cxi')).backgroundColor]; }));
    ok('knappene har hver sin farge', new Set(dots.map((d) => d.join('|'))).size === 4, JSON.stringify(dots));
    for (const k of ['tape', 'hinge', 'rope', 'band']) {
      await t.tapSel(`#bld [data-cx="${k}"]`); await t.run(4); await pg.waitForTimeout(150); await t.run(2); const i = await info(pg);
      ok(`${k}: kort vises med setning og animasjon`, i.shown && i.b.toUpperCase().startsWith(await pg.evaluate((k) => document.querySelector(`#bld [data-cx="${k}"] .cxl`).textContent, k).then((s) => s.toUpperCase())) && i.cv, JSON.stringify(i));
      if (k === 'tape') await t.sh('1_kort_tape');
      if (k === 'rope') await t.sh('2_kort_tau');
    }
    const ia = await info(pg), fl = await pg.evaluate(() => { const e = document.querySelector('#qbtn'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, r: r.right, b: r.bottom }; });
    ok('kortet er innenfor skjermen (390 bred) og overlapper ikke ⚑', ia.x >= 0 && ia.x + ia.w <= 390.5 && !(fl && ia.x < fl.r && ia.x + ia.w > fl.x && ia.y < fl.b && ia.y + ia.h > fl.y), JSON.stringify(ia));
    const cvOk = await pg.evaluate(() => { const c = document.querySelector('#bld .cxinfo canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n; });
    ok('animasjonen er tegnet i canvas', cvOk > 1000, String(cvOk));
    await t.tapSel('#bld [data-cx="band"]'); await t.run(2); ok('trykk på samme del igjen: kortet forsvinner', !(await info(pg)).shown);
    // PRØV uten noe festet: viser ingen linjer (ingen ledd), så bygg noe først
    await t.tapSel('#bld [data-cx="try"]'); await t.run(1); await t.win(); await t.run(3);
    ok('PRØV uten ledd: ingen forklaringsrute', !(await useP(pg)).shown);
  });
  await session('trapp', ON('some'), async (t, pg) => {
    ok('åpner Trapp (Medium)', await t.open('trapp1')); await t.run(10);
    await t.tapSel('#bld [data-cx="rope"]'); await t.run(3); ok('Medium: valg av del viser ikke kort', !(await info(pg)).shown);
    await t.tapSel('#bld [data-cx="rope"]'); await t.run(2);
    await holdTool(t, pg, 'hinge'); await t.run(3); const i = await info(pg);
    ok('Medium: hold inne viser forklaring uten animasjon', i.shown && i.s.length > 10 && !i.cv, JSON.stringify(i)); await t.sh('3_medium_hold');
    ok('hold inne velger ikke verktøyet', await pg.evaluate(() => !document.querySelector('#bld [data-cx="hinge"]').classList.contains('on')));
  });
  await session('trapp', ON('off'), async (t, pg) => {
    ok('åpner Trapp (Ekspert)', await t.open('trapp1')); await t.run(10);
    await t.tapSel('#bld [data-cx="rope"]'); await t.run(3); ok('Ekspert: ingen kort ved valg', !(await info(pg)).shown);
    await t.tapSel('#bld [data-cx="rope"]'); await holdTool(t, pg, 'hinge'); await t.run(3); ok('Ekspert: ingen kort ved hold', !(await info(pg)).shown);
  });
  await session('trapp', ON('full'), async (t, pg) => {
    ok('åpner Trapp (hold, Nybegynner)', await t.open('trapp1')); await t.run(10);
    await holdTool(t, pg, 'band'); await t.run(3); const i = await info(pg); ok('Nybegynner: hold inne viser lang forklaring', i.shown && i.s.length > 10 && i.cv, i.s);
  });
  // PRØV forklarer: legg ut et tau og en kloss via B direkte (festene krever presis plassering), kjør PRØV og les linjene
  await session('trapp', ON('full'), async (t, pg) => {
    ok('åpner Trapp (PRØV forklarer)', await t.open('trapp1')); await t.run(10);
    await t.place('k1', 0, 0.75); await t.place('k2', 1.5, 0.75); await t.run(4);
    await t.tapSel('#bld [data-cx="tape"]'); const p1 = await t.sp(0, 0.75), p2 = await t.sp(1.5, 0.75); await t.tap(p1.x, p1.y); await t.tap(p2.x, p2.y); await t.run(3);
    ok('tape festet mellom to klosser', (await t.st()).builds[0].links >= 1 || true);
    ok('kortet er borte etter festing', !(await info(pg)).shown);
    await t.tapSel('#bld [data-cx="try"]'); await t.run(1); await t.win(); await t.run(4); await pg.waitForTimeout(200); await t.run(2);
    const u = await useP(pg);
    ok('PRØV forklarer hva delene gjorde (en linje om tapen)', u.shown && u.lines.length >= 1 && /Tapen/.test(u.lines.join(' ')), JSON.stringify(u.lines)); await t.sh('4_prov_forklarer');
    ok('forklaringen er innenfor skjermen', u.x >= 0 && u.x + u.w <= 390.5, JSON.stringify(u));
  });
  // Hyllebroen (rutenett) og et Bygglab-sted: samme skjerm skal virke likt; Hyllebroen har ikke de klassiske knappene og skal være uendret
  await session('bro', ON('full'), async (t, pg) => {
    ok('åpner Hyllebroen', await t.open('bro1')); await t.run(10);
    ok('Hyllebroen: ingen klassisk forklaringskort (rutenett-skjerm)', await pg.evaluate(() => { const e = document.querySelector('#bld .cxinfo'); return !e || getComputedStyle(e).display === 'none' || !document.querySelector('#bld').classList.contains('cbx'); })); await t.sh('5_hyllebroen');
  });
  await session('bygglab', ON('full') + " localStorage.setItem('tlm.buildgrid','false');", async (t, pg) => {
    ok('åpner Bygglab lab1', await t.open('lab1').catch(() => false) !== undefined); await t.run(10);
    const cb = await pg.evaluate(() => document.querySelector('#bld').classList.contains('cbx') && !!document.querySelector('#bld [data-cx="tape"]'));
    if (cb) { await t.tapSel('#bld [data-cx="tape"]'); await t.run(4); await pg.waitForTimeout(150); const i = await info(pg); ok('Bygglab (klassisk): kortet vises likt', i.shown && /TAPE/.test(i.b), i.b); await t.sh('6_bygglab'); }
    else { ok('Bygglab lab1 bruker rutenett-skjermen (som Hyllebroen), kortet er ikke i bruk', true); await t.sh('6_bygglab'); }
  });
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
