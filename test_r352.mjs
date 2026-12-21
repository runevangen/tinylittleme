// R352: tiny går fortsatt litt gjennom plankene (Fra tester: Rune, v2.433). Logikken i build_r352_logic.js og koblingen i main.js.
// Fanger feilen: rota (punktet mellom føttene) står oppå dekket, men gangarten senker hoftene så sålene står inne i planken.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from './build_r352_logic.js';

assert.equal(R.R352.on, true, 'på som standard');
const box = (x, y, a, l = 1, h = 0.5, z = 0, d = 4) => ({ x, y, z, a, l, h, d });
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

// 1) penIn: hvor langt en såle står inne i en planke (loddrett), bare når den er INNE i delen
{
  const flat = box(0, 0, 0);   // toppen ved y = 0,25
  assert.ok(near(R.penIn(0, 0.2, 0, [flat]), 0.05), 'flat planke: 0,05 under toppen');
  assert.equal(R.penIn(0, 0.3, 0, [flat]), null, 'over toppen: fri');
  assert.equal(R.penIn(0, -0.3, 0, [flat]), null, 'under planken (faller forbi): ikke «gjennom»');
  assert.equal(R.penIn(0.6, 0.2, 0, [flat]), null, 'utenfor enden');
  assert.equal(R.penIn(0, 0.2, 2.5, [flat]), null, 'utenfor i dybden');
  assert.ok(near(R.penIn(0, 0.2, 0, [box(0, 0, Math.PI)]), 0.05, 1e-9), 'snudd planke (a = π): samme topp');
  const a = 0.4, sl = box(0, 0, a), top = 0.25 / Math.cos(a);   // skrå planke: toppen rett over midten er h/2 / cos(a)
  assert.ok(near(R.penIn(0, top - 0.1, 0, [sl]), 0.1, 1e-9), 'skrå planke: loddrett avstand til toppen');
  assert.equal(R.penIn(0, 0, 0, [box(0, 0, 1.4)]), null, 'bratt stav er ikke noe å stå på');
  assert.ok(near(R.penIn(0, 0.2, 0, [flat, box(0, -0.1, 0)]), 0.05), 'to deler: den han er dypest inne i');
}

// 2) soleLow / kneeLow: laveste punkt av støvelen i verden (fra matrixWorld)
{
  const m = (e) => ({ matrixWorld: { elements: e } });
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 2, 3, 4, 1];
  const p = R.soleLow(m(I)); assert.ok(near(p[1], 3 - 0.037), 'rett: sålen 0,037 under ankelen'); assert.ok(near(p[0], 2 - 0.046) || near(p[0], 2 + 0.046));
  const t = 0.5, c = Math.cos(t), s = Math.sin(t);   // tåa ned (rotasjon om x): tåa er lavest
  const q = R.soleLow(m([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]));
  assert.ok(near(q[1], Math.min(...R.SOLE_PTS.map((v) => c * v[1] - s * v[2])), 1e-12), 'rotert: laveste av prøvepunktene');
  const k = R.kneeLow(m([1.07, 0, 0, 0, 0, 1.07, 0, 0, 0, 0, 1.07, 0, 0, 1, 0, 1]), 0.046); assert.ok(near(k[1], 1 - 0.046 * 1.07), 'kneet: kula skalert');
  assert.equal(R.soleLow(null), null);
}

// 3) needLift: løftet som trengs, også når han løftes opp av én planke og inn i en annen rett over (skjøt)
{
  assert.equal(R.needLift([[0, 0.4, 0]], [box(0, 0, 0)]), 0, 'fri');
  assert.ok(near(R.needLift([[0, 0.1, 0], [0.2, 0.3, 0]], [box(0, 0, 0)]), 0.15), 'den dypeste sålen bestemmer');
  const two = [box(0, 0, 0, 1, 0.5), box(0, 0.35, 0, 1, 0.2)];   // to deler oppå hverandre: toppen er 0,45
  const n = R.needLift([[0, 0.1, 0]], two); assert.ok(n >= 0.35 - 1e-9 && n < 0.36, `ut av begge (${n})`);
  assert.equal(R.needLift([[0, -0.4, 0]], [box(0, 0, 0, 1, 2)]), R.R352.maxLift, 'aldri mer enn maxLift');
}

// 4) scenario (som i 3D-filmen): rota følger toppen av dekket (R331), men gangarten senker hoftene (kryper, tar sats) og beina svinger, så sålene
//    står opptil 0,32 under rota. Dekket er planker med skjøter, i en bakke, og bøyer seg og svinger. Sakte film (tempo 0,35) og ujevn dt.
function scenario(on) {
  R.setR352({ on }); const L = R.createLift(), res = { worst: 0, deep: 0, jerk: 0, frames: 0 };
  let prevOff = [], t = 0;
  for (let i = 0; i < 1200; i++) {
    const dt = (i % 7 === 3 ? 2 : 1) / 60 * (i > 600 && i < 800 ? 0.35 : 1); t += dt;
    const bend = 0.6 * Math.sin(t * 0.9) * Math.min(1, t / 3), obs = [];
    for (let k = -4; k <= 4; k++) { const x = k * 0.9, y = 0.25 * x - bend * Math.cos(x / 4), a = Math.atan(0.25 + bend * Math.sin(x / 4) / 4); obs.push(box(x, y, a, 0.95)); }   // planker med skjøter, skrå og bøyde
    const u = -3 + (t * 0.5) % 6, top = Math.max(...obs.map((o) => { const c = Math.cos(o.a), s = Math.sin(o.a), uu = (u - o.x) / c; return Math.abs(uu) <= o.l / 2 ? o.y + uu * s + 0.25 * c : -9; }));
    const crawl = Math.max(0, Math.sin(t * 0.7)), sw = Math.sin(t * 9);   // kryper av og på, beina svinger
    const drop = 0.25 * crawl + 0.06 * Math.abs(sw) * crawl;
    const legs = [[[u + 0.06, top - drop - 0.02 * sw, 0], [u + 0.12, top - drop * 0.6, 0]], [[u - 0.06, top - drop + 0.02 * sw, 0], [u - 0.12, top - drop * 0.6, 0]]];   // [såle, kne] per bein
    const off = L.step(dt, R.needLift(legs.flat(), obs));
    for (const leg of legs) {
      const r = L.legFix(leg, obs);
      for (const p of leg) { const pen = R.penIn(p[0], p[1] + off + r, p[2], obs) || 0; if (pen > res.worst) res.worst = pen; if (pen > R.R352.tol) res.deep++; }
    }
    prevOff.push(off); if (prevOff.length > 3) prevOff.shift();
    if (prevOff.length === 3 && dt > 0) res.jerk = Math.max(res.jerk, Math.abs(prevOff[2] - 2 * prevOff[1] + prevOff[0]));
    res.frames++;
  }
  res.stats = L.stats; R.resetR352(); return res;
}
{
  const before = scenario(false), after = scenario(true);
  assert.ok(before.deep > 100, `av (som før): sålene står i planken (${before.deep} bilder, verste ${before.worst.toFixed(3)})`);
  assert.equal(after.deep, 0, `på: ingen såle mer enn 0,02 inne i dekket (verste ${after.worst.toFixed(4)})`);
  assert.ok(after.worst <= R.R352.tol, 'innenfor toleransen');
  assert.ok(after.jerk < 0.02, `kroppen løftes mykt (største endring i fart per bilde ${after.jerk.toFixed(4)})`);
  assert.ok(after.stats.frames > 100 && after.stats.peak > 0.2, 'løftet ble brukt');
  assert.match(R.r352Log('lab16', after.stats), /^R352 føttene oppå plankene lab16: \d+ bilder løftet/);
}

// 5) av: ingen løft, og reset nullstiller
{
  R.setR352({ on: false }); const L = R.createLift(); assert.equal(L.step(1 / 60, 0.3), 0); assert.equal(L.legFix([[0, 0, 0]], [box(0, 0, 0)]), 0); R.resetR352();
  const M = R.createLift(); M.step(1 / 60, 0.2); assert.ok(M.off > 0); M.reset(); assert.equal(M.off, 0); assert.equal(M.stats.frames, 0);
  // kroppen henger aldri mer enn legMax etter det som trengs
  const N = R.createLift(); assert.ok(N.step(1 / 60, 0.4) >= 0.4 - R.R352.legMax - 1e-9);
}

// 6) koblingen: main.js bruker løftet på 3D-tiny (kropp + bein), admin-valget og loggen; index.html laster modulen; tekst nb/en
{
  const m = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8'), h = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8'), st = fs.readFileSync(new URL('./settings_text.js', import.meta.url), 'utf8');
  assert.match(m, /from '\.\/build_r352_logic\.js'/);
  assert.match(m, /hero\.root\.position\.y \+= h3FeetLift\(/, 'hero3dFrame løfter figuren');
  assert.match(m, /h3Lift\.legFix\(/, 'beina for seg');
  assert.match(m, /h3Lift\.reset\(\)/, 'nullstilles ved ny prøve');
  assert.match(m, /fl\('r352', 'admin'/, 'admin-valg i SETTINGS');
  assert.match(m, /store\.get\('tlm\.r352', true\)/);
  assert.match(m, /r352Log\(/, 'logEv når prøven er ferdig');
  assert.match(h, /'build_r352_logic'/, 'modulen i files i index.html');
  assert.match(st, /r352: \['[^']+', '/, 'tekst nb/en');
}
console.log('test_r352: ok');
