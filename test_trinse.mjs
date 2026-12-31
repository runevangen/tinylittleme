// R441: TRINSE og LODD: en knute blir et hjul tauet glir over, eller får et lodd hengende i seg. Bare i Verkstedet; alle andre broer er uendret.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { verkSites } from './verk_logic.js';
import { createBuild } from './build_logic.js';
import { setMode, gAddRod, gSetKind, gUndo, simDef, simDefAuto, passAny, gridSnapshot, gridFromSnapshot, gridExport, gridImport, maxLenOf } from './grid_logic.js';
import { gMirror } from './grid_mirror.js';
import { ropePaths, wheelLack, wheelWorks, kindChoices, kindCost, loadId, ropeLine, ropeBits, settledRopes, kindsOn, WHEEL } from './grid_wheel_logic.js';
import { createSim, settledPlaced } from './build_phys.js';
import { createSpringSound, SP_WHEEL } from './audio_events_logic.js';
import { famOpts } from './build_family.js';
import { sigOf } from './mybridges_logic.js';
import { selbarSlots } from './selbar_view.js';
import { DICT_KEYS, tl } from './i18n.js';

// bare Verkstedet
const alle = fs.readdirSync('levels').filter((q) => q.endsWith('.level.json')).flatMap((f) => JSON.parse(fs.readFileSync('levels/' + f, 'utf8')).build?.sites || []); for (const s of alle) assert.ok(!kindsOn(s), `${s.id}: ingen trinse`);
const lab = JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')).build.sites, S = verkSites(lab); for (const s of S) assert.ok(kindsOn(s), s.id);

const w = 'wood', r = 'rope';
function bygg(site, rods, kinds = []) {
  const B = createBuild(site, {}, []); setMode(B, 'grid'); const G = B.rg, at = ([u, v]) => { const n = G.nodes.find((q) => Math.abs(q.u - u) < 0.01 && Math.abs(q.v - v) < 0.01); if (n) return n.id; const id = 'kn' + G.n++; G.nodes.push({ id, u, v }); return id; };
  for (const [a, b, m] of rods) assert.ok(gAddRod(B, at(a), at(b), m).ok, `${a} ${b}`); for (const [p, k] of kinds) assert.ok(gSetKind(B, at(p), k), `${p} ${k}`); B.at = at; return B;
}
const vei = [-4.5, -2.25, 0, 2.25].map((u) => [[u, 0], [u + 2.25, 0], w]), mast = [-1, 1].flatMap((k) => [[[k * 4.5, 0], [k * 4.5, 2.25], w], [[k * 4.5, 2.25], [k * 4.5, 4.5], w], [[k * 4.5, 2.25], [k * 6.75, 0], w], [[k * 6.75, 0], [k * 6.75, 2.25], w], [[k * 6.75, 2.25], [k * 4.5, 4.5], w]]);
const tau = [-1, 1].flatMap((k) => [[[k * 2.25, 0], [k * 4.5, 4.5], r], [[k * 4.5, 4.5], [k * 6.75, 4.5], r]]), lodd = [[[-6.75, 4.5], 'load'], [[6.75, 4.5], 'load']], hjul = [[[-4.5, 4.5], 'wheel'], [[4.5, 4.5], 'wheel']];

// uten hjul og lodd: nøyaktig samme definisjon og samme lagring som før
const A = bygg(S[1], [...vei, ...mast, ...tau]); assert.ok(!('kinds' in gridSnapshot(A.rg))); const kode0 = gridExport(A); assert.ok(gridImport(kode0, A).ok); assert.equal(simDef(A).links, A.links, 'koblingene er urørt'); assert.ok(!simDef(A).placed.some((p) => p.id.startsWith('lo_')));
{ const L = createBuild(lab.find((s) => s.id === 'lab13'), {}, []); setMode(L, 'grid'); assert.equal(gSetKind(L, L.rg.nodes[0].id, 'wheel'), null, 'ikke i Byggeskolen'); assert.equal(kindChoices(L.site, L.rg, L.rg.nodes[0].id), null); }

// knappene, hva som mangler, og ANGRE
const topp = A.at([-4.5, 4.5]), ende = A.at([-6.75, 4.5]), midt = A.at([0, 0]);
assert.deepEqual(kindChoices(A.site, A.rg, topp), { now: null, wheel: true, load: true, winch: false }); assert.equal(kindChoices(A.site, A.rg, midt).wheel, false, 'ingen trinse uten tau'); assert.equal(kindChoices(A.site, A.rg, A.at([-4.5, 0])).load, false, 'ikke lodd i et feste');
assert.equal(wheelLack(A.rg, midt), 'ropes'); assert.equal(wheelLack(A.rg, topp), 'end', 'løs tauende'); assert.equal(gSetKind(A, topp, 'wheel'), 'wheel'); assert.equal(wheelWorks(A.rg, topp), false); assert.equal(gSetKind(A, ende, 'load'), 'load'); assert.equal(wheelWorks(A.rg, topp), true);
assert.ok(gUndo(A)); assert.equal(wheelWorks(A.rg, topp), false); assert.equal(gSetKind(A, topp, 'wheel'), 'none', 'samme knapp igjen = vanlig knute'); assert.ok(gUndo(A));
{ const X = bygg(S[1], [[[-4.5, 0], [-2.25, 2.25], r], [[-2.25, 2.25], [0, 0], r], ...vei]); assert.equal(wheelLack(X.rg, X.at([-2.25, 2.25])), 'hold', 'hjulet må sitte i noe stivt'); }

// definisjonen til fysikken: tauene blir ett, loddet er en egen del som ikke stopper tiny
const B = bygg(S[1], [...vei, ...mast, ...tau], [...lodd, ...hjul]), P = ropePaths(B.rg), D = simDefAuto(B).def; assert.equal(P.length, 2); assert.ok(P.every((p) => p.ids.length === 2 && p.nodes.length === 3));
assert.equal(D.links.filter((l) => l.path).length, 2); for (const p of P) for (const id of p.ids) { assert.ok(!D.placed.some((q) => q.id === id)); assert.ok(!D.links.some((l) => l.a === id || l.b === id)); assert.ok(!D.loadPass.includes(id)); }
for (const l of ['-6.75', '6.75'].map((u) => loadId(B.at([+u, 4.5])))) { assert.ok(D.loadPass.includes(l)); assert.ok(passAny(B).includes(l)); } assert.deepEqual(kindCost(B.rg), { cost: 2 * WHEEL.price + 2 * WHEEL.loadPrice, parts: 4 });

// lagring, kode, avtrykk og speiling
const snap = JSON.parse(JSON.stringify(gridSnapshot(B.rg))), G2 = gridFromSnapshot(B.site, snap, maxLenOf(B)); assert.deepEqual(gridSnapshot(G2), snap); const im = gridImport(gridExport(B), B); assert.ok(im.ok); assert.equal(im.grid.nodes.filter((n) => n.kind === 'wheel').length, 2); assert.equal(im.grid.nodes.filter((n) => n.kind === 'load').length, 2);
assert.notEqual(sigOf(B.rg), sigOf(gridImport(kode0, A).grid)); assert.ok(!gridFromSnapshot({ ...B.site, grid: { ...B.site.grid, kinds: undefined } }, snap, maxLenOf(B)).nodes.some((n) => n.kind), 'andre steder leser broen uten hjul');
{ const M = bygg(S[1], [...vei.slice(0, 2), ...mast.slice(0, 5), ...tau.slice(0, 2)], [lodd[0], hjul[0]]); assert.ok(gMirror(M).ok); assert.equal(ropePaths(M.rg).length, 2, 'hjul og lodd speiles med'); }

// fysikken: loddene drar veien opp; en tung sekk heiser loddene; tauet er like langt hele tiden
function gaa(B0, massK) {
  const sim = createSim(simDefAuto(B0).def, { load: 'figure', walk: true, ...famOpts(B0.site), massK }), snd = createSpringSound(SP_WHEEL), g = B0.rg.rods[1].id, x = { vei: [9, -9], lodd: [9, -9], strekk: 0, brudd: 0, lyd: 0 }; let t = 0;
  while (sim.state.state === 'run' && t++ < 60 * 30) { sim.step(); for (const e of sim.drain()) if (/break/.test(e.type)) x.brudd++; const p = sim.pose(); x.lyd += snd.step(p.links, sim.t).length;
    for (const q of p.parts) { const k = q.id === g ? 'vei' : /^lo_/.test(q.id) ? 'lodd' : null; if (!k) continue; const v = q.kind === 'rect' ? q.v : (q.pts[0].v + q.pts[q.pts.length - 1].v) / 2; assert.ok(Number.isFinite(v)); x[k] = [Math.min(x[k][0], v), Math.max(x[k][1], v)]; }
    for (const l of p.links) if (l.path) { let L = 0; for (let i = 1; i < l.path.length; i++) L += Math.hypot(l.path[i].u - l.path[i - 1].u, l.path[i].v - l.path[i - 1].v); x.strekk = Math.max(x.strekk, L - l.len); } }
  return { state: sim.state.state, ...x };
}
const lett = gaa(B, 1), tung = gaa(B, 12), uten = gaa(bygg(S[1], vei), 1); for (const q of [lett, tung]) { assert.equal(q.state, 'won'); assert.equal(q.brudd, 0); assert.ok(q.strekk < 0.7, `tauet er like langt: ${q.strekk}`); }
assert.ok(lett.vei[1] > 0.25 && uten.vei[1] < 0.1, `loddene løfter veien: ${lett.vei[1]}`); assert.ok(tung.vei[0] < lett.vei[0] && tung.lodd[1] - tung.lodd[0] > 0.5, 'monstersekken trykker veien ned og heiser loddet'); assert.ok(tung.lyd >= 1 && tung.lyd < 25, `lyd: ${tung.lyd}`);
assert.deepEqual(gaa(B, 12), tung, 'likt svar hver gang');

// i rommet og tegningen
const wp = settledPlaced(simDef(B), famOpts(B.site)), ro = settledRopes(simDef(B), wp); assert.equal(ro.length, 2); assert.equal(wp.filter((p) => p.id.startsWith('lo_')).length, 2); for (const q of ro) assert.ok(ropeBits(q.pts).every((b) => [b.u, b.v, b.a, b.len].every(Number.isFinite) && b.len < 8));
const ln = ropeLine([{ x: -3, y: 0 }, { x: 0, y: 4 }, { x: 3, y: 0 }], 1); assert.equal(ln.segs.length, 2); assert.equal(ln.arcs.length, 1); assert.ok(ln.segs[0][1].y > 4 && Math.abs(Math.hypot(ln.segs[0][1].x, ln.segs[0][1].y - 4) - 1) < 1e-9, 'tauet ligger på oversiden av hjulet');
for (const W of [320, 360, 390]) { const s = selbarSlots({ wheel: true, load: true, copy: true, del: true }, { l: 0, r: W }, 500), k = s.keys; assert.equal(k.length, 4); for (const q of k) assert.ok(s[q].x >= 0 && s[q].x + s[q].w <= W && s[q].w >= 40, `${W} ${q} ${JSON.stringify(s[q])}`); }
for (const k of DICT_KEYS.nb.filter((q) => q.startsWith('kind.'))) { assert.ok(DICT_KEYS.en.includes(k), k); assert.notEqual(tl('nb', k), tl('en', k)); } assert.ok(DICT_KEYS.nb.includes('kind.lack.end'));
console.log('trinse ok', JSON.stringify({ lett, tung }));
