// R431 (fra Rune): løs ende: vei som bare henger i én knute, vipper ned med en gang broen prøves. Byggeskjermen tegner den stiplet og på skrå, så den ikke ser ferdig ut.
// Ren logikk (ingen DOM, ingen three.js; node test_loose_end.mjs).
import { roadRodIds, roadAnchors, nodeOf } from './grid_logic.js';

export const LOOSE = { tilt: 0.16, maxPx: 16, dash: [9, 6], color: '#ff9f5a' };   // tilt: helning på tegningen; maxPx: hvor langt ytterenden tegnes ned
// { pivot, rods:Set (veistavene som vipper), nodes:Set, end: knuten ytterst, whole: veien når helt over } eller null. pos (valgfri): plassen til knutene mens en dras
export function looseEnd(B, pos = null) {
  const G = B && B.rg, road = G && roadRodIds(B); if (!road || !road.size) return null;
  const at = (id) => (pos && pos.get(id)) || nodeOf(G, id), adj = new Map(); for (const r of G.rods) for (const [a, b] of [[r.a, r.b], [r.b, r.a]]) (adj.get(a) || adj.set(a, []).get(a)).push({ r, to: b });
  const fixed = new Set(G.nodes.filter((n) => n.fixed).map((n) => n.id)); let best = null;
  for (const x of G.nodes) {   // hengslet: tas knuten x bort, er delen på den andre siden ikke festet i noe
    const seen = new Set([x.id]);
    for (const s of adj.get(x.id) || []) { if (seen.has(s.to)) continue;
      const comp = new Set([s.to]), st = [s.to]; seen.add(s.to); let held = false; while (st.length) { const id = st.pop(); if (fixed.has(id)) held = true; for (const e of adj.get(id) || []) if (!seen.has(e.to)) { seen.add(e.to); comp.add(e.to); st.push(e.to); } }
      if (held) continue; const rods = new Set(G.rods.filter((r) => road.has(r.id) && (comp.has(r.a) || comp.has(r.b))).map((r) => r.id)); if (!rods.size) continue;
      if (!best || comp.size > best.nodes.size) best = { pivot: x.id, nodes: comp, rods }; }
  }
  if (!best) return null;
  const p = at(best.pivot), ends = [...best.rods].flatMap((id) => { const r = G.rods.find((q) => q.id === id); return [r.a, r.b]; }).filter((id) => id !== best.pivot);
  best.end = ends.reduce((m, id) => (Math.abs(at(id).u - p.u) > Math.abs(at(m).u - p.u) ? id : m), ends[0]);
  // når veien helt over? da ser den ferdig ut, og lappen trengs
  const an = roadAnchors(B.site).slice().sort((a, b) => a.u - b.u), sp = G.rods.filter((r) => road.has(r.id)).map((r) => [at(r.a).u, at(r.b).u].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]); let u = an[0].u; for (const [a, b] of sp) if (a <= u + 0.01) u = Math.max(u, b);
  best.whole = u >= an[an.length - 1].u - 0.01; return best;
}
// R457 (fra Rune): det byggeskjermen viser. Så lenge det er hull i veien, er en løs ende helt vanlig (du bygger fortsatt), og den tegnes rett. Bare vei som ser ferdig ut, men ikke er festet ytterst, tegnes på skrå
export const looseShown = (B, pos = null) => { const l = looseEnd(B, pos); return l && l.whole ? l : null; };
// hvor mange piksler ned en knute tegnes: mest ytterst, 0 ved hengslet
export function tiltPx(dxPx, farPx) { const f = Math.abs(farPx) || 1, d = Math.min(LOOSE.maxPx, f * LOOSE.tilt); return d * Math.min(1, Math.abs(dxPx) / f); }
