// R217: Fps-runde (⚙ → Admin). Ren logikk (ingen DOM, ingen three), testes i node: test_fpsrun.mjs.
//  - planen: 15 s per oppløsning (lav, middels, høy) og, bare for måling, A/B med skygge av og færre lys
//  - løperen tar imot bildetider og lager en tabell (fps, verste bilde, tegnekall) og en kort dom (GPU-bundet eller ikke)
//  - startprøven: tid fra modulstart til første bilde og de første 10 bildene (størst enkeltbilde), for å finne hakket ved brettlasting
// Alt er av som standard: ingenting kjører før knappen trykkes. Ekte fps tas på iPhone.

export const FPSRUN = { sec: 15, skip: 1.5, secOptions: [5, 10, 15, 30], abDefault: true, lightsFrom: 6, lightsTo: 4, firstN: 10, storeKey: 'tlm.fpsrun', keep: 6 };

// R355: snitt-fps per rom på tvers av økter. Over taket krymper bilder og tid like mye, så snittet er riktig og nyere økter teller mest.
// Før hadde antall og tid hvert sitt tak (20 000 bilder og 800 000 ms): et rom som ble spilt mye endte alltid på nøyaktig 25 fps.
export const ROOM_FPS = { cap: 20000, key: 'tlm.fpsrooms2', oldKey: 'tlm.fpsrooms' };
export function addRoomFps(prev, n, sum, cap = ROOM_FPS.cap) {
  const p = prev && prev.n > 0 && prev.sum > 0 ? prev : { n: 0, sum: 0 }; if (!(n > 0 && sum > 0)) return { n: p.n, sum: p.sum };
  const N = p.n + n, S = p.sum + sum, k = N > cap ? cap / N : 1; return { n: N * k, sum: S * k };
}
export const roomFps = (r) => (r && r.n > 60 && r.sum > 0 ? 1000 * r.n / r.sum : 0);
export const normSec = (v) => { const n = +v; return FPSRUN.secOptions.includes(n) ? n : FPSRUN.sec; };

// Oppløsning: lav = 1×, middels = 75 % av full, høy = full (basePr). Dubletter beholdes (en PC med 1× viser det samme tre ganger, og det er også et svar).
export const prFor = (id, basePr = 2) => (id === 'lav' ? 1 : id === 'mid' ? Math.max(1, +(basePr * 0.75).toFixed(2)) : Math.max(1, +basePr.toFixed(2)));
const RES_LABEL = { lav: 'lav', mid: 'middels', hoy: 'høy' };

// Trinn: { id, res, pr, shadow (true = som vanlig), lights ('alle' | antall som beholdes), label }
export function planRun({ basePr = 2, ab = FPSRUN.abDefault, sec = FPSRUN.sec } = {}) {
  const s = normSec(sec), steps = [];
  for (const res of ['lav', 'mid', 'hoy']) steps.push({ id: res, res, pr: prFor(res, basePr), shadow: true, lights: 'alle', sec: s, label: `${RES_LABEL[res]} ${prFor(res, basePr).toFixed(2)}×` });
  if (ab) {
    steps.push({ id: 'skyggeav', res: 'hoy', pr: prFor('hoy', basePr), shadow: false, lights: 'alle', sec: s, label: 'høy, skygge av' });
    steps.push({ id: 'lys4', res: 'hoy', pr: prFor('hoy', basePr), shadow: true, lights: FPSRUN.lightsTo, sec: s, label: `høy, ${FPSRUN.lightsTo} lys` });
  }
  return steps;
}
export const planSeconds = (steps) => steps.reduce((a, s) => a + s.sec, 0);

// Løperen: start(plan) → feed(rawMs, info) for hvert bilde som teller → { event: 'step' | 'done' | null, step }
export function createRunner() {
  let steps = [], i = -1, t = 0, cur = null, res = [], active = false;
  const open = (k) => { i = k; t = 0; cur = { n: 0, sum: 0, worst: 0, calls: 0, tris: 0 }; };
  return {
    get active() { return active; }, get index() { return i; }, get steps() { return steps; }, get results() { return res; },
    get step() { return active ? steps[i] : null; },
    get left() { return active ? Math.max(0, steps[i].sec - t) + steps.slice(i + 1).reduce((a, s) => a + s.sec, 0) : 0; },
    start(plan) { steps = plan.slice(); res = []; active = steps.length > 0; if (active) open(0); return active ? steps[0] : null; },
    stop() { active = false; return res; },
    // raw = bildetid i ms (bare bilder som teller: spillet kjører, ingen meny). info = { calls, tris } fra renderer.info.
    feed(raw, info = {}) {
      if (!active || !(raw > 0) || raw >= 2000) return { event: null };
      t += raw / 1000;
      if (t > FPSRUN.skip) { cur.n++; cur.sum += raw; if (raw > cur.worst) cur.worst = raw; if (info.calls != null) { cur.calls = info.calls; cur.tris = info.tris || 0; } }   // første sekunder hoppes over: ny oppløsning/skygge/lys kompilerer og tegner minnet på nytt
      if (t < steps[i].sec) return { event: null };
      const s = steps[i], r = { id: s.id, label: s.label, res: s.res, pr: s.pr, shadow: s.shadow, lights: s.lights, n: cur.n, fps: cur.n ? 1000 * cur.n / cur.sum : 0, worst: cur.worst, calls: cur.calls, tris: cur.tris };
      res.push(r);
      if (i + 1 >= steps.length) { active = false; return { event: 'done', step: s, result: r, results: res }; }
      open(i + 1); return { event: 'step', step: steps[i], result: r };
    },
  };
}

// Dom: er det GPU-bundet? Samme sted: stiger fps mye når oppløsningen går ned, er flaskehalsen fyllrate/GPU. Ligger fps lavt uansett, er det CPU (JS, tegnekall) eller skyggepasset.
export function verdict(results) {
  const by = (id) => results.find((r) => r.id === id);
  const lo = by('lav'), hi = by('hoy'); if (!lo || !hi || !(lo.fps > 0) || !(hi.fps > 0)) return 'for lite data';
  const up = lo.fps / hi.fps, parts = [];
  if (hi.pr - lo.pr < 0.05) parts.push('lav og høy oppløsning er lik her (1×-skjerm): oppløsning kan ikke avgjøre GPU');
  else if (up >= 1.25) parts.push(`GPU-bundet: ${hi.fps.toFixed(0)} til ${lo.fps.toFixed(0)} fps (+${Math.round((up - 1) * 100)} %) når oppløsningen går ned`);
  else parts.push(`ikke fyllrate-bundet: lav oppløsning gir bare ${lo.fps.toFixed(0)} mot ${hi.fps.toFixed(0)} fps (CPU, tegnekall eller skygge)`);
  const sh = by('skyggeav'), l4 = by('lys4');
  if (sh && hi.fps > 0) { const g = sh.fps / hi.fps; parts.push(g >= 1.15 ? `skyggen koster (+${Math.round((g - 1) * 100)} % uten)` : 'skyggen er ikke flaskehalsen'); }
  if (l4 && hi.fps > 0) { const g = l4.fps / hi.fps; parts.push(g >= 1.15 ? `lysene koster (+${Math.round((g - 1) * 100)} % med ${FPSRUN.lightsTo})` : 'lysantallet er ikke flaskehalsen'); }
  return parts.join('; ');
}

// Kort tabell (monospace i kortet og i rapporten)
export function tableText(levelId, results, { version = '' } = {}) {
  const L = [`Fps-runde ${levelId}${version ? ' v' + version : ''}: ${results.length} trinn`];
  for (const r of results) L.push(`${r.label.padEnd(15)}${r.fps.toFixed(0).padStart(3)} fps  verste ${String(Math.round(r.worst)).padStart(4)} ms  ${r.calls} kall  ${r.tris} tri`);
  L.push(`Dom: ${verdict(results)}`);
  return L.join('\n');
}
export const logLine = (levelId, r) => `fps-runde ${levelId}: ${r.label} · ${r.fps.toFixed(0)} fps, verste ${Math.round(r.worst)} ms, ${r.calls} tegnekall, ${r.tris} trekanter`;

// Lagring per brett (siste kjøring per brett, maks `keep` brett), og tekst for rapporten
export function saveRun(all, levelId, results, version = '') {
  const o = { ...(all && typeof all === 'object' ? all : {}) }; delete o[levelId];
  o[levelId] = { v: version, results: results.map((r) => ({ id: r.id, label: r.label, pr: r.pr, fps: +r.fps.toFixed(1), worst: Math.round(r.worst), calls: r.calls, tris: r.tris })) };
  const keys = Object.keys(o); while (keys.length > FPSRUN.keep) delete o[keys.shift()];
  return o;
}
export function reportText(all) {
  if (!all || typeof all !== 'object') return '';
  return Object.entries(all).filter(([, v]) => v && Array.isArray(v.results) && v.results.length).map(([k, v]) => tableText(k, v.results, { version: v.v })).join('\n');
}

// Startprøve: tid til første bilde og de første N bildene
export function createStartProbe({ n = FPSRUN.firstN } = {}) {
  const fr = []; let loadMs = null;
  return {
    get done() { return fr.length >= n; },
    markLoad(ms) { if (loadMs == null) loadMs = ms; },
    feed(raw) { if (fr.length < n && raw >= 0) fr.push(raw); return fr.length >= n; },
    summary() { const w = fr.length ? Math.max(...fr) : 0, avg = fr.length ? fr.reduce((a, b) => a + b, 0) / fr.length : 0; return { loadMs, frames: fr.length, worst: w, worstAt: fr.indexOf(w) + 1, avg, list: fr.slice() }; },
    line() { const s = this.summary(); return `oppstart: brettlasting ${s.loadMs == null ? '?' : Math.round(s.loadMs)} ms til første bilde; første ${s.frames} bilder: størst ${Math.round(s.worst)} ms (bilde ${s.worstAt}), snitt ${Math.round(s.avg)} ms`; },
  };
}

// Hvilke lys slås av i «færre lys»-trinnet? list: [{ kind, visible, intensity, sun }]. Beholder `keep` synlige lys; sola, omgivelses- og himmellys og lys uten styrke røres ikke (de er billige / allerede av). Punkt- og spotlys først.
export function pickLightsOff(list, keep = FPSRUN.lightsTo) {
  const vis = list.map((l, i) => ({ l, i })).filter((x) => x.l.visible !== false);
  const extra = vis.length - keep; if (extra <= 0) return [];
  const rank = (k) => (k === 'point' ? 0 : k === 'spot' ? 1 : 2);
  return vis.filter((x) => !x.l.sun && x.l.kind !== 'ambient' && x.l.kind !== 'hemisphere' && x.l.intensity > 0).sort((a, b) => rank(a.l.kind) - rank(b.l.kind) || a.i - b.i).slice(0, extra).map((x) => x.i);
}
export const kindOfLight = (o) => (o.isPointLight ? 'point' : o.isSpotLight ? 'spot' : o.isDirectionalLight ? 'dir' : o.isAmbientLight ? 'ambient' : o.isHemisphereLight ? 'hemisphere' : 'other');
