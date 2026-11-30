// R196: lyd på hendelser som kom etter R99 (fjær og trinse, live-vekt, hint og VIS MEG, sekvens, nødvendig bygg, skannet rom).
// Ren logikk uten Web Audio (testes i node: test_audioevents.mjs). audio.js lager lydene, build.js/main.js kaller dem.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// kanal-id i mikseren (gruppe «Bygging») → hendelsene den dekker. Brukes av test og av docs/LYD.md.
export const EVENT_SOUNDS = {
  bspring: ['stretch', 'release'],          // R51: fjær som strekkes og slipper
  bpulley: ['run'],                          // R51: tauet renner over trinsen
  blive: ['bend', 'ants'],                   // R49b/R49c: bygget bøyer seg, maur på bygget
  bhelp: ['hint', 'show'],                   // R142: hint og VIS MEG
  bseq: ['start', 'done'],                   // R142: figuren går over bygget
  breq: ['open', 'close', 'card'],           // R141: nødvendig bygg: byggeskjermen åpner/lukker, kortet
  bscan: ['fit', 'stairs'],                  // R194/R195: TILPASS KOLLISJON og HJELPETRAPP
};
export const isEventKind = (id, kind) => (EVENT_SOUNDS[id] || []).includes(kind);
export const kindOf = (id, kind) => (isEventKind(id, kind) ? kind : EVENT_SOUNDS[id]?.[0]);   // ukjent type faller tilbake på den første

// Fjær og trinse i prøven: følger sim.pose().links fra bilde til bilde og gir lydhendelser.
export const SP = { stretchV: 1.1, releaseV: -1.4, minStrain: 0.12, relFrom: 0.2, cool: 0.22, runV: 0.7, runCool: 0.16, runMax: 6, maxPerFrame: 2 };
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
