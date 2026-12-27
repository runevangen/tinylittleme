// R337: hakk og tiny i plankene når treet sprekker i BETA 2 (Fra tester: Rune, v2.419). Playwright iPhone 14, Byggeskolen sted 16,
// Runes innstillinger (Bygg i verden, kraftig vinkel, FOV 70, maur som last, trekanthjelp av, glass 1,5, lyd av) og Runes bygg (LIM INN).
// PRØV med 3D-filmen og sekkrundene til broen ryker. Uten GPU (swiftshader) er bildetiden grov, så skriptet måler det som ikke avhenger av GPU-en,
// per bilde: JS-tid (hele rAF-kallet), nye shaderprogram/kompileringer, nye geometrier, og hendelser (brudd). Og per bilde: føttene til tiny
// (3D: det som vises, 2D: fysikkens figur) under toppen av dekket han står på.
// node tools/live_r337_brudd.cjs [utfil.json] [bildemappe]   (NODE_PATH=$(npm root -g)). Exit 1 ved konsollfeil, bilder over 50 ms JS rundt bruddene, nye shadere i PRØV, eller føtter under dekket.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.ROOT || path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const CODE = 'TLM1.WzMsImxhYjE2IixbWy01MjUwLDE3NTBdLFstMzUwMCwxNzUwXSxbLTE3NTAsMTc1MF0sWzAsMTc1MF0sWzE3NTAsMTc1MF0sWzM1MDAsMTc1MF0sWzUyNTAsMTc1MF1dLFtbMiw5LDBdLFszLDEwLDBdLFs0LDExLDBdLFs1LDEyLDBdLFs2LDEzLDBdLFs3LDE0LDBdLFs4LDE1LDBdLFs5LDEwLDBdLFsxMCwxMSwwXSxbMTEsMTIsMF0sWzEyLDEzLDBdLFsxMywxNCwwXSxbMTQsMTUsMF0sWzAsOSwwXSxbMTUsMSwwXSxbOSwzLDBdLFsxMCw0LDBdLFsxMSw1LDBdLFsxMyw1LDBdLFsxNCw2LDBdLFsxNSw3LDBdXV0.557kcu';
(async () => {
  const L = await import(path.join(root, 'build_hitch_logic.js'));
  const outFile = process.argv[2] || '', shotDir = process.argv[3] || '';
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
  await pg.addInitScript((extra) => {
    try {
      const fails = {}; for (let i = 1; i <= 16; i++) fails['lab' + i] = 3;
      for (const [k, v] of [['tlm.buildux', true], ['tlm.buildall', true], ['tlm.gridlock', false], ['tlm.labfails', fails], ['tlm.intro', 0], ['tlm.introsweep', false], ['tlm.story', false],
        ['tlm.buildinworld', true], ['tlm.buildtilt', 'kraftig'], ['tlm.fov', 70], ['tlm.fovauto', false], ['tlm.buildliveants', true], ['tlm.fps', true], ['tlm.lowprofile', 'off'],
        ['tlm.trh.off', 1], ['tlm.buildloupezoom', 1.5], ['tlm.muted', true],
        ['tlm.skole', { opened: true, card: 'skipped', done: false }]]) localStorage.setItem(k, JSON.stringify(v));
      for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v);
    } catch (e) { /* ok */ }
    window.__hk = { on: false, cur: null, gl: { comp: 0 } };
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf((t) => { const t0 = performance.now(); try { cb(t); } finally { const h = window.__hk; if (h.on && h.cur) h.cur.js += performance.now() - t0; } });
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext].filter(Boolean)) { const P = C.prototype, o = P.compileShader; if (o) P.compileShader = function (...a) { window.__hk.gl.comp++; return o.apply(this, a); }; }
  }, Object.fromEntries((process.env.R337_LS || '').split(',').filter(Boolean).map((kv) => kv.split('='))));
  await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab16`);
  await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
  await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
  await pg.evaluate(() => { const g = window.__game; if (!g.bld.active || g.bld.siteId !== 'lab16') { for (let i = 0; i < 15 && g.bld.siteId !== 'lab16'; i++) g.bld.lab.go(1); } g.tick(6, 1 / 60); });
  console.log('sted:', await pg.evaluate(() => window.__game.bld.siteId));
  console.log('LIM INN:', await pg.evaluate((c) => window.__game.bld.importText(c), CODE) !== false);
  await pg.evaluate(() => window.__game.tick(1, 1 / 60));
  if (shotDir) { fs.mkdirSync(shotDir, { recursive: true }); await pg.screenshot({ path: path.join(shotDir, 'r337_bygg.png'), timeout: 90000 }); }
  // PRØV bilde for bilde (dt = 1/60) gjennom spillets egen render (main.js render: byggeskjermen, fysikken, filmkameraet, 3D-tiny, bruddene).
  // Logikken måles uten selve GPU-tegningen (swiftshader ~1 fps her); hvert 10. bilde og hvert bilde med brudd eller nye objekter tegnes ekte,
  // så nye shaderprogram (three kompilerer ved første tegning) telles. Alt i ett evaluate: spillets egen rAF-løkke kjører ikke imellom.
  const prof = process.env.R337_PROF ? await pg.context().newCDPSession(pg) : null;
  if (prof) { await prof.send('Profiler.enable'); await prof.send('Profiler.setSamplingInterval', { interval: 100 }); await prof.send('Profiler.start'); }
  const fr = await pg.evaluate(async () => {
    const S = await import('/build_c3smooth_logic.js?r337'), g = window.__game, B = g.bld, R = g.renderer, real = R.render, h = window.__hk, out = [];
    const objs = () => { let k = 0; g.scene.traverse(() => k++); return k; };
    let t = performance.now(), ev0 = g.evLog.length, ob0 = objs();
    B.startTry();
    let idle = 0, prevM = null, brkI = -1; window.__r337shots = []; const shots = window.__r337shots;
    for (let i = 0; i < 60 * 90 && idle < 90; i++) {
      t += 1000 / 60; R.render = () => {}; const c0 = h.gl.comp, p0 = R.info.programs.length;
      const t0 = performance.now(); try { g.render(t, 1 / 60); } finally { R.render = real; } const ms = performance.now() - t0;
      const ev = g.evLog.slice(ev0).map((e) => e.type + ': ' + String(e.detail || '').slice(0, 80)); ev0 = g.evLog.length;
      const ob = objs(), brk = ev.some((e) => /^bygg: (knakk|revnet|knust|brakk)|^bro_brudd/.test(e));
      let gpu = null;
      if (i % 10 === 0 || brk || ob !== ob0) { const t1 = performance.now(); real.call(R, g.scene, g.camera); gpu = Math.round(performance.now() - t1); }
      let u3 = null, u2 = null, mv = null;
      try {   // 3D: føttene til 3D-tiny (det som vises) mot toppen av planken han står på/i (de bygde delene slik filmen tegner dem), også når fysikken ikke regner ham som støttet
        const fig = B.world?.fig?.(), obs = B.c3obs?.(), hp = g.hero.root.position;
        if (fig && g.hero.root.visible && obs && obs.length) { const gr = S.groundAt(hp.x, hp.z, hp.y, obs); if (gr !== null) u3 = +(gr - hp.y).toFixed(3); }
        const d2 = B.brk?.(); if (B.running && d2 && d2.under2d != null) u2 = +d2.under2d.toFixed(3);
        // 3D-broen: største flytting av en bit fra forrige bilde (samme antall biter), for «står stille og hopper» i sakte film
        const m = g.scene.getObjectByName('r327-bro');
        if (m && m.visible && m.count > 1) { const a = m.instanceMatrix.array, c = m.count; if (prevM && prevM.c === c) { let mx = 0; for (let k = 0; k < c; k++) { const j = k * 16; mx = Math.max(mx, Math.hypot(a[j + 12] - prevM.a[k * 2], a[j + 13] - prevM.a[k * 2 + 1])); } mv = +mx.toFixed(4); } if (!prevM || prevM.a.length < c * 2) prevM = { c, a: new Float64Array(c * 2 + 64) }; prevM.c = c; for (let k = 0; k < c; k++) { prevM.a[k * 2] = a[k * 16 + 12]; prevM.a[k * 2 + 1] = a[k * 16 + 13]; } } else prevM = null;
      } catch (e) { /* ok */ }
      if (brk && brkI < 0) brkI = i;
      if (brkI >= 0 && i === brkI + 45 && !shots.length) { real.call(R, g.scene, g.camera); shots.push(R.domElement.toDataURL('image/png')); }   // bilde av 3D-filmen like etter første brudd
      out.push({ i, mv, js: +ms.toFixed(1), gpu, comp: h.gl.comp - c0, prog: R.info.programs.length - p0, obj: ob - ob0, run: !!B.running, c3: !!B.cine3d?.().on, u3, u2, ev });
      ob0 = ob; idle = B.running || B.cine3d?.().on ? 0 : idle + 1;
    }
    return out;
  });
  if (shotDir) { const sh = await pg.evaluate(() => window.__r337shots || []); sh.forEach((u, k) => fs.writeFileSync(path.join(shotDir, `r337_brudd${k + 1}.png`), Buffer.from(u.split(',')[1], 'base64'))); }
  if (prof) { const { profile } = await prof.send('Profiler.stop'); fs.writeFileSync(process.env.R337_PROF, JSON.stringify(profile)); }
  const brk = fr.map((f, i) => (f.ev.some((e) => /^bygg: (knakk|revnet|knust|brakk)|^bro_brudd/.test(e)) ? i : -1)).filter((i) => i >= 0);
  const near = fr.filter((f, i) => brk.some((j) => Math.abs(i - j) <= 30));
  const s = L.hitchStats(fr), sn = L.hitchStats(near);
  // «rykk» i 3D-broen: et bilde der en bit flytter seg mer enn 0,02 etter et bilde der ingen bit flyttet seg (står stille, så hopp: sakte film uten blanding)
  const jerk = (list) => list.filter((f, k) => k > 0 && f.mv != null && list[k - 1].mv != null && f.mv > 0.02 && list[k - 1].mv < 0.002).length;
  const nearBrk = (k) => brk.some((j) => k >= j - 5 && k <= j + 90);   // fra like før bruddet til 1,5 s etter (pause + sakte film)
  const nearL = fr.filter((f, k) => nearBrk(k));
  const u3 = fr.filter((f) => f.u3 != null && f.u3 > 0.02), u2 = fr.filter((f) => f.u2 != null && f.u2 > 0.02);
  const res = { frames: fr.length, breaks: brk.length, all: { jsMed: s.jsMed, jsWorst: s.jsWorst, js33: s.js33, js50: s.js50, prog: s.prog, comp: s.comp, geo: s.geo },
    nearBreaks: { n: sn.n, jsWorst: sn.jsWorst, js33: sn.js33, js50: sn.js50, prog: sn.prog, comp: sn.comp, geo: sn.geo }, top: s.top,
    bridgeJerks: jerk(fr), bridgeJerksNearBreaks: jerk(nearL), bridgeMoveMax: Math.max(0, ...nearL.map((f) => f.mv || 0)),
    feetUnder3d: u3.length, feetUnder3dMax: Math.max(0, ...u3.map((f) => f.u3)), feetUnder2d: u2.length, feetUnder2dMax: Math.max(0, ...u2.map((f) => f.u2)),
    checked3d: fr.filter((f) => f.u3 != null).length, checked2d: fr.filter((f) => f.u2 != null).length,
    events: fr.flatMap((f) => f.ev).filter((e) => /^bygg: (knakk|revnet|knust|brakk)|^bro_brudd|sekk|hakk/.test(e)).slice(0, 30) };
  console.log(JSON.stringify(res, null, 1));
  if (shotDir) await pg.screenshot({ path: path.join(shotDir, 'r337_prov.png'), timeout: 90000 });
  const logs = await pg.evaluate(() => window.__game.evLog.filter((e) => /R337/.test(e.detail || '')).map((e) => e.detail));
  for (const l of logs) console.log('   logg:', l);
  await ctx.close(); await b.close(); srv.close();
  if (outFile) fs.writeFileSync(outFile, JSON.stringify({ ...res, fr }, null, 1));
  const bad = [];
  if (!brk.length) bad.push('ingen brudd i målingen (bygget skulle sprekke)');
  if (sn.js50 > 0) bad.push(`${sn.js50} bilder over 50 ms JS rundt bruddene`);
  const sp = L.hitchStats(fr.filter((f) => f.run || f.c3));   // mens prøven/filmen går (etter prøven: byggeskjermen kommer tilbake)
  if (sp.prog > 0 || sp.comp > 0) bad.push(`nye shadere i PRØV (${sp.prog} program, ${sp.comp} kompileringer)`);
  const after = fr.filter((f) => !(f.run || f.c3) && (f.prog || f.comp)); if (after.length) console.log('nye shadere etter prøven (byggeskjermen tilbake):', after.map((f) => `bilde ${f.i}: ${f.prog} program · ${f.ev.slice(-2).join(' | ')}`).join('; '));
  if (u3.length) bad.push(`${u3.length} bilder med føttene til 3D-tiny under dekket (verste ${res.feetUnder3dMax})`);
  if (jerk(nearL) > 2) bad.push(`${jerk(nearL)} rykk i 3D-broen rundt bruddene (står stille, så hopp)`);
  if (u2.length) bad.push(`${u2.length} bilder med føttene til 2D-tiny under dekket (verste ${res.feetUnder2dMax})`);
  if (errs.length) bad.push('konsoll: ' + errs.slice(0, 3).join(' | '));
  for (const m of bad) console.log('FEIL', m);
  console.log(bad.length ? 'r337: FEILET' : 'r337: ok');
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('r337: FEILET', e.message); process.exit(1); });
