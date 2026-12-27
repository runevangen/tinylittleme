// R364 (fra Rune): Dukkehuset: et hus i snitt som viser hvor langt du er kommet. Klart rom lyser, neste rom har gul ramme, resten er mørke.
// R412/R413 (fra Rune): seks rom gjennom ett døgn, tre ekstrarom i kjelleren, og flasken på loftet får én dråpe per rom.
// Ren logikk uten DOM (testes i node: test_dukkehus.mjs). Tegningen og trykkene ligger i dukkehus_view.js, hektene i main.js (målskjermen og hovedmenyen).
import { starCount } from './story.js';
import { isMain, isExtra } from './dag_logic.js';

export const HUS = { cols: 3, x0: 42, y0: 140, w: 99, h: 138, dx: 103.5, dy: 145, walkMs: 1100, lightMs: 700 };

// Rommenes plass: nivå 1 nederst til venstre, så mot høyre og oppover. i = 0..n-1; ekstrarommene ligger i kjelleren (raden under).
export function roomPos(i, n = 6, cellar = false) {
  const rows = Math.ceil(n / HUS.cols), r = cellar ? rows + Math.floor(i / HUS.cols) : rows - 1 - Math.floor(i / HUS.cols), c = i % HUS.cols;
  return { x: HUS.x0 + c * HUS.dx, y: HUS.y0 + r * HUS.dy, w: HUS.w, h: HUS.h };
}

// levels: brettene i hovedløypa ({ id, n }); runs/cleared: tlm.runs og tlm.cleared (samme regel som framgangslinja i whatnow_logic.js);
// done: id-en som nettopp ble klart (tennes og tiny går videre), null fra menyen; next: neste brett etter `done` (null = første rom som ikke er klart); last: siste brett er nettopp klart (avslutningen kommer, ingen neste rom).
export function houseModel({ levels = [], runs = {}, cleared = {}, done = null, next = null, last = false } = {}) {
  const sort = (f) => levels.filter(f).slice().sort((a, b) => a.n - b.n), main = sort(isMain), extra = sort(isExtra);
  const isOn = (l) => l.id === done || !!runs?.[l.id] || cleared?.[l.id] != null;
  const all = main.length > 0 && main.every(isOn), free = main.find((l) => !isOn(l)) || (all && extra.find((l) => !isOn(l))) || null;
  const nx = last ? null : (next && levels.find((l) => l.id === next)) || free;
  const room = (l, i, list) => {
    const on = isOn(l), r = runs?.[l.id], x = isExtra(l);
    return { id: l.id, n: l.n, i: l.n - 1, extra: x, k: i + 1, on, open: x && all, next: !!nx && nx.id === l.id, fresh: l.id === done, stars: on ? (r ? starCount({ crumbs: r.crumbs || 0, total: r.total || 0 }) : 1) : 0, ...roomPos(i, main.length, x) };
  };
  const m = main.map(room), rooms = [...m, ...extra.map(room)], lit = m.filter((r) => r.on).length, from = rooms.find((r) => r.fresh) || null;
  // tiny: står i rommet som ble klart og går til neste; fra menyen står han i neste rom (alt klart: i det siste)
  const to = rooms.find((r) => r.next) || (from && from.extra ? from : m[m.length - 1]) || null;
  // lit/total: dråpene i flasken (bare hovedrommene); drop: et hovedrom ble nettopp klart, så en dråpe faller
  return { rooms, lit, total: m.length, all, extras: extra.length, drop: !!from && !from.extra, next: rooms.find((r) => r.next) || null, from: from || to, to };
}
// hva et trykk på et rom gjør: 'next' (gå dit), 'replay' (spill det igjen; også et åpent ekstrarom) eller null (mørkt rom)
export const roomAction = (r) => (!r ? null : r.next ? 'next' : r.on || r.open ? 'replay' : null);
