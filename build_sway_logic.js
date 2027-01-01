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

// R458 (fra tester: Rune, «tau og andre ting mister grepet når broen beveger seg»): hver stav gynget for seg, og tau over hjul, VINSJ og LODD gynget ikke i det hele tatt, så delene
// gled fra hverandre i knutene (målt opptil 0,35 enheter; i fysikken under 0,01). Nå har hver knute ett felles svai, og alt som sitter i den følger med.
const JOIN = 0.35, NEAR = 1.2, CORD = new Set(['rope', 'band', 'spring', 'pulley']), dist = (a, b) => Math.hypot(a.u - b.u, a.v - b.v), isLoad = (p) => p.kind !== 'chain' && /^lo_/.test(String(p.id));
const whole = (p) => p.kind === 'chain' && !p.broken && !p.fall && p.segs?.length === 1 && p.segs[0].length > 0;
const endOf = (s, b) => { const n = s.length, a = b ? s[n - 1] : s[0], c = n > 1 ? (b ? s[n - 2] : s[1]) : a; return { u: a.u + (a.u - c.u) / 2, v: a.v + (a.v - c.v) / 2 }; };   // staven rekker en halv kuleavstand forbi siste kule (chainEnds)
// knutene, funnet én gang når broen er hel og på plass: ends = stavende -> knute, at(punkt) = knuten eller kulen det sitter i
function findJoints(pose) {
  const js = [], ends = new Map(), beads = [];
  for (const p of pose.parts) if (whole(p)) { p.segs[0].forEach((q, k) => beads.push({ u: q.u, v: q.v, key: p.id + ':' + k })); for (const b of [0, 1]) { const e = endOf(p.segs[0], b); let j = js.findIndex((q) => dist(q, e) < JOIN); if (j < 0) j = js.push({ ...e, m: [] }) - 1; js[j].m.push({ id: p.id, b, steel: swayMatOf(p.type) === 'steel' }); ends.set(p.id + b, j); } }
  for (const j of js) if (j.m.some((m) => m.steel)) j.m = j.m.filter((m) => m.steel);   // stål styrer knuten, så en stålbro fortsatt ikke spretter
  const best = (list, q, max) => { let b = -1, d = max; list.forEach((x, i) => { const r = dist(x, q); if (r < d) { d = r; b = i; } }); return b; };
  const at = (q, max) => { const j = best(js, q, max); if (j >= 0) return { j }; const b = best(beads, q, max); return b >= 0 ? { key: beads[b].key } : null; };
  const links = new Map(), loads = new Map();
  for (const l of pose.links || []) if (CORD.has(l.kind)) links.set(l.id, { a: at(l.a, JOIN), b: at(l.b, JOIN), path: (l.path || []).map((q) => at(q, JOIN)) });
  for (const p of pose.parts) if (isLoad(p)) loads.set(p.id, at(p, NEAR));
  return { js, ends, links, loads };
}

// risting (famPose) og rette staver (solidPose) flytter også endene litt: her låses de til knutene igjen. ref = posen før de to. Rett stav forblir rett (rettingen er lineær langs staven)
export function pinEnds(pose, ref) {
  if (!pose || !ref || pose === ref || !Array.isArray(pose.parts)) return pose; const was = new Map(ref.parts.map((p) => [p.id, p])); let any = false;
  const parts = pose.parts.map((p) => {
    const r = was.get(p.id); if (r === p || !r || !whole(p) || !whole(r) || p.segs[0].length !== r.segs[0].length) return p; const s = p.segs[0], n = s.length, c = [0, 1].map((b) => { const x = endOf(r.segs[0], b), y = endOf(s, b); return { u: x.u - y.u, v: x.v - y.v }; });
    if (c.every((q) => Math.abs(q.u) + Math.abs(q.v) < 1e-6)) return p; any = true;
    const seg = s.map((q, k) => { const t = (k + 0.5) / n; return { u: q.u + c[0].u + (c[1].u - c[0].u) * t, v: q.v + c[0].v + (c[1].v - c[0].v) * t }; }); return { ...p, segs: [seg], pts: seg };
  });
  return any ? { ...pose, parts } : pose;
}

export function createSway(cfg = SWAY) {
  const st = new Map(); let peak = 0, J = null;
  const clear = () => { st.clear(); J = null; };
  return {
    // pose fra fysikken -> pose som tegnes. Bare hele planker og staver (ikke brukne, ikke de som faller) gynger, og bare opp og ned. dt = tid siden forrige bilde.
    // hold: broen heises (vindebro): den tegnes rett fra fysikken, og knutene finnes når den er på plass
    apply(pose, dt, { hold = false } = {}) {
      if (!cfg.on || !pose || !Array.isArray(pose.parts) || !(dt >= 0)) return pose;
      if (hold) { clear(); return pose; }
      const d = Math.min(0.05, dt), offs = new Map(), by = new Map(); let any = false; J ||= findJoints(pose);
      for (const p of pose.parts) {
        if (!whole(p)) continue;
        const sc = swayFor(p.type, cfg);   // R295: etter materialet
        offs.set(p.id, p.segs[0].map((q, k) => {
          const key = p.id + ':' + k; let s = st.get(key); if (!s) { s = { y: q.v, vy: 0 }; st.set(key, s); }
          springStep(s, q.v, d, sc.hz, sc.zeta); const off = Math.max(-sc.max, Math.min(sc.max, (s.y - q.v) * sc.gain));
          if (Math.abs(off) > peak) peak = Math.abs(off); if (Math.abs(off) > 1e-4) any = true; return off;
        }));
      }
      if (!any) return pose;
      const endOff = (id, b) => { const o = offs.get(id), n = o?.length; return !n ? null : n === 1 ? o[0] : b ? 1.5 * o[n - 1] - 0.5 * o[n - 2] : 1.5 * o[0] - 0.5 * o[1]; };
      const jo = J.js.map((j) => { let s = 0, n = 0; for (const m of j.m) { const o = endOff(m.id, m.b); if (o !== null) { s += o; n++; } } return n ? Math.max(-cfg.max, Math.min(cfg.max, s / n)) : 0; });
      const parts = pose.parts.map((p) => {
        const o = offs.get(p.id); if (!o) return p; const n = o.length, a = J.ends.get(p.id + 0), b = J.ends.get(p.id + 1), ca = a === undefined ? 0 : jo[a] - endOff(p.id, 0), cb = b === undefined ? 0 : jo[b] - endOff(p.id, 1);
        const seg = p.segs[0].map((q, k) => { const t = (k + 0.5) / n, off = o[k] + ca + (cb - ca) * t; by.set(p.id + ':' + k, off); return off ? { u: q.u, v: q.v + off } : q; });   // endene møtes i knuten, resten av staven beholder sitt eget svai
        return { ...p, segs: [seg], pts: seg };
      }), of = (w) => (!w ? 0 : w.key ? by.get(w.key) || 0 : jo[w.j]), mv = (q, w) => { const o = of(w); return o ? { ...q, v: q.v + o } : q; };
      for (let i = 0; i < parts.length; i++) { const p = parts[i], o = isLoad(p) ? of(J.loads.get(p.id)) : 0; if (o) parts[i] = { ...p, v: p.v + o, ...(p.pts ? { pts: p.pts.map((q) => ({ ...q, v: q.v + o })) } : {}) }; }
      const links = (pose.links || []).map((l) => { const w = J.links.get(l.id); return !w || l.broken ? l : { ...l, a: mv(l.a, w.a), b: mv(l.b, w.b), ...(l.path ? { path: l.path.map((q, i) => mv(q, w.path[i])) } : {}) }; });
      return { ...pose, parts, ...(pose.links ? { links } : {}) };
    },
    get peak() { return peak; },
    clear() { clear(); peak = 0; },
  };
}
