// node test_labhint.mjs: R233, VIS LØSNING i Byggeskolen (labhint_logic.js, labhint_view.js, hekter i build.js og main.js).
// Alle ti steder har forklaring (nb og en) og en løsning innen budsjett; knappen kommer først etter et mislykket forsøk; Tau og gummi forklarer at broen må henges opp.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as H from './labhint_logic.js';
import { tl } from './i18n.js';
import { labSitesOf, labTaskKey } from './bygglab_logic.js';
import * as BP from './build_phys.js';

const FB = await import('./build_family.js');
const L = JSON.parse(fs.readFileSync('./levels/bygglab.level.json', 'utf8')), sites = labSitesOf(L);
assert.equal(sites.length, 21, '21 steder (R237, R296, R423)');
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
  assert.match(nb(labTaskKey(t)), /heng midten opp i TAU fra begge festene\./); assert.match(en(labTaskKey(t)), /hang the middle in ROPE from both anchors\./);
  assert.equal(H.solutionCheck(t).budget, 12); /* R407: veien hengt i to tau koster 8; budsjettet er 12 */ const stars = t.lab.solutions.map((q) => ({ n: q.name, ...H.solutionCheck(t, q) }));
  assert.ok(stars.some((q) => q.stars === 3 && q.cost <= H.solutionCheck(t).budget), 'tre stjerner nås med en oppgitt løsning');
  const band = t.lab.solutions.find((q) => q.links.some((l) => l.kind === 'band')); assert.ok(band, 'løsning med gummistrikk finnes');
  const bc = H.solutionCheck(t, band); assert.ok(bc.stars >= 2 && bc.cost <= H.solutionCheck(t).budget, `gummistrikk-løsningen gir minst to stjerner innen budsjettet (kostnad ${bc.cost}, ${bc.stars} stjerner)`);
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
  const ids = GL.mainAnchors(s8).map((_, i) => 'a' + (i + 1)); for (const [u, v] of sol.nodes) ids.push(GL.gAddNode(B, u, v).node.id);
  for (const [a, b, m] of sol.rods) assert.ok(GL.gAddRod(B, ids[a], ids[b], m).ok, 'staven kan legges');
  const st = GS.stageOf(s8), res = st.loads.map((l) => BP.runSim(GL.simDefAuto(B).def, { load: l, massK: st.massK, ...FB.famOpts(s8), walk: true }).result); assert.deepEqual(res, ['won'], 'løsningen fra stedets data vinner');
  const j = GS.judge(B.site, st, B.placed, B.links, { loadsDone: true }); assert.ok(j.passed && j.cost <= st.budget && j.stars === 3, `innen budsjett (${j.cost} av ${st.budget}), ${j.stars} stjerner`);
  // et rent tre-bygg (to staver av tre) taper: det er tapsmeldingen som forklarer
  const W = BL.createBuild(JSON.parse(JSON.stringify(s8)), {}, []); W.gridDeck = false; GL.setMode(W, 'grid'); const wi = GL.mainAnchors(s8).map((_, i) => 'a' + (i + 1)); wi.push(GL.gAddNode(W, sol.nodes[0][0], sol.nodes[0][1]).node.id);
  GL.gAddRod(W, wi[0], wi[2], 'wood'); GL.gAddRod(W, wi[2], wi[1], 'wood'); assert.notEqual(BP.runSim(GL.simDefAuto(W).def, { load: 'car', massK: st.massK, ...FB.famOpts(s8), walk: true }).result, 'won', 'tre alene taper');
  for (const [name, T] of [['nb', nb], ['en', en]]) { assert.notEqual(T(s8.grid.loseKey), s8.grid.loseKey, `${name}: tapsmelding`); assert.ok(!/\b(tast|mellomrom|key press)\b/i.test(T(s8.grid.loseKey) + T(labTaskKey(s8))), 'ingen taster'); assert.match(T(labTaskKey(s8)), /materi|material/i); assert.ok(T(labTaskKey(s8)).length < 200, 'kort hint (R236)'); }
  const lines = GS.stageLines({ st, ran: true, won: false, passed: false, on: true, cost: 3, parts: 2, stars: 0, lose: s8.grid.loseKey }, nb).map((l) => l.t); assert.ok(lines.includes(nb(s8.grid.loseKey)), 'tapslinjen vises etter tapt PRØV');
  assert.ok(!GS.stageLines({ st, ran: true, won: true, passed: true, on: true, cost: 9, parts: 2, stars: 3, lose: s8.grid.loseKey }, nb).some((l) => l.t === nb(s8.grid.loseKey)), 'ikke etter seier');
  // knapp og ghost
  const gg = H.gridGhostOf(s8); assert.equal(gg.rods.length, sol.rods.length); assert.ok(H.hintAvailable({ on: true, lab: true, site: s8, fails: 1, sim: false, grid: true }) && !H.hintAvailable({ on: true, lab: true, site: s8, fails: 0, grid: true }), 'først etter et tapt forsøk');
  const calls = []; const g = new Proxy({}, { get: () => (...a) => calls.push(a), set: () => true }); assert.equal(V.drawGridGhost(g, gg, (u, v) => ({ x: u * 20, y: -v * 20 })), sol.rods.length); assert.equal(V.drawGridGhost(g, null, () => ({})), 0);
  assert.equal(H.gridSolutionOf({ grid: { solution: { rods: [[0, 9, 'steel']] } } }), null, 'ugyldig løsning avvises'); assert.equal(H.gridSolutionOf({}), null);
  assert.ok(sites.filter((q) => q.grid?.solution).length >= 1);
}
// 8) R243: steg for steg med materialnavn, bygd av løsningsdataene (sted 8 og sted 5), norsk og engelsk
{
  const GL = await import('./grid_logic.js'), GS = await import('./grid_stage.js'), BL = await import('./build_logic.js'), V = await import('./labhint_view.js');
  const s8 = sites.find((s) => s.lab.key === 'materialer'), s5 = sites.find((s) => s.lab.key === 'tau');
  const st8 = H.solutionSteps(s8); assert.equal(st8.length, 7, 'R246: fagverket har sju staver');
  assert.deepEqual(st8.map((q) => [q.n, q.mat, q.a.kind + (q.a.side || q.a.label), q.b.kind + (q.b.side || q.b.label)]), [[1, 'wood', 'anchorleft', 'nodeA'], [2, 'wood', 'nodeA', 'nodeB'], [3, 'wood', 'nodeB', 'nodeC'], [4, 'wood', 'nodeC', 'anchorright'], [5, 'steel', 'anchorleft', 'nodeD'], [6, 'steel', 'nodeD', 'anchorright'], [7, 'wood', 'nodeD', 'nodeB']]);
  assert.equal(H.stepsLine(st8, nb), 'Bygg stavene i rekkefølge etter merkene 1–7 på skissen (5 TRE, 2 STÅL). Trykk PRØV.', 'mer enn fire steg: bare materialene (merkene viser rekkefølgen)');
  assert.equal(H.stepsLine(st8, en), 'Build the rods in the order of the marks 1–7 on the sketch (5 WOOD, 2 STEEL). Press TRY.');
  assert.ok(H.stepsLine(st8, nb).length < 120, 'kort steg-linje (én til to linjer)');
  assert.deepEqual(st8.map((q) => H.markText(q, nb)), ['1 TRE', '2 TRE', '3 TRE', '4 TRE', '5 STÅL', '6 STÅL', '7 TRE']); assert.deepEqual(st8.slice(0, 2).map((q) => H.markText(q, en)), ['1 WOOD', '2 WOOD']);
  assert.equal(H.stepsLine(st8.slice(0, 2), nb), '1: velg TRE, trekk fra venstre anker til knute A. 2: velg TRE, trekk fra knute A til knute B. Trykk PRØV.', 'to steg: lang form');
  assert.ok(!/\b(tast|mellomrom|key press)\b/i.test(H.stepsLine(st8, nb) + H.stepsLine(st8, en)), 'ingen taster');
  // sted 5 har egen løsning som data; stegene følger rekkefølgen og materialene i dataene, ikke noe håndskrevet
  const st5 = H.solutionSteps(s5); assert.equal(st5.length, s5.grid.solution.rods.length); assert.deepEqual(st5.map((q) => q.mat), s5.grid.solution.rods.map((r) => r[2]));
  assert.equal(H.stepsLine(st5, nb), '1: TRE venstre anker → knute A. 2: TRE knute A → høyre anker. 3: TAU knute B → knute A. 4: TAU knute C → knute A. Trykk PRØV.'); assert.match(H.stepsLine(st5, en), /4: ROPE/); assert.equal(H.stepsLine([...st5, { ...st5[0], n: 5 }], nb), 'Bygg stavene i rekkefølge etter merkene 1–5 på skissen (3 TRE, 2 TAU). Trykk PRØV.');
  assert.deepEqual(H.solutionSteps({ lab: {} }), []); assert.equal(H.stepsLine([], nb), '');
  assert.ok(H.stepsLine(H.solutionSteps({ ...s5, grid: { ...s5.grid, solution: { nodes: [[-1.75, 0], [0, 0], [1.75, 0]], rods: [[0, 2, 'wood'], [2, 3, 'wood'], [3, 4, 'wood'], [4, 1, 'wood']] } } }), nb).includes('1: TRE venstre anker → knute A.'), 'tre til fire steg gir den korte formen');
  // alle kjente løsninger vinner fortsatt (sted 5 og 8 fra stedets data)
  for (const s of [s5, s8]) {
    const sol = H.gridSolutionOf(s), B = BL.createBuild(JSON.parse(JSON.stringify(s)), {}, []); B.gridDeck = false; GL.setMode(B, 'grid');
    const ids = GL.mainAnchors(s).map((_, i) => 'a' + (i + 1)); for (const [u, v] of sol.nodes) ids.push(GL.gAddNode(B, u, v).node.id);
    for (const [a, b, m] of sol.rods) assert.ok(GL.gAddRod(B, ids[a], ids[b], m).ok);
    const stg = GS.stageOf(s), j = GS.judge(B.site, stg, B.placed, B.links, { loadsDone: true });
    assert.deepEqual(stg.loads.map((l) => BP.runSim(GL.simDefAuto(B).def, { load: l, massK: stg.massK, ...FB.famOpts(s), walk: true }).result), stg.loads.map(() => 'won'), `${s.id}: løsningen vinner`); assert.ok(j.passed && j.cost <= stg.budget, `${s.id}: innen budsjett`);
  }
  // tegning: materialfarger, merker med navn og knutebokstav, uthevet steg
  const texts = [], fills = [], g = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 40 }) : k === 'fillText' ? (x) => texts.push(x) : (...a) => {}), set: (t, k, v) => { if (k === 'strokeStyle') fills.push(v); return true; } });
  const gg = H.gridGhostOf(s8); assert.equal(V.drawGridGhost(g, gg, (u, v) => ({ x: 200 + u * 40, y: 300 - v * 40 }), { steps: st8, T: nb, hi: 1 }), 7);
  assert.ok(texts.includes('1 TRE') && texts.includes('5 STÅL') && texts.includes('A'), `merker og knute: ${texts}`);
  assert.ok(fills.includes('#c98a45') && fills.includes('#8fa3b8') && fills.includes('#ffd23f'), 'materialfarger (tre, stål) og uthevet steg');
  assert.equal(H.nextStep(-1, 2), 0); assert.equal(H.nextStep(1, 2), 0); assert.equal(H.nextStep(0, 0), -1); assert.equal(H.nextStep(6, 7), 0);
  assert.match(H.stepLog('lab8', st8[1]), /^vis løsning steg 2 wood/);
  const bs = fs.readFileSync('./build.js', 'utf8'); assert.ok(bs.includes('createLabSteps') && bs.includes("logEv('bygg', stepLog"), 'build.js bruker steg-linja og logger');
}
{ // R289: VIS LØSNING ryddet: lappene overlapper ikke, kort lapp (bare nummer) når det er trangt, knappene står der de ikke dekker broen
  const ov = (a, b) => a.x - a.w / 2 < b.x + b.w / 2 && a.x + a.w / 2 > b.x - b.w / 2 && a.y - 10 < b.y + 10 && a.y + 10 > b.y - 10;
  const it = (x, y) => ({ x, y, nx: 0, ny: -1, dx: 1, dy: 0, len: 40, w: 60, ws: 22, h: 20 });
  const items = [it(100, 100), it(110, 100), it(120, 104), it(100, 96), it(105, 100)], pos = H.placeLabels(items, [{ x0: 90, y0: 60, x1: 130, y1: 70 }]);
  assert.equal(pos.length, items.length);
  for (let i = 0; i < pos.length; i++) for (let j = 0; j < i; j++) assert.ok(!ov(pos[i], pos[j]), `lapp ${i} og ${j} overlapper`);
  assert.equal(pos[0].short, false, 'første lapp får full tekst'); assert.ok(pos.some((p) => p.short), 'trangt: noen får bare nummer');
  for (const p of pos) assert.ok(!(p.x + p.w / 2 > 90 && p.x - p.w / 2 < 130 && p.y + 10 > 60 && p.y - 10 < 70), 'lappene unngår knappene');
  const one = H.placeLabels([it(50, 50)]); assert.equal(one[0].y, 32, 'alene: rett over staven');
  const top = { x0: 0, y0: 200, x1: 300, y1: 304 }, low = { x0: 0, y0: 600, x1: 300, y1: 704 };
  assert.equal(H.lhSpot([{ x: 100, y: 250 }], { top, low }), 'low', 'broen ved knappene oppe: ned');
  assert.equal(H.lhSpot([{ x: 100, y: 650 }], { top, low }), 'top', 'broen nede: knappene blir oppe');
  assert.equal(H.lhSpot([], { top, low }), 'low');
  const bs = fs.readFileSync('./build.js', 'utf8'), gs = fs.readFileSync('./grid_swap_view.js', 'utf8'), vs = fs.readFileSync('./labhint_view.js', 'utf8');
  assert.ok(bs.includes('hideHint: () => lhOpen && lhAvail()') && gs.includes('ctx.hideHint?.()'), '«Tok mest» skjules mens løsningen vises');
  assert.ok(vs.includes('placeLabels(') && vs.includes('#bld.lhlow') && bs.includes("classList.toggle('lhlow'"), 'delt kode: lapper og knappeplass');
}
console.log('test_labhint ok');
