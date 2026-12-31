// R370 (fra Rune): «Mine broer». En bro som klarer PRØV lagres av seg selv på telefonen, og kan legges tilbake på brettet fra skuffen på byggeskjermen (mybridges_view.js).
// Ren logikk uten tegning og DOM (test_mybridges.mjs). Lagres som `tlm.mybridges` = { '<brett>:<sted>': [bro, …] }, nyeste først.
import { gridSnapshot, gridFromSnapshot, isGrid, setMode, derive, pushHistGrid, maxLenOf, siteHasGrid } from './grid_logic.js';
export const MYB = { key: 'tlm.mybridges', max: 12 };
export const placeKey = (levelId, siteId) => `${levelId}:${siteId}`;
const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x), num = (x) => (Number.isFinite(x) ? x : 0);
// broens «fingeravtrykk»: samme staver på samme plass gir samme tekst, uansett rekkefølge og interne navn
export function sigOf(G) {
  const at = new Map(G.nodes.map((n) => [n.id, `${n.u.toFixed(2)},${n.v.toFixed(2)}`]));
  const rods = G.rods.filter((r) => !r.deck).map((r) => [at.get(r.a), at.get(r.b)].sort().join('>') + (r.mat === 'spring' ? 'f' : r.mat[0]) + (r.role ? '!' + r.role : '')).sort();
  let h = 0x811c9dc5; for (const c of rods.join(';') + (G.dbl ? `|${G.dbl.w}${G.dbl.brace}` : '') + G.nodes.filter((n) => n.kind).map((n) => '|' + at.get(n.id) + (n.kind === 'winch' ? 'v' : n.kind[0])).sort().join('')) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return `${rods.length}.${h.toString(36)}`;
}
export const isEntry = (e) => obj(e) && typeof e.id === 'string' && obj(e.g) && Array.isArray(e.g.rods) && e.g.rods.length > 0;
export function readAll(store) { const d = store.get(MYB.key, null); return obj(d) ? d : {}; }
export function listOf(store, key) { const l = Object.hasOwn(readAll(store), key) ? readAll(store)[key] : null; return Array.isArray(l) ? l.filter(isEntry) : []; }
function write(store, key, list) { const all = { ...readAll(store) }; if (list.length) all[key] = list; else delete all[key]; store.set(MYB.key, all); }
const better = (a, b) => num(a.o) - num(b.o) || num(b.st) - num(a.st) || num(a.c) - num(b.c);   // innenfor budsjettet, flest stjerner, så billigst
// er skuffen full, går den eldste ut, men aldri den beste
export function trim(list, max = MYB.max) {
  const out = list.slice(); while (out.length > max) { const best = out.slice().sort(better)[0]; let i = out.length - 1; while (i > 0 && out[i] === best) i--; out.splice(i, 1); } return out;
}
// lagrer broen i B. Samme bro igjen flyttes først i lista. Svar: { added, n, id } eller null (ingen bro i rutenett)
export function saveBridge(store, key, B, { stars = 0, cost = 0, parts = 0, date = '', over = false } = {}) {
  if (!isGrid(B) || !B.rg.rods.some((r) => !r.deck)) return null;
  const id = sigOf(B.rg), old = listOf(store, key), had = old.find((e) => e.id === id);
  const e = { id, g: gridSnapshot(B.rg), st: Math.max(num(stars), num(had?.st)), c: num(cost), p: num(parts), d: String(date), ...(over ? { o: 1 } : {}) };   // o = over budsjettet
  const list = trim([e, ...old.filter((q) => q.id !== id)]); write(store, key, list); return { added: !had, n: list.length, id };
}
export function removeBridge(store, key, id) { const l = listOf(store, key), k = l.filter((e) => e.id !== id); if (k.length === l.length) return false; write(store, key, k); return true; }
// rutenettet en lagret bro gir på stedet nå; null hvis stedet er endret så broen ikke passer lenger
export function gridOf(site, e, maxLen) {
  if (!siteHasGrid(site) || !isEntry(e)) return null; const G = gridFromSnapshot(site, e.g, maxLen);
  return G.rods.filter((r) => !r.deck).length === e.g.rods.length ? G : null;
}
// legger broen på brettet. Ett ANGRE gir tilbake den som lå der
export function useBridge(B, e) {
  const G = gridOf(B.site, e, maxLenOf(B)); if (!G) return false;
  if (!isGrid(B)) setMode(B, 'grid'); pushHistGrid(B); B.rg = G; derive(B); return true;
}
// strekene i det lille bildet: { w, h, lines: [{ x1, y1, x2, y2, mat, deck }], ends: [[x, y]] } i en ramme på w × h med luft rundt
export function thumbOf(G, w = 84, h = 44, pad = 5) {
  const used = new Set(G.rods.flatMap((r) => [r.a, r.b])), ns = G.nodes.filter((n) => used.has(n.id)); if (!ns.length) return { w, h, lines: [], ends: [] };
  const u = ns.map((n) => n.u), v = ns.map((n) => n.v), u0 = Math.min(...u), u1 = Math.max(...u), v0 = Math.min(...v), v1 = Math.max(...v), k = Math.min((w - 2 * pad) / Math.max(1, u1 - u0), (h - 2 * pad) / Math.max(1, v1 - v0));
  const X = (n) => +(w / 2 + (n.u - (u0 + u1) / 2) * k).toFixed(1), Y = (n) => +(h / 2 - (n.v - (v0 + v1) / 2) * k).toFixed(1), by = new Map(G.nodes.map((n) => [n.id, n]));
  return { w, h, lines: G.rods.map((r) => { const a = by.get(r.a), b = by.get(r.b); return { x1: X(a), y1: Y(a), x2: X(b), y2: Y(b), mat: r.mat, deck: !!r.deck }; }), ends: ns.filter((n) => n.fixed).map((n) => [X(n), Y(n)]) };
}
