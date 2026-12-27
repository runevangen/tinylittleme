// node test_pakke.mjs: R416: den pakkede koden (pakke/) hører til kildefilene. Er versjonen økt uten ny pakking, bruker siden filene i roten (bare en merknad her); er pakken gammel for SAMME versjon, ville spillerne fått gammel kode: rød
import assert from 'node:assert/strict'; import fs from 'node:fs'; import { VERSION, PACK, PACK_FILES } from './version.js'; import { sourceHash, versionOf, DIR } from './tools/pack.mjs';
const m = JSON.parse(fs.readFileSync(`${DIR}/pakke.json`, 'utf8')), [v, main] = PACK.split(':'), vt = fs.readFileSync('version.js', 'utf8'), ix = fs.readFileSync('index.html', 'utf8');
assert.equal(versionOf(vt), VERSION); assert.equal(m.version, v); assert.equal(m.main, main);
for (const f of m.files) assert.ok(fs.statSync(`${DIR}/${f}`).size > 100, f); assert.deepEqual(fs.readdirSync(DIR).filter((f) => f.endsWith('.js')).sort(), m.files, 'ingen gamle biter ligger igjen');
if (v === VERSION) assert.equal(m.src, sourceHash(), 'kildefilene er endret etter pakking: kjør node tools/pack.mjs'); else console.log(`merk: ikke pakket for ${VERSION} (pakken er ${v}). Kjør node tools/pack.mjs før utlegging`);
// siden leser PACK med samme mønster, og faller tilbake til filene i roten
const re = new RegExp(ix.match(/txt\.match\(\/(PACK = .*?)\/\), pf/)[1]); assert.deepEqual(vt.match(re).slice(1), [v, main]); assert.ok(/pk\[1\] === v && !retry/.test(ix) && /fr\.v === v && fr\.f\) \{ retry = true;/.test(ix));
const js = fs.readFileSync(`${DIR}/${main}`, 'utf8'); if (v === VERSION) assert.ok(js.includes(`"${VERSION}"`)); assert.ok(!/from"\.\/(?!del-)/.test(js), 'pakken henter bare egne biter og three');
// R417: prosenten på lasteskjermen: størrelsene stemmer, og Tiny er samme figur som i historien
for (const f of PACK_FILES.split(',')) { const [p, n] = f.split(':'); assert.equal(fs.statSync(p).size, +n, p); } assert.ok(PACK_FILES.startsWith(`${DIR}/${main}:`));
const { heroSVG } = await import('./story.js'); assert.ok(ix.includes(heroSVG('hi')), 'Tiny på lasteskjermen er heroSVG i story.js');
for (const s of ['Henter spillet', 'Loading the game', 'Gjør klar rommet', 'Getting the room ready']) assert.ok(ix.includes(s), s);
console.log('test_pakke: ok');
