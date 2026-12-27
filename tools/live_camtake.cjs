// R338: spilleren tar over filmkameraet. Playwright iPhone 14 i Byggeskolen (Bygglab), ekte berøring (PointerEvent) på byggeskjermen:
//  A) BETA 2 (sted 16) med Bygg i verden og 3D-filmen (R327): drag midt på skjermen under PRØV → filmen stopper resten av prøven og sekkrundene,
//     klyp i sekkrunden zoomer fortsatt; neste PRØV → filmen igjen.
//  B) Sted 5 i byggeskjermen (2D-filmkameraet, R300): samme med drag og klyp; bildet står der spilleren satte det.
// node tools/live_camtake.cjs <utmappe>   (NODE_PATH=$(npm root -g)). Ingen GPU her (swiftshader): ingen fps-krav; følelsen testes på iPhone.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.ROOT || path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const CODE16 = 'TLM1.WzIsImxhYjE2IixbWy01MjUwLDBdLFstMzUwMCwwXSxbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzM1MDAsMF0sWzUyNTAsMF0sWy01MjUwLDM1MDBdLFstMTc1MCwzNTAwXSxbMTc1MCwzNTAwXSxbNTI1MCwzNTAwXV0sW1swLDIsMF0sWzIsMywwXSxbMyw0LDBdLFs0LDUsMF0sWzUsNiwwXSxbNiw3LDBdLFs3LDgsMF0sWzgsMSwwXSxbOSwxMCwwXSxbMTAsMTEsMF0sWzExLDEyLDBdLFswLDksMF0sWzMsOSwwXSxbMywxMCwwXSxbNSwxMCwwXSxbNSwxMSwwXSxbNywxMSwwXSxbNywxMiwwXSxbMSwxMiwwXV1d.213qy8';
(async () => {
  const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const errs = [];
  async function page(world) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
    await pg.addInitScript((world) => { try { const fails = {}; for (let i = 1; i <= 16; i++) fails['lab' + i] = 3; for (const [k, v] of Object.entries({ 'tlm.buildinworld': String(world), 'tlm.buildhero3d': 'true', 'tlm.buildcine': 'true', 'tlm.buildux': 'true', 'tlm.buildall': 'true', 'tlm.labfails': JSON.stringify(fails), 'tlm.resq': 'low', 'tlm.gridlock': 'false', 'tlm.gridguide': 'false', 'tlm.gridstage': 'false', 'tlm.intro': '0', 'tlm.introsweep': 'false', 'tlm.story': 'false', 'tlm.skole': JSON.stringify({ opened: true, card: 'skipped', done: false }) })) localStorage.setItem(k, v); } catch (e) { /* ok */ } }, world);
    return { ctx, pg };
  }
  // ekte berøring på lerretet: ett drag (én finger) eller et klyp (to fingre) midt på skjermen, utenom SAKTE/FORT-kantene
  const touch = (pg, kind, id0 = 20) => pg.evaluate(([kind, id0]) => {
    const cv = document.querySelector('#bld canvas'), r = cv.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.45, B = window.__game.bld;
    const ev = (t, id, x, y, tgt) => tgt.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', isPrimary: id === id0, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    if (kind === 'dra') { ev('pointerdown', id0, x, y, cv); for (let i = 1; i <= 6; i++) { ev('pointermove', id0, x + i * 12, y + i * 3, window); B.update(1 / 60); } ev('pointerup', id0, x + 72, y + 18, window); }
    else { ev('pointerdown', id0, x - 40, y, cv); ev('pointerdown', id0 + 1, x + 40, y, cv); for (let i = 1; i <= 6; i++) { ev('pointermove', id0, x - 40 - i * 10, y, window); ev('pointermove', id0 + 1, x + 40 + i * 10, y, window); B.update(1 / 60); } ev('pointerup', id0 + 1, x + 100, y, window); ev('pointerup', id0, x - 100, y, window); }
    B.update(1 / 60); return { ct: B.camtake(), c3: B.cine3d() };
  }, [kind, id0]);
  const run = (pg, n) => pg.evaluate((n) => { const B = window.__game.bld; for (let i = 0; i < n && B.running; i++) B.update(1 / 60); return { ct: B.camtake(), c3: B.cine3d(), running: B.running }; }, n);
  const raf = (pg, n = 3) => pg.evaluate((n) => new Promise((ok) => { let i = 0; const f = () => (++i >= n ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  const ready = async (pg, id) => {
    await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=${id}`);
    await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
    await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
    await pg.evaluate((id) => { const g = window.__game; if (!g.bld.active || g.bld.siteId !== id) g.bld.open(id, { force: true }); g.tick(4, 1 / 60); }, id);
    for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
  };

  // ---------- A) BETA 2, 3D-filmen ----------
  {
    const { ctx, pg } = await page(true);
    await ready(pg, 'lab16');
    ok('A: BETA 2 (sted 16) i verden', await pg.evaluate(() => window.__game.bld.siteId === 'lab16' && window.__game.bld.world.on));
    ok('A: fasiten lagt ut', await pg.evaluate((c) => window.__game.bld.importText(c), CODE16) !== false);
    ok('A: PRØV', await pg.evaluate(() => window.__game.bld.startTry()));
    let s = await run(pg, 100);
    ok('A: 3D-filmen styrer før overtakelsen', s.c3.active && !s.c3.taken && s.c3.cam?.shot !== 'spiller', `${s.c3.cam?.shot}`);
    await raf(pg, 2); await pg.screenshot({ path: path.join(out, 'r338_a1_film.png') });
    s = await touch(pg, 'dra');
    ok('A: drag tar over (3D)', s.c3.taken === 'dra' && s.ct.taken === 'dra' && s.c3.cam?.shot === 'spiller', JSON.stringify({ c3: s.c3.taken, ct: s.ct.taken, shot: s.c3.cam?.shot }));
    const tip = await pg.evaluate(() => [...document.querySelectorAll('.toast,#toast,[class*=toast]')].map((e) => e.textContent).join(' | '));
    ok('A: hjelpeteksten første gang nevner fingrene', /finger/.test(tip), tip.slice(0, 160));
    await raf(pg, 2); await pg.screenshot({ path: path.join(out, 'r338_a2_tatt_over.png') });
    // resten av prøven og sekkrundene: alle bilder er spillerens, og et klyp i sekkrunden zoomer fortsatt
    const rounds = await pg.evaluate(() => { const B = window.__game.bld, seen = new Set(); let n = 0, sack = 0; while (n < 60 * 150 && B.running) { B.update(1 / 60); n++; const c = B.cine3d(); if (c.cam && c.cam.phase === 'run') seen.add(c.cam.shot); if (B.camtake().rounds > sack) sack = B.camtake().rounds; if (sack >= 1 && !window.__pinched && c.active) return { n, seen: [...seen], sack, mid: true }; } return { n, seen: [...seen], sack, mid: false }; });
    ok('A: sekkrunde nådd, filmen styrer fortsatt ikke', rounds.sack >= 1 && rounds.seen.every((q) => q === 'spiller'), JSON.stringify(rounds));
    if (rounds.mid) {
      const d0 = await pg.evaluate(() => { const c = window.__game.bld.cine3d().cam; return c ? Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]) : 0; });
      await touch(pg, 'klyp', 40); await run(pg, 40);
      const d1 = await pg.evaluate(() => { const c = window.__game.bld.cine3d().cam; return c ? Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]) : 0; });
      ok('A: klyp i sekkrunden zoomer (spilleren styrer fortsatt)', d1 > 0 && d1 < d0 - 0.2, `${d0.toFixed(2)} → ${d1.toFixed(2)}`);
      await raf(pg, 2); await pg.screenshot({ path: path.join(out, 'r338_a3_sekkrunde.png') });
    }
    const end = await pg.evaluate(() => { const B = window.__game.bld, seen = new Set(); let n = 0; while (n < 60 * 150 && (B.running || B.cine3d().on)) { B.update(1 / 60); n++; const c = B.cine3d(); if (c.cam && c.cam.phase === 'run') seen.add(c.cam.shot); } return { seen: [...seen], on: B.cine3d().on, running: B.running }; });
    ok('A: resten av prøven styrt av spilleren, så tilbake til byggeskjermen', end.seen.every((q) => q === 'spiller') && !end.on && !end.running, JSON.stringify(end));
    ok('A: neste PRØV', await pg.evaluate(() => window.__game.bld.startTry()));
    s = await run(pg, 240);
    const shots2 = await pg.evaluate(() => { const B = window.__game.bld, seen = new Set(); for (let i = 0; i < 240 && B.running; i++) { B.update(1 / 60); const c = B.cine3d(); if (c.cam) seen.add(c.cam.shot); } return [...seen]; });
    ok('A: neste PRØV: filmkameraet starter igjen', s.ct.taken === null && !s.c3.taken && shots2.length >= 2 && !shots2.includes('spiller'), JSON.stringify({ taken: s.ct.taken, shots2 }));
    await raf(pg, 2); await pg.screenshot({ path: path.join(out, 'r338_a4_neste_prov.png') });
    const logs = await pg.evaluate(() => window.__game.evLog.filter((e) => /^R338/.test(e.detail || '')).map((e) => e.detail));
    for (const l of logs) console.log('   logg:', l);
    ok('A: logget («filmkamera tatt over» og «på igjen»)', logs.some((l) => /filmkamera tatt over lab16 \(dra, 3D-film\)/.test(l)) && logs.some((l) => /filmkamera på igjen lab16/.test(l)));
    await ctx.close();
  }

  // ---------- B) sted 5 i byggeskjermen, 2D-filmkameraet ----------
  {
    const { ctx, pg } = await page(false);
    await ready(pg, process.env.CT_SITE || 'lab5');
    const id = await pg.evaluate(() => window.__game.bld.siteId);
    // VIS LØSNING + LEGG TIL NESTE BIT til broen er ferdig
    if (await pg.locator('#bld .lhint.on').count()) await pg.locator('#bld .lhint.on').first().evaluate((e) => e.click());
    for (let k = 0; k < 40 && (await pg.locator('#bld .lhpc.on').count()); k++) { await pg.locator('#bld .lhpc.on').first().evaluate((e) => e.click()); await pg.evaluate(() => window.__game.bld.update(1 / 60)); }
    ok(`B: ${id}: PRØV`, await pg.evaluate(() => window.__game.bld.startTry()));
    let s = await run(pg, 90);
    ok('B: 2D-filmkameraet styrer', !!s.ct.cam2 && !s.ct.cam2.taken && !s.c3.on, JSON.stringify(s.ct.cam2));
    const n0 = s.ct.cam2?.list.length || 0;
    s = await touch(pg, 'dra');
    ok('B: drag tar over (2D)', s.ct.taken === 'dra' && s.ct.cam2?.taken === 'dra', JSON.stringify({ ct: s.ct.taken, cam2: s.ct.cam2?.taken }));
    const v0 = s.ct.view;
    s = await run(pg, 60);
    ok('B: bildet står der spilleren satte det', s.ct.view && Math.abs(s.ct.view.cu - v0.cu) < 1e-6 && Math.abs(s.ct.view.scale - v0.scale) < 1e-6, `${JSON.stringify(v0)} → ${JSON.stringify(s.ct.view)}`);
    await raf(pg, 2); await pg.screenshot({ path: path.join(out, 'r338_b1_tatt_over.png') });
    s = await touch(pg, 'klyp', 50);
    ok('B: klyp zoomer fortsatt', s.ct.view.scale > v0.scale * 1.05, `${v0.scale.toFixed(1)} → ${s.ct.view.scale.toFixed(1)}`);
    const v1 = s.ct.view;
    const end = await pg.evaluate(() => { const B = window.__game.bld; let n = 0, sack = 0, lists = 0; while (n < 60 * 150 && B.running) { B.update(1 / 60); n++; const t = B.camtake(); sack = Math.max(sack, t.rounds); if (t.cam2 && !t.cam2.taken) lists++; } return { n, sack, lists, ct: B.camtake() }; });
    ok('B: resten av prøven (og sekkrundene) styrt av spilleren', end.lists === 0 && Math.abs(end.ct.view.scale - v1.scale) < 1e-6 && Math.abs(end.ct.view.cu - v1.cu) < 1e-6, JSON.stringify({ sack: end.sack, lists: end.lists, view: end.ct.view }));
    ok('B: neste PRØV', await pg.evaluate(() => window.__game.bld.startTry()));
    s = await run(pg, 200);
    ok('B: neste PRØV: filmkameraet starter igjen', s.ct.taken === null && s.ct.cam2 && !s.ct.cam2.taken && s.ct.cam2.list.length >= 2, JSON.stringify({ taken: s.ct.taken, cam2: s.ct.cam2 }));
    await raf(pg, 2); await pg.screenshot({ path: path.join(out, 'r338_b2_neste_prov.png') });
    const logs = await pg.evaluate(() => window.__game.evLog.filter((e) => /^R338/.test(e.detail || '')).map((e) => e.detail));
    for (const l of logs) console.log('   logg:', l);
    ok('B: logget', logs.some((l) => /filmkamera tatt over .* \(dra, filmkamera i byggeskjermen\)/.test(l)) && logs.some((l) => /filmkamera på igjen/.test(l)));
    console.log(`   (filmbilder før overtakelsen: ${n0})`);
    await ctx.close();
  }
  ok('ingen konsollfeil', errs.length === 0, errs.join(' | ').slice(0, 300));
  await b.close(); srv.close(); process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.error('FEIL', e.message); process.exit(1); });
