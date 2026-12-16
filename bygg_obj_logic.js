// R253: staver tegnet som gjenstandene (blyant, jernlist, snor), pilot sted 8 i Byggeskolen. Ren logikk (ingen DOM, kjøres i node: test_bygg_obj.mjs).
// En «plan» er en liste flate former i stavens egne koordinater (x langs staven 0..L, y på tvers -t/2..t/2). Samme plan tegnes på lerretet (bygg_obj_view.js) og som SVG-miniatyr i materialknappene,
// så knapp og byggeflate ser likt ut. Fysikk, priser og koder er urørt: `mat` er fortsatt wood/steel/rope.
export const OBJ = {
  mats: ['wood', 'steel'],         // rette gjenstander som tegnes etter planen (tau tegnes som lag langs kurven, se ropeLayers)
  minThick: 11,                     // minste tykkelse (px) så gjenstanden kan ses
  maxShapes: 12,                   // statisk tegnebudsjett: flate former per stav (ingen skygger, ingen gradient, ingen ny shader)
  tintAlpha: 0.5,                  // slitasje-/varselfarge (R250) legges over gjenstanden med denne dekningen
  bendTol: 0.15,
  stripe: true,                    // R280: under prøven ser gjenstanden ut som seg selv; belastningen vises som en tynn stripe i midten (av = farget boks med kant som før)
  stripeFrom: 0.15,                // stripen vises fra denne belastningen (0..1)                   // en bøyd stav (mer enn denne andelen av tykkelsen fra korden) tegnes som før
};
// skal stavene tegnes som gjenstander? (valget fra ⚙ og at stedet står i piloten, se bygg_real_logic.realOn)
export const objOn = ({ on, real }) => !!on && !!real;
export const isObjMat = (mat) => mat === 'wood' || mat === 'steel' || mat === 'rope';
// R280: stripen i midten: bredde (px) og om den vises, etter belastning r (0..1) og tykkelse t
export const stripeOf = (r, t, cfg = OBJ) => (Number.isFinite(r) && r > cfg.stripeFrom ? Math.max(2, t * (0.18 + 0.25 * Math.min(1, r))) : 0);
export const objThick = (w) => Math.max(OBJ.minThick, w);
const INK = '#2a1d10';

// blyant: viskelær (rosa) + messingholder bak, sekskantet kropp (tre bånd: lys, midt, mørk), tresatt kjegle og grafittspiss foran. Endene skaleres med lengden så en kort blyant ikke blir stygg.
export function pencilPlan(L, t) {
  const h = t / 2, e = Math.min(t * 0.95, L * 0.17), tip = Math.min(t * 1.25, L * 0.22), lead = tip * 0.38, bx1 = L - tip, hl = h * (lead / tip);
  return [
    { k: 'poly', pts: [[0, -h * 0.9], [e * 0.55, -h * 0.9], [e * 0.55, h * 0.9], [0, h * 0.9]], fill: '#ec8fa5' },   // viskelær
    { k: 'poly', pts: [[e * 0.55, -h], [e, -h], [e, h], [e * 0.55, h]], fill: '#b5bcc6' },                            // tvinge
    { k: 'poly', pts: [[e, -h], [bx1, -h], [bx1, -h / 3], [e, -h / 3]], fill: '#f7d94f' },                           // kropp, lys flate
    { k: 'poly', pts: [[e, -h / 3], [bx1, -h / 3], [bx1, h / 3], [e, h / 3]], fill: '#e9b92c' },                     // midtflate
    { k: 'poly', pts: [[e, h / 3], [bx1, h / 3], [bx1, h], [e, h]], fill: '#c4901a' },                               // mørk flate
    { k: 'poly', pts: [[bx1, -h], [L, 0], [bx1, h]], fill: '#efcf9f' },                                              // tresatt kjegle
    { k: 'poly', pts: [[L - lead, -hl], [L, 0], [L - lead, hl]], fill: '#34343a' },                                  // grafitt
    { k: 'lines', segs: [[e * 0.78, -h, e * 0.78, h], [e * 0.9, -h, e * 0.9, h]], stroke: '#7d8590', lw: 1 },       // riller i tvingen
    { k: 'poly', pts: [[0, -h], [bx1, -h], [L, 0], [bx1, h], [0, h]], fill: null, stroke: INK, lw: 1.6 },           // omriss
  ];
}
// jernlist (stållinjal): grå blank list med lys kant, tegnmerker langs oversiden (hver femte lengre) og et hull i enden
export function rulerPlan(L, t) {
  const h = t / 2, step = Math.max(3.2, t * 0.34), n = Math.max(0, Math.floor((L - t * 0.5) / step)), segs = [];
  for (let i = 0; i <= n; i++) { const x = t * 0.25 + i * step, long = i % 5 === 0; segs.push([x, -h, x, long ? -h * 0.1 : -h * 0.55]); }
  const out = [
    { k: 'poly', pts: [[0, -h], [L, -h], [L, h], [0, h]], fill: '#9eacbb' },
    { k: 'poly', pts: [[0, -h], [L, -h], [L, -h * 0.5], [0, -h * 0.5]], fill: '#d3dce6' },       // blank kant
    { k: 'poly', pts: [[0, h * 0.62], [L, h * 0.62], [L, h], [0, h]], fill: '#74859a' },          // skygge-kant
    { k: 'lines', segs, stroke: '#27323f', lw: 1 },
  ];
  if (L > t * 3.2) out.push({ k: 'circle', x: L - t * 0.55, y: h * 0.2, r: Math.max(1.4, t * 0.15), fill: '#27323f' });
  out.push({ k: 'poly', pts: [[0, -h], [L, -h], [L, h], [0, h]], fill: null, stroke: INK, lw: 1.6 });
  return out;
}
export const objPlan = (mat, L, t) => (mat === 'wood' ? pencilPlan(L, t) : mat === 'steel' ? rulerPlan(L, t) : []);
export const planCount = (plan) => plan.length;
// snor: lag langs kurven (utenfra og inn): mørk kant, tauets farge, flettet mørk stripe og lys stripe forskjøvet en halv periode og litt til siden. oy = sidelengs forskyvning, dash = [strek, gap]
export function ropeLayers(w) {
  const d = Math.max(2.4, w * 0.5);
  return [
    { col: INK, lw: w + 4, dash: null, off: 0, oy: 0 },
    { col: '#cba760', lw: w, dash: null, off: 0, oy: 0 },
    { col: '#6e4c1c', lw: w * 0.42, dash: [d, d], off: 0, oy: -w * 0.2 },
    { col: '#ecd69a', lw: w * 0.32, dash: [d, d], off: d, oy: w * 0.2 },
  ];
}

// ---------- SVG-miniatyr til materialknappene ----------
const f = (n) => (Math.round(n * 100) / 100).toString();
function shapeSvg(s) {
  if (s.k === 'poly') return `<polygon points="${s.pts.map((p) => f(p[0]) + ',' + f(p[1])).join(' ')}" fill="${s.fill || 'none'}"${s.stroke ? ` stroke="${s.stroke}" stroke-width="${s.lw}" stroke-linejoin="round"` : ''}/>`;
  if (s.k === 'lines') return `<path d="${s.segs.map((q) => `M${f(q[0])},${f(q[1])}L${f(q[2])},${f(q[3])}`).join('')}" stroke="${s.stroke}" stroke-width="${s.lw}" fill="none"/>`;
  return `<circle cx="${f(s.x)}" cy="${f(s.y)}" r="${f(s.r)}" fill="${s.fill}"/>`;
}
// liten ikon (vannrett gjenstand) som SVG-tekst; mat = wood/steel/rope, ellers null. Samme plan som på byggeflaten.
export function objIconSvg(mat, W = 38, H = 14) {
  if (!isObjMat(mat)) return null;
  const t = H - 3, pad = 1.5;
  let body;
  if (mat === 'rope') {
    const w = t * 0.5, pr = w / 2 + 2.5, d = `M${pr},${H / 2 + 1}Q${W * 0.28},${H / 2 - 4} ${W * 0.5},${H / 2 + 1}T${W - pr},${H / 2 + 1}`;   // endene rundes av innenfor ikonet
    body = ropeLayers(w).map((l) => `<path d="${d}" fill="none" stroke="${l.col}" stroke-width="${f(l.lw)}" stroke-linecap="${l.dash ? 'butt' : 'round'}"${l.dash ? ` stroke-dasharray="${l.dash.map(f).join(' ')}" stroke-dashoffset="${f(l.off)}"` : ''}${l.oy ? ` transform="translate(0 ${f(l.oy)})"` : ''}/>`).join('');
  } else body = `<g transform="translate(${pad} ${H / 2})">${objPlan(mat, W - pad * 2, t).map(shapeSvg).join('')}</g>`;
  return `<svg class="objico" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${body}</svg>`;
}
