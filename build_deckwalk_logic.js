// R342 (Fra tester: Rune, v2.419): tiny går ekte PÅ broen når den endrer seg under ham.
//  - Sprekk eller glipe i dekket foran ham (en stav har røket, et ledd har sklidd): han tar sats (bøyer knærne) og hopper over hvis glipen er kort nok,
//    ellers stopper han opp bekymret ved kanten. Han går aldri rett gjennom lufta.
//  - Høydeforskjell foran ham: små trinn går han, større trinn griper han tak i kanten med hendene og drar seg opp, ned hopper han.
//  - Faller han, griper han etter nærmeste kant innenfor rekkevidde og henger der; klatrer fysikken opp igjen, drar han seg opp, ellers slipper han og faller.
// Bare tegning og animasjon (som R320 og R337): fysikken (fart, krefter, hvilke broer som holder) er uendret. Leser dekket slik fysikken har det nå
// (også brukne staver: hver halvdel er fortsatt noe å stå på, sprekken mellom dem er glipa).
// Ren logikk (ingen DOM, ingen three.js): build.js (2D-figuren, build_loads_view.js) og main.js (3D-tiny via build_gait_logic.gait3d) bruker samme valg.
// Testes i test_deckwalk.mjs; live: tools/live_r342_dekk.cjs (Playwright, iPhone 14, Byggeskolen sted 16).

export const DECKWALK_DEF = Object.freeze({
  on: true,          // ⚙ → Bygging «builddeckwalk»
  half: 0.25,        // halv tykkelse på en stav (toppen = midtlinjen + half, som walkFig/plankFloor)
  steep: 2.7,        // bratte staver (over ~70°) er ikke noe å stå på
  dx: 0.08,          // enheter mellom prøvepunktene foran ham
  look: 1.9,         // så langt fram han ser etter sprekker og kanter (enheter)
  gapMin: 0.22,      // glipe smalere enn dette: han tråkker over den (bare tegnet jevnt)
  dip: 0.35,         // et skarpt søkk (V) så dypt og kortere enn jumpMax er også en sprekk: stavhalvdelene henger ned der den røk
  jumpMax: 1.45,     // glipe opp til så bred: hopper over; bredere: stopper bekymret ved kanten
  stepUp: 0.4,       // trinn opp til så høyt: går rett opp
  hopGrab: 0.35,     // fysikken hopper mot en kant: så høy må kanten være (over føttene) for at han griper den, lavere er et vanlig lite hopp
  gripT: 0.15,       // et grep vises minst så lenge (s) før han drar seg opp
  reachUp: 1.25,     // kant opp til så høyt over føttene: griper tak og drar seg opp
  stepDown: 1.5,     // så langt ned teller som «ned et trinn» (hopper ned); lenger ned: ingen landing
  crouchAt: 0.55,    // tar sats så langt før kanten (enheter)
  worryAt: 0.9,      // bekymret så langt før en kant han ikke kommer over
  grabAt: 0.4,       // griper kanten opp når han er så nær
  arc: 0.22, arcK: 0.32,   // hopphøyde over glipa: arc + arcK · bredde (enheter)
  leapT: 0.9,        // et hopp varer høyst så lenge (s); ellers lander han der fysikken er, eller faller
  fallDrop: 0.75,    // fysikkens føtter så langt under hopplinja: hoppet bommet, han faller
  fallStart: 0.3,    // ute av støtte og så langt under forrige underlag (og på vei ned): han faller
  handX: 0.65,       // rekkevidde sidelengs når han faller (enheter)
  handLo: 0.3, handHi: 1.3,   // og i høyden: kanten må være så mye over føttene
  hang: 0.95,        // henger: føttene så langt under hendene
  letGo: 0.55,
  regrip: 0.35,      // etter at han har sluppet: så lenge (s) før han griper igjen       // fysikken lenger ned enn hengestillingen + dette: han slipper
  pullTop: 0.28,     // fysikkens føtter så nær kanten: han er oppe (drar seg opp)
  pullT: 0.4,        // dra-seg-opp tar så lang tid (s)
  cheerT: 0.6,       // jubel etter et vellykket hopp eller drag (s)
  follow: 20,        // hvor raskt tegnet høyde går over mellom tilstandene (per s), ingen rykk
  logMax: 3,         // logEv: høyst så mange av hver hendelse per prøve
});
export const DECKWALK = { ...DECKWALK_DEF };
export function setDeckWalk(c = {}) { if (c.on !== undefined) DECKWALK.on = !!c.on; return DECKWALK; }
export const resetDeckWalk = () => Object.assign(DECKWALK, DECKWALK_DEF);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// dekket som flate linjestykker { x0, y0, x1, y1 } (x0 < x1), toppen av stavene (midtlinje + half) og byggestedets faste dekk (boxes fra siteBoxes).
// Brukne staver teller med (hver halvdel), deler som faller (fall), bratte staver og skip-delene (de figuren går gjennom) ikke. out gjenbrukes (ingen nye arrays per bilde).
export function deckSegs(parts = [], { boxes = [], skip = null, half = DECKWALK.half, out = [] } = {}) {
  out.length = 0;
  for (const p of parts || []) {
    if (!p || p.kind !== 'chain' || p.fall || (skip && skip.has(p.id))) continue;
    for (const s of p.segs || []) {
      if (s.length === 1) { out.push({ x0: s[0].u - half, y0: s[0].v + half, x1: s[0].u + half, y1: s[0].v + half }); continue; }
      for (let i = 0; i + 1 < s.length; i++) {
        let a = s[i], b = s[i + 1];
        // kulene sitter en halv kuleavstand inn fra endene av staven (layout i build_logic.js): endestykkene forlenges ut til enden, så det ikke blir glipe ved hver knute
        if (i === 0) a = { u: a.u - (b.u - a.u) / 2, v: a.v - (b.v - a.v) / 2 };
        if (i + 2 === s.length) b = { u: b.u + (b.u - s[i].u) / 2, v: b.v + (b.v - s[i].v) / 2 };
        const l = a.u <= b.u ? a : b, r = a.u <= b.u ? b : a;
        if (r.u - l.u < 1e-6 || Math.abs((r.v - l.v) / (r.u - l.u)) > DECKWALK.steep) { const t = a.v >= b.v ? a : b; out.push({ x0: t.u - half, y0: t.v + half, x1: t.u + half, y1: t.v + half, st: 1 }); continue; }   // bratt stav: ikke noe å gå på, men den øverste enden kan han gripe
        out.push({ x0: l.u, y0: l.v + half, x1: r.u, y1: r.v + half });
      }
    }
  }
  for (const b of boxes || []) out.push({ x0: b.x0, y0: b.y1, x1: b.x1, y1: b.y1 });
  return out;
}
// toppen av dekket ved x nærmest nivået ref, innenfor [ref − down, ref + up]; over ref teller dobbelt (et skråstag som går opp fra en knute taper mot dekket). null = ingenting
export function topNear(segs, x, ref, up, down, grip = false) {   // grip: også endene av bratte staver (noe å gripe, ikke å gå på)
  let best = null, bd = Infinity;
  for (const s of segs) {
    if (x < s.x0 || x > s.x1 || (s.st && !grip)) continue;
    const y = s.x1 - s.x0 < 1e-9 ? s.y0 : s.y0 + (s.y1 - s.y0) * (x - s.x0) / (s.x1 - s.x0);
    if (y > ref + up || y < ref - down) continue;
    const d = y > ref ? (y - ref) * 2 : ref - y; if (d < bd) { bd = d; best = y; }
  }
  return best;
}
// se framover fra (u, level) i retning dir: hva kommer først?
//  { kind: 'flat' } · { kind: 'gap', at, w, top, dh } (glipe at foran ham, w bred, landing på top) · { kind: 'void', at } (ingen landing innen look)
//  { kind: 'up', at, h, top } (kant opp) · { kind: 'down', at, h, top } (trinn ned). at = avstand fram til kanten.
export function scanAhead(segs, u, level, dir = 1, o = DECKWALK, stopU = null) {
  const n = Math.max(1, Math.min(Math.ceil(o.look / o.dx), Number.isFinite(stopU) ? Math.floor(((stopU - u) * dir + 0.4) / o.dx) : Infinity));;   // ikke lenger enn litt forbi målet
  let lv = level, g0 = -1, v0 = -1, vMin = level;   // v0: der dekket begynner å synke (en sprekk der stavhalvdelene henger ned i en V)
  for (let k = 1; k <= n; k++) {
    const d = k * o.dx, x = u + dir * d, top = topNear(segs, x, lv, o.reachUp, o.stepDown);
    if (top === null) { if (g0 < 0) g0 = d - o.dx; continue; }
    if (g0 >= 0) {
      const w = d - g0;
      if (w >= o.gapMin) return { kind: 'gap', at: g0, w, top, dh: top - lv };
      g0 = -1;   // smal glipe: tråkker over
    }
    const dh = top - lv;
    if (dh > o.stepUp) return { kind: 'up', at: d - o.dx, h: dh, top };
    if (dh < -o.stepUp) return { kind: 'down', at: d - o.dx, h: -dh, top };
    if (dh < -0.02 && v0 < 0) { v0 = d - o.dx; vMin = lv; }
    lv = top;
    if (v0 >= 0) {
      vMin = Math.min(vMin, top);
      if (d - v0 > o.jumpMax) v0 = -1;   // langt søkk (broen siger): ingen sprekk
      else if (level - vMin >= o.dip && top >= level - o.dip * 0.4) return { kind: 'gap', at: v0, w: d - v0, top, dh: top - level, dip: true };
      else if (dh > 0.02 && top <= vMin + 0.01) v0 = -1;
    }
  }
  return g0 >= 0 ? { kind: 'void', at: g0 } : { kind: 'flat' };
}
// en kant å gripe når han faller: dekk-topp innenfor rekkevidden fra (u, feet), nærmest sidelengs (helst framover). null = ingenting å gripe
export function grabEdge(segs, u, feet, dir = 1, o = DECKWALK, fwd = false) {
  let best = null, bd = Infinity;
  for (let k = 0; k * o.dx <= o.handX + 1e-9; k++) for (const sg of k && !fwd ? [dir, -dir] : [dir]) {
    const x = u + sg * k * o.dx, top = topNear(segs, x, feet + (o.handLo + o.handHi) / 2, (o.handHi - o.handLo) / 2, (o.handHi - o.handLo) / 2, true);
    if (top === null) continue;
    const d = k * o.dx * (sg === dir ? 1 : 1.3); if (d < bd) { bd = d; best = { u: x, v: top }; }
  }
  return best;
}

export const DECK_ACTS = ['walk', 'crouch', 'leap', 'worry', 'climb', 'fall', 'hang', 'pull'];
export const DECK_NO = { leap: 'hopper over sprekk', hopdown: 'hopper ned', grab: 'griper tak i kanten', fall: 'faller', pull: 'drar seg opp', worry: 'stopper bekymret ved kanten', letgo: 'slipper', land: 'lander' };
export function createDeck() {
  return { act: 'walk', t0: 0, gap: null, hand: null, ground: null, dy: null, cheerT: -9, faceK: 0, segs: [], news: [], logged: {}, stats: { leap: 0, hopdown: 0, grab: 0, fall: 0, pull: 0, worry: 0, letgo: 0, land: 0 } };
}
function go(s, act, t) { s.act = act; s.t0 = t; }
function news(s, type, detail = '') { s.stats[type] = (s.stats[type] || 0) + 1; const n = (s.logged[type] = (s.logged[type] || 0) + 1); if (n <= DECKWALK.logMax) s.news.push({ type, detail }); }
// nye hendelser siden sist (til logEv): hentes og tømmes
export const deckNews = (s) => s.news.splice(0);

// én tegneramme. Inn: fysikkens føtter (u, feet = v − r, vy, supported), gangretning, dekket (parts/boxes/skip, eller segs ferdig) og
// tegnet fot-høyde slik gangarten ga den (drawn). Ut: { feet (tegnet fot-høyde), act, crouch 0..1, leap 0..1 eller −1, grab 0..1, pull 0..1 eller −1, hand, face, faceK }.
export function deckStep(s, { t = 0, dt = 1 / 60, u = 0, feet = 0, drawn = feet, vy = 0, supported = true, dir = 1, parts = [], boxes = [], skip = null, segs = null, goal = null, same = null } = {}) {
  const o = DECKWALK, out = { feet: drawn, act: 'walk', crouch: 0, leap: -1, grab: 0, pull: -1, hand: null, face: '', faceK: 0 };
  if (!o.on) { s.dy = null; return out; }
  const S = segs || deckSegs(parts, { boxes, skip, out: s.segs }); dir = dir < 0 ? -1 : 1;
  s.last = { u, feet, vy, supported };
  const here = topNear(S, u, feet, 0.35, 0.6);
  if (supported && here !== null) s.ground = here; else if (supported && s.ground === null) s.ground = feet;
  const lvl = here !== null ? here : s.ground !== null ? s.ground : feet;
  let tgt = drawn;   // tegnet fot-høyde i denne tilstanden (før glatting)
  const falling = () => !supported && vy < -0.5 && s.ground !== null && feet < s.ground - o.fallStart;
  const toFall = () => { go(s, 'fall', t); news(s, 'fall'); };
  switch (s.act) {
    case 'walk': case 'worry': case 'crouch': {
      if (falling()) { toFall(); break; }
      const sc = scanAhead(S, u, lvl, dir, o, goal); s.scan = sc;
      if (supported) s.supT = t;
      const firm = (t - (s.supT ?? -9) < 0.15 && vy > -2) || (vy > 0.5 && t - (s.supT ?? -9) < 0.6);   // eller er på vei opp i et hopp fra fysikken   // står (eller stod nettopp) på noe: kan ta sats. Faller dekket under ham, hopper han ikke
      if (!firm && s.act === 'crouch') go(s, 'walk', t);
      if (!firm) { /* rir med dekket */ }
      else if (sc.kind === 'gap' && sc.w <= o.jumpMax) {
        const x0 = u + dir * sc.at, x1 = u + dir * (sc.at + sc.w);
        if (sc.at <= o.crouchAt) { if (s.act !== 'crouch') { go(s, 'crouch', t); s.gap = { x0, x1, y0: lvl, y1: sc.top, w: sc.w }; } else Object.assign(s.gap, { x0, x1, y0: lvl, y1: sc.top, w: sc.w }); }
        else if (s.act !== 'walk') go(s, 'walk', t);
        if (s.act === 'crouch') {
          out.crouch = clamp(1 - sc.at / o.crouchAt, 0, 1);
          if (sc.at <= o.dx * 1.5) { go(s, 'leap', t); news(s, 'leap', sc.w.toFixed(2)); }
        }
      } else if (sc.kind === 'down' && sc.at <= o.dx * 1.5) {
        go(s, 'leap', t); s.gap = { x0: u + dir * sc.at, x1: u + dir * (sc.at + 0.45 + 0.15 * sc.h), y0: lvl, y1: sc.top, w: 0.3 }; news(s, 'hopdown', sc.h.toFixed(2));
      } else if (((sc.kind === 'gap' && sc.w > o.jumpMax) || sc.kind === 'void') && sc.at <= o.worryAt) {
        if (s.act !== 'worry') { go(s, 'worry', t); news(s, 'worry', sc.kind === 'void' ? 'ingen landing' : sc.w.toFixed(2)); }
      } else if (sc.kind === 'up' && sc.h <= o.reachUp && sc.at <= o.grabAt && !(same && same({ u: u + dir * (sc.at + o.dx * 0.5), v: sc.top }))) {   // R388: ikke når det bare er broen han går på som bøyer seg
        go(s, 'climb', t); s.hand = { u: u + dir * (sc.at + o.dx * 0.5), v: sc.top }; news(s, 'grab', sc.h.toFixed(2));
      } else if (s.act !== 'walk') go(s, 'walk', t);
      if (s.act === 'worry') { out.face = 'tense'; out.faceK = 1; out.crouch = 0.25; }
      if (s.act === 'crouch') { out.face = 'tense'; out.faceK = 0.5; }
      break;
    }
    case 'leap': {
      const g = s.gap, span = Math.max(0.2, Math.abs(g.x1 - g.x0)), k = (u - g.x0) * dir / span;
      if (k < -0.35 || t - s.t0 > o.leapT) { if (supported) go(s, 'walk', t); else toFall(); break; }
      const line = g.y0 + (g.y1 - g.y0) * clamp(k, 0, 1);
      if (feet < Math.min(g.y0, g.y1) - o.fallDrop && vy < 0) { toFall(); break; }
      if (k >= 1 && (supported || feet >= g.y1 - 0.3)) { go(s, 'walk', t); s.cheerT = t; s.ground = g.y1; news(s, 'land'); break; }
      const kk = clamp(k, 0, 1); tgt = Math.max(drawn, line + (o.arc + o.arcK * g.w) * Math.sin(Math.PI * kk));
      out.leap = kk; out.face = 'tense'; out.faceK = 0.6;
      break;
    }
    case 'climb': {   // kant opp foran ham: hendene på kanten, fysikken hopper/klatrer opp
      const h = s.hand; const top = topNear(S, h.u, h.v, 0.4, 0.4); if (top !== null) h.v = top;
      if (feet >= h.v - o.pullTop && t - s.t0 >= o.gripT) { go(s, 'pull', t); news(s, 'pull'); break; }
      if (t - s.t0 > 2.5 || (u - h.u) * dir < -1 || h.v - feet > o.reachUp + 0.4) { go(s, 'walk', t); s.hand = null; break; }
      if (falling()) { toFall(); break; }
      out.grab = 1; out.hand = h; out.face = 'tense'; out.faceK = 0.8;
      break;
    }
    case 'fall': {
      if (supported && here !== null) { go(s, 'walk', t); s.ground = here; break; }
      const e = t - (s.letT ?? -9) >= o.regrip ? grabEdge(S, u, feet, dir, o) : null;   // nettopp sluppet: griper ikke straks igjen (ingen flimring mellom grep og fall)
      if (e) { go(s, 'hang', t); s.hand = e; news(s, 'grab', 'faller'); }
      else { out.face = 'shock'; out.grab = 0.5; break; }
    }   // fallthrough: henger fra samme bilde
    case 'hang': {
      const h = s.hand; const top = topNear(S, h.u, h.v, 0.35, 0.5);
      if (top === null) { go(s, 'fall', t); s.letT = t; news(s, 'letgo', 'kanten borte'); out.face = 'shock'; break; }
      h.v = top;
      if (supported && here !== null && feet < h.v - o.pullTop) { go(s, 'walk', t); s.hand = null; s.ground = here; break; }   // landet på noe under kanten: slipper og går videre
      if (feet >= h.v - o.pullTop && t - s.t0 >= o.gripT) { go(s, 'pull', t); news(s, 'pull'); break; }
      if (feet < h.v - o.hang - o.letGo) { go(s, 'fall', t); s.letT = t; news(s, 'letgo'); out.face = 'shock'; break; }
      tgt = Math.max(drawn, Math.min(h.v - o.hang, feet + o.letGo));
      out.grab = 1; out.hand = h; out.face = 'shock';
      break;
    }
    case 'pull': {
      const k = (t - s.t0) / o.pullT;
      if (k >= 1) { go(s, 'walk', t); s.hand = null; s.cheerT = t; s.ground = here !== null ? here : s.ground; break; }
      out.pull = k; out.grab = 1 - k; out.hand = s.hand; out.face = 'tense'; out.faceK = 0.4;
      break;
    }
    default: go(s, 'walk', t);
  }
  out.act = s.act;
  if (!out.face && t - s.cheerT >= 0 && t - s.cheerT < o.cheerT) out.face = 'cheer';
  // jevnt: forskjellen mellom tilstandens høyde og gangartens høyde glattes, så ingen overgang rykker
  const want = tgt - drawn; s.dy = s.dy === null ? want : s.dy + (want - s.dy) * Math.min(1, o.follow * dt);
  out.feet = drawn + s.dy; if (out.feet < drawn && want >= 0) out.feet = drawn;
  return out;
}
// fysikken hopper (lasten står fast mot noe foran seg, build_phys.js «hop»): er det en kant foran ham innen rekkevidde, griper han den og drar seg opp
// (hendene på kanten mens fysikken klatrer), ellers er det et vanlig lite hopp (R292/R320). Gir true når han griper.
export function deckHop(s, t, { u = 0, feet = 0, dir = 1, parts = [], boxes = [], skip = null, segs = null, same = null } = {}) {
  if (!DECKWALK.on || !(s.act === 'walk' || s.act === 'worry' || s.act === 'crouch')) return false;
  const o = DECKWALK, S = segs || deckSegs(parts, { boxes, skip, out: s.segs }); dir = dir < 0 ? -1 : 1;
  const e = grabEdge(S, u, feet, dir, { ...o, handLo: o.hopGrab, handHi: o.reachUp }, true);
  if (!e || (e.u - u) * dir < 0.05) return false;
  if (same && same(e)) return false;   // R388: samme dekk som han alt går på (en bro som bøyer seg), ingen kant
  go(s, 'climb', t); s.hand = e; news(s, 'grab', (e.v - feet).toFixed(2)); return true;
}
// til gangposen (build_gait_logic.gaitPose): hopp over sprekken som et hopp, grep som armer opp, sats som bøyde knær
export function deckPose(gp, d) {
  if (!gp || !d || !DECKWALK.on) return gp;
  return { ...gp, hop: d.leap >= 0 ? d.leap : gp.hop, pull: d.pull >= 0 ? d.pull : gp.pull, crouch: d.crouch, grab: d.grab, deck: d.act };
}
// til hendelsesloggen (⚑-rapporten)
export const deckLog = (id, e) => `R342 dekk ${id || ''}: ${DECK_NO[e.type] || e.type}${e.detail ? ` (${e.detail})` : ''}`;
export const deckSum = (id, st = {}) => `R342 dekk ${id || ''}: ${st.leap || 0} hopp over sprekk, ${st.grab || 0} grep, ${st.pull || 0} drag opp, ${st.fall || 0} fall, ${st.worry || 0} stopp ved kant`;
