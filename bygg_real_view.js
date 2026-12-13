// R251: tegner dioramaet (bygg_real_logic.js) på byggelerretet. Canvas 2D, samme lerret som byggeflaten: ingen ny shader, ingen skygger, én gradient (lampen).
// Kalles to ganger fra drawBoard i build.js: back() rett etter underlaget (vegg og gulv), props() etter hyllene (bøker, klosser, blyant, lys). Alt er dempet (alpha) og ligger bak byggeflaten.
import { REAL, dioramaPlan } from './bygg_real_logic.js';

const poly = (g2, sx, q) => { const a = sx(q.u0, q.v1), b = sx(q.u1, q.v1), c = sx(q.u1, q.v0), d = sx(q.u0, q.v0); g2.beginPath(); g2.moveTo(a.x, a.y); g2.lineTo(b.x, b.y); g2.lineTo(c.x, c.y); g2.lineTo(d.x, d.y); g2.closePath(); };
const sub = (q, f0, f1) => ({ u0: q.u0 + (q.u1 - q.u0) * f0, u1: q.u0 + (q.u1 - q.u0) * f1, v0: q.v0, v1: q.v1 });   // en loddrett stripe av en form (brøk av bredden)

export function createRealView() {
  let plan = null, planKey = '';
  const planFor = (S) => { if (!plan || planKey !== S.id) { plan = dioramaPlan(S); planKey = S.id; } return plan; };
  // vegg og gulv bak alt
  function back(g2, sx, S) {
    const p = planFor(S); g2.save();
    for (const q of p.shapes) {
      if (q.kind === 'wall') { g2.globalAlpha = REAL.wallAlpha; g2.fillStyle = q.col; poly(g2, sx, q); g2.fill(); }
      else if (q.kind === 'floor') { g2.globalAlpha = REAL.wallAlpha - 0.1; g2.fillStyle = q.col; poly(g2, sx, q); g2.fill(); }
    }
    g2.restore();
  }
  // bøker, klosser, blyant og lampelys oppå hyllene (etter at hyllene er tegnet, før stavene)
  function props(g2, sx, S) {
    const p = planFor(S); g2.save(); g2.globalAlpha = REAL.propAlpha; g2.lineWidth = 1; g2.strokeStyle = 'rgba(0,0,0,.35)';
    for (const q of p.shapes) {
      if (q.kind === 'book') { g2.fillStyle = q.col; poly(g2, sx, q); g2.fill(); g2.stroke(); g2.fillStyle = q.spine; poly(g2, sx, { ...sub(q, 0.12, 0.34), v0: q.v0 + (q.v1 - q.v0) * 0.55, v1: q.v0 + (q.v1 - q.v0) * 0.7 }); g2.fill(); }
      else if (q.kind === 'block') { g2.fillStyle = q.col; poly(g2, sx, q); g2.fill(); g2.stroke(); }
      else if (q.kind === 'pencil') { g2.fillStyle = q.col; poly(g2, sx, sub(q, 0, 0.88)); g2.fill(); g2.fillStyle = '#e8c9a0'; poly(g2, sx, sub(q, 0.88, 1)); g2.fill(); }
    }
    g2.restore();
    if (p.glow) {   // lampen: ett mykt lysfelt oppe til høyre (én radial gradient, ingen skygge)
      const c = sx(p.glow.u, p.glow.v), r = p.glow.r * Math.max(1, (sx(1, 0).x - sx(0, 0).x));
      if (isFinite(c.x) && isFinite(r) && r > 4) { g2.save(); const gr = g2.createRadialGradient(c.x, c.y, 0, c.x, c.y, r); gr.addColorStop(0, `rgba(255,214,130,${REAL.glowAlpha})`); gr.addColorStop(1, 'rgba(255,214,130,0)'); g2.fillStyle = gr; g2.fillRect(c.x - r, c.y - r, r * 2, r * 2); g2.restore(); }
    }
  }
  return { back, props, planFor };
}
