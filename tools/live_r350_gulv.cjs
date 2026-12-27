// R350: tiny og plankene faller gjennom gulvet når broen ryker (Fra tester: Rune, v2.433). Playwright iPhone 14, Byggeskolen sted 16 (BETA 2),
// Bygg i verden med 3D-filmen, et bygg som ryker (samme som R337). PRØV bilde for bilde (dt = 1/60) gjennom spillets egen render; per bilde måles
// føttene til 3D-tiny (det som vises) og bunnen av hver bit i 3D-broen (r327-bro) mot gulvet i rommet (floorY = toppen av gulvboksen).
// node tools/live_r350_gulv.cjs [bildemappe]   (NODE_PATH=$(npm root -g)). Exit 1 ved konsollfeil, ingen brudd, eller et bilde der tiny eller en del er under gulvet.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.ROOT || path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const CODE = 'TLM1.WzMsImxhYjE2IixbWy01MjUwLDE3NTBdLFstMzUwMCwxNzUwXSxbLTE3NTAsMTc1MF0sWzAsMTc1MF0sWzE3NTAsMTc1MF0sWzM1MDAsMTc1MF0sWzUyNTAsMTc1MF1dLFtbMiw5LDBdLFszLDEwLDBdLFs0LDExLDBdLFs1LDEyLDBdLFs2LDEzLDBdLFs3LDE0LDBdLFs4LDE1LDBdLFs5LDEwLDBdLFsxMCwxMSwwXSxbMTEsMTIsMF0sWzEyLDEzLDBdLFsxMywxNCwwXSxbMTQsMTUsMF0sWzAsOSwwXSxbMTUsMSwwXSxbOSwzLDBdLFsxMCw0LDBdLFsxMSw1LDBdLFsxMyw1LDBdLFsxNCw2LDBdLFsxNSw3LDBdXV0.557kcu';
const TOL = 0.02;
(async () => {
  const shotDir = process.argv[2] || '';
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
  await pg.addInitScript(() => {
    try {
      const fails = {}; for (let i = 1; i <= 16; i++) fails['lab' + i] = 3;
      for (const [k, v] of [['tlm.buildux', true], ['tlm.buildall', true], ['tlm.gridlock', false], ['tlm.labfails', fails], ['tlm.intro', 0], ['tlm.introsweep', false], ['tlm.story', false],
        ['tlm.buildinworld', true], ['tlm.buildtilt', 'kraftig'], ['tlm.fov', 70], ['tlm.fovauto', false], ['tlm.buildliveants', true], ['tlm.lowprofile', 'off'],
        ['tlm.trh.off', 1], ['tlm.buildloupezoom', 1.5], ['tlm.muted', true], ['tlm.skole', { opened: true, card: 'skipped', done: false }]]) localStorage.setItem(k, JSON.stringify(v));
    } catch (e) { /* ok */ }
  });
  await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab16`);
  await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
  await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
  await pg.evaluate(() => { const g = window.__game; if (!g.bld.active || g.bld.siteId !== 'lab16') { for (let i = 0; i < 15 && g.bld.siteId !== 'lab16'; i++) g.bld.lab.go(1); } g.tick(6, 1 / 60); });
  console.log('sted:', await pg.evaluate(() => window.__game.bld.siteId));
  console.log('LIM INN:', await pg.evaluate((c) => window.__game.bld.importText(c), CODE) !== false);
  await pg.evaluate(() => window.__game.tick(1, 1 / 60));
  const fr = await pg.evaluate(async (TOL) => {
    const g = window.__game, B = g.bld, R = g.renderer, real = R.render, out = []; let ev0 = g.evLog.length;
    const floorY = Math.max(0, ...(g.LEVEL?.boxes || []).filter((q) => q.type === 'floor').map((q) => q.max[1]));
    window.__r350 = { shots: [], floorY }; let t = performance.now(), brkI = -1, idle = 0;
    B.startTry();
    for (let i = 0; i < 60 * 90 && idle < 90; i++) {
      t += 1000 / 60; R.render = () => {}; try { g.render(t, 1 / 60); } finally { R.render = real; }
      const ev = g.evLog.slice(ev0).map((e) => e.type + ': ' + String(e.detail || '').slice(0, 90)); ev0 = g.evLog.length;
      const brk = ev.some((e) => /^bygg: (knakk|revnet|knust|brakk)|^bro_brudd/.test(e)); if (brk && brkI < 0) brkI = i;
      const c3 = !!B.cine3d?.().on; let fy = null, partLow = null, under = 0;
      if (g.hero.root.visible && B.world?.fig?.()) fy = +g.hero.root.position.y.toFixed(3);
      const m = g.scene.getObjectByName('r327-bro');
      if (m && m.visible && m.count > 1) { const a = m.instanceMatrix.array; for (let k = 0; k < m.count; k++) { const j = k * 16, hy = 0.5 * (Math.abs(a[j + 1]) + Math.abs(a[j + 5]) + Math.abs(a[j + 9])), lo = a[j + 13] - hy; if (lo < -1000) continue; if (partLow === null || lo < partLow) partLow = lo; if (lo < floorY - TOL) under++; } partLow = partLow === null ? null : +partLow.toFixed(3); }
      if (brkI >= 0 && (i === brkI + 120 || i === brkI + 200) && c3) { real.call(R, g.scene, g.camera); window.__r350.shots.push(R.domElement.toDataURL('image/png')); }
      out.push({ i, c3, run: !!B.running, fy, partLow, under, ev: ev.filter((e) => /R350|brudd|brakk|knakk|prøve|sekk/.test(e)) });
      idle = B.running || c3 ? 0 : idle + 1;
    }
    return out;
  }, TOL);
  const floorY = await pg.evaluate(() => window.__r350.floorY);
  if (shotDir) { fs.mkdirSync(shotDir, { recursive: true }); const sh = await pg.evaluate(() => window.__r350.shots); sh.forEach((u, k) => fs.writeFileSync(path.join(shotDir, `r350_gulv${k + 1}.png`), Buffer.from(u.split(',')[1], 'base64'))); }
  const brk = fr.filter((f) => f.ev.some((e) => /brakk|knakk|bro_brudd|revnet|knust/.test(e))).length;
  const figUnder = fr.filter((f) => f.fy !== null && f.fy < floorY - TOL), partUnder = fr.filter((f) => f.under > 0);
  const res = { frames: fr.length, c3Frames: fr.filter((f) => f.c3).length, breaks: brk, floorY, figMin: Math.min(...fr.filter((f) => f.fy !== null).map((f) => f.fy)), partMin: Math.min(...fr.filter((f) => f.partLow !== null).map((f) => f.partLow)),
    figUnderFrames: figUnder.length, partUnderFrames: partUnder.length, events: fr.flatMap((f) => f.ev).filter((e) => /R350|prøve/.test(e)).slice(0, 20) };
  console.log(JSON.stringify(res, null, 1));
  await ctx.close(); await b.close(); srv.close();
  const bad = [];
  if (!brk) bad.push('ingen brudd i målingen (bygget skulle ryke)');
  if (figUnder.length) bad.push(`${figUnder.length} bilder med tiny under gulvet (laveste ${res.figMin})`);
  if (partUnder.length) bad.push(`${partUnder.length} bilder med en del under gulvet (laveste ${res.partMin})`);
  if (errs.length) bad.push('konsoll: ' + errs.slice(0, 3).join(' | '));
  for (const x of bad) console.log('FEIL', x);
  console.log(bad.length ? 'r350: FEILET' : 'r350: ok');
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('r350: FEILET', e.message); process.exit(1); });
