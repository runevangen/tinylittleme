// R328: 3D-filmkameraet. (1) Lasten «Tung sekk» (id car) er tiny med sekk (R277), ikke en bil: ingen kasse/hjul i 3D, og 3D-tiny står med
// føttene på dekket. (2) Siktlinja: ingen bygde deler mellom kameraet og tiny, og ingen bjelke som fyller bildet. Kjører ekte prøver på sted 16 (BETA 2).
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
import { setGlide } from './build_cine3d_glide_logic.js';
setGlide({ noCut: false });   // R353: kravet «fri sikt i hvert bilde» (R328) gjelder siktsjekken med klipp; uten klipp (standard) får kameraet tid til å gli dit, målt i test_wizard.mjs
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const C = await import('./build_cine3d_logic.js'), V = await import('./build_cine3d_view.js'), THREE = await import('three');
(await import('./build_calmcine_logic.js')).setCalmFilm({ on: false });   // R389: her prøves filmen med flere bilder (⚙ «Rolig brofilm» av); den rolige har de samme kravene i test_wizard.mjs og test_r389.mjs
const GP = await import('./grid_play.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), BW = await import('./build_world.js'), H3 = await import('./build_hero3d_logic.js'), J = await import('./build_juice_logic.js'), LD = await import('./build_loads.js');

// ---- hva lasten er i 3D ----
{
  for (const id of LD.LOAD_IDS) assert.equal(C.c3Load(id), 'hero', `${id}: tiny med sekk i 3D (R277), aldri en bil`);
  assert.equal(C.c3Load('car'), 'hero', 'Tung sekk (car) er tiny, ikke en bil');
  assert.equal(C.c3Load('convoy'), 'many', 'kolonnen: flere tiny');
  assert.equal(C.c3Load('bil', { bil: { vehicle: true } }), 'vehicle', 'bare en last merket som kjøretøy tegnes som bil');
  assert.equal(C.c3Load('ukjent'), 'hero');
  const s16 = { id: 'lab16' }, ok = { world: true, hero: true, site: s16 };
  assert.ok(C.cine3dOn({ ...ok, load: 'car' }), 'Tung sekk: 3D-filmen med 3D-tiny');
  assert.ok(!C.cine3dOn({ ...ok, load: 'convoy' }), 'kolonnen blir i byggeskjermen (bare én 3D-tiny)');
  assert.equal(C.wheelFeet(null), null);
  assert.deepEqual(C.wheelFeet({ wheels: [{ u: 1, v: 2 }, { u: 3, v: 2.2 }], wr: 0.3 }), { u: 2, v: 2.1 - 0.3 }, 'føttene midt mellom hjulene, på dekket (hjulsenter minus radius)');
}
// ---- siktlinja (ren geometri) ----
{
  const beam = { x: 0, y: 1, z: 0, a: 0, l: 2, h: 0.4, d: 1 };
  assert.ok(Math.abs(C.obbT([0, 1, 5], [0, 1, -5], beam) - 0.45) < 1e-9, 'treff der linja går inn i bjelken');
  assert.equal(C.obbT([0, 3, 5], [0, 3, -5], beam), null, 'over bjelken: fri sikt');
  const tilt = { ...beam, a: Math.PI / 4 };   // skrå stav: (0.9, 0.9) ligger langs staven, (0.9, -0.9) gjør ikke
  assert.ok(C.inObb([0.6, 1.6, 0], tilt) && !C.inObb([0.6, 0.4, 0], tilt), 'skrå bokser (vinkel om z)');
  const fig = [0, 0, 0], obs = [{ x: 0, y: 0.6, z: 2, a: 0, l: 3, h: 2, d: 0.3 }];   // en stav mellom kameraet (z = 5) og tiny
  assert.notEqual(C.sightHit([0, 0.8, 5], [0, 0.85, 0], obs), null, 'staven står i veien');
  assert.ok(!C.sightClear([0, 0.8, 5], fig, obs), 'blokkert bilde');
  assert.ok(C.sightClear([0, 0.8, -5], fig, obs), 'fra andre siden: fri sikt');
  assert.ok(!C.sightClear([0, 0.8, 2.3], fig, obs), 'inntil staven: blokkert (den fyller bildet)');
  assert.ok(C.sightClear([0, 0.8, 5], fig, [{ x: 0, y: 0, z: 0, a: 0, l: 3, h: 0.2, d: 2 }]), 'planken han står på er ingen hindring');
  assert.ok(C.inFrame([0, 1, -5], [0, 1, 0], 40, 0.5, [0, 1.5, 0]) && !C.inFrame([0, 1, -5], [0, 1, 0], 40, 0.5, [2, 1, 0]) && !C.inFrame([0, 1, -5], [0, 1, 0], 40, 0.5, [0, 1, -6]), 'inne i bildet: midt i ja, langt til siden eller bak kameraet nei');
  const m = C.variantCam({ pos: [1, 2, -4], look: [0, 1, 0], fov: 40 }, 1, 0); assert.deepEqual(m.pos, [1, 2, 4], 'variant 1: speilet til andre siden');
  const h = C.variantCam({ pos: [1, 2, -4], look: [0, 1, 0], fov: 40 }, 2, 0); assert.ok(h.pos[1] > 2 && h.pos[2] === -4, 'variant 2: høyere');
  const n = C.variantCam({ pos: [0, 1, -6], look: [0, 1, 0], fov: 40 }, 4, 0); assert.ok(Math.abs(n.pos[2]) < 6 && Math.abs(n.pos[2]) >= C.CINE3D.minDist, 'variant 4: nærmere');
  const wall = [{ x: 0, y: 1, z: -1.5, a: 0, l: 8, h: 6, d: 0.3 }];   // en vegg av deler like foran kameraet: dekker hele bildet
  assert.ok(C.coverFrac([0, 1, -3], [0, 1, 0], 48, 0.5, wall) > 0.9 && C.coverFrac([0, 1, -3], [0, 1, 0], 48, 0.5, []) === 0, 'hvor mye av bildet bygde deler dekker');
  assert.equal(C.coverFrac([0, 1, -3], [0, 1, 0], 48, 0.5, [{ ...wall[0], y: -4 }], { feetY: 0 }), 0, 'deler under føttene (dekket) teller ikke');
  // filmkameraet alene: et bilde som er blokkert av en vegg av staver flytter seg eller bytter bilde, og logger det
  const site = { x: 0, y: 0, z: 0, w: 10, h: 6, d: 2 }, span = { x0: -5, x1: 5, y: 0 };
  const wallF = [{ x: 0, y: 1.5, z: 1.4, a: 0, l: 12, h: 3, d: 0.3 }];   // forsiden er stengt: bare baksiden ser ham
  const cam = C.createCine3d({ seed: 2, env: { site, span, obs: wallF, side: 1, aspect: 0.46 } });
  let bad = 0; for (let i = 0; i < 600; i++) { const v = cam.step(1 / 60, { fig: [-4 + i * 0.012, 0, 0] }); if (v && v.phase === 'run' && !v.sw && !C.sightClear(v.pos, [-4 + i * 0.012, 0, 0], wallF)) bad++; }
  assert.equal(bad, 0, 'alle bilder (utenom sveip) ser tiny når forsiden er stengt');
  assert.ok(cam.sight.variant + cam.sight.shot > 0, `siktlinja rettet (${JSON.stringify(cam.sight)})`);
  assert.match(C.cine3dLog('lab16', ['side', 'face'], { sight: cam.sight }), /siktlinje \(R328\): \d+ flyttet, \d+ byttet bilde, 0 uten fri sikt$/);
}

// ---- ekte prøver på sted 16 (BETA 2) med fasiten ----
const F = await import('./build_family.js');   // samme fysikk som i PRØV
const lab = JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8'));
const site = lab.build.sites.find((q) => q.id === 'lab16');
const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods;
assert.ok(GP.applySpec(B, site.grid.solution).ok, 'fasiten lagt');
const pass = new Set(G.passAny(B)), depth = BW.worldMeshDepth(site);
const u0 = site.start.u, u1 = site.goal.u, span = { x0: site.x + Math.min(u0, u1), x1: site.x + Math.max(u0, u1), y: site.y + Math.max(site.start.v, site.goal.v) };
const floorY = Math.max(0, ...lab.boxes.filter((b) => b.type === 'floor').map((b) => b.max[1]));
const boxes = lab.boxes.filter((b) => !b.built && b.type !== 'floor' && b.min && b.max && !(b.min[2] > (site.z || 0) + 1));
const aspect = 390 / 664, env = { site: { x: site.x, y: site.y, z: site.z, w: site.w, h: site.h, d: BW.siteDepth(site) }, span, room: lab.room, floorY, boxes, aspect, mid: (span.x0 + span.x1) / 2, side: -1 };

// slik build.js gjør det: lasten med hjul gir føttene på dekket (c3Car), og bare et kjøretøy sendes som «cars»
function play(load, { obs = undefined } = {}) {
  const scene = new THREE.Scene(), logs = [], v = V.createCine3dView({ THREE, scene, logEv: (t, d) => logs.push(d) });
  const sim = BP.createSim(G.simDefAuto(B).def, { load, ...F.famOpts(site), walk: true }); let acc = 0, done = false;
  v.begin({ site, dir: 1, env: obs === undefined ? env : { ...env, obs } });
  const rec = { frames: 0, out: 0, blocked: 0, covered: 0, cars: 0, bits: 0, feet: [], worst: 0 };
  for (let i = 0; i < 60 * 40 && v.phase !== 'off'; i++) {
    acc += v.tempo; while (acc >= 1 && sim.state.state === 'run') { acc -= 1; sim.step(); }
    const pose = sim.pose(), f = pose.figure; let fig, cars = [];
    if (load === 'car') {
      const cp = J.carPose(f, [], pose.parts, pass), ft = C.wheelFeet(cp); fig = [site.x + ft.u, site.y + ft.v, site.z || 0];
      if (C.c3Load(load) === 'vehicle') cars = [cp];
      if (f.supported && sim.state.state === 'run') rec.feet.push(ft.v - (f.v - f.r));   // fysikkens kontaktpunkt mot dekket: bunnen av lasten
    } else fig = H3.heroPos(site, f);
    const t0 = performance.now();
    const c = v.frame(1 / 60, { pose, cars, pass, depth, fig, done: sim.state.state !== 'run', won: sim.state.state === 'won' });
    if (i > 30) rec.worst = Math.max(rec.worst, performance.now() - t0);
    rec.cars = Math.max(rec.cars, v.cars); rec.bits = Math.max(rec.bits, v.count);
    if (sim.state.state !== 'run' && !done) { done = true; v.finish('ferdig'); }
    if (c && c.phase === 'run' && !c.sw) {
      rec.frames++;
      if (!C.sightClear(c.pos, fig, v.obs)) rec.blocked++;
      if (v.obs.length && !(C.inFrame(c.pos, c.look, c.fov, aspect, [fig[0], fig[1] + C.CINE3D.head, fig[2]]) && C.inFrame(c.pos, c.look, c.fov, aspect, [fig[0], fig[1] + (c.shot === 'face' ? C.CINE3D.head * 0.5 : 0.1), fig[2]]))) rec.out++;
      if (C.coverFrac(c.pos, c.look, c.fov, aspect, v.obs, { feetY: fig[1] }) > C.CINE3D.coverMax || C.coverFrac(c.pos, c.look, c.fov, aspect, v.obs, { feetY: fig[1], far: C.CINE3D.coverFar }) > C.CINE3D.coverFarMax) rec.covered++;
    }
  }
  return { rec, logs, v, won: sim.state.state };
}
{
  const car = play('car'), fig = play('figure'), old = play('car', { obs: [] });
  assert.equal(car.rec.cars, 0, 'Tung sekk: ingen bil eller kasse i 3D-broen');
  assert.equal(car.rec.bits, fig.rec.bits, `Tung sekk og liten sekk gir like mange biter i 3D (bare broen, ${car.rec.bits})`);
  assert.ok(car.rec.feet.length > 60 && car.rec.feet.every((d) => Math.abs(d) < 0.3) && car.rec.feet.reduce((a, d) => a + Math.abs(d), 0) / car.rec.feet.length < 0.08, `føttene på dekket der fysikken har kontakt (snitt ${(car.rec.feet.reduce((a, d) => a + Math.abs(d), 0) / car.rec.feet.length).toFixed(3)}, største avvik ${Math.max(...car.rec.feet.map(Math.abs)).toFixed(3)}; før R328 stod han ${(0.34 * 2.3).toFixed(2)} over, på taket)`);
  for (const [name, r] of [['Tung sekk', car], ['liten sekk', fig]]) {
    assert.ok(r.rec.frames > 200, `${name}: filmen gikk (${r.rec.frames} bilder)`);
    assert.equal(r.rec.blocked, 0, `${name}: fri siktlinje til tiny i alle bilder (utenom sveip)`);
    assert.equal(r.rec.covered, 0, `${name}: ingen bjelke fyller bildet`);
    assert.equal(r.rec.out, 0, `${name}: tiny er inne i bildet (ikke ved kanten eller utenfor)`);
    assert.ok(r.rec.worst < 8, `${name}: filmens sjekk er billig (verste bilde ${r.rec.worst.toFixed(2)} ms i node)`);
    const list = r.logs.find((l) => /^R327 3D-filmkamera lab16: side/.test(l)) || '';
    assert.ok(!C.repeats(list.replace(/^R327 3D-filmkamera lab16: /, '').split(',')[0].split(' → ')), `${name}: aldri samme bilde to ganger på rad`);
  }
  assert.ok(old.rec.blocked > 0, `uten siktlinjesjekken ble tiny skjult i ${old.rec.blocked} bilder (det R328 retter)`);
  console.log(`  sted 16: Tung sekk ${car.rec.frames} bilder (før R328: ${old.rec.blocked} blokkert), liten sekk ${fig.rec.frames}; verste bilde ${Math.max(car.rec.worst, fig.rec.worst).toFixed(2)} ms (uten sjekken ${old.rec.worst.toFixed(2)} ms)`);
  const tung = car.logs.find((l) => /siktlinje/.test(l)); if (tung) console.log('  logg:', tung);
}
// et ekte kjøretøy (om det kommer): kasse og hjul i 3D, og ingen tiny oppå (build.js sender da ingen 3D-tiny)
{
  const scene = new THREE.Scene(), v = V.createCine3dView({ THREE, scene }), pose = BP.createSim(G.simDefAuto(B).def, { load: 'figure', walk: true }).pose();
  const a = v.drawBridge(site, pose, pass, depth, []), b = v.drawBridge(site, pose, pass, depth, [{ wheels: [{ u: -1, v: 0.4 }, { u: 0.1, v: 0.4 }], wr: 0.36 }]);
  assert.equal(b - a, 5, 'kjøretøy: én kasse og fire hjul'); assert.equal(v.cars, 1);
  assert.equal(v.obs.length, a, 'bare bygde deler er hindringer for siktlinja (ikke kjøretøyet)');
}
// ---- koblingene ----
{
  const bj = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8');
  assert.ok(/c3Load\(f\.load\) === 'vehicle'/.test(bj) && /wheelFeet\(cp\)/.test(bj), 'build.js: bil bare for kjøretøy, ellers 3D-tiny på dekket');
  assert.ok(/cine3dOn\(\{[^}]*load: simLoad/.test(bj), 'build.js: lasten avgjør om filmen brukes (kolonnen blir i byggeskjermen)');
  assert.ok(/hide: active \? worldMeshes\.get\(active\.id\)/.test(bj), 'build.js: et bygg som kommer i verdenen under filmen skjules (ingen dobbel bro)');
  const ch = (await import('./changes_data.js')).CHANGES.find((x) => x.id === 'r328-film-tiny'); assert.ok(ch && ch.level === 'bygglab' && /BETA 2/.test(ch.how), 'NYTT-rad med test via BETA 2');
  assert.ok((await import('./changes_text.js')).CHANGES_TEXT['r328-film-tiny']?.[1], 'NYTT-rad på engelsk');
}
// R373 (fra Rune): aldri for tett på tiny. Bildet viser minst roomH enheter i høyden der han står (før: ned til 0,3 på dette stedet)
{
  let min = Infinity, n = 0;
  for (let run = 0; run < 3; run++) {
    const v = V.createCine3dView({ THREE, scene: new THREE.Scene() }), sim = BP.createSim(G.simDefAuto(B).def, { load: 'figure', ...F.famOpts(site), walk: true }); let acc = 0, done = false; v.begin({ site, dir: 1, env: { ...env, aspect: 390 / 844 }, seed: run + 3 });
    for (let i = 0; i < 2400 && v.phase !== 'off'; i++) { acc += v.tempo; while (acc >= 1 && sim.state.state === 'run') { acc -= 1; sim.step(); } const pose = sim.pose(), fig = H3.heroPos(site, pose.figure), end = sim.state.state !== 'run', c = v.frame(1 / 60, { pose, cars: [], pass, depth, fig, done: end, won: sim.state.state === 'won' }); if (end && !done) { done = true; v.finish('ferdig'); } if (c && c.phase === 'run') { n++; min = Math.min(min, C.viewH(c.pos, fig, c.fov)); } }
  }
  assert.ok(n > 600 && min > C.CINE3D.roomH * 0.85, `hele tiny og litt rundt ham i alle bilder (minst ${min.toFixed(2)} enheter i høyden)`);
  assert.ok(C.roomyFov([0, 1, 1], [0, 0, 0], 34) === C.CINE3D.roomFov && C.tooTight([0, 1, 1], [0, 0, 0]) && C.roomyFov([0, 1, 9], [0, 0, 0], 40) === 40, 'trangt: videre bilde; god plass: uendret');
}
console.log('3D-filmkamera: tiny på dekket og fri sikt (R328) grønn');
