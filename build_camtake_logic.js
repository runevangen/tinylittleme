// R338: spilleren tar over filmkameraet (fra Rune). Ren logikk (ingen DOM, ingen three.js; testes i test_camtake.mjs).
// Drar spilleren med én finger eller klyper med to under PRØV, stopper filmkameraet (2D: R300/R318, 3D: R327/R331) resten av prøven,
// også i sekkrundene: bildet står der spilleren satte det, og spilleren kan fortsatt dra og zoome. Neste gang PRØV trykkes, starter filmen igjen.
// build.js holder én tilstand per byggeskjerm (createCamTake) og spør den ved PRØV (fresh) og hver sekkrunde (round).

export const CAMTAKE = {
  move: 10,        // piksler før et drag regnes som å ta over (samme som CINE3D.takeMove)
  tipKey: 'tlm.camtaketip',   // hjelpeteksten vises bare første gang (per telefon)
};

// én tilstand for byggeskjermen. start(round): round = sann for en ny sekkrunde (overtakelsen gjelder fortsatt), usann for en ny PRØV (filmen starter igjen)
export function createCamTake() {
  const st = { taken: null, runs: 0, rounds: 0, takes: 0 };
  return {
    start(round = false) {
      if (round) { st.rounds++; return !st.taken; }   // sann = filmkameraet styrer denne runden
      st.taken = null; st.runs++; st.rounds = 0; return true;
    },
    take(kind = 'dra') { if (st.taken) return false; st.taken = kind === 'klyp' ? 'klyp' : 'dra'; st.takes++; return true; },
    reset() { st.taken = null; },
    get taken() { return st.taken; }, get runs() { return st.runs; }, get rounds() { return st.rounds; }, get takes() { return st.takes; },
  };
}

// skal et drag/klyp under prøven ta over? on = valget i ⚙ (tlm.camtake), film = et filmkamera styrer bildet nå, hold = fingeren er i SAKTE/FORT-kanten
export const takeAllowed = ({ on = true, film = false, sim = false, replay = false, hold = false } = {}) => !!on && !!film && !!sim && !replay && !hold;
// har fingeren flyttet seg nok til å regnes som et drag?
export const isTakeMove = (dx, dy, min = CAMTAKE.move) => Math.hypot(dx || 0, dy || 0) >= min;

// logglinja (logEv 'bygg'): «filmkamera tatt over»
export const takeLine = (siteId, kind, cam) => `R338 filmkamera tatt over ${siteId || ''} (${kind === 'klyp' ? 'klyp' : 'dra'}, ${cam === '3d' ? '3D-film' : 'filmkamera i byggeskjermen'}): bildet står der spilleren setter det resten av prøven, også i sekkrundene`;
export const againLine = (siteId) => `R338 filmkamera på igjen ${siteId || ''}: ny PRØV etter at spilleren tok over`;

// hjelpeteksten første gang (lagres i store, så den ikke kommer igjen). Gir sann når den skal vises nå.
export function tipOnce(store) {
  try { if (!store || store.get(CAMTAKE.tipKey, false)) return false; store.set(CAMTAKE.tipKey, true); return true; } catch { return false; }
}
