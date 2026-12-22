// R247: familiemodus i byggeskjermen (visning; logikken står i build_family.js). Et lite, diskret merke som sier hvilken byggefysikk som gjelder på stedet («Familie» / «Ingeniør»).
// Delt kode: Brobygger og Byggeskolen bruker samme byggeskjerm (R101), så merket følger med overalt; hvilken modus som gjelder avgjøres av famModeFor(site).
const SAFE_B = 'max(8px,env(safe-area-inset-bottom))';
export const famCss = () => `
#bld .bfam{display:none;position:absolute;z-index:5;right:max(10px,env(safe-area-inset-right));bottom:calc(${SAFE_B} + 86px);padding:2px 8px;border-radius:9px;border:1px solid rgba(255,233,168,.35);background:rgba(14,20,36,.72);color:rgba(255,233,168,.85);font:700 10px/1.4 system-ui;letter-spacing:.3px;pointer-events:none;white-space:nowrap}
#bld .bfam.on{display:block}
#bld .bfam.on.hid{display:none}
#bld .bfam.ing{border-color:rgba(160,190,230,.4);color:rgba(190,210,240,.85)}
@media (orientation:landscape) and (max-height:520px){#bld .bfam{bottom:calc(${SAFE_B} + 2px);right:calc(max(10px,env(safe-area-inset-right)) + 104px)}}
@media (orientation:portrait){#bld.famres .hint{margin-left:64px;max-width:calc(100% - 76px)}}
`;
export function createFamBadge({ root, T, logEv }) {
  const el = document.createElement('div'); el.className = 'bfam'; el.setAttribute?.('role', 'note'); root.appendChild(el);
  let cur = null;
  // mode: 'familie' | 'ingenior' | null (skjult). Skriver bare når noe endres.
  function sync(mode, siteId = '', hide = false, res = false) {
    el.classList?.toggle('hid', !!hide); root.classList?.toggle('famres', !!res);   // famres: resultatlinja er lengre i Familie, så den viker for (i)-knappen (stående)   // skjult mens resultatkortet ligger der (da står modusen bak (i)-knappen)
    const key = mode ? mode + '|' + siteId : null; if (key === cur) return; const was = cur ? cur.split('|')[0] : null; cur = key;
    el.classList?.toggle('on', !!mode); el.classList?.toggle('ing', mode === 'ingenior');
    if (mode) { el.textContent = T('fam.badge.' + mode); el.setAttribute?.('aria-label', `${T('fam.badgeAria')}: ${T('fam.badge.' + mode)}`); if (was !== mode) logEv?.('bygg', `byggefysikk vist: ${mode}${siteId ? ' (' + siteId + ')' : ''}`); }
  }
  return { sync, el, get mode() { return cur ? cur.split('|')[0] : null; } };
}
