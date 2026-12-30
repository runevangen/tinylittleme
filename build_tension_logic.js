// R341: lyd som bygger spenning på broen (fra Rune, Brobygging 2.0 del 4). Ren logikk (ingen DOM, ingen WebAudio; testes i test_tension.mjs).
//  - Knirket følger den HØYESTE belastningen på broen (én stemme for hele broen, ikke én per stav): svakt og sjeldent når broen
//    tåler lasten godt, tettere, høyere og lysere nær grensen. Klangen følger materialet i staven som er hardest belastet (tre, stål, tau).
//  - Rett før første brudd blir det stille (ca. 0,3 s), så kommer bruddlyden: går belastningen over HUSH-grensen blir broen stille,
//    og har det ikke vært stille lenge nok (siden siste knirk eller varsel) når bruddet kommer, venter bruddlyden resten av tiden
//    (build.js demper alt annet så lenge).
//  - En komisk landingslyd når tiny faller ned (plask/fall) eller lander i mål, én gang per runde.
// build.js holder én tilstand (createTension) og mater den én gang per bilde med høyeste belastning (0..1, 1 = brudd) og materialet.
// Tid er sekunder i sanntid (tNow), fordi lyden spilles i sanntid også når PRØV går i sakte film.

export const TENSION = {
  min: 0.3,        // under dette er broen stille (tåler lasten godt)
  slowGap: 1.6,    // sekunder mellom knirk like over min
  fastGap: 0.14,   // sekunder mellom knirk helt ved grensen
  gainLo: 0.25,    // styrke like over min (0..1)
  gainHi: 1,       // styrke ved grensen
  pitchHi: 0.55,   // så mye lysere (andel) knirket blir ved grensen
  hushAt: 0.96,    // over dette: stille, broen holder pusten
  hushMax: 1.2,    // står den så lenge ved grensen uten å ryke, knirker den igjen
  hush: 0.3,       // stillheten før første brudd (sekunder)
  landDelay: 0.12, // den komiske landingen kommer litt etter plasket / målet
};

const clamp01 = (x) => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0);
// lydmateriale fra materialnavn (som warnSound i build_family.js): tre, stål eller tau
export const tensionMat = (mat) => (mat === 'steel' ? 'steel' : mat === 'rope' || mat === 'cable' ? 'rope' : 'wood');

// knirket ved belastning r (0..1): { on, gap (s), gain (0..1), pitch (×), mat }
export function creakPlan(r, mat = 'wood', o = TENSION) {
  const m = tensionMat(mat);
  if (!(r >= o.min)) return { on: false, gap: Infinity, gain: 0, pitch: 1, mat: m };
  const x = clamp01((r - o.min) / (1 - o.min));
  return { on: true, gap: o.slowGap * Math.pow(o.fastGap / o.slowGap, x), gain: o.gainLo + (o.gainHi - o.gainLo) * x * x, pitch: 1 + o.pitchHi * x, mat: m };
}

// høyeste belastning fra sim.axial()-linjene ({ nc, nt, pcr, tcap, ccap, broken, type }) og eventuelle knirk-hendelser ({ stress, mat })
export function topLoad(axial, extra = []) {
  let r = 0, mat = 'wood', id = null;
  for (const a of axial || []) {
    if (!a || a.broken) continue;
    const cap = Math.min(a.pcr ?? Infinity, a.ccap ?? Infinity), rc = cap > 0 && Number.isFinite(cap) ? Math.max(0, a.nc || 0) / cap : 0, rt = a.tcap > 0 && Number.isFinite(a.tcap) ? Math.max(0, a.nt || 0) / a.tcap : 0, x = Math.max(rc, rt);
    if (x > r) { r = x; mat = a.mat || matOfType(a.type); id = a.id ?? null; }
  }
  for (const e of extra || []) if (e && +e.stress > r) { r = +e.stress; mat = e.mat || 'wood'; id = e.id ?? null; }
  return { r: Math.min(1.5, r), mat: tensionMat(mat), id };
}
// materialet til en stavtype ('rod_steel_3' osv.; samme regel som warnMat)
export function matOfType(type) {
  const m = /^rod_(wood|steel|rope|cable|spring)_/.exec(String(type || '')); if (m) return m[1] === 'spring' ? 'steel' : m[1];
  return /ruler|weight|lego/.test(String(type || '')) ? 'steel' : 'wood';
}

// tilstanden for én byggeskjerm. Alle metoder gir lister med lyder som skal spilles nå: { snd: 'creak'|'break'|'hush'|'comic', ... }
export function createTension(o = TENSION) {
  const st = { run: null, last: -1e9, hushFrom: null, hushUntil: -1e9, broke: false, pending: [], landed: false, creaks: 0, hushes: 0, delayed: 0, comics: 0, maxR: 0 };
  const api = {
    // ny runde (ny PRØV, sekkrunde eller opptak): kalles når sim-objektet byttes
    reset(run = null) { st.run = run; st.last = -1e9; st.hushFrom = null; st.hushUntil = -1e9; st.broke = false; st.pending = []; st.landed = false; st.maxR = 0; },
    sync(run) { if (st.run !== run) { api.reset(run); return true; } return false; },
    // bare stillheten før bruddlyden (etter at bruddet skjedde): da spilles ingen andre brolyder
    silent(t) { return t < st.hushUntil; },
    // stille nå? (build.js demper da knirket og skrittene; varselet før brudd (R247) spilles fortsatt, men teller som lyd)
    quiet(t) { return t < st.hushUntil || (st.hushFrom !== null && !st.broke && t - st.hushFrom < o.hushMax); },
    // én gang per bilde: r = høyeste belastning, mat = materialet der
    feed(t, r, mat = 'wood') {
      const out = api.due(t); if (r > st.maxR) st.maxR = r;
      if (t < st.hushUntil) return out;                                  // stillheten før bruddlyden
      if (!st.broke && r >= o.hushAt) {                                  // helt ved grensen: broen holder pusten
        if (st.hushFrom === null) { st.hushFrom = t; st.hushes++; out.push({ snd: 'hush', r }); }
        if (t - st.hushFrom < o.hushMax) return out;
      } else st.hushFrom = null;
      const p = creakPlan(r, mat, o);
      if (p.on && t - st.last >= p.gap) { st.last = t; st.creaks++; out.push({ snd: 'creak', mat: p.mat, k: p.gain, pitch: p.pitch, r }); }
      return out;
    },
    // et brudd skjedde nå. Første brudd i runden: bruddlyden venter til det har vært stille i o.hush sekunder.
    brk(t) {
      if (!st.broke) {
        st.broke = true;
        const quiet = Math.max(0, t - st.last), delay = Math.max(0, Math.min(o.hush, o.hush - quiet));   // stille = tid siden siste knirk/varsel
        st.hushFrom = null;
        if (delay > 0.001) { st.hushUntil = t + delay; st.pending.push({ at: t + delay, snd: 'break', first: true }); st.delayed++; return [{ snd: 'hush', dur: delay, first: true }]; }
        return [{ snd: 'break', first: true }];
      }
      if (t < st.hushUntil) { if (st.pending.length < 3) st.pending.push({ at: st.hushUntil, snd: 'break', first: false }); return []; }   // flere brudd i stillheten: kommer samlet etterpå (høyst tre)
      return [{ snd: 'break', first: false }];
    },
    // en annen lyd fra broen nå (varsel før brudd): teller som lyd, så stillheten måles fra den
    noise(t) { if (t > st.last) st.last = t; },
    // lyder som har ventet (bruddlyden etter stillheten)
    due(t) { const out = []; st.pending = st.pending.filter((p) => { if (t >= p.at - 1e-9) { out.push({ snd: p.snd, first: p.first }); return false; } return true; }); return out; },
    // tiny faller ned eller lander i mål: én komisk lyd per runde
    land(kind) { if (st.landed) return null; st.landed = true; st.comics++; return { snd: 'comic', kind: kind === 'goal' ? 'goal' : 'fall', delay: o.landDelay }; },
    get stats() { return { creaks: st.creaks, hushes: st.hushes, delayed: st.delayed, comics: st.comics, maxR: +st.maxR.toFixed(3), broke: st.broke }; },
  };
  return api;
}

// logglinjer (logEv 'bygg')
export const hushLine = (siteId, dur) => `R341 stille ${Math.round(dur * 1000)} ms før første brudd på ${siteId || ''}, så bruddlyden`;
export const comicLine = (siteId, kind) => `R341 komisk landing (${kind === 'goal' ? 'i mål' : 'faller ned'}) på ${siteId || ''}`;
export const runLine = (siteId, s) => `R341 spenningslyd ${siteId || ''}: ${s.creaks} knirk, høyeste belastning ${Math.round(s.maxR * 100)} %${s.delayed ? ', stille før brudd' : ''}${s.comics ? ', komisk landing' : ''}`;
