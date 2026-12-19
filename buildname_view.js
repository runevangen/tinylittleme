// R241: visning av brunavnet (DOM). Navnet står i toppraden til begge byggeskjermene (buildux_view.js og buildux_classic_view.js: .bxname / .cxname) og i Bygglab-raden (.lab .nm).
// Her: bare gjør merket trykkbart (trykk åpner ⚑ MELD med navnet forhåndsutfylt) og sørger for at det aldri er mindre enn en treffflate, også liggende. Logikken står i buildname_logic.js.
export const nameCss = () => `
#bld .bux .bxname,#bld .cbx .cxname,#bld .lab .nm,#bld .blkx .blkname{pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}
/* liggende: navnet står til høyre for budsjettplaten (i høyde med den), ikke under: der ligger MALER og steg-teksten */
#bld.bux.bxland .bux .bxname{position:absolute;z-index:3;top:calc(max(6px,env(safe-area-inset-top)) + 4px);left:auto;right:calc(var(--bxr,0px) + 8px);margin:0;width:auto;max-width:128px;height:32px;display:flex;flex-direction:row;align-items:center;justify-content:flex-end;text-align:right;pointer-events:auto;background:#0b1020cc;border:1px solid #3df0b055;border-radius:10px;padding:0 6px}
#bld.cbx.cxland .cbx .cxname{position:absolute;z-index:3;top:calc(max(6px,env(safe-area-inset-top)) + 4px);left:auto;right:calc(var(--cxr,0px) + 8px);margin:0;width:auto;max-width:128px;height:32px;display:flex;flex-direction:row;align-items:center;justify-content:flex-end;text-align:right;pointer-events:auto;background:#0b1020cc;border:1px solid #ffa94055;border-radius:10px;padding:0 6px}
#bld.bux.bxland .bux .bxname b,#bld.cbx.cxland .cbx .cxname b{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:800 11px system-ui;color:#e8fff6;text-shadow:none}
/* R322: BETA 1/BETA 2 har lengre navn (med dato) i den klassiske skjermen: liggende på to linjer i stedet for … , aldri kuttet midt i et ord */
#bld .bux .bxname i small{font:700 11px system-ui;letter-spacing:0;color:#bfe9ff;margin-left:4px}
#bld.bux.bxland .bxplate .bxpbeta{color:#bfe9ff;font:800 12px system-ui;white-space:nowrap}#bld.bux.bxland .bxplate .bxpbeta:empty{display:none}
#bld.cbx.cxland .cbx .cxname.beta{max-width:150px}
#bld.cbx.cxland .cbx .cxname.beta b{white-space:normal;text-overflow:clip;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;font:800 10.5px/1.08 system-ui}
`;
export function nameBind(root, onTap) {
  root.addEventListener('click', (e) => { if (e.target.closest?.('.bxname,.cxname,.lab .nm,.blkname')) onTap(); });
}
