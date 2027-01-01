// R246: node test_ropeflat.mjs: realistisk tau. Et flatt tau er ikke vei og bærer ikke bilen (tau trekker bare og siger ned); tau som henger fra en topp hjelper fortsatt; sted 8 (Materialer) er en fagverksoppgave
// der tre alene taper og stål ytterst + tre i resten vinner. Ren logikk og fysikk (ingen DOM). Ekte følelse og FPS: testes på iPhone.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const BM = await import('./build_materials.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js'), RF = await import('./ropeflat_logic.js'), I18 = await import('./i18n.js'), H = await import('./labhint_logic.js');
const lab = JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', import.meta.url), 'utf8')), sites = lab.build.sites, site = (k) => sites.find((s) => s.lab.key === k);
const mk = (k) => { const B = BL.createBuild(JSON.parse(JSON.stringify(site(k))), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods; return B; };
const build = (k, spec) => { const B = mk(k), ids = G.mainAnchors(site(k)).map((_, i) => 'a' + (i + 1)); for (const [u, v] of spec.nodes || []) ids.push(G.gAddNode(B, u, v).node.id); for (const [a, b, m] of spec.rods) assert.ok(G.gAddRod(B, ids[a], ids[b], m).ok, `${a}-${b} ${m}`); return B; };
const run = (k, B, massK) => { const st = GS.stageOf(site(k)); return st.loads.map((l) => BP.runSim(G.simDefAuto(B).def, { load: l, massK: massK ?? st.massK }).result); };
const wins = (k, B, massK) => run(k, B, massK).every((x) => x === 'won');
const judge = (k, B, won) => GS.judge(B.site, GS.stageOf(site(k)), B.placed, B.links, { loadsDone: won });

// ---------- 1) tau og kabel har nedsig: lengre enn avstanden jo mer vannrett, loddrett henger rett ----------
{
  const rope = BM.materialOf(BM.rodType('rope', 3.5)), cable = BM.materialOf(BM.rodType('cable', 3.5)), steel = BM.materialOf(BM.rodType('steel', 3.5));
  assert.ok(rope.sag > 0 && cable.sag > 0 && rope.sag >= cable.sag, 'tau har nedsig (litt mer enn kabel)'); assert.equal(BM.ROPE_SAG, rope.sag); assert.equal(BM.CABLE_SAG, cable.sag);
  const flat = BM.ropeLen({ x: 0, y: 0 }, { x: 3.5, y: 0 }, rope), vert = BM.ropeLen({ x: 0, y: 0 }, { x: 0, y: 3.5 }, rope), diag = BM.ropeLen({ x: 0, y: 0 }, { x: 2.5, y: 2.5 }, rope);
  assert.ok(flat > 3.5 * 1.02, `et flatt tau er minst 2 % lengre enn avstanden (${flat})`); assert.equal(vert, 3.5, 'et loddrett tau henger rett'); assert.ok(diag > Math.hypot(2.5, 2.5) && diag < Math.hypot(2.5, 2.5) * (flat / 3.5), 'et skrått tau slakker mindre enn et flatt');
  assert.ok(BM.ropeLen({ x: 0, y: 0 }, { x: 3.5, y: 0 }, cable) < flat, 'kabel siger mindre enn tau'); assert.equal(BM.ropeLen({ x: 0, y: 0 }, { x: 3.5, y: 0 }, steel), 3.5, 'stive staver er uendret');
  assert.equal(BM.ropeSlack(0), 0); assert.ok(Math.abs(BM.ropeSlack(0.1) - 8 / 3 * 0.01) < 1e-12, 'parabel: 8/3 · sag²');
}

// ---------- 2) rollen: tau på veilinjen er IKKE vei, kabel (hengende dekk) er det ----------
{
  const B = mk('materialer'), a = G.mainAnchors(site('materialer')), n = G.gAddNode(B, a[0].u + 1.75, 0).node, r = G.gAddRod(B, 'a1', n.id, 'rope').rod;
  assert.equal(G.rodRole(B, r), 'tau', 'tau på veilinjen er tau, ikke gulv'); assert.equal(G.rodCanSwitch(r), false); assert.ok(!G.floorRodIds(B).has(r.id), 'ikke i gulv-settet');
  const H2 = mk('henge'), h = G.mainAnchors(site('henge')), m = G.gAddNode(H2, h[0].u + 1.75, 0).node, c = G.gAddRod(H2, 'a1', m.id, 'cable').rod;
  assert.equal(G.rodRole(H2, c), 'gulv', 'kabeldekk i Hengebro er fortsatt dekk (hengt opp i tårnene)');
}

// ---------- 3) et flatt tau bærer ikke bilen: tau i veilinjen taper på alle steder med veilinje ----------
{
  let n = 0;
  for (const s of sites) {
    const k = s.lab.key, a = G.mainAnchors(s), st = GS.stageOf(s); if (!st || a.length !== 2 || a[0].v !== a[1].v) continue;
    const mid = G.latticePoints(s).filter((p) => p.v === a[0].v && p.u > a[0].u + 1e-6 && p.u < a[1].u - 1e-6).sort((p, q) => p.u - q.u), chain = [0, ...mid.map((_, i) => i + 2), 1];
    const row = (mats) => build(k, { nodes: mid.map((p) => [p.u, p.v]), rods: chain.slice(1).map((c, i) => [chain[i], c, mats(i)]) });
    const rope = row(() => 'rope'); assert.ok(!wins(k, rope, 1), `${k}: en rett rad av tau bærer ikke (selv med lett last)`); assert.deepEqual(RF.flatRopes(rope).length, chain.length - 1, `${k}: alle tauene ligger flatt`);
    // tauet midt i veien (et kort hull ved ankeret, 1,25, kan bilen hoppe over: da bærer ikke tauet, det er bare hull)
    // en rad av stål/tre der én stav er tau taper også (tauet er ikke vei: bilen faller ned i hullet)
    for (const m of ['steel', 'wood'].filter((q) => G.allowedMats(s).includes(q))) { const mixed = row((i) => (i === 1 ? 'rope' : m)); assert.ok(!wins(k, mixed, 1), `${k}: ${m} med ett flatt tau midt i veien taper`); n++; }
  }
  assert.ok(n >= 14, 'prøvde alle steder: ' + n);
}

// ---------- 4) tau i oppheng og strekk hjelper fortsatt: sted 5 (kongestolpe av tre med tau som henger), kabel i Hengebro ----------
{
  const t = site('tau'), sol = H.gridSolutionOf(t); assert.ok(sol && sol.rods.some((r) => r[2] === 'rope'), 'sted 5 har tau-løsning som data');
  const B = build('tau', sol), st = GS.stageOf(t), j = judge('tau', B, wins('tau', B)); assert.ok(wins('tau', B), 'kongestolpe av tre med tau som henger vinner'); assert.ok(j.passed && j.cost <= st.budget && j.stars >= 2, `innenfor budsjett: ${j.cost} av ${st.budget}, ${j.stars} stjerner`);
  const noHang = build('tau', { nodes: sol.nodes, rods: sol.rods.filter((r) => r[2] !== 'rope') }); assert.ok(!RF.flatRopes(B).length, 'tauet henger (ikke i veien)');
  const row = build('tau', { nodes: [[-1.75, 0], [0, 0], [1.75, 0]], rods: [[0, 2, 'wood'], [2, 3, 'wood'], [3, 4, 'wood'], [4, 1, 'wood']] }); assert.ok(!wins('tau', row), 'en rett rad av tre taper'); void noHang;
  const hang = JSON.parse(fs.readFileSync(new URL('./test_cable.mjs', import.meta.url), 'utf8').includes('lean') ? '1' : '0'); assert.equal(hang, 1, 'Hengebro (kabel) har egen test (test_cable.mjs)');
}

// ---------- 5) sted 8: ekte fagverksoppgave: stål ytterst + tre vinner, tre alene og tau i veien taper ----------
{
  const s8 = site('materialer'), st = GS.stageOf(s8), sol = H.gridSolutionOf(s8); assert.ok(sol, 'løsningen ligger som data (VIS LØSNING)'); assert.equal(st.massK, 10); assert.equal(st.budget, 19); assert.equal(s8.grid.loseKey, 'lab.lose.materialer');
  const B = build('materialer', sol), j = judge('materialer', B, wins('materialer', B)); assert.ok(wins('materialer', B), 'løsningen (fagverk) vinner'); assert.ok(j.passed && j.stars === 3 && j.cost <= st.budget, `tre stjerner innenfor budsjett: ${j.cost} av ${st.budget}, ${j.stars} stjerner`);
  assert.ok(sol.rods.some((r) => r[2] === 'steel') && sol.rods.some((r) => r[2] === 'wood') && sol.rods.length >= 5, 'et fagverk med både stål og tre');
  const wood = build('materialer', { nodes: sol.nodes, rods: sol.rods.map(([a, b]) => [a, b, 'wood']) }); assert.ok(!wins('materialer', wood), 'samme fagverk i bare tre taper');
  const steel = build('materialer', { nodes: sol.nodes, rods: sol.rods.map(([a, b]) => [a, b, 'steel']) }); assert.ok(wins('materialer', steel) && judge('materialer', steel, true).over, 'samme fagverk i bare stål holder, men er for dyrt');
  const old = build('materialer', { nodes: [[-1.75, 0]], rods: [[0, 2, 'rope'], [2, 1, 'steel']] }); assert.ok(!wins('materialer', old), 'gammel løsning (tau + stål i veien) taper nå');
  assert.equal(RF.loseKeyFor(old, s8), 'lab.lose.ropeflat', 'tapsmeldingen forklarer tau i veien'); assert.equal(RF.loseKeyFor(B, s8), 'lab.lose.materialer', 'ellers stedets egen melding'); assert.equal(RF.loseKeyFor(B, site('bro')), '', 'steder uten melding: ingen'); assert.equal(RF.loseKeyFor(null, null), '');
  const a = JSON.stringify(run('materialer', build('materialer', sol))), b = JSON.stringify(run('materialer', build('materialer', sol))); assert.equal(a, b, 'deterministisk');
}

// ---------- 6) tekster (norsk og engelsk), ingen taster, og modulen ligger i files ----------
{
  for (const l of ['nb', 'en']) { const { T } = I18.makeT(() => l); for (const k of ['lab.lose.ropeflat', 'lab.lose.materialer', 'lab.task.materialer', 'lab.task.tau', 'lab.task.faa', 'lab.task.hull']) { const x = T(k); assert.ok(x && x !== k && !/\{\w+\}/.test(x) && !/\b(Enter|Esc|tast|key)\b/i.test(x), `${l}: ${k}`); }
    assert.ok(!/flat.*vei|tau.*(som vei|er vei)/i.test(T('lab.task.materialer').replace(/aldri som vei|never as road/g, '')), `${l}: sted 8 sier ikke at tau er vei`); }
  const idx = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8'); assert.ok(idx.includes("'ropeflat_logic'"), 'ropeflat_logic ligger i files');
  const bsrc = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8'); assert.ok(/loseKeyFor/.test(bsrc), 'byggeskjermen bruker loseKeyFor (Brobygger og Byggeskolen er like)');
}
console.log('realistisk tau (R246) tester grønne');
