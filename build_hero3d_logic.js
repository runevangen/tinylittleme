// R304: Brobygging 2.0, «Bygg i verden»: den ekte 3D-tiny (hero i main.js) går over broen i PRØV i stedet for den tegnede 2D-figuren.
// Ren logikk (ingen DOM, ingen three.js): build.js gir fysikkfiguren slik den tegnes (u, tegnet midt-høyde v med fot-høyden fra
// build_walk_logic.js, R292/R298), og main.js plasserer og animerer 3D-figuren etter dette. Testes i test_hero3d.mjs.
import { WALKV } from './build_walk_logic.js';

export const HERO3D = {
  toCam: 0.35,     // radianer: figuren ser mot målet, men er vridd litt mot kameraet (ellers ser du ham bare i ren profil)
  turn: 10,        // hvor raskt han snur seg (per s)
  lookTurn: 6,     // R374: roligere når han vender seg mot trollmannen
  pack0: 1, packK: 0.35, packMax: 2.2,   // sekken på ryggen vokser med sekkstørrelsen (R291), men holdes innenfor kroppen
  deadU: 0.05,     // så nær målet (enheter) teller som «framme» (da beholdes retningen)
};

// skal 3D-tiny brukes nå? bare i «Bygg i verden» (R303), med valget på, og bare for en vanlig figur (bil/kolonne tegnes fortsatt i 2D)
export const heroOn = ({ world = false, on = true, load = 'figure' } = {}) => !!world && !!on && load !== 'car' && load !== 'convoy';

// fysikkfiguren (byggeskjermens tall) → 3D-posisjon for figurens føtter: punktet (u, v) i byggeskjermen ligger i verden på
// (site.x + u, site.y + v, site.z) (som commitWorld i build.js og worldCam i build_world_logic.js). v er tegnet midt-høyde, føttene er r under.
export function heroPos(site, fig) {
  if (!site || !fig) return null;
  return [(site.x || 0) + fig.u, (site.y || 0) + fig.v - (fig.r || 0), site.z || 0];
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
