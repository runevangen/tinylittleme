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
  // 3) bygget består (begge moduser)
  for (const mode of ['familie', 'ingenior']) { const gst = GS.stageIn(GS.stageOf(site), mode === 'familie'); const res = gst.loads.map((l) => BP.runSim(G.simDefAuto(B).def, { load: l, massK: gst.massK, ...F.famOptsOf(mode) }).result); assert.ok(res.every((x) => x === 'won'), `${id} ${mode}: løsningen bygd bit for bit vinner (${res})`); }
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
