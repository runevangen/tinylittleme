// R303: bygg i verden (Brobygging 2.0): kameraet i sidevisning treffer byggeskjermens visning, av som standard; R316: på alle brobrett
import assert from 'node:assert/strict';
import fs from 'node:fs';
const THREE = await import('./lib/three.module.min.js');
const Wl = await import('./build_world_logic.js');
// toScreen uten 2,5D (samme formel som build_logic.js; build_logic.js importerer DOM-frie moduler, men holdes utenfor her for å teste formelen mot kilden)
const src = fs.readFileSync('build_logic.js', 'utf8');
assert.ok(/return \{ x: w \/ 2 \+ p, y: h \/ 2 \+ \(view\.oy \|\| 0\) - q \};/.test(src), 'toScreen er som testen forventer');
const toScreen = (view, w, h, u, v) => ({ x: w / 2 + (u - view.cu) * view.scale, y: h / 2 + (view.oy || 0) - (v - view.cv) * view.scale });

// worldOn: ikke i kinomodus, bare når valget er på; R316: på alle brobrett som standard, 'lab' = bare i Byggeskolen (som før)
assert.equal(Wl.worldOn({}), false, 'av som standard');
assert.equal(Wl.worldOn({ on: true, lab: false }), true, 'R316: også på vanlige brobrett');
assert.equal(Wl.worldOn({ on: true, lab: false, scope: 'all' }), true);
assert.equal(Wl.worldOn({ on: true, lab: false, scope: 'lab' }), false, 'scope lab: bare i Byggeskolen');
assert.equal(Wl.worldOn({ on: true, lab: true, scope: 'lab' }), true, 'scope lab: Byggeskolen som før');
assert.equal(Wl.worldOn({ on: true, lab: false, cine: true }), false, 'ikke i kinomodus på brobrett');
assert.equal(Wl.worldOn({ on: false, lab: false }), false, 'av = av på brobrett');
assert.deepEqual(Wl.WORLD_SCOPES, ['all', 'lab']);
// R316: Byggeskolen er uendret for alle kombinasjoner (begge scope gir samme svar som før R316 når lab er sann)
for (const on of [false, true]) for (const cine of [false, true]) for (const scope of ['all', 'lab']) assert.equal(Wl.worldOn({ on, lab: true, cine, scope }), on && !cine, `lab ${on} ${cine} ${scope}`);
// R316: 3D-tiny følger bygg i verden på alle brobrett (heroOn krever bare world, ikke Byggeskolen)
{ const H = await import('./build_hero3d_logic.js'); assert.equal(H.heroOn({ world: Wl.worldOn({ on: true, lab: false }), on: true, load: 'figure' }), true, '3D-tiny på brobrett'); assert.equal(H.heroOn({ world: Wl.worldOn({ on: true, lab: false, scope: 'lab' }), on: true }), false); }
// R316: kameraet passer på alle brobrett: for hvert vanlig byggested og en visning som viser hele stedet (bredde w + marg) på iPhone 14 og liggende,
// gir worldCam et kamera der stedets hjørner ligger innenfor skjermen, og fjernplanet rekker bak planet (store spenn som kjk2/verksted1)
{ const lv = fs.readdirSync('levels').filter((f) => f.endsWith('.level.json') && f !== 'bygglab.level.json'); let m = 0;
  for (const f of lv) for (const site of JSON.parse(fs.readFileSync(`levels/${f}`, 'utf8')).build?.sites || []) for (const [W, H] of [[390, 664], [844, 300], [360, 600]]) {
    const scale = Math.min(W / (site.w + 2), H / ((site.h || 10) + 2)), view = { scale, cu: 0, cv: (site.h || 10) / 2, oy: 0 }, c = Wl.worldCam(site, view, W, H, Wl.WORLD.fov);
    assert.ok(c && c.d > 0 && Number.isFinite(c.d), `${f} ${site.id}: kamera`);
    assert.ok(Wl.worldFar(c.d) > c.d + 40 && Wl.worldFog(c.d).near > c.d, `${f} ${site.id}: fjernplan og tåke bak planet (d ${c.d.toFixed(0)})`);
    const cam = new THREE.PerspectiveCamera(c.fov, W / H, 0.05, Wl.worldFar(c.d)); cam.position.set(...c.pos); cam.lookAt(...c.look); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    for (const [u, v] of [[-site.w / 2, 0], [site.w / 2, 0], [-site.w / 2, site.h || 10], [site.w / 2, site.h || 10]]) {
      const p = new THREE.Vector3(site.x + u, site.y + v, site.z || 0).project(cam); assert.ok(Math.abs(p.x) <= 1.0001 && Math.abs(p.y) <= 1.0001 && p.z < 1, `${f} ${site.id} ${W}x${H}: hjørnet (${u},${v}) på skjermen`); m++;
    }
  }
  assert.ok(m >= 17 * 3 * 4, `alle vanlige byggesteder sjekket (${m})`); }
assert.equal(Wl.worldOn({ on: true, lab: true, cine: true }), false, 'ikke i kinomodus');
assert.ok(/scope: buildWorldScope/.test(fs.readFileSync('main.js', 'utf8')) && /sl\('buildworldscope', 'admin'/.test(fs.readFileSync('main.js', 'utf8')), 'R316: valget buildworldscope (admin) styrer hvor');
assert.equal(Wl.worldOn({ on: false, lab: true }), false);
assert.equal(Wl.worldOn({ on: true, lab: true }), true);

// worldCam: et punkt i planet z = site.z projiseres til samme skjermpunkt som toScreen (innen 1 px)
const sites = JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')).build.sites;
const screens = [[390, 844], [360, 740], [844, 390], [1280, 720]];
const views = [{ scale: 17, cu: 0, cv: 6, oy: 0 }, { scale: 44, cu: -1.2, cv: 3.5, oy: -30 }, { scale: 90, cu: 4, cv: 1, oy: 22 }, { scale: 8, cu: 0.5, cv: 7, oy: 10 }];
let n = 0, worst = 0;
for (const site of [sites[1], sites[7], sites[15], { id: 'z', x: 3, y: -2, z: -7.5, w: 10, h: 6 }]) for (const [W, H] of screens) for (const view of views) for (const fov of [40, 50, 62]) {
  const c = Wl.worldCam(site, view, W, H, fov); assert.ok(c && c.d > 0, 'kamera finnes');
  assert.ok(Math.abs(c.d - H / (2 * view.scale * Math.tan((fov * Math.PI) / 360))) < 1e-9, 'avstanden følger formelen');
  assert.equal(c.pos[2] - c.look[2], c.d, 'rett foran planet, langs −z'); assert.equal(c.pos[0], c.look[0]); assert.equal(c.pos[1], c.look[1]); assert.equal(c.look[2], site.z || 0);
  const cam = new THREE.PerspectiveCamera(fov, W / H, 0.05, 4000); cam.position.set(...c.pos); cam.lookAt(...c.look); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  for (const [u, v] of [[0, 0], [-site.w / 2, 0], [site.w / 2, site.h], [2.3, 4.1], [-3.7, 1.5]]) {
    const p = new THREE.Vector3(site.x + u, site.y + v, site.z || 0).project(cam), sx = (p.x + 1) / 2 * W, sy = (1 - p.y) / 2 * H, t = toScreen(view, W, H, u, v);
    const e = Math.hypot(sx - t.x, sy - t.y); worst = Math.max(worst, e); n++;
    assert.ok(e < 1, `${site.id} ${W}x${H} skala ${view.scale} fov ${fov} (${u},${v}): ${e.toFixed(3)} px`);
  }
}
assert.equal(Wl.worldCam(null, views[0], 390, 844), null); assert.equal(Wl.worldCam(sites[0], { scale: 0 }, 390, 844), null);
// visningsnøkkelen endres når visningen endres (dra, klyp, tilpass, sted)
const k0 = Wl.viewKey(sites[1], views[1], 390, 844, 50);
assert.notEqual(k0, Wl.viewKey(sites[1], { ...views[1], cu: 0 }, 390, 844, 50)); assert.notEqual(k0, Wl.viewKey(sites[1], { ...views[1], scale: 50 }, 390, 844, 50)); assert.notEqual(k0, Wl.viewKey(sites[7], views[1], 390, 844, 50)); assert.equal(k0, Wl.viewKey(sites[1], { ...views[1] }, 390, 844, 50));

// tele-kameraet står langt unna: det som ligger helt foran planet skjules, tåke og fjernplan følger avstanden
assert.ok(Wl.WORLD.fov >= 6 && Wl.WORLD.fov <= 20, 'liten synsvinkel som standard (nesten flatt sideriss)');
assert.equal(Wl.inFront(20, 0), true, 'fremre vegg skjules'); assert.equal(Wl.inFront(-8, 0), false, 'hyllene står'); assert.equal(Wl.inFront(0.5, 0), false, 'like foran planet står'); assert.equal(Wl.inFront(NaN, 0), false);
{ const c = Wl.worldCam(sites[1], views[3], 390, 664, Wl.WORLD.fov), f = Wl.worldFog(c.d); assert.ok(f.near > c.d && f.far > f.near, 'tåka starter bak planet'); assert.ok(Wl.worldFar(c.d) > c.d + 40, 'fjernplanet rekker bakveggen'); assert.equal(Wl.worldFar(1), 400); }
// en lagret «Frys og zoom» slår på «Bygg i verden» én gang
{ const m = new Map([['tlm.buildfreeze', true]]), st = { get: (k, d) => (m.has(k) ? m.get(k) : d), set: (k, v) => m.set(k, v) };
  assert.equal(Wl.migrateFreeze(st), true); assert.equal(m.get('tlm.buildinworld'), true); assert.equal(Wl.migrateFreeze(st), false, 'bare én gang');
  const m2 = new Map(), st2 = { get: (k, d) => (m2.has(k) ? m2.get(k) : d), set: (k, v) => m2.set(k, v) }; assert.equal(Wl.migrateFreeze(st2), false); assert.equal(m2.has('tlm.buildinworld'), false); }

// valget: under Bygging, av som standard; «Frys og zoom» er borte
const main = fs.readFileSync('main.js', 'utf8');
assert.ok(/fl\('buildinworld', 'bygging'/.test(main) && /tlm\.buildinworld', null\)/.test(main) && /buildWorldChoice\(buildInWorld\)/.test(main) && /migrateNewBuild\(store\)/.test(main), 'valget ligger under Bygging, på som standard (R361)');
assert.ok(!/buildfreeze'|build_freeze|freezeStart/.test(main), 'frys og zoom er fjernet fra main.js');
assert.ok(!fs.existsSync('build_freeze.js') && !fs.existsSync('test_freeze.mjs'), 'build_freeze.js og test_freeze.mjs er borte');
assert.ok(/'build_world_logic'/.test(fs.readFileSync('index.html', 'utf8')) && !/'build_freeze'/.test(fs.readFileSync('index.html', 'utf8')), 'index.html laster den nye modulen');
assert.ok(/'buildinworld'/.test(fs.readFileSync('settings_util.js', 'utf8')) && !/buildfreeze/.test(fs.readFileSync('settings_util.js', 'utf8')), 'undergruppen Byggeskolen og Bygglab');
const st = await import('./settings_text.js'); assert.ok(st.SETTING_TEXT.buildinworld?.length >= 2, 'tekst nb+en');
// byggeskjermen: gjennomsiktig i denne modusen, ingen diorama/2,5D, og kamera-avtalen for R304/R305
const b = fs.readFileSync('build.js', 'utf8');
assert.ok(/realNow = \(\) => !!active && !inWorld\(\)/.test(b), 'ingen diorama i verden');
assert.ok(/const t25 = !!getView25\(\) && !inWorld\(\)/.test(b), 'ingen 2,5D i verden');
assert.ok(/get on\(\) \{ return inWorld\(\); \}, get view\(\)/.test(b) && /cam: \(\) => worldCamNow\(\)/.test(b), 'bld.world = { on, view, site, cam() }');
assert.ok(/#bld\.inworld\{background:transparent\}/.test(Wl.WORLD_CSS) && /body\.bldworld #stick/.test(Wl.WORLD_CSS) && /body\.bldworld #btnJump/.test(Wl.WORLD_CSS), 'gjennomsiktig, og spillets knapper synes ikke');
// alt i spillet som ligger under byggeskjermen (z-index < 7) skjules, også infokortet «Sted N/16» og meldinger
for (const id of ['infocard', 'toast', 'goals', 'stick', 'btnJump', 'btnGrab', 'hud', 'topband', 'btnBuild', 'btnBuildCard']) assert.ok(Wl.WORLD_CSS.includes(`body.bldworld #${id},`) || Wl.WORLD_CSS.includes(`body.bldworld #${id}{`), `#${id} synes ikke gjennom`);
assert.ok(!Wl.WORLD_HIDDEN.includes('qbtn') && !Wl.WORLD_HIDDEN.includes('qpop'), '⚑ ligger over byggeskjermen og skal ikke skjules');
{ const html = fs.readFileSync('index.html', 'utf8');
  for (const m of html.matchAll(/#([A-Za-z]+)\{[^}]*position:fixed[^}]*z-index:([0-6])\b/g)) if (['infocard', 'toast'].includes(m[1])) assert.ok(Wl.WORLD_HIDDEN.includes(m[1]), `#${m[1]} (z-index ${m[2]}) skjules`); }
assert.ok(/if \(bld\.active && bld\.world\.on\) \{ worldFrame\(dt\); return; \}/.test(main), 'verden tegnes ekte (R109-pausen gjelder ikke)');
console.log(`bygg i verden (R303) grønn: ${n} punkter, største avvik ${worst.toFixed(4)} px`);

// R343: uten eget valg er Bygg i verden på i Byggeskolen og av på andre brett; eget valg gjelder overalt
assert.equal(Wl.worldChoice(null, true), true); assert.equal(Wl.worldChoice(undefined, true), true); assert.equal(Wl.worldChoice(null, false), true, 'R361: på overalt');
{ // R361: gamle valg settes til det nye én gang, og senere valg beholdes
  const d = { 'tlm.buildinworld': false, 'tlm.buildcine3d': 'beta', 'tlm.buildphys': 'ingenior', 'tlm.buildsack': true, 'tlm.annet': 7 }, st = { get: (k, x) => (k in d ? d[k] : x), set: (k, v) => { d[k] = v; } };
  assert.deepEqual(Wl.migrateNewBuild(st), ['buildinworld', 'buildcine3d', 'buildphys']); assert.equal(d['tlm.buildinworld'], null); assert.equal(d['tlm.buildcine3d'], 'on'); assert.equal(d['tlm.buildphys'], 'bro'); assert.equal(d['tlm.annet'], 7);
  d['tlm.buildinworld'] = false; assert.deepEqual(Wl.migrateNewBuild(st), []); assert.equal(d['tlm.buildinworld'], false, 'et valg etterpå beholdes'); }
assert.equal(Wl.worldChoice(false, true), false, 'slått av selv i Byggeskolen'); assert.equal(Wl.worldChoice(true, false), true);
console.log('test_world R343 ok');
