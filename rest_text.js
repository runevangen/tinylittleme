// R408 (etappe 3, punkt 18): engelsk for det som ikke har egen nøkkel i i18n.js: faremeldinger fra brettfilene, valg i ⚙-listene, lydord på skjermen og korte beskjeder.
// Oppslaget går på den norske teksten, så nivåfilene og SETTINGS er uendret. test_rest_text.mjs feiler når en slik tekst mangler her.
export const REST = {
  // farer (hazards i levels/*.level.json)
  'Fare!': 'Danger!', 'Au! Kokeplata er varm': 'Ouch! The hob is hot', 'Fanget i badekaret': 'Trapped in the bathtub', 'Fanget i lekebøtta': 'Trapped in the toy bucket', 'Fanget i sluket': 'Caught in the drain',
  'Kabelfelle! Du floket deg i TV-ledningen': 'Cable trap! You got tangled in the TV cord', 'Plask! Du falt i badekaret': 'Splash! You fell into the bathtub', 'Plask! Du falt i oppvaskkummen': 'Splash! You fell into the kitchen sink', 'Skylt ned!': 'Flushed away!',
  // valg i ⚙
  'Av': 'Off', 'På': 'On', 'Etter vanskelighet': 'By difficulty', 'Kompakt': 'Compact', 'Normal': 'Normal', 'Sjelden': 'Rarely', 'Hver runde': 'Every run', 'Sakte': 'Slow', 'Vanlig': 'Normal', 'Rask': 'Fast', 'Bare Byggeskolen': 'Building School only', 'Alle brobrett': 'All bridge levels',
  'Nybegynner (mye hjelp)': 'Beginner (lots of help)', 'Medium (noe hjelp)': 'Medium (some help)', 'Ekspert (ingen hjelp)': 'Expert (no help)', 'Etter byggehjelp': 'By building help', 'Nybegynner (eksempel og steg)': 'Beginner (example and steps)', 'Medium (bare steg)': 'Medium (steps only)', 'Ekspert (ingenting)': 'Expert (nothing)',
  'Skjelett + bro': 'Skeleton + bridge', 'Bare bro': 'Bridge only', 'Bare skjelett': 'Skeleton only', 'Svak': 'Slight', 'Middels': 'Medium', 'Kraftig': 'Strong', 'Familie': 'Family', 'Ingeniør': 'Engineer', 'Bro': 'Bridge',
  'Standard (fra databasen)': 'Default (from the database)', 'Direkte (ett kall, raskest)': 'Direct (one call, fastest)', 'Tenk først (analyse, så scene)': 'Think first (analysis, then scene)', 'Tenk først + kritikkrunde (tre kall)': 'Think first + review round (three calls)',
  'Grov (12 cm)': 'Coarse (12 cm)', 'Normal (8 cm)': 'Normal (8 cm)', 'Fin (5 cm)': 'Fine (5 cm)', 'Lett': 'Light', 'Vanskelig': 'Hard', 'Detaljert': 'Detailed', 'Gammel': 'Old', 'Ny (beta)': 'New (beta)', 'Enkel (for eldre telefoner)': 'Simple (for older phones)', 'Varm film': 'Warm film', 'Av (opprinnelig lys)': 'Off (original light)', 'Av (vanlig vann)': 'Off (normal water)', 'Rolig': 'Calm',
  'Få': 'Few', 'Noen': 'Some', 'Mange': 'Many', 'Full': 'Full', 'På (kinomodus)': 'On (cinema mode)', '24 fps (sjeldnere)': '24 fps (less often)', '27 fps (standard)': '27 fps (default)', '30 fps (tidligere)': '30 fps (earlier)', '512 (standard)': '512 (default)', '1024 (tidligere)': '1024 (earlier)',
  'Lav': 'Low', 'Høy': 'High', '12 (nærmest)': '12 (closest)', '17 (standard)': '17 (default)', '26 (alt i kartet)': '26 (whole map)', 'Hvert bilde': 'Every frame', 'Hvert 2.': 'Every 2nd', 'Hvert 3. (standard)': 'Every 3rd (default)', 'Hvert 4.': 'Every 4th', 'Lett (standard)': 'Light (default)', 'Auto (standard)': 'Auto (default)',
  'Se opp (standard)': 'Look up (default)', 'Se ned (omvendt)': 'Look down (inverted)', 'Nybegynner': 'Beginner', 'Medium': 'Medium', 'Ekspert': 'Expert', 'Egendefinert': 'Custom', 'Ingen': 'None', 'Mye hjelp': 'Lots of help', 'Bare hodet': 'Head only', 'Hodet, så kroppen': 'Head, then body', 'Som før (to tomler)': 'As before (two thumbs)', 'Én tommel (stikka svinger kameraet også)': 'One thumb (the stick turns the camera too)', 'Rolig kamera (fast side, dreier aldri av seg selv)': 'Calm camera (fixed side, never turns by itself)',
  '3. person (bak figuren)': 'Third person (behind Tiny)', 'Over skulderen': 'Over the shoulder', '1. person (prøve)': 'First person (trial)', 'Høyre skulder': 'Right shoulder', 'Venstre skulder': 'Left shoulder', 'Kompass og gulvpil': 'Compass and floor arrow', 'Bare kompass': 'Compass only', 'Bare gulvpil': 'Floor arrow only',
  'Auto (følger FPS)': 'Auto (follows FPS)', 'Full (skarp)': 'Full (sharp)', 'Middels (75 %)': 'Medium (75 %)', 'Lav (1×, raskest)': 'Low (1×, fastest)', 'Auto (ved lav FPS)': 'Auto (at low FPS)', 'På (alltid)': 'On (always)', 'Automatisk': 'Automatic', 'Mobil (berøring)': 'Phone (touch)', 'PC (mus og tastatur)': 'PC (mouse and keyboard)',
  'Bro (prøve)': 'Bridge (trial)', 'Familie (tilgivende)': 'Family (forgiving)', 'Ingeniør (realistisk)': 'Engineer (realistic)',
  // lydord på skjermen (cue)
  'SJEF SLÅTT!': 'BOSS BEATEN!', 'alle delmål!': 'all goals!', 'bom!': 'boom!', 'delmål!': 'goal!', 'drypp': 'drip', 'dunk: klemt': 'thud: squeezed', 'klikk! låst opp': 'click! unlocked', 'klikk!': 'click!', 'klikk': 'click', 'knust!': 'crushed!', 'knyter': 'tying', 'noe knuses': 'something breaks', 'papir presses sammen': 'paper being pressed',
  'plask': 'splash', 'plask, svampen suger': 'splash, the sponge soaks', 'puster tungt': 'breathing hard', 'rulle': 'roll', 'siste smule!': 'last crumb!', 'sjekkpunkt': 'checkpoint', 'sklir': 'sliding', 'slapp / kastet': 'dropped / threw', 'sliten!': 'tired!', 'smule!': 'crumb!', 'summing!': 'buzzing!', 'tak i kanten': 'grabbed the edge', 'tok tingen': 'picked it up',
  'vepsen smalt i noe': 'the wasp hit something', 'vepsen stuper!': 'the wasp dives!', 'wææh!': 'waaah!', 'au!': 'ouch!', 'seier!': 'victory!', 'rumler': 'rumbling', 'rumler igjen': 'rumbling again', 'skylling': 'flushing', 'hard landing': 'hard landing', 'landing': 'landing',
  // sjef-maur
  'SJEF-MAUR': 'BOSS ANT', '⚠ STIKK TIL SIDEN!': '⚠ DODGE SIDEWAYS!', 'Au!': 'Ouch!', 'Sliten… den prøver igjen': 'Tired… it will try again', 'Slått!': 'Beaten!',
  // korte beskjeder
  'Lysere': 'Brighter', 'LYSERE': 'BRIGHTER', 'Mørkere': 'Darker', 'MØRKERE': 'DARKER', 'Lukk': 'Close', 'Minikart: trykk for oversikt': 'Minimap: tap for an overview',
  'Lyd nullstilt': 'Sound reset', 'Admin på': 'Admin on', 'Admin av': 'Admin off', 'Tilbakemeldingene er kopiert': 'The feedback is copied', 'Kopiert': 'Copied', 'Delt': 'Shared', 'Avbrutt': 'Cancelled', 'Dra med venstre tommel på bildet for å se deg rundt.': 'Drag on the picture with your left thumb to look around.', 'Dra med høyre tommel på bildet for å se deg rundt.': 'Drag on the picture with your right thumb to look around.',
  '🔈 Trykk for lyd': '🔈 Tap for sound', 'Start på nytt': 'Restart', 'Alt til standard': 'Reset everything', 'Koden ser feil ut (4–24 tegn: bokstaver, tall, - og _)': 'The code looks wrong (4–24 characters: letters, digits, - and _)', 'Tilbakemeldingene er kopiert. Lim dem inn til Claude': 'The feedback is copied. Paste it to Claude',
  'Kunne ikke kopiere: åpne «Vis tilbakemeldingene» og kopier teksten': 'Could not copy: open “Show the feedback” and copy the text', 'Kunne ikke dele: åpne «Vis rapporten» og kopier teksten': 'Could not share: open “Show the report” and copy the text', 'Kunne ikke kopiere': 'Could not copy', 'Innstillingene er kopiert': 'The settings are copied',
  'Lavere oppløsning for jevnere bilde. ⚙ → Test → Oppløsning styrer det': 'Lower resolution for a smoother picture. You can change it in ⚙ → Test → Resolution', 'Fant ingen norsk stemme på denne enheten: da vises bare snakkebobler.': 'No voice found on this device: only speech bubbles are shown.',
  'Skyv stikken forsiktig for å gå forsiktig.': 'Push the stick gently to walk carefully.', 'Hold C for å gå forsiktig.': 'Hold C to walk carefully.',
};
// tekster med tall eller navn i
export const REST_RE = [
  [/^(\d+) innstillinger importert$/, '$1 settings imported'], [/^(\d+(?:[.,]\d+)?) s \(standard\)$/, '$1 s (default)'], [/^SVIMMEL! (.+) nå!$/, 'DIZZY! $1 now!'],
  [/^En veps! Den lyser rødt før den stuper: gjem deg under en ting, stikk til siden, eller hopp på den \((.+)\) når den stuper$/, 'A wasp! It glows red before it dives: hide under something, step aside, or jump on it ($1) as it dives'],
  [/^Stemme: (.+) \((.+)\)\. Lyden kommer fra telefonen\.$/, 'Voice: $1 ($2). The sound comes from the phone.'],
];
export function rt(lang, s) {
  if (lang !== 'en' || typeof s !== 'string') return s;
  if (Object.prototype.hasOwnProperty.call(REST, s)) return REST[s];
  for (const [re, to] of REST_RE) if (re.test(s)) return s.replace(re, to);
  return s;
}
// valg i ⚙: samme ord kan bety to ting («Lett» = lett veps eller lett effekt), så noen har eget oppslag på innstilling:verdi
export const OPT = { 'wasplevel:easy': 'Easy' };
export const optText = (lang, id, v, label) => (lang === 'en' && OPT[id + ':' + v]) || rt(lang, label);
// desimaltegn: komma på norsk, punktum på engelsk (settes av applyLang i main.js)
let en = false;
export const setNumLang = (lang) => { en = lang === 'en'; };
export const dec = (x) => (en ? String(x) : String(x).replace('.', ','));
