// Setter `rev` i beta3d/rom.json (fingeravtrykk av filene). Spillet henter filene med dette merket, så de ligger i nettleserens mellomlager til de faktisk endres. Kjør etter hver endring i beta3d/: node tools/nextgfx_rev.mjs
import fs from 'node:fs'; import { createHash } from 'node:crypto';
const D = new URL('../beta3d/', import.meta.url), r = JSON.parse(fs.readFileSync(new URL('rom.json', D), 'utf8')), h = createHash('sha256');
for (const f of [...(r.view ? [r.view.file] : []), 'rom.bin', r.lm.file, r.probes.file, ...Object.values(r.textures).map((t) => t.file)].sort()) { h.update(f); h.update(fs.readFileSync(new URL(f, D))); }
r.bytes = Object.fromEntries([...(r.view ? [r.view.file] : []), 'rom.bin', r.lm.file, r.probes.file, ...Object.values(r.textures).map((t) => t.file)].map((f) => [f, fs.statSync(new URL(f, D)).size]));   // R463: størrelsene, til lasteskjermen
r.rev = h.digest('hex').slice(0, 10); fs.writeFileSync(new URL('rom.json', D), JSON.stringify(r)); console.log('rev ' + r.rev);
