// R247: familiemodus i byggeren. Ren logikk (ingen DOM, ingen three.js, kjøres i node: test_buildfamily.mjs).
// Byggingen er en modul i et familiespill, og den realistiske fysikken (egenvekt, bøyemoment, Euler-knekking) var for streng. «Familie» jukser litt for at det skal bli mer gøy, uten å miste det som er bra:
// samme bygg gir alltid samme resultat (bare tid og tall, ingen tilfeldighet), og spillet forklarer hvorfor noe brakk. «Ingeniør» er fysikken som før, helt uendret.
// Tre grep (build_phys.js leser dem av `opts.fam`):
//  1) lette staver: planker, staver og tau veier `mass` av vanlig vekt (tyngden på dem skaleres; tregheten er uendret, så regnestykket er like stabilt). Lasten, vekter, motvekter, klosser og vippa veier som før.
//  2) varsel og nådetid: en del over grensen ryker ikke med en gang. Den går i «varsel» og ryker først når den har vært over grensen sammenhengende i `grace` sekunder, eller er `hard` ganger over grensen.
//  3) gulvet styrkes av støtten: en gulvdel tåler `floor` mer for hver bjelke eller hvert tau som er festet i den, opp til `floorMax`.
//  5) sammenbrudd (R257): det som løsner blir en stiv bit som faller og roterer (`fall`), som i Bro, men uten kø: bruddene kommer som før.
//  4) faste fester (v2.315): festet i klippen (ankeret) ryker ikke (`anchor`); delene selv kan fortsatt ryke. Uten dette slapp det ytterste festet ofte idet lasten var over, også i bygg som ellers holdt.
// Første runde (R227): Familie gjaldt bare Bygglab-stedene (`site.lab`, Byggeskolen). R315 (fra Rune, «alt på samme nivå»): utrullet, FAM.scope er 'all' som standard, så alle brobrett bruker Familie/Bro
// (Ingeniør er fortsatt et valg i ⚙). Det er ÉN bryter: FAM.scope ('all' -> 'lab' gir den gamle oppførselen, bare Byggeskolen).
import { BRO, broSite, broOpts } from './build_bridge.js';   // R255: Bro (prøve): Familie pluss stav for stav, stive biter som faller og kraftigere stressfarge
// R255: «bro» er Familie med bro-aktig brudd og fall; den gjelder bare steder i BRO.sites (piloten: sted 8), andre Bygglab-steder faller tilbake til Familie. Fallback er alltid forrige fysikk.
export const FAM_MODES = ['familie', 'ingenior', 'bro'];
export const famLike = (m) => m === 'familie' || m === 'bro';   // bruker Familie-fysikken (lette staver, varsel, nådetid)
export const FAM_DEF = Object.freeze({ mode: 'bro', scope: 'all', mass: 0.15, grace: 0.6, hard: 1.3, floor: 0.15, floorMax: 3, anchor: true, fall: true });
export const FAM = { ...FAM_DEF };
export const normFamMode = (m) => (FAM_MODES.includes(m) ? m : FAM_DEF.mode);
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
// ⚙-verdiene settes her (main.js): modus (Bygging) og finjusteringen (Admin). Ukjente verdier faller tilbake til standard.
export function setFamCfg(c = {}) {
  if (c.mode !== undefined) FAM.mode = normFamMode(c.mode);
  if (c.scope !== undefined) FAM.scope = c.scope === 'all' ? 'all' : 'lab';
  if (c.mass !== undefined) FAM.mass = num(c.mass, 0, 1, FAM_DEF.mass);
  if (c.grace !== undefined) FAM.grace = num(c.grace, 0, 3, FAM_DEF.grace);
  if (c.hard !== undefined) FAM.hard = num(c.hard, 1, 4, FAM_DEF.hard);
  if (c.floor !== undefined) FAM.floor = num(c.floor, 0, 1, FAM_DEF.floor);
  if (c.anchor !== undefined) FAM.anchor = !!c.anchor;
  if (c.fall !== undefined) FAM.fall = !!c.fall;
  return FAM;
}
export const resetFamCfg = () => Object.assign(FAM, FAM_DEF);
// er stedet et Bygglab-sted (Byggeskolen)?
export const isLabSite = (site) => !!site && !!site.lab;
// hvilken byggefysikk gjelder på dette stedet? 'familie' eller 'ingenior'
export function famModeFor(site, cfg = FAM) { if (site?.grid?.road?.col && broSite(site)) return 'bro';   // R451: stedene med lik styrke er målt i standardfysikken; i Ingeniør er flere av dem umulige
  if (!site || !famLike(cfg.mode) || !(cfg.scope === 'all' || isLabSite(site))) return 'ingenior'; return cfg.mode === 'bro' && broSite(site) ? 'bro' : 'familie'; }
export const famOn = (site, cfg = FAM) => famLike(famModeFor(site, cfg));
export const modesFor = (site) => (site?.grid?.road?.col ? ['bro'] : FAM_MODES);   // R451: fysikkene stedet kan kjøres i (til målinger og tester)
// verdiene fysikken får (createSim(def, { ...opts, ...famOpts(site) })). Ingeniør: ingenting, så fysikken er nøyaktig som før.
export function famOpts(site, cfg = FAM) { return famOptsOf(famModeFor(site, cfg), cfg); }
// det samme uten sted (tester og verktøy som vil prøve en bestemt modus)
export const famOptsOf = (mode, cfg = FAM) => { const m = normFamMode(mode); if (m === 'ingenior') return {}; const o = { fam: { mass: cfg.mass, grace: cfg.grace, hard: cfg.hard, floor: cfg.floor, floorMax: cfg.floorMax, anchor: !!cfg.anchor } }; return m === 'bro' ? { ...o, ...broOpts(BRO) } : cfg.fall ? { ...o, bridge: { gap: 0, rigid: true, order: false, free: true } } : o; };   // R257: i Familie faller løse deler som stive biter på alle steder (`fall`); bruddene kommer som før (ingen kø)
// faktoren en gulvdel med n støtter får
export const floorBoost = (n, cfg = FAM) => 1 + cfg.floor * Math.min(cfg.floorMax, Math.max(0, n | 0));

// ---------- beste bygg på nett: sammenlignes bare innen samme modus ----------
// Ingeniør beholder den gamle nøkkelen (alt som ligger der fra før er bygd med den fysikken); Familie får egen liste. Modusen følger dermed med hvert innsendt bygg, uten endring i databasen.
export const FAM_NET_TAG = ':fam';
export const BRO_NET_TAG = ':bro';
// R361: «Beste bygg»-lista på et sted er den samme som før utrullingen av Bro (bare sted 8, piloten, har egen Bro-liste), så ingen mister bygg de har delt
export const netModeFor = (site) => { const m = famModeFor(site); return m === 'bro' && site?.id !== 'lab8' ? 'familie' : m; };
export const netLevelKey = (base, mode) => { const m = normFamMode(mode), tag = m === 'bro' ? BRO_NET_TAG : m === 'familie' ? FAM_NET_TAG : ''; return String(base).slice(0, 40 - tag.length) + tag; };

// ---------- det som skjedde i en prøve (til tekst, (i)-knappen, logg og rapport) ----------
// samler hendelsene 'warn' og 'held' fra fysikken. Alt er rene tall.
export function createFamRun() {
  const warned = new Map(), held = new Map();
  return {
    feed(e) {
      if (e.type === 'warn') { const w = warned.get(e.id) || { id: e.id, kind: e.kind, mat: e.mat, n: 0, t: e.t, r: 0 }; w.n++; w.r = Math.max(w.r, e.r || 0); warned.set(e.id, w); return 'warn'; }
      if (e.type === 'held') { const h = held.get(e.id) || { id: e.id, kind: e.kind, mat: e.mat, n: 0, secs: 0, peak: 0 }; h.n++; h.secs = Math.max(h.secs, e.secs); h.peak = Math.max(h.peak, e.peak); held.set(e.id, h); return 'held'; }
      return null;
    },
    warned: () => [...warned.values()], held: () => [...held.values()],
  };
}
// kort oppsummering når prøven er ferdig. broke = id-ene som røk; supports = [{ id, n }] fra sim.supports()
export function famSummary(run, { won = false, broke = [], supports = [] } = {}) {
  // holdt = deler som var i varsel og ikke røk (også de som fortsatt var i varsel da prøven sluttet: da finnes ingen 'held'-hendelse, bare varselet)
  const gone = new Set(broke), hm = new Map(run.held().map((h) => [h.id, h]));
  const held = run.warned().filter((w) => !gone.has(w.id)).map((w) => hm.get(w.id) || { id: w.id, kind: w.kind, mat: w.mat, n: w.n, secs: 0, peak: w.r || 1 }), top = held.slice().sort((a, b) => b.peak - a.peak || (a.id < b.id ? -1 : 1))[0] || null;
  const sup = supports.filter((s) => s.n > 0);
  return { warned: run.warned().length, held: held.length, top, close: won && held.length > 0, supported: sup.length, supportMax: sup.reduce((m, s) => Math.max(m, s.n), 0) };
}
// tekstnøkkelen for linja under resultatet (i18n): på hengende håret, holdt på støtten, eller ingen
export function famResultKey(sum, won) {
  if (!sum) return '';
  if (won && sum.close) return 'fam.close';
  if (won && sum.supported) return 'fam.support';
  if (!won && sum.warned) return 'fam.lostWarn';
  return '';
}
// linja til loggen og testrapporten
export function famLogLine(mode, sum) {
  if (!famLike(mode)) return 'byggefysikk ingeniør';
  if (!sum) return `byggefysikk ${mode}`;
  return `byggefysikk ${mode}: ${sum.warned} varsler, ${sum.held} holdt på nådetid${sum.top ? ` (nærmest ${sum.top.id}, ${Math.round(sum.top.peak * 100)} % i ${sum.top.secs.toFixed(2)} s)` : ''}, ${sum.supported} gulvdeler styrket av støtte${sum.supportMax ? ` (opptil ${sum.supportMax})` : ''}`;
}
// lyden for varselet: knirk for tre, stønn for stål, egen lyd for tau
export const warnSound = (mat) => (mat === 'steel' ? 'steel' : mat === 'rope' || mat === 'cable' ? 'rope' : 'wood');
// materialet til en del eller kobling (til lyd og tekst): staver etter typen, koblinger etter slaget
export function warnMat(type, kind) {
  if (kind === 'rope' || kind === 'band' || kind === 'pulley') return 'rope';
  if (kind === 'spring') return 'steel';
  const m = /^rod_(wood|steel|rope|cable|spring)_/.exec(String(type || '')); if (m) return m[1] === 'spring' ? 'steel' : m[1];
  return /ruler|weight|lego/.test(String(type || '')) ? 'steel' : 'wood';
}
// risting og sig i tegningen: bare en funksjon av tid og hvor langt nådetiden har gått (0..1). Ingen tilfeldighet.
export const SHAKE = { amp: 0.07, hz: 19, sag: 0.16 };
export function warnOffset(warn, t, seed = 0) {
  const w = Math.min(1, Math.max(0, warn || 0)); if (!w) return { du: 0, dv: 0 };
  const a = SHAKE.amp * (0.4 + 0.6 * w), ph = t * SHAKE.hz * 2 * Math.PI + seed * 1.7;
  return { du: a * Math.sin(ph), dv: a * 0.6 * Math.sin(ph * 1.31 + 1) - SHAKE.sag * w };
}
// stillingen slik den tegnes: deler og koblinger i varsel rister og siger litt (bare tegningen; fysikken er uendret). Uten varsel: samme objekt tilbake.
export function famPose(pose, t) {
  if (!pose || !Array.isArray(pose.parts) || !pose.parts.some((p) => p.warn > 0)) return pose;
  const parts = pose.parts.map((p, i) => {
    if (!(p.warn > 0) || p.kind !== 'chain') return p; const n = p.pts.length || 1;
    const mv = (q, k) => { const o = warnOffset(p.warn, t, i), mid = Math.sin(Math.PI * (n > 1 ? k / (n - 1) : 0.5)); return { u: q.u + o.du * mid, v: q.v + o.dv * mid }; };   // endene står stille (de sitter i knutene), midten rister mest
    const idx = new Map(p.pts.map((q, k) => [q.u + ',' + q.v, k]));
    return { ...p, pts: p.pts.map(mv), segs: (p.segs || []).map((s) => s.map((q) => mv(q, idx.get(q.u + ',' + q.v) ?? 0))) };
  });
  return { ...pose, parts };
}
// linjene bak (i)-knappen etter en prøve: [{ key, vars }] (i18n). Tom i Ingeniør når ingenting er å si.
export function famInfoLines(mode, sum, cfg = FAM) {
  const out = [{ key: 'fam.info.mode.' + (famLike(mode) ? mode : 'ingenior'), vars: {} }]; if (!famLike(mode) || !sum) return out;
  if (sum.held && sum.top) out.push({ key: 'fam.info.held', vars: { n: sum.held, pct: Math.round(sum.top.peak * 100) } });
  else if (sum.warned) out.push({ key: 'fam.info.warned', vars: { n: sum.warned } });
  if (sum.supported) out.push({ key: 'fam.info.support', vars: { n: sum.supported, pct: Math.round(cfg.floor * sum.supportMax * 100) } });
  return out;
}
