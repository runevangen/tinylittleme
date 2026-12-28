// R238: avstivning i rutenett-byggingen (ren logikk: ingen DOM, kjøres i node: test_buildbrace.mjs).
// Regel: en tre-stav som er en kant i en trekant eller en firkant med en skrå stav (ikke en rett rad og ikke en firkant uten diagonal) kan ikke vri seg og deler lasten med nabostavene, så den og knutene den sitter i tåler mer
// (BRACE.rod for stav, BRACE.joint for ledd). En stav som bare henger i den ene enden («løs støtte»: en stolpe, eller en diagonal som ikke er festet i dekket i begge ender) gir ingen gevinst og merkes i tegningen.
// Tau og kabel bærer bare strekk og stiver ikke av; stål er sterkt nok fra før og får ingen bonus (så stål-rader og alle gamle løsninger er uendret).
// Ankrene regnes som hver sin knute (ikke ett «bakken»).
import { GRID_MAT } from './build_materials.js';

export const BRACE = { rod: 1.4, joint: 1.4 };   // tre: strekk, trykk, knekk og bøy ×1,4 (0,30 → 0,42) og ledd ×1,4 (0,43 → 0,60); målt i test_buildbrace.mjs: en kongestolpe-bro tåler ×6, en rett rad av tre ingenting
const stiff = (r) => !GRID_MAT[r.mat]?.rope;

// id-ene til stavene (uten tau/kabel) som er med i en trekant eller en firkant av staver der minst én stav er skrå (en diagonal). En firkant bare av vannrette og loddrette staver kan vri seg og stiver ikke av;
// en rett rad er ingen sløyfe. Kongestolpe-bro (to skråstaver fra endene opp til en topp, en stolpe ned til midten av dekket) og alle fagverk med trekanter er avstivet.
export function loopRodIds(G) {
  const rods = (G?.rods || []).filter(stiff), by = new Map(), key = (a, b) => (a < b ? a + '|' + b : b + '|' + a), node = new Map((G?.nodes || []).map((n) => [n.id, n]));
  for (const r of rods) by.set(key(r.a, r.b), r);
  const adj = new Map(); for (const r of rods) { (adj.get(r.a) || adj.set(r.a, []).get(r.a)).push(r.b); (adj.get(r.b) || adj.set(r.b, []).get(r.b)).push(r.a); }
  const diag = (r) => { const a = node.get(r.a), b = node.get(r.b); return !!a && !!b && Math.abs(a.u - b.u) > 1e-3 && Math.abs(a.v - b.v) > 1e-3; };
  const out = new Set(), add = (list) => { if (list.some(diag)) for (const r of list) out.add(r.id); };
  for (const r of rods) {
    for (const c of adj.get(r.a) || []) { if (c === r.b) continue; const e1 = by.get(key(r.a, c)), e2 = by.get(key(r.b, c)); if (e1 && e2) add([r, e1, e2]); }   // trekant
    for (const x of adj.get(r.a) || []) for (const y of adj.get(r.b) || []) { if (x === y || x === r.b || y === r.a) continue; const e = by.get(key(x, y)); if (e) add([r, by.get(key(r.a, x)), e, by.get(key(r.b, y))]); }   // firkant a-b-y-x
  }
  return out;
}
// tre-stavene som får avstivningsbonus (Set av id)
export function bracedRods(G) { const loop = loopRodIds(G); return new Set((G?.rods || []).filter((r) => r.mat === 'wood' && loop.has(r.id)).map((r) => r.id)); }
// stavene over eller under veien som ikke er med i noen trekant og ikke er tau: de gir ingen gevinst (løse støtter). Tom på steder uten veilinje.
export function looseRods(B, road) {   // road = roadRodIds(B) (grid_logic.js; null uten veilinje)
  const G = B?.rg; if (!G || !road) return [];
  // R428: en støtte fra et feste i veggen til en knute som sitter fast i noe mer, er ikke løs: veggen lukker trekanten (fasiten på flere steder er bygd slik)
  const at = new Map((G.nodes || []).map((n) => [n.id, n])), deg = (id) => G.rods.filter((q) => q.a === id || q.b === id).length, wall = (a, b) => !!at.get(a)?.fixed && (!!at.get(b)?.fixed || deg(b) > 1);
  const loop = loopRodIds(G); return G.rods.filter((r) => !r.deck && stiff(r) && !road.has(r.id) && !loop.has(r.id) && !wall(r.a, r.b) && !wall(r.b, r.a));
}
// enden av en løs stav som ikke er festet i noe mer (til tegningen): knuten med bare denne staven, ellers midten
export function looseSpot(G, r) {
  const deg = (id) => G.rods.filter((q) => q.a === id || q.b === id).length, ends = [r.a, r.b].map((id) => G.nodes.find((n) => n.id === id)).filter(Boolean);
  const free = ends.find((n) => !n.fixed && !n.deck && deg(n.id) === 1) || null; const e = free || ends[0];
  return e ? { u: e.u, v: e.v, free: !!free } : null;
}
