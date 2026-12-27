// node test_calmhelp.mjs: R402, én linje og én pil; resten når spilleren står fast
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { CALM, calmFor, createCalm, stepCalm, calmLine } from './calmhelp_logic.js';
assert.ok(calmFor(true, 'medium') && !calmFor(true, 'beginner') && !calmFor(true, 'expert') && !calmFor(false, 'medium'));
const s = createCalm(), st = (t, o = {}) => stepCalm(s, t, { on: true, key: 'a', ...o });
assert.deepEqual(st(0), { calm: true, help: false, ev: '' }); assert.equal(st(1, { stallMs: CALM.stuckMs - 1 }).calm, true);
assert.equal(st(1000, { stallMs: CALM.stuckMs }).ev, 'på'); assert.equal(st(2000, { stallMs: CALM.stuckMs + 1000 }).ev, '', 'bare én gang');
assert.equal(st(3000).help, true, 'hjelpen blinker ikke bort'); assert.equal(st(1000 + CALM.minMs).ev, 'av'); assert.equal(st(20000).calm, true);
assert.equal(st(21000, { asked: true }).help, true, 'spilleren ber om den'); assert.equal(st(21500, { key: 'b' }).calm, true, 'nytt mål: rolig igjen');
assert.deepEqual(stepCalm(s, 0, { on: false, stallMs: 1e9 }), { calm: false, help: false, ev: '' });
assert.equal(calmLine({ text: 'Gå til hylla' }, 'x'), 'Gå til hylla'); assert.equal(calmLine(null, 'x'), 'x');
const m = fs.readFileSync('main.js', 'utf8'); for (const r of [/stepCalm\(calmS/, /DIF\.questLine && !calmH\.calm/, /DIF\.minimap && !calmH\.calm/, /calmH\.calm \? Math\.min\(1/, /fl\('calmhelp', 'hjelp'/]) assert.ok(r.test(m), String(r));
assert.ok(fs.readFileSync('index.html', 'utf8').includes("'calmhelp_logic'")); console.log('test_calmhelp ok');
