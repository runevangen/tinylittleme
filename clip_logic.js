// R447 (fra Rune): KLIPP av turen over broen. Ren logikk (ingen DOM, testes i node: test_clip.mjs). Opptaket er clip_view.js, og turen spilles på nytt av build.js (samme bygg, samme sekk, ingen ny bokføring).
export const CLIP = { fps: 30, long: 1280, bps: 6e6, maxS: 40, tail: 0.7, slice: 1000 };   // long: lengste side i bildet; maxS: lengste klipp; tail: litt av jubelen eller sjokket etter at turen er over
// iPhone lager mp4. Andre nettlesere lager webm hvis de ikke kan mp4
export const CLIP_TYPES = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const clipType = (ok) => CLIP_TYPES.find((t) => { try { return !!ok(t); } catch { return false; } }) || null;
// kan denne nettleseren lage klipp? w = window
export function clipSupport(w) {
  const MR = w?.MediaRecorder, C = w?.HTMLCanvasElement; if (!MR || typeof MR.isTypeSupported !== 'function' || typeof C?.prototype?.captureStream !== 'function') return null;
  return clipType((t) => MR.isTypeSupported(t));
}
// størrelsen på videoen: samme form som skjermen, lengste side høyst `long`, og partall (videoformatene krever det)
export function clipSize(w, h, long = CLIP.long) { const k = Math.min(1, long / Math.max(1, w, h)), e = (x) => Math.max(2, Math.round(x * k / 2) * 2); return { w: e(w), h: e(h) }; }
export const clipExt = (type) => (/mp4/.test(type || '') ? 'mp4' : 'webm');
// navnet på filen: bare spillet og et tall, aldri navn, kode eller sted
export const clipName = (type, n = 1) => `tinylittleme-bro-${Math.max(1, Math.round(n) || 1)}.${clipExt(type)}`;
// knappen vises på resultatkortet når en tur er ferdig, i 3D-visningen, og nettleseren kan lage video
export const clipAvail = ({ type = null, world = false, done = false, replaying = false, busy = false, args = false } = {}) => !!(type && world && done && args && !replaying && !busy);
