// R379 (fra Rune): tiny går ikke i løse lufta når broen slutter: der hylla står lenger inn enn broen, svinger 3D-tiny inn på den, og høyden er hylla (ikke den skrå planken videre, og ikke et stup)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as H from './build_hero3d_logic.js';
import * as W from './build_walk_logic.js';
import * as GA from './build_gait_logic.js';
import * as D from './build_deckwalk_logic.js';
import * as K from './build_kollaps_logic.js';
import * as BL from './build_logic.js';
import * as G from './grid_logic.js';
import * as GP from './grid_play.js';
import * as GS from './grid_stage.js';
import * as BP from './build_phys.js';
import * as F from './build_family.js';
const lift = K.liftFeet || (await import('./build_brkflow_logic.js')).liftFeet, floorOf = K.plankFloor || (await import('./build_brkflow_logic.js')).plankFloor;
// 1) alle byggesteder: mellom broen og målet (og fra start) går tiny på noe ekte
let n = 0, moved = 0; const read = (f) => JSON.parse(fs.readFileSync(`levels/${f}`, 'utf8'));
for (const f of fs.readdirSync('levels').filter((x) => x.endsWith('.level.json'))) { const L = read(f);
  for (const s of L.build?.sites || (Array.isArray(L.build) ? L.build : [])) { if (!s.deck) continue; n++; const a = H.setAshore(s, L.boxes); moved += a.length;
    for (const p of [BP.siteStart(s), BP.siteGoal(s)]) { const dk = s.deck.find((d) => p.u >= d.u0 && p.u <= d.u1), [x, y, z] = H.heroPos(s, { u: p.u, v: dk?.top || 0, r: 0 });
      assert.ok(L.boxes.some((b) => Math.abs(b.max[1] - y) < 0.2 && x >= b.min[0] && x <= b.max[0] && z >= b.min[2] && z <= b.max[2]), `${f} ${s.id}: gulv under tiny ved u ${p.u}`); }
    if (!a.length) assert.deepEqual(H.shoreAt(s, BP.siteGoal(s).u), { dz: 0, k: 0 }); } }
assert.ok(n >= 25, `alle stedene er sjekket (${n})`); assert.equal(moved, 0, 'ingen steder trenger det lenger: krydderhylla fikk en avsats der stigen slutter (R434)');
// 2) krydderhylla: rolig sving på den siste biten av broen, kroppen vender dit han går
const L = read('kjokken.level.json'); assert.ok(L.boxes.some((q) => q.id === 'krydderavsats')); L.boxes = L.boxes.filter((q) => q.id !== 'krydderavsats');   // svingen prøves på hylla slik den var før R434
const site = (L.build.sites || L.build).find((s) => s.id === 'kjokk1'); H.setAshore(site, L.boxes);
assert.equal(H.shoreAt(site, 0).dz, 0, 'midt på broen'); let last = 0; for (let u = 1; u < 7; u += 0.05) { const { dz } = H.shoreAt(site, u); assert.ok(dz <= last + 1e-9 && last - dz < 0.08, 'uten hopp'); last = dz; }
assert.ok(H.shoreYaw(site, 3.3, 1) > 0.6 && H.shoreYaw(site, 3.3, 1) < 1, 'vender inn mot hylla'); assert.equal(H.shoreYaw(site, 6.4, 1), 0);
// 3) høyden, med ekte fysikk og fasiten: på hylla fra kanten og ut, ingen stup og ingen klatring i lufta
const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); assert.ok(GP.applySpec(B, site.grid.solution).ok);
const st = GS.stageIn(GS.stageOf(site), true), sim = BP.createSim(G.simDefAuto(B).def, { load: st.loads[0], massK: st.massK, ...F.famOpts(site), walk: true }), gs = GA.createGait(), w = W.createWalker(), ds = D.createDeck(), boxes = BP.siteBoxes(site), dt = 1 / 60; let hop = 0, m = 0;
while (sim.state.state === 'run' && sim.t < 40) { sim.step(); const p = sim.pose(), f = p.figure, ft = f.v - f.r;
  for (const e of sim.drain()) if (e.type === 'hop') { GA.gaitHop(gs, sim.t, { parts: p.parts, u: f.u, feetY: ft, climb: e.climb || 0 }); D.deckHop(ds, sim.t, { u: f.u, feet: ft, dir: 1, parts: p.parts, boxes }); }
  const pt = W.surfTop(f.u, ft + 0.1, p.parts, 0.25), bt = W.boxTop(f.u, ft + 0.1, boxes), top = bt !== null && (pt === null || bt > pt) ? bt : pt;
  const dv = W.feetV(w, f, sim.t, dt, top === null ? -Infinity : top + f.r), fy = GA.gaitStep(gs, { t: sim.t, dt, u: f.u, feetY: ft, drawnFeet: dv - f.r, parts: p.parts, dir: 1, supported: !!f.supported, floor: pt === null ? bt : null });
  const dk = D.deckStep(ds, { goal: site.goal.u, t: sim.t, dt, u: f.u, feet: ft, drawn: fy, vy: f.vy, supported: !!f.supported, dir: 1, parts: p.parts, boxes }), y = lift(dk.feet + f.r - f.v, ft, floorOf(f.u, ft, p.parts)) + ft;
  if (f.u > 2 && f.u <= 4.25) assert.ok(y > f.u + 1.75 - 0.3 && y < f.u + 1.75 + 0.9, `u ${f.u.toFixed(2)}: på planken (${y.toFixed(2)})`);   // også de siste centimeterne, der planken er slutt og hylla ikke har begynt
  if (f.u > 4.35) { m++; hop = Math.max(hop, y - 6); assert.ok(y > 5.95 && y < 6.45, `u ${f.u.toFixed(2)}: høyde ${y.toFixed(2)} (hylla er 6)`); } }
assert.equal(sim.state.state, 'won'); assert.ok(m > 30);
assert.equal(W.boxTop(1, 5, [{ x0: 0, x1: 2, y1: 3 }, { x0: 0, x1: 2, y1: 6 }]), 3); assert.equal(W.boxTop(9, 5, []), null);
const b = fs.readFileSync('build.js', 'utf8'); assert.match(b, /setAshore\(q, LEVEL\.boxes\)/); assert.match(b, /supported: !!f\.supported, floor \}/); assert.match(fs.readFileSync('main.js', 'utf8'), /h3Shore\(site, fig\.u, h3\.dir\)/);
console.log(`test_hylle OK (${n} steder, høyest over hylla ${hop.toFixed(2)})`);
