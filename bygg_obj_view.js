// R253: tegner stavene som gjenstander (bygg_obj_logic.js) på byggelerretet. Canvas 2D, flate polygoner, ingen skygger, ingen gradient, ingen ny shader.
// drawObjRod: rett stav (blyant/jernlist) fra pa til pb; drawObjRope: snor langs en kurve (seg() lager banen). tint = varselfarge fra R250/belastning som legges over; sel = valgt stav.
import { OBJ, objPlan, objThick, ropeLayers, stripeOf } from './bygg_obj_logic.js';

function drawPlan(g2, plan) {
  for (const s of plan) {
    if (s.k === 'poly') { g2.beginPath(); s.pts.forEach((p, i) => (i ? g2.lineTo(p[0], p[1]) : g2.moveTo(p[0], p[1]))); g2.closePath(); if (s.fill) { g2.fillStyle = s.fill; g2.fill(); } if (s.stroke) { g2.lineWidth = s.lw; g2.strokeStyle = s.stroke; g2.lineJoin = 'round'; g2.stroke(); } }
    else if (s.k === 'lines') { g2.beginPath(); for (const q of s.segs) { g2.moveTo(q[0], q[1]); g2.lineTo(q[2], q[3]); } g2.lineWidth = s.lw; g2.strokeStyle = s.stroke; g2.stroke(); }
    else if (s.k === 'circle') { g2.beginPath(); g2.arc(s.x, s.y, s.r, 0, 7); g2.fillStyle = s.fill; g2.fill(); }
  }
}
export function drawObjRod(g2, pa, pb, w, mat, o = {}) {
  if (pb.x < pa.x) { const q = pa; pa = pb; pb = q; }   // lyset ligger alltid oppe: spissen peker mot høyre
  const dx = pb.x - pa.x, dy = pb.y - pa.y, L = Math.hypot(dx, dy); if (L < 2) return;
  const t = objThick(w), plan = objPlan(mat, L, t); if (!plan.length) return;
  g2.save(); g2.translate(pa.x, pa.y); g2.rotate(Math.atan2(dy, dx)); g2.lineCap = 'butt';
  if (o.sel) { g2.fillStyle = '#ffffff'; g2.beginPath(); g2.rect(-3, -t / 2 - 3, L + 6, t + 6); g2.fill(); }
  drawPlan(g2, plan);
  if (o.tint && OBJ.stripe) { const sw = stripeOf(o.r, t); if (sw) { g2.strokeStyle = o.tint; g2.lineWidth = sw; g2.lineCap = 'round'; g2.beginPath(); g2.moveTo(t * 0.4, 0); g2.lineTo(L - t * 0.6, 0); g2.stroke(); } }   // R280: tynn stripe i midten, tykkere nær brudd
  else if (o.tint) { g2.globalAlpha = o.tintA ?? OBJ.tintAlpha; g2.fillStyle = o.tint; g2.beginPath(); g2.rect(0, -t / 2, L, t); g2.fill(); g2.globalAlpha = 1; g2.strokeStyle = o.tint; g2.lineWidth = 2.4; g2.strokeRect(0, -t / 2, L, t); }
  g2.restore();
}
export function drawObjRope(g2, pa, pb, w, seg, o = {}) {
  const dx = pb.x - pa.x, dy = pb.y - pa.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  g2.save(); g2.lineJoin = 'round';
  if (o.sel) { g2.strokeStyle = '#ffffff'; g2.lineWidth = w + 9; g2.lineCap = 'round'; seg(); g2.stroke(); }
  for (const l of ropeLayers(w)) {
    g2.save(); if (l.oy) g2.translate(nx * l.oy, ny * l.oy);
    g2.strokeStyle = l.col; g2.lineWidth = l.lw; g2.lineCap = l.dash ? 'butt' : 'round'; if (l.dash) { g2.setLineDash(l.dash); g2.lineDashOffset = l.off; }
    seg(); g2.stroke(); g2.restore();
  }
  if (o.tint) { g2.globalAlpha = o.tintA ?? OBJ.tintAlpha; g2.strokeStyle = o.tint; g2.lineWidth = w; g2.lineCap = 'round'; seg(); g2.stroke(); }
  g2.restore();
}
