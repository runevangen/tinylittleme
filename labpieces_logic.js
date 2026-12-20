// R248: VIS LØSNING bit for bit. Spilleren legger løsningen på det ekte brettet en stav om gangen, med hjelp. Ren logikk (ingen DOM, testes i node: test_labhint_pieces.mjs).
// Bitene lages av `grid.solution` (data, ikke håndskrevet per sted). Hver bit legges med de vanlige gAddNode/gAddRod, så kostnad, poeng, ANGRE og PRØV virker som om spilleren la den selv.
// Visning: labhint_view.js (drawPieceGhost) og hekter i build.js.
import { gridGhostOf, pointRefs, pointName, matName } from './labhint_logic.js';
import { nodeAt, nodeOf, nearestPoint, matAllowed, maxLenOf, derive, MIN_LEN, MAX_NODES, MAX_RODS } from './grid_logic.js';
import { pushHist } from './build_logic.js';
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
export const costNow = (B) => starsFor(B.site, B.placed, B.links).cost;

// R333: en bit kan dekkes av det som ligger der fra før: veibanen (dekket) eller en kjede av staver langs samme linje (knuter midt på biten).
// Kjeden: endepunktene og alle knuter som ligger på linjen mellom dem, sortert langs biten. Hvert ledd er { p, q, rod } der rod er staven som ligger der (eller null).
const ON_LINE = 0.2, T_EDGE = 0.02;   // samme toleranse som passesThrough i grid_logic.js
const rodBetween = (G, a, b) => G.rods.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)) || null;
export function pieceChain(G, piece) {
  const A = nodeAt(G, piece.a.u, piece.a.v), Bn = nodeAt(G, piece.b.u, piece.b.v), a = piece.a, b = piece.b;
  const dx = b.u - a.u, dy = b.v - a.v, L2 = dx * dx + dy * dy; if (!L2) return null;
  const mids = [];
  for (const n of G.nodes) {
    if (n === A || n === Bn) continue;
    const t = ((n.u - a.u) * dx + (n.v - a.v) * dy) / L2; if (t <= T_EDGE || t >= 1 - T_EDGE) continue;
    if (Math.hypot(a.u + t * dx - n.u, a.v + t * dy - n.v) < ON_LINE) mids.push({ t, n });
  }
  mids.sort((x, y) => x.t - y.t);
  const pts = [A || { new: true, u: a.u, v: a.v }, ...mids.map((m) => m.n), Bn || { new: true, u: b.u, v: b.v }], links = [];
  for (let i = 0; i + 1 < pts.length; i++) { const p = pts[i], q = pts[i + 1]; links.push({ p, q, rod: p.new || q.new ? null : rodBetween(G, p.id, q.id) }); }
  return { A, B: Bn, links };
}
// ligger biten der? Ja når hele linjen er dekket av veibanen eller staver av bitens materiale (en stav av annet materiale må byttes først).
export const linkOk = (l, mat) => !!l.rod && (l.rod.deck || l.rod.mat === mat);
export function pieceLaid(G, piece) {
  const c = G && pieceChain(G, piece); return !!c && !!c.A && !!c.B && c.links.every((l) => linkOk(l, piece.mat));
}
// nøklene til stavene som ligger på brettet nå (ikke veibanen); brukes bare til opptelling
export function boardKeys(B) {
  const G = B?.rg, out = new Set(); if (!G) return out;
  for (const r of G.rods) { if (r.deck) continue; const a = nodeOf(G, r.a), b = nodeOf(G, r.b); if (a && b) out.add(pieceKey(r.mat, a, b)); }
  return out;
}
// tilstanden nå: hvilke biter som ligger der, hvilken som er neste og kostnaden. Utledes alltid av brettet, så ANGRE og egne staver stemmer av seg selv.
export function pieceState(B, site = B?.site) {
  const pieces = piecesOf(site), G = B?.rg, done = pieces.map((p) => !!G && pieceLaid(G, p)), next = done.indexOf(false);
  const budget = site?.stage?.budget || site?.grid?.stage?.budget || 0, total = pieces.length, doneN = done.filter(Boolean).length;
  return { pieces, done, total, doneN, next, budget, cost: pieces.length ? costNow(B) : 0, finished: total > 0 && next < 0, have: boardKeys(B).size };
}
export const pieceAvailable = (B, site = B?.site) => !!B?.rg && piecesOf(site).length > 0;

// legg bit i på brettet. R333: det som allerede ligger på linjen brukes: veibanen og staver av riktig materiale beholdes, en egen stav av annet materiale byttes,
// og bare leddene som mangler legges (rundt knuter som ligger midt på biten). Alt er ett ANGRE-trinn, og ingenting endres om det ikke går.
// Gir { ok, already?, added, swapped, why? }. why: 'none' | 'out' | 'mat' | 'max' | 'rods' | 'short' | 'far'.
export function addPiece(B, piece) {
  const G = B?.rg; if (!G || !piece) return { ok: false, why: 'none' };
  if (!matAllowed(B, piece.mat)) return { ok: false, why: 'mat' };
  for (const p of [piece.a, piece.b]) { const q = nearestPoint(B.site, p.u, p.v); if (!q || Math.hypot(q.u - p.u, q.v - p.v) > 1e-3) return { ok: false, why: 'out' }; }
  const c = pieceChain(G, piece); if (!c) return { ok: false, why: 'short' };
  const newNodes = [c.A, c.B].filter((n) => !n).length, add = c.links.filter((l) => !l.rod), swap = c.links.filter((l) => l.rod && !linkOk(l, piece.mat));
  if (!add.length && !swap.length && !newNodes) return { ok: true, already: true, added: 0, swapped: 0 };
  if (G.nodes.length + newNodes > MAX_NODES) return { ok: false, why: 'max' };
  if (G.rods.length + add.length > MAX_RODS) return { ok: false, why: 'max' };
  if (G.maxRods > 0 && G.rods.filter((r) => !r.deck).length + add.length > G.maxRods) return { ok: false, why: 'rods' };
  const maxL = maxLenOf(B);
  for (const l of add) { const d = Math.hypot(l.p.u - l.q.u, l.p.v - l.q.v); if (d < MIN_LEN) return { ok: false, why: 'short' }; if (d > maxL + 1e-6) return { ok: false, why: 'far' }; }
  pushHist(B);
  const real = (p) => { if (!p.new) return p; if (!p.made) { p.made = { id: 'kn' + G.n++, u: p.u, v: p.v }; G.nodes.push(p.made); } return p.made; };
  let rod = null;
  for (const l of add) { rod = { id: 'st' + G.r++, a: real(l.p).id, b: real(l.q).id, mat: piece.mat }; G.rods.push(rod); }
  for (const l of swap) { l.rod.mat = piece.mat; rod = rod || l.rod; }
  derive(B);
  return { ok: true, rod, added: add.length, swapped: swap.length };
}
// neste bit som ikke ligger der (eller null når alt er lagt)
export const nextPiece = (st) => (st && st.next >= 0 ? st.pieces[st.next] : null);

// tekst
export const pieceLabel = (p, n, T, short = false) => T(short ? 'lhpc.label.short' : 'lhpc.label', { n: p.n, of: n, mat: matName(p.mat, T), a: pointName(p.ra, T), b: pointName(p.rb, T) });
export const costLine = (st, T) => (st.budget ? T('lhpc.cost', { c: st.cost, budget: st.budget }) : T('lhpc.costPlain', { c: st.cost }));
export const doneLine = (T) => T('lhpc.done', { go: T('build.try') });
export const pieceLog = (id, p, total) => `vis løsning bit ${p.n} av ${total}: ${id}`;
export const KEYS = ['lhpc.btn', 'lhpc.label', 'lhpc.label.short', 'lhpc.cost', 'lhpc.costPlain', 'lhpc.done', 'lhpc.fail', 'lhpc.fail.rods', 'lhpc.fail.max'];
// R333: melding når en bit ikke kan legges (egen tekst når stavbudsjettet eller grensen er nådd)
export const failKey = (why) => (why === 'rods' ? 'lhpc.fail.rods' : why === 'max' ? 'lhpc.fail.max' : 'lhpc.fail');
// R333: samme feil på samme bit logges bare én gang til brettet endres (ingen lang rekke med like linjer i rapporten)
export function failOnce(memo, p, why, sig) { const k = `${p.n}:${why}:${sig}`; if (memo.last === k) return false; memo.last = k; return true; }
