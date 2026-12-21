// R341: lyd som bygger spenning på broen. Knirket følger høyeste belastning (tettere, høyere, lysere nær grensen, klang per materiale),
// stillhet (ca. 0,3 s) før første brudd, komisk landing én gang per runde, og koblingene i audio.js, build.js, main.js og index.html.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { TENSION, creakPlan, topLoad, tensionMat, matOfType, createTension, hushLine, comicLine, runLine } from './build_tension_logic.js';
import { SOUND_LIST } from './audio.js';

// ---- knirket avhenger av belastningen ----
{
  assert.equal(creakPlan(0).on, false, 'ingen last: stille');
  assert.equal(creakPlan(0.2).on, false, 'tåler lasten godt: stille');
  const lo = creakPlan(0.35), mid = creakPlan(0.65), hi = creakPlan(0.95), top = creakPlan(1);
  assert.ok(lo.on && mid.on && hi.on);
  assert.ok(lo.gap > mid.gap && mid.gap > hi.gap && hi.gap >= top.gap, 'tettere jo nærmere bruddet');
  assert.ok(lo.gap > 1, 'sjeldent ved lav last (over ett sekund mellom)');
  assert.ok(top.gap <= 0.2, 'tett ved grensen');
  assert.ok(lo.gain < mid.gain && mid.gain < hi.gain, 'høyere jo nærmere bruddet');
  assert.ok(lo.gain <= 0.3, 'svakt ved lav last');
  assert.ok(lo.pitch < hi.pitch, 'lysere nær grensen');
  // monotont over hele området
  let prev = creakPlan(TENSION.min);
  for (let r = TENSION.min + 0.01; r <= 1.0001; r += 0.01) { const p = creakPlan(r); assert.ok(p.gap <= prev.gap + 1e-9 && p.gain >= prev.gain - 1e-9, 'monotont ved ' + r.toFixed(2)); prev = p; }
  // materialet
  assert.equal(creakPlan(0.5, 'steel').mat, 'steel'); assert.equal(creakPlan(0.5, 'cable').mat, 'rope'); assert.equal(creakPlan(0.5, 'rope').mat, 'rope'); assert.equal(creakPlan(0.5, 'tull').mat, 'wood');
  assert.equal(tensionMat('wood'), 'wood');
  assert.equal(matOfType('rod_steel_3'), 'steel'); assert.equal(matOfType('rod_wood_2'), 'wood'); assert.equal(matOfType('rod_cable_4'), 'cable'); assert.equal(matOfType('plank_s'), 'wood'); assert.equal(matOfType('ruler'), 'steel');
}

// ---- høyeste belastning på broen ----
{
  const ax = [
    { id: 'a', type: 'rod_wood_2', nc: 50, nt: 0, pcr: 100, ccap: 200, tcap: 300, broken: false },     // 50 % trykk
    { id: 'b', type: 'rod_steel_2', nc: 0, nt: 270, pcr: 100, ccap: 200, tcap: 300, broken: false },   // 90 % strekk
    { id: 'c', type: 'rod_rope_2', nc: 0, nt: 999, pcr: 1, ccap: 1, tcap: 1, broken: true },           // brukket teller ikke
  ];
  const t = topLoad(ax);
  assert.equal(t.id, 'b'); assert.equal(t.mat, 'steel'); assert.ok(Math.abs(t.r - 0.9) < 1e-9);
  assert.deepEqual(topLoad([]), { r: 0, mat: 'wood', id: null });
  assert.deepEqual(topLoad(null), { r: 0, mat: 'wood', id: null });
  const t2 = topLoad(ax, [{ stress: 0.97, mat: 'rope', id: 'k' }]); assert.equal(t2.id, 'k'); assert.equal(t2.mat, 'rope', 'knirk-hendelser (klassisk bygging) teller også');
  assert.ok(topLoad([{ id: 'x', nc: 1e9, pcr: 1, ccap: 1, tcap: 1 }]).r <= 1.5, 'tak');
}

// ---- én stemme: knirk over tid følger lasten ----
{
  const count = (r, secs = 10, mat = 'wood') => { const T = createTension(); T.reset('s'); let n = 0; for (let t = 0; t < secs; t += 1 / 60) n += T.feed(t, r, mat).filter((x) => x.snd === 'creak').length; return n; };
  const n0 = count(0.1), n1 = count(0.4), n2 = count(0.7), n3 = count(0.93);
  assert.equal(n0, 0, 'ingen knirk når broen tåler lasten godt');
  assert.ok(n1 >= 3 && n1 <= 10, 'sjeldent ved lav last: ' + n1);
  assert.ok(n1 < n2 && n2 < n3, `tettere med lasten: ${n1} < ${n2} < ${n3}`);
  assert.ok(n3 >= 40, 'tett nær grensen: ' + n3);
  const T = createTension(); T.reset('s'); const c = T.feed(0, 0.8, 'steel').find((x) => x.snd === 'creak'); assert.equal(c.mat, 'steel'); assert.ok(c.k > 0 && c.k <= 1 && c.pitch > 1);
}

// ---- stillhet før første brudd ----
{
  // a) bruddet kommer midt i knirket: bruddlyden venter til det har vært stille i 0,3 s, og alt dempes så lenge
  const T = createTension(); T.reset('s');
  let lastC = -1; for (let t = 0; t <= 1 + 1e-9; t += 1 / 60) if (T.feed(t, 0.9).some((x) => x.snd === 'creak')) lastC = t;
  assert.ok(lastC > 0.6);
  T.feed(1, 0.9); T.noise(1);   // et varsel akkurat nå: stillheten måles fra det
  const b = T.brk(1);
  assert.equal(b.length, 1); assert.equal(b[0].snd, 'hush'); assert.ok(Math.abs(b[0].dur - TENSION.hush) < 1e-9, 'ca. 0,3 s stille'); assert.ok(b[0].first);
  assert.ok(TENSION.hush >= 0.25 && TENSION.hush <= 0.35);
  assert.ok(T.quiet(1.1) && T.silent(1.1), 'stille rett etter');
  assert.equal(T.feed(1.1, 0.99).length, 0, 'ingen knirk i stillheten');
  assert.deepEqual(T.brk(1.15), [], 'nye brudd i stillheten venter');
  assert.deepEqual(T.due(1.2), []);
  const late = T.feed(1 + TENSION.hush + 0.001, 0.5);
  assert.equal(late.filter((x) => x.snd === 'break').length, 2, 'så bruddlyden (og det som kom i stillheten)');
  assert.ok(late[0].first);
  assert.ok(!T.quiet(1.5));
  assert.deepEqual(T.brk(2), [{ snd: 'break', first: false }], 'senere brudd: rett på');
  assert.equal(T.stats.delayed, 1); assert.ok(T.stats.broke);
}
{
  // b) broen holder pusten ved grensen: stille fra 96 %, og har det vært stille lenge nok, smeller det med en gang
  const T = createTension(); T.reset('s');
  let creaks = 0; for (let t = 0; t < 1; t += 1 / 60) creaks += T.feed(t, 0.9).filter((x) => x.snd === 'creak').length;
  assert.ok(creaks > 0);
  const h = T.feed(1, 0.97); assert.ok(h.some((x) => x.snd === 'hush'), 'stille ved grensen'); assert.ok(!h.some((x) => x.snd === 'creak'));
  for (let t = 1; t < 1.4; t += 1 / 60) assert.ok(!T.feed(t, 0.98).some((x) => x.snd === 'creak'), 'ingen knirk mens den holder pusten');
  assert.ok(T.quiet(1.39)); assert.ok(!T.silent(1.39), 'varselet (R247) får spilles mens broen holder pusten');
  assert.deepEqual(T.brk(1.4), [{ snd: 'break', first: true }], 'stille i 0,4 s allerede: bruddet kommer straks');
  assert.equal(T.stats.delayed, 0);
}
{
  // c) stille bare i 0,1 s (siste knirk ved 0): bruddlyden venter resten (0,2 s)
  const T = createTension(); T.reset('s'); assert.ok(T.feed(0, 0.9).some((x) => x.snd === 'creak')); T.feed(0.05, 0.97); const b = T.brk(0.1);
  assert.equal(b[0].snd, 'hush'); assert.ok(Math.abs(b[0].dur - (TENSION.hush - 0.1)) < 1e-9);
  assert.deepEqual(T.due(0.2), []); assert.deepEqual(T.due(0.31), [{ snd: 'break', first: true }]);
}
{
  // d) står ved grensen uten å ryke: knirker igjen etter hushMax
  const T = createTension(); T.reset('s'); T.feed(0, 0.97);
  let n = 0; for (let t = 0; t < TENSION.hushMax + 0.5; t += 1 / 60) n += T.feed(t, 0.97).filter((x) => x.snd === 'creak').length;
  assert.ok(n > 0, 'stillheten varer ikke evig'); assert.ok(!T.quiet(TENSION.hushMax + 0.1));
}
{
  // e) ny runde (nytt sim-objekt): nullstilt
  const T = createTension(); assert.equal(T.sync('a'), true); T.feed(0, 0.5); T.brk(0); assert.equal(T.sync('a'), false); assert.ok(T.stats.broke);
  assert.equal(T.sync('b'), true); assert.ok(!T.stats.broke); T.feed(5, 0.5); assert.equal(T.brk(5)[0].snd, 'hush', 'første brudd i ny runde får stillhet igjen');
}

// ---- komisk landing ----
{
  const T = createTension(); T.sync('a');
  const f = T.land('fall'); assert.equal(f.snd, 'comic'); assert.equal(f.kind, 'fall'); assert.ok(f.delay >= 0);
  assert.equal(T.land('fall'), null, 'bare én gang per runde'); assert.equal(T.land('goal'), null);
  T.sync('b'); assert.equal(T.land('goal').kind, 'goal'); assert.equal(T.land('tull'), null);
  const U = createTension(); assert.equal(U.land('noe').kind, 'fall');
  assert.equal(T.stats.comics, 2);
}

// ---- logglinjer ----
assert.match(hushLine('lab16', 0.3), /^R341 stille 300 ms før første brudd på lab16/);
assert.match(comicLine('lab16', 'goal'), /^R341 komisk landing \(i mål\) på lab16/);
assert.match(comicLine('lab16', 'fall'), /faller ned/);
assert.match(runLine('lab16', { creaks: 12, maxR: 0.97, delayed: 1, comics: 1 }), /^R341 spenningslyd lab16: 12 knirk, høyeste belastning 97 %, stille før brudd, komisk landing$/);

// ---- koblingene ----
{
  const has = (src, re, msg) => assert.ok(re.test(src), msg || String(re));   // uten å skrive ut hele kildefila ved feil
  for (const id of ['btension', 'bcomic']) { const sd = SOUND_LIST.find((s) => s.id === id); assert.ok(sd && sd.group === 'Bygging', id + ' i mikseren'); }
  const au = fs.readFileSync('audio.js', 'utf8');
  has(au, /const btension = \(mat = 'wood', k = 0\.5, pitch = 1\) => use\('btension'/, 'knirket går gjennom egen kanal (volum, Lyd på)');
  has(au, /const bcomic = \(kind = 'fall', delay = 0\) => use\('bcomic'/);
  has(au, /master\.connect\(duck\); duck\.connect\(comp\)/, 'stillheten demper etter master (volum og Lyd på gjelder fortsatt)');
  assert.ok(!/new Audio\(|\.mp3|\.wav/.test(au.slice(au.indexOf('const btension'), au.indexOf('const bhush') + 400)), 'ingen lydfiler');
  for (const k of ["mat === 'steel'", "mat === 'rope'"]) assert.ok(au.slice(au.indexOf('const btension'), au.indexOf('const bcomic')).includes(k), 'klang per materiale: ' + k);
  const b = fs.readFileSync('build.js', 'utf8');
  has(b, /from '\.\/build_tension_logic\.js'/);
  has(b, /getTension = \(\) => true/);
  has(b, /tenFrame\(tAx, tCreaks\)/, 'matet én gang per bilde');
  has(b, /gPeaks\.feed\(\(tAx = sim\.axial\(\)\), sim\.t\)/, 'gjenbruker belastningen som allerede leses (ingen ekstra arbeid per steg)');
  assert.equal((b.match(/tenBreak\(\)/g) || []).length, 3, 'alle tre bruddtyper går gjennom stillheten');
  assert.ok(!/e\.type === 'break'[^\n]*audio\?\.bbreak/.test(b), 'brudd spiller ikke lenger direkte');
  has(b, /tenLand\('goal'\)/); has(b, /tenLand\('fall'\)/);
  has(b, /if \(!\(tenOn\(\) && ten\.silent\(tNow\)\)\) \{ audio\?\.bwarn\?\.\(wm\); if \(tenOn\(\)\) ten\.noise\(tNow\); \}/, 'varselet (R247) spilles fortsatt, dempes bare i stillheten etter bruddet, og teller som lyd');
  const m = fs.readFileSync('main.js', 'utf8');
  has(m, /fl\('buildtension', 'bygging'/, 'valg i SETTINGS (Bygging)');
  has(m, /store\.get\('tlm\.buildtension', true\)/, 'standard på');
  has(m, /getTension: \(\) => buildTension/);
  has(m, /'btension', 'bcomic', 'bhush'/, 'lydene sendes til byggeskjermen');
  const idx = fs.readFileSync('index.html', 'utf8'); assert.ok(idx.includes("'build_tension_logic'"), 'modulen i files');
  const st = fs.readFileSync('settings_text.js', 'utf8'); has(st, /buildtension: \[/);
}
console.log('test_tension ok');
