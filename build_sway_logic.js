// R257: gyngende bro i PRØV. Ren logikk (ingen DOM, ingen three.js, kjøres i node: test_buildjuice.mjs).
// Fysikken (build_phys.js) er stiv: en bro som holder står nesten stille etter at lasten har passert. En ekte bro svinger: den synker under lasten, spretter litt tilbake og gynger før den faller til ro,
// og flere laster i takt (kolonnen) kan få den til å gynge mer. Her får hvert tegnede punkt på broen en liten fjær med demping som følger punktet fra fysikken (en svingning med egen frekvens `hz`
// og demping `zeta`): punktet henger litt etter, skyter over og gynger ut. Det er en ekte svingemodell (masse, fjær, demper), men den gjelder bare TEGNINGEN: hva som holder og ryker er uendret.
// Utslaget er klemt til `max` enheter fra fysikkens punkt, så tegningen aldri kommer langt fra det som regnes. Ingen tilfeldighet: samme prøve gynger likt hver gang.
export const SWAY_DEF = Object.freeze({ on: true, hz: 2.4, zeta: 0.16, max: 0.3, gain: 1.6 });
export const SWAY = { ...SWAY_DEF };
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
export function setSwayCfg(c = {}) {
  if (c.on !== undefined) SWAY.on = !!c.on;
  if (c.hz !== undefined) SWAY.hz = num(c.hz, 0.5, 8, SWAY_DEF.hz);
  if (c.zeta !== undefined) SWAY.zeta = num(c.zeta, 0.02, 1, SWAY_DEF.zeta);
  if (c.max !== undefined) SWAY.max = num(c.max, 0, 1, SWAY_DEF.max);
  return SWAY;
}
export const resetSwayCfg = () => Object.assign(SWAY, SWAY_DEF);
// R295 (fra tester: Rune, «trampoline, ikke jernbro»): gyngingen i tegningen følger materialet. Stål tegnes gjennom et kritisk dempet filter (hz 1, zeta 1, gain 1):
// den tegnede stålbroen følger fysikken jevnt og roer seg uten å sprette, og tiny (som står på den tegnede broen) spretter heller ikke. Tre, tau og kabel gynger som før (null = felles verdier).
// Bare tegningen: hva som holder og ryker er uendret (fysikkdemping av stål endret utfallet for flere fasitbroer, se docs/NIVAER.md). R329: med stiv fysikk dempes stålet nå også i selve fysikken (build_materials.js STEEL_CALM), uten at fasitene endrer utfall. max = største avvik fra fysikkens punkt (enheter).
export const SWAY_MAT = Object.freeze({ steel: { hz: 1, zeta: 1, gain: 1, max: 0.3 }, wood: null, rope: null, cable: null });
export const swayMatOf = (type) => { const m = /^rod_(wood|steel|rope|cable)_/.exec(String(type || '')); return m ? m[1] : /ruler|weight|lego/.test(String(type || '')) ? 'steel' : 'wood'; };
export const swayFor = (type, cfg = SWAY) => { const o = SWAY_MAT[swayMatOf(type)]; return o ? { hz: o.hz ?? cfg.hz, zeta: Math.max(cfg.zeta, o.zeta), gain: Math.min(cfg.gain, o.gain), max: Math.min(cfg.max, o.max) } : cfg; };

// ett steg av fjæren: y følger målet `to`. Halv-implisitt Euler i små delsteg (stabil for alle bildefrekvenser). s = { y, vy }
export function springStep(s, to, dt, hz, zeta) {
  const w = 2 * Math.PI * hz, n = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / n;
  for (let i = 0; i < n; i++) { s.vy += (w * w * (to - s.y) - 2 * zeta * w * s.vy) * h; s.y += s.vy * h; }
  return s;
}

export function createSway(cfg = SWAY) {
  const st = new Map(); let peak = 0;
  return {
    // pose fra fysikken -> pose som tegnes. Bare hele planker og staver (ikke brukne, ikke de som faller) gynger, og bare opp og ned. dt = tid siden forrige bilde.
    apply(pose, dt) {
      if (!cfg.on || !pose || !Array.isArray(pose.parts) || !(dt >= 0)) return pose;
      const d = Math.min(0.05, dt); let any = false;
      const parts = pose.parts.map((p) => {
        if (p.kind !== 'chain' || p.broken || p.fall || !p.segs || p.segs.length !== 1) { return p; }
        const sc = swayFor(p.type, cfg);   // R295: etter materialet
        const seg = p.segs[0].map((q, k) => {
          const key = p.id + ':' + k; let s = st.get(key); if (!s) { s = { y: q.v, vy: 0 }; st.set(key, s); }
          springStep(s, q.v, d, sc.hz, sc.zeta);
          let off = (s.y - q.v) * sc.gain; if (off > sc.max) off = sc.max; else if (off < -sc.max) off = -sc.max;
          if (Math.abs(off) > peak) peak = Math.abs(off); if (Math.abs(off) > 1e-4) any = true;
          return off ? { u: q.u, v: q.v + off } : q;
        });
        return { ...p, segs: [seg], pts: seg };
      });
      return any ? { ...pose, parts } : pose;
    },
    get peak() { return peak; },
    clear() { st.clear(); peak = 0; },
  };
}
