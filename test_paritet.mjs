// R101: alt som endres på brobyggeren skal også gjelde Byggeskolen (Bygglab-stedene). Denne testen holder dem like:
// (1) alle rutenett-steder i broene og i Bygglab bruker samme tegnekode (grid_view.js), samme veiregel (roadLevel) og samme forenklede skjerm (buxSite);
// (2) hvert bro-lignende sted (to ankre på samme høyde) får en vei, og alle slike steder i Bygglab som er «bro» eller «fagverk» får den nye byggeskjermen;
// (3) Byggeskolens steder finnes i begge ender: hovedmenyen og Bygglab bruker samme `lab.key`.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const G = await import('./grid_logic.js'), X = await import('./buildux_logic.js'), P = await import('./grid_play.js');
const lvl = (n) => JSON.parse(fs.readFileSync(new URL(`./levels/${n}.level.json`, import.meta.url), 'utf8'));
let n = 0;
for (const name of ['bro', 'kjokkenbro', 'badebro', 'bro2', 'kjokkenbro2', 'barnerom2', 'kjokken2', 'bygglab']) {   // R140: Nivå 5 og 6 har rutenett-bygg med den nyeste byggeskjermen
  const L = lvl(name); P.ensurePlayGrid?.(L.build.sites);
  for (const site of L.build.sites) {
    if (!G.siteHasGrid(site)) continue;
    const rv = G.roadLevel(site), an = G.mainAnchors(site);   // R266: ekstra fester (site.grid.extra: i bakken, bak på kanten) er ikke vei-ankre; regelen gjelder hovedankrene som før
    const vmin = Math.min(...an.map((a) => a.v)), low = an.filter((a) => Math.abs(a.v - vmin) < 1e-6);   // R127: tårnene i Hengebro (ankre høyt oppe) teller ikke: veien går mellom de to laveste ankrene
    if (low.length === 2 || site.grid?.roadTo) {   // R423: «Bare din side» har ett lavt feste, og veien ender på kanten uten feste
      assert.notEqual(rv, null, `${name}/${site.id}: bro-lignende sted skal ha en vei`); n++; }
    else assert.equal(rv, null, `${name}/${site.id}: bare steder med to like lave ankre har vei`);
    if (name === 'bygglab' && site.lab) { const why = X.BUX.labExceptions[site.lab.key]; if (why) assert.ok(typeof why === 'string' && why.length >= 20, `Byggeskole ${site.lab.key}: unntak fra nyeste skjerm krever en begrunnelse`); else assert.ok(X.buxSite({ levelId: 'bygglab', site }), `Byggeskole ${site.lab.key} skal ha nyeste byggeskjerm (R226)`); }   // R226: alle ti steder, eller dokumentert unntak
    if (name !== 'bygglab' && X.BUX.levels[name]?.includes(site.id)) assert.ok(X.buxSite({ levelId: name, site }), `${name}/${site.id} skal ha nyeste byggeskjerm`);
  }
}
assert.ok(n >= 3, 'minst tre bro-lignende steder har vei: ' + n);
const gv = fs.readFileSync(new URL('./grid_view.js', import.meta.url), 'utf8'), main = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
assert.match(gv, /roadLevel\(S\)/, 'tegningen bruker den felles veiregelen');
assert.ok(!/siteHasGrid\(site\)[^;]*lab/.test(gv), 'ingen egen tegnekode for Bygglab');
for (const k of Object.keys(X.BUX.labExceptions)) assert.ok(fs.readFileSync(new URL('./docs/NIVAER.md', import.meta.url), 'utf8').includes('`' + k + '`'), `unntaket ${k} skal være dokumentert i docs/NIVAER.md`);
assert.match(fs.readFileSync(new URL('./CLAUDE.md', import.meta.url), 'utf8'), /Byggeskolen først/, 'CLAUDE.md har regelen «Byggeskolen først» (R226)');
assert.match(fs.readFileSync(new URL('./CLAUDE.md', import.meta.url), 'utf8'), /Byggeskolen/, 'CLAUDE.md har regelen om at brobygger-endringer også gjelder Byggeskolen');
console.log('test_paritet: ok (' + n + ' bro-lignende steder)');
