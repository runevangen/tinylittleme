// R353: opptrekkstrollmannen sender tiny tilbake mellom sekkrundene i PRØV (Fra tester: Rune, v2.436). Ren logikk (ingen DOM, ingen three.js; testes i test_wizard.mjs).
// Før: når broen holdt, sto tiny plutselig på startsiden igjen, og kameraet hastet etter. Nå: trollmannen på målsiden dunker staven i hylla, tiny snurrer
// og krymper til en stjerne, stjernen flyr i bue tilbake over broen med kameraet etter seg i én bevegelse, og tiny spretter ut med tyngre sekk.
// Trollmannen kommer bare når broen holdt og det er en runde til. Tiny flyttes bare mens han er skjult.
export const WIZ_DEF = Object.freeze({
  on: true,
  holdT: 0.8,     // jubel i mål før trollet begynner (s); trollmannen spretter fram imens
  inT: 0.45,      // … så lang tid bruker han på å sprette fram
  cast: 0.45,     // staven løftes og dunkes, tiny krymper (s)
  fly: 1.25,      // stjernen flyr (s)
  pop: 0.4,       // tiny spretter ut (s)
  arc: 1.5, y0: 0.7,   // buens høyde over brodekket, og stjernens høyde over føttene i endene
  spin: 9,        // så langt tiny snurrer mens han krymper (radianer)
  trail: 26, gap: 0.022,   // stjernedryss: antall og avstand i tid (s)
  camT: 1.6,      // kameraets reise (s): starter når stjernen flyr
  out: 3.2, up: 1.1, fov: 6,   // på midten: kameraet trekker seg ut fra broen og opp, og bildet blir litt videre
});
export const WIZ = { ...WIZ_DEF };
export function setWiz(c = {}) { if (c.on !== undefined) WIZ.on = !!c.on; return WIZ; }
export const resetWiz = () => Object.assign(WIZ, WIZ_DEF);

// R471 (fra Rune): trollmannen tryller fram avisen: først spretter han fram, så løftes staven med stjernedryss, og avisen flyr ut av den. Tidene er sekunder etter at broen holdt. Et trykk hopper rett til avisen.
export const NEWS = { cast: 0.4, out: 0.95, fly: 0.6, dust: 0.85 };
export const newsPhase = (t) => (!(t >= 0) ? 'off' : t < NEWS.cast ? 'in' : t < NEWS.out ? 'cast' : 'out');
export const newsUp = (t) => { const k = (t - NEWS.cast) / (NEWS.out - NEWS.cast); return !(t >= NEWS.cast) ? 0 : k < 1 ? smoother(k / 0.8) : 1 - smoother((k - 1) / 0.5); };   // hvor høyt staven er løftet (0..1)
// dryss nr. j av n rundt stavens topp: [dx, dy, størrelse], null = ikke synlig
export function newsDust(t, j, n) {
  const k = (t - NEWS.out + 0.25 - (j % 5) * 0.03) / NEWS.dust; if (!(k > 0 && k < 1)) return null; const a = (j / n) * Math.PI * 2 * 1.618 * 3, r = (0.25 + 0.75 * ((j * 7) % n) / n) * 1.5 * (1 - (1 - k) * (1 - k));
  return [Math.cos(a) * r, Math.sin(a) * r - k * k * 0.8, 1.3 * (1 - k) + 0.05];
}

const cl = (x) => Math.max(0, Math.min(1, x)), lerp = (a, b, k) => a + (b - a) * k;
export const smoother = (x) => { const t = cl(x); return t * t * t * (t * (t * 6 - 15) + 10); };
export const backOut = (x) => { const t = cl(x) - 1, c = 1.7; return 1 + (c + 1) * t * t * t + c * t * t; };
export const wizLen = () => WIZ.cast + WIZ.fly + WIZ.pop;

// hvor langt trollet er kommet, t sekunder etter at det begynte: fase og 0..1 i fasen
export function wizPhase(t) {
  if (!(t >= 0)) return { ph: 'off', k: 0 };
  if (t < WIZ.cast) return { ph: 'cast', k: t / WIZ.cast };
  if (t < WIZ.cast + WIZ.fly) return { ph: 'fly', k: (t - WIZ.cast) / WIZ.fly };
  if (t < wizLen()) return { ph: 'pop', k: (t - WIZ.cast - WIZ.fly) / WIZ.pop };
  return { ph: 'done', k: 1 };
}
// tiny: størrelse (0 = skjult), snurr (radianer) og løft over dekket
export function wizTiny(t) {
  const { ph, k } = wizPhase(t);
  if (ph === 'cast') { const s = 1 - smoother((k - 0.2) / 0.8); return { s: s < 0.03 ? 0 : s, spin: k * k * WIZ.spin, lift: k * k * 0.45 }; }
  if (ph === 'fly') return { s: 0, spin: 0, lift: 0 };
  if (ph === 'pop') { const s = backOut(k); return { s: s < 0.03 ? 0 : s, spin: (1 - k) * (1 - k) * -3, lift: Math.sin(Math.PI * k) * 0.25 }; }
  return { s: 1, spin: 0, lift: 0 };
}
// stjernen: plass på buen fra a til b (føttene til tiny, [x, y, z]) for k 0..1. z = hvor langt foran midten av broen den flyr (mot kameraet).
export function starAt(a, b, k, z = 0, out = [0, 0, 0]) {
  const e = smoother(k), b4 = Math.sin(Math.PI * e);
  out[0] = lerp(a[0], b[0], e); out[1] = lerp(a[1], b[1], e) + WIZ.y0 + b4 * WIZ.arc; out[2] = lerp(a[2], b[2], e) + z * smoother(Math.min(1, 2.6 * k, 4 * (1 - k))); return out;
}
export function starSize(t) { const { ph, k } = wizPhase(t); return ph === 'cast' ? smoother((k - 0.45) / 0.55) : ph === 'fly' ? 1 : ph === 'pop' ? 1 - smoother(k * 1.6) : 0; }

// hvor trollmannen står: bak tiny på målsiden (videre i gangretningen), på samme hylle. Er det ikke plass der, bak ham i dybden.
// boxes = ting i brettet ({ min, max }). Gir [x, y, z] i verden.
export function wizSpot(site, boxes = [], dir = 1) {
  const x = (site.x || 0) + (site.goal?.u || 0), y = (site.y || 0) + (site.goal?.v || 0), z = site.z || 0, d = dir < 0 ? -1 : 1;
  const holds = (px, pz) => boxes.some((b) => b.min && b.max && Math.abs(b.max[1] - y) < 0.12 && px - 0.35 > b.min[0] && px + 0.35 < b.max[0] && pz - 0.3 > b.min[2] && pz + 0.3 < b.max[2]);
  const free = (px, pz) => !boxes.some((b) => b.min && b.max && px + 0.4 > b.min[0] && px - 0.4 < b.max[0] && pz + 0.3 > b.min[2] && pz - 0.3 < b.max[2] && b.max[1] > y + 0.12 && b.min[1] < y + 1.6);
  for (const [dx, dz] of [[2.4, 0], [1.9, 0], [1.35, 0], [1.1, 0], [1.1, -0.7], [0.5, -1.1], [0.5, 1.1], [0, -1.2]]) if (holds(x + d * dx, z + dz) && free(x + d * dx, z + dz)) return [x + d * dx, y, z + dz];
  return [x + d * 1.1, y, z];
}

// kameraets reise: femtegradskurve fra (p0, fart v0) til p1 (fart 0) på T sekunder: ingen rykk i starten eller slutten, uansett farten det hadde
export function quint(p0, v0, p1, u, T) {
  const t = cl(u), t3 = t * t * t, t4 = t3 * t, t5 = t4 * t, h = 10 * t3 - 15 * t4 + 6 * t5, g = t - 6 * t3 + 8 * t4 - 3 * t5;
  return p0 + (p1 - p0) * h + v0 * T * g;
}
export const bump = (u) => { const s = Math.sin(Math.PI * cl(u)); return s * s; };

export const wizLine = (siteId, lv, { film = false, taken = false } = {}) => `R353 trollmannen ${siteId || ''}: tiny sendt tilbake til start før runde ${lv} (${wizLen().toFixed(1)} s, ${film ? '3D-filmen, kameraet følger stjernen uten klipp' : 'byggeskjermen'}${taken ? ', spilleren styrer kameraet' : ''})`;

// R436: byggeskjermens bilde trukket ut akkurat nok til at både starten av broen (farU) og trollmannen (spotU) er med. k = 0..1 (mykt). Dekket blir liggende i samme høyde på skjermen
export function wizWide(v, W, { spotU, farU, deckV = 0, k = 1, pad = 16, room = 0.9 }) {
  const d = spotU >= farU ? 1 : -1, a = farU, b = spotU + d * room, sc = Math.min(v.scale, (W - 2 * pad) / Math.max(1, Math.abs(b - a))), half = (W / 2 - pad) / sc;
  let cu = v.cu; if (d > 0) { if (b > cu + half) cu = b - half; } else if (b < cu - half) cu = b + half;
  const e = smoother(k), scale = v.scale + (sc - v.scale) * e; return { ...v, scale, cu: v.cu + (cu - v.cu) * e, cv: deckV - (deckV - v.cv) * v.scale / scale };
}
