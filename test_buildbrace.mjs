// R238: node test_buildbrace.mjs: støtter og diagonaler teller i byggefysikken. Måler på sted 8 (Materialer, Byggeskolen): en kongestolpe-bro av tre (trekant/firkant med skrå staver) vinner innenfor budsjettet,
// en rett rad av tre taper, en løs stolpe gir ingenting, mer stål gir mer bæreevne, avstivningen følger reglene (grid_brace_logic.js), og symbolet for løs støtte. Ekte følelse og FPS: testes på iPhone.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js'), BR = await import('./grid_brace_logic.js'), I18 = await import('./i18n.js');
const lab = JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8')), sites = lab.build.sites, site = (k) => sites.find((s) => s.lab.key === k);
const mat = site('materialer'), st = GS.stageOf(mat);

const mk = (s = mat, free = true) => { const B = BL.createBuild(JSON.parse(JSON.stringify(s)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); if (free) delete B.rg.maxRods; return B; };
// punkter: ankre a1 (0) og a2 (1), så nodes i rekkefølge fra 2
const build = (spec, s = mat) => { const B = mk(s), ids = G.gridAnchors(s).map((_, i) => 'a' + (i + 1)); for (const [u, v] of spec.nodes) ids.push(G.gAddNode(B, u, v).node.id); for (const [a, b, m] of spec.rods) assert.ok(G.gAddRod(B, ids[a], ids[b], m).ok, `${a}-${b}`); return B; };
const sim = (B, k = st.massK) => BP.runSim(G.simDefAuto(B).def, { load: 'car', massK: k });
const wins = (B, k) => sim(B, k).result === 'won';
const capK = (B) => { let best = 0; for (let k = 1; k <= 14; k++) if (wins(B, k)) best = k; return best; };   // høyeste massK (heltall) lasten klarer
const judge = (B) => GS.judge(B.site, st, B.placed, B.links, { loadsDone: true });

const NODES = [[-1.75, 0], [0, 0], [1.75, 0], [0, 1.75]];   // d1, d2, d3 på veien og en topp over midten
const D = (m) => [[0, 2, m], [2, 3, m], [3, 4, m], [4, 1, m]];
const KING = (m, diag = m, post = m) => ({ nodes: NODES, rods: [...D(m), [0, 5, diag], [1, 5, diag], [3, 5, post]] });   // kongestolpebro: dekk + to skråstaver fra ankrene til toppen + stolpe ned til midten
const ROW = (m) => ({ nodes: NODES, rods: D(m) });
const POST = { nodes: NODES, rods: [...D('wood'), [3, 5, 'wood']] };   // bare en stolpe: henger i den ene enden

// ---------- 1) avstivningsregelen (rene grafer) ----------
{
  const g = (rods, extra = []) => ({ nodes: [{ id: 'a', u: 0, v: 0 }, { id: 'b', u: 2, v: 0 }, { id: 'c', u: 1, v: 2 }, { id: 'd', u: 3, v: 2 }, { id: 'e', u: 4, v: 0 }, ...extra], rods: rods.map(([id, a, b, m = 'wood']) => ({ id, a, b, mat: m })) });
  assert.deepEqual([...BR.loopRodIds(g([['r1', 'a', 'b'], ['r2', 'b', 'e']]))], [], 'en rett rad er ingen sløyfe');
  assert.deepEqual([...BR.loopRodIds(g([['r1', 'a', 'b'], ['r2', 'b', 'c'], ['r3', 'a', 'c']]))].sort(), ['r1', 'r2', 'r3'], 'en trekant er avstivet');
  assert.deepEqual([...BR.loopRodIds(g([['r1', 'a', 'b'], ['r2', 'b', 'c', 'rope'], ['r3', 'a', 'c']]))], [], 'tau stiver ikke av');
  const quad = g([['r1', 'a', 'b'], ['r2', 'b', 'd'], ['r3', 'd', 'c'], ['r4', 'c', 'a']], []); quad.nodes.find((n) => n.id === 'c').u = 0; quad.nodes.find((n) => n.id === 'c').v = 2; quad.nodes.find((n) => n.id === 'd').u = 2;
  assert.deepEqual([...BR.loopRodIds(quad)], [], 'en firkant av bare vannrette og loddrette staver kan vri seg');
  quad.nodes.find((n) => n.id === 'd').u = 3; assert.deepEqual([...BR.loopRodIds(quad)].sort(), ['r1', 'r2', 'r3', 'r4'], 'en firkant med en skrå stav er avstivet');
  assert.deepEqual([...BR.bracedRods(g([['r1', 'a', 'b', 'steel'], ['r2', 'b', 'c', 'steel'], ['r3', 'a', 'c', 'steel']]))], [], 'bare tre får bonusen (stål er sterkt fra før)');
  assert.deepEqual([...BR.bracedRods(g([['r1', 'a', 'b'], ['r2', 'b', 'c'], ['r3', 'a', 'c']]))].sort(), ['r1', 'r2', 'r3']);
  assert.ok(BR.BRACE.rod > 1 && BR.BRACE.joint > 1 && BR.BRACE.rod <= 2, 'bonusen er moderat');
}

// ---------- 2) avstivningen kommer inn i fysikken: staver og ledd ----------
{
  const B = build(KING('wood')), br = BR.bracedRods(B.rg); assert.equal(br.size, B.rg.rods.length, 'alle sju stavene i kongestolpebroen er avstivet');
  assert.ok(B.placed.every((p) => p.k === BR.BRACE.rod), 'avstivede staver bærer k'); assert.ok(G.simDef(B).placed.every((p) => p.k === BR.BRACE.rod), 'simDef tar k med');
  const R = build(ROW('wood')); assert.ok(R.placed.every((p) => p.k === undefined), 'en rett rad har ingen bonus'); assert.equal(JSON.stringify(G.simDef(R).placed), JSON.stringify(R.placed.map((p) => ({ id: p.id, type: p.type, u: p.u, v: p.v, rot: p.rot }))), 'rett rad: uendret simDef');
  const ks = B.links.map((l) => l.k).filter((x) => x), rk = R.links.map((l) => l.k).filter((x) => x); assert.ok(ks.length && Math.max(...ks) > Math.max(...rk, 0) || ks.some((x) => x > 0.43 * 1.3), 'ledd i avstivet bygg er sterkere');
  const sa = BP.createSim(G.simDefAuto(B).def, { load: 'car', massK: 1 }), sb = BP.createSim(G.simDefAuto(B).def, { load: 'car', massK: 1 }); for (let i = 0; i < 120; i++) { sa.step(); sb.step(); } assert.equal(JSON.stringify(sa.axial()), JSON.stringify(sb.axial()), 'deterministisk');
  assert.ok(sa.axial().some((a) => a.tcap > 1800 * 1.3), 'tre-stavene har høyere strekkgrense når de er avstivet (1800 → ' + Math.round(sa.axial()[0].tcap) + ')');
}

// ---------- 3) sted 8 (R246: Leke-bil ×7): en kongestolpebro med stål ytterst og tre i resten vinner, tre alene og tau i veien taper (målte tall) ----------
{
  assert.equal(st.massK, 7); assert.equal(st.budget, 11);
  const king = build(KING('wood')), kingM = build({ nodes: NODES, rods: [[0, 2, 'steel'], [2, 3, 'wood'], [3, 4, 'wood'], [4, 1, 'wood'], [0, 5, 'wood'], [1, 5, 'wood'], [3, 5, 'wood']] }), row = build(ROW('wood')), post = build(POST), jk = judge(king), jm = judge(kingM), jr = judge(row);
  assert.ok(!wins(king), 'kongestolpebro av bare tre taper med Leke-bil ×7 (holder til ×6)'); assert.equal(jk.cost, 9);
  assert.ok(wins(kingM) && jm.passed && jm.cost === 11 && jm.cost <= st.budget && jm.stars === 3, `fagverk med stål ytterst og tre i resten vinner innenfor budsjett: ${jm.cost} av ${st.budget}, ${jm.stars} stjerner`);
  assert.ok(!wins(row), 'rett rad av tre (4 staver) taper'); assert.equal(jr.cost, 4);
  assert.ok(!wins(post), 'en løs stolpe (ikke i noen trekant) gir ingenting: raden under taper like fullt');
  // R246: et flatt tau i veien er ikke vei og bærer ikke bilen: tau + stål (som før) taper nå
  const rs = build({ nodes: NODES, rods: [[0, 2, 'rope'], [2, 3, 'steel'], [3, 4, 'steel'], [4, 1, 'steel']] }); assert.ok(!wins(rs), 'tau i veilinjen er ikke vei: tau + stål taper');
  // stål hele veien (fire staver) er for dyrt (12 av 11), men holder
  const ss = build(ROW('steel')); assert.ok(wins(ss) && judge(ss).over && !judge(ss).passed && judge(ss).cost === 12, 'stål-rad: holder men over budsjett');
  // mer stål gir mer bæreevne (ikke bare høyere pris): stål i diagonalene og i hele dekket tåler mer enn bare tre
  const kingS = build(KING('wood', 'steel')), kingW = build(KING('wood')), kingD = build(KING('steel')); assert.ok(capK(kingS) >= capK(kingW) && capK(kingD) > capK(kingW), `mer stål, mer bæreevne: ${capK(kingS)} / ${capK(kingD)} mot ${capK(kingW)}`);
  const capKing = capK(kingW), capRow = capK(row), capSteel = capK(ss), capMix = capK(kingM); console.log('bæreevne på sted 8 (høyeste massK som holder):', { kongestolpe_tre: capKing, rett_rad_tre: capRow, rett_rad_stål: capSteel, kongestolpe_stål_ytterst: capMix, kongestolpe_tre_stål_diagonaler: capK(kingS), stolpe: capK(post) });
  assert.ok(capMix >= 7 && capMix > capKing && capKing > capRow, `blandet kongestolpe (${capMix}) > kongestolpe av tre (${capKing}) > rett rad av tre (${capRow})`); assert.ok(capRow < 7 && capSteel >= 14 && capK(post) < 7);
  // uten avstivning (reglene for rader) er alle kjente rader som før: tre taper selv ved ×3 og klarer lett last
  assert.ok(!wins(row, 3) && wins(row, 1), 'rett rad av tre: holder bare med lett last (×1), taper ×3');
}

// ---------- 4) ingen kjente løsninger blir uløselige; rader av én type taper fortsatt på Vanskelig-serien ----------
{
  const KEYS = ['faa', 'tung', 'hull', 'skraa', 'slutt'];
  for (const k of KEYS) {
    const s = site(k), a = G.gridAnchors(s), sst = GS.stageOf(s); if (a[0].v !== a[1].v) continue;
    const mid = G.latticePoints(s).filter((p) => p.v === a[0].v && p.u > a[0].u + 1e-6 && p.u < a[1].u - 1e-6).sort((p, q) => p.u - q.u);
    for (const m of ['wood', 'steel', 'rope']) {
      const B = mk(s); const ids = ['a1']; for (const p of mid) ids.push(G.gAddNode(B, p.u, p.v).node.id); ids.push('a2'); let ok = true;
      for (let i = 0; i + 1 < ids.length; i++) if (!G.gAddRod(B, ids[i], ids[i + 1], m).ok) ok = false;
      if (!ok) continue; assert.equal(BP.runSim(G.simDefAuto(B).def, { load: sst.loads[0], massK: sst.massK }).result === 'won' && GS.judge(B.site, sst, B.placed, B.links, { loadsDone: true }).passed, false, `${k}: rett rad av ${m} består ikke`);
    }
  }
}

// ---------- 5) løs støtte: symbolet og regelen ----------
{
  const post = build(POST), road = G.roadRodIds(post), loose = BR.looseRods(post, road); assert.equal(loose.length, 1, 'den ene stolpen er løs'); const sp = BR.looseSpot(post.rg, loose[0]); assert.deepEqual([sp.u, sp.v, sp.free], [0, 1.75, true], 'symbolet ved den frie enden (toppen)');
  assert.equal(BR.looseRods(build(KING('wood')), G.roadRodIds(build(KING('wood')))).length, 0, 'kongestolpebroen har ingen løse staver'); assert.equal(BR.looseRods(build(ROW('wood')), G.roadRodIds(build(ROW('wood')))).length, 0, 'veistavene regnes ikke som løse');
  assert.deepEqual(BR.looseRods(post, null), [], 'uten veilinje: ingenting');
  // en tau-hanger er ikke løs
  const hang = build({ nodes: NODES, rods: [...D('wood'), [0, 5, 'rope'], [1, 5, 'rope'], [3, 5, 'wood']] }); assert.equal(BR.looseRods(hang, G.roadRodIds(hang)).length, 1, 'stolpen er fortsatt løs (tau stiver ikke av), men tauene regnes ikke som løse');
  const { createBraceMark } = await import('./grid_brace_view.js'); const log = [], toasts = []; let simOn = false; const cfg = { on: true };
  const ops = []; const g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { ops.push(k); }), set: (t, k, v) => ((t[k] = v), true) });
  const mark = createBraceMark({ T: (k) => k, toast: (m) => toasts.push(m), logEv: (t, d) => log.push([t, d]), getB: () => post, site: () => post.site, isSim: () => simOn, getCfg: () => cfg });
  mark.draw((u, v) => ({ x: u * 50 + 200, y: 300 - v * 50 }), 0, g2); assert.ok(ops.includes('arc') && ops.includes('stroke'), 'tegner ring og strek'); assert.equal(toasts.length, 1); assert.equal(toasts[0], 'brace.loose'); assert.ok(log.some(([t, d]) => t === 'bygg' && /^løs støtte: st\d+ \(lab8\)/.test(d)), JSON.stringify(log));
  ops.length = 0; mark.draw((u, v) => ({ x: u, y: v }), 1, g2); assert.equal(toasts.length, 1, 'meldingen bare én gang'); assert.equal(log.length, 1, 'logges bare når det endrer seg');
  simOn = true; ops.length = 0; mark.draw((u, v) => ({ x: u, y: v }), 2, g2); assert.equal(ops.length, 0, 'ikke under prøven'); simOn = false; cfg.on = false; mark.draw((u, v) => ({ x: u, y: v }), 3, g2); assert.equal(ops.length, 0, 'av = ingen symbol');
  for (const l of ['nb', 'en']) { const { T } = I18.makeT(() => l); const x = T('brace.loose'); assert.ok(x && x !== 'brace.loose' && !/\b(Enter|Esc|tast|key)\b/i.test(x), `${l}: tekst uten taster`); }
  const idx = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8'); assert.ok(idx.includes("'grid_brace_logic'") && idx.includes("'grid_brace_view'"), 'modulene ligger i files');
  const bsrc = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8'); assert.ok(/brm\.draw\(/.test(bsrc) && /createBraceMark/.test(bsrc), 'samme tegning i broene og Byggeskolen (build.js)');
}
console.log('støtter og diagonaler (R238) tester grønne');
