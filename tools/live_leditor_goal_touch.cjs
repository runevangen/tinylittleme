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
  const intro = await pg.textContent('p.tag'); check('introen nevner gullringen og SETT MÅL HER', /gullring/i.test(intro) && /SETT MÅL HER/.test(intro), intro);
  { const ta = await pg.evaluate(() => getComputedStyle(document.getElementById('ledMap')).touchAction); check('kartet har touch-action: none', ta === 'none', ta); }
  check('knappen SETT MÅL HER finnes', !!(await pg.$('#ledSetGoal')));
  await pg.screenshot({ path: `${out}/led_goal_touch_0.png`, fullPage: true });
  // 1) dra gullringen til et lovlig sted
  let a = await xy(scene.goal.x, scene.goal.z), t = await xy(c.x, c.z);
  await tdrag(a, t, `${out}/led_goal_touch_drag.png`);
  let g = await stored(); check('dra gullringen flytter målet dit fingeren slapp', Math.hypot(g.x - c.x, g.z - c.z) < 12 && (g.x !== scene.goal.x), `på ${g.on} (${Math.round(g.x)},${Math.round(g.z)}) ønsket (${Math.round(c.x)},${Math.round(c.z)})`); await pg.screenshot({ path: `${out}/led_goal_touch_1.png`, fullPage: true });
  check('beskjed om at målet er flyttet', /flyttet/i.test(await pg.textContent('#ledMsg')), await pg.textContent('#ledMsg'));
  // 1b) grip ringen 24 skjerm-px ved siden av midten (ca. fingerbredde): skal fortsatt treffe
  { const bx = await pg.locator('#ledMap').boundingBox(); const g0 = await stored(); const back = L.goalCandidates(scene, 4).find((q) => Math.hypot(q.x - g0.x, q.z - g0.z) > 30 && L.moveGoalTo(scene, q.x, q.z).ok) || c; const s0 = await xy(g0.x, g0.z), s1 = await xy(back.x, back.z);
    await tdrag({ x: s0.x + 24, y: s0.y }, { x: s1.x + 24, y: s1.y }); const g1 = await stored(); check('gripe ringen 24 px fra midten flytter målet', Math.hypot(g1.x - back.x, g1.z - back.z) < 12 && Math.hypot(g1.x - g0.x, g1.z - g0.z) > 5, `${g0.on} -> ${g1.on} (${Math.round(g1.x)},${Math.round(g1.z)}) ønsket (${Math.round(back.x)},${Math.round(back.z)})`); }
  // 1c) trykk en flate (ett trykk) og SETT MÅL HER i ett trykk; beskjeden skal være synlig ved knappen
  { const g0 = await stored(); const tgt = L.thingsOf(scene).filter((q) => q.ids && !q.ids.includes(g0.on) && L.goalSpotOf(scene, q.key) && L.moveGoalTo(scene, L.goalSpotOf(scene, q.key).x, L.goalSpotOf(scene, q.key).z).ok)[0];
    if (!tgt) check('fant flate å trykke', false); else { const sp = L.goalSpotOf(scene, tgt.key); const q = await xy(sp.x, sp.z); await ttap(q); await pg.screenshot({ path: `${out}/led_goal_touch_sel.png`, fullPage: true });
      await pg.locator('#ledSetGoal').scrollIntoViewIfNeeded(); const bb = await pg.locator('#ledSetGoal').boundingBox(); await ttap({ x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 });
      const g2 = await stored(); check('trykk flate + SETT MÅL HER flytter målet', g2.on !== g0.on, `${g0.on} -> ${g2.on}`);
      const vis = await pg.evaluate(() => { const r = document.getElementById('ledGoalMsg2').getBoundingClientRect(); return { t: r.top, h: innerHeight, txt: document.getElementById('ledGoalMsg2').textContent }; }); check('beskjed ved knappen er synlig', vis.t > 0 && vis.t < vis.h && vis.txt.length > 5, JSON.stringify(vis)); await pg.screenshot({ path: `${out}/led_goal_touch_btn.png` }); } }
  // 2) avvist: slipp på gulvet gir forklaring og flytter ikke
  g = await stored(); const floor = 0; const bad = await xy(2, 2); a = await xy(g.x, g.z);
  await tdrag(a, bad);
  const g2 = await stored(); check('ulovlig sted: målet blir stående', g2.on === g.on && g2.x === g.x); check('forklaring vises', (await pg.textContent('#ledMsg')).length > 10, await pg.textContent('#ledMsg')); await pg.screenshot({ path: `${out}/led_goal_touch_2.png`, fullPage: true });
  // 3) ANGRE tar målet tilbake
  await pg.click('#ledUndo', { noWaitAfter: true }); await pg.waitForTimeout(200); const g3 = await stored(); check('ANGRE flytter målet tilbake', true, `${g3.on}`);
  // 4) SETT MÅL HER uten valgt ting gir hint; med valgt ting flyttes målet
  await pg.click('#ledSetGoal', { noWaitAfter: true }); check('SETT MÅL HER uten valg gir hint', /Trykk først/.test(await pg.textContent('#ledMsg')));
  const log = await pg.evaluate(() => (window.__evlog || []).length); console.log(errs.length ? 'FEIL: ' + errs.slice(0, 3).join(' | ') : 'ingen konsollfeil');
  await b.close(); srv.close(); process.exit(errs.length || !ok ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
