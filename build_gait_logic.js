// R320 (fra Rune): tiny GÅR, går tungt, KRYPER eller DRAR SEG OPP etter hvor bratt det er under føttene, i stedet for å gli oppover skråplanken.
// Bare tegning og animasjon: fysikken (fart, krefter, hvilke broer som holder) er uendret. Fysikken klatrer bratte staver med små hopp
// (build_phys.js, «hop»-hendelser); her tegnes de som kryping og drag med armene, med føttene på planken.
// Ren logikk (ingen DOM, ingen three.js): build.js (den tegnede figuren, build_loads_view.js) og main.js (3D-tiny) bruker samme gangart.
// Testes i test_gait.mjs.
export const GAIT = {
  flat: 8,          // grader: slakere enn dette (eller nedover) = vanlig gange
  steep: 32,        // grader: brattere enn dette oppover = kryper på alle fire
  hyst: 3,          // grader: gangarten byttes ikke fram og tilbake rundt en terskel
  stride: { walk: 0.45, trudge: 0.3, crawl: 0.24 },   // skrittlengde (enheter langs broen); beina går i takt med distansen
  lean: { walk: 0, trudge: 0.34, crawl: 1.2 },          // overkroppen lener seg fram (radianer)
  tilt: 0.55,       // kryping: hele kroppen følger planken med denne andelen av helningen
  tol: 0.15,        // planken kan ligge så mye over føttene og fortsatt være «under» ham (fysikken hopper litt inn i den)
  reach: 3.2,       // i en bakke: planken inntil så langt under føttene teller som underlaget (han hopper ikke, han går eller kryper)
  ahead: 0.6,       // ved et hopp: se så langt fram (enheter) for å avgjøre om det er en kant opp (drar seg opp) eller et lite hopp
  pullDeg: 20,      // brattere enn dette framfor ham ved et hopp = drar seg opp med armene
  moveV: 0.15,      // fart (enheter/s) under dette = står stille (beina står)
  ampV: 0.9,        // fart der beina svinger fullt ut
  blend: 7,         // hvor raskt kroppen går over til ny gangart (per s)
  follow: 12,       // hvor raskt tegnet høyde følger planken i en bakke (per s)
  actT: 0.5,
  gap: 0.6,         // s: mellom to staver (ved en knute) fortsetter han langs den forrige så lenge        // så lenge varer et hopp eller et drag (s)
};
export const GAITS = ['walk', 'trudge', 'crawl', 'hop', 'pull'];
export const GAIT_NO = { walk: 'går', trudge: 'går tungt', crawl: 'kryper', hop: 'hopper', pull: 'drar seg opp' };
const D = 180 / Math.PI;

// R437: fysikkens kuler sitter en halv kuleavstand inn fra endene av staven, så plankene så ut til å ha en glipe ved hver knute. I en bratt bro ble tiny
// tegnet på gulvet under broen i noen bilder der. Her går endene helt ut til knuten (som deckSegs i build_deckwalk_logic.js)
export function endParts(parts = []) {
  const ext = (a, b) => ({ u: a.u - (b.u - a.u) / 2, v: a.v - (b.v - a.v) / 2 });
  return (parts || []).map((p) => (!p || p.kind !== 'chain' || p.broken || p.fall ? p : { ...p, segs: (p.segs || []).map((s) => { const n = s.length; if (n < 2) return s; const o = s.slice(); o[0] = ext(s[0], s[1]); o[n - 1] = ext(s[n - 1], s[n - 2]); return o; }) }));
}
// underlaget: stav-overflaten nærmest under føttene (x, fotY), med helningen der (radianer, + = stiger mot høyre). null = gulv/dekke (flatt)
export function groundAt(x, feetY, parts = [], { half = 0.25, tol = GAIT.tol, reach = Infinity } = {}) {
  let best = null;
  for (const p of parts) {
    if (p.kind !== 'chain' || p.broken) continue;
    for (const s of p.segs || []) for (let i = 0; i + 1 < s.length; i++) {
      const a = s[i], b = s[i + 1], lo = Math.min(a.u, b.u), hi = Math.max(a.u, b.u); if (x < lo || x > hi || hi - lo < 1e-9) continue;
      const top = a.v + (b.v - a.v) * (x - a.u) / (b.u - a.u) + half;
      if (top > feetY + tol || top < feetY - reach) continue;
      const d = top > feetY ? (top - feetY) * 2 : feetY - top;   // nærmest føttene (litt over teller dobbelt): ved en knute vinner dekket over skråstaget som går opp fra den
      if (!best || d < best.d) best = { top, ang: Math.atan((b.v - a.v) / (b.u - a.u)), d };
    }
  }
  return best;
}
// R375: høyden på det føttene står på ved x (planken nærmest, ellers hylla), eller null
export function treadAt(x, feetY, parts = [], boxes = []) {
  const g = groundAt(x, feetY, parts, { tol: 0.35, reach: 0.6 }); let y = g ? g.top : null;
  for (const b of boxes) if (x >= b.x0 && x <= b.x1 && b.y1 < feetY + 0.35 && b.y1 > feetY - 0.6 && (y === null || b.y1 > y)) y = b.y1;
  return y;
}
// helning oppover i gangretningen, i grader (+ = oppover, − = nedover)
export const upDeg = (ang, dir = 1) => (ang || 0) * (dir < 0 ? -1 : 1) * D;

// gangart etter brattheten under føttene (med terskler og litt slingringsmonn rundt dem)
export function gaitOf(ang, dir = 1, prev = 'walk') {
  const d = upDeg(ang, dir), h = GAIT.hyst;
  const steep = prev === 'crawl' ? GAIT.steep - h : GAIT.steep + (prev === 'trudge' ? h : 0);
  const flat = prev === 'walk' ? GAIT.flat + h : GAIT.flat - (prev === 'trudge' ? h : 0);
  if (d >= steep) return 'crawl';
  if (d >= flat) return 'trudge';
  return 'walk';
}
// et hopp fra fysikken: et lite hopp (flatt/kant ned) eller drar seg opp (kant opp, bratt bakke, eller klatring på samme sted)
export function hopKind({ aheadDeg = 0, gait = 'walk', climb = 0 } = {}) {
  return climb > 0 || gait === 'crawl' || gait === 'trudge' || aheadDeg >= GAIT.pullDeg ? 'pull' : 'hop';
}

export function createGait() {
  return { gait: 'walk', act: null, actT: -9, dist: 0, ph: 0, last: null, lx: null, ly: null, spd: 0, k: { trudge: 0, crawl: 0 }, ang: 0, dir: 1, gy: null, seen: new Set(), news: [] };
}
// fysikken sa «hop»: velg hopp eller drag (og husk det til tegningen)
export function gaitHop(s, t, { parts = [], u = 0, feetY = 0, dir = s.dir, climb = 0 } = {}) {
  const g = groundAt(u + dir * GAIT.ahead, feetY, parts, { tol: 1.2, reach: 0.4 });
  const act = hopKind({ aheadDeg: g ? upDeg(g.ang, dir) : 0, gait: s.gait, climb }); s.act = act; s.actT = t; note(s, act); return act;
}
function note(s, g) { if (!s.seen.has(g)) { s.seen.add(g); if (g !== 'walk') s.news.push(g); } }
// nye gangarter siden sist (første gang per prøve), til logEv: hentes og tømmes
export const gaitNews = (s) => s.news.splice(0);
// hvor langt inn i et hopp/drag (0..1), eller -1
export const actK = (s, t) => (s.act && t - s.actT >= 0 && t - s.actT < GAIT.actT ? (t - s.actT) / GAIT.actT : -1);

// én tegneramme: u og fot-høyde fra fysikken (feetY = v − r), og tegnet fot-høyde slik build_walk_logic.js ga den (drawnFeet).
// I en bakke tegnes føttene på planken (fysikken hopper oppover den); ellers som før. Gir tegnet fot-høyde tilbake.
export function gaitStep(s, { t = 0, dt = 1 / 60, u = 0, feetY = 0, drawnFeet = feetY, parts = [], dir = 1, supported = true, floor = null } = {}) {   // floor (R379): fast dekk (hylla) under ham, eller null; gjelder bare når det ligger nær planken (ikke gulvet langt nede)
  s.dir = dir < 0 ? -1 : 1;
  const inSlope = s.gait === 'trudge' || s.gait === 'crawl', near = supported || inSlope ? groundAt(u, feetY, parts, { reach: 0.5 }) : null;   // i lufta over en stav (et hopp) teller den ikke
  const pulling = s.act === 'pull' && actK(s, t) >= 0;   // drar seg opp på en stav som stiger foran ham
  let slope = near || inSlope || pulling ? groundAt(u, feetY, parts, { reach: GAIT.reach }) : null;   // inn i en bakke bare når foten står på planken (fysikken: supported) eller han drar seg opp på den; i bakken holder han seg på den selv om fysikken hopper
  if (slope || near) { const q = slope || near; s.last = { t, u, top: q.top, ang: q.ang }; }
  else if (s.last && !(floor !== null && floor > s.last.top + Math.tan(s.last.ang) * (u - s.last.u) - 1.5) && t - s.last.t < GAIT.gap && Math.abs(upDeg(s.last.ang, s.dir)) >= GAIT.flat) {   // mellom to staver (ved en knute): fortsett langs den forrige
    const top = s.last.top + Math.tan(s.last.ang) * (u - s.last.u); if (top <= feetY + GAIT.tol && top >= feetY - GAIT.reach) slope = { top, ang: s.last.ang };
  }
  const g = near || slope, ang = g ? g.ang : 0, onSlope = !!slope && Math.abs(upDeg(slope.ang, s.dir)) >= GAIT.flat;
  s.ang = ang; s.gait = gaitOf(ang, s.dir, s.gait); note(s, s.gait);
  // tegnet høyde: på planken i en bakke (ingen glidende hopp oppover), ellers som før
  let fy = drawnFeet;
  if (onSlope && feetY >= slope.top - 0.05) { s.gy = s.gy === null ? drawnFeet - slope.top : s.gy * (1 - Math.min(1, GAIT.follow * dt)); fy = slope.top + s.gy; }   // gy: avstand til planken, krymper mykt (ingen etterslep langs planken)
  else s.gy = null;
  s.ground = !!g;
  // distanse langs det han faktisk går på (tegnet), og farten: beina i takt med den (skrittlengden etter gangarten), står han stille, står beina
  if (s.lx !== null) { const ds = Math.min(1, Math.hypot(u - s.lx, fy - s.ly)); s.dist += ds; s.ph += (ds * Math.PI) / strideOf(s); const v = dt > 0 ? ds / dt : 0; s.spd += (v - s.spd) * Math.min(1, 8 * dt); }
  s.lx = u; s.ly = fy;
  const b = Math.min(1, GAIT.blend * dt);
  for (const k of ['trudge', 'crawl']) s.k[k] += ((s.gait === k ? 1 : 0) - s.k[k]) * b;
  return fy;
}
// skrittlengden nå (blandet mellom gangartene)
export const strideOf = (s) => Math.max(0.05, GAIT.stride.walk * (1 - s.k.trudge - s.k.crawl) + GAIT.stride.trudge * s.k.trudge + GAIT.stride.crawl * s.k.crawl);
// skrittfase (radianer): ett skritt = skrittlengden for gangarten; to skritt = én hel runde. Vokser bare når han flytter seg
export const gaitPhase = (s) => s.ph;
// beina svinger fullt ut i gangfart, ikke i det hele tatt når han står
export const gaitAmp = (spd) => (spd <= GAIT.moveV ? 0 : Math.min(1, (spd - GAIT.moveV) / (GAIT.ampV - GAIT.moveV)));
// alt tegningen trenger: fase, utslag, lening, kryping (0..1), hopp/drag (0..1 eller -1), retning, helning
export function gaitPose(s, t = 0) {
  const ak = actK(s, t);
  return {
    gait: ak >= 0 ? s.act : s.gait, ph: s.ph, amp: gaitAmp(s.spd), dir: s.dir,
    lean: GAIT.lean.trudge * s.k.trudge + GAIT.lean.crawl * s.k.crawl, trudge: s.k.trudge, crawl: s.k.crawl,
    tilt: upDeg(s.ang, s.dir) / D * GAIT.tilt * s.k.crawl, hop: s.act === 'hop' ? ak : -1, pull: s.act === 'pull' ? ak : -1, onPlank: s.gy !== null, up: upDeg(s.ang, s.dir) / D,   // up: helningen oppover i gangretningen (radianer), R375
  };
}
// 3D-tiny (main.js): mål for leddene i spillets figur (rig-lokalt; samme fortegn som poseHero: lean + = fram, armer − = fram, lår − = fram)
export function gait3d(p) {
  if (!p) return null;
  const sw = Math.sin(p.ph) * p.amp, c = p.crawl, tr = p.trudge, pull = p.pull >= 0 ? Math.sin(p.pull * Math.PI) : 0;
  const gr = p.grab > 0 ? Math.min(1, p.grab) : 0, ck = p.crouch > 0 ? Math.min(1, p.crouch) : 0, lp = p.deck && p.hop >= 0 ? Math.sin(p.hop * Math.PI) : 0;   // R342: grep i en kant, sats, hopp over en sprekk
  return {
    k: Math.max(c, tr, pull, gr, ck, lp),
    lean: 0.34 * tr + 1.2 * c + 0.3 * pull + 0.45 * ck + 0.25 * lp - 0.15 * gr, chest: 0.12 * tr + 0.1 * c + 0.1 * ck,
    armL: -1.3 * c - 0.55 * tr * sw - 2.4 * pull + (c ? 0.35 * sw * c : 0) - 2.9 * gr + 0.7 * ck - 1.6 * lp, armR: -1.3 * c + 0.55 * tr * sw - 2.4 * pull - (c ? 0.35 * sw * c : 0) - 2.9 * gr + 0.7 * ck - 1.6 * lp,
    elbow: -0.15 * c - 0.6 * tr - 0.3 * pull - 0.15 * gr,
    hipDrop: 0.2 * c + 0.03 * tr + 0.12 * ck,            // hoftene ned (rig-enheter)
    thighL: 0.35 * c - 0.3 * sw * c - 0.6 * ck - 0.7 * lp + 0.15 * gr, thighR: 0.35 * c + 0.3 * sw * c - 0.6 * ck - 0.4 * lp - 0.1 * gr, knee: 1.05 * c + 0.4 * pull + 1.0 * ck + 1.1 * lp,   // knærne mot planken bak ham (den faller bakover i en bakke); R342: bøyd i sats og hopp, beina dingler når han henger
  };
}
export const gaitLog = (id, g) => `R320 gangart ${id || ''}: ${GAIT_NO[g] || g}`;
