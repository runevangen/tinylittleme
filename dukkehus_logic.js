// R364 (fra Rune): Dukkehuset: et hus i snitt med ni rom som viser hvor langt du er kommet. Klart rom lyser med stjernene, neste rom har gul ramme, resten er mørke, motgiften står på loftet.
// Ren logikk uten DOM (testes i node: test_dukkehus.mjs). Tegningen og trykkene ligger i dukkehus_view.js, hektene i main.js (målskjermen og hovedmenyen).
import { starCount } from './story.js';

export const HUS = { cols: 3, x0: 42, y0: 140, w: 99, h: 138, dx: 103.5, dy: 145, walkMs: 1100, lightMs: 700 };

// Rommenes plass: nivå 1 nederst til venstre, så mot høyre og oppover. i = 0..n-1.
export function roomPos(i, n = 9) {
  const rows = Math.ceil(n / HUS.cols), r = rows - 1 - Math.floor(i / HUS.cols), c = i % HUS.cols;
  return { x: HUS.x0 + c * HUS.dx, y: HUS.y0 + r * HUS.dy, w: HUS.w, h: HUS.h };
}

// levels: brettene i hovedløypa ({ id, n }); runs/cleared: tlm.runs og tlm.cleared (samme regel som framgangslinja i whatnow_logic.js);
// done: id-en som nettopp ble klart (tennes og tiny går videre), null fra menyen; next: neste brett etter `done` (null = første rom som ikke er klart); last: siste brett er nettopp klart (avslutningen kommer, ingen neste rom).
export function houseModel({ levels = [], runs = {}, cleared = {}, done = null, next = null, last = false } = {}) {
  const list = levels.filter((l) => Number.isFinite(l.n)).slice().sort((a, b) => a.n - b.n);
  const isOn = (l) => l.id === done || !!runs?.[l.id] || cleared?.[l.id] != null;
  const free = list.find((l) => !isOn(l)) || null, nx = last ? null : (next && list.find((l) => l.id === next)) || free;
  const rooms = list.map((l, i) => {
    const on = isOn(l), r = runs?.[l.id];
    return { id: l.id, n: l.n, i, on, next: !!nx && nx.id === l.id, fresh: l.id === done, stars: on ? (r ? starCount({ crumbs: r.crumbs || 0, total: r.total || 0 }) : 1) : 0, ...roomPos(i, list.length) };
  });
  const lit = rooms.filter((r) => r.on).length, from = rooms.find((r) => r.fresh) || null;
  // tiny: står i rommet som ble klart og går til neste; fra menyen står han i neste rom (alt klart: i det siste)
  const to = rooms.find((r) => r.next) || rooms[rooms.length - 1] || null;
  return { rooms, lit, total: rooms.length, all: rooms.length > 0 && lit === rooms.length, next: rooms.find((r) => r.next) || null, from: from || to, to };
}
// hva et trykk på et rom gjør: 'next' (gå dit), 'replay' (spill det igjen) eller null (mørkt rom)
export const roomAction = (r) => (!r ? null : r.next ? 'next' : r.on ? 'replay' : null);
