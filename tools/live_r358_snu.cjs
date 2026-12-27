// R358: tiny snur seg dit du ser. Playwright iPhone 14 på Bad: ekte dra på skjermen; hodet følger, kroppen kommer etter, stikka og Av virker som før.
// NODE_PATH=$(npm root -g) node tools/live_r358_snu.cjs [bildemappe]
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
  const drag = async (deg) => { const px = await pg.evaluate((d) => { const c = window.__game.cam, y0 = c.yaw; return d; }, deg) * 1; const go = async (dx) => { const t = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 330 }] }); await t('touchStart', 195); for (let i = 1; i <= 8; i++) { await t('touchMove', 195 + dx * i / 8); await pg.waitForTimeout(16); } await t('touchEnd'); };
    const y0 = await pg.evaluate(() => window.__game.cam.yaw); for (let i = 0; i < 14; i++) { const y = await pg.evaluate(() => window.__game.cam.yaw), rest = px - (y - y0) * 57.3; if (Math.abs(rest) < 6) break; await go(-Math.sign(rest) * Math.min(120, Math.max(14, Math.abs(rest) * 2.2))); } };
  await load(); await pg.evaluate(() => { const g = window.__game, p = g.player; g.cam.yaw = Math.atan2(p.fx, p.fz) + Math.PI; }); await pg.waitForTimeout(1200);
  const a = await st(); await drag(40); await pg.waitForTimeout(900); const c = await st(); console.log('40°', JSON.stringify(c)); await show('snu_hode.png');
  ok(Math.abs(c.diff - 40) < 14, 'skjermen er dratt ca. 40°'); ok(c.head > 20, 'hodet følger samme vei'); ok(Math.abs(c.face - a.face) < 1, 'kroppen står');
  await drag(50); await pg.waitForTimeout(2200); const d = await st(); console.log('90°', JSON.stringify(d)); await show('snu_kropp.png');
  ok(Math.abs(d.diff) < 15, 'kroppen har snudd seg etter'); ok(Math.hypot(d.x - a.x, d.z - a.z) < 0.05, 'tiny står på samme sted');
  await pg.keyboard.down('KeyD'); await pg.waitForTimeout(700); await pg.keyboard.up('KeyD'); await pg.waitForTimeout(700); const e = await st(); ok(Math.abs(Math.abs(e.diff) - 90) < 25, `går til siden: stikka bestemmer (${e.diff.toFixed(0)}°)`); await pg.waitForTimeout(700); ok(Math.abs((await st()).face - e.face) < 1, 'etter gange: står til du ser deg rundt igjen');
  await pg.evaluate(() => localStorage.setItem('tlm.lookturn', '"av"')); await load(); const f = await st(); await drag(90); await pg.waitForTimeout(1500); const g = await st(); ok(Math.abs(g.face - f.face) < 1 && Math.abs(g.head) < 32, 'Av: som før');
  ok(!errs.length, 'ingen feil ' + errs.join(' | ')); console.log(bad ? 'r358: RØD' : 'r358: ok'); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
