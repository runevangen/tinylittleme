// R280: «Én rad» nederst i byggeskjermen (stående). Kladden ble valgt av Rune (Forslag 1).
// Nederst står bare: kostnadslinjen (tekst, strek og valgt materiale) og ÉN rad med materialene, ↶ og PRØV.
// Zoom-knappene, RUTENETT-hjørneknappen og merkelappen for byggefysikken tas bort fra bunnen: zoom med to fingre og dobbelttrykk (tilpass),
// RUTENETT ligger i ⋯-menyen. Når en stav er valgt, bytter valglinjen (R276) ut materialraden på samme plass (ingen ekstra rad).
// Under prøven står SAKTE, PAUSE og STOPP på den samme raden. Knappene er de samme som før (buildux_view.js, corners_view.js, selbar_view.js):
// denne modulen bare flytter dem med CSS. Liggende er uendret. Delt kode (R101): gjelder broene og Byggeskolen likt.
export const ONEROW = { row: 56, cost: 22, gap: 6, go: 96, undo: 52, pad: 10 };
// plass (px) nederst som byggeområdet ikke bruker: kostnadslinje + rad + luft (før: 188 / hjørnekolonnen 196)
export const onerowReserve = () => ONEROW.cost + ONEROW.gap + ONEROW.row + 8 + 14;
// skal raden brukes? valget, hjørneknappene (den nye skjermen) og stående skjerm uten sidepaneler
export const onerowOn = ({ setting, cnr, land, sidePanels }) => setting !== false && !!cnr && !land && !sidePanels;

const S = '#bld.bux.cnr.onerow:not(.bxland)', SAFE_B = 'max(8px,env(safe-area-inset-bottom))', R = 'max(10px,env(safe-area-inset-right))', L = 'max(10px,env(safe-area-inset-left))';
export const onerowCss = () => `
${S} .zoom,${S} .cnrgrid,${S} .bfam{display:none!important}
#bld.bux.cnr.onerow .bxsheet [data-bx="dots"]{display:block}
${S} .bux .bxbot{left:${L};right:${R};padding:0;gap:${ONEROW.gap}px;bottom:${SAFE_B}}
${S} .bux .bxcost{justify-content:flex-start;gap:8px;height:${ONEROW.cost}px}
${S} .bux .bxcost .bxbar{flex:1 1 auto;height:6px}
${S} .bux .bxcost .ormat{flex:0 1 auto;color:#ffd9a0;font:700 12px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S}.selbar .bux .bxcost .ormat,${S}.sim .bux .bxcost .ormat{display:none}
${S} .bux .bxrow.mats{justify-content:flex-start;align-items:center;gap:8px;height:${ONEROW.row}px;padding-right:${ONEROW.go + ONEROW.undo + 16}px}
${S} .bux .bxmat{flex:0 1 54px;width:auto;min-width:44px}
${S} .bux .bxmat button{width:100%;height:auto;aspect-ratio:1;min-width:44px;max-width:54px}
${S} .bux .bxmat em{display:none}
${S} .bux .bxundo{position:fixed;right:calc(${R} + ${ONEROW.go + 8}px);bottom:calc(${SAFE_B} + ${(ONEROW.row - ONEROW.undo) / 2}px);width:${ONEROW.undo}px;height:${ONEROW.undo}px;min-width:${ONEROW.undo}px}
${S} .bux .bxgo{position:fixed;right:${R};bottom:${SAFE_B};width:${ONEROW.go}px;flex-direction:row;gap:6px}
${S} .bux .bxgo button.try{width:${ONEROW.go}px;height:${ONEROW.row}px;border-radius:16px;font-size:16px;flex-direction:row;gap:4px}
${S}.sim .bux .bxgo{left:${L};width:auto}
${S}.sim .bux .bxgo button,${S}.sim .bux .bxgo button.bxsp{flex:1 1 0;width:auto;height:52px;border-radius:16px;font-size:14px}
${S}.selbar .bux .bxrow.mats,${S}.selbar .bux .bxundo{visibility:hidden}
${S}.sim .bux .bxrow.mats{display:flex!important;visibility:hidden}   /* raden holder plassen under prøven, så kostnadslinjen står over SAKTE/PAUSE/STOPP */
`;

export function createOneRow({ root, getSetting }) {
  let was = null, matSig = '';
  const q = (s) => root.querySelector(s);
  const want = () => onerowOn({ setting: getSetting(), cnr: root.classList.contains('cnr') && root.classList.contains('bux'), land: innerWidth > innerHeight, sidePanels: root.classList.contains('bxland') });
  function sync() {
    const on = want(); if (on !== was) { was = on; root.classList.toggle('onerow', on); }
    if (!on) return;
    const c = q('.bux .bxcost'); if (!c) return; let m = c.querySelector('.ormat'); if (!m) { m = document.createElement('span'); m.className = 'ormat'; c.insertBefore(m, c.querySelector('.sbtxt')); }
    const b = q('.bux .bxmat button.on'), em = b && b.parentNode.querySelector('em'), name = b && b.querySelector('b'), t = [name?.textContent || '', (em?.textContent || '').split('\n').pop()].filter(Boolean).join(' ').trim();
    if (t !== matSig) { matSig = t; m.textContent = t; }
  }
  return { sync, get on() { return !!was; }, reserve: onerowReserve };
}
