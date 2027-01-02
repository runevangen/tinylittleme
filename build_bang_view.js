// R406 (fra Rune, etappe 2): «!» ved staven rett før den ryker, i tillegg til den røde gløden (ikke alle ser rødt). Samme staver som gløden (strainSpots). R461 (fra Rune): ett merke om gangen, og det står rolig (createBangHold).
// drawBang: byggeskjermen (canvas 2D). createBang3d: 3D-filmen i PRØV (tre sprites som gjenbrukes). Ren plassering i bangOf (test_bang.mjs).
export const BANG = { on: true, from: 0.15, lift: 0.6, px: 24, size3d: 0.7 };
export const setBang = (v) => { BANG.on = !!v; };
// hvor merket står: under staven (R461: over veien dekket det Tiny) ved det mest belastede stedet. s = størrelse 1..1,35 jo nærmere brudd
export const bangOf = (spots) => (BANG.on ? (spots || []).filter((q) => q.k >= BANG.from).slice(0, 3).map((q) => ({ id: q.id, u: q.u, v: q.v - (q.h || 0.4) / 2 - BANG.lift, s: 1 + 0.35 * Math.min(1, q.k) })) : []);
// R461: velger den ene staven som er nærmest brudd og blir stående der: merket kommer når belastningen har vart litt, blir i minst `stay` sekunder og bytter bare til en stav som er klart verre. Da blinker ingenting når broen gynger.
export const HOLD = { wait: 0.12, stay: 1, swap: 0.25, worse: 0.6, k: 0.6 };
export function createBangHold() {
  let cur = null, seen = 0, last = -1, cand = null, candAt = 0;
  return {
    step(t, spots) {
      if (t < last) this.clear(); last = t;
      const list = (spots || []).filter((q) => q.k >= BANG.from), best = list.reduce((a, q) => (!a || q.k > a.k ? q : a), null), same = cur && list.find((q) => q.id === cur.id);
      if (same) { cur = { ...same, k: HOLD.k }; seen = t; } else if (cur && t - seen > HOLD.stay) cur = null;
      const want = best && (!cur || (best.id !== cur.id && best.k > (same ? same.k : 0) + HOLD.swap)) ? best : null;   // en annen stav må være klart verre en stund før merket flytter seg
      if (!want) { cand = null; } else { if (cand === null || (cur && cand !== want.id)) candAt = t; cand = want.id; if (t - candAt >= (cur ? HOLD.worse : HOLD.wait)) { cur = { ...want, k: HOLD.k }; seen = t; cand = null; } }
      return cur ? [cur] : [];
    },
    clear() { cur = cand = null; seen = candAt = 0; last = -1; },
  };
}
function sign(g, x, y, r) {
  g.save(); g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.98, y + r * 0.78); g.lineTo(x - r * 0.98, y + r * 0.78); g.closePath();
  g.fillStyle = '#ffd23f'; g.strokeStyle = '#1d2433'; g.lineWidth = Math.max(2, r * 0.17); g.fill(); g.stroke();
  g.fillStyle = '#1d2433'; g.font = `900 ${Math.round(r * 1.25)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', x, y + r * 0.2); g.restore();
}
export function drawBang(g, spots, sx) { const b = bangOf(spots); for (const q of b) { const p = sx(q.u, q.v); sign(g, p.x, p.y, BANG.px / 2 * q.s); } return b.length; }
export function createBang3d({ THREE, scene, doc = globalThis.document }) {
  let pool = null, n = 0;
  const make = () => {
    const c = doc.createElement('canvas'); c.width = c.height = 128; sign(c.getContext('2d'), 64, 68, 52);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, toneMapped: false });
    return [0, 1, 2].map(() => { const s = new THREE.Sprite(mat); s.visible = false; s.renderOrder = 999; scene.add(s); return s; });
  };
  return {
    show(spots, x, y, z) { const b = bangOf(spots); n = b.length; if (!doc || (!n && !pool)) return n;   /* uten side (node-tester): bare tallet */ pool ||= make(); pool.forEach((s, i) => { const q = b[i]; s.visible = !!q; if (q) { s.position.set(x + q.u, y + q.v, z); s.scale.setScalar(BANG.size3d * q.s); } }); return n; },
    hide() { n = 0; if (pool) for (const s of pool) s.visible = false; },
    get n() { return n; },
  };
}
