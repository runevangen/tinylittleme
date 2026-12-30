// R439: VERKSTED, fri bygging: stedene, reglene og lagringen (verk_logic.js), kortet (verk_view.js) og hektene.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as V from './verk_logic.js';
import { verkMenuHtml } from './verk_view.js';
import { cardOf } from './buildnext_logic.js';
import { isProgressKey, isExportKey, isNewGameKey } from './storage_logic.js';
import { hasStage, stageOf, overBudget } from './grid_stage.js';
import { DICT_KEYS, tl } from './i18n.js';
import { createBuild } from './build_logic.js';
import { setMode, gAddRod, allowedMats, createGrid, gridSnapshot } from './grid_logic.js';

const LV = JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')), raw = JSON.stringify(LV.build.sites);
const S = V.verkSites(LV.build.sites);
assert.equal(JSON.stringify(LV.build.sites), raw, 'skolens steder er urørt');
assert.deepEqual(S.map((s) => s.id), ['verk1', 'verk2', 'verk3']);
const gapOf = (s) => Math.abs(s.anchors[1].u - s.anchors[0].u); assert.ok(gapOf(S[0]) < gapOf(S[1]) && gapOf(S[1]) < gapOf(S[2]), 'lite < middels < stort');
for (const s of S) { assert.equal(hasStage(s), false, 'ingen budsjett'); assert.equal(s.grid.stars, undefined); assert.equal(s.grid.solution, undefined); assert.deepEqual([...allowedMats(s)].sort(), [...V.VERK.mats].sort(), 'alle materialer'); }

// utfordringen
assert.deepEqual(V.cleanCh(null), { on: false, rods: 0, cost: 0, mats: V.VERK.mats });
assert.deepEqual(V.cleanCh({ on: 1, rods: 999, cost: -3, mats: ['rope'] }), { on: true, rods: 30, cost: 0, mats: V.VERK.mats }, 'bare tau kan ikke være vei');
assert.equal(V.chActive(V.cleanCh({ on: true })), false, 'uten regel er den ikke på');
const ch = V.cleanCh({ on: true, rods: 10, cost: 20, mats: ['wood'] }); V.applyCh(S[0], ch);
assert.equal(stageOf(S[0]).maxRods, 10); assert.equal(stageOf(S[0]).budget, 20); assert.ok(overBudget(stageOf(S[0]), 21)); assert.deepEqual(allowedMats(S[0]), ['wood']);
const rods = Array.from({ length: 11 }, () => ({ mat: 'steel' }));
assert.deepEqual(V.chBreaks(ch, { rods, cost: 21 }), ['rods', 'cost', 'mats']); assert.deepEqual(V.chBreaks({ ...ch, on: false }, { rods, cost: 21 }), []); assert.deepEqual(V.chBreaks(ch, { rods: [{ mat: 'wood' }, { mat: 'steel', deck: true }], cost: 20 }), []);
V.applyCh(S[0], null); assert.equal(hasStage(S[0]), false, 'av igjen');

// lagring
const mem = {}, store = { get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), set: (k, v) => { mem[k] = JSON.stringify(v); } };
const st = V.readVerk(store), B = createBuild(S[2], {}, []); setMode(B, 'grid');
assert.deepEqual(V.addSave(st, B, { gap: 'verk3' }), { ok: false, why: 'empty' });
const G = createGrid(S[2]), lat = []; for (let u = -5.25; u <= 5.25; u += 1.75) lat.push(u);
lat.forEach((u, i) => G.nodes.push({ id: `kn${i + 1}`, u, v: 0 })); const chain = [G.nodes[0].id, ...lat.map((_, i) => `kn${i + 1}`), G.nodes[1].id]; B.rg = G;
for (let i = 1; i < chain.length; i++) gAddRod(B, chain[i - 1], chain[i], 'steel');
const own = () => B.rg.rods.filter((r) => !r.deck).length, n0 = own(); assert.ok(n0 >= 6, `staver: ${n0}`);
const a = V.addSave(st, B, { gap: 'verk3', cost: 9, parts: n0, id: 'a' }), b = V.addSave(st, B, { gap: 'verk3', id: 'a' }); assert.ok(a.ok && b.ok && a.entry.id !== b.entry.id);
assert.deepEqual(st.saves.map((e) => e.name), ['Bro 2', 'Bro 1']); assert.ok(V.renameSave(st, 'a', '  Min <b>  bro\n ')); assert.equal(st.saves[1].name, 'Min b bro'); assert.equal(V.renameSave(st, 'a', '   '), false);
V.writeVerk(store, st); const r2 = V.readVerk(store); assert.deepEqual(r2.saves, JSON.parse(JSON.stringify(st.saves)), 'likt etter lagring');
// en streng utfordring fjerner aldri staver fra en lagret bro
V.applyCh(S[2], { on: true, rods: 2, mats: ['wood'] }); const snap = JSON.stringify(gridSnapshot(B.rg)); B.rg = createGrid(S[2]);
assert.ok(V.useSave(B, r2.saves[0])); assert.equal(own(), n0); assert.equal(JSON.stringify(gridSnapshot(B.rg)), snap, 'samme bro tilbake');
for (let i = st.saves.length; i < V.VERK.max; i++) assert.ok(V.addSave(st, B, { gap: 'verk3' }).ok); assert.deepEqual(V.addSave(st, B, { gap: 'verk3' }), { ok: false, why: 'full' }, 'full liste kaster ingenting'); assert.equal(st.saves.length, V.VERK.max);
assert.ok(V.removeSave(st, 'a')); assert.equal(V.removeSave(st, 'a'), false);
mem['tlm.verk'] = JSON.stringify({ gap: 'x', lv: 99, saves: [1, { id: 'q' }], ch: 5 }); const bad = V.readVerk(store); assert.equal(bad.gap, 'verk1'); assert.equal(bad.lv, 3); assert.deepEqual(bad.saves, []);
assert.ok(isProgressKey('tlm.verk') && !isExportKey('tlm.verk') && !isNewGameKey('tlm.verk'), '«Nytt spill» beholder broene');

// lenke, kort, resultat
assert.ok(V.verkVisitOf('?level=bygglab&skole=1&verksted=1', 'bygglab')); assert.equal(V.verkVisitOf('?verksted=1', 'bro'), false); assert.equal(V.verkUrl('/x/'), '/x/?level=bygglab&skole=1&verksted=1');
const T = (k, v) => tl('nb', k, v); assert.match(verkMenuHtml(T, 0), /id="mVerk".*VERKSTED/); assert.match(verkMenuHtml(T, 3), /3 lagret/);
assert.deepEqual(cardOf({ phase: 'resultat', won: true, solved: true, free: true }), { kind: 'passed', primary: 'again', secondary: 'save', final: false });
for (const k of DICT_KEYS.nb.filter((q) => /^verk\.|^lab\.name\.verk/.test(q))) assert.ok(DICT_KEYS.en.includes(k), k);
const main = fs.readFileSync('main.js', 'utf8'), build = fs.readFileSync('build.js', 'utf8');
assert.match(main, /const progId = verkVisit \? 'verksted' : levelId/); assert.ok(!/diffProgKey\(levelId/.test(main), 'egen fremgang');
assert.match(main, /else if \(autosaveOn && pr\?\.build\) \{ bld\.load\(pr\.build\)/, 'bygget hentes også etter kort spilletid');
assert.match(build, /verk \? \{\} : recordBuildStars/); assert.match(build, /if \(verk \|\| !netOk\(\)/, 'aldri til topplista');
console.log('verksted ok');
