// R326 (fra tester: rune): bjelker, skråstag og støtter i en bygd bro er faste for figuren i 3D-verdenen. Ren logikk (ingen DOM, ingen three.js, kjøres i node: test_beamsolid.mjs).
// Årsak (gjenskapt i testen): R119/R157 la bare GULV-delene inn som faste flater (`opts.skip` i build_world.js). Bjelkene tegnes mørkere og smalere
// i en stripe bak veibanen (build.js showWorld), men hadde ingen kollisjon, så figuren gikk rett gjennom dem (Byggeskolen sted 16, z ≈ 1).
// Rettelsen: delene med rollen BJELKE blir faste flater i den samme stripa som de tegnes i (bak veibanen, smalere høyde). Fronten av veibanen er fri,
// så figuren og lasten går fortsatt langs broen forbi fagverket. Tau (rollen TAU) stopper fortsatt ingenting. Gulvet er uendret (R321 holder).
export const BEAMSOLID_DEF = Object.freeze({ on: true, narrow: 0.62, frac: 0.36, back: 0.04, deep: 0.08 });
export const BEAMSOLID = { ...BEAMSOLID_DEF };
export function setBeamSolid(c = {}) { if (c.on !== undefined) BEAMSOLID.on = !!c.on; return BEAMSOLID; }
export const resetBeamSolid = () => Object.assign(BEAMSOLID, BEAMSOLID_DEF);

// stripa i z der en bjelke tegnes (samme regel som build.js showWorld: depth = worldMeshDepth, bd = depth × 0,36, litt inn fra baksiden)
export function beamStrip(siteZ, meshDepth, cfg = BEAMSOLID) {
  const bd = meshDepth * cfg.frac, c = siteZ + (meshDepth - bd) / 2 - cfg.back;
  return { z0: c - bd / 2, z1: c + bd / 2 };
}

// del id-ene lasten går forbi (passAny) i de som er helt uten kollisjon (skip: tau, og alt når valget er av) og bjelker som blir faste i stripa (beams).
// roleOf(id) -> 'gulv' | 'bjelke' | 'tau' (roleOfId i grid_logic.js, samme som tegningen bruker)
export function splitPass(pass, roleOf, cfg = BEAMSOLID) {
  const skip = new Set(), beams = new Set();
  for (const id of pass || []) (cfg.on && roleOf?.(id) === 'bjelke' ? beams : skip).add(id);
  return { skip: skip.size ? skip : null, beams: beams.size ? beams : null };
}

// er figuren (bredde hw × 2, høyde h, føttene i y) dypt inne i boksen b? (mer enn `deep` i alle retninger: å stå på eller å røre en side teller ikke)
export function deepInside(p, b, hw, h, deep = BEAMSOLID.deep) {
  const ox = Math.min(p.x + hw, b.max[0]) - Math.max(p.x - hw, b.min[0]);
  const oy = Math.min(p.y + h, b.max[1]) - Math.max(p.y, b.min[1]);
  const oz = Math.min(p.z + hw, b.max[2]) - Math.max(p.z - hw, b.min[2]);
  return ox > deep && oy > deep && oz > deep;
}

// vakt for rapportene: havner figuren likevel inne i en bygd del (bjelke eller gulv), logges én linje per hendelse (ikke per ramme). Ny linje når han har vært ute igjen.
export function createInsideWatch() { return { in: null, n: 0 }; }
export function insideStep(w, p, boxes, hw, h) {
  let hit = null;
  if (p) for (const b of boxes || []) if (b.built && deepInside(p, b, hw, h)) { hit = b; break; }
  if (!hit) { w.in = null; return null; }
  if (w.in === hit.id) return null;
  w.in = hit.id; w.n++;
  return { id: hit.id, built: hit.built, beam: !!hit.beam, x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1), n: w.n };
}
export const insideLine = (e) => `R326 figuren inne i bygd ${e.beam ? 'bjelke' : 'del'} ${e.id} ved x ${e.x}, y ${e.y}, z ${e.z} (#${e.n} i alt)`;
