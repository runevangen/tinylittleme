// R234: PRØV stopper når ingen del er GULV. Tydelig melding midt i byggeskjermen med knappen GJØR TIL GULV (ett trykk).
// Logikk (ren, uten DOM, testet i test_nofloor.mjs) + visning (DOM). Delt kode for Brobygger og Byggeskolen (hekter i build.js).
import { ROLE_FLOOR } from './build_roles.js';


// hvilke deler som skal bli GULV: de valgte hvis en av dem kan bytte rolle, ellers alle som kan det.
// list: [{ id, canSwitch, role }], selIds: valgte id-er. Gir id-ene (kun de som ikke alt er gulv).
export function floorTargets(list, selIds = []) {
  const can = (list || []).filter((q) => q && q.canSwitch && q.role !== ROLE_FLOOR);
  const sel = new Set(selIds || []), picked = can.filter((q) => sel.has(q.id));
  return (picked.length ? picked : can).map((q) => q.id);
}

export function nofloorCss() {
  return `#bld .nofloor{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9;display:none;width:min(86%,360px);max-height:86%;box-sizing:border-box;padding:14px 16px;border-radius:18px;border:3px solid #ffd23f;background:#101828f2;color:#fff;text-align:center;box-shadow:0 8px 30px #000a;pointer-events:auto;font:700 15px/1.3 system-ui}
#bld .nofloor.show{display:block}
#bld .nofloor p{margin:0 0 12px}
#bld .nofloor .nfrow{display:flex;gap:10px;justify-content:center}
#bld .nofloor button{flex:1 1 0;min-height:48px;border-radius:14px;border:2px solid #fff;background:#2a7f62;color:#fff;font:800 14px system-ui;padding:0 10px;touch-action:manipulation}
#bld .nofloor button.nfx{background:#26324b}`;
}
export const nofloorMarkup = () => '<div class="nofloor" role="alertdialog"><p></p><div class="nfrow"><button type="button" data-nf="fix"></button><button type="button" data-nf="close" class="nfx"></button></div></div>';

export function createNoFloor({ root, T, onFix = () => {}, onShow = () => {} }) {
  const el = root.querySelector('.nofloor'); let open = false;
  const hide = () => { if (!el) return; open = false; el.classList.remove('show'); };
  if (el) {
    const stop = (e) => { e.stopPropagation(); };
    for (const t of ['pointerdown', 'pointerup', 'click']) el.addEventListener(t, stop);
    el.querySelector('[data-nf="fix"]').addEventListener('click', () => { hide(); onFix(); });
    el.querySelector('[data-nf="close"]').addEventListener('click', hide);
  }
  function show() {
    if (!el) return false; el.querySelector('p').textContent = T('role.none'); el.querySelector('[data-nf="fix"]').textContent = T('role.makeFloor'); el.querySelector('[data-nf="close"]').textContent = T('role.close');
    open = true; el.classList.add('show'); onShow(); return true;
  }
  return { show, hide, get open() { return open; }, el };
}
