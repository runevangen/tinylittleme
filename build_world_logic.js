// R303: Brobygging 2.0, «Bygg i verden»: byggeskjermen ligger gjennomsiktig oppå den ekte 3D-verdenen,
// og 3D-kameraet står i ren sidevisning foran stedet slik at planet z = site.z vises med nøyaktig samme mål
// som byggeskjermens visning (toScreen i build_logic.js). Ren logikk (testes i test_world.mjs); main.js setter kameraet.

// skal «Bygg i verden» brukes nå? når valget er på, ikke i kinomodus. R316: på alle brobrett (scope 'all', standard);
// scope 'lab' gir den gamle oppførselen (bare i Byggeskolen, R227). 3D-tiny (heroOn) følger med, siden den krever bygg i verden.
export const WORLD_SCOPES = ['all', 'lab'];
// R343, R361: «Bygg i verden» uten eget valg (null) er på overalt; et eget valg (true/false) gjelder overalt.
export const worldChoice = (stored) => stored !== false;
export const worldOn = ({ on = false, lab = false, cine = false, scope = 'all' } = {}) => !!on && !cine && (scope === 'lab' ? !!lab : true);

// Kameraet for en visning: byggeskjermens punkt (u, v) ligger i verden på (site.x + u, site.y + v, site.z) (som commitWorld i build.js),
// og vises på skjermen ved x = W/2 + (u − cu)·scale, y = H/2 + oy − (v − cv)·scale (toScreen, uten 2,5D-tilt).
// Skjermens midtpunkt (W/2, H/2) er da u = cu, v = cv + oy/scale. Kameraet står rett foran (+z) og ser langs −z mot planet,
// så høyre på skjermen er +x og opp er +y. Avstanden d gir scale px per enhet i planet: d = H / (2 · scale · tan(fov/2)).
export function worldCam(site, view, W, H, fovDeg = 50) {
  if (!site || !view || !(view.scale > 0) || !(H > 0) || !(W > 0)) return null;
  const t = Math.tan((Math.max(1, Math.min(170, fovDeg)) * Math.PI) / 360);
  const d = H / (2 * view.scale * t);
  const cx = (site.x || 0) + (view.cu || 0), cy = (site.y || 0) + (view.cv || 0) + (view.oy || 0) / view.scale, z = site.z || 0;
  return { pos: [cx, cy, z + d], look: [cx, cy, z], d, fov: fovDeg, aspect: W / H };
}

// Standardverdier: liten synsvinkel (tele) gir nesten flatt sideriss, så hyllenes forkant (foran planet) ligger nær rutenettet.
// Kameraet står da langt unna (forbi rommets fremre vegg): det som ligger helt foran planet skjules, og tåke og fjernplan flyttes med avstanden.
export const WORLD = { fov: 10, hideDz: 1, fogNear: 15, fogFar: 150, farPad: 200, farMin: 400 };
// ligger en boks (verdensgrenser) helt foran planet z = siteZ (mellom kameraet og byggeflaten)? da skjules den mens du bygger
export const inFront = (minZ, siteZ, dz = WORLD.hideDz) => Number.isFinite(minZ) && minZ > (siteZ || 0) + dz;
// tåke og fjernplan for kameraavstanden d (spillets tåke er laget for et følgekamera noen få enheter unna)
export const worldFog = (d) => ({ near: d + WORLD.fogNear, far: d + WORLD.fogFar });
export const worldFar = (d) => Math.max(WORLD.farMin, Math.ceil(d + WORLD.farPad));

// en kort nøkkel for visningen, så kameraet bare settes på nytt når visningen eller skjermen er endret
export const viewKey = (site, view, W, H, fovDeg) => (site && view ? `${site.id}|${view.scale.toFixed(4)}|${(view.cu || 0).toFixed(4)}|${(view.cv || 0).toFixed(4)}|${(view.oy || 0).toFixed(2)}|${W}x${H}|${fovDeg}` : '');

// en lagret «Frys og zoom» (R299, fjernet) slår på «Bygg i verden» én gang
export function migrateFreeze(store) {
  if (!store) return false;
  if (store.get('tlm.buildfreeze', null) === true && store.get('tlm.buildinworld', null) == null) { store.set('tlm.buildinworld', true); store.set('tlm.buildfreeze', false); return true; }
  return false;
}

// R361 (fra Rune, «default nytt for alle»): byggingen fra BETA 1 og 2 er standard på alle brett. Gamle lagrede valg settes til det nye ÉN gang; det du velger etterpå, beholdes.
export const NEW_BUILD = Object.freeze({ buildinworld: null, buildworldscope: 'all', buildhero3d: true, buildcine: true, buildcine3d: 'on', buildwizard: true, buildbounce: true, buildbouncescope: 'all', buildsackcap: 'all', buildsack: true,
  buildphys: 'bro', buildstiff: true, buildfall: true, builddeckwalk: true, buildgait: true, buildkollaps: true, buildbrkflow: true, buildstrain: true, buildtension: true });
export function migrateNewBuild(store) {
  if (!store || store.get('tlm.newbuild361', false) === true) return [];
  const ch = []; for (const [k, v] of Object.entries(NEW_BUILD)) { const cur = store.get('tlm.' + k, null); if (cur !== null && cur !== v) { store.set('tlm.' + k, v); ch.push(k); } }
  store.set('tlm.newbuild361', true); return ch;
}

// Spillets elementer som ligger under byggeskjermen (z-index < 7) og ville synes gjennom når den er gjennomsiktig:
// knapper, HUD, infokort (sted N/16), meldinger (toast), mål og merker. ⚑ (#qbtn/#qpop) ligger over byggeskjermen med vilje og står ikke her.
export const WORLD_HIDDEN = ['hud', 'fps', 'xhair', 'cues', 'bubble', 'stam', 'offscreen', 'compass', 'hint', 'stick', 'btnGrab', 'btnCarry', 'btnCenter', 'btnMap', 'btnList', 'btnTags', 'ledNav', 'btnFly', 'btnJump', 'tags', 'flyHint', 'bar', 'ovhint', 'minimap', 'ovdots', 'topband', 'questLine', 'soundPill', 'goalChip',
  'infocard', 'toast', 'goals', 'wayPeek', 'wmark', 'wcross', 'guideEdge', 'floodVig', 'fhVig', 'bossbar', 'btnBuild', 'btnBuildSpan', 'btnBuildCard'];
// CSS for byggeskjermen i denne modusen: ingen egen bakgrunn, og spillets egne elementer (stikke, HOPP, GREP, infokort …) synes ikke gjennom
export const WORLD_CSS = `#bld.inworld{background:transparent}
${WORLD_HIDDEN.map(id => `body.bldworld #${id}`).join(',')}{visibility:hidden!important}`;
