// R208: romlys (tegningen). Utvider materialene på vegg, gulv og tak med tre svake effekter i fargen: varm/kald side, mørkere kanter (vegg mot gulv, tak og hjørne), rolige variasjoner på store flater.
// Ingen ny geometri, tekstur, lyskilde eller tegnekall; nivået (av/lett/full) er en uniform og kan byttes uten omkompilering. Logikken ligger i room_light_logic.js.
import { lightParams, RL_K, effectiveLevel } from './room_light_logic.js';

const FRAG_FUNCS = `varying vec3 vRlP; varying vec3 vRlN; uniform float uRlK, uRlFull, uRlSeed, uRlH, uRlFloor; uniform vec2 uRlDir, uRlC, uRlHalf; uniform vec4 uRlB;
float rlH(vec2 p) { p = fract((p + uRlSeed) * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float rlN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rlH(i), rlH(i + vec2(1.0, 0.0)), f.x), mix(rlH(i + vec2(0.0, 1.0)), rlH(i + vec2(1.0, 1.0)), f.x), f.y); }`;
const FRAG_MAIN = `
  if (uRlK > 0.01) {
    float K = uRlK, m = 1.0; vec3 tint = vec3(1.0);
    vec3 P = vRlP; bool horiz = abs(vRlN.y) > 0.5;
    float side = clamp(dot((P.xz - uRlC) / uRlHalf, uRlDir), -1.0, 1.0);          // -1 skyggesiden .. +1 vindussiden
    tint = mix(vec3(0.955, 0.985, 1.05), vec3(1.05, 1.012, 0.935), side * 0.5 + 0.5); // kald i skyggen, varm mot vinduet
    m *= 1.0 + 0.05 * side;
    float dx = min(P.x - uRlB.x, uRlB.z - P.x), dz = min(P.z - uRlB.y, uRlB.w - P.z), h = P.y - uRlFloor, tc = uRlH - P.y;
    if (horiz) {                                                                      // gulv og tak: mørkere inn mot veggene
      float dw = max(0.0, min(dx, dz));
      m *= 1.0 - 0.2 * K * (1.0 - smoothstep(0.0, 9.0, dw));
    } else {                                                                          // vegg: mot gulv, mot tak og i hjørnene
      float dc = max(0.0, abs(vRlN.x) > abs(vRlN.z) ? dz : dx);
      m *= 1.0 - 0.16 * K * (1.0 - smoothstep(0.0, 5.5, h));
      m *= 1.0 - 0.14 * K * (1.0 - smoothstep(0.0, 5.0, tc));
      m *= 1.0 - 0.17 * K * (1.0 - smoothstep(0.0, 6.5, dc));
    }
    vec2 q = horiz ? P.xz : vec2(abs(vRlN.x) > abs(vRlN.z) ? P.z : P.x, P.y);        // rolige flekker av lys og skygge (to oktaver, ingen gjentakelse)
    float n = rlN(q * 0.045) * 0.65 + rlN(q * 0.13 + 17.0) * 0.35;
    m *= 1.0 + (n - 0.5) * (0.12 + 0.08 * uRlFull) * K * 2.0;
    diffuseColor.rgb *= mix(vec3(1.0), tint, K) * m;
  }`;

export function makeRoomLight({ THREE, levelId, room, windows = [], sun, floorY = 0, gfxLow = false, lowOn = false, level = 'light' }) {
  if (gfxLow) return null;                                  // Enkel grafikk: ingen shader-utvidelse (ingen nye programmer)
  const P = lightParams(levelId, room, windows, sun, floorY);
  const V2 = (x, y) => (THREE.Vector2 ? new THREE.Vector2(x, y) : { x, y }), V4 = (x, y, z, w) => (THREE.Vector4 ? new THREE.Vector4(x, y, z, w) : { x, y, z, w });
  const U = { uRlK: { value: 0 }, uRlFull: { value: 0 }, uRlSeed: { value: P.seed }, uRlH: { value: P.height }, uRlFloor: { value: P.floorY }, uRlDir: { value: V2(P.dir[0], P.dir[1]) }, uRlC: { value: V2(P.cx, P.cz) }, uRlHalf: { value: V2(P.hx, P.hz) }, uRlB: { value: V4(...P.bounds) } };   // delt av alle flater i brettet
  let cur = 'off';
  const setLevel = (setting, o = {}) => { cur = effectiveLevel(setting, { gfxLow, lowOn, ...o }); U.uRlK.value = RL_K[cur]; U.uRlFull.value = cur === 'full' ? 1 : 0; return cur; };
  setLevel(level);
  const KEY = 'rl1';
  const apply = (mat) => {
    if (!mat || mat.userData.roomLight) return mat;
    mat.userData.roomLight = true; const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';   // veggdetaljer (R205) kan sitte der fra før: nøklene settes sammen
    mat.onBeforeCompile = (sh, rd) => {
      prev?.call(mat, sh, rd);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRlP; varying vec3 vRlN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRlP = (modelMatrix * vec4(transformed, 1.0)).xyz; vRlN = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_FUNCS).replace('#include <map_fragment>', '#include <map_fragment>' + FRAG_MAIN);
    };
    mat.customProgramCacheKey = () => (pk ? pk + '|' : '') + KEY; mat.needsUpdate = true;
    const clone = mat.clone;   // utoningskopien (gjennomsiktig) skal ha samme utseende
    mat.clone = function () { const c = clone.call(this); delete c.userData.roomLight; apply(c); return c; };
    return mat;
  };
  return { apply, setLevel, params: P, uniforms: U, get level() { return cur; }, KEY };
}
