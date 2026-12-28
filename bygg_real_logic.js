// R251: «Byggeskolen i virkeligheten» (pilot på sted 8, Materialer). Ren logikk (ingen DOM, ingen three.js, kjøres i node: test_bygg_real.mjs).
// To ting: (1) et dempet diorama rundt gapet (hyllekanter, bøker, klosser, lampe) bak byggeflaten, og (2) materialene vises som gjenstander
// (blyant = tre, jernlist = stål, snor = tau) med egenskapen som undertekst. Fysikk, priser, koder og delekoden (TLM1) er uendret: `mat` er fortsatt wood/steel/rope.
// Alt ligger her og i bygg_real_view.js, så andre Bygglab-steder kan få det senere ved å legge nøkkelen i REAL.keys.
export const REAL = {
  keys: ['bro', 'trapp', 'vippe', 'fagverk', 'tau', 'last', 'taaler', 'materialer', 'bred', 'henge', 'faa', 'tung', 'hull', 'skraa', 'slutt', 'langt', 'oy', 'stang', 'taarn', 'enside', 'skjev'],   // R265 (fra Rune), R296: alle seksten steder i Byggeskolen (piloten var bare sted 8)
  gridLine: 0.035, gridLineOff: 0.07,   // rutenettlinjene blir en svak hjelpeflate når dioramaet er på
  dotAlpha: 0.16, dotAlphaOff: 0.28,    // rutenettpunktene (de må fortsatt kunne ses og treffes)
  wallAlpha: 0.42, propAlpha: 0.5, glowAlpha: 0.2,   // dempet: bak byggeflaten
  maxShapes: 24,                   // statisk tegnebudsjett: flate polygoner per bilde (ingen skygger, én gradient), se test_bygg_real.mjs
};

// skal stedet vises «i virkeligheten»? (valget `on` fra ⚙, og stedet står i piloten)
export const realOn = ({ on, site }) => !!on && !!site && !!site.lab && REAL.keys.includes(site.lab.key);

// ---------- gjenstander som materialer ----------
// mat (wood/steel/rope) -> gjenstand: navn og egenskap står i i18n.js (`real.<mat>`, `real.<mat>.p`); ikonet erstatter materialikonet
export const REAL_ITEMS = {
  wood: { icon: '✏️', name: 'real.wood', prop: 'real.wood.p' },
  steel: { icon: '📏', name: 'real.steel', prop: 'real.steel.p' },
  rope: { icon: '🧵', name: 'real.rope', prop: 'real.rope.p' },
};
export const realItem = (mat) => REAL_ITEMS[mat] || null;
// navn til knapp/tekst: gjenstanden når `real`, ellers dagens materialnavn (grid.mat.<mat>)
export const matName = (T, mat, real) => (real && REAL_ITEMS[mat] ? T(REAL_ITEMS[mat].name) : T('grid.mat.' + mat));
export const matProp = (T, mat, real) => (real && REAL_ITEMS[mat] ? T(REAL_ITEMS[mat].prop) : '');
// undertekst under knappen: egenskap (stiv · lett) og så pris/styrke som før
export const matSub = (T, mat, real, priceText) => (real && REAL_ITEMS[mat] ? `${T(REAL_ITEMS[mat].prop)}\n${priceText}` : priceText);

// ---------- diorama ----------
// Formene i brettets enheter (u mot høyre, v oppover; v = 0 er hylletoppen). w, h = stedets størrelse. Deterministisk (ingen tilfeldighet).
// kind: 'wall' | 'floor' | 'book' | 'block' | 'pencil' | 'glow'; alle utenom glow er rektangler { u0, u1, v0, v1, col } (book: spine = bånd i en annen farge)
export function dioramaPlan(site) {
  if (!site) return { shapes: [], glow: null };
  const hw = site.w / 2, h = site.h, dk = Array.isArray(site.deck) && site.deck.length ? site.deck : [{ u0: -hw - 6, u1: -hw }, { u0: hw, u1: hw + 6 }];
  const L = dk.reduce((m, d) => (d.u0 < m.u0 ? d : m), dk[0]), R = dk.reduce((m, d) => (d.u1 > m.u1 ? d : m), dk[0]);   // venstre og høyre hylle
  const gapL = Math.max(L.u0, L.u1), gapR = Math.min(R.u1, R.u0);   // kantene mot gapet
  const top = (d) => d.top || 0;
  const s = [];
  s.push({ kind: 'wall', u0: -hw, u1: hw, v0: 0, v1: h, col: '#7a5a3c' });                    // veggen bak (varm, dempet)
  s.push({ kind: 'floor', u0: -hw, u1: hw, v0: -Math.max(9, h * 0.8), v1: -Math.max(7.6, h * 0.66), col: '#5b4a3a' });   // gulvet langt der nede (gapet er dypt)
  // bøker som står på venstre hylle (bak, mot veggen): høyde og farge varierer
  const bookCols = [['#b4503c', '#e9c46a'], ['#3c6e9c', '#f4d35e'], ['#5a8f4e', '#f1e3c3'], ['#8a5aa8', '#f2c14e']], bh = [2.6, 2.1, 2.9, 1.8], bw = [0.62, 0.5, 0.7, 0.55];
  let u = L.u0 + 0.5;
  for (let i = 0; i < 4; i++) { s.push({ kind: 'book', u0: u, u1: u + bw[i], v0: top(L), v1: top(L) + bh[i], col: bookCols[i][0], spine: bookCols[i][1] }); u += bw[i] + 0.06; }
  s.push({ kind: 'block', u0: gapL - 2.6, u1: gapL - 1.3, v0: top(L), v1: top(L) + 1.3, col: '#d9822b' });   // en kloss ved kanten
  // høyre hylle: to klosser oppå hverandre og en blyant som ligger
  const r0 = gapR + 1.1;
  s.push({ kind: 'block', u0: r0, u1: r0 + 1.4, v0: top(R), v1: top(R) + 1.4, col: '#3d9a8b' });
  s.push({ kind: 'block', u0: r0 + 0.15, u1: r0 + 1.25, v0: top(R) + 1.4, v1: top(R) + 2.5, col: '#e0b33a' });
  s.push({ kind: 'pencil', u0: r0 + 2.4, u1: r0 + 5.4, v0: top(R), v1: top(R) + 0.3, col: '#e8c34a' });
  return { shapes: s, glow: { u: hw - 2, v: h + 0.5, r: Math.max(7, hw * 0.7) } };   // lampen oppe til høyre
}
// antall flate polygoner som tegnes (book har et bånd i tillegg, pencil en spiss), pluss gløden: sjekkes mot REAL.maxShapes
export const shapeCount = (plan) => (plan?.shapes || []).reduce((n, q) => n + (q.kind === 'book' || q.kind === 'pencil' ? 2 : 1), 0) + (plan?.glow ? 1 : 0);
