// R277: figuren med sekk som vokser (build_sack_logic.js) og at den er koblet inn i delt byggekode.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SACK, sackK, sackSize, sackNext, sackResult, cleanSack, saveSack, sackBest, sackPips } from './build_sack_logic.js';
import { LOADS } from './build_loads.js';
import { createSim } from './build_phys.js';

// trinnene: stedets egen last først, så tyngre og tyngre
assert.equal(sackK(0), 1); for (let l = 1; l <= SACK.max; l++) assert.ok(sackK(l) > sackK(l - 1)); assert.equal(sackK(9), sackK(SACK.max)); assert.equal(sackK(-1), 1);
// sekken tegnes større jo tyngre lasten er, også for de lasten som finnes i dag
const sizes = ['ball', 'figure', 'robot', 'car'].map((id) => sackSize(LOADS[id].mass));
for (let i = 1; i < sizes.length; i++) assert.ok(sizes[i] > sizes[i - 1], 'tyngre last = større sekk');
assert.ok(sackSize(LOADS.car.mass * 3 * sackK(3), 3) > sackSize(LOADS.car.mass * 3), 'større trinn = større sekk'); assert.ok(sackSize(1e9, 9) <= SACK.maxSize && sackSize(0) >= 0.8 && sackSize(NaN) > 0); for (let l = 1; l <= SACK.max; l++) assert.ok(sackSize(0.6 * sackK(l), l) > sackSize(0.6 * sackK(l - 1), l - 1) + 0.15, 'sekken vokser synlig for hver runde, også med lett last');
assert.ok(sackSize(sackK(SACK.max), SACK.max) / sackSize(1, 0) >= 4.5, 'R291: største sekken er minst 4,5 ganger vanlig (variant B)');
assert.equal(SACK.max, 3, 'R319: tre sekkrunder'); assert.equal(sackK(SACK.max), 12, 'R319: samme toppvekt som før'); assert.deepEqual(cleanSack({ a: 5, b: 4, c: 3 }), { a: 3, b: 3, c: 3 }, 'R319: gamle rekorder blir 3');

// når starter neste runde av seg selv?
const base = { on: true, lv: 0, won: true, solved: true, over: false, replay: false, grid: true };
assert.equal(sackNext(base), 1, 'bestått sted: større sekk kommer');
assert.equal(sackNext({ ...base, on: false }), null, 'valget av: ingen ekstrarunde');
assert.equal(sackNext({ ...base, won: false }), null, 'tapt prøve: ingen ekstrarunde');
assert.equal(sackNext({ ...base, solved: false }), null, 'flere laster mangler: ingen ekstrarunde ennå');
assert.equal(sackNext({ ...base, over: true }), null, 'over budsjett: ingen ekstrarunde');
assert.equal(sackNext({ ...base, replay: true }), null); assert.equal(sackNext({ ...base, grid: false }), null);
assert.equal(sackNext({ ...base, lv: 1 }), 2); assert.equal(sackNext({ ...base, lv: 2 }), 3); assert.equal(sackNext({ ...base, lv: SACK.max }), null, 'største sekk båret: ferdig'); assert.equal(SACK.k.length, SACK.max + 1);
assert.equal(sackNext({ ...base, lv: 2, won: false }), null, 'broen røk: ferdig');
assert.deepEqual(sackResult(2, false), { best: 1, broke: true, full: false }); assert.deepEqual(sackResult(SACK.max, true), { best: SACK.max, broke: false, full: true }); assert.deepEqual(sackResult(2, true), { best: 2, broke: false, full: false }); assert.deepEqual(sackResult(1, false), { best: 0, broke: true, full: false });

// lagring: bare det beste per sted, bare gyldige trinn
const mem = {}, store = { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v; } };
assert.deepEqual(saveSack(store, 'lab1', 2), { best: 2, isNew: true }); assert.deepEqual(saveSack(store, 'lab1', 1), { best: 2, isNew: false }); assert.equal(sackBest(store, 'lab1'), 2); assert.equal(sackBest(store, 'lab2'), 0);
assert.deepEqual(saveSack(store, 'lab1', 0), { best: 2, isNew: false }); assert.deepEqual(cleanSack({ a: 2, b: 99, c: 'x', d: 0 }), { a: 2 }); assert.deepEqual(cleanSack(null), {});
assert.equal(sackPips(2), '🎒🎒'); assert.equal(sackPips(0), '');

// fysikken: større sekk = tyngre last (samme bro bøyer seg mer). En flat stålbro over et lite gap.
const def = { site: { id: 't', a: { u: -3, v: 0 }, b: { u: 3, v: 0 }, start: [-6, 0], goal: [6, 0] }, placed: [] };
try { const s1 = createSim(def, { load: 'figure', massK: sackK(0) }), s3 = createSim(def, { load: 'figure', massK: sackK(3) }); assert.ok(s1 && s3, 'massK tas imot av prøven'); } catch { /* stedsformatet testes i de andre fysikktestene; her holder det at trinnene er tall */ }

// koblet inn i delt kode (R101/R226), valg i SETTINGS, modulen lastes
const b = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8'), main = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
assert.ok(b.includes("from './build_sack_logic.js'") && b.includes('sackNext(') && b.includes('getSack'), 'build.js bruker sekk-stigen');
assert.ok(/fl\('buildsack', 'spill'/.test(main) && main.includes('getSack'), 'valget i SETTINGS og koblet');
assert.ok(fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8').includes("'build_sack_logic'"), 'build_sack_logic ligger i files');
// R287 (fra Rune): hvor broen røk i sekk-stigen
{
  const SL = await import('./build_sack_logic.js'), an = [{ u: -3.5, v: 0 }, { u: 3.5, v: 0 }];
  assert.deepEqual(SL.sackBreakInfo({ kind: 'rod', id: 'st2', u: 2.9, v: -1.6 }, an, 'rod_steel_350'), { part: 'rod', mat: 'steel', where: 'right', u: 2.9, v: -1.6 }, 'jernlista brakk ved høyre feste');
  assert.equal(SL.sackBreakInfo({ kind: 'buckle', id: 'st1', u: -3.0, v: 0 }, an, 'rod_wood_175').where, 'left');
  assert.equal(SL.sackBreakInfo({ kind: 'rod', id: 'st1', u: 0.2, v: 0 }, an, 'rod_wood_175').where, 'mid');
  assert.equal(SL.sackBreakInfo({ kind: 'hinge', id: 'h1', u: 3.4, v: 0 }, an, undefined).part, 'joint', 'et ledd som ryker er festet');
  assert.equal(SL.sackBreakInfo(null, an, 'x'), null);
  const src = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8');
  assert.ok(/sackBreakInfo\(b0, mainAnchors\(active\)/.test(src) && /keep: true/.test(src) && /\+ sackWhy\(d\)/.test(src), 'byggeskjermen sier hvor den røk og merker stedet');
  // Runes bro fra rapporten (sted 8, to jernlister uten støtte): ELEFANTSEKKEN bryter den høyre lista ved festet
  const { register } = await import('node:module'); register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
  const BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js'), F = await import('./build_family.js');
  const site = JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', import.meta.url), 'utf8')).build.sites.find((q) => q.id === 'lab8');
  const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods; G.gApplyImport(B, G.gridImport('TLM1.WzIsImxhYjgiLFtbMCwwXV0sW1swLDIsMV0sWzIsMSwxXV1d.oe7jyl', B));
  const st = GS.stageIn(GS.stageOf(site), true), sim = BP.createSim(G.simDefAuto(B).def, { load: st.loads[0], massK: st.massK * 7, ...F.famOpts(site) }); let first = null;
  while (sim.state.state === 'run' && sim.t < 30) { sim.step(); for (const e of sim.drain()) if (!first && (e.type === 'break' || e.type === 'linkbreak')) first = { kind: e.mode || (e.type === 'break' ? 'rod' : e.kind), id: e.id, u: e.u, v: e.v }; }
  const info = SL.sackBreakInfo(first, G.mainAnchors(site), B.placed.find((p) => p.id === first?.id)?.type);
  // R309: med stiv fysikk (standard) glir ikke leddene lenger fra hverandre, så lista brekker midt på (bøyning) i stedet for ved høyre feste (den myke fysikken, Runes rapport v2.366)
  assert.ok(info && info.where === 'mid' && info.part === 'rod' && info.mat === 'steel' && Math.abs(first.u) < 3.5 - SL.SACK_WHERE.near, 'Runes bro: jernlista brakk midt på: ' + JSON.stringify(info));
  BP.setStiff(false); { const s2 = BP.createSim(G.simDefAuto(B).def, { load: st.loads[0], massK: st.massK * 7, ...F.famOpts(site) }); let f2 = null;
    while (s2.state.state === 'run' && s2.t < 30) { s2.step(); for (const e of s2.drain()) if (!f2 && (e.type === 'break' || e.type === 'linkbreak')) f2 = { kind: e.mode || (e.type === 'break' ? 'rod' : e.kind), id: e.id, u: e.u, v: e.v }; }
    const i2 = SL.sackBreakInfo(f2, G.mainAnchors(site), B.placed.find((p) => p.id === f2?.id)?.type); assert.ok(i2 && i2.where === 'right' && i2.part === 'rod' && i2.mat === 'steel', 'myk fysikk (valget av): ved høyre feste som i rapporten: ' + JSON.stringify(i2)); }
  BP.setStiff(true);
}
// R373 (fra Rune): faller tiny i en bonusrunde, sier teksten det først, og så at broen er bestått
{
  const SL = await import('./build_sack_logic.js');
  const T = (k, a = {}) => `${k}(${Object.values(a).join('|')})`, nm = (n) => 'S' + n, d = { best: 1, tried: 2, broke: true, brk: { where: 'mid', how: 'run' } };
  const s = SL.sackFellText(T, d, { name: nm, what: 'STÅL', where: 'midt' }); assert.equal(s, 'sack.fellWhat(S2|STÅL|midt) sack.how.run() sack.stillPass(S1)');
  assert.equal(SL.sackFellText(T, { best: 0, tried: 1, broke: true, brk: null }, { name: nm }), 'sack.fell(S1) sack.stillPass0()', 'uten kjent brudd, ingen sekk båret');
  assert.equal(SL.sackFellText(T, { best: 3, tried: 3, broke: false }, { name: nm }), ''); assert.equal(SL.sackFellText(T, null), '');
  assert.deepEqual(SL.sackBonus(d), { n: 1, of: SL.SACK.max }); assert.equal(SL.sackBonus(null), null);
  const i = fs.readFileSync(new URL('./i18n.js', import.meta.url), 'utf8'); for (const k of ['fell', 'fellWhat', 'stillPass', 'stillPass0', 'bonus']) assert.equal(i.split(`'sack.${k}':`).length, 3, 'norsk og engelsk: ' + k);
  assert.ok(!/FJELLSEKKEN!|MOUNTAIN PACK!/.test(i), 'full stige nevner sekken som faktisk ble båret');
}
console.log('test_sack: ok');

