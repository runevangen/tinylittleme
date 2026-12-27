// R334: hakk i BETA 2 (Playwright, iPhone 14, Runes innstillinger fra rapporten v2.414: Bygg i verden på, kraftig vinkel, synsfelt 70°, maur som last på, FPS vist).
// Uten GPU (swiftshader) er bildetiden et grovt mål, så skriptet måler det som IKKE avhenger av GPU-en, per bilde:
//  - JS-tid i bildet (hele rAF-kallet: spillogikk, bygging, three sin forberedelse av tegningen),
//  - nye shaderprogram, nye geometrier og teksturer (three: renderer.info.memory), nye objekter i scenen,
//  - DOM-endringer (MutationObserver) og tegnekall.
// Scenarioer: byggeskjermen i ro, VIS LØSNING + LEGG TIL NESTE BIT (alle bitene), PRØV med 3D-filmen og sekkrundene.
// Et «langt bilde» her er JS-tid over 33 ms / 50 ms (CPU-arbeid som også gir hakk på iPhone), eller et bilde med ny shader / mange nye geometrier.
// node tools/live_hakk_beta2.cjs [utfil.json] [utmappe-for-bilder]   (NODE_PATH=$(npm root -g)). Exit 1 ved konsollfeil eller brutt tak (HAKK.budget i build_hitch_logic.js).
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.ROOT || path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
(async () => {
  const L = await import(path.join(root, 'build_hitch_logic.js'));
  const outFile = process.argv[2] || '', shotDir = process.argv[3] || '';
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ locale: 'nb-NO', ...devices['iPhone 14'] }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/navigator.vibrate|AudioContext/.test(m.text()) && errs.push(m.text()));
  await pg.addInitScript((extra) => {
    try {
      const fails = {}; for (let i = 1; i <= 16; i++) fails['lab' + i] = 3;
      for (const [k, v] of [['tlm.buildux', true], ['tlm.buildall', true], ['tlm.gridlock', false], ['tlm.labfails', fails], ['tlm.intro', 0], ['tlm.introsweep', false], ['tlm.story', false],
        ['tlm.buildinworld', true], ['tlm.buildtilt', 'kraftig'], ['tlm.fov', 70], ['tlm.fovauto', false], ['tlm.buildliveants', true], ['tlm.fps', true], ['tlm.gridstage', false], ['tlm.lowprofile', 'off'],
        ['tlm.skole', { opened: true, card: 'skipped', done: false }]]) localStorage.setItem(k, JSON.stringify(v));
      for (const [k, v] of Object.entries(extra)) if (k !== '__who') localStorage.setItem(k, v);
    } catch (e) { /* ok */ }
    // måling per bilde: JS-tid i hvert rAF-kall og DOM-endringer
    window.__hk = { on: false, frames: [], mut: 0 };
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf((t) => { const t0 = performance.now(); try { cb(t); } finally { const h = window.__hk; if (h.on && h.cur) h.cur.js += performance.now() - t0; } });
    // WebGL-arbeid per bilde (uavhengig av GPU-farten): opplastede bytes (bufferData/bufferSubData), teksturopplastinger og shader-kompileringer
    window.__hk.gl = { bytes: 0, tex: 0, comp: 0 };
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext].filter(Boolean)) {
      const P = C.prototype, wrap = (n, f) => { const o = P[n]; if (o) P[n] = function (...a) { try { f(a); } catch { /* ok */ } return o.apply(this, a); }; };
      const sz = (d) => (d && d.byteLength) || (typeof d === 'number' ? d : 0);
      wrap('bufferData', (a) => { window.__hk.gl.bytes += sz(a[1]); }); wrap('bufferSubData', (a) => { window.__hk.gl.bytes += sz(a[2]); });
      wrap('texImage2D', () => { window.__hk.gl.tex++; }); wrap('texSubImage2D', () => { window.__hk.gl.tex++; }); wrap('compileShader', () => { window.__hk.gl.comp++; });
    }
    if (extra.__who) {   // HAKK_WHO=2: hvem skriver til DOM (kodelinje) mens målingen går
      window.__hk.src = {}; const rec = (k) => { const h = window.__hk; if (!h.on) return; const st = (new Error().stack || '').split('\n').slice(3, 4).join('').replace(/https?:\/\/[^/]+\//, '').replace(/\?v=[^:]+/, '').trim(); const key = k + ' ' + st; h.src[key] = (h.src[key] || 0) + 1; };
      const pd = (P, n, k) => { const d = Object.getOwnPropertyDescriptor(P, n); if (!d || !d.set) return; Object.defineProperty(P, n, { ...d, set(v) { rec(k); d.set.call(this, v); } }); };
      pd(Node.prototype, 'textContent', 'text'); pd(Element.prototype, 'innerHTML', 'html'); pd(HTMLButtonElement.prototype, 'disabled', 'disabled'); pd(HTMLElement.prototype, 'hidden', 'hidden');
      const sa = Element.prototype.setAttribute; Element.prototype.setAttribute = function (a, v) { rec('attr:' + a); return sa.call(this, a, v); };
      for (const n of ['add', 'remove', 'toggle']) { const o = DOMTokenList.prototype[n]; DOMTokenList.prototype[n] = function (...a) { rec('class.' + n); return o.apply(this, a); }; }
      const sp = CSSStyleDeclaration.prototype.setProperty; CSSStyleDeclaration.prototype.setProperty = function (...a) { rec('style:' + a[0]); return sp.apply(this, a); };
    }
    addEventListener('DOMContentLoaded', () => { try { new MutationObserver((l) => { const h = window.__hk; h.mut += l.length; if (h.on && h.who) for (const m of l) { const t = m.target.nodeType === 1 ? m.target : m.target.parentElement; const k = (t ? (t.id ? '#' + t.id : t.tagName.toLowerCase() + (t.className && typeof t.className === 'string' ? '.' + t.className.split(' ')[0] : '')) : '?') + ' ' + m.type + (m.attributeName ? ':' + m.attributeName : ''); h.who[k] = (h.who[k] || 0) + 1; } }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true }); } catch { /* ok */ } });
  }, { ...Object.fromEntries((process.env.HAKK_LS || '').split(',').filter(Boolean).map((kv) => kv.split('='))), ...(process.env.HAKK_WHO === '2' ? { __who: '1' } : {}) });
  await pg.goto(`http://localhost:${port}/?level=bygglab&skole=1&sted=lab16`);
  await pg.waitForFunction(() => window.__game && window.__game.bld && window.__game.frun.probe.done, null, { timeout: 180000 });
  await pg.waitForFunction(() => window.__game.perfStats().warm, null, { timeout: 300000 });
  // åpne BETA 2 (sted 16), som i R333-testen
  await pg.evaluate(() => { const g = window.__game; if (!g.bld.active || g.bld.siteId !== 'lab16') { for (let i = 0; i < 15 && g.bld.siteId !== 'lab16'; i++) g.bld.lab.go(1); } g.tick(6, 1 / 60); });
  const site = await pg.evaluate(() => window.__game.bld.siteId);
  console.log('sted:', site);
  // n ekte bilder; per bilde: total tid, JS-tid, nye shadere/geometrier/teksturer, DOM-endringer, tegnekall, og hendelser i loggen
  const meas = (n, setup, stop) => pg.evaluate(([n, setup, stop]) => new Promise((res) => {
    const g = window.__game, h = window.__hk, R = g.renderer, fr = []; let last = performance.now(), i = 0;
    const snap = () => ({ up: h.gl.bytes, gtex: h.gl.tex, comp: h.gl.comp, p: R.info.programs.length, geo: R.info.memory.geometries, tex: R.info.memory.textures, mut: h.mut, ev: g.evLog.length, obj: (() => { let k = 0; g.scene.traverse(() => k++); return k; })() });
    h.on = true; let s0 = snap(); h.cur = { js: 0 };
    if (setup) (0, eval)(setup)(g);
    const f = (t) => {
      const s1 = snap(), c = h.cur;
      fr.push({ ms: Math.round(t - last), js: +c.js.toFixed(1), kb: Math.round((s1.up - s0.up) / 1024), upTex: s1.gtex - s0.gtex, comp: s1.comp - s0.comp, prog: s1.p - s0.p, geo: s1.geo - s0.geo, tex: s1.tex - s0.tex, mut: s1.mut - s0.mut, obj: s1.obj - s0.obj, calls: R.info.render.calls, ev: g.evLog.slice(s0.ev, s1.ev).map((e) => e.type + ': ' + String(e.detail || '').slice(0, 60)) });
      last = t; s0 = s1; h.cur = { js: 0 };
      if (++i < n && !(stop && (0, eval)(stop)(g))) requestAnimationFrame(f); else { h.on = false; res(fr.slice(1)); }
    };
    requestAnimationFrame(f);
  }), [n, setup || '', stop || '']);
  const rows = [];
  const add = (scen, fr) => { const s = L.hitchStats(fr); rows.push({ scen, ...s, frames: fr }); console.log(`${scen.padEnd(26)} bilder ${String(s.n).padStart(3)} · JS median ${s.jsMed} ms, verste ${s.jsWorst} ms · JS>33: ${s.js33} · JS>50: ${s.js50} · nye shadere ${s.prog} · nye geometrier ${s.geo} (verste bilde ${s.geoWorst}) · teksturer ${s.tex} · DOM ${s.mut} (verste ${s.mutWorst}) · objekter ${s.obj} · opplastet ${s.kb} kB (verste bilde ${s.kbWorst} kB) · teksturopplastinger ${s.upTex} · kompileringer ${s.comp}`); for (const w of s.top) console.log(`    langt: ${w}`); };
  add('byggeskjerm i ro', await meas(30));
  if (shotDir) { fs.mkdirSync(shotDir, { recursive: true }); await pg.screenshot({ path: path.join(shotDir, 'r334_beta2_bygg.png'), timeout: 90000 }); }
  // VIS LØSNING + LEGG TIL NESTE BIT
  const click = (sel) => pg.locator(sel).first().evaluate((e) => e.click());
  if (await pg.locator('#bld .lhint.on').count()) add('VIS LØSNING', await meas(12, '(g) => document.querySelector("#bld .lhint.on").click()'));
  const pcs = [];
  for (let k = 0; k < 30 && (await pg.locator('#bld .lhpc.on').count()); k++) pcs.push(...await meas(6, '(g) => document.querySelector("#bld .lhpc.on").click()'));
  add('LEGG TIL NESTE BIT', pcs);
  if (shotDir) await pg.screenshot({ path: path.join(shotDir, 'r334_beta2_ferdig.png'), timeout: 90000 });
  // PRØV med 3D-filmen og sekkrundene (til simuleringen er ferdig og ingen ny runde starter)
  if (process.env.HAKK_WHO) await pg.evaluate(() => { window.__hk.who = {}; });
  const prof = process.env.HAKK_PROF ? await pg.context().newCDPSession(pg) : null;
  if (prof) { await prof.send('Profiler.enable'); await prof.send('Profiler.setSamplingInterval', { interval: 200 }); await prof.send('Profiler.start'); }
  const tr = []; let rounds = 0;
  for (let r = 0; r < 4; r++) {
    const fr = await meas(400, r === 0 ? '(g) => g.bld.startTry()' : '', '(g) => !g.bld.running');
    tr.push(...fr); rounds++;
    const more = await pg.evaluate(() => new Promise((ok) => { let k = 0; const f = () => { if (window.__game.bld.running) ok(true); else if (++k > 120) ok(false); else requestAnimationFrame(f); }; f(); }));
    if (!more) break;
  }
  add(`PRØV 3D-film (${rounds} runder)`, tr);
  if (process.env.HAKK_WHO === '2') console.log('DOM-skrivere i PRØV:\n' + Object.entries(await pg.evaluate(() => window.__hk.src)).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => `${String(v).padStart(6)} ${k}`).join('\n'));
  if (process.env.HAKK_WHO) console.log('DOM i PRØV:', JSON.stringify(Object.entries(await pg.evaluate(() => window.__hk.who)).sort((a, b) => b[1] - a[1]).slice(0, 15)));
  if (prof) { const { profile } = await prof.send('Profiler.stop'); fs.writeFileSync(process.env.HAKK_PROF, JSON.stringify(profile)); }
  if (shotDir) await pg.screenshot({ path: path.join(shotDir, 'r334_beta2_prov.png'), timeout: 90000 });
  const hk = await pg.evaluate(() => window.__game.evLog.filter((e) => e.type === 'hakk').map((e) => e.detail));
  console.log('hakk-logg i spillet:', hk.length ? hk.slice(0, 6).join(' | ') : '(ingen)');
  await ctx.close(); await b.close(); srv.close();
  const bad = L.checkHitchBudget(rows);
  for (const m of bad) console.log('FEIL', m);
  if (errs.length) console.log('FEIL konsoll:', errs.slice(0, 4).join(' | '));
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(rows.map((r) => ({ ...r, frames: r.frames.map((f) => ({ ms: f.ms, js: f.js, kb: f.kb, upTex: f.upTex, comp: f.comp, prog: f.prog, geo: f.geo, mut: f.mut, ev: f.ev })) })), null, 1));
  console.log(bad.length || errs.length ? 'hakk: FEILET' : 'hakk: ok');
  process.exit(bad.length || errs.length ? 1 : 0);
})().catch((e) => { console.error('hakk: FEILET', e.message); process.exit(1); });
