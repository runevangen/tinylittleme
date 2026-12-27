// R359: kameraet glir bak tiny. Playwright iPhone 14 på Bad med ekte trykk på stikka.
// NODE_PATH=$(npm root -g) node tools/live_r359_glir.cjs [bildemappe]
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), dir = process.argv[2] || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FEIL', m); if (!c) bad++; };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await (await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'], deviceScaleFactor: 1 })).newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { for (const [k, v] of [['tlm.intro', 0], ['tlm.introsweep', false], ['tlm.story', false], ['tlm.trh.off', 1]]) if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); });
  const load = async () => { await pg.goto(`http://localhost:${srv.address().port}/?level=bad`); await pg.waitForFunction(() => window.__game && window.__game.perfStats && window.__game.perfStats().warm, null, { timeout: 300000 }); await pg.waitForTimeout(500);
    await pg.evaluate(() => { const r = window.__game.renderer; window.__draw = r.render; r.render = () => {}; }); };   // SwiftShader er for treg til å måle ellers
  const st = () => pg.evaluate(() => { const g = window.__game, p = g.player, w = (a) => Math.atan2(Math.sin(a), Math.cos(a)); return { face: Math.atan2(p.fx, p.fz) * 57.3, diff: w(g.cam.yaw + Math.PI - Math.atan2(p.fx, p.fz)) * 57.3, head: g.hero.head.rotation.y * 57.3, x: p.x, z: p.z }; });
  const show = async (n) => { if (!dir) return; fs.mkdirSync(dir, { recursive: true }); await pg.evaluate(() => { window.__game.renderer.render = window.__draw; }); await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(dir, n), timeout: 90000 }); await pg.evaluate(() => { window.__game.renderer.render = () => {}; }); };
  const cdp = await pg.context().newCDPSession(pg);
  const wr = (a) => ((a + 540) % 360 + 360) % 360 - 180, cam = () => pg.evaluate(() => window.__game.cam.yaw * 57.3);
  const stick = async (dx, dy, ms, pan) => { const b = await pg.evaluate(() => { const r = document.querySelector('#stick').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), p = { x: b[0] + dx, y: b[1] + dy, id: 1 }, log = [];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b[0], y: b[1], id: 1 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p] }); const t0 = Date.now(); let k = 0;
    while (Date.now() - t0 < ms) { if (pan) { k++; await cdp.send('Input.dispatchTouchEvent', { type: k === 1 ? 'touchStart' : 'touchMove', touchPoints: [p, { x: 200 + (k % 2) * 3, y: 330, id: 2 }] }); } await pg.waitForTimeout(80); log.push({ ...(await st()), cam: await cam() }); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await pg.waitForTimeout(300); return log; };
  const place = () => pg.evaluate(() => { const g = window.__game, p = g.player; p.x = -5.5; p.z = 19.4; p.vx = p.vz = 0; });
  await load(); await show('glir_for.png'); let c0 = await cam(), l = await stick(55, 0, 2600), e = l.at(-1), mid = l.filter((q, i) => i > 5);
  console.log('til høyre: kamera', wr(e.cam - c0).toFixed(0), '° ansikt', mid[0].face.toFixed(0), '→', e.face.toFixed(0), 'gått', Math.hypot(e.x - l[0].x, e.z - l[0].z).toFixed(1));
  ok(Math.abs(wr(e.cam - c0) + 90) < 14, 'går til høyre: kameraet har glidd bak'); ok(Math.max(...mid.map((q) => Math.abs(wr(q.face - e.face)))) < 6, 'tiny holder kursen (ingen ring)'); await show('glir_etter.png');
  await place(); c0 = await cam(); l = await stick(0, -55, 900); ok(Math.abs(wr(l.at(-1).cam - c0)) < 1, 'rett fram: kameraet står'); ok(Math.abs(l.at(-1).diff) < 8, 'rett fram er rett fram for kameraet etter svingen');
  await place(); c0 = await cam(); l = await stick(0, 55, 1000); ok(Math.abs(wr(l.at(-1).cam - c0)) < 1, 'rett mot kameraet: det står');
  await place(); c0 = await cam(); l = await stick(-55, 0, 1500, true); ok(Math.abs(wr(l.at(-1).cam - c0)) < 8, 'drar du selv, bestemmer du (' + wr(l.at(-1).cam - c0).toFixed(1) + '°)');
  await pg.evaluate(() => localStorage.setItem('tlm.camglide', 'false')); await load(); c0 = await cam(); l = await stick(55, 0, 1500); ok(Math.abs(wr(l.at(-1).cam - c0)) < 1, 'av: kameraet står som før');
  ok(!errs.length, 'ingen feil ' + errs.join(' | ')); console.log(bad ? 'r359: RØD' : 'r359: ok'); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
