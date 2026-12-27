// R243: VIS LØSNING steg for steg (Playwright): Byggeskolen sted 5 og 8, stående og liggende, etter et tapt PRØV (tapstellingen settes i localStorage).
// Krever steg-linja i sonen uten overlapp mot andre knapper, merker tegnet, uthevet steg ved trykk. Skjermbilder i utmappa. node tools/live_losning_steg.cjs <utmappe>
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
  for (const [vn, dev] of [['stående', 'iPhone 14'], ['liggende', 'iPhone 14 landscape']]) for (const [lab, label] of [[5, 'sted5'], [8, 'sted8']]) for (const lite of [false, true]) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices[dev] }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.addInitScript((lite) => { try { localStorage.setItem('tlm.buildux', 'true'); localStorage.setItem('tlm.buildall', 'true'); localStorage.setItem('tlm.gridlock', 'false'); localStorage.setItem('tlm.labfails', JSON.stringify({ lab5: 1, lab8: 1 })); localStorage.setItem('tlm.buildlite', lite ? 'true' : 'false'); } catch {} }, lite);
    await pg.goto(`http://localhost:${port}/?level=bygglab`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 120000 });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n); await run(30);
    await pg.evaluate((n) => { for (let i = 0; i < n; i++) window.__game.bld.lab.go(1); window.__game.tick(6, 1 / 60); }, lab - 1); await run(8);
    const tag = `${vn} ${label}${lite ? ' lite' : ''}`;
    const lh = pg.locator('#bld .lhint.on'); ok(`${tag}: VIS LØSNING-knappen vises`, await lh.count() === 1);
    await lh.first().evaluate((e) => e.click()); await run(6);
    const info = await pg.evaluate(() => { const s = document.querySelector('#bld .lhsteps'), h = document.querySelector('#bld .hint'), q = (e) => { if (!e) return null; const cs = getComputedStyle(e); return { on: cs.display !== 'none' && cs.visibility !== 'hidden', text: e.textContent.trim() }; };
      const boxes = []; for (const e of document.querySelectorAll('#bld button, #bld .bxplate, #bld .bxname, #qbtn')) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || e.closest('.lhsteps, .bxsheet, .btplcard, .modal, .clrdlg, .res, .bnres, .labcard')) continue; const r = e.getBoundingClientRect(); if (r.width && r.height) boxes.push({ k: e.dataset.bx || e.dataset.lh || e.className.toString().split(' ')[0] || e.id, x: r.x, y: r.y, w: r.width, h: r.height }); }
      const rg = s && document.createRange(); let sr = null; if (s && s.textContent.trim()) { rg.selectNodeContents(s); sr = rg.getBoundingClientRect(); }
      const hit = sr ? boxes.filter((a) => { const gx = Math.max(a.x, sr.x) - Math.min(a.x + a.w, sr.x + sr.width), gy = Math.max(a.y, sr.y) - Math.min(a.y + a.h, sr.y + sr.height); return gx < 4 && gy < 4; }).map((a) => a.k) : [];
      return { steps: q(s), hint: q(h), hit, box: sr && { x: sr.x, y: sr.y, w: sr.width, h: sr.height }, vw: innerWidth, vh: innerHeight }; });
    {   // «Lite tekst» viser ordene til første stav er lagt (som hjelpelinja); etterpå ligger de bak (i) og merkene på skissen blir
      ok(`${tag}: steg-linja vises med materialnavn`, info.steps && info.steps.on && matRe(lab).test(info.steps.text) && /(PRØV|TRY)/.test(info.steps.text), info.steps && info.steps.text);
      ok(`${tag}: hjelpelinja skjult mens steg vises`, !info.hint || !info.hint.on);
      ok(`${tag}: steg-linja overlapper ingen knapper`, info.hit.length === 0, info.hit.join(','));
      ok(`${tag}: steg-linja innenfor skjermen`, info.box && info.box.x >= -0.5 && info.box.x + info.box.w <= info.vw + 0.5 && info.box.y + info.box.h <= info.vh, JSON.stringify(info.box));
      await pg.locator('#bld .lhsteps').evaluate((e) => e.click()); await run(4);
      ok(`${tag}: trykk på linja uthever første steg`, await pg.evaluate(() => document.querySelectorAll('#bld .lhsteps [data-st].cur').length === 1));
      await pg.locator('#bld .lhsteps').evaluate((e) => e.click()); await run(4);
    }
    await pg.evaluate(() => new Promise((q) => requestAnimationFrame(() => requestAnimationFrame(q)))); await pg.screenshot({ path: `${out}/steg_${vn}_${label}${lite ? '_lite' : ''}.png`, timeout: 60000 });
    ok(`${tag}: ingen konsollfeil`, errs.length === 0, errs.slice(0, 3).join(' | ')); await ctx.close();
  }
  await b.close(); srv.close(); console.log(bad ? `${bad} FEIL` : 'live_losning_steg ok'); process.exit(bad ? 1 : 0);
})();
