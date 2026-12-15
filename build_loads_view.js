// R48: tegning av testlastene i byggeskjermen (canvas 2D, ingen nye shadere, ingen DOM utover konteksten som sendes inn).
// Hver last er noen få fyll og streker oppå sirkelen fysikken bruker (radius f.r). f = { u, v, r, roll, load }, c = skjermpunkt for midten, sc = piksler per enhet.
import { loadParams } from './build_loads.js';

const arc = (g, x, y, r, a0 = 0, a1 = 7) => { g.beginPath(); g.arc(x, y, r, a0, a1); };
const DRAW = {
  // testfiguren: gul rund fyr som ser fremover
  figure: (g, c, r) => { arc(g, c.x, c.y, r); g.fillStyle = '#ffd23f'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#3b2b00'; g.stroke(); g.fillStyle = '#3b2b00'; for (const ex of [0.25, 0.62]) { arc(g, c.x + (ex - 0.1) * r, c.y - r * 0.2, Math.max(1.5, r * 0.12)); g.fill(); } },
  // tennisball: gulgrønn med to sømmer som dreier seg med rullingen
  ball: (g, c, r, roll) => {
    arc(g, c.x, c.y, r); g.fillStyle = '#d6e84a'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#6b7a12'; g.stroke();
    g.save(); g.translate(c.x, c.y); g.rotate(roll); g.strokeStyle = '#f4f7d0'; g.lineWidth = Math.max(1.5, r * 0.12);
    g.beginPath(); g.arc(-r * 0.95, 0, r * 0.85, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(r * 0.95, 0, r * 0.85, Math.PI - 0.9, Math.PI + 0.9); g.stroke(); g.restore();
  },
  // leke-bil: rød kropp med vindu og to hjul (eiker dreier seg)
  car: (g, c, r, roll) => {
    g.fillStyle = '#e0453a'; g.strokeStyle = '#4a0f0a'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(c.x - 1.15 * r, c.y - 0.85 * r, 2.3 * r, 1.0 * r, r * 0.25); g.fill(); g.stroke();
    g.fillStyle = '#bfe6ff'; g.beginPath(); g.roundRect(c.x - 0.2 * r, c.y - 1.3 * r, 0.9 * r, 0.5 * r, r * 0.15); g.fill(); g.stroke();
    for (const wx of [-0.62, 0.62]) {
      const x = c.x + wx * r, y = c.y + 0.5 * r, k = r * 0.5;
      arc(g, x, y, k); g.fillStyle = '#222'; g.fill(); g.strokeStyle = '#000'; g.stroke();
      g.strokeStyle = '#ddd'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - Math.cos(roll) * k * 0.7, y - Math.sin(roll) * k * 0.7); g.lineTo(x + Math.cos(roll) * k * 0.7, y + Math.sin(roll) * k * 0.7); g.stroke(); g.lineWidth = 2;
    }
  },
  // wind-up-robot: boks med hode, øyne og en nøkkel i ryggen som dreier seg
  robot: (g, c, r, roll) => {
    g.fillStyle = '#8fa3b8'; g.strokeStyle = '#27323f'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(c.x - 0.8 * r, c.y - 0.55 * r, 1.6 * r, 1.5 * r, r * 0.2); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(c.x - 0.6 * r, c.y - 1.25 * r, 1.2 * r, 0.7 * r, r * 0.15); g.fillStyle = '#a9bccf'; g.fill(); g.stroke();
    g.fillStyle = '#ffe36a'; for (const ex of [-0.22, 0.28]) { arc(g, c.x + ex * r, c.y - 0.9 * r, Math.max(1.5, r * 0.12)); g.fill(); }
    g.strokeStyle = '#27323f'; g.beginPath(); g.moveTo(c.x, c.y - 1.25 * r); g.lineTo(c.x, c.y - 1.55 * r); g.stroke(); arc(g, c.x, c.y - 1.6 * r, Math.max(2, r * 0.1)); g.fillStyle = '#e0453a'; g.fill();
    const kx = c.x - 0.85 * r, ky = c.y + 0.1 * r, a = Math.sin(roll * 2) * 0.6; g.strokeStyle = '#d9a63a'; g.lineWidth = 3; g.beginPath(); g.moveTo(kx - Math.cos(a) * r * 0.3, ky - Math.sin(a) * r * 0.3); g.lineTo(kx + Math.cos(a) * r * 0.3, ky + Math.sin(a) * r * 0.3); g.stroke();
  },
};
export function drawLoad(g, f, c, sc) { const id = DRAW[f.load] ? f.load : 'figure'; DRAW[id](g, c, f.r * sc, f.roll || 0); }
export const drawnLoads = Object.keys(DRAW);
// R277: figuren med sekk. c = skjermpunkt for midten av kula fysikken bruker (radius r piksler). o = { size, t, lean }:
// size = sekkens størrelse i forhold til figuren (sackSize i build_sack_logic.js), t = tid/vei (beina går), lean = helning i radianer (bakke eller tung sekk).
// Sekken tegnes bak figuren (figuren går mot høyre), med lokk, reim og en lapp; stor sekk får figuren til å lene seg fram.
export function drawSackFigure(g, c, r, o = {}) {
  const size = Number.isFinite(o.size) ? o.size : 0.7, t = o.t || 0, lean = (o.lean || 0) + Math.min(0.32, Math.max(0, size - 0.9) * 0.3);
  g.save(); g.translate(c.x, c.y); g.rotate(lean); g.lineJoin = 'round'; g.lineCap = 'round';
  // bein (går)
  const sw = Math.sin(t * 9) * r * 0.35; g.strokeStyle = '#3b2b00'; g.lineWidth = Math.max(2, r * 0.22);
  for (const k of [1, -1]) { g.beginPath(); g.moveTo(k * r * 0.2, r * 0.75); g.lineTo(k * r * 0.2 + k * sw, r * 1.0); g.stroke(); }
  // sekken
  const sw2 = r * size * 0.78, sh = r * size * 0.95, sx0 = -r * 0.62 - sw2 * 0.62, sy0 = r * 0.55 - sh;
  g.fillStyle = '#8a5a2b'; g.strokeStyle = '#3b2410'; g.lineWidth = 2; g.beginPath(); g.roundRect(sx0 - sw2 / 2, sy0 - sh * 0.5 + sh * 0.5, sw2, sh, Math.min(sw2, sh) * 0.32); g.fill(); g.stroke();
  g.fillStyle = '#a8713a'; g.beginPath(); g.roundRect(sx0 - sw2 / 2, sy0, sw2, sh * 0.34, Math.min(sw2, sh) * 0.28); g.fill(); g.stroke();   // lokk
  g.fillStyle = '#ffd23f'; g.beginPath(); g.roundRect(sx0 - sw2 * 0.13, sy0 + sh * 0.26, sw2 * 0.26, sh * 0.16, 2); g.fill();   // spenne
  if (size > 1.05) { g.fillStyle = '#c9864a'; g.beginPath(); g.roundRect(sx0 - sw2 * 0.3, sy0 + sh * 0.55, sw2 * 0.6, sh * 0.26, 3); g.fill(); g.stroke(); }   // lomme på stor sekk
  // reim over skulderen
  g.strokeStyle = '#3b2410'; g.lineWidth = Math.max(2, r * 0.16); g.beginPath(); g.moveTo(-r * 0.62, -r * 0.5); g.quadraticCurveTo(r * 0.1, -r * 0.2, -r * 0.45, r * 0.55); g.stroke();
  // kroppen: den gule runde fyren som ser fremover
  arc(g, 0, 0, r); g.fillStyle = '#ffd23f'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#3b2b00'; g.stroke();
  g.fillStyle = '#3b2b00'; for (const ex of [0.25, 0.62]) { arc(g, (ex - 0.1) * r, -r * 0.2, Math.max(1.5, r * 0.12)); g.fill(); }
  if (size > 1.2) { g.strokeStyle = '#3b2b00'; g.lineWidth = 1.5; g.beginPath(); g.arc(r * 0.35, r * 0.32, r * 0.18, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); arc(g, r * 0.95, -r * 0.55, Math.max(1.5, r * 0.1)); g.fillStyle = '#9fd8ff'; g.fill(); }   // anstrengt munn og en svettedråpe
  g.restore();
}
export const loadColor = (id) => loadParams(id).color;
// R257: bilen med to hjul som står på veibanen. cp = carPose(...) fra build_juice_logic.js ({ u, wr, axle, wheels: [{ u, v }, { u, v }] }); sx = verdens- til skjermpunkt.
export function drawCar(g, cp, sx, sc) {
  const a = sx(cp.wheels[0].u, cp.wheels[0].v), b = sx(cp.wheels[1].u, cp.wheels[1].v), wr = Math.max(3, cp.wr * sc), L = Math.max(8, cp.axle * sc), roll = cp.u / cp.wr;
  g.save(); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2); g.rotate(Math.atan2(b.y - a.y, b.x - a.x)); g.lineJoin = 'round';
  g.fillStyle = '#bfe6ff'; g.strokeStyle = '#4a0f0a'; g.lineWidth = 2; g.beginPath(); g.roundRect(-L * 0.3, -wr * 3.45, L * 0.66, wr * 1.5, wr * 0.4); g.fill(); g.stroke();   // vindu
  g.fillStyle = '#e0453a'; g.beginPath(); g.roundRect(-L * 0.86, -wr * 2.3, L * 1.72, wr * 1.85, wr * 0.5); g.fill(); g.stroke();   // kropp
  g.fillStyle = '#ffe36a'; g.beginPath(); g.arc(L * 0.76, -wr * 1.5, Math.max(1.5, wr * 0.28), 0, 7); g.fill();   // lykt foran
  g.restore();
  for (const w of [a, b]) {
    g.beginPath(); g.arc(w.x, w.y, wr, 0, 7); g.fillStyle = '#222'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke();
    g.beginPath(); g.arc(w.x, w.y, wr * 0.42, 0, 7); g.fillStyle = '#c9ced6'; g.fill();
    g.strokeStyle = '#555'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w.x - Math.cos(roll) * wr * 0.8, w.y - Math.sin(roll) * wr * 0.8); g.lineTo(w.x + Math.cos(roll) * wr * 0.8, w.y + Math.sin(roll) * wr * 0.8); g.stroke();
  }
}
// R257: flis og vanndråper (bits fra createJuice().bits())
export function drawBits(g, bits, sx, sc) {
  for (const b of bits) {
    const p = sx(b.u, b.v); g.globalAlpha = b.a;
    if (b.drop) { g.fillStyle = b.col; g.beginPath(); g.arc(p.x, p.y, Math.max(2, sc * 0.11), 0, 7); g.fill(); continue; }
    const l = b.len * sc / 2, c = Math.cos(b.rot) * l, s = Math.sin(b.rot) * l; g.strokeStyle = b.col; g.lineCap = 'round'; g.lineWidth = Math.max(2, sc * 0.12); g.beginPath(); g.moveTo(p.x - c, p.y - s); g.lineTo(p.x + c, p.y + s); g.stroke();
  }
  g.globalAlpha = 1;
}
