// R230: (i)-knapp + boble for «Største belastning» (logikk i peakinfo_logic.js). Knappen står nede til venstre stående (samme plass som zoom, som er skjult etter PRØV) og øverst til venstre i byggeområdet liggende (ingen overlapp med fargeskalaen),
// boblen åpnes oppover fra knappen og lukkes ved nytt trykk eller trykk utenfor. Delt kode: Brobygger og Byggeskolen bruker samme byggeskjerm.
import { PK, pkShown, pkInit, pkNext, pkLog } from './peakinfo_logic.js';

const SAFE_B = 'max(8px,env(safe-area-inset-bottom))';
export const peakInfoCss = () => `
#bld .pkinfo,#bld .pkbub{display:none;position:absolute;z-index:6}
#bld .pkinfo.on{display:flex;align-items:center;justify-content:center;left:max(10px,env(safe-area-inset-left));bottom:calc(${SAFE_B} + 108px);width:${PK.touch}px;height:${PK.touch}px;border-radius:50%;border:3px solid #ffd23f;background:#141b2e;color:#ffe9a8;font:800 22px/1 Georgia,serif;font-style:italic;padding:0;touch-action:manipulation}
#bld .pkinfo.open{background:#2b3552}
#bld:has(.pkinfo.on) .hint{padding-left:calc(max(10px,env(safe-area-inset-left)) + ${PK.touch + 8}px);padding-right:calc(max(10px,env(safe-area-inset-right)) + ${PK.touch + 8}px)}   /* R288 (fra Rune): linja øverst starter ikke bak (i); like mye luft på begge sider så den står midt på */
#bld .pkbub.on{display:block;left:max(10px,env(safe-area-inset-left));bottom:calc(${SAFE_B} + 108px + ${PK.touch + 8}px);max-width:min(300px,calc(100vw - 24px));padding:10px 12px;border-radius:12px;border:2px solid #ffd23f;background:rgba(14,20,36,.96);color:#ffe9a8;font:700 14px/1.3 system-ui}
@media (orientation:landscape) and (max-height:520px){
#bld .pkinfo.on{left:calc(var(--bxl,80px) + 8px);bottom:auto;top:8px}
#bld .pkbub.on{left:calc(var(--bxl,80px) + 8px);bottom:auto;top:${PK.touch + 16}px;max-width:220px;font-size:13px}
}
`;

export function createPeakInfo({ root, T, logEv, buzz }) {
  let s = pkInit(), shown = false, loggedShown = false;
  const btn = document.createElement('button'); btn.className = 'pkinfo'; btn.textContent = 'i'; btn.setAttribute?.('aria-label', T('pk.aria')); btn.setAttribute?.('aria-expanded', 'false');
  const bub = document.createElement('div'); bub.className = 'pkbub'; bub.setAttribute?.('role', 'status');
  root.appendChild(btn); root.appendChild(bub);
  const paint = () => {
    btn.classList?.toggle('on', shown); btn.classList?.toggle('open', shown && s.open); bub.classList?.toggle('on', shown && s.open);
    btn.setAttribute?.('aria-expanded', shown && s.open ? 'true' : 'false'); btn.setAttribute?.('aria-label', T('pk.aria')); bub.textContent = s.text;
  };
  const set = (n) => { if (n === s) return; const was = s.open; s = n; if (s.open !== was) logEv('bygg', pkLog(s.open, s.text)); paint(); };
  btn.addEventListener?.('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (!shown) return; set(pkNext(s, { type: 'toggle' })); buzz?.(5); });
  document.addEventListener?.('pointerdown', (e) => { if (s.open && e.target !== btn && e.target !== bub) set(pkNext(s, { type: 'outside' })); }, true);
  // kalles fra tegnesløyfa: done = prøven er ferdig, text = belastningsteksten ('' når ingen)
  function sync({ done, enabled, text }) {
    const want = pkShown({ done, enabled, text });
    if (want) { set(pkNext(s, { type: 'text', text })); if (!loggedShown) { loggedShown = true; logEv('bygg', '(i)-knapp for største belastning vist'); } }
    else { if (s.text) set(pkInit()); loggedShown = false; }
    if (want !== shown) { shown = want; paint(); }
  }
  return { sync, get open() { return s.open; }, get shown() { return shown; }, press: () => { if (shown) set(pkNext(s, { type: 'toggle' })); }, el: btn, bubble: bub };
}
