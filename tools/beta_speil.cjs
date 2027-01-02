// Bildet i speilet i nye Badet (beta, R476): rommet sett fra speilet, uten figurer og løse ting. Skriver tools/beta_speil_bad.webp, som beta_tex_bad.py legger i atlaset.
// Kjør (etter en lysbaking): NODE_PATH=$(npm root -g) node tools/beta_speil.cjs && python3 tools/beta_tex_bad.py atlas && node tools/beta_rom.mjs --rom bad
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])), p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f; if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
(async () => {
  await new Promise((ok) => srv.listen(0, ok)); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: 960, height: 600 }, locale: 'nb-NO' }), p = await c.newPage();
  await p.goto(`http://localhost:${srv.address().port}/?level=bad&nextgfx=1`); await p.waitForFunction(() => window.__game?.next?.()?.meshes, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  const img = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; const { scene, renderer, camera } = window.__game, W = 640, H = 1104, x0 = -6.65, x1 = 3.05, y0 = 19.75, y1 = 36.45, zs = -24.7, eye = [-3, 27, 3], d = eye[2] - zs;   // øyet speiles bak speilet; ruta er speilflaten
    const cam = camera.clone(), keep = (o) => { for (let q = o; q; q = q.parent) if (/^ng_/.test(q.name || '') && !/blob|ute/.test(q.name)) return true; return false; }, off = [];
    scene.traverse((o) => { if ((o.isMesh || o.isLine || o.isPoints || o.isSprite) && o.visible && !keep(o) && !o.userData.win && !/hage|garden/.test(o.name || '')) { o.visible = false; off.push(o); } });
    cam.position.set(eye[0], eye[1], zs - d); cam.up.set(0, 1, 0); cam.lookAt(eye[0], eye[1], 50); cam.updateMatrixWorld(true); cam.matrixAutoUpdate = false; cam.updateProjectionMatrix = () => {};
    const n = d + 0.9, k = n / d, f = 200; cam.projectionMatrix.makePerspective(-(x1 - eye[0]) * k, -(x0 - eye[0]) * k, (y1 - eye[1]) * k, (y0 - eye[1]) * k, n, f); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setRenderTarget(null); renderer.render(scene, cam); const q = document.createElement('canvas'); q.width = W; q.height = H; const g = q.getContext('2d'); g.translate(W, 0); g.scale(-1, 1); g.drawImage(renderer.domElement, 0, 0); return q.toDataURL('image/webp', 0.92);
  });
  fs.writeFileSync(path.join(__dirname, 'beta_speil_bad.webp'), Buffer.from(img.split(',')[1], 'base64')); console.log('tools/beta_speil_bad.webp'); await b.close(); srv.close();
})();
