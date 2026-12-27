// R326: figuren går ikke gjennom støtteplankene på en bygd bro i 3D-verdenen (iPhone 14, Byggeskolen sted 16, fasiten, live-vekt på, Bygg i verden på).
// node tools/live_beamsolid.cjs <utmappe> [på|av]   (NODE_PATH=$(npm root -g)). Legger fasiten med delekode, trykker PRØV, setter bygget i verdenen,
// stiller tiny på veibanen foran en støtteplanke og styrer inn mot den med stikken (touch) i 3 s. Krever (på): stopper foran stripa der bjelkene tegnes,
// ingen «R326 figuren inne» i loggen, ingen konsollfeil. «av» viser feilen slik den var (går gjennom). Ingen FPS-krav (swiftshader).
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

// fasiten på sted 16 (samme som tools/live_buildstep3d.cjs)
const CODES = {
  lab16: 'TLM1.WzIsImxhYjE2IixbWy01MjUwLDBdLFstMzUwMCwwXSxbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzM1MDAsMF0sWzUyNTAsMF0sWy01MjUwLDM1MDBdLFstMTc1MCwzNTAwXSxbMTc1MCwzNTAwXSxbNTI1MCwzNTAwXV0sW1swLDIsMF0sWzIsMywwXSxbMyw0LDBdLFs0LDUsMF0sWzUsNiwwXSxbNiw3LDBdLFs3LDgsMF0sWzgsMSwwXSxbOSwxMCwwXSxbMTAsMTEsMF0sWzExLDEyLDBdLFswLDksMF0sWzMsOSwwXSxbMywxMCwwXSxbNSwxMCwwXSxbNSwxMSwwXSxbNywxMSwwXSxbNywxMiwwXSxbMSwxMiwwXV1d.213qy8',
};
(async () => {
  const out = process.argv[2] || '.', fix = (process.argv[3] || 'på') !== 'av'; fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const sid = 'lab16', ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await pg.addInitScript((fx) => { try { localStorage.setItem('tlm.buildinworld', 'true'); localStorage.setItem('tlm.buildcine', 'false'); localStorage.setItem('tlm.buildlive', 'true'); localStorage.setItem('tlm.buildbeamsolid', JSON.stringify(fx)); } catch (e) { /* ok */ } }, fix);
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
  // finn en støtteplanke høyt over veibanen, still tiny på veibanen foran den og styr inn mot den med stikken (touch, regnet om fra kameraet)
  const setup = await pg.evaluate((s) => {
    const G = window.__game, L = G.LEVEL, all = L.boxes.filter((q) => q.built === s), beams = all.filter((q) => q.beam), floor = all.filter((q) => !q.beam);
    const top = (x) => Math.max(...floor.filter((q) => q.min[0] <= x && q.max[0] >= x).map((q) => q.max[1]));
    let t = null; for (const q of beams) { const x = (q.min[0] + q.max[0]) / 2, tp = top(x); if (Number.isFinite(tp) && q.max[1] - tp > 1 && q.min[1] <= tp + 0.1) { t = { x, top: tp, z0: q.min[2], z1: q.max[2] }; break; } }
    const fz = floor.length ? (floor[0].min[2] + floor[0].max[2]) / 2 : 0;
    return { beams: beams.length, floor: floor.length, t, fz, inside: G.evLog.filter((l) => /R326 bjelker faste/.test(l.detail)).length };
  }, sid);
  console.log(JSON.stringify(setup));
  if (fix) { ok(`${sid}: bjelkene er faste flater`, setup.beams > 0, `${setup.beams} bjelkeflater, ${setup.floor} gulvflater`); ok(`${sid}: logget at bjelkene er faste`, setup.inside >= 1); }
  ok(`${sid}: fant en støtteplanke over veibanen`, !!setup.t || !fix);
  const t = setup.t || { x: 236.7, top: 3, z0: 0.51, z1: 1.94 };
  const w = await pg.evaluate(({ t, fz }) => {
    const G = window.__game, P = G.player, steer = (G) => { const y = G.cam.yaw, wx = 0, wz = 1; G.touch.x = Math.cos(y) * wx - Math.sin(y) * wz; G.touch.y = -Math.sin(y) * wx - Math.cos(y) * wz; };
    const seen = []; G.evLog.push = function (e) { seen.push(e); return Array.prototype.push.call(this, e); };
    P.x = t.x; P.z = fz - 0.8; P.y = t.top + 0.05; P.vx = P.vy = P.vz = 0; G.touch.x = G.touch.y = 0;
    for (let i = 0; i < 60; i++) { G.tick(1, 1 / 60); G.bld.update(1 / 60, true); }
    let maxZ = -Infinity; for (let i = 0; i < 180; i++) { steer(G); G.tick(1, 1 / 60); G.bld.update(1 / 60, true); maxZ = Math.max(maxZ, P.z); }
    G.touch.x = G.touch.y = 0;
    return { maxZ: +maxZ.toFixed(2), x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), hw: G.P ? G.P.w / 2 : 0.3, r326: seen.filter((l) => /R326 figuren inne/.test(l.detail)).length };
  }, { t, fz: setup.fz });
  console.log(sid, fix ? 'på' : 'av', JSON.stringify(w));
  await pg.evaluate(() => new Promise((ok) => { let n = 0; const f = () => (++n >= 8 ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }));
  await pg.screenshot({ path: path.join(out, `r326_${sid}_${fix ? 'pa' : 'av'}_mot_stag.png`) });
  if (fix) {
    ok(`${sid}: stopper mot støtteplanken (kommer ikke gjennom)`, w.maxZ + 0.3 <= t.z0 + 0.03, `z ${w.maxZ}, stripa fra ${t.z0.toFixed(2)}`);
    ok(`${sid}: ingen R326-linje om at han havnet inne`, w.r326 === 0);
  } else console.log(`   (av: kom til z ${w.maxZ}, stripa ${t.z0.toFixed(2)}–${t.z1.toFixed(2)}: ${w.maxZ - 0.3 > t.z1 ? 'gjennom' : 'stoppet'})`);
  ok(`${sid}: ingen konsollfeil`, errs.length === 0, errs.join(' | ').slice(0, 300));
  await ctx.close(); await b.close(); srv.close(); process.exitCode = bad ? 1 : 0;
})();
