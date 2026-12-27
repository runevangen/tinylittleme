// R352: tiny går fortsatt litt gjennom plankene (Fra tester: Rune, v2.433). Playwright iPhone 14, Byggeskolen sted 16 med Runes innstillinger (som R337/R342)
// og tre bygg: fasiten (stedets løsning), en bro som bøyer mye og Runes bygg uten midten (ryker). PRØV bilde for bilde gjennom spillets egen render.
// Per bilde: de EKTE sålene til 3D-tiny (laveste punkt av hver støvel i verden, slik den tegnes etter gangarten, R342-hoppene og glattingen) mot
// toppen av den bygde delen (slik 3D-filmen tegner den) foten står i. Teller bare når foten er INNE i en planke (under toppen og over undersiden):
// en fot under en planke han faller forbi er ikke «gjennom». Måler også det gamle tallet (rota til figuren, R331/R337) til sammenligning.
// Uten GPU (swiftshader ~1 fps) måles ikke ekte bildefrekvens; ekte følelse testes på iPhone.
// node tools/live_r352_fot.cjs [utfil.json] [bildemappe]   (NODE_PATH=$(npm root -g)). R352_OFF=1: uten rettingen (tlm.r352=false, «før»).
// Exit 1 ved konsollfeil, eller bilder med en fot mer enn 0,02 inne i dekket.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.ROOT || path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const RUNE = 'TLM1.WzMsImxhYjE2IixbWy01MjUwLDE3NTBdLFstMzUwMCwxNzUwXSxbLTE3NTAsMTc1MF0sWzAsMTc1MF0sWzE3NTAsMTc1MF0sWzM1MDAsMTc1MF0sWzUyNTAsMTc1MF1dLFtbMiw5LDBdLFszLDEwLDBdLFs0LDExLDBdLFs1LDEyLDBdLFs2LDEzLDBdLFs3LDE0LDBdLFs4LDE1LDBdLFs5LDEwLDBdLFsxMCwxMSwwXSxbMTEsMTIsMF0sWzEyLDEzLDBdLFsxMywxNCwwXSxbMTQsMTUsMF0sWzAsOSwwXSxbMTUsMSwwXSxbOSwzLDBdLFsxMCw0LDBdLFsxMSw1LDBdLFsxMyw1LDBdLFsxNCw2LDBdLFsxNSw3LDBdXV0.557kcu';
const enc = (j) => { const body = Buffer.from(JSON.stringify(j)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); let h = 0x811c9dc5; for (let i = 0; i < body.length; i++) { h ^= body.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return `TLM1.${body}.${h.toString(36)}`; };
const dec = (c) => JSON.parse(Buffer.from(c.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString());
const site = JSON.parse(fs.readFileSync(path.join(root, 'levels/bygglab.level.json'), 'utf8')).build.sites.find((s) => s.id === 'lab16');
const sol = site.grid.solution;
// koden har dekk-knutene (2–8, v = 0) og dekket selv innebygd: bare knutene over dekket og stavene som ikke ligger i dekket
const FASIT = enc([3, 'lab16', sol.nodes.slice(7).map(([u, v]) => [Math.round(u * 1000), Math.round(v * 1000)]), sol.rods.filter(([a, b]) => a > 8 || b > 8).map(([a, b]) => [a, b, 0])]);
// bøyer mye: Runes bygg uten to skråstag (10–4 og 14–6): dekket bøyer seg over 1 enhet før det ryker
const BEND = (() => { const j = dec(RUNE), drop = new Set((process.env.R352_BEND || '10,4;14,6').split(';')); j[3] = j[3].filter((r) => !drop.has(`${r[0]},${r[1]}`)); return enc(j); })();
const BREAK = (() => { const j = dec(RUNE); j[3] = j[3].filter((r) => `${r[0]},${r[1]}` !== '5,12'); return enc(j); })();   // som R342: ryker på midten
// høyde-rykk i 3D-tiny (andre-differanse over 0,02 per bilde, som R331 footJumps), utenom store flytt (ny sekkrunde, fall: over 0,3 per bilde)
const jumpsOf = (ys) => { let n = 0, max = 0; for (let i = 2; i < ys.length; i++) { if (Math.abs(ys[i] - ys[i - 1]) > 0.3 || Math.abs(ys[i - 1] - ys[i - 2]) > 0.3) continue; const d = Math.abs(ys[i] - 2 * ys[i - 1] + ys[i - 2]); if (d > 0.02) n++; if (d > max) max = d; } return { n, max }; };
(async () => {
  const outFile = process.argv[2] || '', shotDir = process.argv[3] || '', off = !!process.env.R352_OFF;
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
  await pg.addInitScript((off) => {
    try {
      const fails = {}; for (let i = 1; i <= 16; i++) fails['lab' + i] = 3;
      for (const [k, v] of [['tlm.buildux', true], ['tlm.buildall', true], ['tlm.gridlock', false], ['tlm.labfails', fails], ['tlm.intro', 0], ['tlm.introsweep', false], ['tlm.story', false],
        ['tlm.buildinworld', true], ['tlm.buildtilt', 'kraftig'], ['tlm.fov', 70], ['tlm.fovauto', false], ['tlm.buildliveants', true], ['tlm.fps', true], ['tlm.lowprofile', 'off'],
        ['tlm.trh.off', 1], ['tlm.buildloupezoom', 1.5], ['tlm.muted', true], ['tlm.skole', { opened: true, card: 'skipped', done: false }]]) localStorage.setItem(k, JSON.stringify(v));
      if (off) localStorage.setItem('tlm.r352', 'false');
    } catch (e) { /* ok */ }
  }, off);
  await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab16`);
  await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
  await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
  await pg.evaluate(() => { const g = window.__game; if (!g.bld.active || g.bld.siteId !== 'lab16') { for (let i = 0; i < 15 && g.bld.siteId !== 'lab16'; i++) g.bld.lab.go(1); } g.tick(6, 1 / 60); });
  console.log('sted:', await pg.evaluate(() => window.__game.bld.siteId), off ? '(uten R352-rettingen)' : '(med R352)');
  const runs = [];
  for (const [name, code] of [['fasiten', FASIT], ['bøyer mye', BEND], ['ryker', BREAK]].filter(([n]) => !process.env.R352_ONLY || process.env.R352_ONLY.split(',').includes(n))) {
    const ok = await pg.evaluate((c) => window.__game.bld.importText(c), code) !== false;
    await pg.evaluate(() => window.__game.tick(1, 1 / 60));
    console.log(`LIM INN (${name}):`, ok);
    const fr = await pg.evaluate(async ({ shoot }) => {
      const S = await import('/build_c3smooth_logic.js?r352'), F = await import('/build_r352_logic.js?r352m'), g = window.__game, B = g.bld, R = g.renderer, real = R.render, out = [], shots = [], H = g.hero;
      let t = performance.now(), ev0 = g.evLog.length, worst = 0;
      B.startTry();
      let idle = 0, sag = 0, y0 = null, broke = false;
      for (let i = 0; i < 60 * 75 && idle < 60; i++) {
        t += 1000 / 60; R.render = () => {};
        try { g.render(t, 1 / 60); } finally { R.render = real; }
        const ev = g.evLog.slice(ev0).map((e) => e.type + ': ' + String(e.detail || '').slice(0, 90)); ev0 = g.evLog.length;
        if (ev.some((e) => /^bro_brudd|^bygg: (knakk|revnet|knust|brakk)/.test(e))) broke = true;
        const fig = B.world?.fig?.(), obs = B.c3obs?.(), d = B.deck?.();
        let feet = null, root = null;
        if (fig && H.root.visible && obs && obs.length) {
          H.root.updateMatrixWorld(true);
          feet = [H.legL, H.legR].map((l) => { const p = F.soleLow(l.footG); const pen = F.penIn(p[0], p[1], p[2], obs); const kq = F.kneeLow(l.mid), kp = F.penIn(kq[0], kq[1], kq[2], obs); return { x: +p[0].toFixed(3), y: +p[1].toFixed(3), pen: pen === null ? null : +pen.toFixed(4), knee: kp === null ? null : +kp.toFixed(4) }; });
          const hp = H.root.position, gr = S.groundAt(hp.x, hp.z, hp.y, obs); root = gr === null ? null : +(gr - hp.y).toFixed(3);
          const m = Math.max(...feet.map((f) => f.pen || 0)); if (m > worst) { worst = m; window.__r352dbg = { sc: H.root.scale.toArray(), body: H.body.position.toArray(), legTop: H.legL.top.position.toArray(), rigY: H.legL.top.parent.position.toArray(), rigS: H.legL.top.parent.scale.toArray(), footW: (() => { const e = H.legL.footG.matrixWorld.elements; return [e[12], e[13], e[14]]; })(), i, m, hp: [hp.x, hp.y, hp.z], feet, obs: obs.filter((o) => Math.abs(o.x - hp.x) < 1.5).map((o) => ({ ...o })) }; }
          if (!broke) { const dk = obs.filter((o) => Math.abs(Math.cos(o.a)) > 0.8 && Math.abs(o.z) < 0.5).map((o) => o.y); if (dk.length) { const lo = Math.min(...dk); if (y0 === null) y0 = lo; sag = Math.max(sag, y0 - lo); } }   // nedbøyning av dekket før første brudd
        }
        out.push({ i, ry: H.root.visible ? +H.root.position.y.toFixed(4) : null, lift: g.h3Lift ? [g.h3Lift().off, g.h3Lift().need] : null, act: d ? d.act : null, sup: fig ? !!fig.supported : null, feet, root, c3: !!B.cine3d?.().on, ev: ev.filter((e) => /R352|brudd|knakk|revnet|brakk|sekk|prøve/.test(e)) });
        const deep = Math.max(0, ...(feet || []).map((q) => q.pen || 0), g.h3Lift ? g.h3Lift().need || 0 : 0);
        if (shoot && ((i === 150 && shots.length === 0) || (deep > 0.2 && shots.length === 1))) { real.call(R, g.scene, g.camera); shots.push(R.domElement.toDataURL('image/png')); }   // et bilde i gang, og et der sålene ville stått dypt i planken (kryper eller tar sats)
        idle = B.running || B.cine3d?.().on ? 0 : idle + 1;
      }
      return { out, shots, sag: +sag.toFixed(3) };
    }, { shoot: !!shotDir });
    runs.push({ name, ...fr });
  }
  if (shotDir) { fs.mkdirSync(shotDir, { recursive: true }); runs.forEach((r) => r.shots.forEach((u, k) => fs.writeFileSync(path.join(shotDir, `r352_${r.name.replace(/\W+/g, '_')}_${k}.png`), Buffer.from(u.split(',')[1], 'base64')))); await pg.screenshot({ path: path.join(shotDir, 'r352_skjerm.png'), timeout: 90000 }); }
  if (process.env.R352_DBG) console.log('dbg', JSON.stringify(await pg.evaluate(() => window.__r352dbg)));
  const logs = await pg.evaluate(() => window.__game.evLog.filter((e) => /R352/.test(e.detail || '')).map((e) => e.detail));
  await ctx.close(); await b.close(); srv.close();
  const bad = [], res = [];
  for (const r of runs) {
    const f = r.out, chk = f.filter((x) => x.feet), pens = chk.map((x) => Math.max(...x.feet.map((q) => q.pen || 0))), under = pens.filter((p) => p > 0.02);
    const rootU = f.filter((x) => x.root != null && x.root > 0.02), knees = chk.filter((x) => x.feet.some((q) => (q.knee || 0) > 0.02)).length;
    const ys = [], jumps = []; for (const x of f) { if (x.ry == null) { if (ys.length > 2) jumps.push(ys.slice()); ys.length = 0; continue; } ys.push(x.ry); } if (ys.length > 2) jumps.push(ys.slice());
    const jj = jumps.map((q) => jumpsOf(q)), yJ = jj.reduce((a, q) => a + q.n, 0), yJmax = Math.max(0, ...jj.map((q) => q.max));
    const worstAt = chk[pens.indexOf(Math.max(0, ...pens))];
    const s = { name: r.name, frames: f.length, checked: chk.length, sag: r.sag, feetIn: pens.filter((p) => p > 0.001).length, feetIn02: under.length, worst: +Math.max(0, ...pens).toFixed(4),
      p95: pens.length ? +pens.slice().sort((a, c) => a - c)[Math.floor(pens.length * 0.95)].toFixed(4) : 0, rootUnder02: rootU.length, kneeIn02: knees, yJumps: yJ, yJumpMax: +yJmax.toFixed(4), worstAt: worstAt ? { i: worstAt.i, act: worstAt.act, sup: worstAt.sup, feet: worstAt.feet } : null,
      acts: f.reduce((a, x) => ((a[x.act] = (a[x.act] || 0) + 1), a), {}), events: f.flatMap((x) => x.ev).slice(0, 12) };
    res.push(s); console.log(JSON.stringify(s));
    if (under.length) bad.push(`${r.name}: ${under.length} bilder med en fot mer enn 0,02 inne i dekket (verste ${s.worst})`);
  }
  for (const l of logs.slice(0, 6)) console.log('   logg:', l);
  if (errs.length) bad.push('konsoll: ' + errs.slice(0, 3).join(' | '));
  if (outFile) fs.writeFileSync(outFile, JSON.stringify({ res, runs: runs.map((r) => ({ name: r.name, out: r.out })) }, null, 1));
  for (const m of bad) console.log('FEIL', m);
  console.log(bad.length ? 'r352: FEILET' : 'r352: ok');
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('r352: FEILET', e.message); process.exit(1); });
