// R443 (fra Rune): VINDEBRO. En knute i enden av et tau over en TRINSE kan være en VINSJ (`kind: 'winch'`). Ved PRØV henger veien ned i gapet; vinsjen drar inn tauet til veien ligger på plass, så låses den, og Tiny går over.
// Ren logikk uten tegning og DOM (test_vindebro.mjs). Her finnes klaffene (delene som heises), hengselet og skjøten der veien åpner seg; selve heisingen skjer i build_phys.js (`def.hoist`).
// Én vinsj: veien åpner seg ved kanten lengst unna hjulet. En vinsj på hver side: den åpner seg i en knute mellom de to tauene (to klaffer).

export const WINCH = { price: 2, secs: 2.6, depth: 2.5, maxAng: 1.2, extra: 1.2, extraRate: 0.6, pull: 4, calm: 0.06, tol: 0.04, give: 7, r: 0.42 };   // secs: heisetid, depth: så langt ned klaffen kan henge, extra: så mye ekstra tau vinsjen kan dra inn når tårnet gir etter, tol: så nær kanten spissen må være, give: sekunder før den gir opp
const flat = (n) => Math.abs(n.v) < 0.01, same = (a, b) => Math.abs(a - b) < 0.01;
// en vinsj som står på gulvet utenfor gapet, er skrudd fast der (ellers glir den når tauet strammes)
export function onFloor(G, n) { if (!n || !flat(n)) return false; const us = G.nodes.filter((q) => q.fixed && flat(q)).map((q) => q.u); return us.length > 1 && (n.u < Math.min(...us) - 0.01 || n.u > Math.max(...us) + 0.01); }
const other = (r, id) => (r.a === id ? r.b : r.a);

// paths = tauene over hjul (ropePaths). → { ok, why, leaves: [{ dir, hinge, rods, nodes, paths }], seam } eller null uten vinsj
// why: 'side' (hjulet står rett over festet), 'stuck' (noe annet holder veien fast), 'road' (veien er ikke hel)
export function hoistPlan(G, paths) {
  const by = new Map(G.nodes.map((n) => [n.id, n])), gone = new Set(paths.flatMap((p) => p.ids)), W = [];
  paths.forEach((p, i) => { const a = by.get(p.nodes[0]), b = by.get(p.nodes[p.nodes.length - 1]), wa = a.kind === 'winch', wb = b.kind === 'winch'; if (wa === wb) return; const L = wa ? b : a, w = by.get(wa ? p.nodes[p.nodes.length - 2] : p.nodes[1]); W.push({ i, L, dir: Math.sign(Math.round((L.u - w.u) * 100)), nodes: p.nodes, winch: wa ? a : b }); });
  if (!W.length) return null; const no = (why) => ({ ok: false, why, leaves: [], seam: null }); if (W.some((w) => !w.dir)) return no('side');
  const edge = G.nodes.filter((n) => n.fixed && flat(n)).sort((a, b) => a.u - b.u), eL = edge[0], eR = edge[edge.length - 1]; if (!eL || !eR || eL === eR) return no('road');
  const dirs = [1, -1].filter((d) => W.some((w) => w.dir === d)), rods = G.rods.filter((r) => !gone.has(r.id)), at = (id) => rods.filter((r) => r.a === id || r.b === id);
  // klaffen på den ene siden av skjøten: alt som henger sammen med hengselet uten å gå gjennom et feste eller skjøten
  const leaf = (dir, seam) => {
    const hinge = dir > 0 ? eL : eR, side = (r) => (by.get(other(r, seam.id)).u - seam.u) * dir <= 0.01, start = at(seam.id).filter((r) => side(r) && (seam.fixed ? !same(by.get(other(r, seam.id)).u, seam.u) : true)); if (!start.length) return { why: 'road' };
    const rs = new Set(start), seen = new Set([seam.id]), q = start.map((r) => other(r, seam.id)), fixed = new Set();
    while (q.length) { const id = q.pop(); if (seen.has(id)) continue; seen.add(id); if (by.get(id).fixed) { fixed.add(id); continue; } for (const r of at(id)) { rs.add(r); q.push(other(r, id)); } }
    const mine = W.filter((w) => w.dir === dir); if (!fixed.has(hinge.id)) return { why: 'road' };
    if (fixed.size > 1 || mine.some((w) => !seen.has(w.L.id)) || W.some((w) => (w.winch !== seam && seen.has(w.winch.id)) || w.nodes.slice(1, -1).some((id) => seen.has(id)))) return { why: 'stuck' };
    return { dir, hinge: hinge.id, rods: [...rs].map((r) => r.id), nodes: [...seen].filter((id) => id !== hinge.id && id !== seam.id), paths: mine.map((w) => w.i) };
  };
  if (dirs.length === 1) { const seam = dirs[0] > 0 ? eR : eL, l = leaf(dirs[0], seam); return l.why ? no(l.why) : { ok: true, why: null, leaves: [l], seam: seam.id }; }
  const lo = Math.max(...W.filter((w) => w.dir > 0).map((w) => w.L.u)), hi = Math.min(...W.filter((w) => w.dir < 0).map((w) => w.L.u)), mid = (lo + hi) / 2; let why = 'road'; if (lo > hi + 0.01) return no('stuck');
  for (const s of G.nodes.filter((n) => !n.fixed && flat(n) && n.u >= lo - 0.01 && n.u <= hi + 0.01).sort((a, b) => Math.abs(a.u - mid) - Math.abs(b.u - mid) || a.u - b.u)) {
    const l = leaf(1, s), up = at(s.id).filter((r) => same(by.get(other(r, s.id)).u, s.u)).map((r) => r.id), r = leaf(-1, s); if (l.why || r.why) { why = l.why || r.why; continue; }
    r.rods = r.rods.filter((id) => !up.includes(id)); if (r.rods.some((id) => l.rods.includes(id)) || r.nodes.some((id) => l.nodes.includes(id))) { why = 'stuck'; continue; }
    return { ok: true, why: null, leaves: [l, r], seam: s.id };
  }
  return no(why);
}

// ---------- heisingen (tall til fysikken) ----------
// hvor langt ned klaffen henger (radianer) når spissen er `len` fra hengselet
export const hangAngle = (len) => Math.min(WINCH.maxAng, Math.asin(Math.min(1, WINCH.depth / Math.max(0.1, len))));
// 0..1 av veien opp etter t sekunder: mykt i gang og mykt inn på plass
export const hoistK = (t) => { const x = Math.min(1, Math.max(0, t / WINCH.secs)); return x * x * (3 - 2 * x); };
// ---------- 3D-filmen ----------
// mens broen heises, ser kameraet hele gapet litt ovenfra; når den er på plass, glir det til Tiny. edge = [u0, u1] (kantene av gapet), site = { x, y, z }
export const HOISTCAM = { in: 0.7, out: 1.2, fov: 50, side: 0.32, up: 0.34, pad: 3.4, max: 40 };
export function hoistCam(site, edge, aspect = 0.46) {
  const mid = (site.x || 0) + (edge[0] + edge[1]) / 2, w = Math.abs(edge[1] - edge[0]) + HOISTCAM.pad, dist = Math.min(HOISTCAM.max, Math.max(12, w / 2 / Math.tan(HOISTCAM.fov * Math.PI / 360) / Math.max(0.3, aspect))), y = site.y || 0, z = site.z || 0;
  return { pos: [mid - dist * HOISTCAM.side, y + dist * HOISTCAM.up, z + dist * 0.92], look: [mid, y + 0.4, z], fov: HOISTCAM.fov };
}
const sm = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
// blander filmens kamera (a) med heisekameraet (b): k 0..1
export const mixCam = (a, b, k) => { const e = sm(k), f = (p, q) => p + (q - p) * e; return { ...a, pos: a.pos.map((x, i) => f(x, b.pos[i])), look: a.look.map((x, i) => f(x, b.look[i])), fov: f(a.fov, b.fov) }; };
