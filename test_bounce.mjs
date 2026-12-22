// node test_bounce.mjs: R339 · broen står i verdenen, og tiny hopper tilbake til kanten når den ryker (build_bounce_logic.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BOUNCE, BOUNCE_SCOPES, bounceOn, createBounceWatch, bounceFeed, groundTop, bounceTarget, hopPlan, hopAt, hopStep, bounceLine } from './build_bounce_logic.js';
import { box } from './physics.js';

// 1) hvor: først i Byggeskolen; av-valget slår av overalt
assert.deepEqual(BOUNCE_SCOPES, ['lab', 'all']);
assert.equal(bounceOn({ on: true, lab: true }), true, 'på i Byggeskolen som standard');
assert.equal(bounceOn({ on: true, lab: false }), true, 'R361: på på vanlige brett som standard');
assert.equal(bounceOn({ on: true, lab: false, scope: 'lab' }), false, 'admin: bare Byggeskolen');
assert.equal(bounceOn({ on: true, lab: false, scope: 'all' }), true, 'admin: alle brobrett');
assert.equal(bounceOn({ on: false, lab: true, scope: 'all' }), false, 'av = av');

// 2) vakta husker kanten han kom fra: siste faste, ubygde grunn. På broen og i lufta flyttes den ikke.
const w = createBounceWatch();
assert.equal(w.safe, null);
bounceFeed(w, { onGround: true, built: null, x: -12, y: 4, z: 0 }, 1 / 60);
bounceFeed(w, { onGround: true, built: null, x: -10.2, y: 4, z: 0 }, 1 / 60);
assert.deepEqual(w.safe, { x: -10.2, y: 4, z: 0 }, 'siste punkt på sokkelen');
bounceFeed(w, { onGround: true, built: 'lab3', x: -9.5, y: 4.05, z: 0 }, 1 / 60);
bounceFeed(w, { onGround: false, built: null, x: -6, y: 4.6, z: 0 }, 1 / 60);   // hopper på broen
bounceFeed(w, { onGround: true, built: 'lab3', x: -2, y: 3.9, z: 0.3 }, 1 / 60);
assert.deepEqual(w.safe, { x: -10.2, y: 4, z: 0 }, 'kanten er uendret mens han er ute på broen');
assert.equal(w.onBuilt, 'lab3');

// 3) landingspunktet: litt bort fra broen når det fortsatt er fast grunn der, ellers selve kanten. Bygde bokser teller ikke.
const site = { id: 'lab3', x: 0 }, sokkel = box('wood', -20, -10, 0, 4, -2, 2), bro = { ...box('wood', -10, 10, 3.8, 4, -2, 2), built: 'lab3' };
assert.equal(groundTop([sokkel, bro], -10.5, 0, 4), 4);
assert.equal(groundTop([bro], -5, 0, 4), null, 'bygde deler er ikke fast grunn');
const to = bounceTarget(w, site, [sokkel, bro]);
assert.ok(Math.abs(to.x - (-10.2 - BOUNCE.back)) < 1e-9 && to.y === 4 && to.z === 0, `flyttet bort fra broen: ${JSON.stringify(to)}`);
const edgeOnly = bounceTarget({ ...w, safe: { x: -19.9, y: 4, z: 0 } }, { x: 30 }, [sokkel]);   // bort fra broen er utenfor sokkelen: bli på kanten
assert.deepEqual(edgeOnly, { x: -19.9, y: 4, z: 0 });
assert.equal(bounceTarget(createBounceWatch(), site, [sokkel]), null, 'ingen kant kjent: ikke hopp');
assert.equal(bounceTarget({ ...w, age: BOUNCE.maxAge + 1 }, site, [sokkel]), null, 'for lenge siden: ikke hopp');

// 4) hoppet: starter der han er, ender på kanten, toppen over begge, jevnt (ingen sprang mellom bildene)
const from = { x: -2, y: 3.9, z: 0.3 }, h = hopPlan(from, to);
assert.ok(h.dur >= BOUNCE.durMin && h.dur <= BOUNCE.durMax, `varighet ${h.dur}`);
const a = hopAt(h, 0), b = hopAt(h, h.dur), mid = hopAt(h, h.dur / 2);
assert.ok(Math.abs(a.x - from.x) < 1e-9 && Math.abs(a.y - from.y) < 1e-9 && Math.abs(a.z - from.z) < 1e-9, 'start der han står');
assert.ok(Math.abs(b.x - to.x) < 1e-9 && Math.abs(b.y - to.y) < 1e-9 && b.done, 'lander på kanten');
assert.ok(Math.abs(mid.y - h.top) < 1e-9 && h.top >= Math.max(from.y, to.y) + BOUNCE.peak - 1e-9, 'toppen midt i hoppet');
let prev = hopAt(h, 0), maxJump = 0, steps = 0, last;
const h2 = hopPlan(from, to);
while (!(last = hopStep(h2, 1 / 60)).done) { maxJump = Math.max(maxJump, Math.hypot(last.x - prev.x, last.y - prev.y, last.z - prev.z)); prev = last; steps++; }
assert.ok(steps >= 25 && steps <= 60, `hoppet tar ${steps} bilder (0,5–1 s)`);
assert.ok(maxJump < 0.5, `ingen rykk: største flytt per bilde ${maxJump.toFixed(3)}`);
assert.ok(Math.abs(last.y - to.y) < 1e-9);
assert.equal(hopPlan(null, to), null);
assert.match(bounceLine('lab3', ['p1', 'p2'], h), /R339 brudd i verden: lab3 \(p1, p2\).*kanten/);

// 5) koblingen: build.js starter hoppet ved brudd under figuren og setter broen opp igjen; main.js lar hoppet styre figuren; valg og tekster finnes
const bsrc = fs.readFileSync('build.js', 'utf8'), msrc = fs.readFileSync('main.js', 'utf8'), i18n = fs.readFileSync('i18n.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8');
assert.ok(/figBroke && !bnc && bounceHere\(\)\) bounceStart\(site, r\.broke\)/.test(bsrc), 'brudd under figuren starter hoppet');
assert.ok(/function liveHeal\(site\)/.test(bsrc) && /if \(p\.done\) \{ const n = liveHeal\(bnc\.site\)/.test(bsrc), 'broen settes opp igjen når han har landet');
assert.ok(/commitWorld\(active, 'prøve klarte det'\)/.test(bsrc), 'broen står i verdenen etter bestått PRØV (R26)');
assert.ok(/if \(!bld\.hopTick\?\.\(dt\)\) step\(player, inp, dt, LEVEL\);/.test(msrc), 'hoppet styrer figuren i stedet for fysikken');
assert.ok(/fl\('buildbounce', 'spill'/.test(msrc) && /sl\('buildbouncescope', 'admin'/.test(msrc), 'valgene i SETTINGS');
assert.equal((i18n.match(/'build\.live\.bounce'/g) || []).length, 2, 'tekst på norsk og engelsk');
assert.ok(!/build\.live\.bounce': '[^']*\b(tast|Space|Shift|mellomrom)/i.test(i18n), 'teksten nevner ikke taster');
assert.ok(idx.includes("'build_bounce_logic'"), 'modulen i files i index.html');
console.log('test_bounce: OK');
