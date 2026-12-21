// R350 (fra tester: Rune, v2.433): tiny og plankene faller ikke lenger gjennom gulvet når broen ryker i 3D-filmen.
// Fysikken (build_phys.js) har ikke gulvet i rommet: tiny regnes som falt først 6 enheter under byggestedet, og løse deler faller fritt.
// I verdenen ligger gulvet ofte høyere (Bygglab: 3 enheter under dekket). Her er en enkel kollisjon mot det som ligger under byggestedet
// (gulvet, eller en ting som står under kløften), bare i det som tegnes i 3D: føttene til 3D-tiny og bitene i 3D-broen. Fysikken og resultatet er uendret.
// Ren logikk (ingen DOM, ingen three.js), testet i test_floor3d.mjs. Brukes av build.js (tiny) og build_cine3d_view.js (bitene). Delt kode: alle Bygglab-steder.

export const FLOOR3D = { on: true, lift: 0.3 };   // lift: en ting regnes som «under» byggestedet bare når toppen er minst så langt under dekket (kantene/sokkelen der broen står er ikke gulv)
export function setFloor3dCfg(c = {}) { if (c && typeof c.on === 'boolean') FLOOR3D.on = c.on; return FLOOR3D; }

// det som ligger under byggestedet, i verdenskoordinater: { y (gulvet), list: [{ x0, x1, top }] }.
// floorY = toppen av gulvboksen i rommet; boxes = brettets bokser (bygde deler, vegger og gulvet hoppes over; bare det som når inn i stedets plan i z og ligger under stedet i x teller).
export function groundUnder(site, boxes = [], floorY = 0) {
  const sy = site?.y ?? 0, sz = site?.z ?? 0, sx = site?.x ?? 0, hw = (site?.w ?? 0) / 2, list = [];
  const fy = Number.isFinite(floorY) && floorY <= sy - FLOOR3D.lift ? floorY : -Infinity;   // et «gulv» over byggestedet er ikke gulvet under det
  for (const b of boxes || []) {
    if (!b || !b.min || !b.max || b.built || b.type === 'floor' || b.type === 'wall') continue;
    const top = b.max[1];
    if (!(top > fy) || top > sy - FLOOR3D.lift) continue;
    if (b.min[2] > sz || b.max[2] < sz) continue;
    if (b.max[0] < sx - hw || b.min[0] > sx + hw) continue;
    list.push({ x0: b.min[0], x1: b.max[0], top });
  }
  return { y: fy, list };
}
// høyden på det som ligger under ved x (verden)
export function groundAt(g, x) {
  if (!g) return -Infinity; let y = g.y;
  for (const q of g.list) if (x >= q.x0 && x <= q.x1 && q.top > y) y = q.top;
  return y;
}

// 3D-tiny: føttene (verden y) aldri under det som ligger under. Gir { y, landed }.
export function feetOn(g, x, feetY) {
  if (!FLOOR3D.on || !g || !Number.isFinite(feetY)) return { y: feetY, landed: false };
  const gy = groundAt(g, x);
  return feetY < gy ? { y: gy, landed: true } : { y: feetY, landed: false };
}

// én bit i 3D-broen (en boks med midtpunkt x, y, vinkel ang, lengde len, høyde h): stikker den under gulvet, legges den ned på gulvet.
// Jo dypere den ville vært, jo flatere ligger den (vinkelen glir mot nærmeste liggende stilling), så den lander og blir liggende uten hopp.
// out = [x, y, ang] (gjenbrukt, ingen nye objekter). Gir true når biten ble flyttet.
const ext = (ang, len, h) => Math.abs(Math.sin(ang)) * len / 2 + Math.abs(Math.cos(ang)) * h / 2;
export function restBit(out, g, x, y, ang, len, h) {
  out[0] = x; out[1] = y; out[2] = ang;
  if (!FLOOR3D.on || !g) return false;
  const gy = groundAt(g, x), e = ext(ang, len, h), pen = gy - (y - e);
  if (!(pen > 0)) return false;
  const flat = Math.PI * Math.round(ang / Math.PI), room = Math.abs(Math.sin(ang)) * len / 2 + 1e-3, k = Math.min(1, pen / room), a = ang + (flat - ang) * k;
  out[2] = a; out[1] = gy + ext(a, len, h); return true;
}

export const floorLine = (siteId, what, n = 0) => `R350 ${what === 'tiny' ? 'tiny landet på gulvet' : `${n} deler landet på gulvet`} i 3D-filmen (${siteId || ''}), ikke gjennom`;
