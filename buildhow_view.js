// R202: «vis meg hvordan» (visning). Et lite eksempel første gang en fest velges (og på lang trykk på delknappen), og en kort steg-linje øverst i byggeområdet som sier hva neste trykk er.
// Logikken (nivåer, steg, eksempel som tall) ligger i buildhow_logic.js. Brukes av begge byggeskjermene (klassisk og rutenett), så Brobygger og Byggeskolen får det likt (R101).
import { isCalmText } from './calmtext_logic.js';   // R419: eksempelkortet kommer ikke av seg selv (hold inne delknappen)
import { howExample, howSteps, HOW_KINDS, SEEN_KEY, seenRead, seenAdd, exampleDue, HOLD_OK, gridStep, stepKey, egKey, howScene, AW, AH, logExample, logStep } from './buildhow_logic.js';
import { setClass } from './dom_write.js';   // R334: DOM bare når noe er endret
import { drawGlow } from './buildguide_view.js';
import { PART_INFO } from './buildinfo_logic.js';

const SAFE_T = 'max(8px,env(safe-area-inset-top))';
export const howCss = () => `
#bld .bhstep,#bld .bhcard{display:none;position:absolute;z-index:5;box-sizing:border-box;font-family:system-ui;left:var(--cxl,0);right:var(--cxr,0);margin:0 auto;width:min(340px,calc(100% - var(--cxl,0px) - var(--cxr,0px) - 16px))}
#bld .bhstep{top:calc(${SAFE_T} + 62px);padding:5px 12px;border-radius:14px;background:#0b1020ee;border:2px solid #ffd23f;color:#fff;font:800 14px/1.25 system-ui;text-align:center;pointer-events:none}
#bld.bh-step .bhstep{display:block}
#bld .bhstep.cant{border-color:#ff6a5a;color:#ffd0c8}
#bld .bhcard{z-index:7;top:calc(${SAFE_T} + 104px);padding:8px 10px;border-radius:16px;background:#0b1020f4;border:2px solid var(--pc,#ffd23f);color:#fff;gap:10px;align-items:center;flex-wrap:wrap}
#bld.bh-card .bhcard{display:flex}
#bld .bhcard canvas{position:static;inset:auto;flex:0 0 120px;width:120px;height:60px;border-radius:8px;background:#16213a;touch-action:auto}
#bld .bhcard .bht{flex:1 1 130px;min-width:0}
#bld .bhcard b{display:block;font:800 14px system-ui;color:var(--pc,#ffd23f);margin-bottom:2px}
#bld .bhcard span{display:block;font:600 13px/1.3 system-ui;color:#dbe7ff}
#bld .bhcard button{flex:1 1 100%;min-height:48px;border-radius:12px;border:2px solid var(--pc,#ffd23f);background:#16213a;color:#fff;font:800 15px system-ui;touch-action:manipulation;position:relative;height:auto;min-width:0;box-sizing:border-box}
#bld.sim .bhstep,#bld.sim .bhcard{display:none!important}
#bld.bux.bxland .bhstep{top:calc(${SAFE_T} + 40px)}
#bld.bux.bxland .bhcard{top:calc(${SAFE_T} + 84px)}
`;

// tegner eksempelets former (rektangler, sirkler, streker og en finger)
function drawPrims(g, list) {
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

export function createHow(ctx) {
  const { root, T, logEv } = ctx;
  let step = null, card = null, sigS = '', kindShown = null, lastDraw = -1, logged = '', seenMem = [], gridDone = '';
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  const mode = () => ctx.getMode?.() || 'steps', B = () => ctx.getB?.() || null;
  const readSeen = () => { try { return seenRead(ctx.store ? ctx.store.get(SEEN_KEY, seenMem) : seenMem); } catch { return seenMem; } };
  const markSeen = (k) => { seenMem = seenAdd(readSeen(), k); try { ctx.store?.set(SEEN_KEY, seenMem); } catch { /* lagring er valgfri */ } };
  const el = { step: null, card: null };
  function mk() {
    if (el.step || typeof document === 'undefined' || !root?.appendChild) return;
    el.step = document.createElement('div'); el.step.className = 'bhstep'; el.step.setAttribute('role', 'status'); el.step.setAttribute('aria-live', 'polite');
    el.card = document.createElement('div'); el.card.className = 'bhcard'; el.card.setAttribute('role', 'dialog');
    el.card.innerHTML = '<canvas width="240" height="120"></canvas><div class="bht"><b></b><span></span></div><button type="button" data-bh="ok"></button>';
    root.appendChild(el.step); root.appendChild(el.card);
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'wheel']) el.card.addEventListener?.(ev, (e) => e.stopPropagation());
    el.card.addEventListener?.('click', (e) => { e.stopPropagation(); if (e.target.closest?.('[data-bh="ok"]')) hideCard('forstått'); });
  }
  const q = (s) => el.card?.querySelector?.(s);
  function showCard(kind, how) {
    mk(); if (!el.card) return false;
    card = kind; lastDraw = -1;
    el.card.style.setProperty('--pc', kind === 'rod' ? '#3df0b0' : PART_INFO[kind].col);
    q('b').textContent = kind === 'rod' ? T('bhow.head.rod') : T('bi.say.' + kind); q('span').textContent = T(egKey(kind)); q('button').textContent = T('bhow.ok'); q('button').setAttribute('aria-label', T('bhow.aria'));
    root.classList.add('bh-card'); markSeen(kind); logEv('bygg', logExample(kind, how)); return true;
  }
  function hideCard(how) { if (!card) return; if (how) logEv('bygg', logExample(card, how)); card = null; root.classList.remove('bh-card'); }
  // en del er valgt: første gang vises eksempelet. true = eksempelet vises (da viser ikke R198-kortet seg også)
  function pick(kind) {
    if (isCalmText() || ctx.isSim?.() || !exampleDue({ mode: mode(), seen: readSeen(), kind, allowed: ctx.allowed })) return false;
    return showCard(kind, 'første gang');
  }
  // lang trykk på delknappen henter eksempelet fram igjen (nivå Nybegynner)
  const holdOk = (kind) => HOLD_OK(mode(), kind) && (!ctx.allowed || ctx.allowed(kind));
  function hold(kind) { if (!holdOk(kind) || ctx.isSim?.()) return false; return showCard(kind, 'lang trykk'); }
  // tegner eksempelet (ca. 20 bilder i sekundet) mens kortet er åpent
  function tickCard(t) {
    if (!card || t - lastDraw < 0.05) return; lastDraw = t;
    const cv = q('canvas'), g = cv?.getContext?.('2d'); if (!g) return;
    g.setTransform(cv.width / AW, 0, 0, cv.height / AH, 0, 0); g.clearRect(0, 0, AW, AH); g.lineCap = 'round'; g.lineJoin = 'round';
    drawPrims(g, howScene(card, t));
  }
  // kalles hver tegning
  function frame() {
    try { mk(); } catch { /* ingen DOM (tester) */ } if (!el.step) return;
    const m = mode(), screen = ctx.screen?.() || null, sim = !!ctx.isSim?.(), b = B();
    if (!screen || sim) { if (card) hideCard(); setClass(root, 'bh-step', false); step = null; sigS = ''; return; }
    // rutenett: eksempelet vises første gang skjermen åpnes uten staver (Nivå Nybegynner)
    if (screen === 'grid') { const sid = ctx.siteId?.() || ''; if (gridDone !== sid && b?.rg) { gridDone = sid; if (!b.rg.rods.some((r) => !r.deck)) pick('rod'); } }
    let s = null, name = '';
    s = gridStep({ rods: b?.rg ? b.rg.rods.filter((r) => !r.deck).length : 0, dragging: !!ctx.isDragging?.(), sim }); kindShown = 'rod';
    const text = !howSteps(m) || !s ? '' : T(stepKey(s), { name });
    const sig = text;
    if (sig !== sigS) {
      sigS = sig; mk(); el.step.textContent = text; root.classList.toggle('bh-step', !!text);
      const key = `${kindShown} ${s}`; if (text && key !== logged) { logged = key; logEv('bygg', logStep(kindShown, s)); }
      if (!text) logged = '';
    }
    step = text ? s : null;
    if (card && !howExample(m)) hideCard();
    if (card) tickCard(now());
  }
  const reset = () => { hideCard(); root.classList.remove('bh-step'); sigS = ''; step = null; logged = ''; gridDone = ''; };
  return { frame, pick, hold, holdOk, reset, hideCard, get step() { return step; }, get card() { return card; }, get kinds() { return HOW_KINDS; } };
}
