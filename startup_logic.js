// R404: valg som tas én gang ved start, ut fra telefonen. Ren logikk (test_startup.mjs).
// Språk: norsk, svensk og dansk telefon gir norsk; alle andre gir engelsk. Gjelder bare nye spillere: den som har spilt før eller valgt selv, beholder språket.
const PLAYED = /^tlm\.(cleared|progress|storySeen|badges|fr\.hints|stats|difficulty)/;
export const hasPlayed = (keys) => (keys || []).some((k) => PLAYED.test(k));
export function startLang({ stored = null, languages = [], keys = [] } = {}) {
  if (stored) return { lang: stored, save: false };
  if (hasPlayed(keys) || !languages?.length) return { lang: 'nb', save: false };
  return { lang: /^(nb|nn|no|sv|da)\b/i.test(languages[0] || '') ? 'nb' : 'en', save: true };
}
// «Reduser bevegelse» på telefonen: standardvalgene for det som flytter bildet av seg selv. Valg spilleren har gjort i ⚙, går alltid foran.
export const motionDefaults = (reduce) => (reduce ? { introSweep: false, shake: 0, cine: false, cine3d: 'off', wizard: false } : { introSweep: true, shake: 1, cine: true, cine3d: 'on', wizard: true });
