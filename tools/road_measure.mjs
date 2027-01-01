// R451: hva tåler hvert sted med lik plankestyrke (site.grid.road, som Verkstedet)? Fasiten og de rette radene (2, 3 og 4 deler), i tre og stål. node tools/road_measure.mjs [lab4 …]
import { labSites, withGrid, buildSpec, maxLoad, G, GS } from './lab_measure.mjs';
const road = { wood: 0.36, steel: 0.062, sup: 0.7 }, L = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 10, 12, 14, 17, 20, 25, 30], only = process.argv.slice(2);
const row = (s, n, m) => { const [a, b] = G.mainAnchors(s), ns = []; for (let i = 1; i < n; i++) ns.push([+(a.u + (b.u - a.u) * i / n).toFixed(4), +(a.v + (b.v - a.v) * i / n).toFixed(4)]); const ch = [0, ...ns.map((_, i) => i + 2), 1]; return { nodes: ns, rods: ch.slice(1).map((c, i) => [ch[i], c, m]) }; };
for (const s0 of labSites()) { if (only.length && !only.includes(s0.id)) continue; const st = GS.stageIn(GS.stageOf(s0), true), out = [];
  for (const r of [null, road]) { const s = withGrid(s0, r ? { road: r, mats: [...new Set([...(s0.grid.mats || ['wood', 'steel', 'rope']), 'steel'])] } : { mats: [...new Set([...(s0.grid.mats || ['wood', 'steel', 'rope']), 'steel'])] });
    const t = (sp) => { try { return maxLoad(s, buildSpec(s, sp), 'bro', st.loads, L); } catch (e) { return '-'; } };
    const best = (m) => s.grid.roadTo ? '-' : Math.max(...[2, 3, 4].map((n) => t(row(s, n, m))).filter((x) => x !== '-'), -1);
    out.push(`${r ? 'ny' : 'nå'}: fasit ${t(s0.grid.solution)} rad tre ${best('wood')} rad stål ${best('steel')}`); }
  console.log(s0.id, s0.lab.key, 'last', st.massK, '|', out.join(' | ')); }
