// R300: Brobygging 2.0 del 2, filmatisk gange (prøve): kameraet i byggeskjermen bytter vinkel mens tiny går over i PRØV.
// Bildene: hele broen (wide), tett på tiny (close), følge langs broen (track) og nedenfra (low). Aldri samme bilde to ganger på rad,
// og første bilde er et annet enn sist. Ryker noe eller tiny faller: tett på tiny. Ferdig: tilbake til hele broen.
// Bare logikk (ingen DOM): build.js kaller step() hver ramme og bruker visningen den gir.

import { slowTempo, SLOW_OUT } from './flyt_logic.js';   // R324: sakte film glir ut (ikke brått tilbake til full fart)

export const CINE2 = { shotMin: 1.5, shotMax: 2.5, follow: 5, cut: 12, cutT: 0.3, close: 2.4, track: 1.6, low: 1.4, lead: 1.2, fallT: 1.4, maxScale: 220, holdT: 1.2, slowK: 0.35, slowT: 1.6 };   // R318: sakte film (slowK = tempo) i slowT sekunder når tiny passerer midten av broen   // holdT: pause med jubel/sjokk før neste runde eller resultatet (R301)
export const SHOTS = ['wide', 'close', 'track', 'low'];
// R301: ansiktet til tiny i PRØV: rolig (calm), spent og svett (tense, k = hvor mye), sjokkert (shock) og jubel (cheer)
export const FACE = { tense0: 0.15, sizeK: 0.35, stressK: 0.8 };
export function faceOf({ won = false, lost = false, ev = null, size = 1, stress = 0 } = {}) {
  if (won) return { face: 'cheer', k: 1 };
  if (ev || lost) return { face: 'shock', k: 1 };
  const k = Math.min(1, Math.max(0, (size - 1) * FACE.sizeK) + Math.max(0, stress) * FACE.stressK);
  return k < FACE.tense0 ? { face: 'calm', k } : { face: 'tense', k: +k.toFixed(2) };
}

// R317: på alle brobrett (Byggeskolen og de vanlige brettene, rutenett og klassisk) når valget er på; site = stedet i byggeskjermen
export const cineOn = ({ on = false, site = null } = {}) => !!on && !!site;

// liten, deterministisk tilfeldighet (samme frø = samme rekkefølge, så tester og rapporter kan gjenta)
export function rng(seed = 1) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// neste bilde: aldri det samme som forrige
export function pickShot(prev, r) { const opts = SHOTS.filter((s) => s !== prev); return opts[Math.min(opts.length - 1, Math.floor(r * opts.length))]; }

// visningen for et bilde: base = hele stedet (fitView), fig = tiny {u, v}, dir = gangretning (+1/-1)
export function shotView(shot, base, fig, dir = 1) {
  if (!base) return null; if (shot === 'wide' || !fig || !Number.isFinite(fig.u) || !Number.isFinite(fig.v)) return { ...base };
  const sc = (k) => Math.min(CINE2.maxScale, Math.max(base.scale, base.scale * k));
  if (shot === 'close') return { ...base, scale: sc(CINE2.close), cu: fig.u, cv: fig.v + 0.6 };
  if (shot === 'track') return { ...base, scale: sc(CINE2.track), cu: fig.u + CINE2.lead * dir, cv: fig.v + 0.3 };
  if (shot === 'low') return { ...base, scale: sc(CINE2.low), cu: fig.u + 0.5 * dir, cv: fig.v - 1.6 };
  return { ...base };
}

const mix = (a, b, k) => a + (b - a) * k;
// kameraet for én prøve. prevFirst = første bilde i forrige prøve (så neste prøve starter annerledes)
export function createCineCam({ base, dir = 1, seed = 1, prevFirst = null, mid = null, from = null, start = null }) {   // R338: from = bildet akkurat nå (filmen glir derfra, ingen hopp til base)   // R318: mid = u midt på broen (sakte film og tett på der)
  const r = rng(seed), r0 = r(), first = SHOTS.includes(start) ? start : pickShot(prevFirst, r0);   // R353: start = et bestemt første bilde (hele broen mens stjernen flyr tilbake)
  const st = { shot: first, t: 0, len: CINE2.shotMin + r() * (CINE2.shotMax - CINE2.shotMin), sinceCut: 0, view: { ...(from || base) }, taken: null, list: [first], ev: null, evT: 0, midDone: !Number.isFinite(mid), slowLeft: 0, slows: 0 };
  function cut(shot) { if (shot === st.shot) return; st.shot = shot; st.t = 0; st.sinceCut = 0; st.len = CINE2.shotMin + r() * (CINE2.shotMax - CINE2.shotMin); st.list.push(shot); }
  // fig = {u, v}, done = prøven er ferdig, broke = noe røk nå, fell = tiny faller
  function step(dt, { fig = null, done = false, broke = false, fell = false, won = false, fly = false } = {}) {
    if (fly && !st.taken) { if (st.shot !== 'wide') cut('wide'); st.t = 0; st.fly = true; } else if (st.fly) { st.fly = false; if (!st.ev && !st.won && !done) cut('track'); }   // R353: hele broen mens stjernen flyr tilbake, så følger bildet tiny (teksten øverst dekker ham ikke)
    st.t += dt; st.sinceCut += dt; st.slowLeft = Math.max(0, st.slowLeft - dt);
    if (st.taken) { if (won && !st.won && !st.ev) st.won = true; if ((broke || fell) && !st.ev && !st.won) { st.ev = broke ? 'brudd' : 'fall'; st.evT = 0; } if (st.ev) st.evT += dt; return st.view; }   // R338: spilleren styrer bildet (ingen nye bilder, ingen sakte film); ansiktet følger fortsatt
    if (!st.midDone && !fly && fig && Number.isFinite(fig.u) && dir * (fig.u - mid) >= 0) { st.midDone = true; if (!st.ev && !st.won && !done) { st.slowLeft = CINE2.slowT; st.slows++; cut('close'); st.len = CINE2.slowT; } }   // R318: midt på broen: tett på i sakte film
    if (won && !st.won && !st.ev) { st.won = true; cut('close'); }   // R301: i mål: tett på jubelen
    if ((broke || fell) && !st.ev && !st.won) { st.ev = broke ? 'brudd' : 'fall'; st.evT = 0; cut('close'); }   // ryker eller faller: tett på
    if (st.ev) st.evT += dt;
    if (st.won || st.ev) { if (done && (st.won || st.evT > CINE2.fallT)) cut('wide'); }   // hold tett på til prøven er ferdig, så hele broen
    else if (done) cut('wide');
    else if (st.t >= st.len) cut(pickShot(st.shot, r()));
    const tgt = shotView(st.shot, base, fig, dir), k = 1 - Math.exp(-(fly || st.shot === 'track' && st.list.length < 3 && st.list[0] === 'wide' && start ? 3.2 : st.sinceCut < CINE2.cutT ? CINE2.cut : CINE2.follow) * dt);
    st.view = { ...st.view, scale: mix(st.view.scale, tgt.scale, k), cu: mix(st.view.cu, tgt.cu, k), cv: mix(st.view.cv, tgt.cv, k), oy: base.oy };
    return st.view;
  }
  // R338: spilleren tar over (dra eller klyp): bildet står der det er, filmen velger ikke flere bilder, og en sakte film glir ut
  function take(kind = 'dra', view = null) { if (st.taken) return false; st.taken = kind; if (view) st.view = { ...view }; st.slowLeft = Math.min(st.slowLeft, SLOW_OUT); return true; }
  return { step, take, get taken() { return st.taken; }, face: (o = {}) => faceOf({ ...o, ev: st.ev }), get ev() { return st.ev; }, get shot() { return st.shot; }, get tempo() { return st.slowLeft > 0 && !st.ev ? slowTempo(st.slowLeft, CINE2.slowK) : 1; }, get slows() { return st.slows; }, get list() { return st.list.slice(); }, first, base };
}
