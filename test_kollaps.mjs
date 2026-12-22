// R354 (fra tester: Rune): jevnt når broen kollapser. node test_kollaps.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as K from './build_kollaps_logic.js';
import * as S from './build_c3smooth_logic.js';

// 1) tempoet: aldri stopp, aldri et sprang, tilbake til full fart
{
  let prev = 1, max = 0, min = 1;
  for (let t = 0; t < 2.5; t += 1 / 60) { const k = K.softTempo(t); max = Math.max(max, Math.abs(k - prev)); min = Math.min(min, k); prev = k; }
  assert.ok(min >= 0.29, `aldri stopp (laveste ${min.toFixed(2)})`); assert.ok(max < 0.12, `ingen sprang (største ${max.toFixed(3)} per bilde, før R354: 1,0)`);
  assert.equal(K.softTempo(3), 1); assert.equal(K.softTempo(-1), 1); assert.equal(K.softTempo(null), 1); assert.equal(K.softTempo(0.3, false), 1);
}
// 2) dodgeZ gir nøyaktig samme svar som det gamle søket (bodyHits for hver z), på tilfeldige deler
{
  let a = 7; const r = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
  const old = (p, obs, max = S.C3SMOOTH.dodgeMax, step = 0.05) => { if (!S.bodyHits(p, obs)) return 0; const q = p.slice(); for (let k = step; k <= max + 1e-9; k += step) for (const s of [-1, 1]) { q[2] = p[2] + s * k; if (!S.bodyHits(q, obs)) return s * k; } return 0; };
  const inOld = (p, obs, { hw, bodyH: h, footPad: pad, deep } = S.C3SMOOTH) => obs.filter((o) => { for (let iy = 0; iy < 3; iy++) for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) if (S.inBox([p[0] + ix * hw, p[1] + pad + (iy / 2) * (h - pad), p[2] + iz * hw], o, -deep)) return true; return false; }).length;
  let hits = 0;
  for (let i = 0; i < 3000; i++) {
    const obs = Array.from({ length: 12 }, () => ({ x: r() * 4 - 2, y: r() * 3, z: r() * 2 - 1, a: r() * 6.28, l: 0.4 + r() * 2, h: 0.1 + r() * 0.4, d: 0.3 + r() * 2 })), p = [0, r(), r() * 0.4 - 0.2];
    assert.equal(S.bodyHits(p, obs), inOld(p, obs), 'bodyHits som før'); const d = S.dodgeZ(p, obs); assert.equal(d, old(p, obs), 'dodgeZ som før'); if (d) hits++;
  }
  assert.ok(hits > 300, `delene sto i veien ofte nok (${hits})`);
}
// 3) byggeskjermen tegnes ikke bak filmen, men i overgangene
assert.equal(K.boardHidden({ on: true, phase: 'run', t: 1 }), true);
for (const o of [{ on: true, phase: 'in', t: 1 }, { on: true, phase: 'out', t: 9 }, { on: true, phase: 'run', t: 0.2 }, { on: false, phase: 'run', t: 5 }]) assert.equal(K.boardHidden(o), false);
{ class C { fill() { throw new Error('tegnet'); } measureText() { return null; } get font() { return ''; } } const b = K.blankCtx(new C()); b.fill(); b.font = 'x'; assert.ok(b.measureText('abc').width > 0); b.createLinearGradient().addColorStop(); }
K.setKollaps({ on: false }); assert.equal(K.boardHidden({ on: true, phase: 'run', t: 1 }), false, 'av: som før'); K.resetKollaps();
// 4) koblingen
const b = fs.readFileSync('build.js', 'utf8'), m = fs.readFileSync('main.js', 'utf8'), h = fs.readFileSync('index.html', 'utf8');
assert.ok(/KOLLAPS\.on \? softTempo : breakTempo/.test(b) && /boardHidden\(/.test(b) && /kollapsLog\(/.test(b)); assert.ok(/fl\('buildkollaps', 'admin'/.test(m)); assert.ok(/'build_kollaps_logic'/.test(h));
console.log('R354 jevn kollaps grønn');
