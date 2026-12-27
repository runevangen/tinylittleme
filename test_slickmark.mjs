// node test_slickmark.mjs: R229, tydelig negativ markering av glatte flater: gripbarhet, varsel, tekster, innstilling.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SLICKMARK, slickGrabNear, createSlickWarn } from './slickmark_logic.js';
import { P, box, newPlayer, step, findReachTarget } from './physics.js';
import { DICT_KEYS } from './i18n.js';

const player = (x, y, z) => { const p = newPlayer(x, y, z); p.x = x; p.y = y; p.z = z; p.fx = 1; p.fz = 0; return p; };
const mk = (slick, extra = {}) => ({ boxes: [box('floor', -10, 30, -2, 0, -10, 30, { id: 'gulv' }), box('metal', 1, 4, 0, 3, -1, 1, { id: 'kasse', slick, ...extra })], ropes: [] });
const HW = P.w / 2, H = P.h;

// glatt kasse rett foran: funnet, men ikke som REKK UT-mål
{ const L = mk(true), p = player(1 - HW - 0.2, 0, 0);
  assert.equal(slickGrabNear(p, L, { HW, H })?.id, 'kasse', 'glatt flate innen rekkevidde');
  assert.equal(findReachTarget(p, mk(true, { grip: true })), null, 'glatt gripeflate rekkes ikke ut mot (R229)');
  assert.ok(findReachTarget(p, mk(false, { grip: true })), 'vanlig grep tas som før');
  P.slickNoGrab = false; assert.ok(findReachTarget(p, mk(true, { grip: true })), 'valget av: som før'); P.slickNoGrab = true; }
// vanlig kasse, for langt unna, bak figuren, oljeflekk på gulvet, bærer: ingen treff
{ const p = player(1 - HW - 0.2, 0, 0);
  assert.equal(slickGrabNear(p, mk(false), { HW, H }), null, 'ikke glatt');
  assert.equal(slickGrabNear(player(-5, 0, 0), mk(true), { HW, H }), null, 'for langt unna');
  const q = player(1 - HW - 0.2, 0, 0); q.fx = -1; assert.equal(slickGrabNear(q, mk(true), { HW, H }), null, 'ser bort');
  const oil = { boxes: [box('plastic', 1, 4, 0, 0.2, -1, 1, { id: 'olje', slick: true })] }; assert.equal(slickGrabNear(p, oil, { HW, H }), null, 'olje på gulvet er ingen flate å gripe');
  const c = player(1 - HW - 0.2, 0, 0); c.carry = {}; assert.equal(slickGrabNear(c, mk(true), { HW, H }), null, 'bærer noe'); }
// varsel: ett per pause, telles
{ const w = createSlickWarn(), t = { id: 'kasse' };
  assert.equal(w.press(0, null), null);
  assert.equal(w.press(10, t).show, true); assert.equal(w.press(10.5, t).show, false, 'pause'); assert.equal(w.press(10 + SLICKMARK.cooldown + 0.1, t).show, true); assert.equal(w.count, 2); }
// fysikk: GREP mot glatt kasse gir ikke grep (figuren står på gulvet)
{ const L = mk(true, { grip: true }), p = player(1 - HW - 0.2, 0, 0); for (let i = 0; i < 30; i++) step(p, { mx: 0, mz: 0, grabPressed: i === 0 }, 1 / 60, L); assert.notEqual(p.state, 'climb', 'glatt grep tas ikke'); }
// tekster og innstilling
for (const l of ['nb', 'en']) assert.ok(DICT_KEYS[l].includes('slick.nograb'), `${l}: slick.nograb`);
{ const m = fs.readFileSync('main.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8');
  assert.ok(/fl\('slickmark', 'hjelp'/.test(m), 'valg i ⚙ Hjelp'); assert.ok(m.includes("logEv('glatt', `kan ikke gripes"), 'logg'); assert.ok(idx.includes("'slickmark_logic'"), 'modul i files');
  assert.ok(/slickmark:/.test(fs.readFileSync('settings_text.js', 'utf8'))); }
// tegnekall: markeringen er ett mesh per glatt boks (ingen ekstra per flate)
{ const rv = fs.readFileSync('readable_view.js', 'utf8'); assert.ok(/slicks\.push\(/.test(rv) && !/scene\.add\(side/.test(rv)); }
assert.ok(/b\.type === 'floor'\) continue;/.test(fs.readFileSync('readable_view.js', 'utf8')), 'R399: ikke merke på selve gulvet');
{ const m = fs.readFileSync('main.js', 'utf8'); assert.ok(/let benchOn = false;/.test(m) && /fl\('bench', 'admin'/.test(m) && /adminOn \? `<button class="mbtn sec" id="mBench"/.test(m), 'R399: prøvebenken ligger ikke over brettene'); }
console.log('test_slickmark ok');
