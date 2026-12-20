// R337: hakk og tiny i plankene når treet sprekker (Fra tester: Rune, v2.419, BETA 2). Ren logikk (ingen DOM, ingen three.js; testes i test_brkflow.mjs).
// Målt i Playwright (tools/live_r337_brudd.cjs, Runes bygg i lab16): logikken i bruddbildene er liten (under 20 ms JS), men bildet står og hopper:
//  1) Etter hvert brudd stopper fysikken 0,18 s og går så i sakte film (breakTempo), og 3D-filmen har sin egen sakte film i tillegg. De to ble ganget
//     sammen (0,25 × 0,35 ≈ 0,09), så fysikken tok et steg bare hvert ~11. bilde. Tiny i 3D tegnes mellom stegene (R331), men 3D-broen ble tegnet
//     rett fra fysikken og hoppet ~5 ganger i sekundet. Med 9 brudd på rad startet pausen på nytt for hvert brudd: rykk, stopp, rykk.
//     Nå: sakte film ganges ikke (den laveste gjelder), pausen kommer én gang per bruddkjede, og 3D-broen tegnes mellom fysikkstegene (createBridgeIp).
//  2) Under tung last og når stavene bøyer seg og ryker, presses fysikkens figur litt ned i plankene (0,05–0,2). Tiny tegnes nå alltid oppå planken
//     han står i (2D: plankFloor/liftFeet i walkFig; 3D: createFootSmooth løfter også når han ikke regnes som «støttet»), aldri med føttene under dekket.

export const BRKFLOW_DEF = Object.freeze({
  on: true,         // ⚙ → Admin «buildbrkflow»
  ip: true,         // 3D-broen tegnes mellom fysikkstegene
  minTempo: true,   // sakte film: laveste gjelder (før: bruddets og filmens ganget sammen)
  onePause: true,   // pausen etter et brudd kommer én gang per bruddkjede (et nytt brudd i pausen/sakte filmen starter den ikke på nytt)
  sink: 0.32,       // 2D: så langt ned i en planke fysikkens føtter kan ha gått og likevel løftes opp (lenger ned: han er under planken, ikke i den)
  half: 0.25,       // halv tykkelse på planken (som walkFig, R298)
  snap: 1,          // 3D-broen: en bit som har flyttet seg mer enn dette (enheter) i ett steg blandes ikke (ny runde, ny bit)
});
export const BRKFLOW = { ...BRKFLOW_DEF };
export function setBrkFlow(c = {}) { for (const k of ['on', 'ip', 'minTempo', 'onePause']) if (c[k] !== undefined) BRKFLOW[k] = !!c[k]; return BRKFLOW; }
export const resetBrkFlow = () => Object.assign(BRKFLOW, BRKFLOW_DEF);
const on = (k) => BRKFLOW.on && BRKFLOW[k];
const clamp01 = (x) => Math.max(0, Math.min(1, Number.isFinite(x) ? x : 1));

// 1a) tempoet i prøven: brk = breakTempo (0 i pausen, 0,25 i sakte film etter et brudd), film = filmkameraenes sakte film (min av 2D- og 3D-filmen).
// Før R337: brk × film. Nå: min(brk, film), så to sakte filmer ikke stables (pausen, 0, gjelder fortsatt).
export function slowTempo(brk = 1, film = 1) {
  const b = Number.isFinite(brk) ? brk : 1, f = Number.isFinite(film) ? film : 1;
  return on('minTempo') ? Math.min(b, f) : b * f;
}
// 1b) når et nytt brudd kommer: ny breakAt. I en bruddkjede (forrige pause/sakte film er ikke over) beholdes den gamle, så pausen ikke starter på nytt.
// window = pause + sakte film (s), fra build_stress.js.
export function nextBreakAt(prevAt, now, window) {
  if (!on('onePause')) return now;
  return Number.isFinite(prevAt) && now - prevAt >= 0 && now - prevAt < window ? prevAt : now;
}

// 1c) 3D-broen mellom fysikkstegene (som R331 gjør for tiny, ipStep). Per bit i InstancedMesh-en: x, y, vinkel og lengde ved forrige steg (A) og
// siste steg (B). begin(n, a): n = fysikksteg siden forrige tegning, a = hvor langt mot neste steg (simAcc / DT). put(i, key, x, y, ang, len) gir
// [x, y, ang, len] å tegne (samme array hver gang, ingen nye objekter). key: samme bit som sist (ellers rett dit, ingen blanding).
export function createBridgeIp(max = 640) {
  const A = new Float64Array(max * 4), B = new Float64Array(max * 4), K = new Float64Array(max).fill(NaN), out = [0, 0, 0, 0];
  let n = 0, w = 0, mixed = 0, snaps = 0;
  const wrap = (d) => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  function begin(steps, a) { n = Math.max(0, steps | 0); w = 1 - clamp01(a); return api; }
  function put(i, key, x, y, ang, len) {
    out[0] = x; out[1] = y; out[2] = ang; out[3] = len;
    if (!on('ip') || i < 0 || i >= max) return out;
    const j = i * 4;
    if (K[i] !== key || Math.hypot(x - B[j], y - B[j + 1]) > BRKFLOW.snap) {   // ny bit på denne plassen (brudd, ny runde): rett dit
      K[i] = key; A[j] = B[j] = x; A[j + 1] = B[j + 1] = y; A[j + 2] = B[j + 2] = ang; A[j + 3] = B[j + 3] = len; if (n) snaps++; return out;
    }
    if (n > 0) {   // nye steg: A = der den var like før siste steg (flere steg i ett bilde: (n − 1) / n av veien), B = nå
      const k = (n - 1) / n;
      A[j] = B[j] + (x - B[j]) * k; A[j + 1] = B[j + 1] + (y - B[j + 1]) * k; A[j + 2] = B[j + 2] + wrap(ang - B[j + 2]) * k; A[j + 3] = B[j + 3] + (len - B[j + 3]) * k;
    }
    B[j] = x; B[j + 1] = y; B[j + 2] = ang; B[j + 3] = len;   // uten nye steg: bare tegningens egen risting/bøy, B følger med
    if (w > 0) { out[0] = x + (A[j] - x) * w; out[1] = y + (A[j + 1] - y) * w; out[2] = ang + wrap(A[j + 2] - ang) * w; out[3] = len + (A[j + 3] - len) * w; if (n || A[j] !== x || A[j + 1] !== y) mixed++; }
    return out;
  }
  function reset() { K.fill(NaN); n = 0; w = 0; }
  const api = { begin, put, reset, get stats() { return { mixed, snaps }; }, clearStats: () => { mixed = 0; snaps = 0; } };
  return api;
}
// nøkkel per bit: delens plass i posen, ledd og bit (tall, ingen nye strenger per bilde)
export const bitKey = (pi, si = 0, k = 0) => pi * 4096 + si * 64 + k;

// 2) 2D: toppen av planken fysikkens føtter står i (eller rett over): plankene er staver (kind chain) som ikke er bjelker/tau (skip = id-er
// figuren går gjennom). feet = fysikkens føtter (v − r). Gir toppen hvis den er mellom feet og feet + sink, ellers null.
export function plankFloor(u, feet, parts = [], { skip = null, sink = BRKFLOW.sink, half = BRKFLOW.half } = {}) {
  if (!Number.isFinite(u) || !Number.isFinite(feet)) return null;
  let by = null;
  for (const p of parts || []) {
    if (!p || p.kind !== 'chain' || p.broken || (skip && skip.has(p.id))) continue;
    for (const s of p.segs || []) for (let i = 0; i + 1 < s.length; i++) {
      const a = s[i], b = s[i + 1], lo = Math.min(a.u, b.u), hi = Math.max(a.u, b.u); if (u < lo || u > hi || hi - lo < 1e-9) continue;
      const sl = (b.v - a.v) / (b.u - a.u); if (Math.abs(sl) > 2.7) continue;   // bratt (over ~70°): ikke noe å stå på (som groundAt i 3D)
      const y = a.v + sl * (u - a.u) + half; if (y >= feet - 1e-9 && y <= feet + sink && (by === null || y > by)) by = y;
    }
  }
  return by;
}
// dy (tegnet høyde over fysikken) løftet så føttene står på toppen: feet + dy ≥ top. Gir ny dy.
export function liftFeet(dy, feet, top) {
  if (!on('on') || top === null || !Number.isFinite(top) || !Number.isFinite(feet)) return dy;
  const d = Number.isFinite(dy) ? dy : 0;
  return feet + d < top ? top - feet : d;
}

// til hendelsesloggen (⚑-rapporten)
export const brkFlowLog = (id, s = {}) => `R337 brudd ${id || ''}: ${BRKFLOW.on ? 'på' : 'av'}, ${s.breaks || 0} brudd, ${s.pauses || 0} pauser, 3D-broen mellom stegene ${on('ip') ? 'på' : 'av'} (${s.mixed || 0} blandet, ${s.snaps || 0} rett dit), ${s.lifts2d || 0}× løftet opp på planken (2D)`;
