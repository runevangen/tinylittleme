// R198: forstå delene (visning). Kort med ett ikon, én setning og en liten animasjon (canvas, 2 s løkke) når en delknapp velges eller holdes inne, og «hva delene gjorde» etter PRØV.
// Logikken (farger, tekster, animasjon som tall, bruk per ledd) ligger i buildinfo_logic.js. Brukes av byggeskjermen i buildux_classic_view.js (Brobygger og Byggeskolen deler den).
import { PART_INFO, INFO_KINDS, sentenceKey, longKey, infoCard, infoHold, infoAnim, infoUse, HOLD_MS, animScene, AW, AH, createUse, feedUse, useSummary, useLines, logForklart, logUse } from './buildinfo_logic.js';

const SAFE_T = 'max(8px,env(safe-area-inset-top))';
const SHAPES = { square: 'border-radius:5px', circle: 'border-radius:50%', pill: 'border-radius:11px', tab: 'border-radius:3px 11px 3px 11px', hex: 'clip-path:polygon(25% 4%,75% 4%,100% 50%,75% 96%,25% 96%,0 50%)', diamond: 'clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)' };
export const infoCss = () => `
#bld .cbx .cxtool{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation}
#bld .cbx .cxtool .cxi{display:flex;align-items:center;justify-content:center;width:30px;height:24px;background:var(--pc,#ffffff22);font-size:16px}
#bld .cbx .cxtool:not(.on){border-color:var(--pc,#ffffff55)}
${INFO_KINDS.map((k) => `#bld .cbx .cxtool[data-cx="${k}"]{--pc:${PART_INFO[k].col}}#bld .cbx .cxtool[data-cx="${k}"] .cxi{${SHAPES[PART_INFO[k].shape]}}`).join('\n')}
#bld .cbx .cxinfo,#bld .cbx .cxuse{display:none;position:absolute;z-index:4;left:0;right:0;margin:0 auto;top:calc(${SAFE_T} + 98px);width:min(310px,calc(100% - 24px));box-sizing:border-box;padding:6px 10px;border-radius:14px;background:#0b1020ee;border:2px solid var(--pc,#ffd23f);color:#fff;font:700 13px/1.25 system-ui;pointer-events:none;gap:10px;align-items:center}
#bld .cbx .cxinfo.show{display:flex}
#bld .cbx .cxinfo canvas{position:static;inset:auto;flex:0 0 120px;width:120px;height:60px;border-radius:8px;background:#16213a;touch-action:auto}
#bld .cbx .cxinfo .cxit{flex:1 1 auto;min-width:0}
#bld .cbx .cxinfo b{display:block;font:800 14px system-ui;color:var(--pc,#ffd23f);margin-bottom:2px}
#bld .cbx .cxinfo span{display:block;font:600 12px/1.25 system-ui;color:#dbe7ff}
#bld .cbx .cxuse{--pc:#ffd23f;display:none;flex-direction:column;align-items:flex-start;gap:2px}
#bld .cbx .cxuse.show{display:flex}
#bld .cbx .cxuse b{font:800 12px system-ui;color:#ffd23f}
#bld .cbx .cxuse p{margin:0;font:600 12.5px/1.25 system-ui;color:#fff}
#bld .cbx .cxuse p.off{color:#ffb09a}
#bld .cbx .cxuse p.on{color:#b9f5d8}
#bld.sim .cbx .cxinfo{display:none}
#bld.cbx.cxland .cbx .cxinfo,#bld.cbx.cxland .cbx .cxuse{left:var(--cxl,0);right:var(--cxr,0);top:calc(${SAFE_T} + 84px);width:min(310px,calc(100% - var(--cxl,0px) - var(--cxr,0px) - 16px))}
`;
export const infoMarkup = () => `<div class="cxinfo" role="status" aria-live="polite"><canvas width="240" height="120"></canvas><div class="cxit"><b></b><span></span></div></div><div class="cxuse" role="status" aria-live="polite"></div>`;

// tegner primitivene fra buildinfo_logic.js (rect, circ, line, zig) og buildhow_logic.js (ring, finger) i rommet AW × AH
export function drawPrims(g, list) {
  for (const s of list) {
    if (s.k === 'rect') { g.fillStyle = s.c; g.fillRect(s.x, s.y, s.w, s.h); }
    else if (s.k === 'circ') { g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fillStyle = s.c; g.fill(); }
    else if (s.k === 'ring') { g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.strokeStyle = s.c; g.lineWidth = 2; g.stroke(); }
    else if (s.k === 'finger') { g.beginPath(); g.arc(s.x, s.y + 4, s.down ? 5 : 4, 0, 7); g.fillStyle = '#ffe9c8'; g.fill(); g.strokeStyle = '#7a5a30'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#ffe9c8'; g.fillRect(s.x - 3, s.y + 6, 6, 12); }
    else if (s.k === 'line' || s.k === 'zig') {
      g.strokeStyle = s.c; g.lineWidth = s.w; g.setLineDash(s.dash || []); g.beginPath(); g.moveTo(s.x1, s.y1);
      if (s.k === 'zig') { const n = s.n, dx = (s.x2 - s.x1) / (n + 1), dy = (s.y2 - s.y1) / (n + 1); for (let i = 1; i <= n; i++) g.lineTo(s.x1 + dx * i, s.y1 + dy * i + (i % 2 ? -s.amp : s.amp)); }
      g.lineTo(s.x2, s.y2); g.stroke(); g.setLineDash([]);
    }
  }
}

export function createPartInfo(ctx) {
  const { root, T, logEv } = ctx;
  const q = (s) => { try { return root.querySelector(s); } catch { return null; } };
  const mode = () => ctx.getMode?.() || 'full', springOn = () => !!ctx.getSpring?.();
  let kind = null, until = 0, lastDraw = -1, holdT = null, holdK = '', holdAt = -9, useAcc = createUse(), useShown = false, logged = new Set();
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const allowed = (k) => INFO_KINDS.includes(k) && (springOn() || !['spring', 'pulley'].includes(k));
  function show(k, how) {
    if (!allowed(k)) return false;
    const full = how === 'hold', m = mode(); if (full ? !infoHold(m) : !infoCard(m)) return false;
    const el = q('.cxinfo'); if (!el) return false;
    kind = k; until = how === 'hold' ? now() + 6000 : 0; lastDraw = -1;
    el.style.setProperty('--pc', PART_INFO[k].col);
    el.querySelector('b').textContent = T(sentenceKey(k)); el.querySelector('span').textContent = full ? T(longKey(k)) : '';
    el.querySelector('canvas').style.display = infoAnim(m) ? '' : 'none';
    el.classList.add('show');
    if (!logged.has(k + how)) { logged.add(k + how); logEv('bygg', logForklart(k, how === 'hold' ? 'holdt inne' : 'valgt')); }
    return true;
  }
  function hide() { kind = null; until = 0; q('.cxinfo')?.classList.remove('show'); }
  function tick(tNow) {   // kalles fra tegningen: tegn animasjonen (høyst ~24 bilder i sekundet) og skjul etter tid
    if (!kind) return; if (until && now() > until) { hide(); return; }
    if (!infoAnim(mode()) || tNow - lastDraw < 0.04) return; lastDraw = tNow;
    const cv = q('.cxinfo canvas'), g = cv?.getContext?.('2d'); if (!g) return;
    g.setTransform(cv.width / AW, 0, 0, cv.height / AH, 0, 0); g.clearRect(0, 0, AW, AH); g.lineCap = 'round'; g.lineJoin = 'round';
    drawPrims(g, animScene(kind, tNow));
  }
  // lang trykk på en delknapp (uten tastatur): forklaringen vises, og klikket som følger svelges så verktøyet ikke velges
  function onDown(e) {
    const b = e.target.closest?.('.cxtool'), k = b?.dataset?.cx; if (!k || !allowed(k) || !(infoHold(mode()) || ctx.holdAlso?.(k)) || ctx.isSim?.()) return;
    holdK = k; clearTimeout(holdT); holdT = setTimeout(() => { holdT = null; if (ctx.onHold?.(k)) { hide(); holdAt = now(); return; } if (show(k, 'hold')) holdAt = now(); }, HOLD_MS);   // R202: på nivået Nybegynner henter lang trykk fram eksempelet i stedet
  }
  const clearHold = () => { clearTimeout(holdT); holdT = null; };
  function bind() {
    root.addEventListener('pointerdown', onDown, true);
    for (const ev of ['pointerup', 'pointercancel', 'pointermove']) root.addEventListener(ev, (e) => { if (ev === 'pointermove' && e.target.closest?.('.cxtool')) return; clearHold(); }, true);
    root.addEventListener('contextmenu', (e) => { if (e.target.closest?.('.cxtool')) e.preventDefault(); }, true);
  }
  const swallowClick = () => { if (now() - holdAt < 900) { holdAt = -9; return true; } return false; };
  // ---- etter PRØV ----
  function startRun() { useAcc = createUse(); useHide(); hide(); }
  function feed(links) { if (infoUse(mode())) feedUse(useAcc, links); }
  function done() {
    if (!infoUse(mode()) || useShown) return null; const lines = useLines(useSummary(useAcc)); if (!lines.length) return null;
    const el = q('.cxuse'); if (!el) return null; el.innerHTML = '';
    const h = document.createElement('b'); h.textContent = T('bi.use.head'); el.appendChild(h);
    for (const l of lines) { const p = document.createElement('p'); p.className = l.used ? 'on' : 'off'; p.textContent = (l.used ? '✓ ' : '• ') + T(l.key); el.appendChild(p); }
    el.classList.add('show'); useShown = true; logEv('bygg', logUse(lines)); return lines;
  }
  function useHide() { useShown = false; q('.cxuse')?.classList.remove('show'); }
  const reset = () => { hide(); useHide(); clearHold(); useAcc = createUse(); };
  return { show, hide, tick, bind, swallowClick, startRun, feed, done, useHide, reset, get kind() { return kind; }, get timed() { return until > 0; }, get useShown() { return useShown; }, get holdKind() { return holdK; } };
}
