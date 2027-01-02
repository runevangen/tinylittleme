// R456 (fra Rune): GULVPOSTEN: avisforsiden som spretter fram når broen holder, i stedet for den lange teksten øverst. Ren logikk (ingen DOM, testes i node: test_avis.mjs).
// Visningen er avis_view.js, koblingen i build.js. Detaljene (kostnad, sekk, hvorfor den holdt) ligger bak ⓘ.
export const AVIS = { ratio: 1.6, w: 480, h: 300, maxW: 300, minPhoto: 84, photoK: 0.52, gap: 8 };
// måten broen er bygd på (svaret fra winReply i kunde_logic.js) -> overskrift
const HOW = { cable: 'cable', rope: 'rope', steel: 'steel', prop: 'prop', trussSteel: 'truss', truss: 'truss', spring: 'spring' };
export const AVIS_KEYS = ['more', 'over', 'held', 'sack1', 'sack2', 'sack3', 'near', 'three', 'cable', 'rope', 'steel', 'prop', 'truss', 'spring', 'bue', 'heng', 'kran', 'fjaer', 'sving', 'vinde', 'pause', 'plain1', 'plain2', 'plain3'].map((k) => 'avis.' + k);
// hvilke overskrifter som er sanne for denne turen. more: flere laster igjen, over: for dyr, lack: holdt, men ikke på måten stedet ba om, lv: sekken han bar (0–3), how: nøkkelen fra winReply, type: brotypen i Verkstedet, pause: han hvilte midt på (R453)
export function headlines({ more = false, over = false, lack = false, lv = 0, close = false, stars = 0, how = '', type = '', pause = false } = {}) {
  if (more) return ['avis.more']; if (lack) return ['avis.held']; if (over) return ['avis.over'];
  const bt = [...(pause ? ['avis.pause'] : []), ...(type ? ['avis.' + type] : [])]; if (lv > 0) return [...bt, 'avis.sack' + Math.min(3, lv)]; if (bt.length) return bt;
  const h = HOW[String(how).replace('kunde.w.', '')], out = [close ? 'near' : '', stars >= 3 ? 'three' : '', h || ''].filter(Boolean);
  return (out.length ? out : ['plain1', 'plain2', 'plain3']).map((k) => 'avis.' + k);
}
// bytter mellom de sanne overskriftene, så to turer på rad ikke får den samme når det finnes flere
export function pickHeadline(list, last = '') { if (!list.length) return ''; const i = list.indexOf(last); return list[(i + 1) % list.length]; }
// bildet tas med avisens eget kamera mens Tiny er inne på broen, når ingen stolpe eller skråstav står foran. lo..hi: delen av gapet der bildet kan tas
export const SHOT = { lo: 0.18, hi: 0.82, free: 0.55, better: 0.12, body: 0.75, min: 6.5, max: 10, room: 1.35, fov: 26, up: 0.17 };
// avstanden fra Tiny (midt på kroppen) til nærmeste stav som ikke er vei. segs: [[u1, v1, u2, v2]]
export function clearance(x, y, segs) {
  let m = 9; for (const [a, b, c, d] of segs) { const dx = c - a, dy = d - b, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / L)) : 0; m = Math.min(m, Math.hypot(a + t * dx - x, b + t * dy - y)); } return m;
}
// skal bildet tas nå? best: klaringen på bildet vi alt har (-1 = ingen). Et nytt bilde tas bare når det blir tydelig bedre.
export const wantShot = (k, clear, best) => k >= SHOT.lo && k <= SHOT.hi && best < SHOT.free && clear > best + (best < 0 ? 0 : SHOT.better);
// kameraet: rett fra siden, litt ovenfra, hele broen i bildet (lange broer: den delen Tiny er på). Gir { x, y, d, w }: punktet det ser på, avstanden og bredden. aspect: lerretets
export function shotCam({ a, b, x, v, aspect }) {
  const span = Math.abs(b - a), w = Math.max(SHOT.min, Math.min(SHOT.max, span * SHOT.room)), mid = (a + b) / 2, r = Math.max(0, span * SHOT.room / 2 - w / 2), h = w / AVIS.ratio;
  const high = Math.max(h, w / aspect); return { x: Math.max(mid - r, Math.min(mid + r, x)), y: v + h * 0.1, w, d: high / 2 / Math.tan(SHOT.fov * Math.PI / 360) };
}
// utsnittet midt i lerretet med formen til avisbildet
export function photoRect(W, H, aspectW = 1) { const w = Math.min(W, H * AVIS.ratio) * aspectW, h = w / AVIS.ratio; return { x: (W - w) / 2, y: (H - h) / 2, w, h }; }
// plassen til avisen: under det som står øverst, over kortet, midt i. Null når det ikke er plass.
export function paperBox({ left, right, top, bottom }) {
  const w = Math.min(AVIS.maxW, right - left - 2 * AVIS.gap), h = bottom - top - 2 * AVIS.gap; if (w < 160 || h < 150) return null;
  return { x: Math.round((left + right) / 2), y: Math.round(top + AVIS.gap), w: Math.round(w), h: Math.round(h), photo: Math.round(Math.max(AVIS.minPhoto, Math.min(w * AVIS.photoK, h - 122))) };
}
// R471: avisen skal ikke dekke trollmannen: plassen kuttes på den siden av ham som gir mest rom (til siden, over eller under). Er det for trangt, brukes hele plassen som før.
export const WIZGAP = 14;
export function besideWiz(b, w) {
  if (!w || w.x1 <= b.left || w.x0 >= b.right || w.y1 <= b.top || w.y0 >= b.bottom) return b;
  const c = [{ ...b, right: Math.min(b.right, w.x0 - WIZGAP) }, { ...b, left: Math.max(b.left, w.x1 + WIZGAP) }, { ...b, bottom: Math.min(b.bottom, w.y0 - WIZGAP) }, { ...b, top: Math.max(b.top, w.y1 + WIZGAP) }]
    .map((q) => { const p = paperBox(q); return p && p.h >= AVIS.minPhoto + 122 ? { q, a: p.w * Math.min(p.h, 320) } : null; }).filter(Boolean).sort((x, y) => y.a - x.a);
  return c.length ? c[0].q : b;
}
