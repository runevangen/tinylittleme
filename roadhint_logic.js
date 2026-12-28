// R325: vei-merket over kløften. I stedet for en grå veibane (som så ut som en ferdig vei) tegnes én tynn, svak stiplet
// linje fra start til mål i lastens høyde. Linja tegnes bare der det IKKE er lagt gulv, så den aldri ligger oppå eller under
// broen man har bygd. Lappen «VEI: lasten skal over her» vises bare før første del er lagt. Ren logikk (testes i test_roadhint.mjs).

export const ROADHINT = { thin: true };   // ⚙ → Admin (buildroadthin). Av = den gamle grå veibanen (R100)
export const ROADHINT_STYLE = { color: 'rgba(255,226,140,.55)', width: 2, dash: [6, 8] };

// u0..u1: strekningen mellom de to veiankrene. floors: [{a, b}] u-intervaller der det ligger gulv. Svar: [[a, b], ...] der linja tegnes.
export function roadHintSpans(u0, u1, floors = [], minLen = 1e-3) {
  const lo = Math.min(u0, u1), hi = Math.max(u0, u1);
  const cut = floors.map((f) => [Math.max(lo, Math.min(f.a, f.b)), Math.min(hi, Math.max(f.a, f.b))]).filter(([a, b]) => b - a > 1e-9).sort((x, y) => x[0] - y[0]);
  const out = []; let at = lo;
  for (const [a, b] of cut) { if (a > at + minLen) out.push([at, a]); if (b > at) at = b; }
  if (hi > at + minLen) out.push([at, hi]);
  return out;
}

// gulvstrekningene (u-intervaller) av stavene som er gulv/veibane; pos(id) gir {u, v}
export function floorSpans(rods, isFloor, pos) {
  const out = [];
  for (const r of rods) { if (!isFloor(r)) continue; const a = pos(r.a), b = pos(r.b); if (a && b) out.push({ a: a.u, b: b.u }); }
  return out;
}

// lappen vises bare før første del er lagt (staver som ikke er faste veibaner), og aldri der veibanen ligger fast
// R419: med rolige tekstbokser ligger lappen bak (i)
export const showRoadTag = ({ fixedDeck, userRods, calm = false }) => !calm && !fixedDeck && !(userRods > 0);
export const userRodCount = (rods, isDeck) => rods.reduce((n, r) => n + (isDeck(r) ? 0 : 1), 0);
