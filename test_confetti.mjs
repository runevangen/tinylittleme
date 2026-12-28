// node test_confetti.mjs: R424, konfettien blir aldri stående
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { confettiStep, confettiAlpha, CONFETTI } from './build_confetti_logic.js';
let L = [{ u: 0, v: 6, vx: 1, vy: 5 }, { u: 0, v: 40, vx: 0, vy: 9 }], t = 0; const v0 = L[0].v;
L = confettiStep(L, 1 / 60); assert.notEqual(L[0].v, v0, 'beveger seg'); assert.equal(confettiAlpha(L[0]), 1);
while (L.length && t < 5) { L = confettiStep(L, 1 / 60); t += 1 / 60; for (const q of L) assert.ok(confettiAlpha(q) >= 0 && confettiAlpha(q) <= 1); }
assert.equal(L.length, 0, 'alt er borte'); assert.ok(t <= CONFETTI.life + 0.05, `borte etter ${t.toFixed(2)} s`);
const q = [{ u: 0, v: 1, vx: 0, vy: 0 }]; confettiStep(q, 0); assert.equal(q[0].v, 1, 'pause: står stille');
// koblingen: konfettien må steges før stepSim går ut fordi prøven er ferdig
const src = fs.readFileSync('build.js', 'utf8'), i = src.indexOf('function stepSim('), body = src.slice(i, i + 1500); assert.ok(body.indexOf('confettiStep') > 0 && body.indexOf('confettiStep') < body.indexOf('simDone) return'), 'steges også når prøven er ferdig');
console.log('ok test_confetti');
