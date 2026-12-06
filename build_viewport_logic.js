// R231: byggeskjermen mot det SYNLIGE viewport (visualViewport) og treffdiagnose. Ren logikk uten DOM, testet i test_buildviewport.mjs.
// Bakgrunn: på iPhone kan layout-viewport (innerHeight, position:fixed) og synlig viewport avvike ca. 44–50 px når Safari-verktøylinjene vises/skjules.
export const VP = { near: 70, maxAdj: 80, logCap: 12, logEvery: 10, skew: 2 };

const n = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
const half = (v) => Math.round(v * 2) / 2;

// Boksen byggeskjermen skal fylle: det synlige viewport når det finnes, ellers hele vinduet.
export function vpBox(inner, vv) {
  const iw = n(inner && inner.w), ih = n(inner && inner.h);
  if (!vv || !(n(vv.width) > 0) || !(n(vv.height) > 0)) return { left: 0, top: 0, width: iw, height: ih, skew: 0, vv: false };
  const box = { left: half(n(vv.offsetLeft)), top: half(n(vv.offsetTop)), width: half(n(vv.width)), height: half(n(vv.height)), vv: true };
  box.skew = Math.round(Math.max(Math.abs(box.height - ih), Math.abs(box.top)));
  return box;
}
export const isSkewed = (box) => !!box && box.skew > VP.skew;
export const boxSig = (b) => `${b.left}|${b.top}|${b.width}|${b.height}`;
export const boxCss = (b) => `top:${b.top}px;left:${b.left}px;width:${b.width}px;height:${b.height}px;right:auto;bottom:auto`;

// Trykkjustering (⚙ Admin): px, loddrett, negativ = treffpunktet flyttes opp. Begrenset og avrundet.
export const normAdj = (v) => Math.max(-VP.maxAdj, Math.min(VP.maxAdj, Math.round(n(v))));
export const adjustY = (y, adj) => y + normAdj(adj);
export const adjustOn = (adj, pointerType) => normAdj(adj) !== 0 && pointerType !== 'mouse';

// Lander trykket (x, y) innenfor `max` px UNDER en synlig knapp (altså fingeren «for lavt»)? Gir dy (px under knappens nederkant) og knapp-id.
export function nearMiss(x, y, rects, max = VP.near) {
  let best = null;
  for (const r of rects || []) {
    if (!r || !(r.w > 0)) continue;
    const bottom = r.y + r.h, dy = y - bottom;
    if (x < r.x || x > r.x + r.w) continue;
    if (y >= r.y && y <= bottom) return null;   // treffer en knapp
    if (dy > 0 && dy <= max && (!best || dy < best.dy)) best = { dy: Math.round(dy), id: r.id || '' };
  }
  return best;
}

// R234: hvor langt fra knappens TEGNEDE kant lå trykket (y) som utløste den? dy < 0 = over knappen, dy > 0 = under, 0 = på knappen.
export function edgeDist(y, rect) {
  if (!rect || !(rect.h > 0)) return 0; const top = rect.y, bottom = rect.y + rect.h;
  return y < top ? Math.round(y - top) : y > bottom ? Math.round(y - bottom) : 0;
}
export const trigLine = (id, dy, adj = 0) => `trykk utløste ${id || 'knapp'}: ${dy === 0 ? 'på knappen' : `${Math.abs(dy)} px ${dy < 0 ? 'over' : 'under'} tegnet kant`}, trykkjustering ${normAdj(adj)} px`;
export const missLine = (m, env) => `trykk-forskyvning dy=${m.dy} (under ${m.id || 'knapp'}) innerHeight=${env.ih} vv.h=${env.vh} vv.offsetTop=${env.vt} vv.pageTop=${env.vp} scrollY=${env.sy} screen.h=${env.sh}`;

// Teller treffene, så loggen ikke flommer over: de første logges alle, så hver tiende.
export function createDiag() {
  const s = { taps: 0, misses: [], last: null, env: null };
  return {
    tap() { s.taps++; },
    miss(m, env) { s.misses.push(m.dy); s.last = env; s.env = env; const k = s.misses.length; return k <= VP.logCap || k % VP.logEvery === 0; },
    stats() { const a = [...s.misses].sort((x, y) => x - y); return { taps: s.taps, misses: a.length, median: a.length ? a[Math.floor(a.length / 2)] : 0, max: a.length ? a[a.length - 1] : 0, env: s.env }; },
    line(adj = 0, box = null) {
      const t = this.stats(), e = t.env;
      const base = `trykk i byggeskjermen: ${t.taps}, for lavt under knapp: ${t.misses}${t.misses ? ` (median ${t.median} px, størst ${t.max} px)` : ''}, trykkjustering ${normAdj(adj)} px`;
      const vv = box ? `, synlig ${box.width}×${box.height} forskyvning ${box.top} (avvik ${box.skew} px)` : '';
      return base + vv + (e ? `, sist: innerHeight ${e.ih}, vv.h ${e.vh}, offsetTop ${e.vt}, pageTop ${e.vp}, scrollY ${e.sy}, screen.h ${e.sh}` : '');
    },
    reset() { s.taps = 0; s.misses = []; s.last = null; s.env = null; },
  };
}
