// R346: PRØV i 3D hakker fortsatt, særlig når broen ryker (Fra tester: Rune, v2.427). Playwright iPhone 14, Byggeskolen sted 16 (BETA 2),
// Runes innstillinger og bygg fra R337 (LIM INN), og CPU-struping som i R337 (ingen; R346_CPU=2 gir CDP Emulation.setCPUThrottlingRate 2×).
// PRØV bilde for bilde (dt = 1/60) gjennom spillets egen render, med sekkrundene til broen ryker. Uten GPU (swiftshader ~1 fps) måles det
// som ikke avhenger av GPU-en, per bilde: JS-tid (hele render-kallet, uten selve GPU-tegningen), nye shaderprogram/kompileringer, nye objekter,
// minne som ble satt av (garbage per bilde, performance.memory), og tegnekall/trekanter når bildet tegnes ekte (hvert 10. bilde og ved hendelser).
// Fasene: start, last på (sekkrundene), første brudd (±30 bilder), kollaps (etter første brudd til prøven er ferdig), etter prøven
// (byggeskjermen tilbake, broen står i verden). Ekte bildefrekvens og følelse testes på iPhone.
// node tools/live_r346_hakk.cjs [utfil.json] [bildemappe]   (NODE_PATH=$(npm root -g)).
// Exit 1 ved konsollfeil, ingen brudd, et bilde over 50 ms eller 3 eller flere over 33 ms rundt brudd og kollaps, eller nye shadere i PRØV/etter prøven.
// R346_PROF=fil.cpuprofile + R346_PROF_AT=0 lagrer en CPU-profil av bildene fra R346_PROF_AT (10 bilder) til feilsøking;
// R346_HEAP=fil.json + R346_HEAP_AT=100: hvor minnet settes av (HeapProfiler, 120 bilder).
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.ROOT || path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const CODE = 'TLM1.WzMsImxhYjE2IixbWy01MjUwLDE3NTBdLFstMzUwMCwxNzUwXSxbLTE3NTAsMTc1MF0sWzAsMTc1MF0sWzE3NTAsMTc1MF0sWzM1MDAsMTc1MF0sWzUyNTAsMTc1MF1dLFtbMiw5LDBdLFszLDEwLDBdLFs0LDExLDBdLFs1LDEyLDBdLFs2LDEzLDBdLFs3LDE0LDBdLFs4LDE1LDBdLFs5LDEwLDBdLFsxMCwxMSwwXSxbMTEsMTIsMF0sWzEyLDEzLDBdLFsxMywxNCwwXSxbMTQsMTUsMF0sWzAsOSwwXSxbMTUsMSwwXSxbOSwzLDBdLFsxMCw0LDBdLFsxMSw1LDBdLFsxMyw1LDBdLFsxNCw2LDBdLFsxNSw3LDBdXV0.557kcu';
const CPU = Math.max(1, +(process.env.R346_CPU || 1));   // som R337 (ingen struping); R346_CPU=2 = struping 2× (tallene i CHANGELOG)
(async () => {
  const L = await import(path.join(root, 'build_hitch_logic.js')), H = await import(path.join(root, 'build_r346_logic.js'));
  const outFile = process.argv[2] || '', shotDir = process.argv[3] || '';
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
  await pg.addInitScript((extra) => {
    try {
      const fails = {}; for (let i = 1; i <= 16; i++) fails['lab' + i] = 3;
      for (const [k, v] of [['tlm.buildux', true], ['tlm.buildall', true], ['tlm.gridlock', false], ['tlm.labfails', fails], ['tlm.intro', 0], ['tlm.introsweep', false], ['tlm.story', false],
        ['tlm.buildinworld', true], ['tlm.buildtilt', 'kraftig'], ['tlm.fov', 70], ['tlm.fovauto', false], ['tlm.buildliveants', true], ['tlm.fps', true], ['tlm.lowprofile', 'off'],
        ['tlm.trh.off', 1], ['tlm.buildloupezoom', 1.5], ['tlm.muted', true], ['tlm.resq', 'full'],   // resq full: uten GPU er FPS ~1, og Auto ville senket oppløsningen midt i målingen (finnes ikke på iPhone)
        ['tlm.skole', { opened: true, card: 'skipped', done: false }]]) localStorage.setItem(k, JSON.stringify(v));
      for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v);
    } catch (e) { /* ok */ }
    window.__hk = { gl: { comp: 0 } };
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext].filter(Boolean)) { const P = C.prototype, o = P.compileShader; if (o) P.compileShader = function (...a) { window.__hk.gl.comp++; return o.apply(this, a); }; }
  }, Object.fromEntries((process.env.R346_LS || '').split(',').filter(Boolean).map((kv) => kv.split('='))));
  await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab16`);
  await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
  await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
  await pg.evaluate(() => { const g = window.__game; if (!g.bld.active || g.bld.siteId !== 'lab16') { for (let i = 0; i < 15 && g.bld.siteId !== 'lab16'; i++) g.bld.lab.go(1); } g.tick(6, 1 / 60); });
  console.log('sted:', await pg.evaluate(() => window.__game.bld.siteId), '· CPU-struping', CPU + '×');
  console.log('LIM INN:', await pg.evaluate((c) => window.__game.bld.importText(c), CODE) !== false);
  await pg.evaluate(() => window.__game.tick(1, 1 / 60));
  if (shotDir) { fs.mkdirSync(shotDir, { recursive: true }); await pg.screenshot({ path: path.join(shotDir, 'r346_bygg.png'), timeout: 90000 }); }
  const cdp = await pg.context().newCDPSession(pg);
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  // Løkka i biter (så profilen kan startes mellom dem). Tilstanden ligger i window.__r346.
  await pg.evaluate(() => {
    const g = window.__game, B = g.bld, R = g.renderer;
    let last = g.evLog[g.evLog.length - 1] || null; const newEv = () => { const l = g.evLog; let k = last ? l.lastIndexOf(last) : -1; const out = l.slice(k + 1); last = l[l.length - 1] || last; return out; };   // evLog har tak (120): finn det siste vi så
    const objs = () => { let k = 0; g.scene.traverse(() => k++); return k; };
    const heap = () => (performance.memory ? performance.memory.usedJSHeapSize : 0);
    window.__r346 = { i: 0, t: performance.now(), idle: 0, out: [], ob0: objs(), h0: heap(), started: false, shots: [], brkI: -1, newEv, objs, heap };
    if (window.gc) window.gc();
  });
  // byggeskjermen i ro i 1,5 s før PRØV (som når du ser på broen før du trykker): R346 varmer opp fysikken her, og disse bildene måles også
  await pg.evaluate((n) => {
    const g = window.__game, R = g.renderer, real = R.render, s = window.__r346;
    for (let k = 0; k < n; k++) {
      s.t += 1000 / 60; R.render = () => {}; const p0 = R.info.programs.length, hp0 = s.heap(); const t0 = performance.now(); try { g.render(s.t, 1 / 60); } finally { R.render = real; }
      const ms = performance.now() - t0, hp1 = s.heap(), ev = s.newEv().map((e) => e.type + ': ' + String(e.detail || '').slice(0, 90));
      s.out.push({ i: -n + k, pre: true, js: +ms.toFixed(1), alloc: Math.max(0, hp1 - hp0), gcDrop: hp1 < hp0, comp: 0, prog: R.info.programs.length - p0, obj: 0, run: false, c3: false, calls: null, tris: null, strain: null, ev });
    }
  }, +(process.env.R346_IDLE || 90));
  const PROF = process.env.R346_PROF, PROF_AT = +(process.env.R346_PROF_AT || 0);
  const chunk = (to) => pg.evaluate((to) => {
    const g = window.__game, B = g.bld, R = g.renderer, real = R.render, h = window.__hk, s = window.__r346;
    if (!s.started) { s.started = true; const t0 = performance.now(); B.startTry(); s.startMs = performance.now() - t0; s.newEv();
      const sm = B.r346?.().sim; s.steps = []; if (sm) { const st0 = sm.step; sm.step = function (...a) { const q = performance.now(); try { return st0.apply(this, a); } finally { if (s.steps.length < 12) s.steps.push(+(performance.now() - q).toFixed(1)); } }; } }
    for (; s.i < to && s.i < 60 * 100 && s.idle < 150; s.i++) {
      s.t += 1000 / 60; R.render = () => {}; const c0 = h.gl.comp, p0 = R.info.programs.length, hp0 = s.heap();
      const t0 = performance.now(); try { g.render(s.t, 1 / 60); } finally { R.render = real; } const ms = performance.now() - t0 + (s.i === 0 ? s.startMs : 0);
      const hp1 = s.heap();
      const ev = s.newEv().map((e) => e.type + ': ' + String(e.detail || '').slice(0, 90));
      const ob = s.objs(), brk = ev.some((e) => /^bygg: (knakk|revnet|knust|brakk)|^bro_brudd/.test(e));
      let calls = null, tris = null;
      if (s.i % 10 === 0 || brk || ob !== s.ob0 || ev.length) { real.call(R, g.scene, g.camera); calls = R.info.render.calls; tris = R.info.render.triangles; }
      if (brk && s.brkI < 0) s.brkI = s.i;
      if (s.brkI >= 0 && s.i === s.brkI + 45 && !s.shots.length) { real.call(R, g.scene, g.camera); s.shots.push(R.domElement.toDataURL('image/png')); }
      const pn = R.info.programs.length > p0 ? R.info.programs.slice(p0).map((q) => q.name + ' ' + String(q.cacheKey || '').slice(0, 60)) : undefined;
      s.out.push({ i: s.i, pn, js: +ms.toFixed(1), alloc: Math.max(0, hp1 - hp0), gcDrop: hp1 < hp0, comp: h.gl.comp - c0, prog: R.info.programs.length - p0, obj: ob - s.ob0, run: !!B.running, c3: !!B.cine3d?.().on, calls, tris, strain: B.cine3d?.().strainCount ?? null, ev });
      s.ob0 = ob; s.idle = B.running || B.cine3d?.().on ? 0 : s.idle + 1;
    }
    return { i: s.i, done: s.idle >= 150 || s.i >= 60 * 100 };
  }, to);
  let st = { i: 0, done: false };
  while (!st.done) {
    const prof = PROF && st.i <= PROF_AT && st.i + 60 > PROF_AT;
    if (prof) { if (PROF_AT > 0) st = await chunk(PROF_AT); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 50 }); await cdp.send('Profiler.start'); st = await chunk(PROF_AT + (+process.env.R346_PROF_N || 10)); const { profile } = await cdp.send('Profiler.stop'); fs.writeFileSync(PROF, JSON.stringify(profile)); console.log('profil lagret:', PROF); continue; }
    const heapAt = process.env.R346_HEAP ? +(process.env.R346_HEAP_AT || 100) : -1;
    if (heapAt >= 0 && st.i <= heapAt && st.i + 60 > heapAt) { st = await chunk(heapAt); await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); st = await chunk(heapAt + 120); const { profile } = await cdp.send('HeapProfiler.stopSampling'); fs.writeFileSync(process.env.R346_HEAP, JSON.stringify(profile)); console.log('minneprofil lagret:', process.env.R346_HEAP); continue; }
    st = await chunk(st.i + 60);
  }
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const fr = await pg.evaluate(() => window.__r346.out);
  console.log('PRØV: startTry', (await pg.evaluate(() => window.__r346.startMs)).toFixed(1), 'ms · de første fysikkstegene (ms):', (await pg.evaluate(() => window.__r346.steps || [])).join(' '));
  if (shotDir) { const sh = await pg.evaluate(() => window.__r346.shots || []); sh.forEach((u, k) => fs.writeFileSync(path.join(shotDir, `r346_brudd${k + 1}.png`), Buffer.from(u.split(',')[1], 'base64'))); }
  const res = H.phaseReport(fr, L.hitchStats);
  console.log(JSON.stringify({ cpu: CPU, ...res.summary }, null, 1));
  for (const p of res.phases) console.log(H.phaseLine(p));
  for (const f of fr.filter((q) => q.pn)) console.log(`   ny shader i bilde ${f.i} (${f.run || f.c3 ? 'PRØV' : 'etter prøven'}): ${f.pn.join(' | ')}`);
  if (shotDir) await pg.screenshot({ path: path.join(shotDir, 'r346_prov.png'), timeout: 90000 });
  const logs = await pg.evaluate(() => window.__game.evLog.filter((e) => /R346|R337 brudd/.test(e.detail || '')).map((e) => e.detail));
  for (const l of logs) console.log('   logg:', l);
  await ctx.close(); await b.close(); srv.close();
  if (outFile) fs.writeFileSync(outFile, JSON.stringify({ cpu: CPU, ...res, fr }, null, 1));
  const bad = H.checkR346(res);
  if (errs.length) bad.push('konsoll: ' + errs.slice(0, 3).join(' | '));
  for (const m of bad) console.log('FEIL', m);
  console.log(bad.length ? 'r346: FEILET' : 'r346: ok');
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('r346: FEILET', e.message); process.exit(1); });
