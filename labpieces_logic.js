// R248: VIS LØSNING bit for bit. Spilleren legger løsningen på det ekte brettet en stav om gangen, med hjelp. Ren logikk (ingen DOM, testes i node: test_labhint_pieces.mjs).
// Bitene lages av `grid.solution` (data, ikke håndskrevet per sted). Hver bit legges med de vanlige gAddNode/gAddRod, så kostnad, poeng, ANGRE og PRØV virker som om spilleren la den selv.
// Visning: labhint_view.js (drawPieceGhost) og hekter i build.js.
import { gridGhostOf, pointRefs, pointName, matName } from './labhint_logic.js';
import { gAddNode, gAddRod, nodeAt, nodeOf } from './grid_logic.js';
import { starsFor } from './build_budget.js';

const r3 = (x) => Math.round(x * 1000) / 1000;
const pk = (p) => r3(p.u) + ',' + r3(p.v);
// nøkkel for en stav: materiale og de to endepunktene (rekkefølgen på endene spiller ingen rolle)
export const pieceKey = (mat, a, b) => { const x = pk(a), y = pk(b); return mat + ':' + (x < y ? x + '|' + y : y + '|' + x); };

// [{ i, n, mat, a: {u, v}, b: {u, v}, ra, rb, key }] i løsningens rekkefølge (tom når stedet ikke har løsning som data)
export function piecesOf(site) {
  const gg = gridGhostOf(site); if (!gg) return [];
  const refs = pointRefs(site, gg), idx = (p) => gg.pts.indexOf(p);
  return gg.rods.map((r, i) => ({ i, n: i + 1, mat: r.mat, a: { u: r.a.u, v: r.a.v }, b: { u: r.b.u, v: r.b.v }, ra: refs[idx(r.a)], rb: refs[idx(r.b)], key: pieceKey(r.mat, r.a, r.b) }));
}
// nøklene til stavene som ligger på brettet nå (ikke veibanen)
export function boardKeys(B) {
  const G = B?.rg, out = new Set(); if (!G) return out;
  for (const r of G.rods) { if (r.deck) continue; const a = nodeOf(G, r.a), b = nodeOf(G, r.b); if (a && b) out.add(pieceKey(r.mat, a, b)); }
  return out;
}
export const costNow = (B) => starsFor(B.site, B.placed, B.links).cost;
// tilstanden nå: hvilke biter som ligger der, hvilken som er neste og kostnaden. Utledes alltid av brettet, så ANGRE og egne staver stemmer av seg selv.
export function pieceState(B, site = B?.site) {
  const pieces = piecesOf(site), have = boardKeys(B), done = pieces.map((p) => have.has(p.key)), next = done.indexOf(false);
  const budget = site?.stage?.budget || site?.grid?.stage?.budget || 0, total = pieces.length, doneN = done.filter(Boolean).length;
  return { pieces, done, total, doneN, next, budget, cost: pieces.length ? costNow(B) : 0, finished: total > 0 && next < 0, have: have.size };
}
export const pieceAvailable = (B, site = B?.site) => !!B?.rg && piecesOf(site).length > 0;

// legg bit i på brettet (nødvendige knuter først, så staven). Ett trinn i ANGRE, og ingenting endres om det ikke går. Gir { ok, why? }.
export function addPiece(B, piece) {
  if (!B?.rg || !piece) return { ok: false, why: 'none' };
  const h0 = B.history.length, ends = [];
  for (const p of [piece.a, piece.b]) { const r = gAddNode(B, p.u, p.v); if (!r.ok) { rollback(B, h0); return { ok: false, why: r.why || 'out' }; } ends.push(r.node); }
  const r = gAddRod(B, ends[0].id, ends[1].id, piece.mat);
  if (!r.ok) { rollback(B, h0); return { ok: false, why: r.why || 'same' }; }
  while (B.history.length > h0 + 1) B.history.splice(h0 + 1, 1);   // knutene og staven er ett ANGRE-trinn (første historikkpunkt er tilstanden før alt)
  return { ok: true, rod: r.rod, cost: r.cost, len: r.len };
}
function rollback(B, h0) { while (B.history.length > h0) { const h = B.history.pop(); B.placed = h.placed; B.links = h.links; if (h.grid) B.rg = h.grid; } }

// neste bit som ikke ligger der (eller null når alt er lagt)
export const nextPiece = (st) => (st && st.next >= 0 ? st.pieces[st.next] : null);

// tekst
export const pieceLabel = (p, n, T, short = false) => T(short ? 'lhpc.label.short' : 'lhpc.label', { n: p.n, of: n, mat: matName(p.mat, T), a: pointName(p.ra, T), b: pointName(p.rb, T) });
export const costLine = (st, T) => (st.budget ? T('lhpc.cost', { c: st.cost, budget: st.budget }) : T('lhpc.costPlain', { c: st.cost }));
export const doneLine = (T) => T('lhpc.done', { go: T('build.try') });
export const pieceLog = (id, p, total) => `vis løsning bit ${p.n} av ${total}: ${id}`;
export const KEYS = ['lhpc.btn', 'lhpc.label', 'lhpc.label.short', 'lhpc.cost', 'lhpc.costPlain', 'lhpc.done', 'lhpc.fail'];
