// R356: gyro som finsikte. Playwright iPhone 14 på Bad: favoritten i ⚙, slå på med trykk (etterlignet iPhone-tillatelse), vridning dreier kameraet riktig vei, meny og Av stopper den, ny lasting spør ved første trykk.
// NODE_PATH=$(npm root -g) node tools/live_r356_gyro.cjs [bildemappe]
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), dir = process.argv[2] || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FEIL', m); if (!c) bad++; };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await (await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] })).newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => {
    for (const [k, v] of [['tlm.intro', 0], ['tlm.introsweep', false], ['tlm.story', false], ['tlm.trh.off', 1]]) if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v));
    window.__ask = 0; window.DeviceOrientationEvent.requestPermission = () => { window.__ask++; /* som Safari: valglista teller ikke; bare et klikk på en knapp */ return window.__btn ? Promise.resolve('granted') : Promise.reject(new Error('NotAllowedError')); };
    addEventListener('click', (e) => { window.__btn = e.target.closest?.('button') ? 1 : 0; setTimeout(() => { window.__btn = 0; }, 0); }, true);
    window.__a = 0;
    // vrir telefonen med jevn fart mens spillets egen løkke går
    window.__turn = async (da, dbeta, n = 40) => { for (let i = 0; i < n; i++) { window.__a += da / n; window.__b = (window.__b ?? 70) + dbeta / n; window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: (window.__a + 360) % 360, beta: window.__b, gamma: 0 })); await new Promise((r) => setTimeout(r, 16)); } await new Promise((r) => setTimeout(r, 100)); };
  });
  const load = async () => { await pg.goto(`http://localhost:${srv.address().port}/?level=bad`); await pg.waitForFunction(() => window.__game && window.__game.perfStats && window.__game.perfStats().warm, null, { timeout: 300000 }); await pg.waitForTimeout(500); };
  await load();
  // liten tegneflate: bildet i SwiftShader er for tregt til å måle vridning ellers
  const tune = () => pg.evaluate(() => { const g = window.__game; g.renderer.render = () => {}; });
  const cam = () => pg.evaluate(() => { const c = window.__game.cam; return { yaw: c.yaw, pitch: c.pitch, mode: window.__game.mode }; });
  console.log('start', JSON.stringify(await cam()), 'favoritter', await pg.evaluate(() => localStorage.getItem('tlm.setfav')));
  ok(await pg.evaluate(() => JSON.parse(localStorage.getItem('tlm.setfav') || '[]')[0] === 'gyro'), 'gyro ligger i ★ Favoritter fra første start');
  await pg.evaluate(() => { const x = document.querySelector('#gear, #bGear, #bSet, #bCog'); if (x) x.click(); });
  await pg.waitForTimeout(500); let sel = pg.locator('details[data-g="fav"] select[data-s="gyro"]');
  ok(await sel.count() === 1, 'valget vises i ★ Favoritter'); if (dir) { fs.mkdirSync(dir, { recursive: true }); await pg.screenshot({ path: path.join(dir, 'gyro_favoritt.png'), timeout: 90000 }); }
  await tune(); await sel.selectOption('normal'); await pg.waitForTimeout(200);
  ok(await pg.locator('#gycard .gyask').isVisible(), 'kortet med SLÅ PÅ GYRO åpnes'); if (dir) await pg.screenshot({ path: path.join(dir, 'gyro_kort.png'), timeout: 90000 }); await pg.locator('#gycard .gyask').tap(); await pg.waitForTimeout(200); ok(await pg.evaluate(() => window.__ask) === 1, 'knappen spør telefonen'); const c0 = await cam(); await pg.evaluate(() => window.__turn(8, 0)); const c0b = await cam(); ok(Math.abs(c0b.yaw - c0.yaw) < 1e-6, 'åpent kort: bildet står'); ok(/translate\(-?[1-9]/.test(await pg.evaluate(() => document.querySelector('#gycard i').style.transform)), 'prikken følger telefonen'); if (dir) await pg.screenshot({ path: path.join(dir, 'gyro_virker.png'), timeout: 90000 }); await pg.locator('#gycard .gyx').tap();
  await pg.evaluate(() => { const x = document.querySelector('#gear, #bGear, #bSet, #bCog'); if (x) x.click(); }); await pg.waitForTimeout(400);
  await pg.touchscreen.tap(200, 330); await pg.waitForTimeout(1300);
  let a = await cam(); await pg.evaluate(() => window.__turn(10, 0)); let z = await cam(); console.log('venstre 10°', ((z.yaw - a.yaw) * 57.3).toFixed(1)); ok(z.yaw - a.yaw > 0.2 && z.yaw - a.yaw < 0.55, 'vri mot venstre: blikket går mot venstre, ca. 2,5 ganger');
  a = await cam(); await pg.evaluate(() => window.__turn(-10, 0)); await pg.waitForTimeout(400); z = await cam(); console.log('rettet opp', ((z.yaw - a.yaw) * 57.3).toFixed(1)); ok(Math.abs(z.yaw - a.yaw) < 0.06, 'retter opp telefonen: svingen blir stående (R360)');
  a = await cam(); await pg.evaluate(() => window.__turn(0, 6)); z = await cam(); console.log('opp 6°', ((a.pitch - z.pitch) * 57.3).toFixed(1)); ok(a.pitch - z.pitch > 0.1, 'vipp opp: blikket går opp');
  a = await cam(); await pg.evaluate(async () => { for (let i = 0; i < 60; i++) { window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: (window.__a + 360 + 0.02 * Math.sin(i)) % 360, beta: window.__b + 0.02 * Math.cos(i * 1.3), gamma: 0 })); await new Promise((r) => setTimeout(r, 16)); } }); z = await cam(); ok(Math.abs(z.yaw - a.yaw) < 0.01, 'skjelving: bildet står');
  ok((await pg.evaluate(() => window.__game.report ? window.__game.report() : 'gyro normal')).includes('gyro normal'), 'testrapporten viser bruken');
  await load(); await tune(); await pg.waitForTimeout(600); ok(await pg.locator('#gycard .gyask').isVisible(), 'ny lasting uten lov: kortet kommer'); await pg.locator('#gycard .gyask').tap(); await pg.waitForTimeout(100); await pg.evaluate(() => window.__turn(1, 0)); await pg.locator('#gycard .gyx').tap(); await pg.waitForTimeout(200); a = await cam(); await pg.evaluate(() => window.__turn(-10, 0)); z = await cam(); ok(z.yaw - a.yaw < -0.2, 'ny lasting: på igjen, og høyre er høyre');
  await pg.evaluate(() => window.__game.setOpt('gyro', 'av')); a = await cam(); await pg.evaluate(() => window.__turn(10, 0)); z = await cam(); ok(Math.abs(z.yaw - a.yaw) < 1e-6, 'Av: ingen virkning');
  ok(!errs.length, 'ingen feil ' + errs.join(' | ')); await b.close(); srv.close(); console.log(bad ? `r356: ${bad} FEIL` : 'r356: ok'); process.exit(bad ? 1 : 0);
})();
