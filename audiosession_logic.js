// R204: «Spotify i bakgrunnen». Be iPhone om lyd-økt «ambient» (blander seg med andre apper) i stedet for «auto» (kan dempe/pause dem).
// Ren logikk, uten DOM og uten AudioContext: kan testes i node med en stub for `navigator`.
export const SESSION_ON = 'ambient', SESSION_OFF = 'auto';
export const DUCK_VOL = 0.04;           // musikkvolum når «demp musikken» er på (lavt, ikke helt av)
export const sessionType = (mix) => (mix ? SESSION_ON : SESSION_OFF);
export const mixLabel = (mix) => (mix ? 'på' : 'av');
// Setter navigator.audioSession.type hvis API-et finnes. Aldri kast. Returnerer 'ambient' | 'auto' | 'ikke støttet'.
export function applyAudioSession(nav, mix) {
  try {
    const s = nav && nav.audioSession;
    if (!s || typeof s !== 'object') return 'ikke støttet';
    const t = sessionType(mix);
    s.type = t;
    return t;
  } catch { return 'ikke støttet'; }
}
// Demp musikken: husk forrige volum og sett lavt; slå av: gi tilbake det som ble husket. Volum klemmes til 0..1.
const clamp = (v, d) => (Number.isFinite(+v) ? Math.min(1, Math.max(0, +v)) : d);
export function duckOn(cur, prev) {
  const c = clamp(cur, 0.2);
  if (prev != null && c <= DUCK_VOL + 1e-9) return { vol: c, prev: clamp(prev, 0.2) };   // alt dempet: behold det som ble husket
  return { vol: Math.min(c, DUCK_VOL), prev: c };
}
export function duckOff(cur, prev) { return { vol: prev == null ? clamp(cur, 0.2) : clamp(prev, 0.2), prev: null }; }
// R223: tale (speechSynthesis) kan dempe Spotify på iPhone uavhengig av audioSession. Med «Spotify i bakgrunnen» på er tale bare lov når «Stemme (kan dempe Spotify)» er slått på (av som standard). Uten blanding er alt som før.
export const speechAllowed = (mix, speechOpt) => !mix || !!speechOpt;
// Verdien økta faktisk har nå (leses tilbake fra nettleseren), til logg.
export function sessionNow(nav) { try { const s = nav && nav.audioSession; return s && typeof s === 'object' ? String(s.type) : 'ikke støttet'; } catch { return 'ikke støttet'; } }
