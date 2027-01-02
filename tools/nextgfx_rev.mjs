// Setter `rev` i beta3d/rom.json (fingeravtrykk av filene). Spillet henter filene med dette merket, så de ligger i nettleserens mellomlager til de faktisk endres. Tar alle rommene (beta3d/, beta3d/stue/ og beta3d/bad/). Kjør etter hver endring der: node tools/nextgfx_rev.mjs
import fs from 'node:fs'; import { createHash } from 'node:crypto';
import { NEXT_ROOMS } from '../nextgfx_logic.js';
for (const R of Object.values(NEXT_ROOMS)) {
const D = new URL('../' + R.dir, import.meta.url); if (!fs.existsSync(new URL('rom.json', D))) continue; const r = JSON.parse(fs.readFileSync(new URL('rom.json', D), 'utf8')), h = createHash('sha256');
for (const f of [...(r.view ? [r.view.file] : []), 'rom.bin', r.lm.file, r.probes.file, ...Object.values(r.textures).map((t) => t.file)].sort()) { h.update(f); h.update(fs.readFileSync(new URL(f, D))); }
r.bytes = Object.fromEntries([...(r.view ? [r.view.file] : []), 'rom.bin', r.lm.file, r.probes.file, ...Object.values(r.textures).map((t) => t.file)].map((f) => [f, fs.statSync(new URL(f, D)).size]));   // R463: størrelsene, til lasteskjermen
r.rev = h.digest('hex').slice(0, 10); fs.writeFileSync(new URL('rom.json', D), JSON.stringify(r)); console.log(R.level + ' rev ' + r.rev);
}
