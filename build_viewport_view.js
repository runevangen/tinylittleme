// R231: DOM-koblingen for build_viewport_logic.js: plasserer #bld mot synlig viewport, retter scroll, diagnostiserer og justerer trykk.
// Delt kode for Brobygger og Byggeskolen (hekter i build.js).
import { vpBox, isSkewed, boxSig, boxCss, nearMiss, missLine, edgeDist, trigLine, adjustOn, adjustY, normAdj, createDiag } from './build_viewport_logic.js';

export function createViewportGuard({ root, getAdj = () => 0, logEv = () => {}, isActive = () => true }) {
  const diag = createDiag(); let box = vpBox({ w: 0, h: 0 }, null), sig = '', logged = '', on = false, redirect = null, swallow = 0;
  const vvO = () => (typeof visualViewport !== 'undefined' ? visualViewport : null);
  const env = () => { const v = vvO() || {}; return { ih: innerHeight, vh: Math.round(v.height || 0), vt: Math.round(v.offsetTop || 0), vp: Math.round(v.pageTop || 0), sy: Math.round(scrollY || 0), sh: (typeof screen !== 'undefined' && screen.height) || 0 }; };
  function sync() {
    if (typeof scrollY !== 'undefined' && (scrollY || scrollX)) { try { scrollTo(0, 0); } catch { /* R231 */ } }
    box = vpBox({ w: innerWidth, h: innerHeight }, vvO());
    const s = boxSig(box); if (s !== sig) { sig = s; root.style.cssText += ';' + boxCss(box); }
    if (isSkewed(box) && s !== logged) { logged = s; const e = env(); logEv('bygg', `synlig viewport avviker: innerHeight=${e.ih} vv.h=${e.vh} offsetTop=${e.vt} pageTop=${e.vp} scrollY=${e.sy} screen.h=${e.sh}`); }
    return box;
  }
  const hook = () => { if (on) sync(); };
  function attach() { if (on) return; on = true; sig = ''; const v = vvO(); v?.addEventListener('resize', hook); v?.addEventListener('scroll', hook); addEventListener('resize', hook); addEventListener('orientationchange', hook); addEventListener('scroll', hook); sync(); }
  function detach() { if (!on) return; on = false; const v = vvO(); v?.removeEventListener('resize', hook); v?.removeEventListener('scroll', hook); removeEventListener('resize', hook); removeEventListener('orientationchange', hook); removeEventListener('scroll', hook); root.style.top = root.style.left = root.style.width = root.style.height = root.style.right = root.style.bottom = ''; sig = ''; }
  const rects = () => { const o = root.getBoundingClientRect(), out = []; root.querySelectorAll('button').forEach((b) => { if (!b.offsetWidth || !b.offsetHeight) return; const r = b.getBoundingClientRect(); out.push({ x: r.left, y: r.top, w: r.width, h: r.height, id: b.dataset?.k || b.dataset?.cn || b.dataset?.bx || b.id || b.className || 'knapp' }); }); void o; return out; };
  // Capture-lytter: diagnose, og justert trykk mot knapper (pointerdown flyttes til knappen under det justerte punktet, klikk ved pointerup).
  function onDown(e) {
    if (!on || !e.isTrusted || !isActive() || e.pointerType === 'mouse') return;
    diag.tap(); const hitBtn = e.target.closest?.('button');
    if (!hitBtn) { const m = nearMiss(e.clientX, e.clientY, rects()); if (m) { const ev = env(); if (diag.miss(m, ev)) logEv('bygg', missLine(m, ev)); } }
    const adj = getAdj(), idOf = (x) => x.dataset?.k || x.dataset?.cn || x.dataset?.bx || x.dataset?.a || x.id || 'knapp';
    if (hitBtn && root.contains(hitBtn)) { const dy = edgeDist(e.clientY, hitBtn.getBoundingClientRect()); if (dy !== 0) logEv('bygg', trigLine(idOf(hitBtn), dy, adj)); }   // R234: trykket ble tatt av en knapp utenfor dens tegnede kant
    if (!adjustOn(adj, e.pointerType)) return;
    const el = document.elementFromPoint(e.clientX, adjustY(e.clientY, adj)), b = el && el.closest?.('button');
    if (!b || b === hitBtn || !root.contains(b)) return;
    e.stopPropagation(); e.preventDefault(); redirect = { b, id: e.pointerId };
    b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: e.pointerId, pointerType: e.pointerType, clientX: e.clientX, clientY: e.clientY }));
    logEv('bygg', `trykkjustering ${normAdj(adj)} px: trykk flyttet til ${b.dataset?.k || b.dataset?.cn || b.id || 'knapp'}`); logEv('bygg', trigLine(idOf(b), edgeDist(e.clientY, b.getBoundingClientRect()), adj));
  }
  function onUp(e) {
    if (!redirect || e.pointerId !== redirect.id) return; const b = redirect.b; redirect = null;
    if (e.type === 'pointerup' && b.isConnected && !b.disabled) { swallow = performance.now(); b.click(); }
  }
  root.addEventListener('pointerdown', onDown, true);
  root.addEventListener('pointerup', onUp, true); root.addEventListener('pointercancel', onUp, true);
  root.addEventListener('click', (e) => { if (swallow && e.isTrusted && performance.now() - swallow < 900) { swallow = 0; e.stopPropagation(); e.preventDefault(); } }, true);   // det opprinnelige klikket (på feil element) svelges
  return { sync, attach, detach, box: () => box, adjY: (e) => (adjustOn(getAdj(), e.pointerType) ? normAdj(getAdj()) : 0), diag, line: () => diag.line(getAdj(), box), env };
}
