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

// R452 (fra Rune: «Sett alt til likt» og «Start på nytt»): rommene fikk samme styrke som Byggeskolen, så stjernene der er satt med lettere regler. De nullstilles ÉN gang. Broene blir liggende, og det som er åpnet eller vunnet på brettene, røres ikke.
export const ROM452 = { key: 'tlm.rom452' };
// Byggeskolen, Verkstedet med fri bygging og materialstedene (lab1, verk1, mat1 …) er ikke rom
// gir antall byggesteder i rommene som hadde stjerner eller bestått og nå starter på nytt
export function migrateRooms(store) {
  if (!store || store.get(ROM452.key, null) !== null) return 0;
  const gone = new Set(), lab = SKOLE451.level, room = (lv) => lv !== lab, sid = (id) => !/^(lab|verk|mat)\d/.test(id);
  const gs = store.get('tlm.gstage', null);
  if (isObj(gs)) { const o = {}; let n = 0; for (const [lv, ids] of Object.entries(gs)) { if (!room(lv) || !Array.isArray(ids)) { o[lv] = ids; continue; } const k = ids.filter((id) => !sid(id)); ids.filter(sid).forEach((id) => { gone.add(lv + '/' + id); n++; }); if (k.length) o[lv] = k; } if (n) store.set('tlm.gstage', o); }
  for (const key of ['tlm.bstars', 'tlm.best2', 'tlm.geff']) { const all = store.get(key, null); if (!isObj(all)) continue; const o = {}; let n = 0;
    for (const [lv, v] of Object.entries(all)) { if (!room(lv) || !isObj(v)) { o[lv] = v; continue; } const k = Object.entries(v).filter(([id]) => !sid(id)); Object.keys(v).filter(sid).forEach((id) => { gone.add(lv + '/' + id); n++; }); if (k.length) o[lv] = Object.fromEntries(k); } if (n) store.set(key, o); }
  const sack = store.get('tlm.sack', null);
  if (isObj(sack) && Object.keys(sack).some(sid)) store.set('tlm.sack', Object.fromEntries(Object.entries(sack).filter(([id]) => !sid(id))));
  store.set(ROM452.key, gone.size ? 'si' : true); return gone.size;
}
// beskjeden vises én gang, første gang en byggeskjerm åpnes i et rom
export const roomNoteDue = (store, levelId) => levelId !== SKOLE451.level && store.get(ROM452.key, null) === 'si';
export function roomNote(store, levelId) { if (levelId === SKOLE451.level || store.get(ROM452.key, null) !== 'si') return false; store.set(ROM452.key, true); return true; }
