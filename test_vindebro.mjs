// R443: VINDEBRO: VINSJ i enden av et tau over en TRINSE. Ved PRØV henger veien ned, heises på plass, låses, og så går Tiny. Bare i Verkstedet; bro uten vinsj er uendret.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { verkSites } from './verk_logic.js';
import { createBuild } from './build_logic.js';
import { setMode, gAddRod, gSetKind, simDefAuto, gridExport, gridImport, gridSnapshot, gridFromSnapshot, maxLenOf } from './grid_logic.js';
import { ropePaths, kindChoices, kindCost, winchLack, KINDS, WHEEL } from './grid_wheel_logic.js';
import { hoistPlan, hangAngle, hoistK, hoistCam, mixCam, onFloor, WINCH } from './grid_winch_logic.js';
import { createSim, settledPlaced } from './build_phys.js';
import { famOpts } from './build_family.js';
import { sigOf } from './mybridges_logic.js';
import { DICT_KEYS, tl } from './i18n.js';

const S = verkSites(JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')).build.sites), w = 'wood', r = 'rope', near = (a, b, e = 0.01) => Math.abs(a - b) < e;
function bygg(site, rods, kinds = []) {
  const B = createBuild(site, {}, []); setMode(B, 'grid'); const G = B.rg, at = ([u, v]) => { const n = G.nodes.find((q) => near(q.u, u) && near(q.v, v)); if (n) return n.id; const id = 'kn' + G.n++; G.nodes.push({ id, u, v }); return id; };
  for (const [a, b, m] of rods) assert.ok(gAddRod(B, at(a), at(b), m).ok, `${a} ${b}`); for (const [p, k] of kinds) assert.ok(gSetKind(B, at(p), k), `${p} ${k}`); B.at = at; return B;
}
const vei = (h, d) => Array.from({ length: Math.round(2 * h / d) }, (_, i) => [[-h + i * d, 0], [-h + (i + 1) * d, 0], w]);
const taarn = (h, d, k) => [[[k * h, 0], [k * h, d], w], [[k * h, d], [k * h, 2 * d], w], [[k * h, d], [k * (h + d), 0], w], [[k * (h + d), 0], [k * (h + d), d], w], [[k * (h + d), d], [k * h, 2 * d], w], [[k * (h + d), d], [k * h, d], w]];
const tau = (h, d, k, x) => [[[x, 0], [k * h, 2 * d], r], [[k * h, 2 * d], [k * (h + d), 0], r]], valg = (h, d, k) => [[[k * h, 2 * d], 'wheel'], [[k * (h + d), 0], 'winch']];
const to = (s, h, d) => bygg(s, [...vei(h, d), ...[-1, 1].flatMap((k) => [...taarn(h, d, k), ...tau(h, d, k, k * (h - d))])], [-1, 1].flatMap((k) => valg(h, d, k)));
const en = (s, h, d) => bygg(s, [...vei(h, d), ...taarn(h, d, -1), ...tau(h, d, -1, -h + 2 * d)], valg(h, d, -1));
function prov(B, massK = 1) {
  const sim = createSim(simDefAuto(B).def, { load: 'figure', walk: true, ...famOpts(B.site), massK }), ut = { lav: 0, hopp: 0, plass: null, gikk: null, brudd: 0 }; let n = 0, f0 = sim.pose().figure.u, prev = null;
  while (sim.state.state === 'run' && n++ < 60 * 30) {
    sim.step(); for (const e of sim.drain()) { if (e.type === 'hoist' && !e.on) ut.plass = e.t; if (/break/.test(e.type)) ut.brudd++; } const p = sim.pose(), q = p.parts.flatMap((x) => x.pts || []); assert.ok(q.every((z) => Number.isFinite(z.u + z.v)));
    ut.lav = Math.min(ut.lav, ...q.map((z) => z.v)); if (prev && prev.length === q.length && ut.plass && sim.t < ut.plass + 0.6) q.forEach((z, i) => { ut.hopp = Math.max(ut.hopp, Math.hypot(z.u - prev[i].u, z.v - prev[i].v)); }); prev = q; if (ut.gikk === null && Math.abs(p.figure.u - f0) > 0.3) ut.gikk = sim.t;
  } return { ...ut, st: sim.state.state, why: sim.state.reason, t: sim.t };
}

// rekkefølgen er en del av koden til en bro: hjul 0, lodd 1, vinsj 2
assert.deepEqual(KINDS, ['wheel', 'load', 'winch']);
const maal = [[S[0], 3.5, 1.75], [S[1], 4.5, 2.25], [S[2], 7, 1.75]], M = to(...maal[1]);

// planen: to klaffer åpner seg på midten, én klaff ved kanten lengst unna
{ const p = hoistPlan(M.rg, ropePaths(M.rg)); assert.ok(p.ok); assert.equal(p.seam, M.at([0, 0])); assert.deepEqual(p.leaves.map((l) => [l.dir, l.rods.length]), [[1, 2], [-1, 2]]); const e = en(...maal[1]), q = hoistPlan(e.rg, ropePaths(e.rg)); assert.ok(q.ok); assert.equal(q.seam, e.at([4.5, 0])); assert.equal(q.leaves[0].rods.length, 4); }
// valgene: VINSJ i enden av tauet bak hjulet (og da ikke TRINSE), aldri uten hjul
{ const fot = M.at([6.75, 0]); assert.ok(onFloor(M.rg, M.rg.nodes.find((n) => n.id === fot))); assert.deepEqual(kindChoices(M.site, M.rg, fot), { now: 'winch', wheel: false, load: true, winch: true }); assert.equal(kindChoices(M.site, M.rg, M.at([4.5, 4.5])).winch, false); assert.equal(winchLack(M.rg, fot), null); assert.deepEqual(kindCost(M.rg), { cost: 2 * (WHEEL.price + WINCH.price), parts: 4 });
  const u = bygg(S[1], [...vei(4.5, 2.25), ...taarn(4.5, 2.25, 1), ...tau(4.5, 2.25, 1, 2.25)]); assert.equal(kindChoices(u.site, u.rg, u.at([6.75, 0])).winch, false, 'ikke før det er en TRINSE'); assert.ok(!simDefAuto(u).def.hoist, 'uten vinsj er alt som før'); }
// veien må henge fritt: en støtte under eller et fagverk til tårnet holder den fast
{ const f = to(...maal[1]); assert.ok(gAddRod(f, f.at([-2.25, -3.5]), f.at([-2.25, 0]), w).ok); assert.equal(winchLack(f.rg, f.at([-6.75, 0])), 'stuck'); assert.ok(!simDefAuto(f).def.hoist); }

// prøven: henger ned, heises, låses uten rykk, og Tiny går først da
for (const [s, h, d] of maal) for (const [n, B] of [['to klaffer', to(s, h, d)], ['én klaff', en(s, h, d)]]) { const a = prov(B); assert.equal(a.st, 'won', `${s.id} ${n}: ${a.why}`); assert.ok(a.lav < -2, `${n} henger ned: ${a.lav}`); assert.ok(a.plass > 1.5 && a.plass < 5, `på plass ${a.plass}`); assert.ok(a.gikk > a.plass, `Tiny venter: ${a.gikk} ${a.plass}`); assert.ok(a.hopp < 0.06, `rykk ${s.id} ${n} ${a.hopp}`); assert.equal(a.brudd, 0); }
{ const a = prov(M, 12), b = prov(M, 12); assert.equal(a.st, 'won', 'monstersekk på middels gap'); assert.deepEqual(a, b, 'samme bygg, samme svar'); }
// et tårn uten støtte velter, og broen kommer ikke på plass
{ const B = bygg(S[1], [...vei(4.5, 2.25), ...[-1, 1].flatMap((k) => [[[k * 4.5, 0], [k * 4.5, 4.5], w], ...tau(4.5, 2.25, k, k * 2.25)])], [-1, 1].flatMap((k) => valg(4.5, 2.25, k))), a = prov(B); assert.equal(a.st, 'lost'); assert.equal(a.why, 'hoist'); }
// broen i rommet står ferdig heist
{ const p = settledPlaced(simDefAuto(M).def, famOpts(M.site)); for (const q of M.rg.rods.slice(0, 4)) assert.ok(Math.abs(p.find((x) => x.id === q.id).v) < 0.7, 'veien ligger flatt'); }
// lagring og kode
{ const k = gridExport(M), im = gridImport(k, M); assert.ok(im.ok); assert.equal(im.grid.nodes.filter((n) => n.kind === 'winch').length, 2); const snap = JSON.parse(JSON.stringify(gridSnapshot(M.rg))); assert.equal(gridFromSnapshot(M.site, snap, maxLenOf(M)).nodes.filter((n) => n.kind === 'winch').length, 2); const f = sigOf(M.rg), n = M.rg.nodes.find((q) => q.kind === 'winch'); n.kind = 'wheel'; assert.notEqual(sigOf(M.rg), f, 'eget avtrykk'); n.kind = 'winch'; }
// tall
assert.ok(hangAngle(3.5) > hangAngle(9) && hangAngle(1) <= WINCH.maxAng); assert.equal(hoistK(0), 0); assert.equal(hoistK(WINCH.secs), 1);
{ const c = hoistCam({ x: 0, y: 3, z: 0 }, [-4.5, 4.5]), a = { pos: [0, 0, 0], look: [0, 0, 0], fov: 60, shot: 'side' }; assert.deepEqual(mixCam(a, c, 0), a); assert.ok(near(mixCam(a, c, 1).pos[2], c.pos[2])); }
for (const l of ['nb', 'en']) for (const k of ['kind.winch', 'kind.winch.is', ...['rope', 'hold', 'side', 'stuck', 'road'].map((q) => 'kind.winch.' + q), 'build.hintHoist', 'build.lostHoist']) assert.ok(tl(l, k) && tl(l, k) !== k, `${l} ${k}`); assert.ok(DICT_KEYS);
console.log('vindebro ok');
