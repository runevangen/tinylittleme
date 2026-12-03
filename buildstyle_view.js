// R219: tegning for «Byggestil» (canvas 2D i byggeskjermens eget lerret: ingen nye tegnekall i verden, ingen ny shader). Logikk: buildstyle_logic.js.
import { latticeCells, grainLines, SKEL, skelLineWidth } from './buildstyle_logic.js';

// ekte materialtegning av en rett stav (stål: gitter med diagonaler, tre: årer, tau: flettet). pa/pb er skjermpunkter, w tykkelsen, col materialfargen.
export function drawRealRod(g2, pa, pb, w, mat, col, sel) {
  const dx = pb.x - pa.x, dy = pb.y - pa.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, h = w / 2;
  g2.lineCap = 'round';
  g2.strokeStyle = sel ? '#ffffff' : '#1a1208'; g2.lineWidth = w + (sel ? 6 : 4); g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); g2.stroke();   // kant
  g2.strokeStyle = col; g2.lineWidth = w; g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); g2.stroke();                                      // kropp
  g2.lineCap = 'butt';
  if (mat === 'steel') {   // to flenser og et gitter av diagonaler mellom dem (en eneste bane)
    const f = h * 0.72, n = latticeCells(L, w), ox = nx * f, oy = ny * f;
    g2.strokeStyle = 'rgba(20,28,44,.55)'; g2.lineWidth = Math.max(1, w * 0.14); g2.beginPath();
    g2.moveTo(pa.x + ox, pa.y + oy); g2.lineTo(pb.x + ox, pb.y + oy); g2.moveTo(pa.x - ox, pa.y - oy); g2.lineTo(pb.x - ox, pb.y - oy);
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, s = i % 2 ? -1 : 1; g2.moveTo(pa.x + dx * t0 + ox * s, pa.y + dy * t0 + oy * s); g2.lineTo(pa.x + dx * t1 - ox * s, pa.y + dy * t1 - oy * s); }
    g2.stroke();
    g2.strokeStyle = 'rgba(255,255,255,.5)'; g2.lineWidth = Math.max(1, w * 0.1); g2.beginPath(); g2.moveTo(pa.x + ox * 0.9 - nx * 0.5, pa.y + oy * 0.9 - ny * 0.5); g2.lineTo(pb.x + ox * 0.9 - nx * 0.5, pb.y + oy * 0.9 - ny * 0.5); g2.stroke();
  } else if (mat === 'wood') {   // årer langs staven
    const k = grainLines(w); g2.strokeStyle = 'rgba(60,32,8,.5)'; g2.lineWidth = Math.max(1, w * 0.09); g2.beginPath();
    for (let i = 0; i < k; i++) { const o = k === 1 ? 0 : (i / (k - 1) - 0.5) * w * 0.6; g2.moveTo(pa.x + nx * o, pa.y + ny * o); g2.lineTo(pb.x + nx * o, pb.y + ny * o); }
    g2.stroke();
    g2.strokeStyle = 'rgba(255,230,180,.28)'; g2.lineWidth = Math.max(1, w * 0.12); g2.beginPath(); g2.moveTo(pa.x - nx * h * 0.7, pa.y - ny * h * 0.7); g2.lineTo(pb.x - nx * h * 0.7, pb.y - ny * h * 0.7); g2.stroke();
  } else if (mat === 'rope') {   // flettet: to forskjøvne stiplede linjer
    g2.strokeStyle = '#4a3010'; g2.lineWidth = Math.max(1.5, w * 0.45); g2.setLineDash([3, 4]); g2.beginPath(); g2.moveTo(pa.x + nx * h * 0.3, pa.y + ny * h * 0.3); g2.lineTo(pb.x + nx * h * 0.3, pb.y + ny * h * 0.3); g2.stroke();
    g2.lineDashOffset = 3.5; g2.strokeStyle = '#d9b97a'; g2.beginPath(); g2.moveTo(pa.x - nx * h * 0.3, pa.y - ny * h * 0.3); g2.lineTo(pb.x - nx * h * 0.3, pb.y - ny * h * 0.3); g2.stroke(); g2.setLineDash([]); g2.lineDashOffset = 0;
  }
  g2.lineCap = 'round';
}
// gul skjelettlinje over en stav (valgt stav lyser sterkere)
export function drawSkelLine(g2, pa, pb, sel, only, seg) {
  g2.lineCap = 'round';
  if (only || sel) { g2.strokeStyle = sel ? 'rgba(255,255,255,.9)' : '#1a1208'; g2.lineWidth = skelLineWidth(sel, only) + 3; seg ? seg() : (g2.beginPath(), g2.moveTo(pa.x, pa.y), g2.lineTo(pb.x, pb.y)); g2.stroke(); }
  g2.strokeStyle = sel ? SKEL.sel : SKEL.line; g2.lineWidth = skelLineWidth(sel, only); seg ? seg() : (g2.beginPath(), g2.moveTo(pa.x, pa.y), g2.lineTo(pb.x, pb.y)); g2.stroke();
}
