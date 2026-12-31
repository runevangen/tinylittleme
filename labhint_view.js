// R233: VIS LØSNING i Byggeskolen (logikk i labhint_logic.js). En knapp i byggeskjermen og en blek ghost-bygging (løsning 1) tegnet over brettet.
// Spillerens deler røres ikke: ghosten tegnes på lerretet av egne data. Ingen taster nevnes.
import { corners, linkEnds, partType } from './build_logic.js';
import { LABHINT, placeLabels } from './labhint_logic.js';
import { GRID_MAT } from './build_materials.js';

export const lhCss = () => `
#bld .lhint{display:none;position:absolute;z-index:6;left:10px;top:calc(max(8px,env(safe-area-inset-top)) + 158px);min-height:48px;min-width:48px;padding:0 14px;border-radius:14px;border:3px solid #b69cff;background:#3a2c7a;color:#fff;font:800 14px/1.1 system-ui;margin:0;box-shadow:0 4px 14px #0007}
#bld .lhint.on{display:block}
#bld .lhint.open{background:#6a4fd0;border-color:#e0d4ff}
#bld.sim .lhint{display:none}
#bld .lhpc{display:none;position:absolute;z-index:6;left:10px;top:calc(max(8px,env(safe-area-inset-top)) + 214px);min-height:48px;min-width:48px;padding:0 14px;border-radius:14px;border:3px solid #ffd23f;background:#5a3fb8;color:#fff;font:800 14px/1.1 system-ui;margin:0;box-shadow:0 4px 14px #0007}
#bld .lhpc.on{display:block}
#bld.sim .lhpc{display:none}
@media (orientation:portrait){#bld.lhlow .lhint,#bld.lhlow .lhpc{top:auto;bottom:calc(var(--lhb,170px) + 8px)}#bld.lhlow:has(.lhpc.on) .lhint{bottom:calc(var(--lhb,170px) + 64px)}}   /* R289: nede til venstre når de ellers dekker broen */
@media (orientation:landscape){#bld.lhhigh .lhint,#bld.lhhigh .lhpc,#bld.bux.bxland.lhhigh .lhint{bottom:auto!important;top:var(--lhtop,100px)!important}}   /* R289: liggende: oppe under navnet og hjelpelinja når de nede dekker broen (vinner over sonene i buildzone_logic.js) */
@media (orientation:landscape){#bld .lhpc{top:auto;bottom:calc(max(10px,env(safe-area-inset-bottom)) + 4px);left:calc(max(10px,env(safe-area-inset-left)) + 252px + 150px);min-height:44px;font-size:13px}#bld .lhint{top:auto;right:auto;bottom:calc(max(10px,env(safe-area-inset-bottom)) + 4px);left:calc(max(10px,env(safe-area-inset-left)) + 252px);min-height:44px;font-size:13px}}   /* R240: liggende: nederst mellom ANGRE/zoom og RUTENETT (før lå den strukket tvers over skjermen) */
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

// R240/R243: ghost for en løsning i rutenett (gridGhostOf), nå i materialfargene (samme som materialknappene) med nummererte merker («1 TAU») ved hver stav og tydelige knutepunkter (ring + bokstav).
// o: { steps (solutionSteps), T, hi (uthevet steg, eller -1) }. Uten steps tegnes bare stavene. sx: (u,v) -> skjerm. Gir antall staver som er tegnet.
const GHOST_W = { rope: 4, wood: 8, steel: 10, cable: 3, spring: 5 };
export function drawGridGhost(g, gg, sx, o = {}) {
  if (!gg) return 0;
  const steps = o.steps || [], T = o.T, hi = Number.isInteger(o.hi) ? o.hi : -1; let n = 0;
  g.save(); g.lineCap = 'round';
  gg.rods.forEach((r, i) => {
    const a = sx(r.a.u, r.a.v), b = sx(r.b.u, r.b.v), col = GRID_MAT[r.mat]?.color || '#c98a45', w = GHOST_W[r.mat] || 6, on = i === hi;
    g.globalAlpha = on ? 1 : LABHINT.alpha + 0.4; g.setLineDash([]);
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.strokeStyle = on ? '#ffd23f' : '#e0d4ff'; g.lineWidth = w + (on ? 7 : 4); g.stroke();
    g.setLineDash(r.mat === 'rope' || r.mat === 'cable' ? [6, 4] : []); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.strokeStyle = col; g.lineWidth = w; g.stroke(); n++;
  });
  g.setLineDash([]);
  g.globalAlpha = 0.95;
  gg.pts.forEach((p, i) => { const q = sx(p.u, p.v); g.beginPath(); g.arc(q.x, q.y, i >= (gg.na || 0) && steps.length ? 11 : 8, 0, 7); g.fillStyle = '#3a2c7a'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#e0d4ff'; g.stroke(); });
  if (T && steps.length) {
    const lbl = (st) => `${st.n} ${String(T('grid.mat.' + st.mat) || st.mat).toUpperCase()}`;
    g.font = '800 12px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    // R289: lappene plasseres så de ikke ligger oppå hverandre, på knuter eller på knappene (placeLabels); trangt: bare nummeret
    const items = [], used = [];
    steps.forEach((st) => {
      const r = gg.rods[st.i]; if (!r) return; const a = sx(r.a.u, r.a.v), b = sx(r.b.u, r.b.v), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
      let nx = -dy / L, ny = dx / L; if (ny > 0) { nx = -nx; ny = -ny; }   // normalen peker oppover på skjermen
      items.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, nx, ny, dx: dx / L, dy: dy / L, len: L, w: g.measureText(lbl(st)).width + 12, ws: Math.max(22, g.measureText(String(st.n)).width + 12), h: 20 }); used.push({ st, r });
    });
    const nodes = gg.pts.map((p) => { const q = sx(p.u, p.v); return { x0: q.x - 10, y0: q.y - 10, x1: q.x + 10, y1: q.y + 10 }; });
    const pos = placeLabels(items, nodes.concat(o.avoid || []));
    used.forEach(({ st, r }, k) => {
      const { x: mx, y: my, w, short } = pos[k], on = st.i === hi, col = GRID_MAT[r.mat]?.color || '#c98a45';
      g.fillStyle = on ? '#ffd23f' : 'rgba(30,22,64,.92)'; g.fillRect(mx - w / 2, my - 10, w, 20); g.lineWidth = 2; g.strokeStyle = col; g.strokeRect(mx - w / 2, my - 10, w, 20);
      g.fillStyle = on ? '#2b1f00' : '#fff'; g.fillText(short ? String(st.n) : lbl(st), mx, my + 1);
    });
    for (const [i, kind] of gg.kinds || []) { const q = sx(gg.pts[i].u, gg.pts[i].v), tx = T('kind.' + kind), w = g.measureText(tx).width + 12; g.fillStyle = 'rgba(30,22,64,.95)'; g.fillRect(q.x - w / 2, q.y - 38, w, 20); g.strokeStyle = '#ffd23f'; g.lineWidth = 2; g.strokeRect(q.x - w / 2, q.y - 38, w, 20); g.fillStyle = '#ffd23f'; g.fillText(tx, q.x, q.y - 27); }   // R444
    // knutene får bokstav (A, B, ...) inni ringen; ankrene har navn i steg-linja
    const na = gg.na || 0;
    gg.pts.forEach((p, i) => { if (i < na) return; const q = sx(p.u, p.v); g.fillStyle = '#fff'; g.fillText(String.fromCharCode(65 + ((i - na) % 26)), q.x, q.y + 1); });
  }
  g.restore(); return n;
}

// R243: steg-linja i en fast sone (samme plass som hjelpelinja, som skjules mens løsningen vises). Hvert steg er en knapp (trykk uthever staven på skissen).
// ctx: root, onPick()
export function createLabSteps(ctx) {
  const { root } = ctx, el = document.createElement('div'); el.className = 'lhsteps'; el.setAttribute?.('data-lh', 'steps'); root.appendChild?.(el); let sig = '';
  el.addEventListener?.('click', (e) => { e.stopPropagation?.(); ctx.onPick(); });   // trykk på linja: uthev neste steg (rundt), siste trykk fjerner uthevingen
  function sync(s) {   // s: { texts: [string], tail, hi } eller null
    const k = s ? JSON.stringify(s) : ''; if (k === sig) return; sig = k;
    root.classList.toggle('lhs', !!s);
    if (!s) { el.classList.remove('on'); el.textContent = ''; return; }
    el.classList.add('on'); el.textContent = '';
    s.texts.forEach((t, i) => { const b = document.createElement('span'); b.setAttribute('data-st', String(i)); b.className = i === s.hi ? 'cur' : ''; b.textContent = t; el.appendChild(b); el.appendChild(document.createTextNode(' ')); });
    if (s.tail) { const t = document.createElement('span'); t.textContent = s.tail; el.appendChild(t); }
  }
  return { sync, reset() { sig = ''; sync(null); }, get el() { return el; } };
}
export const lhStepsCss = () => `
#bld .lhsteps{display:none;position:absolute;z-index:6;left:0;right:0;top:calc(max(8px,env(safe-area-inset-top)) + 58px);text-align:center;color:#fff;font:700 13px/1.25 system-ui;padding:0 10px;text-shadow:0 1px 3px #000;overflow:hidden;max-height:62px;pointer-events:auto}
#bld .lhsteps.on{display:block}
#bld .lhsteps [data-st]{background:rgba(58,44,122,.88);border-radius:8px;padding:1px 5px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
#bld .lhsteps [data-st].cur{background:#ffd23f;color:#2b1f00;text-shadow:none}
#bld.lhs .hint,#bld.lhs .bhstep{visibility:hidden!important}
#bld.bux .lhsteps{top:calc(max(8px,env(safe-area-inset-top)) + 56px)}
#bld.bux.bxland .lhsteps{left:var(--bxl);right:var(--bxr);top:calc(max(6px,env(safe-area-inset-top)) + 70px);font-size:13px}
`;

// R248: LEGG TIL NESTE BIT (knapp i samme sone som VIS LØSNING). ctx: root, T, state() -> { show }, onAdd()
export function createLabPieces(ctx) {
  const { root, T } = ctx, el = document.createElement('button'); el.type = 'button'; el.className = 'lhpc'; el.setAttribute?.('data-lh', 'piece'); el.setAttribute?.('aria-label', T('lhpc.btn'));
  root.appendChild?.(el); let sig = '';
  el.addEventListener?.('click', (e) => { e.stopPropagation?.(); ctx.onAdd(); });
  function sync() {
    const s = ctx.state(), k = s && s.show ? 'y' : ''; if (k === sig) return; sig = k;
    if (!k) { el.classList.remove('on'); return; }
    el.textContent = '+ ' + T('lhpc.btn'); el.classList.add('on');
  }
  return { sync, reset() { sig = ''; el.classList.remove('on'); }, get el() { return el; }, get shown() { return el.classList.contains('on'); } };
}

// R248: bare neste bit som en blek stav i materialfargen med et stort tall og materialnavn («2 TRE»). pc: { piece, st } fra labpieces_logic. sx: (u,v) -> skjerm
export function drawPieceGhost(g, piece, sx, T) {
  if (!piece) return 0;
  const a = sx(piece.a.u, piece.a.v), b = sx(piece.b.u, piece.b.v), col = GRID_MAT[piece.mat]?.color || '#c98a45', w = GHOST_W[piece.mat] || 6;
  g.save(); g.lineCap = 'round';
  g.globalAlpha = 0.75; g.setLineDash([]); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.strokeStyle = '#ffd23f'; g.lineWidth = w + 7; g.stroke();
  g.globalAlpha = 0.6; g.setLineDash(piece.mat === 'rope' || piece.mat === 'cable' ? [6, 4] : []); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  g.setLineDash([]); g.globalAlpha = 0.95;
  for (const q of [a, b]) { g.beginPath(); g.arc(q.x, q.y, 10, 0, 7); g.fillStyle = '#3a2c7a'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffd23f'; g.stroke(); }
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1; let nx = -dy / L, ny = dx / L; if (ny > 0) { nx = -nx; ny = -ny; }
  const mx = (a.x + b.x) / 2 + nx * 46, my = (a.y + b.y) / 2 + ny * 46, txt = `${piece.n} ${matNameOf(piece.mat, T)}`;
  g.font = '800 18px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(txt).width + 16;
  g.fillStyle = '#ffd23f'; g.fillRect(mx - tw / 2, my - 14, tw, 28); g.lineWidth = 2; g.strokeStyle = col; g.strokeRect(mx - tw / 2, my - 14, tw, 28);
  g.fillStyle = '#2b1f00'; g.fillText(txt, mx, my + 1);
  g.restore(); return 1;
}
const matNameOf = (mat, T) => String(T('grid.mat.' + mat) || mat).toUpperCase();

// R248: avkrysning (✓) midt på stavene i løsningen som allerede ligger på brettet. st: pieceState
export function drawPieceChecks(g, st, sx) {
  if (!st || !st.pieces) return 0; let n = 0; g.save(); g.font = '800 14px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
  st.pieces.forEach((p, i) => { if (!st.done[i]) return; const a = sx(p.a.u, p.a.v), b = sx(p.b.u, p.b.v), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fillStyle = 'rgba(40,150,70,.92)'; g.fill(); g.fillStyle = '#fff'; g.fillText('✓', x, y + 1); n++; });
  g.restore(); return n;
}
