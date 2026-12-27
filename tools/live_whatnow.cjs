// R197: «Hva nå?» etter mål i ekte nettleser (iPhone 14, Playwright). Tre situasjoner: brett 1 med manglende smuler, siste brett (Verkstedet), Byggeskolen (bygglab).
// node tools/live_whatnow.cjs <utmappe> [port]   Krever server på port (standard 8470) og playwright (NODE_PATH). Ingen FPS-krav (ingen GPU). Exit 1 ved feil.
const { chromium, devices } = require('playwright');
(async () => {
  const out = process.argv[2] || '.', port = process.argv[3] || 8470, base = `http://localhost:${port}/`, res = {}, bad = [], errs = [];
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const run = async (name, url, init) => {
    const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }); ctx.setDefaultTimeout(150000); const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(name + ': ' + e.message));
    await pg.addInitScript((i) => { try { if (!localStorage.getItem('__init')) { localStorage.setItem('__init', '1'); for (const [k, v] of Object.entries(i)) localStorage.setItem(k, JSON.stringify(v)); } } catch {} }, init);
    await pg.goto(base + url); await pg.waitForFunction(() => window.__game && window.__game.LEVEL, null, { timeout: 120000 }); await pg.waitForTimeout(2500);
    for (let i = 0; i < 4; i++) { await pg.evaluate(() => { const g = document.querySelector('#story:not(.hide) .sgo'); if (g) g.click(); }); await pg.waitForTimeout(1200); }   // fortellingskort i starten
    await pg.evaluate(() => { const g = window.__game, p = g.player, q = g.LEVEL.goal; p.x = q[0]; p.y = q[1]; p.z = q[2]; p.vx = p.vy = p.vz = 0; p.onGround = true; p.state = 'ground'; });
    await pg.waitForFunction(() => !document.getElementById('win').classList.contains('hide'), null, { timeout: 90000 }); await pg.waitForTimeout(800);
    res[name] = await pg.evaluate(() => { const v = (id) => { const e = document.getElementById(id); return e && getComputedStyle(e).display !== 'none' ? e.textContent.trim() : null; }; const r = (id) => { const e = document.getElementById(id); return e ? e.getBoundingClientRect() : null; };
      return { main: v('nextLevel'), again: v('again'), extra: v('winExtra'), menu: v('winMenu'), prog: v('winNow'), btnsBottom: r('winBtns')?.bottom, vh: innerHeight, overflowX: document.documentElement.scrollWidth > innerWidth, log: (window.__game.evLog || []).filter((e) => e.type === 'mål').map((e) => e.detail || e.text) }; });
    await pg.evaluate(() => { window.requestAnimationFrame = () => 0; document.querySelectorAll('canvas').forEach((c) => { c.style.visibility = 'hidden'; }); }); await pg.waitForTimeout(4000);   // uten GPU: stopp tegneløkka så skjermbildet ikke sulter
    await pg.screenshot({ path: `${out}/whatnow_${name}.png`, timeout: 150000 });
    console.log(name, JSON.stringify(res[name]));
    return { ctx, pg };
  };
  const opt = { 'tlm.introsweep': false, 'tlm.goallock': false, 'tlm.story': true, 'tlm.difficulty': 'medium' };
  let c = await run('bad', 'index.html?level=bad&start=0', opt);
  if (res.bad.main !== 'NESTE BRETT →' || !/PRØV IGJEN FOR FULL SCORE/.test([res.bad.again, res.bad.extra].join('|')) || !res.bad.menu || !/av .* brett, .* av .* stjerner/.test(res.bad.prog || '')) bad.push('bad: ' + JSON.stringify(res.bad));
  await c.pg.evaluate(() => document.getElementById('again').click()); await c.pg.waitForSelector('button[data-d]'); res.badAgainPicker = true; await c.ctx.close();
  c = await run('verksted', 'index.html?level=verksted&start=0', opt);
  if (/NESTE BRETT/.test(res.verksted.main || '') || !res.verksted.main) bad.push('verksted (siste): feil hovedvalg ' + JSON.stringify(res.verksted));
  await c.ctx.close();
  if (!process.env.NOLAB) c = await run('bygglab', 'index.html?level=bygglab&start=0', opt);
  if (res.bygglab) { if (!res.bygglab.main) bad.push('bygglab: ingen valg ' + JSON.stringify(res.bygglab)); await c.ctx.close(); }   // tungt brett: NOLAB=1 hopper over
  for (const k of ['bad', 'verksted', 'bygglab']) if (res[k] && (res[k].overflowX || res[k].btnsBottom > res[k].vh + 1)) bad.push(k + ': knapper utenfor skjermen');
  console.log(JSON.stringify(res, null, 1)); if (errs.length) bad.push('feil: ' + errs.slice(0, 3).join(' | '));
  await b.close(); if (bad.length) { console.error('FEIL\n' + bad.join('\n')); process.exit(1); } console.log('live_whatnow: ok');
})();
