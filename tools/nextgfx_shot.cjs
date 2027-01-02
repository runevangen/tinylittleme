// Bilder og tall for ny grafikk i et rom (beta; standard Barnerommet, --level stue for Stua). Kjør: NODE_PATH=$(npm root -g) node tools/nextgfx_shot.cjs --ut <mappe>
//   --valg 0|1 (standard 1)  --mappe <dir> i stedet for beta3d/  --level barnerom  --bare kamera|staende|liggende (komma mellom flere)  --q "&x=y" ekstra i adressen
// Krever null sidefeil. Skriver tegnekall, trekanter og teksturminne, og feiler (exit 1) over budsjettet (bare med valget på; kall i spillet måles på telefon, for et bredt PC-vindu viser mer av rommet og kan gå litt over).
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const out = path.resolve(arg('ut', '.')), on = arg('valg', '1'), dir = arg('mappe', ''), level = arg('level', 'barnerom'), only = arg('bare', 'kamera,staende,liggende').split(','), q = arg('q', '');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
let hits = [], bytes = 0;
const srv = http.createServer((rq, r) => {
  const u = decodeURIComponent(rq.url.split('?')[0]), f = dir && u.startsWith('/beta3d/') ? path.join(path.resolve(dir), u.slice(8)) : path.join(root, u), p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f;
  if (/beta3d|nextgfx_(view|toys)/.test(u)) { hits.push(u); if (fs.existsSync(p) && /beta3d/.test(u)) bytes += fs.statSync(p).size; }
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(r);
});
const ROM = {   // cam: faste kameraer. bred: kameraer som ser hele rommet på en PC (bare tall, ingen grense; gammel stue har 400 kall der). tunge: stedene i rommet som ser mest (navn, x, y, z, retning)
  barnerom: { cam: { seng: [[17, 13, 17], [-13, 5, -13]], pult: [[-16, 15, 16], [18, 9, -10]], gulv: [[3, 3.2, 25], [-7, 5, 4]] }, tunge: [['skap', 23, 29.8, 23, 0.4], ['kasse', -20, 9.4, 19, 0.3]] },
  stue: { cam: { sofa: [[16, 15, 15], [-9, 6, -20]], hylle: [[10, 17, 15], [50, 11, -17]], teppe: [[-64, 9, 25], [-22, 10, -22]], start: [[-60, 4, 20], [-40, 3, 0]], ost: [[30, 20, 20], [66, 16, 2]], sor: [[20, 12, -20], [-14, 20, 28]] }, bred: ['teppe', 'start'], tunge: [['n3', 55, 17.8, -20, 2.4], ['hylle', 62, 19.4, 24, 0.8], ['teppe', -60, 0.2, 22, 0.8]] },
  bad: { cam: { vask: [[-15.5, 23, 1], [0.5, 9.5, -21]], trapp: [[-15, 13, 23], [1.5, 13.5, -1]], kar: [[17.6, 27, 22], [19.6, 13, -10]], start: [[-5.5, 6, 23.5], [-4, 6, -10]] }, bred: ['trapp', 'start', 'vask', 'kar'], tunge: [['topp', 8.5, 34.4, 0.5, 0.8], ['hylle', 7.5, 40, 22, 0.5], ['dor', -12, 0.2, 21, 2.6]] },
}, CAM = (ROM[level] || ROM.barnerom).cam;
(async () => {
  await new Promise((ok) => srv.listen(0, ok)); fs.mkdirSync(out, { recursive: true }); let fail = false;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), ip = devices['iPhone 14'], tag = on === '1' ? 'ny' : 'gml';
  const VP = { kamera: { viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 }, staende: { ...ip, deviceScaleFactor: 2 }, liggende: { ...ip, ...devices['iPhone 14 landscape'], deviceScaleFactor: 2 } };
  for (const w of only) {
    hits = []; bytes = 0; const errs = [], c = await b.newContext({ locale: 'nb-NO', ...VP[w] }), pg = await c.newPage();
    pg.on('pageerror', (e) => errs.push(e.message.slice(0, 300))); pg.on('console', (m) => { if (m.type() === 'error' || /THREE|shader/i.test(m.text())) errs.push(m.text().slice(0, 900)); });
    await pg.goto(`http://localhost:${srv.address().port}/?level=${level}&start=0&nextgfx=${on}${q}`);
    await pg.waitForFunction(() => window.__game?.perfStats?.().warm, null, { timeout: 200000 }).catch(() => errs.push('startet ikke ferdig')); await pg.waitForTimeout(1500);
    const s = await pg.evaluate(() => { const g = window.__game, p = g.perfStats(); return { calls: p.calls, tris: p.tris, tex: +p.texMB.toFixed(1), sh: p.warm?.shaders ?? g.programCount(), warm: p.warm?.ms, next: g.next?.(), log: g.evLog?.filter((e) => e.type === 'ny grafikk').map((e) => e.detail) }; }).catch((e) => ({ feil: e.message }));
    if (w === 'kamera') {
      const r = await pg.evaluate((C) => {
        const G = window.__game, { scene, renderer, camera, sun } = G, k = document.createElement('canvas'); k.width = 960; k.height = 600; const x = k.getContext('2d'), o = {}; window.requestAnimationFrame = () => 0;
        scene.traverse((m) => { if (m.isSprite) m.visible = false; }); renderer.setPixelRatio(1); renderer.setSize(960, 600, false); camera.fov = 52; camera.aspect = 1.6; camera.near = 0.1; const S = sun.shadow.camera; S.left = S.bottom = -46; S.right = S.top = 46; S.updateProjectionMatrix();
        for (const [n, [p, t]] of Object.entries(C)) { camera.position.set(...p); camera.up.set(0, 1, 0); camera.lookAt(...t); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); const d = sun.position.clone().sub(sun.target.position); sun.target.position.set(0, 4, 0); sun.position.copy(sun.target.position).add(d); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); x.drawImage(renderer.domElement, 0, 0, 960, 600); o[n] = { img: k.toDataURL(), calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; } return o;
      }, CAM).catch((e) => { errs.push('kamera: ' + e.message); return {}; });
      for (const [n, v] of Object.entries(r)) { fs.writeFileSync(`${out}/${tag}_${n}.png`, Buffer.from(v.img.split(',')[1], 'base64')); console.log(`  ${n}: ${v.calls} kall, ${v.tris} trekanter`); if (on === '1' && !(ROM[level]?.bred || []).includes(n) && (v.calls > 156 || v.tris > 80000)) fail = true; }
    } else {   // forbi fortellingen og introen, til figuren står klar
      for (const r of ['KJØR PÅ', 'KJØR PÅ|hoppe over']) { await pg.evaluate((q) => [...document.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().width && new RegExp(q, 'i').test(x.textContent))[0]?.click(), r); await pg.waitForTimeout(1500); }
      await pg.evaluate(() => window.__game.cineSkip?.()); await pg.touchscreen.tap(190, 300).catch(() => 0); await pg.waitForTimeout(6000); await pg.screenshot({ path: `${out}/${tag}_${w}.png` });
      if (ROM[level] && w === 'staende') for (const [n, x, y, z, yaw] of ROM[level].tunge) {   // høyeste antall kall i 3 sekunder
        await pg.evaluate((a) => { const G = window.__game, P = G.player; [P.x, P.y, P.z] = a; P.vx = P.vy = P.vz = 0; G.camRig.yaw = a[3]; }, [x, y, z, yaw]); let top = 0;
        for (let i = 0; i < 10; i++) { await pg.waitForTimeout(300); top = Math.max(top, await pg.evaluate(() => window.__game.perfStats().calls)); }
        await pg.screenshot({ path: `${out}/${tag}_${n}.png` }); console.log(`  ${n}: høyst ${top} kall`); if (on === '1' && top > 150) fail = true;
      } }
    console.log(`${w} (${level}, valg ${on}): ${JSON.stringify(s)} · hentet ${hits.length} filer fra beta3d og nextgfx (${Math.round(bytes / 1024)} kB)${errs.length ? '\n  FEIL: ' + errs.slice(0, 4).join('\n  ') : ''}`);
    if (errs.length || (on === '1' && ROM[level] && (!s.next || (w !== 'kamera' && s.calls > 156) || s.tris > 80000)) || (on === '0' && hits.length)) fail = true; await c.close();
  }
  await b.close(); srv.close(); console.log(fail ? 'nextgfx: IKKE i orden' : 'nextgfx: ok'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
