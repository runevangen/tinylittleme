// R341: lyd som bygger spenning på broen. Playwright iPhone 14 i Byggeskolen sted 16 (BETA 2), lyd på (WebAudio låst opp), Bygg i verden og 3D-filmen.
//  A) Runes bygg fra R337 (LIM INN) som sprekker: knirket følger belastningen (én stemme), stille før første brudd, så bruddlyden, komisk landing når tiny faller.
//  B) Fasiten (VIS LØSNING-bygget) som holder: knirk og komisk landing i mål.
//  Per bilde måles JS-tiden i spillets egen render (uten selve GPU-tegningen; swiftshader her ~1 fps), med spenningslyden på og av (samme bygg):
//  ingen nye bilder over 50 ms. Ekte bildetid og følelsen testes på iPhone.
// node tools/live_tension.cjs [bildemappe]   (NODE_PATH=$(npm root -g)). Exit 1 ved feil.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.ROOT || path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const RUNE = 'TLM1.WzMsImxhYjE2IixbWy01MjUwLDE3NTBdLFstMzUwMCwxNzUwXSxbLTE3NTAsMTc1MF0sWzAsMTc1MF0sWzE3NTAsMTc1MF0sWzM1MDAsMTc1MF0sWzUyNTAsMTc1MF1dLFtbMiw5LDBdLFszLDEwLDBdLFs0LDExLDBdLFs1LDEyLDBdLFs2LDEzLDBdLFs3LDE0LDBdLFs4LDE1LDBdLFs5LDEwLDBdLFsxMCwxMSwwXSxbMTEsMTIsMF0sWzEyLDEzLDBdLFsxMywxNCwwXSxbMTQsMTUsMF0sWzAsOSwwXSxbMTUsMSwwXSxbOSwzLDBdLFsxMCw0LDBdLFsxMSw1LDBdLFsxMyw1LDBdLFsxNCw2LDBdLFsxNSw3LDBdXV0.557kcu';
const FASIT = 'TLM1.WzIsImxhYjE2IixbWy01MjUwLDBdLFstMzUwMCwwXSxbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzM1MDAsMF0sWzUyNTAsMF0sWy01MjUwLDM1MDBdLFstMTc1MCwzNTAwXSxbMTc1MCwzNTAwXSxbNTI1MCwzNTAwXV0sW1swLDIsMF0sWzIsMywwXSxbMyw0LDBdLFs0LDUsMF0sWzUsNiwwXSxbNiw3LDBdLFs3LDgsMF0sWzgsMSwwXSxbOSwxMCwwXSxbMTAsMTEsMF0sWzExLDEyLDBdLFswLDksMF0sWzMsOSwwXSxbMywxMCwwXSxbNSwxMCwwXSxbNSwxMSwwXSxbNywxMSwwXSxbNywxMiwwXSxbMSwxMiwwXV1d.213qy8';
(async () => {
  const L = await import(path.join(root, 'build_hitch_logic.js'));
  const shotDir = process.argv[2] || ''; if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const errs = [];
  async function run(code, tension, shot) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
    await pg.addInitScript((tension) => {
      try {
        const fails = {}; for (let i = 1; i <= 16; i++) fails['lab' + i] = 3;
        for (const [k, v] of [['tlm.buildux', true], ['tlm.buildall', true], ['tlm.gridlock', false], ['tlm.labfails', fails], ['tlm.intro', 0], ['tlm.introsweep', false], ['tlm.story', false],
          ['tlm.buildinworld', true], ['tlm.buildtilt', 'kraftig'], ['tlm.fov', 70], ['tlm.fovauto', false], ['tlm.lowprofile', 'off'], ['tlm.muted', false], ['tlm.buildtension', tension],
          ['tlm.skole', { opened: true, card: 'skipped', done: false }]]) localStorage.setItem(k, JSON.stringify(v));
      } catch (e) { /* ok */ }
    }, tension);
    await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab16`);
    await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
    await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
    await pg.evaluate(() => { const g = window.__game; g.unlockAudio({ type: 'pointerdown' }); if (!g.bld.active || g.bld.siteId !== 'lab16') { for (let i = 0; i < 15 && g.bld.siteId !== 'lab16'; i++) g.bld.lab.go(1); } g.tick(6, 1 / 60); });
    const imp = await pg.evaluate((c) => window.__game.bld.importText(c), code);
    const res = await pg.evaluate(async () => {
      const g = window.__game, B = g.bld, R = g.renderer, real = R.render, A = g.audio, calls = [];
      // tell lydene (de spilles fortsatt): hvilke og når (i bilder)
      let fi = 0; if (A) for (const n of ['btension', 'bcreak', 'bbreak', 'bwarn', 'bhush', 'bcomic', 'bsplash']) { const o = A[n]; A[n] = (...a) => { calls.push({ n, i: fi, a: a.map((x) => (typeof x === 'number' ? +x.toFixed(2) : x)) }); return o(...a); }; }
      let t = performance.now(), ev0 = g.evLog.length; const fr = [];
      B.startTry();
      let idle = 0;
      for (let i = 0; i < 60 * 90 && idle < 90; i++) {
        fi = i; t += 1000 / 60; R.render = () => {};
        const t0 = performance.now(); try { g.render(t, 1 / 60); } finally { R.render = real; } const ms = performance.now() - t0;
        const ev = g.evLog.slice(ev0).map((e) => e.type + ': ' + String(e.detail || '').slice(0, 90)); ev0 = g.evLog.length;
        fr.push({ i, js: +ms.toFixed(1), ev, run: !!B.running });
        idle = B.running || B.cine3d?.().on ? 0 : idle + 1;
      }
      return { fr, calls, stats: B.tension(), audio: !!A, actx: A?.ctx?.state, logs: g.evLog.filter((e) => /^R341/.test(e.detail || '')).map((e) => e.detail) };
    });
    if (shot && shotDir) { await pg.evaluate(() => window.__game.tick(1, 1 / 60)); await pg.screenshot({ path: path.join(shotDir, shot), timeout: 90000 }); }
    await ctx.close();
    const brk = res.fr.map((f, i) => (f.ev.some((e) => /^bygg: (knakk|revnet|knust|brakk)|^bro_brudd/.test(e)) ? i : -1)).filter((i) => i >= 0);
    const near = res.fr.filter((f, i) => brk.some((j) => Math.abs(i - j) <= 30));
    return { imp, ...res, brk, all: L.hitchStats(res.fr), near: L.hitchStats(near) };
  }
  const line = (r) => `${r.fr.length} bilder, ${r.brk.length} brudd, JS median ${r.all.jsMed} ms, verste ${r.all.jsWorst} ms, over 50 ms: ${r.all.js50} (rundt bruddene: ${r.near.js50}, verste ${r.near.jsWorst} ms)`;

  // ---------- A) Runes bygg som sprekker: på og av ----------
  const on = await run(RUNE, true, 'r341_a_brudd.png'), off = await run(RUNE, false, '');
  console.log('   på: ', line(on)); console.log('   av: ', line(off));
  console.log('   lyder (på):', Object.entries(on.calls.reduce((m, c) => ((m[c.n] = (m[c.n] || 0) + 1), m), {})).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('   lyder (av):', Object.entries(off.calls.reduce((m, c) => ((m[c.n] = (m[c.n] || 0) + 1), m), {})).map(([k, v]) => `${k} ${v}`).join(', '));
  for (const l of on.logs) console.log('   logg:', l);
  ok('A: LIM INN og lyd låst opp', on.imp !== false && on.audio, `audio ${on.actx}`);
  ok('A: bygget sprekker', on.brk.length > 0 && off.brk.length > 0, `${on.brk.length}/${off.brk.length}`);
  const tens = on.calls.filter((c) => c.n === 'btension');
  const cr = (r) => r.calls.filter((c) => c.n === 'bcreak').length;
  ok('A: broen knirker med én stemme etter høyeste belastning (ikke ett knirk per stav)', tens.length >= 3 && cr(on) * 5 < cr(off), `${tens.length} knirk (av: ${cr(off)} knirk per stav; på: ${cr(on)} snubletrinn)`);
  // knirket blir tettere og sterkere frem mot første brudd
  const fb = on.brk[0], before = tens.filter((c) => c.i < fb);
  if (before.length >= 4) { const h = before.length >> 1, gap = (l) => (l.length > 1 ? (l[l.length - 1].i - l[0].i) / (l.length - 1) : Infinity), k = (l) => l.reduce((s, c) => s + c.a[1], 0) / l.length; ok('A: tettere og sterkere frem mot bruddet', gap(before.slice(h)) <= gap(before.slice(0, h)) && k(before.slice(h)) >= k(before.slice(0, h)) - 1e-9, `mellomrom ${gap(before.slice(0, h)).toFixed(1)} → ${gap(before.slice(h)).toFixed(1)} bilder, styrke ${k(before.slice(0, h)).toFixed(2)} → ${k(before.slice(h)).toFixed(2)}`); }
  else console.log('   (få knirk før første brudd:', before.length, ')');
  const firstBreakSnd = on.calls.find((c) => c.n === 'bbreak'), hush = on.calls.find((c) => c.n === 'bhush'), quiet = on.calls.filter((c) => (c.n === 'btension' || c.n === 'bwarn') && c.i >= fb && firstBreakSnd && c.i < firstBreakSnd.i);
  ok('A: stille før første bruddlyd (ca. 0,3 s), så bruddlyden', !!firstBreakSnd && quiet.length === 0 && (hush ? firstBreakSnd.i - fb >= 14 && firstBreakSnd.i - fb <= 24 : !on.calls.some((c) => c.n === 'btension' && c.i >= fb - 17 && c.i <= fb)), JSON.stringify({ brudd: fb, hush: hush?.i, dur: hush?.a?.[0], lyd: firstBreakSnd?.i }));
  ok('A: komisk landing når tiny faller', on.calls.some((c) => c.n === 'bcomic' && c.a[0] === 'fall'), JSON.stringify(on.calls.filter((c) => c.n === 'bcomic')));
  ok('A: av = som før (knirk per stav, brudd rett på, ingen nye lyder)', !off.calls.some((c) => ['btension', 'bhush', 'bcomic'].includes(c.n)) && off.calls.some((c) => c.n === 'bbreak'));
  ok('A: logget (logEv)', on.logs.some((l) => /^R341 spenningslyd lab16/.test(l)) && on.logs.some((l) => /^R341 (stille|komisk)/.test(l)));
  ok('A: ingen bilder over 50 ms JS rundt bruddene (spenningslyd på)', on.near.js50 === 0, `verste ${on.near.jsWorst} ms`);
  ok('A: ingen nye bilder over 50 ms mot spenningslyd av', on.all.js50 <= off.all.js50, `${on.all.js50} mot ${off.all.js50}`);

  // ---------- B) fasiten som holder ----------
  const B = await run(FASIT, true, 'r341_b_maal.png'), Boff = await run(FASIT, false, '');
  console.log('   B på:', line(B)); console.log('   B av:', line(Boff));
  const top = (r) => r.fr.filter((f) => f.js > 50).map((f) => `bilde ${f.i}: ${f.js} ms ${f.ev.slice(0, 2).join(' | ')}`).join('; ');
  for (const [n, r] of [['A på', on], ['A av', off], ['B på', B], ['B av', Boff]]) if (r.all.js50) console.log(`   over 50 ms (${n}):`, top(r));
  console.log('   lyder:', Object.entries(B.calls.reduce((m, c) => ((m[c.n] = (m[c.n] || 0) + 1), m), {})).map(([k, v]) => `${k} ${v}`).join(', '));
  for (const l of B.logs) console.log('   logg:', l);
  ok('B: broen knirker under lasten', B.calls.some((c) => c.n === 'btension'));
  ok('B: komisk landing i mål', B.calls.some((c) => c.n === 'bcomic' && c.a[0] === 'goal'), JSON.stringify(B.calls.filter((c) => c.n === 'bcomic')));
  ok('B: ingen bilder over 50 ms JS rundt bruddene', B.near.js50 === 0, `verste ${B.near.jsWorst} ms`);
  ok('B: ingen nye bilder over 50 ms mot spenningslyd av', B.all.js50 <= Boff.all.js50 + 1, `${B.all.js50} mot ${Boff.all.js50} (verste ${B.all.jsWorst} mot ${Boff.all.jsWorst} ms)`);
  ok('ingen konsollfeil', errs.length === 0, errs.join(' | ').slice(0, 300));
  await b.close(); srv.close(); process.exitCode = bad ? 1 : 0;
  console.log(bad ? 'r341: FEILET' : 'r341: ok');
})().catch((e) => { console.error('r341: FEILET', e.message); process.exit(1); });
