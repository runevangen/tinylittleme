// R141: byggesteder med rutenett for Nivå 7–9 (Lekerommet, Stuen, Verkstedet): nødvendig bygg i kombinasjon (plan: docs/PLAN_BYGG_TIDLIG.md).
// Oppdragene er de samme målte som i Nivå 2–6 og Runde 2 (Badebroen: trekanter, ball og bil; Hyllebroen: stål, 60 cm; Kjøkkenbroen: stål, 80 cm), så bevisene i test_badebro.mjs og test_round2.mjs gjelder.
import fs from 'node:fs';
import { R2, solutionCm } from '../round2_logic.js';
const clone = (o) => JSON.parse(JSON.stringify(o));
const badebro = () => JSON.parse(fs.readFileSync(new URL('../scenes/badebro.scene.json', import.meta.url), 'utf8')).build.sites[0];

// R310: rutenett-stedet får også fasiten (`grid.solution`, VIS LØSNING-data) fra round2_logic.js (R2.*.solution) eller Badebroens scene.
// gapCm: 40 (trekanter), 60 (stål, Hyllebroen) eller 80 (stål, Kjøkkenbroen). at/y = midten av gapet og toppen av flatene (cm). Gir et rutenett-sted for scenen.
export function gridSite({ id, label, at, y, gapCm, loads, need, route, massK }) {
  const half = gapCm / 2, k = { 40: 'badebro', 60: 'bro2', 80: 'kjokkenbro2' }[gapCm]; if (!k) throw new Error(`gap ${gapCm}`);
  let grid, ref, best;
  if (k === 'badebro') { const b = badebro(); grid = clone(b.grid); ref = clone(b.ref.grid); best = clone(b.ref.best); }
  else { const c = R2[k]; grid = { step: 2, stars: clone(c.stars), stage: clone(c.stage), solution: solutionCm(c.solution) }; ref = clone(c.ref); best = clone(c.best); }
  if (loads) grid.stage.loads = [...loads];
  if (massK) grid.stage.massK = massK;   // R285: egen vekt (Lekerommet: tyngre enn Badebroen, så en rett rad i stål ikke klatrer over)
  return { id, label, at, y, w: gapCm + 60, h: gapCm > 40 ? 80 : 70, d: 20, anchors: [[-half, 0], [half, 0]], deck: [[-(half + 27.5), -half], [half, half + 27.5]], start: [-(half + 10), 0], goal: [half + 10, 0],
    grid, need, ref: { placed: [], links: [], surfaces: [], grid: ref, best, route } };
}
