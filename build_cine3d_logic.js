// R327: 3D-filmkamera når tiny går over broen (Fra Rune, prøves i BETA 2 først). Ren logikk (ingen DOM, ingen three.js; testes i test_cine3d.mjs).
// Når valget er på og du trykker PRØV i «Bygg i verden», glir bildet (0,5–0,8 s) fra byggeskjermens sidevisning til et filmkamera i den ekte
// 3D-verdenen. Kameraet sveiper mellom fem bilder: bred side over kløften (side), over skulderen bak tiny (shoulder), lavt nedenfra kløften (low),
// tett på ansiktet (face) og en langsom bue rundt ham (orbit). Aldri samme bilde to ganger på rad. Midt på broen, når noe knaker mye eller ryker:
// tett på i sakte film. Zoomer eller drar du, tar du over kameraet resten av prøven. Etter prøven (og sekkrundene) glir bildet tilbake til byggeskjermen.
// build_cine3d_view.js kobler dette til build.js (broen i 3D, berøring), og main.js setter kameraet (blandet med sidevisningen via k).

import { slowTempo, SLOW_OUT } from './flyt_logic.js';   // R324: sakte film glir mykt tilbake til full fart
import { LOADS } from './build_loads.js';
import { C3SMOOTH, damp3 } from './build_c3smooth_logic.js';   // R331: jevn film (fjær i stedet for rykk, hysterese i siktsjekken)
import { GLIDE, createGlide, slowIO } from './build_cine3d_glide_logic.js';   // R347: kranen (begrenset fart og akselerasjon), lengre bilder, myk sakte film inn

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
  // R328: siktlinja fra kameraet til tiny (hode og bryst) skal ikke gå gjennom bygde deler
  sightEvery: 0.1,                 // hvor ofte bildet sjekkes (s)
  sightSkip: 0.18,
  sightPad: 0.1,                   // ekstra tykkelse på delene i filmens egen sjekk (tiny og broen flytter seg litt før bildet vises)                 // treff nærmere tiny enn dette (enheter) teller ikke (planken han står ved/på)
  camPad: 0.45,                    // kameraet står aldri nærmere en bygd del enn dette (ellers fyller bjelken bildet)
  raise: [1.3, 2.8], closer: 0.55, // varianter: høyere og nærmere
  coverN: 5, coverMax: 0.3,        // «en bjelke fyller bildet»: av coverN×coverN stråler gjennom bildet treffer høyst coverMax en bygd del foran tiny
  coverFar: 1.6, coverFarMax: 0.4,
  frameIn: 0.9,                    // tiny (hode og føtter) innenfor 90 % av halve bildevinkelen
  frameAim: 0.8,                   // filmens egen sjekk er strengere (tiny flytter seg litt før bildet vises) // … og høyst coverFarMax en del foran eller like bak ham (en stav tett bak ansiktet fyller også bildet)
};
export const SHOTS3D = ['side', 'shoulder', 'low', 'face', 'orbit'];
export const MODES3D = ['beta', 'on', 'off'];   // beta = bare i BETA 2 (standard, inntil Rune ber om utrulling), on = alle brobrett, off = av
export const BETA_SITE = 'lab16';
const SHOT_NAME = { side: 'side', shoulder: 'skulder', low: 'nedenfra', face: 'ansikt', orbit: 'bue' };
export const shotName = (s) => SHOT_NAME[s] || s;

// R328: hva lasten er i 3D. Siden R277 er alle laster tiny med sekk (id-en «car» er «Tung sekk»: to støttepunkt i fysikken, men tiny i bildet),
// så 3D-filmen tegner aldri en bil for dem: den ekte 3D-tiny går på dekket. 'vehicle' bare for en last som er merket som kjøretøy (vehicle: true).
// Kolonnen (flere tiny etter hverandre) har ingen 3D-figur for de andre, så da blir prøven i byggeskjermen ('many').
export function c3Load(load, loads = LOADS) {
  const L = loads[load]; if (!L) return 'hero';
  if (L.vehicle) return 'vehicle';
  if ((L.convoy || 1) > 1) return 'many';
  return 'hero';
}
// R328: 3D-tiny på en last med hjul (Tung sekk): føttene på dekket der hjulene står (hjulsenter minus radius), ikke på en kasse over dem.
// cp = carPose(...) ({ wheels: [{ u, v }, { u, v }], wr }). Gir { u, v } for føttene i byggeskjermens tall.
export function wheelFeet(cp) {
  const w = cp?.wheels; if (!w || w.length < 2) return null;
  const wr = Number.isFinite(cp.wr) ? cp.wr : 0.36;
  return { u: (w[0].u + w[1].u) / 2, v: (w[0].v + w[1].v) / 2 - wr };
}

// skal 3D-filmkameraet brukes i denne prøven? krever Bygg i verden og 3D-tiny (en vanlig figur, ikke kolonne) og ikke et opptak (replay)
export function cine3dOn({ mode = 'beta', site = null, world = false, hero = false, replay = false, load = 'figure' } = {}) {
  if (!site || !world || !hero || replay || c3Load(load) === 'many') return false;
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
  if (shot === 'shoulder') {   // R328: på en smal (stående) skjerm ser kameraet kortere fram, ellers havner tiny utenfor bildekanten
    const ahead = 1.2 + 2.3 * clamp((aspect - 0.45) / 0.55, 0, 1);
    return { pos: [fig[0] - d * 2.6, fig[1] + H + 1.2, sz + s * (hd + 0.9)], look: [fig[0] + d * ahead, fig[1] + H * 0.6, sz], fov: CINE3D.fov };
  }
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

// R328: siktlinja. De bygde delene i 3D-broen er skrå bokser { x, y, z (midten), a (vinkel om z-aksen), l, h, d } (som build_cine3d_view.js tegner dem).
// obbT: første treff (0..1) på linja p→q gjennom boksen (pad = ekstra tykkelse), eller null. Står p inni, er treffet 0.
export function obbT(p, q, o, pad = 0) {   // uten nye objekter (kjøres mange ganger per sjekk)
  const c = Math.cos(o.a || 0), s = Math.sin(o.a || 0), hx = o.l / 2 + pad, hy = o.h / 2 + pad, hz = o.d / 2 + pad;
  const px = p[0] - o.x, py = p[1] - o.y, qx = q[0] - o.x, qy = q[1] - o.y;
  const ax = px * c + py * s, ay = -px * s + py * c, az = p[2] - o.z, bx = qx * c + qy * s, by = -qx * s + qy * c, bz = q[2] - o.z;
  let t0 = 0, t1 = 1;
  for (let i = 0; i < 3; i++) {
    const A = i === 0 ? ax : i === 1 ? ay : az, Bv = i === 0 ? bx : i === 1 ? by : bz, h = i === 0 ? hx : i === 1 ? hy : hz, d = Bv - A;
    if (Math.abs(d) < 1e-9) { if (A < -h || A > h) return null; continue; }
    let ta = (-h - A) / d, tb = (h - A) / d; if (ta > tb) { const t = ta; ta = tb; tb = t; }
    if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) return null;
  }
  return t0;
}
export const inObb = (p, o, pad = 0) => obbT(p, p, o, pad) !== null;
// første bygde del mellom kameraet (from) og punktet på tiny (to): treff (0..1) eller null = fri sikt. Deler tiny står inni (planken han går på)
// og treff nærmere tiny enn sightSkip teller ikke.
export function sightHit(from, to, obs, skip = CINE3D.sightSkip, pad = 0) {
  if (!ok3(from) || !ok3(to)) return null;
  const L = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) || 1; let best = null;
  const ux = (to[0] - from[0]) / L, uy = (to[1] - from[1]) / L, uz = (to[2] - from[2]) / L;
  for (const o of obs || []) {
    if (!o) continue;
    const rr = Math.hypot(o.l, o.h, o.d) / 2 + pad, ox = o.x - from[0], oy = o.y - from[1], oz = o.z - from[2], tp = ox * ux + oy * uy + oz * uz;   // rask forkasting: linja går for langt unna
    if (tp < -rr || tp > L + rr || ox * ox + oy * oy + oz * oz - tp * tp > rr * rr) continue;
    if (inObb(to, o)) continue;
    const t = obbT(from, to, o, pad); if (t === null || (1 - t) * L < skip) continue;
    if (best === null || t < best) best = t;
  }
  return best;
}
// hvor mye av bildet (0..1) som dekkes av bygde deler: n×n stråler gjennom bildeflaten (fov i grader, aspect = bredde/høyde).
// Gir { near, far }: near = treff nærmere enn 0,9 × avstanden til blikkpunktet (foran tiny), far = treff innen coverFar × avstanden (foran eller like bak ham).
// Deler som ligger helt under føttene hans (dekket han går på) teller ikke: det er gulvet, ikke en bjelke i bildet. Stopper tidlig når grensene er passert.
const _near = [], _nr = [];
export function coverBoth(pos, look, fov, aspect, obs, { feetY = -Infinity, n = CINE3D.coverN, far = CINE3D.coverFar, stopNear = 1, stopFar = 1 } = {}) {
  const out = { near: 0, far: 0 }; if (!ok3(pos) || !ok3(look) || !obs || !obs.length) return out;
  let fx = look[0] - pos[0], fy = look[1] - pos[1], fz = look[2] - pos[2]; const D = Math.hypot(fx, fy, fz) || 1; fx /= D; fy /= D; fz /= D;
  const rl = Math.hypot(fx, fz), rx = rl < 1e-6 ? 1 : -fz / rl, rz = rl < 1e-6 ? 0 : fx / rl;   // høyre = fram × opp
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;   // opp = høyre × fram
  const tv = Math.tan(((Number.isFinite(fov) ? fov : 48) * Math.PI) / 360) * 0.9, th = tv * Math.max(0.3, Number.isFinite(aspect) ? aspect : 0.46), L = D * Math.max(0.9, far), Ln = D * 0.9;
  _near.length = 0; _nr.length = 0;
  for (const o of obs) {
    if (!o) continue; const rr = Math.hypot(o.l, o.h, o.d) / 2, dx = o.x - pos[0], dy = o.y - pos[1], dz = o.z - pos[2];
    if (Math.hypot(dx, dy, dz) - rr > L) continue;
    if (o.y + Math.abs(Math.sin(o.a || 0)) * o.l / 2 + Math.abs(Math.cos(o.a || 0)) * o.h / 2 < feetY + 0.15) continue;
    _near.push(o); _nr.push(rr);
  }
  if (!_near.length) return out;
  const N = Math.max(2, n | 0), NN = N * N, e = [0, 0, 0]; let hn = 0, hf = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const a = (2 * (i + 0.5)) / N - 1, b = (2 * (j + 0.5)) / N - 1;
    let dx = fx + rx * a * th + ux * b * tv, dy = fy + uy * b * tv, dz = fz + rz * a * th + uz * b * tv; const dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
    e[0] = pos[0] + dx * L; e[1] = pos[1] + dy * L; e[2] = pos[2] + dz * L;
    let best = null;
    for (let k = 0; k < _near.length; k++) {
      const o = _near[k], rr = _nr[k], ox = o.x - pos[0], oy = o.y - pos[1], oz = o.z - pos[2], tp = ox * dx + oy * dy + oz * dz;   // rask forkasting: strålen går for langt unna boksen
      if (tp < -rr || tp > L + rr || ox * ox + oy * oy + oz * oz - tp * tp > rr * rr) continue;
      const t = obbT(pos, e, o); if (t !== null && (best === null || t < best)) { best = t; if (best * L < Ln) break; }
    }
    if (best !== null) { hf++; if (best * L < Ln) hn++; }
    if (hn > stopNear * NN || hf > stopFar * NN) { out.near = hn / NN; out.far = hf / NN; return out; }
  }
  out.near = hn / NN; out.far = hf / NN; return out;
}
// bare den ene: far = 0,9 gir dekningen foran tiny
export function coverFrac(pos, look, fov, aspect, obs, { feetY = -Infinity, n = CINE3D.coverN, far = 0.9 } = {}) {
  const c = coverBoth(pos, look, fov, aspect, obs, { feetY, n, far }); return far <= 0.9 ? c.near : c.far;
}
// R328: er punktet innenfor bildet (margin 0..1 av halve bildevinkelen)? Brukes for hodet og føttene til tiny.
export function inFrame(pos, look, fov, aspect, pt, margin = CINE3D.frameIn) {
  if (!ok3(pos) || !ok3(look) || !ok3(pt)) return true;
  let fx = look[0] - pos[0], fy = look[1] - pos[1], fz = look[2] - pos[2]; const D = Math.hypot(fx, fy, fz) || 1; fx /= D; fy /= D; fz /= D;
  const rl = Math.hypot(fx, fz), rx = rl < 1e-6 ? 1 : -fz / rl, rz = rl < 1e-6 ? 0 : fx / rl, ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const vx = pt[0] - pos[0], vy = pt[1] - pos[1], vz = pt[2] - pos[2], z = vx * fx + vy * fy + vz * fz; if (z <= 0.05) return false;
  const tv = Math.tan(((Number.isFinite(fov) ? fov : 48) * Math.PI) / 360), th = tv * (Number.isFinite(aspect) && aspect > 0 ? aspect : 0.46);
  return Math.abs((vx * rx + vz * rz) / z) <= th * margin && Math.abs((vx * ux + vy * uy + vz * uz) / z) <= tv * margin;
}
// ser kameraet tiny (hode og bryst, innenfor bildet), står det ikke inntil en bygd del, og fyller ingen bjelke bildet foran ham?
export function sightClear(pos, fig, obs, { look = null, fov = CINE3D.fov, aspect = 0.46, pad = 0, whole = true, margin = CINE3D.frameIn } = {}) {   // whole = føttene også i bildet (ikke i nærbildet av ansiktet)
  if (!ok3(pos) || !ok3(fig)) return true; if (!obs || !obs.length) return true;
  const H = CINE3D.head, head = [fig[0], fig[1] + H, fig[2]], chest = [fig[0], fig[1] + H * 0.5, fig[2]];
  for (const o of obs) { if (!o) continue; const rr = Math.hypot(o.l, o.h, o.d) / 2 + CINE3D.camPad; if (Math.abs(o.x - pos[0]) > rr || Math.abs(o.y - pos[1]) > rr || Math.abs(o.z - pos[2]) > rr) continue; if (inObb(pos, o, CINE3D.camPad)) return false; }
  if (sightHit(pos, head, obs, CINE3D.sightSkip, pad) !== null || sightHit(pos, chest, obs, CINE3D.sightSkip, pad) !== null) return false;
  if (!look) return true;
  if (!inFrame(pos, look, fov, aspect, head, margin) || !inFrame(pos, look, fov, aspect, whole ? [fig[0], fig[1] + 0.1, fig[2]] : chest, margin)) return false;   // tiny i bildet
  const c = coverBoth(pos, look, fov, aspect, obs, { feetY: fig[1], stopNear: CINE3D.coverMax, stopFar: CINE3D.coverFarMax });
  return c.near <= CINE3D.coverMax && c.far <= CINE3D.coverFarMax;
}
// varianter av et bilde når siktlinja er blokkert: 0 = som det er, så andre siden, høyere, nærmere (og kombinasjoner). sz = broens midte i z.
export const VARIANTS3D = [[0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1], [0, 0, 2], [1, 0, 2], [0, 2, 1], [1, 2, 1], [0, 1, 2], [1, 1, 2]];   // [speil, høyere (0/1/2), nærmere (1 = nei, 2 = ja)]
export function variantCam(cam, i, sz = 0) {
  if (!cam) return null; const v = VARIANTS3D[i] || VARIANTS3D[0];
  let pos = cam.pos.slice(); const look = cam.look.slice();
  if (v[0]) pos[2] = 2 * sz - pos[2];
  if (v[2] === 2) { const dx = pos[0] - look[0], dy = pos[1] - look[1], dz = pos[2] - look[2], L = Math.hypot(dx, dy, dz) || 1, k = Math.max(CINE3D.closer, (CINE3D.minDist + 0.3) / L); pos = [look[0] + dx * k, look[1] + dy * k, look[2] + dz * k]; }
  if (v[1]) pos[1] += CINE3D.raise[v[1] - 1];
  return { pos, look, fov: cam.fov };
}

// Ett 3D-filmkamera for én PRØV (med sekkrundene). env = { site, span, room, floorY, boxes, aspect, mid (x midt på broen) }
export function createCine3d({ seed = 1, dir = 1, env = {} } = {}) {
  const r = rng(seed), first = 'side', gl = createGlide();   // første bilde: bred side over kløften (fra samme side som byggeskjermen, så inn-overgangen er en ren dolly inn). R347: det som vises glir (kranen)
  const shotLen = () => (GLIDE.on ? GLIDE.shotMin + r() * (GLIDE.shotMax - GLIDE.shotMin) : CINE3D.shotMin + r() * (CINE3D.shotMax - CINE3D.shotMin));   // R347: bildene holdes lenger
  r();
  const st = {
    phase: 'in', pt: 0, k: 0, shot: first, t: 0, len: shotLen(), list: [first], slowLen: 0, maxStep: 0, shown: null, crossT: 99, roundCut: false, roundGlides: 0, hard: false, gChk: 0, gBlock: 0, gSnaps: 0,
    sw: null, cur: null, slowLeft: 0, slows: 0, midDone: false, stressDone: false, ev: null, won: false, runs: 1, taken: null, take: null, hold: 0, cutNow: false, cutNext: false, cuts: 0, fig: null,
    vr: 0, chk: 0, fresh: true, fixV: 0, fixS: 0, blind: 0, snap: false, wait: 0, holdSide: false, figP: null,
    figS: null, vF: [0, 0, 0], vP: [0, 0, 0], vL: [0, 0, 0], prev: null, sinceFix: 9, late: 0, tBlock: 0, catches: 0, bySight: false, sightCuts: 0, why: '', whyNext: '',   // R331: glattet fokus (tiny), fjærfart for kamera og blikk, tid siden siste siktbytte, hvor lenge bildet har vært blokkert   // R328: variant av bildet, sjekk av siktlinja, rettinger (variant / annet bilde) og bilder uten fri sikt
  };
  const D = dir < 0 ? -1 : 1;
  function cut(shot) {
    if (shot === st.shot || st.taken) return false;
    st.sw = st.cur ? { from: { pos: st.cur.pos.slice(), look: st.cur.look.slice(), fov: st.cur.fov }, t: 0, dur: null } : null;
    st.shot = shot; st.t = 0; st.len = shotLen(); st.list.push(shot); st.vr = 0; st.fresh = true; return true;
  }
  // R328: siktlinja mot tiny. obs = de bygde delene nå (fra build_cine3d_view.js). Er bildet blokkert: en variant (andre siden, høyere, nærmere),
  // ellers et annet bilde der tiny synes. Rammer det ingen, beholdes bildet (telles som «uten fri sikt»).
  const SZ = () => env.site?.z || 0;
  const envRoom = { ...env, boxes: [] };
  const obsNow = () => { const o = typeof env.obs === 'function' ? env.obs() : env.obs; return Array.isArray(o) ? o : []; };
  function viewOf(shot, v, fig, t = st.t) {
    const b = shotCam(shot, { fig, dir: D, site: env.site, span: env.span, t, aspect: env.aspect || 0.46, side: env.side ?? 1 }); if (!b) return null;
    const c = variantCam(b, v, SZ()); c.pos = safeCam(c.pos, c.look, env); return c;
  }
  function clearVar(shot, fig, obs, pref = 0, max = VARIANTS3D.length, t = st.t) {   // max: hvor mange varianter som prøves (et annet bilde: bare de fire første, så sjekken holdes billig)
    if (GLIDE.on && st.cur) {   // R347: først varianter på samme side av broen som kameraet står nå (kranen glir dit; den andre siden er et klipp)
      const sz = SZ(), here = st.cur.pos[2] >= sz, cs = [];
      for (const v of [pref, ...VARIANTS3D.keys()]) { if (cs.some((q) => q.v === v) || (v !== pref && v >= max)) continue; const c = viewOf(shot, v, fig, t); if (c) cs.push({ v, c, same: (c.pos[2] >= sz) === here }); }
      const both = st.crossT >= GLIDE.crossGap;   // rett etter et klipp til den andre siden: ikke tilbake igjen med en gang (ingen fram og tilbake)
      for (const pass of both ? [true, false] : [true]) for (const q of cs) if (q.same === pass && seen(q.c, fig, obs, shot, CINE3D.sightPad, CINE3D.frameAim, true)) return q.v;
      return -1;
    }
    for (const [i, v] of [pref, ...VARIANTS3D.keys()].entries()) { if (i > 0 && v === pref) continue; if (i > 0 && v >= max) break; const c = viewOf(shot, v, fig, t); if (c && seen(c, fig, obs, shot, CINE3D.sightPad, CINE3D.frameAim, true)) return v; }   // først den varianten bildet har nå (ingen unødige bytter)
    return -1;
  }
  // ser bildet c tiny nå og i neste bilde (st.figP)?
  function seen(c, fig, obs, shot, pad, margin, ahead = false) {
    const o = { look: c.look, fov: c.fov, aspect: env.aspect || 0.46, pad, whole: shot !== 'face', margin };
    return sightClear(c.pos, fig, obs, o) && (!st.figP || st.figP === fig || sightClear(c.pos, st.figP, obs, o)) && (!ahead || !st.figA || sightClear(c.pos, st.figA, obs, { pad }));   // R331: og der han er om litt (bare fri siktlinje): et valgt bilde holder lenger
  }
  function revar(v) { st.bySight = true; st.whyNext = 'variant'; st.vr = v; st.sw = st.cur ? { from: { pos: st.cur.pos.slice(), look: st.cur.look.slice(), fov: st.cur.fov }, t: 0, dur: null } : null; }
  // now = bildet akkurat nå er blokkert (kameraet henger etter, eller tiny gikk bak en stav): da klippes det rett til det frie bildet (ingen sveip gjennom bjelken)
  function aim(fig, now = false) {
    const obs = obsNow(); if (!obs.length) return;
    const v = clearVar(st.shot, fig, obs, st.vr);
    if (v === st.vr) { if (now) st.snap = true; return; }
    if (v >= 0) { revar(v); st.fixV++; st.sinceFix = 0; if (now) st.snap = true; return; }
    const others = SHOTS3D.filter((q) => q !== st.shot), k = Math.floor(r() * others.length);   // et annet bilde (tilfeldig start, så det ikke alltid blir det samme)
    for (let i = 0; i < others.length; i++) { const q = others[(k + i) % others.length], w = clearVar(q, fig, obs, 0, 4, C3SMOOTH.on ? 0 : st.t); if (w >= 0) {   /* R331: det nye bildet starter på t = 0 (bue og dolly), så det er det som sjekkes */ cut(q); st.bySight = true; st.whyNext = 'annet bilde'; st.vr = w; st.fresh = false; st.fixS++; st.sinceFix = 0; if (now) st.snap = true; return; } }
    st.blind++; st.wait = 0.3;   // ingen bilder ser ham nå: behold bildet og prøv igjen om litt (ikke et søk hvert bilde)
  }
  // R331: hysterese. Målbildet må være blokkert en stund (sightLate) før siktsjekken bytter: en stav som glir forbi foran ham et øyeblikk gir ikke et nytt bilde
  function aimLate(fig) {
    const obs = obsNow(); if (!obs.length) return;
    if (clearVar(st.shot, fig, obs, st.vr, 1) === st.vr) { st.tBlock = 0; return; }
    st.tBlock += CINE3D.sightEvery; if (st.tBlock + 1e-9 < C3SMOOTH.sightLate) return;
    st.tBlock = 0; aim(fig);
  }
  const slow = (len = CINE3D.slowT) => { if (st.slowLeft > 0 && st.slowLen > 0) st.slowLen += len - st.slowLeft; else st.slowLen = len; st.slowLeft = len; st.slows++; };   // R347: går den alt, forlenges den (ingen ny inngang)
  // R331: et klipp er et nytt bilde: fokuset hopper til der tiny faktisk er (det glattede fokuset henger litt etter, og da kunne han havne ved bildekanten)
  function cutTo(fig, tg) {
    if (!C3SMOOTH.on || !st.figS) return tg || target(fig);
    for (let i = 0; i < 3; i++) st.figS[i] = fig[i];   // farten beholdes (siktsjekken ser fortsatt dit han går)
    const t = target(fig); if (t) t.pos = safeCam(t.pos, t.look, env); return t || tg;
  }
  const zeroV = () => { for (const v of [st.vP, st.vL]) v[0] = v[1] = v[2] = 0; };   // R331: etter et klipp starter fjæra i ro
  function target(fig) {
    if (st.taken) {   // spilleren styrer: bue rundt tiny (dra) og avstand (klyp)
      const T = st.take, H = CINE3D.head * 0.7, cp = Math.cos(T.pitch);
      return { pos: [fig[0] + Math.sin(T.yaw) * cp * T.dist, fig[1] + H + Math.sin(T.pitch) * T.dist, fig[2] + Math.cos(T.yaw) * cp * T.dist], look: [fig[0], fig[1] + H, fig[2]], fov: CINE3D.fov };
    }
    const b = shotCam(st.shot, { fig, dir: D, site: env.site, span: env.span, t: st.t, aspect: env.aspect || 0.46, side: env.side ?? 1 });
    return st.vr ? variantCam(b, st.vr, SZ()) : b;
  }
  // fig = [x, y, z] (føttene), stress = største belastning nå (0..1+), broke = noe røk nå, fell = tiny faller, won = i mål, done = runden er ferdig
  // R347: bildet som vises = planen gjennom kranen (fart og akselerasjon begrenset). Siktsjekken over bruker planen (st.cur).
  const envNoBand = { ...env, site: null, span: null }, R0 = env.room, mg = CINE3D.margin, fy = Number.isFinite(env.floorY) ? env.floorY : 0;
  const wall = R0 && Number.isFinite(R0.x0) ? { min: [R0.x0 + mg, fy + mg, R0.z0 + mg], max: [R0.x1 - mg, (Number.isFinite(R0.height) ? R0.height : 1e9) - mg, R0.z1 - mg] } : { min: [-1e9, fy + mg, -1e9], max: [1e9, 1e9, 1e9] };   // rommet (som safeCam)
  const fixCam = (p, look) => safeCam(p, look, envNoBand);   // møbler (og vegger); broens dybde mykt i kranen (softBand)
  const band = env.site && env.span ? { sz: SZ(), hd: (env.site.d ?? 4) / 2 + CINE3D.deckPad, x0: env.span.x0 - 0.5, x1: env.span.x1 + 0.5, y0: env.span.y - 1, y1: env.span.y + (env.site.h ?? 6) } : null;
  function step(dt, o = {}) {
    const raw = plan(dt, o); dt = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
    if (!raw) { gl.reset(); st.shown = null; return raw; }
    const r0 = GLIDE.on ? { ...raw, pos: raw.pos.slice(), look: raw.look.slice(), sz: SZ() } : null;
    let v = gl.apply(raw, dt, { sz: SZ(), pass: st.phase === 'in', fix: fixCam, band, wall });
    if (v.glide && st.phase === 'run' && !st.taken && ok3(o.fig)) {   // R347: kranen glir, men ser ikke tiny (bjelke i veien): kort, så et rent klipp
      st.gChk -= dt;
      if (st.gChk <= 0) { st.gChk = CINE3D.sightEvery; const vis = seen(v, o.fig, obsNow(), st.shot, 0, CINE3D.frameIn); st.gBlock = vis ? 0 : st.gBlock + CINE3D.sightEvery; }
      if (st.gBlock >= GLIDE.blockT - 1e-9 && Math.hypot(r0.pos[0] - v.pos[0], r0.pos[1] - v.pos[1], r0.pos[2] - v.pos[2]) > GLIDE.snapMin) { st.gBlock = 0; st.gSnaps++; v = gl.snap(r0); }
    } else { st.gBlock = 0; st.gChk = 0; }
    if (st.shown && !v.cut) { const m = Math.hypot(v.pos[0] - st.shown[0], v.pos[1] - st.shown[1], v.pos[2] - st.shown[2]); if (m > st.maxStep) st.maxStep = m; }
    st.crossT = v.cut ? 0 : st.crossT + dt;   // R347: tid siden siste rene klipp (til den andre siden av broen)
    st.shown = v.pos.slice(); return v;
  }
  function plan(dt, { fig = null, done = false, broke = false, fell = false, won = false, stress = 0 } = {}) {
    dt = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
    st.pt += dt; st.t += dt; st.slowLeft = Math.max(0, st.slowLeft - dt); st.cutNow = !!st.cutNext; st.cutNext = false; st.hard = false;
    if (st.phase === 'in') { st.k = easeIO(st.pt / CINE3D.inDur); if (st.pt >= CINE3D.inDur) { st.phase = 'run'; st.k = 1; } }
    else if (st.phase === 'out') { st.k = 1 - easeIO(st.pt / CINE3D.outDur); if (st.pt >= CINE3D.outDur) { st.phase = 'off'; st.k = 0; } return view(); }
    else if (st.phase === 'off') return null;
    if (!ok3(fig)) return view();
    if (st.roundCut && st.fig && Math.hypot(fig[0] - st.fig[0], fig[1] - st.fig[1]) > 0.3) { st.fig = fig; st.figS = null; return view(); }   // R347: ny runde: klippet venter til tiny står på startplassen (han settes dit over et par bilder)
    // R328: hvor tiny er om et bilde (bildet vises med neste posisjon): siktsjekken krever at han synes både nå og der
    const pf = st.fig; st.figP = pf && Math.hypot(fig[0] - pf[0], fig[1] - pf[1], fig[2] - pf[2]) < 0.3 ? [2 * fig[0] - pf[0], 2 * fig[1] - pf[1], 2 * fig[2] - pf[2]] : fig;
    st.fig = fig; st.sinceFix += dt;
    if (C3SMOOTH.on && st.figS) { const a = C3SMOOTH.ahead; st.figA = [fig[0] + clamp(st.vF[0] * a, -1.2, 1.2), fig[1] + clamp(st.vF[1] * a, -0.4, 0.4), fig[2]]; } else st.figA = null;
    // R331: kameraet følger et glattet fokus (fysikkens sprett i farten og på dekket vipper ikke bildet). Siktsjekken bruker tiny der han faktisk er.
    const sm = C3SMOOTH.on; let ff = fig;
    if (sm) { if (!st.figS || Math.abs(fig[0] - st.figS[0]) > 2) {   /* ny runde (han starter på nytt): rett dit. Et fall følges glatt */ st.figS = fig.slice(); st.vF[0] = st.vF[1] = st.vF[2] = 0; } else damp3(st.figS, fig, st.vF, C3SMOOTH.focusT, dt, C3SMOOTH.focusTy); ff = st.figS; }
    if (!st.taken) {
      if (!st.midDone && Number.isFinite(env.mid) && D * (fig[0] - env.mid) >= 0) { st.midDone = true; if (!st.ev && !st.won && !done) { if (GLIDE.on) slow(); else { cut('face'); slow(); st.len = CINE3D.slowT; } } }   // R347: sakte film, men samme vinkel (bytte bare ved viktige øyeblikk)   // midt på broen: tett på i sakte film
      if (!st.stressDone && stress >= CINE3D.stressHi && !st.ev && !st.won && !done) { st.stressDone = true; if (cut('low') || st.shot === 'low') { slow(); st.len = CINE3D.slowT; } }   // knaker og bøyer mye: nedenfra i sakte film
      if (won && !st.won && !st.ev) { st.won = true; cut('face'); }                                   // i mål: tett på jubelen
      if ((broke || fell) && !st.ev && !st.won) { st.ev = broke ? 'brudd' : 'fall'; cut('face'); if (broke) slow(); }   // ryker eller faller: tett på sjokket
      if (done || st.won || st.ev) { st.hold += dt; if (done && st.hold > CINE3D.holdT && st.shot !== 'side' && !st.holdSide) { st.holdSide = true; cut('side'); } }   // R328: én gang (ser ikke siden tiny, velger siktsjekken et annet bilde uten å bli dratt tilbake)   // pause, så hele broen
      else if (st.t >= st.len) cut(pickShot3(st.shot, r()));
      st.chk -= dt; st.wait = Math.max(0, st.wait - dt);   // R328: fri sikt til tiny (nytt bilde og hvert tiende sekund; bildet som vises sjekkes under)
      if (st.phase === 'run') { const fr = st.fresh; if (fr || st.chk <= 0) { st.fresh = false; st.chk = CINE3D.sightEvery; if ((st.wait <= 0 || fr) && (fr || !sm || st.sinceFix >= C3SMOOTH.sightHold)) { if (fr || !sm) aim(fig); else aimLate(fig); } } }   // R331: hysterese: ikke et nytt siktbytte rett etter et (bildet som vises sjekkes under)
    }
    if (!st.sw) { st.bySight = false; st.whyNext = ''; }
    st.why = '';
    const tg = target(ff); if (!tg) return view();
    if (sm) tg.pos = safeCam(tg.pos, tg.look, env);   // R331: møbler og vegger i målet (ikke etter fjæra)
    if (st.snap) { st.snap = false; st.sw = null; const tc = cutTo(fig, tg); st.cur = { pos: tc.pos.slice(), look: tc.look.slice(), fov: tc.fov }; st.cutNow = true; st.cuts++; if (st.bySight) st.sightCuts++; st.why = st.whyNext || 'plan'; zeroV(); }   // R328: klipp rett til fri sikt
    if (st.sw && st.sw.dur == null) {   // nytt bilde: lang vei = rent klipp, ellers en sveip som tar lengre tid jo lengre den er
      const dd = Math.hypot(tg.pos[0] - st.sw.from.pos[0], tg.pos[1] - st.sw.from.pos[1], tg.pos[2] - st.sw.from.pos[2]);
      const cross = (st.sw.from.pos[2] - SZ()) * (tg.pos[2] - SZ()) < 0;   // R328: fra den ene siden av broen til den andre: alltid et rent klipp (aldri en sveip gjennom broen)
      const rc = st.roundCut; st.roundCut = false;   // R347: ny sekkrunde (tiny starter på nytt): et rent klipp, ikke et langt glid tilbake
      if (dd >= CINE3D.cutDist || cross || rc) { st.hard = rc; st.sw = null; const tc = cutTo(fig, tg); st.cur = { pos: tc.pos.slice(), look: tc.look.slice(), fov: tc.fov }; st.cutNow = true; st.cuts++; if (st.bySight) st.sightCuts++; st.why = st.whyNext || 'plan'; zeroV(); }
      else if (!st.sw.catch) st.sw.dur = GLIDE.on ? Math.min(GLIDE.sweepMax, GLIDE.sweep + dd * CINE3D.sweepK) : Math.min(CINE3D.sweepMax, CINE3D.sweep + dd * CINE3D.sweepK);   // R347: rolige kjøringer
    }
    if (st.cutNow) { /* klippet: bildet står der det skal */ }
    else if (st.sw) {   // sveip: myk overgang fra forrige bilde (ease-in-out), målet følger tiny underveis
      st.sw.t += dt; const e = easeIO(st.sw.t / st.sw.dur), eL = GLIDE.on ? easeIO(st.sw.t / (st.sw.dur * GLIDE.lookLead)) : e;   // R347: blikket finner tiny først, kameraet kjører etter (tiny i bildet under hele kjøringen)
      if (sm) {   // R331: startpunktet for sveipen flytter seg med tiny langs broen (kameraet stopper ikke opp før det glir videre), i samme objekt (ingen nye per bilde)
        const w = st.sw; if (!w.f0) w.f0 = ff.slice();
        const c = st.cur && st.cur !== w.from ? st.cur : (st.cur = { pos: [0, 0, 0], look: [0, 0, 0], fov: 0 });
        for (let i = 0; i < 3; i++) { const dr = i === 0 ? ff[0] - w.f0[0] : 0, dl = GLIDE.on && i === 1 ? ff[1] - w.f0[1] : dr; c.pos[i] = lerp(w.from.pos[i] + dr, tg.pos[i], e); c.look[i] = GLIDE.on ? lerp(lerp(w.from.look[i] + dl, i === 1 ? ff[1] + CINE3D.head * 0.6 : ff[i], eL), tg.look[i], e) : lerp(w.from.look[i] + dl, tg.look[i], eL); } c.fov = lerp(w.from.fov, tg.fov, e);   // R347: under kjøringen ser kameraet på tiny (først), og først mot slutten dit bildet skal se
      } else st.cur = { pos: lerp3(st.sw.from.pos, tg.pos, e), look: lerp3(st.sw.from.look, tg.look, eL), fov: lerp(st.sw.from.fov, tg.fov, e) };
      if (sm && st.prev && dt > 0) for (let i = 0; i < 3; i++) { st.vP[i] = (st.cur.pos[i] - st.prev.pos[i]) / dt; st.vL[i] = (st.cur.look[i] - st.prev.look[i]) / dt; }   // R331: fjæra tar over med farten sveipen hadde (ingen rykk i farten); R338: hvert bilde, så også en overtakelse midt i sveipen fortsetter mykt
      if (st.sw.t >= st.sw.dur) st.sw = null;
    } else if (!st.cur) st.cur = { pos: tg.pos.slice(), look: tg.look.slice(), fov: tg.fov };
    else if (sm) { damp3(st.cur.pos, tg.pos, st.vP, C3SMOOTH.camT, dt); damp3(st.cur.look, tg.look, st.vL, C3SMOOTH.lookT, dt); st.cur.fov = lerp(st.cur.fov, tg.fov, 1 - Math.exp(-CINE3D.follow * dt)); }   // R331: kritisk dempet fjær: farten endres mykt
    else { const k = 1 - Math.exp(-CINE3D.follow * dt); st.cur = { pos: lerp3(st.cur.pos, tg.pos, k), look: lerp3(st.cur.look, tg.look, k), fov: lerp(st.cur.fov, tg.fov, k) }; }
    st.cur.pos = safeCam(st.cur.pos, st.cur.look, sm && !st.sw && !st.cutNow ? envRoom : env);   // R331: møblene er alt tatt hensyn til i målet (fjæra rykker ikke når et møbel kommer i veien)
    // R328: bildet som faktisk vises nå (kameraet henger litt etter, og tiny går forbi staver): er det blokkert, klippes det rett til et fritt bilde i samme bilde
    const blocked = st.phase === 'run' && !st.taken && !st.sw && !st.cutNow && st.wait <= 0 && !seen(st.cur, fig, obsNow(), st.shot, CINE3D.sightPad * 0.5, (CINE3D.frameIn + CINE3D.frameAim) / 2);
    st.late = blocked ? st.late + dt : 0;   // R331: hvor lenge bildet som vises har vært blokkert
    if (blocked && (!sm || st.late + 1e-9 >= C3SMOOTH.showLate)) {
      st.late = 0; st.chk = CINE3D.sightEvery; const vr0 = st.vr, sh0 = st.shot; aim(fig, true);
      if (st.snap && sm && st.vr === vr0 && st.shot === sh0) {   // R331: målet er fritt, bare kameraet henger etter: en kort, myk sveip dit (ikke et klipp på stedet)
        st.snap = false; st.sw = { from: { pos: st.cur.pos.slice(), look: st.cur.look.slice(), fov: st.cur.fov }, t: 0, dur: C3SMOOTH.catchT, catch: true }; st.catches++;
      }
      if (st.snap) { st.snap = false; st.sw = null; const t2 = cutTo(fig, null); if (t2) { st.cur = { pos: safeCam(t2.pos, t2.look, env), look: t2.look.slice(), fov: t2.fov }; st.cutNow = true; st.cuts++; if (st.bySight) st.sightCuts++; st.why = st.whyNext || 'plan'; zeroV(); } }
    }
    if (sm) { if (!st.prev) st.prev = { pos: [0, 0, 0], look: [0, 0, 0] }; for (let i = 0; i < 3; i++) { st.prev.pos[i] = st.cur.pos[i]; st.prev.look[i] = st.cur.look[i]; } }
    return view();
  }
  const view = () => (st.cur && st.phase !== 'off' ? { pos: st.cur.pos.slice(), look: st.cur.look.slice(), fov: st.cur.fov, k: st.k, phase: st.phase, shot: st.taken ? 'spiller' : st.shot, cut: st.cutNow, hard: st.cutNow && !!st.hard, why: st.cutNow ? st.why : '', sw: !!st.sw, side: st.cur.pos[2] >= (env.site?.z || 0) ? 1 : -1, vr: st.vr } : null);   // R328: siden kameraet faktisk står på (tiny vender seg mot det)
  // ny sekkrunde: nye bilder, ny midte og nytt «knaker»-bilde (kameraet blir i 3D)
  // R349 (Fra tester: Rune, v2.431): kameraet hoppet når en ny runde startet. Med kranen (GLIDE) beholdes vinkelen og kameraet glir rolig tilbake til startplassen (ingen klipp).
  function run() { if (st.phase === 'off' || st.phase === 'out') return false; st.runs++; st.midDone = false; st.stressDone = false; st.ev = null; st.won = false; st.hold = 0; st.holdSide = false; if (!st.taken) { if (GLIDE.on) { st.t = 0; st.len = shotLen(); st.roundGlides++; } else cut(pickShot3(st.shot, r())); } return true; }
  // prøven er ferdig (eller STOPP): gli tilbake til byggeskjermen. Fra «inn» startes ut der overgangen er nå (ingen hopp).
  function finish() {
    if (st.phase === 'out' || st.phase === 'off') return false; const k = st.k; st.slowLeft = 0; if (!(k > 1e-3) || !st.cur) { st.phase = 'off'; st.k = 0; return true; }
    const sz = env.site?.z || 0;
    if (st.cur.pos[2] < sz && st.fig) { const tg = shotCam('side', { fig: st.fig, dir: D, site: env.site, span: env.span, t: 0, aspect: env.aspect || 0.46 }); if (tg) { st.cur = { pos: safeCam(tg.pos, tg.look, env), look: tg.look, fov: tg.fov }; st.cutNext = true; st.cuts++; if (st.shot !== 'side') st.list.push('side'); st.shot = 'side'; st.vr = 0; } }   // på baksiden: klipp til siden først, så glir bildet aldri gjennom broen
    st.phase = 'out'; st.pt = solveOut(k); return true;
  }
  function stop() { st.phase = 'off'; st.k = 0; st.slowLeft = 0; }
  // spilleren tar over (klyp eller dra): filmkameraet stopper resten av prøven; kameraet blir der det er og kan dreies rundt tiny
  function take(kind, fig) {
    if (st.taken || st.phase === 'off' || st.phase === 'out') return false;
    const gs = GLIDE.on ? gl.state() : null;   // R347: kameraet står der kranen viste det, med kranens fart
    if (gs && st.cur) { st.cur.pos = gs.pos; st.cur.look = gs.look; st.cur.fov = gs.fov; for (let i = 0; i < 3; i++) { st.vP[i] = gs.vP[i]; st.vL[i] = gs.vL[i]; } if (st.prev) for (let i = 0; i < 3; i++) { st.prev.pos[i] = gs.pos[i]; st.prev.look[i] = gs.look[i]; } }
    const c = st.cur, f = ok3(fig) ? fig : c ? c.look : [0, 0, 0];
    const v = c ? [c.pos[0] - f[0], c.pos[1] - f[1] - CINE3D.head * 0.7, c.pos[2] - f[2]] : [0, 1.5, 5], L = Math.hypot(v[0], v[1], v[2]) || 5;
    st.taken = kind || 'dra'; st.take = { yaw: Math.atan2(v[0], v[2]), pitch: clamp(Math.asin(clamp(v[1] / L, -1, 1)), -0.15, 1.2), dist: clamp(L, CINE3D.takeMin, CINE3D.takeMax) };
    st.sw = null; st.slowLeft = Math.min(st.slowLeft, SLOW_OUT); return true;   // R338: fjæra fortsetter fra farten kameraet har (ingen rykk), og sakte film glir ut (ikke brått til full fart)
  }
  function orbit(dx, dy) { if (!st.taken) return; st.take.yaw -= (dx || 0) * CINE3D.takeRot; st.take.pitch = clamp(st.take.pitch + (dy || 0) * CINE3D.takePitch, -0.15, 1.2); }
  function zoom(f) { if (!st.taken || !(f > 0)) return; st.take.dist = clamp(st.take.dist / f, CINE3D.takeMin, CINE3D.takeMax); }
  return {
    step, run, finish, stop, take, orbit, zoom, first,
    get phase() { return st.phase; }, get k() { return st.k; }, get shot() { return st.shot; }, get list() { return st.list.slice(); }, get taken() { return st.taken; },
    get slows() { return st.slows; }, get sight() { return { variant: st.fixV, shot: st.fixS, blind: st.blind }; }, get cuts() { return GLIDE.on ? gl.cuts : st.cuts; }, get planCuts() { return st.cuts; }, get glides() { return gl.glides; }, get gSnaps() { return st.gSnaps; }, get roundGlides() { return st.roundGlides; }, get maxStep() { return st.maxStep; }, get catches() { return st.catches; }, get sightCuts() { return st.sightCuts; }, get runs() { return st.runs; },
    get tempo() { return st.slowLeft > 0 ? (GLIDE.on ? slowIO(st.slowLeft, st.slowLen, CINE3D.slowK, SLOW_OUT) : slowTempo(st.slowLeft, CINE3D.slowK)) : 1; },   // R347: myk inngang også   // R338: etter en overtakelse glir en sakte film ut på SLOW_OUT
    get active() { return st.phase === 'in' || st.phase === 'run'; },
  };
}
// ut-overgangen startet midt i inn-overgangen: finn tiden i ut-overgangen som gir samme k (så bildet ikke hopper)
function solveOut(k) { let lo = 0, hi = CINE3D.outDur; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (1 - easeIO(m / CINE3D.outDur) > k) lo = m; else hi = m; } return (lo + hi) / 2; }

// har to bilder på rad samme navn? (testene og loggen bruker denne)
export const repeats = (list) => (list || []).some((s, i) => i > 0 && s === list[i - 1]);
// en logglinje for en prøve: hvilke bilder som ble brukt
export const cine3dLog = (siteId, list, { taken = null, slows = 0, runs = 1, sight = null } = {}) => `R327 3D-filmkamera ${siteId || ''}: ${(list || []).map(shotName).join(' → ')}${slows ? `, sakte film ${slows}×` : ''}${runs > 1 ? `, ${runs} runder` : ''}${taken ? `, spilleren tok over (${taken})` : ''}${sight && (sight.variant || sight.shot || sight.blind) ? `, siktlinje (R328): ${sight.variant} flyttet, ${sight.shot} byttet bilde, ${sight.blind} uten fri sikt` : ''}`;
