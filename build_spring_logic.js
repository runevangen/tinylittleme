// R51: fjær og trinse som festeverktøy (ren logikk: ingen DOM, ingen three.js, kjøres i node: test_springpulley.mjs).
// Fjær og trinse er to nye koblinger (`spring`, `pulley`, se build_phys.js og build_logic.js). Her ligger hvilke verktøy som finnes (bak valget `buildspring`),
// geometrien til tegningen (fjær som sikksakk, trinse som hjul med tau over) og fargen etter spenning (som tau).
import { BASE_KINDS, LINK_KINDS } from './build_logic.js';
import { PULLEY } from './build_materials.js';

export const EXTRA_KINDS = ['spring', 'pulley'];
export const EXTRA_TOOLS = [{ id: 'spring', icon: '🌀' }, { id: 'pulley', icon: '🛞' }];   // ikoner i knapperadene (build.tool.spring / build.tool.pulley er navnene)
export const isExtra = (k) => EXTRA_KINDS.includes(k);
// verktøyene som finnes: de fire gamle alltid, fjær og trinse bare når valget er på
export const toolKinds = (on) => (on ? [...BASE_KINDS, ...EXTRA_KINDS] : [...BASE_KINDS]);
export const toolAllowed = (kind, on) => LINK_KINDS.includes(kind) && (on || !isExtra(kind));
// koblingene som tegnes/prøves: gamle bygg med fjær eller trinse beholder dem selv om valget slås av (de «finnes» i bygget), men nye kan ikke settes
export const kindName = (kind, T) => T('build.tool.' + kind);

// sikksakk-linje mellom a og b (skjermpunkter): en rett ende i hver ende, midt på `coils` sving til hver side. Lengre fjær får flere sving. Returnerer punktene i rekkefølge.
export function springPoints(a, b, { coils = 0, amp = 7, end = 0.14 } = {}) {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy); if (L < 1e-6) return [{ x: a.x, y: a.y }];
  const n = coils || Math.max(3, Math.min(10, Math.round(L / 14))), ux = dx / L, uy = dy / L, nx = -uy, ny = ux, e = Math.min(end * L, 14), pts = [{ x: a.x, y: a.y }, { x: a.x + ux * e, y: a.y + uy * e }];
  const body = L - 2 * e, a2 = Math.min(amp, Math.max(2.5, L / 5));   // kort (sammenpresset) fjær får mindre utslag så den ikke blir bredere enn lang
  for (let i = 0; i < 2 * n; i++) { const t = (i + 0.5) / (2 * n), s = i % 2 ? -1 : 1; pts.push({ x: a.x + ux * (e + body * t) + nx * s * a2, y: a.y + uy * (e + body * t) + ny * s * a2 }); }
  pts.push({ x: b.x - ux * e, y: b.y - uy * e }, { x: b.x, y: b.y });
  return pts;
}
// trinse: tauet går fra a opp til hjulet, rundt det og ned til b. Rette stykker i tangent til hjulet (radius r, skjermpiksler), og vinkelen for buen over toppen.
// Returnerer { a, b, w, r, ta, tb, arc: [fra, til] } med tangentpunktene ta (side a) og tb (side b); buen tegnes fra ta til tb over hjulet.
export function pulleyGeom(a, w, b, r) {
  const tang = (p, side) => {      // tangentpunkt fra p til sirkelen (w, r): side +1 = høyre, -1 = venstre sett fra p mot w
    const dx = w.x - p.x, dy = w.y - p.y, d = Math.hypot(dx, dy); if (d <= r + 1e-6) return { x: w.x, y: w.y - r };
    const base = Math.atan2(dy, dx), off = Math.asin(r / d), ang = base + side * off, tl = Math.sqrt(d * d - r * r);
    return { x: p.x + Math.cos(ang) * tl, y: p.y + Math.sin(ang) * tl };
  };
  const sa = a.x <= b.x ? 1 : -1;      // venstre del til venstre for hjulet: tauet berører hjulets venstre side først
  const ta = tang(a, sa < 0 ? -1 : 1), tb = tang(b, sa < 0 ? 1 : -1);
  return { a, b, w, r, ta, tb, arc: [Math.atan2(ta.y - w.y, ta.x - w.x), Math.atan2(tb.y - w.y, tb.x - w.x)], left: sa < 0 };
}
export const pulleyR = (scale) => Math.max(7, Math.min(20, PULLEY.wheelR * scale));   // hjulradius i piksler: følger zoomen, men er alltid synlig og ikke for stor
// R440: FJÆR som stav: antall sving følger lengden den ble bygd med, så svingene klemmes sammen og dras fra hverandre når den fjærer
export const isSpringRod = (type) => /^rod_spring_/.test(String(type || ''));
export const COIL = { per: 1.7, r: 0.3, wire: 0.075, end: 0.2 };   // sving per enhet, radius, trådtykkelse og rett ende (brettets enheter)
export const coilsOf = (len) => Math.max(3, Math.min(14, Math.round((+len || 0) * COIL.per)));
// spiralen som punkter [x, y, z] langs x fra -L/2 til L/2 (per = punkter per sving)
export function coilLine(L, coils, per = 8, r = COIL.r) {
  const e = Math.min(COIL.end, L * 0.1), n = coils * per, out = [[-L / 2, 0, 0]];
  for (let i = 0; i <= n; i++) { const t = i / n, a = t * coils * 2 * Math.PI, k = r * Math.min(1, 6 * t, 6 * (1 - t)); out.push([-L / 2 + e + (L - 2 * e) * t, Math.cos(a) * k, Math.sin(a) * k]); }
  out.push([L / 2, 0, 0]); return out;
}
// samme spiral som et rør til verdenen: { position, normal, uv, index } (ett tegnekall)
export function coilMesh(L, coils = coilsOf(L), { per = 8, sides = 5, r = COIL.r, wire = COIL.wire } = {}) {
  const pts = coilLine(L, coils, per, r), N = pts.length, position = [], normal = [], uv = [], index = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  for (let i = 0; i < N; i++) {
    const t = unit(sub(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)])), s = unit(cross(t, Math.abs(t[0]) > 0.95 ? [0, 1, 0] : [1, 0, 0])), q = cross(s, t);
    for (let j = 0; j < sides; j++) { const a = j / sides * 2 * Math.PI, c = Math.cos(a), d = Math.sin(a), m = [0, 1, 2].map((k) => s[k] * c + q[k] * d); normal.push(...m); position.push(...m.map((v, k) => pts[i][k] + v * wire)); uv.push(0.3, 0.75); }
    if (i) for (let j = 0; j < sides; j++) { const a = (i - 1) * sides + j, b = (i - 1) * sides + (j + 1) % sides, c = a + sides, d = b + sides; index.push(a, b, c, b, d, c); }
  }
  return { position, normal, uv, index };
}
// strekk/spenning 0..1.5 → farge fra nøytral mot rød (som tau): bruker samme løype som resten av byggeskjermen om `base` er gitt
export const tensionMix = (stress) => Math.max(0, Math.min(1, (stress - 0.15) / 0.85));
