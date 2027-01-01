// R338: spilleren tar over filmkameraet (fra Rune). Tilstanden (ny PRØV / sekkrunde), 2D-filmkameraet (R300) og 3D-filmen (R327/R331):
// et drag eller klyp under PRØV stopper filmen resten av prøven, også i sekkrundene; neste PRØV starter filmen igjen; ingen rykk i overgangen.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const K = await import('./build_camtake_logic.js'), C = await import('./build_cine3d_logic.js'), V = await import('./build_cine3d_view.js'), C2 = await import('./build_cine_logic.js'), THREE = await import('three');
(await import('./build_calmcine_logic.js')).setCalmFilm({ on: false });   // R389: her prøves filmen med flere bilder (⚙ «Rolig brofilm» av); den rolige har de samme kravene i test_wizard.mjs og test_r389.mjs
const GP = await import('./grid_play.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), BW = await import('./build_world.js'), H3 = await import('./build_hero3d_logic.js');
const { SLOW_OUT } = await import('./flyt_logic.js');

// ---- tilstanden ----
{
  const t = K.createCamTake();
  assert.equal(t.start(false), true, 'ny PRØV: filmen styrer');
  assert.equal(t.taken, null);
  assert.equal(t.take('dra'), true, 'drag tar over'); assert.equal(t.take('klyp'), false, 'bare én overtakelse per prøve'); assert.equal(t.taken, 'dra');
  assert.equal(t.start(true), false, 'sekkrunde etter overtakelse: filmen styrer ikke');
  assert.equal(t.start(true), false, 'neste sekkrunde også');
  assert.equal(t.taken, 'dra');
  assert.equal(t.start(false), true, 'neste PRØV: filmen igjen'); assert.equal(t.taken, null);
  assert.equal(t.start(true), true, 'sekkrunde uten overtakelse: filmen styrer');
  assert.equal(t.take('tull'), true); assert.equal(t.taken, 'dra', 'ukjent type = dra');
  assert.equal(t.runs, 2); assert.equal(t.takes, 2);
  assert.ok(K.takeAllowed({ on: true, film: true, sim: true }), 'drag under PRØV med filmen på');
  assert.ok(!K.takeAllowed({ on: false, film: true, sim: true }), 'valget av');
  assert.ok(!K.takeAllowed({ on: true, film: true, sim: true, hold: true }), 'SAKTE/FORT-kanten tar ikke over');
  assert.ok(!K.takeAllowed({ on: true, film: true, sim: true, replay: true }), 'ikke i opptak');
  assert.ok(!K.takeAllowed({ on: true, film: false, sim: true }) && !K.takeAllowed({ on: true, film: true, sim: false }), 'bare med film under PRØV');
  assert.ok(!K.isTakeMove(3, 4) && K.isTakeMove(6, 8), 'et lite skjelv er ikke et drag (10 px)');
  assert.match(K.takeLine('lab5', 'klyp', '2d'), /^R338 filmkamera tatt over lab5 \(klyp, filmkamera i byggeskjermen\)/);
  assert.match(K.takeLine('lab16', 'dra', '3d'), /filmkamera tatt over lab16 \(dra, 3D-film\)/);
  assert.match(K.againLine('lab16'), /filmkamera på igjen lab16/);
  const mem = new Map(), store = { get: (k, d) => (mem.has(k) ? mem.get(k) : d), set: (k, v) => mem.set(k, v) };
  assert.equal(K.tipOnce(store), true, 'hjelpeteksten første gang'); assert.equal(K.tipOnce(store), false, 'bare én gang');
  assert.equal(K.tipOnce(null), false); assert.equal(K.tipOnce({ get: () => { throw new Error('x'); } }), false, 'tåler ødelagt lagring');
}

// ---- 2D-filmkameraet (R300) ----
{
  const base = { scale: 40, cu: 0, cv: 0, oy: 0 }, cam = C2.createCineCam({ base, dir: 1, seed: 3, mid: 0 });
  let v = null; for (let i = 0; i < 40; i++) v = cam.step(1 / 60, { fig: { u: -6 + i * 0.05, v: 0 } });
  for (let i = 0; i < 60; i++) v = cam.step(1 / 60, { fig: { u: -0.5 + i * 0.05, v: 0 } });   // midt på: sakte film
  assert.ok(cam.tempo < 1, 'sakte film midt på');
  const mine = { scale: 70, cu: 3, cv: 1, oy: 0 }, n0 = cam.list.length;
  assert.equal(cam.take('klyp', mine), true); assert.equal(cam.taken, 'klyp'); assert.equal(cam.take('dra'), false);
  const tempos = [];
  for (let i = 0; i < 240; i++) { v = cam.step(1 / 60, { fig: { u: 2 + i * 0.05, v: 0 }, done: i > 200, won: i > 200 }); tempos.push(cam.tempo); }
  assert.deepEqual(v, mine, 'bildet står der spilleren satte det');
  assert.equal(cam.list.length, n0, 'ingen nye bilder etter overtakelsen');
  for (let i = 1; i < tempos.length; i++) assert.ok(tempos[i] >= tempos[i - 1] - 1e-9, 'sakte film glir ut (ingen brå fart)');
  assert.ok(tempos[Math.ceil(SLOW_OUT * 60) + 2] === 1, 'full fart etter SLOW_OUT');
  assert.equal(cam.face({ won: true }).face, 'cheer', 'ansiktet følger fortsatt');
  // neste PRØV: filmen starter fra bildet spilleren satte (ingen hopp), med byggeskjermens bilde som base
  const c2 = C2.createCineCam({ base, from: mine, dir: 1, seed: 4, mid: 0 }), v1 = c2.step(1 / 60, { fig: { u: -6, v: 0 } });
  const v0 = C2.createCineCam({ base, dir: 1, seed: 4, mid: 0 }).step(1 / 60, { fig: { u: -6, v: 0 } });   // uten from: starter fra byggeskjermens bilde
  assert.ok(Math.abs(v1.scale - mine.scale) < Math.abs(v0.scale - mine.scale) && Math.abs(v1.cu - mine.cu) < Math.abs(v0.cu - mine.cu) && Math.abs(v1.scale - mine.scale) < 0.25 * Math.abs(mine.scale - base.scale) + 1, `første bilde glir fra spillerens bilde (${v1.scale.toFixed(1)}/${v1.cu.toFixed(2)}, uten from ${v0.scale.toFixed(1)}/${v0.cu.toFixed(2)})`);
  assert.equal(c2.taken, null, 'neste PRØV: filmen styrer');
}

// ---- 3D-filmen (R327) på sted 16 med fasiten: overtakelse, sekkrunde, neste PRØV ----
const lab = JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', import.meta.url), 'utf8'));
const site = lab.build.sites.find((q) => q.id === 'lab16');
const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods;
assert.ok(GP.applySpec(B, site.grid.solution).ok, 'fasiten lagt');
const pass = new Set(G.passAny(B)), depth = BW.worldMeshDepth(site);
const u0 = site.start.u, u1 = site.goal.u, span = { x0: site.x + Math.min(u0, u1), x1: site.x + Math.max(u0, u1), y: site.y + Math.max(site.start.v, site.goal.v) };
const floorY = Math.max(0, ...lab.boxes.filter((b) => b.type === 'floor').map((b) => b.max[1]));
const boxes = lab.boxes.filter((b) => !b.built && b.type !== 'floor' && b.min && b.max && !(b.min[2] > (site.z || 0) + 1));
const env = { site: { x: site.x, y: site.y, z: site.z, w: site.w, h: site.h, d: BW.siteDepth(site) }, span, room: lab.room, floorY, boxes, aspect: 390 / 664, mid: (span.x0 + span.x1) / 2, side: -1 };

// tre «PRØV» etter hverandre (hver med én sekkrunde) gjennom view-modulen slik build.js gjør det. takeAt = { [prøve]: { t, kind, sweep } }
function play({ takeAt = {}, can = true } = {}) {
  const scene = new THREE.Scene(), logs = [], taken = [];
  const v = V.createCine3dView({ THREE, scene, logEv: (t, d) => logs.push(d), canTake: () => can, onTake: (k) => taken.push(k) });
  const dt = 1 / 60, tries = [];
  for (let tr = 0; tr < 3; tr++) {
    const rec = { cams: [], shots: [], tempo: [], takeI: -1, rounds: 0, swAtTake: false };
    let sim = BP.createSim(G.simDef(B), { load: 'figure', walk: true }), nb = 0, t = 0, endT = null, finished = false, acc = 0;
    v.begin({ site, dir: 1, env });   // ny PRØV (round = usann)
    const tk = takeAt[tr];
    for (let i = 0; i < 60 * 60 && !(finished && v.phase === 'off'); i++) {
      t += dt;
      if (!finished) {
        acc += v.tempo; while (acc >= 1 && sim.state.state === 'run') { acc -= 1; sim.step(); }
        if (sim.state.state !== 'run') { if (endT === null) endT = t; if (t - endT > C.CINE3D.holdT) { if (rec.rounds === 0 && sim.state.state === 'won') { rec.rounds++; endT = null; sim = BP.createSim(G.simDef(B), { load: 'figure', walk: true, massK: 1.5 }); v.begin({ site, dir: 1, env, round: true }); } else { finished = true; v.finish('ferdig'); } } }
      }
      const pose = sim.pose(), f = pose.figure, fig = H3.heroPos(site, f), br = sim.breaks().length > nb; nb = sim.breaks().length;
      const last = rec.cams[rec.cams.length - 1];
      if (tk && rec.takeI < 0 && t >= tk.t && (!tk.sweep || (last && last.sw && last.phase === 'run'))) {
        rec.swAtTake = !!(last && last.sw); rec.takeI = rec.cams.length;
        if (tk.kind === 'klyp') { v.down(1, 100, 300, { fig }); v.down(2, 200, 300, { fig }); v.move(2, 202, 300, fig); v.up(2); v.up(1); }
        else { v.down(1, 200, 300, { fig }); v.move(1, 205, 302, fig); v.move(1, 212, 303, fig); v.up(1); }
      }
      const c = v.frame(dt, { pose, pass, depth, fig, done: sim.state.state !== 'run', broke: br, fell: f.v < -1 || sim.state.state === 'lost', won: sim.state.state === 'won', stress: Math.max(0, ...pose.parts.map((p) => (p.broken ? 0 : p.stress || 0))) });
      if (c) { rec.cams.push(c); rec.shots.push(c.shot); } rec.tempo.push(v.tempo);
    }
    rec.phase = v.phase; tries.push(rec);
  }
  return { v, logs, taken, tries };
}
// største sprang i farten (2. differanse av kameraposisjonen per bilde) i et vindu, utenom rene klipp
// filmens egne fartsprang bilde for bilde (99-persentilen): overgangen skal ikke være verre enn filmen selv
const p99 = (cams) => { const js = []; for (let i = 62; i < cams.length - 60; i++) js.push(jerk(cams, i, i + 1)); js.sort((x, y) => x - y); return js[Math.floor(js.length * 0.99)] || 0; };
const jerk = (cams, a, b) => { let m = 0; for (let i = Math.max(2, a); i < Math.min(cams.length, b); i++) { if (cams[i].cut || cams[i - 1].cut) continue; const p = cams[i].pos, q = cams[i - 1].pos, r = cams[i - 2].pos; m = Math.max(m, Math.hypot(p[0] - 2 * q[0] + r[0], p[1] - 2 * q[1] + r[1], p[2] - 2 * q[2] + r[2])); } return m; };
for (const kind of ['dra', 'klyp']) {
  const r = play({ takeAt: { 0: { t: 2.2, kind } } }), [a, b, c] = r.tries;
  assert.deepEqual(r.taken, [kind], `${kind}: onTake én gang`);
  assert.ok(r.logs.some((l) => l.includes(`spilleren tok over (${kind})`)), `${kind}: logget`);
  assert.equal(a.rounds, 1, `${kind}: prøven hadde en sekkrunde`);
  const after = a.cams.slice(a.takeI + 1).filter((q) => q.phase === 'run');
  assert.ok(after.length > 120 && after.every((q) => q.shot === 'spiller'), `${kind}: filmkameraet stopper resten av prøven, også i sekkrunden (${after.length} bilder)`);
  assert.ok(a.cams.slice(a.takeI + 1).every((q) => !q.cut || q.phase === 'out'), `${kind}: ingen klipp etter overtakelsen`);
  assert.ok(b.shots.filter((s) => s !== 'spiller').length > 60 && !b.shots.includes('spiller') && new Set(b.shots).size >= 3, `${kind}: neste PRØV starter filmkameraet igjen (${[...new Set(b.shots)].join(', ')})`);
  assert.ok(!c.shots.includes('spiller'), `${kind}: og prøven etter`);
  assert.ok(a.phase === 'off' && b.phase === 'off', `${kind}: tilbake til byggeskjermen etter hver prøve`);
  // ingen rykk: farten endres ikke mer i overgangen enn i filmen ellers
  const jt = jerk(a.cams, a.takeI - 2, a.takeI + 20), jf = p99(b.cams);
  assert.ok(jt <= Math.max(0.03, jf * 1.5), `${kind}: ingen rykk i overgangen (fartsprang ${jt.toFixed(4)} mot ${jf.toFixed(4)}, 99-persentilen i filmen ellers)`);
  console.log(`  ${kind}: ${after.length} bilder styrt av spilleren, fartsprang i overgangen ${jt.toFixed(4)} (filmen ellers ${jf.toFixed(4)})`);
}
{ // overtakelse midt i en sveip mellom to bilder: fjæra fortsetter med farten sveipen hadde (ingen brå stopp)
  const r = play({ takeAt: { 0: { t: 1.0, kind: 'dra', sweep: true } } }), a = r.tries[0];
  assert.ok(a.swAtTake, 'tatt over midt i en sveip');
  const jt = jerk(a.cams, a.takeI - 2, a.takeI + 20), jf = p99(r.tries[1].cams);
  assert.ok(jt <= Math.max(0.03, jf * 1.5), `sveip: ingen rykk (fartsprang ${jt.toFixed(4)} mot ${jf.toFixed(4)})`);
  console.log(`  midt i sveip: fartsprang ${jt.toFixed(4)} (filmen ellers ${jf.toFixed(4)})`);
}
{ // valget av: berøringen tar ikke over
  const r = play({ takeAt: { 0: { t: 2.2, kind: 'dra' } }, can: false });
  assert.deepEqual(r.taken, []); assert.ok(!r.tries[0].shots.includes('spiller'), 'valget av: filmen styrer alltid');
}

// ---- koblingene ----
{
  const bj = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8'), mj = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
  assert.ok(/camStart\(true\)/.test(bj) && /c3v\.begin\(\{[^}]*round \}\)/.test(bj), 'build.js: sekkrunden fortsetter overtakelsen, ny PRØV starter filmen');
  assert.ok(/cam2Take\('dra'\)/.test(bj) && /cam2Take\('klyp'\)/.test(bj) && /canTake: camTakeOn/.test(bj), 'build.js: dra og klyp i 2D og 3D');
  assert.ok(/if \(!cam\.taken\) view = nv/.test(bj), 'build.js: tatt over = filmen flytter ikke bildet');
  assert.ok(/fl\('camtake', 'bygging'/.test(mj) && /getCamTake: \(\) => buildCamTake/.test(mj), 'main.js: valg i ⚙ → Bygging');
  assert.ok(fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8').includes("'build_camtake_logic'"), 'index.html laster modulen');
  assert.ok((await import('./settings_text.js')).SETTING_TEXT.camtake?.[1], 'valget har tekst på norsk og engelsk');
  const I = fs.readFileSync(new URL('./i18n.js', import.meta.url), 'utf8'), tips = [...I.matchAll(/'camtake\.tip': '([^']+)'/g)].map((m) => m[1]);
  assert.equal(tips.length, 2, 'hjelpeteksten på norsk og engelsk');
  for (const t of tips) assert.ok(/finger/.test(t) && !/\b(tast|key|mus|mouse)\b/i.test(t), 'hjelpeteksten nevner fingrene, ikke taster');
}
console.log('ta over filmkameraet (R338) grønn');
