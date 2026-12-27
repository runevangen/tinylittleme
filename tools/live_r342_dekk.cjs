// R342: tiny går ekte på broen (Fra tester: Rune, v2.419). Playwright iPhone 14, Byggeskolen sted 16 med Runes innstillinger (som R337:
// Bygg i verden, kraftig vinkel, FOV 70, maur, glass 1,5, lyd av) og to bygg: Runes bygg (LIM INN, R337) og samme bygg uten midten (ryker på midten).
// PRØV bilde for bilde gjennom spillets egen render (som tools/live_r337_brudd.cjs). Per bilde: hva tiny gjør på dekket (B.deck(): går, tar sats,
// hopper over sprekk, griper, henger, drar seg opp, faller), føttene til 3D-tiny og 2D-figuren mot toppen av dekket han står på, og JS-tiden.
// Lager en filmstripe (3D-filmen med byggeskjermen oppå) rundt hoppene og grepene: <bildemappe>/r342_filmstripe.png.
// Uten GPU (swiftshader ~1 fps) måles ikke ekte bildefrekvens; ekte følelse testes på iPhone.
// node tools/live_r342_dekk.cjs [utfil.json] [bildemappe]   (NODE_PATH=$(npm root -g)). R342_2D=1: uten Bygg i verden (den tegnede 2D-figuren; med R342_LOAD=figure,
// for Tung sekk tegnes 2D-figuren på hjul uten gangart, som før).
// Exit 1 ved konsollfeil, føtter under dekket (2D eller 3D), bilder over 50 ms JS, eller hvis ingen hopp over en sprekk / ingen grep i en kant.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.ROOT || path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const RUNE = 'TLM1.WzMsImxhYjE2IixbWy01MjUwLDE3NTBdLFstMzUwMCwxNzUwXSxbLTE3NTAsMTc1MF0sWzAsMTc1MF0sWzE3NTAsMTc1MF0sWzM1MDAsMTc1MF0sWzUyNTAsMTc1MF1dLFtbMiw5LDBdLFszLDEwLDBdLFs0LDExLDBdLFs1LDEyLDBdLFs2LDEzLDBdLFs3LDE0LDBdLFs4LDE1LDBdLFs5LDEwLDBdLFsxMCwxMSwwXSxbMTEsMTIsMF0sWzEyLDEzLDBdLFsxMywxNCwwXSxbMTQsMTUsMF0sWzAsOSwwXSxbMTUsMSwwXSxbOSwzLDBdLFsxMCw0LDBdLFsxMSw1LDBdLFsxMyw1LDBdLFsxNCw2LDBdLFsxNSw3LDBdXV0.557kcu';
// Runes bygg uten loddstaven som holder midten av dekket oppe (knute 5 ↔ 12): dekket ryker på midten. R342_MID='steel' (alt av stål) eller en liste «a,b;c,d» med staver å ta bort
const MID = (() => {
  const j = JSON.parse(Buffer.from(RUNE.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString());
  const v = process.env.R342_MID || '5,12';
  if (v === 'steel') j[3] = j[3].map((r) => [r[0], r[1], 1]);
  else { const drop = new Set(v === 'cut' ? ['11,12', '12,13', '11,5', '13,5', '5,12'] : v.split(';')); j[3] = j[3].filter((r) => !drop.has(`${r[0]},${r[1]}`)); }
  const body = Buffer.from(JSON.stringify(j)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  let h = 0x811c9dc5; for (let i = 0; i < body.length; i++) { h ^= body.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `TLM1.${body}.${h.toString(36)}`;
})();
(async () => {
  const outFile = process.argv[2] || '', shotDir = process.argv[3] || '', twoD = !!process.env.R342_2D;
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
  await pg.addInitScript((twoD) => {
    try {
      const fails = {}; for (let i = 1; i <= 16; i++) fails['lab' + i] = 3;
      for (const [k, v] of [['tlm.buildux', true], ['tlm.buildall', true], ['tlm.gridlock', false], ['tlm.labfails', fails], ['tlm.intro', 0], ['tlm.introsweep', false], ['tlm.story', false],
        ['tlm.buildinworld', !twoD], ['tlm.buildtilt', 'kraftig'], ['tlm.fov', 70], ['tlm.fovauto', false], ['tlm.buildliveants', true], ['tlm.fps', true], ['tlm.lowprofile', 'off'],
        ['tlm.trh.off', 1], ['tlm.buildloupezoom', 1.5], ['tlm.muted', true],
        ['tlm.skole', { opened: true, card: 'skipped', done: false }]]) localStorage.setItem(k, JSON.stringify(v));
    } catch (e) { /* ok */ }
    window.__hk = { on: false, cur: null };
  }, twoD);
  await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab16`);
  await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
  await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
  await pg.evaluate(() => { const g = window.__game; if (!g.bld.active || g.bld.siteId !== 'lab16') { for (let i = 0; i < 15 && g.bld.siteId !== 'lab16'; i++) g.bld.lab.go(1); } g.tick(6, 1 / 60); });
  console.log('sted:', await pg.evaluate(() => window.__game.bld.siteId), twoD ? '(2D)' : '(Bygg i verden, 3D-filmen)');
  const runs = [];
  for (const [name, code] of [['Runes bygg', RUNE], ['ryker på midten', MID]].filter(([n]) => !process.env.R342_ONLY || (process.env.R342_ONLY === 'mid') === (n !== 'Runes bygg'))) {
    const ok = await pg.evaluate((c) => window.__game.bld.importText(c), code) !== false;
    if (process.env.R342_LOAD) console.log('last:', process.env.R342_LOAD, await pg.evaluate((l) => window.__game.bld.setLoad(l), process.env.R342_LOAD));   // f.eks. figure (Liten sekk): i 2D går Tung sekk på hjul (uten gangart, R320)
    await pg.evaluate(() => window.__game.tick(1, 1 / 60));
    console.log(`LIM INN (${name}):`, ok);
    const fr = await pg.evaluate(async () => {
      const S = await import('/build_c3smooth_logic.js?r342'), g = window.__game, B = g.bld, R = g.renderer, real = R.render, out = [], shots = [];
      let t = performance.now(), ev0 = g.evLog.length, last = '', want = [];
      const cv = document.querySelector('#build canvas') || [...document.querySelectorAll('canvas')].find((c) => c !== R.domElement);
      const grab = (i, act) => {   // ett bilde til filmstripa: 3D-filmen med byggeskjermen (2D-laget) oppå, skalert ned
        real.call(R, g.scene, g.camera); const W = 260, H = Math.round(W * R.domElement.height / R.domElement.width), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
        x.drawImage(R.domElement, 0, 0, W, H); if (cv && cv.width) x.drawImage(cv, 0, 0, W, H);
        x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, H - 22, W, 22); x.fillStyle = '#ffd23f'; x.font = '700 13px system-ui'; x.fillText(`${act} · bilde ${i}`, 6, H - 7); shots.push(c.toDataURL('image/png'));
      };
      B.startTry();
      let idle = 0;
      for (let i = 0; i < 60 * 60 && idle < 60; i++) {
        t += 1000 / 60; R.render = () => {};
        const t0 = performance.now(); try { g.render(t, 1 / 60); } finally { R.render = real; } const ms = performance.now() - t0;
        const ev = g.evLog.slice(ev0).map((e) => e.type + ': ' + String(e.detail || '').slice(0, 90)); ev0 = g.evLog.length;
        const d = B.deck?.(), act = d ? d.act : null;
        let u3 = null, u2 = null;
        try {
          const fig = B.world?.fig?.(), obs = B.c3obs?.(), hp = g.hero.root.position;
          if (fig && g.hero.root.visible && obs && obs.length) { const gr = S.groundAt(hp.x, hp.z, hp.y, obs); if (gr !== null) u3 = +(gr - hp.y).toFixed(3); }
          const d2 = B.brk?.(); if (B.running && d2 && d2.under2d != null) u2 = +d2.under2d.toFixed(3);
        } catch (e) { /* ok */ }
        if (act && act !== last && /leap|hang|climb|pull|fall|crouch/.test(act) && shots.length < 14) want.push(i, i + 5, i + 10);
        last = act;
        if (want.includes(i) && shots.length < 14) grab(i, act || '');
        out.push({ i, js: +ms.toFixed(1), act, l: d && d.last ? [+d.last.u.toFixed(2), +d.last.feet.toFixed(2), +d.last.vy.toFixed(1), d.last.supported ? 1 : 0, d.ground == null ? null : +d.ground.toFixed(2), d.scan ? JSON.stringify(d.scan).replace(/(\d\.\d\d)\d+/g, '$1') : ''] : null, u3, u2, run: !!B.running, ev: ev.filter((e) => /R342|brudd|knakk|revnet|brakk|prøve/.test(e)) });
        idle = B.running || B.cine3d?.().on ? 0 : idle + 1;
      }
      return { out, shots, stats: B.deck?.()?.stats || null };
    });
    runs.push({ name, ...fr });
  }
  // filmstripe: alle bildene fra begge byggene på én rad per bygg
  if (shotDir) {
    fs.mkdirSync(shotDir, { recursive: true });
    const strip = await pg.evaluate(async (rows) => {
      const load = (u) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = u; });
      const ims = await Promise.all(rows.map((r) => Promise.all(r.map(load)))), w = 260, h = Math.max(1, ...ims.flat().map((i) => i.height)), n = Math.max(1, ...ims.map((r) => r.length));
      const c = document.createElement('canvas'); c.width = w * n; c.height = h * ims.length; const x = c.getContext('2d'); x.fillStyle = '#222'; x.fillRect(0, 0, c.width, c.height);
      ims.forEach((r, j) => r.forEach((im, k) => x.drawImage(im, k * w, j * h))); return c.toDataURL('image/png');
    }, runs.map((r) => r.shots));
    fs.writeFileSync(path.join(shotDir, 'r342_filmstripe.png'), Buffer.from(strip.split(',')[1], 'base64'));
    await pg.screenshot({ path: path.join(shotDir, 'r342_etter.png'), timeout: 90000 });
  }
  const logs = await pg.evaluate(() => window.__game.evLog.filter((e) => /R342/.test(e.detail || '')).map((e) => e.detail));
  await ctx.close(); await b.close(); srv.close();
  const bad = [], res = [];
  for (const r of runs) {
    const f = r.out, u3 = f.filter((x) => x.u3 != null && x.u3 > 0.02), u2 = f.filter((x) => x.u2 != null && x.u2 > 0.02), js50 = f.filter((x) => x.js > 50).length;
    const acts = {}; for (const x of f) if (x.act) acts[x.act] = (acts[x.act] || 0) + 1;
    const s = { name: r.name, frames: f.length, stats: r.stats, acts, feetUnder3d: u3.length, feetUnder3dMax: Math.max(0, ...u3.map((x) => x.u3)), feetUnder2d: u2.length, feetUnder2dMax: Math.max(0, ...u2.map((x) => x.u2)),
      checked3d: f.filter((x) => x.u3 != null).length, checked2d: f.filter((x) => x.u2 != null).length, js50, jsWorst: Math.max(0, ...f.filter((x) => x.i > 0).map((x) => x.js)), jsStart: f[0]?.js, shots: r.shots.length, events: f.flatMap((x) => x.ev).slice(0, 40) };
    res.push(s); console.log(JSON.stringify(s, null, 1));
    if (u3.length) bad.push(`${r.name}: ${u3.length} bilder med føttene til 3D-tiny under dekket`);
    if (u2.length) bad.push(`${r.name}: ${u2.length} bilder med føttene til 2D-tiny under dekket`);
    if (js50) bad.push(`${r.name}: ${js50} bilder over 50 ms JS`);
  }
  const tot = (k) => runs.reduce((a, r) => a + ((r.stats && r.stats[k]) || 0), 0);
  if (!tot('leap')) bad.push('ingen hopp over en sprekk');
  if (!tot('grab')) bad.push('ingen grep i en kant');
  for (const l of logs) console.log('   logg:', l);
  if (errs.length) bad.push('konsoll: ' + errs.slice(0, 3).join(' | '));
  if (outFile) fs.writeFileSync(outFile, JSON.stringify({ res, runs: runs.map((r) => ({ name: r.name, stats: r.stats, out: r.out })) }, null, 1));
  for (const m of bad) console.log('FEIL', m);
  console.log(bad.length ? 'r342: FEILET' : 'r342: ok');
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('r342: FEILET', e.message); process.exit(1); });
