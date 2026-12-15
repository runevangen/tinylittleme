// R137: tegnehjelper for 2,5D-visningen (canvas 2D, samme lerret som den flate tegningen: ingen ny shader, ingen ekstra lerret). Kalles bare når tilt25() er på.
import { depthVec, rodDepth, SLAB_DEPTH, shadeHex, TILT } from './build_view25.js';

// dybde og skygge bak en stav (kalles FØR selve staven tegnes). pa/pb er skjermpunkter, w tykkelsen, col materialfargen, path() tegner banen (rett eller kabelkurve)
// shadowOnly (R279): bare skyggen under, ingen bakside. Brukes når staven tegnes som en gjenstand (blyant, jernlist, snor): gjenstanden er smalere enn
// den gamle bjelken, så baksiden stakk ut på begge sider og så ut som en brun glorie.
export function rodDepth25(g2, pa, pb, w, col, path, slab = false, shadowOnly = false) {
  const dz = slab ? SLAB_DEPTH * TILT.k : rodDepth(w), v = depthVec(dz), side = shadeHex(col, slab ? 0.8 : 0.5);
  g2.save(); g2.lineCap = slab ? 'butt' : 'round'; g2.lineJoin = 'round';
  g2.globalAlpha = 0.16; g2.strokeStyle = '#000'; g2.lineWidth = w + 6; g2.translate(0, dz * 1.4 + 3); path(); g2.stroke(); // myk skygge under bygget
  g2.restore(); if (shadowOnly) return; g2.save(); g2.lineCap = slab ? 'butt' : 'round'; g2.lineJoin = 'round'; g2.strokeStyle = side;
  for (const k of [1, 0.66, 0.33]) { g2.save(); g2.translate(v.x * k, v.y * k); g2.lineWidth = w + 2; path(); g2.stroke(); g2.restore(); }
  g2.restore();
}
// kule på knuten: mørk kule bak, lys kant oppe til venstre
export function nodeBall25(g2, x, y, r, fill) {
  const v = depthVec(r * 0.9 * TILT.k);
  g2.beginPath(); g2.arc(x + v.x, y + v.y, r, 0, 7); g2.fillStyle = shadeHex(fill, 0.45); g2.fill();
  g2.beginPath(); g2.arc(x, y, r, 0, 7); g2.fillStyle = fill; g2.fill(); g2.strokeStyle = '#0b1020'; g2.lineWidth = 2; g2.stroke();
  g2.beginPath(); g2.arc(x - r * 0.3, y - r * 0.3, r * 0.34, 0, 7); g2.fillStyle = 'rgba(255,255,255,.7)'; g2.fill();
}
// klosser under veien (hyller og kanter): sidene og toppflaten får dybde. pts = skjermhjørner [x0y1, x1y1, x1y0, x0y0] (topp-venstre, topp-høyre, bunn-høyre, bunn-venstre)
export function slab25(g2, pts, base) {
  const v = depthVec(14 * TILT.k), [a, b] = pts;
  g2.beginPath(); g2.moveTo(a.x, a.y); g2.lineTo(b.x, b.y); g2.lineTo(b.x + v.x, b.y + v.y); g2.lineTo(a.x + v.x, a.y + v.y); g2.closePath(); g2.fillStyle = shadeHex(base, 1.35); g2.fill();
  g2.strokeStyle = 'rgba(0,0,0,.25)'; g2.lineWidth = 1; g2.stroke();
}
// rolig underlag: mørk plate under hele byggeflaten med en myk kant (poly = fire skjermhjørner)
export function plate25(g2, poly) {
  g2.beginPath(); poly.forEach((q, i) => (i ? g2.lineTo(q.x, q.y) : g2.moveTo(q.x, q.y))); g2.closePath();
  g2.fillStyle = 'rgba(8,14,30,.34)'; g2.fill(); g2.strokeStyle = 'rgba(255,255,255,.10)'; g2.lineWidth = 2; g2.stroke();
}
// R244: «Bred bro» (dobbel bro) i skråvisning: de to flatene er forside og bakside av ÉN bro. Bakflaten tegnes FØR forsiden, svakere i dybden, med veidekke mellom
// og tverrstag fra hver knute. Bare visning: fysikken er uendret. p2 = Map id -> {u,v}; sx(u, v) = skjermpunkt; matCol(mat) = materialfarge. Returnerer dybdevektoren.
export const backDepth25 = (sc) => Math.max(22, Math.min(40, sc * 0.6));
export function bridgeBack25(g2, { rods, nodes, p2, sx, matCol, z }) {
  const v = depthVec(z);
  g2.save(); g2.lineCap = 'round'; g2.lineJoin = 'round';
  for (const r of rods) {   // veidekket mellom forside og bakside: en synlig flate, ikke en strek
    if (!r.deck) continue; const a = p2.get(r.a), b = p2.get(r.b); if (!a || !b) continue; const pa = sx(a.u, a.v), pb = sx(b.u, b.v);
    g2.globalAlpha = 0.62; g2.fillStyle = '#3a404c'; g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); g2.lineTo(pb.x + v.x, pb.y + v.y); g2.lineTo(pa.x + v.x, pa.y + v.y); g2.closePath(); g2.fill();
    g2.globalAlpha = 0.5; g2.strokeStyle = '#e9eef7'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(pa.x + v.x, pa.y + v.y); g2.lineTo(pb.x + v.x, pb.y + v.y); g2.stroke();
  }
  g2.globalAlpha = 0.55;
  for (const n of nodes) { const q = p2.get(n.id); if (!q) continue; const s = sx(q.u, q.v); g2.strokeStyle = '#9fd0ff'; g2.lineWidth = n.fixed ? 4 : 3; g2.beginPath(); g2.moveTo(s.x, s.y); g2.lineTo(s.x + v.x, s.y + v.y); g2.stroke(); }   // tverrstag
  for (const r of rods) {   // bakre stavflate: materialfarge, mørkere
    if (r.deck) continue; const a = p2.get(r.a), b = p2.get(r.b); if (!a || !b) continue; const pa = sx(a.u, a.v), pb = sx(b.u, b.v);
    g2.strokeStyle = shadeHex(matCol(r.mat) || '#9fd0ff', 0.7); g2.lineWidth = 4; g2.beginPath(); g2.moveTo(pa.x + v.x, pa.y + v.y); g2.lineTo(pb.x + v.x, pb.y + v.y); g2.stroke();
  }
  g2.globalAlpha = 0.7; g2.fillStyle = '#9fd0ff'; for (const n of nodes) { const q = p2.get(n.id); if (!q) continue; const s = sx(q.u, q.v); g2.beginPath(); g2.arc(s.x + v.x, s.y + v.y, 3.5, 0, 7); g2.fill(); }
  g2.restore(); return v;
}
