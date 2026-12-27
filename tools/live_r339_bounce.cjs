// R339: broen blir stående i verden, og tiny hopper tilbake når den ryker. Playwright iPhone 14 i Byggeskolen (Bygglab sted 1):
// (1) bygg broen og PRØV (ekte simulering) → broen står i 3D-verdenen etter at byggeskjermen lukkes,
// (2) tiny går over den med stikka (touch-stikka i spillet, ingen taster),
// (3) med svært lav stivhet (admin) ryker broen under ham i verdenen: han hopper tilbake til kanten han kom fra, og broen er hel igjen,
// (4) broen er der fortsatt etter ◀ ▶ til et annet sted og tilbake i samme økt.
// Uten GPU (swiftshader ~1 fps) måles ikke ekte bildefrekvens; ekte følelse testes på iPhone.
// node tools/live_r339_bounce.cjs [bildemappe]   (NODE_PATH=$(npm root -g)). Exit 1 ved feil eller konsollfeil.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.ROOT || path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const SITE = process.env.R339_SITE || 'lab1';
(async () => {
  const out = process.argv[2] || '/tmp'; fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
  await pg.addInitScript(() => { try { for (const [k, v] of [['tlm.intro', 0], ['tlm.introsweep', false], ['tlm.story', false], ['tlm.muted', true], ['tlm.buildlive', true], ['tlm.buildlivestiff', 3], ['tlm.skole', { opened: true, card: 'skipped', done: false }]]) localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ok */ } });
  await pg.goto(`http://localhost:${port}/?level=bygglab`);
  await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.LEVEL.lab, null, { timeout: 180000 });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const run = (n) => pg.evaluate((n) => { const G = window.__game; for (let i = 0; i < n; i++) { G.tick(1, 1 / 60); G.bld.update(1 / 60, true); } }, n);
  const side = (on) => pg.evaluate((on) => { const c = window.__game.cam; if (on) { window.__camK = { yaw: c.yaw, pitch: c.pitch, dist: c.dist }; c.yaw = 0; c.pitch = 0.32; c.dist = c.cur = 16; } else if (window.__camK) Object.assign(c, window.__camK); window.__markDrag?.(); }, on);   // sidevisning, så broen synes på bildet
  const shot = async (n) => { await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await pg.screenshot({ path: `${out}/r339_${n}.png` }); };
  await run(30);
  // 1) bygg og PRØV
  const r1 = await pg.evaluate(async (site) => {
    const G = window.__game, B = G.bld; for (let i = 0; i < 20 && B.siteId !== site; i++) B.lab.go(1);
    const placed = B.placeRef(site) || (B.showMe ? B.showMe('kode') : false);
    return { site: B.siteId, placed, open: B.active };
  }, SITE);
  console.log('bygg:', JSON.stringify(r1));
  await shot('1_bygget');
  await pg.evaluate(() => window.__game.bld.startTry());
  for (let i = 0, still = 0; i < 400 && still < 10; i++) { await pg.waitForTimeout(200); const st = await pg.evaluate(() => ({ r: window.__game.bld.running, s: window.__game.bld.result?.state })); still = !st.r && st.s !== 'run' ? still + 1 : 0; }
  const res = await pg.evaluate(() => window.__game.bld.result);
  ok('PRØV klarer det', res && res.state === 'won', JSON.stringify(res));
  await pg.evaluate(() => { const B = window.__game.bld; if (B.running) B.stopTry(); B.close(); }); await run(10);
  const nb = await pg.evaluate((s) => window.__game.LEVEL.boxes.filter((q) => q.built === s).length, SITE);
  ok('broen står i 3D-verdenen etter PRØV', nb > 0, `${nb} flater`);
  await shot('2_broen_i_verden');
  // 2) gå over med stikka: stå på kanten før broen, stikka mot broen
  const geo = await pg.evaluate((s) => {
    const G = window.__game, P = G.player, bx = G.LEVEL.boxes.filter((q) => q.built === s && !q.beam);
    const x0 = Math.min(...bx.map((q) => q.min[0])), x1 = Math.max(...bx.map((q) => q.max[0])), top = Math.max(...bx.map((q) => q.max[1])), z = (bx[0].min[2] + bx[0].max[2]) / 2;
    return { x0, x1, top, z, px: P.x, py: P.y, pz: P.z, ground: P.onGround, gb: P.groundBox?.id || null };
  }, SITE);
  console.log('bro:', JSON.stringify(geo));
  const walk = async (dir, frames, stopWhen) => pg.evaluate(async ([dir, frames, stopWhen, s]) => {
    const G = window.__game, P = G.player, T = G.touch, cam = G.cam; const seen = new Set(); let onB = 0, maxX = -1e9, minX = 1e9;
    for (let i = 0; i < frames; i++) {
      // stikka: skjermretning slik at figuren går langs +x/−x i verden uansett kameraet (kameraets høyre-vektor)
      const yaw = cam.yaw ?? 0; T.x = dir * Math.cos(yaw); T.y = -dir * Math.sin(yaw); G.tick(1, 1 / 60); G.bld.update(1 / 60, true);
      if (P.onGround && P.groundBox?.built === s) onB++;
      maxX = Math.max(maxX, P.x); minX = Math.min(minX, P.x); if (G.bld.bounce()) seen.add('hopp');
      if (stopWhen === 'mid' && onB > 20 && Math.abs(P.x - (window.__mid ?? 0)) < 0.6) break;
    }
    T.x = 0; T.y = 0; return { x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), onB, maxX: +maxX.toFixed(2), minX: +minX.toFixed(2), gb: P.onGround ? P.groundBox?.id || 'grunn' : 'lufta', hop: [...seen] };
  }, [dir, frames, stopWhen, SITE]);
  // sett tiny på sokkelen før broen (venstre side), med ansiktet mot broen
  await pg.evaluate((g) => { const P = window.__game.player; P.x = g.x0 - 1.2; P.z = g.z; P.y = g.top + 1; P.vx = P.vy = P.vz = 0; window.__mid = (g.x0 + g.x1) / 2; }, geo);
  await run(40);
  const start = await pg.evaluate(() => { const P = window.__game.player; return { x: P.x, y: P.y, gb: P.groundBox?.id || null, built: P.groundBox?.built || null, ground: P.onGround }; });
  console.log('start:', JSON.stringify(start));
  ok('tiny står på fast grunn ved kanten før broen', start.ground && !start.built, JSON.stringify(start));
  // finn stikkeretningen som går mot broen (+x)
  let w1 = await walk(1, 25, null); let dir = 1;
  if (w1.x < start.x) { dir = -1; await pg.evaluate((g) => { const P = window.__game.player; P.x = g.x0 - 1.2; P.y = g.top + 1; P.vx = P.vy = P.vz = 0; }, geo); await run(30); }
  const w2 = await walk(dir, 600, null);
  console.log('gange:', JSON.stringify(w2));
  ok('tiny går over broen med stikka', w2.onB > 20 && w2.maxX > geo.x1 - 0.3, JSON.stringify(w2));
  await shot('3_over_broen');
  // 3) brudd: stivhet ned (admin), gå ut på broen, broen ryker, tiny hopper tilbake og broen er hel
  await pg.evaluate((g) => { localStorage.setItem('tlm.buildlivestiff', '0.1'); const P = window.__game.player; P.x = g.x0 - 1.2; P.z = g.z; P.y = g.top + 1; P.vx = P.vy = P.vz = 0; }, geo);
  const nb2 = await pg.evaluate((s) => window.__game.LEVEL.boxes.filter((q) => q.built === s).length, SITE);
  ok('broen står i verden etter at tiny har gått av den', nb2 === nb, `${nb2} flater`);
  const before = await pg.evaluate((s) => JSON.stringify(window.__game.LEVEL.boxes.filter((q) => q.built === s).map((q) => [q.id, ...q.min.map((v) => +v.toFixed(3)), ...q.max.map((v) => +v.toFixed(3))]).sort()), SITE);
  await pg.evaluate((g) => { const P = window.__game.player; P.x = g.x0 - 1.2; P.z = g.z; P.y = g.top + 1; P.vx = P.vy = P.vz = 0; }, geo); await run(40);
  const edge = await pg.evaluate(() => { const P = window.__game.player; return { x: +P.x.toFixed(2), y: +P.y.toFixed(2) }; });
  await side(true);
  const r3a = await pg.evaluate(async ([dir, s]) => {
    const G = window.__game, P = G.player, T = G.touch, B = G.bld, st = window.__r3 = { hop: null, frames: [], onB: 0, broke: -1, landed: -1, soft: false, i: 0, shotMid: false };
    for (; st.i < 900; st.i++) {
      const i = st.i;
      if (!st.soft && P.onGround && P.groundBox?.built === s && Math.abs(P.x - window.__mid) < 0.5) { st.soft = true; window.__paused = true; return 'midt'; }   // midt på broen: bilde, så stivheten ned (admin), så ryker den
      const yaw = G.cam.yaw ?? 0; T.x = st.hop ? 0 : dir * Math.cos(yaw); T.y = st.hop ? 0 : -dir * Math.sin(yaw); G.tick(1, 1 / 60); B.update(1 / 60, true);
      if (P.onGround && P.groundBox?.built === s) st.onB++;
    }
    return 'ingen midte';
  }, [dir, SITE]);
  console.log('fase:', r3a);
  await pg.evaluate(() => { window.__game.touch.x = 0; window.__game.touch.y = 0; });
  await shot('3b_midt_paa_broen'); await pg.evaluate(() => { window.__game.setOpt('buildlivestiff', 0.1); window.__paused = false; });
  const stepTo = (until) => pg.evaluate(async ([dir, s, until]) => {
    const G = window.__game, P = G.player, T = G.touch, B = G.bld, st = window.__r3; if (st.frames.length) st.frames.push(null);   // skjermbildet (ekte bilder imellom) brytes ut av målingen
    for (; st.i < 1800; st.i++) {
      const i = st.i;
      const yaw = G.cam.yaw ?? 0; T.x = st.hop ? 0 : dir * Math.cos(yaw); T.y = st.hop ? 0 : -dir * Math.sin(yaw); G.tick(1, 1 / 60); B.update(1 / 60, true);
      if (P.onGround && P.groundBox?.built === s) st.onB++;
      const h = B.bounce(); if (h && !st.hop) { st.hop = h; st.broke = i; }
      if (st.hop) st.frames.push([+P.x.toFixed(3), +P.y.toFixed(3)]);
      if (st.hop && !h && st.landed < 0) st.landed = i;
      if (until === 'hop' && st.hop && st.frames.length >= 14) { st.i++; window.__paused = true; break; }
      if (until === 'end' && st.landed >= 0 && i > st.landed + 40) break;
    }
    T.x = 0; T.y = 0;
    if (until !== 'end') return null;
    G.setOpt('buildlivestiff', 3);
    let maxStep = 0; const f = st.frames; for (let i = 1; i < f.length; i++) if (f[i] && f[i - 1]) maxStep = Math.max(maxStep, Math.hypot(f[i][0] - f[i - 1][0], f[i][1] - f[i - 1][1]));
    return { hop: st.hop, broke: st.broke, landed: st.landed, onB: st.onB, n: f.filter(Boolean).length, maxStep: +maxStep.toFixed(3), x: +P.x.toFixed(2), y: +P.y.toFixed(2), ground: P.onGround, gbBuilt: P.groundBox?.built || null, ev: G.evLog.filter((e) => /R339|live-vekt: brudd/.test(String(e.detail))).map((e) => String(e.detail).slice(0, 140)) };
  }, [dir, SITE, until]);
  await stepTo('hop'); await shot('3c_hopper_tilbake'); await pg.evaluate(() => { window.__paused = false; });
  const r3 = await stepTo('end');
  console.log('brudd:', JSON.stringify(r3));
  const after = await pg.evaluate((s) => JSON.stringify(window.__game.LEVEL.boxes.filter((q) => q.built === s).map((q) => [q.id, ...q.min.map((v) => +v.toFixed(3)), ...q.max.map((v) => +v.toFixed(3))]).sort()), SITE);
  ok('broen ryker under tiny i verden og han hopper', !!r3.hop && r3.broke >= 0, JSON.stringify(r3.hop));
  ok('tiny lander på kanten han kom fra (fast grunn, ikke bygget)', r3.landed > 0 && r3.ground && !r3.gbBuilt && Math.abs(r3.x - edge.x) < 1.6 && Math.abs(r3.y - edge.y) < 0.2, `${r3.x},${r3.y} kant ${edge.x},${edge.y}`);
  ok('hoppet er jevnt (største flytt per bilde < 0,5)', r3.maxStep < 0.5, String(r3.maxStep));
  ok('broen er hel igjen (samme flater som før han gikk)', after === before, after.length + ' / ' + before.length);
  ok('logget med logEv (R339)', r3.ev.some((e) => /R339 brudd i verden/.test(e)) && r3.ev.some((e) => /R339 tiny landet/.test(e)));
  await shot('4_tilbake_paa_kanten'); await side(false);
  // 4) ◀ ▶: til et annet sted og tilbake, broen står der fortsatt
  const r4 = await pg.evaluate(async (s) => { const G = window.__game, B = G.bld; B.open(s, { force: true }); for (let i = 0; i < 3; i++) G.tick(1, 1 / 60); B.lab.go(1); G.tick(3, 1 / 60); const other = B.siteId; B.lab.go(-1); G.tick(3, 1 / 60); const back = B.siteId; B.close(); for (let i = 0; i < 10; i++) { G.tick(1, 1 / 60); B.update(1 / 60, true); } return { other, back, n: G.LEVEL.boxes.filter((q) => q.built === s).length }; }, SITE);
  ok('broen står der fortsatt etter ▶ og ◀ i samme økt', r4.n === nb && r4.back === SITE, JSON.stringify(r4));
  await shot('5_etter_steder');
  ok('ingen konsollfeil', !errs.length, errs.join(' | ').slice(0, 400));
  await b.close(); srv.close(); process.exitCode = bad ? 1 : 0; console.log(bad ? `${bad} feil` : 'R339 live: alt ok');
})();
