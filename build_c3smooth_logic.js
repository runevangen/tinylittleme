// R331: jevn 3D-film i PRØV (Fra Rune, v2.411, BETA 2). Ren logikk (ingen DOM, ingen three.js; testes i test_c3smooth.mjs).
// Rune: «3D-filmen i PRØV hakker og spretter, og tiny går av og til gjennom bjelkene». Tre ting her:
// 1) smoothDamp: kritisk dempet fjær (fart og posisjon er sammenhengende), brukes av filmkameraet (build_cine3d_logic.js) i stedet for
//    en ren eksponentiell etterfølging, så kameraet aldri får et rykk i farten når målet flytter seg brått.
// 2) createFootSmooth: 3D-tiny sine føtter glattes (fysikkens små sprett på dekket vises ikke som rykk), men han står alltid på det han
//    går på: føttene holdes aldri under toppen av dekket i 3D (groundAt), og aldri mer enn maxLag fra fysikkens tall.
// 3) bodyHits/walkStrip: ingen bygd del står inne i kroppen hans. Bjelkene (rollen bjelke) tegnes i en stripe i dybden som han aldri går i,
//    og står en del likevel i veien (en skrå del rett over dekket), flyttes han litt i dybden (dodgeZ, glatt), aldri gjennom den.
// I tillegg tallene for målingen (motion): hopp i kamera og tiny fra bilde til bilde (andre-differanse), utenom bevisste klipp.

export const C3SMOOTH_DEF = Object.freeze({
  on: true,
  camT: 0.28,        // kameraet: tid (s) fjæra bruker på å nå målet (posisjon)
  lookT: 0.2,        // blikkpunktet
  focusT: 0.12,      // fokuspunktet (tiny for kameraet) i x/z: fysikkens sprett i farten glattes
  focusTy: 0.35,     // … og i høyde (sprett på dekket skal ikke vippe kameraet)
  footT: 0.06,       // 3D-tiny: føttene i x (gangretningen)
  footTy: 0.09,      // … og i høyde mens han står på noe
  footTair: 0.03,    // … og i lufta (fall og hopp følger fysikken nesten direkte)
  maxLag: 0.14,      // føttene er aldri lenger enn dette fra fysikkens tall (enheter)
  maxLagUp: 0.4,     // R437: … men opp en kant kan han henge litt mer etter (fysikken spretter opp på ett bilde), så figuren ikke rykker
  sink: 0.015,       // så langt ned i dekket føttene kan gli et øyeblikk (glattingen) før de holdes på toppen
  hw: 0.17,          // halv bredde av kroppen (x og z) i sjekken mot bygde deler
  bodyH: 0.95,       // høyde på kroppen over føttene
  footPad: 0.14,     // deler som ligger lavere enn føttene + dette er dekket han står på (teller ikke som «gjennom»)
  deep: 0.03,        // så langt inn i en del før det teller som «gjennom»
  walkHalf: 0.24,    // halv bredde av gangstripa i dybden (bjelker tegnes utenfor)
  dodgeMax: 0.7,     // så langt tiny kan flyttes i dybden for å gå forbi en del (enheter)
  dodgeT: 0.12,      // glatt flytting i dybden
  sightHold: 0.6,    // R328-siktsjekken: minste tid (s) mellom to bytter den gjør (hysterese)
  showLate: 0,       // bildet som VISES: blokkert så lenge før det rettes (0 = med en gang: R328 krever fri sikt i hvert bilde; rettingen er en kort sveip når målet er fritt)
  sightLate: 0.15,   // bildet må være blokkert så lenge (s) før siktsjekken bytter målbildet (en stav som glir forbi foran ham et øyeblikk gir ikke et nytt bilde)
  catchT: 0.35,
  ahead: 0.7,        // siktsjekken ser også dit tiny er om så mange sekunder (et nytt bilde blir ikke blokkert av neste stav med en gang)      // kameraet henger etter (målet er fritt): kort sveip dit i stedet for et klipp
  jumpPos: 0.03,     // målingen: endring i fart (enheter per bilde) over dette = et hopp i kameraet
  jumpAng: 0.6,      // … og i retning (grader per bilde)
  jumpFoot: 0.02,    // … og for tiny i høyde/plass
  liftAir: true,     // R337: føttene holdes oppå planken også når fysikken ikke regner ham som støttet (planker som bøyer seg og ryker)
});
export const C3SMOOTH = { ...C3SMOOTH_DEF };
export function setC3Smooth(c = {}) { if (c.on !== undefined) C3SMOOTH.on = !!c.on; if (c.liftAir !== undefined) C3SMOOTH.liftAir = !!c.liftAir; return C3SMOOTH; }
export const resetC3Smooth = () => Object.assign(C3SMOOTH, C3SMOOTH_DEF);

// kritisk dempet fjær (som Unity SmoothDamp): gir ny verdi, farten oppdateres i v[i]. Stabil for alle dt (ingen oversving).
export function smoothDamp(cur, target, v, i, smoothT, dt) {
  if (!(dt > 0)) return cur;
  const T = Math.max(1e-4, smoothT), w = 2 / T, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const ch = cur - target, tmp = (v[i] + w * ch) * dt;
  v[i] = (v[i] - w * tmp) * e;
  let out = target + (ch + tmp) * e;
  if ((target - cur > 0) === (out > target)) { out = target; v[i] = (out - target) / dt; }   // aldri forbi målet
  return out;
}
// tre-vektor (in place i out): ingen nye objekter per bilde
export function damp3(out, target, v, smoothT, dt, ty = smoothT) {
  out[0] = smoothDamp(out[0], target[0], v, 0, smoothT, dt);
  out[1] = smoothDamp(out[1], target[1], v, 1, ty, dt);
  out[2] = smoothDamp(out[2], target[2], v, 2, smoothT, dt);
  return out;
}

const ok3 = (p) => Array.isArray(p) && p.length >= 3 && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2]);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Toppen av den bygde delen rett under punktet (x, z), nær føttene (fra y − below til y + above). obs = skrå bokser { x, y, z, a, l, h, d }
// (som build_cine3d_view.js tegner). Bratte deler (mer enn ~70°) er ikke noe å stå på. Gir y eller null.
export function groundAt(x, z, y, obs, { below = 0.45, above = 0.3, hw = C3SMOOTH.hw * 0.6 } = {}) {
  let best = null;
  for (const o of obs || []) {
    if (!o) continue; const c = Math.cos(o.a || 0), s = Math.sin(o.a || 0);
    if (Math.abs(c) < 0.34 || Math.abs(z - o.z) > o.d / 2) continue;
    const hh = (o.h / 2) * Math.sign(c), top = (xx) => { const u = (xx - o.x + hh * s) / c; if (Math.abs(u) > o.l / 2) return null; return o.y + u * s + hh * c; };
    for (const xx of [x - hw, x, x + hw]) {
      const t = top(xx); if (t === null || t < y - below || t > y + above) continue;
      if (best === null || t > best) best = t;
    }
  }
  return best;
}

// hvor mange bygde deler står inne i kroppen (føttene i p = [x, y, z])? Deler under føttene (dekket) teller ikke.
// Sjekker 3 × 3 × 3 punkter i kroppen mot delene (krympet med deep). Gir antall deler (0 = fri).
export function bodyHits(p, obs, { hw = C3SMOOTH.hw, h = C3SMOOTH.bodyH, pad = C3SMOOTH.footPad, deep = C3SMOOTH.deep, list = null } = {}) {
  if (!ok3(p)) return 0; let n = 0;
  for (const o of obs || []) {
    if (!o) continue; const rr = Math.hypot(o.l, o.h, o.d) / 2 + h;
    if (Math.abs(o.x - p[0]) > rr || Math.abs(o.y - p[1] - h / 2) > rr || Math.abs(o.z - p[2]) > rr) continue;
    let hit = false; const c = Math.cos(o.a || 0), s = Math.sin(o.a || 0), L = o.l / 2 - deep, Hh = o.h / 2 - deep, Dd = o.d / 2 - deep;   // R354: vinkelen regnes ut én gang per del (ikke per punkt)
    for (let iy = 0; iy < 3 && !hit; iy++) for (let ix = -1; ix <= 1 && !hit; ix++) {
      const dx = p[0] + ix * hw - o.x, dy = p[1] + pad + (iy / 2) * (h - pad) - o.y; if (Math.abs(dx * c + dy * s) > L || Math.abs(-dx * s + dy * c) > Hh) continue;
      for (let iz = -1; iz <= 1 && !hit; iz++) hit = Math.abs(p[2] + iz * hw - o.z) <= Dd;
    }
    if (hit) { n++; if (list) list.push(o); }
  }
  return n;
}
// er punktet inne i den skrå boksen (pad < 0 krymper den)?
export function inBox(pt, o, pad = 0) {
  const c = Math.cos(o.a || 0), s = Math.sin(o.a || 0), dx = pt[0] - o.x, dy = pt[1] - o.y;
  return Math.abs(dx * c + dy * s) <= o.l / 2 + pad && Math.abs(-dx * s + dy * c) <= o.h / 2 + pad && Math.abs(pt[2] - o.z) <= o.d / 2 + pad;
}

// Bjelkestripa i 3D-filmen: bjelkene (rollen bjelke) tegnes i en stripe bak veibanen (sz + …). Den skal aldri overlappe gangstripa der tiny går
// (sz ± walkHalf). Gir { z, d } (midten og dybden av stripa) innenfor broens dybde: flyttes ut og krympes om nødvendig.
export function walkStrip(sz, depth, { frac = 0.36, back = 0.04, walkHalf = C3SMOOTH.walkHalf } = {}) {
  const D = Math.max(0.1, depth), bd0 = D * frac, z0 = sz + (D - bd0) / 2 - back;   // som før (R326: samme stripe som de faste bjelkene i verdenen)
  if (!C3SMOOTH.on) return { z: z0, d: bd0 };
  const lo = sz + walkHalf, hi = sz + D / 2 + 0.06;   // stripa skal ligge i [lo, hi]
  let a = z0 - bd0 / 2, b = z0 + bd0 / 2;
  if (a < lo) { a = lo; b = Math.max(b, a + Math.min(bd0, Math.max(0.06, hi - lo))); }
  if (b > hi) b = Math.max(a + 0.06, hi);
  return { z: (a + b) / 2, d: b - a };
}

// Står en del i veien, flyttes tiny i dybden til nærmeste z der kroppen er fri (innenfor ±dodgeMax, korteste vei bort fra delen).
// Gir ønsket forskyvning dz (0 = ingen del i veien).
export function dodgeZ(p, obs, { max = C3SMOOTH.dodgeMax, step = 0.05 } = {}) {
  if (!ok3(p) || !obs) return 0;
  // R354: bare dybden (z) endres mens det letes, så hver del regnes ut én gang: står kroppen i delen i x/y, er den sperret i z fra _zl til _zh.
  // Samme svar som bodyHits for hver prøvde z (test_kollaps.mjs), men uten 27 punkter × alle delene × opptil 60 forsøk per bilde (målt: en tredel av tiden i kollapsen).
  const hw = C3SMOOTH.hw, h = C3SMOOTH.bodyH, pad = C3SMOOTH.footPad, deep = C3SMOOTH.deep; let n = 0;
  for (const o of obs) {
    if (!o) continue; const rr = Math.hypot(o.l, o.h, o.d) / 2 + h, dx0 = p[0] - o.x, dy0 = p[1] - o.y;
    if (Math.abs(dx0) > rr || Math.abs(dy0 + h / 2) > rr || Math.abs(p[2] - o.z) > rr + max + hw) continue;
    const c = Math.cos(o.a || 0), s = Math.sin(o.a || 0), L = o.l / 2 - deep, Hh = o.h / 2 - deep, Dd = o.d / 2 - deep; if (Dd < 0) continue;
    let hit = false;
    for (let iy = 0; iy < 3 && !hit; iy++) { const dy = dy0 + pad + (iy / 2) * (h - pad); for (let ix = -1; ix <= 1 && !hit; ix++) { const dx = dx0 + ix * hw; hit = Math.abs(dx * c + dy * s) <= L && Math.abs(-dx * s + dy * c) <= Hh; } }
    if (hit) { _zo[n] = o.z; _zd[n] = Dd; n++; }
  }
  if (!n || !zHit(p[2], n, hw)) return 0;
  for (let k = step; k <= max + 1e-9; k += step) for (let sgn = -1; sgn <= 1; sgn += 2) if (!zHit(p[2] + sgn * k, n, hw)) return sgn * k;
  return 0;   // ingen fri plass i nærheten: bli der (målingen teller det)
}
const _zo = [], _zd = [];
function zHit(z, n, hw) { for (let i = 0; i < n; i++) { const a = z - _zo[i], d = _zd[i]; if (Math.abs(a) <= d || Math.abs(a - hw) <= d || Math.abs(a + hw) <= d) return true; } return false; }

// 3D-tiny: glatte føtter. step(dt, raw, { supported, obs }) → [x, y, z] (samme array hver gang, ingen nye objekter).
export function createFootSmooth() {
  const out = [0, 0, 0], v = [0, 0, 0], st = { init: false, dz: 0, vz: [0], lifts: 0, dodges: 0, snaps: 0, lifted: false, was: false };
  function step(dt, raw, { supported = true, obs = null } = {}) {
    if (!ok3(raw)) return null;
    dt = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
    if (!C3SMOOTH.on) { out[0] = raw[0]; out[1] = raw[1]; out[2] = raw[2]; return out; }
    if (!st.init || Math.hypot(raw[0] - out[0], raw[1] - out[1]) > 1.5) {   // ny prøve, eller han ble flyttet langt (ny sekkrunde): rett dit
      out[0] = raw[0]; out[1] = raw[1]; out[2] = raw[2]; v[0] = v[1] = v[2] = 0; st.dz = 0; st.vz[0] = 0; if (st.init) st.snaps++; st.init = true;
      if (obs && obs.length && (supported || C3SMOOTH.liftAir)) { const g = groundAt(out[0], out[2], out[1], obs); if (g !== null && g > out[1]) out[1] = g; }   // også første bilde: på dekket
      return out;
    }
    // på dekket: målet er aldri under toppen av den bygde delen han står på (i 3D), så føttene glattes mot dekket, ikke ned i det
    let ty = raw[1], g = null;
    const lift = obs && obs.length && (supported || C3SMOOTH.liftAir);   // R337: også når han ikke regnes som støttet (han er i planken, ikke i lufta)
    if (lift) { g = groundAt(raw[0], raw[2] + st.dz, raw[1], obs); if (g !== null && g > ty) { ty = g; st.lifted = true; } }
    out[0] = smoothDamp(out[0], raw[0], v, 0, C3SMOOTH.footT, dt);
    out[1] = smoothDamp(out[1], ty, v, 1, supported || st.lifted ? C3SMOOTH.footTy : C3SMOOTH.footTair, dt);
    out[0] = clamp(out[0], raw[0] - C3SMOOTH.maxLag, raw[0] + C3SMOOTH.maxLag);
    out[1] = clamp(out[1], ty - C3SMOOTH.maxLagUp, ty + C3SMOOTH.maxLag);
    if (lift) { const g2 = groundAt(out[0], raw[2] + st.dz, out[1], obs); if (g2 !== null && out[1] < g2 - C3SMOOTH.sink) { out[1] = g2 - C3SMOOTH.sink; if (v[1] < 0) v[1] = 0; } }
    if (st.lifted && !st.was) st.lifts++; st.was = !!st.lifted; st.lifted = false;
    // en del i veien: glatt flytting i dybden (og tilbake når den er forbi)
    const want = obs && obs.length ? dodgeZ([out[0], out[1], raw[2]], obs) : 0; if (want && !st.dz) st.dodges++;
    st.dz = smoothDamp(st.dz, want, st.vz, 0, C3SMOOTH.dodgeT, dt);
    out[2] = raw[2] + st.dz; v[2] = 0;
    return out;
  }
  return { step, reset: () => { st.init = false; st.dz = 0; }, get pos() { return out; }, get stats() { return { lifts: st.lifts, dodges: st.dodges, snaps: st.snaps, dz: st.dz }; } };
}

// Målingen (krav 1): rader { pos: [x,y,z], look?: [x,y,z], cut?: bool }, ett per bilde. Hopp = endring i fart fra bilde til bilde (andre-differanse)
// over grensen, utenom bildene rett ved et bevisst klipp. Gir { n, jumps, max, p95, ang (grader), angJumps }.
export function motion(rows, { jump = C3SMOOTH.jumpPos, ang = C3SMOOTH.jumpAng, skipCut = true } = {}) {
  const acc = [], angs = []; let jumps = 0, angJumps = 0, n = 0;
  const dirOf = (r) => { if (!r.look) return null; const d = [r.look[0] - r.pos[0], r.look[1] - r.pos[1], r.look[2] - r.pos[2]], L = Math.hypot(...d) || 1; return d.map((q) => q / L); };
  const angle = (a, b) => (a && b ? (Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)) * 180) / Math.PI : 0);
  for (let i = 2; i < (rows || []).length; i++) {
    const a = rows[i - 2], b = rows[i - 1], c = rows[i];
    if (!a || !b || !c || !ok3(a.pos) || !ok3(b.pos) || !ok3(c.pos)) continue;
    if (skipCut && (b.cut || c.cut)) continue;
    n++;
    const d2 = Math.hypot(c.pos[0] - 2 * b.pos[0] + a.pos[0], c.pos[1] - 2 * b.pos[1] + a.pos[1], c.pos[2] - 2 * b.pos[2] + a.pos[2]); acc.push(d2); if (d2 > jump) jumps++;
    if (a.look && b.look && c.look) { const da = Math.abs(angle(dirOf(b), dirOf(c)) - angle(dirOf(a), dirOf(b))); angs.push(da); if (da > ang) angJumps++; }
  }
  const p95 = (xs) => { if (!xs.length) return 0; const s = xs.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * 0.95))]; };
  return { n, jumps, max: acc.length ? Math.max(...acc) : 0, p95: p95(acc), ang: angs.length ? Math.max(...angs) : 0, angJumps };
}
// høyde-hopp for tiny alene (y-aksen): andre-differanse i høyde
export function footJumps(ys, lim = C3SMOOTH.jumpFoot) {
  let n = 0, max = 0; for (let i = 2; i < (ys || []).length; i++) { const d = Math.abs(ys[i] - 2 * ys[i - 1] + ys[i - 2]); if (d > lim) n++; if (d > max) max = d; }
  return { n, max };
}
// Mellom fysikkstegene (R331): fysikken går i faste steg på 1/60 s. I sakte film (tempo 0,35) eller på en 120 Hz-skjerm tar noen bilder 0 steg og
// andre 1–2, så figuren hopper fram i rykk. ipStep regner ut hvor langt bak den siste fysikkposisjonen figuren skal tegnes (du, dv ≤ 0 i gangretningen):
// mellom tilstanden før siste steg og etter, med a = rest av akkumulatoren / DT (0..1). n = steg i dette bildet, (x0, y0) før stegene, (x1, y1) etter.
export const createIp = () => ({ ax: 0, ay: 0, bx: 0, by: 0, du: 0, dv: 0, ok: false });
export function ipStep(ip, n, x0, y0, x1, y1, a) {
  if (!C3SMOOTH.on || ![x0, y0, x1, y1].every(Number.isFinite)) { ip.du = ip.dv = 0; ip.ok = false; return ip; }
  if (n > 0) {
    if (Math.hypot(x1 - x0, y1 - y0) > 1) { ip.ax = ip.bx = x1; ip.ay = ip.by = y1; }   // flyttet langt (ny sekkrunde): ingen blanding
    else { const k = (n - 1) / n; ip.ax = x0 + (x1 - x0) * k; ip.ay = y0 + (y1 - y0) * k; ip.bx = x1; ip.by = y1; }
    ip.ok = true;
  } else if (!ip.ok || Math.hypot(x1 - ip.bx, y1 - ip.by) > 1e-9) { ip.ax = ip.bx = x1; ip.ay = ip.by = y1; ip.ok = true; }   // ingen steg og ingen historie: der han er
  const w = 1 - Math.max(0, Math.min(1, Number.isFinite(a) ? a : 1));
  ip.du = (ip.ax - ip.bx) * w; ip.dv = (ip.ay - ip.by) * w;
  return ip;
}
export const c3SmoothLog = (id, s) => `R331 jevn 3D-film ${id || ''}: ${s.lifts || 0}× løftet opp på dekket, ${s.dodges || 0}× flyttet forbi en del, ${s.hits || 0} bilder med en del i kroppen`;
