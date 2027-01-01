// Byggesteder med rutenett for rommene: påkrevd bygg i Nivå 5–9 (R140, R141) og «Nye gap» fra Byggeskolen (R428). Bevis: test_boardfasit.mjs, test_buildreq4.mjs, test_badebro.mjs, test_gaps.mjs.
import fs from 'node:fs';
const clone = (o) => JSON.parse(JSON.stringify(o));
// 40 cm med stål, tre og tau: oppdraget som bare et fagverk bærer (målt på den gamle Badebroen, R119). Brukes nå av Nivå 5 (Barnerommet, `barn2`).
export const TRUSS40 = {"grid": {"step": 10, "stars": {"three": {"cost": 19, "parts": 8}, "two": {"cost": 26, "parts": 13}}, "stage": {"loads": ["ball", "figure", "robot", "car"], "massK": 28, "budget": 30}, "solution": {"name": "fagverk: stål i veien, tre i toppen, tau i stolpene", "nodes": [[-10, 0], [0, 0], [10, 0], [-10, 10], [0, 10], [10, 10]], "rods": [[0, 2, "steel"], [2, 3, "steel"], [3, 4, "steel"], [4, 1, "steel"], [5, 6, "wood"], [6, 7, "wood"], [0, 5, "wood"], [1, 7, "wood"], [2, 5, "rope"], [3, 6, "rope"], [4, 7, "rope"], [5, 3, "wood"], [7, 3, "wood"]]}}, "ref": {"nodes": [[-2, 0], [0, 0], [2, 0], [-2, 2], [0, 2], [2, 2]], "rods": [[0, 2, "steel"], [2, 3, "steel"], [3, 4, "steel"], [4, 1, "steel"], [5, 6, "wood"], [6, 7, "wood"], [0, 5, "wood"], [1, 7, "wood"], [2, 5, "rope"], [3, 6, "rope"], [4, 7, "rope"], [5, 3, "wood"], [7, 3, "wood"]]}, "best": {"nodes": [[-2, 0], [0, 0], [2, 0], [-2, 2], [0, 2], [2, 2]], "rods": [[0, 2, "steel"], [2, 3, "steel"], [3, 4, "steel"], [4, 1, "steel"], [1, 7, "wood"], [4, 7, "rope"], [7, 3, "wood"]]}};

// R428 (fra Rune): «Nye gap» fra Byggeskolen (sted 17–21) inn i rommene. Kilden er skolens scene slik den var i v2.526 (tools/ref/bygglab_rom.scene.json): R451 ga skolen lik styrke og nye laster, og rommene følger etter i R452. Da pekes kilden tilbake til ../scenes/bygglab.scene.json.
// idea = stedets nøkkel (oy, stang, taarn, enside, skjev). mirror: Tiny kommer fra høyre i rommet (walkDir -1), så «din side» er til høyre. Stedene har egne id-er: gamle broer og stjerner (stue1, leke1 …) hører til de gamle gapene og leses ikke.
export function gapSite({ id, idea, label, at, y, route, mirror = false }) {
  const all = JSON.parse(fs.readFileSync(new URL('./ref/bygglab_rom.scene.json', import.meta.url), 'utf8')).build.sites, src = all.find((s) => s.lab.key === idea); if (!src) throw new Error(`gapet ${idea} finnes ikke i Byggeskolen`);
  const s = clone(src), g = s.grid, f = ([u, v]) => [mirror ? -u || 0 : u, v], U = 5;
  if (mirror) { for (const k of ['anchors', 'extra']) if (g[k]) g[k] = g[k].map(f); if (g.roadTo) g.roadTo = f(g.roadTo); g.solution.nodes = g.solution.nodes.map(f); }
  g.idea = idea;
  return { id, label, at, y, w: s.w, h: s.h, d: s.d, anchors: s.anchors, deck: s.deck, start: s.start, goal: s.goal, ...(s.drop ? { drop: y } : {}), ...(mirror ? { walkDir: -1 } : {}), grid: g,
    ref: { placed: [], links: [], surfaces: [], grid: { nodes: g.solution.nodes.map((n) => n.map((q) => q / U)), rods: clone(g.solution.rods) }, route } };
}
// pynt bak byggeplanet som viser hvor de høye festene sitter (samme som i Byggeskolen). at = gapets midte (cm), y = toppen av flatene
export function gapDecor(idea, [xc, zc], y, side = 1) {
  const o = (id, x0, x1, y0, y1, color, material, zf = -13) => ({ id, kind: 'box', material, color, box: [xc + Math.min(x0 * side, x1 * side), xc + Math.max(x0 * side, x1 * side), y0, y1, zc - 16, zc + zf], confidence: 1, photos: [], decor: true });
  const arm = (id, x, v, color, material) => o(id, x - 1.5, x + 1.5, y + v - 1, y + v + 1, color, material, 11);   // R429: arm fra stolpen eller stangen ut over hele broen, så tauet henger i noe
  if (idea === 'stang') return [o('gap_stang', -45, 45, y + 29, y + 31, '#aab4bd', 'metal'), o('gap_stang_v', -45, -43, y, y + 29, '#aab4bd', 'metal'), o('gap_stang_h', 43, 45, y, y + 29, '#aab4bd', 'metal'), arm('gap_arm', 0, 30, '#aab4bd', 'metal')];
  if (idea === 'enside') return [o('gap_stolpe', -23, -20, y, y + 21, '#6b5338', 'wood'), o('gap_knekt', -23, -20, y - 12, y - 2, '#6b5338', 'wood', 11), arm('gap_arm', -20.5, 20, '#6b5338', 'wood')];
  if (idea === 'skjev') return [o('gap_stolpe', 20, 23, y, y + 21, '#8a5620', 'wood'), arm('gap_arm', 20.5, 20, '#8a5620', 'wood'), o('gap_knekt', -23, -20, y - 12, y - 2, '#8a5620', 'wood', 11)];
  return [];
}
