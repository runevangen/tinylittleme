// R331: måling av 3D-filmen i PRØV (BETA 2, Byggeskolen sted 16, Playwright iPhone 14 med fasiten og Bygg i verden).
// node tools/live_c3smooth.cjs [utmappe] [av]   (NODE_PATH=$(npm root -g)). «av» = R331 slått av (tlm.c3smooth=false): tallene før.
// Spiller filmen bilde for bilde (dt = 1/60) gjennom spillets egen render (main.js worldFrame: byggeskjermen, filmkameraet og 3D-tiny), men uten
// selve GPU-tegningen (swiftshader ~1 fps her). Måler per bilde: tiden logikken bruker (ms, «hakk» = over 8 ms), hvor mye kameraet hopper
// (endring i fart, posisjon og retning, utenom bevisste klipp), hvor mye 3D-tiny hopper i høyde og plass, og hvor mange bilder en bygd del
// står inne i kroppen hans (bodyHits). Tar en kort bildeserie (seks bilder) av 3D-filmen med ekte tegning. Ekte fps og følelse testes på iPhone.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const CODE = 'TLM1.WzIsImxhYjE2IixbWy01MjUwLDBdLFstMzUwMCwwXSxbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzM1MDAsMF0sWzUyNTAsMF0sWy01MjUwLDM1MDBdLFstMTc1MCwzNTAwXSxbMTc1MCwzNTAwXSxbNTI1MCwzNTAwXV0sW1swLDIsMF0sWzIsMywwXSxbMyw0LDBdLFs0LDUsMF0sWzUsNiwwXSxbNiw3LDBdLFs3LDgsMF0sWzgsMSwwXSxbOSwxMCwwXSxbMTAsMTEsMF0sWzExLDEyLDBdLFswLDksMF0sWzMsOSwwXSxbMywxMCwwXSxbNSwxMCwwXSxbNSwxMSwwXSxbNywxMSwwXSxbNywxMiwwXSxbMSwxMiwwXV1d.213qy8';
(async () => {
  const out = process.argv[2] || '.', off = process.argv[3] === 'av'; fs.mkdirSync(out, { recursive: true });
  const L = await import(path.join(root, 'build_c3smooth_logic.js'));
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
  await pg.addInitScript((off) => { try { for (const [k, v] of Object.entries({ 'tlm.c3smooth': off ? 'false' : 'true', 'tlm.buildcine3d': '"beta"', 'tlm.buildinworld': 'true', 'tlm.buildhero3d': 'true', 'tlm.buildcine': 'true', 'tlm.buildux': 'true', 'tlm.resq': 'low', 'tlm.gridlock': 'false', 'tlm.gridguide': 'false', 'tlm.intro': '0', 'tlm.introsweep': 'false', 'tlm.story': 'false', 'tlm.skole': JSON.stringify({ opened: true, card: 'skipped', done: false }) })) localStorage.setItem(k, v); } catch (e) { /* ok */ } }, off);
  await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab16`);
  await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
  await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
  await pg.evaluate(() => { const g = window.__game; if (!g.bld.active) g.bld.open('lab16', { force: true }); g.tick(4, 1 / 60); });
  for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
  ok('fasiten lagt ut i BETA 2', await pg.evaluate((c) => window.__game.bld.importText(c), CODE) !== false);
  ok('PRØV', await pg.evaluate(() => window.__game.bld.startTry()));
  // bilde for bilde gjennom spillets egen render, uten GPU-tegningen
  // alt i ett evaluate: spillets egen bildeløkke (requestAnimationFrame) får ikke kjøre mellom bildene (ellers måles hoppene den lager)
  const rows = await pg.evaluate(async () => {
    const L = await import('/build_c3smooth_logic.js?maaling'), g = window.__game, B = g.bld, R = g.renderer, real = R.render; R.render = () => {}; const res = [], dir = new g.camera.position.constructor();
    try {
      for (let i = 0; i < 60 * 30; i++) {
        const t0 = performance.now(); g.render(t0, 1 / 60); const ms = performance.now() - t0, c = B.cine3d();
        if (!c.on) break;
        g.camera.getWorldDirection(dir); const P = g.camera.position, h = g.hero.root.position, f = B.world.fig?.(), s = B.world.site, obs = B.c3obs(), hp = [h.x, h.y, h.z], lst = [];
        const hits = g.hero.root.visible ? L.bodyHits(hp, obs, { list: lst }) : 0, gr = L.groundAt(h.x, h.z, h.y, obs);
        res.push({ ms, phase: c.cam?.phase || c.phase, shot: c.shot, cut: !!c.cam?.cut, why: c.cam?.why || '', vr: c.cam?.vr, sw: !!c.cam?.sw, taken: c.taken, pos: [P.x, P.y, P.z], look: [P.x + dir.x, P.y + dir.y, P.z + dir.z], hero: hp, vis: g.hero.root.visible, raw: f && s ? [s.x + f.u, s.y + f.v - (f.r || 0), s.z || 0] : null, sup: !!f?.supported,
          hits, hitL: lst.map((o) => `(${o.x.toFixed(2)},${o.y.toFixed(2)},${o.z.toFixed(2)} a${o.a.toFixed(2)} ${o.l.toFixed(2)}×${o.h.toFixed(2)}×${o.d.toFixed(2)})`).join(' '), under: !!f?.supported && gr !== null && h.y < gr - 0.02, blk: (() => { if (!c.cam || c.cam.phase !== 'run' || c.cam.sw || c.taken) return false; const q = B.c3sight(); return !!q && (!q.clear || !q.frame || q.cover > 0.3); })() });
      }
    } finally { R.render = real; }
    return res;
  });
  const run = rows.filter((r) => r.phase === 'run' && !r.taken);
  ok('filmen gikk', run.length > 120, `${rows.length} bilder, ${run.length} i filmen`);
  // 1) tid per bilde (logikken alene): hakk = over 8 ms (på iPhone er hele bildet 16,7 ms)
  const ms = rows.map((r) => r.ms).sort((a, b) => a - b), p = (q) => ms[Math.min(ms.length - 1, Math.floor(ms.length * q))];
  const hakk = rows.filter((r) => r.ms > 8).length;
  // 2) kameraet: hopp i fart/retning (utenom bevisste klipp); 3) tiny: hopp i høyde og plass
  const cam = L.motion(run.map((r) => ({ pos: r.pos, look: r.look, cut: r.cut })));
  const cuts = run.filter((r) => r.cut).length;
  const heroM = L.motion(run.map((r) => ({ pos: r.hero })), { jump: L.C3SMOOTH.jumpFoot }), heroY = L.footJumps(run.map((r) => r.hero[1]));
  const rawY = L.footJumps(run.filter((r) => r.raw).map((r) => r.raw[1]));
  // 4) gjennom bjelker: en bygd del inne i kroppen til 3D-tiny (det som vises), og føttene under toppen av dekket han står på
  const hits = run.filter((r) => r.hits).length, hitL = run.filter((r) => r.hits).slice(0, 5).map((r) => `${r.shot} tiny ${r.hero.map((x) => x.toFixed(2))} del ${r.hitL}`), under = run.filter((r) => r.under).length;
  const logs = await pg.evaluate(() => window.__game.evLog.filter((e) => /^R331|^R327 3D-filmkamera lab16: [a-zæøå]+ →/.test(e.detail || '')).map((e) => e.detail));
  for (const l of logs) console.log('   logg:', l);
  ok('R331 logget', logs.some((l) => /^R331 jevn 3D-film lab16: (på|av), \d+ klipp/.test(l)));
  // R328-sikten: bilder (utenom sveip) der tiny ikke synes, og lengste sammenhengende strekk (s)
  let blk = 0, lon = 0, cur = 0; for (const r of run) { if (r.blk) { blk++; cur++; lon = Math.max(lon, cur); } else cur = 0; }
  const res = {
    mode: off ? 'før (R331 av)' : 'etter (R331 på)', frames: rows.length, film: run.length,
    ms: { p50: +p(0.5).toFixed(2), p95: +p(0.95).toFixed(2), max: +ms[ms.length - 1].toFixed(2), hakk },
    cam: { jumps: cam.jumps, p95: +cam.p95.toFixed(4), max: +cam.max.toFixed(4), angMax: +cam.ang.toFixed(2), angJumps: cam.angJumps, cuts },
    hero: { jumps: heroM.jumps, max: +heroM.max.toFixed(4), yJumps: heroY.n, yMax: +heroY.max.toFixed(4), rawYJumps: rawY.n, rawYMax: +rawY.max.toFixed(4) },
    body: { hits, under, list: hitL }, sight: { blocked: blk, longest: +(lon / 60).toFixed(2) }, logs,
    hakkL: rows.map((r, i) => (r.ms > 8 ? `${i}:${r.ms.toFixed(0)}ms ${r.phase}/${r.shot}${r.cut ? ' klipp' : ''}` : '')).filter(Boolean).slice(0, 12),
    jumpL: run.map((r, i) => { if (i < 2 || r.cut || run[i - 1].cut) return ''; const a = run[i - 2].pos, b = run[i - 1].pos, c = r.pos, d = Math.hypot(c[0] - 2 * b[0] + a[0], c[1] - 2 * b[1] + a[1], c[2] - 2 * b[2] + a[2]); return d > L.C3SMOOTH.jumpPos ? `${i}:${d.toFixed(3)} ${r.shot}${r.sw ? ' sveip' : ''}` : ''; }).filter(Boolean).slice(0, 40).join(' '),
    cutL: run.map((r, i) => (r.cut ? `${i}:${r.shot}/${r.vr}${r.why ? '(' + r.why + ')' : ''}` : '')).filter(Boolean).slice(0, 40).join(' '),
  };
  if (process.env.C3_DUMP) fs.writeFileSync(process.env.C3_DUMP, JSON.stringify(run));
  console.log(JSON.stringify(res, null, 1));
  fs.writeFileSync(path.join(out, off ? 'r331_for.json' : 'r331_etter.json'), JSON.stringify(res, null, 1));
  // kort bildeserie av 3D-filmen (ekte tegning): ny prøve, seks bilder med 0,5 s mellomrom
  if (!off) {
    await pg.evaluate(() => { const B = window.__game.bld; let n = 0; while (n < 60 * 120 && (B.cine3d().on || B.running)) { B.update(1 / 60); n++; } });
    await pg.evaluate(() => window.__game.bld.startTry());
    await pg.evaluate(() => { const g = window.__game, R = g.renderer, real = R.render; R.render = () => {}; try { for (let i = 0; i < 60; i++) g.render(performance.now(), 1 / 60); } finally { R.render = real; } });
    for (let k = 0; k < 6; k++) {
      const info = await pg.evaluate(() => { const g = window.__game, R = g.renderer, real = R.render; R.render = () => {}; try { for (let i = 0; i < 29; i++) g.render(performance.now(), 1 / 60); } finally { R.render = real; } g.render(performance.now(), 1 / 60); const c = g.bld.cine3d(); return { shot: c.shot, png: g.renderer.domElement.toDataURL('image/png') }; });
      fs.writeFileSync(path.join(out, `r331_serie${k + 1}_${info.shot}.png`), Buffer.from(info.png.split(',')[1], 'base64'));
    }
    await pg.screenshot({ path: path.join(out, 'r331_skjerm.png') });
    ok('ingen del inne i kroppen til tiny', hits === 0, hitL.join(' | '));
    ok('tiny aldri under dekket han står på', under === 0, String(under));
  }
  ok('ingen konsollfeil', errs.length === 0, errs.join(' | ').slice(0, 300));
  await ctx.close(); await b.close(); srv.close(); process.exitCode = bad ? 1 : 0;
})();
