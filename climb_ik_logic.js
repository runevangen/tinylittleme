// R371 Klatring som en klatrer: ren logikk (ingen THREE, ingen DOM, ingen fysikk).
// Hendene og føttene har hvert sitt faste punkt på veggen (i verden). Punktet står stille mens kroppen dras forbi, og flyttes ett om gangen:
// hånd, motsatt fot, den andre hånden, den andre foten. Takten følger strekningen kroppen faktisk har gått, så ingenting glir.
// Fysikken (fart, utholdenhet, når han slipper) røres ikke; main.js spør bare hvor hendene og føttene skal være og bøyer leddene dit.
// Koordinater på veggen: s = langs veggen (figurens +x), y = opp, o = ut fra veggen. Lemmer: 0 armL, 1 armR, 2 legL, 3 legR (L har negativ s).
export const CK = {
  cycleV: 0.8, cycleS: 0.6,            // enheter kroppen flytter seg per runde (alle fire lemmene én gang), opp/ned og sidelengs
  hand: { s: 0.17, y: 0.812, duty: 0.55 },   // midten av området der hånden holder: til siden og over føttene
  foot: { s: 0.115, y: 0.168, duty: 0.42 },
  off: [0, 0.5, 0.62, 0.12],            // når i runden hvert lem slipper: venstre hånd, så høyre fot, høyre hånd, venstre fot
  liftHand: 0.09, liftFoot: 0.07,       // hvor langt ut fra veggen lemmet går mens det flyttes
  settle: 0.2,                          // s: et lem i lufta når du stopper, setter seg ferdig på denne tiden
  maxHand: 0.26, maxFoot: 0.21,         // lengre unna midten enn dette: flytt med en gang
  restAfter: 0.5, restEvery: 1.7,       // i ro: rydder opp i et anstrengt grep, og tar nytt tak av og til
  tipFrom: 0.24, tipSpan: 0.2, tip: 0.95,   // foten strekkes ut på tå når beinet er langt (avstand under hofta)
  bodyIn: 0.06,                         // kroppen trekkes inn mot veggen (rig-enheter)
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

export function createClimbIk() {
  const limbs = [0, 1, 2, 3].map((i) => ({ hand: i < 2, side: i % 2 ? 1 : -1, off: CK.off[i], s: 0, y: 0, o: 0, on: true, u: 1, s0: 0, y0: 0, want: false, rest: 0 }));
  const st = { limbs, active: false, ph: 0, still: 0, next: 0, s: 0, y: 0, moves: 0, pull: 0, shift: 0, reach: 0 };
  const cfg = (l) => (l.hand ? CK.hand : CK.foot);
  const homeS = (l, s) => s + l.side * cfg(l).s, homeY = (l, y) => y + cfg(l).y;
  const put = (l, b, s, y) => {   // punktet holdes på flaten: smal flate (kabel, snor) = begge hendene på samme linje, og aldri over kanten
    const m = Math.min(0.05, (b.s1 - b.s0) / 2); l.ts = clamp(s, b.s0 + m, b.s1 - m); l.ty = Math.min(y, b.top - (l.hand ? 0.02 : 0.1));
  };
  const lift = (l) => { l.on = false; l.want = false; l.u = 0; l.s0 = l.s; l.y0 = l.y; st.moves++; };
  // body: { s, y } = der kroppen er (y = føttene), b: flaten { s0, s1, top }, ds/dy: strekning siden forrige bilde, slip: kroppen sklir (hendene glir med)
  function step(dt, body, b, ds = 0, dy = 0, slip = false) {
    st.s = body.s; st.y = body.y;
    if (!st.active) {   // tar tak: alle fire på veggen, hendene høyt
      st.active = true; st.ph = 0.45; st.still = 0; st.next = 0;
      for (const l of limbs) { put(l, b, homeS(l, body.s), homeY(l, body.y) + (l.side < 0 ? 0.1 : -0.04) * (l.hand ? 1 : -1)); l.s = l.ts; l.y = l.ty; l.o = 0; l.on = true; l.u = 1; l.want = false; }
      return st;
    }
    if (slip) { for (const l of limbs) { l.s += ds; l.y += dy; l.s0 += ds; l.y0 += dy; } ds = dy = 0; }
    const d = Math.hypot(ds, dy), moving = d > dt * 0.12 && d < 0.5;
    if (d >= 0.5) { st.active = false; return step(dt, body, b); }   // flyttet av noe annet: ta tak på nytt
    const ux = moving ? ds / d : 0, uy = moving ? dy / d : 0, cyc = CK.cycleV * uy * uy + CK.cycleS * ux * ux || CK.cycleV, ph0 = st.ph, dph = moving ? d / cyc : 0;
    st.ph = ph0 + dph; st.still = moving ? 0 : st.still + dt;
    let air = 0; for (const l of limbs) if (!l.on) air++;
    for (const l of limbs) {
      const c = cfg(l), hs = homeS(l, body.s), hy = homeY(l, body.y), half = c.duty * cyc / 2;
      if (l.on && moving) {
        const far = Math.abs(l.y - hy) > (l.hand ? CK.maxHand : CK.maxFoot) || Math.abs(l.s - hs) > CK.maxHand;
        if (Math.floor(st.ph - l.off) > Math.floor(ph0 - l.off) || far) l.want = true;
        if (l.want && (!l.hand || limbs[l.side < 0 ? 1 : 0].on)) lift(l);   // aldri begge hendene samtidig
      }
      if (l.on) { l.o = 0; continue; }
      const left = moving ? (1 - l.u) * (1 - c.duty) * cyc : 0;   // så langt kroppen rekker å gå før lemmet lander
      l.u = Math.min(1, l.u + Math.max(dph / (1 - c.duty), moving ? 0 : dt / CK.settle));
      put(l, b, hs + ux * (half + left), hy + uy * (half + left) + (moving ? 0 : l.rest || 0));
      const e = smooth(l.u); l.s = l.s0 + (l.ts - l.s0) * e; l.y = l.y0 + (l.ty - l.y0) * e;
      l.o = (l.hand ? CK.liftHand : CK.liftFoot) * Math.sin(Math.PI * Math.min(1, l.u)) ;
      if (l.u >= 1) { l.on = true; l.s = l.ts; l.y = l.ty; l.o = 0; }
    }
    if (!moving && !air && st.still > CK.restAfter) {   // i ro: ett lem om gangen finner et bedre tak
      let w = null, q = 0.16; for (const l of limbs) { const e = Math.hypot(l.s - clamp(homeS(l, body.s), b.s0, b.s1), l.y - Math.min(homeY(l, body.y), b.top)); if (e > q) { q = e; w = l; } }
      st.next -= dt; if (!w && st.next <= 0) { w = limbs[st.moves % 4]; }
      if (w) { st.next = CK.restEvery; w.rest = 0.09 * (st.moves % 3 - 1); lift(w); }
    }
    // kroppen svarer: hofta over foten som står, skuldrene vris mot hånden som er høyest, og et drag når en hånd trekker
    const [a, c, f, g] = limbs, k = 1 - Math.exp(-dt / 0.09);
    st.shift += (clamp((f.on ? 0 : 1) - (g.on ? 0 : 1), -1, 1) * (moving ? 1 : 0.5) - st.shift) * k;
    st.reach += (clamp((c.y - a.y) / 0.4, -1, 1) - st.reach) * k;
    st.pull += ((moving && uy > 0 ? 1 : 0) - st.pull) * k;
    return st;
  }
  return { st, step, stop() { st.active = false; } };
}

// To ledd i rommet: fra roten mot målet t (vektor), leddet stikker ut mot b. Gir u (første del) og v (andre del) som enhetsvektorer i out.
export function solve2(out, t, b, l1, l2) {
  const L = Math.hypot(t[0], t[1], t[2]) || 1e-6, d = clamp(L, Math.abs(l1 - l2) + 0.04, (l1 + l2) * 0.995);
  const x = t[0] / L, y = t[1] / L, z = t[2] / L, k = b[0] * x + b[1] * y + b[2] * z;
  let px = b[0] - k * x, py = b[1] - k * y, pz = b[2] - k * z; const n = Math.hypot(px, py, pz);
  if (n < 1e-4) { px = 0; py = -z; pz = y; const q = Math.hypot(py, pz) || 1; py /= q; pz /= q; } else { px /= n; py /= n; pz /= n; }
  const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), s = Math.sqrt(1 - c * c);
  const u = out.u, v = out.v, p = out.p;
  u[0] = x * c + px * s; u[1] = y * c + py * s; u[2] = z * c + pz * s;
  v[0] = (x * d - u[0] * l1) / l2; v[1] = (y * d - u[1] * l1) / l2; v[2] = (z * d - u[2] * l1) / l2;
  p[0] = px; p[1] = py; p[2] = pz; out.miss = Math.abs(L - d);
  out.bend = Math.acos(clamp(u[0] * v[0] + u[1] * v[1] + u[2] * v[2], -1, 1));
  return out;
}
