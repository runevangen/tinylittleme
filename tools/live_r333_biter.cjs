// R333: LEGG TIL NESTE BIT med veibanen på (Playwright, iPhone 14). Runes innstillinger fra rapporten (v2.414): Bygg i verden på, kraftig vinkel, maur som last, trekanthjelp av,
// og oppdrag av (da får bygget veibane, som i koden TLM1.WzMsImxhYjE2IixbXSxbXV0 = [3, "lab16", [], []]). Før R333 sto knappen fast på bit 1 med «dup» i BETA 2.
// Krever: alle bitene legges i BETA 2 (sted 16) og sted 5, 8 og 10, ingen «feilet» i loggen, knappen forsvinner når alt er lagt; så PRØV, NULLSTILL og alle bitene igjen. Ingen konsollfeil.
// node tools/live_r333_biter.cjs <utmappe>
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.ROOT || path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.wav': 'audio/wav', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MIME[path.extname(p)] || 'application/octet-stream'); r.end(fs.readFileSync(p)); });
const LABS = (process.env.LABS || '16,5,8,10').split(',').map(Number);
(async () => {
  const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true }); await new Promise((o) => srv.listen(0, o)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  for (const lab of LABS) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [], tag = `sted ${lab}`;
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.addInitScript((lab) => { try {
      const fails = {}; for (let i = 1; i <= 16; i++) fails['lab' + i] = 3;
      for (const [k, v] of [['tlm.buildux', true], ['tlm.buildall', true], ['tlm.gridlock', false], ['tlm.buildlite', false], ['tlm.labfails', fails],
        ['tlm.buildinworld', true], ['tlm.buildtilt', 'kraftig'], ['tlm.buildliveants', true], ['tlm.trh.off', 1], ['tlm.gridstage', false], ['tlm.buildgriddeck', true]]) localStorage.setItem(k, JSON.stringify(v));
    } catch {} }, lab);
    await pg.goto(`http://localhost:${port}/?level=bygglab`); await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 180000 });
    const run = (k) => pg.evaluate((k) => window.__game.tick(k, 1 / 60), k); await run(30);
    await pg.evaluate((k) => { for (let i = 0; i < k; i++) window.__game.bld.lab.go(1); window.__game.tick(6, 1 / 60); }, lab - 1); await run(8);
    const click = (sel) => pg.locator(sel).first().evaluate((e) => e.click());
    const logs = () => pg.evaluate(() => (window.__game.evLog || []).map((e) => (typeof e === 'string' ? e : JSON.stringify(e))));
    await click('#bld .lhint.on'); await run(6);
    ok(`${tag}: LEGG TIL NESTE BIT vises`, await pg.locator('#bld .lhpc.on').count() === 1);
    const info0 = await pg.evaluate(() => window.__game.bld.grid.info()); ok(`${tag}: veibanen er på (som i Runes rapport)`, (info0.rods || []).some((r) => r.deck));
    const addAll = async (pass, stopAt = 99) => {
      let presses = 0; const sh = [];
      const sig = () => pg.evaluate(() => JSON.stringify(window.__game.bld.grid.info().rods || []));
      while ((await pg.locator('#bld .lhpc.on').count()) && presses < Math.min(30, stopAt)) { const s0 = await sig(); await click('#bld .lhpc.on'); await run(4); presses++; const s1 = await sig(); if (s0 === s1) { ok(`${tag} ${pass}: trykk ${presses} legger noe på brettet`, false, 'brettet er likt før og etter'); break; } if (presses === 2) await pg.screenshot({ path: `${out}/r333_sted${lab}_${pass.replace(/ /g, '_')}_2.png`, timeout: 90000 }); }
      const left = await pg.locator('#bld .lhpc.on').count(), rods = await pg.evaluate(() => (window.__game.bld.grid.info().rods || []).filter((r) => !r.deck).length);
      if (stopAt >= 99) ok(`${tag} ${pass}: alle bitene lagt (${presses} trykk, ${rods} egne staver), knappen borte`, left === 0 && presses > 0, '');
      return presses;
    };
    const tryRun = async (name) => {
      await pg.evaluate(() => window.__game.bld.startTry()); await run(2);
      for (let i = 0; i < 400 && (await pg.evaluate(() => window.__game.bld.running)); i++) await pg.evaluate(() => window.__game.bld.update(1 / 20, true));
      const res = await pg.evaluate(() => window.__game.bld.result); console.log(`     ${tag}: PRØV (${name}) ${JSON.stringify(res && res.state)}`); return res && res.state;
    };
    const reopen = async () => { await pg.evaluate(() => { const f = {}; for (let i = 1; i <= 16; i++) f['lab' + i] = 3; localStorage.setItem('tlm.labfails', JSON.stringify(f)); }); await run(2); /* en vunnet PRØV nullstiller tapstellingen (VIS LØSNING forsvinner); testen setter den tilbake */ if (!(await pg.locator('#bld .lhpc.on').count()) && (await pg.locator('#bld .lhint.on').count())) { await click('#bld .lhint.on'); await run(4); } };
    // 1) to biter, PRØV midt i (et halvt bygg), tilbake, og resten av bitene
    const n0 = await addAll('tomt', 2); await tryRun('halvt bygg'); await pg.evaluate(() => window.__game.bld.stopTry()); await run(4); await reopen();
    ok(`${tag}: LEGG TIL NESTE BIT vises etter PRØV`, (await pg.locator('#bld .lhpc.on').count()) === 1);
    const n1 = n0 + await addAll('etter PRØV');
    await pg.screenshot({ path: `${out}/r333_sted${lab}_ferdig.png`, timeout: 90000 });
    // 2) NULLSTILL (samme vei som knappen): veibanen står, og alle bitene legges igjen med like mange trykk
    await pg.evaluate(() => window.__game.bld.resetBuild()); await run(6);
    ok(`${tag}: NULLSTILL tok bort egne staver`, (await pg.evaluate(() => (window.__game.bld.grid.info().rods || []).filter((r) => !r.deck).length)) === 0);
    await reopen(); const visible = await pg.locator('#bld .lhpc.on').count();
    ok(`${tag}: LEGG TIL NESTE BIT vises etter NULLSTILL`, visible === 1);
    if (visible) { const n2 = await addAll('etter NULLSTILL'); ok(`${tag}: like mange trykk etter NULLSTILL`, n2 === n1, `${n1}/${n2}`); }
    const fin = await tryRun('ferdig'); if (lab === 16) ok(`${tag}: PRØV med hele løsningen: broen holder`, fin === 'won', fin);
    await pg.screenshot({ path: `${out}/r333_sted${lab}_prov.png`, timeout: 90000 });
    const L = (await logs()).filter((l) => /vis løsning bit/.test(l)); ok(`${tag}: ingen «feilet» i loggen`, !L.some((l) => /feilet/.test(l)), L.filter((l) => /feilet/.test(l)).slice(0, 3).join(' | '));
    console.log(`     ${tag}: logg: ${L.slice(0, 3).join(' | ')}`);
    ok(`${tag}: ingen konsollfeil`, errs.length === 0, errs.slice(0, 3).join(' | ')); await ctx.close();
  }
  await b.close(); srv.close(); console.log(bad ? `${bad} FEIL` : 'live_r333_biter ok'); process.exit(bad ? 1 : 0);
})();
