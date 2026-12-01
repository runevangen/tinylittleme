// R200: tegning av guidet plassering (canvas, vanlige tegnekall: noen ringer og én tekstboks per bilde, ingen nye tegnejobber). Logikken ligger i buildguide_logic.js.
// Brukes av både klassisk byggeskjerm (build.js) og rutenett-skjermen (buildux_view.js), så Brobygger og Byggeskolen får det samme (R101).
import { pulse } from './buildguide_logic.js';

export function tagBox(g2, text, x, y, color, W) {
  g2.save(); g2.font = '800 13px system-ui'; g2.textAlign = 'center'; const w = g2.measureText(text).width + 14, cx = Math.min(Math.max(x, w / 2 + 4), (W || 9999) - w / 2 - 4);
  g2.fillStyle = 'rgba(14,20,36,.92)'; g2.beginPath(); g2.roundRect ? g2.roundRect(cx - w / 2, y - 14, w, 24, 8) : g2.rect(cx - w / 2, y - 14, w, 24); g2.fill();
  g2.strokeStyle = color; g2.lineWidth = 2; g2.stroke(); g2.fillStyle = '#fff'; g2.fillText(text, cx, y + 3); g2.restore();
}
// pulserende ringer ved festepunktene mens en del dras; andre steder dempes (bare på nivået «mye hjelp»).
// pts = [{ x, y, near }] i skjermpiksler (near = det punktet fingeren er nærmest). W,H = lerretets størrelse.
export function drawGlow(g2, pts, tNow, spec, { W = 0, H = 0, label = '', zone = 0 } = {}) {
  if (!spec || spec.glow === 'off' || !pts.length) return;
  g2.save();
  if (spec.dim && W && H) {   // demp alt unntatt festepunktene (evenodd: hull rundt hvert punkt)
    g2.beginPath(); g2.rect(0, 0, W, H); for (const p of pts) { g2.moveTo(p.x + 30, p.y); g2.arc(p.x, p.y, 30, 0, Math.PI * 2); }
    g2.fillStyle = 'rgba(8,12,24,.30)'; g2.fill('evenodd');
  }
  for (const p of pts) {
    const q = pulse(tNow, spec, !!p.near);
    if (zone > 0 && p.near) { g2.beginPath(); g2.arc(p.x, p.y, zone, 0, Math.PI * 2); g2.strokeStyle = 'rgba(61,240,176,.28)'; g2.lineWidth = 2; g2.setLineDash([4, 6]); g2.stroke(); g2.setLineDash([]); }   // sonen som fanger fingeren
    g2.beginPath(); g2.arc(p.x, p.y, q.r, 0, Math.PI * 2); g2.strokeStyle = `rgba(61,240,176,${q.a.toFixed(2)})`; g2.lineWidth = spec.glow === 'strong' ? 4 : 3; g2.stroke();
    g2.beginPath(); g2.arc(p.x, p.y, 4, 0, Math.PI * 2); g2.fillStyle = p.near ? '#3df0b0' : 'rgba(61,240,176,.7)'; g2.fill();
  }
  g2.restore();
  if (label && spec.say) { const n = pts.find((p) => p.near) || pts[0]; tagBox(g2, label, n.x, n.y - 30, '#3df0b0', W); }
}
// forhåndsvisning av hvor delen havner: ring ved landingspunktet, linje fra fingeren (magneten) og eventuelt en rød melding
export function drawPreview(g2, finger, land, { ok = true, anchored = false, msg = '', W = 0 } = {}) {
  g2.save(); const col = ok ? (anchored ? '#3df0b0' : '#ffffffcc') : '#ff6a5a';
  if (finger && (Math.abs(finger.x - land.x) > 2 || Math.abs(finger.y - land.y) > 2)) { g2.beginPath(); g2.moveTo(finger.x, finger.y); g2.lineTo(land.x, land.y); g2.strokeStyle = col; g2.globalAlpha = 0.6; g2.lineWidth = 2; g2.setLineDash([3, 5]); g2.stroke(); g2.setLineDash([]); g2.globalAlpha = 1; }
  g2.beginPath(); g2.arc(land.x, land.y, anchored ? 14 : 6, 0, Math.PI * 2); g2.strokeStyle = col; g2.lineWidth = 3; g2.stroke();
  if (!ok) { g2.beginPath(); g2.moveTo(land.x - 7, land.y - 7); g2.lineTo(land.x + 7, land.y + 7); g2.moveTo(land.x + 7, land.y - 7); g2.lineTo(land.x - 7, land.y + 7); g2.stroke(); }
  g2.restore();
  if (msg) tagBox(g2, msg, land.x, land.y - 26, col, W);
}
