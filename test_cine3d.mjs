// R327: 3D-filmkamera når tiny går over broen (BETA 2). Bildevalg (aldri likt to ganger på rad), sveip uten hopp, sakte film,
// vegger/møbler/broen, spilleren tar over, og tilbake til byggeskjermen etterpå. Kjører en ekte prøve på sted 16 med fasiten (samme fysikk som spillet).
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const C = await import('./build_cine3d_logic.js'), V = await import('./build_cine3d_view.js'), THREE = await import('three');
(await import('./build_calmcine_logic.js')).setCalmFilm({ on: false });   // R389: her prøves filmen med flere bilder (⚙ «Rolig brofilm» av); den rolige har de samme kravene i test_wizard.mjs og test_r389.mjs
const GP = await import('./grid_play.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), BW = await import('./build_world.js'), H3 = await import('./build_hero3d_logic.js');

// ---- hvem får 3D-filmkameraet ----
{
  const s16 = { id: 'lab16' }, s8 = { id: 'lab8' }, ok = { world: true, hero: true };
  assert.ok(C.cine3dOn({ ...ok, site: s16 }), 'standard: på');
  assert.ok(C.cine3dOn({ ...ok, site: s8 }) && C.cine3dOn({ ...ok, site: { id: 'hylle2' } }), 'R361: standard på alle steder');
  assert.ok(C.cine3dOn({ ...ok, site: s8, mode: 'beta' }) && !C.cine3dOn({ ...ok, site: s16, mode: 'off' }), 'R450: det gamle valget «Bare BETA 2» gir alle steder; av er av');
  assert.ok(C.cine3dOn({ ...ok, site: s8, mode: 'on' }), 'Alle brobrett: på overalt');
  assert.ok(!C.cine3dOn({ ...ok, site: s16, mode: 'off' }), 'Av');
  assert.ok(!C.cine3dOn({ site: s16, world: false, hero: true }), 'krever Bygg i verden');
  assert.ok(!C.cine3dOn({ site: s16, world: true, hero: false }), 'krever 3D-tiny (ikke bil/kolonne)');
  assert.ok(!C.cine3dOn({ ...ok, site: s16, replay: true }), 'ikke i opptak');
  assert.ok(C.cine3dOn({ ...ok, site: s16, mode: 'tull' }), 'ukjent verdi = standard');
}
// ---- bildevalg ----
{
  assert.deepEqual(C.SHOTS3D, ['side', 'shoulder', 'low', 'face', 'orbit'], 'fem bilder');
  const r = C.rng(5); let prev = null;
  for (let i = 0; i < 500; i++) { const s = C.pickShot3(prev, r()); assert.ok(C.SHOTS3D.includes(s) && s !== prev, 'aldri samme bilde to ganger på rad'); prev = s; }
  for (const x of [0, 0.999999, 1, NaN, -1]) assert.ok(C.SHOTS3D.includes(C.pickShot3('side', x)) && C.pickShot3('side', x) !== 'side');
  assert.ok(C.repeats(['a', 'a']) && !C.repeats(['a', 'b', 'a']));
  assert.match(C.cine3dLog('lab16', ['side', 'face', 'low'], { slows: 2, taken: 'dra' }), /^R327 3D-filmkamera lab16: side → ansikt → nedenfra, sakte film 2×, spilleren tok over \(dra\)$/);
}
// ---- vegger, møbler og broen ----
{
  const room = { x0: 0, x1: 20, z0: -10, z1: 10, height: 12 }, box = { min: [8, 0, 2], max: [12, 4, 6] };
  const p = C.safeCam([25, -3, 30], [10, 2, 0], { room, floorY: 0, boxes: [] });
  assert.ok(p[0] <= 20 - C.CINE3D.margin && p[2] <= 10 - C.CINE3D.margin && p[1] >= C.CINE3D.margin, `inne i rommet (${p.map((x) => x.toFixed(1))})`);
  const q = C.safeCam([10, 2, 9], [10, 2, 0], { room, floorY: 0, boxes: [box] });
  assert.ok(C.firstHit([10, 2, 0], q, [box]) === null && q[2] < 2, `trukket inn foran møbelet (z ${q[2].toFixed(2)})`);
  assert.equal(C.firstHit([10, 2, 3], [10, 2, 9], [box]), null, 'blikkpunkt inne i en boks (står på kanten) er ingen hindring');
  const site = { x: 10, y: 3, z: 0, d: 4, h: 6 }, span = { x0: 5, x1: 15, y: 3 };
  const r = C.safeCam([10, 4, 0.5], [10, 3.5, 0], { room, floorY: 0, boxes: [], site, span });
  assert.ok(r[2] >= 2 + C.CINE3D.deckPad - 1e-9, 'aldri inne i broens dybde');
}

// ---- en ekte prøve på sted 16 (BETA 2) med fasiten ----
const F = await import('./build_family.js');   // samme fysikk som i PRØV
const lab = JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8'));
const site = lab.build.sites.find((q) => q.id === 'lab16');
const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods;
assert.ok(GP.applySpec(B, site.grid.solution).ok, 'fasiten lagt');
const pass = new Set(G.passAny(B)), depth = BW.worldMeshDepth(site);
const u0 = site.start.u, u1 = site.goal.u, span = { x0: site.x + Math.min(u0, u1), x1: site.x + Math.max(u0, u1), y: site.y + Math.max(site.start.v, site.goal.v) };
const floorY = Math.max(0, ...lab.boxes.filter((b) => b.type === 'floor').map((b) => b.max[1]));
const boxes = lab.boxes.filter((b) => !b.built && b.type !== 'floor' && b.min && b.max && !(b.min[2] > (site.z || 0) + 1));
const env = { site: { x: site.x, y: site.y, z: site.z, w: site.w, h: site.h, d: BW.siteDepth(site) }, span, room: lab.room, floorY, boxes, aspect: 390 / 664, mid: (span.x0 + span.x1) / 2, side: -1 };
const inBox = (p) => boxes.some((b) => p[0] > b.min[0] && p[0] < b.max[0] && p[1] > b.min[1] && p[1] < b.max[1] && p[2] > b.min[2] && p[2] < b.max[2]);

// spiller én prøve (med en sekkrunde) gjennom view-modulen slik build.js gjør det. take = { at (s), kind } eller null
function play({ take = null, seed = 1, stopAt = null } = {}) {
  const scene = new THREE.Scene(), cls = new Set(), root = { classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c) } }, logs = [];
  const v = V.createCine3dView({ THREE, scene, logEv: (t, d) => logs.push(d), root });
  assert.ok(scene.children.includes(v.mesh) && v.mesh.visible === false && v.mesh.instanceColor, 'broen i 3D ligger skjult i scenen fra start (forvarmes), med farge per bit');
  const dt = 1 / 60, rec = { cams: [], ks: [], tempo: [], phases: [], classes: [], bits: 0 };
  let acc = 0, sim = BP.createSim(G.simDefAuto(B).def, { load: 'figure', ...F.famOpts(site), walk: true }), nb = 0, t = 0, endT = null, rounds = 0, finished = false;
  v.begin({ site, dir: 1, env });
  for (let i = 0; i < 60 * 60 && !(finished && v.phase === 'off'); i++) {
    t += dt;
    if (!finished) {
      acc += v.tempo; while (acc >= 1 && sim.state.state === 'run') { acc -= 1; sim.step(); }
      if (sim.state.state !== 'run') { if (endT === null) endT = t; if (t - endT > C.CINE3D.holdT) { if (rounds === 0 && sim.state.state === 'won') { rounds++; endT = null; sim = BP.createSim(G.simDefAuto(B).def, { load: 'figure', ...F.famOpts(site), walk: true, massK: 1.5 }); v.begin({ site, dir: 1, env, round: true }); } else { finished = true; v.finish('ferdig'); } } }
      if (stopAt !== null && t >= stopAt && !finished) { finished = true; v.finish('stopp'); }
    }
    const pose = sim.pose(), f = pose.figure, fig = H3.heroPos(site, f), br = sim.breaks().length > nb; nb = sim.breaks().length;
    if (take && !v.taken && t >= take.at) { if (take.kind === 'klyp') { v.down(1, 100, 300, { fig }); v.down(2, 200, 300, { fig }); v.move(2, 230, 300, fig); v.move(2, 260, 300, fig); v.up(2); v.up(1); } else { v.down(1, 200, 300, { fig }); v.move(1, 240, 310, fig); v.move(1, 280, 320, fig); v.up(1); } }
    const c = v.frame(dt, { pose, pass, depth, fig, done: sim.state.state !== 'run', broke: br, fell: f.v < -1 || sim.state.state === 'lost', won: sim.state.state === 'won', stress: Math.max(0, ...pose.parts.map((p) => (p.broken ? 0 : p.stress || 0))) });
    rec.bits = Math.max(rec.bits, v.count);
    if (c) { rec.cams.push(c); rec.ks.push(c.k); } rec.tempo.push(v.tempo); rec.phases.push(v.phase); rec.classes.push(cls.has('c3'));
  }
  return { v, logs, rec, scene, rounds, won: sim.state.state };
}

{
  const r = play();
  const list = r.logs.find((l) => /^R327 3D-filmkamera lab16: (side|skulder|nedenfra|ansikt|bue)/.test(l)) || '';
  const shots = list.replace(/^R327 3D-filmkamera lab16: /, '').split(/,/)[0].split(' → ');
  assert.ok(!C.repeats(shots), `aldri samme bilde to ganger på rad: ${shots.join(' → ')}`);
  assert.ok(new Set(shots).size >= 4, `minst fire ulike 3D-bilder i en prøve (${new Set(shots).size}: ${shots.join(', ')})`);
  assert.ok(/sakte film/.test(list), 'sakte film midt på broen (logget)');
  assert.ok(r.rec.tempo.some((x) => x < 0.6) && r.rec.tempo[r.rec.tempo.length - 1] === 1, 'tempoet går ned i sakte film og tilbake til fullt');
  assert.equal(r.rounds, 1, 'sekkrunden: kameraet blir i 3D (ny runde)'); assert.match(list, /2 runder/);
  assert.ok(r.rec.bits > 20, `broen i 3D følger prøven (${r.rec.bits} biter, ett tegnekall)`);
  // inn: k stiger mykt fra 0 til 1 på 0,5–0,8 s; ut: synker til 0, så av, og lerretet (byggeskjermen) er tilbake
  const kin = r.rec.ks.findIndex((k) => k >= 1); assert.ok(kin / 60 >= 0.5 && kin / 60 <= 0.8, `inn på ${(kin / 60).toFixed(2)} s`);
  for (let i = 1; i <= kin; i++) assert.ok(r.rec.ks[i] >= r.rec.ks[i - 1] - 1e-9, 'inn uten hopp');
  const out = r.rec.phases.indexOf('out'); assert.ok(out > 0, 'glir tilbake etter prøven');
  const ko = r.rec.ks.slice(out); for (let i = 1; i < ko.length; i++) assert.ok(ko[i] <= ko[i - 1] + 1e-9, 'ut uten hopp');
  assert.equal(r.rec.phases[r.rec.phases.length - 1], 'off', 'tilbake til byggeskjermen etterpå'); assert.equal(r.v.cam(), null);
  assert.ok(r.rec.classes[1] && !r.rec.classes[r.rec.classes.length - 1], 'byggeskjermens tegning toner ut under filmen og inn igjen etterpå');
  assert.equal(r.v.mesh.visible, false, '3D-broen skjules når filmen er over');
  assert.ok(r.logs.some((l) => /tilbake til byggeskjermen \(ferdig/.test(l)) && r.logs.some((l) => /: inn \(0\.65 s\)/.test(l)), 'inn og ut logget');
  // kameraet: aldri utenfor rommet, inne i et møbel eller i broen; myke bevegelser (ingen byks mellom to bilder)
  const m = C.CINE3D.margin, R = lab.room; let jump = 0, cuts = 0;
  for (const [i, c] of r.rec.cams.entries()) {
    const p = c.pos; assert.ok(p[0] >= R.x0 + m - 1e-6 && p[0] <= R.x1 - m + 1e-6 && p[2] >= R.z0 + m - 1e-6 && p[2] <= R.z1 - m + 1e-6 && p[1] >= floorY + m - 1e-6 && p[1] <= R.height - m + 1e-6, 'inne i rommet');
    assert.ok(!inBox(p), `aldri inne i et møbel (${p.map((x) => x.toFixed(2))})`);
    assert.ok(c.travel || !(p[0] > span.x0 && p[0] < span.x1 && Math.abs(p[2] - site.z) < BW.siteDepth(site) / 2 && p[1] > span.y - 1 && p[1] < span.y + site.h), 'aldri inne i broen');
    assert.ok(C.firstHit(c.look, p, boxes) === null, 'fri sikt til tiny');
    if (i) { const jj = Math.hypot(p[0] - r.rec.cams[i - 1].pos[0], p[1] - r.rec.cams[i - 1].pos[1], p[2] - r.rec.cams[i - 1].pos[2]); if (c.cut) { cuts++; continue; } if (jj > 0.8 && process.env.C3DBG) console.log(i, jj.toFixed(2), r.rec.cams[i - 1].shot, c.shot, c.phase, r.rec.cams[i - 1].pos.map((x) => x.toFixed(2)).join(), p.map((x) => x.toFixed(2)).join(), c.look.map((x) => x.toFixed(2)).join()); jump = Math.max(jump, jj); }
  }
  assert.equal(cuts, 0, 'R353: ingen rene klipp');   // buen over broen (travel) sjekkes mot de ekte bitene i test_wizard.mjs
  assert.ok(jump < 1.2, `ingen byks i kameraet (største flytt på ett bilde ${jump.toFixed(2)}, ${cuts} klipp)`);
  console.log(`  prøve sted 16: ${shots.join(' → ')}; ${r.rec.bits} biter; største flytt ${jump.toFixed(2)} per bilde, ${cuts} klipp; ${r.rec.cams.length} bilder`);
}
// spilleren tar over: filmkameraet stopper (ingen nye bilder, ingen sakte film), kameraet kan dreies, og etterpå tilbake til byggeskjermen
for (const kind of ['dra', 'klyp']) {
  const r = play({ take: { at: 2, kind } }), i2 = 120;
  assert.ok(r.logs.some((l) => l.includes(`spilleren tok over (${kind})`)), `${kind}: logget`);
  const after = r.rec.cams.slice(i2 + 2).filter((c) => c.phase === 'run');
  assert.ok(after.length > 60 && after.every((c) => c.shot === 'spiller'), `${kind}: filmkameraet stopper resten av prøven`);
  assert.ok(r.rec.tempo.slice(i2 + 30).every((x) => x === 1), `${kind}: ingen sakte film etter overtakelse (R338: en sakte film glir ut på ${C.SLOW_OUT ?? 0.35} s)`);
  for (let i = i2 + 1; i < i2 + 30; i++) assert.ok(r.rec.tempo[i] >= r.rec.tempo[i - 1] - 1e-9, `${kind}: tempoet stiger mykt etter overtakelsen`);
  assert.equal(r.rec.phases[r.rec.phases.length - 1], 'off', `${kind}: tilbake til byggeskjermen etterpå`);
}
{ // STOPP midt i: glir tilbake med en gang
  const r = play({ stopAt: 3 });
  assert.ok(r.logs.some((l) => /tilbake til byggeskjermen \(stopp/.test(l)) && r.rec.phases[r.rec.phases.length - 1] === 'off', 'STOPP: tilbake til byggeskjermen');
}
{ // logikken alene: STOPP i inn-overgangen hopper ikke
  const c = C.createCine3d({ seed: 3, env }); const fig = [site.x - 8, site.y, site.z];
  let last = null; for (let i = 0; i < 15; i++) last = c.step(1 / 60, { fig }); const k0 = last.k; c.finish(); const v1 = c.step(1 / 60, { fig });
  assert.ok(Math.abs(v1.k - k0) < 0.08, `ut fra midt i inn: k ${k0.toFixed(2)} → ${v1.k.toFixed(2)}`);
  assert.equal(C.createCine3d({ env }).finish(), true, 'finish uten bilde: rett av');
}

// ---- koblingene ----
{
  const bj = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8'), mj = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
  assert.ok(/c3Start\(round\)/.test(bj) && /c3Step\(dt\)/.test(bj) && /c3v\.tempo/.test(bj) && /c3Hold\(\)/.test(bj), 'build.js: start, steg, sakte film og pause');
  assert.ok(/c3v\.down\(/.test(bj) && /c3v\.move\(/.test(bj) && /c3v\.up\(/.test(bj), 'build.js: berøring (ta over)');
  assert.ok(/sl\('buildcine3d', 'bygging'/.test(mj) && /bld\.world\.cine3d\?\.\(\)/.test(mj) && /bwBlend\(v, \{ pos: k3\.pos/.test(mj), 'main.js: valg i ⚙ → Bygging og kameraet blandet med sidevisningen');
  const ih = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8'); assert.ok(ih.includes("'build_cine3d_logic'") && ih.includes("'build_cine3d_view'"), 'index.html laster modulene');
  assert.ok((await import('./settings_text.js')).SETTING_TEXT.buildcine3d?.length >= 2, 'tekst nb+en');
  const ch = (await import('./changes_data.js')).CHANGES.find((x) => x.id === 'r327-filmkamera-3d'); assert.ok(ch && ch.level === 'bygglab' && /BETA 2/.test(ch.how), 'NYTT-rad med test via BETA 2');
  assert.ok((await import('./changes_text.js')).CHANGES_TEXT['r327-filmkamera-3d']?.[1], 'NYTT-rad på engelsk');
}
console.log('3D-filmkamera (R327) grønn');
