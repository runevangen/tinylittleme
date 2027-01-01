// R347: filmkameraet glir filmatisk, uten brå hopp (Fra tester: Rune, v2.427). Kranen (fart og akselerasjon begrenset), myk sakte film inn og ut,
// og ekte prøver på sted 16 (BETA 2) med fasiten: en som går over (med sekkrunde) og en som ryker. Før/etter: GLIDE av = som v2.427.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const GL = await import('./build_cine3d_glide_logic.js'), C = await import('./build_cine3d_logic.js'), V = await import('./build_cine3d_view.js'), THREE = await import('three');
(await import('./build_calmcine_logic.js')).setCalmFilm({ on: false });   // R389: her prøves filmen med flere bilder (⚙ «Rolig brofilm» av); den rolige har de samme kravene i test_wizard.mjs og test_r389.mjs
const S = await import('./build_c3smooth_logic.js'), FL = await import('./flyt_logic.js');
const GP = await import('./grid_play.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), BW = await import('./build_world.js'), H3 = await import('./build_hero3d_logic.js');
const dt = 1 / 60, G0 = GL.GLIDE_DEF;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const d2 = (a, b, c) => Math.hypot(a[0] - 2 * b[0] + c[0], a[1] - 2 * b[1] + c[1], a[2] - 2 * b[2] + c[2]);

// ---- 1) kranen alene: et hopp på 12 enheter blir et glid med begrenset fart og akselerasjon, uten oversving ----
{
  const p = [0, 0, 0], v = [0, 0, 0], tg = [12, 3, 0], xs = [p.slice()];
  for (let i = 0; i < 60 * 6; i++) { GL.glideVec(p, v, tg, dt, G0.posV, G0.posA); xs.push(p.slice()); }
  assert.ok(dist(p, tg) < 1e-3, `fremme etter 6 s (${dist(p, tg).toFixed(4)} igjen)`);
  let vmax = 0, amax = 0, over = false;
  for (let i = 1; i < xs.length; i++) { vmax = Math.max(vmax, dist(xs[i], xs[i - 1])); if (i > 1) amax = Math.max(amax, d2(xs[i], xs[i - 1], xs[i - 2])); if (xs[i][0] > tg[0] + 1e-6) over = true; }
  assert.ok(vmax <= G0.posV * dt + 1e-9, `fart høyst ${G0.posV} enheter/s (${(vmax / dt).toFixed(2)})`);
  assert.ok(amax <= G0.posA * dt * dt + 1e-9, `akselerasjon høyst ${G0.posA} enheter/s² (${(amax / dt / dt).toFixed(2)})`);
  assert.ok(!over, 'ingen oversving (bremser i tide)');
  // et mål som beveger seg jevnt (tiny går): kranen følger uten å henge etter når den får målets fart
  const q = [0, 0, 0], w = [0, 0, 0], vT = [1.5, 0, 0]; let tq = [0, 0, 0];
  for (let i = 0; i < 240; i++) { tq = [1.5 * i * dt, 0, 0]; GL.glideVec(q, w, tq, dt, G0.lookV, G0.lookA, G0.T, vT); }
  assert.ok(dist(q, tq) < 0.05, `følger et mål i gange uten etterslep (${dist(q, tq).toFixed(3)})`);
}
// ---- 2) sakte film: myk inn og myk ut (aldri et sprang i tempoet) ----
{
  const len = C.CINE3D.slowT, k = C.CINE3D.slowK, ts = [];
  for (let left = len; left > -dt; left -= dt) ts.push(GL.slowIO(left, len, k, FL.SLOW_OUT));
  assert.ok(Math.abs(ts[0] - 1) < 1e-9 && ts[ts.length - 1] === 1, 'starter og slutter på full fart');
  assert.ok(Math.min(...ts) >= k - 1e-9 && ts.some((x) => Math.abs(x - k) < 1e-9), 'når ned til sakte film');
  const step = Math.max(...ts.slice(1).map((x, i) => Math.abs(x - ts[i])));
  assert.ok(step < 0.07, `tempoet endres mykt (største sprang ${step.toFixed(3)} per bilde; før R347 ${(1 - k).toFixed(2)} på ett bilde inn)`);
  assert.equal(FL.slowTempo(len, k), k, 'før R347: rett ned i sakte film (det som rettes)');
}
// ---- 3) kranen: et klipp på samme side glir, et klipp til den andre siden av broen er et ekte klipp ----
{
  GL.setGlide({ noCut: false });
  const g = GL.createGlide(), mk = (pos, cut = false) => ({ pos, look: [0, 1, 0], fov: 48, cut, sw: false });
  g.apply(mk([0, 2, -6]), dt, { sz: 0 });
  let v = g.apply(mk([6, 3, -7], true), dt, { sz: 0 });
  assert.ok(!v.cut && v.glide && dist(v.pos, [0, 2, -6]) < 0.01, 'klipp på samme side: kranen glir (ikke hopp), merket som glid');
  for (let i = 0; i < 400; i++) v = g.apply(mk([6, 3, -7]), dt, { sz: 0 });
  assert.ok(dist(v.pos, [6, 3, -7]) < 0.01 && !v.glide, 'fremme, og ikke lenger merket som glid');
  v = g.apply(mk([6, 3, 7], true), dt, { sz: 0 });
  assert.ok(v.cut && v.pos[2] === 7 && g.cuts === 1 && g.glides === 1, 'til den andre siden av broen: et ekte klipp (aldri gjennom broen), og det telles');
  // broens dybde: kranen skyves mykt ut (høyst bandPush enheter/s), ikke på ett bilde
  const p = [0, 1, -1], w = [0, 0, 0.5], band = { sz: 0, hd: 2.5, x0: -5, x1: 5, y0: -1, y1: 6 };
  assert.ok(GL.softBand(p, w, band, dt) && Math.abs(p[2] + 1 + G0.bandPush * dt) < 1e-9 && w[2] === 0, 'broens dybde: mykt ut, farten inn mot broen tas bort');
  GL.setGlide({ on: false }); const g2 = GL.createGlide(); g2.apply(mk([0, 2, -6]), dt); v = g2.apply(mk([6, 3, -7], true), dt);
  assert.ok(v.cut && v.pos[0] === 6, 'valget av: som før (klipp)'); GL.resetGlide();
}

// ---- 4) ekte prøver på sted 16 (BETA 2) med fasiten ----
const lab = JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', import.meta.url), 'utf8'));
const site = lab.build.sites.find((q) => q.id === 'lab16');
const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods;
assert.ok(GP.applySpec(B, site.grid.solution).ok, 'fasiten lagt');
const pass = new Set(G.passAny(B)), depth = BW.worldMeshDepth(site);
const u0 = site.start.u, u1 = site.goal.u, span = { x0: site.x + Math.min(u0, u1), x1: site.x + Math.max(u0, u1), y: site.y + Math.max(site.start.v, site.goal.v) };
const floorY = Math.max(0, ...lab.boxes.filter((b) => b.type === 'floor').map((b) => b.max[1]));
const boxes = lab.boxes.filter((b) => !b.built && b.type !== 'floor' && b.min && b.max && !(b.min[2] > (site.z || 0) + 1));
const env = { site: { x: site.x, y: site.y, z: site.z, w: site.w, h: site.h, d: BW.siteDepth(site) }, span, room: lab.room, floorY, boxes, aspect: 390 / 664, mid: (span.x0 + span.x1) / 2, side: -1 };
const inBox = (p) => boxes.some((b) => p[0] > b.min[0] && p[0] < b.max[0] && p[1] > b.min[1] && p[1] < b.max[1] && p[2] > b.min[2] && p[2] < b.max[2]);

// massK = tyngden (45: broen ryker). Gir bildene, klippene, tempoet og loggen
function play({ on = true, massK = 1, seed = 1 } = {}) {
  GL.setGlide({ on, noCut: false });   // R353: her måles R347 slik den var (med de få rene klippene); det klippfrie kameraet måles i test_wizard.mjs
  const scene = new THREE.Scene(), logs = [], v = V.createCine3dView({ THREE, scene, logEv: (t, d) => logs.push(d) });
  let sim = BP.createSim(G.simDef(B), { load: 'figure', walk: true, massK }), acc = 0, nb = 0, t = 0, endT = null, rounds = 0, fin = false, broke = 0;
  const rec = { cams: [], tempo: [], hid: 0, hidMax: 0 };
  v.begin({ site, dir: 1, env });
  for (let i = 0; i < 60 * 60 && !(fin && v.phase === 'off'); i++) {
    t += dt;
    if (!fin) {
      acc += v.tempo; while (acc >= 1 && sim.state.state === 'run') { acc -= 1; sim.step(); }
      if (sim.state.state !== 'run') { if (endT === null) endT = t; if (t - endT > C.CINE3D.holdT) { if (rounds === 0 && sim.state.state === 'won') { rounds++; endT = null; rec.roundAt = rec.cams.length; sim = BP.createSim(G.simDef(B), { load: 'figure', walk: true, massK: 1.5 }); v.begin({ site, dir: 1, env, round: true }); } else { fin = true; v.finish('ferdig'); } } }
    }
    const pose = sim.pose(), f = pose.figure, fig = H3.heroPos(site, f), br = sim.breaks().length > nb; nb = sim.breaks().length; if (br) broke++;
    const c = v.frame(dt, { pose, pass, depth, fig, done: sim.state.state !== 'run', broke: br, fell: f.v < -1 || sim.state.state === 'lost', won: sim.state.state === 'won', stress: Math.max(0, ...pose.parts.map((p) => (p.broken ? 0 : p.stress || 0))) });
    if (c) rec.cams.push(c); rec.tempo.push(v.tempo);
    if (c && c.phase === 'run') { if (!C.sightClear(c.pos, fig, v.obs, { look: c.look, fov: c.fov, aspect: env.aspect, whole: c.shot !== "face" })) { rec.hid = (rec.hid || 0) + 1; rec.hidMax = Math.max(rec.hidMax || 0, rec.hid); } else rec.hid = 0; }   // bilder på rad der tiny er skjult bak en bygd del
  }
  GL.resetGlide();
  // bevegelsen i filmen (fasen «run»): største flytt og største fartsprang per bilde for kamera og blikkpunkt, utenom rene klipp
  let step = 0, lstep = 0, jerk = 0, ljerk = 0, cuts = 0;
  const cs = rec.cams;
  for (let i = 1; i < cs.length; i++) {
    if (cs[i].cut) { cuts++; continue; }
    if (cs[i].phase !== 'run' || cs[i - 1].phase !== 'run') continue;
    step = Math.max(step, dist(cs[i].pos, cs[i - 1].pos)); lstep = Math.max(lstep, dist(cs[i].look, cs[i - 1].look));
    if (i > 1 && !cs[i - 1].cut && cs[i - 2].phase === 'run') { jerk = Math.max(jerk, d2(cs[i].pos, cs[i - 1].pos, cs[i - 2].pos)); ljerk = Math.max(ljerk, d2(cs[i].look, cs[i - 1].look, cs[i - 2].look)); }
  }
  const list = (logs.find((l) => /^R327 3D-filmkamera lab16: side/.test(l)) || '').replace(/^R327 3D-filmkamera lab16: /, '').split(',')[0].split(' → ');
  const tj = Math.max(...rec.tempo.slice(1).map((x, i) => Math.abs(x - rec.tempo[i])));
  const rcuts = rec.roundAt ? cs.slice(rec.roundAt, rec.roundAt + 4 * 60).filter((c) => c.cut).length : 0;   // R349: rene klipp de første 4 s av ny runde
  return { rec, logs, step, lstep, jerk, ljerk, cuts, rcuts, list, rounds, broke, lost: sim.state.state === 'lost', tj, v, motion: S.motion(cs.filter((c) => c.phase === 'run')) };
}

for (const [name, opt] of [['går over (med sekkrunde)', {}], ['broen ryker', { massK: 45 }]]) {
  const a = play({ ...opt, on: false }), b = play({ ...opt, on: true });
  if (opt.massK) assert.ok(b.broke > 0 && b.lost, `${name}: broen ryker i prøven (${b.broke} brudd)`); else assert.equal(b.rounds, 1, `${name}: sekkrunden kom`);
  if (!opt.massK) assert.equal(b.rcuts, 0, `R349: ny sekkrunde uten rene klipp (kameraet glir tilbake; ${b.rcuts} klipp, før ${a.rcuts})`);
  // ingen hopp: kamera og blikkpunkt flytter seg høyst fartsgrensen per bilde, og farten endres høyst akselerasjonsgrensen (+ den myke rettingen fra vegger, møbler og broen)
  const lim = S.C3SMOOTH.jumpPos;
  assert.ok(b.step <= G0.posV * dt + 1e-6, `${name}: kameraet flytter seg høyst ${(G0.posV * dt).toFixed(3)} per bilde (${b.step.toFixed(3)}; før R347 ${a.step.toFixed(3)})`);
  assert.ok(b.lstep <= G0.lookV * dt + 1e-6, `${name}: blikkpunktet høyst ${(G0.lookV * dt).toFixed(3)} per bilde (${b.lstep.toFixed(3)}; før ${a.lstep.toFixed(3)})`);
  assert.ok(b.jerk < lim && b.ljerk < lim, `${name}: ingen rykk i farten (kamera ${b.jerk.toFixed(4)}, blikk ${b.ljerk.toFixed(4)} per bilde, grense ${lim}; før ${a.jerk.toFixed(4)} / ${a.ljerk.toFixed(4)})`);
  assert.ok(b.motion.jumps === 0, `${name}: R331-målingen finner ingen hopp (${b.motion.jumps}; før ${a.motion.jumps})`);
  // få klipp: bare til den andre siden av broen (eller når en bjelke stenger for tiny under glidet), og ikke flere enn før
  assert.ok(b.cuts <= 2 * (b.rounds + 1) + 1 && (b.cuts < a.cuts || a.cuts <= 2 * (b.rounds + 1) + 1), `${name}: få rene klipp per PRØV, inn pluss høyst to per runde (${b.cuts} på ${b.rounds + 1} runde(r); før R347 ${a.cuts})`);
  const perRound = (b.list.length - 1) / (b.rounds + 1);
  assert.ok(b.list.length <= a.list.length && perRound <= 6, `${name}: færre vinkelbytter (${b.list.length - 1} på ${b.rounds + 1} runde(r); før ${a.list.length - 1}): ${b.list.join(' → ')}`);
  assert.ok(!C.repeats(b.list), `${name}: aldri samme bilde to ganger på rad`);
  // tiny i bildet: aldri lenge skjult bak en bjelke eller utenfor bildet (kranen klipper når en bjelke stenger under glidet, blockT)
  assert.ok(b.rec.hidMax <= 60, `${name}: tiny er aldri mer enn 1 s på rad skjult eller utenfor bildet (${(b.rec.hidMax / 60).toFixed(2)} s; før ${(a.rec.hidMax / 60).toFixed(2)} s; de lengre kjøringene kan holde ham litt lenger i kanten)`);
  // sakte film: myk inn og ut
  assert.ok(b.rec.tempo.some((x) => x < 0.6), `${name}: sakte film er med`);
  assert.ok(b.tj < 0.07, `${name}: tempoet endres mykt (største sprang ${b.tj.toFixed(3)} per bilde; før ${a.tj.toFixed(3)})`);
  // fortsatt trygt: inne i rommet, aldri i et møbel eller inne i broen
  const R = lab.room, m = C.CINE3D.margin;
  for (const c of b.rec.cams) {
    const p = c.pos; assert.ok(p[0] >= R.x0 + m - 1e-6 && p[0] <= R.x1 - m + 1e-6 && p[2] >= R.z0 + m - 1e-6 && p[2] <= R.z1 - m + 1e-6 && p[1] >= floorY + m - 1e-6, `${name}: inne i rommet`);
    assert.ok(!inBox(p), `${name}: aldri inne i et møbel`);
    assert.ok(!(p[0] > span.x0 && p[0] < span.x1 && Math.abs(p[2] - site.z) < BW.siteDepth(site) / 2 && p[1] > span.y - 1 && p[1] < span.y + site.h), `${name}: aldri inne i broen`);
  }
  const line = b.logs.find((l) => /^R347 filmatisk kamera lab16: på/.test(l)); assert.ok(line, `${name}: logget (R347)`);
  console.log(`  ${name}: klipp ${a.cuts} → ${b.cuts}, vinkelbytter ${a.list.length - 1} → ${b.list.length - 1}, største flytt ${a.step.toFixed(3)} → ${b.step.toFixed(3)}, fartsprang ${a.jerk.toFixed(4)} → ${b.jerk.toFixed(4)}, R331-hopp ${a.motion.jumps} → ${b.motion.jumps}, tiny skjult på rad ${(a.rec.hidMax / 60).toFixed(2)} → ${(b.rec.hidMax / 60).toFixed(2)} s, tempo-sprang ${a.tj.toFixed(3)} → ${b.tj.toFixed(3)}`);
  console.log(`    ${line}`);
}
assert.match(GL.glideLine('lab16', { shots: 5, cuts: 1, glides: 3, runs: 2, maxStep: 0.15 }), /^R347 filmatisk kamera lab16: på, 5 bilder på 2 runder, 1 rene klipp/);

// ---- koblingene ----
{
  const mj = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8'), ih = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  assert.ok(ih.includes("'build_cine3d_glide_logic'"), 'index.html laster modulen');
  assert.ok(/fl\('c3glide', 'admin'/.test(mj) && /setGlide\(\{ on: /.test(mj) && /R347 filmatisk kamera \$\{/.test(mj), 'main.js: valg i ⚙ (admin), satt fra start og logget');
  assert.ok((await import('./settings_text.js')).SETTING_TEXT.c3glide?.[1], 'valget har tekst på norsk og engelsk');
  // NYTT-raden (norsk og engelsk) legges inn av integrasjonen sammen med versjonen
}
console.log('filmatisk filmkamera (R347) grønn');
