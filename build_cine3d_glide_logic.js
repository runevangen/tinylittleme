// R347: filmkameraet glir filmatisk, uten brå hopp (Fra tester: Rune, v2.427). Ren logikk (ingen DOM, ingen three.js; testes i test_c3glide.mjs).
// Rune: «Filmingen er litt jump shot og ikke filmatisk god enda». Tre ting her, brukt av build_cine3d_logic.js:
// 1) GLIDE-tallene for planen: bildene holdes lenger (rolige kjøringer), og bytte av vinkel skjer bare ved viktige øyeblikk
//    (last kommer på, første brudd, kollaps/fall, mål); ellers ett rolig bytte etter lang tid.
// 2) createGlide: det som VISES er en «kamerakran» med begrenset fart og akselerasjon (posisjon og blikkpunkt hver for seg).
//    Hopper planen (klipp, siktretting, et mål som hopper), glir kranen dit med myk akselerasjon og nedbremsing.
//    Bare et bytte til den andre siden av broen (kan ikke gli gjennom broen) er et rent klipp, og de telles.
// 3) slowIO: sakte film med myk inngang (ikke bare myk utgang som R324/R338).

export const GLIDE_DEF = Object.freeze({
  on: true,
  shotMin: 4.5, shotMax: 7,     // et vanlig bilde varer så lenge (s) før et rolig bytte (før R347: 1,6–2,6 s)
  sweep: 1.4, sweepMax: 2.6,    // planens sveip mellom to bilder (s), før R347 0,7–1,5 s
  posV: 9, posA: 14,            // kranen: største fart (enheter/s) og akselerasjon (enheter/s²) for kameraet
  lookV: 12, lookA: 40,         // … og for blikkpunktet (følger tiny litt raskere, han skal være i bildet)
  T: 0.12,                      // hvor tett kranen følger planen når den er nær (s)
  lookT: 0.06,                  // … og blikket (tettere: tiny skal holdes i bildet)
  fovV: 30,                     // bildevinkel: grader per sekund
  lagMark: 0.35,                // så langt (enheter) bak planen etter et omlagt klipp: regnes som «glir» (sw) til den er fremme
  glideMax: 24,                 // et klipp i planen lenger unna enn dette (enheter) blir et rent klipp (et så langt glid tar for lang tid)
  snapMin: 2,                   // … men bare når kranen er lenger unna planen enn dette (ellers er den snart fremme: ikke et lite hopp)
  blockT: 0.3,                  // glir kranen og ser ikke tiny så lenge (s): rent klipp dit planen er (ingen bjelke som fyller bildet)
  lookLead: 0.35,                // i planens sveip når blikket fram på denne delen av tiden (kameraet kjører etter)
  crossGap: 3,                  // etter et klipp til den andre siden av broen: så lenge (s) velger siktsjekken bare bilder på samme side
  slowIn: 0.3,                  // sakte film: myk inngang (s)
  noCut: true,                  // R353 (fra tester: Rune, «ingen jumpshots»): aldri et rent klipp: bildene holder seg på samme side av broen, og kranen glir alltid
  bandA: 60,                    // … og så fort bremses farten inn mot broen (enheter/s²)
  arcWait: 0.35, arcGap: 5, arcT: 1.9, arcUp: 1.4,   // R353: ser ingen bilder på denne siden tiny så lenge (s), svinger kameraet mykt over broen til den andre siden på arcT sekunder (så høyt over det høyeste i broen), tidligst arcGap etter forrige gang
  bandPush: 1.5,                // så fort (enheter/s) kranen skyves ut av broens dybde eller fra et møbel (marginene er 0,25–0,5)
});
export const GLIDE = { ...GLIDE_DEF };
export function setGlide(c = {}) { if (c.on !== undefined) GLIDE.on = !!c.on; if (c.noCut !== undefined) GLIDE.noCut = !!c.noCut; return GLIDE; }
export const resetGlide = () => Object.assign(GLIDE, GLIDE_DEF);

const sstep = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
// sakte film med myk inn og ut: len = hele lengden, left = tid igjen, k = tempoet i sakte film, out = utgangen (s)
export function slowIO(left, len, k, out = 0.35, inT = GLIDE.slowIn) {
  if (!(left > 0)) return 1;
  const outE = out > 0 && left < out ? sstep(left / out) : 1;                 // 1 → 0 mot slutten
  const run = Number.isFinite(len) ? len - left : Infinity, inE = inT > 0 ? sstep(run / inT) : 1;   // 0 → 1 i starten
  return 1 + (k - 1) * Math.min(outE, inE);
}

// én vektor mot målet med fartsgrense vMax og akselerasjonsgrense aMax (in place: p og v). Bremser i tide (ingen oversving).
// vT = målets egen fart (fra planen, uten hopp): kranen følger med uten å henge etter (tiny holdes i bildet), og retter bare avstanden.
export function glideVec(p, v, tg, dt, vMax, aMax, T = GLIDE.T, vT = null) {
  if (!(dt > 0)) return p;
  const ex = tg[0] - p[0], ey = tg[1] - p[1], ez = tg[2] - p[2], d = Math.hypot(ex, ey, ez);
  let dx = vT ? vT[0] : 0, dy = vT ? vT[1] : 0, dz = vT ? vT[2] : 0;
  if (d > 1e-6) { const s = Math.min(vMax, Math.sqrt(2 * aMax * d) * 0.95, d / Math.max(dt, T)) / d; dx += ex * s; dy += ey * s; dz += ez * s; }
  const dl = Math.hypot(dx, dy, dz); if (dl > vMax) { const k = vMax / dl; dx *= k; dy *= k; dz *= k; }
  let ax = dx - v[0], ay = dy - v[1], az = dz - v[2]; const a = Math.hypot(ax, ay, az), lim = aMax * dt;
  if (a > lim) { const s = lim / a; ax *= s; ay *= s; az *= s; }
  v[0] += ax; v[1] += ay; v[2] += az;
  p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
  return p;
}

// broens dybde (band = { sz, hd, x0, x1, y0, y1 }, med margin): står kranen inni, skyves den ut i z mot sin side med høyst push enheter/s,
// og farten inn mot broen tas bort. (safeCam flytter rett ut på ett bilde: et hopp når kranen glir inn i sonen fra siden eller nedenfra.)
export function softBand(p, v, band, dt, push = GLIDE.bandPush) {
  if (!band || !(dt > 0)) return false;
  // R353: på vei inn mot broen fra siden, enden, over eller under: bremses i tide (som brakeIn mot en vegg), så farten aldri stoppes på ett bilde
  const dz = p[2] - band.sz, s = dz >= 0 ? 1 : -1, g0 = Math.max(band.x0 - p[0], p[0] - band.x1), g1 = Math.max(band.y0 - p[1], p[1] - band.y1), g2 = Math.abs(dz) - band.hd, lim = GLIDE.bandA * dt;
  const brake = (i, dir, gap) => { const vin = -v[i] * dir, cap = Math.sqrt(2 * GLIDE.bandA * 0.4 * Math.max(0, gap)); if (vin > cap) { const k = Math.min(vin - cap, lim); v[i] += dir * k; p[i] += dir * k * dt; } };
  if (g0 >= 0 || g1 >= 0 || g2 >= 0) {
    const near = GLIDE.noCut ? 0.6 : 0;
    if (near) { if (g2 >= g0 && g2 >= g1) { if (g0 < near && g1 < near) brake(2, s, g2); } else if (g0 >= g1) { if (g1 < near && g2 < near) brake(0, p[0] < band.x0 ? -1 : 1, g0); } else if (g0 < near && g2 < near) brake(1, p[1] < band.y0 ? -1 : 1, g1); }
    return false;
  }
  const need = band.sz + s * band.hd - p[2];
  p[2] += Math.sign(need) * Math.min(Math.abs(need), push * dt);
  if (v[2] * s < 0) v[2] = GLIDE.noCut ? v[2] + s * Math.min(Math.abs(v[2]), lim) : 0;
  return true;
}

// rommet (box = { min, max } med margin): farten mot en vegg begrenses så kranen rekker å bremse (a = posA), som en kran mot en vegg.
// Steget legges til etter glideVec: posisjonen rettes med det som ble for mye i dette bildet.
export function brakeIn(p, v, box, dt, a = GLIDE.posA) {
  if (!box || !(dt > 0)) return false; let hit = false;
  for (let i = 0; i < 3; i++) {
    const lo = box.min[i], hi = box.max[i]; if (!Number.isFinite(lo) || !Number.isFinite(hi)) continue;
    if (v[i] < 0) { const cap = Math.sqrt(2 * a * Math.max(0, p[i] - lo)); if (-v[i] > cap) { p[i] += (-cap - v[i]) * dt; v[i] = -cap; hit = true; } }
    else if (v[i] > 0) { const cap = Math.sqrt(2 * a * Math.max(0, hi - p[i])); if (v[i] > cap) { p[i] -= (v[i] - cap) * dt; v[i] = cap; hit = true; } }
  }
  return hit;
}

// et rettet punkt q (vegger og møbler, safeCam): kranen flyttes dit med høyst push enheter/s, og farten bort fra q tas bort
export function softFix(p, v, q, dt, push = GLIDE.bandPush) {
  if (!q || q === p || !(dt > 0)) return false;
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dy, dz); if (L < 1e-6) return false;
  const nx = dx / L, ny = dy / L, nz = dz / L, k = Math.min(L, push * dt);
  p[0] += nx * k; p[1] += ny * k; p[2] += nz * k;
  const vn = v[0] * nx + v[1] * ny + v[2] * nz; if (vn < 0) { v[0] -= nx * vn; v[1] -= ny * vn; v[2] -= nz * vn; }
  return true;
}

// kranen. apply(raw, dt, { sz, pass, fix, band }) gir bildet som vises (raw endres in place og gis tilbake).
// sz = broens midte i z (et klipp til den andre siden er et ekte klipp), pass = rett gjennom, fix(pos, look) = møbler (mykt), band = broens dybde (mykt), wall = rommet { min, max } (med margin; kranen bremser i tide).
export function createGlide() {
  const g = { pos: null, look: null, vP: [0, 0, 0], vL: [0, 0, 0], fov: 0, lag: false, cuts: 0, glides: 0, rp: null, rl: null, tP: [0, 0, 0], tL: [0, 0, 0] };
  function reset() { g.rp = null; g.rl = null; g.pos = null; g.look = null; g.lag = false; g.vP.fill(0); g.vL.fill(0); }
  function jump(raw) { g.rp = raw.pos.slice(); g.rl = raw.look.slice(); g.tP.fill(0); g.tL.fill(0); g.pos = raw.pos.slice(); g.look = raw.look.slice(); g.fov = raw.fov; g.vP.fill(0); g.vL.fill(0); g.lag = false; }
  function apply(raw, dt, { sz = 0, pass = false, fix = null, band = null, wall = null } = {}) {   // pass = rett gjennom (inn-overgangen: main.js blander den med byggeskjermen)
    if (!raw) { reset(); return raw; }
    if (!GLIDE.on || !g.pos) { const p0 = g.pos; jump(raw); if (p0 && raw.cut) g.cuts++; return raw; }
    // planens fart (feedforward): et hopp i planen (klipp, ny runde) gir ingen fart, bare en avstand kranen glir over
    const ff = (cur, prev, out, vMax) => { if (!prev || !(dt > 0)) { out.fill(0); return; } for (let i = 0; i < 3; i++) out[i] = (cur[i] - prev[i]) / dt; if (raw.cut || Math.hypot(out[0], out[1], out[2]) > vMax) out.fill(0); for (let i = 0; i < 3; i++) prev[i] = cur[i]; };
    if (!g.rp) { g.rp = raw.pos.slice(); g.rl = raw.look.slice(); }
    ff(raw.pos, g.rp, g.tP, GLIDE.posV); ff(raw.look, g.rl, g.tL, GLIDE.lookV);
    if (pass) {   // inn-overgangen (main.js blander den med byggeskjermen): rett gjennom, men farten tas med, så kranen tar over uten rykk.
      // R338: tar spilleren over, glir kranen videre etter planen (som da starter der kranen er, med kranens fart), uten rykk
      if (dt > 0) for (let i = 0; i < 3; i++) { g.vP[i] = (raw.pos[i] - g.pos[i]) / dt; g.vL[i] = (raw.look[i] - g.look[i]) / dt; }
      g.pos = raw.pos.slice(); g.look = raw.look.slice(); g.fov = raw.fov; g.lag = false; return raw;
    }
    const cross = (g.pos[2] - sz) * (raw.pos[2] - sz) < 0;
    if (raw.cut && (cross || raw.hard || Math.hypot(raw.pos[0] - g.pos[0], raw.pos[1] - g.pos[1], raw.pos[2] - g.pos[2]) > GLIDE.glideMax)) { jump(raw); g.cuts++; return raw; }   // til den andre siden av broen (aldri gjennom broen), ny runde (hard) eller svært langt: et ekte klipp
    if (raw.cut) { g.lag = true; g.glides++; }                   // ellers: planen klippet, men kranen glir dit
    glideVec(g.pos, g.vP, raw.pos, dt, GLIDE.posV, GLIDE.posA, GLIDE.T, g.tP);
    glideVec(g.look, g.vL, raw.look, dt, GLIDE.lookV, GLIDE.lookA, GLIDE.lookT, g.tL);
    if (band) softBand(g.pos, g.vP, band, dt);   // broens dybde: skyves mykt ut (ikke et hopp), farten inn mot broen tas bort
    if (fix) softFix(g.pos, g.vP, fix(g.pos, g.look), dt);   // møbler: også mykt
    if (wall) { brakeIn(g.pos, g.vP, wall, dt); for (let i = 0; i < 3; i++) { if (g.pos[i] < wall.min[i]) { g.pos[i] = wall.min[i]; g.vP[i] = Math.max(0, g.vP[i]); } if (g.pos[i] > wall.max[i]) { g.pos[i] = wall.max[i]; g.vP[i] = Math.min(0, g.vP[i]); } } }   // vegger, gulv og tak: kranen bremser i tide (ingen brå stopp)
    const df = raw.fov - g.fov, mf = GLIDE.fovV * dt; g.fov += Math.max(-mf, Math.min(mf, df));
    const far = Math.hypot(raw.pos[0] - g.pos[0], raw.pos[1] - g.pos[1], raw.pos[2] - g.pos[2]) + Math.hypot(raw.look[0] - g.look[0], raw.look[1] - g.look[1], raw.look[2] - g.look[2]);
    if (g.lag && far < GLIDE.lagMark) g.lag = false;
    raw.pos = g.pos.slice(); raw.look = g.look.slice(); raw.fov = g.fov; raw.cut = false; raw.why = '';
    if (g.lag) { raw.sw = true; raw.glide = true; }
    raw.side = raw.pos[2] >= sz ? 1 : -1;
    return raw;
  }
  // R338: spilleren tar over: planen starter der kranen er, med kranens fart (ingen rykk)
  const state = () => (g.pos ? { pos: g.pos.slice(), look: g.look.slice(), fov: g.fov, vP: g.vP.slice(), vL: g.vL.slice() } : null);
  // kranen ser ikke tiny (en bjelke i veien mens den glir): et rent klipp dit planen er (raw = planens bilde før apply)
  function snap(raw) { jump(raw); g.cuts++; raw.cut = true; raw.sw = false; raw.glide = false; raw.side = raw.pos[2] >= (raw.sz ?? 0) ? 1 : -1; return raw; }
  // R353: kameraet settes av noen andre (trollmannens reise): kranen står der med den farten, og tar over uten rykk
  function place(c, vP, vL) { if (!g.pos) jump(c); for (let i = 0; i < 3; i++) { g.pos[i] = c.pos[i]; g.look[i] = c.look[i]; g.vP[i] = vP[i]; g.vL[i] = vL[i]; } g.fov = c.fov; g.rp = null; g.rl = null; g.lag = false; }
  return { apply, reset, state, snap, place, get cuts() { return g.cuts; }, get glides() { return g.glides; }, get lag() { return g.lag; } };
}

// logglinja (logEv 'bygg') etter en prøve
export const glideLine = (siteId, { shots = 0, cuts = 0, glides = 0, runs = 1, maxStep = 0, snaps = 0 } = {}) =>
  `R347 filmatisk kamera ${siteId || ''}: ${GLIDE.on ? 'på' : 'av'}, ${shots} bilder på ${runs} ${runs === 1 ? 'runde' : 'runder'}, ${cuts} rene klipp (til den andre siden av broen eller ny runde${snaps ? `, ${snaps} der en bjelke stengte for tiny under glidet` : ''}), ${glides} klipp gjort om til glid, største flytt ${maxStep.toFixed(3)} per bilde`;
