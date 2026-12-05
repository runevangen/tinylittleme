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
export const hintAvailable = ({ on = true, lab = false, site = null, fails = 0, sim = false } = {}) => !!on && !!lab && !sim && fails >= LABHINT.failsAt && !!solutionOf(site);
export const hintShown = ({ toggled = false, ...rest } = {}) => !!toggled && hintAvailable(rest);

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
export const KEYS = ['lab.hint.show', 'lab.hint.hide', 'lab.hint.note'];
