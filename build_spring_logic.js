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
// strekk/spenning 0..1.5 → farge fra nøytral mot rød (som tau): bruker samme løype som resten av byggeskjermen om `base` er gitt
export const tensionMix = (stress) => Math.max(0, Math.min(1, (stress - 0.15) / 0.85));
