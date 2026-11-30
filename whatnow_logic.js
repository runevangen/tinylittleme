// R197: «Hva nå?» etter mål. Ren logikk (ingen DOM, kjøres i node: test_whatnow.mjs). Skallet (whatnow_view.js + målskjermen i main.js) viser valgene.
// Etter mål skal spilleren alltid se ett tydelig hovedvalg og 1–2 mindre, valgt ut fra situasjonen, og aldri stå fast:
//   NESTE BRETT (når det finnes) · SE AVSLUTNINGEN (siste brett, fortellingen på) · PRØV IGJEN FOR FULL SCORE (noe manglet) · BYGG BEDRE (byggested med færre stjerner enn mulig)
//   · BYGGESKOLEN (siste brett, skolen ikke ferdig) · RETTELSER (siste brett, noe er klart) · TILBAKE TIL MENYEN (alltid mulig, hovedvalg bare når ingenting annet passer).
// Ingen nye belønninger og ingen endring i hvordan stjerner regnes (starCount i story.js).
import { starCount } from './story.js';
export const WN = { extras: 2, perLevel: 3 };

// Framgang: «3 av 9 brett, 14 av 30 stjerner». levels = brett i hovedløypa (med n), runs = tlm.runs (normalisert), cleared = tlm.cleared.
export function progressOf({ levels = [], runs = {}, cleared = {} } = {}) {
  let n = 0, stars = 0;
  for (const l of levels) {
    const r = runs?.[l.id];
    if (r || cleared?.[l.id] != null) n++;
    if (r) stars += starCount({ crumbs: r.crumbs || 0, total: r.total || 0 });
  }
  return { n, total: levels.length, stars, max: levels.length * WN.perLevel };
}
// Første byggested uten tre stjerner (best: { sted: { stars } }); null når alt er tatt eller det ikke finnes steder.
export function buildTarget(sites = [], best = {}) {
  return (sites || []).find((s) => (best?.[s.id]?.stars || 0) < 3) || null;
}
// Valgene. Inndata:
//  hasNext: det finnes et neste brett · ending: siste brett og fortellingen er på · retry: noe manglet (levelMissing ga linjer) · build: byggested med færre stjerner enn mulig
//  school: Byggeskolen kan foreslås (ikke der nå, ikke ferdig) · fixes: ulest rettelse er klar · flew: flymodus (ingen belønning, ingen «full score»)
// Ut: { main, extras: [maks 2], menu: 'main'|'btn'|'link' }. main/extras er id-er: next, ending, retry, build, school, fixes, menu.
export function choices({ hasNext = false, ending = false, retry = false, build = false, school = false, fixes = false, flew = false } = {}) {
  if (flew) { retry = false; build = false; }
  const last = !hasNext;
  const pool = [];
  if (hasNext) pool.push('next');
  if (last && ending) pool.push('ending');
  if (retry) pool.push('retry');
  if (build) pool.push('build');
  if (last && school) pool.push('school');
  if (last && fixes) pool.push('fixes');
  if (!pool.length) return { main: 'menu', extras: [], menu: 'main' };
  const [main, ...rest] = pool, extras = rest.slice(0, WN.extras);
  return { main, extras, menu: extras.length < WN.extras ? 'btn' : 'link' };
}
export const labelKey = (id) => `wn.${id}`;
