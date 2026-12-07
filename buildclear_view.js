// R239: visning av «Slett alt»: søppelbøtte-ikon (48 px) ved siden av (i)-knappen, og en liten bekreftelse. Logikk i buildclear_logic.js.
// Ligger i byggeskjermens øvre venstre hjørne (stående: til høyre for (i); liggende: til høyre for (i) mellom sidepanelene), skjult når ingenting er bygget.
import { CLEAR, clearVisible } from './buildclear_logic.js';
import { LITE } from './buildlite_logic.js';

const SAFE_T = 'max(8px,env(safe-area-inset-top))';
export const clearCss = () => `
#bld .clrbtn,#bld .clrdlg{display:none}
#bld.clr .clrbtn{display:flex;align-items:center;justify-content:center;position:absolute;z-index:8;left:calc(max(10px,env(safe-area-inset-left)) + ${LITE.iBtn + CLEAR.gap}px);top:calc(${SAFE_T} + 100px);width:${CLEAR.touch}px;height:${CLEAR.touch}px;padding:0;border-radius:50%;border:3px solid #ff8a7a;background:#141b2e;pointer-events:auto}
#bld.clr .clrbtn svg{width:26px;height:26px;display:block}
#bld.clr.sim .clrbtn,#bld.clr.clrhide .clrbtn{display:none}
#bld.clrask .clrdlg{display:flex;position:absolute;inset:0;z-index:12;align-items:center;justify-content:center;background:#0009}
#bld .clrdlg .box{width:min(320px,calc(100% - 32px));background:#17203a;border:2px solid #ff8a7a;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:12px;color:#fff;font:700 16px/1.3 system-ui;text-align:center}
#bld .clrdlg .row{display:flex;gap:10px}
#bld .clrdlg .row button{flex:1 1 0;height:52px;border-radius:14px;font:800 16px system-ui;color:#fff;border:2px solid #6ab8ff;background:#121a2ce6}
#bld .clrdlg .row button[data-clr="yes"]{background:#b23a2a;border-color:#ff9a8a}
@media (orientation:landscape) and (max-height:520px){
#bld.clr .clrbtn{left:calc(var(--bxl,80px) + 8px + ${LITE.iBtn + CLEAR.gap}px);top:8px}
}
`;
export const clearSvg = () => '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M5 7h16M10 7V4.5h6V7M7 7l1 14h10l1-14M11 11v7M15 11v7" fill="none" stroke="#ffb0a4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const clearMarkup = () => `<button class="clrbtn" type="button" data-clr="open">${clearSvg()}</button><div class="clrdlg" role="dialog"><div class="box"><div class="clrq"></div><div class="row"><button type="button" data-clr="yes"></button><button type="button" data-clr="no"></button></div></div></div>`;

// ctx: root, T, logEv, buzz, getOn(), getB(), isSim(), onClear(): boolean
export function createClear(ctx) {
  const { root, T, logEv } = ctx; let sig = '', asking = false;
  const q = (k) => root.querySelector(`[data-clr="${k}"]`);
  const built = () => { try { return ctx.hasBuilt(); } catch (e) { return false; } };
  const vis = () => clearVisible({ on: ctx.getOn(), built: built(), sim: ctx.isSim() });
  function close() { asking = false; root.classList.remove('clrask'); }
  function sync() {
    const v = vis(), s = [v, T('clr.aria'), asking].join('|'); if (s === sig) return; sig = s;
    if (!root.classList) return; root.classList.toggle('clr', !!ctx.getOn());
    root.classList.toggle('clrhide', !v);
    const b = q('open'); if (b && b.setAttribute) { b.setAttribute('aria-label', T('clr.aria')); b.setAttribute('title', T('clr.aria')); }
    const y = q('yes'), n = q('no'), qq = root.querySelector('.clrq'); if (y) y.textContent = T('clr.yes'); if (n) n.textContent = T('clr.no'); if (qq) qq.textContent = T('clr.ask');
    if (!v && asking) close();
  }
  function open() { if (!vis()) return false; asking = true; sig = ''; root.classList.add('clrask'); sync(); logEv('bygg', 'slett alt: spør'); ctx.buzz?.(8); return true; }
  function yes() { if (!asking) return false; close(); sig = ''; const ok = ctx.onClear(); sync(); return ok; }
  function no() { if (!asking) return false; close(); sig = ''; logEv('bygg', 'slett alt: avbrutt'); sync(); return true; }
  for (const [k, f] of [['open', open], ['yes', yes], ['no', no]]) { const e = q(k); if (e) { e.addEventListener('pointerdown', (ev) => ev.stopPropagation()); e.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); f(); }); } }
  return { sync, open, yes, no, close, visible: vis, asking: () => asking };
}
