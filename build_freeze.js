// R299: Brobygging 2.0, første prototype: «frys og zoom».
// Når byggeskjermen åpnes i Byggeskolen, fryser 3D-bildet (verdenen tegnes ikke mens du bygger, R109),
// kameraet «zoomer» inn mot kløften (CSS-skala på 3D-lerretet rundt kløftens punkt på skjermen),
// og byggeskjermen glir inn oppå den frosne, dempede verdenen i stedet for den mørke bakgrunnen.
// Ren logikk øverst (testes i test_freeze.mjs), DOM-delen i createFreeze.

export const FREEZE = { zoom: 1.7, ms: 700, dim: 0.55, fadeMs: 450, delayMs: 250, edge: 0.12 };

// skal frys og zoom brukes nå? bare i Byggeskolen (R227), ikke i kinomodus, og bare når valget er på
export const freezeOn = ({ on = false, lab = false, cine = false } = {}) => !!on && !!lab && !cine;

// punktet det zoomes mot: midt mellom start og mål på stedet (i verdenskoordinater, som build.js: site.x + u, site.y + v)
export function gapPoint(site) {
  if (!site) return null;
  const a = site.start || { u: -(site.w || 0) / 4, v: 0 }, b = site.goal || { u: (site.w || 0) / 4, v: 0 };
  return { x: (site.x || 0) + (a.u + b.u) / 2, y: (site.y || 0) + (a.v + b.v) / 2, z: site.z || 0 };
}

// skjermpunkt (0–1 i begge retninger, fra .project(): -1..1) → transform-origin i prosent, holdt litt unna kantene
export function originOf(ndc) {
  const e = FREEZE.edge, cl = (q) => Math.min(1 - e, Math.max(e, q));
  if (!ndc || !Number.isFinite(ndc.x) || !Number.isFinite(ndc.y) || ndc.z > 1) return { x: 50, y: 50 };   // bak kameraet: midt på
  return { x: +(cl((ndc.x + 1) / 2) * 100).toFixed(1), y: +(cl((1 - ndc.y) / 2) * 100).toFixed(1) };
}

// DOM: canvas = 3D-lerretet, root = byggeskjermens rot (#bld), draw = tegn 3D-verdenen én gang nå (så bildet kan kopieres i samme oppgave)
// Stillbildet ligger som bakgrunn inne i #bld (dekker knappene i spillet), og det er det som zoomes og dempes.
export function createFreeze({ canvas, root, draw = () => {}, logEv = () => {} }) {
  let on = false, timer = 0, bg = null;
  const css = document.createElement('style');
  css.textContent = `#bld .frzbg{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;filter:brightness(1);transform-origin:50% 50%}
#bld.frz .frzbg{filter:brightness(${1 - FREEZE.dim}) saturate(.8);transform:scale(${FREEZE.zoom});transition:transform ${FREEZE.ms}ms cubic-bezier(.3,.7,.2,1),filter ${FREEZE.ms}ms ease-out}
#bld.frz.frz0 .frzbg{filter:brightness(1);transform:scale(1);transition:none}
#bld.frz>:not(.frzbg){transition:opacity ${FREEZE.fadeMs}ms ease-out ${FREEZE.delayMs}ms}
#bld.frz.frz0>:not(.frzbg){opacity:0;transition:none}`;
  document.head.appendChild(css);
  function start(ndc, id = '') {
    if (!canvas || !root) return false;
    try { draw(); } catch { return false; }
    bg = bg || Object.assign(document.createElement('canvas'), { className: 'frzbg' });
    bg.width = canvas.width; bg.height = canvas.height;
    try { bg.getContext('2d').drawImage(canvas, 0, 0); } catch { return false; }
    if (bg.parentNode !== root) root.insertBefore(bg, root.firstChild);
    const o = originOf(ndc); on = true; bg.style.transformOrigin = `${o.x}% ${o.y}%`;
    root.classList.add('frz', 'frz0'); void bg.offsetWidth;   // start fra full verden, så glir alt inn
    clearTimeout(timer); timer = setTimeout(() => root.classList.remove('frz0'), 30);
    logEv('bygg', `R299 frys og zoom inn mot ${id} (punkt ${o.x}/${o.y} %, x${FREEZE.zoom})`);
    return true;
  }
  function stop() {
    if (!on) return; on = false; clearTimeout(timer);
    root.classList.remove('frz', 'frz0'); bg?.remove();
  }
  return { start, stop, get on() { return on; } };
}
