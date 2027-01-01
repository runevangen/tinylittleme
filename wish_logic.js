// R455 (fra Rune): «Dette har jeg lyst til»: ett ønske per rom, i tillegg til målet. Første ønske er «hente noe»: ta en tung ting på den andre siden av broen og bær den hjem over den samme broen.
// Ren logikk (ingen DOM/three, kjøres i node: test_wish.mjs). Modellene er wish_view.js, koblingen i main.js og build.js.
// Broen regnes med samme fysikk som PRØV, bare med tyngre last (stedets last × WISH.heavy). Holder den ikke, ryker den der fysikken sier, når Tiny kommer dit med tingen.
import { runSimGen } from './build_phys.js';

export const WISH = { heavy: 1.6, sag: 1.5, slow: 0.72, near: 2.6, high: 1.6, floorS: 1.5, floorY: 3, seeR: 7 };   // sag: ekstra last i figurer, bare for hvor mye broen synlig bøyer seg
export const WISHES = {
  stue: { id: 'tv', flag: 'wish_tv', after: 'bygg', thing: { id: 'batteri', kind: 'battery', size: [1.5, 0.8, 0.8], at: [37.5, 10.4, -14.5], color: 0xd98a2b },
    home: { id: 'fjernkontroll_tom', size: [3.4, 0.45, 1.7], at: [-3.2, 8, -10.6], color: 0x24262c }, screen: { at: [39, 24.5, -26.55], size: [12.2, 9.2] } },
};
// «se ut av vinduet»: Tiny stiller seg ved ruta (stand), og bildet glir ut til en hage som bare vises herfra (garden_view.js)
WISHES.barnerom = { id: 'ut', flag: 'wish_ut', after: 'pult', look: { x0: 27.2, x1: 30, z0: -15, z1: -3, y: 21.6, pane: [29.4, 27.5, -9], half: 3.4, tell: { x0: 11, x1: 30, z0: -24, z1: 2, y: 14.8 } } };
// «vaske støv»: fillen ligger på den første hylla (Tiny kan ikke klatre med noe i hendene). Ruta henger over begge hyllene og gapet, så broen er veien langs den.
WISHES.verksted = { id: 'vask', flag: 'wish_vask', after: 'bygg', thing: { id: 'pusseklut', kind: 'rag', material: 'fabric', size: [1.2, 0.3, 1], at: [17.2, 21.2, -17], color: 0xe8b23a }, wash: { x0: 13, x1: 35, y0: 25, y1: 39, z: -25.88, y: 21.2, lo: 18, tell: { x0: 15.5, x1: 21.5, z0: -26, z1: -14, y: 21.2 } } };
export const wishOf = (levelId) => WISHES[levelId] || null;
const boxOf = (t) => ({ min: [t.at[0] - t.size[0] / 2, t.at[1], t.at[2] - t.size[2] / 2], max: [t.at[0] + t.size[0] / 2, t.at[1] + t.size[1], t.at[2] + t.size[2] / 2] });
// tingen som skal hentes (en lett ting i spillets forstand: kan bæres med TA, men broen kjenner vekten)
export function applyWish(L, w) { if (!w?.thing) return false; L.movables = [...(L.movables || []), { id: w.thing.id, kind: w.thing.kind, material: w.thing.material || 'plastic', color: w.thing.color, ...boxOf(w.thing), weight: 'light', breakable: false }]; return true; }
export const homeBox = (w) => ({ id: w.home.id, type: 'plastic', material: 'plastic', color: w.home.color, cp: false, soft: false, ...boxOf(w.home) });
// ønsket som et frivillig delmål rett etter «bygg broen»
export function addWishGoal(L, w, tr) {
  if (!w || !Array.isArray(L.goalList) || L.goalList.some((g) => g.flag === w.flag)) return false;
  const i = L.goalList.findIndex((g) => g.id === w.after); L.goalList.splice(i < 0 ? L.goalList.length : i + 1, 0, { id: 'wish_' + w.id, type: 'flag', flag: w.flag, label: tr('nb', `wish.${w.id}.goal`), en: tr('en', `wish.${w.id}.goal`), done: false }); return true;
}
export const wishState = () => ({ seen: false, taken: false, done: false, floor: 0 });
const mid = (b) => ({ x: (b.min[0] + b.max[0]) / 2, y: b.min[1], z: (b.min[2] + b.max[2]) / 2 });
// Ett steg. c: { player, body, flag (ønsket er oppfylt) }. Gir null | 'see' | 'take' | 'back' | 'home' | 'put' | 'reset'
//  put = flagget er satt (lagret spill): tingen skal ligge hjemme. reset = brettet er startet på nytt.
export function wishStep(s, w, c, dt) {
  const b = c.body, h = w.home.at, p = c.player;
  if (c.flag) { if (s.done) return null; s.done = s.taken = s.seen = true; return 'put'; }
  if (s.done) { Object.assign(s, wishState()); return 'reset'; }
  if (!b?.alive) return null; const q = mid(b);
  if (b.carried && !s.taken) { s.taken = true; return 'take'; }
  if (Math.hypot(q.x - h[0], q.z - h[2]) < WISH.near && Math.abs(q.y - h[1]) < WISH.high) { s.done = true; return 'home'; }
  s.floor = q.y < WISH.floorY ? s.floor + dt : 0; if (s.floor > WISH.floorS) { s.floor = 0; return 'back'; }   // falt ned i gapet: den kan ikke bæres opp igjen
  if (!s.seen && !s.taken && p.onGround && Math.hypot(p.x - h[0], p.z - h[2]) < WISH.seeR && Math.abs(p.y - h[1]) < 5) { s.seen = true; return 'see'; }
  return null;
}
// hvor pila skal peke: tingen, så hjem
export const wishTarget = (w, body) => (body?.carried ? { x: w.home.at[0], y: w.home.at[1], z: w.home.at[2] } : body ? { ...mid(body) } : null);
// legg tingen ett sted og nullstill farten
export function placeThing(b, at) { const s = [0, 1, 2].map((i) => b.max[i] - b.min[i]); b.min = [at[0] - s[0] / 2, at[1], at[2] - s[2] / 2]; b.max = [at[0] + s[0] / 2, at[1] + s[1], at[2] + s[2] / 2]; b.vx = b.vy = b.vz = 0; b.carried = false; }

// ---------- broen med tung last ----------
// { ok, u }: holder broen, og hvor (u) den ryker først når den ikke gjør det. Som generator, så rommet regner i små biter.
export function* carryGen(def, opts) { const r = yield* runSimGen(def, opts), b = [...r.breaks, ...r.linkBreaks].sort((x, y) => x.t - y.t)[0]; return r.result === 'won' ? { ok: true, u: null } : { ok: false, u: b ? b.u : r.figure.u }; }
// skal broen ryke nå? u = Tiny nå, u0 = i forrige bilde
export const heavyBreak = (r, u, u0) => !!r && !r.ok && (Math.abs(u - r.u) < 0.5 || (Number.isFinite(u0) && (u - r.u) * (u0 - r.u) < 0));
// PRØV med tingen i armene: stedets last blir like tung til tingen er hjemme
export function heavyStage(site, on) {
  const g = site?.grid; if (!g?.stage) return false; if (!on) { if (!g.stage0) return false; g.stage = g.stage0; delete g.stage0; return true; }
  if (g.stage0) return false; g.stage0 = g.stage; const k = (v) => +(v * WISH.heavy).toFixed(2); g.stage = { ...g.stage0, massK: k(g.stage0.massK || 1), ...(g.stage0.famMassK ? { famMassK: k(g.stage0.famMassK) } : {}) }; return true;
}
// kameraet svinger rolig mot det som skjedde (TV-en), blir litt og glir tilbake. Svingen er et tillegg til bildet: styringen er urørt. Styrer du, glir den straks tilbake.
export const PAN = { in: 1.8, hold: 3.5, out: 1.4, quick: 0.5, pitch: 0.02 };
const ease = (k) => k * k * (3 - 2 * k), turn = (a, b) => ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
export const panStart = (cam, from, to, pitch = PAN.pitch) => ({ t: 0, k: 0, out: null, dy: turn(cam.yaw, Math.atan2(from.x - to[0], from.z - to[2])), dp: pitch - cam.pitch });
export function panStep(p, dt, busy) {   // -> { yaw, pitch, done } som tillegg
  p.t += dt; if (!p.out && (busy || p.t > PAN.in + PAN.hold)) p.out = { k: p.k, t: 0, T: busy ? PAN.quick : PAN.out };
  if (p.out) { p.out.t += dt; p.k = p.out.k * (1 - ease(Math.min(1, p.out.t / p.out.T))); } else p.k = ease(Math.min(1, p.t / PAN.in));
  return { yaw: p.dy * p.k, pitch: p.dp * p.k, done: !!p.out && p.out.t >= p.out.T };
}

// ---------- se ut av vinduet ----------
// inn: kameraet glir mot ruta. ute: hagen vises. Et lyst slør dekker byttet (øynene venner seg til dagslyset). Styrer du, er du tilbake på LOOK.back sekunder.
export const LOOK = { still: 0.8, in: 1.9, white: 0.45, clear: 0.9, hold: 22, back: 0.45, away: 2.5, seeR: 0.3 };
export const SURPRISES = ['hedgehog', 'balloon', 'squirrel', 'duck', 'rabbit', 'robot'];   // ett nytt for hver gang du ser ut, i denne rekkefølgen
export const surpriseAt = (n) => ({ key: SURPRISES[((n | 0) % SURPRISES.length + SURPRISES.length) % SURPRISES.length], n: Math.min((n | 0) + 1, SURPRISES.length), of: SURPRISES.length, last: (n | 0) + 1 === SURPRISES.length, old: (n | 0) >= SURPRISES.length });
const within = (q, p, m = 0) => p.x > q.x0 - m && p.x < q.x1 + m && p.z > q.z0 - m && p.z < q.z1 + m && Math.abs(p.y - q.y) < 0.3 + m;
export const lookState = () => ({ ph: 'vent', t: 0, k: 0, k0: 0, white: 0, garden: false, armed: true, told: false });
// c: { player, busy (styrer eller åpen meny), slow (Reduser bevegelse: bare sløret) } -> null | 'tell' | 'start' | 'ute' | 'inn'
export function lookStep(s, L, c, dt) {
  const p = c.player, here = p.onGround && within(L, p); s.t += dt;
  if (s.ph === 'vent') {
    if (!s.armed && !within(L, p, LOOK.away)) s.armed = true;
    if (!here || c.busy || !s.armed) { s.t = 0; if (!s.told && p.onGround && within(L.tell, p)) { s.told = true; return 'tell'; } return null; }
    if (s.t < LOOK.still) return null; s.ph = 'inn'; s.t = 0; s.armed = false; s.told = true; return 'start';
  }
  if (s.ph === 'inn') {
    if (c.busy) { s.ph = 'slipp'; s.t = 0; s.k0 = s.k; s.w0 = s.white; return 'inn'; }
    s.k = c.slow ? 0 : ease(Math.min(1, s.t / LOOK.in)); s.white = ease(Math.max(0, Math.min(1, (s.t - LOOK.in + LOOK.white) / LOOK.white)));
    if (s.t >= LOOK.in) { s.ph = 'ute'; s.t = 0; s.garden = true; s.white = 1; return 'ute'; } return null;
  }
  if (s.ph === 'ute') {
    s.white = 1 - ease(Math.min(1, s.t / LOOK.clear));
    if (c.busy || s.t > LOOK.hold) { s.ph = 'slipp'; s.t = 0; s.k0 = 0; s.w0 = 1; s.garden = false; s.k = 0; s.white = 1; return 'inn'; } return null;
  }
  const o = 1 - ease(Math.min(1, s.t / LOOK.back)); s.k = s.k0 * o; s.white = s.w0 * o; if (s.t >= LOOK.back) { s.ph = 'vent'; s.t = 0; s.k = s.white = 0; } return null;
}

// ---------- vaske støv ----------
// Ruta er delt i striper. Hver stripe har to lag: ett tas når Tiny går mot høyre med fillen, ett når Tiny går mot venstre. Fram og tilbake gjør den ren, også helt ute ved kantene der Tiny snur.
export const WASH = { cols: 22, reach: 1.7, v: 0.4, up: 4, lost: 1.5, dark: 0.84, light: 1.12, start: 6 };
export const washState = (w) => ({ a: new Uint8Array(WASH.cols).fill(1), b: new Uint8Array(WASH.cols).fill(1), done: false, taken: false, told: false, half: false, low: 0, aim: -1, x: w.x0 });
export const washX = (w, i) => w.x0 + (i + 0.5) * (w.x1 - w.x0) / WASH.cols;
export const washDirt = (s) => { let n = 0; for (let i = 0; i < WASH.cols; i++) n += s.a[i] + s.b[i]; return n / (2 * WASH.cols); };
// c: { player, body, flag } -> { ev: null | 'tell' | 'take' | 'half' | 'done' | 'put' | 'reset' | 'back', cols: [striper som ble tørket nå] }
export function washStep(s, w, c, dt) {
  const b = c.body, p = c.player, cols = [], out = (ev) => ({ ev, cols });
  if (c.flag) { if (s.done) return out(null); s.a.fill(0); s.b.fill(0); s.done = s.taken = s.told = s.half = true; return out('put'); }
  if (s.done) { Object.assign(s, washState(w)); return out('reset'); }
  if (!b?.alive) return out(null);
  if (!b.carried) { s.low = b.min[1] < w.lo ? s.low + dt : 0; if (s.low > WASH.lost) { s.low = 0; return out('back'); } if (!s.told && p.onGround && within(w.tell, p)) { s.told = true; return out('tell'); } return out(null); }
  s.low = 0; if (!s.taken) { s.taken = s.told = true; for (let i = 0; i < WASH.start; i++) { s.a[i] = 0; cols.push(i); } return out('take'); }   // enden der fillen ligger får første lag med en gang, så én tur fram og tilbake er nok
  if (Math.abs(p.vx) > WASH.v && p.y > w.y - 1.2 && p.y < w.y + WASH.up) { const L = p.vx > 0 ? s.a : s.b; for (let i = 0; i < WASH.cols; i++) if (L[i] && Math.abs(washX(w, i) - p.x) < WASH.reach + (i === 0 || i === WASH.cols - 1 ? 1.5 : 0)) { L[i] = 0; cols.push(i); } }
  if (!cols.length) return out(null); const d = washDirt(s); if (d === 0) { s.done = true; return out('done'); } if (!s.half && d <= 0.56) { s.half = true; return out('half'); } return out(null);
}
// pila: fillen, så den enden som er lengst unna og fortsatt skitten (holdes til den er tørket, så pila ikke hopper)
export function washTarget(s, w, body, p) {
  if (!body?.carried) return body ? { ...mid(body) } : null; const dirty = (i) => i >= 0 && (s.a[i] || s.b[i]);
  if (!dirty(s.aim)) { s.aim = -1; let far = -1; for (let i = 0; i < WASH.cols; i++) if (dirty(i) && Math.abs(washX(w, i) - p.x) > far) { far = Math.abs(washX(w, i) - p.x); s.aim = i; } }
  return s.aim < 0 ? null : { x: Math.max(16, Math.min(34.5, washX(w, s.aim))), y: w.y, z: -20 };
}
