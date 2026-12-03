// R214: tydeligere fallhøyde (tegningen). Logikken ligger i fallheight_logic.js.
// (1) Materialene på gulv, vegg og tak får en svak utvidelse i fargen: det som ligger langt under øynene dine blir mørkere og får blå dybdetåke (en uniform, ingen ny geometri/tekstur/lys/tegnekall).
// (2) En DOM-vignett (ett element) som kommer rolig når du står helt ytterst på en høy kant. (3) update() gir tilbake vindnivået som main.js gir til lyden.
import { FH_K, FH_MIN_H, effectiveLevel, heightOver, depthFactor, windLevel, edgeProximity, edgeOpacity, approach } from './fallheight_logic.js';

const FRAG_FUNCS = `varying vec3 vFhP; uniform float uFhK, uFhY;`;
const FRAG_MAIN = `
  if (uFhK > 0.01) {
    float below = smoothstep(2.0, 22.0, uFhY - vFhP.y) * uFhK;                    // hvor langt under øynene flaten ligger, skalert med høyden du står i
    diffuseColor.rgb *= 1.0 - 0.34 * below;                                          // mørkere gulv og vegg langt der nede
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.31, 0.40), 0.22 * below); // svak kald dybdetåke
  }`;
const CSS = `#fhVig{position:fixed;inset:0;z-index:3;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,#0a0e1800 52%,#0a0e18e6 100%);transition:opacity .25s}
body.ovview #fhVig{display:none}`;

export function makeFallHeight({ THREE, floorY = 0, boxes = [], gfxLow = false, lowOn = false, level = 'light', doc = typeof document !== 'undefined' ? document : null }) {
  if (gfxLow) return null;                                  // Enkel grafikk: ingen shader-utvidelse og ingen vignett
  const U = { uFhK: { value: 0 }, uFhY: { value: 0 } };    // delt av alle flater i brettet
  let cur = 'off', vig = null, lastOp = -1, edgeSm = 0, depthSm = 0, tick = 0, edgeRaw = 0, frames = 0;
  const setLevel = (setting, o = {}) => { cur = effectiveLevel(setting, { gfxLow, lowOn, ...o }); if (cur === 'off') { U.uFhK.value = 0; depthSm = 0; edgeSm = 0; setVig(0); } return cur; };
  function setVig(op) {
    if (!doc) return; const v = Math.round(op * 50) / 50;
    if (!vig) { if (!doc.getElementById('fhcss')) { const s = doc.createElement('style'); s.id = 'fhcss'; s.textContent = CSS; doc.head.appendChild(s); } vig = doc.createElement('div'); vig.id = 'fhVig'; doc.body.appendChild(vig); }
    if (v !== lastOp) { lastOp = v; vig.style.opacity = String(v); }
  }
  setLevel(level);
  const KEY = 'fh1';
  const apply = (mat) => {
    if (!mat || mat.userData.fallHeight) return mat;
    mat.userData.fallHeight = true; const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.onBeforeCompile = (sh, rd) => {
      prev?.call(mat, sh, rd);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFhP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFhP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_FUNCS).replace('#include <map_fragment>', '#include <map_fragment>' + FRAG_MAIN);
    };
    mat.customProgramCacheKey = () => (pk ? pk + '|' : '') + KEY; mat.needsUpdate = true;
    const clone = mat.clone;
    mat.clone = function () { const c = clone.call(this); delete c.userData.fallHeight; apply(c); return c; };
    return mat;
  };
  // Hver ramme (spillmodus): s = { x, y, z, standing, play }. Returnerer { depth, wind, edge, opacity }.
  function update(s, dt = 1 / 60) {
    const off = { depth: 0, wind: 0, edge: 0, opacity: 0 };
    if (cur === 'off' || !s || !s.play) { if (depthSm || edgeSm) { depthSm = 0; edgeSm = 0; U.uFhK.value = 0; setVig(0); } return off; }
    const h = heightOver(s.y, floorY), K = FH_K[cur];
    depthSm = approach(depthSm, depthFactor(h) * K.depth, dt, 3);
    U.uFhK.value = depthSm < 0.005 ? 0 : depthSm; U.uFhY.value = s.y + 1.2;
    if (frames++ % 4 === 0) edgeRaw = s.standing ? edgeProximity(boxes, s.x, s.y, s.z, floorY) : 0;   // regnes hver fjerde ramme; bare mens du står
    if (!s.standing) edgeRaw = 0;
    edgeSm = approach(edgeSm, edgeRaw, dt, 3.5);
    const op = edgeOpacity(edgeSm, h, cur); setVig(op); tick++;
    return { depth: depthSm, wind: windLevel(h, cur), edge: edgeSm, opacity: op };
  }
  return { apply, setLevel, update, params: { K: FH_K }, uniforms: U, get level() { return cur; }, KEY, dispose() { vig?.remove(); vig = null; } };
}
