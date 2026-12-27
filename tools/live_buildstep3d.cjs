// R321: figuren går over en bygd bro i 3D-verdenen uten å hoppe bakover (iPhone 14, Byggeskolen sted 16 og sted 11, live-vekt på, Bygg i verden på).
// node tools/live_buildstep3d.cjs <utmappe> [på|av]   (NODE_PATH=$(npm root -g)). Legger fasiten med delekode, trykker PRØV, setter bygget i verdenen,
// går over broen med stikken (touch) og logger posisjonen hver ramme; stopper ett sekund midt på broen. Krever (på): ingen rykk bakover over 0,02,
// kommer over, ingen «R321 skjøvet bakover» i loggen, ingen konsollfeil. «av» viser feilen slik den var (forventer rykk). Ingen FPS-krav (swiftshader).
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f;
  if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end('mangler'); return; }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(r);
});
// fasitene (grid_play.applySpec + exportAny i node)
const CODES = {
  lab16: 'TLM1.WzIsImxhYjE2IixbWy01MjUwLDBdLFstMzUwMCwwXSxbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzM1MDAsMF0sWzUyNTAsMF0sWy01MjUwLDM1MDBdLFstMTc1MCwzNTAwXSxbMTc1MCwzNTAwXSxbNTI1MCwzNTAwXV0sW1swLDIsMF0sWzIsMywwXSxbMyw0LDBdLFs0LDUsMF0sWzUsNiwwXSxbNiw3LDBdLFs3LDgsMF0sWzgsMSwwXSxbOSwxMCwwXSxbMTAsMTEsMF0sWzExLDEyLDBdLFswLDksMF0sWzMsOSwwXSxbMywxMCwwXSxbNSwxMCwwXSxbNSwxMSwwXSxbNywxMSwwXSxbNywxMiwwXSxbMSwxMiwwXV1d.213qy8',
  lab11: 'TLM1.WzIsImxhYjExIixbWy0xNzUwLDBdXSxbWzAsMiwxXSxbMiwxLDFdXV0.19555tl',
};
(async () => {
  const out = process.argv[2] || '.', fix = (process.argv[3] || 'på') !== 'av'; fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  for (const sid of Object.keys(CODES)) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.addInitScript((fx) => { try { localStorage.setItem('tlm.buildinworld', 'true'); localStorage.setItem('tlm.buildcine', 'false'); localStorage.setItem('tlm.buildlive', 'true'); localStorage.setItem('tlm.buildstep3d', JSON.stringify(fx)); } catch (e) { /* ok */ } }, fix);
    await pg.goto(`http://localhost:${port}/?level=bygglab`);
    await pg.waitForFunction(() => window.__game && window.__game.bld, null, { timeout: 120000 });
    await pg.evaluate(() => window.__game.tick(30, 1 / 60));
    await pg.evaluate((s) => { const g = window.__game; if (g.bld.active) g.bld.close(); g.bld.open(s, { force: true }); g.tick(4, 1 / 60); }, sid);
    ok(`${sid}: stedet åpnet`, await pg.evaluate((s) => window.__game.bld.siteId === s, sid));
    await pg.evaluate(() => { const m = document.querySelector('#bld button[data-a="mode"]'); if (m && m.offsetParent && !window.__game.bld.grid.on) m.click(); });
    ok(`${sid}: fasiten lagt ut`, await pg.evaluate((c) => window.__game.bld.importText(c), CODES[sid]) !== false);
    ok(`${sid}: PRØV`, await pg.evaluate(() => window.__game.bld.startTry()));
    for (let i = 0; i < 40; i++) await pg.evaluate(() => { for (let k = 0; k < 30; k++) window.__game.bld.update(1 / 60); });
    const n = await pg.evaluate((s) => { const B = window.__game.bld; const n = B.world.commit(s); if (B.active) B.close(); window.__game.tick(5, 1 / 60); return n; }, sid);
    ok(`${sid}: bygget står i verdenen`, n > 0, `${n} flater`);
    // skjermbilde: tiny på broen (ca. 1,5 s inn i gangen), styrt med stikken mot +x (stikken regnes om fra kameraets retning hver ramme)
    await pg.evaluate((s) => {
      const G = window.__game, P = G.player, steer = (G, z) => { const y = G.cam.yaw, dz = Math.max(-0.5, Math.min(0.5, -(G.player.z - z))), l = Math.hypot(1, dz), wx = 1 / l, wz = dz / l; G.touch.x = Math.cos(y) * wx - Math.sin(y) * wz; G.touch.y = -Math.sin(y) * wx - Math.cos(y) * wz; }, bx = G.bld.world.info(s).boxes, x0 = Math.min(...bx.map((q) => q.min[0])), z = (bx[0].min[2] + bx[0].max[2]) / 2;
      P.x = x0 - 1.2; P.z = z; P.y = Math.max(...bx.map((q) => q.max[1])) + 0.5; P.vx = P.vy = P.vz = 0; G.touch.x = G.touch.y = 0; G.tick(60, 1 / 60);
      for (let i = 0; i < 90; i++) { steer(G, z); G.tick(1, 1 / 60); G.bld.update(1 / 60, true); }
    }, sid);
    await pg.evaluate(() => new Promise((ok) => { let n = 0; const f = () => (++n >= 8 ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }));   // kameraet følger etter (noen tegnede rammer)
    await pg.screenshot({ path: path.join(out, `r321_${sid}_${fix ? 'pa' : 'av'}_gar.png`) });
    const w = await pg.evaluate(async (s) => {
      const G = window.__game, P = G.player, steer = (G, z) => { const y = G.cam.yaw, dz = Math.max(-0.5, Math.min(0.5, -(G.player.z - z))), l = Math.hypot(1, dz), wx = 1 / l, wz = dz / l; G.touch.x = Math.cos(y) * wx - Math.sin(y) * wz; G.touch.y = -Math.sin(y) * wx - Math.cos(y) * wz; }, bx = G.bld.world.info(s).boxes, x0 = Math.min(...bx.map((q) => q.min[0])), x1 = Math.max(...bx.map((q) => q.max[0])), z = (bx[0].min[2] + bx[0].max[2]) / 2;
      P.x = x0 - 1.2; P.z = z; P.y = Math.max(...bx.map((q) => q.max[1])) + 0.5; P.vx = P.vy = P.vz = 0; G.touch.x = G.touch.y = 0; G.tick(60, 1 / 60);
      const seen = []; G.evLog.push = function (e) { seen.push(e); return Array.prototype.push.call(this, e); };   // loggen holder bare 120 linjer: tell alt som logges under gangen
      let back = 0, nBack = 0, prev = P.x, paused = false, i = 0, onBuilt = 0, sag = 0;
      for (; i < 60 * 25 && P.x < x1 + 0.8; i++) {
        if (!paused && P.x > (x0 + x1) / 2) { paused = true; G.touch.x = G.touch.y = 0; for (let k = 0; k < 60; k++) { G.tick(1, 1 / 60); G.bld.update(1 / 60, true); } prev = P.x; }
        steer(G, z); G.tick(1, 1 / 60); G.bld.update(1 / 60, true); if (P.onGround && P.groundBox?.built) { onBuilt++; sag = Math.max(sag, P.groundBox.sag || 0); }
        const d = P.x - prev; if (d < -1e-4) { nBack++; back = Math.max(back, -d); } prev = P.x;
      }
      G.touch.x = G.touch.y = 0;
      const lines = seen, live = seen.filter((l) => /live-vekt/.test(l.detail)).length;
      return { live, sag: +sag.toFixed(3), z: +P.z.toFixed(2), z0: +z.toFixed(2), log: lines.filter((l) => /R321/.test(l.detail)).slice(0, 3).map((l) => `${l.type} ${l.detail} @${l.pos}`), x: +P.x.toFixed(2), y: +P.y.toFixed(2), x1: +x1.toFixed(2), frames: i, onBuilt, back: +back.toFixed(3), nBack, r321: lines.filter((l) => /R321/.test(l.detail)).length, trinn: lines.filter((l) => l.type === 'trinn').length };
    }, sid);
    console.log(sid, fix ? 'på' : 'av', JSON.stringify(w));
    await pg.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
    await pg.screenshot({ path: path.join(out, `r321_${sid}_${fix ? 'pa' : 'av'}_over.png`) });
    if (fix) {
      ok(`${sid}: live-vekt virker (broen gir etter under ham)`, w.sag > 0.02, `største nedbøyning ${w.sag}`);
      ok(`${sid}: går mest på broen`, w.onBuilt > 40, `${w.onBuilt} rammer`);
      ok(`${sid}: kommer over broen`, w.x >= w.x1 + 0.5, `x ${w.x} (mål ${w.x1 + 0.8})`);
      ok(`${sid}: aldri bakover`, w.back <= 0.02, `største ${w.back} i ${w.nBack} rammer`);
      ok(`${sid}: ingen R321-linje i loggen`, w.r321 === 0);
    } else console.log(`   (av: ${w.nBack} rammer bakover, største ${w.back}, kom ${w.x >= w.x1 + 0.5 ? 'over' : 'ikke over'}, R321-linjer ${w.r321}, nedbøyning ${w.sag})`);
    ok(`${sid}: ingen konsollfeil`, errs.length === 0, errs.join(' | ').slice(0, 300));
    await ctx.close();
  }
  await b.close(); srv.close(); process.exitCode = bad ? 1 : 0;
})();
