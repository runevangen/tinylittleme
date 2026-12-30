// R51: tegning av fjær (sikksakk) og trinse (hjul med tau over). Bare canvas 2D (ingen three.js, ingen nye tegnekall utover linjer i byggeskjermen), brukt av build.js i både bygging og prøve.
import { springPoints, pulleyGeom, pulleyR, tensionMix } from './build_spring_logic.js';

export const SPRING_COL = '#7fe0c0', PULLEY_COL = '#d7c9a6', TENSE = '#ff6a5a';
const mix = (hex, to, k) => { const f = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], A = f(hex), B = f(to); return `rgb(${A.map((c, i) => Math.round(c + (B[i] - c) * k)).join(',')})`; };
export const colorBy = (base, stress) => mix(base, TENSE, tensionMix(stress || 0));   // farget etter spenning som tau

// fjær: mørk kant, så farget sikksakk
export function drawSpring(g, a, b, { stress = 0, sel = false, scale = 30, alpha = 1, base = SPRING_COL, coils = 0 } = {}) {
  const pts = springPoints(a, b, { coils, amp: Math.max(5, Math.min(10, scale * 0.28)) });
  g.save(); g.globalAlpha = alpha; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [col, w] of [[sel ? '#fff' : '#1a1208', 6 + (sel ? 3 : 0)], [colorBy(base, stress), 3]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke(); }
  for (const q of [a, b]) { g.beginPath(); g.arc(q.x, q.y, 4, 0, 7); g.fillStyle = colorBy(base, stress); g.fill(); g.strokeStyle = '#1a1208'; g.lineWidth = 2; g.stroke(); }
  g.restore(); return pts;
}
// trinse: to tau-stykker (a og b til hjulet), hjulet med kant og aksel
export function drawPulley(g, a, w, b, { stress = 0, sel = false, scale = 30, alpha = 1 } = {}) {
  const r = pulleyR(scale), geo = pulleyGeom(a, w, b, r), col = colorBy('#c79a5a', stress);
  g.save(); g.globalAlpha = alpha; g.lineCap = 'round';
  const path = () => { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(geo.ta.x, geo.ta.y); g.arc(w.x, w.y, r, geo.arc[0], geo.arc[1], !geo.left); g.lineTo(b.x, b.y); };
  for (const [c, lw] of [[sel ? '#fff' : '#1a1208', 6 + (sel ? 3 : 0)], [col, 3]]) { g.strokeStyle = c; g.lineWidth = lw; path(); g.stroke(); }
  g.beginPath(); g.arc(w.x, w.y, r, 0, 7); g.fillStyle = '#3b3a44'; g.fill(); g.strokeStyle = PULLEY_COL; g.lineWidth = 3; g.stroke();
  g.beginPath(); g.arc(w.x, w.y, Math.max(2.5, r * 0.28), 0, 7); g.fillStyle = PULLEY_COL; g.fill(); g.strokeStyle = '#1a1208'; g.lineWidth = 1.5; g.stroke();
  for (const q of [a, b]) { g.beginPath(); g.arc(q.x, q.y, 4, 0, 7); g.fillStyle = col; g.fill(); g.strokeStyle = '#1a1208'; g.lineWidth = 2; g.stroke(); }
  g.restore(); return geo;
}
