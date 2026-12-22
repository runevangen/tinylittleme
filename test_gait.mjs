// R320 (fra Rune): tiny går, går tungt, kryper eller drar seg opp etter hvor bratt det er (bare tegning og animasjon; fysikken er uendret).
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const GA = await import('./build_gait_logic.js'), W = await import('./build_walk_logic.js'), V = await import('./build_loads_view.js');
const GP = await import('./grid_play.js'), F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js');
const R = Math.PI / 180, { gaitOf } = GA;

// 1) gangart etter bratthet, fortegn etter gangretningen
assert.equal(gaitOf(0, 1), 'walk', 'flatt: vanlig gange');
assert.equal(gaitOf(5 * R, 1), 'walk', 'nesten flatt: vanlig gange');
assert.equal(gaitOf(20 * R, 1), 'trudge', 'slak oppoverbakke: går tungt');
assert.equal(gaitOf(45 * R, 1), 'crawl', 'bratt oppover: kryper');
assert.equal(gaitOf(-45 * R, 1), 'walk', 'bratt nedover: vanlig gange');
assert.equal(gaitOf(-45 * R, -1), 'crawl', 'mot venstre: planken som stiger mot venstre er oppover');
assert.equal(gaitOf(20 * R, -1), 'walk', 'mot venstre: planken som stiger mot høyre er nedover');
assert.equal(gaitOf(-20 * R, -1), 'trudge');
assert.equal(gaitOf((GA.GAIT.steep - 1) * R, 1, 'crawl'), 'crawl', 'slingringsmonn: bytter ikke fram og tilbake rundt terskelen');
assert.equal(gaitOf((GA.GAIT.steep + 1) * R, 1, 'trudge'), 'trudge');
assert.equal(gaitOf((GA.GAIT.flat + 1) * R, 1, 'walk'), 'walk');
assert.ok(GA.GAIT.flat < GA.GAIT.steep && GA.GAIT.steep >= 25 && GA.GAIT.steep <= 40, 'tersklene er rimelige (bratt rundt 30°)');
// 2) kant: lite hopp eller drar seg opp
assert.equal(GA.hopKind({}), 'hop', 'flatt: lite hopp');
assert.equal(GA.hopKind({ aheadDeg: 40 }), 'pull', 'kant opp: drar seg opp');
assert.equal(GA.hopKind({ climb: 1 }), 'pull', 'klatring på samme sted: drar seg opp');
assert.equal(GA.hopKind({ gait: 'crawl' }), 'pull', 'i bratt bakke: drar seg opp');
assert.equal(GA.hopKind({ aheadDeg: -30 }), 'hop', 'kant ned: lite hopp');
{ const s = GA.createGait(), parts = [{ kind: 'chain', segs: [[{ u: 0, v: 0 }, { u: 2, v: 2 }]] }];
  assert.equal(GA.gaitHop(s, 1, { parts, u: -0.4, feetY: 0, dir: 1 }), 'pull', 'staven foran stiger: drar seg opp'); assert.deepEqual(GA.gaitNews(s), ['pull']); assert.deepEqual(GA.gaitNews(s), [], 'nyheten hentes bare én gang');
  assert.equal(GA.gaitHop(GA.createGait(), 1, { parts, u: 3, feetY: 2.3, dir: 1 }), 'hop', 'ingenting foran: lite hopp');
  assert.ok(GA.actK(s, 1.2) > 0 && GA.actK(s, 1 + GA.GAIT.actT) === -1, 'hoppet/draget varer en kort stund'); }
// 3) underlaget
{ const parts = [{ kind: 'chain', segs: [[{ u: 2, v: 2 }, { u: 0, v: 0 }]] }, { kind: 'chain', broken: true, segs: [[{ u: 0, v: 3 }, { u: 2, v: 3 }]] }];
  const g = GA.groundAt(1, 1.25, parts); assert.ok(Math.abs(g.top - 1.25) < 1e-9 && Math.abs(g.ang - 45 * R) < 1e-9, 'helning uansett rekkefølge på endene, brukne staver teller ikke');
  assert.equal(GA.groundAt(1, 0, parts), null, 'planken over føttene er ikke underlaget');
  assert.equal(GA.groundAt(5, 9, parts), null); assert.equal(GA.groundAt(1, 9, parts, { reach: 1 }), null, 'for langt ned'); }
// 4) beina i takt med distansen langs planken; står han, står beina
{ const parts = [{ kind: 'chain', segs: [[{ u: 0, v: 0 }, { u: 4, v: 4 }]] }], s = GA.createGait(), dt = 1 / 60;
  for (let i = 0; i < 30; i++) GA.gaitStep(s, { t: i * dt, dt, u: -1, feetY: 0, parts });
  assert.equal(GA.gaitPose(s).amp, 0, 'står stille: beina står'); const ph0 = GA.gaitPose(s).ph;
  for (let i = 0; i < 10; i++) GA.gaitStep(s, { t: 0.5 + i * dt, dt, u: -1, feetY: 0, parts }); assert.equal(GA.gaitPose(s).ph, ph0, 'ingen skritt uten å flytte seg');
  // går oppover 45°-planken, fysikken hopper (føttene opptil 1 over planken), tegnet høyde følger planken
  GA.gaitStep(s, { t: 0.99, dt, u: 0.2, feetY: 0.45, parts }); const ph1 = s.ph;
  let u = 0.2, t = 1, maxOff = 0, d0 = s.dist; for (let i = 0; i < 120; i++, t += dt) { u += 1.5 * dt; const feet = u + 0.25 + Math.abs(Math.sin(i / 8)); const fy = GA.gaitStep(s, { t, dt, u, feetY: feet, drawnFeet: feet, parts }); if (i > 30) maxOff = Math.max(maxOff, Math.abs(fy - (u + 0.25))); }
  const p = GA.gaitPose(s, t);
  assert.equal(s.gait, 'crawl', 'bratt: kryper'); assert.ok(p.crawl > 0.9 && p.lean > 1, `kropp lagt fram (${p.lean.toFixed(2)})`); assert.ok(p.amp > 0.9, 'beina går');
  assert.ok(maxOff < 0.08, `føttene tegnes på planken, ikke i de små hoppene (${maxOff.toFixed(3)})`);
  const dist = s.dist - d0; assert.ok(Math.abs(dist - 3 * Math.SQRT2) < 0.12, `distanse langs planken (${dist.toFixed(2)})`);
  { const dp = p.ph - ph1; assert.ok(dp <= dist * Math.PI / GA.GAIT.stride.crawl + 1e-6 && dp > 0.85 * dist * Math.PI / GA.GAIT.stride.crawl, `skrittfasen ${dp.toFixed(1)}`); }
  assert.ok(true, 'skrittfasen = distanse / skrittlengde (kortere skritt når han kryper)');
  assert.ok(p.tilt > 0 && p.tilt < 45 * R, 'kroppen følger planken litt');
  assert.deepEqual(GA.gaitNews(s), ['crawl'], 'første gang per prøve'); }
// 5) fysikken er uendret: samme prøve med og uten gangarten lest av hver ramme (lab2, Trapp, fasiten og en rampe med knekk)
const lab = JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8'));
function run(id, spec, gait, load = null) {
  const site = lab.build.sites.find((q) => q.id === id), B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods;
  assert.ok(GP.applySpec(B, spec).ok, `${id}: bygget legges ut`);
  const def = G.simDefAuto(B).def, st = GS.stageIn(GS.stageOf(site), true), sim = BP.createSim(def, { load: load || st.loads[0], massK: st.massK, ...F.famOpts(site), walk: true });
  const s = GA.createGait(), w = W.createWalker(), seen = [], dt = 1 / 60; let crawlY = 0, n = 0;
  while (sim.state.state === 'run' && sim.t < 60) {
    sim.step(); const p = sim.pose(), f = p.figure;
    for (const e of sim.drain()) if (gait && e.type === 'hop') GA.gaitHop(s, sim.t, { parts: p.parts, u: f.u, feetY: f.v - f.r, climb: e.climb || 0 });
    if (!gait) continue;
    const top = W.surfTop(f.u, f.v - f.r + 0.1, p.parts, 0.25), dv = W.feetV(w, f, sim.t, dt, top === null ? -Infinity : top + f.r);
    const fy = GA.gaitStep(s, { t: sim.t, dt, u: f.u, feetY: f.v - f.r, drawnFeet: dv - f.r, parts: p.parts, dir: Math.sign(site.goal.u - f.u) || 1, supported: !!f.supported });
    seen.push(...GA.gaitNews(s)); if (s.gait === 'crawl') { crawlY += Math.abs(fy - (f.v - f.r)); n++; }
  }
  return { res: sim.state.state, t: +sim.t.toFixed(4), x: +sim.pose().figure.u.toFixed(4), seen, crawlY: n ? crawlY / n : 0 };
}
const site2 = lab.build.sites.find((q) => q.id === 'lab2');
for (const spec of [site2.grid.solution, { nodes: [[0.5, 1.25]], rods: [[0, 2, 'wood'], [2, 1, 'wood']] }]) {
  const a = run('lab2', spec, false), b = run('lab2', spec, true);
  assert.deepEqual([b.res, b.t, b.x], [a.res, a.t, a.x], `fysikken er uendret (${JSON.stringify(a)})`); assert.equal(a.res, 'won');
  assert.ok(b.seen.includes('crawl'), `kryper opp den bratte delen (${b.seen})`); assert.ok(b.seen.includes('pull'), 'drar seg opp ved kanten/i bakken');
  if (spec !== site2.grid.solution) assert.ok(b.seen.indexOf('trudge') >= 0 && b.seen.indexOf('trudge') < b.seen.indexOf('crawl'), `rampe med knekk: går tungt først, så kryper (${b.seen})`);
}
assert.equal(run('lab2', site2.grid.solution, false).t, 9.7, 'fasiten på sted 2 bruker like lang tid som før (R269: 9,70 s, før 9,97; veien synker ikke lenger ved kanten)');
{ const s16 = lab.build.sites.find((q) => q.id === 'lab16'); if (s16?.grid?.solution) { const r = run('lab16', s16.grid.solution, true, 'figure'); assert.ok(!r.seen.includes('crawl'), `flatt sted 16: kryper aldri (${r.seen})`); } }
// 6) tegningen: alle gangarter tegnes uten feil, og uten gangart som før
{ const calls = []; const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => calls.push(k)), set: (o, k, v) => ((o[k] = v), true) });
  V.drawSackFigure(g, { x: 0, y: 0 }, 20, { size: 1, t: 1 }); const n0 = calls.length;
  for (const gait of ['walk', 'trudge', 'crawl']) { const s = GA.createGait(); s.gait = gait; if (gait !== 'walk') s.k[gait] = 1; s.spd = 1; V.drawSackFigure(g, { x: 0, y: 0 }, 20, { size: 2, t: 1, gait: GA.gaitPose(s) }); }
  const s = GA.createGait(); s.act = 'pull'; s.actT = 0; V.drawSackFigure(g, { x: 0, y: 0 }, 20, { size: 3, t: 1, face: 'tense', gait: { ...GA.gaitPose(s, 0.2), dir: -1 } });
  assert.ok(n0 > 20 && calls.length > n0 * 4, 'tegnet'); assert.ok(calls.includes('scale'), 'speilvendt når han går mot venstre'); }
// 7) 3D-tiny: samme gangart
{ const s = GA.createGait(); s.k.crawl = 1; s.spd = 1; const q = GA.gait3d(GA.gaitPose(s)); assert.ok(q.k === 1 && q.lean > 1 && q.hipDrop > 0.1 && q.knee > 1 && q.armL < -1, 'kryper: lagt fram, hoftene ned, knærne bøyd, armene ned mot planken');
  const s2 = GA.createGait(); s2.k.trudge = 1; const q2 = GA.gait3d(GA.gaitPose(s2)); assert.ok(q2.lean > 0.2 && q2.lean < 0.6 && q2.hipDrop < 0.1, 'går tungt: lener seg');
  assert.equal(GA.gait3d(GA.gaitPose(GA.createGait())).k, 0, 'flatt: spillets egen gange'); assert.equal(GA.gait3d(null), null); }
// 8) koblet inn: valg, logg, tekster, filer, NYTT
const main = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8'), build = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8');
assert.ok(/fl\('buildgait', 'bygging'/.test(main) && /'buildgait'/.test(fs.readFileSync(new URL('./settings_util.js', import.meta.url), 'utf8')), 'valget under Bygging');
assert.ok((await import('./settings_text.js')).SETTING_TEXT.buildgait?.length >= 2, 'tekst nb+en');
assert.ok(/getGait: \(\) => buildGait/.test(main) && /h3Gait\(fig\.gait, dt\)/.test(main), 'main.js: valget og 3D-tiny');
assert.ok(/gaitStep\(gs,/.test(build) && /logEv\('bygg', gaitLog\(/.test(build) && /gaitHop\(/.test(build) && /gait: wk\.gait/.test(build), 'build.js: tegnet figur, logg og hopp');
assert.equal(GA.gaitLog('lab2', 'crawl'), 'R320 gangart lab2: kryper');
assert.ok(/'build_gait_logic'/.test(fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8')), 'modulen lastes i index.html');
assert.ok((await import('./changes_data.js')).CHANGES.some((c) => c.id === 'r320-gangart' && c.level === 'bygglab'), 'NYTT-rad');
console.log('gangart etter bratthet (R320) grønn');
