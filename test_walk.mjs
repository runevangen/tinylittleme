// R292 (fra Rune): tiny GÅR over broen i Byggeskolen: saktere i fysikken, føttene på broen, hopp eller snubling ved kanter, skritt og knirk, hold-fart.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const GP = await import('./grid_play.js'), S2 = await import('./stars2_data.js');
const F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js'), LD = await import('./build_loads.js'), W = await import('./build_walk_logic.js');
const lab = JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', import.meta.url), 'utf8')), site = lab.build.sites.find((s) => s.id === 'lab8');
const enc = (o) => { const b = BL.toB64(JSON.stringify(o)); return BL.CODE_PREFIX + b + '.' + BL.fnv(b); };
const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods;
G.gApplyImport(B, G.gridImport(enc([2, 'lab8', [[0, 0]], [[0, 2, 1], [2, 1, 1]]]), B));
const def = G.simDefAuto(B).def, st = GS.stageIn(GS.stageOf(site), true);
assert.equal(def.walk, undefined, 'bygget selv er likt: gangfarten er et valg for prøven (opts.walk, settes av build.js i Byggeskolen)');
assert.match(fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8'), /walk: true,\s+\/\* R292\/R294/, 'build.js slår på gange for alle brobrett (R294)');
assert.ok(LD.WALK.k > 0.3 && LD.WALK.k < 1 && LD.WALK.hop > 0.5 && LD.WALK.hop <= 1, 'gangfart og hopp er dempet, ikke av');
assert.equal(LD.walkOf({}, {}), null, 'utenfor Byggeskolen: som før'); assert.equal(LD.walkOf({}, { walk: true }), LD.WALK);
const run = (w) => { const sim = BP.createSim(def, { load: st.loads[0], massK: st.massK, ...F.famOpts(site), ...(w ? { walk: true } : {}) }); let n = 0, air = 0, creak = 0; while (sim.state.state === 'run' && sim.t < 60) { sim.step(); for (const e of sim.drain()) if (e.type === 'creak') creak++; if (sim.t > 1.2) { n++; if (!sim.pose().figure.supported) air++; } } return { res: sim.state.state, t: sim.t, air: air / Math.max(1, n), creak }; };
const slow = run(true), fast = run(false);
assert.equal(slow.res, 'won', `jernbroen holder også i gangfart: ${JSON.stringify(slow)}`);
assert.ok(slow.t > fast.t * 1.35, `tiny bruker lengre tid (${slow.t.toFixed(1)} mot ${fast.t.toFixed(1)} s)`);
assert.ok(slow.air < 0.1, `mest med beina på broen (${Math.round(slow.air * 100)} % i lufta)`);
assert.ok(BP.creakGap(0.35) > BP.creakGap(0.7) && BP.creakGap(1.5) === BP.CREAK.fast && BP.CREAK.min < 0.6, 'knirker oftere med mer last');
// føttene: et hopp tegnes lavt, snubling nesten i broen, et fall vises som det er
const w = W.createWalker(); W.feetV(w, { v: 1, supported: true }, 0);
assert.equal(W.onHop(w, 0, 1), 'hop'); assert.ok(W.feetV(w, { v: 3, supported: false }, 0.1, 1) <= 1 + W.WALKV.lift + 1e-9, 'hoppet tegnes lavt');
W.onHop(w, 1, 1); assert.equal(W.onHop(w, 2, 1), 'stumble', 'hvert tredje hopp er en snubling'); assert.ok(W.leanOf(w, 2.2) > 0.1 && W.leanOf(w, 2 + W.WALKV.leanT) === 0, 'lener seg fram og retter seg opp');
const w2 = W.createWalker(); W.onHop(w2, 0, 4); assert.equal(W.onHop(w2, 1, 4), 'stumble', 'stor sekk snubler oftere');
assert.equal(W.feetV(w, { v: -2, supported: false }, 3, 1), -2, 'faller han, vises det');
// skritt i takt med beina, tyngre med større sekk, lyd etter materialet
const w3 = W.createWalker(); let steps = 0; for (let u = 0; u < 4.5; u += 0.05) if (W.stepTick(w3, u, true)) steps++;
assert.ok(Math.abs(steps - 4.5 / W.WALKV.stride) <= 1.5, `ett skritt per ${W.WALKV.stride} (${steps})`);
assert.ok(W.stepGain(4) > W.stepGain(1) && W.stepGain(99) === 1, 'tyngre skritt med større sekk');
assert.equal(W.stepSurf('steel'), 'metal'); assert.equal(W.stepSurf('wood'), 'wood');
assert.ok(Math.abs(Math.sin(W.legT(W.WALKV.stride) * 8)) < 1e-9, 'beina krysser ved hvert skritt');
// hold-fart
assert.equal(W.holdZone(10, 400), 'slow'); assert.equal(W.holdZone(390, 400), 'fast'); assert.equal(W.holdZone(200, 400), null);
assert.ok(W.holdK('slow') < 1 && W.holdK('fast') > 1 && W.holdK(null) === 1);
const i18n = fs.readFileSync(new URL('./i18n.js', import.meta.url), 'utf8'); for (const k of ['walk.hold', 'walk.slow', 'walk.fast']) assert.equal(i18n.split(`'${k}'`).length - 1, 2, `${k} på norsk og engelsk`);
// alle fasit-broer og stjernebygg i Byggeskolen gir samme resultat i gangfart som i vanlig fart (slik spillet kjører prøven: stedets modus og laster)
let nRef = 0; const diff = [];
// R294: også de vanlige brobrettene (stjernebyggene). «Eksempel»-broene (VIS EKSEMPEL) er svake med vilje og er ikke med; se docs/NIVAER.md.
const allSites = [...lab.build.sites.filter((q) => q.lab), ...fs.readdirSync(new URL('./levels/', import.meta.url)).filter((f) => f.endsWith('.level.json') && f !== 'bygglab.level.json').flatMap((f) => JSON.parse(fs.readFileSync(new URL('./levels/' + f, import.meta.url), 'utf8')).build?.sites?.map((q) => ({ ...q, lv: f.replace('.level.json', '') })) || [])];
for (const s2 of allSites) { const d2 = S2.STARS2_DATA[s2.id] && (s2.lv || 'bygglab') === S2.STARS2_DATA[s2.id].level ? S2.STARS2_DATA[s2.id] : {};   /* R362: samme id i to brett (bad1) */ for (const k of ['solution', 'refCheap', 'refLight', 'refBonus']) { const spec = k === 'solution' ? s2.grid?.solution : d2[k]; if (!spec) continue;
  const B2 = BL.createBuild(JSON.parse(JSON.stringify(s2)), {}, []); B2.gridDeck = false; G.setMode(B2, 'grid'); if (!B2.rg) continue; delete B2.rg.maxRods; if (!GP.applySpec(B2, spec).ok) continue; nRef++;
  const d = G.simDefAuto(B2).def, st2 = GS.stageIn(GS.stageOf(s2), true), res = (w) => st2.loads.map((l) => BP.runSim(d, { load: l, massK: st2.massK, ...F.famOpts(s2), ...(w ? { walk: true } : {}) }).result).join(',');
  const a = res(false), b = res(true); if (a !== b) diff.push(`${s2.id}:${k} ${a} → ${b}`); } }
assert.ok(nRef >= 40, `fasit og stjernebygg er prøvd (${nRef})`); assert.deepEqual(diff, [], 'gangfarten endrer ikke utfallet for fasit og stjernebygg');
// R298: tiny tegnes aldri under en stav han er over (hopp over blyantstart på sted 2)
{ const parts = [{ kind: 'chain', segs: [[{ u: -3, v: 0.3 }, { u: 0, v: 0.6 }]] }];
  assert.equal(W.surfTop(-1.5, 1, parts, 0.25), 0.7, 'surfTop finner staven');
  assert.equal(W.surfTop(-1.5, 0.5, parts, 0.25), null, 'surfTop: ingen stav under punktet');
  assert.equal(W.surfTop(2, 9, parts, 0.25), null, 'surfTop: utenfor staven');
  const w = W.createWalker(); W.feetV(w, { v: 0.3, supported: true }, 0); W.onHop(w, 0.1);
  const v = W.feetV(w, { v: 2.3, supported: false }, 0.2, 1 / 60, 1.1);
  assert.ok(v >= 1.1, `tegnet høyde over staven (${v})`);
  const v2 = W.feetV(W.createWalker(), { v: 0.3, supported: true }, 0, 1 / 60, -Infinity); assert.equal(v2, 0.3); }
console.log('tiny går over broen (R292) grønn');
