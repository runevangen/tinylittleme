// R293 (fra tester: Rune): en stav i prøven er bygd av kuler som sitter en halv avstand inn fra endene (layout i build_logic.js).
// Tegnes linjen bare mellom kulene, stopper staven før knuten, og to staver i samme knute ser ut til å ha et hull mellom seg.
// chainEnds forlenger en bit av staven ut til de ekte endene: bare der biten slutter i stavens første eller siste kule (ikke ved et brudd).
// Ren logikk (ingen DOM).
const same = (a, b) => a && b && Math.abs(a.u - b.u) < 1e-9 && Math.abs(a.v - b.v) < 1e-9;
const out = (a, b, k) => ({ u: a.u + (a.u - b.u) * k, v: a.v + (a.v - b.v) * k });   // a flyttet bort fra b med k av avstanden
export function chainEnds(seg, all) {
  if (!seg?.length || seg.length < 2 || !all?.length || all.length < 2) return seg || [];
  const r = seg.slice(), n = r.length;
  if (same(seg[0], all[0])) r[0] = out(seg[0], seg[1], 0.5);
  if (same(seg[n - 1], all[all.length - 1])) r[n - 1] = out(seg[n - 1], seg[n - 2], 0.5);
  return r;
}
