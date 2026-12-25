// R304: Brobygging 2.0, «Bygg i verden»: den ekte 3D-tiny (hero i main.js) går over broen i PRØV i stedet for den tegnede 2D-figuren.
// Ren logikk (ingen DOM, ingen three.js): build.js gir fysikkfiguren slik den tegnes (u, tegnet midt-høyde v med fot-høyden fra
// build_walk_logic.js, R292/R298), og main.js plasserer og animerer 3D-figuren etter dette. Testes i test_hero3d.mjs.
import { WALKV } from './build_walk_logic.js';
import { siteStart, siteGoal } from './build_phys.js';

export const HERO3D = {
  toCam: 0.35,     // radianer: figuren ser mot målet, men er vridd litt mot kameraet (ellers ser du ham bare i ren profil)
  turn: 10,        // hvor raskt han snur seg (per s)
  lookTurn: 6,     // R374: roligere når han vender seg mot trollmannen
  pack0: 1, packK: 0.35, packMax: 2.2,   // sekken på ryggen vokser med sekkstørrelsen (R291), men holdes innenfor kroppen
  deadU: 0.05,     // så nær målet (enheter) teller som «framme» (da beholdes retningen)
};

// skal 3D-tiny brukes nå? bare i «Bygg i verden» (R303), med valget på, og bare for en vanlig figur (bil/kolonne tegnes fortsatt i 2D)
export const heroOn = ({ world = false, on = true, load = 'figure' } = {}) => !!world && !!on && load !== 'car' && load !== 'convoy';

// R379 (fra Rune): tiny skal aldri gå i løse lufta når broen slutter. Brotesten regner med gulv rett bortenfor broen, men hylla kan stå lenger inn (kjokk1: 2 enheter).
// Da svinger 3D-tiny inn på den ekte hylla på den siste biten av broen. Bare der figuren tegnes (dybden); fysikken i prøven er uendret.
export const ASHORE = { before: 2.4, after: 0.7, inset: 0.6, max: 5, tol: 0.15 };
export function ashoreOf(site, boxes) {
  const out = [], deck = Array.isArray(site?.deck) ? site.deck : [], g = site ? siteGoal(site) : null, s = site ? siteStart(site) : null; if (!deck.length || !Number.isFinite(g.u) || !Number.isFinite(s.u)) return out;
  const solid = (boxes || []).filter((b) => b.min && b.max && !b.built && !b.carried);
  for (const [p, q] of [[g, s], [s, g]]) {
    const dk = deck.find((d) => p.u >= d.u0 - 0.01 && p.u <= d.u1 + 0.01); if (!dk) continue;
    const dir = p.u > q.u ? 1 : -1, edge = dir > 0 ? dk.u0 : dk.u1, top = (site.y || 0) + (dk.top || 0), far = (p.u - edge) * dir, us = []; for (let t = Math.min(ASHORE.after, far); t <= far + 1e-6; t += 0.4) us.push(edge + t * dir);
    const at = (u, z) => solid.some((b) => { const x = (site.x || 0) + u; return Math.abs(b.max[1] - top) < ASHORE.tol && x >= b.min[0] && x <= b.max[0] && z >= b.min[2] && z <= b.max[2]; });
    const ok = (dz, m) => us.every((u) => at(u, (site.z || 0) + dz) && at(u, (site.z || 0) + dz + m)); if (!us.length || ok(0, 0)) continue;
    for (let d = 0.1, hit = false; d <= ASHORE.max && !hit; d += 0.1) for (const k of [-1, 1]) if (ok(d * k, -ASHORE.inset * k)) { out.push({ edge, dir, dz: d * k }); hit = true; break; }
  }
  return out;
}
const shores = new WeakMap();
export const setAshore = (site, boxes) => { const a = ashoreOf(site, boxes); if (a.length) shores.set(site, a); else shores.delete(site); return a; };
// hvor langt inn tiny er ved u: { dz, k } der k = dz per enhet i u (til kroppens retning)
export function shoreAt(site, u) {
  const L = ASHORE.before + ASHORE.after; let dz = 0, k = 0;
  for (const a of shores.get(site) || []) { const t = Math.min(1, Math.max(0, ((u - a.edge) * a.dir + ASHORE.before) / L)); dz += a.dz * t * t * (3 - 2 * t); k += a.dz * 6 * t * (1 - t) / L * a.dir; }
  return { dz, k };
}
// kroppen snur med kursen: så mye må retningen dreies når han går dir (±1) langs broen
export const shoreYaw = (site, u, dir) => { const { k } = shoreAt(site, u); return k ? Math.atan(k * dir) * -dir : 0; };

// fysikkfiguren (byggeskjermens tall) → 3D-posisjon for figurens føtter: punktet (u, v) i byggeskjermen ligger i verden på
// (site.x + u, site.y + v, site.z) (som commitWorld i build.js og worldCam i build_world_logic.js). v er tegnet midt-høyde, føttene er r under.
export function heroPos(site, fig) {
  if (!site || !fig) return null;
  return [(site.x || 0) + fig.u, (site.y || 0) + fig.v - (fig.r || 0), (site.z || 0) + shoreAt(site, fig.u).dz];
}

// retning mot målet: +1 = mot høyre (+x), −1 = mot venstre. Står han i mål (eller uten mål), beholdes forrige retning, ellers farten.
export function heroDir(site, fig, prev = 1) {
  const g = site?.goal?.u, s = site?.start?.u;
  if (Number.isFinite(g) && Number.isFinite(s) && fig && g !== s && (fig.u - g) * (g - s) >= 0) return g > s ? 1 : -1;   // R374: i mål eller litt forbi: fortsatt i gangretningen (før snudde han seg tilbake mot målpunktet)
  if (Number.isFinite(g) && fig && Math.abs(g - fig.u) > HERO3D.deadU) return g > fig.u ? 1 : -1;
  if (fig && Math.abs(fig.vx || 0) > 0.05) return fig.vx > 0 ? 1 : -1;
  return prev < 0 ? -1 : 1;
}
// kroppens dreining (three.js: figuren ser langs (sin yaw, cos yaw); kameraet står på +z)
export const heroYaw = (dir, toCam = HERO3D.toCam) => (dir < 0 ? -1 : 1) * (Math.PI / 2 - toCam);
// myk snuing mot målet, korteste vei rundt
export function turnTo(yaw, target, dt, rate = HERO3D.turn) {
  const d = ((target - yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return yaw + d * Math.min(1, Math.max(0, rate * dt));
}
// R374 (fra Rune): blikket mot trollmannen: vinkelen fra føttene p til et punkt q ([x, y, z] i verden), eller null når punktet mangler eller ligger der han står
export function lookYaw(p, q) { if (!p || !q) return null; const dx = q[0] - p[0], dz = q[2] - p[2]; return Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : null; }
// skrittfase i takt med 2D-figuren: drawSackFigure svinger beina med sin(legT(u)·8) = sin(u·π/stride), så ett skritt = WALKV.stride
export const heroPhase = (u) => (((u * Math.PI) / WALKV.stride) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
// sekken på 3D-figuren (skala på hero.packG)
export const packScale = (size = 1) => Math.max(HERO3D.pack0, Math.min(HERO3D.packMax, HERO3D.pack0 + HERO3D.packK * ((+size || 1) - 1)));

// kroppsspråk i stedet for R301-ansiktene: jubel i mål, bekymret ved sjokk/tap, ellers ingenting
export function heroMood({ state = 'run', face = '' } = {}) {
  if (state === 'won' || face === 'cheer') return 'happy';
  if (state === 'lost' || face === 'shock') return 'worry';
  return '';
}

// en spiller-lik figur til poseHero/animateHero (main.js) slik at 3D-tiny bruker spillets egen gange-, hopp- og fallanimasjon.
// Bare feltene de leser for tilstandene 'ground' og 'air'; spillets ekte player røres ikke (R304 krav 4).
export function heroProxy(site, fig, { dir = 1, yaw = heroYaw(dir), airT = 0, landT = 1, stamina = 100 } = {}) {
  const p = heroPos(site, fig) || [0, 0, 0], on = !!fig?.supported, vx = fig?.vx || 0;
  return {
    x: p[0], y: p[1], z: p[2], vx, vy: on ? 0 : fig?.vy || 0, vz: 0, fx: Math.sin(yaw), fz: Math.cos(yaw),
    state: on ? 'ground' : 'air', onGround: on, gait: heroPhase(fig?.u || 0), stepLen: WALKV.stride,
    carry: null, reach: 0, recover: 0, windup: 0, skid: false, sliding: false, stepDy: 0, pushT: 0, rollT: 0,
    stam: stamina, landT, landImpact: 0, airT, climbMove: 0, climbPh: 0, hangMove: 0, mantle: null,
  };
}

// logglinje for en prøve med 3D-tiny
export const heroLog = (id, what, pos) => `R304 3D-tiny ${id || ''}: ${what}${pos ? ` (${pos.map((n) => n.toFixed(2)).join(', ')})` : ''}`;
