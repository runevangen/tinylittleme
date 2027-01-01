// R407 (fra Rune): alle seksten steder er ulike. På sted 4–7, 9 og 11–15 holder ingen rett rad av de materialene stedet har, og stedets fasit holder med tre stjerner (R451: i standardfysikken, den eneste skolen bruker).
// node test_ideer.mjs [lab4 lab5 …]: bare disse stedene
import assert from 'node:assert/strict'; import { labSites, buildSpec, tryBuild, G, GS } from './tools/lab_measure.mjs';
const sites = labSites(), IDEA = ['fagverk', 'tau', 'last', 'taaler', 'bred', 'faa', 'tung', 'hull', 'skraa', 'slutt', 'oy', 'stang', 'taarn', 'enside', 'skjev'], only = process.argv.slice(2); let nRows = 0;
const WR = ['wood', 'rope'], MATS = { lab4: WR, lab5: WR, lab12: WR, lab17: WR, lab18: ['wood', 'rope', 'cable'], lab19: WR, lab21: WR };   // R451: resten har også stål, og en rett rad av stål ryker også
for (const s of sites) { if (!IDEA.includes(s.lab.key) || (only.length && !only.includes(s.id))) continue;
  const st = GS.stageOf(s), a = G.mainAnchors(s); assert.deepEqual(s.grid.mats, MATS[s.id] || ['wood', 'steel', 'rope'], `${s.id}: materialene (R451)`); assert.ok(s.grid.solution && s.grid.loseKey, `${s.id}: fasit og hint ved tap`);
  const r = tryBuild(s, buildSpec(s, s.grid.solution)); assert.deepEqual(r.won, { bro: true }, `${s.id}: fasiten holder`); assert.equal(r.stars, 3, `${s.id}: tre stjerner (${r.cost}, ${r.parts})`); assert.ok(!r.over && (!st.maxRods || r.parts <= st.maxRods), `${s.id}: innenfor budsjett`);
  // rette rader fra feste til feste: alle delinger av tre (skrå grunn: på linja eller rutepunktet nærmest)
  if (s.grid.roadTo) {   // R423: ingen fester på den andre siden: en rett rad ut til kanten har ingenting å henge i ytterst
    for (const m of MATS[s.id] ? ['wood'] : ['wood', 'steel']) for (const us of [[-2, 0, 2, 4], [0, 4], [-2, 1, 4], [-1, 2, 4]]) { const w = tryBuild(s, buildSpec(s, { nodes: us.map((u) => [u, 0]), rods: us.map((_, i) => [i ? i + 1 : 0, i + 2, m]) })).won; nRows++; assert.deepEqual(w, { bro: false }, `${s.id}: en rett rad uten støtte skal ikke holde`); } continue; }
  const flat = Math.abs(a[0].v - a[1].v) < 0.01, step = s.grid.step, inner = []; for (let u = a[0].u + step; u < a[1].u - 0.01; u += step) inner.push([+u.toFixed(4), flat ? a[0].v : +(Math.round((a[0].v + (u - a[0].u) * (a[1].v - a[0].v) / (a[1].u - a[0].u)) / step) * step).toFixed(4)]);
  for (let m = 0; m < 1 << inner.length; m++) { const ns = inner.filter((_, i) => (m >> i) & 1), ch = [0, ...ns.map((_, i) => i + 2), 1], pts = [[a[0].u, a[0].v], ...ns, [a[1].u, a[1].v]]; if (pts.some((p, i) => i && Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > G.MAX_LEN + 1e-6)) continue;
    if (flat && G.extraAnchors(s).some((e) => Math.abs(e.v - a[0].v) < 1e-6 && !ns.some((n) => Math.abs(n[0] - e.u) < 1e-6))) continue;   // R423: en stav kan ikke legges tvers over et feste (øya)
    if (s.lab.key === 'taarn' && ns.some((n) => Math.abs(n[1] - (a[0].v + (n[0] - a[0].u) * (a[1].v - a[0].v) / (a[1].u - a[0].u))) > 1e-6)) continue;   // R423: på tårnet er rada med knuter utenfor linja en bue, og en bue er en ekte løsning (målt: holder ×3 som fasiten); den rette veien skal ryke
    if (st.maxRods && ch.length - 1 > st.maxRods) continue;   // for mange staver: PRØV er stengt
    for (const mat of MATS[s.id] || s.lab.key === 'skraa' /* rutepunktene ligger ikke på linja: «raden» av stål er en bue, og en stålbue til samme pris som fasiten er en ekte løsning */ ? ['wood'] : ['wood', 'steel']) { const w = tryBuild(s, buildSpec(s, { nodes: ns, rods: ch.slice(1).map((c, i) => [ch[i], c, mat]) })).won; nRows++;
    assert.deepEqual(w, { bro: false }, `${s.id}: en rett rad med ${ch.length - 1} staver av ${mat} skal ikke holde`); } }
}
if (!only.length) { const sig = new Set(sites.map((s) => JSON.stringify([s.grid.solution.nodes, s.grid.solution.rods, G.mainAnchors(s)]))); assert.ok(sig.size >= 19, `ulike løsninger (${sig.size} av ${sites.length})`); assert.equal(new Set(sites.map((s) => s.grid.solution.name)).size >= 19, true, 'egne navn på fasitene'); }
if (!only.length) { // R411 (BYGG-6): bygget settes ut i rommet med samme fysikk som PRØV, så en godkjent trapp står
  const { settledPlaced } = await import('./build_phys.js'), { famOptsOf } = await import('./build_family.js'), src = (await import('node:fs')).readFileSync('build.js', 'utf8'); assert.equal((src.match(/settleOpts\(site, B\)/g) || []).length, 3, 'alle veier ut i rommet bruker settleOpts');
  const s2 = sites.find((s) => s.id === 'lab2'), B = buildSpec(s2, { nodes: [[-0.75, 1.25]], rods: [[0, 2, 'wood'], [2, 1, 'wood']] }), d = G.simDef(B), dev = (o) => Math.max(...settledPlaced(d, { strength: 1, ...o }).map((p, i) => Math.hypot(p.u - d.placed[i].u, p.v - d.placed[i].v)));
  assert.ok(dev(famOptsOf('familie')) < 0.1, 'trappa står som bygd'); }
console.log(`ok test_ideer (${nRows} rette rader ryker)`);
