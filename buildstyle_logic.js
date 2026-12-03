// R219: «Byggestil» i byggeskjermen (Brobygger og Byggeskolen deler dette via grid_view.js). Ren logikk uten DOM, testes med node.
// Skjelett + bro (standard): hver stav tegnes som ekte materiale (stål med gitter, tre med årer, tau flettet) og over den en tynn gul skjelettlinje med nodeprikker.
// Bare bro: som før R219. Bare skjelett: bare de gule linjene og nodene. Under PRØV (drawSim i build.js) tegnes aldri skjelettet: bare den ekte broen som bøyer seg.
export const BUILD_STYLES = ['both', 'bridge', 'skeleton'];
export const DEFAULT_STYLE = 'both';
export const STYLE_OPTIONS = [['both', 'Skjelett + bro'], ['bridge', 'Bare bro'], ['skeleton', 'Bare skjelett']];
export const normStyle = (v) => (BUILD_STYLES.includes(v) ? v : DEFAULT_STYLE);
// hva som tegnes: plain = dagens tegning, real = ekte materialtegning, skel = gul skjelettlinje + nodeprikker. I prøven (sim) er skjelettet alltid borte.
export function styleParts(style, sim = false) {
  const s = normStyle(style);
  if (sim) return { plain: true, real: false, skel: false };   // prøven bruker uansett drawSim; skjelettet vises ikke
  return { plain: s === 'bridge', real: s === 'both', skel: s !== 'bridge' };
}
export const MIN_TOUCH_PX = 44;   // R219 (4): nodene kan fortsatt treffes med minst 44 px treffflate (diameter)
// treffradius i px for en node: samme regel som pickNode i grid_view.js (NODE_HIT_PX og halv rute)
export const nodeTouchPx = (hitNode, stepPx) => 2 * Math.min(hitNode, Math.max(24, 0.5 * stepPx));
// antall gitter-felt i en stålstav (diagonaler), jevnt og begrenset slik at tegningen holder seg liten i antall linjer
export const latticeCells = (lenPx, w) => Math.max(1, Math.min(40, Math.round(lenPx / Math.max(6, w * 1.5))));
// antall åre-linjer i en tre-stav etter tykkelsen
export const grainLines = (w) => (w >= 12 ? 3 : w >= 7 ? 2 : 1);
// fargene til skjelettet: normal, valgt (lyser sterkere), ugyldig, anker
export const SKEL = { line: '#ffd23f', sel: '#fff7c2', node: '#ffd23f', nodeSel: '#ffffff', anchor: '#3df0b0', bad: '#ff6a5a', deck: '#cfd8ff' };
export const skelLineWidth = (sel, only) => (only ? (sel ? 6 : 4) : sel ? 4.5 : 2.5);
export const skelNodeRadius = (fixed, sel, only) => (fixed ? 8 : 7) + (sel ? 2 : 0) + (only ? 1 : 0);
export function nodeFill(n, ok, sel) { return !ok ? SKEL.bad : n.fixed ? SKEL.anchor : sel ? SKEL.nodeSel : n.deck ? SKEL.deck : SKEL.node; }
