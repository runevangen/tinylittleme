// R254: «Oppdrag med formål» (pilot på sted 8 i Byggeskolen). Ren logikk (ingen DOM, kjøres i node: test_bygg_story.mjs).
// En liten figur (roboten) står på startkanten og har en grunn til å komme over; etter at lasten er over står den ved målet og hopper, taper man ser den trist ut.
// Historien og figuren ligger som DATA på stedet (`site.lab.story = { key, fig }`, laget av tools/make_bygglab.mjs), så flere steder kan få et oppdrag senere uten ny kode.
// Fysikk, last, budsjett og stjerner røres ikke: dette er bare tegning og tekst. Tekster: i18n.js (`story.<key>.task`, `.win`, `.lose`).
export const STORY = {
  keys: ['bro', 'trapp', 'vippe', 'fagverk', 'tau', 'last', 'taaler', 'materialer', 'bred', 'henge', 'faa', 'tung', 'hull', 'skraa', 'slutt', 'langt', 'oy', 'stang', 'taarn', 'enside', 'skjev'],   // R290, R296: alle 16 Bygglab-steder (lab.key) har historie (i tillegg må `lab.story` finnes i dataene)
  maxShapes: 16,              // statisk tegnebudsjett: flate polygoner per bilde (ingen skygger, ingen gradienter)
  hopH: 0.55, hopHz: 2.4,     // hopp i mål: høyde (enheter) og frekvens
  figH: 1.5,                  // figurens høyde i brettets enheter
};

// skal stedet vise oppdraget? (valget `on` fra ⚙, og stedet har en historie i dataene)
export const storyOf = (site) => { const s = site && site.lab && site.lab.story; return s && STORY.keys.includes(site.lab.key) ? s : null; };
export const storyOn = ({ on, site }) => !!on && !!storyOf(site);

// teksttaster: oppgaven (én setning om hvorfor), meldingen i mål og en trøst ved tap
export const storyKeys = (s) => ({ task: `story.${s.key}.task`, win: `story.${s.key}.win`, lose: `story.${s.key}.lose` });
// oppgaveteksten: historien først, så stedets vanlige oppgave
export const storyTask = (T, s, plain) => `${T(storyKeys(s).task)} ${plain}`;

// tilstand: 'wait' før PRØV, 'run' mens lasten kjører, 'won' (figuren er ved målet), 'lost' (figuren blir stående og er trist)
export function storyState({ sim, done, won }) { if (!sim) return 'wait'; if (!done) return 'run'; return won ? 'won' : 'lost'; }

// start- og målkanten: samme hyller som dioramaet (bygg_real_logic.js): kantene mot gapet; figuren står på hylletoppen
export function storySpots(site) {
  const hw = site.w / 2, dk = Array.isArray(site.deck) && site.deck.length ? site.deck : [{ u0: -hw - 6, u1: -hw }, { u0: hw, u1: hw + 6 }];
  const L = dk.reduce((m, d) => (d.u0 < m.u0 ? d : m), dk[0]), R = dk.reduce((m, d) => (d.u1 > m.u1 ? d : m), dk[0]);
  const gapL = Math.max(L.u0, L.u1), gapR = Math.min(R.u1, R.u0);
  const g = site.goal && Number.isFinite(site.goal.u) ? site.goal : { u: gapR + 0.55, v: R.top || 0 };
  // R302: tiny er den som går over nå; roboten venter like før flagget på målsiden (ikke i kløften), jubler når tiny kommer fram og er trist hvis han ikke gjør det
  const wait = { u: Math.min(g.u - 0.6, gapR + 1.0), v: Number.isFinite(g.v) ? g.v : R.top || 0 };   // like etter broenden, før flagget (lenger ut havner den utenfor bildet på mobil)
  return { start: { u: gapL - 0.6, v: L.top || 0 }, goal: { u: gapR + 0.55, v: R.top || 0 }, wait };
}

const rect = (x0, y0, x1, y1, fill) => ({ pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fill });
// figuren (roboten) i egne koordinater: x mot høyre fra midten, y oppover fra føttene. mood: 'wait' | 'run' | 'won' | 'lost'. t: sekunder (bare til hoppet).
export function figurePlan(mood, t = 0) {
  const H = STORY.figH, hop = mood === 'won' ? Math.abs(Math.sin(t * Math.PI * STORY.hopHz)) * STORY.hopH : 0;
  const lost = mood === 'lost', sag = lost ? -0.08 : 0, S = [];
  const body = '#8fa3b8', dark = '#3b4a5c', eye = lost ? '#cfd8e3' : '#ffffff';
  S.push(rect(-0.22, 0, -0.06, 0.36, dark), rect(0.06, 0, 0.22, 0.36, dark));                  // bein
  S.push(rect(-0.3, 0.34, 0.3, 0.9 + sag, body));                                               // kropp
  S.push(rect(-0.14, 0.5, 0.14, 0.68 + sag, '#e9c46a'));                                        // brystluke
  if (mood === 'won') { S.push(rect(-0.46, 0.8, -0.3, 1.14, body), rect(0.3, 0.8, 0.46, 1.14, body)); }   // armene opp
  else { const dy = lost ? -0.16 : 0; S.push(rect(-0.44, 0.4 + dy, -0.3, 0.84 + dy, body), rect(0.3, 0.4 + dy, 0.44, 0.84 + dy, body)); }   // armene ned
  const hy = 0.92 + sag * 2;
  S.push(rect(-0.26, hy, 0.26, hy + 0.46, body));                                               // hode
  S.push(rect(-0.02, hy + 0.46, 0.02, hy + 0.62, dark));                                        // antenne
  S.push({ pts: [[-0.07, hy + 0.62], [0.07, hy + 0.62], [0.07, hy + 0.76], [-0.07, hy + 0.76]], fill: lost ? '#6c7a89' : '#e5533d' });   // lampe på antennen (grå når trist)
  const ey = hy + 0.26, er = mood === 'run' ? 0.1 : 0.075;
  S.push(rect(-0.16, ey, -0.16 + er * 1.6, ey + er * 1.6, eye), rect(0.16 - er * 1.6, ey, 0.16, ey + er * 1.6, eye));   // øyne
  // munn: smil (won), jevn (wait/run), sur (lost)
  if (mood === 'won') S.push({ pts: [[-0.14, hy + 0.14], [-0.08, hy + 0.08], [0.08, hy + 0.08], [0.14, hy + 0.14], [0.1, hy + 0.1], [-0.1, hy + 0.1]], fill: '#1d2733' });
  else if (lost) S.push({ pts: [[-0.12, hy + 0.06], [-0.06, hy + 0.12], [0.06, hy + 0.12], [0.12, hy + 0.06], [0.06, hy + 0.09], [-0.06, hy + 0.09]], fill: '#1d2733' });
  else S.push(rect(-0.1, hy + 0.08, 0.1, hy + 0.11, '#1d2733'));
  return { shapes: S, hop, scale: H / 1.6 };
}
export const planShapeCount = (p) => (p ? p.shapes.length : 0);

// hvor står figuren? R302: alltid ved flagget på målsiden og venter på tiny (gamle data uten wait: som før)
export const figureAt = (spots, mood) => spots.wait || (mood === 'won' ? spots.goal : spots.start);
