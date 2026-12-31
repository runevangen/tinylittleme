// R446 (fra Rune): OPPDRAG i Verkstedet: seks små oppdrag som hver krever en teknikk. Ren logikk (ingen DOM, ingen three.js, testes i node: test_verktask.mjs).
// Et oppdrag har sitt eget gap, sin egen sekk og ett krav. Det er klart når broen holder hel og kravet er møtt. Løsningen er en ekte bro som består, og vises med VIS LØSNING.
import { wheelWorks, winchLack, ropePaths } from './grid_wheel_logic.js';
import { applyCh } from './verk_logic.js';

const W = 'wood', R = 'rope', F = 'spring', both = (fn) => [-1, 1].flatMap(fn);
const road = (h, d) => Array.from({ length: Math.round(2 * h / d) }, (_, i) => [[-h + i * d, 0], [-h + (i + 1) * d, 0], W]);
const tower = (h, d, k) => [[[k * h, 0], [k * h, d], W], [[k * h, d], [k * h, 2 * d], W], [[k * h, d], [k * (h + d), 0], W], [[k * (h + d), 0], [k * (h + d), d], W], [[k * (h + d), d], [k * h, 2 * d], W], [[k * (h + d), d], [k * h, d], W]];
const hung = (h, d, m) => [...road(h, d), ...both((k) => [...tower(h, d, k), [[k * h, 2 * d], [k * (h - d), 0], m], [[k * h, 2 * d], [0, 0], m]])];
const pulled = (h, d, x) => [...road(h, d), ...both((k) => [...tower(h, d, k), [[k * x, 0], [k * h, 2 * d], R], [[k * h, 2 * d], [k * (h + d), 0], R]])];
const ends = (h, d, kind) => both((k) => [[[k * h, 2 * d], 'wheel'], [[k * (h + d), 0], kind]]);
export const VT = { cm: 5 };   // én enhet er 5 cm: synkingen vises i cm
// need: kravet. lv: sekken (0–3). hold: bare disse materialene får holde veien over gapet. rods: høyst så mange staver. sag: så langt får veien synke (enheter)
export const VT_TASKS = [
  { id: 'winch', gap: 'verk1', lv: 0, need: 'winch', rods: 0, sol: pulled(3.5, 1.75, 1.75), kinds: ends(3.5, 1.75, 'winch') },
  { id: 'hang', gap: 'verk2', lv: 3, need: 'hold', hold: [R, 'cable'], rods: 0, sol: hung(4.5, 2.25, R) },
  { id: 'stiff', gap: 'verk2', lv: 2, need: 'sag', sag: 0.2, rods: 0, sol: [[[-4.5, 0], [0, 0], W], [[0, 0], [4.5, 0], W], [[-4.5, 0], [0, 2.25], W], [[0, 2.25], [4.5, 0], W], [[0, 0], [0, 2.25], W]] },
  { id: 'load', gap: 'verk1', lv: 3, need: 'load', rods: 0, sol: pulled(3.5, 1.75, 0), kinds: ends(3.5, 1.75, 'load') },
  { id: 'few', gap: 'verk3', lv: 3, need: 'rods', rods: 10, sol: [...road(7, 3.5), [[-7, 0], [-3.5, 1.75], W], [[-3.5, 1.75], [0, 0], W], [[0, 0], [3.5, 1.75], W], [[3.5, 1.75], [7, 0], W], [[-3.5, 1.75], [0, 1.75], W], [[0, 1.75], [3.5, 1.75], W]] },
  { id: 'spring', gap: 'verk1', lv: 3, need: 'hold', hold: [F], rods: 0, sol: hung(3.5, 1.75, F) },
];
export const VT_IDS = VT_TASKS.map((t) => t.id);
export const vtOf = (id) => VT_TASKS.find((t) => t.id === id) || null;
export const cleanTask = (id) => (VT_IDS.includes(id) ? id : null);
export const cleanDone = (a) => (Array.isArray(a) ? VT_IDS.filter((id) => a.includes(id)) : []);
export const vtNext = (done, after = null) => { const i = VT_IDS.indexOf(after), l = [...VT_IDS.slice(i + 1), ...VT_IDS.slice(0, i + 1)]; return l.find((id) => !(done || []).includes(id)) || null; };
export const vtCm = (sag) => Math.round(Math.max(0, sag) * VT.cm * 10) / 10;

const same = (a, b) => Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01;
// slik VIS LØSNING leser den: 0 og 1 er ankrene, så punktene i rekkefølge (labhint_logic.js)
export function vtSolution(site, t) {
  const an = site.anchors.map((a) => [a.u, a.v]), nodes = [], idx = (p) => { const i = an.findIndex((q) => same(q, p)); if (i >= 0) return i; let k = nodes.findIndex((q) => same(q, p)); if (k < 0) k = nodes.push(p) - 1; return an.length + k; };
  const rods = t.sol.map(([a, b, m]) => [idx(a), idx(b), m]); return { name: 'vt.' + t.id, nodes, rods, ...(t.kinds ? { kinds: t.kinds.map(([p, k]) => [idx(p), k]) } : {}) };
}
// gjør gapet klart: oppdraget går foran en egen utfordring (som ligger urørt til oppdraget er slutt)
export const vtCh = (t) => ({ on: !!t.rods, rods: t.rods, cost: 0 });
export function applyTask(site, task, ch) {
  const t = vtOf(task), on = !!t && t.gap === site.id; applyCh(site, on ? vtCh(t) : ch); if (on) site.grid.solution = vtSolution(site, t); else delete site.grid.solution; return site;
}

// ---------- kravene ----------
const at = (G, id) => G.nodes.find((n) => n.id === id), flat = (n) => Math.abs(n.v) < 0.01;
// veien: staver som ligger i høyde med kantene, fra kant til kant
export const roadRods = (G, half) => G.rods.filter((r) => !r.deck && [r.a, r.b].every((id) => { const n = at(G, id); return n && flat(n) && Math.abs(n.u) <= half + 0.01; }));
// hvem holder veien over gapet? antall staver av lovlig materiale som er festet i veien, og om noe annet også står der ute
export function roadHeld(G, half, mats) {
  const rd = new Set(roadRods(G, half).map((r) => r.id)); let n = 0, other = 0;
  for (const r of G.rods) { if (r.deck || rd.has(r.id)) continue; const out = [r.a, r.b].map((id) => at(G, id)).filter((q) => q && Math.abs(q.u) < half - 0.01); if (!out.length) continue; if (!mats.includes(r.mat)) other++; else if (out.some(flat)) n++; }
  return { n, other };
}
// null = klart; ellers hva som mangler: kravets id (teksten vt.lack.<id>) eller 'whole' (noe røk)
export function vtLack(task, { G, half, breaks = 0, sag = 0 } = {}) {
  const t = vtOf(task); if (!t || !G) return null; let ok = true;
  if (t.need === 'winch') ok = G.nodes.some((n) => n.kind === 'winch' && !winchLack(G, n.id));
  else if (t.need === 'load') { const e = new Set(ropePaths(G).flatMap((p) => [p.nodes[0], p.nodes[p.nodes.length - 1]])); ok = G.nodes.some((n) => n.kind === 'load' && e.has(n.id)) && G.nodes.some((n) => n.kind === 'wheel' && wheelWorks(G, n.id)); }
  else if (t.need === 'hold') { const h = roadHeld(G, half, t.hold); ok = h.n >= 2 && !h.other; }
  else if (t.need === 'rods') ok = G.rods.filter((r) => !r.deck).length <= t.rods;
  else if (t.need === 'sag') ok = sag <= t.sag;
  return !ok ? t.id : breaks > 0 ? 'whole' : null;
}
// hvor langt veien har sunket akkurat nå (enheter, 0 = i høyde med kantene). ids: Set med stavene i veien
export function sagNow(parts, ids) { let s = 0; for (const p of parts || []) if (ids.has(p.id) && p.pts) for (const q of p.pts) if (-q.v > s) s = -q.v; return s; }
