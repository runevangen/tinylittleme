// R26: bygget flyttes ut i verdenen. Ren logikk (ingen DOM, ingen three.js, kan kjøres i node).
// Når PRØV lykkes, blir delene i byggestedet til faste kollisjonsflater (vanlige AABB-er i L.boxes) slik at den ekte figuren kan gå og klatre på dem.
// Byggestedet er et sideriss: u går langs x (fra midten av stedet), v oppover fra site.y, og stedet har dybden `site.d` (enheter, standard DEPTH) i z.
// Rotert planke/kloss gjøres om til smale «skiver» (en rampe av små trinn). Nedbøyning i fysikken (build_phys.js) er bare visuell: verden bruker designposen.
import { partType, corners } from './build_logic.js';
import { BEAMSOLID, beamStrip } from './build_beamsolid_logic.js';   // R326: bjelker er faste i stripa de tegnes i

export const DEPTH = 4;           // dybden på bygget i verden (enheter, 20 cm): bred nok til at figuren kan gå på det
export const SLAB = 0.12;         // bredden på en skive i en rampe (R116: smalere, så trinnene langs en skrå planke er under 0,12 og ikke blir en usynlig vegg)
export const MAX_SLABS = 90;      // R116: tak på antall skiver per del (fysikken går gjennom alle boksene hver ramme)
const TILT_EPS = 0.02;            // under dette (rad) regnes delen som rett

export const siteDepth = (site) => site.d ?? DEPTH;

// R112: de tegnede delene i verdenen er litt smalere i dybden enn kollisjonsflatene og underlaget (siteDepth), så fronten og baksiden aldri ligger i samme plan som sokkelen/gapkanten
// (to flater i samme plan z-fighter som «to tynne streker» der planken ligger delvis inne i sokkelen). Fysikken (buildSolids) bruker fortsatt full dybde.
export const MESH_INSET = 0.04;
export const worldMeshDepth = (site) => siteDepth(site) - MESH_INSET;
// minste synlige mål på en tegnet del i verdenen (under dette er det en hårfin flate som flimrer): brukes av testen
export const MIN_VISIBLE = 0.02;
export const thinDims = (dims) => dims.some((d) => d < MIN_VISIBLE);

// høyden (nedre og øvre) til en konveks firkant ved x (null utenfor)
function spanAt(cs, x) {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < 4; i++) {
    const a = cs[i], b = cs[(i + 1) % 4], x0 = Math.min(a.u, b.u), x1 = Math.max(a.u, b.u);
    if (x < x0 - 1e-9 || x > x1 + 1e-9) continue;
    const y = x1 - x0 < 1e-9 ? null : a.v + (b.v - a.v) * (x - a.u) / (b.u - a.u);
    if (y === null) { lo = Math.min(lo, a.v, b.v); hi = Math.max(hi, a.v, b.v); } else { lo = Math.min(lo, y); hi = Math.max(hi, y); }
  }
  return lo <= hi ? { lo, hi } : null;
}

// én del -> liste av { u0, u1, v0, v1 } i byggestedets koordinater
// hk (R326): høyden på delen ganges med hk (bjelker tegnes smalere: BEAM_NARROW)
export function partSlabs(part, hk = 1) {
  const cs = hk === 1 ? corners(part) : narrowCorners(part, hk), us = cs.map((c) => c.u), vs = cs.map((c) => c.v);
  const u0 = Math.min(...us), u1 = Math.max(...us), r = Math.abs(((part.rot || 0) % (Math.PI / 2) + Math.PI / 2) % (Math.PI / 2));
  if (r < TILT_EPS || Math.PI / 2 - r < TILT_EPS) return [{ u0, u1, v0: Math.min(...vs), v1: Math.max(...vs) }];
  const out = [], n = Math.min(MAX_SLABS, Math.max(1, Math.ceil((u1 - u0) / SLAB)));
  for (let i = 0; i < n; i++) {
    const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n;
    const s0 = spanAt(cs, a + 1e-6), s1 = spanAt(cs, b - 1e-6), sm = spanAt(cs, (a + b) / 2); if (!sm) continue;
    // skiva dekker hele spennet innenfor sitt utsnitt (så rampen blir tett og toppen følger den høyeste kanten)
    const lo = Math.min(s0 ? s0.lo : sm.lo, s1 ? s1.lo : sm.lo, sm.lo), hi = Math.max(s0 ? s0.hi : sm.hi, s1 ? s1.hi : sm.hi, sm.hi);
    if (hi - lo > 0.05) out.push({ u0: a, u1: b, v0: lo, v1: hi });
  }
  return out;
}

function narrowCorners(p, hk) {
  const t = partType(p.type), hw = t.w / 2, hh = t.h * hk / 2, c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0);
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => ({ u: p.u + x * c - y * s, v: p.v + x * s + y * c }));
}

// R30: støtta (fulcrum) under dreiepunktet til en vippe: en smal søyle fra underlaget (eller `site.drop` enheter ned, til gulvet i rommet) opp til undersiden av planken
export function fulcrum(site, part, w = 1) {
  const hd = siteDepth(site) / 2, top = part.v - 0.3, bot = -(site.drop || 0);
  if (top - bot < 0.3) return null;
  return { type: 'wood', id: `bygg_${site.id}_${part.id}_stotte`, built: site.id, material: 'wood', color: 0x3fa89b, min: [site.x + part.u - w / 2, site.y + bot, site.z - hd], max: [site.x + part.u + w / 2, site.y + top, site.z + hd] };
}

// alle kollisjonsflater et bygg gir, i verdenskoordinater (samme format som `box()` i physics.js)
// opts.skip (R119): id-er som ikke blir faste flater i verdenen (rutenett-bygg: stavene som bare bærer veien, loadPass i grid_logic.js; de tegnes, men figuren går på veien og gjennom fagverket)
// opts.beams (R326): id-er med rollen BJELKE: faste flater bare i stripa bak veibanen der de tegnes (smalere høyde), merket `beam`. Fronten av veibanen er fri.
export function buildSolids(site, placed, opts = {}) {
  const hd = siteDepth(site) / 2, out = [], skip = opts && opts.skip, beams = opts && opts.beams;
  for (const p of placed || []) {
    if (beams && beams.has(p.id)) {
      const t = partType(p.type), st = beamStrip(site.z, worldMeshDepth(site));
      for (const s of partSlabs(p, BEAMSOLID.narrow)) out.push({ type: t.solid || 'wood', id: `bygg_${site.id}_${p.id}`, built: site.id, beam: true, material: 'wood', color: parseInt(String(t.color).slice(1), 16) || 0xc98a45,
        min: [site.x + s.u0, site.y + s.v0, st.z0], max: [site.x + s.u1, site.y + s.v1, st.z1] });
      continue;
    }
    if (skip && skip.has(p.id)) continue;
    const t = partType(p.type);
    for (const s of partSlabs(p)) {
      out.push({ type: t.solid || 'wood', id: `bygg_${site.id}_${p.id}`, built: site.id, material: 'wood', color: parseInt(String(t.color).slice(1), 16) || 0xc98a45,
        min: [site.x + s.u0, site.y + s.v0, site.z - hd], max: [site.x + s.u1, site.y + s.v1, site.z + hd] });
    }
    if (t.pivot) { const f = fulcrum(site, p); if (f) out.push(f); }
  }
  return out;
}

// legg bygget inn i brettets bokser (erstatter det som lå der fra før for stedet). Returnerer antall bokser.
export function applyBuilt(L, site, placed, opts = {}) {
  clearBuilt(L, site.id);
  const bx = buildSolids(site, placed, opts); L.boxes ||= []; for (const b of bx) L.boxes.push(b); return bx.length;
}
// R455: et fast dekk midt i gapet (boka i Stuen) kan være smalere i rommet enn på byggeskjermen: dekket begynner på u0, tingen litt lenger inn.
// Da sto broen ferdig med et lite hull Tiny falt i. Her kommer en kort planke fra dekket til den virkelige kanten. Bare der broen faktisk når fram, så gapet uten bro er like langt.
export const SEAM = { min: 0.05, max: 1.2, h: 0.35, tol: 0.35 };
export function buildSeams(L, site) {
  const out = [], hd = siteDepth(site) / 2, y = site.y, half = (site.w || 20) / 2, own = (L.boxes || []).filter((b) => b.built === site.id);
  for (const d of site.deck || []) {
    if (d.u0 < -half + 0.6 || d.u1 > half - 0.6 || d.v || d.top) continue;
    const x0 = site.x + d.u0, x1 = site.x + d.u1, real = (L.boxes || []).filter((b) => !b.built && Math.abs(b.max[1] - y) < 0.1 && b.min[0] < x1 && b.max[0] > x0 && b.min[2] < site.z + hd && b.max[2] > site.z - hd);
    if (!real.length) continue; const r0 = Math.min(...real.map((b) => b.min[0])), r1 = Math.max(...real.map((b) => b.max[0]));
    const near = (x) => own.some((b) => b.min[0] <= x + SEAM.tol && b.max[0] >= x - SEAM.tol && Math.abs(b.max[1] - y) < 0.8);
    for (const [a, b, at] of [[x0, r0, x0], [r1, x1, x1]]) if (b - a > SEAM.min && b - a < SEAM.max && near(at)) out.push({ type: 'wood', id: `byggskjot_${site.id}`, built: site.id, material: 'wood', color: 0xb98a55, min: [a, y - SEAM.h, site.z - hd], max: [b, y, site.z + hd] });
  }
  return out;
}
export function clearBuilt(L, siteId) {
  if (!L.boxes) return 0; let n = 0;
  for (let i = L.boxes.length - 1; i >= 0; i--) if (L.boxes[i].built && (siteId == null || L.boxes[i].built === siteId)) { L.boxes.splice(i, 1); n++; }
  return n;
}
export const builtCount = (L, siteId) => (L.boxes || []).filter((b) => b.built && (siteId == null || b.built === siteId)).length;

// står figuren inne i det nye bygget? Løft den til toppen (aldri fast inni noe). Returnerer true om den ble flyttet.
export function liftOut(L, p, siteId, half = 0.3, h = 1.7) {
  let top = null;
  for (const b of L.boxes || []) {
    if (!b.built || (siteId != null && b.built !== siteId)) continue;
    if (p.x + half > b.min[0] && p.x - half < b.max[0] && p.z + half > b.min[2] && p.z - half < b.max[2] && p.y + h > b.min[1] + 1e-3 && p.y < b.max[1] - 1e-3) top = Math.max(top ?? -Infinity, b.max[1]);
  }
  if (top === null) return false; p.y = top + 0.01; return true;
}

// ---- referansebygg og bevis (brukes av tools/ og testene) ----
// site.ref = { placed: [{id,type,u,v,rot}], links: [], surfaces: [{id,u0,u1,top}], route: [id,...] }
// route: id-er fra brettets rute (L.route), fra tingene i brettet (L.boxes) og fra `surfaces` (flater bygget gir, i byggestedets koordinater). Gir en rute i samme format som L.route.
export function refRoute(L, site) {
  const ref = site.ref; if (!ref?.route) return null;
  const hd = siteDepth(site) / 2, byId = new Map();
  for (const b of L.boxes || []) if (b.id && b.type !== 'wall' && b.type !== 'floor') byId.set(b.id, { id: b.id, x0: b.min[0], x1: b.max[0], z0: b.min[2], z1: b.max[2], top: b.max[1] });
  for (const n of L.route || []) byId.set(n.id, n);
  for (const s of ref.surfaces || []) byId.set(s.id, { id: s.id, x0: site.x + s.u0, x1: site.x + s.u1, z0: site.z - hd, z1: site.z + hd, top: site.y + s.top, ...(s.tol ? { tol: s.tol } : {}), ...(s.ramp ? { ramp: s.ramp.map((u) => site.x + u), z: site.z } : {}) });   // R362: ramp = rampens to ender (x)   // R63: tol = toleranse for høyden (en teipet bro som henger litt)
  const out = ref.route.map((id) => byId.get(id)); return out.every(Boolean) ? out : null;
}
// verste tenkelige bygg: hele byggestedet fylt med én solid blokk (for å bevise at den alternative veien aldri går gjennom stedet)
export function worstSolids(site) {
  const hd = siteDepth(site) / 2;
  return [{ type: 'wood', built: site.id, id: `bygg_${site.id}_verst`, min: [site.x - site.w / 2, site.y, site.z - hd], max: [site.x + site.w / 2, site.y + site.h, site.z + hd] }];
}

// R116: bevis/diagnose. Største avstand fra en kollisjonsskive til den tegnede delens omriss (0 = skiva ligger helt inne i delen).
export function slabOverhang(part, slabs = partSlabs(part)) {
  const cs = corners(part); let worst = 0;
  const dist = (u, v) => { let best = Infinity; for (let i = 0; i < 4; i++) { const a = cs[i], b = cs[(i + 1) % 4], dx = b.u - a.u, dy = b.v - a.v; const t = Math.max(0, Math.min(1, ((u - a.u) * dx + (v - a.v) * dy) / (dx * dx + dy * dy))); best = Math.min(best, Math.hypot(u - a.u - t * dx, v - a.v - t * dy)); } return best; };
  const inside = (u, v) => { let sg = null; for (let i = 0; i < 4; i++) { const a = cs[i], b = cs[(i + 1) % 4], c = (b.u - a.u) * (v - a.v) - (b.v - a.v) * (u - a.u); if (Math.abs(c) < 1e-9) continue; if (sg === null) sg = c > 0; else if (sg !== (c > 0)) return false; } return true; };
  for (const q of slabs) for (let k = 0; k <= 6; k++) for (let m = 0; m <= 6; m++) { const u = q.u0 + (q.u1 - q.u0) * k / 6, v = q.v0 + (q.v1 - q.v0) * m / 6; if (!inside(u, v)) worst = Math.max(worst, dist(u, v)); }
  return worst;
}
// den tegnede delens omskrevne boks i byggestedets koordinater (rotert BoxGeometry)
export function meshBounds(part) { const cs = corners(part), us = cs.map((c) => c.u), vs = cs.map((c) => c.v); return { u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) }; }
