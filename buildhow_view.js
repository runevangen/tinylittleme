// R202: «vis meg hvordan» (visning). Et lite eksempel første gang en fest velges (og på lang trykk på delknappen), og en kort steg-linje øverst i byggeområdet som sier hva neste trykk er.
// Logikken (nivåer, steg, eksempel som tall) ligger i buildhow_logic.js. Brukes av begge byggeskjermene (klassisk og rutenett), så Brobygger og Byggeskolen får det likt (R101).
import { howExample, howSteps, HOW_KINDS, SEEN_KEY, seenRead, seenAdd, exampleDue, HOLD_OK, classicStep, gridStep, stepKey, cantKey, egKey, whyKey, glowIds, FAIL_S, howScene, AW, AH, logExample, logStep } from './buildhow_logic.js';
import { drawPrims } from './buildinfo_view.js';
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
#bld .bhcard span{display:block;font:600 12.5px/1.3 system-ui;color:#dbe7ff}
#bld .bhcard button{flex:1 1 100%;min-height:48px;border-radius:12px;border:2px solid var(--pc,#ffd23f);background:#16213a;color:#fff;font:800 15px system-ui;touch-action:manipulation;position:relative;height:auto;min-width:0;box-sizing:border-box}
#bld.sim .bhstep,#bld.sim .bhcard{display:none!important}
#bld.cbx.cxland .bhstep,#bld.bux.bxland .bhstep{top:calc(${SAFE_T} + 40px)}
#bld.cbx.cxland .bhcard,#bld.bux.bxland .bhcard{top:calc(${SAFE_T} + 84px)}
`;

export function createHow(ctx) {
  const { root, T, logEv } = ctx;
  let step = null, card = null, sigS = '', kindShown = null, lastDraw = -1, justLinked = false, failUntil = 0, failWhy = '', logged = '', seenMem = [], gridDone = '';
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
    if (ctx.isSim?.() || !exampleDue({ mode: mode(), seen: readSeen(), kind, allowed: ctx.allowed })) return false;
    return showCard(kind, 'første gang');
  }
  // lang trykk på delknappen henter eksempelet fram igjen (nivå Nybegynner)
  const holdOk = (kind) => HOLD_OK(mode(), kind) && (!ctx.allowed || ctx.allowed(kind));
  function hold(kind) { if (!holdOk(kind) || ctx.isSim?.()) return false; return showCard(kind, 'lang trykk'); }
  const linked = () => { justLinked = true; };
  const failed = (why) => { failUntil = now() + FAIL_S; failWhy = why || 'far'; };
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
    if (screen === 'classic') {
      const tool = ctx.getTool?.() || null, from = ctx.getLinkFrom?.() || null; if (from) justLinked = false; if (!tool) justLinked = false;
      s = classicStep({ tool, linkFrom: from, parts: b ? b.placed.length : 0, justLinked, sim }); name = tool ? T('build.tool.' + tool) : '';
      kindShown = tool;
    } else { s = gridStep({ rods: b?.rg ? b.rg.rods.filter((r) => !r.deck).length : 0, dragging: !!ctx.isDragging?.(), sim }); kindShown = 'rod'; }
    const g = screen === 'classic' ? ctx.getGhost?.() : null;
    const cant = s && ((g && g.show && !g.ok) ? whyKey(g.why) : now() < failUntil ? whyKey(failWhy) : null);
    const text = !howSteps(m) || !s ? '' : cant ? T(cantKey(), { why: T(cant) }) : T(stepKey(s), { name });
    const sig = `${text}|${cant ? 1 : 0}`;
    if (sig !== sigS) {
      sigS = sig; mk(); el.step.textContent = text; el.step.classList.toggle('cant', !!cant); root.classList.toggle('bh-step', !!text);
      const key = `${kindShown} ${s}${cant ? ' kan ikke' : ''}`; if (text && key !== logged) { logged = key; logEv('bygg', logStep(kindShown, s + (cant ? ' (kan ikke festes)' : ''))); }
      if (!text) logged = '';
    }
    step = text ? s : null;
    if (card && !howExample(m)) hideCard();
    if (card) tickCard(now());
  }
  // lyser neste riktige sted (pulserende ring) i klassisk skjerm. Kalles fra tegningen i buildux_classic_view.js.
  function draw(g2, sx, tNow, spec) {
    if (!howSteps(mode()) || !step || (step !== 'pick1' && step !== 'pick2')) return;
    const b = B(); if (!b) return;
    const ids = new Set(glowIds({ step, placed: b.placed, linkFrom: ctx.getLinkFrom?.() || null }));
    const pts = b.placed.filter((p) => ids.has(p.id)).map((p) => { const s = sx(p.u, p.v); return { x: s.x, y: s.y, near: false }; });
    const sp = spec && spec.glow !== 'off' ? { ...spec, dim: false, say: false } : { glow: 'soft', dim: false, say: false };
    drawGlow(g2, pts, tNow, sp, {});
  }
  const reset = () => { hideCard(); root.classList.remove('bh-step'); sigS = ''; step = null; justLinked = false; failUntil = 0; logged = ''; gridDone = ''; };
  return { frame, draw, pick, hold, holdOk, linked, failed, reset, hideCard, get step() { return step; }, get card() { return card; }, get kinds() { return HOW_KINDS; } };
}
