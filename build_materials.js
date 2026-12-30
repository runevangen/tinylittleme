// R49a2: materialtabell for byggedelene. Ren data og regler (ingen DOM, ingen three.js, kjøres i node), brukt av fysikken (build_phys.js) og testene.
// Hver del har ett sett egenskaper:
//  m       masse per kule (tetthet = m / areal per kule, se `density`)
//  alpha   bøyestivhet (0..1 per runde i formtilpasningen, lavere = bøyer mer)
//  mcap    bøyemoment-kapasitet for profil med dybde 1 (R49a1); snap = bare rangering
//  E       stivhet (elastisitetsmodul, relativ: planke = 1000). Styrer knekking: Pcr = EULER · E · h³ / L²  (h = dybde, L = lengde; kapasitet ∝ EI/L²)
//  st, sc  styrke per dybde i strekk og i trykk (kraft per enhet dybde): strekkapasitet = st · h, knusekapasitet = sc · h
//  brittle 1 = sprø (brekker brått), 0 = seig (bøyer seg først, se duct)
//  duct    hvor mye over bøyekapasiteten delen tåler mens den gir etter (0 = ingenting)
//  damp    fartsdemping per steg (svamp)
//  fric    friksjon mot andre deler (0..1)
//  axial   hvor stiv delen er langs lengden (1 = nesten uuttøyelig, svamp er myk)
// Gummistrikk er ingen del, men en kobling: se BAND (stivhet og bruddgrense).
export const EULER = 822;              // π²/12 · 1000: gir Pcr = 822 · E · h³ / L² (fritt opplagt i begge ender)
export const FRIC_DEFAULT = 0.7;
export const AXIAL_CAL = 0.85;          // målt kraft langs delen ligger 20–40 % over statikken (Gauss-Seidel og støt); skaleres ned så Euler-lasten stemmer i fagverk
export const CRUSH_FILTER = 0.05;      // glatting av kraft langs delen per steg (demper støt)

// planke: samme formler som R49a1 (profildybde d gir masse ∝ √d, stivhet ∝ d³, kapasitet ∝ d²)
const beam = (m, alpha, mc, d = 1) => ({ m: m * Math.sqrt(d), alpha: Math.min(1, alpha * d * d * d), mcap: mc * d * d, d, snap: 0.9 });
const MC_PLANK = 2200, MC_SEESAW = 5000;
const wood = { E: 1000, st: 12000, sc: 14000, brittle: 1, duct: 0, fric: FRIC_DEFAULT, axial: 1 };

export const MATERIALS = {
  plank_s: { ...beam(0.5, 0.12, MC_PLANK), ...wood },
  plank_l: { ...beam(0.5, 0.03, MC_PLANK), ...wood },
  plank_t: { ...beam(0.5, 0.03, MC_PLANK, 2.4), ...wood },
  seesaw: { m: 0.5, alpha: 0.6, snap: 3, mcap: MC_SEESAW, ...wood },
  block: { m: 1, alpha: 1, E: 1000, st: 9000, sc: 8000, brittle: 1, duct: 0, fric: FRIC_DEFAULT, axial: 1 },
  weight: { m: 5, alpha: 1, E: 3000, st: 20000, sc: 60000, brittle: 0, duct: 0, fric: FRIC_DEFAULT, axial: 1 },
  // leker (R46): blyanten er slank og knekker lett i trykk, tåler mer i strekk; linjalen er seig plast; legoklosse og bok er sprø men tåler trykk; svampen gir etter jevnt
  pencil: { m: 0.25, alpha: 0.5, snap: 0.3, mcap: 1600, E: 800, st: 12000, sc: 16000, brittle: 1, duct: 0, fric: 0.5, axial: 1 },
  ruler: { m: 0.3, alpha: 0.05, snap: 1.8, mcap: 6500, E: 700, st: 14000, sc: 14000, brittle: 0, duct: 1.2, fric: 0.5, axial: 1 },
  lego: { m: 0.8, alpha: 1, E: 2000, st: 6000, sc: 4500, brittle: 1, duct: 0, fric: 0.6, axial: 1 },
  book: { m: 2.5, alpha: 1, E: 1500, st: 8000, sc: 6000, brittle: 1, duct: 0, fric: 0.7, axial: 1 },
  sponge: { m: 0.3, alpha: 0.02, damp: 0.97, E: 20, st: 1500, sc: 3000, brittle: 0, duct: 4, fric: 1, axial: 0.12 },
};
// gummistrikk: ekte fjær (kraft = K · utstrekning), bare i strekk; ryker ved BAND.snap
export const BAND = { K: 240, snap: 1500 };
// R51: fjær (egen kobling `spring`: kraft = K · (lengde − hvile) i begge retninger, helt sammenpresset = stopper) og trinse (egen kobling `pulley`: ett tau over et fast hjul, lik spenning på begge sider, lengden bevares).
// K og demping er admin-verdier i ⚙ (SETTINGS): `setSpringCfg` setter dem; standardene brukes av alle tester. `minFrac` = minste lengde som andel av hvilelengden (bunner ut), `snap` = strekkraften som får fjæren til å ryke.
export const SPRING = { K: 800, damp: 0.12, minFrac: 0.35, snap: 2400 };
export const PULLEY = { fric: 0.02, slack: 0.3, snap: 2600, wheelR: 0.45, height: 3 };   // fric: demping av glidningen over hjulet per delsteg (0 = ingen friksjon); slack: tauet er så mye lengre enn avstanden over hjulet; height: hjulet henger så høyt over det høyeste festet
export const setSpringCfg = (c = {}) => { if (Number.isFinite(c.K) && c.K > 0) SPRING.K = c.K; if (Number.isFinite(c.damp) && c.damp >= 0) SPRING.damp = Math.min(0.9, c.damp); if (Number.isFinite(c.fric) && c.fric >= 0) PULLEY.fric = Math.min(0.9, c.fric); };

export const materialOf = (t) => MATERIALS[t] || rodMaterial(t) || MATERIALS.block;
// areal per kule (kjedene har kulene på en linje, tykkelsen er h): tetthet = masse / areal
export function density(type, ty) { const M = materialOf(type), slim = ty.w >= ty.h * 2, ball = slim ? 0.5 * ty.h : 0.25; return +(M.m / ball).toFixed(3); }

// kapasitetene for en slank del (kjede) av en gitt lengde L og dybde h. Alt er kraft (masse · enhet / s²).
export function buckleLoad(type, L, h) { const M = materialOf(type); return EULER * M.E * h * h * h / (L * L); }       // Euler-knekking: ∝ E · h³ / L²
export const tensionCap = (type, h) => materialOf(type).st * h;
export const crushCap = (type, h) => materialOf(type).sc * h;
// hva som røyk først for en slank del: knekker den i trykk før den ryker i strekk? (til tester, hjelp og tekst)
export function capacities(type, ty) {
  const L = Math.max(ty.w, ty.h), h = Math.min(ty.w, ty.h), P = buckleLoad(type, L, h), T = tensionCap(type, h), C = crushCap(type, h);
  return { type, L, h, buckle: P, tension: T, crush: C, compression: Math.min(P, C), slender: P < T, ratio: +(L / h).toFixed(2) };
}
// R49a2: hvor nær knekking er en del (0 = ingen last, 1 = knekker nå)? n = trykkraft langs delen.
export const buckleRatio = (n, pcr) => (pcr > 0 ? Math.max(0, n) / pcr : 0);

// ---------- R72: rutenett-bygging: staver av tre, stål og tau ----------
// En stav mellom to knutepunkter er en vanlig «kjede» i fysikken (build_phys.js) med egen type `rod_<materiale>_<lengde·10>` (lengden er med i typen, så layout og kapasitet følger av vanlig partType/materialOf).
// pris: kostnad per enhet lengde (avrundet opp til hele poeng, minst 1). Tau bærer bare strekk (rope: true): ingen knekking, og i fysikken en ensidig avstandsbinding.
// R74: tre i rutenett er svakt (egne verdier, planke/klassisk modus bruker `wood` over og er uendret): staver ×0,30 (strekk, trykk, knekk, bøy) og ledd 0,43 (var 1). Målt på trailer-broen (9 tre-staver, Pratt, sted «fagverk», last Leke-bil): største belastning 0,22 -> 0,72 og leddene i den brister; stål er uendret (ledd 3, tåler ca. 3,3× mer i stav).
export const GRID_WOOD_K = 0.3, GRID_WOOD_JOINT = 0.43;
// R323 (fra Rune, etter R315): BLYANT (tre-stav) var for skrøpelig i stiv Familie/Bro-fysikk. Med stiv løser (build_phys.js solverOf) får tre-staver ekstra kapasitet:
//  comp trykk og knekk langs staven (det trekantene i et fagverk bruker: toppgurt og skråstaver i trykk) - mest
//  tens strekk langs staven (gulvet i et fagverk, men også en flat rad som henger som et tau) - litt, så en flat rad av blyanter fortsatt ryker der den gjorde
//  bend bøyemoment (det en lang stav alene bruker) - litt, så én lang blyant uten støtte fortsatt ryker under tunge sekker
// Rekkefølgen holdes: JERNLIST (stål) > BLYANT > SNOR (bare strekk). Ingeniør, den gamle fysikken («Stiv fysikk» av) og 3D-fysikken er uendret. ⚙ → Admin: pencilcomp / pencilten / pencilbend (setPencilCfg).
export const PENCIL_DEF = Object.freeze({ comp: 2.2, tens: 1.2, bend: 1.2 });
export const PENCIL = { ...PENCIL_DEF };
export const PENCIL_KEYS = ['comp', 'tens', 'bend'];
export const setPencilCfg = (c = {}) => { for (const k of PENCIL_KEYS) if (c[k] !== undefined && Number.isFinite(+c[k]) && +c[k] >= 0.5 && +c[k] <= 4) PENCIL[k] = +c[k]; return PENCIL; };
export const resetPencilCfg = () => Object.assign(PENCIL, PENCIL_DEF);
// R329 (fra Rune, «Fysikk først»): stålbroen svingte i selve fysikken (R295 roet bare tegningen). Med stiv løser (build_phys.js) dempes farten til stålkulene i en hel stålstav:
// keep = hvor mye av farten som er igjen etter 1 s (0,1 = 10 %), regnet per delsteg (keep^h), så dempingen er den samme med 2 eller 4 delsteg. Bare hele staver som ikke faller (brukne og fallende biter faller fritt).
// Målt med tools/steel_calm.mjs: svingningen etter at lasten er i mål minst halvert på sted 8, sted 16 (stål-fagverk) og de vanlige brettene. Mens lasten er på broen er bevegelsen for det meste tvunget av lasten (tinys sprett); den frie svingningen over det tvungne gulvet er minst halvert (test_steelcalm.mjs). Ingeniør og den gamle fysikken («Stiv fysikk» av) er uendret.
// ⚙ → Admin: stålro (tlm.steelcalm, av = som før R329) og stålro-styrke (tlm.steelkeep).
export const STEEL_CALM_DEF = Object.freeze({ on: true, keep: 0.1 });
export const STEEL_CALM = { ...STEEL_CALM_DEF };
export const setSteelCalmCfg = (c = {}) => { if (c.on !== undefined) STEEL_CALM.on = !!c.on; if (c.keep !== undefined && Number.isFinite(+c.keep) && +c.keep >= 0.01 && +c.keep <= 1) STEEL_CALM.keep = +c.keep; return STEEL_CALM; };
export const resetSteelCalmCfg = () => Object.assign(STEEL_CALM, STEEL_CALM_DEF);
// fartsfaktoren per delsteg på h sekunder (1 = ingen demping)
export const steelCalmSub = (h, cfg = STEEL_CALM) => (cfg.on && cfg.keep < 1 && h > 0 ? cfg.keep ** h : 1);
// R330 (fra Rune, «Fysikk først»): trekanter bærer som i virkeligheten. Bøyekapasiteten for en rett rad av staver (moment, kraft · lengde) med stiv løser (build_phys.js checkRuns):
// en flat rad ryker når lastens moment M = W · a · b / L passerer den; i et fagverk er radene korte (mellom trekantene), så den merkes nesten bare i flate rader og stiger uten skråstaver.
// Kalibrert med tools/truss_beam_measure.mjs (test_trussbeam.mjs): fagverket bærer minst omtrent dobbelt så mye som en flat rad over 7 og 14, og alle fasitene holder.
// Tau og kabel er ingen rad (de bærer bare strekk). ⚙ → Admin: radbøying (tlm.runbeam, av = som før R330).
export const RUN_BEAM_DEF = Object.freeze({ on: true, wood: 7000, steel: 48000 });
export const RUN_BEAM = { ...RUN_BEAM_DEF };
export const setRunBeamCfg = (c = {}) => { if (c.on !== undefined) RUN_BEAM.on = !!c.on; for (const m of ['wood', 'steel']) if (c[m] !== undefined && Number.isFinite(+c[m]) && +c[m] > 0) RUN_BEAM[m] = +c[m]; return RUN_BEAM; };
export const resetRunBeamCfg = () => Object.assign(RUN_BEAM, RUN_BEAM_DEF);
export const runBeamCap = (mat, cfg = RUN_BEAM) => cfg[mat] ?? Infinity;
// R335 (fra tester: Rune, «fagverket i BETA 2 holder ikke»): målt med tools/truss_beta2_measure.mjs på sted 16 med veibanen på (slik spillet starter): et vanlig tegnet fagverk av BLYANT
// (Pratt, Howe, Warren med og uten loddstaver, lavt og høyt) holdt runde 1 (×7), men bare fasiten holdt STOR SEKK (×14). Det første som røk var en enkelt stav i fagverket (skråstav
// eller loddstav nær festet) som ble dratt i stykker (strekk), så veibanen (gulvet i fagverket) i strekk; aldri festene mot kanten (ankrene ryker ikke i Familie/Bro, R247) eller leddene.
// Rettet i stedet (lasten på sted 16, famMassK 7 -> 5, tools/make_bygglab.mjs), ikke i materialet: en sterkere fagverksstav (faktor 1,15 og opp) får kongestolpen av tre på sted 8 (BETA 1,
// «stål i veien») til å holde. Her merkes stavene som sitter i et fagverk (begge ender i en avstivet knute: trekanter, ikke bare to ankre), så forklaringen kan si at det var en stav i
// fagverket som røk og hvorfor. Faktoren (strekk og knusing for en fagverksstav, bare med stiv løser) er 1 = som en løs stav; ⚙ → Admin trussmemberwood / trussmembersteel til finjustering.
export const TRUSS_MEMBER_DEF = Object.freeze({ on: true, wood: 1, steel: 1 });
export const TRUSS_MEMBER = { ...TRUSS_MEMBER_DEF };
export const setTrussMemberCfg = (c = {}) => { if (c.on !== undefined) TRUSS_MEMBER.on = !!c.on; for (const m of ['wood', 'steel']) if (c[m] !== undefined && Number.isFinite(+c[m]) && +c[m] >= 1 && +c[m] <= 4) TRUSS_MEMBER[m] = +c[m]; return TRUSS_MEMBER; };
export const resetTrussMemberCfg = () => Object.assign(TRUSS_MEMBER, TRUSS_MEMBER_DEF);
export const trussMemberK = (mat, cfg = TRUSS_MEMBER) => (cfg.on ? cfg[mat] ?? 1 : 1);
export const GRID_MATS = ['wood', 'steel', 'rope', 'cable', 'spring'];   // R127: kabel sist (koder og lagring teller etter denne rekkefølgen)
// R440 (fra Rune): fjær = en stav som strekkes og klemmes langs lengden og spretter tilbake. elast = kraft per tøyning (EA), minFrac = så kort kan den klemmes, ed = demping langs lengden. Den er ikke vei (som tau), men kan stå under veien. Finnes bare der stedet tillater den (site.grid.mats: Verkstedet).
export const GRID_MAT = {
  wood:  { joint: GRID_WOOD_JOINT, name: 'Tre', en: 'Wood', color: '#c98a45', h: 0.5, price: 0.5, m: 0.5, alpha: 0.12, mcap: 2200 * GRID_WOOD_K, E: 1000 * GRID_WOOD_K, st: 12000 * GRID_WOOD_K, sc: 14000 * GRID_WOOD_K, brittle: 1, duct: 0, fric: FRIC_DEFAULT, axial: 1 },
  steel: { joint: 3, name: 'Stål', en: 'Steel', color: '#8fa3b8', h: 0.5, price: 1.5, m: 0.9, alpha: 0.12, mcap: 7000, E: 3000, st: 36000, sc: 40000, brittle: 0, duct: 0.6, fric: 0.5, axial: 1 },
  rope:  { joint: 1, name: 'Tau', en: 'Rope', color: '#d8b46a', h: 0.3, price: 0.4, m: 0.15, alpha: 0.02, mcap: 200, E: 5, st: 16000, sc: 50, brittle: 1, duct: 0, fric: 0.8, axial: 1, rope: true, sag: 0.1 },
  // R127: kabel = tau med høy strekkstyrke (sterkere enn stål i strekk), null trykkstyrke (ingen knekking, ensidig avstandsbinding), tynn og lett; vises med lett nedbøyning (sag, tegnes bare). Bak valget `buildcable`.
  cable: { joint: 3, name: 'Kabel', en: 'Cable', color: '#b9c4cf', h: 0.25, price: 0.8, m: 0.2, alpha: 0.02, mcap: 6000, E: 5, st: 120000, sc: 50, brittle: 1, duct: 0, fric: 0.5, axial: 1, rope: true, sag: 0.06 },
  spring: { joint: 3, name: 'Fjær', en: 'Spring', color: '#ff8f4a', h: 0.5, price: 0.7, m: 0.4, alpha: 0.5, mcap: 60000, E: 5, st: 40000, sc: 50, brittle: 1, duct: 0, fric: 0.5, axial: 1, rope: true, elast: 2000, minFrac: 0.4, ed: 0.02 },
};
// R246: tau og kabel henger ned: en stav av tau/kabel er lengre enn avstanden mellom knutene (parabel: buelengde = L · (1 + 8/3 · sag²)), så et flatt tau gir etter til det henger som en kurve og kan ikke bære noe tvers på seg selv. Tau 10 %, kabel 6 % (andel av lengden).
export const ropeSlack = (sag) => (sag > 0 ? (8 / 3) * sag * sag : 0);
// lengden en binding mellom to knuter får: stive staver = avstanden; tau og kabel er lengre jo mer vannrett de ligger (et loddrett oppheng henger rett, et flatt tau siger): slakk = ropeSlack(sag) · cos²(vinkel fra vannrett)
export function ropeLen(a, b, M) {
  const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy); if (!M.rope || !(M.sag > 0) || d < 1e-9) return d;
  return d * (1 + ropeSlack(M.sag) * (dx * dx) / (d * d));
}
// nedsigen i tegningen (samme regel som ropeLen: bare vannrette staver siger): hvor langt midten henger under linjen mellom endene, i samme enhet som dx og dy (R246: tau som kabel)
export function ropeDrop(mat, dx, dy) { const s = GRID_MAT[mat]?.sag, L = Math.hypot(dx, dy); return s > 0 && L > 1e-9 ? s * 2 * L * (dx * dx) / (L * L) : 0; }
export const ROPE_SAG = GRID_MAT.rope.sag;
export const CABLE_SAG = GRID_MAT.cable.sag;   // nedbøyning som andel av lengden (kun tegning)
export const rodType = (mat, len) => `rod_${mat}_${Math.round(len * 100)}`;   // lengde i hundredeler (1,75 -> 175)
const ROD_RE = /^rod_(wood|steel|rope|cable|spring)_(\d{1,5})$/;
export function parseRod(t) { const m = typeof t === 'string' && ROD_RE.exec(t); return m ? { mat: m[1], len: +m[2] / 100 } : null; }
export const isRod = (t) => !!parseRod(t);
export const rodPrice = (mat, len) => Math.max(1, Math.ceil(GRID_MAT[mat].price * len - 1e-9));
const rodMem = new Map();
// den delen av partType som en stav trenger (cache, så hvert kall gir samme objekt)
export function rodPartType(t) {
  const r = parseRod(t); if (!r) return null; let p = rodMem.get(t);
  if (!p) { const g = GRID_MAT[r.mat]; p = { w: r.len, h: g.h, name: g.name, en: g.en, color: g.color, rod: true, mat: r.mat }; rodMem.set(t, p); }
  return p;
}
const rodMat = new Map();
function rodMaterial(t) {   // staver: materialet følger av typen (cachet)
  const r = parseRod(t); if (!r) return null; let m = rodMat.get(t);
  if (!m) { const { name, en, color, price, h, joint, ...rest } = GRID_MAT[r.mat]; m = { ...rest, snap: 0.9, d: 1 }; rodMat.set(t, m); }
  return m;
}
