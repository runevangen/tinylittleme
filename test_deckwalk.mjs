// R342 (Fra tester: Rune, v2.419): tiny går ekte på broen: hopper over sprekker, griper kanter, faller ekte (bare tegning; fysikken er uendret).
// Logikken i build_deckwalk_logic.js, koblingen i build.js / build_loads_view.js / build_gait_logic.js (3D) / main.js. Live: tools/live_r342_dekk.cjs.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const D = await import('./build_deckwalk_logic.js'), GA = await import('./build_gait_logic.js'), W = await import('./build_walk_logic.js'), V = await import('./build_loads_view.js'), K = await import('./build_brkflow_logic.js');
const GP = await import('./grid_play.js'), F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js');
D.resetDeckWalk();
const O = D.DECKWALK, H = O.half;
// en stav som kjede-del: kuler langs linjen (a → b), n kuler (som layout i build_logic.js: en halv kuleavstand inn fra endene)
const rod = (id, a, b, n = 6, extra = {}) => { const pts = []; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; pts.push({ u: a[0] + (b[0] - a[0]) * k, v: a[1] + (b[1] - a[1]) * k }); } return { id, kind: 'chain', segs: [pts], ...extra }; };
// en stav som har røket i to (to grupper), halvdelene trukket fra hverandre (glipe) og/eller hengende ned
const cracked = (id, a, b, gap, sag = 0, n = 8) => { const p = rod(id, a, b, n), s = p.segs[0], m = n / 2, L = s.slice(0, m).map((q) => ({ u: q.u - gap / 2, v: q.v - sag * (q.u - a[0]) / (b[0] - a[0]) })), R = s.slice(m).map((q) => ({ u: q.u + gap / 2, v: q.v - sag * (b[0] - q.u) / (b[0] - a[0]) })); return { ...p, broken: true, segs: [L, R] }; };

// 1) dekket: staver forlenget ut til endene (ingen glipe ved hver knute), brukne halvdeler teller, bratte staver bare som noe å gripe
{
  const segs = D.deckSegs([rod('a', [0, 0], [2, 0]), rod('b', [2, 0], [4, 0])]);
  assert.equal(D.topNear(segs, 2, H, 0.3, 0.3), H, 'knuten mellom to staver er ikke en glipe');
  assert.equal(D.scanAhead(segs, 0.5, H, 1).kind, 'flat', 'hel bro: flatt');
  const st = D.deckSegs([rod('v', [1, 0], [1.2, 2])]); assert.equal(D.topNear(st, 1.15, 2, 0.5, 0.5), null, 'bratt stav: ikke noe å gå på');
  assert.ok(D.topNear(st, 1.15, 2, 0.5, 0.5, true) !== null, 'men toppen kan gripes');
  assert.equal(D.deckSegs([rod('f', [0, 0], [2, 0], 6, { fall: 1 })]).length, 0, 'deler som faller er ikke dekk');
  assert.equal(D.deckSegs([rod('s', [0, 0], [2, 0])], { skip: new Set(['s']) }).length, 0, 'bjelker/tau han går forbi er ikke dekk');
  assert.equal(D.deckSegs([], { boxes: [{ x0: -3, x1: 0, y0: -5, y1: 0 }] })[0].y0, 0, 'byggestedets faste dekk teller');
}
// 2) se framover: sprekk, for bred glipe, ingen landing, kant opp, trinn ned, V-sprekk, og et skråstag fra en knute er ikke en kant
{
  const crack = D.deckSegs([cracked('c', [0, 0], [4, 0], 0.7)]), sc = D.scanAhead(crack, 1, H, 1);
  assert.equal(sc.kind, 'gap', `røket stav: sprekk (${JSON.stringify(sc)})`); assert.ok(Math.abs(sc.w - 0.7) < 0.12 && Math.abs(sc.at - 0.65) < 0.12, 'bredde og avstand');
  assert.equal(D.scanAhead(crack, 1, H, -1).kind, 'void', 'mot venstre: ingen sprekk, dekket slutter');
  assert.equal(D.scanAhead(D.deckSegs([cracked('c', [0, 0], [6, 0], 1.7)]), 2, H, 1).kind, 'gap', 'bred glipe: også en glipe');
  assert.ok(D.scanAhead(D.deckSegs([cracked('c', [0, 0], [6, 0], 1.7)]), 2, H, 1).w > O.jumpMax, '... men for bred til å hoppe');
  assert.equal(D.scanAhead(D.deckSegs([rod('a', [0, 0], [2, 0])]), 1.5, H, 1).kind, 'void', 'dekket slutter: ingen landing');
  assert.equal(D.scanAhead(D.deckSegs([rod('a', [0, 0], [2, 0])]), 1.5, H, 1, O, 1.6).kind, 'flat', 'forbi målet ser han ikke');
  const up = D.scanAhead(D.deckSegs([rod('a', [0, 0], [2, 0]), rod('b', [2, 0.8], [4, 0.8])]), 1.3, H, 1); assert.equal(up.kind, 'up', 'kant opp'); assert.ok(Math.abs(up.h - 0.8) < 0.05);
  const dn = D.scanAhead(D.deckSegs([rod('a', [0, 0.9], [2, 0.9]), rod('b', [2, 0], [4, 0])]), 1.3, 0.9 + H, 1); assert.equal(dn.kind, 'down', 'trinn ned');
  assert.equal(D.scanAhead(D.deckSegs([rod('a', [0, 0], [2, 0.1]), rod('b', [2, 0.1], [4, 0])]), 1, H, 1).kind, 'flat', 'litt skrått: flatt');
  const v = D.scanAhead(D.deckSegs([rod('a', [-2, 0], [0, 0]), cracked('c', [0, 0], [1.4, 0], 0, 1.0), rod('b', [1.4, 0], [4, 0])]), -0.5, H, 1); assert.ok(v.kind === 'gap' && v.dip, `halvdelene henger ned i en V: sprekk (${JSON.stringify(v)})`);
  assert.equal(D.scanAhead(D.deckSegs([rod('a', [0, 0], [4, 0], 10), rod('d', [2, 0], [3.2, 1.6])]), 1, H, 1).kind, 'flat', 'skråstag fra knuten: dekket vinner');
  assert.equal(D.scanAhead(D.deckSegs([rod('a', [0, 0], [6, -1.2], 14)]), 0.5, H, 1).kind, 'flat', 'broen siger jevnt: ikke en sprekk');
}
// simulert gange: fysikkens føtter (u, feet, vy, supported) per bilde gjennom deckStep, uten gangart (drawn = feet)
function walk(s, frames, parts, { dir = 1, boxes = [] } = {}) {
  const out = [], dt = 1 / 60; let t = s._t || 0;
  for (const f of frames) { t += dt; const d = D.deckStep(s, { t, dt, dir, parts, boxes, drawn: f.feet, ...f }); out.push({ ...f, ...d, t }); }
  s._t = t; return out;
}
const flatFeet = (parts, u, prev) => { const top = D.topNear(D.deckSegs(parts), u, H, 0.4, 0.6); return top === null ? Math.max(H - 0.25, prev - 0.05) : top; };   // fysikken: kula dupper litt ned i glipa og ruller over
// 3) sprekk 0,7: sats, hopp i en bue over glipa, lander (jubel), aldri tegnet under dekket der det er dekk
{
  const parts = [cracked('c', [0, 0], [6, 0], 0.7)], s = D.createDeck(), fr = [];
  let feet = H; for (let u = 0.6; u < 5.2; u += 2 / 60) { const g = flatFeet(parts, u, feet); feet = g; fr.push({ u, feet: g, vy: 0, supported: g >= H - 0.01 }); }
  const out = walk(s, fr, parts), acts = out.map((o) => o.act);
  assert.ok(acts.includes('crouch') && acts.includes('leap'), `sats og hopp (${[...new Set(acts)]})`);
  assert.ok(acts.indexOf('crouch') < acts.indexOf('leap'), 'satsen kommer før hoppet');
  const lp = out.filter((o) => o.act === 'leap'); assert.ok(Math.max(...lp.map((o) => o.feet)) > H + 0.2, 'buen går over glipa');
  for (const o of out) { const top = D.topNear(D.deckSegs(parts), o.u, o.feet, 0.05, 0.4); assert.ok(top === null || o.feet >= top - 1e-6, `aldri under dekket (u ${o.u.toFixed(2)})`); }
  assert.ok(out.some((o) => o.act === 'walk' && o.face === 'cheer'), 'jubel etter landing');
  assert.ok(out.some((o) => o.face === 'tense'), 'spent i satsen');
  let jump = 0; for (let i = 1; i < out.length; i++) jump = Math.max(jump, Math.abs(out[i].feet - out[i - 1].feet)); assert.ok(jump < 0.12, `jevnt, ingen rykk i tegnet høyde (${jump.toFixed(3)})`);
  assert.deepEqual(s.stats.leap, 1); assert.equal(s.stats.land, 1);
  const n = D.deckNews(s).map((e) => e.type); assert.ok(n.includes('leap') && n.includes('land'), 'hendelser til logEv'); assert.deepEqual(D.deckNews(s), [], 'hentes én gang');
  assert.equal(D.deckLog('lab16', { type: 'leap', detail: '0.70' }), 'R342 dekk lab16: hopper over sprekk (0.70)');
}
// 4) for bred glipe: stopper bekymret ved kanten, faller (sjokk) når gulvet forsvinner, griper kanten på den andre siden og henger, drar seg opp når fysikken klatrer
{
  const parts = [rod('a', [-4, 0], [0, 0]), rod('b', [1.8, 0.4], [5, 0.4])], s = D.createDeck(), fr = [];
  for (let u = -1.5; u < -0.05; u += 2 / 60) fr.push({ u, feet: H, vy: 0, supported: true });
  let out = walk(s, fr, parts); assert.equal(out.at(-1).act, 'worry', 'bekymret ved kanten'); assert.equal(out.at(-1).face, 'tense');
  // ut over kanten: fysikken faller ned i glipa
  const f2 = []; let v = H, vy = 0, u = 0; for (let i = 0; i < 40; i++) { vy -= 32 / 60; v += vy / 60; u += 0.12; f2.push({ u: Math.min(u, 1.55), feet: v, vy, supported: false }); if (v < -0.6) break; }
  out = walk(s, f2, parts); const acts = out.map((o) => o.act);
  assert.ok(acts.includes('fall'), `faller (${[...new Set(acts)]})`); assert.ok(acts.includes('hang'), 'griper kanten og henger');
  const hg = out.find((o) => o.act === 'hang'); assert.ok(hg.hand && Math.abs(hg.hand.v - (0.4 + H)) < 0.1 && hg.grab === 1 && hg.face === 'shock', 'hendene på kanten, sjokkert');
  // fysikken klatrer opp (hopper) til kanten
  const f3 = []; let ff = out.at(-1).feet - 0; for (let i = 0; i < 70; i++) { ff = Math.min(0.4 + H, ff + 0.05); f3.push({ u: 1.6 + i * 0.01, feet: ff, vy: 3, supported: ff >= 0.4 + H - 1e-9 }); }
  out = walk(s, f3, parts); const a3 = out.map((o) => o.act); assert.ok(a3.includes('pull') && a3.at(-1) === 'walk', `drar seg opp (${[...new Set(a3)]})`);
  assert.ok(s.stats.worry === 1 && s.stats.fall === 1 && s.stats.grab === 1 && s.stats.pull === 1, JSON.stringify(s.stats));
}
// 5) faller uten noe å gripe: faller (og slipper en kant som forsvinner)
{
  const s = D.createDeck(); s.ground = H; const fr = []; let v = H, vy = 0; for (let i = 0; i < 30; i++) { vy -= 32 / 60; v += vy / 60; fr.push({ u: 0, feet: v, vy, supported: false }); }
  const out = walk(s, fr, []); assert.equal(out.at(-1).act, 'fall'); assert.equal(out.at(-1).face, 'shock'); assert.equal(s.stats.grab, 0);
  const t = D.createDeck(); t.ground = H; const parts = [rod('a', [-0.6, -0.6], [0.6, -0.6])];
  walk(t, [{ u: 0, feet: -1.0, vy: -3, supported: false }, { u: 0, feet: -1.1, vy: -3, supported: false }], parts); assert.equal(t.act, 'hang', 'griper staven');
  walk(t, [{ u: 0, feet: -1.2, vy: -3, supported: false }], []); assert.equal(t.act, 'fall', 'staven er borte: slipper'); assert.equal(t.stats.letgo, 1);
  const w = D.createDeck(); w.ground = H; walk(w, [{ u: 0, feet: -1.0, vy: -3, supported: false }, { u: 0, feet: -1.1, vy: -3, supported: false }], parts); assert.equal(w.act, 'hang'); walk(w, [{ u: 0, feet: -3, vy: -6, supported: false }], parts); assert.equal(w.act, 'fall', 'for langt ned: slipper');
}
// 6) kant opp: fysikken hopper mot kanten → griper (hendene på kanten), drar seg opp når fysikken er oppe; lavt trinn: vanlig hopp
{
  const parts = [rod('a', [-4, 0], [0, 0]), rod('b', [0, 0.7], [4, 0.7])], s = D.createDeck();
  walk(s, [{ u: -1.2, feet: H, vy: 0, supported: true }], parts); assert.equal(s.act, 'walk', 'kanten er langt unna');
  assert.ok(D.deckHop(s, s._t, { u: -0.45, feet: H, dir: 1, parts }), 'fysikken hopper mot kanten: griper den'); assert.equal(s.act, 'climb');
  let out = walk(s, [{ u: -0.42, feet: H + 0.2, vy: 4, supported: false }], parts); assert.equal(out[0].grab, 1); assert.ok(out[0].hand.u > -0.45);
  out = walk(s, Array.from({ length: 60 }, (_, i) => ({ u: -0.3 + i * 0.02, feet: 0.7 + H, vy: 0, supported: true })), parts);
  assert.ok(out.some((o) => o.act === 'pull') && out.at(-1).act === 'walk', 'drar seg opp');
  { const g = D.createDeck(); walk(g, Array.from({ length: 30 }, (_, i) => ({ u: -1.2 + i * 0.03, feet: H, vy: 0, supported: true })), parts); assert.equal(g.act, 'climb', 'går mot kanten: griper den når han er nær'); }
  const low = [rod('a', [-4, 0], [0, 0]), rod('b', [0, 0.2], [4, 0.2])], l = D.createDeck(); walk(l, [{ u: -0.45, feet: H, vy: 0, supported: true }], low);
  assert.equal(D.deckHop(l, 0.1, { u: -0.45, feet: H, dir: 1, parts: low }), false, 'lavt trinn: vanlig lite hopp');
}
// 7) av: som før
{ D.setDeckWalk({ on: false }); const s = D.createDeck(); const o = walk(s, [{ u: 1, feet: 0.3, vy: 0, supported: true }], [cracked('c', [0, 0], [4, 0], 0.7)]); assert.equal(o[0].feet, 0.3); assert.equal(o[0].act, 'walk'); assert.equal(D.deckHop(s, 0, { parts: [] }), false); D.resetDeckWalk(); }
// 8) med ekte fysikk: fasitene i Byggeskolen (fysikken er uendret med R342 lest av hver ramme), og et dekk uten bærende fagverk som ryker
const lab = JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8'));
function run(id, spec, deck = true) {
  const site = lab.build.sites.find((q) => q.id === id), B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods;
  assert.ok(GP.applySpec(B, spec).ok, `${id}: bygget legges ut`);
  const def = G.simDefAuto(B).def, st = GS.stageIn(GS.stageOf(site), true), sim = BP.createSim(def, { load: st.loads[0], massK: st.massK, ...F.famOpts(site), walk: true });
  const gs = GA.createGait(), w = W.createWalker(), ds = D.createDeck(), dt = 1 / 60, boxes = BP.siteBoxes(site); let under = 0, ms = 0, n = 0;
  while (sim.state.state === 'run' && sim.t < 40) {
    sim.step(); const p = sim.pose(), f = p.figure;
    for (const e of sim.drain()) if (deck && e.type === 'hop') { GA.gaitHop(gs, sim.t, { parts: p.parts, u: f.u, feetY: f.v - f.r, climb: e.climb || 0 }); D.deckHop(ds, sim.t, { u: f.u, feet: f.v - f.r, dir: 1, parts: p.parts, boxes }); }
    if (!deck) continue;
    const top = W.surfTop(f.u, f.v - f.r + 0.1, p.parts, 0.25), dv = W.feetV(w, f, sim.t, dt, top === null ? -Infinity : top + f.r), fl = K.plankFloor(f.u, f.v - f.r, p.parts);
    const fy = GA.gaitStep(gs, { t: sim.t, dt, u: f.u, feetY: f.v - f.r, drawnFeet: dv - f.r, parts: p.parts, dir: 1, supported: !!f.supported });
    const t0 = process.hrtime.bigint(); const dk = D.deckStep(ds, { goal: site.goal.u, t: sim.t, dt, u: f.u, feet: f.v - f.r, drawn: fy, vy: f.vy, supported: !!f.supported, dir: 1, parts: p.parts, boxes }); ms += Number(process.hrtime.bigint() - t0) / 1e6; n++;
    const feet = K.liftFeet(dk.feet + f.r - f.v, f.v - f.r, fl) + f.v - f.r; if (fl !== null && fl - feet > 0.02) under++;
  }
  return { res: sim.state.state, t: +sim.t.toFixed(4), x: +sim.pose().figure.u.toFixed(4), stats: ds.stats, under, ms: n ? ms / n : 0 };
}
for (const id of ['lab2', 'lab8', 'lab16']) {
  const sol = lab.build.sites.find((q) => q.id === id).grid.solution, a = run(id, sol, false), b = run(id, sol, true);
  assert.deepEqual([b.res, b.t, b.x], [a.res, a.t, a.x], `${id}: fysikken er uendret`); assert.equal(a.res, 'won');
  assert.equal(b.under, 0, `${id}: aldri føttene under dekket`); assert.equal(b.stats.leap + b.stats.fall + b.stats.worry, 0, `${id}: fasiten holder: ingen sprekker, ingen fall (${JSON.stringify(b.stats)})`);
  assert.ok(b.ms < 0.5, `${id}: under 0,5 ms per bilde (${b.ms.toFixed(3)} ms)`);
}
{ // et rutenett uten overgurt i midten (sted 16): ryker, han faller og griper etter kanter, aldri føttene under dekket
  const N = [[-5.25, 0], [-3.5, 0], [-1.75, 0], [0, 0], [1.75, 0], [3.5, 0], [5.25, 0], [-5.25, 3.5], [-1.75, 3.5], [1.75, 3.5], [5.25, 3.5]];
  const rods = [[0, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 1], [9, 10], [10, 11], [11, 12], [0, 9], [3, 9], [3, 10], [7, 11], [7, 12], [1, 12]].map((r) => [...r, 'wood']);
  const r = run('lab16', { nodes: N, rods }); assert.equal(r.res, 'lost'); assert.equal(r.under, 0, 'aldri under dekket');
  assert.ok(r.stats.fall >= 1 && r.stats.grab >= 1, `faller og griper (${JSON.stringify(r.stats)})`);
}
// 9) tegningen: sats, hopp, grep (begge armene opp) og henging tegnes uten feil; 3D-tiny får samme
{
  const calls = []; const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => calls.push([k, ...a])), set: (o, k, v) => ((o[k] = v), true) });
  const base = GA.gaitPose(GA.createGait());
  for (const d of [{ act: 'crouch', crouch: 1, leap: -1, grab: 0, pull: -1 }, { act: 'leap', crouch: 0, leap: 0.5, grab: 0, pull: -1 }, { act: 'hang', crouch: 0, leap: -1, grab: 1, pull: -1 }, { act: 'pull', crouch: 0, leap: -1, grab: 0.5, pull: 0.5 }]) {
    const n0 = calls.length; V.drawSackFigure(g, { x: 0, y: 0 }, 20, { size: 1.5, t: 1, gait: D.deckPose(base, d), face: d.act === 'hang' ? 'shock' : 'tense' }); assert.ok(calls.length - n0 > 20, `${d.act} tegnet`);
  }
  const rots = (d) => { calls.length = 0; V.drawSackFigure(g, { x: 0, y: 0 }, 20, { size: 1, t: 1, gait: D.deckPose(base, d), face: 'shock' }); return calls.filter((c) => c[0] === 'rotate').map((c) => c[1]); };
  assert.ok(rots({ grab: 1, crouch: 0, leap: -1, pull: -1 }).filter((a) => a < -2.2).length >= 2, 'griper: begge armene opp (også med sjokkert ansikt)');
  const q = GA.gait3d(D.deckPose(base, { grab: 1, crouch: 0, leap: -1, pull: -1, act: 'hang' })); assert.ok(q.k === 1 && q.armL < -2.5 && q.armR < -2.5, '3D: armene opp');
  const c3 = GA.gait3d(D.deckPose(base, { grab: 0, crouch: 1, leap: -1, pull: -1, act: 'crouch' })); assert.ok(c3.knee > 0.8 && c3.hipDrop > 0.1 && c3.lean > 0.3, '3D: sats med bøyde knær');
  const l3 = GA.gait3d(D.deckPose(base, { grab: 0, crouch: 0, leap: 0.5, pull: -1, act: 'leap' })); assert.ok(l3.knee > 1 && l3.armL < -1, '3D: hopp med knærne opp og armene fram');
  assert.equal(GA.gait3d(base).k, 0, 'vanlig gange: som før'); D.setDeckWalk({ on: false }); assert.equal(D.deckPose(base, { grab: 1 }), base, 'av: posen som før'); D.resetDeckWalk();
}
// 10) koblet inn: valg, logg, tekster, filer
const main = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8'), build = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8');
assert.ok(/fl\('builddeckwalk', 'bygging'/.test(main) && /setDeckWalk\(\{ on: v \}\)/.test(main) && /setDeckWalk\(\{ on: buildDeckWalk \}\)/.test(main), 'SETTINGS under Bygging, satt ved oppstart');
assert.ok(/'builddeckwalk'/.test(fs.readFileSync(new URL('./settings_util.js', import.meta.url), 'utf8')), 'i Byggeskolen-gruppa');
assert.ok((await import('./settings_text.js')).SETTING_TEXT.builddeckwalk?.length >= 2, 'tekst nb+en');
assert.ok(/deckStep\(ds,/.test(build) && /deckHop\(/.test(build) && /logEv\('bygg', deckLog\(/.test(build) && /deckSum\(/.test(build) && /gait: deckPose\(gp, dk\)/.test(build), 'build.js: tegning, hopp, logg');
assert.ok(/face: wk\.face \|\| cf\.face/.test(build), '3D-tiny får ansiktet');
assert.ok(/'build_deckwalk_logic'/.test(fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8')), 'modulen lastes i index.html');
console.log('tiny går ekte på broen (R342) grønn');
