// R453 (fra Rune): BROTYPER i Verkstedet: buebro, hengebro, kranbro, fjærbro (Tiny hopper ned på veien: opts.leap i build_phys.js) svingbro (veien dreier rundt søylen i midten før Tiny går: swingAt) og vindebro (en VINSJ heiser veien: def.hoist i build_phys.js). Ren logikk (ingen DOM, ingen three.js, testes i node: test_brotype.mjs).
// Når broen holder hel, ser vi på hva som bærer veien over gapet, og gir ett merke per type og gap. Tegningene bak (i) er ekte løsninger som holder den tyngste sekken.
import { winchLack } from './grid_wheel_logic.js';
const W = 'wood', S = 'steel', K = 'cable', F = 'spring', both = (fn) => [-1, 1].flatMap(fn), E = 0.01;
const road = (h, d) => Array.from({ length: Math.round(2 * h / d) }, (_, i) => [[-h + i * d, 0], [-h + (i + 1) * d, 0], W]);
const tower = (h, d, k, m = W) => [[[k * h, 0], [k * h, d], m], [[k * h, d], [k * h, 2 * d], m], [[k * h, d], [k * (h + d), 0], m], [[k * (h + d), 0], [k * (h + d), d], m], [[k * (h + d), d], [k * h, 2 * d], m], [[k * (h + d), d], [k * h, d], m]];
const arch = (h, d, f, us, m) => [...road(h, d), ...both((k) => us.map((u) => [[k * h, -f], [k * u, 0], m]))];
const hang = (h, d, us, m) => [...road(h, d), ...both((k) => [...tower(h, d, k, m), ...us.map((u) => [[k * h, 2 * d], [k * u, 0], K])])];
// armen til en kran: punkter talt i ruter fra venstre kant
const arm = (h, d, l) => [...road(h, d), ...l.map(([a, b, m]) => [[-h + a[0] * d, a[1] * d], [-h + b[0] * d, b[1] * d], m || S])];

export const BT_IDS = ['bue', 'heng', 'kran', 'fjaer', 'sving', 'vinde'];
// festene i veggen under veien (buen skyver mot dem). De kommer i tillegg til gapets egne.
export const BT_WALL = { verk1: { h: 3.5, v: -1.75 }, verk2: { h: 4.5, v: -2.25 }, verk3: { h: 7, v: -3.5 } };
export const BT_PIVOT = { u: 0, v: -3.5 };   // festet på gulvet midt under gapet: svingbroen står på det
export const wallAnchors = (id) => { const w = BT_WALL[id]; return w ? [...both((k) => [{ u: k * w.h, v: w.v }]), { ...BT_PIVOT }] : []; };   // søylefestet kom sist (v2.536), så eldre lagrede broer passer
// søylen midt i gapet, og armer fra foten av den ut til veien på begge sider
const pivot = (h, d, m, us) => [...road(h, d), [[0, -3.5], [0, 0], m], ...both((k) => us.map((u) => [[0, -3.5], [k * u, 0], m]))];
// to klaffer: tau fra veien over en TRINSE i toppen av hvert tårn og ned til en VINSJ
const draw = (h, d, x, m) => [...road(h, d), ...both((k) => [...tower(h, d, k, m), [[k * x, 0], [k * h, 2 * d], 'rope'], [[k * h, 2 * d], [k * (h + d), 0], 'rope']])];
const drawKinds = (h, d) => both((k) => [[[k * h, 2 * d], 'wheel'], [[k * (h + d), 0], 'winch']]);
export const BT_KINDS = { verk1: { vinde: drawKinds(3.5, 1.75) }, verk2: { vinde: drawKinds(4.5, 2.25) }, verk3: { vinde: drawKinds(7, 1.75) } };   // knutene som er hjul og vinsj
export const BT_SOL = {
  verk1: { bue: arch(3.5, 1.75, 1.75, [1.75], W), heng: hang(3.5, 1.75, [1.75, 0], W), kran: [...road(3.5, 1.75), ...tower(3.5, 1.75, -1, S), ...[-5.25, -1.75, 0, 1.75].map((u) => [[-3.5, 3.5], [u, 0], K])], fjaer: arch(3.5, 1.75, 1.75, [1.75], F), sving: pivot(3.5, 1.75, W, [1.75]), vinde: draw(3.5, 1.75, 1.75, W) },
  verk2: { bue: arch(4.5, 2.25, 2.25, [2.25], S), heng: hang(4.5, 2.25, [2.25, 0], W),
    kran: [...tower(4.5, 2.25, -1, S), ...arm(4.5, 2.25, [[[0, -1], [1, 0]], [[0, 2], [1, 1]], [[0, 1], [1, 1]], [[1, 1], [2, 0]], [[1, 1], [1, 0]], [[1, 1], [2, 1]], [[2, 1], [2, 0]], [[2, 1], [3, 0]]])], fjaer: [...road(4.5, 2.25), ...both((k) => [[[k * 2.25, -3.5], [k * 2.25, 0], F]])], sving: pivot(4.5, 2.25, W, [2.25]), vinde: draw(4.5, 2.25, 2.25, W) },
  verk3: { bue: arch(7, 1.75, 3.5, [5.25, 3.5, 1.75], S), heng: hang(7, 1.75, [5.25, 3.5, 1.75], S),
    kran: arm(7, 1.75, [[[0, 0], [0, 2]], [[-1, 0], [-1, 2]], [[-1, 2], [0, 2]], [[0, 0], [-1, 2]], [[-1, 0], [0, 2]], [[0, 2], [1, 0]], [[0, 2], [2, 2]], [[1, 0], [2, 2]], [[2, 2], [3, 0]], [[2, 2], [4, 2]], [[3, 0], [4, 2]], [[4, 2], [5, 0]], [[4, 2], [6, 0]], [[0, -2], [1, 0]], [[0, -2], [3, 0]]]), fjaer: arch(7, 1.75, 3.5, [5.25, 3.5, 1.75], F), sving: pivot(7, 1.75, S, [1.75, 3.5]), vinde: draw(7, 1.75, 1.75, S) },
};

// det som bærer veien: sammenhengende grupper av staver utenom veien. En gruppe stopper i veien, så to sider aldri blir én bare fordi veien binder dem sammen.
export function holders(G, h) {
  const node = new Map(G.nodes.map((n) => [n.id, n])), flat = (n) => Math.abs(n.v) < E, inRoad = (n) => flat(n) && Math.abs(n.u) < h - E;
  const isRoad = (r) => [r.a, r.b].every((id) => { const n = node.get(id); return n && flat(n) && Math.abs(n.u) <= h + E; }), rest = G.rods.filter((r) => !r.deck && node.get(r.a) && node.get(r.b) && !isRoad(r));
  const up = new Map(), find = (x) => { while (up.get(x) !== x) x = up.get(x); return x; }, at = new Map(); for (const r of rest) up.set(r.id, r.id);
  for (const r of rest) for (const id of [r.a, r.b]) { if (inRoad(node.get(id))) continue; if (at.has(id)) up.set(find(r.id), find(at.get(id))); else at.set(id, r.id); }
  const out = new Map(); for (const r of rest) { const k = find(r.id); if (!out.has(k)) out.set(k, { rods: [], nodes: new Set(), held: new Set() }); const c = out.get(k); c.rods.push(r); for (const id of [r.a, r.b]) { const n = node.get(id); (inRoad(n) ? c.held : c.nodes).add(n); } }
  return [...out.values()].filter((c) => c.held.size).map((c) => ({ rods: c.rods, nodes: [...c.nodes], held: [...c.held], sides: new Set([...c.nodes].filter((n) => Math.abs(n.u) >= h - E).map((n) => Math.sign(n.u))) }));
}
// fjærbro: minst to FJÆR i veien over gapet, og ingenting annet holder den der ute
export function springHeld(G, h) {
  const node = new Map(G.nodes.map((n) => [n.id, n])), flat = (n) => Math.abs(n.v) < E; let n = 0;
  for (const r of G.rods) { const a = node.get(r.a), b = node.get(r.b); if (r.deck || !a || !b || (flat(a) && flat(b) && Math.abs(a.u) <= h + E && Math.abs(b.u) <= h + E)) continue; const out = [a, b].filter((q) => Math.abs(q.u) < h - E); if (!out.length) continue; if (r.mat !== F) return false; if (out.some(flat)) n++; }
  return n >= 2;
}
// svingbro: bare søylen på festet i midten bærer, med armer til begge sider. Ingenting utenom veien rører kantene eller andre fester, ellers kan den ikke dreie
export function swings(G, h) {
  if (G.nodes.some((n) => n.kind)) return false; const mid = (n) => Math.abs(n.u - BT_PIVOT.u) < E && Math.abs(n.v - BT_PIVOT.v) < E, cs = holders(G, h), nodes = cs.flatMap((c) => c.nodes), held = cs.flatMap((c) => c.held);
  return nodes.some(mid) && nodes.every((n) => Math.abs(n.u) < h - E && (!n.fixed || mid(n))) && [-1, 1].every((k) => held.some((n) => n.u * k > E));
}
// ---------- svingen ----------
// Før Tiny går, står veien på tvers, litt løftet. wait: kameraet kommer på plass, turn: den dreier, down: den senkes ned på kantene (sekunder)
export const SWING = { wait: 0.7, turn: 2.3, down: 0.4, lift: 0.5, ang: Math.PI / 2 };
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
export const swingAt = (t) => ({ ang: SWING.ang * (1 - smooth((t - SWING.wait) / SWING.turn)), lift: SWING.lift * (1 - smooth((t - SWING.wait - SWING.turn) / SWING.down)), done: t >= SWING.wait + SWING.turn + SWING.down });
// byggeskjermen ser broen rett fra siden: på tvers er den smal, og den blir bredere mens den dreier
export function swingPose(pose, { ang, lift }) {
  const c = Math.max(0.02, Math.cos(ang)), p = (q) => ({ ...q, u: q.u * c, v: q.v + lift });
  return { ...pose, parts: pose.parts.map((q) => ({ ...q, ...(Number.isFinite(q.u) ? p(q) : {}), ...(q.pts ? { pts: q.pts.map(p) } : {}), ...(q.segs ? { segs: q.segs.map((s) => s.map(p)) } : {}) })), links: (pose.links || []).map((l) => ({ ...l, a: p(l.a), b: p(l.b), ...(l.w ? { w: p(l.w) } : {}), ...(l.path ? { path: l.path.map(p) } : {}) })) };
}
// 'bue' | 'heng' | 'kran' | 'fjaer' | 'sving' | 'vinde' | null
export function typeOf(G, h) {
  if (!G || !h) return null; if (G.nodes.some((n) => n.kind === 'winch' && !winchLack(G, n.id))) return 'vinde'; if (springHeld(G, h)) return 'fjaer'; if (swings(G, h)) return 'sving'; const cs = holders(G, h); if (!cs.length || cs.some((c) => !c.sides.size)) return null;
  const nodes = cs.flatMap((c) => c.nodes), held = [...new Set(cs.flatMap((c) => c.held))], rods = cs.flatMap((c) => c.rods), sides = new Set(cs.flatMap((c) => [...c.sides])), soft = (r) => r.mat === 'rope' || r.mat === K, out = (n) => Math.abs(n.u) < h - E;
  // kran: alt som bærer, står på én side, rager over veien og når minst midten
  if (sides.size === 1) { const k = [...sides][0]; return held.length >= 2 && nodes.some((n) => n.v > E) && held.some((n) => n.u * k <= E) ? 'kran' : null; }
  // bue: stive støtter fra veggen på begge sider, alt under veien, ingen søyle fra bunnen
  if (!rods.some((r) => soft(r) || r.mat === F) && nodes.every((n) => n.v < E && !(out(n) && n.v < -E)) && [-1, 1].every((k) => cs.some((c) => c.sides.has(k) && c.nodes.some((n) => n.v < -E)))) return 'bue';
  // heng: bare TAU og KABEL ute over gapet, fra begge sider (en VINSJ er en vindebro, ikke en hengebro)
  const id = new Map(G.nodes.map((n) => [n.id, n])); if (held.length >= 2 && !G.nodes.some((n) => n.kind === 'winch') && rods.every((r) => soft(r) || ![r.a, r.b].some((x) => out(id.get(x))))) return 'heng';
  return null;
}

// ---------- merkene: { verk1: ['bue'], … } ----------
export const cleanTypes = (o) => Object.fromEntries(Object.keys(BT_WALL).map((g) => [g, BT_IDS.filter((t) => Array.isArray(o?.[g]) && o[g].includes(t))]));
// gir { types, isNew }
export function addType(types, gap, t) { const c = cleanTypes(types); if (!c[gap] || !BT_IDS.includes(t) || c[gap].includes(t)) return { types: c, isNew: false }; c[gap] = BT_IDS.filter((x) => x === t || c[gap].includes(x)); return { types: c, isNew: true }; }

// ---------- tegningene ----------
const COL = { wood: '#e0a75a', steel: '#9fc0da', rope: '#f1e2b8', cable: '#ff9d6e', spring: '#ff8f4a' };
const zig = (x1, y1, x2, y2) => { const L = Math.hypot(x2 - x1, y2 - y1) || 1, n = Math.max(4, Math.round(L / 2.4)), px = -(y2 - y1) / L * 2, py = (x2 - x1) / L * 2, f = (x) => Math.round(x * 10) / 10; return 'M' + Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = i && i < n ? (i % 2 ? 1 : -1) : 0; return `${f(x1 + (x2 - x1) * t + px * s)} ${f(y1 + (y2 - y1) * t + py * s)}`; }).join('L'); };   // en fjær tegnes i sikksakk
export function typeSvg(gap, t, w = 78, hh = 42) {
  const sol = BT_SOL[gap]?.[t], wall = BT_WALL[gap]; if (!sol) return ''; const h = wall.h, k = w / (2 * h * 1.62), top = Math.max(...sol.flatMap(([a, b]) => [a[1], b[1]])), y0 = (hh + (top + wall.v) * k) / 2, f = (x) => Math.round(x * 10) / 10, X = (u) => f(w / 2 + u * k), Y = (v) => f(y0 - v * k);
  const edge = both((s) => [`<rect x="${s < 0 ? 0 : X(h)}" y="${Y(0)}" width="${f(w / 2 - h * k)}" height="${f(hh - Y(0))}" fill="#5b6478"/>`]).join('');
  return `<svg viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" fill="none" stroke-linecap="round" aria-hidden="true">${edge}${sol.map(([a, b, m]) => `<path d="${m === F ? zig(X(a[0]), Y(a[1]), X(b[0]), Y(b[1])) : `M${X(a[0])} ${Y(a[1])}L${X(b[0])} ${Y(b[1])}`}" stroke="${COL[m]}" stroke-width="${!a[1] && !b[1] ? 3.4 : 1.8}"/>`).join('')}${(BT_KINDS[gap][t] || []).map(([p, q]) => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${q === 'winch' ? 2.6 : 2.2}" fill="${q === 'winch' ? '#3df0b0' : '#fff'}"/>`).join('')}</svg>`;
}
export const typesHtml = (gap, got, T) => `<b class="bth">${T('brot.head', { n: got.length, total: BT_IDS.length })}</b><span class="btl">${BT_IDS.map((t) => `<span class="btr">${typeSvg(gap, t)}<span><b>${got.includes(t) ? '★' : '☆'} ${T('brot.name.' + t)}</b><small>${T('brot.say.' + t)}</small></span></span>`).join('')}</span>`;
export const btCss = () => `
#bld .litebub .bth{display:block;margin:10px 0 6px;color:#fff}
#bld .litebub .btl{display:flex;flex-direction:column;gap:6px}
#bld .litebub .btr{display:flex;align-items:center;gap:10px}
#bld .litebub .btr svg{flex:0 0 78px;border-radius:8px;background:#26324d}
#bld .litebub .btr small{display:block;font:600 13px/1.25 system-ui;color:#cfe0ff}
@media (orientation:portrait) and (max-height:760px){#bld .litebub .bth{margin:6px 0 4px}#bld .litebub .btl{gap:2px}#bld .litebub .btr svg{flex-basis:60px;width:60px;height:32px}#bld .litebub .btr,#bld .litebub .btr small{line-height:1.15}}
@media (orientation:landscape) and (max-height:520px){#bld .litebub:has(.btl){max-width:min(486px,64vw)}#bld .litebub .btl{flex-direction:row}#bld .litebub .btr{flex:1 1 0;flex-direction:column;align-items:flex-start;gap:2px;min-width:0}#bld .litebub .btr svg{flex:none;width:68px;height:37px}#bld .litebub .btr small{display:none}}
`;
