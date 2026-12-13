// R254: tegner oppdragsfiguren (bygg_story_logic.js) på byggelerretet: flate polygoner, ingen skygger, ingen gradienter, ingen nye shadere.
import { figurePlan, figureAt, storySpots } from './bygg_story_logic.js';

export function createStoryView() {
  let spots = null, key = '';
  // g2: 2D-kontekst, sx: (u, v) -> skjerm, S: stedet, mood: 'wait' | 'run' | 'won' | 'lost', t: sekunder
  function draw(g2, sx, S, mood, t) {
    if (!spots || key !== S.id) { spots = storySpots(S); key = S.id; }
    const at = figureAt(spots, mood), p = figurePlan(mood, t), o = sx(at.u, at.v + p.hop), px = Math.abs(sx(1, 0).x - sx(0, 0).x) * p.scale;
    if (!isFinite(o.x) || !isFinite(px) || px < 2) return 0;
    const up = sx(0, 1).y < sx(0, 0).y ? -1 : 1;   // skjermens y peker nedover: v oppover = minus
    g2.save(); g2.lineWidth = 1; g2.strokeStyle = 'rgba(0,0,0,.4)';
    for (const q of p.shapes) { g2.fillStyle = q.fill; g2.beginPath(); q.pts.forEach(([x, y], i) => { const X = o.x + x * px, Y = o.y + up * y * px; if (i) g2.lineTo(X, Y); else g2.moveTo(X, Y); }); g2.closePath(); g2.fill(); g2.stroke(); }
    g2.restore(); return p.shapes.length;
  }
  return { draw };
}
