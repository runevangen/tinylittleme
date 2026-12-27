// R248: LEGG TIL NESTE BIT (Playwright): Byggeskolen sted 5 og 8, stående og liggende, etter et tapt PRØV (tapstellingen settes i localStorage).
// Krever steg-linja i sonen uten overlapp mot andre knapper, merker tegnet, uthevet steg ved trykk. Skjermbilder i utmappa. node tools/live_losning_biter.cjs <utmappe>
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
// R248: materialnavnene kommer fra løsningsdataene (grid.solution), ikke fra en fast tekst: sted 8 har ikke tau lenger
const LAB = JSON.parse(fs.readFileSync(path.join(root, 'levels/bygglab.level.json'), 'utf8')).build.sites.filter((x) => x.lab);
const MATRE = { wood: 'TRE|WOOD', steel: 'STÅL|STEEL', rope: 'TAU|ROPE', cable: 'KABEL|CABLE' };
const matRe = (n) => { const sol = LAB[n - 1] && LAB[n - 1].grid && LAB[n - 1].grid.solution; return new RegExp([...new Set((sol ? sol.rods : []).map((r) => MATRE[r[2]]))].join('|') || 'TRE|WOOD'); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MIME[path.extname(p)] || 'application/octet-stream'); r.end(fs.readFileSync(p)); });
(async () => {
  const out = process.argv[2] || '.'; await new Promise((o) => srv.listen(0, o)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  for (const [vn, dev] of [['stående', 'iPhone 14'], ['liggende', 'iPhone 14 landscape']]) for (const [lab, label] of [[5, 'sted5'], [6, 'sted6'], [8, 'sted8']]) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices[dev] }), pg = await ctx.newPage(), errs = [], n = LAB[lab - 1].grid.solution.rods.length;
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.addInitScript(() => { try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.gridlock', 'false'); localStorage.setItem('tlm.labfails', JSON.stringify({ lab5: 1, lab6: 1, lab8: 1 })); localStorage.setItem('tlm.buildlite', 'false'); } catch {} });
    await pg.goto(`http://localhost:${port}/?level=bygglab`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 120000 });
    const run = (k) => pg.evaluate((k) => window.__game.tick(k, 1 / 60), k); await run(30);
    await pg.evaluate((k) => { for (let i = 0; i < k; i++) window.__game.bld.lab.go(1); window.__game.tick(6, 1 / 60); }, lab - 1); await run(8);
    const tag = `${vn} ${label}`, click = (sel) => pg.locator(sel).first().evaluate((e) => e.click());
    ok(`${tag}: knappen LEGG TIL NESTE BIT skjult før VIS LØSNING`, await pg.locator('#bld .lhpc.on').count() === 0);
    await click('#bld .lhint.on'); await run(6);
    ok(`${tag}: knappen vises i VIS LØSNING`, await pg.locator('#bld .lhpc.on').count() === 1);
    const geo = () => pg.evaluate(() => { const b = document.querySelector('#bld .lhpc'), r = b.getBoundingClientRect(), boxes = [];
      for (const e of document.querySelectorAll('#bld button, #bld .bxplate, #bld .bxname, #qbtn')) { if (e === b) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || e.closest('.bxsheet, .btplcard, .modal, .clrdlg, .res, .bnres, .labcard')) continue; const q = e.getBoundingClientRect(); if (q.width && q.height) boxes.push({ k: e.dataset.bx || e.dataset.lh || e.className.toString().split(' ')[0] || e.id, x: q.x, y: q.y, w: q.width, h: q.height }); }
      const hit = boxes.filter((a) => Math.min(a.x + a.w, r.x + r.width) - Math.max(a.x, r.x) > 2 && Math.min(a.y + a.h, r.y + r.height) - Math.max(a.y, r.y) > 2).map((a) => a.k);
      return { w: r.width, h: r.height, x: r.x, y: r.y, vw: innerWidth, vh: innerHeight, hit }; });
    let g = await geo(); ok(`${tag}: treffflate minst 44 px`, g.w >= 44 && g.h >= 44, `${g.w}x${g.h}`); ok(`${tag}: knappen innenfor skjermen`, g.x >= 0 && g.x + g.w <= g.vw && g.y >= 0 && g.y + g.h <= g.vh, JSON.stringify(g));
    ok(`${tag}: ingen overlapp med andre knapper`, g.hit.length === 0, g.hit.join(','));
    await pg.screenshot({ path: `${out}/biter_${vn}_${label}_0.png`, timeout: 60000 });
    for (let i = 1; i <= n; i++) {
      await click('#bld .lhpc.on'); await run(4);
      if (i === 2 || i === n) {
        const t = await pg.evaluate(() => (document.querySelector('#bld .lhsteps') || {}).textContent || '');
        if (i === 2) { ok(`${tag}: bit ${i} lagt, neste bit står i linja`, /(Bit|Piece) 3 (av|of) /.test(t) && /(Kostnad|Cost) \d+/.test(t), t); await pg.screenshot({ path: `${out}/biter_${vn}_${label}_2.png`, timeout: 60000 }); }
        else ok(`${tag}: alle bitene lagt: Ferdig`, /(Ferdig|Done)/.test(t) && /(PRØV|TRY)/.test(t), t);
      }
    }
    ok(`${tag}: knappen borte når alt er lagt`, await pg.locator('#bld .lhpc.on').count() === 0);
    const rods = await pg.evaluate(() => (window.__game.bld.grid.info().rods || []).length); ok(`${tag}: ${n} staver på brettet`, rods === n, String(rods));
    await pg.screenshot({ path: `${out}/biter_${vn}_${label}_ferdig.png`, timeout: 60000 });
    await click('#bld button[data-bx="try"], #bld button[data-a="try"]'); await run(2);
    for (let i = 0; i < 90 && (await pg.evaluate(() => window.__game.bld.running)); i++) await pg.evaluate(() => window.__game.bld.update(1 / 20, true));
    const res = await pg.evaluate(() => window.__game.bld.result); ok(`${tag}: PRØV: broen vinner`, res && res.state === 'won', JSON.stringify(res));
    ok(`${tag}: ingen konsollfeil`, errs.length === 0, errs.slice(0, 3).join(' | ')); await ctx.close();
  }
  await b.close(); srv.close(); console.log(bad ? `${bad} FEIL` : 'live_losning_biter ok'); process.exit(bad ? 1 : 0);
})();
