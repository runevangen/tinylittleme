// R428: «Nye gap» i rommene på mobil (iPhone 14): gapet i rommet, byggeskjermen med fasiten, PRØV til bestått, og Tiny går over broen i rommet. Også at en gammel lagret bro (gammel sted-id) ikke gir feil.
// NODE_PATH=$(npm root -g) node tools/live_gaps.cjs <utmappe> [brett …]   (ingen FPS-krav: ingen GPU her)
const { chromium, devices } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), out = process.argv[2] || '.', only = process.argv.slice(3);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
const CASES = [['stue', 'stue_oy', 'stue1'], ['badebro', 'badebro_stang', 'bad1'], ['leke', 'leke_taarn', 'leke1'], ['kjokken2', 'kjk6_enside', 'kjk6'], ['verksted', 'verksted_skjev', 'verksted1']].filter((c) => !only.length || only.includes(c[0]));
(async () => {
  await new Promise((k) => srv.listen(0, k)); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0;
  const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  for (const [level, site, old] of CASES) {
    const L = JSON.parse(fs.readFileSync(path.join(root, `levels/${level}.level.json`), 'utf8')), cx = await b.newContext({ ...devices['iPhone 14'], locale: 'nb-NO' }), pg = await cx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message));
    // gammel lagring: en bestått stålbro på det gamle stedet
    await pg.addInitScript(([lv, rev, old]) => { if (localStorage.getItem('gap.satt')) return; for (const [k, v] of [['gap.satt', 1], ['tlm.lang', 'nb'], ['tlm.intro', 0], ['tlm.introsweep', false], ['tlm.muted', true], ['tlm.story', false], ['tlm.resq', 'low'], ['tlm.fagverkcard', false], ['tlm.skole', { opened: true, card: 'skipped', done: false }]]) localStorage.setItem(k, JSON.stringify(v)); window.__old = { lv, rev, old }; }, [level, L.rev || 1, old]);
    await pg.goto(`http://localhost:${srv.address().port}/?level=${level}&start=0`); await pg.waitForFunction(() => window.__game?.LEVEL?.buildSites && !document.getElementById('splash'), null, { timeout: 90000 }); await pg.waitForTimeout(1500);
    const G = (f, a) => pg.evaluate(f, a), run = (n) => G((n) => window.__game.tick(n, 1 / 60), n), sh = async (n) => { await pg.waitForTimeout(400); await pg.screenshot({ path: `${out}/${level}_${n}.png`, timeout: 120000 }); };
    const lr = await G((old) => { try { window.__game.bld.load({ got: [], solved: [old], loads: {}, sites: { [old]: { placed: [{ id: 'g1', type: 'rod:steel:4', u: 0, v: 0, rot: 0 }], links: [] } } }); return 'ok'; } catch (e) { return String(e); } }, old);
    ok(`${level}: gammel bro på ${old} leses uten feil og står ikke i rommet`, lr === 'ok' && !(await G((s) => window.__game.bld.isSolved(s) || window.__game.bld.inWorld(s), site)), lr);
    const S = L.build.sites[0], back = S.walkDir === -1, side = back ? 1 : -1;
    const put = (du, dv) => G(([x, y, z, yaw]) => { const g = window.__game; Object.assign(g.player, { x, y, z, vx: 0, vy: 0, vz: 0 }); g.cam.yaw = yaw; }, [S.x + du, S.y + dv, S.z, back ? 0.5 : -0.5]);
    const edge = back ? S.anchors[1].u : S.anchors[0].u; await put(edge + side * 1.6, 0.2); await run(40); await sh('1_rommet');
    await G((s) => window.__game.bld.open(s, { force: true }), site); await pg.waitForTimeout(900); await sh('2_kort'); const card = await G(() => document.querySelector('.skcard')?.innerText || ''); console.log('    kort:', card.replace(/\n/g, ' ').slice(0, 170));
    await G(() => document.querySelector('.skcard [data-sk="skip"]')?.click()); await pg.waitForTimeout(400); await sh('3_bygg'); const put2 = await G(() => window.__game.bld.testSolution()); ok(`${level}: fasiten kan legges`, put2?.ok, JSON.stringify(put2)); await pg.waitForTimeout(700); await sh('4_fasit');
    const need = S.grid.stage.loads; let r = null; for (const ld of need) { await G((l) => { const B = window.__game.bld; B.stopTry?.(); B.setLoad?.(l); }, ld); await pg.waitForTimeout(500); await pg.tap('#bld .bxgo .try'); for (let i = 0; i < 200; i++) { await pg.waitForTimeout(400); r = await G((s) => ({ st: window.__game.bld.result?.state, done: window.__game.bld.isSolved(s) }), site); if (i === 8) await sh('5_prov'); if (r.done || r.st === 'lost' || r.st === 'won') break; } await pg.waitForTimeout(900); r.done = await G((s) => window.__game.bld.isSolved(s), site); if (r.done || r.st === 'lost') break; }
    ok(`${level}: PRØV består`, r.done, JSON.stringify(r)); await pg.waitForTimeout(1200); await sh('6_resultat');
    await G(() => window.__game.bld.close('test')); await run(10); await put(edge + side * 1.6, 0.4); await run(5); const n = await G((s) => window.__game.bld.worldCount(s), site); ok(`${level}: broen står i rommet`, n > 0, String(n));
    // gå over med stikka (rett mot den andre siden)
    let p = null, low = 1e9, mid = false; const goal = S.x - side * (Math.abs(edge) + 2);
const dir = goal > S.x ? 1 : -1; await G((d) => { window.__game.cam.yaw = -d * Math.PI / 2; }, dir); await run(3); const key = Math.abs(await G(() => window.__game.cam.yaw)) < 0.3 ? (dir > 0 ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp'; await pg.keyboard.down(key);   // på brobrettene står kameraet fast fra siden
   
    for (let i = 0; i < 260; i++) { p = await G(([z, sy, d]) => { const q = window.__game.player; window.__game.cam.yaw = -d * Math.PI / 2; return { x: q.x, y: q.y - sy, z: q.z - z }; }, [S.z, S.y, dir]); await run(3); low = Math.min(low, p.y); if (!mid && Math.abs(p.x - S.x) < 1.2) { mid = true; await sh('7_midt'); } if ((goal - p.x) * dir <= 0 || p.y < -4) break; }
    await pg.keyboard.up(key); ok(`${level}: Tiny kommer over broen`, (goal - p.x) * dir <= 0.1 && low > -2.5, `lavest ${low.toFixed(2)}`);
    console.log('    gang:', JSON.stringify(p), 'lavest', low.toFixed(2), 'mål x', goal); await sh('8_over'); ok(`${level}: ingen feil på siden`, !errs.length, errs.join(' | ').slice(0, 300)); await cx.close();
  }
  await b.close(); srv.close(); console.log(bad ? `${bad} FEIL` : 'alt ok'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('STOPP', String(e).slice(0, 500)); process.exit(1); });
