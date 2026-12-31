// R447: KLIPP av turen over broen: format, størrelse, filnavn, når knappen vises, og kortet.
import assert from 'node:assert/strict';
import { CLIP, CLIP_TYPES, clipType, clipSupport, clipSize, clipName, clipExt, clipAvail } from './clip_logic.js';
import { createClip } from './clip_view.js';
import { tl } from './i18n.js';
assert.equal(clipType(() => true), CLIP_TYPES[0]); assert.ok(/mp4/.test(CLIP_TYPES[0]), 'mp4 først (iPhone)'); assert.equal(clipType((t) => /webm/.test(t) && !/opus/.test(t)), 'video/webm'); assert.equal(clipType(() => false), null); assert.equal(clipType(() => { throw new Error('x'); }), null);
const win = (o = {}) => ({ MediaRecorder: Object.assign(function () {}, { isTypeSupported: () => true }), HTMLCanvasElement: { prototype: { captureStream() {} } }, ...o });
assert.equal(clipSupport(win()), CLIP_TYPES[0]); for (const w of [undefined, {}, win({ MediaRecorder: undefined }), win({ HTMLCanvasElement: { prototype: {} } }), win({ MediaRecorder: function () {} })]) assert.equal(clipSupport(w), null);
for (const [w, h] of [[1170, 2532], [2532, 1170], [390, 664], [1, 1]]) { const z = clipSize(w, h); assert.ok(z.w % 2 === 0 && z.h % 2 === 0 && Math.max(z.w, z.h) <= CLIP.long && z.w > 0 && z.h > 0); if (w > 100) assert.ok(Math.abs(z.w / z.h - w / h) < 0.01, 'samme form'); }
assert.equal(clipSize(390, 664).h, 664, 'aldri forstørret'); assert.equal(clipExt('video/mp4;codecs=x'), 'mp4'); assert.equal(clipName('video/webm', 2), 'tinylittleme-bro-2.webm'); assert.equal(clipName('video/mp4', NaN), 'tinylittleme-bro-1.mp4');
const ok = { type: 'video/mp4', world: true, done: true, args: true }; assert.equal(clipAvail(ok), true); for (const k of ['type', 'world', 'done', 'args']) assert.equal(clipAvail({ ...ok, [k]: null }), false, k); assert.equal(clipAvail({ ...ok, replaying: true }), false); assert.equal(clipAvail({ ...ok, busy: true }), false); assert.equal(clipAvail(), false);
{ const v = createClip({}, {}); assert.equal(v.type, null); assert.equal(v.start(), false); v.frame(); v.stop(true); v.close(); assert.equal(v.on, false); }   // uten støtte skjer ingenting
for (const l of ['nb', 'en']) for (const k of ['btn', 'rec', 'title', 'say', 'sayFile', 'share', 'save', 'close', 'fail']) { const x = tl(l, 'clip.' + k); assert.ok(x && x !== 'clip.' + k, `${l} ${k}`); }
console.log('klipp ok');
