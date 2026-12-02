// R205: veggdetaljer (tegningen). Utvider veggmaterialene med noen linjer i fargen: mønster per rom, flekker/skitt, fot- og taklist som tone på flaten.
// Ingen ny geometri, tekstur eller tegnekall. Nivået (av/lett/full) er en uniform og kan byttes uten omkompilering. Logikken ligger i wall_decor_logic.js.
import { wallParams, WD_K, effectiveLevel } from './wall_decor_logic.js';

const FRAG_FUNCS = `varying vec3 vWdP; varying vec3 vWdN; uniform float uWdK, uWdFull, uWdStyle, uWdSeed, uWdH, uWdTrim, uWdFloor;
float wdH(vec2 p) { p = fract((p + uWdSeed) * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float wdN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wdH(i), wdH(i + vec2(1.0, 0.0)), f.x), mix(wdH(i + vec2(0.0, 1.0)), wdH(i + vec2(1.0, 1.0)), f.x), f.y); }
float wdLine(float d, float w) { return 1.0 - smoothstep(w * 0.5, w, abs(d)); }`;
const FRAG_MAIN = `
  if (uWdK > 0.01 && abs(vWdN.y) < 0.5) {
    float K = uWdK, wdm = 1.0;
    vec2 q = vec2(abs(vWdN.x) > abs(vWdN.z) ? vWdP.z : vWdP.x, vWdP.y - uWdFloor);
    float u = q.x, h = q.y;
    if (uWdStyle < 1.5) {                                   // striper over en lav list
      float R = 15.0;
      if (h > R) wdm *= 1.0 + (step(0.5, fract(u / 7.0)) - 0.5) * 0.2 * K; else wdm *= 1.0 - 0.07 * K;
      wdm *= 1.0 + 0.18 * K * wdLine(h - R, 0.9) - 0.2 * K * wdLine(h - R + 0.8, 0.5);
    } else if (uWdStyle < 2.5) {                            // panel i nedre del med profilerte felt
      float R = 17.0, uc = fract(u / 11.0), gx = min(uc, 1.0 - uc) * 11.0;
      if (h < R) {
        float ed = min(gx - 1.2, min(h - 2.8, R - 2.0 - h));
        wdm *= 1.0 - 0.18 * K * wdLine(ed, 0.5);
        wdm *= ed > 0.0 ? 1.0 + 0.05 * K : 1.0 - 0.04 * K;
      }
      wdm *= 1.0 + 0.18 * K * wdLine(h - R, 1.0) - 0.22 * K * wdLine(h - R + 0.9, 0.5);
    } else if (uWdStyle < 3.5) {                            // bad: dekorrad av fliser og linjer
      float band = wdLine(h - 25.5, 5.0);
      wdm *= 1.0 - 0.16 * K * band;
      wdm *= 1.0 - 0.3 * K * (wdLine(h - 23.0, 0.35) + wdLine(h - 28.0, 0.35));
    } else if (uWdStyle < 4.5) {                            // tre: liggende bord med skjøter og åre
      float pr = h / 4.8, row = floor(pr), fp = fract(pr);
      wdm *= 1.0 + (wdH(vec2(row, 1.0)) - 0.5) * 0.24 * K;
      wdm *= 1.0 - 0.3 * K * (1.0 - smoothstep(0.0, 0.05, fp));
      wdm *= 1.0 + (wdN(vec2(u * 0.09 + row * 7.0, h * 2.2)) - 0.5) * 0.22 * K;
      float jx = fract((u + wdH(vec2(row, 4.0)) * 36.0) / 36.0);
      wdm *= 1.0 - 0.25 * K * (1.0 - smoothstep(0.0, 0.015, jx));
    } else {                                                // tapet: lite mønster og svake striper
      vec2 g = fract(q / 8.0 + vec2(0.5 * mod(floor(q.y / 8.0), 2.0), 0.0)) - 0.5;
      wdm *= 1.0 - 0.11 * K * (1.0 - smoothstep(0.12, 0.2, length(g)));
      wdm *= 1.0 + (step(0.5, fract(u / 16.0)) - 0.5) * 0.06 * K;
    }
    if (uWdTrim > 0.5) {                                    // fotlist og taklist som tone på flaten
      wdm *= 1.0 + 0.1 * K * (1.0 - step(1.6, h)) - 0.3 * K * wdLine(h - 1.6, 0.35);
      float tc = uWdH - h;
      wdm *= 1.0 + 0.08 * K * (1.0 - step(1.2, tc)) - 0.25 * K * wdLine(tc - 1.2, 0.35);
    }
    wdm *= 1.0 + (wdN(q * 0.07) - 0.5) * 0.18 * K;          // falmet farge
    wdm *= 1.0 - 0.15 * K * (1.0 - smoothstep(0.0, 7.0, h)); // skitt nederst
    wdm *= 1.0 - 0.08 * K * smoothstep(uWdH - 6.0, uWdH, h); // mørkere under taket
    vec2 c = floor(q / 9.0); float hb = wdH(c + 7.0);       // flekker: små partier av veggen
    if (hb > 0.5) {
      vec2 ctr = (c + vec2(0.3 + 0.4 * wdH(c + 1.3), 0.3 + 0.4 * wdH(c + 2.7))) * 9.0;
      float rr = 1.2 + 2.6 * wdH(c + 4.1), d = length(q - ctr) / rr * (0.8 + 0.4 * wdN(q * 0.9));
      float s = wdH(c + 5.5) > 0.3 ? -0.2 : 0.08;
      wdm *= 1.0 + s * K * (1.0 - smoothstep(0.2, 1.0, d));
    }
    float st = smoothstep(0.8, 0.97, wdN(vec2(u * 0.8, 3.0)));  // striper av vann/skitt nedover
    wdm *= 1.0 - 0.12 * K * st * clamp(1.0 - h / uWdH, 0.0, 1.0) * (0.4 + 0.6 * uWdFull);
    if (uWdFull > 0.5 && h > 5.0 && h < 17.0) {             // fingeravtrykk (full)
      vec2 fc = floor(q / 4.0); float hf = wdH(fc + 11.0);
      if (hf > 0.86) { vec2 fo = (fc + vec2(0.3 + 0.4 * wdH(fc + 2.0), 0.3 + 0.4 * wdH(fc + 3.0))) * 4.0; float fd = length((q - fo) * vec2(1.0, 0.7));
        wdm *= 1.0 - 0.13 * (1.0 - smoothstep(0.25, 0.55, fd)) * (0.6 + 0.4 * wdN(q * 6.0)); }
    }
    diffuseColor.rgb *= wdm;
  }`;

export function makeWallDecor({ THREE, levelId, room, levelName = '', floorY = 0, gfxLow = false, lowOn = false, level = 'light' }) {
  if (gfxLow) return null;                                  // Enkel grafikk: ingen shader-utvidelse (ingen nye programmer)
  const P = wallParams(levelId, room, { levelName });
  const U = { uWdK: { value: 0 }, uWdFull: { value: 0 }, uWdStyle: { value: P.code }, uWdSeed: { value: P.seed }, uWdH: { value: P.height }, uWdTrim: { value: P.trim }, uWdFloor: { value: floorY } };   // delt av alle vegger i brettet
  let cur = 'off';
  const setLevel = (setting, o = {}) => { cur = effectiveLevel(setting, { gfxLow, lowOn, ...o }); U.uWdK.value = WD_K[cur]; U.uWdFull.value = cur === 'full' ? 1 : 0; return cur; };
  setLevel(level);
  const KEY = 'wd1';
  const apply = (mat) => {
    if (!mat || mat.userData.wallDecor) return mat;
    mat.userData.wallDecor = true; const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, rd) => {
      prev?.call(mat, sh, rd);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWdP; varying vec3 vWdN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWdP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWdN = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_FUNCS).replace('#include <map_fragment>', '#include <map_fragment>' + FRAG_MAIN);
    };
    mat.customProgramCacheKey = () => KEY; mat.needsUpdate = true;
    const clone = mat.clone;   // utoningskopien (gjennomsiktig) skal ha samme utseende
    mat.clone = function () { const c = clone.call(this); delete c.userData.wallDecor; apply(c); return c; };
    return mat;
  };
  return { apply, setLevel, params: P, uniforms: U, get level() { return cur; }, KEY };
}
