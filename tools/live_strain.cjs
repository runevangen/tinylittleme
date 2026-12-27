// R340: belastningen synes uten fargeskift. R345: høyst 3 staver med merker om gangen, alle nær brudd (k > 0 = over 80 %); maxSpots, max3d og maxBits er kostnaden (før/etter).
// Playwright iPhone 14, Byggeskolen sted 16 (BETA 2) med Runes bygg fra R337 (LIM INN), PRØV til treet sprekker.
// To runder: 3D-filmen (Bygg i verden på, som Rune) og byggeskjermen i 2D (Bygg i verden av). Bilder når den høyeste belastningen passerer 50 %, 80 % og 95 %
// og like før første brudd (sprekker, fliser, støv, gnister). Per bilde: JS-tid, nye shaderprogram/kompileringer, merker i 3D. Uten GPU (swiftshader ~1 fps) ingen fps-krav.
// node tools/live_strain.cjs <bildemappe> [utfil.json]   (NODE_PATH=$(npm root -g)). Exit 1 ved konsollfeil, ingen merker før brudd, nye shadere i PRØV, eller ny farge på staven i 3D.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.ROOT || path.resolve(__dirname, '..');
const GLOW = process.env.GLOW !== '0';   // R348: standard rød glød (sjekker gløden i 3D og at det ikke er sprekker); GLOW=0 sjekker R345-merkene (sett admin buildstrainglow av)
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const CODE = 'TLM1.WzMsImxhYjE2IixbWy01MjUwLDE3NTBdLFstMzUwMCwxNzUwXSxbLTE3NTAsMTc1MF0sWzAsMTc1MF0sWzE3NTAsMTc1MF0sWzM1MDAsMTc1MF0sWzUyNTAsMTc1MF1dLFtbMiw5LDBdLFszLDEwLDBdLFs0LDExLDBdLFs1LDEyLDBdLFs2LDEzLDBdLFs3LDE0LDBdLFs4LDE1LDBdLFs5LDEwLDBdLFsxMCwxMSwwXSxbMTEsMTIsMF0sWzEyLDEzLDBdLFsxMywxNCwwXSxbMTQsMTUsMF0sWzAsOSwwXSxbMTUsMSwwXSxbOSwzLDBdLFsxMCw0LDBdLFsxMSw1LDBdLFsxMyw1LDBdLFsxNCw2LDBdLFsxNSw3LDBdXV0.557kcu';

async function run(b, port, world, shotDir) {
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
  await pg.addInitScript(({ world, glow }) => {
    try {
      const fails = {}; for (let i = 1; i <= 16; i++) fails['lab' + i] = 3;
      for (const [k, v] of [['tlm.buildux', true], ['tlm.buildall', true], ['tlm.gridlock', false], ['tlm.labfails', fails], ['tlm.intro', 0], ['tlm.introsweep', false], ['tlm.story', false],
        ['tlm.buildinworld', world], ['tlm.buildtilt', 'kraftig'], ['tlm.fov', 70], ['tlm.fovauto', false], ['tlm.buildliveants', true], ['tlm.fps', true], ['tlm.lowprofile', 'off'],
        ['tlm.buildstrainglow', glow], ['tlm.trh.off', 1], ['tlm.buildloupezoom', 1.5], ['tlm.muted', true], ['tlm.skole', { opened: true, card: 'skipped', done: false }]]) localStorage.setItem(k, JSON.stringify(v));
    } catch (e) { /* ok */ }
    window.__hk = { comp: 0 };
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext].filter(Boolean)) { const P = C.prototype, o = P.compileShader; if (o) P.compileShader = function (...a) { window.__hk.comp++; return o.apply(this, a); }; }
  }, { world, glow: GLOW });
  await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab16`);
  await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
  await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
  await pg.evaluate(() => { const g = window.__game; if (!g.bld.active || g.bld.siteId !== 'lab16') { for (let i = 0; i < 15 && g.bld.siteId !== 'lab16'; i++) g.bld.lab.go(1); } g.tick(6, 1 / 60); });
  const ok = await pg.evaluate((c) => window.__game.bld.importText(c), CODE) !== false;
  await pg.evaluate(() => window.__game.tick(1, 1 / 60));
  const tag = world ? '3d' : '2d';
  const fr = await pg.evaluate(async ([world, glow]) => {
    const g = window.__game, B = g.bld, R = g.renderer, real = R.render, h = window.__hk, out = [], shots = [];
    const cv = () => document.querySelector('#bld canvas');
    const snap = (name) => { if (world) { real.call(R, g.scene, g.camera); shots.push([name, R.domElement.toDataURL('image/png')]); } else shots.push([name, cv().toDataURL('image/png')]); };
    let t = performance.now(), ev0 = g.evLog.length; B.startTry();
    const marks = [0.5, 0.8, 0.95]; let mi = 0, brk = -1, idle = 0, prev = null;
    for (let i = 0; i < 60 * 90 && idle < 60; i++) {
      t += 1000 / 60; R.render = () => {}; const c0 = h.comp, p0 = R.info.programs.length, t0 = performance.now();
      try { g.render(t, 1 / 60); } finally { R.render = real; } const ms = performance.now() - t0;
      const ev = g.evLog.slice(ev0).map((e) => e.type + ': ' + String(e.detail || '').slice(0, 90)); ev0 = g.evLog.length;
      const st = B.strain(), top = Math.max(0, ...st.spots.map((q) => q.k)), isB = ev.some((e) => /^bygg: (knakk|revnet|knust|brakk)|^bro_brudd/.test(e));
      if (i % 10 === 0 || isB) real.call(R, g.scene, g.camera);
      let woodCol = null;
      if (world && glow) woodCol = st.glow || 0; else if (world) { const m = g.scene.getObjectByName('r327-bro'); if (m && m.visible && m.instanceColor && m.count > 1) { const a = m.instanceColor.array; let red = 0; for (let k = 0; k < m.count; k++) if (a[k * 3] > 0.85 && a[k * 3 + 1] < 0.45) red++; woodCol = red; } }
      out.push({ i, js: +ms.toFixed(1), comp: h.comp - c0, prog: R.info.programs.length - p0, top: +top.toFixed(2), n: st.spots.length, bits: st.bits, c3: st.c3, mats: [...new Set(st.spots.map((q) => q.mat))], run: !!B.running, red: woodCol, ev: ev.filter((e) => /R340|knakk|revnet|knust|brakk|bro_brudd/.test(e)) });
      while (mi < marks.length && top >= marks[mi]) { snap(`${Math.round(marks[mi] * 100)}`); mi++; }
      if (isB && brk < 0) { brk = i; snap('brudd'); if (prev) shots.push(['for_brudd', prev]); }
      if (brk < 0 && top > 0.3 && i % 3 === 0) prev = world ? (real.call(R, g.scene, g.camera), R.domElement.toDataURL('image/png')) : cv().toDataURL('image/png');   // siste bilde før bruddet
      idle = B.running ? 0 : idle + 1; if (brk >= 0 && i > brk + 120) break;
    }
    return { out, shots, strain: B.strain() };
  }, [world, GLOW]);
  for (const [name, url] of fr.shots) fs.writeFileSync(path.join(shotDir, `r340_${tag}_${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  await pg.screenshot({ path: path.join(shotDir, `r340_${tag}_side.png`), timeout: 120000 });
  const logs = await pg.evaluate(() => window.__game.evLog.filter((e) => /R340/.test(e.detail || '')).map((e) => e.detail));
  await ctx.close();
  return { tag, ok, errs, fr: fr.out, shots: fr.shots.map((s) => s[0]), logs, end: fr.strain };
}
(async () => {
  const shotDir = process.argv[2] || 'r340_bilder', outFile = process.argv[3] || '';
  fs.mkdirSync(shotDir, { recursive: true });
  const L = await import(path.join(root, 'build_hitch_logic.js'));
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const bad = [], res = {};
  for (const world of [true, false]) {
    const r = await run(b, port, world, shotDir), fr = r.fr, bi = fr.findIndex((f) => f.ev.some((e) => /knakk|revnet|knust|brakk|bro_brudd/.test(e)));
    const before = bi >= 0 ? fr.slice(0, bi) : fr, s = L.hitchStats(fr.filter((f) => f.run));
    res[r.tag] = { lim: r.ok, frames: fr.length, firstBreak: bi, marksBefore: before.filter((f) => f.n > 0).length, topBefore: Math.max(0, ...before.map((f) => f.top)), mats: [...new Set(fr.flatMap((f) => f.mats))],
      maxSpots: Math.max(0, ...fr.map((f) => f.n)), maxBits: Math.max(0, ...fr.map((f) => f.bits)), sumSpots: fr.reduce((a, f) => a + f.n, 0), sum3d: fr.reduce((a, f) => a + (f.c3 || 0), 0), max3d: Math.max(0, ...fr.map((f) => f.c3 || 0)), redBits3d: Math.max(0, ...fr.map((f) => f.red || 0)), jsMed: s.jsMed, jsWorst: s.jsWorst, js50: s.js50, prog: s.prog, comp: s.comp, shots: r.shots, logs: r.logs };
    console.log(r.tag, JSON.stringify(res[r.tag], null, 1));
    if (!r.ok) bad.push(`${r.tag}: LIM INN feilet`);
    if (bi < 0) bad.push(`${r.tag}: ingen brudd`);
    if (!res[r.tag].marksBefore) bad.push(`${r.tag}: ingen sprekker/gnister før bruddet`);
    if (res[r.tag].maxSpots > 3) bad.push(`${r.tag}: merker på ${res[r.tag].maxSpots} staver samtidig (R345: høyst 3)`);
    if (s.prog > 0 || s.comp > 0) bad.push(`${r.tag}: nye shadere i PRØV (${s.prog} program, ${s.comp} kompileringer)`);
    if (r.tag === '3d' && !GLOW && !res[r.tag].max3d) bad.push('3d: ingen merker i 3D-filmen');
    if (r.tag === '3d' && !GLOW && res[r.tag].redBits3d) bad.push(`3d: ${res[r.tag].redBits3d} røde biter i 3D-broen (fargeskift)`);
    if (r.tag === '3d' && GLOW && !res[r.tag].redBits3d) bad.push('3d: ingen rød glød i 3D-broen (R348)');
    if (r.tag === '3d' && GLOW && res[r.tag].max3d) bad.push(`3d: ${res[r.tag].max3d} sprekk-biter i 3D med rød glød (R348: ingen)`);
    if (!r.logs.some((l) => /^R340 belastning synes/.test(l))) bad.push(`${r.tag}: ingen logEv R340`);
    if (r.errs.length) bad.push(`${r.tag}: konsoll: ` + r.errs.slice(0, 3).join(' | '));
    if (outFile) res[r.tag].fr = fr;
  }
  await b.close(); srv.close();
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(res, null, 1));
  for (const m of bad) console.log('FEIL', m);
  console.log(bad.length ? 'r340: FEILET' : 'r340: ok');
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('r340: FEILET', e.message); process.exit(1); });
