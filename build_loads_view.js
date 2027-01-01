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
// R277: figuren med sekk (R291: tiny-figuren fra logoen). c = skjermpunkt for midten av kula fysikken bruker (radius r piksler); føttene står på c.y + r.
// o = { size, t, lean }: size = sekkens størrelse i forhold til kroppen (sackSize i build_sack_logic.js, 1 = vanlig, opptil SACK.maxSize),
// t = tid/vei (beina går), lean = helning i radianer (bakke). Tung sekk får figuren til å lene seg fram, anstrenge seg og svette.
// R320: o.gait = gaitPose(...) fra build_gait_logic.js: beina i takt med distansen (står han, står beina), går tungt og lener seg i slak bakke,
// kryper på alle fire i bratt bakke (sekken ligger på ryggen), drar seg opp med armene eller hopper ved en kant. Uten o.gait: som før.
export function drawSackFigure(g, c, r, o = {}) {
  const p = o.gait || null, size = Number.isFinite(o.size) ? o.size : 1, t = o.t || 0, u = (r * 2.3) / 100;
  const sw = p ? Math.sin(p.ph) * p.amp : Math.sin(t * 8), cr = p ? p.crawl : 0, tr = p ? p.trudge : 0;
  const pk = p && p.pull >= 0 ? Math.sin(p.pull * Math.PI) : 0, hk = p && p.hop >= 0 ? Math.sin(p.hop * Math.PI) : 0;
  const ck = p && p.crouch > 0 ? Math.min(1, p.crouch) : 0, gk = p && p.grab > 0 ? Math.min(1, p.grab) : 0;   // R342: sats (bøyde knær) og grep (armene opp på kanten, beina dingler)
  const lean = Math.min(1.3, Math.min(0.42, Math.max(0, size - 1) * 0.11) * (1 - cr) + (p ? p.lean : 0) + 0.25 * pk + 0.35 * ck - 0.2 * gk);
  const hip = (40 - 3 * tr - 19 * cr) * u + 4 * u * pk - 11 * u * ck;
  g.save(); g.translate(c.x, c.y + r); if (p && p.dir < 0) g.scale(-1, 1); if (p) g.rotate(-p.tilt); g.rotate(o.lean || 0); g.lineJoin = 'round'; g.lineCap = 'round';
  const w = 30 * u * size, h = 40 * u * size, put = p?.put || 0;   // R453 PAUSE: put > 0,5: sekken står på planken bak ham
  const sack = (x0, y0) => {
    g.fillStyle = '#8a5a2b'; g.strokeStyle = '#3b2410'; g.lineWidth = Math.max(1.5, 2.2 * u);
    g.beginPath(); g.roundRect(x0, y0, w, h, Math.min(w, h) * 0.3); g.fill(); g.stroke();
    g.fillStyle = '#a8713a'; g.beginPath(); g.roundRect(x0, y0, w, h * 0.3, Math.min(w, h) * 0.26); g.fill(); g.stroke();   // lokk
    g.fillStyle = '#ffd23f'; g.beginPath(); g.roundRect(x0 + w * 0.42, y0 + h * 0.22, w * 0.16, h * 0.13, 2); g.fill();     // spenne
    if (size > 1.25) { g.fillStyle = '#c9864a'; g.beginPath(); g.roundRect(x0 + w * 0.18, y0 + h * 0.55, w * 0.64, h * 0.28, 4); g.fill(); g.stroke(); }   // lomme
    if (size > 2.5) { g.strokeStyle = '#6b4220'; g.lineWidth = Math.max(1, 1.5 * u); for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x0 + w * i / 4, y0 + h * 0.34); g.lineTo(x0 + w * i / 4 - 3 * u, y0 + h * 0.5); g.stroke(); } }   // sømmer
  };
  if (put > 0.5) sack(-14 * u - w, -h);
  for (const k of [1, -1]) {   // bein: mørkeblå bukse, brune sko (kryper: knærne på planken, beina bakover)
    g.save(); g.translate(0, -hip); g.rotate(1.05 * cr + k * sw * (0.45 - 0.12 * tr - 0.23 * cr) * (1 - gk) - 0.55 * hk + 0.3 * pk * (k > 0 ? 1 : 0.4) - 0.5 * ck * (k > 0 ? 1 : 0.3) + gk * (0.12 * k + 0.1 * Math.sin(t * 7 + k)));
    g.fillStyle = k > 0 ? '#2c3c52' : '#35475a'; g.beginPath(); g.roundRect(-6 * u, 0, 12 * u, 38 * u, 5 * u); g.fill();
    g.fillStyle = '#4a3322'; g.beginPath(); g.roundRect(-6 * u, 34 * u, 17 * u, 7 * u, 3 * u); g.fill(); g.restore();
  }
  g.translate(0, -hip); g.rotate(lean);   // overkroppen lener seg fram rundt hoftene
  const cheer = o.face === 'cheer' || o.face === 'shock';
  const armA = (k) => (cheer ? 0 : cr * (-lean - 0.2 + k * sw * 0.4) + tr * (1 - cr) * (0.2 + k * sw * 0.5 - lean * 0.6) + (1 - cr - tr * (1 - cr)) * (0.35 + k * sw * 0.15 - lean * 0.6));
  const al = 1 + 0.5 * gk;   // R342: strake armer når han griper (hendene over og foran hodet, på kanten)
  const reach0 = (a) => a + (-2.3 - a) * pk + (-1.1 - a) * hk * (1 - pk) + (0.9 - a) * ck * (1 - hk);   // drar seg opp: armene langt fram og opp; hopp: armene opp; sats (R342): armene bakover
  const reach = (a) => reach0(a) + (-2.55 - reach0(a)) * gk;   // R342: griper kanten: begge armene opp og fram (foran hodet, mot kanten)
  if (p && (cr > 0.05 || tr > 0.05 || pk > 0 || gk > 0) && (!cheer || gk > 0)) {   // den andre armen (bak kroppen): to armer når han kryper, går tungt eller drar seg opp
    g.save(); g.translate(0, -28 * u); g.rotate(reach(armA(-1))); g.fillStyle = '#2566c8'; g.beginPath(); g.roundRect(-4.5 * u, 0, 9 * u, 24 * u * al, 4.5 * u); g.fill(); g.fillStyle = '#d9a483'; g.beginPath(); g.arc(0, (24 * al + 2) * u, 4.5 * u, 0, 7); g.fill(); g.restore();
  }
  if (!(put > 0.5)) sack(-11 * u - w * 0.92, 6 * u - h);   // sekken bak ryggen: bunnen ved hoftene (følger kroppen: ligger på ryggen når han kryper)
  g.fillStyle = '#2f7ff0'; g.strokeStyle = '#1b4fa8'; g.lineWidth = Math.max(1, 2 * u); g.beginPath(); g.roundRect(-11 * u, -34 * u, 24 * u, 38 * u, 9 * u); g.fill(); g.stroke();   // blå genser
  g.strokeStyle = '#3b2410'; g.lineWidth = Math.max(1.5, 3.2 * u); g.beginPath(); g.moveTo(-10 * u, -30 * u); g.quadraticCurveTo(6 * u, -20 * u, -6 * u, 2 * u); g.stroke();   // reim
  g.save(); g.translate(2 * u, -28 * u); g.rotate(gk > 0 ? reach(armA(1)) : o.face === 'cheer' ? -1.95 + Math.sin(t * 12) * 0.25 : o.face === 'shock' ? -2.2 + Math.sin(t * 30) * 0.08 : p ? reach(armA(1)) : 0.35 + sw * 0.15 - lean * 0.6);   // arm som holder reima (R301: opp ved jubel og sjokk; R320: ned mot planken når han kryper)
  g.fillStyle = '#2f7ff0'; g.beginPath(); g.roundRect(-4.5 * u, 0, 9 * u, 24 * u * al, 4.5 * u); g.fill(); g.fillStyle = '#e8b796'; g.beginPath(); g.arc(0, (24 * al + 2) * u, 4.5 * u, 0, 7); g.fill(); g.restore();
  g.fillStyle = '#ffc21a'; g.beginPath(); g.roundRect(-13 * u, -38 * u, 28 * u, 8 * u, 4 * u); g.fill();   // gult skjerf med flagrende ende
  g.beginPath(); g.moveTo(-10 * u, -34 * u); g.lineTo(-24 * u, -30 * u + Math.sin(t * 10) * 3 * u); g.lineTo(-22 * u, -24 * u + Math.sin(t * 10 + 1) * 3 * u); g.lineTo(-8 * u, -30 * u); g.closePath(); g.fill();
  const hl = p ? (lean - 0.25 * pk) * 0.75 : 0; if (hl) { g.translate(3 * u, -40 * u); g.rotate(-hl); g.translate(-3 * u, 40 * u); }   // R320: hodet løftes så han ser framover når han lener seg eller kryper
  g.fillStyle = '#e8b796'; g.beginPath(); g.arc(3 * u, -52 * u, 15 * u, 0, 7); g.fill();   // hodet
  g.fillStyle = '#5a3a22'; g.beginPath(); g.arc(1 * u, -56 * u, 15.5 * u, Math.PI * 0.95, Math.PI * 2.08); g.fill();   // hår
  if (o.face) drawFace(g, u, o.face, o.k || 0, t);   // R301: ansikt i filmkameraet (Byggeskolen)
  else {
    g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(11 * u, -52 * u, Math.max(1.2, 2.2 * u), 0, 7); g.fill();   // øye
    g.strokeStyle = '#7a2e2a'; g.lineWidth = Math.max(1, 1.8 * u); g.beginPath();
    if (size < 2.2) g.arc(10 * u, -46 * u, 4 * u, 0.2, Math.PI - 0.6); else g.arc(10 * u, -42 * u, 3.5 * u, Math.PI + 0.6, -0.2);   // smil, eller anstrengt munn
    g.stroke();
    if (size >= 2.2) { g.fillStyle = '#9fd8ff'; g.beginPath(); g.ellipse(18 * u, -60 * u, 2 * u, 3 * u, 0.3, 0, 7); g.fill(); }   // svettedråpe
  }
  g.restore();
}
// R301: ansiktet (i koordinatene til drawSackFigure, hodet midt i (3u, -52u), radius 15u). face: calm | tense | shock | cheer, k 0–1 (hvor spent)
export function drawFace(g, u, face, k = 0, t = 0) {
  const lw = Math.max(1, 1.8 * u), ex = 11 * u, ey = -52 * u;
  g.lineCap = 'round';
  if (face === 'shock') {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey - 1 * u, 4.2 * u, 0, 7); g.fill();   // store øyne
    g.strokeStyle = '#2a1a10'; g.lineWidth = Math.max(1, 1.1 * u); g.stroke();
    g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(ex + 0.8 * u, ey - 1 * u, Math.max(1, 1.6 * u), 0, 7); g.fill();
    g.strokeStyle = '#3b2410'; g.lineWidth = lw; g.beginPath(); g.moveTo(ex - 4 * u, ey - 8 * u); g.lineTo(ex + 3 * u, ey - 10 * u); g.stroke();   // løftet bryn
    g.fillStyle = '#5a1a18'; g.beginPath(); g.ellipse(10 * u, -43 * u, 2.6 * u, 3.6 * u, 0, 0, 7); g.fill();   // åpen munn: O
    g.fillStyle = '#ffd23f'; g.font = `900 ${Math.max(9, 14 * u)}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText('!', 5 * u, -74 * u + Math.sin(t * 20) * u);
    return;
  }
  if (face === 'cheer') {
    g.strokeStyle = '#2a1a10'; g.lineWidth = lw; g.beginPath(); g.arc(ex, ey + 1 * u, 2.6 * u, Math.PI + 0.3, -0.3); g.stroke();   // glade øyne ^
    g.fillStyle = '#5a1a18'; g.beginPath(); g.arc(10 * u, -46 * u, 4.6 * u, 0.1, Math.PI - 0.1); g.closePath(); g.fill();   // stort smil
    g.fillStyle = '#ff8fa0'; g.beginPath(); g.arc(6 * u, -46 * u, 2.2 * u, 0, 7); g.fill();   // røde kinn
    g.fillStyle = '#ffd23f'; for (const [x, y, s] of [[-14, -78, 1], [22, -80, 0.8], [6, -88, 0.7]]) { const p = 0.6 + 0.4 * Math.sin(t * 6 + x); g.beginPath(); g.arc(x * u, y * u, s * p * 2.4 * u, 0, 7); g.fill(); }   // gnister
    return;
  }
  g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(ex, ey, Math.max(1.2, 2.2 * u), 0, 7); g.fill();   // øye
  g.strokeStyle = '#7a2e2a'; g.lineWidth = lw; g.beginPath();
  if (face === 'tense') {
    g.strokeStyle = '#3b2410'; g.beginPath(); g.moveTo(ex - 4 * u, ey - 5 * u - k * 2 * u); g.lineTo(ex + 3 * u, ey - 6 * u); g.stroke();   // bekymret bryn
    g.strokeStyle = '#7a2e2a'; g.beginPath(); g.moveTo(6 * u, -44 * u);   // bølgete, sammenbitt munn
    for (let i = 1; i <= 4; i++) g.lineTo((6 + i * 2) * u, (-44 + (i % 2 ? -1 : 1) * (0.6 + k)) * u);
    g.stroke();
    const n = k > 0.66 ? 3 : k > 0.33 ? 2 : 1;   // svettedråper som renner
    g.fillStyle = '#9fd8ff'; for (let i = 0; i < n; i++) { const ph = (t * 0.9 + i * 0.37) % 1; g.beginPath(); g.ellipse((17 - i * 9) * u, (-64 + ph * 10 + i * 2) * u, 2 * u, 3 * u, 0.3, 0, 7); g.fill(); }
    return;
  }
  g.arc(10 * u, -46 * u, 4 * u, 0.2, Math.PI - 0.6); g.stroke();   // rolig smil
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
