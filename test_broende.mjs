// node test_broende.mjs: R434 (fra tester: Rune): på hver bro står det gulv der broen slutter, i samme høyde som PRØV viser. På kjøkkenet (nivå 3) sluttet stigen i løse lufta, og Tiny gikk rett ned.
import assert from 'node:assert/strict'; import fs from 'node:fs';
let n = 0; for (const f of fs.readdirSync('levels').filter((x) => /\.level\.json$/.test(x))) { const L = JSON.parse(fs.readFileSync('levels/' + f, 'utf8'));
  for (const s of L.build?.sites || []) { if ((s.deck || []).length < 2) continue;
    const by = [...s.deck].sort((a, b) => a.u0 - b.u0);   // øya midt i gapet er verken først eller sist
    for (const [d, last] of [[by[0], false], [by.at(-1), true]]) { const y = s.y + (d.top || 0), edge = last ? d.u0 : d.u1, sg = last ? 1 : -1;
      for (const du of [0.2, 0.6, 1, 1.2]) for (const dz of [-1, 0, 1]) { const x = s.x + edge + sg * du, z = s.z + dz; assert.ok(L.boxes.some((q) => x >= q.min[0] && x <= q.max[0] && z >= q.min[2] && z <= q.max[2] && Math.abs(q.max[1] - y) < 0.6), `${f} ${s.id}: ingen gulv ${last ? 'etter' : 'før'} broen (x ${x.toFixed(1)}, z ${z.toFixed(1)}, høyde ${y.toFixed(1)})`); } n++; } } }
assert.ok(n >= 40, String(n)); console.log(`ok test_broende (${n} broender har gulv)`);
