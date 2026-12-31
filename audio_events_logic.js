// R196: lyd på hendelser som kom etter R99 (fjær og trinse, live-vekt, hint og VIS MEG, sekvens, nødvendig bygg, skannet rom).
// Ren logikk uten Web Audio (testes i node: test_audioevents.mjs). audio.js lager lydene, build.js/main.js kaller dem.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// kanal-id i mikseren (gruppe «Bygging») → hendelsene den dekker. Brukes av test og av docs/LYD.md.
export const EVENT_SOUNDS = {
  bspring: ['stretch', 'release'],          // R51: fjær som strekkes og slipper
  bpulley: ['run'],                          // R51: tauet renner over trinsen
  blive: ['bend', 'ants', 'creak'],          // R49b/R49c: bygget bøyer seg, maur på bygget. R422: knirk som følger bøyningen
  bhelp: ['hint', 'show'],                   // R142: hint og VIS MEG
  bseq: ['start', 'done'],                   // R142: figuren går over bygget
  breq: ['open', 'close', 'card'],           // R141: nødvendig bygg: byggeskjermen åpner/lukker, kortet
  bscan: ['fit', 'stairs'],                  // R194/R195: TILPASS KOLLISJON og HJELPETRAPP
};
export const isEventKind = (id, kind) => (EVENT_SOUNDS[id] || []).includes(kind);
export const kindOf = (id, kind) => (isEventKind(id, kind) ? kind : EVENT_SOUNDS[id]?.[0]);   // ukjent type faller tilbake på den første

// Fjær og trinse i prøven: følger sim.pose().links fra bilde til bilde og gir lydhendelser.
export const SP = { stretchV: 1.1, releaseV: -1.4, minStrain: 0.12, relFrom: 0.2, cool: 0.22, runV: 0.7, runCool: 0.16, runMax: 6, maxPerFrame: 2 };
// R440: FJÆR som stav fjærer mindre i forhold til lengden enn den korte fjæren, og høres når den spretter tilbake
export const SP_ROD = { ...SP, stretchV: 0.35, releaseV: -0.35, minStrain: 0.03, relFrom: 0.03, cool: 0.6, maxPerFrame: 1 };
export const SP_WHEEL = { ...SP, runV: 1.1, runCool: 0.7, maxPerFrame: 1 };   // R441: tauet over hjulet knirker av og til, ikke hele tiden
export const springRodLinks = (parts) => (parts || []).filter((p) => /^rod_spring_/.test(p.type) && !p.broken && p.pts?.length > 1).map((p) => ({ id: p.id, kind: 'spring', a: p.pts[0], b: p.pts[p.pts.length - 1], len: +p.type.slice(11) / 100 }));
const len = (p, q) => Math.hypot(p.u - q.u, p.v - q.v);
export function createSpringSound(cfg = SP) {
  const st = new Map();
  return {
    // links: pose.links ({ id, kind, broken, a:{u,v}, b:{u,v}, len (hvilelengde), w? }), t: tid i s. Gir [{ id, id2: 'bspring'|'bpulley', kind, k }]
    step(links, t) {
      const out = [];
      for (const l of links || []) {
        if (l.broken || (l.kind !== 'spring' && l.kind !== 'pulley')) { st.delete(l.id); continue; }
        let e = st.get(l.id);
        if (l.kind === 'spring') {
          const rest = Math.max(0.5, +l.len || 0.5), s = (len(l.a, l.b) - rest) / rest;
          if (!e) { st.set(l.id, { t, s, cool: -9 }); continue; }
          const dt = Math.max(1e-3, t - e.t), v = (s - e.s) / dt, was = e.s; e.t = t; e.s = s;
          if (v > cfg.stretchV && Math.abs(s) >= cfg.minStrain && t - e.cool >= cfg.cool) { e.cool = t; out.push({ id: l.id, snd: 'bspring', kind: 'stretch', k: clamp(Math.abs(s), 0, 1) }); }
          else if (v < cfg.releaseV && Math.abs(was) >= cfg.relFrom && t - e.cool >= cfg.cool) { e.cool = t; out.push({ id: l.id, snd: 'bspring', kind: 'release', k: clamp(Math.abs(was), 0, 1) }); }
        } else if (l.w) {
          const la = len(l.a, l.w), lb = len(l.b, l.w);
          if (!e) { st.set(l.id, { t, la, lb, cool: -9 }); continue; }
          const dt = Math.max(1e-3, t - e.t), sp = Math.max(Math.abs(la - e.la), Math.abs(lb - e.lb)) / dt; e.t = t; e.la = la; e.lb = lb;
          if (sp > cfg.runV && t - e.cool >= cfg.runCool) { e.cool = t; out.push({ id: l.id, snd: 'bpulley', kind: 'run', k: clamp(sp / cfg.runMax, 0, 1) }); }
        }
        if (out.length >= cfg.maxPerFrame) break;
      }
      return out;
    },
    reset() { st.clear(); },
  };
}

// R422 (fra Rune): lyden av broen i rommet følger hvor mye den bøyer seg under tiny, så man hører hvor sterk den er.
// Ett knirk hver gang bøyningen har økt med `up`, et svakt når den slipper med `down`; stille når tiny står i ro. Mer bøyning = dypere og kraftigere.
export const BEND = { full: 0.3, min: 0.08, up: 0.18, down: 0.35, gap: 0.3, low: 0.55 };   // full: bøyning (enheter, uten forsterkning) som gir dypest knirk; gap: s mellom knirk; low: tonehøyden ved full bøyning
export const bendPitch = (r, o = BEND) => 1 - (1 - o.low) * clamp(r, 0, 1);
export function createBendSound(o = BEND) {
  const st = new Map();
  return {
    // d = bøyningen under tiny (enheter), t = tid (s). Retur: { snd, kind, k, pitch, mat } eller null
    step(site, d, t, mat = 'wood') {
      let s = st.get(site); if (!s) st.set(site, s = { ref: 0, last: -1e9, n: 0, max: 0 });
      const r = clamp(d / o.full, 0, 1); s.max = Math.max(s.max, r);
      if (r < o.min) { s.ref = 0; return null; }
      const up = r - s.ref >= o.up, down = s.ref - r >= o.down; if ((!up && !down) || t - s.last < o.gap) return null;
      s.ref = r; s.last = t; s.n++;
      return { snd: 'blive', kind: 'creak', k: down ? 0.25 : 0.3 + 0.7 * r, pitch: bendPitch(r, o), mat };
    },
    // figuren er av broen: retur { n, max } hvis den laget lyd (til loggen), ellers null
    end(site) { const s = st.get(site); st.delete(site); return s && s.n ? { n: s.n, max: s.max } : null; },
  };
}
export const bendLine = (id, s) => `R422 lyd av bøyning ${id}: ${s.n} knirk, største bøyning ${Math.round(s.max * 100)} % av fullt`;

// live-vekt: bøyer seg (første gang over terskel per sted) og maur kommer på bygget. Gir kind eller null.
export function createLiveSound(defl = 0.05) {
  const on = new Map();
  return {
    bend(site, maxDefl) {
      const was = on.get(site) || false;
      if (maxDefl > defl && !was) { on.set(site, true); return { snd: 'blive', kind: 'bend', k: clamp(maxDefl / 0.4, 0.2, 1) }; }
      if (maxDefl < 0.01) on.set(site, false);
      return null;
    },
    reset() { on.clear(); },
  };
}

// loggtekst
export const sndLog = (id, kind, k) => `lyd: ${id} ${kind}${k == null ? '' : ' ' + (+k).toFixed(2)}`;
