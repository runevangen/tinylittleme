// R347: filmkameraet glir filmatisk, Playwright iPhone 14 i BETA 2 (Byggeskolen sted 16) med fasiten og Bygg i verden.
// node tools/live_r347_glid.cjs <utmappe>   (NODE_PATH=$(npm root -g)). Trykker PRØV med valget «Filmatisk filmkamera» av (som v2.427) og på,
// går filmen bilde for bilde (B.update(1/60)) og måler kameraet slik spillet viser det: største flytt per bilde (kamera og blikkpunkt),
// største fartsprang, rene klipp og vinkelbytter. Spillets egen bildeløkke stoppes under målingen (ingen ekte bilder mellom stegene). Med valget på tas en bildeserie (3D-bildet hvert 0,75 s) som viser rolige kjøringer.
// Ingen GPU her (swiftshader): ingen fps-krav; ekte fps og følelse testes på iPhone.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
const CODE = 'TLM1.WzIsImxhYjE2IixbWy01MjUwLDBdLFstMzUwMCwwXSxbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzM1MDAsMF0sWzUyNTAsMF0sWy01MjUwLDM1MDBdLFstMTc1MCwzNTAwXSxbMTc1MCwzNTAwXSxbNTI1MCwzNTAwXV0sW1swLDIsMF0sWzIsMywwXSxbMyw0LDBdLFs0LDUsMF0sWzUsNiwwXSxbNiw3LDBdLFs3LDgsMF0sWzgsMSwwXSxbOSwxMCwwXSxbMTAsMTEsMF0sWzExLDEyLDBdLFswLDksMF0sWzMsOSwwXSxbMywxMCwwXSxbNSwxMCwwXSxbNSwxMSwwXSxbNywxMSwwXSxbNywxMiwwXSxbMSwxMiwwXV1d.213qy8';
const BASE = { 'tlm.buildinworld': 'true', 'tlm.buildhero3d': 'true', 'tlm.buildcine': 'true', 'tlm.buildux': 'true', 'tlm.resq': 'low', 'tlm.gridlock': 'false', 'tlm.gridguide': 'false', 'tlm.intro': '0', 'tlm.introsweep': 'false', 'tlm.story': 'false', 'tlm.skole': JSON.stringify({ opened: true, card: 'skipped', done: false }) };

async function run(b, port, out, on) {
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
  await pg.addInitScript((kv) => { try { for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); } catch (e) { /* ok */ } }, { ...BASE, 'tlm.c3glide': on ? 'true' : 'false' });
  await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab16`);
  await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
  await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
  await pg.evaluate(() => { const g = window.__game; if (!g.bld.active) g.bld.open('lab16', { force: true }); g.tick(4, 1 / 60); });
  for (let i = 0; i < 6 && (await pg.evaluate(() => window.__game.bld.bux?.handOn)); i++) await pg.evaluate(() => { for (let k = 0; k < 10; k++) window.__game.bld.update(0.4, true); });
  await pg.evaluate((c) => window.__game.bld.importText(c), CODE);
  await pg.evaluate(() => { window.requestAnimationFrame = () => 0; });   // spillets egen løkke stopper: bare B.update(1/60) under flytter filmen (ellers går ekte bilder mellom målingene)
  await new Promise((ok) => setTimeout(ok, 300));
  await pg.evaluate(() => window.__game.bld.startTry());
  const frames = [], pics = []; let t = 0, nextPic = 0.9, kLast = 0;
  for (let guard = 0; guard < 200; guard++) {
    const r = await pg.evaluate(([want, kPrev]) => {
      const B = window.__game.bld, rows = []; let png = '', k0 = kPrev;   // klipp talt fra forrige bilde (også et klipp i skjermbildets egen tegning mellom to bolker)
      for (let n = 0; n < 45; n++) {
        B.update(1 / 60); const c = B.cine3d(); if (!c.on) return { rows, done: true, png, k: k0 };
        const k1 = c.cuts || 0, kc = k1 > k0; k0 = k1;   // et rent klipp i denne oppdateringen (også om kameraet ble regnet to ganger)
        if (c.cam) rows.push({ pos: c.cam.pos, look: c.cam.look, cut: !!c.cam.cut || kc, phase: c.cam.phase, shot: c.shot, sw: !!c.cam.sw, glide: !!c.cam.glide, hard: !!c.cam.hard, why: c.cam.why || '', nl: (c.list || []).length, kc: k1 });
        if (want && n === 44) { const g = window.__game; g.render(performance.now(), 0); png = g.renderer.domElement.toDataURL('image/jpeg', 0.7); }
      }
      return { rows, done: false, png, k: k0 };
    }, [on && t + 0.75 >= nextPic, kLast]);
    kLast = r.k ?? kLast;
    frames.push(...r.rows); t += 0.75;
    if (r.png) { const f = path.join(out, `r347_glid_${String(pics.length + 1).padStart(2, '0')}.jpg`); fs.writeFileSync(f, Buffer.from(r.png.split(',')[1], 'base64')); pics.push(f); nextPic += 0.75; }
    if (r.done) break;
  }
  const logs = await pg.evaluate(() => window.__game.evLog.filter((e) => /^R3(27|31|47) /.test(e.detail || '')).map((e) => e.detail));
  await ctx.close();
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), D2 = (a, b, c) => Math.hypot(a[0] - 2 * b[0] + c[0], a[1] - 2 * b[1] + c[1], a[2] - 2 * b[2] + c[2]);
  let step = 0, lstep = 0, jerk = 0, cuts = 0, jumps = 0; const shots = [];
  for (let i = 0; i < frames.length; i++) {
    const c = frames[i]; if (c.shot !== shots[shots.length - 1]) shots.push(c.shot);
    if (!i) continue; if (c.cut) { cuts++; continue; }
    if (c.phase !== 'run' || frames[i - 1].phase !== 'run') continue;
    step = Math.max(step, D(c.pos, frames[i - 1].pos)); lstep = Math.max(lstep, D(c.look, frames[i - 1].look));
    if (i > 1 && !frames[i - 1].cut && frames[i - 2].phase === 'run') { const j = D2(c.pos, frames[i - 1].pos, frames[i - 2].pos); jerk = Math.max(jerk, j); if (j > 0.03) jumps++; }
  }
  return { frames: process.env.R347_DUMP ? frames : undefined, on, n: frames.length, step, lstep, jerk, jumps, cuts, shots, pics, logs, errs };
}

(async () => {
  const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0; const ok = (k, c, d = '') => { console.log(c ? 'ok  ' : 'FEIL', k, d); if (!c) bad++; };
  const off = process.env.R347_ONLY ? { on: false, n: 999, step: 0, lstep: 0, jerk: 0, jumps: 0, cuts: 99, shots: Array(99), pics: [], logs: [], errs: [] } : await run(b, port, out, false), on = await run(b, port, out, true);
  for (const r of [off, on]) console.log(`  ${r.on ? 'R347 på ' : 'før (av)'}: ${r.n} bilder, største flytt ${r.step.toFixed(3)} / blikk ${r.lstep.toFixed(3)} per bilde, fartsprang ${r.jerk.toFixed(4)} (${r.jumps} over 0,03), ${r.cuts} rene klipp, ${r.shots.length - 1} vinkelbytter: ${r.shots.join(' → ')}`);
  ok('filmen gikk (begge)', off.n > 300 && on.n > 300);
  ok('kameraet hopper ikke: høyst 9 enheter/s (0,15 per bilde), blikket høyst 12 enheter/s', on.step <= 0.1501 && on.lstep <= 0.2001, `${on.step.toFixed(3)} / ${on.lstep.toFixed(3)} (før ${off.step.toFixed(3)} / ${off.lstep.toFixed(3)})`);
  ok('ingen rykk i farten (R331-grensen 0,03 per bilde)', on.jumps === 0, `${on.jerk.toFixed(4)} (før ${off.jerk.toFixed(4)}, ${off.jumps} rykk)`);
  const runs = +((on.logs.find((l) => /^R347 /.test(l)) || '').match(/på (\d+) runde/) || [0, 1])[1];
  ok('få rene klipp (til den andre siden av broen, ny runde, bjelke i veien): inn pluss høyst to per runde, og under en tredel av før', on.cuts <= 2 * runs + 1 && on.cuts * 3 < off.cuts, `${on.cuts} på ${runs} runder (før ${off.cuts})`);
  ok('færre vinkelbytter enn før', on.shots.length <= off.shots.length, `${on.shots.length - 1} (før ${off.shots.length - 1})`);
  ok('bildeserie tatt', on.pics.length >= 8, `${on.pics.length} bilder`);
  ok('logget (R347)', on.logs.some((l) => /^R347 filmatisk kamera lab16: på/.test(l)), on.logs.filter((l) => /^R347/.test(l)).join(' | '));
  ok('ingen konsollfeil', !off.errs.length && !on.errs.length, [...off.errs, ...on.errs].join(' | ').slice(0, 300));
  fs.writeFileSync(path.join(out, 'r347_glid.json'), JSON.stringify({ off: { ...off, pics: undefined }, on: { ...on, pics: on.pics.map((p) => path.basename(p)) } }, null, 1));
  await b.close(); srv.close(); process.exitCode = bad ? 1 : 0;
})();
