// R416: pakker spillkoden for utlegging. Kjøres etter at VERSION er økt og før commit: node tools/pack.mjs  (--check: bare se om pakken stemmer, uten nett)
// Lager pakke/main-<hash>.js (+ delte biter) av modulene i roten, og skriver PACK i version.js. three.js pakkes ikke: den endres aldri og ligger i nettleserens mellomlager.
// index.html bruker pakken når PACK hører til VERSION; ellers (og på localhost uten ?pack=1) lastes filene i roten som før. Kjør aldri endringer direkte i pakke/.
import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), DIR = 'pakke', ESBUILD = 'esbuild@0.28.2';
export const versionOf = (s) => (s.match(/VERSION = '([^']+)'/) || [])[1];
// fingeravtrykk av alt som går inn i pakken: endres en fil uten ny pakking, sier test_pakke.mjs fra
export function sourceHash(root = ROOT) {
  const h = createHash('sha256'), rd = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
  const js = [...fs.readdirSync(root).filter((f) => f.endsWith('.js') && f !== 'version.js'), ...fs.readdirSync(path.join(root, 'lib')).filter((f) => f.endsWith('.js') && !f.startsWith('three.')).map((f) => 'lib/' + f)].sort();
  for (const f of js) h.update(f + '\0' + rd(f) + '\0'); h.update(versionOf(rd('version.js')) || ''); return h.digest('hex').slice(0, 16);
}
export function pack(root = ROOT) {
  const out = path.join(root, DIR), vf = path.join(root, 'version.js'), v = versionOf(fs.readFileSync(vf, 'utf8')); if (!v) throw new Error('fant ikke VERSION i version.js');
  const src = sourceHash(root), tmp = fs.mkdtempSync(path.join(root, '.pakke-'));
  try {
    execFileSync('npx', ['--yes', ESBUILD, 'main.js', '--bundle', '--minify', '--format=esm', '--splitting', '--target=es2022,safari16', '--external:three', '--charset=utf8', '--legal-comments=none', '--entry-names=[name]-[hash]', '--chunk-names=del-[hash]', `--outdir=${tmp}`, '--log-level=error'], { cwd: root, stdio: ['ignore', 'inherit', 'inherit'] });
    const files = fs.readdirSync(tmp), main = files.find((f) => /^main-.*\.js$/.test(f)); if (!main) throw new Error('pakkingen ga ingen main-fil');
    // R417: filene som må hentes før start (main, bitene den importerer direkte, og three), med størrelse, til prosenten på lasteskjermen
    const need = [main]; for (const f of need) for (const m of fs.readFileSync(path.join(tmp, f), 'utf8').matchAll(/(?:from|import)"\.\/(del-[A-Z0-9]+\.js)"/g)) if (!need.includes(m[1])) need.push(m[1]);
    const sizes = [...need.map((f) => `${DIR}/${f}:${fs.statSync(path.join(tmp, f)).size}`), `lib/three.module.min.js:${fs.statSync(path.join(root, 'lib/three.module.min.js')).size}`].join(',');
    fs.mkdirSync(out, { recursive: true }); for (const f of fs.readdirSync(out)) if (/^(main|del)-[A-Z0-9]+\.js$/.test(f)) fs.unlinkSync(path.join(out, f));   // bare filer dette verktøyet har laget
    for (const f of files) fs.renameSync(path.join(tmp, f), path.join(out, f));
    fs.writeFileSync(path.join(out, 'pakke.json'), JSON.stringify({ version: v, src, main, files: files.sort() }, null, 1) + '\n');
    fs.writeFileSync(vf, `export const VERSION = '${v}';\nexport const PACK = '${v}:${main}';   // R416: skrives av tools/pack.mjs\nexport const PACK_FILES = '${sizes}';\n`);
    return { version: v, main, files };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) { const m = JSON.parse(fs.readFileSync(path.join(ROOT, DIR, 'pakke.json'), 'utf8')); const ok = m.src === sourceHash(); console.log(ok ? 'pakken stemmer' : 'pakken er gammel: kjør node tools/pack.mjs'); process.exit(ok ? 0 : 1); }
  const r = pack(); console.log(`pakket ${r.version}: ${r.files.join(', ')}`);
}
