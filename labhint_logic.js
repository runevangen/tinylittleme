// R233: VIS LØSNING i Byggeskolen. Etter minst ett mislykket forsøk på et Bygglab-sted kan spilleren se første løsning (`lab.solutions[0]`) som en blek
// ghost-bygging over brettet. Spillerens egne deler flyttes aldri. Ren logikk (ingen DOM, testes i node: test_labhint.mjs). Visning: labhint_view.js.
import { buildCost, starsFor } from './build_budget.js';

export const LABHINT = { failsAt: 1, alpha: 0.38, key: 'tlm.labfails' };

// løsningen som vises: den første i `lab.solutions` (null når stedet ikke har en)
export function solutionOf(site) {
  const s = site?.lab?.solutions?.[0];
  return s && Array.isArray(s.placed) && s.placed.length ? s : null;
}
// en byggetilstand som kan tegnes med de vanlige tegnerutinene (corners, linkEnds); deles ikke med spillerens bygg
export function ghostBuildOf(site) {
  const s = solutionOf(site); if (!s) return null;
  return { site, placed: s.placed.map((p) => ({ ...p })), links: (s.links || []).map((l) => ({ ...l })) };
}
// knappen vises først etter minst ett mislykket forsøk, bare på Bygglab-steder med løsning, og bare når valget er på
// R240: løsning i rutenett som data på stedet: `grid.solution = { name, nodes: [[u, v]], rods: [[a, b, mat]] }` (0 og 1 er ankrene, 2.. er nodes i rekkefølge). Én linje data gir VIS LØSNING på et nytt sted.
export function gridSolutionOf(site) {
  const s = site?.grid?.solution; if (!s || !Array.isArray(s.rods) || !s.rods.length) return null;
  const nodes = Array.isArray(s.nodes) ? s.nodes : [], total = (Array.isArray(site.grid.anchors) && site.grid.anchors.length ? site.grid.anchors.length : 2) + nodes.length;
  const okN = nodes.every((n) => Array.isArray(n) && Number.isFinite(n[0]) && Number.isFinite(n[1])), okR = s.rods.every((r) => Array.isArray(r) && Number.isInteger(r[0]) && Number.isInteger(r[1]) && r[0] >= 0 && r[1] >= 0 && r[0] < total && r[1] < total && r[0] !== r[1] && typeof r[2] === 'string');
  return okN && okR ? s : null;
}
// punktene og stavene til ghosten i rutenett: { pts: [{u, v}], rods: [{ a: {u, v}, b: {u, v}, mat }] }, eller null
export function gridGhostOf(site) {
  const s = gridSolutionOf(site); if (!s) return null;
  const an = Array.isArray(site.grid.anchors) && site.grid.anchors.length ? site.grid.anchors : (site.anchors || []), pts = [...an.map((a) => ({ u: a.u, v: a.v })), ...(s.nodes || []).map((n) => ({ u: n[0], v: n[1] }))];
  if (s.rods.some((r) => !pts[r[0]] || !pts[r[1]])) return null;
  return { name: s.name || '', na: an.length, pts, ...(Array.isArray(s.kinds) ? { kinds: s.kinds.filter((k) => pts[k[0]]) } : {}) /* R444: TRINSE, LODD og VINSJ i løsningen */, rods: s.rods.map((r) => ({ a: pts[r[0]], b: pts[r[1]], mat: r[2] })) };
}
// R243: steg for steg. Stegene lages av løsningsdataene (stavenes rekkefølge og materiale), ikke håndskrevet per sted. Punktene får navn: venstre/høyre anker (to ankre) eller anker 1.. , og knutene A, B, ...
export function pointRefs(site, gg = gridGhostOf(site)) {
  if (!gg) return [];
  const an = Array.isArray(site.grid.anchors) && site.grid.anchors.length ? site.grid.anchors : (site.anchors || []), na = an.length || 2;
  return gg.pts.map((p, i) => {
    if (i >= na) return { kind: 'node', label: String.fromCharCode(65 + ((i - na) % 26)) };
    if (na === 2) return { kind: 'anchor', side: (gg.pts[0].u <= gg.pts[1].u) === (i === 0) ? 'left' : 'right', label: '' };
    return { kind: 'anchor', side: '', label: String(i + 1) };
  });
}
// [{ n, mat, a: ref, b: ref }] i løsningens rekkefølge, eller [] når stedet ikke har løsning som data
export function solutionSteps(site) {
  const gg = gridGhostOf(site), s = gridSolutionOf(site); if (!gg || !s) return [];
  const refs = pointRefs(site, gg);
  return s.rods.map((r, i) => ({ n: i + 1, mat: r[2], a: refs[r[0]], b: refs[r[1]], i }));
}
export const pointName = (ref, T) => (ref.kind === 'node' ? T('lhstep.pt.node', { l: ref.label }) : ref.side === 'left' ? T('lhstep.pt.left') : ref.side === 'right' ? T('lhstep.pt.right') : T('lhstep.pt.anchor', { n: ref.label }));
export const matName = (mat, T) => String(T('grid.mat.' + mat) || mat).toUpperCase();
export const markText = (st, T) => `${st.n} ${matName(st.mat, T)}`;   // «1 TAU» / «2 STEEL» (merket ved staven)
// én setning per steg; mer enn to steg gir den korte formen så den passer i sonen
export const stepText = (st, T, short = false) => T(short ? 'lhstep.step.short' : 'lhstep.step.pick', { n: st.n, mat: matName(st.mat, T), a: pointName(st.a, T), b: pointName(st.b, T) });
export const STEPS_MANY = 4;   // R246: flere enn fire steg (fagverk med sju staver) blir for mye tekst: da står bare materialene og merkene på skissen viser rekkefølgen
export const matSummary = (steps, T) => { const c = new Map(); for (const st of steps) c.set(st.mat, (c.get(st.mat) || 0) + 1); return [...c].map(([m, n]) => `${n} ${matName(m, T)}`).join(', '); };
export const stepsLine = (steps, T) => (!steps.length ? '' : steps.length > STEPS_MANY ? T('lhstep.many', { n: steps.length, mats: matSummary(steps, T) }) : steps.map((st) => stepText(st, T, steps.length > 2)).join(' ')) + (steps.length ? ' ' + T('lhstep.step.go', { go: T('build.try') }) : '');
export const nextStep = (cur, n) => (n ? (cur == null || cur < 0 ? 0 : (cur + 1) % n) : -1);   // trykk på merket/steget: uthev neste (rundt)
export const stepLog = (id, st) => `vis løsning steg ${st.n} ${st.mat}: ${id}`;

export const hintAvailable = ({ on = true, lab = false, site = null, fails = 0, sim = false, grid = false } = {}) => !!on && !!lab && !sim && fails >= LABHINT.failsAt && (!!solutionOf(site) || (!!grid && !!gridSolutionOf(site)));

// tellingen av mislykkede forsøk per sted (i minnet, valgfritt lagret; ugyldig lagring ignoreres). Nullstilles ved bestått prøve.
export function createLabFails(store = null) {
  const good = (n) => (Number.isFinite(n) && n > 0 ? Math.min(99, Math.floor(n)) : 0);
  const read = () => { let o = null; try { o = store?.get(LABHINT.key, {}); } catch { o = null; } return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; };
  const write = (o) => { try { store?.set(LABHINT.key, o); } catch { /* lagring er valgfri */ } };
  return {
    count: (site) => good(read()[site]),
    add(site) { const o = read(), n = good(o[site]) + 1; o[site] = n; write(o); return n; },
    clear(site) { const o = read(); if (site in o) { delete o[site]; write(o); } },
  };
}

// budsjett: koster løsningen innenfor stedets budsjett (`stage.budget`) og hvor mange stjerner gir den?
export function solutionCheck(site, sol = solutionOf(site)) {
  if (!sol) return { ok: false, cost: 0, parts: 0, stars: 0, budget: 0, within: false };
  const budget = site?.stage?.budget || site?.grid?.stage?.budget || 0, r = starsFor(site, sol.placed, sol.links);
  return { ok: true, cost: r.cost, parts: r.parts, stars: r.stars, budget, within: !budget || r.cost <= budget };
}
export const costOf = (sol) => buildCost(sol?.placed, sol?.links);

// logg
export const logLines = {
  shown: (id, fails) => `vis løsning: ${id} (etter ${fails} mislykkede forsøk)`,
  hidden: (id) => `skjul løsning: ${id}`,
  avail: (id, fails) => `vis løsning tilgjengelig: ${id} (${fails} mislykkede forsøk)`,
};
export const hintShown = ({ toggled = false, ...rest } = {}) => !!toggled && hintAvailable(rest);
export const KEYS = ['lab.hint.show', 'lab.hint.hide', 'lab.hint.note', 'lhstep.pt.left', 'lhstep.pt.right', 'lhstep.pt.anchor', 'lhstep.pt.node', 'lhstep.step.pick', 'lhstep.step.short', 'lhstep.step.go'];

// R289: VIS LØSNING ryddet. Lappene på skissen («1 TRE») skal ikke ligge oppå hverandre, på knuter eller på knappene.
// items: [{ x, y (midt på staven), nx, ny (normal, oppover), dx, dy (retning langs staven, lengde 1), w, ws (bredde for kort lapp, bare nummer), h }]
// avoid: [{ x0, y0, x1, y1 }] (knuter, knapper). Gir [{ x, y, w, short }] i samme rekkefølge: full lapp der det er plass, ellers bare nummer.
export const LH_LABEL = { near: [18, 34], nearS: [18, -18, 0, 34], far: [52, -34, 70, -52], along: [0, 0.3, -0.3, 0.45, -0.45], gap: 1 };
const overlap = (a, b, g = 0) => a.x0 < b.x1 + g && a.x1 > b.x0 - g && a.y0 < b.y1 + g && a.y1 > b.y0 - g;
export function placeLabels(items, avoid = [], L = LH_LABEL) {
  const used = [...avoid], out = [];
  const cands = (it, offs) => { const c = []; for (const o of offs) for (const t of L.along) c.push({ x: it.x + it.nx * o + it.dx * t * (it.len || 0), y: it.y + it.ny * o + it.dy * t * (it.len || 0) }); return c; };
  const rect = (p, w, h) => ({ x0: p.x - w / 2, y0: p.y - h / 2, x1: p.x + w / 2, y1: p.y + h / 2 });
  for (const it of items) {
    const up = cands(it, L.near), ns = cands(it, L.nearS), dn = cands(it, L.far); let got = null;
    for (const [cs, w, short] of [[up, it.w, false], [ns, it.ws, true], [dn, it.w, false], [dn, it.ws, true]]) {   // nær staven først (over den; under ligger veien og teksten om den), så kort lapp, så lenger unna
      for (const p of cs) { const r = rect(p, w, it.h); if (!used.some((u) => overlap(r, u, L.gap))) { got = { x: p.x, y: p.y, w, short, r }; break; } }
      if (got) break;
    }
    if (!got) {   // ingen ledig plass: bare nummeret der det dekker minst
      const area = (r) => used.reduce((a, u) => a + Math.max(0, Math.min(r.x1, u.x1) - Math.max(r.x0, u.x0)) * Math.max(0, Math.min(r.y1, u.y1) - Math.max(r.y0, u.y0)), 0);
      let best = Infinity; for (const p of ns.concat(dn)) { const r = rect(p, it.ws, it.h), a = area(r); if (a < best) { best = a; got = { x: p.x, y: p.y, w: it.ws, short: true, r }; } }
    }
    used.push(got.r); out.push({ x: got.x, y: got.y, w: got.w, short: got.short });
  }
  return out;
}
// R289: VIS LØSNING / LEGG TIL NESTE BIT står der de ikke dekker broen: under (i) ('top') eller nede til venstre over verktøyraden ('low').
// pts: skjermpunkter langs løsningen og bygget; spots: { top, low } som rektangler. Velger plassen med færrest treff ('low' ved likt).
export function lhSpot(pts, spots, m = 12) {
  const hits = (r) => pts.reduce((n, p) => n + (p.x > r.x0 - m && p.x < r.x1 + m && p.y > r.y0 - m && p.y < r.y1 + m ? 1 : 0), 0);
  return hits(spots.low) <= hits(spots.top) ? 'low' : 'top';
}
