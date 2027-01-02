// R463: lasteindikatoren (loadCore, loadEst og loadSave i index.html): jevn, bare framover, aldri forbi det som er gjort klart, og 100 % først når alt er ferdig.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const ix = fs.readFileSync('index.html', 'utf8'), src = ix.match(/<script id="loadcore">([\s\S]*?)<\/script>/)[1], main = fs.readFileSync('main.js', 'utf8');
const ctx = {}; vm.createContext(ctx); vm.runInContext(src + ';this.C=loadCore;this.E=loadEst;this.S=loadSave;', ctx);
const json = (x) => JSON.parse(JSON.stringify(x));
// kjører en hel lasting med oppgitte tider (ms) og leser verdien hvert 16. ms, slik animasjonslaget viser den
function run(est, real, { steps = 8 } = {}) {
  let T = 0; const c = ctx.C(est, () => T), seen = []; let marks = [];
  const wait = (ms, each) => { const e = T + ms; while (T < e) { T = Math.min(e, T + 16); each?.(1 - (e - T) / ms); seen.push(c.at()); } };
  for (const p of ['kode', 'start', 'rom', 'bygg', 'varm']) {
    if (!real[p]) continue; c.go(p);
    if (p === 'varm') { c.plan(Array(steps).fill(100)); for (let i = 0; i < steps; i++) { c.step(i); wait(real[p] / steps); } c.step(steps); } else wait(real[p], p === 'kode' || p === 'rom' ? (f) => c.part(f) : null);
    marks.push([p, c.at()]);
  }
  const before = c.at(); c.finish(350); wait(360); return { seen, marks, before, end: c.at(), c };
}
const est = { kode: 1500, start: 300, rom: 2500, bygg: 1200, varm: 3000 };
for (const k of [1, 0.3, 3]) for (const rom of [0, 2500]) {
  const real = Object.fromEntries(Object.entries({ ...est, rom }).map(([p, v]) => [p, v * k])), r = run({ ...est, rom }, real), s = r.seen, d = s.slice(1).map((v, i) => v - s[i]);
  assert.ok(Math.min(...d) >= -1e-9, 'går aldri bakover'); assert.ok(r.before < 0.985, `ikke 100 % før alt er klart (${r.before})`); assert.ok(Math.abs(r.end - 1) < 1e-9, 'ender på 100 %');
  assert.ok(Math.max(...d) < 0.03, `ingen hopp: største skritt ${(Math.max(...d) * 100).toFixed(1)} % på ett bilde (k ${k}, rom ${rom})`);
  if (k >= 1) { let st = 0, w = 0; for (const x of d) { st = x < 1e-5 ? st + 16 : 0; w = Math.max(w, st); } assert.ok(w < 700, `står aldri bom fast: ${w} ms (k ${k}, rom ${rom})`); }
}
{ const r = run(est, est), tot = 8500; let t = 0; for (const [p, v] of r.marks) { t += est[p]; assert.ok(Math.abs(v - t / tot) < 0.12, `${p}: ${v.toFixed(2)} ved ${(t / tot).toFixed(2)} av tiden`); } }   // stemmer anslaget, følger prosenten tiden
{ const r = run({ ...est, rom: 0 }, est); assert.ok(r.before < 0.985); }   // et rom som ikke var ventet, får også plass
// går banen i gang, stopper den ved milepælen selv om ingenting mer skjer
{ let T = 0; const c = ctx.C(est, () => T); c.go('kode'); c.go('start'); T = 1e6; assert.ok(c.at() < 0.97 * 1800 / 8500, 'aldri forbi milepælen: kode og start er 1,8 av 8,5 s'); assert.equal(c.go('kode'), null, 'aldri tilbake til en tidligere fase'); }
// husker tidene på telefonen
{ const E0 = json(ctx.E(null, 'barnerom+ny', '1', { next: true })); assert.ok(E0.rom > 0 && E0.varm > 0 && E0.kode > 1000); assert.equal(ctx.E(null, 'bad', '1', { menu: true }).varm, 0);
  const m = json(ctx.S(null, 'barnerom+ny', '1', { kode: 4000, start: 200, rom: 3000, bygg: 900, varm: 2000 }, [5, 700, 600])); let e = json(ctx.E(m, 'barnerom+ny', '1', { next: true })); assert.deepEqual([e.rom, e.bygg, e.varm, e.steg], [3000, 900, 2000, [5, 700, 600]]); assert.ok(e.kode < 500, 'samme versjon ligger i mellomlageret');
  assert.equal(ctx.E(m, 'barnerom+ny', '2', {}).kode, 4000, 'ny versjon hentes på nytt'); assert.equal(ctx.E(m, 'kjokken', '1', {}).bygg, 900, 'nytt rom bruker tiden fra forrige rom'); assert.ok(ctx.E({ v: '1', varmt: 'x', rom: { bad: { bygg: -4 } } }, 'bad', '1', {}).bygg > 0, 'ugyldig lagring gir standard'); }
// koblingene
for (const s of ["go('bygg'); await window.__load.paint()", "go('rom')", 'window.__load?.plan(', 'window.__load?.step(', 'window.__load?.rom(got, sum)']) assert.ok(main.includes(s), s);
assert.ok(/win\.__load\?\.done\(\)/.test(fs.readFileSync('logo_view.js', 'utf8'))); for (const s of ['Henter rommet', 'Loading the room', 'Setter på lyset', 'Turning on the lights', "M.go('start')"]) assert.ok(ix.includes(s), s);
for (const D of ['beta3d/', 'beta3d/stue/', 'beta3d/bad/']) { const r = JSON.parse(fs.readFileSync(D + 'rom.json', 'utf8')); for (const f of ['rom.bin', r.lm.file, r.probes.file, r.view.file, ...Object.values(r.textures).map((t) => t.file)]) assert.equal(r.bytes[f], fs.statSync(D + f).size, `${f}: kjør node tools/nextgfx_rev.mjs`); }
console.log('test_lasting: ok');
