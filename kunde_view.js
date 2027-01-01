// R454: snakkeboblen til roboten (kunde_logic.js). Står øverst, der hjelpelinja ellers er, så den ikke dekker broen; spissen peker mot roboten. Tar aldri imot trykk.
const SAFE_T = 'max(8px,env(safe-area-inset-top))';
export const kundeCss = () => `
#bld .kunde{display:none;position:absolute;z-index:5;left:calc(max(10px,env(safe-area-inset-left)) + 56px);right:max(12px,env(safe-area-inset-right));top:calc(${SAFE_T} + 51px);pointer-events:none}
#bld .kunde.on{display:block}
#bld .kunde p{margin:0 0 0 auto;width:fit-content;max-width:290px;box-sizing:border-box;padding:6px 12px;border-radius:14px;background:#fff;color:#0b1020;font:700 15px/1.3 system-ui;box-shadow:0 3px 10px #0006}
#bld .kunde i{position:absolute;top:100%;margin-top:-1px;width:0;height:0;border:9px solid transparent;border-top:12px solid #fff;border-bottom:0;transform:translateX(-50%)}
@media (prefers-reduced-motion:no-preference){#bld .kunde.on{animation:kundein .22s ease-out}}
@keyframes kundein{from{transform:translateY(8px) scale(.96);opacity:0}}
@media (orientation:landscape) and (max-height:520px){#bld .kunde{left:auto;right:calc(var(--bxr,80px) + 8px);top:54px;width:min(290px,42vw)}   /* under prislinja */#bld .kunde p{font-size:14px;padding:6px 10px}}
`;
export function createKundeView({ root }) {
  const el = document.createElement('div'); el.className = 'kunde'; el.setAttribute?.('role', 'status');
  const p = document.createElement('p'), tip = document.createElement('i'); el.appendChild(p); el.appendChild(tip); root.appendChild(el);
  let now = '', tx = null;
  // text: '' skjuler. x: roboten på skjermen (px)
  function show(text, x = null) {
    if (text !== now) { now = text; p.textContent = text; el.classList?.toggle('on', !!text); tx = null; }
    if (!text || x === null) return; const r = el.getBoundingClientRect?.(), b = p.getBoundingClientRect?.(); if (!r || !b || !b.width) return;
    const t = Math.round(Math.max(b.left + 18, Math.min(b.right - 18, x)) - r.left); if (t !== tx) { tx = t; tip.style.left = t + 'px'; }
  }
  return { show, get text() { return now; }, el };
}
