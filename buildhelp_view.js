// R142: hjelpelinjen i byggeskjermen (logikk i buildhelp_logic.js): hint etter 3 feilforsøk, knappen VIS MEG etter 5. Ligger øverst, over bygget, og tar ikke plass fra PRØV-raden.
// Stående og liggende (iPhone): full bredde med luft til sidepanelene. Ingen taster nevnes.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const bhCss = () => `
#bld .bhelp{display:none;position:absolute;z-index:6;left:10px;right:10px;top:calc(max(8px,env(safe-area-inset-top)) + 64px);box-sizing:border-box;padding:7px 10px;border-radius:14px;background:#0b1020;border:2px solid #ffd23f;color:#fff6d0;font:700 14px/1.25 system-ui;text-align:center;flex-direction:column;align-items:center;gap:6px;pointer-events:none;box-shadow:0 4px 14px #0007}

#bld .bhelp button{pointer-events:auto;min-height:44px;padding:0 16px;border-radius:14px;border:3px solid #3df0b0;background:#2a7f62;color:#fff;font:800 16px/1.1 system-ui;margin:0}
#bld .bhelp.on{display:flex}
#bld.sim .bhelp{display:none}

@media (orientation:landscape){#bld .bhelp{left:calc(env(safe-area-inset-left) + 96px);right:96px;top:max(8px,env(safe-area-inset-top));padding:5px 8px;font-size:13px;flex-direction:row;justify-content:center}#bld .bhelp button{min-height:40px;padding:0 12px;font-size:14px;white-space:nowrap}}
/* R313: med det nye skallet (broer: .bux, klassiske steder: .cbx) ligger (i), søppelbøtta, ⚙ og MALER øverst: hjelpen legges som én rad under dem (stående)
   og nede mellom zoom-knappene og PRØV (liggende), så den ikke dekker knapper, stedsnavnet eller hjelpelinja. Sjekkes av tools/layout_check.cjs (Hyllebroen, runde 2 og Vippe). */
#bld.bux .bhelp,#bld.cbx .bhelp{top:calc(max(8px,env(safe-area-inset-top)) + 200px);bottom:auto;flex-direction:row;align-items:center;justify-content:center;gap:10px;padding:5px 8px;font-size:13px;text-align:left}
#bld.bux .bhelp button,#bld.cbx .bhelp button{min-height:44px;padding:0 12px;font-size:15px;white-space:nowrap;flex:0 0 auto}
@media (orientation:landscape){#bld.bux .bhelp,#bld.cbx .bhelp{top:auto;bottom:max(8px,env(safe-area-inset-bottom));left:calc(env(safe-area-inset-left) + 250px);right:calc(env(safe-area-inset-right) + 90px)}#bld.bux .bhelp button,#bld.cbx .bhelp button{min-height:40px;font-size:14px}
  #bld.cbx .bhelp{top:calc(max(8px,env(safe-area-inset-top)) + 104px);bottom:auto;left:auto;right:calc(env(safe-area-inset-right) + 88px);width:170px;flex-direction:column;gap:6px;text-align:center;font-size:12px}}   /* klassisk liggende: delebrettet ligger nede, så hjelpen står til høyre for byggefeltet */
`;

// ctx: root, T, logEv, state() -> { level (0-2), text, show (bool: knappen) }, onShow() -> bool
export function createBuildHelp(ctx) {
  const { root, T } = ctx, el = document.createElement('div'); el.className = 'bhelp'; el.setAttribute?.('role', 'status');
  root.appendChild?.(el); let sig = '';
  el.addEventListener?.('click', (e) => { const b = e.target.closest && e.target.closest('[data-bh="show"]'); if (b) { e.stopPropagation(); ctx.onShow(); } });
  function sync() {
    const s = ctx.state(), k = s && s.level > 0 ? `${s.level}|${s.text}|${s.show}` : '';
    if (k === sig) return; sig = k;
    if (!k) { el.classList.remove('on'); el.innerHTML = ''; return; }
    el.innerHTML = `<span>${esc(s.text)}</span>${s.show ? `<button type="button" data-bh="show">${esc(T('bh.show'))}</button>` : ''}`; el.classList.add('on');
  }
  return { sync, reset() { sig = ''; el.classList.remove('on'); el.innerHTML = ''; }, get el() { return el; }, get shown() { return el.classList.contains('on'); } };
}
