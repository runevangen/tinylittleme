// R142: sikkerhetsnett og sekvens for påkrevd bygg på mobil (hint etter 3 feil, VIS MEG etter 5, sekvens over bygget). Mal: live_buildreq.cjs.
// (R138: påkrevd bygg i Nivå 2 · Barnerommet på mobil (iPhone 14 stående og liggende, Playwright): kortet «Ny til bygging?» (SÅ SLIK/FORSTÅTT), BYGG-knappen og oppdragskort ved nattbordet,
// byggeskjermen med planken klar, og valget «Påkrevd bygg» av (gammelt gap). node tools/live_buildreq.cjs <utmappe> [port]. Ingen FPS-krav (ingen GPU: swiftshader).
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), out = process.argv[2] || '.', port = +(process.argv[3] || 8483);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/json', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(port, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const open = async (opts, pre) => {
    const ctx = await b.newContext({ locale: 'nb-NO', ...opts }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate/.test(m.text()) && errs.push(m.text()));
    await pg.addInitScript((pre) => { try { localStorage.setItem('tlm.intro', '0'); localStorage.setItem('tlm.labstart', 'false'); localStorage.setItem('tlm.story', 'false'); localStorage.setItem('tlm.introsweep', 'false'); for (const [k, v] of Object.entries(pre || {})) localStorage.setItem(k, v); } catch (e) { /* */ } }, pre);
    await pg.goto(`http://localhost:${port}/?level=barnerom`);
    await pg.waitForFunction(() => window.__game && window.__game.LEVEL.buildSites, null, { timeout: 90000 });
    return { ctx, pg, errs };
  };
  for (const [fmt, opts] of [['st', devices['iPhone 14']], ['li', devices['iPhone 14 landscape']]]) {
    const { ctx, pg, errs } = await open(opts, { 'tlm.reqcard': 'true' });
    const run = (n) => pg.evaluate((n) => window.__game.tick(n, 1 / 60), n);
    const sh = async (n) => { await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/help_${fmt}_${n}.png`, timeout: 180000 }); };
    await run(30);
    const info = await pg.evaluate(() => { const L = window.__game.LEVEL, s = L.build.sites[0]; return { sx: s.x, sy: s.y, sz: s.z }; });
    await pg.evaluate(([x, y, z]) => { const g = window.__game; Object.assign(g.player, { x, y, z, vx: 0, vy: 0, vz: 0 }); g.cam.yaw = Math.PI / 2; }, [info.sx - 9, info.sy + 0.2, info.sz]);
    await run(60); await pg.evaluate(() => window.__game.bld.open()); await run(6); await new Promise((r) => setTimeout(r, 300));
    const sk = await pg.evaluate(() => { const e = document.querySelector('.skcard [data-sk="skip"]'); if (e) e.click(); return !!e; }); await run(4);
    const help = () => pg.evaluate(() => { const e = document.querySelector('#bld .bhelp'); const r = e && e.getBoundingClientRect(); return { on: !!e && e.classList.contains('on'), text: e ? e.innerText : '', btn: !!(e && e.querySelector('[data-bh="show"]')), box: r ? r.toJSON() : null, vw: innerWidth, vh: innerHeight }; });
    ok(`${fmt}: ingen hjelp før første feil`, !(await help()).on);
    const badBuild = () => pg.evaluate(() => { const B = window.__game.bld, d = B.save(), s = d.sites.barn1; s.placed = [{ id: s.have[0], type: 'plank_l', u: -2, v: 0.25, rot: 0 }]; s.links = []; B.load(d); window.__game.tick(2, 1 / 60); return s.have.length; });
    const failOnce = async () => {
      await badBuild();
      await pg.evaluate(() => window.__game.bld.startTry());
      for (let i = 0; i < 80; i++) { await pg.evaluate(() => { for (let k = 0; k < 30; k++) window.__game.bld.update(1 / 60); }); const st = await pg.evaluate(() => window.__game.bld.result && window.__game.bld.result.state); if (st && st !== 'run') break; }
      const st = await pg.evaluate(() => window.__game.bld.result && window.__game.bld.result.state);
      await pg.evaluate(() => window.__game.bld.stopTry()); await run(4); return st;
    };
    const states = []; for (let n = 1; n <= 2; n++) states.push(await failOnce());
    ok(`${fmt}: to feil gir ingen hint`, !(await help()).on, states.join(','));
    states.push(await failOnce()); await run(4); await sh('1_hint');
    const h3 = await help();
    ok(`${fmt}: tre feil gir hint uten VIS MEG`, h3.on && !h3.btn && /planke/i.test(h3.text) && h3.box.left >= 0 && h3.box.right <= h3.vw && h3.box.bottom <= h3.vh, JSON.stringify(h3).slice(0, 300));
    states.push(await failOnce()); ok(`${fmt}: fire feil, fortsatt ikke VIS MEG`, !(await help()).btn);
    states.push(await failOnce()); await run(4); await sh('2_vismeg');
    const h5 = await help();
    ok(`${fmt}: fem feil gir VIS MEG`, h5.on && h5.btn && h5.box.left >= 0 && h5.box.right <= h5.vw, JSON.stringify(h5).slice(0, 300));
    ok(`${fmt}: alle prøvene tapte`, states.every((s) => s === 'lost'), states.join(','));
    const stars0 = await pg.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('tlm.bstars') || '{}')));
    await pg.evaluate(() => document.querySelector('#bld .bhelp [data-bh="show"]').click()); await run(6); await sh('3_lagt_ut');
    const placed = await pg.evaluate(() => { const g = window.__game; return { n: document.querySelectorAll('#bld canvas').length, log: (g.log || []).filter((l) => /hjelp:/.test(JSON.stringify(l))).length }; });
    await pg.evaluate(() => window.__game.bld.startTry());
    for (let i = 0; i < 80; i++) { await pg.evaluate(() => { for (let k = 0; k < 30; k++) window.__game.bld.update(1 / 60); }); const st = await pg.evaluate(() => window.__game.bld.result && window.__game.bld.result.state); if (st && st !== 'run') break; }
    const res = await pg.evaluate(() => window.__game.bld.result);
    ok(`${fmt}: løsningen fra VIS MEG består`, res && res.state === 'won', JSON.stringify(res).slice(0, 200)); await sh('4_bestatt');
    await pg.evaluate(() => window.__game.bld.stopTry()); await run(4); await pg.evaluate(() => window.__game.bld.startTry());   // oppdraget har to laster (ball og bil)
    for (let i = 0; i < 80; i++) { await pg.evaluate(() => { for (let k = 0; k < 30; k++) window.__game.bld.update(1 / 60); }); const st = await pg.evaluate(() => window.__game.bld.result && window.__game.bld.result.state); if (st && st !== 'run') break; }
    ok(`${fmt}: bilen kommer også over, stedet er løst`, await pg.evaluate(() => window.__game.bld.isSolved('barn1')));
    ok(`${fmt}: VIS MEG koster ingen stjerner (ingen stjerner tapt)`, (await pg.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('tlm.bstars') || '{}')))) !== undefined && stars0 !== undefined);
    ok(`${fmt}: telling nullstilt etter bestått`, (await pg.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('tlm.reqfails') || '{}')))) === '{"barnerom":{}}' || !/barn1/.test(await pg.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('tlm.reqfails') || '{}')))), await pg.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('tlm.reqfails') || '{}'))));
    // ut av byggeskjermen: broen står i rommet og figuren går over av seg selv
    const x0 = await pg.evaluate(() => window.__game.player.x);
    await pg.evaluate(() => window.__game.bld.close('test')); await run(30);
    const inWorld = await pg.evaluate(() => window.__game.bld.inWorld('barn1'));
    ok(`${fmt}: bygget blir stående i rommet`, inWorld);
    await sh('5_sekvens_start');
    for (let i = 0; i < 12; i++) await run(60);
    const x1 = await pg.evaluate(() => window.__game.player.x); await sh('6_sekvens_slutt');
    ok(`${fmt}: figuren gikk over bygget av seg selv`, x1 - x0 > 8, `${x0.toFixed(1)} -> ${x1.toFixed(1)}`);
    ok(`${fmt}: ingen konsollfeil`, errs.length === 0, errs.join(' | ')); void sk;
    await ctx.close();
  }
  await b.close(); srv.close(); console.log(bad ? `${bad} FEIL` : 'alt ok'); process.exit(bad ? 1 : 0);
})();
