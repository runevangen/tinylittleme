// R317: filmkameraet og ekstraprøven (kolonnen) på alle brobrett, ikke bare i Byggeskolen.
// (1) filmkameraet: alle byggesteder i alle brett med bygging (vanlige brobrett, rutenett og klassisk, og Byggeskolen) når valget er på; av når valget er av;
// (2) ekstraprøven: tilbys på alle rutenett-steder (også de vanlige brettene, og klassiske steder som får spill-rutenett) og i Byggeskolen, aldri på klassiske steder i vanlige brett;
// (3) den teller aldri som krav: requiredLoads har den aldri, og å klare den alene løser ikke et sted med krav.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const C = await import('./build_cine_logic.js'), LD = await import('./build_loads.js'), P = await import('./grid_play.js');
const lvl = (n) => JSON.parse(fs.readFileSync(new URL(`./levels/${n}.level.json`, import.meta.url), 'utf8'));
const BOARDS = ['bro', 'bro2', 'kjokken', 'kjokken2', 'kjokkenbro', 'kjokkenbro2', 'barnerom', 'barnerom2', 'trapp', 'trapp2', 'vippe', 'vippe2', 'bad', 'bad2', 'badebro', 'stue', 'verksted', 'leke', 'kontroll'];
let cine = 0, grid = 0, classic = 0;
for (const name of [...BOARDS, 'bygglab']) {
  const L = lvl(name); if (!L.build?.sites?.length) continue;
  for (const site of L.build.sites) {
    assert.equal(C.cineOn({ on: true, site }), true, `${name}/${site.id}: filmkameraet virker`); assert.equal(C.cineOn({ on: false, site }), false, `${name}/${site.id}: valget av`); cine++;
    const ex = LD.extrasFor(site);
    if (site.grid || site.lab) { assert.deepEqual(ex, ['convoy'], `${name}/${site.id}: ekstraprøven tilbys`); assert.ok(LD.offered(site).includes('convoy'), `${name}/${site.id}: kolonnen i lastknappene`); grid++; }
    else { assert.deepEqual(ex, [], `${name}/${site.id}: klassisk sted på vanlig brett: ingen ekstraprøve`); assert.ok(!LD.offered(site).includes('convoy')); classic++; }
    assert.ok(!LD.requiredLoads(site).includes('convoy'), `${name}/${site.id}: kolonnen er aldri et krav`);
    const req = LD.requiredLoads(site); if (req.length) assert.equal(LD.afterWin(site, [], 'convoy').solved, false, `${name}/${site.id}: kolonnen alene løser ikke stedet`);
  }
  // klassiske steder som får spill-rutenett (gridPlay) får også ekstraprøven
  const copy = JSON.parse(JSON.stringify(L.build.sites)); for (const id of P.ensurePlayGrid(copy)) assert.ok(LD.offered(copy.find((s) => s.id === id)).includes('convoy'), `${name}/${id}: spill-rutenett gir ekstraprøven`);
}
assert.ok(grid >= 8, `rutenett-steder med ekstraprøve: ${grid}`); assert.ok(cine >= grid + classic && grid + classic >= 35, `alle steder får filmkameraet (${cine})`);
assert.deepEqual(LD.offered({ grid: {} }, false), ['figure'], 'lekelast-valget av: bare testfiguren (som før)');
assert.deepEqual(LD.extrasFor(null), []);
console.log(`R317 ok: filmkamera på ${cine} byggesteder, ekstraprøve på ${grid} rutenett-/Byggeskole-steder, ${classic} klassiske uten`);
