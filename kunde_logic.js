// R454 (fra Rune): roboten ved målet er kunden. Den bestiller kort når stedet åpnes, og svarer etter PRØV ut fra det du faktisk bygde, eller peker på det som røk.
// Ren logikk (ingen DOM, kjøres i node: test_kunde.mjs). Boblen er kunde_view.js, koblingen i build.js. Følger valget «Oppdrag i Byggeskolen» (tlm.buildstory).
import { roadRodIds, mainAnchors } from './grid_logic.js';
import { GRID_MAT } from './build_materials.js';

export const KUNDE = { orderMs: 7000, longLen: 3 };   // bestillingen står i 7 s; en støtte på 3 enheter eller mer er «lang»
export const orderKey = (site) => `kunde.o.${site.lab.key}`;
// tiden bestillingen har stått synlig: teller bare bilder spilleren ser (lag på svake telefoner og lasteskjermen spiser den ikke opp)
export const orderStep = (left, dtMs, hidden = false) => (hidden ? left : Math.max(0, left - Math.min(100, Math.max(0, dtMs))));
export const WIN_KEYS = ['more', 'over', 'cable', 'rope', 'steel', 'prop', 'trussSteel', 'truss', 'plain'].map((k) => 'kunde.w.' + k);
export const LOSE_KEYS = ['loose', 'stop', 'ropeCable', 'rope', 'cable', 'longWood', 'prop', 'roadBare', 'road', 'joint'].map((k) => 'kunde.l.' + k);

const isRope = (r) => !!GRID_MAT[r.mat]?.rope;
// stavene som er bygd, delt i vei og resten. Steder uten veilinje (skrå vei): den laveste veien gjennom knutene finnes ikke entydig, så stavene på linja mellom festene regnes som vei.
export function readBuild(B) {
  const G = B?.rg; if (!G) return { road: [], rest: [], node: new Map() };
  const node = new Map(G.nodes.map((n) => [n.id, n])), line = roadRodIds(B), [a, b] = line ? [] : mainAnchors(B.site);
  const at = (u) => a.v + (b.v - a.v) * Math.max(0, Math.min(1, (u - a.u) / ((b.u - a.u) || 1)));
  const on = (r) => { if (line) return line.has(r.id); if (isRope(r)) return false; const p = node.get(r.a), q = node.get(r.b); return !!p && !!q && Math.abs(q.u - p.u) > 1e-3 && [p, q].every((n) => Math.abs(n.v - at(n.u)) < 1.8); };
  const road = [], rest = []; for (const r of G.rods) (on(r) ? road : rest).push(r);
  return { road, rest, node };
}
const len = (r, node) => { const p = node.get(r.a), q = node.get(r.b); return p && q ? Math.hypot(p.u - q.u, p.v - q.v) : 0; };
// står staven under veien? (den laveste enden er under begge endene av veien der den er festet)
function under(r, road, node) {
  const p = node.get(r.a), q = node.get(r.b); if (!p || !q) return false; const lo = p.v < q.v ? p : q, hi = lo === p ? q : p; if (hi.v - lo.v < 1e-3) return false;
  return road.some((d) => d.a === hi.id || d.b === hi.id);
}

// svaret når broen holdt: nevner det som bærer den. more = flere laster igjen på stedet, over = for dyr
export function winReply(B, { more = false, over = false } = {}) {
  if (more) return 'kunde.w.more'; if (over) return 'kunde.w.over';
  const { road, rest, node } = readBuild(B), has = (f) => rest.some(f);
  if (has((r) => r.mat === 'cable')) return 'kunde.w.cable';
  const props = rest.filter((r) => !isRope(r) && under(r, road, node));
  if (props.some((r) => r.mat === 'steel')) return 'kunde.w.steel';
  if (props.length) return 'kunde.w.prop';
  const beams = rest.filter((r) => !isRope(r)).length, steel = rest.some((r) => r.mat === 'steel'), ropes = rest.filter(isRope).length;
  if (ropes && ropes >= beams) return 'kunde.w.rope';
  return beams >= 2 ? (steel ? 'kunde.w.trussSteel' : 'kunde.w.truss') : ropes ? 'kunde.w.rope' : 'kunde.w.plain';
}
// svaret når broen ikke holdt: det første som røk. breaks = [{ id, t, kind }], loose = veien henger ikke i begge fester. Foreslår bare materialer stedet har.
export function loseReply(B, { breaks = [], loose = false, mats = null } = {}) {
  const can = (m) => !mats || mats.includes(m);
  if (loose) return 'kunde.l.loose'; if (!breaks.length) return 'kunde.l.stop';
  const { road, rest, node } = readBuild(B), first = breaks.slice().sort((x, y) => (x.t ?? 0) - (y.t ?? 0))[0], r = [...road, ...rest].find((q) => q.id === first.id);
  if (!r) return 'kunde.l.joint';
  if (road.includes(r)) return rest.length ? 'kunde.l.road' : 'kunde.l.roadBare';
  if (r.mat === 'cable') return 'kunde.l.cable';
  if (isRope(r)) return can('cable') ? 'kunde.l.ropeCable' : 'kunde.l.rope';
  return r.mat === 'wood' && can('steel') && len(r, node) >= KUNDE.longLen ? 'kunde.l.longWood' : 'kunde.l.prop';
}
