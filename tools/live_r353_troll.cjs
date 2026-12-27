// R353: trollmannen sender tiny tilbake (Fra tester: Rune). Playwright iPhone 14 i Byggeskolen: BETA 2 (3D-film), og et annet sted med og uten «Bygg i verden».
// Tar skjermbilder av hver fase og sjekker: tiny flyttes bare når han er skjult, ingen trollmann etter siste runde, STOPP midt i trollet rydder opp, ingen nye shadere, ingen konsollfeil.
// node tools/live_r353_troll.cjs [bildemappe] [sted] [tlm.buildinworld]   (NODE_PATH=$(npm root -g)).
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), dir = process.argv[2] || '', sted = process.argv[3] || 'lab16', world = process.argv[4] !== 'false', LV = process.env.LEVEL || 'bygglab';   // LEVEL=bro2 … hylle2: et vanlig brett (R361)
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const enc = (j) => { const body = Buffer.from(JSON.stringify(j)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); let h = 0x811c9dc5; for (let i = 0; i < body.length; i++) { h ^= body.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return `TLM1.${body}.${h.toString(36)}`; };
const site = JSON.parse(fs.readFileSync(path.join(root, `levels/${LV}.level.json`), 'utf8')).build.sites.find((s) => s.id === sted), sol = site.grid.solution;
// byggekoden for fasiten: dekk-knutene (v = 0) ligger innebygd i koden på BETA 2
const nd = sted === 'lab16' ? 7 : 0, CODE = process.env.CODE || enc([sted === 'lab16' ? 3 : 2, sted, sol.nodes.slice(nd).map(([u, v]) => [Math.round(u * 1000), Math.round(v * 1000)]), sol.rods.filter(([a, b]) => !nd || a > nd + 1 || b > nd + 1).map(([a, b, m]) => [a, b, m === 'steel' ? 1 : m === 'rope' ? 2 : 0])]);
(async () => {
  await new Promise((ok) => srv.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await (await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] })).newPage(), errs = [], bad = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
  await pg.addInitScript((w) => {
    const fails = {}; for (let i = 1; i <= 16; i++) fails['lab' + i] = 3;
    for (const [k, v] of [['tlm.buildux', true], ['tlm.buildall', true], ['tlm.labfails', fails], ['tlm.intro', 0], ['tlm.introsweep', false], ['tlm.story', false], ['tlm.buildinworld', w], ['tlm.trh.off', 1], ['tlm.muted', true], ['tlm.schoolcard', false], ['tlm.coach', false], ['tlm.skole', { opened: true, card: 'skipped', done: false }]]) localStorage.setItem(k, JSON.stringify(v));
    window.__sh = 0; for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext].filter(Boolean)) { const P = C.prototype, o = P.compileShader; P.compileShader = function (...a) { window.__sh++; return o.apply(this, a); }; }
  }, world);
  await pg.goto(`http://localhost:${srv.address().port}/` + (LV === 'bygglab' ? `?level=bygglab&skole=1&sted=${sted}` : `?level=${LV}&start=0`));
  await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
  await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
  await pg.evaluate(() => { const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (f.name === 'frame' ? 0 : r(f)); }); await pg.waitForTimeout(300);   // spillets egen løkke stoppes: bare skriptet flytter tiden
  const snap = async (n) => { if (dir) { fs.mkdirSync(dir, { recursive: true }); await pg.screenshot({ path: path.join(dir, `${sted}${world ? '' : '_2d'}_${n}.png`), timeout: 90000 }); } };
  // steg uten tegning (render slått av) til vilkåret er sant
  const until = (cond, max = 4000) => pg.evaluate(([c, m]) => { const g = window.__game, f = new Function('g', 'w', `return (${c})`), R = g.renderer, real = R.render; let i = 0; window.__t = window.__t || performance.now(); const step = () => g.render(window.__t += 1000 / 60, 1 / 60); R.render = () => {}; try { for (; i < m; i++) { step(); if (f(g, g.bld.wizard())) break; } } finally { R.render = real; } real.call(R, g.scene, g.camera); return { i, ok: i < m, w: g.bld.wizard(), run: g.bld.running, sack: g.bld.sack().lv, c3: !!g.bld.cine3d().on }; }, [cond, max]);
  if (LV !== 'bygglab') await pg.evaluate((id) => { const g = window.__game, s = g.LEVEL.buildSites.find((q) => q.id === id), p = g.player; p.x = s.x; p.y = s.y + 1; p.z = s.z; p.vx = p.vz = p.vy = 0; p.onGround = true; g.tick(30); g.bld.open(id, { force: true }); g.tick(6, 1 / 60); }, sted);
  else await pg.evaluate((s) => { const g = window.__game; for (let i = 0; i < 17 && g.bld.siteId !== s; i++) g.bld.lab.go(1); g.tick(6, 1 / 60); }, sted);
  console.log('sted', await pg.evaluate(() => window.__game.bld.siteId), 'api', await pg.evaluate(() => Object.keys(window.__game.bld).filter((k) => /sol|test|try|run|stop|apply|fasit/i.test(k)).join()));
  if (process.env.API) { await b.close(); srv.close(); return; }
  for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
  console.log('fasit inn', await pg.evaluate((c) => window.__game.bld.importText(c), CODE) !== false); await pg.evaluate(() => window.__game.tick(3, 1 / 60));
  const sh0 = await pg.evaluate(() => window.__sh); await pg.evaluate(() => window.__game.bld.startTry());
  // vanlige brett: stedet krever flere laster; de prøves først (sekkrundene kommer etter den siste). Broen og tiny skal være i bildet midt på.
  const need = LV === 'bygglab' ? 1 : (site.grid.stage?.loads || site.loads || ['figure']).length;
  for (let k = 1; k < need; k++) {
    if (k === 1) for (let n = 0; n < (+process.env.SHOTS || 3); n++) { await until('!g.bld.running', process.env.SHOTS ? 60 : 150); await snap(`last1_${String(n).padStart(2, '0')}`); }
    if (process.env.SHOTS) break;
    const e = await until('!g.bld.running', 3000); await until('false', 90); console.log(`last ${k} av ${need}:`, await pg.evaluate(() => JSON.stringify(window.__game.bld.runInfo?.() ?? window.__game.bld.result ?? null)).then((x) => String(x).slice(0, 160)), 'film', e.c3);
    await pg.evaluate(() => { window.__game.bld.stopTry(); window.__game.render(window.__t += 17, 1 / 60); window.__game.bld.startTry(); });
  }
  let rounds = 0;
  for (; rounds < 4; rounds++) {
    let r = await until('w.size > 0 || !g.bld.running'); if (!r.ok || !(r.w.size > 0)) { r = await until('w.size > 0', 90); if (r.ok) bad.push('trollmannen kom etter siste runde'); console.log(`etter runde ${rounds + 1}: ingen trollmann`, JSON.stringify(r)); await snap('slutt'); break; }
    console.log(`runde ${rounds + 1} → ${rounds + 2}: kommer`, r.i, JSON.stringify(r.w.spot)); if (!rounds) await snap('0_venter');
    for (const [n, t] of [['1_tryller', 0.25], ['2_stjerne', 0.7], ['3_midt', 1.1], ['4_fram', 1.6], ['5_sprett', 1.95]]) { r = await until(`w.active && w.t >= ${t}`, 400); if (!r.ok) bad.push(`fasen ${n} kom ikke`); if (!rounds) await snap(n); }
    r = await until('!w.active && !w.size', 300); if (!rounds) { await until('true', 1); await snap('6_ny_runde'); }
    if (r.w.view.wiz || r.w.view.star || (r.w.active && r.w.size !== 1)) bad.push('trollmannen eller stjernen ble igjen ' + JSON.stringify(r.w));
  }
  if (!rounds) bad.push('trollmannen kom aldri');
  if (process.env.TRACE) {   // hvor tiny er på skjermen (byggeskjermens filmkamera), hvert 6. bilde rundt trollet
    await pg.evaluate(() => { window.__game.bld.stopTry(); window.__game.render(window.__t += 17, 1 / 60); window.__game.bld.startTry(); });
    await until('w.active'); console.log(await pg.evaluate(() => { const g = window.__game, B = g.bld, R = g.renderer, real = R.render, o = []; R.render = () => {}; for (let i = 0; i < 330; i++) { g.render(window.__t += 1000 / 60, 1 / 60); if (i % 6 === 0) { const w = B.wizard(); o.push([i, w.t.toFixed(2), w.shot2, w.fig2 && Math.round(w.fig2.x) + ',' + Math.round(w.fig2.y)].join(' ')); } } R.render = real; return o.join('\n'); }));
  }
  const sh1 = await pg.evaluate(() => window.__sh); if (sh1 !== sh0) bad.push(`nye shadere i PRØV: ${sh1 - sh0}`);
  // STOPP midt i flukten
  await pg.evaluate(() => { window.__game.bld.stopTry(); window.__game.tick(2, 1 / 60); window.__game.bld.startTry(); });
  let r = await until('w.active && w.t > 0.9'); await pg.evaluate(() => { window.__game.bld.stopTry(); }); r = await until('true', 1); if (r.w.active || r.w.view.wiz || r.w.view.star || (r.w.active && r.w.size !== 1)) bad.push('STOPP midt i: ' + JSON.stringify(r.w)); else console.log('STOPP midt i: ryddet');
  await until('false', 120); await snap('7_etter_stopp');
  bad.push(...errs); console.log(bad.length ? 'FEIL:\n' + bad.join('\n') : 'ok'); await b.close(); srv.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
