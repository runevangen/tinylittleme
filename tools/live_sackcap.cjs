// R351 (fra tester: Rune): si tidlig hvorfor tiny går runde på runde. Playwright iPhone 14 i Byggeskolen, BETA 2 (sted 16) med fasiten (holder alle sekkrundene):
//  A) Bygg i verden + 3D-filmen: bilde like etter PRØV (forklaringen før første runde) og ved første sekkrunde (overgangen «Holdt! … 1 av 3»).
//  B) Byggeskjermen i 2D (Bygg i verden av): samme to bilder.
//  C) Engelsk: teksten på engelsk med TRY.
// Sjekker at teksten står i DOM og synes (opasitet), at den ikke tar imot trykk, at den ligger innenfor skjermen og ikke dekker PRØV-knappen, logEv og ingen konsollfeil.
// node tools/live_sackcap.cjs <utmappe>   (NODE_PATH=$(npm root -g)). Ingen GPU her (swiftshader): ingen fps-krav.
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
  const raf = (pg, n = 3) => pg.evaluate((n) => new Promise((ok) => { let i = 0; const f = () => (++i >= n ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  async function one(tag, world, lang) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
    await pg.addInitScript(([world, lang]) => { try { const fails = {}; for (let i = 1; i <= 16; i++) fails['lab' + i] = 3; for (const [k, v] of Object.entries({ 'tlm.lang': JSON.stringify(lang), 'tlm.buildinworld': String(world), 'tlm.buildhero3d': 'true', 'tlm.buildcine': 'true', 'tlm.buildux': 'true', 'tlm.buildall': 'true', 'tlm.labfails': JSON.stringify(fails), 'tlm.resq': 'low', 'tlm.gridlock': 'false', 'tlm.gridguide': 'false', 'tlm.gridstage': 'false', 'tlm.intro': '0', 'tlm.introsweep': 'false', 'tlm.story': 'false', 'tlm.muted': 'true', 'tlm.skole': JSON.stringify({ opened: true, card: 'skipped', done: false }) })) localStorage.setItem(k, v); } catch (e) { /* ok */ } }, [world, lang]);
    await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab16`);
    await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
    await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
    await pg.evaluate(() => { const g = window.__game; if (!g.bld.active || g.bld.siteId !== 'lab16') g.bld.open('lab16', { force: true }); g.tick(4, 1 / 60); });
    for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
    ok(`${tag}: fasiten lagt ut`, await pg.evaluate((c) => window.__game.bld.importText(c), CODE16) !== false);
    const ev0 = await pg.evaluate(() => window.__game.evLog.length);
    ok(`${tag}: PRØV`, await pg.evaluate(() => window.__game.bld.startTry()));
    const look = () => pg.evaluate(() => { const B = window.__game.bld, el = document.querySelector('#bld .sackcap'), r = el ? el.getBoundingClientRect() : null, cs = el ? getComputedStyle(el) : null;
      const tb = [...document.querySelectorAll('button')].find((q) => /(STOPP|STOP)$/.test((q.textContent || '').trim()) && q.getBoundingClientRect().width > 0), tr = tb ? tb.getBoundingClientRect() : null;
      return { s: B.sack(), c3: !!B.cine3d().active, text: el ? el.textContent : '', op: cs ? +cs.opacity : 0, disp: cs ? cs.display : '', pe: cs ? cs.pointerEvents : '', r: r ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null, vw: innerWidth, vh: innerHeight, tryR: tr ? { l: tr.left, t: tr.top, r: tr.right, b: tr.bottom } : null }; });
    await pg.evaluate(() => { for (let i = 0; i < 40; i++) window.__game.bld.update(1 / 60); }); await raf(pg, 3);
    let a = await look();
    await pg.screenshot({ path: path.join(out, `r351_${tag}_1_start.png`) });
    const inside = (q) => q.r && q.r.l >= 0 && q.r.r <= q.vw && q.r.t >= 0 && q.r.b <= q.vh;
    const over = (q) => !q.tryR || !(q.r.r < q.tryR.l || q.r.l > q.tryR.r || q.r.b < q.tryR.t || q.r.t > q.tryR.b);
    ok(`${tag}: forklaringen synes når PRØV starter (før første runde)`, a.s.lv === 0 && a.s.cap.visible && a.s.cap.kind === 'intro' && a.op > 0.9 && a.disp === 'block', JSON.stringify({ lv: a.s.lv, op: a.op, text: a.text }));
    ok(`${tag}: teksten nevner knappen og 3 runder`, (lang === 'en' ? /^TRY:/.test(a.text) : /^PRØV:/.test(a.text)) && /\b3\b/.test(a.text), a.text);
    ok(`${tag}: ingen sperre (tar ikke imot trykk), innenfor skjermen, dekker ikke PRØV/STOPP`, a.pe === 'none' && inside(a) && !!a.tryR && !over(a), JSON.stringify({ r: a.r, tryR: a.tryR }));
    if (world) ok(`${tag}: 3D-filmen går`, a.c3);
    // til første sekkrunde
    const n = await pg.evaluate(() => { const B = window.__game.bld; let n = 0; while (n < 60 * 150 && B.running && !B.sack().lv) { B.update(1 / 60); n++; } for (let i = 0; i < 30; i++) B.update(1 / 60); return n; });
    await raf(pg, 3); a = await look();
    await pg.screenshot({ path: path.join(out, `r351_${tag}_2_runde1.png`) });
    ok(`${tag}: overgangen til runde 1 synes`, a.s.lv === 1 && a.s.cap.kind === 'next' && a.op > 0.9 && (lang === 'en' ? /^It held! .*\(1 of 3\)/.test(a.text) : /^Holdt! .*\(1 av 3\)/.test(a.text)), JSON.stringify({ n, lv: a.s.lv, text: a.text, op: a.op }));
    ok(`${tag}: innenfor skjermen, dekker ikke PRØV/STOPP`, inside(a) && !over(a), JSON.stringify({ r: a.r, tryR: a.tryR }));
    if (world) ok(`${tag}: fortsatt i 3D-filmen`, a.c3);
    // blekner av seg selv
    await pg.evaluate(() => { for (let i = 0; i < 60 * 4; i++) window.__game.bld.update(1 / 60); }); a = await look();
    ok(`${tag}: blekner av seg selv`, !a.s.cap.visible && a.op === 0, JSON.stringify({ op: a.op, disp: a.disp }));
    const logs = await pg.evaluate((ev0) => window.__game.evLog.slice(ev0).map((e) => e.detail || '').filter((d) => /^R351/.test(d)), ev0);
    ok(`${tag}: logEv for starten og overgangen`, logs.some((l) => /PRØV starter/.test(l)) && logs.some((l) => /runde 1 av 3/.test(l)), logs.join(' | '));
    await ctx.close();
  }
  await one('3d', true, 'nb');
  await one('2d', false, 'nb');
  await one('en', true, 'en');
  ok('ingen konsollfeil', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.close();
  console.log(bad ? 'r351: FEILET' : 'r351: ok'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('r351: FEILET', e.message); process.exit(1); });
