// R444 (fra Rune): «Slik bruker du materialene», en egen del i Byggeskolen: ett kort sted per materiale eller del. Ren logikk (ingen DOM, ingen three.js, testes i node: test_matcourse.mjs).
// Stedene er kopier av steder i Byggeskolen (samme rom, skjerm og fysikk) med egne id-er, laget når siden åpnes, så de 21 stedene og fremgangen der er urørt.
// Bestått her betyr: broen holdt, ingenting røk, og materialet stedet handler om er i bruk. Filmen i kortet er den ekte fysikken: først broen uten materialet, så med.
import { createBuild } from './build_logic.js';
import { setMode, gAddRod, gSetKind, simDefAuto } from './grid_logic.js';
import { ropePaths, wheelWorks, winchLack } from './grid_wheel_logic.js';
import { createSim } from './build_phys.js';
import { famOpts } from './build_family.js';

export const MC = { param: 'materialer', key: 'tlm.matkurs', road: { wood: 0.36, steel: 0.062, sup: 0.7, col: { wood: 0.07, rope: 0.12 } } /* som Verkstedet: en flat vei alene er svak */, speed: 2, hold: 1.4 };
const X = 3.5, W = 'wood', R = 'rope', C = 'cable', up = (v) => [{ u: -X, v }, { u: X, v }], rail = [{ u: 0, v: X }];
const flat = (m) => [[[-X, 0], [0, 0], m], [[0, 0], [X, 0], m]], flat4 = [-X, -1.75, 0, 1.75].map((u) => [[u, 0], [u + 1.75, 0], W]);
const hang = (m) => [[[-X, X], [0, 0], m], [[X, X], [0, 0], m]], tail = (v) => [[[-X, X], [-5.25, v], R], [[X, X], [5.25, v], R]], wheels = [[[-X, X], 'wheel'], [[X, X], 'wheel']];
const arch = (m) => { const p = [[-X, 2.625], [-1.75, 1.75], [0, 1.75], [1.75, 1.75], [X, 2.625]]; return [...flat4, ...p.slice(1).map((q, i) => [p[i], q, m]), ...p.slice(1, 4).map((q) => [q, [q[0], 0], W])]; };
// need: materialet (mat) eller delen (kind) som må være i bruk. bad: broen i filmen uten det (null: bare den gode vises). good: løsningen.
export const MC_SITES = [
  { id: 'mat1', key: 'mtre', need: W, mats: [W], massK: 10, extra: [], bad: flat(W), good: [...flat(W), [[-X, 0], [0, 1.75], W], [[0, 1.75], [X, 0], W], [[0, 0], [0, 1.75], W]], cost: [9, 12, 16] },
  { id: 'mat2', key: 'mstal', need: 'steel', mats: [W, 'steel'], massK: 9, maxRods: 2, extra: [], bad: flat(W), good: flat('steel'), cost: [12, 13, 16] },
  { id: 'mat3', key: 'mtau', need: R, mats: [W, R], massK: 10, extra: up(X), bad: flat(W), good: [...flat(W), ...hang(R)], cost: [8, 11, 16] },
  { id: 'mat4', key: 'mkabel', need: C, mats: [W, R, C], massK: 20, extra: up(2.625), bad: arch(R), good: arch(C), cost: [15, 18, 24] },
  { id: 'mat5', key: 'mfjaer', need: 'spring', mats: [W, 'spring'], massK: 10, extra: up(X), bad: flat(W), good: [...flat(W), ...hang('spring')], cost: [12, 15, 20] },
  { id: 'mat6', key: 'mtrinse', need: 'wheel', mats: [W, R], massK: 10, extra: rail, bad: flat4, good: [...flat4, [[-1.75, 0], [0, X], R], [[0, X], [1.75, 0], R]], kinds: [[[0, X], 'wheel']], cost: [9, 12, 16] },
  { id: 'mat7', key: 'mlodd', need: 'load', mats: [W, R], massK: 10, extra: up(X), bad: flat(W), good: [...flat(W), ...hang(R), ...tail(1.75)], kinds: [...wheels, [[-5.25, 1.75], 'load'], [[5.25, 1.75], 'load']], cost: [16, 19, 24] },
  { id: 'mat8', key: 'mvinsj', need: 'winch', mats: [W, R], massK: 10, extra: up(X), bad: null, good: [...flat(W), ...hang(R), ...tail(0)], kinds: [...wheels, [[-5.25, 0], 'winch'], [[5.25, 0], 'winch']], cost: [18, 21, 26] },
];
export const MC_IDS = MC_SITES.map((s) => s.id);
export const specOf = (id) => MC_SITES.find((s) => s.id === id) || null;
export const mcUrl = (path = '') => `${path}?level=bygglab&skole=1&${MC.param}=1`;
export const mcVisitOf = (search, levelId) => levelId === 'bygglab' && new URLSearchParams(search).get(MC.param) === '1';
export const mcProgress = (passed) => { const n = MC_IDS.filter((id) => passed?.has?.(id)).length; return { n, total: MC_IDS.length, done: n === MC_IDS.length }; };
export const mcFirst = (passed) => MC_IDS.find((id) => !passed?.has?.(id)) || MC_IDS[0];   // stedet som åpnes: det første du ikke har klart

// ---------- stedene ----------
const same = (a, b) => Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01;
// løsningen slik VIS LØSNING leser den (labhint_logic.js): punktene etter ankrene, stavene med nummer, og `kinds`: [punkt, del]
export function mcSolution(sp) {
  const an = [[-X, 0], [X, 0]], nodes = [], idx = (p) => { const i = an.findIndex((q) => same(q, p)); if (i >= 0) return i; let k = nodes.findIndex((q) => same(q, p)); if (k < 0) { nodes.push(p); k = nodes.length - 1; } return an.length + k; };
  const rods = sp.good.map(([a, b, m]) => [idx(a), idx(b), m]); return { name: sp.key, nodes, rods, ...(sp.kinds ? { kinds: sp.kinds.map(([p, k]) => [idx(p), k]) } : {}) };
}
export function mcSite(src, sp, i) {
  const { grid, lab, label, en, loads, ...rest } = JSON.parse(JSON.stringify(src)), [three, two, budget] = sp.cost, parts = sp.good.length + (sp.kinds?.length || 0);
  return { ...rest, h: 12, id: sp.id, label: `Materiale ${i + 1}`, en: `Material ${i + 1}`, loads: ['figure'], lab: { key: sp.key, n: i + 1, of: MC_SITES.length, free: true, flag: lab.flag, solutions: lab.solutions },
    grid: { step: 1.75, ...(sp.extra.length ? { extra: sp.extra.map((e) => ({ ...e })) } : {}), mats: [...sp.mats], ...(sp.mats.includes(C) ? { cable: true } : {}), ...(sp.kinds ? { kinds: true } : {}), road: { ...MC.road }, stars: { three: { cost: three, parts: parts + 1 }, two: { cost: two, parts: parts + 4 } },
      stage: { loads: ['figure'], massK: sp.massK, budget, ...(sp.maxRods ? { maxRods: sp.maxRods } : {}) }, solution: mcSolution(sp), loseKey: 'mc.lose.' + sp.key } };
}
// åtte steder i rommet med samme gap (7 enheter), så broene du bygger ikke havner oppå hverandre
export const MC_FROM = ['lab1', 'lab5', 'lab6', 'lab8', 'lab9', 'lab10', 'lab11', 'lab12'];
export const mcSites = (sites) => MC_SITES.map((sp, i) => { const s = (sites || []).find((q) => q.id === MC_FROM[i]); return s ? mcSite(s, sp, i) : null; }).filter(Boolean);

// ---------- vurdering ----------
// er materialet eller delen i bruk (hjul, lodd og vinsj må virke, ikke bare stå der)?
export function mcUses(G, need) {
  if (!G) return false; if (need === 'wheel') return G.nodes.some((n) => n.kind === 'wheel' && wheelWorks(G, n.id));
  if (need === 'load') { const ends = new Set(ropePaths(G).flatMap((p) => [p.nodes[0], p.nodes[p.nodes.length - 1]])); return G.nodes.some((n) => n.kind === 'load' && ends.has(n.id)); }
  if (need === 'winch') return G.nodes.some((n) => n.kind === 'winch' && !winchLack(G, n.id));
  return G.rods.some((r) => !r.deck && r.mat === need);
}
// hva som mangler når broen holdt: null = bestått, 'need' = materialet er ikke brukt, 'whole' = noe røk på veien over
export function mcLack(id, G, breaks = 0) { const sp = specOf(id); return !sp ? null : !mcUses(G, sp.need) ? 'need' : breaks > 0 ? 'whole' : null; }

// ---------- steg for steg (R448, fra Rune) ----------
// TRINSE, LODD og VINSJ kommer først fram når en knute med tau er valgt. Derfor viser disse stedene ett steg om gangen i rutenettet: en stav å dra, eller en knute å trykke på og hva du velger der.
// null = ferdig (delen virker) eller et sted uten steg. { n, of, mat, a, b } eller { n, of, kind, a }
export const MC_STEP = ['wheel', 'load', 'winch'];
const isTau = (m) => m === R || m === C, off = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
export function mcStep(id, G) {
  const sp = specOf(id); if (!sp || !G || !MC_STEP.includes(sp.need) || mcUses(G, sp.need) && (sp.kinds || []).every(([p, k]) => kindAt(G, p) === k)) return null;
  const at = new Map(G.nodes.map((n) => [n.id, [n.u, n.v]])), of = sp.good.length + sp.kinds.length;
  const has = ([a, b, m]) => G.rods.some((r) => { const p = at.get(r.a), q = at.get(r.b); if (!p || !q || isTau(r.mat) !== isTau(m)) return false; return isTau(m) ? (same(p, a) && same(q, b)) || (same(p, b) && same(q, a)) : off(a, p, q) < 0.01 && off(b, p, q) < 0.01; });
  const i = sp.good.findIndex((r) => !has(r)); if (i >= 0) { const [a, b, m] = sp.good[i]; return { n: i + 1, of, mat: m, a, b }; }
  const k = sp.kinds.findIndex(([p, kd]) => kindAt(G, p) !== kd); return k < 0 ? null : { n: sp.good.length + k + 1, of, kind: sp.kinds[k][1], a: sp.kinds[k][0] };
}
const kindAt = (G, p) => G.nodes.find((n) => same([n.u, n.v], p))?.kind || null;

// ---------- filmen i kortet ----------
export function mcBuild(site, sp, which = 'good') {
  const rods = sp[which]; if (!rods) return null;
  const s = { ...site, grid: { ...site.grid, mats: [W, 'steel', R, C, 'spring'], cable: true } }; delete s.grid.stage; const B = createBuild(s, {}, []); setMode(B, 'grid'); const G = B.rg;
  const at = (p) => { const n = G.nodes.find((q) => same([q.u, q.v], p)); if (n) return n.id; const id = 'kn' + G.n++; G.nodes.push({ id, u: p[0], v: p[1] }); return id; };
  for (const [a, b, m] of rods) gAddRod(B, at(a), at(b), m); if (which === 'good') for (const [p, k] of sp.kinds || []) gSetKind(B, at(p), k); return B;
}
export function mcSim(site, which) { const sp = specOf(site?.id), B = sp && mcBuild(site, sp, which); return B ? { B, sim: createSim(simDefAuto(B).def, { load: 'figure', walk: true, ...famOpts(site), massK: sp.massK }) } : null; }
export const mcReels = (id) => (specOf(id)?.bad ? ['bad', 'good'] : ['good']);

// ---------- hvilke kort som er sett (kortet kommer av seg selv første gang på hvert sted) ----------
export function mcSeen(store) { let a = null; try { a = store.get(MC.key, null); } catch { a = null; } return new Set(Array.isArray(a) ? a.filter((x) => MC_IDS.includes(x)) : []); }
export function mcMark(store, id) { const s = mcSeen(store); if (s.has(id) || !MC_IDS.includes(id)) return false; s.add(id); try { store.set(MC.key, [...s]); } catch { /* lagring er valgfri */ } return true; }
