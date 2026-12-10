// R233: VIS LØSNING i Byggeskolen (logikk i labhint_logic.js). En knapp i byggeskjermen og en blek ghost-bygging (løsning 1) tegnet over brettet.
// Spillerens deler røres ikke: ghosten tegnes på lerretet av egne data. Ingen taster nevnes.
import { corners, linkEnds, partType } from './build_logic.js';
import { LABHINT } from './labhint_logic.js';

export const lhCss = () => `
#bld .lhint{display:none;position:absolute;z-index:6;left:10px;top:calc(max(8px,env(safe-area-inset-top)) + 158px);min-height:48px;min-width:48px;padding:0 14px;border-radius:14px;border:3px solid #b69cff;background:#3a2c7a;color:#fff;font:800 14px/1.1 system-ui;margin:0;box-shadow:0 4px 14px #0007}
#bld .lhint.on{display:block}
#bld .lhint.open{background:#6a4fd0;border-color:#e0d4ff}
#bld.sim .lhint{display:none}
@media (orientation:landscape){#bld .lhint{top:auto;right:auto;bottom:calc(max(10px,env(safe-area-inset-bottom)) + 4px);left:calc(max(10px,env(safe-area-inset-left)) + 252px);min-height:44px;font-size:13px}}   /* R240: liggende: nederst mellom ANGRE/zoom og RUTENETT (før lå den strukket tvers over skjermen) */
`;

// ctx: root, T, state() -> { avail, open }, onToggle()
export function createLabHint(ctx) {
  const { root, T } = ctx, el = document.createElement('button'); el.type = 'button'; el.className = 'lhint'; el.setAttribute?.('data-lh', 'toggle');
  root.appendChild?.(el); let sig = '';
  el.addEventListener?.('click', (e) => { e.stopPropagation?.(); ctx.onToggle(); });
  function sync() {
    const s = ctx.state(), k = s && s.avail ? (s.open ? 'o' : 'c') : '';
    if (k === sig) return; sig = k;
    if (!k) { el.classList.remove('on', 'open'); return; }
    el.textContent = T(s.open ? 'lab.hint.hide' : 'lab.hint.show'); el.classList.add('on'); el.classList.toggle('open', !!s.open);
  }
  return { sync, reset() { sig = ''; el.classList.remove('on', 'open'); }, get el() { return el; }, get shown() { return el.classList.contains('on'); } };
}

// tegner ghost-byggingen (build = ghostBuildOf(site)): delene som blekt fyll med stiplet kant, koblingene som stiplede streker, og et lite navn. g: canvas-kontekst, sx: (u,v) -> skjerm
export function drawLabGhost(g, build, sx, scale = 1, label = '') {
  if (!build) return 0;
  g.save(); g.globalAlpha = LABHINT.alpha; g.setLineDash([7, 5]); g.lineJoin = 'round';
  let n = 0, top = Infinity, cx = 0;
  for (const p of build.placed) {
    const t = partType(p.type), pts = corners(p).map((c) => sx(c.u, c.v));
    g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.closePath();
    g.fillStyle = t.color; g.fill(); g.lineWidth = 3; g.strokeStyle = '#e0d4ff'; g.stroke(); n++;
    for (const q of pts) if (q.y < top) { top = q.y; cx = q.x; }
  }
  for (const l of build.links) {
    const e = linkEnds(build, l); if (!e) continue; const a = sx(e[0].u, e[0].v), b = sx(e[1].u, e[1].v), rope = l.kind === 'rope' || l.kind === 'band';
    g.strokeStyle = '#e0d4ff'; g.lineWidth = l.kind === 'tape' ? 6 : rope ? 3 : 2;
    if (l.kind !== 'hinge') { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
    for (const q of l.kind === 'hinge' ? [a] : [a, b]) { g.beginPath(); g.arc(q.x, q.y, l.kind === 'hinge' ? 7 : 4, 0, 7); g.fillStyle = '#e0d4ff'; g.fill(); }
    n++;
  }
  g.setLineDash([]); g.globalAlpha = 0.9;
  if (label && Number.isFinite(top)) { g.font = '800 12px system-ui'; g.textAlign = 'center'; const w = g.measureText(label).width + 12; g.fillStyle = 'rgba(58,44,122,.9)'; g.fillRect(cx - w / 2, top - 26, w, 20); g.fillStyle = '#fff'; g.fillText(label, cx, top - 12); }
  g.restore(); return n;
}

// R240: ghost for en løsning i rutenett (gridGhostOf): blek, stiplet; tau tynt, stål tykt, tre midt imellom. sx: (u,v) -> skjerm. Gir antall staver som er tegnet.
const GHOST_MAT = { rope: ['#c9a66b', 3], wood: ['#c99a65', 6], steel: ['#9fb4c8', 8], cable: ['#d9d9d9', 3] };
export function drawGridGhost(g, gg, sx) {
  if (!gg) return 0;
  g.save(); g.globalAlpha = LABHINT.alpha + 0.12; g.lineCap = 'round'; g.setLineDash([9, 6]);
  let n = 0;
  for (const r of gg.rods) {
    const a = sx(r.a.u, r.a.v), b = sx(r.b.u, r.b.v), m = GHOST_MAT[r.mat] || GHOST_MAT.wood;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.strokeStyle = '#e0d4ff'; g.lineWidth = m[1] + 4; g.stroke();
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.strokeStyle = m[0]; g.lineWidth = m[1]; g.stroke(); n++;
  }
  g.setLineDash([]);
  for (const p of gg.pts) { const q = sx(p.u, p.v); g.beginPath(); g.arc(q.x, q.y, 6, 0, 7); g.fillStyle = '#e0d4ff'; g.fill(); }
  g.restore(); return n;
}
