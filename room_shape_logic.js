// R206: mindre boksete romform. Ren logikk uten three (testes i node, test_roomshape.mjs). Selve tegningen ligger i room_shape.js.
// Tre rom (Stuen, Verkstedet, Barnerommet, også som nivå 5) får takbjelker, et lavere tak over en del, avfasede hjørner øverst og en nisje i en vegg.
// ALT er ren pynt: ingenting legges i LEVEL.boxes, så kollisjon, rute, mål og spilleflate er uendret. Delene sitter høyt (over det figuren når)
// eller flatt mot veggen, og testen sjekker at ingen del ligger over en dør, et vindu, et grep, et mål eller en gjenstand.
// Samme enkle former som ellers (boks og plate), slått sammen til ett tegnekall. Valg i ⚙ Grafikk: «romform» (på som standard, av med Enkel grafikk).
export const RS_DEFAULT = true;
export const RS_HERO_H = 6;       // figurens høyde + hoppmargin: delene over taket ligger minst så høyt over høyeste flate
export const RS_BUDGET = { calls: 1, tris: 1200 };   // alle delene i et rom: ett tegnekall og høyst 1200 trekanter (12 per boks)
const WOOD = 0x9b7447, STEEL = 0x6f7681, PINE = 0xb88a55, PLASTER = 0xefe9dc, TRIM = 0xd8cfba, DARK = 0x5f5040, FRAME = 0xf0ead8;
// Én spesifikasjon per rom (mål i brettets enheter, samme som scenen). 
export const RS_SPECS = {
  stue: { beams: { axis: 'z', at: [-40, 0, 40], w: 3.2, h: 3.4, color: WOOD }, soffit: { x0: 10, x1: 67, z0: -28, z1: -12, drop: 6, color: PLASTER }, coves: { c: 7, h: 11, color: PLASTER }, niche: { wall: 'S', c: -20, w: 18, y0: 14, y1: 36, color: DARK, frame: FRAME } },
  verksted: { beams: { axis: 'z', at: [-35, 35], w: 3.6, h: 4.2, color: STEEL }, soffit: { x0: -70, x1: -44, z0: -26, z1: 26, drop: 5, color: TRIM }, coves: { c: 7, h: 11, color: TRIM }, niche: { wall: 'S', c: 10, w: 20, y0: 18, y1: 40, color: DARK, frame: STEEL } },
  barnerom: { beams: { axis: 'x', at: [-12, 14], w: 3, h: 3.2, color: PINE }, soffit: { x0: -30, x1: -10, z0: -28, z1: 14, drop: 5, color: PLASTER }, coves: { c: 6, h: 9, color: PLASTER }, niche: { wall: 'S', c: -18, w: 12, y0: 16, y1: 34, color: DARK, frame: FRAME } },
};
// Nivå 5 (Barnerommet ommøblert) er samme rom med hyller over døra og høyere ting, så takdelene er lavere og nisjen står på østveggen over skrivebordet
RS_SPECS.barnerom2 = { ...RS_SPECS.barnerom, coves: { c: 6, h: 7, color: PLASTER }, niche: { wall: 'E', c: -22, w: 8, y0: 24, y1: 40, color: DARK, frame: FRAME } };
export const RS_FAMILIES = { stue: ['stue'], verksted: ['verksted'], barnerom: ['barnerom', 'barnerom2'] };   // tre rom (nivå 5 er det samme rommet som nivå 2)
export const shapeKey = (levelId) => (Object.prototype.hasOwnProperty.call(RS_SPECS, levelId) ? levelId : null);
export const normOn = (v) => (v === false || v === 'false' || v === 'off' ? false : RS_DEFAULT);
export const effectiveOn = (setting, { gfxLow = false } = {}) => !gfxLow && normOn(setting);   // Enkel grafikk = av
export const logLine = (key) => `romform: ${key}`;

// deler: { k, x, y, z, sx, sy, sz, ry, c } (k = beam | soffit | trim | cove | inset | frame | shelf); sentrum og størrelse, ry = vridning om loddrett akse
export function shapeFor(levelId, room) {
  const key = shapeKey(levelId); if (!key || !room || !Number.isFinite(room.x0)) return null;
  const S = RS_SPECS[key], H = room.height, P = [];
  const { x0, x1, z0, z1 } = room, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const b = S.beams;
  for (const a of b.at) P.push(b.axis === 'z' ? { k: 'beam', x: a, y: H - b.h / 2, z: cz, sx: b.w, sy: b.h, sz: z1 - z0, ry: 0, c: b.color } : { k: 'beam', x: cx, y: H - b.h / 2, z: a, sx: x1 - x0, sy: b.h, sz: b.w, ry: 0, c: b.color });
  const f = S.soffit;
  P.push({ k: 'soffit', x: (f.x0 + f.x1) / 2, y: H - f.drop / 2, z: (f.z0 + f.z1) / 2, sx: f.x1 - f.x0, sy: f.drop, sz: f.z1 - f.z0, ry: 0, c: f.color });
  const tr = 0.5, ed = [[f.x1 - tr, f.z0, tr, f.z1 - f.z0], [f.x0, f.z0, tr, f.z1 - f.z0], [f.x0, f.z0, f.x1 - f.x0, tr], [f.x0, f.z1 - tr, f.x1 - f.x0, tr]];   // lister langs kantene som ikke ligger mot veggen
  for (const [ex, ez, ew, ed2] of ed) {
    const onWallX = (ex <= x0 + 0.01 && ew === tr) || (ex >= x1 - tr - 0.01 && ew === tr), onWallZ = (ez <= z0 + 0.01 && ed2 === tr) || (ez >= z1 - tr - 0.01 && ed2 === tr);
    if (onWallX || onWallZ) continue;
    P.push({ k: 'trim', x: ex + ew / 2, y: H - f.drop - 0.3, z: ez + ed2 / 2, sx: ew, sy: 0.6, sz: ed2, ry: 0, c: DARK });
  }
  const cv = S.coves;                                         // avfasede hjørner: en tynn plate på skrå i hvert hjørne under taket
  for (const [cxn, czn] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {
    const ix = cxn === x0 ? 1 : -1, iz = czn === z0 ? 1 : -1;
    P.push({ k: 'cove', x: cxn + ix * cv.c / 2, y: H - cv.h / 2, z: czn + iz * cv.c / 2, sx: cv.c * Math.SQRT2, sy: cv.h, sz: 0.5, ry: Math.atan2(-iz, -ix), c: cv.color });
  }
  const n = S.niche, fr = 1.2, dep = 1.0;                      // nisje: mørk flate i en ramme med en hylle nederst
  const W = { S: { pos: z1, dir: -1, ax: 'x' }, N: { pos: z0, dir: 1, ax: 'x' }, E: { pos: x1, dir: -1, ax: 'z' }, W: { pos: x0, dir: 1, ax: 'z' } }[n.wall];
  const put = (k, along, y, off, sa, sy, sd, c) => P.push(W.ax === 'x' ? { k, x: along, y, z: W.pos + W.dir * off, sx: sa, sy, sz: sd, ry: 0, c } : { k, x: W.pos + W.dir * off, y, z: along, sx: sd, sy, sz: sa, ry: 0, c });
  const hh = n.y1 - n.y0, ym = (n.y0 + n.y1) / 2;
  put('inset', n.c, ym, 0.2, n.w - 2 * fr, hh - 2 * fr, 0.4, n.color);
  put('frame', n.c, n.y1 - fr / 2, dep / 2, n.w, fr, dep, n.frame); put('frame', n.c, n.y0 + fr / 2, dep / 2, n.w, fr, dep, n.frame);
  put('frame', n.c - n.w / 2 + fr / 2, ym, dep / 2, fr, hh - 2 * fr, dep, n.frame); put('frame', n.c + n.w / 2 - fr / 2, ym, dep / 2, fr, hh - 2 * fr, dep, n.frame);
  put('shelf', n.c, n.y0 + fr + 5, 1.6, n.w - 2 * fr, 0.7, 3.2, n.frame);
  return { key, pieces: P, wall: n.wall };
}
// omsluttende boks (rotasjon om loddrett akse tas med)
export function bounds(p) {
  const c = Math.abs(Math.cos(p.ry || 0)), s = Math.abs(Math.sin(p.ry || 0)), hx = (c * p.sx + s * p.sz) / 2, hz = (s * p.sx + c * p.sz) / 2;
  return { x0: p.x - hx, x1: p.x + hx, y0: p.y - p.sy / 2, y1: p.y + p.sy / 2, z0: p.z - hz, z1: p.z + hz };
}
export const triCount = (pieces) => pieces.length * 12;
const ov = (a, b, m = 0) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.y0 < b.y1 + m && a.y1 > b.y0 - m && a.z0 < b.z1 + m && a.z1 > b.z0 - m;
// sjekk mot et brett: høyeste flate figuren når, vinduer, gjenstander, start, mål og rute. Gir en liste med feil (tom = trygt).
export function checkShape(shape, level) {
  const errs = [], R = level.room, boxes = level.boxes.filter((x) => x.type !== 'floor' && x.type !== 'wall');
  const dc = (level.decor || []).filter((d) => Array.isArray(d.pos) && Array.isArray(d.size) && d.kind !== 'rug').map((d) => ({ id: `dekor ${d.kind}`, x0: d.pos[0] - d.size[0] / 2, x1: d.pos[0] + d.size[0] / 2, y0: d.pos[1] - d.size[1] / 2, y1: d.pos[1] + d.size[1] / 2, z0: d.pos[2] - d.size[2] / 2, z1: d.pos[2] + d.size[2] / 2 }));   // dører, bilder, TV på veggene
  const bx = boxes.map((x) => ({ id: x.id, x0: x.min[0], x1: x.max[0], y0: x.min[1], y1: x.max[1], z0: x.min[2], z1: x.max[2] }));
  bx.push(...dc);
  const reach = Math.max(0, ...bx.filter((x) => !String(x.id).startsWith('dekor')).map((x) => x.y1)), pts = [level.start, level.goal, ...(level.route || []).filter((n) => Number.isFinite(n.x0)).map((n) => [(n.x0 + n.x1) / 2, n.top, (n.z0 + n.z1) / 2])].filter(Boolean);
  const wins = (level.windows || []).map((w) => { const [px, py, pz] = w.pos, [ww, wh] = w.size, ax = w.wall === 'N' || w.wall === 'S'; return ax ? { x0: px - ww / 2 - 2, x1: px + ww / 2 + 2, y0: py - wh / 2 - 2, y1: py + wh / 2 + 2, z0: pz - 3, z1: pz + 3 } : { x0: px - 3, x1: px + 3, y0: py - wh / 2 - 2, y1: py + wh / 2 + 2, z0: pz - ww / 2 - 2, z1: pz + ww / 2 + 2 }; });
  for (const p of shape.pieces) {
    const bb = bounds(p), hi = p.k === 'beam' || p.k === 'soffit' || p.k === 'trim' || p.k === 'cove';
    if (bb.x0 < R.x0 - 0.3 || bb.x1 > R.x1 + 0.3 || bb.z0 < R.z0 - 0.3 || bb.z1 > R.z1 + 0.3 || bb.y1 > R.height + 0.01 || bb.y0 < -0.01) errs.push(`${p.k}: utenfor rommet`);
    if (hi && bb.y0 < reach + RS_HERO_H) errs.push(`${p.k}: for lavt (${bb.y0.toFixed(1)} < ${(reach + RS_HERO_H).toFixed(1)})`);
    for (const x of bx) if (ov(bb, x, hi && String(x.id).startsWith('dekor') ? -1 : 0.5)) errs.push(`${p.k}: ligger over ${x.id}`);
    for (const w of wins) if (ov(bb, w)) errs.push(`${p.k}: ligger over et vindu`);
    for (const q of pts) if (!hi && ov(bb, { x0: q[0], x1: q[0], y0: q[1], y1: q[1] + 3, z0: q[2], z1: q[2] }, 4)) errs.push(`${p.k}: ligger ved rute, start eller mål`);
  }
  return errs;
}
