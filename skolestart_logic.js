// R451 (fra Rune: «Start på nytt»): Byggeskolen fikk lik styrke og nye materialroller, så resultatene på sted 4–21 er satt med lettere regler. De nullstilles ÉN gang.
// Sted 1–3 er samme oppgave som før og beholdes (de åpner også rommene), og broene spilleren har lagret blir liggende. Ren logikk, testet i test_skolestart.mjs.
export const SKOLE451 = { key: 'tlm.skole451', level: 'bygglab', from: 4 };
const changed = (id) => { const m = /^lab(\d+)$/.exec(id); return !!m && +m[1] >= SKOLE451.from; };
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
// gir antall steder som var bestått eller hadde stjerner og nå starter på nytt (0 = ingenting å gjøre, eller gjort før)
export function migrateSchool(store) {
  if (!store || store.get(SKOLE451.key, null) !== null) return 0;
  const gone = new Set(), { level } = SKOLE451;
  const gs = store.get('tlm.gstage', null);   // { brett: [sted] }
  if (isObj(gs) && Array.isArray(gs[level]) && gs[level].some(changed)) { gs[level].filter(changed).forEach((id) => gone.add(id)); store.set('tlm.gstage', { ...gs, [level]: gs[level].filter((id) => !changed(id)) }); }
  for (const key of ['tlm.bstars', 'tlm.best2', 'tlm.geff']) {   // { brett: { sted: … } }
    const all = store.get(key, null); if (!isObj(all) || !isObj(all[level])) continue; const ids = Object.keys(all[level]).filter(changed); if (!ids.length) continue;
    ids.forEach((id) => gone.add(id)); store.set(key, { ...all, [level]: Object.fromEntries(Object.entries(all[level]).filter(([id]) => !changed(id))) });
  }
  const sack = store.get('tlm.sack', null);   // { sted: trinn }
  if (isObj(sack) && Object.keys(sack).some(changed)) store.set('tlm.sack', Object.fromEntries(Object.entries(sack).filter(([id]) => !changed(id))));
  store.set(SKOLE451.key, gone.size ? 'si' : true); return gone.size;
}
// skal beskjeden vises nå? Bare i Byggeskolen, én gang
export function schoolNote(store, levelId) { if (levelId !== SKOLE451.level || store.get(SKOLE451.key, null) !== 'si') return false; store.set(SKOLE451.key, true); return true; }
