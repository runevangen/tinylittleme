// R196: lyd på hendelser etter R99 (fjær, trinse, live-vekt, hint, sekvens, nødvendig bygg, skannet rom) og varianter per underlag. Kjøres i node.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EVENT_SOUNDS, isEventKind, kindOf, createSpringSound, createLiveSound, createBendSound, bendPitch, BEND, bendLine, SP, sndLog } from './audio_events_logic.js';
import { makeVariation, VARIANTS, shouldVary } from './audio_fx.js';
import { SOUND_LIST } from './audio.js';

// 1. hver ny lyd har kanal i mikseren (gruppe Bygging), er variert, har tekst på begge språk og er koblet inn i spillet
const rd = (f) => fs.readFileSync(f, 'utf8');
const i18n = rd('i18n.js'), main = rd('main.js'), idx = rd('index.html'), build = rd('build.js'), audioSrc = rd('audio.js');
for (const id of Object.keys(EVENT_SOUNDS)) {
  const sd = SOUND_LIST.find((s) => s.id === id); assert.ok(sd && sd.group === 'Bygging', `${id} mangler i mikseren`);
  assert.ok(shouldVary(id), `${id} varierer ikke`);
  assert.equal((i18n.match(new RegExp(`'snd\\.${id}'`, 'g')) || []).length, 2, `${id}: tekst på norsk og engelsk`);
  assert.match(audioSrc, new RegExp(`case '${id}':`), `${id}: forhåndsvisning`);
  assert.ok(main.includes(`'${id}'`), `${id}: buildAudio i main.js`);
  for (const k of EVENT_SOUNDS[id]) assert.ok(isEventKind(id, k));
}
assert.equal(kindOf('bhelp', 'ukjent'), 'hint'); assert.equal(kindOf('bseq', 'done'), 'done');
assert.ok(idx.includes("'audio_events_logic'"), 'modulen må ligge i files i index.html');
assert.equal(new Set(SOUND_LIST.map((s) => s.id)).size, SOUND_LIST.length);
// hendelsene er koblet til de riktige stedene
assert.match(build, /spSnd\.step\(sim\.pose\(\)\.links/); assert.match(build, /audio\?\.bhelp\?\.\('hint'\)/); assert.match(build, /audio\?\.bhelp\?\.\('show'\)/);
assert.match(build, /audio\?\.breq\?\.\('open'\)/); assert.match(build, /audio\?\.breq\?\.\('close'\)/); assert.match(build, /audio\?\.blive\?\.\('ants'\)/); assert.match(build, /liveSnd\.bend/);
assert.match(main, /audio\?\.bseq\?\.\('start'\)/); assert.match(main, /audio\?\.bseq\?\.\('done'\)/); assert.match(main, /audio\?\.breq\?\.\('card'\)/);
assert.match(rd('leditor_view.js'), /ctx\.sfx\?\.\('fit'\)/); assert.match(rd('leditor_view.js'), /ctx\.sfx\?\.\('stairs'\)/);
assert.match(rd('main.js'), /createLeditorView\([^\n]*sfx: \(k\) => \{[^\n]*bscan/, 'getLed gir leditor-visningen sfx (bscan)');

// 2. fjær: strekk gir «stretch», slipp gir «release», ingen støy i ro, nedkjøling, brudd stopper lyden
{
  const sp = createSpringSound(), A = { u: 0, v: 0 }, link = (len, extra = {}) => ({ id: 'l1', kind: 'spring', broken: false, a: A, b: { u: len, v: 0 }, len: 4, ...extra });
  let t = 0; const evs = [];
  const run = (len, n = 1) => { for (let i = 0; i < n; i++) { t += 1 / 60; evs.push(...sp.step([link(len)], t)); } };
  run(4, 60); assert.equal(evs.length, 0, 'ro gir ingen lyd');
  for (let i = 1; i <= 12; i++) run(4 + i * 0.2);          // strekkes raskt: strekk fra 0 til 0,6 på 0,2 s = 3/s
  assert.ok(evs.some((e) => e.kind === 'stretch' && e.snd === 'bspring' && e.k > 0.1), 'strekk gir lyd');
  const n1 = evs.length; assert.ok(n1 <= 2, 'nedkjøling: høyst to på 0,2 s, fikk ' + n1);
  run(6.4, 30); const n2 = evs.length; assert.equal(n2, n1, 'stille strekk gir ingen lyd');
  for (let i = 1; i <= 8; i++) run(6.4 - i * 0.3);         // slipp: raskt tilbake
  assert.ok(evs.some((e) => e.kind === 'release'), 'slipp gir lyd');
  const sp2 = createSpringSound(); sp2.step([link(4)], 0); assert.equal(sp2.step([link(9, { broken: true })], 0.02).length, 0, 'brutt fjær er stille');
  assert.equal(createSpringSound().step([{ id: 'x', kind: 'tape', a: A, b: A }], 0).length, 0);
}
// 3. trinse: tauet renner = lyd, stille når det står, begrenset tetthet
{
  const sp = createSpringSound(), W = { u: 0, v: 5 };
  const pl = (ua, ub) => ({ id: 'p', kind: 'pulley', broken: false, a: { u: -2, v: ua }, b: { u: 2, v: ub }, w: W, len: 8 });
  let t = 0, runs = 0, still = 0;
  for (let i = 0; i < 30; i++) { t += 1 / 60; still += sp.step([pl(2, 2)], t).length; }
  assert.equal(still, 0);
  for (let i = 0; i < 60; i++) { t += 1 / 60; runs += sp.step([pl(2 + i * 0.05, 2 - i * 0.05)], t).filter((e) => e.snd === 'bpulley' && e.kind === 'run').length; }
  assert.ok(runs >= 3 && runs <= 7, 'trinsa låter jevnt, ikke hver ramme: ' + runs);
  assert.ok(SP.runCool >= 0.1);
}
// 4. live-vekt: bøyer seg gir lyd én gang til den slapper av
{
  const l = createLiveSound(); assert.equal(l.bend('s', 0.01), null);
  const a = l.bend('s', 0.2); assert.ok(a && a.snd === 'blive' && a.kind === 'bend');
  assert.equal(l.bend('s', 0.3), null, 'ikke igjen mens det bøyer seg'); l.bend('s', 0.0); assert.ok(l.bend('s', 0.2), 'igjen etter at det slapp');
  assert.equal(l.bend('t', 0.2).kind, 'bend', 'hvert sted for seg');
}
// 4b. R422: knirk som følger bøyningen: dypere og kraftigere jo mer broen gir etter, stille når tiny står i ro
{
  const cross = (top) => { const b = createBendSound(), out = []; for (let i = 0; i <= 180; i++) { const s = b.step('x', top * Math.sin(Math.PI * i / 180), i / 60, 'wood'); if (s) out.push({ ...s, t: i / 60 }); } return { out, end: b.end('x'), again: b.end('x') }; };
  const weak = cross(0.45), strong = cross(0.12), stiff = cross(0.02), low = (c) => Math.min(...c.out.map((s) => s.pitch)), loud = (c) => Math.max(...c.out.map((s) => s.k));
  assert.ok(weak.out.length >= 3 && weak.out.length <= 8, `svak bro: ${weak.out.length} knirk`); assert.ok(strong.out.length >= 1 && strong.out.length < weak.out.length, 'sterk bro knirker sjeldnere'); assert.equal(stiff.out.length, 0, 'en bro som nesten ikke bøyer seg er stille');
  assert.ok(low(weak) < low(strong) - 0.1 && loud(weak) > loud(strong), 'svak bro låter dypere og kraftigere');
  for (let i = 1; i < weak.out.length; i++) assert.ok(weak.out[i].t - weak.out[i - 1].t >= BEND.gap - 1e-9, 'aldri tettere enn gap');
  assert.ok(weak.end.n === weak.out.length && weak.end.max > 0.95 && weak.again === null && stiff.end === null); assert.match(bendLine('lab1', weak.end), /R422 .*lab1.*knirk/);
  const b = createBendSound(); let n = 0; for (let i = 0; i < 600; i++) if (b.step('x', 0.3 + 0.01 * Math.sin(i / 5), i / 60)) n++; assert.equal(n, 1, 'i ro: bare det første knirket');
  assert.ok(bendPitch(0) === 1 && bendPitch(1) === BEND.low && bendPitch(9) === BEND.low); assert.match(build, /bendSnd\.step\(/); assert.match(build, /bendSnd\.end\(/);
}
assert.match(sndLog('bspring', 'stretch', 0.5), /lyd: bspring stretch 0\.50/);

// 5. varianter: per underlag minst 3 (alle 6), aldri samme to ganger på rad, heller ikke over pose-grensen
for (const rng of [() => 0.5, Math.random, () => 0, () => 0.999, (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })()]) {
  const v = makeVariation(rng);
  for (const surf of ['wood', 'tile', 'soft', 'paper', 'plastic', 'metal', 'glass', 'wicker']) for (const base of ['step:', 'land:']) {
    const key = base + surf, seen = new Set(); let prev = -1;
    for (let i = 0; i < 60; i++) { const r = v.pick(key); assert.notEqual(r.idx, prev, `${key}: samme variant to ganger`); prev = r.idx; seen.add(r.idx); if (i < VARIANTS) assert.equal(seen.size, i + 1, 'alle seks før noen går igjen'); }
    assert.ok(seen.size >= 3 && seen.size === VARIANTS, `${key}: ${seen.size} varianter`);
  }
}
{ const v = makeVariation(Math.random); for (let i = 0; i < 12; i++) v.pick('a'); for (let i = 0; i < 5; i++) v.pick('b'); assert.equal(v.count('a'), 12); assert.equal(v.count('b'), 5); }
// skritt og landing bruker egen variantrekke per underlag
assert.match(audioSrc, /'land:' \+ \(STEP\[kind\]/); assert.match(audioSrc, /vary\.pick\(vkey\)/);
console.log('R196 lyd på hendelser og varianter: OK');
