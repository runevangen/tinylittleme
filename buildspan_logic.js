// R118: FRA og TIL ved byggestedet. Ren logikk (ingen DOM/three, testes i node: test_buildspan.mjs). Tegningen står i buildspan_view.js, koblingen i build.js.
// Spennet er der byggingen starter (FRA, grønn, venstre) og slutter (TIL, gul, høyre), regnet fra det som allerede ligger i brettdataene:
// kantene på underlaget (deck) rundt gapet, ellers rutenett-ankrene, ellers en fast bredde foran målet. Ingen byggesteder, ankre eller mål endres.
import { dec } from './rest_text.js';
export const SPAN = {
  showR: 22,          // markørene vises innenfor så langt fra stedets midte (mer enn BYGG-knappens rekkevidde, så de er synlige når du kommer)
  minGap: 2,          // minste vannrette spenn (enheter à 5 cm) før vi regner det som et gap; ellers (trapp) brukes ankre eller fast bredde
  fallbackGap: 6.25,  // fast bredde foran målet når stedet ikke har noe gap (trapp)
  unitM: 0.05,        // én enhet = 5 cm
  frame: false,       // R143: den gylne 1 px-rammen rundt stedet tegnes ikke i verdenen
  arc: false,         // R143: den stiplede 1 px-buen mellom FRA og TIL tegnes ikke (løse, tynne streker på iPhone); ringene, stolpene og skiltene viser spennet
  colFrom: '#3df0b0', colTo: '#ffd23f',   // samme farger som byggeskjermen (grønne ankerprikker, gult målflagg)
};
export const KEY_SEEN = 'tlm.byggfromto';

export function spanOf(site) {
  const hw = (site.w || 20) / 2, dk = Array.isArray(site.deck) && site.deck.length ? site.deck : [{ u0: -hw - 6, u1: -hw }, { u0: hw, u1: hw + 6 }];
  const a = dk.reduce((p, q) => (q.u0 < p.u0 ? q : p)), b = dk.reduce((p, q) => (q.u1 > p.u1 ? q : p));   // R423: en øy midt i gapet er ikke en av kantene
  let from = { u: a.u1, v: a.top || 0 }, to = { u: b.u0, v: b.top || 0 }, src = 'deck';
  if (to.u - from.u < SPAN.minGap) {
    const g = site.grid?.anchors, an = g && g.length >= 2 ? g : null;
    if (an) { const s = [...an].sort((p, q) => p.u - q.u); from = { u: s[0].u, v: s[0].v || 0 }; to = { u: s[s.length - 1].u, v: s[s.length - 1].v || 0 }; src = 'grid'; }
    else { from = { u: to.u - SPAN.fallbackGap, v: a.top || 0 }; src = 'fixed'; }
  }
  const gap = Math.max(0, to.u - from.u) * SPAN.unitM, rise = (to.v - from.v) * SPAN.unitM;
  return { from, to, gap, rise, src, w: { from: { x: site.x + from.u, y: site.y + from.v, z: site.z }, to: { x: site.x + to.u, y: site.y + to.v, z: site.z } } };
}

// Avstand (vannrett) fra figuren til stedets midte.
export const spanDist = (site, p) => Math.hypot(site.x - p.x, site.z - p.z);
export const spanInRange = (site, p, r = SPAN.showR) => spanDist(site, p) <= r + (site.w || 20) / 2 && p.y > site.y - 4 && p.y < site.y + (site.h || 12) + 8;
// Nærmeste sted innenfor rekkevidde (flere steder i Bygglab: det nærmeste vinner).
export function spanSite(sites, p, r = SPAN.showR) {
  let best = null, bd = Infinity;
  for (const s of sites || []) if (spanInRange(s, p, r)) { const d = spanDist(s, p); if (d < bd) { bd = d; best = s; } }
  return best;
}

// Skal markørene stå i verdenen? on: valget (⚙), buildOpen: byggeskjermen er åpen, expert/help: vanskelighet og hjelpenivå.
// Skjult på Ekspert uten hjelp (hjelp «Ingen»).
export function spanHidden({ expert = false, help = 'normal' } = {}) { return expert && help === 'none'; }
export function spanVisible({ on = true, buildOpen = false, playing = true, expert = false, help = 'normal', inRange = false } = {}) {
  return !!on && !buildOpen && !!playing && !!inRange && !spanHidden({ expert, help });
}
// Veiledningstekst første gang per sted (bort på Ekspert).
export function spanGuideShould({ on = true, expert = false, seen = [], id }) { return !!on && !expert && !!id && !seen.includes(id); }

// Tall til tekst: «35 cm» eller «1,2 m».
export function fmtLen(m) {
  const cm = Math.round(Math.abs(m) * 100);
  return cm < 100 ? `${cm} cm` : `${dec((cm / 100).toFixed(1))} m`;
}
// Delene av «gap …, … høyere»: { gap, dir: 'up'|'down'|'level', dv } (strenger er ferdig formatert; T står i i18n).
export function spanParts(sp) {
  const dv = Math.round(Math.abs(sp.rise) * 100);
  return { gap: fmtLen(sp.gap), dir: dv < 1 ? 'level' : sp.rise > 0 ? 'up' : 'down', dv: fmtLen(sp.rise) };
}
export function spanLine(sp, T) {
  const p = spanParts(sp);
  return T(p.dir === 'level' ? 'span.gapLevel' : p.dir === 'up' ? 'span.gapUp' : 'span.gapDown', { g: p.gap, z: p.dv });
}

// Lengde langs stiplet bue (verdensenheter) og høyde på buen: litt opp i midten så den ligger over underlaget.
export const arcPoints = (a, b, n = 16, lift = 0.18) => {
  const pts = [], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.hypot(dx, dy, dz), h = Math.max(1.2, len * lift);
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push({ x: a.x + dx * t, y: a.y + dy * t + Math.sin(Math.PI * t) * h + 0.6, z: a.z + dz * t }); }
  return pts;
};

// Minikart: to prikker (FRA, TIL) og en linje for stedet; brukes av overview.js.
export function spanMapDots(sites) {
  const out = [];
  for (const s of sites || []) { const sp = spanOf(s); out.push({ id: s.id, from: { x: sp.w.from.x, z: sp.w.from.z }, to: { x: sp.w.to.x, z: sp.w.to.z } }); }
  return out;
}
// Veilederpilen mot FRA-siden når figuren er utenfor rekkevidde (R64): null når den er nær nok, ellers punktet i verden.
export function spanArrowTarget(site, p, r = SPAN.showR) {
  if (!site) return null;
  if (spanInRange(site, p, r)) return null;
  const w = spanOf(site).w.from; return { x: w.x, y: w.y, z: w.z };
}

// R154: FRA/TIL-etiketten står over ankeret, men skal ikke ligge oppå en knute (kule) som er trukket opp over ankeret: prøv høyere steder til ingen knute (skjermpunkt) treffer etiketten.
// p = ankerets skjermpunkt, avoid = [{x, y}] knutenes skjermpunkt, tw = etikettbredde, th = høyde. Gir toppkanten y for etiketten (strek ned til ankeret tegnes av kalleren).
export const TAG_LIFTS = [62, 92, 122, 152, 182];
export function tagTop(p, avoid = [], tw = 60, th = 20, pad = 12) {
  const hit = (y) => avoid.some((q) => q.x > p.x - tw / 2 - pad && q.x < p.x + tw / 2 + pad && q.y > y - pad && q.y < y + th + pad);
  for (const l of TAG_LIFTS) if (!hit(p.y - l)) return p.y - l;
  return p.y - TAG_LIFTS[0];
}

// R393 (fra Rune): ingen lysende FRA- og TIL-skilt. På hver side av gapet står en påbegynt bro: to stolper, noen få planker utover gapet og et tau som henger ned. Bare pynt.
// Gir kasser { x, y, z, l, h, d, a, r, c } (midtpunkt i verden, mål, helning i broens plan a, vridning i planet r, farge) for begge sidene. Stumpene følger linja fra start til mål.
export const STUB = { len: 1.7, share: 0.24, halfZ: 1.05, post: 1.35, postT: 0.17, plankW: 0.38, gap: 0.09, h: 0.13, maxA: 0.7, wood: ['#d9a566', '#c98f50', '#e2b478', '#bd8447'], beam: '#a87440', postC: '#b07a45', rope: '#eadbb4' };
export function stubBoxes(sp, { halfZ = STUB.halfZ } = {}) {
  const O = STUB, out = [], dx = sp.w.to.x - sp.w.from.x, dy = sp.w.to.y - sp.w.from.y, a0 = Math.max(-O.maxA, Math.min(O.maxA, Math.atan2(dy, Math.max(0.01, dx)))), len = Math.min(O.len, Math.max(0.7, sp.gap / SPAN.unitM * O.share));
  for (const side of ['from', 'to']) {
    const w = sp.w[side], d = side === 'from' ? 1 : -1, ca = Math.cos(a0), sa = Math.sin(a0), at = (u, v, z) => ({ x: w.x + d * u * ca - v * sa, y: w.y + d * u * sa + v * ca, z: w.z + z });
    const box = (u, v, z, l, h, dd, c, o = {}) => out.push({ ...at(u, v, z), l, h, d: dd, a: a0 + (o.a || 0) * d, r: (o.r || 0) * d, c });
    for (const z of [-1, 1]) {
      out.push({ x: w.x - d * 0.22, y: w.y + O.post / 2, z: w.z + z * halfZ, l: O.postT, h: O.post, d: O.postT, a: 0, r: 0, c: O.postC });          // stolpen står på kanten, loddrett
      box(len / 2 - 0.12, -0.06, z * halfZ * 0.62, len + (z > 0 ? 0.24 : 0), 0.12, 0.13, O.beam);                                                    // bjelkene under; den ene er litt lengre (ikke ferdig)
      if (Math.abs(a0) > 0.25) continue;                                                                                                            // skrå stiger: ingen tau
      const n = 4, U = len * 0.95; let px = -0.22, py = O.post * 0.86;                                                                              // tauet: fra stolpen, i en bue ned over enden av stumpen
      for (let i = 1; i <= n; i++) { const t = i / n, qx = -0.22 + (U + 0.22) * t, qy = O.post * 0.86 - 1.05 * t * t, L = Math.hypot(qx - px, qy - py); out.push({ x: w.x + d * (px + qx) / 2 , y: w.y + (py + qy) / 2 + d * (px + qx) / 2 * Math.tan(a0) * (qx > 0 ? 1 : 0), z: w.z + z * halfZ, l: L + 0.03, h: 0.055, d: 0.055, a: Math.atan2((qy - py) * 1, (qx - px) * d) , r: 0, c: O.rope }); px = qx; py = qy; }
    }
    const step = O.plankW + O.gap, n = Math.max(2, Math.floor((len + O.gap) / step));
    for (let i = 0; i < n; i++) { const last = i === n - 1; box(O.plankW / 2 + 0.02 + i * step, O.h / 2, last ? 0.12 : (i % 2 ? -0.04 : 0.03), O.plankW, O.h * 0.8, halfZ * 2 * (last ? 0.82 : 0.96), O.wood[(i + (d < 0 ? 2 : 0)) % O.wood.length], { r: last ? 0.16 : 0, a: last ? -0.05 : 0 }); }
  }
  return out;
}
