// Bygglab (R67): et prøverom som starter i byggemodus og samler alle byggestedene (R24-R50) i én lang, ryddig bane.
// Skriver scenes/bygglab.scene.json. Bruk: node tools/make_bygglab.mjs && node tools/scene2level.mjs scenes/bygglab.scene.json levels/bygglab.level.json && node tools/walk_route.mjs levels/bygglab.level.json
// Rommet (cm, x øst, z sør): én lang hylle (to sokler per sted, 17,5 cm over gulvet) med et gap midt på hvert sted. 21 steder (sted 11–15 = «Vanskelig»-serien, R237; sted 16 = Langt spenn, R296; sted 17–21 = «Nye gap», R423), 150 cm fra hverandre:
//   1 bro (planker, tape) · 2 trapp (klosser) · 3 vippe · 4 fagverk (trekanter) · 5 tau og gummistrikk · 6 lasttest (ball, bil, robot) · 7 «Tåler X» · 8 materialer.
// Den vanskelige veien uten bygging: gå på gulvet langs rommet (sokkelen står midt i rommet, gulvet er fritt på begge sider) og hopp opp på sokkelen etter gapet.
// Hvert sted har et målflagg etter gapet og minst to kjente løsninger (`lab.solutions`, den første er også `ref` som test og bot bruker).
import fs from 'node:fs';

const U = 5;                                          // cm per enhet
const P = (id, type, u, v, rot = 0) => ({ id, type, u, v, rot });
const hinge = (id, a, ax, ay, b, bx, by) => ({ id, kind: 'hinge', a, la: { x: ax, y: ay }, b, lb: { x: bx, y: by } });
const tape = (id, a, ax, ay, b, bx, by) => ({ id, kind: 'tape', a, la: { x: ax, y: ay }, b, lb: { x: bx, y: by } });
const gnd = (id, kind, a, u, v) => ({ id, kind, a, la: { x: 0, y: 0 }, b: null, lb: null, g: { u, v } });
const o = (id, kind, material, color, box, extra = {}) => ({ id, kind, material, color, box, confidence: 1, photos: [], ...extra });

const TOP = 15, ZA = 60, ZB = 140, ZC = 100, STEP = 150, XC = (k) => STEP * k;   // W (rombredden) settes etter SITES
// R157: sperrene i fagverket er bjelker (brattere enn 30°): figuren går på bunnplanken (gulv) og forbi sperrene, ikke over mønet. @topp brukes ikke lenger.
const BRO = (id = '@bro', u0 = -4, u1 = 4, top = 0.5) => ({ id, u0, u1, top });
const triangle = (rt = 'plank_s', L = 4, hs = 3) => {   // tre planker og tre ledd: base over gapet og to sperrer som møtes i toppen (fagverk, R49a2)
  const rise = Math.sqrt(L * L - hs * hs), th = Math.atan2(rise, hs);
  return { placed: [P('b', 'plank_l', 0, 0.25), P('rl', rt, -hs / 2, 0.5 + rise / 2, th), P('rr', rt, hs / 2, 0.5 + rise / 2, -th)], links: [hinge('h1', 'b', -hs, 0.25, 'rl', -L / 2, 0), hinge('h2', 'b', hs, 0.25, 'rr', L / 2, 0), hinge('h3', 'rl', L / 2, 0, 'rr', -L / 2, 0)] };
};
const tri1 = triangle('plank_s', 4, 3), tri2 = triangle('plank_s', 4, 2);
// R51: vindebro: en lang planke på et ledd i gapkanten (-4, 0,25) står nesten på høykant (1,3 rad). Et tau fra tuppen går over en fast trinse (hjul i lufta) ned til en lett motvekt (blyant) på den andre sokkelen.
// Hjulet henger rett over motvekten (blyanten) på den andre sokkelen. Den lette vekten holder ikke broen oppe: broen siger ned og ligger flatt over gapet mens motvekten løftes. En tung vekt (vekt, kloss) holder broen halvveis oppe som en bratt rampe.
const DRAW = 1.3, drawbridge = (wt = 'pencil') => ({ placed: [{ ...P('br', 'plank_l', +(-4 + 4 * Math.cos(DRAW)).toFixed(3), +(0.25 + 4 * Math.sin(DRAW)).toFixed(3), DRAW), role: 'gulv' }, P('W', wt, 6, wt === 'pencil' ? 0.45 : 0.75)],
  links: [{ id: 'h1', kind: 'hinge', a: 'br', la: { x: -4, y: 0 }, b: null, lb: null, g: { u: -4, v: 0.25 } }, { id: 'p1', kind: 'pulley', a: 'br', la: { x: 4, y: 0 }, b: 'W', lb: { x: 0, y: 0 }, g: { u: 6, v: 16 } }] });
const springBridge = { placed: [P('p1', 'plank_l', 0, 0.25)], links: [{ id: 's1', kind: 'spring', a: 'p1', la: { x: 0, y: 0 }, b: null, lb: null, g: { u: 0, v: -3 } }] };   // R51: fjær under broen (hviler i bunnen av kløfta)

const LINJAL = () => [
  { name: 'linjal', placed: [P('p1', 'ruler', 0, 0.2)], links: [], surfaces: [BRO('@bro', -5, 5, 0.4)] },
  { name: 'linjal med en blyant oppå', placed: [P('p1', 'ruler', 0, 0.2), P('p2', 'pencil', 0, 0.6)], links: [], surfaces: [BRO('@bro', -5, 5, 0.8)] },
];
// gap (enheter), stigning på neste sokkel (enheter), byggestedets høyde, løsninger. Første løsning = ref.
const SITES = [
  { key: 'bro', gap: 7, h: 12, solutions: [
    { name: 'lang planke', placed: [P('p1', 'plank_l', 0, 0.25)], links: [], surfaces: [BRO()] },
    { name: 'linjal', placed: [P('p1', 'ruler', 0, 0.2)], links: [], surfaces: [BRO('@bro', -5, 5, 0.4)] },
    { name: 'lang planke med en kort oppå', placed: [P('a', 'plank_l', 0, 0.25), P('b', 'plank_s', 0, 0.75)], links: [], surfaces: [BRO('@bro', -4, 4, 1)] },
  ] },
  { key: 'trapp', gap: 0, split: 4.25, rise: 5, h: 12, solutions: [
    { name: 'trapp av seks klosser', placed: [P('k1', 'block', 0, 0.75), P('k2', 'block', 1.5, 0.75), P('k3', 'block', 1.5, 2.25), P('k4', 'block', 3, 0.75), P('k5', 'block', 3, 2.25), P('k6', 'block', 3, 3.75)], links: [],
      surfaces: [{ id: '@t1', u0: -0.75, u1: 0.75, top: 1.5 }, { id: '@t2', u0: 0.75, u1: 2.25, top: 3 }, { id: '@t3', u0: 2.25, u1: 3.75, top: 4.5 }], steps: ['@t1', '@t2', '@t3'] },
    { name: 'tårn av tre klosser og en rampe', placed: [P('k1', 'block', 3.25, 0.75), P('k2', 'block', 3.25, 2.25), P('k3', 'block', 3.25, 3.75), P('a', 'plank_l', 0, 3.2, 0.45)], links: [], surfaces: [], steps: [] },
  ] },
  { key: 'vippe', gap: 6.5, rise: 3.5, h: 12, drop: TOP / U, solutions: [
    { name: 'vippe', placed: [P('v1', 'seesaw', 0, 2, 0.2618)], links: [], surfaces: [] },
    { name: 'skrå lang planke', placed: [P('p1', 'plank_l', 0, 2, 0.5236)], links: [], surfaces: [] },
  ] },
  { key: 'fagverk', gap: 5, h: 14, solutions: [
    { name: 'trekant, lav (sperrer 4 lange, 3 ut)', ...tri1, surfaces: [BRO()] },
    { name: 'trekant, høy (sperrer 4 lange, 2 ut)', ...tri2, surfaces: [BRO()] },
  ] },
  { key: 'tau', gap: 7, h: 12, solutions: [
    { name: 'to korte planker, tape og tau', placed: [P('a', 'plank_s', -2, 0.25), P('b', 'plank_s', 2, 0.25)], links: [tape('t1', 'a', 2, 0, 'b', -2, 0), gnd('r1', 'rope', 'a', 0, 6)], surfaces: [BRO('@bro', -4, 4, 0.5)] },
    { name: 'to korte planker, ledd og gummistrikk', placed: [P('a', 'plank_s', -2, 0.25), P('b', 'plank_s', 2, 0.25)], links: [hinge('h1', 'a', 2, 0, 'b', -2, 0), gnd('g1', 'band', 'a', -2, 4), gnd('g2', 'band', 'b', 2, 4)], surfaces: [BRO('@bro', -4, 4, 0.5)] },
    { name: 'lang planke i to tau', placed: [P('a', 'plank_l', 0, 0.25)], links: [gnd('r1', 'rope', 'a', -3, 8), gnd('r2', 'rope', 'a', 3, 8)], surfaces: [BRO()] },
    { name: 'vindebro: bro på ledd, tau over trinse og lett motvekt', ...drawbridge('pencil'), surfaces: [BRO('@bro', -4, 4, 0.5)] },   // R51
    { name: 'lang planke med fjær under', ...springBridge, surfaces: [BRO('@bro', -4, 4, 0.5)] },   // R51
  ] },
  { key: 'last', gap: 7, h: 12, loads: ['ball', 'car', 'robot'], solutions: [
    { name: 'lang planke', placed: [P('p1', 'plank_l', 0, 0.25)], links: [], surfaces: [BRO()] },
    { name: 'linjal', placed: [P('p1', 'ruler', 0, 0.2)], links: [], surfaces: [BRO('@bro', -5, 5, 0.4)] },
  ] },
  { key: 'taaler', gap: 7, h: 14, cap: 10, solutions: [
    { name: 'trekant (fagverk)', ...tri1, surfaces: [BRO()] },
    { name: 'to lange planker med tape', placed: [P('a', 'plank_l', 0, 0.25), P('b', 'plank_l', 0, 0.75)], links: [tape('t1', 'a', 0, 0.25, 'b', 0, -0.25)], surfaces: [BRO('@bro', -4, 4, 1)] },
    { name: 'høykant-planke', placed: [P('p1', 'plank_t', 0, 0.6)], links: [], surfaces: [BRO('@bro', -4, 4, 1.2)] },
  ] },
  { key: 'materialer', gap: 7, h: 12, story: { key: 'materialer', fig: 'robot' }, solutions: [
    { name: 'linjal', placed: [P('p1', 'ruler', 0, 0.2)], links: [], surfaces: [BRO('@bro', -5, 5, 0.4)] },
    { name: 'to linjaler teipet oppå hverandre', placed: [P('p1', 'ruler', 0, 0.2), P('p2', 'ruler', 0, 0.6)], links: [tape('t1', 'p1', 0, 0.2, 'p2', 0, -0.2)], surfaces: [BRO('@bro', -5, 5, 0.8)] },
    { name: 'linjal med en blyant oppå', placed: [P('p1', 'ruler', 0, 0.2), P('p2', 'pencil', 0, 0.6)], links: [], surfaces: [BRO('@bro', -5, 5, 0.8)] },
  ] },
  { key: 'bred', gap: 7, h: 12, solutions: [   // R123/R245: Bred bro: tung bil (×3) i rutenett-modus, ingen sidevind; bred bro (⋯) er bare utseende; klassisk er som «bro»
    { name: 'lang planke', placed: [P('p1', 'plank_l', 0, 0.25)], links: [], surfaces: [BRO()] },
    { name: 'linjal', placed: [P('p1', 'ruler', 0, 0.2)], links: [], surfaces: [BRO('@bro', -5, 5, 0.4)] },
  ] },
  { key: 'henge', gap: 7, h: 9, solutions: [   // R127: Hengebro: tårn på begge klippekantene og kabel som bærer i strekk (rutenett-modus). Klassisk modus er en vanlig bro (som «bro»)
    { name: 'lang planke', placed: [P('p1', 'plank_l', 0, 0.25)], links: [], surfaces: [BRO()] },
    { name: 'linjal', placed: [P('p1', 'ruler', 0, 0.2)], links: [], surfaces: [BRO('@bro', -5, 5, 0.4)] },
  ] },
  // R237: «Vanskelig»-serien (sted 11–15): faste begrensninger i rutenett-oppdraget (få staver, tung last, trangt budsjett, bredt hull, skrå grunn). Klassisk modus er som i de andre stedene (bare rutenett teller)
  { key: 'faa', gap: 7, h: 12, solutions: [
    { name: 'lang planke', placed: [P('p1', 'plank_l', 0, 0.25)], links: [], surfaces: [BRO()] },
    { name: 'linjal', placed: [P('p1', 'ruler', 0, 0.2)], links: [], surfaces: [BRO('@bro', -5, 5, 0.4)] },
  ] },
  { key: 'tung', gap: 7, h: 12, solutions: [
    { name: 'lang planke', placed: [P('p1', 'plank_l', 0, 0.25)], links: [], surfaces: [BRO()] },
    { name: 'linjal', placed: [P('p1', 'ruler', 0, 0.2)], links: [], surfaces: [BRO('@bro', -5, 5, 0.4)] },
  ] },
  { key: 'hull', gap: 9, h: 12, solutions: [
    { name: 'linjal', placed: [P('p1', 'ruler', 0, 0.2)], links: [], surfaces: [BRO('@bro', -5, 5, 0.4)] },
    { name: 'to linjaler teipet oppå hverandre', placed: [P('p1', 'ruler', 0, 0.2), P('p2', 'ruler', 0, 0.6)], links: [tape('t1', 'p1', 0, 0.2, 'p2', 0, -0.2)], surfaces: [BRO('@bro', -5, 5, 0.8)] },
  ] },
  { key: 'skraa', gap: 6.5, rise: 3.5, h: 12, drop: TOP / U, solutions: [
    { name: 'skrå lang planke', placed: [P('p1', 'plank_l', 0, 2, 0.5236)], links: [], surfaces: [] },
    { name: 'vippe', placed: [P('v1', 'seesaw', 0, 2, 0.2618)], links: [], surfaces: [] },
  ] },
  { key: 'slutt', gap: 9, h: 12, solutions: [
    { name: 'to linjaler teipet oppå hverandre', placed: [P('p1', 'ruler', 0, 0.2), P('p2', 'ruler', 0, 0.6)], links: [tape('t1', 'p1', 0, 0.2, 'p2', 0, -0.2)], surfaces: [BRO('@bro', -5, 5, 0.8)] },
    { name: 'linjal med en blyant oppå', placed: [P('p1', 'ruler', 0, 0.2), P('p2', 'pencil', 0, 0.6)], links: [], surfaces: [BRO('@bro', -5, 5, 0.8)] },
  ] },
  // R296 (fra Rune): sted 16, Langt spenn: dobbelt så langt som sted 8 (14 enheter, 8 ruter). En flat bjelke bøyer seg for mye eller ryker; trekanter (fagverk) lønner seg
  { key: 'langt', gap: 14, h: 12, solutions: [
    { name: 'to linjaler teipet med overlapp', placed: [P('p1', 'ruler', -2.5, 0.2), P('p2', 'ruler', 2.5, 0.6)], links: [tape('t1', 'p1', 2.5, 0.2, 'p2', -2.5, -0.2), tape('t2', 'p1', 4.5, 0.2, 'p2', -0.5, -0.2)], surfaces: [BRO('@bro', -7.5, 7.5, 0.8)] },
    { name: 'to linjaler ende mot ende, hengt i to tau', placed: [P('p1', 'ruler', -3, 0.2), P('p2', 'ruler', 3, 0.2)], links: [tape('t1', 'p1', 4, 0, 'p2', -4, 0), gnd('r1', 'rope', 'p1', 0, 8), gnd('r2', 'rope', 'p2', 0, 8)], surfaces: [BRO('@bro', -8, 8, 0.4)] },   // (en rad uten tau ryker: R296)
  ] },
  // R423 (fra Rune): sted 17–21, «Nye gap»: gapene har ulik form (øy midt i, feste høyt over, bratt opp, feste bare på én side, skjeve vegger)
  { key: 'oy', gap: 12, h: 12, free: true, island: [0, 2], solutions: [
    { name: 'to lange planker, én på hver side av øya', placed: [P('p1', 'plank_l', -3.2, 0.25), P('p2', 'plank_l', 5, 0.25)], links: [], surfaces: [BRO('@bro', -7.2, 0.8, 0.5), BRO('@bro2', 1, 9, 0.5)] },
    { name: 'linjal og lang planke', placed: [P('p1', 'ruler', -4, 0.2), P('p2', 'plank_l', 5.1, 0.25)], links: [], surfaces: [BRO('@bro', -9, 1, 0.4), BRO('@bro2', 1.1, 9.1, 0.5)] },
  ] },
  { key: 'stang', gap: 8, h: 12, free: true, solutions: LINJAL() },
  { key: 'taarn', gap: 8, rise: 4, h: 12, drop: TOP / U, free: true, solutions: [
    { name: 'skrå linjal', placed: [P('p1', 'ruler', 0, 2.25, 0.4636)], links: [], surfaces: [] },
    { name: 'skrå linjal med en blyant oppå', placed: [P('p1', 'ruler', 0, 2.25, 0.4636), P('p2', 'pencil', -0.18, 2.61, 0.4636)], links: [], surfaces: [] },
  ] },
  { key: 'enside', gap: 8, h: 12, free: true, solutions: LINJAL() },
  { key: 'skjev', gap: 8, h: 12, free: true, solutions: LINJAL() },
];
const W = STEP * SITES.length + 100;
// R407 (fra Rune): sted 4–15 har hver sin idé, og to rette staver holder ikke. En flat stålbjelke holder nesten uansett last (målt opp til ×40), så stål finnes bare på sted 8 (der er stål ideen) og de tre første stedene; ellers bare tre og tau.
// sol: løsning fra punkter: [[u, v], [u, v], materiale] i enheter. A = veiens to ankere (indeks 0 og 1). Målt i alle byggefysikker (test_ideer.mjs).
// R451 (fra Rune): lik plankestyrke som Verkstedet (`road`), og delene har roller: lange støtter av TRE knekker (`col.wood`, Euler), så de må være av STÅL, og TAU ryker i strekk før KABEL (`col.rope`). Lasten er målt per sted (test_roller.mjs): fasiten holder, og med feil del ryker den
const ROAD = { wood: 0.36, steel: 0.062, sup: 0.7, col: { wood: 0.07, rope: 0.12 } }, WSR = ['wood', 'steel', 'rope'], WRC = ['wood', 'rope', 'cable'];
const WR = ['wood', 'rope'], row = (us, m = 'wood') => us.slice(1).map((u, i) => [[us[i], 0], [u, 0], m]), rod = (a, b, c, d, m = 'wood') => [[a, b], [c, d], m];
const king = (h, H, m) => [rod(-h, 0, 0, H, m), rod(0, H, h, 0, m), rod(0, H, 0, 0)], warren = (h, q, H, m) => [rod(-h, 0, -q, H, m), rod(-q, H, 0, 0), rod(0, 0, q, H), rod(q, H, h, 0, m), rod(-q, H, q, H, m), rod(-q, H, -q, 0), rod(q, H, q, 0)];
const sol = (name, A, rods) => { const pts = A.slice(), at = ([u, v]) => { let i = pts.findIndex((p) => Math.abs(p[0] - u) < 1e-6 && Math.abs(p[1] - v) < 1e-6); if (i < 0) { pts.push([u, v]); i = pts.length - 1; } return i; }; const r = rods.map(([a, b, m]) => [at(a), at(b), m]); return { name, nodes: pts.slice(2).map(([u, v]) => [u * U, v * U]), rods: r }; };
const flat = (h) => [[-h, 0], [h, 0]], D7 = [-3.5, -1.75, 0, 1.75, 3.5], D9 = [-4.5, -2.25, 0, 2.25, 4.5], D5 = [-2.5, -1.25, 0, 1.25, 2.5];
// R74: rutenett-oppdrag per sted (cm for ankre og trinn). Ankre i rutenett-modus: stedene uten to klipper på lik høyde (trapp, vippe) har egne.
const GRID_STAGES = {
  bro: { solution: { name: 'to deler av tre', nodes: [[0, 0]], rods: [[0, 2, 'wood'], [2, 1, 'wood']] }, /* R265: prøvd i begge byggefysikker */ stars: { three: { cost: 5, parts: 4 }, two: { cost: 7, parts: 6 } }, stage: { loads: ['ball'], massK: 1, budget: 8 } },
  trapp: { solution: { name: 'to deler av tre opp til kanten', nodes: [[-0.75 * U, 1.25 * U]], rods: [[0, 2, 'wood'], [2, 1, 'wood']] }, /* R265: prøvd i begge byggefysikker */ step: 1.25 * U, anchors: [[-2 * U, 0], [4.25 * U, 5 * U]], stars: { three: { cost: 6, parts: 2 }, two: { cost: 8, parts: 3 } }, stage: { loads: ['figure'], massK: 1, budget: 8 } },
  vippe: { solution: { name: 'to deler av tre opp til kanten', nodes: [[-1.625 * U, 0]], rods: [[0, 2, 'wood'], [2, 1, 'wood']] }, /* R265: prøvd i begge byggefysikker */ step: 1.625 * U, anchors: [[-3.25 * U, 0], [3.25 * U, 3.5 * U]], stars: { three: { cost: 5, parts: 2 }, two: { cost: 9, parts: 3 } }, stage: { loads: ['figure', 'robot'], massK: 1, budget: 9 } },
  fagverk: { step: 2.5 * U, mats: WR, stars: { three: { cost: 10, parts: 5 }, two: { cost: 12, parts: 7 } }, stage: { loads: ['car'], massK: 2, budget: 14 }, loseKey: 'lab.lose.flat', solution: sol('trekant over veien', flat(2.5), [...row([-2.5, 0, 2.5]), ...king(2.5, 2.5)]) },   // idé: trekanten
  tau: { mats: WR, extra: [[-3.5 * U, 3.5 * U], [3.5 * U, 3.5 * U]], stars: { three: { cost: 8, parts: 4 }, two: { cost: 10, parts: 7 } }, stage: { loads: ['car'], massK: 5, budget: 12 }, loseKey: 'lab.lose.tau', solution: sol('veien hengt i to tau', flat(3.5), [...row([-3.5, 0, 3.5]), rod(-3.5, 3.5, 0, 0, 'rope'), rod(3.5, 3.5, 0, 0, 'rope')]) },   // idé: heng veien i tau
  last: { mats: WSR, extra: [[0, -3.5 * U], [-5.25 * U, 0], [5.25 * U, 0]], stars: { three: { cost: 10, parts: 3 }, two: { cost: 12, parts: 5 } }, stage: { loads: ['ball','car','robot'], massK: 2.5, budget: 15 }, loseKey: 'lab.lose.last', solution: sol('søyle av stål fra gulvet', flat(3.5), [...row([-3.5, 0, 3.5]), rod(0, -3.5, 0, 0, 'steel')]) },   // idé: lang søyle av STÅL (tre: ×1, stål: ×3,5)
  taaler: { mats: WSR, stars: { three: { cost: 24, parts: 11 }, two: { cost: 27, parts: 13 } }, stage: { loads: ['car'], massK: 12, budget: 32 }, loseKey: 'lab.lose.taaler', solution: sol('stål i buen, tre inni', flat(3.5), [...row(D7), ...warren(3.5, 1.75, 1.75, 'steel')]) },   // idé: STÅL ytterst, TRE inni (bare tre: ×6, med stålbue: ×17)
  bred: { mats: WSR, extra: [[0, -3.5 * U], [-5.25 * U, 0], [5.25 * U, 0]], stars: { three: { cost: 22, parts: 7 }, two: { cost: 25, parts: 9 } }, stage: { loads: ['car'], massK: 8, budget: 28 }, loseKey: 'lab.lose.bred', solution: sol('vifte av stål fra gulvet', flat(3.5), [...row(D7), rod(0, -3.5, -1.75, 0, 'steel'), rod(0, -3.5, 0, 0, 'steel'), rod(0, -3.5, 1.75, 0, 'steel')]) },   // idé: vifte av tre lange støtter (tre: ×2,5, stål: ×17)
  henge: { solution: { name: 'bærekabel i bue med hengere av tre', nodes: [[-1.75 * U, 0], [0, 0], [1.75 * U, 0], [-1.75 * U, 3.5 * U], [0, 1.75 * U], [1.75 * U, 3.5 * U]], rods: [[0, 4, 'wood'], [4, 5, 'wood'], [5, 6, 'wood'], [6, 1, 'wood'], [2, 7, 'cable'], [7, 8, 'cable'], [8, 9, 'cable'], [9, 3, 'cable'], [7, 4, 'wood'], [8, 5, 'wood'], [9, 6, 'wood']] }, /* R267: holder i begge byggefysikker (kostnad 21, ★★). 0 og 1 = vei-ankrene, 2 og 3 = tårntoppene */ rock: true, /* R268: stive staver er boltet i festene (stavenden dyttes ikke ut av kanten), så en bro med hengere av kabel også holder i Ingeniør */ step: 1.75 * U, anchors: [[-3.5 * U, 0], [3.5 * U, 0], [-3.5 * U, 7 * U], [3.5 * U, 7 * U]], cable: true, mats: WRC, stars: { three: { cost: 21, parts: 11 }, two: { cost: 26, parts: 13 } }, stage: { loads: ['car'], massK: 6, budget: 32 }, loseKey: 'lab.lose.henge' },   // R127: bare tre og kabel (én ny ting om gangen); tårnene er ankre høyt oppe. Bilen er så tung at tre i dekk og feste ryker og et kabeldekk uten hengere henger for dypt
  materialer: { mats: WSR, extra: [[0, -3.5 * U], [-5.25 * U, 0], [5.25 * U, 0]], stars: { three: { cost: 17, parts: 7 }, two: { cost: 20, parts: 9 } }, stage: { loads: ['car'], massK: 3, budget: 24 }, loseKey: 'lab.lose.materialer', solution: sol('vei av tre, skråstaver av stål', flat(3.5), [...row(D7), ...king(3.5, 1.75, 'steel')]) },   // idé: lette deler der det er kort, stål der det er langt (skrå av tre: ×1,5)
  // R237: Vanskelig-serien. `maxRods` = så mange staver får du bruke (vises som ikon og tall); budsjett og stjerner som før; poengene for effektiv bygging beregnes i build_eff_logic.js
  faa: { mats: WSR, stars: { three: { cost: 17, parts: 5 }, two: { cost: 19, parts: 5 } }, stage: { loads: ['car'], massK: 5, budget: 22, maxRods: 5 }, loseKey: 'lab.lose.faa', solution: sol('én trekant med fem staver', flat(3.5), [...row([-3.5, 0, 3.5]), ...king(3.5, 1.75, 'steel')]) },   // idé: bare fem staver, så de lange må være av stål
  tung: { mats: WSR, stars: { three: { cost: 24, parts: 11 }, two: { cost: 27, parts: 13 } }, stage: { loads: ['car','robot'], massK: 10, budget: 31 }, loseKey: 'lab.lose.tung', solution: sol('fagverk med topprad', flat(3.5), [...row(D7), ...warren(3.5, 1.75, 1.75).map(([a, b, m]) => [a, b, (a[1] > 0 && b[1] > 0) || [a, b].some((q) => Math.abs(q[0]) === 3.5) ? 'steel' : m])]) },   // idé: toppraden og ytterstavene presses mest og er av stål, korte staver av tre inni (bare tre: ×6)
  hull: { mats: WSR, extra: [[-2.25 * U, -3.5 * U], [2.25 * U, -3.5 * U]], stars: { three: { cost: 34, parts: 8 }, two: { cost: 37, parts: 10 } }, stage: { loads: ['car'], massK: 7, budget: 42 }, loseKey: 'lab.lose.hull', solution: sol('to støtter fra hvert feste', flat(4.5), [...row(D9), rod(-2.25, -3.5, -2.25, 0, 'steel'), rod(2.25, -3.5, 2.25, 0, 'steel'), rod(-2.25, -3.5, 0, 0, 'steel'), rod(2.25, -3.5, 0, 0, 'steel')]) },   // idé: del det brede hullet i fire (tre: ×2, stål: ×17)
  skraa: { mats: WSR, step: 1.625 * U, anchors: [[-3.25 * U, 0], [3.25 * U, 3.5 * U]], extra: [[0, -3.25 * U]], stars: { three: { cost: 13, parts: 3 }, two: { cost: 15, parts: 3 } }, stage: { loads: ['car','robot'], massK: 1.5, budget: 18, maxRods: 3 }, loseKey: 'lab.lose.skraa', solution: sol('skrå vei med søyle av stål', [[-3.25, 0], [3.25, 3.5]], [rod(-3.25, 0, 0, 1.625), rod(0, 1.625, 3.25, 3.5), rod(0, -3.25, 0, 1.625, 'steel')]) },   // idé: lang søyle under en skrå vei (tre: ×0,5, stål: ×2)
  // R296: Langt spenn (14 enheter, 8 ruter). Bare tre og tau (`mats`): en flat stålbjelke er så stiv i fysikken at den holder for all last (målt opp til ×40), så stål er tatt bort her; da er det trekantene som bærer.
  // Målt (test_langt.mjs): alle rette rader av tre (81 delinger) og stiger uten diagonaler (to rader med stolper) ryker, uansett pris. Fasit: Warren-fagverk av tre, 3,5 høyt, kostnad 30. Budsjettet (60) er romslig: prisen avgjør aldri bestått.
  langt: { step: 1.75 * U, mats: WSR, stars: { three: { cost: 74, parts: 19 }, two: { cost: 84, parts: 25 } }, stage: { loads: ['car'], massK: 5, budget: 100 }, loseKey: 'lab.lose.langt',
    solution: { name: 'trekantbro (Warren): vei av tre, resten av stål', nodes: [[-5.25 * U, 0], [-3.5 * U, 0], [-1.75 * U, 0], [0, 0], [1.75 * U, 0], [3.5 * U, 0], [5.25 * U, 0], [-5.25 * U, 3.5 * U], [-1.75 * U, 3.5 * U], [1.75 * U, 3.5 * U], [5.25 * U, 3.5 * U]],
      rods: [[0, 2, 'wood'], [2, 3, 'wood'], [3, 4, 'wood'], [4, 5, 'wood'], [5, 6, 'wood'], [6, 7, 'wood'], [7, 8, 'wood'], [8, 1, 'wood'], [9, 10, 'steel'], [10, 11, 'steel'], [11, 12, 'steel'], [0, 9, 'steel'], [3, 9, 'steel'], [3, 10, 'steel'], [5, 10, 'steel'], [5, 11, 'steel'], [7, 11, 'steel'], [7, 12, 'steel'], [1, 12, 'steel']] } },
  slutt: { mats: WSR, extra: [[-4.5 * U, -2.25 * U], [4.5 * U, -2.25 * U]], stars: { three: { cost: 49, parts: 13 }, two: { cost: 53, parts: 16 } }, stage: { loads: ['car','robot'], massK: 10, budget: 58 }, loseKey: 'lab.lose.slutt', solution: sol('fagverk med støtter fra veggene', flat(4.5), [...row(D9), ...[...warren(4.5, 2.25, 2.25), rod(-4.5, -2.25, -2.25, 0), rod(4.5, -2.25, 2.25, 0)].map(([a, b, m]) => [a, b, Math.hypot(a[0] - b[0], a[1] - b[1]) > 2.9 ? 'steel' : m])]) },   // idé: alt sammen (bare tre: ×7, lange av stål: ×12)
  // R423: «Nye gap». Lasten er målt så en rett rad av tre ryker og fasiten holder i alle byggefysikker (test_ideer.mjs)
  oy: { step: 2 * U, mats: WR, extra: [[0, 0], [2 * U, 0]], stars: { three: { cost: 20, parts: 15 }, two: { cost: 23, parts: 18 } }, stage: { loads: ['car'], massK: 3, budget: 26 }, loseKey: 'lab.lose.oy', solution: sol('trekanter på begge sider av øya', flat(6), [...row([-6, -4, -2, 0]), ...row([2, 4, 6]), rod(-6, 0, -4, 2), rod(-4, 2, -2, 2), rod(-2, 2, 0, 0), rod(-4, 2, -4, 0), rod(-2, 2, -2, 0), rod(-4, 2, -2, 0), rod(2, 0, 4, 2), rod(4, 2, 6, 0), rod(4, 2, 4, 0)]) },
  stang: { step: 2 * U, mats: WRC, cable: true, extra: [[0, 6 * U]], stars: { three: { cost: 21, parts: 7 }, two: { cost: 24, parts: 9 } }, stage: { loads: ['car'], massK: 10, budget: 28 }, loseKey: 'lab.lose.stang2', solution: sol('veien hengt i en vifte av kabel', flat(4), [...row([-4, -2, 0, 2, 4]), rod(0, 6, -2, 0, 'cable'), rod(0, 6, 0, 0, 'cable'), rod(0, 6, 2, 0, 'cable')]) },   // idé: KABEL (tau: ×4, kabel: ×14)
  taarn: { step: 2 * U, mats: WR, anchors: [[-4 * U, 0], [4 * U, 4 * U]], extra: [[4 * U, 0], [4 * U, -2 * U]], stars: { three: { cost: 9, parts: 3 }, two: { cost: 13, parts: 5 } }, stage: { loads: ['figure'], massK: 8, budget: 14 }, loseKey: 'lab.lose.taarn', solution: sol('bratt vei med støtte mot tårnveggen', [[-4, 0], [4, 4]], [rod(-4, 0, 0, 2), rod(0, 2, 4, 4), rod(4, 0, 0, 2)]) },
  enside: { step: 2 * U, mats: WSR, anchors: [[-4 * U, 0], [-4 * U, 4 * U]], extra: [[-4 * U, -2 * U]], roadTo: [4 * U, 0], stars: { three: { cost: 34, parts: 12 }, two: { cost: 38, parts: 15 } }, stage: { loads: ['car'], massK: 8, budget: 42 }, loseKey: 'lab.lose.enside2', solution: sol('kran bygget ut fra benken', [[-4, 0], [-4, 4]], [...row([-4, -2, 0, 2, 4]), ...[rod(-4, -2, -2, 0), rod(-4, 4, 0, 2), rod(0, 2, 0, 0), rod(0, 2, -2, 0), rod(0, 2, 2, 2), rod(2, 2, 2, 0), rod(0, 2, 2, 0), rod(2, 2, 4, 0)].map(([a, b, m]) => [a, b, Math.hypot(a[0] - b[0], a[1] - b[1]) > 2.5 ? 'steel' : m])]) },   // idé: bare fester på din side (tre: ×1, lange av stål: ×12)
  skjev: { step: 2 * U, mats: WR, extra: [[-4 * U, -2 * U], [4 * U, 4 * U]], stars: { three: { cost: 11, parts: 7 }, two: { cost: 14, parts: 9 } }, stage: { loads: ['car'], massK: 2.2, budget: 16 }, loseKey: 'lab.lose.skjev', solution: sol('støtte nedenfra til venstre, tau ovenfra til høyre', flat(4), [...row([-4, -2, 0, 2, 4]), rod(-4, -2, -2, 0), rod(4, 4, 0, 0, 'rope'), rod(4, 4, 2, 0, 'rope')]) },
};
const N = SITES.length;
const nameOf = (s) => `sted${SITES.indexOf(s) + 1}`;

const objects = [], sites = [], flags = [];
const COLA = ['#b98a55', '#a98050'], COLB = ['#c99a65', '#b98a55'];
SITES.forEach((s, i) => {
  const k = i + 1, xc = XC(k), half = s.gap * U / 2, rise = (s.rise || 0) * U, split = s.split !== undefined ? s.split * U : half;
  const aEnd = xc + (s.split !== undefined ? split : -half), bStart = xc + (s.split !== undefined ? split : half);
  objects.push(o(`ped_a${k}`, 'box', 'wood', COLA[i % 2], [xc - 75, aEnd, 0, TOP, ZA, ZB], { help: `Sted ${k}/${N}\nTrykk BYGG for å bygge her.` }));
  objects.push(o(`ped_b${k}`, 'box', 'wood', COLB[i % 2], k === N ? [bStart, W - 25, 0, TOP + rise, 0, 200] : [bStart, xc + 75, 0, TOP + rise, ZA, ZB]));   // den siste sokkelen går over hele dybden (gulvet kan nås rett opp på den)
  // R423: øya står på gulvet midt i gapet; stang og stolper er pynt bak byggeplanet som viser hvor de høye festene sitter
  if (s.island) objects.push(o(`oy_${k}`, 'box', 'fabric', '#3f7d8a', [xc + s.island[0] * U, xc + s.island[1] * U, 0, TOP, ZC - 20, ZC + 20], { help: 'Øya\nEn tykk bok midt i gapet. Broen kan hvile her.' }));
  const pynt = (id, x0, x1, y0, y1, col, mat = 'wood', zf = -13) => objects.push(o(`${id}_${k}`, 'box', mat, col, [x0, x1, y0, y1, ZC - 16, ZC + zf], { decor: true }));
  const arm = (x, v, col, mat) => pynt('arm', x - 1.5, x + 1.5, TOP + v - 1, TOP + v + 1, col, mat, 11);   // R429 (fra Rune): arm fra stolpen eller stangen ut over broen, så tauet henger i noe
  if (s.key === 'stang') { pynt('stang', xc - 45, xc + 45, TOP + 29, TOP + 31, '#aab4bd', 'metal'); pynt('stangv', xc - 45, xc - 43, TOP, TOP + 29, '#aab4bd', 'metal'); pynt('stangh', xc + 43, xc + 45, TOP, TOP + 29, '#aab4bd', 'metal'); arm(xc, 30, '#aab4bd', 'metal'); }
  if (s.key === 'enside') { pynt('stolpe', xc - 23, xc - 20, TOP, TOP + 21, '#6b5338'); arm(xc - 20.5, 20, '#6b5338'); }
  if (s.key === 'skjev') { pynt('stolpe', xc + 20, xc + 23, TOP, TOP + 21, '#8a5620'); arm(xc + 20.5, 20, '#8a5620'); }
  const top = TOP + rise, fx = xc + 62;
  objects.push(o(`flagg_stang_${k}`, 'box', 'plastic', '#f5f1e8', [fx - 0.8, fx + 0.8, top, top + 30, ZC - 0.8, ZC + 0.8], { decor: true }));
  objects.push(o(`flagg_duk_${k}`, 'box', 'fabric', '#e0453a', [fx + 0.8, fx + 12, top + 20, top + 30, ZC - 0.5, ZC + 0.5], { decor: true }));
  flags.push({ k, x: fx, y: top, z: ZC });
  const [ref, ...rest] = s.solutions;
  const route = ['gulv', `ped_a${k}`, ...(ref.steps || ref.surfaces.map((q) => q.id)), `ped_b${k}`];
  const site = { id: `lab${k}`, label: `Sted ${k}/${N}`, at: [xc, ZC], y: TOP, w: 100, h: s.h * U, d: 20,
    anchors: s.gap ? [[-half, 0], [half, 0]] : [], deck: s.split !== undefined ? [[-47.5, split], [split, 47.5, rise]] : [[-47.5, -half], [half, 47.5, ...(rise ? [rise] : [])], ...(s.island ? [[s.island[0] * U, s.island[1] * U]] : [])],
    start: [-40, 0], goal: [40, rise], ...(s.drop ? { drop: s.drop * U } : {}), ...(s.loads ? { loads: s.loads } : {}),
    ref: { placed: ref.placed, links: ref.links, surfaces: ref.surfaces },   // (uten route: ruta over hvert sted går fra gulvet og står i lab.solutions; boten går hovedruta)
    lab: { key: s.key, n: k, of: N, flag: [fx, top, ZC], ...(s.cap ? { cap: s.cap } : {}), ...(s.free ? { free: true } : {}), story: s.story || { key: s.key, fig: 'robot' },   /* R290: alle steder har oppdrag med figur (egne tekster story.<key>.* i i18n.js) */ solutions: [ref, ...rest].map((q) => ({ name: q.name, placed: q.placed, links: q.links, surfaces: q.surfaces, route: ['gulv', `ped_a${k}`, ...((q.steps ?? q.surfaces.map((z) => z.id))), `ped_b${k}`] })) } };
  // R72/R74: rutenett-modus på alle åtte steder. Trinnet er gapet delt i fire (begge ankrene på rutenettet). `stage` = oppdraget i rutenett-modus (grid_stage.js): laster som må over, hvor mye tyngre lasten er (massK) og budsjett;
  // `stars` = terskler { three, two } = { kostnad, staver } (grid_stage/build_budget). Vanskelighet stiger fra sted 1 til 8 (lett ball, så figur og robot, så bil, tyngre og tyngre, tightere budsjett). Kjente løsninger står i test_gridstage.mjs.
  const GS = GRID_STAGES[s.key]; site.grid = { step: GS.step ?? s.gap * U / 4, ...(GS.anchors ? { anchors: GS.anchors } : {}), ...(GS.extra ? { extra: GS.extra } : {}), ...(GS.rock ? { rock: true } : {}), ...(GS.roadTo ? { roadTo: GS.roadTo } : {}), road: ROAD, stars: GS.stars, stage: GS.stage, ...(GS.cable ? { cable: true } : {}), ...(GS.mats ? { mats: GS.mats } : {}), ...(GS.solution ? { solution: GS.solution } : {}), ...(GS.loseKey ? { loseKey: GS.loseKey } : {}) };
  if (s.key === 'vippe' || s.key === 'skraa') site.anchors = [[0, 2 * U]];   // vippas dreiepunkt
  if (s.key === 'trapp') site.start = [-40, 0];
  sites.push(site);
  void nameOf;
});
// trinn opp til de høye sokkelene (stigning over 3 enheter): den vanskelige veien går fra neste sokkel opp på trinnet og så på den høye sokkelen
SITES.forEach((q, i) => {
  if ((q.rise || 0) <= 3) return;
  const k = i + 1, xe = XC(k) + 75;
  objects.push(o(`trinn_${k}`, 'box', 'wood', '#8c6a3f', [xe, xe + 15, TOP, TOP + q.rise * U / 2, ZA, ZB], { help: 'Trinn\nVeien opp på den høye hylla uten å bygge.' }));
});
const last = flags[flags.length - 1];
const s = {
  name: 'Prøverom: Bygglab', units: 'cm', frame: 'Origo i nordvestre hjørne. x øst, z sør, y opp.', validate: true, rev: 1,
  source: { photos: 0, views: [], interpreted_by: 'Oppdiktet prøverom (ikke fra bilder), laget for R67: alle byggestedene på rad.', scale_anchors: ['sokkel 15 cm', 'gap 25–35 cm'], uncertainty: 'Ingen: rommet er tegnet for testing.',
    note: 'Bygglab (R67). Ti byggesteder i én bane; spillet åpner byggeskjermen ved start (valg i ⚙). Vanskelig vei uten bygging: gå på gulvet og hopp opp på sokkelen.' },
  room: { width: W, depth: 200, height: 240, floor: { material: 'wood', color: '#d9b382', slick: false }, walls: { material: 'plaster', color: '#e9e1d3' }, ceiling: { material: 'plaster', color: '#f5f1e8' }, fdetMax: 60 },
  start: { x: 110, z: 55 }, goal: { x: last.x + 4, y: last.y, z: last.z, on: `ped_b${N}`, note: 'Flagget etter siste sted.' },
  windows: [{ wall: 'N', z: 330, y: 150, w: 150, h: 80 }, { wall: 'N', z: 930, y: 150, w: 150, h: 80 }],
  hazards: [],
  objects,
  look: { exposure: 1.0, sun: 2 }, audio: { reverb: 0.15, ambience: ['room:lab', 'knock'] },
  ants: [],
  build: { sites, parts: [] },
  lab: { start: true },   // R67: merker brettet som Bygglab (bygglab_logic.js): byggeskjermen åpnes ved start, steder kan velges og nullstilles
  collectibles: [],
};
fs.writeFileSync(new URL('../scenes/bygglab.scene.json', import.meta.url), JSON.stringify(s, null, 2) + '\n');
console.log('skrev scenes/bygglab.scene.json');
