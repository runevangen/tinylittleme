// R261: Dagens bro. Ett sted i Byggeskolen per dag (likt for alle samme dag), med ett krav og en rekke.
// Ren logikk (ingen DOM): testes i node (test_dagens.mjs).
export const DAILY = {
  key: 'tlm.dagens',                    // lagring: { last, streak, best, started, res }
  sites: ['lab1', 'lab2', 'lab3', 'lab4', 'lab5', 'lab6', 'lab7', 'lab8', 'lab9', 'lab10', 'lab11', 'lab12', 'lab13', 'lab14', 'lab15', 'lab16', 'lab17', 'lab18', 'lab19', 'lab20', 'lab21'],
  names: { lab1: 'bro', lab2: 'trapp', lab3: 'vippe', lab4: 'fagverk', lab5: 'tau', lab6: 'last', lab7: 'taaler', lab8: 'materialer', lab9: 'bred', lab10: 'henge', lab11: 'faa', lab12: 'tung', lab13: 'hull', lab14: 'skraa', lab15: 'slutt', lab16: 'langt', lab17: 'oy', lab18: 'stang', lab19: 'taarn', lab20: 'enside', lab21: 'skjev' },
  convoyOk: ['lab5', 'lab6'],           // steder der kolonnen er prøvd og kommer over
  woodOk: ['lab1', 'lab2', 'lab3', 'lab4', 'lab6', 'lab7', 'lab9', 'lab10', 'lab11', 'lab12', 'lab13', 'lab14', 'lab15', 'lab16', 'lab17', 'lab19', 'lab20'],   // R264: steder der et bygg i bare tre er prøvd og holder (test_dagens_steder.mjs)
  reqs: ['stars2', 'stars3', 'wood', 'convoy', 'stars3', 'stars2'],   // kravene som skifter; kolonne og bare tre gis bare der de er prøvd
};
const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const validKey = (k) => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
export const dayNum = (k) => { if (!validKey(k)) return NaN; const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const mix = (n) => { let x = (n ^ 0x9e3779b9) >>> 0; x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0; x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0; return (x ^ (x >>> 16)) >>> 0; };
// dagens sted og krav: samme svar for samme dato. Stedene går i stokkede runder (alle steder én gang per runde),
// og aldri samme sted to dager på rad (heller ikke over et rundeskifte).
function roundOrder(c, sites) {
  const a = sites.slice(); let x = mix(c + 1);
  for (let i = a.length - 1; i > 0; i--) { x = mix(x + i); const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function dailyOf(key, cfg = DAILY) {
  const n = dayNum(key); if (!Number.isFinite(n)) return null;
  const L = cfg.sites.length, c = Math.floor(n / L), i = ((n % L) + L) % L, order = roundOrder(c, cfg.sites);
  if (L > 2 && order[0] === roundOrder(c - 1, cfg.sites)[L - 1]) [order[0], order[1]] = [order[1], order[0]];   // byttet rører ikke siste plass, så forrige rundes siste sted er alltid dette
  const site = order[i];
  let req = cfg.reqs[mix(n * 7 + 3) % cfg.reqs.length]; if (req === 'convoy' && !cfg.convoyOk.includes(site)) req = 'stars2'; if (req === 'wood' && !(cfg.woodOk || []).includes(site)) req = 'stars3';
  return { key, site, n: cfg.sites.indexOf(site) + 1, name: cfg.names[site] || '', req };
}
// er kravet oppfylt av denne prøven? win = { load, stars, over }
export function reqMet(req, win) {
  if (!win || win.over) return false;
  if (req === 'convoy') return win.load === 'convoy';
  if (req === 'stars3') return (win.stars || 0) >= 3;
  if (req === 'wood') return Array.isArray(win.mats) && win.mats.length > 0 && win.mats.every((m) => m === 'wood');   // R264: alt som er bygget er tre
  return (win.stars || 0) >= 2;
}
const clean = (s) => (s && typeof s === 'object' ? s : {});
export const doneToday = (state, key) => clean(state).last === key;
// rekken slik den står i dag: teller hvis siste beståtte dag er i dag eller i går
export function streakNow(state, key) {
  const s = clean(state), a = dayNum(s.last), b = dayNum(key); if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return b - a === 0 || b - a === 1 ? Math.max(0, s.streak | 0) : 0;
}
// ny tilstand etter bestått dagens bro (samme dag to ganger teller én gang; beste resultat beholdes)
export function afterPass(state, key, res = {}) {
  const s = clean(state), r = { cost: res.cost ?? null, stars: res.stars ?? null, parts: res.parts ?? null };
  if (s.last === key) { const old = clean(s.res), better = old.cost == null || (r.cost != null && r.cost < old.cost); return { ...s, res: better ? r : old }; }
  const streak = streakNow(s, key) + 1;
  return { ...s, last: key, streak, best: Math.max(s.best | 0, streak), res: r };
}
export const startedToday = (state, key) => clean(state).started === key;
export const markStarted = (state, key) => ({ ...clean(state), started: key });
// tekst til deling: ingen navn eller personopplysninger, bare dato, sted, resultat og byggekode
export function shareText({ key, title, site, req, cost, stars, streak, code }) {
  const lines = [`${title} ${key}`, `${site} · ${req}`, `${'★'.repeat(Math.max(0, Math.min(3, stars | 0)))}${cost != null ? ' · ' + cost : ''}${streak > 1 ? ' · 🔥' + streak : ''}`];
  if (code) lines.push(code);
  return lines.join('\n');
}
