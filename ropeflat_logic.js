// R246: et flatt tau er ikke vei. Ren logikk (ingen DOM, ingen three.js, kjøres i node: test_ropeflat.mjs).
// Tau og kabel bærer bare strekk og siger ned når de ligger vannrett. Et tau på veilinjen er derfor aldri veibane (grid_logic.js: rodFixedRole): bilen faller gjennom. Her finner vi tauene som ligger slik,
// så tapsmeldingen kan forklare det («tau trekker, det bærer ikke») i stedet for en generell feilmelding. Hengebro-kabelen (dekk av kabel hengt opp i tårn) regnes ikke med: den er dekk.
import { roadRodIds, nodeOf } from './grid_logic.js';
import { GRID_MAT } from './build_materials.js';

export const ROPEFLAT = { loseKey: 'lab.lose.ropeflat' };
// id-ene til tau (ikke kabel) som ligger på veilinjen i et rutenett-bygg (B.rg); tom liste uten veilinje
export function flatRopes(B) {
  const G = B && B.rg, road = G && roadRodIds(B); if (!G || !road) return [];
  return G.rods.filter((r) => road.has(r.id) && r.mat === 'rope' && GRID_MAT.rope.rope && nodeOf(G, r.a) && nodeOf(G, r.b)).map((r) => r.id);
}
// tapsmeldingen: tau i veien først (det er den sikre årsaken), ellers stedets egen (`grid.loseKey`), ellers ingen
export const loseKeyFor = (B, site) => (flatRopes(B).length ? ROPEFLAT.loseKey : (site && site.grid && site.grid.loseKey) || '');
