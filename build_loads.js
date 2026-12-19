// R48: leker som testlast. Ren logikk (ingen DOM, ingen three.js, kjøres i node).
// Prøven i byggeskjermen kan bruke ulike laster i stedet for bare testfiguren: tennisballen (ruller, hopper ikke), leke-bilen (tung, hjul, små hopp)
// og wind-up-roboten (går selv, ujevnt og med pauser). Fysikkparametrene brukes av build_phys.js (createSim, opts.load); alt er deterministisk (ingen tilfeldighet, bare tid).
//   mass: masse (testfiguren = 1; plankekulene i build_phys har 0,3–0,5 hver, så bilen er mye tyngre enn ballen)
//   r: radius (enheter), speed: fart den vil holde (enheter/s), acc / accAir: hvor raskt den når farten på bakken / i lufta (per s)
//   hop: hoppfart når den støter mot noe, fric: friksjon mot underlaget (lav = ruller)
// Et brett kan kreve laster (data i scenen: site.loads = ['ball', 'car']): da må alle prøves og bestås, i valgfri rekkefølge. Uten krav er valget fritt.
// R277: alle laster vises som figuren med sekk (sekken er vekten); id-ene og fysikken er de samme som før (ball ruller lett, car har to støttepunkt, robot går i rykk).
export const DEFAULT_LOAD = 'figure';
export const LOADS = {
  figure: { name: 'Liten sekk', en: 'Small pack', icon: '🎒', color: '#ffd23f', mass: 1, r: 0.4, speed: 3.4, acc: 14, accAir: 3, hop: 11.5, fric: 0.1, snd: 'Tripp!' },
  ball: { name: 'Lett sekk', en: 'Light pack', icon: '🎒', color: '#d6e84a', mass: 0.6, r: 0.45, speed: 4.2, acc: 5, accAir: 0.8, hop: 6.5, fric: 0.02, roll: true, snd: 'Boing!' },
  car: { name: 'Tung sekk', en: 'Heavy pack', icon: '🎒', color: '#e0453a', mass: 14, r: 0.5, speed: 5, acc: 6, accAir: 1.5, hop: 4.5, fric: 0.02, wheels: true, axle: 1.1, wr: 0.36, snd: 'Brrmm!' },   // R257: to hjul (radius wr) med stiv aksel (axle) mellom
  robot: { name: 'Sekk', en: 'Pack', icon: '🎒', color: '#8fa3b8', mass: 1.8, r: 0.45, speed: 2.6, acc: 10, accAir: 2, hop: 8, fric: 0.1, wobble: true, snd: 'Knirk-knirk!' },
};
// R257: ekstralaster (valgfri ekstraprøve i Byggeskolen: teller ikke som krav). Kolonnen er tre leke-biler etter hverandre: alle må over.
LOADS.convoy = { ...LOADS.car, name: 'Tre med sekk', en: 'Three with packs', icon: '🎒🎒🎒', convoy: 3, extra: true, snd: 'Brrmm! Brrmm! Brrmm!' };
export const LOAD_IDS = Object.keys(LOADS).filter((id) => !LOADS[id].extra);
export const EXTRA_LOADS = Object.keys(LOADS).filter((id) => LOADS[id].extra);
// R257: kolonne: flere like kjøretøy etter hverandre (gap = avstand mellom midtpunktene, max = flest mulig)
export const CONVOY = { gap: 2.6, max: 4 };
export const convoyCount = (n) => (Number.isFinite(+n) ? Math.min(CONVOY.max, Math.max(1, Math.round(+n))) : 1);
export const isLoad = (id) => !!LOADS[id];
export const loadParams = (id) => LOADS[id] || LOADS[DEFAULT_LOAD];

// fart etter tid: roboten går i rykk (fjæra trekkes opp og slippes) og stopper helt et øyeblikk hver tredje sekund; de andre holder jevn fart
// R292/R294: på alle brobrett går tiny (alle laster) saktere, så prøven blir spennende å se på: fart × k, hopp × hop, og tidsgrensen strekkes tilsvarende
export const WALK = { k: 0.6, hop: 1, lead: 3, past: 0.4, down: 0.3, depth: 0.3 };   // lead/past: rundt slakt tau går tiny i vanlig fart (hopper over som før)
export const walkOf = (def, opts) => (def?.walk || opts?.walk ? WALK : null);   // alle laster vises som tiny med sekk (R277), så alle går saktere
export const WIND = { period: 1.1, pausePeriod: 3.2, pause: 0.5 };
export function driveSpeed(id, t) {
  const L = loadParams(id); if (!L.wobble) return L.speed;
  if (t % WIND.pausePeriod > WIND.pausePeriod - WIND.pause) return 0;
  return L.speed * (0.45 + 0.9 * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI / WIND.period)));
}

// kravene til et sted: gyldige id-er i site.loads (ukjente forkastes, ingen dobler), rekkefølge bevart
export function requiredLoads(site) {
  const out = []; for (const id of Array.isArray(site?.loads) ? site.loads : []) if (isLoad(id) && !LOADS[id].extra && !out.includes(id)) out.push(id);
  return out;
}
// hvilke laster som kan velges i byggeskjermen: de kravte hvis brettet krever noe; ellers alle (eller bare testfiguren når valget er slått av)
// R257/R317: ekstraprøven (kolonnen) tilbys i Byggeskolen og på alle rutenett-brett (site.grid), ved siden av det stedet krever; den teller aldri som krav
export const extrasFor = (site) => (site && (site.lab || site.grid) ? EXTRA_LOADS.slice() : []);
export function offered(site, enabled = true) {
  const req = requiredLoads(site).filter((id) => !LOADS[id].extra), extra = extrasFor(site);
  if (req.length) return [...req, ...extra];
  return enabled ? [...LOAD_IDS, ...extra] : [DEFAULT_LOAD];
}
// etter en vellykket prøve: hvilke laster er bestått, og er stedet løst? Uten krav løser enhver last det.
export function afterWin(site, passed, load) {
  const req = requiredLoads(site), done = [...new Set([...(passed || []).filter(isLoad), ...(isLoad(load) ? [load] : [])])];
  const left = req.filter((id) => !done.includes(id));
  return { passed: done, left, solved: req.length ? left.length === 0 : true };
}
// ved lagring/gjenoppretting: bare kjente id-er
export const cleanPassed = (a) => (Array.isArray(a) ? [...new Set(a.filter(isLoad))] : []);
// neste last å prøve etter at denne er bestått (første som mangler), ellers null
export const nextLoad = (site, passed) => requiredLoads(site).find((id) => !(passed || []).includes(id)) || null;
