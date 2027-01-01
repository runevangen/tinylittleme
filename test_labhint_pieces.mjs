// node test_labhint_pieces.mjs: R248, VIS LØSNING bit for bit (labpieces_logic.js, labhint_view.js, hekter i build.js og main.js).
// Rekkefølge fra grid.solution, hopp over staver som allerede ligger der, ferdig-tilstand, ett ANGRE-trinn per bit, kostnad innenfor budsjett og at bygget består i både Familie og Ingeniør. Ekte følelse: testes på iPhone.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const P = await import('./labpieces_logic.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js'), F = await import('./build_family.js'), I18 = await import('./i18n.js');
const read = (f) => fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const lab = JSON.parse(read('levels/bygglab.level.json')), sites = lab.build.sites.filter((s) => s.lab), withSol = sites.filter((s) => s.grid && s.grid.solution);
assert.ok(withSol.length >= 14, 'R265: alle steder unntatt Hengebro har løsning som data'); for (const s of withSol) assert.ok(s.grid.solution.rods.length >= 2, `${s.id}: minst to biter`);
const mkB = (site) => { const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods; return B; };
const tl = (l) => (k, v) => I18.tl(l, k, v);

for (const site of withSol) {
  const id = site.id, n = site.grid.solution.rods.length, B = mkB(site);
  // 1) bitene følger løsningsdataene i rekkefølge
  const pcs = P.piecesOf(site); assert.equal(pcs.length, n, `${id}: like mange biter som staver`); pcs.forEach((p, i) => { assert.equal(p.n, i + 1); assert.equal(p.mat, site.grid.solution.rods[i][2]); });
  assert.ok(P.pieceAvailable(B, site)); let st = P.pieceState(B, site); assert.equal(st.doneN, 0); assert.equal(st.next, 0); assert.equal(st.finished, false);
  // 2) legg bit for bit: hvert trykk er ett ANGRE-trinn, kostnaden vokser, ferdig etter n
  let prev = st.cost;
  for (let i = 0; i < n; i++) {
    const h0 = B.history.length, p = P.nextPiece(P.pieceState(B, site)); assert.equal(p.n, i + 1, `${id}: bit ${i + 1} kommer i rekkefølge`);
    const r = P.addPiece(B, p); assert.ok(r.ok, `${id}: bit ${i + 1} legges (${r.why})`); assert.equal(B.history.length, h0 + 1, `${id}: bit ${i + 1} er ett ANGRE-trinn`);
    st = P.pieceState(B, site); assert.equal(st.doneN, i + 1); assert.ok(st.cost > prev, 'kostnaden vokser'); prev = st.cost;
  }
  assert.ok(st.finished && P.nextPiece(st) === null, `${id}: ferdig etter ${n} biter`); assert.ok(!st.budget || st.cost <= st.budget, `${id}: kostnad ${st.cost} innen budsjett ${st.budget}`);
  assert.match(P.doneLine(tl('nb')), /Ferdig: trykk PRØV/); assert.match(P.doneLine(tl('en')), /Done: press TRY|Done: press/);
  // 3) bygget består (fysikken skolen bruker)
  for (const mode of F.modesFor(site)) { const gst = GS.stageIn(GS.stageOf(site), mode === 'familie'); const res = gst.loads.map((l) => BP.runSim(G.simDefAuto(B).def, { load: l, massK: gst.massK, ...F.famOptsOf(mode), walk: true }).result); assert.ok(res.every((x) => x === 'won'), `${id} ${mode}: løsningen bygd bit for bit vinner (${res})`); }
  // 4) ANGRE tar bort siste bit, og tilstanden følger
  assert.ok(G.gUndo(B)); st = P.pieceState(B, site); assert.equal(st.doneN, n - 1); assert.equal(P.nextPiece(st).n, n, `${id}: ANGRE: siste bit er neste igjen`);
  // 5) egne staver fra før: bare det som mangler legges, det som er gjort er avkrysset
  const B2 = mkB(site), p0 = pcs[1]; assert.ok(P.addPiece(B2, p0).ok); const s2 = P.pieceState(B2, site); assert.deepEqual(s2.done.map(Boolean).slice(0, 3), [false, true, false].slice(0, n), `${id}: bit 2 er avkrysset`);   /* R265: løsninger med to biter finnes nå */ assert.equal(P.nextPiece(s2).n, 1, 'neste ubygde er bit 1');
  let guard = 0; while (!P.pieceState(B2, site).finished && guard++ < 30) assert.ok(P.addPiece(B2, P.nextPiece(P.pieceState(B2, site))).ok);
  assert.equal(guard, n - 1, `${id}: bare de som manglet ble lagt`); assert.equal(B2.rg.rods.filter((r) => !r.deck).length, n, 'ingen dobbelt');
  // 6) en bit som ikke går, endrer ingenting
  const B3 = mkB(site), h = B3.history.length, rods = B3.rg.rods.length, bad = { ...pcs[0], mat: 'nonsens' }; assert.equal(P.addPiece(B3, bad).ok, false); assert.equal(B3.history.length, h, 'historikken er urørt'); assert.equal(B3.rg.rods.length, rods);
  // 7) tekster: norsk og engelsk, ingen taster
  for (const l of ['nb', 'en']) { const T = tl(l), lbl = P.pieceLabel(pcs[0], n, T); assert.ok(/1/.test(lbl) && lbl.length > 8 && !/lhpc\./.test(lbl), `${id} ${l}: etikett «${lbl}»`); assert.ok(!/\b(mellomrom|space|tast)\b/i.test(lbl)); assert.ok(P.costLine(st, T).includes(String(st.cost))); }
}
assert.match(P.pieceLabel(P.piecesOf(withSol[0])[1], 7, tl('nb')), /^Bit 2 av 7: /); assert.match(P.pieceLabel(P.piecesOf(withSol[0])[1], 7, tl('en')), /^Piece 2 of 7: /);
// 8) sted uten løsning: ingen biter
{ const none = sites.find((s) => !(s.grid && s.grid.solution)); if (none) { assert.deepEqual(P.piecesOf(none), []); assert.equal(P.pieceAvailable(mkB(none), none), false); } }
// 9) tekstnøkler finnes på begge språk; modulen står i index.html; innstillingen finnes
for (const l of ['nb', 'en']) for (const k of P.KEYS) assert.ok(I18.tl(l, k) && I18.tl(l, k) !== k, `${l}: ${k}`);
assert.ok(read('index.html').includes("'labpieces_logic'"), 'labpieces_logic står i files i index.html'); assert.ok(/fl\('labpieces'/.test(read('main.js')));
console.log('test_labhint_pieces ok (' + withSol.length + ' steder)');

// 10) R333: veibanen på (som i spillet): bitene langs veien regnes som lagt (dekket ligger der), biter over dekk-knuter legges ledd for ledd, og ALLE steder blir ferdige uten «dup»/«over»
const mkD = (site, keepMax = false) => { const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = true; G.setMode(B, 'grid'); if (!keepMax) delete B.rg.maxRods; return B; };
let deckSites = 0;
for (const site of withSol) for (const keepMax of [false, true]) {
  const B = mkD(site, keepMax), n = P.piecesOf(site).length; if (G.hasDeck(B.rg)) deckSites += keepMax ? 0 : 1;
  const st0 = P.pieceState(B, site), laid0 = st0.doneN; let guard = 0, last = null;
  while (!P.pieceState(B, site).finished && guard++ < 40) {
    const p = P.nextPiece(P.pieceState(B, site)), h0 = B.history.length; assert.notEqual(p.n, last, `${site.id}: samme bit to ganger på rad (evig løkke)`); last = p.n;
    const r = P.addPiece(B, p); assert.ok(r.ok, `${site.id} (veibane${keepMax ? ', stavbudsjett' : ''}): bit ${p.n} legges (${r.why})`); assert.equal(B.history.length, Math.min(60, h0 + 1), `${site.id}: bit ${p.n} er ett ANGRE-trinn`);
    assert.ok(P.pieceState(B, site).done[p.n - 1], `${site.id}: bit ${p.n} er lagt etterpå`);
  }
  assert.ok(P.pieceState(B, site).finished, `${site.id}: ferdig med veibane`); assert.ok(guard <= n - laid0, `${site.id}: bare bitene som manglet`);
  assert.equal(B.rg.rods.filter((r) => r.deck).length, G.createGrid(site, true).rods.filter((r) => r.deck).length, `${site.id}: veibanen er urørt`);
  // ingen to staver mellom samme knuter
  const seen = new Set(); for (const r of B.rg.rods) { const k = [r.a, r.b].sort().join('|'); assert.ok(!seen.has(k), `${site.id}: dobbel stav ${k}`); seen.add(k); }
  // ANGRE tar bort siste bit og den er neste igjen
  if (guard > 0) { assert.ok(G.gUndo(B)); assert.equal(P.pieceState(B, site).doneN, n - 1, `${site.id}: ANGRE med veibane`); }
  // NULLSTILL: veibanen står, bitene kan legges på nytt
  G.gReset?.(B); let g2 = 0; while (!P.pieceState(B, site).finished && g2++ < 40) assert.ok(P.addPiece(B, P.nextPiece(P.pieceState(B, site))).ok, `${site.id}: etter NULLSTILL`); assert.ok(P.pieceState(B, site).finished);
}
assert.ok(deckSites >= 10, `R333: de fleste stedene har veibane (${deckSites})`);
// lab16 (BETA 2, Runes rapport): første bit ligger langs veibanen og regnes som lagt med en gang
{ const s16 = withSol.find((s) => s.id === 'lab16'), B = mkD(s16), st = P.pieceState(B, s16); assert.ok(st.done[0], 'lab16: bit 1 (langs veien) er dekket av veibanen'); assert.ok(st.next > 0); }

// 11) R333: en egen stav av annet materiale på samme plass byttes til riktig materiale (ett ANGRE-trinn, ingen dobbel stav); står det riktig stav, regnes den som lagt
for (const site of withSol) {
  const B = mkB(site), pcs = P.piecesOf(site), p = pcs[0], other = G.allowedMats(site).find((m) => m !== p.mat); if (!other) continue;
  assert.ok(P.addPiece(B, { ...p, mat: other }).ok, `${site.id}: stav av ${other} lagt`); let st = P.pieceState(B, site); assert.equal(st.done[0], false, `${site.id}: feil materiale er ikke lagt`); assert.equal(P.nextPiece(st).n, 1);
  const rods = B.rg.rods.length, h0 = B.history.length, r = P.addPiece(B, p); assert.ok(r.ok && r.swapped === 1 && r.added === 0, `${site.id}: byttet (${JSON.stringify(r)})`);
  assert.equal(B.rg.rods.length, rods, `${site.id}: ingen ny stav`); assert.equal(B.history.length, h0 + 1); st = P.pieceState(B, site); assert.ok(st.done[0], `${site.id}: bit 1 er lagt etter bytte`);
  assert.ok(G.gUndo(B)); assert.equal(P.pieceState(B, site).done[0], false, `${site.id}: ANGRE gir tilbake det gamle materialet`);
}
// 12) R333: en egen knute midt på biten: biten legges i to ledd rundt den (ikke «over»)
{
  const site = withSol.find((s) => P.piecesOf(s).some((p) => Math.hypot(p.a.u - p.b.u, p.a.v - p.b.v) >= 3.4)); assert.ok(site, 'et sted med en lang bit');
  const p = P.piecesOf(site).find((q) => Math.hypot(q.a.u - q.b.u, q.a.v - q.b.v) >= 3.4), B = mkB(site), mid = { u: (p.a.u + p.b.u) / 2, v: (p.a.v + p.b.v) / 2 }, np = G.nearestPoint(site, mid.u, mid.v);
  if (Math.hypot(np.u - mid.u, np.v - mid.v) < 1e-3) { assert.ok(G.gAddNode(B, mid.u, mid.v).ok); const r = P.addPiece(B, p); assert.ok(r.ok && r.added === 2, `${site.id}: to ledd rundt knuten (${JSON.stringify(r)})`); assert.ok(P.pieceState(B, site).done[p.n - 1]); }
}
// 13) R333: stavbudsjett brukt opp: egen melding, ingen endring, og samme feil logges bare én gang
{
  const site = withSol.find((s) => s.grid.stage?.maxRods), B = mkB(site); B.rg.maxRods = 0.5;   // ingen staver igjen (grensen > 0, men allerede nådd)
  const p = P.nextPiece(P.pieceState(B, site)), rods = B.rg.rods.length, h = B.history.length, r = P.addPiece(B, p);
  assert.equal(r.ok, false); assert.equal(r.why, 'rods'); assert.equal(B.rg.rods.length, rods); assert.equal(B.history.length, h, 'ingenting endret');
  assert.equal(P.failKey('rods'), 'lhpc.fail.rods'); assert.equal(P.failKey('dup'), 'lhpc.fail');
  const memo = { last: '' }; assert.equal(P.failOnce(memo, p, 'rods', 'x'), true); assert.equal(P.failOnce(memo, p, 'rods', 'x'), false, 'samme feil logges ikke igjen'); assert.equal(P.failOnce(memo, p, 'rods', 'y'), true, 'ny tilstand logges')
}
assert.ok(/failOnce\(lhPcFail/.test(read('build.js')) && /failKey\(r\.why\)/.test(read('build.js')), 'build.js bruker failKey/failOnce');
console.log('test_labhint_pieces R333 ok (veibane på ' + deckSites + ' steder)');
