// R236: «Lite tekst» (visning): (i)-knappen med alle hjelpeord, ikonene (materiale, mynt, flagg) og CSS som skjuler banner og hjelpelinje når første stav er lagt.
// Logikk i buildlite_logic.js. Delt kode: Brobygger og Byggeskolen bruker samme byggeskjerm (R101). Ordene er bare skjult, aldri fjernet: (i) viser dem.
import { LITE, isLite, liteWords, liteInit, liteNext, helpText, liteLog } from './buildlite_logic.js';
import { CTX, isCalmText, createAsk, askTap, askBlink, askStall } from './calmtext_logic.js';   // R419

const SAFE_T = 'max(8px,env(safe-area-inset-top))';
export const liteCss = () => `
#bld.lite:not(.litewords):not(.sim) .hint,#bld.lite:not(.litewords) .bhstep{display:none!important}
#bld .litei,#bld .litebub{display:none;position:absolute;z-index:8}
#bld.lite .litei{display:flex;align-items:center;justify-content:center;left:max(10px,env(safe-area-inset-left));top:calc(${SAFE_T} + 100px);width:${LITE.iBtn}px;height:${LITE.iBtn}px;border-radius:50%;border:3px solid #ffd23f;background:#141b2e;color:#ffe9a8;font:800 22px/1 Georgia,serif;font-style:italic;padding:0;box-shadow:0 3px 10px #0008;pointer-events:auto;touch-action:manipulation}
#bld.lite .litei.open{background:#2b3552}
#bld.lite .litei.ask{background:#ffd23f;color:#141b2e;border-color:#fff;animation:litask .8s ease-in-out infinite}
@keyframes litask{0%,100%{transform:scale(1);box-shadow:0 0 0 0 #ffd23fcc}50%{transform:scale(1.22);box-shadow:0 0 0 14px #ffd23f55}}
#bld.lite.sim .litei{display:none}
#bld.lite.litehide .litei{display:none}
#bld .litebub.on{display:block;left:max(10px,env(safe-area-inset-left));top:calc(${SAFE_T} + 100px + ${LITE.iBtn + 8}px);max-width:min(300px,calc(100vw - 24px));padding:10px 12px;border-radius:12px;border:2px solid #ffd23f;background:rgba(14,20,36,.96);color:#ffe9a8;font:700 14px/1.3 system-ui;white-space:pre-line;pointer-events:none}
#bld.lite .pkinfo.on{left:max(10px,env(safe-area-inset-left));bottom:auto;top:calc(${SAFE_T} + 100px)}
#bld.lite .pkbub.on{left:max(10px,env(safe-area-inset-left));bottom:auto;top:calc(${SAFE_T} + 100px + ${LITE.iBtn + 8}px);white-space:pre-line}
@media (orientation:landscape) and (max-height:520px){
#bld.lite .litei,#bld.lite .pkinfo.on{left:calc(var(--bxl,80px) + 8px);top:8px}
#bld .litebub.on,#bld.lite .pkbub.on{left:calc(var(--bxl,80px) + 8px);top:${LITE.iBtn + 16}px;max-width:240px;font-size:13px}
}
#bld.lite .rolebtn{width:${LITE.roleW}px}
#bld.lite .rolebtn b{display:none}
#bld.lite .rolebtn i{width:28px;height:14px}
#bld.lite .rolebtn span.rb i{width:30px;height:7px}
#bld .gsw svg,#bld .bxcopy svg{display:block;width:26px;height:26px}
#bld .gsw.show.lite{display:flex;align-items:center;gap:4px;min-width:${LITE.touch + 20}px;justify-content:center;padding:0 12px}
#bld .bux .bxcopy.show.lite{width:${LITE.touch + 8}px;padding:0;display:flex;align-items:center;justify-content:center}
`;
export const liteMarkup = () => '<button class="litei" type="button">i</button><div class="litebub" role="status"></div>';

// små SVG-ikon (ingen tekst): stål-bolt og kopi
export const steelSvg = () => '<svg viewBox="0 0 26 26" aria-hidden="true"><polygon points="13,3 21,7.5 21,16.5 13,21 5,16.5 5,7.5" fill="#cfd8e3" stroke="#0b1020" stroke-width="2"/><circle cx="13" cy="12" r="3.4" fill="#7b8794"/></svg>';
export const copySvg = () => '<svg viewBox="0 0 26 26" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2.5" fill="#fff" stroke="#0b1020" stroke-width="1.6"/><rect x="4" y="4" width="13" height="13" rx="2.5" fill="#cfe3ff" stroke="#0b1020" stroke-width="1.6"/></svg>';

// tegner materialikonet (tre = stokk, stål = bolt, tau = tau) på canvas, sentrert i (x, y), størrelse s
export function drawMatIcon(g2, mat, x, y, s = 9) {
  g2.save(); g2.lineJoin = 'round'; g2.lineCap = 'round';
  if (mat === 'stal') { g2.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; g2.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); } g2.closePath(); g2.fillStyle = '#cfd8e3'; g2.fill(); g2.strokeStyle = '#0b1020'; g2.lineWidth = 1.6; g2.stroke(); g2.beginPath(); g2.arc(x, y, s * 0.36, 0, 7); g2.fillStyle = '#7b8794'; g2.fill(); }
  else if (mat === 'tau') { g2.strokeStyle = '#0b1020'; g2.lineWidth = 5; g2.beginPath(); g2.moveTo(x - s, y + s * 0.5); g2.bezierCurveTo(x - s * 0.3, y - s * 1.1, x + s * 0.3, y + s * 1.1, x + s, y - s * 0.5); g2.stroke(); g2.strokeStyle = '#e8c27a'; g2.lineWidth = 3; g2.stroke(); }
  else { g2.beginPath(); g2.arc(x, y, s, 0, 7); g2.fillStyle = '#b8864b'; g2.fill(); g2.strokeStyle = '#0b1020'; g2.lineWidth = 1.6; g2.stroke(); g2.beginPath(); g2.arc(x, y, s * 0.5, 0, 7); g2.strokeStyle = '#6b4a28'; g2.lineWidth = 1.6; g2.stroke(); }
  g2.restore();
}
export function drawCoin(g2, x, y, s = 7) {
  g2.save(); g2.beginPath(); g2.arc(x, y, s, 0, 7); g2.fillStyle = '#ffd23f'; g2.fill(); g2.strokeStyle = '#8a6a10'; g2.lineWidth = 1.4; g2.stroke(); g2.restore();
}
// én kompakt chip: materialikon, ↔ lengde, mynt og poeng. Bredden regnes ut fra teksten (ikke fast).
export function drawChip(g2, { mat, len, cost, x, y, alpha = 1 }) {
  g2.save(); g2.globalAlpha = alpha; g2.font = '800 13px system-ui'; g2.textAlign = 'left'; g2.textBaseline = 'alphabetic';
  const lt = '↔ ' + len, ct = String(cost), wl = g2.measureText(lt).width, wc = g2.measureText(ct).width, w = 10 + 20 + wl + 10 + 16 + wc + 10, h = 26, x0 = x - w / 2, y0 = y - h / 2;
  g2.fillStyle = 'rgba(14,20,36,.92)'; g2.beginPath(); g2.roundRect ? g2.roundRect(x0, y0, w, h, 9) : g2.rect(x0, y0, w, h); g2.fill(); g2.strokeStyle = '#ffd23f'; g2.lineWidth = 2; g2.stroke();
  drawMatIcon(g2, mat, x0 + 17, y, 8); g2.fillStyle = '#fff'; g2.fillText(lt, x0 + 30, y + 4.5);
  drawCoin(g2, x0 + 30 + wl + 14, y, 6.5); g2.fillStyle = '#fff'; g2.fillText(ct, x0 + 30 + wl + 24, y + 4.5);
  g2.restore(); return { w, h };
}

// (i)-knappen: åpner en boble med steglinja, hjelpelinja og ikonforklaringen. ctx: { root, T, logEv, buzz, count(), isSim(), texts(): { step, hint } }
export function createLite({ root, T, logEv, buzz, count, texts, onToggle, progress, askOn, more }) {
  let s = liteInit(), shownOnce = false, lastOn = null, lastWords = null, asking = false; const ask = createAsk();
  const btn = root.querySelector('.litei'), bub = root.querySelector('.litebub');
  const peak = () => root.querySelector('.pkinfo.on');
  const legend = () => (isCalmText() && !count() ? '' : T('lite.legend'));   // R419: ikonene forklares først når noe er bygget
  const paint = () => {
    if (!btn) return; btn.classList.toggle('open', s.open); btn.setAttribute('aria-label', T('lite.aria')); btn.setAttribute('aria-expanded', s.open ? 'true' : 'false');
    if (bub) { bub.classList.toggle('on', s.open && isLite()); if (s.open) { const t = helpText({ ...texts(), legend: legend() }), x = more?.() || ''; if (x) { if (bub.seen !== t + x) { bub.seen = t + x; bub.textContent = t; const d = document.createElement('div'); d.innerHTML = x; bub.appendChild(d); } } else { bub.seen = ''; bub.textContent = t; } } }   /* R453: tegninger under teksten */
  };
  const set = (n, why) => { if (n === s) return; const was = s.open; s = n; if (s.open !== was) logEv('bygg', liteLog(s.open ? '(i) åpnet' : '(i) lukket', why || '')); if (s.open !== was) { askTap(ask, performance.now()); blink(false); } paint(); };
  function blink(v) { if (v === asking) return; asking = v; btn?.classList.toggle('ask', v); if (v) logEv('bygg', `(i) blinker: ${CTX.blinkMs / 1000} s uten framgang`); }   // R419
  btn?.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); set(liteNext(s, { type: 'toggle' })); buzz?.(5); onToggle?.(s.open); });
  document.addEventListener?.('pointerdown', (e) => { if (s.open && e.target !== btn) set(liteNext(s, { type: 'outside' })); }, true);
  // kalles hver tegning: oppdaterer klassene på byggeskjermen
  function frame() {
    const on = isLite(); if (on !== lastOn) { lastOn = on; root.classList.toggle('lite', on); logEv('bygg', liteLog(on ? 'på' : 'av')); if (!on) set(liteNext(s, { type: 'close' })); }
    if (!on) { if (lastWords !== true) { lastWords = true; root.classList.add('litewords'); } return; }
    const n = count(); const prev = s.laid; s = liteNext(s, { type: 'rods', n }); if (s.laid && !prev) logEv('bygg', liteLog('ordene skjult etter første stav'));
    const w = liteWords({ lite: on, laid: s.laid, calm: isCalmText() }); if (w !== lastWords) { lastWords = w; root.classList.toggle('litewords', w); if (!w && !shownOnce) shownOnce = true; }
    if (progress) { const t = performance.now(), stallMs = askStall(ask, t, { sig: progress(), busy: s.open || root.classList.contains('sim') }); blink(askBlink(ask, t, { on: askOn ? askOn() : true, stallMs })); }
    root.classList.toggle('litehide', !!peak()); if (s.open) paint();
  }
  return { frame, get open() { return s.open; }, get asking() { return asking; }, get laid() { return s.laid; }, get words() { return lastWords !== false; }, press: () => set(liteNext(s, { type: 'toggle' })), el: btn, bubble: bub, reset: () => { s = liteInit(); lastWords = null; blink(false); paint(); } };
}
