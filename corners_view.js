// R221: visning av hjørneknappene. R281: gjelder bare liggende; stående bunn eies av buildbot_view.js. Den eksisterende zoomgruppa (.zoom), ANGRE (.bxundo) og PRØV (.bxgo) flyttes med CSS til faste hjørner; RUTENETT er eneste nye knapp.
// Stående: zoom nede til venstre, RUTENETT, ANGRE og PRØV i en kolonne nede til høyre, rett over materialraden. Liggende: sidepanelene har allerede ANGRE og PRØV i hjørnene;
// zoom og RUTENETT ligger i hjørnene av byggeområdet mellom panelene. Delt kode: Brobygger og Byggeskolen bruker samme skjerm (buildux_view.js).
import { CORNER, cornerReserve, cornersOn, gridAction, gridState, gridLabelKey, gridLog } from './corners_logic.js';

const SAFE_B = 'max(8px,env(safe-area-inset-bottom))';
export const cornersCss = () => `
#bld .cnrgrid{display:none}
@media (orientation:landscape) and (max-height:520px){
#bld.bux.cnr{--cnb:calc(${SAFE_B} + 4px)}
#bld.bux.cnr .zoom{display:flex!important;flex-direction:row;gap:8px;left:calc(var(--bxl,80px) + 8px);right:auto;top:auto;bottom:var(--cnb);z-index:3}
#bld.bux.cnr .zoom button{width:${CORNER.touch}px;height:${CORNER.touch}px;border-radius:50%;font-size:22px}
#bld.bux.cnr .zoom button[data-z="fit"]{font-size:18px}
#bld.bux.cnr.sim .zoom{display:none!important}
#bld.bux.cnr .cnrgrid{display:flex;align-items:center;justify-content:center;position:absolute;z-index:3;right:calc(var(--bxr,80px) + 8px);bottom:var(--cnb);width:${CORNER.touch}px;height:${CORNER.touch}px;min-width:${CORNER.touch}px;flex:none;padding:0;border-radius:50%;font:800 11px/1.05 system-ui;white-space:pre-line;text-align:center;border-color:#6ab8ff;color:#cfe8ff}
#bld.bux.cnr .cnrgrid.on{background:#2b3552;border-color:#ffd23f;color:#ffe9a8}
#bld.bux.cnr.sim .cnrgrid{display:none}
#bld.bux.cnr .bxsheet [data-bx="dots"]{display:none}   /* RUTENETT ligger i hjørnet: ikke to knapper for det samme */
}
`;   // R281: stående bunn eies av buildbot_view.js (RUTENETT ligger da i ⋯); her står bare liggende
export const cornersMarkup = () => '<button class="cnrgrid" data-cn="grid"></button>';

export function createCorners(ctx) {   // ctx: root, T, logEv, buzz, getSetting, buxOn, gridOn, getDots, setDots, getSnap, toggleSnap, isSim, lang
  const { root, T, logEv } = ctx; let sig = '';
  const btn = () => root.querySelector('[data-cn="grid"]');
  const layoutOk = () => !(innerHeight <= 520 && innerWidth > innerHeight) || root.classList.contains('bxland');   // liggende uten sidepaneler (R93 av): dagens plassering
  const on = () => cornersOn(ctx.getSetting(), ctx.buxOn()) && layoutOk();
  const state = () => gridState({ gridOn: ctx.gridOn(), dots: ctx.getDots(), snap: ctx.getSnap() });
  function sync() {
    const want = on(); const s = [want, want && state(), ctx.lang?.(), ctx.gridOn(), innerWidth > innerHeight].join('|');
    if (s === sig) return; const was = sig.startsWith('true'); sig = s;
    root.classList.toggle('cnr', want);
    const b = btn(); if (!b) return;
    if (want) { const st = state(); b.textContent = T(gridLabelKey(st)); b.setAttribute('aria-label', T('cnr.gridAria')); b.setAttribute('aria-pressed', st ? 'true' : 'false'); b.classList.toggle('on', st); }
    if (want && !was) logEv('byggux', `hjørneknapper på (${ctx.isLand?.() ? 'liggende' : 'stående'})`);
  }
  function press() {
    if (!on() || ctx.isSim()) return false;
    const a = gridAction({ gridOn: ctx.gridOn() });
    if (a === 'dots') ctx.setDots(!ctx.getDots()); else ctx.toggleSnap();
    sig = ''; sync(); logEv('byggux', gridLog(a, state())); ctx.buzz?.(5); return true;
  }
  const b0 = btn(); if (b0) b0.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); press(); });
  const reserve = () => cornerReserve(innerWidth > innerHeight);   // plass nederst som byggeområdet ikke bruker, så knappene aldri ligger over noder
  return { sync, press, on, want: () => cornersOn(ctx.getSetting(), ctx.buxOn()), state, reserve };
}
