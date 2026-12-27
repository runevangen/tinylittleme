// R327: 3D-filmkamera i PRØV, Playwright iPhone 14 i BETA 2 (Byggeskolen sted 16) med fasiten og Bygg i verden.
// node tools/live_cine3d.cjs <utmappe>   (NODE_PATH=$(npm root -g)). Trykker PRØV, lar prøven gå og tar et skjermbilde hver gang filmkameraet
// har byttet til et nytt bilde (krever minst tre ulike 3D-bilder; fire før R347 ga færre og roligere bytter), sjekker at byggeskjermens tegning toner ut og knappene (STOPP …) blir,
// ingen nye shaderprogram etter forvarmingen, at et drag på skjermen tar over kameraet, og at bildet går tilbake til byggeskjermen etterpå.
// R328: hvert bilde skal se tiny (fri siktlinje mot hode og bryst, ingen bygd del som fyller bildet foran ham), og ingen bil i 3D (Tung sekk er tiny med sekk).
// Ingen GPU her (swiftshader): ingen fps-krav; ekte fps og følelse testes på iPhone.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const CODE = 'TLM1.WzIsImxhYjE2IixbWy01MjUwLDBdLFstMzUwMCwwXSxbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzM1MDAsMF0sWzUyNTAsMF0sWy01MjUwLDM1MDBdLFstMTc1MCwzNTAwXSxbMTc1MCwzNTAwXSxbNTI1MCwzNTAwXV0sW1swLDIsMF0sWzIsMywwXSxbMyw0LDBdLFs0LDUsMF0sWzUsNiwwXSxbNiw3LDBdLFs3LDgsMF0sWzgsMSwwXSxbOSwxMCwwXSxbMTAsMTEsMF0sWzExLDEyLDBdLFswLDksMF0sWzMsOSwwXSxbMywxMCwwXSxbNSwxMCwwXSxbNSwxMSwwXSxbNywxMSwwXSxbNywxMiwwXSxbMSwxMiwwXV1d.213qy8';
(async () => {
  const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
  await pg.addInitScript((mode) => { try { if (mode) localStorage.setItem('tlm.buildcine3d', JSON.stringify(mode)); for (const [k, v] of Object.entries({ 'tlm.buildinworld': 'true', 'tlm.buildhero3d': 'true', 'tlm.buildcine': 'true', 'tlm.buildux': 'true', 'tlm.resq': 'low', 'tlm.gridlock': 'false', 'tlm.gridguide': 'false', 'tlm.intro': '0', 'tlm.introsweep': 'false', 'tlm.story': 'false', 'tlm.skole': JSON.stringify({ opened: true, card: 'skipped', done: false }) })) localStorage.setItem(k, v); } catch (e) { /* ok */ } }, process.env.C3_MODE || '');
  await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab16`);
  await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
  await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
  const raf = (n = 3) => pg.evaluate((n) => new Promise((ok) => { let i = 0; const f = () => (++i >= n ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  await pg.evaluate(() => { const g = window.__game; if (!g.bld.active) g.bld.open('lab16', { force: true }); g.tick(4, 1 / 60); });
  ok('BETA 2 (sted 16) åpnet i verden', await pg.evaluate(() => window.__game.bld.siteId === 'lab16' && window.__game.bld.world.on));
  ok('standard: 3D-filmkamera bare i BETA 2', await pg.evaluate(() => window.__game.bld.cine3d().mode === 'beta'));
  for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
  ok('fasiten lagt ut', await pg.evaluate((c) => window.__game.bld.importText(c), CODE) !== false);
  await raf(3); await pg.screenshot({ path: path.join(out, 'r327_0_byggeskjerm.png') });
  const p0 = await pg.evaluate(() => window.__game.renderer.info.programs.length);
  ok('PRØV', await pg.evaluate(() => window.__game.bld.startTry()));
  // inn-overgangen: halvveis og ferdig
  await pg.evaluate(() => { for (let k = 0; k < 8; k++) window.__game.bld.update(1 / 60); });
  const mid = await pg.evaluate(() => { const c = window.__game.bld.cine3d(); return { k: c.cam?.k, phase: c.phase, cls: document.getElementById('bld').classList.contains('c3') }; });
  ok('inn: bildet glir fra byggeskjermen', mid.phase === 'in' && mid.k > 0.02 && mid.k < 1 && mid.cls, JSON.stringify(mid));
  await pg.screenshot({ path: path.join(out, 'r327_1_inn.png') });
  const shots = [], seen = new Set(), sights = []; let last = '', steps = 0, info = null;
  while (steps < 60 * 40) {
    info = await pg.evaluate(() => { const B = window.__game.bld; let n = 0; for (; n < 600; n++) { B.update(1 / 60); const c = B.cine3d(); if (!c.active) break; if (c.cam && c.cam.phase === 'run' && !c.cam.sw && !c.taken) { const q = B.c3sight(); window.__c3n = (window.__c3n || 0) + 1; if (q && (!q.clear || !q.frame || q.cover > 0.3)) { window.__c3bad = (window.__c3bad || 0) + 1; (window.__c3badL ||= []).push(`${c.shot} ${q.clear}/${q.cover} cut=${c.cam.cut} fig ${q.fig.join(',')}`); } if (q && q.cars) window.__c3cars = (window.__c3cars || 0) + 1; } if (c.shot !== window.__c3cur) { window.__c3cur = c.shot; window.__c3t = 0; } else if (c.cam && !c.cam.sw && ++window.__c3t === 12 && c.shot !== window.__c3last) { window.__c3last = c.shot; break; } } const c = B.cine3d(); let png = ''; if (c.active) { const g = window.__game; g.render(performance.now(), 0); png = g.renderer.domElement.toDataURL('image/png'); } return { n, png, ...c, sight: B.c3sight(), hero: window.__game.hero.root.visible, cam: c.cam ? { k: c.cam.k, phase: c.cam.phase, pos: c.cam.pos.map((x) => +x.toFixed(2)) } : null, running: B.running }; });
    steps += info.n; if (!info.active) break;
    if (info.shot !== last) {
      last = info.shot; await raf(2);
      const f = path.join(out, `r327_shot${shots.length + 1}_${info.shot}.png`); await pg.screenshot({ path: f });   // hele skjermen med knappene (filmen går videre i ekte bilder)
      if (info.png) fs.writeFileSync(path.join(out, `r327_shot${shots.length + 1}_${info.shot}_3d.png`), Buffer.from(info.png.split(',')[1], 'base64'));   // 3D-bildet nøyaktig i det bildet ble valgt
      shots.push(info.shot); seen.add(info.shot);
      console.log(`   bilde ${shots.length}: ${info.shot} (kamera ${info.cam?.pos.join(', ')}, ${info.bits} biter i 3D-broen, R328: fri sikt ${info.sight?.clear}, i bildet ${info.sight?.frame}, dekket ${info.sight?.cover}, biler ${info.sight?.cars}, 3D-tiny ${info.hero})`);
      sights.push(info);
      if (seen.size >= 3 && shots.length >= 4) break;   // R347: færre bytter (bildene holdes lenger), så tre ulike bilder holder
    }
  }
  ok('minst tre ulike 3D-bilder i prøven (R347: færre, roligere bytter; før fire)', seen.size >= 3, [...shots].join(' → '));
  ok('aldri samme bilde to ganger på rad', shots.every((s, i) => !i || s !== shots[i - 1]));
  // R328: tiny synes i hvert bilde (fri siktlinje, ingen bjelke fyller bildet), 3D-tiny er med, og ingen bil står under ham
  ok('R328: hvert bilde ser tiny (fri sikt, inne i bildet, bygde deler dekker høyst 30 % foran ham)', sights.every((q) => q.sight && q.sight.clear && q.sight.frame && q.sight.cover <= 0.3), sights.map((q) => `${q.shot}:${q.sight?.clear}/${q.sight?.frame}/${q.sight?.cover}`).join(' '));
  ok('R328: ingen bil i 3D (Tung sekk er tiny med sekk), 3D-tiny synes', sights.every((q) => q.hero && q.sight && q.sight.cars === 0));
  const tot = await pg.evaluate(() => ({ n: window.__c3n || 0, bad: window.__c3bad || 0, cars: window.__c3cars || 0, list: (window.__c3badL || []).slice(0, 8) }));
  ok('R328: alle bilder i filmen (utenom sveip) har fri sikt til tiny og ingen bil', tot.n > 100 && tot.bad === 0 && tot.cars === 0, JSON.stringify(tot));
  const ui = await pg.evaluate(() => { const r = document.getElementById('bld'), cv = r.querySelector('canvas'), t = [...r.querySelectorAll('button')].find((b) => /STOPP/.test(b.textContent || '') && b.getBoundingClientRect().width > 0 && getComputedStyle(b).visibility !== 'hidden'); return { op: getComputedStyle(cv).opacity, tryVis: !!t, tryTxt: t?.textContent || '', bits: window.__game.bld.cine3d().bits, hero: window.__game.hero.root.visible }; });
  ok('byggeskjermens tegning er tonet ut, knappene blir', +ui.op < 0.05 && ui.tryVis, JSON.stringify(ui));
  ok('broen og 3D-tiny i 3D', ui.bits > 20 && ui.hero, JSON.stringify(ui));
  // spilleren tar over: drag med én finger midt på skjermen (ikke i SAKTE/FORT-kantene)
  const taken = await pg.evaluate(() => {
    const cv = document.querySelector('#bld canvas'), r = cv.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.45, B = window.__game.bld;
    const ev = (t, x, y, tgt) => tgt.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    ev('pointerdown', x, y, cv); for (let i = 1; i <= 6; i++) { ev('pointermove', x + i * 12, y + i * 3, window); B.update(1 / 60); } ev('pointerup', x + 72, y + 18, window);
    for (let i = 0; i < 30; i++) B.update(1 / 60); return B.cine3d();
  });
  ok('drag på skjermen: spilleren tar over, filmkameraet stopper', taken.taken === 'dra' && taken.cam?.phase === 'run', `${taken.taken} ${taken.cam?.phase}`);
  await raf(2); await pg.screenshot({ path: path.join(out, 'r327_tatt_over.png') });
  // resten av prøven (og sekkrundene) til den er ferdig, så tilbake
  const end = await pg.evaluate(() => { const B = window.__game.bld; let n = 0; while (n < 60 * 120 && (B.cine3d().on || B.running)) { B.update(1 / 60); n++; } return { n, c: B.cine3d(), cls: document.getElementById('bld').classList.contains('c3'), running: B.running }; });
  ok('etter prøven: tilbake til byggeskjermen', !end.c.on && !end.cls && !end.running, `${(end.n / 60).toFixed(1)} s`);
  await raf(3); await pg.screenshot({ path: path.join(out, 'r327_9_tilbake.png') });
  const p1 = await pg.evaluate(() => window.__game.renderer.info.programs.length);
  // R324-målingen: ingen NYE shaderprogram på grunn av filmen. En vanlig prøve (filmen av) i en ny side gir fasiten: det bygde i verden etter en vunnet prøve
  // (commitWorld, teksturerte deler) kompilerer ett program også uten R327; filmen skal ikke legge til flere.
  const ref = await (async () => {
    const c2 = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), q = await c2.newPage();
    await q.addInitScript(() => { try { for (const [k, v] of Object.entries({ 'tlm.buildcine3d': '"off"', 'tlm.buildinworld': 'true', 'tlm.buildhero3d': 'true', 'tlm.buildcine': 'true', 'tlm.buildux': 'true', 'tlm.resq': 'low', 'tlm.gridlock': 'false', 'tlm.gridguide': 'false', 'tlm.intro': '0', 'tlm.introsweep': 'false', 'tlm.story': 'false', 'tlm.skole': JSON.stringify({ opened: true, card: 'skipped', done: false }) })) localStorage.setItem(k, v); } catch (e) { /* ok */ } });
    await q.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab16`);
    await q.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
    await q.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
    await q.evaluate(() => { const g = window.__game; if (!g.bld.active) g.bld.open('lab16', { force: true }); g.tick(4, 1 / 60); });
    for (let i = 0; i < 6 && (await q.evaluate(() => window.__game.bld.bux?.handOn)); i++) await q.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
    await q.evaluate((c) => window.__game.bld.importText(c), CODE);
    const a = await q.evaluate(() => window.__game.renderer.info.programs.length); await q.evaluate(() => window.__game.bld.startTry());
    for (let i = 0; i < 40 && (await q.evaluate(() => window.__game.bld.running)); i++) { await q.evaluate(() => { for (let k = 0; k < 180; k++) window.__game.bld.update(1 / 60); }); await q.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))); }
    const z = await q.evaluate(() => window.__game.renderer.info.programs.length); await c2.close(); return z - a;
  })();
  ok('ingen nye shaderprogram på grunn av filmen (R324-målingen)', p1 - p0 <= ref, `med filmen ${p0} → ${p1}, vanlig prøve +${ref}`);
  if (p1 !== p0) console.log('   nye program:', await pg.evaluate((p0) => window.__game.renderer.info.programs.slice(p0).map((p) => p.name + ' ' + String(p.cacheKey).slice(0, 600)).join(' || '), p0));
  if (p1 !== p0) console.log('   shadere:', await pg.evaluate(() => window.__game.evLog.filter((e) => e.type === 'shadere' || /shader/i.test(e.detail || '')).slice(-6).map((e) => e.detail).join(' | ')));
  const logs = await pg.evaluate(() => window.__game.evLog.filter((e) => /^R327/.test(e.detail || '')).map((e) => e.detail));
  for (const l of logs) console.log('   logg:', l);
  for (const l of logs.filter((l) => /siktlinje/.test(l))) console.log('   R328:', l);
  ok('bildene logget per prøve', logs.some((l) => /^R327 3D-filmkamera lab16: [a-zæøå]+ → /.test(l)) && logs.some((l) => /spilleren tok over/.test(l)));
  ok('ingen konsollfeil', errs.length === 0, errs.join(' | ').slice(0, 300));
  await ctx.close(); await b.close(); srv.close(); process.exitCode = bad ? 1 : 0;
})();
