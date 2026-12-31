// R441: TRINSE og LODD: knappene i valglinjen (DOM) og tegningen i byggeskjermen og prøven (canvas 2D). Reglene står i grid_wheel_logic.js.
import { WHEEL, kindChoices, wheelLack, wheelWorks, ropeLine } from './grid_wheel_logic.js';
import { colorBy, PULLEY_COL } from './build_spring_view.js';

const WHEEL_ICO = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 23V10a8 8 0 0 1 16 0v9" fill="none" stroke="#e0b27a" stroke-width="3"/><circle cx="12" cy="10" r="5.4" fill="#3b3a44" stroke="#d7c9a6" stroke-width="2"/><circle cx="12" cy="10" r="1.6" fill="#d7c9a6"/></svg>';
const LOAD_ICO = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 1v8" stroke="#e0b27a" stroke-width="3"/><path d="M6 9h12l3 13H3z" fill="#8b97aa" stroke="#e8edf6" stroke-width="1.6"/></svg>';
export const wheelCss = () => `
#bld .gkind{position:absolute;display:none;pointer-events:auto;height:48px;min-width:44px;padding:0 8px;border-radius:14px;border:3px solid #fff;background:#3a3f63;color:#fff;font:800 13px system-ui;box-shadow:0 3px 10px #0008;white-space:nowrap}
#bld .gkind.show{display:flex;align-items:center;justify-content:center;gap:4px}
#bld .gkind.on{background:#2a7f62;border-color:#ffd23f}
#bld .gkind svg{flex:0 0 auto}
#bld.sim .gkind,#bld.bxopen .gkind{display:none}
`;
export const wheelMarkup = () => `<button class="gkind gwheel" type="button">${WHEEL_ICO}<span></span></button><button class="gkind gload" type="button">${LOAD_ICO}<span></span></button>`;

export function createWheelUI({ root, T, getB, on, selNode, set }) {
  const el = { wheel: root.querySelector('.gwheel'), load: root.querySelector('.gload') }; let sig = '';
  for (const [k, b] of Object.entries(el)) { b?.addEventListener('pointerdown', (e) => e.stopPropagation()); b?.addEventListener('click', (e) => { e.stopPropagation(); set(k); }); }
  function frame() {
    const B = on() ? getB() : null, id = selNode(), c = B?.rg && id ? kindChoices(B.site, B.rg, id) : null, s = c ? `${c.now}|${c.wheel}|${c.load}|${T('kind.wheel')}` : ''; if (s === sig) return; sig = s;
    for (const [k, b] of Object.entries(el)) { if (!b) continue; b.classList.toggle('show', !!c?.[k]); b.classList.toggle('on', c?.now === k); b.setAttribute('aria-pressed', String(c?.now === k)); b.lastChild.textContent = T('kind.' + k); }
  }
  return { frame };
}
// linja under brettet for en valgt knute: hva den er, og hva som mangler
export function kindText(T, G, id) {
  const n = G.nodes.find((q) => q.id === id); if (!n?.kind) return null; if (n.kind === 'load') return T('kind.load.is'); const w = wheelWorks(G, id) ? null : wheelLack(G, id) || 'end'; return w ? T('kind.lack.' + w) : T('kind.wheel.is');
}

export const wheelPx = (scale) => Math.max(8, WHEEL.r * scale);
export function drawWheel(g, q, scale, ok = true) {
  const r = wheelPx(scale); g.save(); g.globalAlpha = ok ? 1 : 0.75; g.beginPath(); g.arc(q.x, q.y, r + 2, 0, 7); g.fillStyle = '#1a1208'; g.fill(); g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fillStyle = '#3b3a44'; g.fill(); if (!ok) g.setLineDash([4, 4]); g.strokeStyle = ok ? PULLEY_COL : '#ff9a8a'; g.lineWidth = 3; g.stroke(); g.setLineDash([]);
  g.beginPath(); g.arc(q.x, q.y, Math.max(2.5, r * 0.28), 0, 7); g.fillStyle = ok ? PULLEY_COL : '#ff9a8a'; g.fill(); g.restore();
}
// loddet i byggeskjermen: henger rett under knuten (samme størrelse som i prøven)
export function drawLoad(g, q, scale) {
  const s = WHEEL.size * scale; g.save(); g.beginPath(); g.rect(q.x - s / 2, q.y, s, s); g.fillStyle = '#6f7b8c'; g.fill(); g.strokeStyle = '#2a1d10'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.font = `700 ${Math.max(13, scale * 0.5)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('kg', q.x, q.y + s / 2); g.restore();
}
// prøven: tauet over hjulene (pts = skjermpunkter fra ende til ende)
export function drawRopePath(g, pts, { stress = 0, scale = 30 } = {}) {
  const r = wheelPx(scale), L = ropeLine(pts, r), w = Math.max(3, 0.14 * scale); g.save(); g.lineCap = 'round';
  const path = () => { g.beginPath(); for (const [a, b] of L.segs) { g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); } for (const c of L.arcs) { g.moveTo(c.c.x + r * Math.cos(c.a0), c.c.y + r * Math.sin(c.a0)); g.arc(c.c.x, c.c.y, r, c.a0, c.a1, c.ccw); } };
  for (const q of pts.slice(1, -1)) drawWheel(g, q, scale); for (const [c, lw] of [['#1a1208', w + 3], [colorBy('#c79a5a', stress), w]]) { g.strokeStyle = c; g.lineWidth = lw; path(); g.stroke(); } g.restore();
}
