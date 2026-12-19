// R327: 3D-filmkamera når tiny går over broen (Fra Rune, prøves i BETA 2 først). Ren logikk (ingen DOM, ingen three.js; testes i test_cine3d.mjs).
// Når valget er på og du trykker PRØV i «Bygg i verden», glir bildet (0,5–0,8 s) fra byggeskjermens sidevisning til et filmkamera i den ekte
// 3D-verdenen. Kameraet sveiper mellom fem bilder: bred side over kløften (side), over skulderen bak tiny (shoulder), lavt nedenfra kløften (low),
// tett på ansiktet (face) og en langsom bue rundt ham (orbit). Aldri samme bilde to ganger på rad. Midt på broen, når noe knaker mye eller ryker:
// tett på i sakte film. Zoomer eller drar du, tar du over kameraet resten av prøven. Etter prøven (og sekkrundene) glir bildet tilbake til byggeskjermen.
// build_cine3d_view.js kobler dette til build.js (broen i 3D, berøring), og main.js setter kameraet (blandet med sidevisningen via k).

import { slowTempo } from './flyt_logic.js';   // R324: sakte film glir mykt tilbake til full fart

export const CINE3D = {
  inDur: 0.65, outDur: 0.65,       // overgang fra/til byggeskjermen (s), innenfor 0,5–0,8 s
  shotMin: 1.6, shotMax: 2.6,      // hvor lenge et vanlig bilde varer (s)
  sweep: 0.7, sweepMax: 1.5, sweepK: 0.06,   // sveip mellom to bilder (s, ease-in-out): lengre jo lengre kameraet skal
  cutDist: 14,                     // så langt (enheter) eller mer: et rent klipp i stedet for en lang sveip (som i film)
  follow: 4,                       // hvor raskt bildet følger tiny innenfor et bilde (per s)
  fov: 48, faceFov: 34, sideFov: 46,
  head: 0.85,                      // ansiktshøyde over føttene (enheter)
  margin: 0.6,                     // avstand til vegger, gulv og tak
  boxPad: 0.25,                    // avstand til møbler når kameraet trekkes inn foran dem
  minDist: 0.9,                    // aldri nærmere blikkpunktet enn dette
  deckPad: 0.5,                    // utenfor broens dybde (kameraet går aldri inn i broen)
  slowK: 0.35, slowT: 1.5,         // sakte film: tempo og varighet (som R318)
  stressHi: 0.8,                   // «knaker/bøyer mye»: belastning over dette gir ett bilde nedenfra i sakte film per runde
  holdT: 1.2,                      // pause med jubel eller sjokk (s)
  orbitW: 0.3,                     // buen rundt ham (rad/s)
  takeRot: 0.008, takePitch: 0.006, takeMin: 1.2, takeMax: 30,   // spilleren tar over: dra = bue rundt tiny, klyp = avstand
  takeMove: 10,                    // piksler før et drag regnes som å ta over
};
export const SHOTS3D = ['side', 'shoulder', 'low', 'face', 'orbit'];
export const MODES3D = ['beta', 'on', 'off'];   // beta = bare i BETA 2 (standard, inntil Rune ber om utrulling), on = alle brobrett, off = av
export const BETA_SITE = 'lab16';
const SHOT_NAME = { side: 'side', shoulder: 'skulder', low: 'nedenfra', face: 'ansikt', orbit: 'bue' };
export const shotName = (s) => SHOT_NAME[s] || s;

// skal 3D-filmkameraet brukes i denne prøven? krever Bygg i verden og 3D-tiny (en vanlig figur, ikke bil/kolonne) og ikke et opptak (replay)
export function cine3dOn({ mode = 'beta', site = null, world = false, hero = false, replay = false } = {}) {
  if (!site || !world || !hero || replay) return false;
  const m = MODES3D.includes(mode) ? mode : 'beta';
  return m === 'on' || (m === 'beta' && site.id === BETA_SITE);
}

// liten, deterministisk tilfeldighet (samme frø = samme rekkefølge, så tester og rapporter kan gjenta)
export function rng(seed = 1) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// neste bilde: aldri det samme som forrige
export function pickShot3(prev, r) { const opts = SHOTS3D.filter((s) => s !== prev); return opts[Math.min(opts.length - 1, Math.max(0, Math.floor((Number.isFinite(r) ? r : 0) * opts.length)))]; }

export function easeIO(t) { const x = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 1; return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const ok3 = (p) => Array.isArray(p) && p.length >= 3 && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2]);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Kameraet for et bilde. ctx: fig = tiny sine føtter [x, y, z], dir = gangretning (+1/−1), site = { x, y, z, w, d } (byggestedet),
// span = { x0, x1, y } (kløften i verden), t = tid i bildet (s), aspect = bredde/høyde, side = siden av broen de nære bildene tas fra
// (+1 = samme side som byggeskjermen, −1 = baksiden: bjelkene/fagverket står i stripa mot byggekameraet og ville stått i veien). Gir { pos, look, fov }.
export function shotCam(shot, { fig, dir = 1, site, span, t = 0, aspect = 0.46, side = 1 } = {}) {
  if (!ok3(fig) || !site) return null;
  const d = dir < 0 ? -1 : 1, hd = (site.d ?? 4) / 2, H = CINE3D.head, sz = site.z || 0, s = side < 0 ? -1 : 1;
  const mid = span ? (span.x0 + span.x1) / 2 : fig[0], half = span ? Math.max(1, (span.x1 - span.x0) / 2) : 4, deckY = span ? span.y : fig[1];
  if (shot === 'side') {   // bred side over kløften: hele broen og tiny, sakte dolly langs broen
    const fov = CINE3D.sideFov, tn = Math.tan((fov * Math.PI) / 360), dist = clamp((half + 1.5) / (tn * Math.max(0.4, aspect)), 8, 34);
    const cx = lerp(mid, fig[0], 0.35) + d * Math.min(1.5, 0.25 * t);
    return { pos: [cx, deckY + 2 + dist * 0.18, sz + hd + dist], look: [cx, deckY + 0.6, sz], fov };
  }
  if (shot === 'shoulder') return { pos: [fig[0] - d * 2.6, fig[1] + H + 1.2, sz + s * (hd + 0.9)], look: [fig[0] + d * 3.5, fig[1] + H * 0.6, sz], fov: CINE3D.fov };
  if (shot === 'low') {    // lavt nedenfra kløften, opp mot broen og tiny
    const y = (span ? span.y : fig[1]) - Math.min(2.2, (site.drop ?? 3) * 0.7);   // under veibanen, men langt nok ut til at tiny synes over kanten
    return { pos: [fig[0] + d * 2.4, y, sz + s * (hd + 5)], look: [fig[0], fig[1] + H * 0.8, sz], fov: CINE3D.fov };
  }
  if (shot === 'face') return { pos: [fig[0] + d * 1.8, fig[1] + H + 0.15, sz + s * (hd + 0.7)], look: [fig[0], fig[1] + H, sz], fov: CINE3D.faceFov };
  if (shot === 'orbit') {  // langsom bue rundt ham, på forsiden (bak ligger hyller og vegg)
    const a = clamp(-d * 0.9 + d * CINE3D.orbitW * t, -1.2, 1.2), R = 4.2;
    return { pos: [fig[0] + Math.sin(a) * R, fig[1] + H + 1.1, sz + s * Math.max(hd + 0.6, Math.cos(a) * R)], look: [fig[0], fig[1] + H * 0.7, sz], fov: CINE3D.fov };
  }
  return null;
}

// Kameraet går aldri gjennom vegger, gulv, tak, møbler eller broen:
// 1) inne i rommet (room = { x0, x1, z0, z1, height }, floorY) med margin; 2) aldri inne i broens dybde over kløften;
// 3) står noe (boxes = [{ min, max }]) mellom blikkpunktet og kameraet, trekkes kameraet inn foran det (langs linja mot blikkpunktet).
export function safeCam(pos, look, { room = null, floorY = 0, boxes = [], site = null, span = null } = {}) {
  if (!ok3(pos) || !ok3(look)) return pos;
  const m = CINE3D.margin; let p = [pos[0], pos[1], pos[2]];
  if (room && Number.isFinite(room.x0)) {
    p[0] = clamp(p[0], room.x0 + m, room.x1 - m); p[2] = clamp(p[2], room.z0 + m, room.z1 - m);
    p[1] = clamp(p[1], (Number.isFinite(floorY) ? floorY : 0) + m, (Number.isFinite(room.height) ? room.height : 1e9) - m);
  } else if (Number.isFinite(floorY)) p[1] = Math.max(floorY + m, p[1]);
  if (site && span) {   // broens dybde: x innenfor spennet og z innenfor ±hd: skyv kameraet ut foran broen
    const hd = (site.d ?? 4) / 2 + CINE3D.deckPad, sz = site.z || 0;
    if (p[0] > span.x0 - 0.5 && p[0] < span.x1 + 0.5 && Math.abs(p[2] - sz) < hd && p[1] > span.y - 1 && p[1] < span.y + (site.h ?? 6)) p[2] = sz + (p[2] >= sz ? hd : -hd);
  }
  for (let it = 0; it < 3; it++) {
    const hit = firstHit(look, p, boxes); if (hit === null) break;
    const dx = p[0] - look[0], dy = p[1] - look[1], dz = p[2] - look[2], L = Math.hypot(dx, dy, dz) || 1;
    const k = Math.max(CINE3D.minDist / L, hit - CINE3D.boxPad / L); p = [look[0] + dx * k, look[1] + dy * k, look[2] + dz * k];
    if (k * L <= CINE3D.minDist + 1e-6) break;
  }
  return p;
}
// første treff (0..1) på linja a→b gjennom en boks som ikke inneholder a; null = fri sikt
export function firstHit(a, b, boxes) {
  let best = null;
  for (const bx of boxes || []) {
    const mn = bx.min, mx = bx.max; if (!mn || !mx) continue;
    if (a[0] > mn[0] && a[0] < mx[0] && a[1] > mn[1] && a[1] < mx[1] && a[2] > mn[2] && a[2] < mx[2]) continue;   // blikkpunktet står inni (f.eks. på kanten): ikke en hindring
    let t0 = 0, t1 = 1, ok = true;
    for (let i = 0; i < 3 && ok; i++) {
      const d = b[i] - a[i];
      if (Math.abs(d) < 1e-9) { if (a[i] < mn[i] || a[i] > mx[i]) ok = false; continue; }
      let ta = (mn[i] - a[i]) / d, tb = (mx[i] - a[i]) / d; if (ta > tb) { const s = ta; ta = tb; tb = s; }
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) ok = false;
    }
    if (ok && t0 > 1e-4 && (best === null || t0 < best)) best = t0;
  }
  return best;
}

// Ett 3D-filmkamera for én PRØV (med sekkrundene). env = { site, span, room, floorY, boxes, aspect, mid (x midt på broen) }
export function createCine3d({ seed = 1, dir = 1, env = {} } = {}) {
  const r = rng(seed), first = 'side';   // første bilde: bred side over kløften (fra samme side som byggeskjermen, så inn-overgangen er en ren dolly inn)
  r();
  const st = {
    phase: 'in', pt: 0, k: 0, shot: first, t: 0, len: CINE3D.shotMin + r() * (CINE3D.shotMax - CINE3D.shotMin), list: [first],
    sw: null, cur: null, slowLeft: 0, slows: 0, midDone: false, stressDone: false, ev: null, won: false, runs: 1, taken: null, take: null, hold: 0, cutNow: false, cutNext: false, cuts: 0, fig: null,
  };
  const D = dir < 0 ? -1 : 1;
  function cut(shot) {
    if (shot === st.shot || st.taken) return false;
    st.sw = st.cur ? { from: { pos: st.cur.pos.slice(), look: st.cur.look.slice(), fov: st.cur.fov }, t: 0, dur: null } : null;
    st.shot = shot; st.t = 0; st.len = CINE3D.shotMin + r() * (CINE3D.shotMax - CINE3D.shotMin); st.list.push(shot); return true;
  }
  const slow = (len = CINE3D.slowT) => { st.slowLeft = len; st.slows++; };
  function target(fig) {
    if (st.taken) {   // spilleren styrer: bue rundt tiny (dra) og avstand (klyp)
      const T = st.take, H = CINE3D.head * 0.7, cp = Math.cos(T.pitch);
      return { pos: [fig[0] + Math.sin(T.yaw) * cp * T.dist, fig[1] + H + Math.sin(T.pitch) * T.dist, fig[2] + Math.cos(T.yaw) * cp * T.dist], look: [fig[0], fig[1] + H, fig[2]], fov: CINE3D.fov };
    }
    return shotCam(st.shot, { fig, dir: D, site: env.site, span: env.span, t: st.t, aspect: env.aspect || 0.46, side: env.side ?? 1 });
  }
  // fig = [x, y, z] (føttene), stress = største belastning nå (0..1+), broke = noe røk nå, fell = tiny faller, won = i mål, done = runden er ferdig
  function step(dt, { fig = null, done = false, broke = false, fell = false, won = false, stress = 0 } = {}) {
    dt = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
    st.pt += dt; st.t += dt; st.slowLeft = Math.max(0, st.slowLeft - dt); st.cutNow = !!st.cutNext; st.cutNext = false;
    if (st.phase === 'in') { st.k = easeIO(st.pt / CINE3D.inDur); if (st.pt >= CINE3D.inDur) { st.phase = 'run'; st.k = 1; } }
    else if (st.phase === 'out') { st.k = 1 - easeIO(st.pt / CINE3D.outDur); if (st.pt >= CINE3D.outDur) { st.phase = 'off'; st.k = 0; } return view(); }
    else if (st.phase === 'off') return null;
    if (!ok3(fig)) return view();
    st.fig = fig;
    if (!st.taken) {
      if (!st.midDone && Number.isFinite(env.mid) && D * (fig[0] - env.mid) >= 0) { st.midDone = true; if (!st.ev && !st.won && !done) { cut('face'); slow(); st.len = CINE3D.slowT; } }   // midt på broen: tett på i sakte film
      if (!st.stressDone && stress >= CINE3D.stressHi && !st.ev && !st.won && !done) { st.stressDone = true; if (cut('low') || st.shot === 'low') { slow(); st.len = CINE3D.slowT; } }   // knaker og bøyer mye: nedenfra i sakte film
      if (won && !st.won && !st.ev) { st.won = true; cut('face'); }                                   // i mål: tett på jubelen
      if ((broke || fell) && !st.ev && !st.won) { st.ev = broke ? 'brudd' : 'fall'; cut('face'); if (broke) slow(); }   // ryker eller faller: tett på sjokket
      if (done || st.won || st.ev) { st.hold += dt; if (done && st.hold > CINE3D.holdT && st.shot !== 'side') cut('side'); }   // pause, så hele broen
      else if (st.t >= st.len) cut(pickShot3(st.shot, r()));
    }
    const tg = target(fig); if (!tg) return view();
    if (st.sw && st.sw.dur == null) {   // nytt bilde: lang vei = rent klipp, ellers en sveip som tar lengre tid jo lengre den er
      const dd = Math.hypot(tg.pos[0] - st.sw.from.pos[0], tg.pos[1] - st.sw.from.pos[1], tg.pos[2] - st.sw.from.pos[2]);
      if (dd >= CINE3D.cutDist) { st.sw = null; st.cur = { pos: tg.pos.slice(), look: tg.look.slice(), fov: tg.fov }; st.cutNow = true; st.cuts++; }
      else st.sw.dur = Math.min(CINE3D.sweepMax, CINE3D.sweep + dd * CINE3D.sweepK);
    }
    if (st.cutNow) { /* klippet: bildet står der det skal */ }
    else if (st.sw) {   // sveip: myk overgang fra forrige bilde (ease-in-out), målet følger tiny underveis
      st.sw.t += dt; const e = easeIO(st.sw.t / st.sw.dur);
      st.cur = { pos: lerp3(st.sw.from.pos, tg.pos, e), look: lerp3(st.sw.from.look, tg.look, e), fov: lerp(st.sw.from.fov, tg.fov, e) };
      if (st.sw.t >= st.sw.dur) st.sw = null;
    } else if (!st.cur) st.cur = { pos: tg.pos.slice(), look: tg.look.slice(), fov: tg.fov };
    else { const k = 1 - Math.exp(-CINE3D.follow * dt); st.cur = { pos: lerp3(st.cur.pos, tg.pos, k), look: lerp3(st.cur.look, tg.look, k), fov: lerp(st.cur.fov, tg.fov, k) }; }
    st.cur.pos = safeCam(st.cur.pos, st.cur.look, env);
    return view();
  }
  const view = () => (st.cur && st.phase !== 'off' ? { pos: st.cur.pos.slice(), look: st.cur.look.slice(), fov: st.cur.fov, k: st.k, phase: st.phase, shot: st.taken ? 'spiller' : st.shot, cut: st.cutNow, sw: !!st.sw, side: env.side ?? 1 } : null);
  // ny sekkrunde: nye bilder, ny midte og nytt «knaker»-bilde (kameraet blir i 3D)
  function run() { if (st.phase === 'off' || st.phase === 'out') return false; st.runs++; st.midDone = false; st.stressDone = false; st.ev = null; st.won = false; st.hold = 0; if (!st.taken) cut(pickShot3(st.shot, r())); return true; }
  // prøven er ferdig (eller STOPP): gli tilbake til byggeskjermen. Fra «inn» startes ut der overgangen er nå (ingen hopp).
  function finish() {
    if (st.phase === 'out' || st.phase === 'off') return false; const k = st.k; st.slowLeft = 0; if (!(k > 1e-3) || !st.cur) { st.phase = 'off'; st.k = 0; return true; }
    const sz = env.site?.z || 0;
    if (st.cur.pos[2] < sz && st.fig) { const tg = shotCam('side', { fig: st.fig, dir: D, site: env.site, span: env.span, t: 0, aspect: env.aspect || 0.46 }); if (tg) { st.cur = { pos: safeCam(tg.pos, tg.look, env), look: tg.look, fov: tg.fov }; st.cutNext = true; st.cuts++; st.list.push('side'); } }   // på baksiden: klipp til siden først, så glir bildet aldri gjennom broen
    st.phase = 'out'; st.pt = solveOut(k); return true;
  }
  function stop() { st.phase = 'off'; st.k = 0; st.slowLeft = 0; }
  // spilleren tar over (klyp eller dra): filmkameraet stopper resten av prøven; kameraet blir der det er og kan dreies rundt tiny
  function take(kind, fig) {
    if (st.taken || st.phase === 'off' || st.phase === 'out') return false;
    const c = st.cur, f = ok3(fig) ? fig : c ? c.look : [0, 0, 0];
    const v = c ? [c.pos[0] - f[0], c.pos[1] - f[1] - CINE3D.head * 0.7, c.pos[2] - f[2]] : [0, 1.5, 5], L = Math.hypot(v[0], v[1], v[2]) || 5;
    st.taken = kind || 'dra'; st.take = { yaw: Math.atan2(v[0], v[2]), pitch: clamp(Math.asin(clamp(v[1] / L, -1, 1)), -0.15, 1.2), dist: clamp(L, CINE3D.takeMin, CINE3D.takeMax) };
    st.sw = null; st.slowLeft = 0; return true;
  }
  function orbit(dx, dy) { if (!st.taken) return; st.take.yaw -= (dx || 0) * CINE3D.takeRot; st.take.pitch = clamp(st.take.pitch + (dy || 0) * CINE3D.takePitch, -0.15, 1.2); }
  function zoom(f) { if (!st.taken || !(f > 0)) return; st.take.dist = clamp(st.take.dist / f, CINE3D.takeMin, CINE3D.takeMax); }
  return {
    step, run, finish, stop, take, orbit, zoom, first,
    get phase() { return st.phase; }, get k() { return st.k; }, get shot() { return st.shot; }, get list() { return st.list.slice(); }, get taken() { return st.taken; },
    get slows() { return st.slows; }, get cuts() { return st.cuts; }, get runs() { return st.runs; },
    get tempo() { return st.slowLeft > 0 && !st.taken ? slowTempo(st.slowLeft, CINE3D.slowK) : 1; },
    get active() { return st.phase === 'in' || st.phase === 'run'; },
  };
}
// ut-overgangen startet midt i inn-overgangen: finn tiden i ut-overgangen som gir samme k (så bildet ikke hopper)
function solveOut(k) { let lo = 0, hi = CINE3D.outDur; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (1 - easeIO(m / CINE3D.outDur) > k) lo = m; else hi = m; } return (lo + hi) / 2; }

// har to bilder på rad samme navn? (testene og loggen bruker denne)
export const repeats = (list) => (list || []).some((s, i) => i > 0 && s === list[i - 1]);
// en logglinje for en prøve: hvilke bilder som ble brukt
export const cine3dLog = (siteId, list, { taken = null, slows = 0, runs = 1 } = {}) => `R327 3D-filmkamera ${siteId || ''}: ${(list || []).map(shotName).join(' → ')}${slows ? `, sakte film ${slows}×` : ''}${runs > 1 ? `, ${runs} runder` : ''}${taken ? `, spilleren tok over (${taken})` : ''}`;
