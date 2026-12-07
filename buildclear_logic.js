// R239: «Slett alt» på byggeskjermen: søppelbøtte-ikon i hjørnet, bekreftelse (SLETT / AVBRYT) og ren logikk. Visning i buildclear_view.js.
// Delt kode (R101): Brobygger, Byggeskolen og Hyllebroen bruker samme byggeskjerm. Sletter bare det spilleren har bygget; oppdrag, stjerner og beste poeng står igjen.
// Selve slettingen er gReset (rutenett) / reset (klassisk): begge skriver historikk først, så ANGRE får alt tilbake i ett trinn.
import { gridStats } from './grid_logic.js';

export const CLEAR = { touch: 48, gap: 8 };   // treffflate (px) og avstand til (i)-knappen

// finnes det noe bygget (staver, knuter, planker, ledd, flater) som kan slettes?
export function hasBuilt(B) {
  if (!B) return false;
  if (B.rg) { const s = gridStats(B); return !!(s && (s.rods > 0 || s.nodes > 0)); }
  return (B.placed ? B.placed.length : 0) + (B.links ? B.links.length : 0) > 0;
}
// vises ikonet? Valget på, noe bygget, ingen prøve i gang
export const clearVisible = ({ on, built, sim }) => !!on && !!built && !sim;
// bekreftelsen kan bare åpnes når ikonet vises
export const canAsk = (v) => clearVisible(v);
export const clearLog = (B) => { const s = B && B.rg ? gridStats(B) : null; return s ? `slett alt (${s.rods} staver, ${s.nodes} knuter)` : `slett alt (${(B && B.placed ? B.placed.length : 0)} deler)`; };
