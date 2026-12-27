// R388 (Fra tester: Rune, v2.479, Nivå 5): tiny gikk gjennom broen. Ren logikk (ingen DOM, ingen three.js; testes i test_r388.mjs).
// Målt på Runes egen bro (tools/live_r388.cjs): med stor sekk bøyer stavene seg dypt og fjærer så opp igjen (0,6 på et par tideler). Fysikkens figur
// kastes opp sammen med broen, men glattingen i tegningen holdt ham igjen (opptil 1,8 under fysikken), så planken for forbi ham. R337/R352 løftet ham
// bare når han stod høyst 0,3 nede («lenger ned er han under broen»), så hele kroppen ble tegnet midt i plankene. Nå husker han hvilket dekk han går
// på: så lenge planken henger sammen under ham, tegnes han aldri lavere enn toppen av den (rideHold), og presses fysikken dypt ned i den, løftes han
// (rideLift). Ryker planken, tar den slutt, eller er fysikken kommet langt under den, slippes han (han faller ekte).
export const RIDE_DEF = Object.freeze({
  on: true,
  sink: 0.32,    // slik fanges han første gang: føttene er høyst så langt nede i planken (som plankFloor)
  step: 0.45,    // toppen under ham kan flytte seg så mye fra en tegning til den neste og fortsatt være samme dekk
  drop: 1.3,     // fysikken lenger under toppen enn dette: han har falt
  half: 0.25,    // halv tykkelse på planken
  steep: 2.7,    // brattere enn dette er ikke noe å stå på
});
export const RIDE = { ...RIDE_DEF };
export function setRide(c = {}) { if (c.on !== undefined) RIDE.on = !!c.on; return RIDE; }

// toppen av plankene ved u som ligger nærmest near (null = ingen). Brukne, fallende og forbigåtte deler (skip: bjelker og tau) teller ikke.
export function deckTop(u, near, parts = [], { skip = null, half = RIDE.half } = {}) {
  let best = null;
  for (const p of parts || []) {
    if (!p || p.kind !== 'chain' || p.broken || p.fall || (skip && skip.has(p.id))) continue;
    for (const s of p.segs || []) for (let i = 0; i + 1 < s.length; i++) {
      const a = s[i], b = s[i + 1], w = b.u - a.u, lo = Math.min(a.u, b.u), hi = Math.max(a.u, b.u); if (hi - lo < 1e-9 || u < lo - half * 0.5 || u > hi + half * 0.5) continue;   // litt forbi enden: skjøten i en knute er ikke en glipe
      const sl = (b.v - a.v) / w; if (Math.abs(sl) > RIDE.steep) continue;
      const y = a.v + sl * (Math.max(lo, Math.min(hi, u)) - a.u) + half; if (best === null || Math.abs(y - near) < Math.abs(best - near)) best = y;
    }
  }
  return best;
}
export const createRide = () => ({ top: null, u: 0, n: 0, max: 0 });
// hvor mye figuren skal løftes (0 = står fritt eller faller). s = createRide(), feet = fysikkens føtter
export function rideLift(s, u, feet, parts, { skip = null } = {}) {
  if (!RIDE.on || !Number.isFinite(u) || !Number.isFinite(feet)) { s.top = null; return 0; }
  if (Math.abs(u - s.u) > 1.5) s.top = null;   // flyttet (ny runde)
  s.u = u;
  let t = null;
  if (s.top !== null) { t = deckTop(u, s.top, parts, { skip }); if (t !== null && (Math.abs(t - s.top) > RIDE.step || feet < t - RIDE.drop)) t = null; }
  if (t === null) { t = deckTop(u, feet, parts, { skip }); if (t !== null && feet < t - RIDE.sink) t = null; }   // nytt dekk: fysikken er ved toppen eller over den
  s.top = t; return t === null || feet >= t ? 0 : t - feet;
}
// etter gange, hopp og glatting: hvor mye de TEGNEDE føttene (drawn) mangler på å stå oppå dekket han går på
export function rideHold(s, drawn) {
  if (!RIDE.on || s.top === null || !Number.isFinite(drawn) || drawn >= s.top) return 0;
  const d = s.top - drawn; if (d > RIDE.sink) s.n++; if (d > s.max) s.max = d; return d;
}
// henger dekket han går på sammen (uten trinn) helt fram til en kant ved (u, v)? Da er det ikke en kant å gripe, bare en bro som bøyer seg
export function sameDeck(s, to, v, parts, { skip = null, dx = 0.1, jump = 0.3 } = {}) {
  if (!RIDE.on || s.top === null || !Number.isFinite(to)) return false;
  let y = s.top; const n = Math.max(1, Math.ceil(Math.abs(to - s.u) / dx));
  for (let i = 1; i <= n; i++) { const t = deckTop(s.u + ((to - s.u) * i) / n, y, parts, { skip }); if (t === null || Math.abs(t - y) > jump) return false; y = t; }
  return Math.abs(y - v) < 0.12;
}
export const rideLog = (id, s) => `R388 på dekket ${id || ''}: ${s.n} bilder holdt oppå planken (mer enn ${RIDE.sink} under), største ${s.max.toFixed(2)}`;
