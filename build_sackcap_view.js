// R351: tekstlinja som forklarer sekkrundene (build_sackcap_logic.js). Ligger øverst i byggeskjermen (#bld), over både 2D-lerretet og 3D-filmen
// (3D-filmen skjuler bare lerretet, R327). Ingen sperre: pointer-events av, blekner av seg selv. Ett DOM-element, opasitet settes bare når den endres.
import { createSackCap } from './build_sackcap_logic.js';

export const sackCapCss = () => `#bld .sackcap{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 62px);transform:translateX(-50%);z-index:8;width:max-content;max-width:min(92%,420px);box-sizing:border-box;padding:9px 14px;border-radius:14px;border:2px solid #ffd23f;background:#101828e6;color:#fff;font:800 15px/1.3 system-ui;text-align:center;pointer-events:none;opacity:0;display:none;box-shadow:0 6px 18px #0006}
#bld .sackcap.on{display:block}`;

export function createSackCapView({ root }) {
  const cap = createSackCap();
  let el = null, lastA = -1, lastText = null;
  try {   // tester i node har en enkel falsk DOM: da finnes ingen tekstlinje (logikken går som før)
    if (root && typeof root.appendChild === 'function' && typeof document !== 'undefined') {
      const d = document.createElement('div'); if (typeof d.setAttribute !== 'function' || !d.classList) throw new Error('ingen DOM');
      d.className = 'sackcap'; d.setAttribute('role', 'status'); d.setAttribute('aria-live', 'polite'); root.appendChild(d); el = d;
      const st = document.createElement('style'); st.textContent = sackCapCss(); document.head.appendChild(st);
    }
  } catch { el = null; }
  function paint(s) {
    if (!el) return; const a = s.a > 0 ? s.a : 0;
    if (s.text !== lastText) { lastText = s.text; el.textContent = s.text; }
    if (a === lastA) return; lastA = a;
    el.classList.toggle('on', a > 0); el.style.opacity = String(a);
    try { const h = root.querySelector('.hint'); if (h) h.style.visibility = a > 0 ? 'hidden' : ''; } catch { /* R351: hintlinja ligger under boksen; skjules mens boksen synes */ }
  }
  return {
    show(kind, text) { cap.show(kind, text); paint(cap.tick(0)); },
    hide() { cap.hide(); paint({ text: lastText || '', a: 0 }); },
    tick(dt) { if (!cap.visible && lastA <= 0) return; paint(cap.tick(dt)); },
    state: () => ({ visible: cap.visible, kind: cap.kind, text: cap.text, shown: cap.shown, a: lastA > 0 ? lastA : 0, dom: el ? el.textContent : null }),
    el,
  };
}
