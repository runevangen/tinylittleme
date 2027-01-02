// R362: de ni gamle byggestedene (og Hyllebroen og Kjøkkenbroen) som rutenett-steder: mål, budsjett, stjerner og prøvd fasit. Ett sted for dataene.
// Brukes av tools/make_grid_sites.mjs (håndskrevne scener), tools/make_variants.mjs (Nivå 4) og tools/make_round2.mjs (runde 2). Bevis: test_gridsites.mjs.
// Mål i byggeenheter (5 cm). Staver: 0 og 1 er festene, 2.. er `nodes`. Fasiten er alltid billig og i tre; på trappene trengs en støtte ned i gulvet, ellers siger stigen.
const U = 5, r = (x) => Math.round(x * 1e4) / 1e4;
// R452 (fra Rune: «sett alt til likt»): samme styrke på delene overalt, som i Byggeskolen (R451). Ett tall for alle rom.
export const ROAD = { wood: 0.36, steel: 0.062, sup: 0.7, col: { wood: 0.07, rope: 0.12 } };
const row = [[0, 2, 'wood'], [2, 1, 'wood']];
// en skrå stige (45 grader) på 6 enheter, med støtte midt på
const stige = { step: 1.5, anchors: [[-1.75, 0], [4.25, 6]], solution: { name: 'skrå stige av tre med en støtte midt på', nodes: [[1.25, 3], [1.25, 0]], rods: [...row, [3, 2, 'wood']] }, stars: { three: { cost: 9, parts: 4 }, two: { cost: 14, parts: 6 } } };
const skraa = { step: 1.625, anchors: [[-3.25, 0], [3.25, 2]], solution: { name: 'to deler av tre opp til kanten', nodes: [[0, 1.625]], rods: row }, stars: { three: { cost: 5, parts: 3 }, two: { cost: 9, parts: 5 } } };
const flat = { step: 1.75, solution: { name: 'to deler av tre', nodes: [[0, 0]], rods: row }, stars: { three: { cost: 5, parts: 4 }, two: { cost: 8, parts: 6 } } };
// en flat rad holder ikke bilen lenger: et lite tak over veien, med en støtte (eller et tau) ned til midten
const tak = (post, name) => ({ step: 1.75, solution: { name, nodes: [[0, 0], [0, 1.75]], rods: [...row, [0, 3, 'wood'], [1, 3, 'wood'], [3, 2, post]] }, stars: { three: { cost: 9, parts: 5 }, two: { cost: 12, parts: 7 } } });
export const GRID_SITES = {
  'bro/bro1': { ...flat, stage: { loads: ['figure', 'ball'], massK: 1, budget: 14 } },
  'kjokkenbro/kjokken1': { ...tak('wood', 'trekant av tre over veien'), stage: { loads: ['figure', 'car'], massK: 1, budget: 14 } },
  'barnerom/barn1': { ...tak('rope', 'veien hengt i et tau fra en trekant av tre'), extra: [[-3.5, -1.75], [3.5, -1.75]], stage: { loads: ['ball', 'car'], massK: 1.5, budget: 14 } },   // R466 (fra Rune): fester i siden av nattbordet og krakken, under veien. Bilen er ×1,5, så én støtte alene ikke holder
  'kjokken/kjokk1': { ...stige, stage: { loads: ['figure'], massK: 1, budget: 20 } },
  'trapp/trapp1': { ...stige, stage: { loads: ['figure'], massK: 1, budget: 20 } },
  'trapp2/trapp2a': { step: 1.5, anchors: [[-6, 0], [3, 9]], stage: { loads: ['figure'], massK: 2, budget: 32 }, stars: { three: { cost: 18, parts: 8 }, two: { cost: 24, parts: 11 } },
    solution: { name: 'høy stige av tre med to støtter', nodes: [[-3, 3], [0, 6], [-3, 0], [0, 0], [0, 3]], rods: [[0, 2, 'wood'], [2, 3, 'wood'], [3, 1, 'wood'], [4, 2, 'wood'], [5, 6, 'wood'], [6, 3, 'wood'], [2, 6, 'wood']] } },
  'vippe/vippe1': { ...skraa, stage: { loads: ['figure', 'ball'], massK: 1, budget: 14 } },
  'bad2/bad1': { ...skraa, stage: { loads: ['figure', 'robot'], massK: 1, budget: 14 } },
  'vippe2/vippe2a': { step: 1.8125, anchors: [[-3.25, 0], [4, 4]], stage: { loads: ['figure', 'robot'], massK: 1, budget: 16 }, stars: { three: { cost: 7, parts: 3 }, two: { cost: 11, parts: 5 } },
    solution: { name: 'to deler av tre, bratt opp til kanten', nodes: [[0.375, 1.8125]], rods: row } },
  'kontroll/bro1': { step: 1.5, anchors: [[-1.5, 0], [1.5, 0]], stage: { loads: ['figure'], massK: 1, budget: 8 }, stars: { three: { cost: 3, parts: 2 }, two: { cost: 5, parts: 4 } }, solution: { name: 'to korte deler av tre', nodes: [[0, 0]], rods: row } },
  'kontroll/trapp1': { step: 1.5, anchors: [[0.25, 0], [3.25, 3]], stage: { loads: ['figure'], massK: 1, budget: 12 }, stars: { three: { cost: 4, parts: 2 }, two: { cost: 8, parts: 4 } }, solution: { name: 'kort stige av tre', nodes: [[1.75, 1.5]], rods: row } },
};
const clone = (o) => JSON.parse(JSON.stringify(o));
// gjør et byggested i en scene (cm) om til rutenett. `before` = flata i ruta som kommer rett etter bygget (der ruta ikke alt har en flate for bygget)
export function toGridSite(level, site, { before = null } = {}) {
  const d = GRID_SITES[`${level}/${site.id}`]; if (!d) throw new Error(`ingen rutenett-data for ${level}/${site.id}`);
  const s = clone(site), cm = (p) => [r(p[0] * U), r(p[1] * U)];
  delete s.stars; delete s.loads;
  s.grid = { step: r(d.step * U), road: clone(ROAD), ...(d.anchors ? { anchors: d.anchors.map(cm) } : {}), ...(d.extra ? { extra: d.extra.map(cm) } : {}), stars: clone(d.stars), stage: clone(d.stage), solution: { name: d.solution.name, nodes: d.solution.nodes.map(cm), rods: clone(d.solution.rods) } };
  const old = s.ref?.route;
  if (old) {
    let route = old.filter((id) => !/^@(t[23]|r2)$/.test(id)).map((id) => (/^@(t1|r1)$/.test(id) ? '@bro' : id));
    if (!route.includes('@bro')) { const i = route.indexOf(before); if (i < 1) throw new Error(`${level}/${site.id}: fant ikke ${before} i ruta`); route.splice(i, 0, '@bro'); }
    s.ref = { placed: [], links: [], surfaces: [], grid: { nodes: clone(d.solution.nodes), rods: clone(d.solution.rods) }, route };
  } else s.ref = { placed: [], links: [], surfaces: [], grid: { nodes: clone(d.solution.nodes), rods: clone(d.solution.rods) } };
  return s;
}
