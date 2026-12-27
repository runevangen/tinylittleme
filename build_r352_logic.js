// R352 (Fra tester: Rune, v2.433): «tiny går fortsatt litt gjennom plankene». R331/R337 holdt ROTA til 3D-tiny (punktet mellom føttene) oppå dekket,
// men sålene tegnes av gangarten (IK-beina, R320-gangarten, R342-sats og hopp) og kan ligge lavere enn rota, og på skrå deler, ved skjøter og når dekket
// bøyer seg står foten et annet sted enn rota. Her måles de EKTE sålene (laveste punkt av hver støvel i verden) mot de bygde delene slik 3D-filmen tegner
// dem, og hele figuren løftes mykt så ingen såle står inne i en planke (toleranse 0,02 enheter).
// Ren logikk (ingen DOM, ingen three.js: leser bare matrixWorld.elements). Testes i test_r352.mjs; live: tools/live_r352_fot.cjs.
import { smoothDamp } from './build_c3smooth_logic.js';

export const R352_DEF = Object.freeze({
  on: true,       // ⚙ admin «Føttene oppå plankene (R352)» (tlm.r352)
  tol: 0.02,      // kravet: ingen såle mer enn så langt inne i dekket
  aim: 0.004,     // løftet sikter litt over toppen (avrunding og glatting skal ikke ta ham ned i planken)
  legMax: 0.18,   // kroppen henger aldri mer enn så langt etter det som trengs; resten tar beina (hvert bein løftes for seg, se legFix)
  upT: 0.15,      // kroppen opp: myk fjær (ingen rykk; beina tar det kroppen ikke rekker)
  downT: 0.25,    // ned igjen når foten er fri: roligere
  maxLift: 0.5,   // aldri løft mer enn dette (en fot dypt inne i en del er ikke dekket han står på: han faller forbi en kant)
  steep: 0.34,    // deler brattere enn ~70° (|cos| under dette) er ikke noe å stå på (som groundAt)
});
export const R352 = { ...R352_DEF };
export function setR352(c = {}) { if (c.on !== undefined) R352.on = !!c.on; return R352; }
export const resetR352 = () => Object.assign(R352, R352_DEF);

// sålen på støvelen i footG sitt eget rom (hero.js: såle og hæl, undersiden ved y ≈ −0,037, fra hælen z −0,055 til tåa z 0,127, bredde ±0,046)
export const SOLE_PTS = Object.freeze([[-0.046, -0.037, -0.055], [0.046, -0.037, -0.055], [-0.046, -0.037, 0.036], [0.046, -0.037, 0.036], [-0.046, -0.037, 0.127], [0.046, -0.037, 0.127]]);
// laveste punkt av sålen i verden (obj.matrixWorld må være oppdatert). out gjenbrukes (ingen nye arrays per bilde)
export function soleLow(obj, out = [0, 0, 0]) {
  const e = obj && obj.matrixWorld && obj.matrixWorld.elements; if (!e) return null;
  let best = Infinity;
  for (const p of SOLE_PTS) {
    const x = e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], y = e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], z = e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14];
    if (y < best) { best = y; out[0] = x; out[1] = y; out[2] = z; }
  }
  return out;
}
// laveste punkt av en kule med radius r rundt obj sitt origo (kneet, hero.js: r 0,046 i leggens rom), i verden
export function kneeLow(obj, r = 0.046, out = [0, 0, 0]) {
  const e = obj && obj.matrixWorld && obj.matrixWorld.elements; if (!e) return null;
  const sy = Math.hypot(e[4], e[5], e[6]);
  out[0] = e[12]; out[1] = e[13] - r * sy; out[2] = e[14]; return out;
}
// hvor langt (loddrett) punktet er under toppen av en bygd del det står INNE i (obs = skrå bokser { x, y, z, a, l, h, d } som 3D-filmen tegner).
// null = ikke inne i noen del (over dekket, i lufta, eller under en del han faller forbi teller ikke). Bratte deler teller ikke (ikke noe å stå på).
export function penIn(x, y, z, obs, { steep = R352.steep } = {}) {
  let best = null;
  for (const o of obs || []) {
    if (!o || Math.abs(z - o.z) > o.d / 2) continue;
    const c = Math.cos(o.a || 0), s = Math.sin(o.a || 0); if (Math.abs(c) < steep) continue;
    const dx = x - o.x, dy = y - o.y, u = dx * c + dy * s, v = -dx * s + dy * c;
    if (Math.abs(u) > o.l / 2 || Math.abs(v) > o.h / 2) continue;
    const pen = (o.h / 2 - Math.sign(c) * v) / Math.abs(c);   // loddrett avstand opp til toppflaten (c < 0: boksen er snudd, toppen er −v)
    if (best === null || pen > best) best = pen;
  }
  return best;
}
// hvor mye figuren må løftes så ingen av punktene (lows = [[x, y, z], …], sålene og knærne) står inne i en del, når den alt er løftet base. 0 = fri.
// Løftes han opp av én planke og inn i en annen rett over (skjøter, deler som faller over hverandre), sjekkes det på nytt (høyst 4 ganger).
export function needLift(lows, obs, base = 0) {
  let need = 0;
  for (let it = 0; it < 4; it++) {
    let more = 0;
    for (const p of lows || []) { if (!p) continue; const pen = penIn(p[0], p[1] + base + need, p[2], obs); if (pen !== null && pen > more) more = pen; }
    if (more <= 1e-4) break;
    need += more + (it ? 1e-3 : 0); if (need >= R352.maxLift) return R352.maxLift;
  }
  return need;
}
// To lag, så ingen såle står i planken og kroppen likevel ikke rykker:
//  1) kroppen (hele figuren) løftes på en myk fjær mot det som trengs (opp raskt, ned roligere), og henger aldri mer enn legMax etter;
//  2) det kroppen ikke rekker, tar hvert bein for seg (legFix: beinet løftes i hofta akkurat så mye at sålen og kneet er oppå, + aim).
// step(dt, need) → løftet av kroppen dette bildet. reset() ved ny prøve.
export function createLift() {
  const v = [0]; let off = 0, n = 0, peak = 0, frames = 0, last = 0, legs = 0, legPeak = 0;
  function step(dt, need) {
    dt = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0)); need = Math.max(0, Number.isFinite(need) ? need : 0); last = need;
    if (!R352.on) { off = 0; v[0] = 0; return 0; }
    const tgt = need > 0 ? need + R352.aim : 0;
    off = smoothDamp(off, tgt, v, 0, tgt > off ? R352.upT : R352.downT, dt);
    if (off < need - R352.legMax) { off = need - R352.legMax; if (v[0] < 0) v[0] = 0; }
    if (off < 1e-5 && tgt === 0) { off = 0; v[0] = 0; }
    if (need > 0) { frames++; if (need > peak) peak = need; }
    if (need > R352.tol) n++;
    return off;
  }
  // beinet: løft (i verden) som trengs for dette beinets punkter når kroppen alt er løftet off. 0 = beinet er fritt
  // count = false: en ekstra runde for samme bein (telles ikke på nytt)
  function legFix(lows, obs, count = true, base = off) {   // base = hvor mye punktene alt er løftet (0: de er lest etter løftet)
    if (!R352.on) return 0;
    const r = needLift(lows, obs, base); if (r <= 0) return 0;
    if (count) legs++; if (r > legPeak) legPeak = r;
    return r + R352.aim;
  }
  return { step, legFix, reset: () => { off = 0; v[0] = 0; n = 0; peak = 0; frames = 0; legs = 0; legPeak = 0; }, get off() { return off; },
    get stats() { return { frames, deep: n, peak: +peak.toFixed(3), off: +off.toFixed(4), need: +last.toFixed(4), legs, legPeak: +legPeak.toFixed(3) }; } };
}
export const r352Log = (id, s) => `R352 føttene oppå plankene ${id || ''}: ${s.frames || 0} bilder løftet, største ${s.peak || 0} (over 0,02 før løftet: ${s.deep || 0} bilder; beina for seg ${s.legs || 0} ganger, største ${s.legPeak || 0})`;
