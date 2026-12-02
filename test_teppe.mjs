// R209: tepper (kind: rug) er tynne lag, så figuren går ovenpå og ikke under dem (v1.16 hadde 0,03; Stue hadde 0,1 og ble 0,34 høy).
import assert from 'node:assert/strict';
import fs from 'node:fs';
const MAX_THICK = 0.05, MAX_TOP = 0.09; // enheter; føtter/gulv står på y 0
let n = 0;
for (const f of fs.readdirSync('levels').filter((x) => x.endsWith('.level.json'))) {
  const d = JSON.parse(fs.readFileSync('levels/' + f, 'utf8'));
  for (const b of [...(d.boxes || []), ...(d.decor || [])]) {
    if (b.kind !== 'rug' || !b.pos || !b.size) continue; n++;
    const top = b.pos[1] + b.size[1] / 2;
    assert.ok(b.size[1] <= MAX_THICK + 1e-9, `${f}:${b.id} er ${b.size[1]} tykt (maks ${MAX_THICK})`);
    assert.ok(top <= MAX_TOP + 1e-9, `${f}:${b.id} topp ${top} dekker føttene (maks ${MAX_TOP})`);
  }
}
const stue = JSON.parse(fs.readFileSync('levels/stue.level.json', 'utf8'));
assert.ok(n >= 4 && stue.decor.filter((b) => b.kind === 'rug').length === 4, 'Stue har de fire teppelagene');
console.log('teppe-tester grønne (' + n + ' lag)');
