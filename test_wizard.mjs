// R353 (fra tester: Rune): trollmannen sender tiny tilbake mellom sekkrundene, og filmkameraet klipper aldri. node test_wizard.mjs
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const GL = await import('./build_cine3d_glide_logic.js'), C = await import('./build_cine3d_logic.js'), V = await import('./build_cine3d_view.js'), THREE = await import('three');
const S = await import('./build_c3smooth_logic.js'), FL = await import('./flyt_logic.js');
const GP = await import('./grid_play.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), BW = await import('./build_world.js'), H3 = await import('./build_hero3d_logic.js');
const dt = 1 / 60, G0 = GL.GLIDE_DEF;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const d2 = (a, b, c) => Math.hypot(a[0] - 2 * b[0] + c[0], a[1] - 2 * b[1] + c[1], a[2] - 2 * b[2] + c[2]);
import * as W from './build_wizard_logic.js';
import { setCalmFilm } from './build_calmcine_logic.js';
import { createWizardView, drawWizard2d } from './build_wizard_view.js';
const len3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), acc3 = (a, b, c) => Math.hypot(a[0] - 2 * b[0] + c[0], a[1] - 2 * b[1] + c[1], a[2] - 2 * b[2] + c[2]);

// ---- 1) tidslinja: krymper, er borte mens stjernen flyr, spretter ut; ingen hopp ----
{
  assert.equal(W.wizPhase(-1).ph, 'off'); assert.equal(W.wizPhase(0.1).ph, 'cast'); assert.equal(W.wizPhase(1).ph, 'fly'); assert.equal(W.wizPhase(1.9).ph, 'pop'); assert.equal(W.wizPhase(9).ph, 'done');
  assert.ok(Math.abs(W.wizLen() - 2.1) < 1e-9, 'hele trollet tar 2,1 s');
  let p = W.wizTiny(0), step = 0; for (let t = 0; t <= W.wizLen() + 0.1; t += dt) { const q = W.wizTiny(t); step = Math.max(step, Math.abs(q.s - p.s)); p = q; if (t > W.WIZ.cast && t < W.WIZ.cast + W.WIZ.fly) assert.equal(q.s, 0, 'skjult mens stjernen flyr'); }
  assert.ok(step < 0.2 && W.wizTiny(3).s === 1, `størrelsen endres mykt (${step.toFixed(2)} per bilde)`); assert.equal(W.wizTiny(W.WIZ.cast - 1e-6).s, 0, 'borte i det tiny flyttes');
  const a = [8, 3, 0], b = [-8, 3, 0]; let q = W.starAt(a, b, 0).slice(), v = 0; for (let k = dt / W.WIZ.fly; k <= 1; k += dt / W.WIZ.fly) { const s = W.starAt(a, b, k, 2.4); v = Math.max(v, len3(s, q)); q = s.slice(); }
  assert.ok(v < 0.6 && len3(W.starAt(a, b, 1, 2.4), [-8, 3.7, 0]) < 1e-6 && W.starAt(a, b, 0.5, 2.4)[2] === 2.4, 'stjernen: fra mål til start, foran broen på midten');
  for (const T of [1, 1.6]) { const f = (t) => W.quint(2, 5, -9, t / T, T); assert.ok(Math.abs((f(1e-4) - f(0)) / 1e-4 - 5) < 0.01 && Math.abs((f(T) - f(T - 1e-4)) / 1e-4) < 0.01 && f(T) === -9, 'kameraets reise: samme fart inn, i ro ut'); }
}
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


// ---- 2) trollmannen står på hylla på målsiden, på alle Bygglab-stedene ----
for (const s of lab.build.sites) {
  const d = (s.goal?.u ?? 1) >= (s.start?.u ?? 0) ? 1 : -1, p = W.wizSpot(s, lab.boxes, d), gx = s.x + s.goal.u;
  assert.ok(Math.abs(p[0] - gx) <= 2.5 && Math.abs(p[1] - s.y - s.goal.v) < 1e-9 && len3(p, [gx, p[1], s.z || 0]) > 1.8, `${s.id}: nær målet, med luft til tiny`);
  assert.ok(lab.boxes.some((b) => b.min && Math.abs(b.max[1] - p[1]) < 0.12 && p[0] > b.min[0] && p[0] < b.max[0] && p[2] > b.min[2] && p[2] < b.max[2]), `${s.id}: står på noe`);
}

// ---- 3) hele filmen på sted 16 med trollmannen mellom rundene: aldri et klipp, aldri et rykk ----
function film({ massK = 1, wiz = true, takeAt = 0, seedRuns = 0 } = {}) {
  const scene = new THREE.Scene(), logs = [], v = V.createCine3dView({ THREE, scene, logEv: (t, d) => logs.push(d) }), at = W.wizSpot(site, lab.boxes, 1); for (let i = 0; i < seedRuns; i++) { v.begin({ site, dir: 1, env }); v.end('x', true); }
  const mkSim = (k) => BP.createSim(G.simDef(B), { load: 'figure', walk: true, massK: k });
  let sim = mkSim(massK), acc = 0, nb = 0, t = 0, endT = null, round = 0, fin = false, w = null; const rows = []; v.begin({ site, dir: 1, env });
  for (let i = 0; i < 60 * 60 && !(fin && v.phase === 'off'); i++) {
    t += dt; const won = () => sim.state.state === 'won', more = () => wiz && won() && round < 1;
    if (w) { w.t += dt; if (!w.b && w.t >= W.WIZ.cast) { sim = mkSim(1.5); round++; endT = null; v.begin({ site, dir: 1, env, round: true }); w.b = H3.heroPos(site, sim.pose().figure); } if (w.t >= W.wizLen()) w = null; }
    else if (!fin) { acc += v.tempo; while (acc >= 1 && sim.state.state === 'run') { acc -= 1; sim.step(); } if (sim.state.state !== 'run') { endT ??= t; if (t - endT > (more() ? W.WIZ.holdT : C.CINE3D.holdT)) { if (more()) w = { t: 0, a: H3.heroPos(site, sim.pose().figure), b: null }; else { fin = true; v.finish('ferdig'); } } } }
    const pose = sim.pose(), f = pose.figure, fig = H3.heroPos(site, f), br = sim.breaks().length > nb; nb = sim.breaks().length; let star = null;
    if (w && w.b) { const p = W.wizPhase(w.t); star = W.starAt(w.a, w.b, p.ph === 'fly' ? p.k : 1, (v.cam()?.side < 0 ? -1 : 1) * (depth / 2 + 0.35)).slice(); }
    if (takeAt && w && w.b && !v.taken && w.t > takeAt) v.take('dra', fig);
    const c = v.frame(dt, { pose, pass, depth, fig, wiz: more() && !w, wizAt: at, xf: star ? { t: w.t - W.WIZ.cast, star, to: w.b } : null, done: sim.state.state !== 'run', broke: br, fell: f.v < -1 || sim.state.state === 'lost', won: won(), stress: Math.max(0, ...pose.parts.map((p) => (p.broken ? 0 : p.stress || 0))) });
    if (c) { const p = c.pos; rows.push({ ...c, star, xf: !!star, inn: v.obs.some((o) => C.inObb(p, o, 0.12)), hid: c.phase === 'run' && !star && !c.travel && !(w) && !C.sightClear(p, fig, v.obs, { look: c.look, fov: c.fov, aspect: env.aspect, whole: false }) }); }
  }
  return { rows, logs, v, round, lost: sim.state.state === 'lost', broke: nb };
}
const R = lab.room, m = C.CINE3D.margin;
for (const calm of [false, true]) for (const [name0, o] of [['holder, trollmannen', {}], ['holder, annen film', { seedRuns: 1 }], ['holder, tredje film', { seedRuns: 2 }], ['ryker', { massK: 45, wiz: false }], ['spilleren tar over midt i reisen', { takeAt: 0.9 }]]) {
  const name = calm ? `rolig: ${name0}` : name0; setCalmFilm({ on: calm });   // R389: begge filmene, samme krav
  const r = film(o), cs = r.rows; let step = 0, jerk = 0, lj = 0, hid = 0, hmax = 0, tr = 0, starOut = 0, at = 0;
  for (const [i, c] of cs.entries()) {
    const p = c.pos; assert.ok(!c.cut, `${name}: ingen rene klipp (bilde ${i})`); assert.ok(!c.inn, `${name}: aldri inne i en bit av broen (bilde ${i}, ${p.map((x) => x.toFixed(1))})`);
    assert.ok(p[0] >= R.x0 + m - 1e-6 && p[0] <= R.x1 - m + 1e-6 && p[2] >= R.z0 + m - 1e-6 && p[2] <= R.z1 - m + 1e-6 && p[1] >= floorY + m - 1e-6 && !inBox(p), `${name}: i rommet, ikke i et møbel`);
    hid = c.hid ? hid + 1 : 0; hmax = Math.max(hmax, hid); if (c.xf) { tr++; if (!o.takeAt && !C.inFrame(p, c.look, c.fov, env.aspect, c.star, 1)) { starOut++; if (process.env.WZDBG) console.log('ute', i, tr, p.map((x) => x.toFixed(1)).join(), c.look.map((x) => x.toFixed(1)).join(), c.star.map((x) => x.toFixed(1)).join(), c.fov.toFixed(0)); } }
    if (i > 1 && c.phase === 'run' && cs[i - 2].phase === 'run') { const j = acc3(c.pos, cs[i - 1].pos, cs[i - 2].pos); if (j > jerk) { jerk = j; at = i; } lj = Math.max(lj, acc3(c.look, cs[i - 1].look, cs[i - 2].look)); step = Math.max(step, len3(c.pos, cs[i - 1].pos)); }
  }
  if (process.env.WZDBG && jerk > 0.03) for (let i = at - 3; i < at + 4; i++) { const c = cs[i]; if (c) console.log(i, c.shot, c.vr, c.xf ? 'X' : c.travel ? 'T' : c.sw ? 's' : '-', c.pos.map((x) => x.toFixed(2)).join(), c.look.map((x) => x.toFixed(2)).join(), acc3(c.pos, cs[i - 1].pos, cs[i - 2].pos).toFixed(3)); }
  console.log(`  ${name}: 0 klipp på ${cs.length} bilder, største flytt ${step.toFixed(2)}, fartsprang ${jerk.toFixed(3)} (bilde ${at}) / blikk ${lj.toFixed(3)}, tiny skjult på rad ${(hmax / 60).toFixed(2)} s, reise ${tr} bilder, stjernen utenfor bildet ${starOut}`);
  if (!process.env.WZDBG) assert.ok(step < 0.6 && jerk < 0.045 && lj < 0.06, `${name}: ingen rykk (kamera ${jerk.toFixed(3)}, blikk ${lj.toFixed(3)} per bilde)`);
  assert.ok(hmax <= 75, `${name}: tiny aldri skjult mer enn 1,25 s på rad (${(hmax / 60).toFixed(2)} s)`); if (!process.env.WZDBG) assert.equal(starOut, 0, `${name}: stjernen er i bildet hele veien`);
  if (o.wiz === false) assert.ok(r.broke > 0 && r.lost && !tr, 'ryker broen, kommer ikke trollmannen'); else assert.ok(r.round === 1 && tr > 60, `${name}: tiny ble sendt tilbake`);
}

// ---- 4) visningen: skjult, men i scenen fra start (forvarmes), få tegnekall ----
{
  const scene = new THREE.Scene(), v = createWizardView({ THREE, scene }); let n = 0; scene.traverse((o) => { if (o.isMesh) n++; }); assert.ok(n <= 5 && !v.root.visible && !v.star.visible && !v.trail.visible, `${n} tegnekall, skjult fra start`);
  const s = { spot: [9, 3, 0], size: 1, t: -1, a: null, b: null, z: 0, side: 1, dir: 1 }; v.frame(dt, s); assert.ok(v.state().wiz && !v.state().star);
  v.frame(dt, { ...s, t: 1, a: [8, 3, 0], b: [-8, 3, 0] }); assert.ok(v.state().star && v.state().trail); v.frame(dt, null); assert.ok(!v.state().wiz && !v.state().star && !v.state().trail);
  const g = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, x) => ((t[k] = x), true) }); for (const t of [-1, 0.2, 1, 2]) drawWizard2d(g, { ...s, t, a: [8, 3, 0], b: t > 0.45 ? [-8, 3, 0] : null }, (x, y) => ({ x, y }), 20, 1);
}
// ---- 4b) byggeskjermens filmkamera (de andre stedene): hele broen mens stjernen flyr, så følger det tiny; stjernen teller ikke som «midt på broen» ----
{
  const { createCineCam } = await import('./build_cine_logic.js'), base = { scale: 28, cu: 0, cv: 0, oy: 0 }, c = createCineCam({ base, from: { ...base, scale: 60, cu: 8.8 }, start: 'wide', dir: 1, seed: 7, mid: 0 }); let p = 60, mx = 0, v;
  for (let i = 0; i < 99; i++) { v = c.step(dt, { fig: { u: 8 - 16 * Math.min(1, i / 75), v: 1 }, fly: true }); mx = Math.max(mx, Math.abs(v.scale - p)); p = v.scale; assert.equal(c.shot, 'wide'); }
  assert.ok(Math.abs(v.scale - 28) < 1 && mx < 2 && c.slows === 0, `glir ut til hele broen (${mx.toFixed(2)} per bilde)`); c.step(dt, { fig: { u: -8, v: 0 } }); assert.equal(c.shot, 'track');
  for (let i = 0; i < 5; i++) c.step(dt, { fig: { u: 0.1, v: 0 } }); assert.ok(c.slows === 1, 'sakte film midt på broen kommer når tiny selv er der');
}
// ---- 5) koblingen ----
{
  const b = fs.readFileSync('build.js', 'utf8'), mj = fs.readFileSync('main.js', 'utf8'), h = fs.readFileSync('index.html', 'utf8'), au = fs.readFileSync('audio.js', 'utf8'), st = (await import('./settings_text.js')).SETTING_TEXT;
  assert.ok(/wzGo\(nx\) \|\| sackStart\(nx\)/.test(b) && /wzReset\(\);/.test(b) && /wzNext = \(\) => \(WIZ\.on && sim && !simDone/.test(b) && /wizLine\(/.test(b)); assert.ok(/fl\('buildwizard', 'bygging'/.test(mj) && /wz\.t < WIZ\.cast \+ WIZ\.fly \* 0\.45/.test(b) && /'bwizard'/.test(mj) && /id: 'bwizard'/.test(au)); assert.ok(/'build_wizard_logic', 'build_wizard_view'/.test(h));
  for (const k of ['buildwizard', 'buildkollaps']) assert.ok(st[k]?.[1], `${k}: tekst på norsk og engelsk`);
}
W.setWiz({ on: false }); assert.equal(W.WIZ.on, false); W.resetWiz();
console.log('R353 trollmannen og klippfritt kamera grønn');
