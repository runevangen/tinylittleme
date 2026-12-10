// node test_labhint.mjs: R233, VIS LØSNING i Byggeskolen (labhint_logic.js, labhint_view.js, hekter i build.js og main.js).
// Alle ti steder har forklaring (nb og en) og en løsning innen budsjett; knappen kommer først etter et mislykket forsøk; Tau og gummi forklarer at broen må henges opp.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as H from './labhint_logic.js';
import { tl } from './i18n.js';
import { labSitesOf, labTaskKey } from './bygglab_logic.js';
import * as BP from './build_phys.js';

const L = JSON.parse(fs.readFileSync('./levels/bygglab.level.json', 'utf8')), sites = labSitesOf(L);
assert.equal(sites.length, 15, 'femten steder (R237)');
const nb = (k, v) => tl('nb', k, v), en = (k, v) => tl('en', k, v);

// 1) forklaring og løsning på alle steder
for (const s of sites) {
  for (const [name, T] of [['nb', nb], ['en', en]]) { const t = T(labTaskKey(s), { n: 8 }); assert.ok(t && t !== labTaskKey(s) && t.length > 20, `${s.id} ${name}: oppgavetekst`); assert.ok(!/\b(mellomrom|space|tast|key press)\b/i.test(t), `${s.id}: ingen taster`); }
  const sol = H.solutionOf(s); assert.ok(sol, `${s.id}: har en løsning å vise`);
  assert.ok(H.ghostBuildOf(s).placed.length === sol.placed.length, `${s.id}: ghost-bygg`);
  assert.notEqual(H.ghostBuildOf(s).placed, sol.placed, `${s.id}: ghosten er en kopi (spillerens deler røres aldri)`);
  const c = H.solutionCheck(s);
  if (c.budget) assert.ok(c.within, `${s.id}: første løsning (kostnad ${c.cost}) innen budsjett ${c.budget}`);
}
// 2) Tau og gummi: forklaringen sier at broen må henges opp; to stjerner og tre stjerner kan nås med oppgitte løsninger
{
  const t = sites.find((s) => s.lab.key === 'tau');
  assert.match(nb(labTaskKey(t)), /Tau og gummi holder bare strekk: heng broen opp i taket\./); assert.match(en(labTaskKey(t)), /Rope and band only hold when pulled: hang the bridge from the ceiling\./);
  assert.equal(H.solutionCheck(t).budget, 6); const stars = t.lab.solutions.map((q) => ({ n: q.name, ...H.solutionCheck(t, q) }));
  assert.ok(stars.some((q) => q.stars === 3 && q.cost <= H.solutionCheck(t).budget), 'tre stjerner nås med en oppgitt løsning');
  const band = t.lab.solutions.find((q) => q.links.some((l) => l.kind === 'band')); assert.ok(band, 'løsning med gummistrikk finnes');
  const bc = H.solutionCheck(t, band); assert.ok(bc.stars >= 2 && bc.cost <= 6, `gummistrikk-løsningen gir minst to stjerner innen budsjett 6 (kostnad ${bc.cost}, ${bc.stars} stjerner)`);
  for (const q of t.lab.solutions) assert.equal(BP.runSim({ site: t, placed: q.placed, links: q.links }, { load: t.loads?.[0] || undefined }).result, 'won', `«${q.name}» vinner med dagens fysikk`);
}
// 3) når knappen vises
const s5 = sites[4], base = { on: true, lab: true, site: s5, fails: 1, sim: false };
assert.ok(H.hintAvailable(base)); assert.ok(!H.hintAvailable({ ...base, fails: 0 }), 'ikke før et mislykket forsøk');
assert.ok(!H.hintAvailable({ ...base, on: false }) && !H.hintAvailable({ ...base, lab: false }) && !H.hintAvailable({ ...base, sim: true }) && !H.hintAvailable({ ...base, site: { lab: {} } }));
assert.ok(H.hintShown({ ...base, toggled: true }) && !H.hintShown({ ...base, toggled: false }));
// 4) tellingen (med og uten lagring, ugyldig lagring)
{
  const mem = {}, st = { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v; } }, f = H.createLabFails(st);
  assert.equal(f.count('lab5'), 0); assert.equal(f.add('lab5'), 1); assert.equal(f.add('lab5'), 2); assert.equal(f.count('lab5'), 2); assert.equal(f.count('lab1'), 0); f.clear('lab5'); assert.equal(f.count('lab5'), 0);
  const bad = H.createLabFails({ get: () => 'rot', set: () => { throw new Error('x'); } }); assert.equal(bad.count('x'), 0); assert.equal(bad.add('x'), 1);
  assert.equal(H.createLabFails(null).add('a'), 1);
}
// 5) ghost-tegning (uten DOM): tegner delene og koblingene, ingen tester av piksler
{
  const { drawLabGhost } = await import('./labhint_view.js'), calls = [], g = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 40 }) : (...a) => calls.push(k)), set: () => true });
  const n = drawLabGhost(g, H.ghostBuildOf(s5), (u, v) => ({ x: 100 + u * 20, y: 300 - v * 20 }), 20, 'x'); assert.equal(n, H.solutionOf(s5).placed.length + H.solutionOf(s5).links.length); assert.ok(calls.includes('save') && calls.includes('restore'));
  assert.equal(drawLabGhost(g, null, () => ({ x: 0, y: 0 })), 0);
}
// 6) hektene: valg i SETTINGS, build.js, index.html, logging og tekster
{
  const main = fs.readFileSync('./main.js', 'utf8'), build = fs.readFileSync('./build.js', 'utf8'), idx = fs.readFileSync('./index.html', 'utf8');
  assert.ok(/fl\('labhint', 'spill'/.test(main) && main.includes('getLabHint'), 'valget i SETTINGS og koblet');
  assert.ok(build.includes('createLabHint') && build.includes('drawLabGhost') && build.includes("logEv('bygglab', lhOpen"), 'build.js bruker modulene og logger');
  for (const f of ['labhint_logic', 'labhint_view']) assert.ok(idx.includes(`'${f}'`), `${f} står i files i index.html`);
  for (const k of H.KEYS) { assert.ok(nb(k) !== k, `nb ${k}`); assert.ok(en(k) !== k, `en ${k}`); }
  assert.ok(!/taste|mellomrom/i.test(nb('lab.hint.show') + nb('lab.hint.hide')));
}

// 7) R240: sted 8 (Materialer): løsning som data i rutenett, bygges og vinner innen budsjett; tapsmelding og hint; ghost i rutenett
{
  const GL = await import('./grid_logic.js'), GS = await import('./grid_stage.js'), BL = await import('./build_logic.js'), V = await import('./labhint_view.js');
  const s8 = sites.find((s) => s.lab.key === 'materialer'), sol = H.gridSolutionOf(s8); assert.ok(sol, 'sted 8 har grid.solution som data');
  const B = BL.createBuild(JSON.parse(JSON.stringify(s8)), {}, []); B.gridDeck = false; GL.setMode(B, 'grid');
  const ids = GL.gridAnchors(s8).map((_, i) => 'a' + (i + 1)); for (const [u, v] of sol.nodes) ids.push(GL.gAddNode(B, u, v).node.id);
  for (const [a, b, m] of sol.rods) assert.ok(GL.gAddRod(B, ids[a], ids[b], m).ok, 'staven kan legges');
  const st = GS.stageOf(s8), res = st.loads.map((l) => BP.runSim(GL.simDefAuto(B).def, { load: l, massK: st.massK }).result); assert.deepEqual(res, ['won'], 'løsningen fra stedets data vinner');
  const j = GS.judge(B.site, st, B.placed, B.links, { loadsDone: true }); assert.ok(j.passed && j.cost <= st.budget && j.stars === 3, `innen budsjett (${j.cost} av ${st.budget}), ${j.stars} stjerner`);
  // et rent tre-bygg (to staver av tre) taper: det er tapsmeldingen som forklarer
  const W = BL.createBuild(JSON.parse(JSON.stringify(s8)), {}, []); W.gridDeck = false; GL.setMode(W, 'grid'); const wi = GL.gridAnchors(s8).map((_, i) => 'a' + (i + 1)); wi.push(GL.gAddNode(W, sol.nodes[0][0], sol.nodes[0][1]).node.id);
  GL.gAddRod(W, wi[0], wi[2], 'wood'); GL.gAddRod(W, wi[2], wi[1], 'wood'); assert.notEqual(BP.runSim(GL.simDefAuto(W).def, { load: 'car', massK: st.massK }).result, 'won', 'tre alene taper');
  for (const [name, T] of [['nb', nb], ['en', en]]) { assert.notEqual(T(s8.grid.loseKey), s8.grid.loseKey, `${name}: tapsmelding`); assert.ok(!/\b(tast|mellomrom|key press)\b/i.test(T(s8.grid.loseKey) + T(labTaskKey(s8))), 'ingen taster'); assert.match(T(labTaskKey(s8)), /materi|material/i); assert.ok(T(labTaskKey(s8)).length < 200, 'kort hint (R236)'); }
  const lines = GS.stageLines({ st, ran: true, won: false, passed: false, on: true, cost: 3, parts: 2, stars: 0, lose: s8.grid.loseKey }, nb).map((l) => l.t); assert.ok(lines.includes(nb(s8.grid.loseKey)), 'tapslinjen vises etter tapt PRØV');
  assert.ok(!GS.stageLines({ st, ran: true, won: true, passed: true, on: true, cost: 9, parts: 2, stars: 3, lose: s8.grid.loseKey }, nb).some((l) => l.t === nb(s8.grid.loseKey)), 'ikke etter seier');
  // knapp og ghost
  const gg = H.gridGhostOf(s8); assert.equal(gg.rods.length, sol.rods.length); assert.ok(H.hintAvailable({ on: true, lab: true, site: s8, fails: 1, sim: false, grid: true }) && !H.hintAvailable({ on: true, lab: true, site: s8, fails: 0, grid: true }), 'først etter et tapt forsøk');
  const calls = []; const g = new Proxy({}, { get: () => (...a) => calls.push(a), set: () => true }); assert.equal(V.drawGridGhost(g, gg, (u, v) => ({ x: u * 20, y: -v * 20 })), sol.rods.length); assert.equal(V.drawGridGhost(g, null, () => ({})), 0);
  assert.equal(H.gridSolutionOf({ grid: { solution: { rods: [[0, 9, 'steel']] } } }), null, 'ugyldig løsning avvises'); assert.equal(H.gridSolutionOf({}), null);
  assert.ok(sites.filter((q) => q.grid?.solution).length >= 1);
}
console.log('test_labhint ok');
