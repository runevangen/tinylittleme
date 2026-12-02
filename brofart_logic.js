// R203: broFart. Fartsfaktor for figuren når den står på en BYGD del (bygget som står i verdenen, `built` på kollisjonsboksen; Brobygger og Byggeskolen deler dette).
// Ren logikk (ingen DOM, ingen three.js, testes i node: test_brofart.mjs).
// Funn (R203): fysikken bremser ikke på bygde deler i seg selv; på bygde legemer gjelder samme fartstak som på gulvet (målt: 4,2 enh/s begge steder).
// Det som kjennes sakte er lett stikke («forsiktig gange», ×0,7) og kanthjelpen på smale dekk, pluss PRØV i sakte film. Derfor et eget valg for farten på bygde deler.
export const BRO_MODES = ['sakte', 'vanlig', 'rask'];
export const BRO_DEFAULT = 'vanlig';
export const BRO_K = { sakte: 0.6, vanlig: 1, rask: 1.35 };   // fartsfaktor på bygde deler; vanlig = som på gulvet
export const broModeOf = (v) => (BRO_MODES.includes(v) ? v : BRO_DEFAULT);
export const broFactor = (v) => BRO_K[broModeOf(v)];
// står figuren på en bygd del? (groundBox fra physics.js)
export const onBuilt = (p) => !!(p && p.onGround && p.groundBox && p.groundBox.built);
// faktoren som gjelder akkurat nå (1 når figuren ikke står på bygd del)
export const broNow = (p, mode) => (onBuilt(p) ? broFactor(mode) : 1);
// logg første kryssing per brett: gir true bare første gang for (brett, verdi)
export function createBroLog() {
  const seen = new Set();
  return { first(levelId, mode) { const k = `${levelId}|${mode}`; if (seen.has(k)) return false; seen.add(k); return true; }, reset() { seen.clear(); } };
}
export const broLine = (mode) => `broFart: ${broModeOf(mode)}`;
