// R376: PRØVEBENK på skjermen (bench_logic.js). En smal boks øverst: A | B, navn, ▾ (fold sammen) og ✕; under ligger radene med − verdi +.
import { benchText } from './bench_logic.js';
const css = `#bench{position:fixed;left:50%;transform:translateX(-50%);top:calc(max(10px,env(safe-area-inset-top)) + 66px);width:min(360px,calc(100vw - 20px));z-index:9;box-sizing:border-box;border-radius:14px;background:#141b2ee8;border:2px solid #7fb6ff;color:#fff;font:700 14px/1.2 system-ui;-webkit-user-select:none;user-select:none}
#bench[hidden]{display:none}#bench button{font:800 15px system-ui;color:#fff;background:#2b3552;border:2px solid #46557f;border-radius:10px;min-height:44px;min-width:44px;padding:0;touch-action:manipulation}
#bench .bh{display:flex;gap:6px;padding:6px}#bench .bab{flex:1;line-height:1.1}#bench .bab small{display:block;font:700 11px system-ui;opacity:.85}#bench .bab.on{background:#1e7a56;border-color:#3ee6a5}
#bench .bl{max-height:128px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:0 6px 6px}#bench.min .bl{display:none}
#bench .br{display:flex;align-items:center;gap:6px;min-height:50px;border-top:1px solid #ffffff22}#bench .br span{flex:1;min-width:0}#bench .br b{width:78px;text-align:center;font-size:14px;color:#ffd23f}
@media (orientation:landscape) and (max-height:480px){#bench:not([hidden]){display:flex;align-items:center}#bench{width:468px;left:calc(50% + 17px);top:calc(max(10px,env(safe-area-inset-top)) + 38px)}#bench.min{width:auto}#bench .bh{gap:4px;padding:4px}#bench .bab{flex:none;width:54px;min-width:54px}#bench .bab small{font-size:9px}#bench .bh button:not(.bab){min-width:36px}#bench .bl{flex:1;min-width:0;max-height:46px;padding:0 4px 0 0;scroll-snap-type:y mandatory}#bench .br{scroll-snap-align:start;min-height:46px;height:46px;border:0;gap:4px;font-size:12px}#bench .br b{width:58px;font-size:12px}#bench .br button{min-width:40px}}`;
// R380 (fra Rune): BYGG-knappen lå bak boksen. Mens boksen vises, står knappen rett under den (og gap-linja er skjult, så den ikke havner på TA)
const css2 = 'body.benchup #btnBuild{top:var(--benchb)}body.benchup #btnBuildSpan{visibility:hidden}@media (orientation:landscape) and (max-height:480px){body.benchup #btnBuild{top:calc(var(--benchb) + 66px);right:calc(env(safe-area-inset-right) + 124px)}}';
export function createBenchView({ T, lang, rows, onStep, onSwap, onReset, onClose }) {
  let el = null;
  const place = () => { const on = !!el && !el.hidden; document.body.classList.toggle('benchup', on); if (on) document.body.style.setProperty('--benchb', Math.round(el.getBoundingClientRect().bottom + 8) + 'px'); };
  addEventListener('resize', place);
  const q = (s) => el.querySelector(s);
  return {
    get open() { return !!el; }, get el() { return el; },
    show(st, sub) {
      if (!document.getElementById('benchcss')) { const s = document.createElement('style'); s.id = 'benchcss'; s.textContent = css + css2; document.head.appendChild(s); }
      if (!el) {
        el = document.createElement('div'); el.id = 'bench'; el.hidden = true; el.setAttribute('role', 'group'); el.setAttribute('aria-label', T('bench.title'));
        el.innerHTML = `<div class="bh"><button type="button" class="bab" data-ab="A"></button><button type="button" class="bab" data-ab="B"></button><button type="button" class="bre" aria-label="${T('bench.reset')}">↺</button><button type="button" class="bmin" aria-label="${T('bench.fold')}">▴</button><button type="button" class="bx" aria-label="${T('bench.close')}">✕</button></div><div class="bl">${rows().map(({ s, nb, en }) => `<div class="br" data-id="${s.id}"><span>${lang() === 'en' ? en : nb}</span><button type="button" data-d="-1" aria-label="−">−</button><b></b><button type="button" data-d="1" aria-label="+">+</button></div>`).join('')}</div>`;
        for (const t of ['pointerdown', 'pointermove', 'pointerup', 'wheel']) el.addEventListener(t, (e) => e.stopPropagation());   // boksen dreier ikke kameraet
        el.addEventListener('click', (e) => {
          const b = e.target.closest('button'); if (!b) return;
          if (b.dataset.ab) onSwap(b.dataset.ab); else if (b.dataset.d) onStep(b.closest('.br').dataset.id, +b.dataset.d); else if (b.classList.contains('bre')) onReset(); else if (b.classList.contains('bx')) onClose();
          else if (b.classList.contains('bmin')) { b.textContent = el.classList.toggle('min') ? '▾' : '▴'; place(); }
        });
        document.body.appendChild(el);
      }
      this.paint(st, sub);
    },
    paint(st, sub) {
      if (!el) return;
      for (const k of ['A', 'B']) { const b = q(`[data-ab="${k}"]`); b.classList.toggle('on', st.cur === k); b.setAttribute('aria-pressed', st.cur === k); b.innerHTML = `${k}<small>${sub(k)}</small>`; }
      for (const { s } of rows()) { const b = q(`[data-id="${s.id}"] b`); if (b) b.textContent = benchText(s, s.get(), lang()); }
    },
    vis(on) { if (el && el.hidden === on) { el.hidden = !on; place(); } },
    hide() { el?.remove(); el = null; place(); },
  };
}
