// R340: tegner belastningen i byggeskjermen (canvas 2D): sprekker, fliser og frynser på staven, og støv, gnister og fibre rundt.
// Logikken (hvilke staver, hvor, hvor mye) er i build_strain_logic.js; 3D-filmen tegner det samme i build_cine3d_view.js.
// Ingen ny farge på staven: sprekkene er en mørkere tone av stavens egen farge, fliser og frynser har materialets farge.
import { strainMarks, toSite, creakShake, STRAIN, glowK } from './build_strain_logic.js';
import { partType } from './build_logic.js';

const rgbOf = (hex) => { const n = parseInt(String(hex || '#c98a45').replace('#', ''), 16) || 0; return [n >> 16, (n >> 8) & 255, n & 255]; };
const shade = (hex, k) => `rgb(${rgbOf(hex).map((v) => Math.round(v * k)).join(',')})`;
const fresh = (hex) => `rgb(${rgbOf(hex).map((v) => Math.round(v + (255 - v) * 0.45)).join(',')})`;   // lyst, ferskt tre (stavens egen farge, lysere): kanten av sprekken og flisene
// R348: rød glød over hele staven (halvgjennomsiktig rødt strøk langs staven, sterkere mot brudd)
function drawGlow(g, spots, sx, sc) {
  let n = 0; g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const sp of spots) {
    const a = glowK(sp.k); if (!(a > 0)) continue;
    g.strokeStyle = `rgba(255,56,36,${a.toFixed(2)})`; g.lineWidth = Math.max(3, sp.h * sc * 0.95); g.beginPath();
    if (sp.pts && sp.pts.length > 1) sp.pts.forEach((q, i) => { const p = sx(q.u, q.v); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); });
    else { const c = Math.cos(sp.rot || 0) * (sp.w || 1) / 2, s = Math.sin(sp.rot || 0) * (sp.w || 1) / 2, cu = sp.cu ?? sp.u, cv = sp.cv ?? sp.v, a0 = sx(cu - c, cv - s), b0 = sx(cu + c, cv + s); g.moveTo(a0.x, a0.y); g.lineTo(b0.x, b0.y); }
    g.stroke(); n++;
  }
  g.restore(); return n;
}
export function drawStrain(g, spots, sx, sc, t = 0, cfg = STRAIN) {
  if (!spots || !spots.length) return 0;
  if (cfg.glow) return drawGlow(g, spots, sx, sc);   // R348
  let n = 0; g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const sp of spots) {
    const col = partType(sp.type)?.color || '#c98a45', sh = creakShake(sp, t), s2 = sh ? { ...sp, v: sp.v + Math.cos(sp.ang) * sh, u: sp.u - Math.sin(sp.ang) * sh } : sp;
    for (const m of strainMarks(s2)) {
      const p = m.p, at = (i) => { const q = toSite(s2, p[i], p[i + 1]); return sx(q.u, q.v); }, a = at(0), b = at(2), c = at(4);
      if (m.kind === 'crack') { g.strokeStyle = fresh(col); g.lineWidth = Math.max(2.4, sc * 0.1); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.stroke(); }
      g.strokeStyle = m.kind === 'crack' ? shade(col, 0.25) : m.kind === 'splinter' ? fresh(col) : col;
      g.lineWidth = Math.max(1.2, sc * (m.kind === 'crack' ? 0.05 : m.kind === 'splinter' ? 0.06 : 0.045));
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.stroke(); n++;
    }
  }
  g.restore(); return n;
}
// støv, gnister og fibre (createStrain().bits())
export function drawStrainBits(g, bits, sx, sc) {
  if (!bits || !bits.length) return 0;
  g.save(); g.lineCap = 'round';
  for (const b of bits) {
    const p = sx(b.u, b.v); g.globalAlpha = b.kind === 'dust' ? b.a * 0.8 : b.a;
    if (b.kind === 'dust') { g.fillStyle = b.col; g.beginPath(); g.arc(p.x, p.y, Math.max(1.3, sc * 0.045), 0, 7); g.fill(); continue; }
    if (b.kind === 'spark') { const l = b.len * sc; g.strokeStyle = b.col; g.lineWidth = Math.max(1.4, sc * 0.04); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - b.du * l, p.y + b.dv * l); g.stroke(); continue; }
    const l = b.len * sc / 2, c = Math.cos(b.rot) * l, s = Math.sin(b.rot) * l; g.strokeStyle = b.col; g.lineWidth = Math.max(1.2, sc * (b.kind === 'splinter' ? 0.07 : 0.035)); g.beginPath(); g.moveTo(p.x - c, p.y - s); g.lineTo(p.x + c, p.y + s); g.stroke();
  }
  g.restore(); return bits.length;
}
