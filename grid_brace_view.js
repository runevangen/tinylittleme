// R238: tegner et lite symbol (gul ring med skråstrek) ved enden av en løs støtte: en stav over eller under veien som ikke er med i noen trekant og derfor ikke hjelper dekket (grid_brace_logic.js).
// Ingen tekstflom: bare symbolet, og én kort melding første gang i en økt (hjelpen står bak (i)). Delt av broene og Byggeskolen (R101); bak ⚙-valget `buildbrace` (Spill). Gjør aldri noe av seg selv.
import { looseRods, looseSpot } from './grid_brace_logic.js';
import { roadRodIds, isGrid } from './grid_logic.js';

export function createBraceMark({ T, toast, logEv, getB, site, isSim, getCfg = () => ({ on: true }) }) {
  let sig = '', list = [], told = false;
  const active = () => { const s = site(), B = s && getB(); return !!getCfg().on && !!B && isGrid(B) && !isSim(); };
  const compute = () => {
    const B = getB(), G = B.rg, key = G.rods.map((r) => r.id + r.a + r.b + r.mat).join(',');
    if (key === sig) return list; sig = key;
    list = looseRods(B, roadRodIds(B)).map((r) => ({ id: r.id, ...looseSpot(G, r) })).filter((x) => x.u !== undefined);
    if (list.length) { logEv('bygg', `løs støtte: ${list.map((x) => x.id).join(', ')} (${site()?.id})`); if (!told) { told = true; toast?.(T('brace.loose')); } }
    return list;
  };
  function draw(sx, tNow, g2) {
    if (!active()) return; const items = compute(); if (!items.length) return;
    g2.save(); g2.lineCap = 'round';
    for (const it of items) {
      const p = sx(it.u, it.v), k = 0.5 + 0.5 * Math.sin(tNow * 3), r = 11 + 1.5 * k;
      g2.beginPath(); g2.arc(p.x, p.y, r, 0, 7); g2.fillStyle = 'rgba(14,20,36,.78)'; g2.fill(); g2.strokeStyle = '#ffd23f'; g2.lineWidth = 2.5; g2.stroke();
      g2.beginPath(); g2.moveTo(p.x - r * 0.62, p.y + r * 0.62); g2.lineTo(p.x + r * 0.62, p.y - r * 0.62); g2.stroke();
    }
    g2.restore();
  }
  const reset = () => { sig = ''; list = []; };
  return { draw, reset, get loose() { return list; }, compute: () => (active() ? compute() : []) };
}
