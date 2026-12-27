// R224 (berøring via CDP): JUSTER på iPhone 14: dra gullringen, SETT MÅL HER, avvist sted. Bruker scenes/bad.scene.json.
// Kjør: NODE_PATH=$(npm root -g) node tools/live_leditor_drag.cjs [skjermbildemappe]   
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), out = process.argv[2] || '/tmp';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f;
  if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(r); });
(async () => {
  const L = await import('file://' + path.join(root, 'leditor_logic.js'));
  const scene = JSON.parse(fs.readFileSync(path.join(root, 'scenes/bad.scene.json'), 'utf8')), rm = L.sceneToRoom(scene, 'Stuen', { auto: false }); if (!rm.ok) { console.log('fixture ugyldig', rm.reason); process.exit(1); }
  const fx = { scene, level: rm.level }, R = scene.room;
  const c = L.goalCandidates(scene, 4).find((q) => q.id !== scene.goal.on && L.moveGoalTo(scene, q.x, q.z).ok); if (!c) { console.log('ingen lovlig flytting i fixture'); process.exit(1); }
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await (await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'], hasTouch: true })).newPage(); const errs = [];
  pg.setDefaultTimeout(120000); pg.on('console', (m) => /^PD/.test(m.text()) && console.log(m.text())); pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/Failed to load resource|net::/.test(m.text()) && errs.push(m.text()));
  await pg.addInitScript(([fx]) => { try { localStorage.setItem('tlm.bygging.moved', 'true'); localStorage.setItem('tlm.cleared', JSON.stringify({ 1: 100 })); localStorage.setItem('tlm.tcode', JSON.stringify('rune'));
    localStorage.setItem('tlm.rooms', JSON.stringify([{ id: 'mine-abc123', name: 'Stuen', code: '', mine: true, at: 1 }])); localStorage.setItem('tlm.room.mine-abc123', JSON.stringify(fx.level));
    localStorage.setItem('tlm.roomscene.mine-abc123', JSON.stringify(fx.scene)); localStorage.setItem('tlm.led.last', JSON.stringify('mine-abc123')); } catch (e) { /* */ } }, [fx]);
  await pg.goto(`http://localhost:${port}/`); await pg.waitForSelector('#mLevels', { timeout: 180000 }); await pg.click('#mLevels', { noWaitAfter: true }); await pg.waitForSelector('#mLedLast');
  await pg.click('#mLedLast', { noWaitAfter: true }); await pg.waitForSelector('#ledAdj'); await pg.click('#ledAdj', { noWaitAfter: true }); await pg.waitForSelector('#ledMap');
  const cdp = await pg.context().newCDPSession(pg); const tp = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
  const tdrag = async (a, t, shot) => { await tp('touchStart', a); for (let i = 1; i <= 8; i++) { await tp('touchMove', { x: a.x + (t.x - a.x) * i / 8, y: a.y + (t.y - a.y) * i / 8 }); await pg.waitForTimeout(20); } await pg.waitForTimeout(200); if (shot) await pg.screenshot({ path: shot, fullPage: true }); await tp('touchEnd'); await pg.waitForTimeout(400); };
  const ttap = async (a) => { await tp('touchStart', a); await pg.waitForTimeout(40); await tp('touchEnd'); await pg.waitForTimeout(300); };
  let ok = true; const check = (n, cnd, d) => { console.log((cnd ? '✓ ' : '✗ ') + n + (d ? ' · ' + d : '')); if (!cnd) ok = false; };
  const xy = async (x, z) => { await pg.locator('#ledMap').scrollIntoViewIfNeeded(); const bx = await pg.locator('#ledMap').boundingBox(); return { x: bx.x + (x / R.width) * bx.width, y: bx.y + (z / R.depth) * bx.height }; };
  const stored = () => pg.evaluate(() => JSON.parse(localStorage.getItem('tlm.roomscene.mine-abc123')).goal);
  check('forklaringen vises', /Forslag til målsted\. Trykk et nummer/.test(await pg.textContent('#ledGoalExplain')));
  const cands = L.goalCandidates(scene, 4); check('forslag finnes', cands.length > 0, String(cands.length));
  await pg.locator('#ledMap').scrollIntoViewIfNeeded(); await pg.screenshot({ path: `${out}/led_cand_0.png` });
  const g0 = await stored(); const t = cands.find((q) => Math.hypot(q.x - g0.x, q.z - g0.z) > 30);
  const pos = await xy(t.x, t.z); await ttap({ x: pos.x + 10, y: pos.y + 10 });   // 10 px ved siden av midten: innenfor 44 px-flaten
  const g1 = await stored(); check('trykk på merket flytter målet som knappen MÅL n', Math.hypot(g1.x - t.x, g1.z - t.z) < 12, `${g0.on} -> ${g1.on}`);
  check('beskjed om forslaget', /forslag/i.test(await pg.textContent('#ledGoalMsg2')), await pg.textContent('#ledGoalMsg2'));
  await pg.screenshot({ path: `${out}/led_cand_1.png` });
  check('forslagene regnes på nytt (knapper finnes)', (await pg.$$('#ledGoals [data-g]')).length > 0);
  console.log(errs.length ? 'FEIL: ' + errs.slice(0, 3).join(' | ') : 'ingen konsollfeil');
  await b.close(); srv.close(); process.exit(errs.length || !ok ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
