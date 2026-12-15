// R257: «smell» i byggeskjermen. Ren logikk (ingen DOM, ingen three.js, kjøres i node: test_buildjuice.mjs).
// Tre ting som bare gjelder tegningen (fysikken og resultatet er uendret):
//  1) risting: skjermbildet rister kort når noe ryker, mer når en løs del faller og når lasten går i vannet,
//  2) flis: små biter spruter fra bruddet (farge etter materialet) og vanndråper der lasten faller ned,
//  3) bil med hjul: bilen tegnes med to hjul som står på veibanen under seg, så den heller og følger broen når den gir etter.
//     (Fysikken har fortsatt én kule som last. Ekte hjul er et eget valg: opts.wheels i build_phys.js.)
// Ingen tilfeldighet: flisene får fart fra en fast tallrekke, så samme prøve ser lik ut hver gang.
export const JUICE_DEF = Object.freeze({ on: true, shake: 1, bits: 7, maxBits: 90, life: 1.3, grav: 22, decay: 0.16, maxPx: 4 });
export const JUICE = { ...JUICE_DEF };
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
export function setJuiceCfg(c = {}) {
  if (c.on !== undefined) JUICE.on = !!c.on;
  if (c.shake !== undefined) JUICE.shake = num(c.shake, 0, 3, JUICE_DEF.shake);
  return JUICE;
}
export const resetJuiceCfg = () => Object.assign(JUICE, JUICE_DEF);

// hvor mye hver hendelse rister (piksler ved shake = 1)
export const KICK = { break: 2.5, linkbreak: 2, bracebreak: 1.5, brofall: 4, splash: 3.5 };   // R262 (fra tester): mykere, så bildet ikke hakker når mye ryker samtidig
export const BIT_COL = { wood: ['#c89b5a', '#8a5a2b', '#e6c38d'], steel: ['#9aa7b5', '#5c6875', '#d5dde6'], rope: ['#d8c79a', '#a8946a', '#f1e6c4'], water: ['#7cc7ff', '#bfe6ff', '#4a90e2'] };
export const bitMat = (m) => (m === 'steel' ? 'steel' : m === 'rope' || m === 'cable' ? 'rope' : m === 'water' ? 'water' : 'wood');

// fast tallrekke 0..1 (ingen Math.random)
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function createJuice(cfg = JUICE) {
  let amp = 0, age = 0, seq = 0; const bits = [];
  const spawn = (u, v, mat, n, up) => {
    const cols = BIT_COL[bitMat(mat)];
    for (let i = 0; i < n && bits.length < cfg.maxBits; i++) {
      const k = ++seq, a = rnd(k), b = rnd(k + 0.37), c = rnd(k + 0.71);
      bits.push({ u, v, vx: (a - 0.5) * 9, vy: up ? 5 + b * 7 : 1.5 + b * 6, rot: c * 6.28, spin: (c - 0.5) * 18, len: 0.18 + a * 0.3, col: cols[k % cols.length], t: 0, drop: mat === 'water' });
    }
  };
  return {
    // en hendelse fra fysikken: { type, u, v }. mat = materialet til det som røk (wood, steel, rope). Returnerer true når den ga noe.
    hit(e, mat = 'wood') {
      if (!cfg.on || !e) return false; const k = KICK[e.type]; if (!k) return false;
      const was = amp; amp = Math.min(cfg.maxPx, Math.max(amp, k * cfg.shake)); if (!was) age = 0;   // R262: flere brudd legges ikke sammen, og en ny risting starter ikke svingningen på nytt (det ga rykk)
      if (e.type === 'splash') spawn(e.u, e.v, 'water', cfg.bits * 2, true);
      else if (Number.isFinite(e.u) && Number.isFinite(e.v)) spawn(e.u, e.v, mat, cfg.bits, false);
      return true;
    },
    step(dt) {
      if (!(dt > 0)) return; age += dt; amp *= Math.exp(-dt / cfg.decay); if (amp < 0.15) amp = 0;
      for (const b of bits) { b.t += dt; b.vy -= cfg.grav * dt; b.u += b.vx * dt; b.v += b.vy * dt; b.rot += b.spin * dt; }
      for (let i = bits.length - 1; i >= 0; i--) if (bits[i].t > cfg.life) bits.splice(i, 1);
    },
    // forskyvningen av bildet nå (piksler)
    offset() { return amp ? { dx: amp * Math.sin(age * 31), dy: amp * Math.sin(age * 23) } : { dx: 0, dy: 0 }; },
    get amp() { return amp; },
    bits: () => bits.map((b) => ({ u: b.u, v: b.v, rot: b.rot, len: b.len, col: b.col, a: Math.max(0, 1 - b.t / cfg.life), drop: b.drop })),
    clear() { amp = 0; age = 0; bits.length = 0; },
  };
}

// ---------- bil med hjul som følger veibanen ----------
export const CAR = { axle: 1.1, wr: 0.34, tol: 0.7, maxRot: 0.9, half: 0.25 };
// toppen av det lasten kan stå på ved x (dekk og deler), eller null. boxes = [{ x0, x1, y1 }] (build_phys.siteBoxes), parts = pose.parts, skip = id-er lasten kjører forbi (bjelker og tau bak veibanen).
// Bare flater som ligger under `under` (+ toleranse) teller, så tak og tårn over bilen ikke løfter hjulene.
export function surfaceAt(x, under, boxes = [], parts = [], skip = null, half = CAR.half) {
  let best = null; const take = (y) => { if (y <= under && (best === null || y > best)) best = y; };
  for (const b of boxes) if (x >= b.x0 && x <= b.x1) take(b.y1);
  for (const p of parts) {
    if (p.kind !== 'chain' || (skip && skip.has(p.id))) continue;
    for (const s of p.segs || []) for (let i = 0; i + 1 < s.length; i++) {
      const a = s[i], b = s[i + 1], lo = Math.min(a.u, b.u), hi = Math.max(a.u, b.u); if (x < lo || x > hi || hi - lo < 1e-9) continue;
      take(a.v + (b.v - a.v) * (x - a.u) / (b.u - a.u) + half);
    }
  }
  return best;
}
// fig = pose.figure ({ u, v, r }). Gir { u, v, rot, wr, axle, wheels: [{ u, v }, { u, v }] }: midten mellom hjulene, hellingen og hjulene.
// Har fysikken ekte hjul (fig.wheels), brukes de som de er.
export function carPose(fig, boxes, parts, skip, C = CAR) {
  if (fig.wheels && fig.wheels.length === 2) return { u: fig.u, v: fig.v, rot: fig.rot || 0, wr: fig.wr || C.wr, axle: fig.axle || C.axle, wheels: fig.wheels };
  const bottom = fig.v - fig.r, ws = [-1, 1].map((s) => {
    const x = fig.u + s * C.axle / 2, y = surfaceAt(x, bottom + C.tol, boxes, parts, skip, C.half);
    return { u: x, v: (y === null || y < bottom - C.tol ? bottom : y) + C.wr };   // ingen flate under hjulet (eller langt under): hjulet følger kula (bilen er i lufta eller henger utfor)
  });
  let rot = Math.atan2(ws[1].v - ws[0].v, C.axle); rot = Math.max(-C.maxRot, Math.min(C.maxRot, rot));
  const v = (ws[0].v + ws[1].v) / 2, c = Math.cos(rot), s = Math.sin(rot), h = C.axle / 2;
  return { u: fig.u, v, rot, wr: C.wr, axle: C.axle, wheels: [{ u: fig.u - c * h, v: v - s * h }, { u: fig.u + c * h, v: v + s * h }] };
}
