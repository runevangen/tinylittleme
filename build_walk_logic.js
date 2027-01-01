// R292 (fra Rune), R294: tiny GÅR over broen på alle brobrett (Byggeskolen og de vanlige brettene). Han flyr ikke: beina holdes på broen, ved en kant hopper han litt eller snubler
// og tar seg inn igjen, skrittene høres i takt med beina (tyngre med større sekk, lyd etter materialet), og broen knirker mer jo mer den belastes.
// Hold fingeren på venstre del av skjermen under prøven: saktere. Høyre del: fortere. Slipp: vanlig fart.
// Ren logikk (ingen DOM, ingen lyd): build.js tegner og spiller av. Fysikkfarten (WALK) ligger i build_loads.js.
export const WALKV = {
  stride: 0.45,      // enheter per skritt (beina tegnes i takt)
  lift: 0.3,         // høyest tegnet hopp over broen (enheter)
  stumble: 0.06,     // snubling: føttene nesten i broen
  every: 3,          // hvert tredje hopp blir en snubling (med stor sekk: annethvert)
  heavy: 3,          // sekkstørrelse der han snubler oftere
  lean: 0.5, leanT: 0.6,   // snubling: lener seg fram (radianer) og tar seg inn igjen (s)
  follow: 16,        // hvor raskt tegnet høyde følger etter (per s)
  fall: 0.6,         // faller han mer enn dette under broen, tegnes han der han er
  gain0: 0.35, gainK: 0.12,   // skrittlyd: tyngre med større sekk
  hold: { slow: 0.4, fast: 2.2, edge: 0.38 },   // hold-fart: andel av skjermbredden på hver side
};
export function createWalker() { return { base: null, dv: null, hopN: 0, act: null, actT: -9, stepI: null }; }

// et hopp fra fysikken: blir det et lite hopp eller en snubling? Deterministisk (ingen tilfeldighet).
export function onHop(w, t, size = 1) {
  w.hopN++; const stumble = w.hopN % WALKV.every === 0 || (size >= WALKV.heavy && w.hopN % 2 === 0);
  w.act = stumble ? 'stumble' : 'hop'; w.actT = t; return w.act;
}

// tegnet høyde (v) for føttene: følger broen, et hopp tegnes lavt, og faller han, vises det som det er
// minV (R298, fra Rune): laveste tegnede høyde (midten av figuren) der han står på en stav. Hopper han i fysikken over en stav, holdes han aldri nede under den (ellers ser det ut som han går gjennom blyanten)
export function feetV(w, f, t, dt = 1 / 60, minV = -Infinity) {
  let tgt = f.v;
  if (f.supported) w.base = f.v;
  else if (w.base !== null) {
    if (f.v < w.base - WALKV.fall) w.base = null;
    else { const cap = w.act === 'hop' && t - w.actT < 0.7 ? WALKV.lift : WALKV.stumble; if (f.v > w.base + cap) tgt = w.base + cap; }
  }
  if (tgt < minV) tgt = Math.min(f.v, minV);
  if (w.dv === null || w.base === null) w.dv = tgt; else w.dv += (tgt - w.dv) * Math.min(1, WALKV.follow * dt);
  if (w.dv < minV && minV <= f.v) w.dv = minV;
  return w.dv;
}

// snubling: lener seg fram og retter seg opp igjen (litt tilbake til slutt)
export function leanOf(w, t) {
  if (w.act !== 'stumble') return 0; const k = (t - w.actT) / WALKV.leanT; if (k < 0 || k >= 1) return 0;
  return WALKV.lean * Math.sin(k * Math.PI) * (1 - k) - 0.08 * Math.sin(k * Math.PI * 2) * k;
}

// beina: fase slik at ett skritt = WALKV.stride (drawSackFigure svinger beina med sin(t*8))
export const legT = (u) => u * Math.PI / (8 * WALKV.stride);
// nytt skritt? (bare med føttene på noe)
export function stepTick(w, u, supported) {
  const i = Math.floor(u / WALKV.stride), hit = supported && w.stepI !== null && i !== w.stepI; w.stepI = i; return hit;
}
export const stepGain = (size = 1) => Math.min(1, WALKV.gain0 + WALKV.gainK * size);
// underlaget under føttene → lydkanal (audio.step)
export function stepSurf(mat) { return mat === 'steel' || mat === 'cable' ? 'metal' : mat === 'rope' ? 'soft' : 'wood'; }
// delen tiny står på: høyeste kjede-del under føttene (eller null = bakken)
// høyeste stavoverflate under punktet (x, under), eller null (R298)
export function surfTop(x, under, parts = [], half = 0.45) {
  let by = null;
  for (const p of parts) {
    if (p.kind !== 'chain' || p.broken) continue;
    for (const s of p.segs || []) for (let i = 0; i + 1 < s.length; i++) {
      const a = s[i], b = s[i + 1], lo = Math.min(a.u, b.u), hi = Math.max(a.u, b.u); if (x < lo || x > hi || hi - lo < 1e-9) continue;
      const y = a.v + (b.v - a.v) * (x - a.u) / (b.u - a.u) + half; if (y <= under && (by === null || y > by)) by = y;
    }
  }
  return by;
}

// R379: høyeste faste dekk (hylla, benken) under punktet, eller null. Der planken er slutt, er det dette han går på
export function boxTop(x, under, boxes = []) { let by = null; for (const b of boxes || []) if (x >= b.x0 && x <= b.x1 && b.y1 <= under && (by === null || b.y1 > by)) by = b.y1; return by; }
export function partUnder(x, under, parts = [], half = 0.45) {
  let best = null, by = -Infinity;
  for (const p of parts) {
    if (p.kind !== 'chain' || p.broken) continue;
    for (const s of p.segs || []) for (let i = 0; i + 1 < s.length; i++) {
      const a = s[i], b = s[i + 1], lo = Math.min(a.u, b.u), hi = Math.max(a.u, b.u); if (x < lo || x > hi || hi - lo < 1e-9) continue;
      const y = a.v + (b.v - a.v) * (x - a.u) / (b.u - a.u) + half; if (y <= under && y > by) { by = y; best = p; }
    }
  }
  return best;
}
// knirk: høyeste belastning i broen (0..1+)
export const maxStress = (parts = []) => parts.reduce((m, p) => (p.broken ? m : Math.max(m, p.stress || 0)), 0);

// hold fingeren: venstre = saktere, høyre = fortere, midten = ingenting
export function holdZone(x, W) { const e = WALKV.hold.edge; return x < W * e ? 'slow' : x > W * (1 - e) ? 'fast' : null; }
export const holdK = (zone) => (zone === 'slow' ? WALKV.hold.slow : zone === 'fast' ? WALKV.hold.fast : 1);
// R453: på en fjærbro bøyer han knærne før hoppet (dist: så langt før satsen) og når han lander (since: s siden landingen). 0 = rett, 1 = dypt
// R453 PAUSE: t = sekunder inn i hvilen. crouch = bøyde knær, put = hvor langt sekken er på vei fra ryggen (0) til planken (1)
export function restPose(t, { secs = 3, drop = 0.55, lift = 0.5 } = {}) {
  const ease = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); }, up = secs - lift;
  return { crouch: Math.max(0, 1 - Math.abs(t - drop) / 0.4, 1 - Math.abs(t - up) / 0.45), put: t < up ? ease((t - 0.2) / (drop - 0.2)) : 1 - ease((t - up) / (lift * 0.8)) };
}
export const leapCrouch = ({ u = 0, leapAt = 0, leap }, since = Infinity) => (leap !== undefined ? 0 : since < 0.35 ? 1 - since / 0.35 : since === Infinity && u < leapAt && leapAt - u < 0.5 ? 1 - (leapAt - u) / 0.5 : 0);
