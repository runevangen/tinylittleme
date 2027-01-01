// R362: skriver rutenett-dataene (tools/grid_sites.mjs) inn i de håndskrevne scenene (Kontrollbanen er laget for hånd i levels/kontroll.level.json). Kan kjøres flere ganger. Etterpå: make_variants.mjs, make_round2.mjs og scene2level.mjs på hver.
import fs from 'node:fs';
import { toGridSite } from './grid_sites.mjs';
const BEFORE = { 'vippe/vippe1': 'hylleB' };
// tekster som snakket om klosser, planker og vippe (de gamle delene): [gammel, ny]
export const TEXTS = [
  ['Trykk BYGG, legg planken fra nattbordet over til krakken, og trykk PRØV.', 'Trykk BYGG, dra en vei fra nattbordet over til krakken. Alene ryker den: bygg en trekant over den, heng midten i TAU og trykk PRØV.'],
  ['Trykk BYGG ved mikroen, legg ut en trapp av klosser og trykk PRØV, så kommer du opp.', 'Trykk BYGG ved mikroen, bygg en skrå stige med en støtte under og trykk PRØV, så kommer du opp.'],
  ['Bygg en trapp av klosser til krydderhylla (BYGG-knappen)', 'Bygg en stige til krydderhylla (BYGG-knappen)', 'Build a block staircase to the spice shelf (BUILD button)', 'Build a ramp to the spice shelf (BUILD button)'],
  ['Bygg en trapp av klosser (BYGG-knappen)', 'Bygg en stige opp til hylla (BYGG-knappen)', 'Build a block staircase (BUILD button)', 'Build a ramp up to the shelf (BUILD button)'],
  ['Bygg en vippe over gapet (BYGG-knappen)', 'Bygg en skrå bro over gapet (BYGG-knappen)', 'Build a seesaw over the gap (BUILD button)', 'Build a sloped bridge over the gap (BUILD button)'],
  ['"name": "Klossetrappa"', '"name": "Stigen til hylla"'],
  ['"name": "Vippa over gapet"', '"name": "Den skrå broen"'],
  ['Gapet foran den høye hylla (vippe)', 'Gapet foran den høye hylla (skrå bro)'],
];
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  for (const f of ['bro', 'kjokkenbro', 'barnerom', 'kjokken', 'trapp', 'vippe']) {
    const url = new URL(`../scenes/${f}.scene.json`, import.meta.url), raw = fs.readFileSync(url, 'utf8'), ind = /^\{\n( +)"/.exec(raw)?.[1].length || 2;
    const s = JSON.parse(raw); s.build.sites = s.build.sites.map((q) => toGridSite(f, q, { before: BEFORE[`${f}/${q.id}`] }));
    let out = JSON.stringify(s, null, ind) + '\n';
    for (const t of TEXTS) for (let i = 0; i + 1 < t.length; i += 2) { const q = (x) => (x.startsWith('"name"') ? x : JSON.stringify(x).slice(1, -1)); out = out.split(q(t[i])).join(q(t[i + 1])); }
    fs.writeFileSync(url, out); console.log(`${f}: ${s.build.sites.map((q) => q.id).join(', ')}`);
  }
}
