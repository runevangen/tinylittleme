// R441 (fra Rune): TRINSE og LODD i byggeskjermen. En knute kan gjøres til et hjul (`kind: 'wheel'`) eller få et lodd hengende i seg (`kind: 'load'`).
// Ren logikk uten tegning og DOM (test_trinse.mjs). B.placed og B.links er som før (kostnad, hjelp og lagring av stavene er uendret); bare prøven (simDef) får vite om hjul og lodd.
// Hjulet må sitte fast i broen: knuten har en stiv stav, eller er et feste. Tauet går fra den ene enden, over ett eller flere hjul, til den andre, og er like langt hele tiden.
import { GRID_MAT, rodType } from './build_materials.js';
import { hoistPlan, onFloor, WINCH } from './grid_winch_logic.js';   // R443: vinsj og vindebro

export const WHEEL = { r: 0.34, price: 1, loadPrice: 2, size: 1.5, mass: 1, maxRopes: 2 };   // r: hjulets radius, size: loddets side, mass: per kule (brettets enheter; delen «weight»)
export const KINDS = ['wheel', 'load', 'winch'];   // rekkefølgen er lagret i koden til en bro: nye legges bakerst
export const cleanKind = (k) => (KINDS.includes(k) ? k : null);
const isRope = (r) => r.mat === 'rope' || r.mat === 'cable', isStiff = (r) => !GRID_MAT[r.mat]?.rope;
const at = (G, id) => G.rods.filter((r) => r.a === id || r.b === id), other = (r, id) => (r.a === id ? r.b : r.a);
export const ropesAt = (G, id) => at(G, id).filter(isRope);
export const kindsOn = (site) => !!site?.grid?.kinds;   // stedet har TRINSE og LODD (Verkstedet)
export const hasKinds = (G) => !!G?.nodes?.some((n) => n.kind);

// hva mangler for at hjulet skal virke? null = ingenting ('ropes': to tau, 'hold': noe stivt å sitte i, 'end': begge ender av tauet festet, 'loop': tauet går i ring)
const holds = (G, n) => n.fixed || at(G, n.id).some(isStiff);
const wheelOk = (G, n) => n.kind === 'wheel' && ropesAt(G, n.id).length === WHEEL.maxRopes && holds(G, n);
// tauene som går over hjul: [{ ids: [stavene], nodes: [knutene fra ende til ende] }]. Bare de som virker; alt annet er vanlige knuter
export function ropePaths(G) {
  const out = [], used = new Set(), byId = new Map(G.nodes.map((n) => [n.id, n]));
  for (const w of G.nodes) {
    if (!wheelOk(G, w) || used.has(w.id)) continue; const nodes = [w.id], ids = []; let loop = false;
    for (const side of [0, 1]) {
      let r = ropesAt(G, w.id)[side], cur = w.id;
      while (r) {
        const nx = other(r, cur); side ? (ids.push(r.id), nodes.push(nx)) : (ids.unshift(r.id), nodes.unshift(nx));
        if (nx === w.id) { loop = true; break; } const n = byId.get(nx); if (!n || !wheelOk(G, n)) break; used.add(nx); cur = nx; r = ropesAt(G, nx).find((q) => q !== r);
      }
      if (loop) break;
    }
    used.add(w.id); if (loop) continue;
    const ends = [nodes[0], nodes[nodes.length - 1]], tied = (id) => { const n = byId.get(id); return !!n && (n.fixed || n.kind === 'load' || (n.kind === 'winch' && onFloor(G, n)) || at(G, id).some((r) => !ids.includes(r.id))); }, winch = ends.some((id) => byId.get(id)?.kind === 'winch');
    if (ends[0] !== ends[1] && ends.every(tied) && (winch || !ends.every((id) => byId.get(id).fixed))) out.push({ ids, nodes });
  }
  return out;
}
export function wheelLack(G, id) {
  const n = G.nodes.find((q) => q.id === id); if (!n) return 'ropes'; if (ropesAt(G, id).length !== WHEEL.maxRopes) return 'ropes'; if (!holds(G, n)) return 'hold';
  return ropePaths({ ...G, nodes: G.nodes.map((q) => (q === n ? { ...q, kind: 'wheel' } : q)) }).some((p) => p.nodes.includes(id)) ? null : 'end';
}
// R443: hva mangler for at vinsjen skal virke? null = ingenting ('rope': ett tau som går over en trinse, 'hold': noe stivt å sitte i, ellers se hoistPlan)
export function winchLack(G, id) {
  const n = G.nodes.find((q) => q.id === id); if (!n || ropesAt(G, id).length !== 1) return 'rope'; if (!holds(G, n) && !onFloor(G, n)) return 'hold';
  const g = { ...G, nodes: G.nodes.map((q) => (q === n ? { ...q, kind: 'winch' } : q)) }, ps = ropePaths(g); if (!ps.some((p) => p.nodes[0] === id || p.nodes[p.nodes.length - 1] === id)) return 'rope';
  const h = hoistPlan(g, ps); return !h ? 'rope' : h.ok ? null : h.why;
}
export const wheelWorks = (G, id) => ropePaths(G).some((p) => p.nodes.slice(1, -1).includes(id));
const canWinch = (G, id) => { const rs = ropesAt(G, id); return rs.length === 1 && G.nodes.find((n) => n.id === other(rs[0], id))?.kind === 'wheel'; };
// knappene for en valgt knute: null = vises ikke. Hjul der det er tau; lodd i alle knuter som ikke er fester og ikke ligger i den faste veien
export function kindChoices(site, G, id) {
  const n = kindsOn(site) && G ? G.nodes.find((q) => q.id === id) : null; if (!n) return null; const rope = ropesAt(G, id).length > 0;
  return { now: n.kind || null, wheel: (rope && !canWinch(G, id)) || n.kind === 'wheel', load: !n.fixed && !n.deck && (at(G, id).length > 0 || n.kind === 'load'), winch: n.kind !== 'wheel' && (n.kind === 'winch' || canWinch(G, id)) };   // VINSJ vises først når tauet går over en trinse
}
export const kindCost = (G) => { let cost = 0, parts = 0; for (const n of G?.nodes || []) if (n.kind) { cost += n.kind === 'wheel' ? WHEEL.price : n.kind === 'winch' ? WINCH.price : WHEEL.loadPrice; parts++; } return { cost, parts }; };

export const loadId = (nodeId) => 'lo_' + nodeId;
export const isLoadId = (id) => /^lo_/.test(String(id || ''));
// gjør definisjonen til fysikken om: tau over hjul blir ett tau, og loddene blir egne deler. links = koblingene fra derive()
export function wheelDef(G, def) {
  if (!hasKinds(G)) return def;
  const byId = new Map(G.nodes.map((n) => [n.id, n])), paths = ropePaths(G), gone = new Set(paths.flatMap((p) => p.ids)), order = new Map(G.rods.map((r, i) => [r.id, i]));
  const len = (r) => { const a = byId.get(r.a), b = byId.get(r.b); return Math.hypot(a.u - b.u, a.v - b.v); }, local = (r, id) => ({ x: (id === r.a ? -1 : 1) * len(r) / 2, y: 0 });
  const left = (id) => at(G, id).filter((r) => !gone.has(r.id)).sort((x, y) => (isStiff(y) ? 1 : 0) - (isStiff(x) ? 1 : 0) || order.get(x.id) - order.get(y.id));
  const placed = def.placed.filter((p) => !gone.has(p.id)), extra = [], noCollide = def.noCollide.filter(([a, b]) => !gone.has(a) && !gone.has(b));
  let links = def.links.filter((l) => !gone.has(l.a) && !gone.has(l.b)), k = 1;
  // knuter der en stav er tatt ut: koblingene lages på nytt mellom dem som er igjen (den som ble borte kan ha holdt knuten sammen)
  for (const id of new Set(paths.flatMap((p) => p.nodes))) {
    const n = byId.get(id), rs = left(id); if (n.fixed || rs.length < 2) continue; const ids = new Set(rs.map((r) => r.id)), here = (l) => l.kind === 'hinge' && ids.has(l.a) && ids.has(l.b) && same2(l, rs, id, local);
    const k0 = Math.max(1, ...def.links.filter((l) => ids.has(l.a) && ids.has(l.b)).map((l) => l.k || 1)); links = links.filter((l) => !here(l));
    for (let i = 1; i < rs.length; i++) extra.push({ id: 'hw' + k++, kind: 'hinge', a: rs[0].id, la: local(rs[0], id), b: rs[i].id, lb: local(rs[i], id), g: null, free: true, k: k0 });
  }
  // R443: vindebro. Skjøten løsnes (koblingene der får `lock` og virker først når broen er på plass), og fysikken får vite hva som heises
  const plan = hoistPlan(G, paths), hoist = plan?.ok ? { leaves: [] } : null;
  if (hoist) {
    const s = byId.get(plan.seam), of = plan.leaves.map((l) => new Set(l.rods));
    if (s.fixed) links = links.map((l) => (l.kind === 'hinge' && !l.b && of[0].has(l.a) && Math.abs(l.g.u - s.u) < 0.01 && Math.abs(l.g.v - s.v) < 0.01 ? { ...l, lock: true } : l));
    else {
      const rs = left(s.id), ids = new Set(rs.map((r) => r.id)), here = (l) => l.kind === 'hinge' && ids.has(l.a) && ids.has(l.b) && same2(l, rs, s.id, local), k0 = Math.max(1, ...[...links, ...extra].filter((l) => ids.has(l.a) && ids.has(l.b)).map((l) => l.k || 1));
      links = links.filter((l) => !here(l)); for (let i = extra.length - 1; i >= 0; i--) if (extra[i].b && here(extra[i])) extra.splice(i, 1);
      const parts = of.map((o) => rs.filter((r) => o.has(r.id))), join = (a, b, lock) => extra.push({ id: 'hw' + k++, kind: 'hinge', a: a.id, la: local(a, s.id), b: b.id, lb: local(b, s.id), g: null, free: true, k: k0, ...(lock ? { lock: true } : {}) });
      for (const p of parts) for (let i = 1; i < p.length; i++) join(p[0], p[i]); join(parts[0][0], parts[1][0], true);
    }
    for (const l of plan.leaves) { const h = byId.get(l.hinge); hoist.leaves.push({ dir: l.dir, hinge: { u: h.u, v: h.v }, seam: { u: s.u, v: s.v }, ids: [...l.rods, ...l.nodes.filter((id) => byId.get(id).kind === 'load').map(loadId)], paths: l.paths.map((i) => 'tr' + (i + 1)) }); }
  }
  // en vinsj på gulvet er skrudd fast, og det samme er stavene som møtes i den: da står tårnet støtt
  if (hoist) for (const n of G.nodes) if (n.kind === 'winch' && !n.fixed && onFloor(G, n)) for (const r of left(n.id)) if (isStiff(r)) extra.push({ id: 'hg' + k++, kind: 'hinge', a: r.id, la: local(r, n.id), b: null, lb: null, g: { u: n.u, v: n.v }, free: true, k: 3, rock: true });
  const H = WHEEL.size;
  for (const n of G.nodes) if (n.kind === 'load') {
    const id = loadId(n.id), rs = left(n.id), tied = rs.length || paths.some((p) => p.nodes[0] === n.id || p.nodes[p.nodes.length - 1] === n.id); if (!tied) continue;
    placed.push({ id, type: 'weight', u: n.u, v: n.v - H / 2, rot: 0, m: WHEEL.mass }); for (const r of at(G, n.id)) if (!gone.has(r.id)) noCollide.push([r.id, id]);
    if (rs.length) extra.push({ id: 'hl' + k++, kind: 'hinge', a: rs[0].id, la: local(rs[0], n.id), b: id, lb: { x: 0, y: H / 2 }, g: null, free: true, k: 3 });
  }
  const point = (id, i) => { const lf = hoist && id === plan.seam ? plan.leaves.find((l) => l.paths.includes(i)) : null, n = byId.get(id), r = left(id).find((q) => !lf || lf.rods.includes(q.id)); return (n.fixed && !lf) || (n.kind === 'winch' && onFloor(G, n)) ? { g: { u: n.u, v: n.v } } : r ? { b: r.id, l: local(r, id) } : { b: loadId(id), l: { x: 0, y: H / 2 }, whole: true }; };
  paths.forEach((p, i) => { const mats = p.ids.map((q) => G.rods.find((r) => r.id === q).mat), pts = p.nodes.map((id) => point(id, i)), b0 = pts.find((q) => q.b); if (!b0) return; extra.push({ id: 'tr' + (i + 1), kind: 'pulley', a: b0.b, la: b0.l, b: null, lb: null, g: null, free: true, path: pts, ...(p.nodes.some((id) => byId.get(id).kind === 'winch') ? { winch: [0, p.nodes.length - 1].filter((j) => byId.get(p.nodes[j]).kind === 'winch') } : {}), type: rodType(mats.includes('rope') ? 'rope' : 'cable', 1) }); });
  const loads = placed.filter((p) => isLoadId(p.id)).map((p) => p.id);
  return { ...def, placed, links: [...links, ...extra], noCollide, ...(hoist ? { hoist } : {}), ...(loads.length ? { loadPass: [...(def.loadPass || []), ...loads] } : {}), ...(def.loadPass ? { loadPass: [...def.loadPass.filter((id) => !gone.has(id)), ...loads] } : {}) };
}
// kobler denne koblingen to staver i akkurat denne knuten? (to staver kan bare møtes i én knute, men en stav har to ender)
const same2 = (l, rs, id, local) => { const r = rs.find((q) => q.id === l.a), p = local(r, id); return Math.sign(l.la.x) === Math.sign(p.x); };

// ---------- tegning ----------
// tauet som streker mellom hjulene: pts = endene og hjulene (skjermpunkter eller brettets enheter), r = hjulradius. Tauet ligger på utsiden av svingen.
// → { segs: [[p, q], …], arcs: [{ c, a0, a1, ccw }] } (én bue per hjul)
export function ropeLine(pts, r) {
  const n = pts.length, side = pts.map((p, i) => { if (i === 0 || i === n - 1) return 0; const a = pts[i - 1], b = pts[i + 1], c = (p.x - a.x) * (b.y - p.y) - (p.y - a.y) * (b.x - p.x); return c > 0 ? 1 : -1; });
  const segs = []; for (let i = 0; i + 1 < n; i++) { const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = dy / L * r, ny = -dx / L * r; segs.push([{ x: a.x + nx * side[i], y: a.y + ny * side[i] }, { x: b.x + nx * side[i + 1], y: b.y + ny * side[i + 1] }]); }
  const arcs = []; for (let i = 1; i < n - 1; i++) { const c = pts[i], p = segs[i - 1][1], q = segs[i][0]; arcs.push({ c, a0: Math.atan2(p.y - c.y, p.x - c.x), a1: Math.atan2(q.y - c.y, q.x - c.x), ccw: side[i] < 0 }); }
  return { segs, arcs };
}

// ---------- i rommet ----------
// tauene over hjul slik de står når broen har satt seg: def = simDef(B), placed = delene der de endte. → [{ id, pts: [{ u, v }] }]
export function settledRopes(def, placed) {
  const by = new Map(placed.map((p) => [p.id, p])), out = [];
  for (const l of def.links) if (l.path) { const pts = l.path.map((q) => { if (!q.b) return { u: q.g.u, v: q.g.v }; const p = by.get(q.b); if (!p) return null; const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0); return { u: p.u + q.l.x * c - q.l.y * s, v: p.v + q.l.x * s + q.l.y * c }; }); if (pts.every(Boolean)) out.push({ id: l.id, pts, ...(l.winch ? { winch: l.winch } : {}) }); }
  return out;
}
// tauet som korte, rette biter rundt hjulene: [{ u, v, a (vinkel), len }]
export function ropeBits(pts, r = WHEEL.r, n = 4) {
  const L = ropeLine(pts.map((p) => ({ x: p.u, y: p.v })), r), out = [], add = (a, b) => { const len = Math.hypot(b.x - a.x, b.y - a.y); if (len > 1e-4) out.push({ u: (a.x + b.x) / 2, v: (a.y + b.y) / 2, a: Math.atan2(b.y - a.y, b.x - a.x), len }); };
  for (const [a, b] of L.segs) add(a, b);
  for (const c of L.arcs) { let d = c.a1 - c.a0; const T = Math.PI * 2; if (c.ccw) while (d > 0) d -= T; else while (d < 0) d += T; if (Math.abs(d) > Math.PI * 1.5) d -= Math.sign(d) * T; const at = (k) => ({ x: c.c.x + r * Math.cos(c.a0 + d * k), y: c.c.y + r * Math.sin(c.a0 + d * k) }); for (let i = 0; i < n; i++) add(at(i / n), at((i + 1) / n)); }
  return out;
}
