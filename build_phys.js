// R25: byggeskjermens 2D-fysikk (ren logikk: ingen DOM, ingen three.js, kjøres i node).
// Modellen er «posisjonsbasert»: hver del er bygd av små kuler (samme oppsett som `layout` i build_logic.js), holdt sammen av avstandsbånd.
//  - klosser og vekter: alle kuler stivt låst til hverandre (vekt = mange ganger tyngre)
//  - planker: en kjede av kuler med et mykt «bøyebånd» (hver kule mot nummer to bortover): bøyer seg synlig, og brekker når vinkelen mellom to biter blir for stor
//  - tape: stiv sveis mellom to deler (eller del og underlag), ryker når den strekkes for mye; ledd: ett festepunkt som svinger; tau: bare en maksavstand (trekker, skyver ikke)
//  - testfiguren er en liten rund fyr som går mot høyre og hopper når den støter mot noe
// R49a1: planker brekker nå av BØYEMOMENT, ikke av vinkel. Formtilpasningen virker som elastiske krefter (masse · rettelse / h²) på kulene; summen av dem på den ene siden av et snitt
//  er kraften og momentet planken faktisk overfører over snittet (statikk). Brudd når momentet over delens kapasitet: kapasitet ∝ materiale · dybde² (profil), stivhet ∝ dybde³.
//  Last nær opplager gir lite moment (a·(L−a)/L), midt på mye; en støtte under kutter spennet; sammenteipede lag får `composite`-faktor etter antall og plassering av tapepunkter.
// Delene og koblingene løses i en fast rekkefølge uavhengig av hvilken rekkefølge de ble plassert i (sortert etter geometri), så samme bygg gir alltid samme resultat uansett.
// Fast tidssteg og fast rekkefølge: samme bygg gir alltid samme resultat (se test_buildphys.mjs).
import { partType, layout, toWorldPt, PR } from './build_logic.js';
import { MATERIALS, BAND, SPRING, PULLEY, materialOf, buckleLoad, tensionCap, crushCap, FRIC_DEFAULT, CRUSH_FILTER, AXIAL_CAL, ropeLen, PENCIL, parseRod, steelCalmSub, RUN_BEAM, runBeamCap, TRUSS_MEMBER, trussMemberK } from './build_materials.js';   // R49a2: materialtabell (inkl. R46-lekene)
import { WINCH, hangAngle, hoistK } from './grid_winch_logic.js';   // R443: vindebro
import { components, makeRigid, matchRigid } from './build_bridge.js';   // R255: bro-aktig fysikk (stiv bit, sammenhengende deler)
import { loadParams, driveSpeed, isLoad, DEFAULT_LOAD, convoyCount, CONVOY, walkOf } from './build_loads.js';   // R48: leker som testlast

const HOP_CAP = 0.12;                               // R309: så lenge (s) etter et hopp tar ikke lasten med seg ekstra fart opp fra en stav som fjærer tilbake (bare stiv løser)
const MOM_FILTER = 0.03;                             // R49a1: glatting av momentet per delsteg (demper støt og numerisk støy)
const TAPE_LAMINATE = 4;                            // R49a1: skjærstyrke for teip mellom parallelle planker (× LINK_SNAP.tape)
const TRUSS_ALPHA = 0.6;                 // R49a2: stivhet for staver med ledd i begge ender
const AX_DELAY = 0.3, AX_STEPS = 3;                    // R49a2: knekking/strekkbrudd vurderes først 0,3 s etter oppstarten og når grensen er passert 3 steg på rad
const BAND_DAMP = 0.06;                                // R49a2: demping langs et utstrukket gummistrikk per delsteg
const COMP_K = 0.25;                                  // R49a1: hvor mange tapepunkter (veid) som skal til for å nå halv sammensatt virkning
export const DT = 1 / 60, SUB = 2, ITER = 6;
// R297 (fra Rune: «fysikk, fysikk og fysikk», trekanter skal bære): løseren er posisjonsbasert, og en lang kjede av staver blir myk som gummi når den får for få runder.
// Ekstra runder bare for stavene og leddene (ikke for formtilpasningen) gjør et fagverk stivt: over et langt spenn (14) synker et trekantbygg av stål 0,05 av egen vekt mot 0,8 for en
// flat rad. R309 (fra Rune, «veldig spaghetti» på sted 16): standard på, med 4 delsteg; ⚙ → Admin kan slå det av (den gamle, mykere fysikken). Gjelder bare bygg i rutenettet i Byggeskolen
// (`site.lab`, R227) i Familie/Bro (`opts.fam`); Ingeniør er som før. Leksjonene, stjernebyggene og Dagens bro er kalibrert for den (test_stiff.mjs). Kostnad: ca. 4 ganger regnetiden per bilde i Byggeskolen.
export const STIFF = { on: true, sub: 4, iter: ITER, xb: 6, cap: 1.5, ax: 1.4, link: 3, ease: 0.4, rope: 3e-4 };   // xb: ekstra runder bare for staver og ledd; cap/ax/link: bruddgrensene (del, strekk/trykk, ledd) med stiv løser, kalibrert så alle fasitene i Byggeskolen holder
export const setStiff = (on) => { STIFF.on = !!on; return STIFF.on; };   // ⚙ → Admin «Stiv fysikk» (tlm.buildstiff, standard på fra R309)
// R315: stiv løser på alle rutenett-steder (Byggeskolen og de vanlige brobrettene: `site.grid`, eller et rutenett-bygg, `def.climb`) og på Bygglab-stedene som før, når Familie/Bro gjelder (`opts.fam`)
export const stiffSite = (def) => !!(def?.site && (def.site.lab || def.site.grid || def.climb));
export const solverOf = (def, opts = {}) => (opts.solver ? opts.solver : STIFF.on && opts.fam && stiffSite(def) && def.placed?.some((p) => /^rod_/.test(p.type)) ? { sub: STIFF.sub, iter: STIFF.iter, cap: STIFF.cap, link: STIFF.link, xb: STIFF.xb, ax: STIFF.ax, pen: { comp: PENCIL.comp, tens: PENCIL.tens, bend: PENCIL.bend } } : { sub: SUB, iter: ITER, cap: 1 });
export const G = 32;                    // tyngde (enheter/s²); en enhet = 5 cm, men spillet skal føles tungt og lesbart
export const FIG_R = 0.4;               // testfigurens radius
export const FIG_SPEED = 3.4, FIG_HOP = 11.5;
export const REST = { secs: 3, drop: 0.55, lift: 0.5, kick: 7 };   // R453 PAUSE: hvor lenge tiny hviler midt på broen (s), når sekken treffer planken, når han tar den på igjen (før slutt), og farten den lander med
export const LEAP = { vy: 10.5, vx: 3.6, before: 0.45, air: 0.66 };   // R453: satsen på en fjærbro: fart opp og fram, hvor langt før kanten han tar den, og hvor lenge han er i lufta over en flat vei (s)
export const SETTLE = 0.25;              // først en rolig start så overlapp og tyngde setter seg
export const MAX_T = 30;
// R292: broen knirker tidligere og oftere jo mer den belastes (bare lyd-hendelser, fysikken er lik)
export const CREAK = { min: 0.35, gap: 0.9, fast: 0.25 };
export const creakGap = (st) => Math.max(CREAK.fast, CREAK.gap - (CREAK.gap - CREAK.fast) * Math.min(1, (st - CREAK.min) / (1 - CREAK.min)));
export const PUNCH = { on: true };   // R286 (fra Rune): en last skal aldri gå gjennom en hel del. Går lastens midtpunkt tvers gjennom en stav (fra den ene siden av linjen mellom to nabokuler til den andre i ett delsteg), er staven for svak for lasten: den ryker der (brudd-hendelse), i stedet for at lasten glipper gjennom og staven ligger hel igjen. opts.punch === false slår det av (⚙ Admin)
export const CLIMB = { k: 0.35, h: 1.0, near: 0.3, depth: 1.45 };   // R285 (fra Rune): lasten klatrer over en kant (f.eks. en stav som har bøyd seg ned ved festet): hopp nr. n på samme sted (innenfor near) er hop · (1 + k · n), men aldri mer enn h enheter høyere enn et vanlig hopp, og bare når lasten står høyst depth under veien (en bro som siger mer enn det taper fortsatt)                // lengste prøve (s)
// materialer: tabellen står i build_materials.js (masse, stivhet, bøyekapasitet, E, trykk- og strekkstyrke, sprøhet, demping, friksjon)
export const MATERIAL = { ...MATERIALS };
export const LINK_SNAP = { tape: 1000, hinge: 6000, rope: 1100, band: BAND.snap, spring: SPRING.snap, pulley: PULLEY.snap, pivot: 30000 };   // kraft (masse·enhet/s²) som får koblingen til å ryke; en vekt henger med 1440, en kloss med 288, så tau og tape ryker av en hengende vekt, ledd holder
const FRICTION = 0.7;

const mat = (t) => MATERIAL[t] || materialOf(t);   // R72: staver (rod_*) har egne materialer
const isChain = (t) => { const ty = partType(t); return ty.w >= ty.h * 2; };

// byggestedets faste flater: dekk (hyller/kanter) som rektangler, topp = v (standard 0), 5 enheter tykke
export function siteBoxes(site) {
  const hw = site.w / 2, dk = Array.isArray(site.deck) && site.deck.length ? site.deck : [{ u0: -hw - 6, u1: -hw }, { u0: hw, u1: hw + 6 }];
  return dk.map((d) => { const top = d.top || 0; return { x0: d.u0, x1: d.u1, y0: top - 5, y1: top }; });
}
const start0 = (site) => ({ u: site.start?.u ?? -site.w / 2 + 1, v: site.start?.v ?? 0 }), goal0 = (site) => ({ u: site.goal?.u ?? site.w / 2 - 1, v: site.goal?.v ?? 0 });
// R470 (fra Rune): tiny starter like før broen og er i mål like etter den, i stedet for å gå langt på hylla (flere trykket STOPP før trollmannen kom).
// Bare det spilleren ser (opts.short i createSim, satt av build.js); fysikken er urørt. Gjelder rutenett-steder der broen går fra et feste på startsiden til et på målsiden. Rekker bygget inn over hylla (ext = [u0, u1]), flyttes endene like langt ut. Aldri lengre tur enn før, og bare når det sparer minst SHORT.min.
export const SHORT = { pad: 1.5, min: 1, fast: 5 };
export function walkEnds(site, ext = null) {
  const s = start0(site), g = goal0(site), an = site.grid ? (site.grid.anchors?.length ? site.grid.anchors : site.anchors) : null; if (!SHORT.pad || !Array.isArray(an) || an.length < 2 || g.u <= s.u) return { start: s, goal: g };
  const on = (v) => an.filter((a) => Math.abs(a.v - v) < 0.01 && a.u > s.u && a.u < g.u).map((a) => a.u), L = Math.min(...on(s.v)), R = Math.max(...on(g.v)); if (!Number.isFinite(L) || !Number.isFinite(R) || R - L < 2) return { start: s, goal: g };
  const held = (p) => siteBoxes(site).some((b) => Math.abs(b.y1 - p.v) < 0.05 && p.u - 0.5 >= b.x0 && p.u + 0.5 <= b.x1);
  const a = { u: Math.min(L, ext ? ext[0] : L) - SHORT.pad, v: s.v }, b = { u: Math.max(R, ext ? ext[1] : R) + SHORT.pad, v: g.v };
  return { start: a.u - s.u >= SHORT.min && held(a) ? a : s, goal: g.u - b.u >= SHORT.min && held(b) ? b : g };
}
export const siteStart = (site, ext) => walkEnds(site, ext).start;
export const siteGoal = (site, ext) => walkEnds(site, ext).goal;

// def: { site, placed: [{id,type,u,v,rot}], links: [...] (se build_logic.addLink) }, opts: { strength = 1 (skalerer brekkgrensene), load = 'figure' (testlast, se build_loads.js), hold }
export function createSim(def, opts = {}) {
  const SV = solverOf(def, opts), XB = SV.xb || 0, NSUB = SV.sub, NIT = SV.iter, FK = SUB / NSUB, momF = 1 - (1 - MOM_FILTER) ** FK, crF = 1 - (1 - CRUSH_FILTER) ** FK;   // R297: glattingen per delsteg skaleres, så tidskonstantene er de samme med flere delsteg
  const SCALM = XB > 0 ? steelCalmSub(DT / NSUB) : 1;   // R329: stålet dempes i selve fysikken (bare med stiv løser; build_materials.js STEEL_CALM)
  const SUPW = Math.max(0, Math.round(NSUB / SUB) - 1);   // R309: «står på broen» i posen gjelder samme tidsvindu som med 2 delsteg (siste halve bilde), ellers ser figuren mer i lufta ut med flere delsteg
  const site = def.site, strength = (opts.strength ?? 1) * (SV.cap || 1), axialK = (opts.axial ?? 1) * (SV.ax || 1), boxes = siteBoxes(site);
  // R247: familiemodus (build_family.js). Uten opts.fam er alt under nøyaktig som før (Ingeniør).
  const fam = opts.fam || null, famG = fam && fam.mass >= 0 && fam.mass < 1 ? G * fam.mass : null, graceN = fam ? Math.max(0, Math.round((fam.grace || 0) / (walkOf(def, opts)?.k || 1) / DT)) : 0,   /* R292: går tiny saktere, varer nådetiden tilsvarende lenger (samme bro holder like mye) */ hardK = fam ? Math.max(1, fam.hard || 1) : 1;
  // R255: Bro (build_bridge.js). Uten opts.bridge er alt under nøyaktig som før. Brudd én om gangen (mest belastet først), og løse deler blir stive biter som faller.
  const bridge = opts.bridge || null; let brLast = -1e9, brStep = false, brDirty = false, brInit = false, brN = 0; const brRigid = [], brNode = [];
  const P = [], bodies = [], cons = [], noCol = new Set(), events = [];
  const bodyOf = new Map(), seatB = new Set();
  const mk = (x, y, w, r, b) => { const p = { x, y, px: x, py: y, vx: 0, vy: 0, w, r, b }; P.push(p); return P.length - 1; };

  // R49a1: fast løsningsrekkefølge uavhengig av plasseringsrekkefølge: delene sorteres etter geometri (type, u, v, rot), id bare som siste avgjører
  const member = new Set(); for (const l of def.links || []) { member.add(l.a); if (l.b) member.add(l.b); }   // R49a2: stav-modellen (kraft langs delen, knekking) gjelder deler som er festet med ledd, tape, tau eller gummi: fagverk. Løse planker bøyer som før.
  const q6 = (x) => Math.round((x || 0) * 1e6);
  const orig = new Map(def.placed.map((p, i) => [p.id, i]));
  const sorted = [...def.placed].sort((a, b) => (a.type < b.type ? -1 : a.type > b.type ? 1 : 0) || q6(a.u) - q6(b.u) || q6(a.v) - q6(b.v) || q6(a.rot) - q6(b.rot) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const part of sorted) {
    const t = part.type, M = mat(t), lay = layout(t), bi = bodies.length, chain = isChain(t), rad = chain && M.d > 1 ? Math.max(PR, partType(t).h / 2) : PR;   // høye bjelker (dybde > 1) har tykke kuler så formen og kontakten stemmer med tegningen
    const idx = lay.map((q) => { const w = toWorldPt(part, q.x, q.y); const k = mk(w.u, w.v, 1 / (part.m > 0 ? part.m : M.m) /* R441: loddet er lettere enn vekten */, rad, bi); P[k].lx = q.x; P[k].ly = q.y; P[k].sx = 0; P[k].sy = 0; if (M.damp) P[k].d = M.damp; if (SCALM < 1 && /^rod_steel_/.test(t)) P[k].sc = 1;   /* R329: hel stålstav dempes (en brukket eller fallende bit faller fritt) */ if (famG !== null && chain && !partType(t).pivot) P[k].g = famG; return k; });
    const pen = SV.pen && chain && parseRod(t)?.mat === 'wood' ? SV.pen : null;   // R323: BLYANT (tre-stav) tåler mer med stiv løser (build_materials.js PENCIL)
    const bk0 = part.k > 1 ? part.k : 1, bk = bk0 * (pen ? pen.comp : 1), bkT = bk0 * (pen ? pen.tens : 1), bkM = bk0 * (pen ? pen.bend : 1), ty = partType(t), body = { id: part.id, bi, oi: orig.get(part.id), type: t, kind: chain ? 'chain' : 'rect', idx, groups: [], alpha: M.alpha ?? 1, mcap: (M.mcap || (M.snap || 99) * 100) * strength * bkM, comp: 0, stress: 0, creakT: -9, broken: false, part,
      pcr: chain ? (M.rope ? Infinity : buckleLoad(t, ty.w, ty.h) * strength * axialK * bk) : 0, tcap: chain ? tensionCap(t, ty.h) * strength * axialK * bkT : 0, ccapC: chain ? (M.rope ? Infinity : crushCap(t, ty.h) * strength * axialK * bk) : 0, ccap: chain ? 0 : crushCap(t, Math.min(ty.w, ty.h)) * strength,   // R49a2: knekk-, strekk- og knusekapasitet
      rope: !!M.rope, elast: !!M.elast, frozen: false, brittle: M.brittle ?? 1, duct: M.duct || 0, nc: 0, nt: 0, cf: 0, shattered: false, bars: [], yielded: false };
    for (const i of idx) P[i].fr = M.fric ?? FRIC_DEFAULT;
    if (chain && member.has(part.id)) for (let k = 0; k + 1 < idx.length; k++) { const a = P[idx[k]], b = P[idx[k + 1]], c = { type: M.elast ? 'elast' : M.rope ? 'max' : 'bar', a: idx[k], b: idx[k + 1], rest: ropeLen(a, b, M), k: M.axial ?? 1, ...(M.elast ? { ea: M.elast, lo: M.minFrac, ed: M.ed } : M.rope && XB > 0 && STIFF.rope > 0 ? { cmp: STIFF.rope } : {}), bar: true, off: false, lam: 0 }; cons.push(c); body.bars.push(c); }   // R49a2: stav mellom nabokuler: delen kan ikke strekkes eller presses sammen, og kraften langs den (trykk/strekk) leses av her
    body.groups.push(mkGroup(idx));
    bodies.push(body); bodyOf.set(part.id, bi);
  }
  // en gruppe = kuler som holdes mot sin stive form («formtilpasning»); en brukket planke blir to grupper
  function mkGroup(idx) { let rx = 0, ry = 0; for (const i of idx) { rx += P[i].lx; ry += P[i].ly; } return { idx, rx: rx / idx.length, ry: ry / idx.length, mf: 0, at: 0 }; }
  function fit(g) {
    const n = g.idx.length; let cx = 0, cy = 0; for (const i of g.idx) { cx += P[i].x; cy += P[i].y; } cx /= n; cy /= n;
    let sa = 0, sb = 0; for (const i of g.idx) { const p = P[i], qx = p.lx - g.rx, qy = p.ly - g.ry, ux = p.x - cx, uy = p.y - cy; sa += qx * ux + qy * uy; sb += qx * uy - qy * ux; }
    g.c = Math.cos(Math.atan2(sb, sa)); g.s = Math.sin(Math.atan2(sb, sa)); g.cx = cx; g.cy = cy;
  }
  function matchGroup(g, alpha, side = false) {   // side (R440, fjær): bare på tvers av delen, så den holder seg rett, men kan bli lengre og kortere
    fit(g); let dev = 0, at = -1;
    for (let k = 0; k < g.idx.length; k++) {
      const p = P[g.idx[k]], qx = p.lx - g.rx, qy = p.ly - g.ry, gx = g.cx + g.c * qx - g.s * qy, gy = g.cy + g.s * qx + g.c * qy; let ex = gx - p.x, ey = gy - p.y; if (side) { const n = ey * g.c - ex * g.s; ex = -g.s * n; ey = g.c * n; } const d = Math.hypot(ex, ey);
      if (d > dev) { dev = d; at = k; }
      if (alpha) { p.x += ex * alpha; p.y += ey * alpha; p.sx += ex * alpha; p.sy += ey * alpha; }   // sx/sy: summen av rettelsene = den elastiske kraften (·m/h²) som R49a1 leser momentet av
    }
    return { dev, at };
  }
  // R49a1: bøyemoment langs en kjede (kuler i rekkefølge). Kraft per kule = masse · samlet rettelse / h². Momentet i snitt k = momentet (om snittpunktet) av kreftene på kulene til venstre for snittet.
  function moments(g, h) {
    let sfx = 0, sfy = 0, sm = 0, best = 0, at = 0, ax = 0; const n = g.idx.length, k2 = 1 / (h * h);
    for (let k = 0; k + 1 < n; k++) {
      const p = P[g.idx[k]], m = p.w ? 1 / p.w : 0, fx = p.sx * m * k2, fy = p.sy * m * k2;
      sfx += fx; sfy += fy; sm += p.x * fy - p.y * fx;
      const q = P[g.idx[k + 1]], xc = (p.x + q.x) / 2, yc = (p.y + q.y) / 2, M = Math.abs(sm - (xc * sfy - yc * sfx));
      if (M > best) { best = M; at = k; }
      const tx = q.x - p.x, ty = q.y - p.y, tl = Math.hypot(tx, ty) || 1; ax += -(sfx * tx + sfy * ty) / tl;   // R49a2: kraft langs delen fra formtilpasningen (positiv = trykk), middel over snittene
    }
    return { m: best, at, ax: ax / Math.max(1, n - 1) };
  }
  function cutBars(B, i, j) { for (const s of B.bars) if (s.a === i && s.b === j) s.off = true; }
  function bodyCenter(B) { let x = 0, y = 0; for (const i of B.idx) { x += P[i].x; y += P[i].y; } return { x: x / B.idx.length, y: y / B.idx.length }; }
  function dist(a, b) { return Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y); }
  const nearest = (bi, u, v, n) => bodies[bi].idx.map((i) => ({ i, d: Math.hypot(P[i].x - u, P[i].y - v) })).sort((a, b) => a.d - b.d || a.i - b.i).slice(0, n).map((q) => q.i);
  const pin = (u, v) => mk(u, v, 0, 0, -1);
  // R49a2: et punkt festet til to nabokuler: p = P1 + a·d + b·n (d = P2−P1, n = d vridd 90°). Følger delen, også når den bøyer seg.
  function pinAt(bi, u, v) {
    const [i, j] = nearest(bi, u, v, 2), P1 = P[i], P2 = P[j ?? i], dx = P2.x - P1.x, dy = P2.y - P1.y, d2 = dx * dx + dy * dy || 1, ex = u - P1.x, ey = v - P1.y;
    return j === undefined ? { i, j: i, a: 0, b: 0, ox: ex, oy: ey } : { i, j, a: (ex * dx + ey * dy) / d2, b: (-ex * dy + ey * dx) / d2, ox: 0, oy: 0 };
  }
  const pinPt = (q) => { const P1 = P[q.i], P2 = P[q.j], dx = P2.x - P1.x, dy = P2.y - P1.y; return { x: P1.x + q.a * dx - q.b * dy + q.ox, y: P1.y + q.a * dy + q.b * dx + q.oy }; };

  const pathPt = (q) => { let x = 0, y = 0; for (const [i, w] of q) { x += P[i].x * w; y += P[i].y * w; } return { x, y }; };   // R441
  const pathLen = (pts) => { let L = 0, a = pathPt(pts[0]); for (let k = 1; k < pts.length; k++) { const b = pathPt(pts[k]); L += Math.hypot(b.x - a.x, b.y - a.y); a = b; } return L; };
  // koblinger
  const links = [];
  // R30: en vippe har et fast dreiepunkt i midten (ligger som et skjult ledd mot underlaget, så den svinger fritt men faller ikke)
  const pivots = def.placed.filter((p) => partType(p.type).pivot).map((p) => ({ id: p.id + '_dreie', kind: 'pivot', a: p.id, b: null, la: { x: 0, y: 0 }, g: { u: p.u, v: p.v } }));
  const rank = (id) => { const i = bodyOf.get(id); return i === undefined ? -1 : i; };
  const lkey = (l) => [l.kind === 'tape' ? 0 : l.kind === 'hinge' ? 1 : l.kind === 'rope' ? 2 : l.kind === 'band' ? 4 : l.kind === 'spring' ? 5 : l.kind === 'pulley' ? 6 : 3, rank(l.a), l.b ? rank(l.b) : -1, q6(l.la?.x), q6(l.la?.y), q6(l.lb?.x), q6(l.lb?.y), q6(l.g?.u), q6(l.g?.v)];
  const linkOrder = (def.links || []).map((l, i) => ({ l, i, k: lkey(l) })).sort((a, b) => { for (let j = 0; j < a.k.length; j++) if (a.k[j] !== b.k[j]) return a.k[j] - b.k[j]; return a.i - b.i; }).map((o) => o.l);
  const origLink = new Map((def.links || []).map((l, i) => [l.id, i]));
  for (const l of [...linkOrder, ...pivots]) {
    const ai = bodyOf.get(l.a); if (ai === undefined) continue;
    if (l.path) {      // R441: tau over ett eller flere hjul som sitter i broen. Hvert punkt er festet til en del (to nabokuler, eller toppen av loddet) eller i et feste; summen av strekkene er konstant, og tauet drar bare
      const pts = l.path.map((q) => { if (!q.b) return [[pin(q.g.u, q.g.v), 1]]; const b = bodyOf.get(q.b); if (b === undefined) return null; const Bd = bodies[b]; if (q.whole) { const top = Math.max(...Bd.idx.map((i) => P[i].ly)), t = Bd.idx.filter((i) => P[i].ly > top - 1e-6); return t.map((i) => [i, 1 / t.length]); } const w = toWorldPt(Bd.part, q.l.x, q.l.y), t = pinAt(b, w.u, w.v); return t.i === t.j ? [[t.i, 1]] : [[t.i, 1 - t.a], [t.j, t.a]]; });
      if (pts.some((q) => !q)) continue; const c = { type: 'path', pts, rest: 0, link: null, lam: 0, bar: true }, bs = l.path.filter((q) => q.b).map((q) => bodyOf.get(q.b)), M = mat(l.type);
      const link = { id: l.id, oi: origLink.get(l.id) ?? 1e9, la: l.la, lb: null, kind: 'pulley', a: ai, b: bs.find((x) => x !== ai) ?? -1, cons: [c], broken: false, over: 0, snap: M.st * partType(l.type).h * strength / AXIAL_CAL, pa: pts.find((q) => P[q[0][0]].w)[0][0], pb: pts[pts.length - 1][0][0], path: pts, wpts: l.path.filter((q) => q.b && !q.whole).map((q) => toWorldPt(bodies[bodyOf.get(q.b)].part, q.l.x, q.l.y)), hidden: false, wa: toWorldPt(bodies[ai].part, l.la.x, l.la.y), wb: null };
      if (l.winch) link.winch = l.winch; link.wb = pathPt(pts[pts.length - 1]); link.wb = { u: link.wb.x, v: link.wb.y }; c.link = link; c.rest = pathLen(pts) + 0.02; cons.push(c); links.push(link); continue;
    }
    const bi = l.b ? bodyOf.get(l.b) : -1; if (l.b && bi === undefined) continue;
    const A = bodies[ai].part, wa = toWorldPt(A, l.la.x, l.la.y), B = l.b ? bodies[bi].part : null;
    const wb = l.b ? toWorldPt(B, l.lb.x, l.lb.y) : { u: l.g.u, v: l.g.v };
    const link = { id: l.id, oi: origLink.get(l.id) ?? 1e9, la: l.la, lb: l.lb, kind: l.kind, a: ai, b: bi, cons: [], broken: false, over: 0, snap: LINK_SNAP[l.kind] * strength * (SV.link || 1) * (l.k || 1), pa: -1, pb: -1, hidden: l.kind === 'pivot', wa, wb };
    if (l.kind === 'band') {
      link.pa = nearest(ai, wa.u, wa.v, 1)[0]; link.pb = bi >= 0 ? nearest(bi, wb.u, wb.v, 1)[0] : pin(wb.u, wb.v);
      const c = { a: link.pa, b: link.pb, rest: dist(link.pa, link.pb), k: 1, type: 'band', link, lam: 0 }; cons.push(c); link.cons.push(c);
    } else if (l.kind === 'spring') {      // R51: fjær: hvilelengde = avstanden ved plassering
      link.pa = nearest(ai, wa.u, wa.v, 1)[0]; link.pb = bi >= 0 ? nearest(bi, wb.u, wb.v, 1)[0] : pin(wb.u, wb.v);
      const c = { a: link.pa, b: link.pb, rest: Math.max(0.5, dist(link.pa, link.pb)), k: 1, type: 'spring', link, lam: 0 }; cons.push(c); link.cons.push(c);
    } else if (l.kind === 'pulley') {      // R51: trinse: ett tau fra del a over et fast hjul (g) til del b; sum av de to lengdene er konstant (ensidig: tauet kan henge slakt)
      if (bi < 0 || !l.g) continue;
      const grab = (b, u, v) => (b.kind === 'chain' ? nearest(bodies.indexOf(b), u, v, 3) : [...b.idx]);   // klosser: alle kuler, planker: de tre nærmest festet
      const A = grab(bodies[ai], wa.u, wa.v), Bq = grab(bodies[bi], wb.u, wb.v); link.pa = A[0]; link.pb = Bq[0]; link.pw = pin(l.g.u, l.g.v);
      const m1 = mean(A), m2 = mean(Bq), W = P[link.pw];
      const c = { A, B: Bq, a: link.pa, b: link.pb, w: link.pw, rest: Math.hypot(m1.x - W.x, m1.y - W.y) + Math.hypot(m2.x - W.x, m2.y - W.y) + PULLEY.slack, k: 1, type: 'pulley', link, lam: 0 }; cons.push(c); link.cons.push(c);
    } else if (l.kind === 'rope') {
      link.pa = nearest(ai, wa.u, wa.v, 1)[0]; link.pb = bi >= 0 ? nearest(bi, wb.u, wb.v, 1)[0] : pin(wb.u, wb.v);
      const c = { a: link.pa, b: link.pb, rest: dist(link.pa, link.pb) + 0.3, k: 1, type: 'max', link }; cons.push(c); link.cons.push(c);
    } else if (l.kind === 'hinge' && bi >= 0) {      // R49a2: et ledd er et ekte punktledd (fjerner to frihetsgrader): punktet er festet til to nabokuler i hver del, så en trekant av tre ledd-forbundne planker blir stiv
      const A = pinAt(ai, wa.u, wa.v), Bq = pinAt(bi, wb.u, wb.v); link.pa = A.i; link.pb = Bq.i;
      const c = { type: 'pin', A, B: Bq, link, lx: 0, ly: 0 }; cons.push(c); link.cons.push(c); noCol.add(ai < bi ? `${ai},${bi}` : `${bi},${ai}`);
    } else {
      const na = nearest(ai, wa.u, wa.v, l.kind === 'tape' ? 2 : 1);
      link.pa = na[0];
      if (bi >= 0) {
        const nb = nearest(bi, wb.u, wb.v, l.kind === 'tape' ? 2 : 1); link.pb = nb[0];
        for (const x of na) for (const y of nb) { const c = { a: x, b: y, rest: dist(x, y), k: 1, type: 'eq', link }; cons.push(c); link.cons.push(c); }
        if (!(l.kind === 'tape' && bodies[ai].kind === 'chain' && bodies[bi].kind === 'chain')) noCol.add(ai < bi ? `${ai},${bi}` : `${bi},${ai}`);   // R49a1: sammenteipede planker (lag) trykker fortsatt mot hverandre, ellers bærer teipen hele lasten alene
      } else {
        for (const x of na) { const q = pin(P[x].x, P[x].y); if (x === link.pa) link.pb = q; const c = { a: x, b: q, rest: 0, k: 1, type: 'eq', link }; cons.push(c); link.cons.push(c); }
      }
    }
    if (l.kind === 'hinge' && !(bi >= 0) && l.rock) for (const c of link.cons) P[c.a].rock = true;   // R267: ekstra feste oppå kanten (`rock`, settes av rutenettet for `site.grid.extra`): stavenden er boltet i underlaget og skal ikke dyttes ut av det (ellers ryker leddet før lasten kommer). Vanlige ankre er som før
    if (l.kind === 'hinge' && !(bi >= 0) && l.seat && XB > 0) seatB.add(ai);   // R269: bare i den stive fysikken (Bro/Familie). Ingeniør er som før: der ville flate broer sluppet gjennom på sted 16
    if (l.lock) link.lock = true;   // R443
    links.push(link);
  }

  // R49a2: en stav i et fagverk (ledd i to eller flere punkter) bærer kraft langs lengden og bøyer lite: stivheten løftes så den ikke bøyer ut av seg selv under trykk (knekking kommer av regelen med Euler-lasten, ikke av tilfeldig bøying)
  { const pins = new Map(); for (const l of links) if (l.kind === 'hinge') for (const bi of [l.a, l.b]) if (bi >= 0) pins.set(bi, (pins.get(bi) || 0) + 1);
    for (const [bi, n] of pins) if (n >= 2 && bodies[bi].kind === 'chain') bodies[bi].alpha = Math.max(bodies[bi].alpha, TRUSS_ALPHA); }
  // R49a1: sammenteipede lag (to parallelle planker med tape mellom): tape overfører skjær, så lagene virker mer sammen. Tapepunkt nær midten overfører lite (der er skjæret null), nær endene mye.
  // composite γ = Σw / (Σw + COMP_K) i 0..1; hvert lag får moment-kapasitet ×(1+γ) og stivhet ×(1+3γ): to like lag helt sammensatt = 4× (som én dobbelt så dyp bjelke).
  {
    const pair = new Map();
    for (const l of links) {
      if (l.kind !== 'tape' || l.b < 0) continue; const A = bodies[l.a], B = bodies[l.b]; if (A.kind !== 'chain' || B.kind !== 'chain') continue;
      if (Math.abs(Math.sin((A.part.rot || 0) - (B.part.rot || 0))) > 0.3) continue;
      const hl = Math.min(partType(A.type).w, partType(B.type).w) / 2, s = Math.min(1, Math.abs(l.la.x) / (0.9 * hl)), key = l.a + ',' + l.b;
      pair.set(key, (pair.get(key) || 0) + 0.25 + 0.75 * s);
      l.snap *= TAPE_LAMINATE;   // teip langs en flate mellom to planker tåler mer enn teip mellom vilkårlige deler
    }
    for (const [key, w] of pair) { const [a, b] = key.split(',').map(Number), gm = w / (w + COMP_K); for (const [i, j] of [[a, b], [b, a]]) { const B = bodies[i]; B.comp = Math.max(B.comp, gm); (B.partners || (B.partners = [])).push(j); } }
    for (const B of bodies) if (B.comp) { B.mcap *= 1 + B.comp; B.alpha = Math.min(1, B.alpha * (1 + 3 * B.comp)); B.pcr *= 1 + 3 * B.comp; B.tcap *= 1 + B.comp; }   // R49a2: lagdelt: knekker senere (stivhet), tåler mer strekk
  }

  // R442: på noen steder (Verkstedet) er delene lasten går på svakere, per materiale (site.grid.road), så en flat rad planker ikke holder de tyngste sekkene. Det som bærer veien, er like sterkt som før
  if (site.grid?.road) { const pass = new Set(def.loadPass || []); for (const B of bodies) { const k = B.kind === 'chain' && !pass.has(B.id) ? site.grid.road[parseRod(B.type)?.mat] : 0; if (!(k > 0)) continue; B.mcap *= k; B.pcr *= k; B.tcap *= k; B.ccapC *= k; }
    if (site.grid.road.col) for (const B of bodies) { const k = B.kind === 'chain' && pass.has(B.id) ? site.grid.road.col[parseRod(B.type)?.mat] : 0; if (!(k > 0)) continue; if (/^rope/.test(parseRod(B.type).mat)) B.tcap *= k; else B.pcr *= k; } }   // R451: lange støtter av tre knekker (Euler: kraften faller med lengden i andre), så stål får en egen jobb. Tau ryker i strekk før kabel

  // R247: gulvet styrkes av støtten. En gulvdel (alt lasten kjører på: delene som IKKE står i def.loadPass) tåler mer for hver bjelke eller hvert tau som er festet i den (opp til fam.floorMax).
  // Støtte = en del som ikke er gulv og møter gulvdelen i et feste (samme punkt), eller et tau/gummi/fjær/trinse festet i den. Bare tall fra bygget: samme bygg gir samme forsterkning.
  if (fam && fam.floor > 0 && Array.isArray(def.loadPass) && def.loadPass.length) {
    const pass = new Set(def.loadPass), key = (w) => Math.round(w.u * 20) + ',' + Math.round(w.v * 20), at = new Map(), sup = new Map();
    const put = (w, bi) => { if (bi < 0) return; const k = key(w); if (!at.has(k)) at.set(k, new Set()); at.get(k).add(bi); };
    const add = (bi, tag) => { if (bi < 0) return; if (!sup.has(bi)) sup.set(bi, new Set()); sup.get(bi).add(tag); };
    for (const l of links) { if (l.hidden) continue; if (l.kind === 'hinge' || l.kind === 'tape') { put(l.wa, l.a); put(l.wb, l.b); put(l.wb, l.a); put(l.wa, l.b); } else { add(l.a, 'L' + l.id); add(l.b, 'L' + l.id); } }
    for (const l of links) if (l.wpts) for (const w of l.wpts) for (const f of at.get(key(w)) || []) add(f, 'L' + l.id);   // R441: tauet over hjulet holder i knuten, altså i begge veidelene som møtes der
    const rs = site.grid?.road?.sup, ends = new Map(); if (rs) for (const [k, set] of at) for (const o of set) (ends.get(o) || ends.set(o, new Set()).get(o)).add(k);   // R442: en løs pinne som bare henger i veien, er ikke støtte
    // R451: en del er bare støtte når den kan holde veien OPPE: en stiv del ned til noe som står fast, eller hva som helst opp til noe som står fast. Et tau kan ikke dytte, så et tau under veien er ikke støtte. En fjær dytter (R452)
    const held = new Set(), lifts = (o, k) => { for (const j of ends.get(o)) { if (j === k || !held.has(j)) continue; const dv = +j.split(',')[1] - +k.split(',')[1]; if (dv > 2 || (dv < -2 && (!bodies[o].rope || parseRod(bodies[o].type)?.mat === 'spring'))) return true; } return false; };
    if (site.grid?.road?.col) { for (const l of links) if (l.a < 0 !== l.b < 0) for (const w of [l.wa, l.wb]) if (w) held.add(key(w)); for (let more = true; more;) { more = false; for (const [k, set] of at) if (!held.has(k)) for (const o of set) if (pass.has(bodies[o].id) && lifts(o, k)) { held.add(k); more = true; break; } } }
    for (const [k, set] of at) for (const f of set) for (const o of set) if (o !== f && pass.has(bodies[o].id) && (!rs || ends.get(o).size > 1) && (!site.grid?.road?.col || lifts(o, k))) add(f, 'B' + o);
    for (const B of bodies) {
      if (B.kind !== 'chain' || pass.has(B.id)) continue; const n = Math.min(fam.floorMax ?? 3, sup.get(B.bi)?.size || 0); if (!n) continue;
      const k = 1 + (rs || fam.floor) * n; B.sup = n; B.supK = k; B.mcap *= k; B.pcr *= k; B.tcap *= k; B.ccapC *= k;
    }
  }
  // R247: varsel og nådetid. `gate` sier om delen skal ryke NÅ (r = belastning / grense, over 1). I Familie teller vi stegene over grensen: brudd først etter nådetiden eller når r er langt over.
  // `cool` kalles når delen er under grensen igjen: har den vært i varsel, sier vi fra («holdt på nådetid»). Seks steg (0,1 s) under grensen regnes som at den slapp unna.
  const gate = (o, r, id, kind, type, u, v) => {
    if (!fam && !bridge) return true;
    let ok = true;
    if (fam) {
      o.cool = 0; o.wn = (o.wn || 0) + 1; if (r > (o.wpk || 0)) o.wpk = r;
      if (o.wn === 1) events.push({ type: 'warn', id, kind, mat: type, u, v, t: state.t, r: +r.toFixed(3) });
      ok = r >= hardK || o.wn > graceN;
    }
    if (ok && bridge) {      // R255: én stav om gangen: ikke to i samme steg, og `gap` sekunder mellom (den mest belastede kommer først, se checkBreaks). De andre venter og ryker etterpå hvis de fortsatt er over grensen.
      if (!bridge.free && (brStep || state.t - brLast < bridge.gap - 1e-9)) return false;   // R257: `free` (Familie på alle steder): ingen kø, bare de stive bitene som faller
      brStep = true; brLast = state.t; brDirty = true; brN++; events.push({ type: 'brobrudd', id, kind, n: brN, u, v, t: state.t, r: +r.toFixed(3) });
    }
    return ok;
  };
  const cool = (o, id, kind, type) => {
    if (!fam || !o.wn) return; o.cool = (o.cool || 0) + 1; if (o.cool < 6) return;
    events.push({ type: 'held', id, kind, mat: type, t: state.t, secs: +(o.wn * DT).toFixed(3), peak: +(o.wpk || 0).toFixed(3) }); o.wn = 0; o.wpk = 0; o.cool = 0;
  };
  const warnOf = (o) => (o && o.wn ? Math.min(1, graceN ? o.wn / graceN : 1) : 0);

  // testfiguren
  const ext = [Infinity, -Infinity]; for (const b of bodies) for (const i of b.idx || []) { ext[0] = Math.min(ext[0], P[i].x); ext[1] = Math.max(ext[1], P[i].x); }
  const st = start0(site), goal = goal0(site), SH = opts.short && def.climb ? walkEnds(site, ext) : null;   // R470: fysikken går hele veien som før (broen får samme ro og samme prøve); SH = det spilleren ser
  const fig = bodies.length; bodies.push({ id: 'figur', kind: 'ball', idx: [], groups: [] });
  const loadId = isLoad(opts.load) ? opts.load : DEFAULT_LOAD, WK = walkOf(def, opts), LD = WK ? { ...loadParams(loadId), hop: loadParams(loadId).hop * WK.hop } : loadParams(loadId), WKK = WK ? WK.k : 1, maxTime = MAX_T / WKK + (opts.rest ? REST.secs : 0);   // R48: lasten har egen masse, radius, fart og friksjon
  const massK = Number.isFinite(opts.massK) && opts.massK > 0 ? opts.massK : 1;   // R74: tung last i rutenett-brett (lasten veier massK ganger så mye; standard 1 = som før)
  // R257: lasten er ett eller flere kjøretøy. Et kjøretøy er én kule (figur, ball, robot) eller to hjul med en stiv aksel mellom (bilen: LD.axle og LD.wr), så vekten ligger på to punkter og bilen kan vippe og henge. Hjulene er et valg (opts.wheels, ⚙ Admin): de endrer hvor mye broene tåler, så standard er én kule som før, og bilen tegnes med hjul som følger veibanen (build_juice_logic.js).
  // Kolonne (opts.convoy > 1): flere like kjøretøy etter hverandre. Alle starter på samme sted, ett om gangen: nummer k slippes CONVOY.gap / farten sekunder etter den forrige (til da står den utenfor og er ikke med i regnestykket).
  // De støter ikke mot hverandre, og de parkerer etter hverandre forbi målet. Alle må over.
  // R292 (fra Rune): i gangfart hopper tiny over slakt tau som før: fra litt før tauet til forbi det går han i vanlig fart
  const ropeSpans = WK ? bodies.filter((b) => b.rope && b.idx?.length).map((b) => { const xs = b.idx.map((i) => P[i].x); return [Math.min(...xs) - WK.lead, Math.max(...xs) + WK.past]; }) : [];
  const walkK = (x, V) => (WKK < 1 && !ropeSpans.some(([a, b]) => x > a && x < b) && !(V.sup && vvy(V) < -WK.down) ? WKK : 1);   // nedover (ned i en bøy) får han opp farten igjen, så han har sats til å komme opp på andre siden
  const AX = opts.wheels && LD.axle > 0 && LD.wr > 0 ? LD.axle : 0, WR = AX ? LD.wr : LD.r, veh = [];
  const FAR = 1000, xs0 = AX ? [st.u - AX / 2, st.u + AX / 2] : [st.u], wOf = 1 / (LD.mass * massK / xs0.length);
  const mkVeh = (k) => {
    const bi = k ? bodies.length : fig; if (k) bodies.push({ id: 'figur' + (k + 1), kind: 'ball', idx: [], groups: [] });
    const V = { bi, k, idx: [], sup: false, blk: false, hopCd: 0, park: Infinity, live: !k, at: k ? SETTLE + k * CONVOY.gap / Math.max(0.5, LD.speed) : 0 };
    for (const x of xs0) { const i = mk(x, k ? FAR : st.v + WR, k ? 0 : wOf, WR, bi); P[i].ld = V; V.idx.push(i); bodies[bi].idx.push(i); }   // de som venter står langt unna uten masse
    if (AX) cons.push({ a: V.idx[0], b: V.idx[1], rest: AX, k: 1, type: 'eq' });
    veh.push(V); return V;
  };
  const vx0 = (V) => { let x = 0; for (const i of V.idx) x += P[i].x; return x / V.idx.length; }, vy0 = (V) => { let y = 0; for (const i of V.idx) y += P[i].y; return y / V.idx.length; };
  const vvx = (V) => { let x = 0; for (const i of V.idx) x += P[i].vx; return x / V.idx.length; }, vvy = (V) => { let y = 0; for (const i of V.idx) y += P[i].vy; return y / V.idx.length; };
  mkVeh(0); for (let k = 1, n = convoyCount(opts.convoy ?? LD.convoy); k < n; k++) mkVeh(k);
  const release = (V) => { V.live = true; V.idx.forEach((i, j) => { const p = P[i]; p.x = p.px = xs0[j]; p.y = p.py = st.v + WR; p.vx = p.vy = 0; p.w = wOf; }); events.push({ type: 'release', k: V.k, u: st.u, v: st.v }); };
  if (veh.length > 1) { const gb = boxes.find((bx) => goal.u >= bx.x0 && goal.u <= bx.x1), end = (gb ? gb.x1 : goal.u + 2) - 0.8 - AX / 2, sp = Math.max(0, Math.min(1.2, (end - goal.u - 0.4) / (veh.length - 1))); veh.forEach((V) => { V.park = goal.u + 0.4 + (veh.length - 1 - V.k) * sp; }); }   // de parkerer tett etter hverandre på dekket bak målet (aldri utfor kanten)
  for (let a = 0; a < veh.length; a++) for (let b = a + 1; b < veh.length; b++) noCol.add(`${veh[a].bi},${veh[b].bi}`);
  const V0 = veh[0], F = { get x() { return vx0(V0); }, get y() { return vy0(V0); }, get vx() { return vvx(V0); }, get vy() { return vvy(V0); } };   // den første (til resultat og tester)
  const prog = () => { let x = 0; for (const V of veh) x += V.live ? vx0(V) : st.u; return x; };
  let HO = null, T0 = 0; const tt = () => state.t - T0;   // R443: HO = vindebroen heises nå, tt() = tiden siden broen var klar
  const state = { t: 0, state: 'run', reason: '', won: 0, stuckX: prog(), stuckT: 0 };

  // start: løft deler som ligger delvis inne i underlaget rett opp (ellers skyter de av gårde)
  // R269: en stav festet på kanten (`seat`) hviler der den ble festet: overlappet den har fra starten er tillatt, så festet og kanten ikke drar mot hverandre. Presses den dypere, bærer kanten som før.
  for (const ai of seatB) for (const i of bodies[ai].idx) { const p = P[i]; p.seat = boxes.map((bx) => (p.x > bx.x0 - p.r && p.x < bx.x1 + p.r && p.y < bx.y1 + p.r && p.y > bx.y1 - p.r ? Math.max(0, p.r - Math.hypot(p.x - Math.min(bx.x1, Math.max(bx.x0, p.x)), p.y - Math.max(bx.y0, Math.min(bx.y1, p.y)))) : 0)); }
  for (const B of bodies) {
    if (seatB.has(B.bi)) continue;
    let lift = 0; for (const i of B.idx) for (const bx of boxes) { const p = P[i]; if (p.rock) continue; if (p.x > bx.x0 - p.r && p.x < bx.x1 + p.r && p.y < bx.y1 + p.r && p.y > bx.y0) lift = Math.max(lift, bx.y1 + p.r - p.y); }
    if (lift > 0 && lift < 1) for (const i of B.idx) { P[i].y += lift; P[i].py = P[i].y; }
  }
  for (const id of def.loadPass || []) { const y = bodyOf.get(id); if (y !== undefined) for (const V of veh) noCol.add(`${y},${V.bi}`); }   // R102: støttestaver (steile) stopper ikke lasten
  for (const q of def.noCollide || []) { const x = bodyOf.get(q[0]), y = bodyOf.get(q[1]); if (x !== undefined && y !== undefined && x !== y) noCol.add(x < y ? `${x},${y}` : `${y},${x}`); }   // R72: staver som møtes i samme knutepunkt skal ikke støte mot hverandre
  const nb = bodies.length, cl = new Float64Array(nb);   // cl: kontaktimpuls per del i dette delsteget (til knusing av klosser)
  const bbox = bodies.map(() => ({ x0: 0, y0: 0, x1: 0, y1: 0 }));
  const noColide = (a, b) => (HO && (HO.leaf.has(a) || HO.leaf.has(b))) || noCol.has(a < b ? `${a},${b}` : `${b},${a}`);

  function collidePair(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return;
    const d = Math.sqrt(d2) || 1e-9, nx = d2 > 1e-18 ? dx / d : 0, ny = d2 > 1e-18 ? dy / d : 1, pen = rr - d, ws = a.w + b.w; if (!ws) return;
    const ca = pen * a.w / ws, cb = pen * b.w / ws; cl[a.b] += pen / ws; cl[b.b] += pen / ws;
    a.x += nx * ca; a.y += ny * ca; b.x -= nx * cb; b.y -= ny * cb;
    // friksjon: demp sidelengs bevegelse mellom de to i dette steget
    const rx = (a.x - a.px) - (b.x - b.px), ry = (a.y - a.py) - (b.y - b.py), tn = rx * nx + ry * ny, tx = rx - tn * nx, ty = ry - tn * ny, tl = Math.hypot(tx, ty);
    if (tl > 1e-12) { const f = Math.min(1, ((a.ld || b.ld) ? LD.fric : ((a.fr ?? FRIC_DEFAULT) + (b.fr ?? FRIC_DEFAULT)) / 2) * pen / tl); a.x -= tx * f * a.w / ws; a.y -= ty * f * a.w / ws; b.x += tx * f * b.w / ws; b.y += ty * f * b.w / ws; }
    if (a.ld) { if (ny > 0.5) { a.ld.sup = true; a.ld.on = b.b; if (bodies[b.b]?.rope) a.ld.soft = true; } if (nx < -0.5) a.ld.blk = true; }   // soft (R285): står på snor/kabel (ikke fast fotfeste til å klatre fra)
    if (b.ld) { if (-ny > 0.5) { b.ld.sup = true; b.ld.on = a.b; if (bodies[a.b]?.rope) b.ld.soft = true; } if (-nx < -0.5) b.ld.blk = true; }
  }
  function collideBox(p, bx, seat = 0) {
    const cx = Math.min(bx.x1, Math.max(bx.x0, p.x)), cy = Math.min(bx.y1, Math.max(bx.y0, p.y)); let dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy), nx, ny, pen;
    if (d >= p.r) return;
    if (d > 1e-9) { nx = dx / d; ny = dy / d; pen = p.r - d; }
    else { const l = p.x - bx.x0, r = bx.x1 - p.x, bt = p.y - bx.y0, tp = bx.y1 - p.y, m = Math.min(l, r, bt, tp); if (m === tp) { nx = 0; ny = 1; } else if (m === l) { nx = -1; ny = 0; } else if (m === r) { nx = 1; ny = 0; } else { nx = 0; ny = -1; } pen = m + p.r; }
    if (seat) { pen -= seat; if (pen <= 0) return; }
    p.x += nx * pen; p.y += ny * pen; if (p.w) cl[p.b] += pen / p.w;
    const rx = p.x - p.px, ry = p.y - p.py, tn = rx * nx + ry * ny, tx = rx - tn * nx, ty = ry - tn * ny, tl = Math.hypot(tx, ty);
    if (tl > 1e-12) { const f = Math.min(1, (p.ld ? LD.fric : ((p.fr ?? FRIC_DEFAULT) + FRICTION) / 2) * pen / tl); p.x -= tx * f; p.y -= ty * f; }
    if (p.ld) { if (ny > 0.5) p.ld.sup = true; if (nx < -0.5) p.ld.blk = true; }
  }
  function solvePin(c) {
    const A = c.A, B = c.B, pa = pinPt(A), pb = pinPt(B), ex = pb.x - pa.x, ey = pb.y - pa.y, a1 = 1 - A.a, a2 = A.a, b1 = 1 - B.a, b2 = B.a;
    const pA1 = P[A.i], pA2 = P[A.j], pB1 = P[B.i], pB2 = P[B.j], D = a1 * a1 * pA1.w + (A.j !== A.i ? a2 * a2 * pA2.w : 0) + b1 * b1 * pB1.w + (B.j !== B.i ? b2 * b2 * pB2.w : 0);
    if (!D) return; const s = 1 / D; c.lx += ex * s; c.ly += ey * s;
    pA1.x += a1 * pA1.w * ex * s; pA1.y += a1 * pA1.w * ey * s; if (A.j !== A.i) { pA2.x += a2 * pA2.w * ex * s; pA2.y += a2 * pA2.w * ey * s; }
    pB1.x -= b1 * pB1.w * ex * s; pB1.y -= b1 * pB1.w * ey * s; if (B.j !== B.i) { pB2.x -= b2 * pB2.w * ex * s; pB2.y -= b2 * pB2.w * ey * s; }
  }
  // R49a2: gummistrikk = ekte fjær (XPBD): kraft = K · utstrekning, bare i strekk; uavhengig av masse og antall runder
  let curH = DT / NSUB;
  function solveBand(c) {
    const a = P[c.a], b = P[c.b], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy), ws = a.w + b.w; if (d < 1e-9 || !ws) return;
    const at = 1 / (BAND.K * curH * curH), nl = Math.min(0, c.lam + (-(d - c.rest) - at * c.lam) / (ws + at)), dl = nl - c.lam; c.lam = nl;
    const nx = dx / d, ny = dy / d; a.x += a.w * dl * nx; a.y += a.w * dl * ny; b.x -= b.w * dl * nx; b.y -= b.w * dl * ny;
  }
  // R51: fjær (XPBD, begge retninger): kraft = K · (lengde − hvile); helt sammenpresset (minFrac · hvile) er en hard stopper
  function solveSpring(c) {
    const a = P[c.a], b = P[c.b], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy), ws = a.w + b.w; if (d < 1e-9 || !ws) return;
    const at = 1 / (SPRING.K * curH * curH), dl = (-(d - c.rest) - at * c.lam) / (ws + at); c.lam += dl;
    let nx = dx / d, ny = dy / d; a.x += a.w * dl * nx; a.y += a.w * dl * ny; b.x -= b.w * dl * nx; b.y -= b.w * dl * ny;
    const lo = c.rest * SPRING.minFrac, d2 = Math.hypot(a.x - b.x, a.y - b.y);
    if (d2 < lo && d2 > 1e-9) { nx = (a.x - b.x) / d2; ny = (a.y - b.y) / d2; const e = (lo - d2) / ws; a.x += a.w * e * nx; a.y += a.w * e * ny; b.x -= b.w * e * nx; b.y -= b.w * e * ny; }
  }
  // R51: trinse: |A−w| + |B−w| ≤ rest, der A og B er middelpunktet av noen kuler i hver del (hele klossen, tre kuler av en planke): da følger hele delen med og tauet strekkes ikke ut. Samme multiplikator på begge sider = lik spenning; w er fast.
  function mean(S) { let x = 0, y = 0; for (const i of S) { x += P[i].x; y += P[i].y; } return { x: x / S.length, y: y / S.length }; }
  function wsum(S) { let w = 0; for (const i of S) w += P[i].w; return w / (S.length * S.length); }
  function solvePulley(c) {
    const a = mean(c.A), b = mean(c.B), w = P[c.w], ax = a.x - w.x, ay = a.y - w.y, bx = b.x - w.x, by = b.y - w.y, d1 = Math.hypot(ax, ay), d2 = Math.hypot(bx, by), C = d1 + d2 - c.rest;
    if (C <= 0 || d1 < 1e-9 || d2 < 1e-9) return; const wa = wsum(c.A), wb = wsum(c.B), ws = wa + wb; if (!ws) return; const dl = -C / ws; c.lam += C / ws;
    for (const i of c.A) { const p = P[i], f = p.w * dl / c.A.length / d1; p.x += f * ax; p.y += f * ay; }
    for (const i of c.B) { const p = P[i], f = p.w * dl / c.B.length / d2; p.x += f * bx; p.y += f * by; }
  }
  function solvePath(c) {   // R441: summen av strekkene holdes under rest. Kraften i hvert punkt er forskjellen mellom retningene ut og inn, så et hjul får vinkelhalveringen av tauene
    const n = c.pts.length, q = c.pts.map(pathPt), gx = new Array(n).fill(0), gy = new Array(n).fill(0); let L = 0, ws = 0;
    for (let k = 0; k + 1 < n; k++) { const dx = q[k + 1].x - q[k].x, dy = q[k + 1].y - q[k].y, d = Math.hypot(dx, dy); if (d < 1e-6) continue; L += d; gx[k] -= dx / d; gy[k] -= dy / d; gx[k + 1] += dx / d; gy[k + 1] += dy / d; }
    if (L <= c.rest) return; const at = XB > 0 && STIFF.rope > 0 ? STIFF.rope / (curH * curH) : 0;
    for (let k = 0; k < n; k++) { const g2 = gx[k] * gx[k] + gy[k] * gy[k]; for (const [i, w] of c.pts[k]) ws += P[i].w * w * w * g2; } if (!ws) return;
    const s = (L - c.rest - at * c.lam) / (ws + at); if (s <= 0) return; c.lam += s; for (let k = 0; k < n; k++) for (const [i, w] of c.pts[k]) { const p = P[i]; p.x -= p.w * w * s * gx[k]; p.y -= p.w * w * s * gy[k]; }
  }
  function solveCon(c) {
    if (c.type === 'path') return solvePath(c);
    if (c.type === 'pin') return solvePin(c);
    if (c.off) return;
    if (c.type === 'band') return solveBand(c);
    if (c.type === 'spring') return solveSpring(c);
    if (c.type === 'pulley') return solvePulley(c);
    const a = P[c.a], b = P[c.b], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d < 1e-9) return;
    if (c.type === 'max' && d <= c.rest) return;
    if (c.type === 'elast') {   // R440: fjærende stav: kraft = ea · tøyning begge veier, og aldri kortere enn lo · hvilelengden
      const w2 = a.w + b.w; if (!w2) return; const at = c.rest / (c.ea * curH * curH), s = (d - c.rest - at * c.lam) / (w2 + at), nx = dx / d, ny = dy / d, over = Math.max(0, c.rest * c.lo - (d - s * w2)), q = s - over / w2;
      c.lam += s; a.x += a.w * q * nx; a.y += a.w * q * ny; b.x -= b.w * q * nx; b.y -= b.w * q * ny; return;
    }
    const ws = a.w + b.w; if (!ws) return;
    if (c.cmp) { const at = c.cmp / (curH * curH), corr = (d - c.rest - at * c.lam) / (ws + at); if (corr <= 0) return; c.lam += corr; const g = corr / d; a.x += a.w * g * dx; a.y += a.w * g * dy; b.x -= b.w * g * dx; b.y -= b.w * g * dy; return; }   // R309: tau og kabel med stiv løser tøyer seg litt (ettergivenhet, XPBD), uavhengig av antall runder
    const f = (d - c.rest) / d * c.k / ws; if (c.link || c.bar) c.lam += (d - c.rest) * c.k / ws;
    a.x += a.w * f * dx; a.y += a.w * f * dy; b.x -= b.w * f * dx; b.y -= b.w * f * dy;
  }
  function updateBoxes() {
    for (let i = 0; i < nb; i++) { const bb = bbox[i]; bb.x0 = bb.y0 = Infinity; bb.x1 = bb.y1 = -Infinity; for (const k of bodies[i].idx) { const p = P[k]; if (p.x < bb.x0) bb.x0 = p.x; if (p.x > bb.x1) bb.x1 = p.x; if (p.y < bb.y0) bb.y0 = p.y; if (p.y > bb.y1) bb.y1 = p.y; } bb.x0 -= 0.7; bb.y0 -= 0.7; bb.x1 += 0.7; bb.y1 += 0.7; }
  }

  // R286: gjennomslag. For hver last-kule og hver stavbit (gruppe av kuler i en kjede som lasten kan støte mot): har lastens midtpunkt byttet side av linjen mellom to nabokuler i dette delsteget,
  // og ligger krysningen innenfor stykket mellom dem, har lasten presset seg gjennom staven (kontakten mellom svært tung last og lette kuler holder ikke). Da ryker staven i det stykket (brudd-hendelse med punch),
  // så det man ser stemmer med det som skjer: broen var for svak for lasten. Ingen endring når ingenting krysser (vanlige laster og bygg gir nøyaktig samme resultat som før).
  const punchOn = opts.punch ?? PUNCH.on;
  const side = (ax, ay, bx, by, x, y) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  function punchCheck() {
    for (const V of veh) {
      if (!V.live) continue;
      for (const li of V.idx) {
        const q = P[li];
        for (let bi = 0; bi < fig; bi++) {
          const B = bodies[bi]; if (B.kind !== 'chain' || B.frozen || noColide(bi, V.bi)) continue;
          const bb = bbox[bi]; if (q.x < bb.x0 - q.r || q.x > bb.x1 + q.r || q.y < bb.y0 - q.r || q.y > bb.y1 + q.r) continue;
          for (let gi = 0; gi < B.groups.length; gi++) {
            const g = B.groups[gi];
            for (let k = 0; k + 1 < g.idx.length; k++) {
              const a = P[g.idx[k]], b = P[g.idx[k + 1]], s1 = side(a.x, a.y, b.x, b.y, q.x, q.y), s0 = side(a.px, a.py, b.px, b.py, q.px, q.py);
              if (!(s0 * s1 < 0)) continue;
              const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy; if (l2 < 1e-12) continue;
              const tt = ((q.x - a.x) * dx + (q.y - a.y) * dy) / l2; if (tt < 0 || tt > 1) continue;
              cutBars(B, g.idx[k], g.idx[k + 1]);
              B.groups.splice(gi, 1, mkGroup(g.idx.slice(0, k + 1)), mkGroup(g.idx.slice(k + 1))); B.broken = true;
              const u = a.x + tt * dx, v = a.y + tt * dy;
              events.push({ type: 'break', id: B.id, u, v, t: state.t, m: +(g.mf || 0).toFixed(1), cap: +B.mcap.toFixed(1), punch: true });
              if (bridge) { brLast = state.t; brDirty = true; brN++; events.push({ type: 'brobrudd', id: B.id, kind: 'punch', n: brN, u, v, t: state.t, r: 1 }); }
              return;   // ett brudd per delsteg: lasten faller gjennom åpningen, neste delsteg ser på nytt
            }
          }
        }
        for (const l of links) {      // knutepunkt mellom to staver (ledd eller tape): presses lasten gjennom åpningen mellom endekulene, ryker koblingen
          if (l.broken || l.hidden || !(l.b >= 0) || (l.kind !== 'hinge' && l.kind !== 'tape') || l.pa < 0 || l.pb < 0) continue;
          const A = bodies[l.a], Bb = bodies[l.b]; if (A.kind !== 'chain' || Bb.kind !== 'chain' || A.frozen || Bb.frozen || noColide(l.a, V.bi) || noColide(l.b, V.bi)) continue;
          const a = P[l.pa], b = P[l.pb]; if (Math.abs(q.x - a.x) > 2 || Math.abs(q.y - a.y) > 2) continue;
          if (!(side(a.px, a.py, b.px, b.py, q.px, q.py) * side(a.x, a.y, b.x, b.y, q.x, q.y) < 0)) continue;
          const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy; if (l2 < 1e-12) continue;
          const tt = ((q.x - a.x) * dx + (q.y - a.y) * dy) / l2; if (tt < 0 || tt > 1) continue;
          l.broken = true; const u = a.x + tt * dx, v = a.y + tt * dy;
          events.push({ type: 'linkbreak', id: l.id, kind: l.kind, u, v, t: state.t, punch: true });
          if (bridge) { brLast = state.t; brDirty = true; brN++; events.push({ type: 'brobrudd', id: l.id, kind: 'punch', n: brN, u, v, t: state.t, r: 1 }); }
          return;
        }
      }
    }
  }
  // R453 (fra Rune): på en fjærbro hopper tiny ned på broen i stedet for å gå ut på den, og fjærene tar støtet. opts.leap = { u }: her tar han sats. Gir true mens han er i lufta.
  const leapAt = opts.leap && Number.isFinite(opts.leap.u) ? opts.leap.u : null;
  function leapStep(V, h) {
    if (leapAt === null || V.k) return false;
    if (!V.leap) { if (!V.sup || vx0(V) < leapAt) return false; V.leap = 1; V.leapT = 0; for (const i of V.idx) { P[i].vy = LEAP.vy; P[i].vx = LEAP.vx; } events.push({ type: 'leap', u: vx0(V), v: vy0(V), t: state.t }); return true; }
    if (V.leap !== 1) return false; V.leapT += h; if (V.leapT > 0.15 && V.sup) { V.leap = 2; V.hopCd = 0.45; events.push({ type: 'land', u: vx0(V), v: vy0(V), t: state.t }); return false; }
    return true;
  }
  // R453 PAUSE (fra Rune): tiny stopper midt på broen, setter ned sekken og hviler, så hele vekten står på ett sted. opts.rest = { u, kick }. Gir true mens han hviler.
  const restAt = opts.rest && Number.isFinite(opts.rest.u) ? opts.rest.u : null;
  function restStep(V, h) {
    if (restAt === null || V.k || V.rest === 2 || V.leap === 1) return false;
    if (!V.rest) { if (!V.sup || vx0(V) < restAt) return false; V.rest = 1; V.restT = 0; events.push({ type: 'rest', on: true, u: vx0(V), v: vy0(V), t: state.t }); }
    V.restT += h; if (!V.put && V.restT >= REST.drop) { V.put = true; for (const i of V.idx) P[i].vy -= opts.rest.kick ?? REST.kick; events.push({ type: 'putdown', u: vx0(V), v: vy0(V), t: state.t }); }
    if (V.restT < REST.secs) return true; V.rest = 2; events.push({ type: 'rest', on: false, u: vx0(V), v: vy0(V), t: state.t }); return false;
  }
  function substep(h) {
    // fart og posisjon
    const drive = state.state === 'run' && !HO && tt() >= SETTLE && !opts.hold;   // hold: figuren står stille (brukes til å finne hvor delene lander, se settledPlaced)
    for (const V of veh) {
      if (!V.live) { if (drive && tt() >= V.at) release(V); else continue; }
      if (drive) { const rst = restStep(V, h), stop = rst || vx0(V) >= V.park, wk = walkK(vx0(V), V), air = leapStep(V, h), tgt = stop ? 0 : air ? LEAP.vx : driveSpeed(loadId, tt()) * wk, ac = air || (stop && V.sup) ? 20 : (V.sup ? LD.acc : LD.accAir) / wk; /* R292: i gangfart er drivkraften fra stillestående den samme (acc / k), så tiny kommer opp bakker og over kanter som før */ /* forbi parkeringsplassen (kolonnen): brems hardt */ for (const i of V.idx) P[i].vx += (tgt - P[i].vx) * Math.min(1, ac * h); if (!air && !rst && V.sup && V.blk && V.hopCd <= 0 && LD.hop > 0 && !(XB > 0 && V.soft)) { const x = vx0(V); V.hopN = V.hopX !== undefined && Math.abs(x - V.hopX) < CLIMB.near && def.climb && !V.wasSoft && vy0(V) >= goal.v + WR - CLIMB.depth - (WK ? WK.depth : 0) && !links.some((l) => l.broken) && !bodies.some((q) => q.broken || q.shattered) ? (V.hopN || 0) + 1 : 0; V.hopX = x; const hv = Math.min(LD.hop * (1 + CLIMB.k * V.hopN), Math.sqrt(LD.hop * LD.hop + 2 * G * CLIMB.h)); for (const i of V.idx) P[i].vy = hv; V.hopCd = 0.45; if (XB > 0) { V.hopV = hv; V.hopCap = HOP_CAP; } events.push({ type: 'hop', u: x, v: vy0(V), ...(V.hopN ? { climb: V.hopN } : {}) }); } /* R285: står lasten fast på samme sted, blir hvert hopp høyere (klatring over en kant), men bare så lenge broen er hel (ingen del eller kobling har røket) og den ikke har kjørt på snor/kabel (slakk vei er ikke en bro) */ }
      V.hopCd -= h; if (V.soft) V.wasSoft = true; V.supW = (V.supW || 0) > 0 ? V.supW - 1 : 0; if (V.sup) V.supW = SUPW; V.sup = false; V.on = -1; V.blk = false; V.soft = false;
    }
    const calm = tt() < SETTLE, ease = (NSUB > SUB || XB > 0) && tt() < SETTLE + STIFF.ease ? Math.max(0, (tt() - SETTLE) / STIFF.ease) : 1;   // R297: med stiv løser slippes broen mykt etter den rolige starten (ellers gir første fall et støt som knekker staver som holder)
    for (const p of P) { if (!p.w) continue; p.vy -= (p.g ?? G) * h; p.px = p.x; p.py = p.y; p.x += p.vx * h; p.y += p.vy * h; }
    updateBoxes(); curH = h; cl.fill(0); for (const c of cons) if (c.link || c.bar) { c.lam = 0; c.lx = 0; c.ly = 0; }
    for (const B of bodies) if (B.kind === 'chain') for (const i of B.idx) { P[i].sx = 0; P[i].sy = 0; }
    for (let it = 0; it < NIT; it++) {
      for (const B of bodies) for (const g of B.groups) matchGroup(g, B.alpha, B.elast);
      for (const c of cons) if (!c.link || (!c.link.broken && !(HO && c.link.lock))) solveCon(c);
      for (let e = 0; e < XB; e++) for (const c of cons) if ((c.bar || c.type === 'pin') && (!c.link || (!c.link.broken && !(HO && c.link.lock)))) solveCon(c);   // R297: ekstra runder bare for staver og ledd (fagverket blir stivt uten å endre bøyingen)
      if (HO) for (const L of HO.leaves) matchRigid(P, L.R);   // R443: klaffen er stiv mens den heises
      for (const R of brRigid) matchRigid(P, R);   // R255: løse deler er stive biter (full formtilpasning)
      for (let i = 0; i < nb; i++) for (let j = i + 1; j < nb; j++) {
        const A = bbox[i], B = bbox[j]; if (A.x1 < B.x0 || B.x1 < A.x0 || A.y1 < B.y0 || B.y1 < A.y0 || noColide(i, j)) continue;
        for (const ia of bodies[i].idx) for (const ib of bodies[j].idx) collidePair(P[ia], P[ib]);
      }
      for (const p of P) if (p.w && !p.rock) for (let bk = 0; bk < boxes.length; bk++) collideBox(p, boxes[bk], p.seat ? p.seat[bk] : 0);
    }
    if (punchOn && !HO && tt() >= SETTLE) punchCheck();   // R286: lasten tvers gjennom en hel stav = staven ryker (før kreftene leses, mens px/py er posisjonene fra starten av delsteget)
    for (const c of cons) if (c.link) c.f = (c.type === 'pin' ? Math.hypot(c.lx, c.ly) : c.type === 'spring' ? Math.max(0, -c.lam) : Math.abs(c.lam)) / (h * h);   // fjær: bare strekk får den til å ryke
    for (const B of bodies) if (B.kind === 'chain') for (const g of B.groups) { const r = moments(g, h); g.mf += (r.m - g.mf) * momF; g.at = r.at; g.ax = r.ax; }   // R49a1: bøyemoment (glattet)
    for (const B of bodies) {      // R49a2: kraft langs delen (stavene) og knusing av klosser, glattet
      if (B.kind === 'chain') { let c = 0, t = 0; for (const s of B.bars) if (!s.off) { const q = s.lam / (h * h); if (-q > c) c = -q; if (q > t) t = q; } const e = B.groups.length === 1 ? B.groups[0].ax || 0 : 0; B.ex = e; c += Math.max(0, e); t += Math.max(0, -e); B.nc += (c * AXIAL_CAL - B.nc) * crF; B.nt += (t * AXIAL_CAL - B.nt) * crF; }
      else if (B.ccap && !B.shattered) B.cf += (cl[B.bi] / (h * h) / 2 - B.cf) * crF;
    }
    for (const c of cons) if (c.type === 'band' && !c.link.broken) {      // R49a2: gummistrikket er litt dempet langs lengden (ellers spretter det evig)
      const a = P[c.a], b = P[c.b], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy), ws = a.w + b.w; if (d <= c.rest || !ws) continue;
      const nx = dx / d, ny = dy / d, vr = ((a.x - a.px) - (b.x - b.px)) / h * nx + ((a.y - a.py) - (b.y - b.py)) / h * ny, dv = vr * BAND_DAMP;
      a.px += nx * dv * h * a.w / ws; a.py += ny * dv * h * a.w / ws; b.px -= nx * dv * h * b.w / ws; b.py -= ny * dv * h * b.w / ws;
    }
    for (const c of cons) if (c.type === 'spring' && !c.link.broken) {      // R51: fjæren dempes langs lengden (ingen evig svinging)
      const a = P[c.a], b = P[c.b], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy), ws = a.w + b.w; if (d < 1e-9 || !ws) continue;
      const nx = dx / d, ny = dy / d, vr = ((a.x - a.px) - (b.x - b.px)) / h * nx + ((a.y - a.py) - (b.y - b.py)) / h * ny, dv = vr * SPRING.damp;
      a.px += nx * dv * h * a.w / ws; a.py += ny * dv * h * a.w / ws; b.px -= nx * dv * h * b.w / ws; b.py -= ny * dv * h * b.w / ws;
    }
    for (const c of cons) if (c.type === 'elast' && !c.off) {   // R440: dempet langs lengden, så broen fjærer noen ganger og faller til ro
      const a = P[c.a], b = P[c.b], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy), ws = a.w + b.w; if (d < 1e-9 || !ws) continue;
      const nx = dx / d, ny = dy / d, dv = (((a.x - a.px) - (b.x - b.px)) * nx + ((a.y - a.py) - (b.y - b.py)) * ny) * c.ed;
      a.px += nx * dv * a.w / ws; a.py += ny * dv * a.w / ws; b.px -= nx * dv * b.w / ws; b.py -= ny * dv * b.w / ws;
    }
    if (HO) for (const L of HO.leaves) for (const i of L.idx) { const p = P[i]; p.px += (p.x - p.px) * WINCH.calm; p.py += (p.y - p.py) * WINCH.calm; }   // R443: klaffen svinger ikke i tauet
    if (PULLEY.fric > 0) for (const c of cons) if (c.type === 'path' && !c.link.broken) {      // R441: litt friksjon i hjulene: forskjellen i fart langs tauet på de to endene dempes, så loddet ikke svinger for alltid
      const n = c.pts.length, end = (k, m) => { const a = pathPt(c.pts[k]), b = pathPt(c.pts[m]), d = Math.hypot(a.x - b.x, a.y - b.y) || 1, x = (a.x - b.x) / d, y = (a.y - b.y) / d; let v = 0; for (const [i, w] of c.pts[k]) v += ((P[i].x - P[i].px) * x + (P[i].y - P[i].py) * y) * w; return { k, x, y, v }; };
      const a = end(0, 1), b = end(n - 1, n - 2), s = (a.v - b.v) / 2 * PULLEY.fric; for (const [e, z] of [[a, 1], [b, -1]]) for (const [i] of c.pts[e.k]) if (P[i].w) { P[i].px += e.x * s * z; P[i].py += e.y * s * z; }
    }
    if (PULLEY.fric > 0) for (const c of cons) if (c.type === 'pulley' && !c.link.broken) {      // R51: liten friksjon over hjulet: demper glidningen (forskjellen i fart langs tauet på de to sidene)
      const a = mean(c.A), b = mean(c.B), w = P[c.w], ax = a.x - w.x, ay = a.y - w.y, bx = b.x - w.x, by = b.y - w.y, d1 = Math.hypot(ax, ay), d2 = Math.hypot(bx, by); if (d1 + d2 < c.rest - 1e-3 || d1 < 1e-9 || d2 < 1e-9) continue;
      const n1x = ax / d1, n1y = ay / d1, n2x = bx / d2, n2y = by / d2; let ra = 0, rb = 0;
      for (const i of c.A) ra += ((P[i].x - P[i].px) * n1x + (P[i].y - P[i].py) * n1y) / h / c.A.length; for (const i of c.B) rb += ((P[i].x - P[i].px) * n2x + (P[i].y - P[i].py) * n2y) / h / c.B.length;
      const s = (ra - rb) / 2 * PULLEY.fric; for (const i of c.A) { P[i].px += n1x * s * h; P[i].py += n1y * s * h; } for (const i of c.B) { P[i].px -= n2x * s * h; P[i].py -= n2y * s * h; }
    }
    for (const p of P) { if (!p.w) continue; p.vx = calm ? 0 : (p.x - p.px) / h; p.vy = calm ? 0 : (p.y - p.py) / h; const sp = Math.hypot(p.vx, p.vy); if (sp > 60) { p.vx *= 60 / sp; p.vy *= 60 / sp; } const dm = (p.sc && !bodies[p.b].broken && !bodies[p.b].frozen ? Math.min(SCALM, p.d || 0.9995) : p.d || 0.9995) * (ease < 1 && !p.ld ? ease : 1); p.vx *= dm; p.vy *= dm; }
    for (const V of veh) if (V.hopCap > 0) { V.hopCap -= h; V.hopV -= G * h; for (const i of V.idx) if (P[i].vy > V.hopV) P[i].vy = V.hopV; }   // R309: med stiv løser fjærer staven tilbake når lasten hopper av den; hoppet blir ikke høyere enn et vanlig hopp i lufta (ellers spretter tiny som på en trampoline)
  }

  // R255: Bro. Deler som ikke lenger henger i et feste blir ÉN stiv bit (full formtilpasning) som faller og roterer under tyngdekraft. Festet = en kobling til underlaget (ankeret), en trinse (fast hjul), eller at delen hviler på dekket.
  // Bare det som var festet i starten kan løsne (det som aldri var festet får bygge som før). En stiv bit blir stiv ut prøven (den går ikke i stykker mens den faller). Tau (snor) holdes ikke stivt: de henger og dras med.
  function bridgeGraph() {
    const nodeOf = new Int32Array(P.length).fill(-1), nodes = [];
    for (let bi = 0; bi < fig; bi++) { const B = bodies[bi], sets = B.kind === 'chain' ? B.groups.map((g) => g.idx) : [B.idx]; for (const idx of sets) { const n = nodes.length; nodes.push({ bi, idx, anchor: false }); for (const i of idx) nodeOf[i] = n; } }
    const edges = [];
    for (const l of links) {
      if (l.broken) continue; const a = nodeOf[l.pa]; if (a < 0) continue;
      if (l.path) { const ns = l.path.map((q) => nodeOf[q[0][0]]); if (ns.some((n, i) => n < 0 && !P[l.path[i][0][0]].w)) nodes[a].anchor = true; for (const n of ns) if (n >= 0 && n !== a) edges.push([a, n]); continue; }   // R441
      if (l.kind === 'pulley') { nodes[a].anchor = true; const b = nodeOf[l.pb]; if (b >= 0) nodes[b].anchor = true; continue; }
      if (l.b < 0) { nodes[a].anchor = true; continue; }
      const b = nodeOf[l.pb]; if (b >= 0) edges.push([a, b]);
    }
    for (const nd of nodes) if (!nd.anchor) for (const i of nd.idx) { const p = P[i]; if (!p.w) continue; for (const bx of boxes) if (p.x > bx.x0 - 0.1 && p.x < bx.x1 + 0.1 && p.y - p.r < bx.y1 + 0.3 && p.y + p.r > bx.y0) { nd.anchor = true; break; } if (nd.anchor) break; }
    const comp = components(nodes.length, edges), nc = comp.length ? Math.max(...comp) + 1 : 0, anchored = new Array(nc).fill(false);
    nodes.forEach((nd, k) => { if (nd.anchor) anchored[comp[k]] = true; });
    return { nodes, comp, nc, anchored };
  }
  function bridgeUpdate() {
    const G2 = bridgeGraph();
    if (!brInit) { brInit = true; G2.nodes.forEach((nd, k) => { if (G2.anchored[G2.comp[k]]) for (const i of nd.idx) brNode[i] = 1; }); return; }
    if (!bridge.rigid) return;
    for (let c = 0; c < G2.nc; c++) {
      if (G2.anchored[c]) continue;
      const mem = G2.nodes.filter((_, k) => G2.comp[k] === c); if (!mem.some((nd) => nd.idx.some((i) => brNode[i])) || mem.some((nd) => bodies[nd.bi].frozen)) continue;
      const idx = [], ids = []; for (const nd of mem) { const B = bodies[nd.bi]; if (B.rope) continue; B.frozen = true; ids.push(B.id); for (const i of nd.idx) idx.push(i); }
      const R = makeRigid(P, idx); if (R.idx.length < 2) continue; brRigid.push(R);
      events.push({ type: 'brofall', ids: [...new Set(ids)], n: R.idx.length, t: state.t });
    }
  }
  function checkBreaks() {
    if (bridge && !brInit) bridgeUpdate();   // første gang: hva som var festet
    // planker: bøyemoment over kapasiteten brekker planken i snittet med størst moment (R49a1; før: vinkel/nedbøyning)
    brStep = false;
    const bodyOrder = bridge && bridge.order ? bodies.map((_, i) => i).sort((x, y) => (bodies[y].stress || 0) - (bodies[x].stress || 0) || x - y) : null;   // R255: den mest belastede staven vurderes først
    const linkTop = () => links.reduce((m, l) => (l.broken ? m : Math.max(m, l.stress || 0)), 0), bodyTop = () => bodies.reduce((m, b) => (b.kind === 'chain' && !b.frozen ? Math.max(m, b.stress || 0) : m), 0);
    const linksFirst = !!bodyOrder && linkTop() > bodyTop();
    if (linksFirst) checkLinks();
    for (let oi = 0; oi < bodies.length; oi++) {
      const bi = bodyOrder ? bodyOrder[oi] : oi, B = bodies[bi];
      if (B.frozen) continue;   // R255: en stiv bit i fritt fall brekker ikke videre
      if (B.kind !== 'chain') {      // R49a2: sprø klosser (bok, legoklosse) knuses av for stor trykkraft; stakken under faller sammen
        if (B.ccap && !B.shattered && B.brittle) { const r = B.cf / B.ccap; B.crush = r; if (r > 1) { B.shattered = true; B.groups = []; const c = bodyCenter(B); events.push({ type: 'break', mode: 'crush', id: B.id, u: c.x, v: c.y, t: state.t, m: +B.cf.toFixed(1), cap: +B.ccap.toFixed(1) }); } else if (r > 0.6 && state.t - B.creakT > 0.9) { B.creakT = state.t; events.push({ type: 'creak', id: B.id, stress: r }); } }
        continue;
      }
      let worst = 0;
      for (let gi = 0; gi < B.groups.length; gi++) {
        const g = B.groups[gi]; let own = g.mf;
        if (B.comp && B.partners) { let sum = own; for (const j of B.partners) sum += Math.max(...bodies[j].groups.map((q) => q.mf)); own += B.comp * (sum / (1 + B.partners.length) - own); }   // sammensatt: lagene deler momentet (i forhold til γ)
        const r = own / B.mcap; if (r > worst) worst = r;
        if (r > 1 && B.duct && g.idx.length >= 4 && r <= 1 + B.duct) {   // R49a2: seige materialer (linjal, svamp) gir etter først: stivheten synker jevnt, og de brekker først langt over grensen
          B.alpha = Math.max(0.01, B.alpha * 0.985); if (!B.yielded) { B.yielded = true; events.push({ type: 'yield', id: B.id, u: P[g.idx[g.at]].x, v: P[g.idx[g.at]].y, t: state.t }); }
        } else if (r > 1 && g.idx.length >= 4 && gate(g.gw || (g.gw = {}), r, B.id, 'bend', B.type, P[g.idx[g.at]].x, P[g.idx[g.at]].y)) {
          const best = Math.min(g.idx.length - 2, Math.max(1, g.at + 1));   // snittet ligger mellom kule `at` og `at+1`; ikke helt ytterst
          cutBars(B, g.idx[best], g.idx[best + 1]);
          const L = g.idx.slice(0, best + 1), R = g.idx.slice(best + 1); B.groups.splice(gi, 1, mkGroup(L), mkGroup(R)); B.broken = true;
          events.push({ type: 'break', id: B.id, u: P[g.idx[best]].x, v: P[g.idx[best]].y, t: state.t, m: +own.toFixed(1), cap: +B.mcap.toFixed(1) }); gi++;
        } else if (fam && r <= 1 && g.gw) cool(g.gw, B.id, 'bend', B.type);
      }
      // R49a2: trykk og strekk er ulike. En slank del knekker i trykk (Euler: Pcr ∝ E·h³/L²) og ryker i strekk ved en annen grense; ved knekking bøyer den ut i midten og er ferdig som bærer.
      if (!B.broken && B.groups.length === 1) {
        const rc = B.nc / Math.min(B.pcr, B.ccapC), rt = B.nt / B.tcap; worst = Math.max(worst, rc, rt); B.ratioC = B.nc / B.pcr; B.ratioT = rt;
        let mode = B.nc > B.pcr ? 'buckle' : B.nt > B.tcap ? 'tear' : B.nc > B.ccapC ? 'crush' : null; const g = B.groups[0];
        B.over = mode && tt() > SETTLE + AX_DELAY ? B.over + 1 : 0; if (B.over < AX_STEPS) mode = null;      // ikke i oppstarten, og bare når grensen er passert flere steg på rad (som koblingene)
        if (fam) { if (mode) { if (!gate(B.gw || (B.gw = {}), mode === 'buckle' ? B.nc / B.pcr : mode === 'tear' ? B.nt / B.tcap : B.nc / B.ccapC, B.id, mode, B.type, P[g.idx[g.idx.length >> 1]].x, P[g.idx[g.idx.length >> 1]].y)) mode = null; } else if (B.gw && B.over === 0) cool(B.gw, B.id, 'axial', B.type); }   // R247: nådetid
        if (mode && g.idx.length >= 4) {
          const best = Math.min(g.idx.length - 2, Math.max(1, (g.idx.length >> 1) - 1)); cutBars(B, g.idx[best], g.idx[best + 1]);
          const L = g.idx.slice(0, best + 1), R = g.idx.slice(best + 1); B.groups.splice(0, 1, mkGroup(L), mkGroup(R)); B.broken = true; B.mode = mode;
          events.push({ type: 'break', mode, id: B.id, u: P[g.idx[best]].x, v: P[g.idx[best]].y, t: state.t, m: +(mode === 'tear' ? B.nt : B.nc).toFixed(1), cap: +(mode === 'buckle' ? B.pcr : mode === 'tear' ? B.tcap : B.ccapC).toFixed(1), ...(B.member ? { member: true } : {}) });   // R335: member = staven satt i et fagverk
        }
      }
      B.stress = Math.min(1.5, worst);
      if (B.stress > CREAK.min && state.t - B.creakT > creakGap(B.stress)) { B.creakT = state.t; events.push({ type: 'creak', id: B.id, stress: B.stress }); }
    }
    if (RB) checkRuns();
    if (!linksFirst) checkLinks();
    if (bridge && brDirty) { brDirty = false; bridgeUpdate(); }
  }
  // R330 (fra Rune, «Fysikk først»): trekanter bærer som i virkeligheten. Stavene er festet med ledd, så en flat rad av staver kan i løseren henge seg ned og bære som et tau
  // (stål bar like mye flatt som i trekanter over 14). En ekte flat bjelke bærer ved å bøye seg: momentet der lasten står er M = W · a · b / L (W = lastens vekt, a og b = avstanden til
  // endene av den rette raden, L = lengden), og bjelken ryker når M passerer bøyekapasiteten for en rad (build_materials.js RUN_BEAM). En rett rad går fra knute til knute der raden er
  // avstivet: et anker, en knute i en trekant, eller en knute holdt av to staver i hver sin retning mot avstivede knuter. I et fagverk er radene korte (mellom trekantene) og momentet lite,
  // så trekantene bærer med kraft langs stavene (som før); en flat rad eller en stige av rektangler uten skråstaver er én lang rad og ryker mye tidligere. Bare med stiv løser
  // (Familie/Bro i rutenettet). ⚙ → Admin: radbøying (tlm.runbeam, av = som før R330).
  const RB = XB > 0 && RUN_BEAM.on ? RUN_BEAM : null, TM = XB > 0 && TRUSS_MEMBER.on ? TRUSS_MEMBER : null, runs = [], runOf = new Map(), members = [];   // R335: TM = staver i et fagverk tåler mer strekk og knusing
  if (RB || TM) {
    const key = (u, v) => Math.round(u * 20) + ',' + Math.round(v * 20), nodes = new Map(), node = (u, v) => { const k = key(u, v); if (!nodes.has(k)) nodes.set(k, { k, u, v, rods: [], fixed: false }); return nodes.get(k); };
    const rods = [];
    for (const B of bodies) {
      if (B.kind !== 'chain' || !/^rod_/.test(B.type)) continue; const pr = B.part, ty = partType(B.type), c = Math.cos(pr.rot || 0), sn = Math.sin(pr.rot || 0), hw = ty.w / 2;
      const r = { bi: B.bi, solid: !B.rope, mat: parseRod(B.type)?.mat, n0: node(pr.u - c * hw, pr.v - sn * hw), n1: node(pr.u + c * hw, pr.v + sn * hw), dx: c, dy: sn }; r.n0.rods.push(r); r.n1.rods.push(r); rods.push(r);
    }
    for (const l of links) if (l.kind === 'hinge' && !(l.b >= 0) && l.g) { const n = nodes.get(key(l.g.u, l.g.v)); if (n) n.fixed = true; }
    const par = (a, b) => Math.abs(a.dx * b.dy - a.dy * b.dx) < 0.1, other = (r, n) => (r.n0 === n ? r.n1 : r.n0);
    // rette rader trekkes sammen: en knute med bare to massive staver i rett linje (og ingenting annet) er en skjøt inne i en rad
    const splice = (n) => !n.fixed && n.rods.length === 2 && n.rods.every((r) => r.solid) && par(n.rods[0], n.rods[1]);
    const edges = [];   // [nodeA, nodeB] i den sammentrukne grafen
    const seen = new Set();
    for (const r of rods) {
      if (seen.has(r)) continue; if (!r.solid) { seen.add(r); edges.push([r.n0, r.n1]); continue; }
      let ends = []; for (const start of [r.n0, r.n1]) { let n = start, cur = r; while (splice(n)) { seen.add(cur); cur = n.rods[0] === cur ? n.rods[1] : n.rods[0]; seen.add(cur); n = other(cur, n); if (n === start) break; } ends.push(n); }
      seen.add(r); edges.push(ends);
    }
    const nb = new Map(); for (const [a, b] of edges) if (a !== b) { (nb.get(a) || nb.set(a, new Set()).get(a)).add(b); (nb.get(b) || nb.set(b, new Set()).get(b)).add(a); }
    const braced = new Set([...nodes.values()].filter((n) => n.fixed));
    for (const [a, set] of nb) for (const b of set) for (const c of set) if (b !== c && nb.get(b)?.has(c)) { braced.add(a); braced.add(b); braced.add(c); }   // trekanter
    for (let changed = true; changed;) {   // en knute holdt av to staver i hver sin retning mot avstivede knuter er også avstivet
      changed = false;
      for (const [a, set] of nb) {
        if (braced.has(a)) continue; const dirs = [...set].filter((b) => braced.has(b)).map((b) => { const dx = b.u - a.u, dy = b.v - a.v, d = Math.hypot(dx, dy) || 1; return { dx: dx / d, dy: dy / d }; });
        if (dirs.some((p, i) => dirs.some((q, j) => j > i && !par(p, q)))) { braced.add(a); changed = true; }
      }
    }
    // R335: fagverksstaver: massive staver med begge ender i avstivede knuter (ikke en stav rett mellom to ankre). De merkes (forklaringen når de ryker); faktoren (admin, standard 1) kan gi dem større strekk- og knusegrense
    const chainEnds = (r) => [r.n0, r.n1].map((start) => { let n = start, cur = r; for (let i = 0; splice(n) && i < rods.length; i++) { cur = n.rods[0] === cur ? n.rods[1] : n.rods[0]; n = other(cur, n); } return n; });   // en rett skjøtt rad (f.eks. gulvet under en trekanttopp) regnes fra ende til ende
    if (TM) for (const r of rods) { if (!r.solid) continue; const k = trussMemberK(r.mat, TM), [e0, e1] = chainEnds(r); if (e0 !== e1 && braced.has(e0) && braced.has(e1) && !(e0.fixed && e1.fixed)) { const B = bodies[r.bi]; if (k > 1) { B.tcap *= k; B.ccapC *= k; } B.member = true; members.push(r.bi); } }
    if (RB) {
    // radene: massive staver i rett linje mellom avstivede knuter (eller frie ender)
    const done = new Set(), cont = (n, r) => (!braced.has(n) ? n.rods.find((q) => q !== r && q.solid && par(q, r) && !done.has(q)) : null);
    for (const r of rods) {
      if (!r.solid || done.has(r)) continue; done.add(r); const seq = [r]; let a = r.n0, b = r.n1;
      for (let q; (q = cont(a, seq[0]));) { done.add(q); seq.unshift(q); a = other(q, a); }
      for (let q; (q = cont(b, seq[seq.length - 1]));) { done.add(q); seq.push(q); b = other(q, b); }
      const endP = (rr, n) => { const B = bodies[rr.bi], i0 = B.idx[0], i1 = B.idx[B.idx.length - 1]; return Math.hypot(P[i0].x - n.u, P[i0].y - n.v) <= Math.hypot(P[i1].x - n.u, P[i1].y - n.v) ? i0 : i1; };
      const run = { id: seq.map((q) => bodies[q.bi].id).join('+'), rods: seq.map((q) => q.bi), pa: endP(seq[0], a), pb: endP(seq[seq.length - 1], b), L: Math.hypot(a.u - b.u, a.v - b.v), cap: Math.min(...seq.map((q) => runBeamCap(q.mat, RB) * (bodies[q.bi].part.k > 1 ? bodies[q.bi].part.k : 1))), over: 0, r: 0, rmax: 0 };
      runs.push(run); for (const q of seq) runOf.set(q.bi, run);
    }
    }
  }
  function checkRuns() {
    for (const R of runs) R.m = 0;
    for (const V of veh) {
      if (!V.live || !V.sup || !(V.on >= 0)) continue; const R = runOf.get(V.on); if (!R || R.rods.some((bi) => bodies[bi].broken || bodies[bi].frozen)) continue;
      const A = P[R.pa], B = P[R.pb], dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy); if (L < 1e-6) continue;
      const t = Math.max(0, Math.min(1, ((vx0(V) - A.x) * dx + (vy0(V) - A.y) * dy) / (L * L)));
      R.m += LD.mass * massK * G * t * (1 - t) * L; R.at = V.on; R.u = vx0(V); R.v = vy0(V);
    }
    for (const R of runs) {
      if (R.done) continue; const r = R.m / R.cap; R.r = r; if (r > R.rmax) R.rmax = r;
      for (const bi of R.rods) { const B = bodies[bi]; if (r > (B.stress || 0)) B.stress = Math.min(1.5, r); }
      R.over = r > 1 && tt() > SETTLE + AX_DELAY ? R.over + 1 : 0;
      if (fam && R.over === 0 && R.gw) cool(R.gw, bodies[R.at ?? R.rods[0]].id, 'bend', bodies[R.rods[0]].type);
      if (R.over < AX_STEPS) continue; const B = bodies[R.at], g = B.groups[0];
      if (B.broken || B.groups.length !== 1 || g.idx.length < 2 || !gate(R.gw || (R.gw = {}), r, B.id, 'bend', B.type, R.u, R.v)) continue;
      let k = 0, best = Infinity; for (let j = 0; j + 1 < g.idx.length; j++) { const p = P[g.idx[j]], q = P[g.idx[j + 1]], d = Math.abs((p.x + q.x) / 2 - R.u); if (d < best) { best = d; k = j; } }   // knekker under lasten
      cutBars(B, g.idx[k], g.idx[k + 1]); B.groups.splice(0, 1, mkGroup(g.idx.slice(0, k + 1)), mkGroup(g.idx.slice(k + 1))); B.broken = true; R.done = true;
      events.push({ type: 'break', run: true, id: B.id, u: P[g.idx[k]].x, v: P[g.idx[k]].y, t: state.t, m: +R.m.toFixed(1), cap: +R.cap.toFixed(1), L: +R.L.toFixed(2) });
    }
  }
  // koblinger: for stort strekk i noen steg på rad
  function checkLinks() {
    for (const l of links) {
      if (l.broken) continue; let over = 0;
      for (const c of l.cons) over += c.f || 0;
      l.over = over > l.snap ? l.over + 1 : 0; l.stress = Math.min(1.5, over / l.snap);
      if (fam && l.over === 0 && l.gw) cool(l.gw, l.id, l.kind, l.kind);
      if (fam && fam.anchor && l.kind === 'hinge' && !(l.b >= 0)) continue;   // R247 (v2.315): i Familie ryker ikke festet i klippen (ankeret); delene selv kan fortsatt ryke
      if (l.over >= 3 && gate(l.gw || (l.gw = {}), over / l.snap, l.id, l.kind, l.kind, P[l.pa].x, P[l.pa].y)) { l.broken = true; events.push({ type: 'linkbreak', id: l.id, kind: l.kind, u: P[l.pa].x, v: P[l.pa].y, t: state.t }); }
    }
  }

  // R443: vindebroen. Klaffene starter hengende i gapet; vinsjen drar inn tauet til de ligger på plass, så låses skjøten og prøven begynner som vanlig (T0 = tiden da). Bare tall fra bygget: likt hver gang
  if (def.hoist && !opts.hold) hoistInit();
  function hoistInit() {
    const ls = def.hoist.leaves.map((L) => ({ ...L, bs: L.ids.map((id) => bodyOf.get(id)).filter((b) => b !== undefined) })); if (!ls.length || ls.some((L) => !L.bs.length)) return;
    const ho = { leaf: new Set(ls.flatMap((L) => L.bs)), leaves: [], ropes: [], t: 0 };
    const end = new Map(); for (const l of links) if (l.path) { const q = l.path.map(pathPt); end.set(l, q); }   // endene slik broen er bygd
    for (const L of ls) {
      const idx = L.bs.flatMap((b) => bodies[b].idx), R = makeRigid(P, idx), len = Math.abs(L.seam.u - L.hinge.u), ang = -L.dir * hangAngle(len), c = Math.cos(ang), s = Math.sin(ang), far = idx.reduce((a, i) => (Math.abs(P[i].x - L.hinge.u) > Math.abs(P[a].x - L.hinge.u) ? i : a), idx[0]);
      const leaf = { ...L, ang, ex: 0, R, idx, far, a1: Math.atan2(P[far].y - L.hinge.v, P[far].x - L.hinge.u), rock: idx.map((i) => P[i].rock), ready: false };
      for (const i of idx) { const p = P[i], x = p.x - L.hinge.u, y = p.y - L.hinge.v; p.x = p.px = L.hinge.u + c * x - s * y; p.y = p.py = L.hinge.v + s * x + c * y; p.rock = true; }
      ho.leaves.push(leaf);
    }
    for (const l of links) if (l.path && l.path.some((q) => q.some(([i]) => ho.leaf.has(P[i].b)))) { const cc = l.cons[0], full = pathLen(l.path) + 0.02, leaf = ho.leaves.find((L) => L.paths.includes(l.id)) || null, e = l.path[0].some(([i]) => ho.leaf.has(P[i].b)) ? 0 : l.path.length - 1; ho.ropes.push({ l, c: cc, r0: Math.max(cc.rest, full), r1: cc.rest, leaf, e, p1: end.get(l)[e] }); cc.rest = Math.max(cc.rest, full); }
    HO = ho; state.hoist = { on: true, k: 0 }; events.push({ type: 'hoist', on: true, n: ls.length, t: 0 });
  }
  function hoistStep() {
    if (state.t < SETTLE + STIFF.ease) { state.stuckT = state.t; return; }
    HO.t += DT; state.stuckT = state.t; const k = hoistK(HO.t);
    for (const L of HO.leaves) { const p = P[L.far]; let d = Math.atan2(p.y - L.hinge.v, p.x - L.hinge.u) - L.a1; d = Math.atan2(Math.sin(d), Math.cos(d)); L.left = -d * L.dir; if (k > 0.6) L.ex = Math.min(WINCH.extra, L.ex + DT * Math.min(WINCH.extraRate, Math.max(0.02, (L.left - Math.abs(L.ang) * (1 - k)) * WINCH.pull)));   /* tårnet gir etter: dra inn litt ekstra, saktere jo nærmere */ if (L.left * Math.abs(L.seam.u - L.hinge.u) <= WINCH.tol) L.ready = true; }
    for (const r of HO.ropes) { if (r.leaf?.ready) { if (!r.held) { r.held = true; r.c.rest = Math.min(r.c.rest, pathLen(r.l.path)); } continue; } if (!r.leaf) { r.c.rest = r.r0 + (r.r1 - r.r0) * k; continue; } const q = r.l.path.map(pathPt), h = r.leaf.hinge, a = r.leaf.ang * (1 - k), c = Math.cos(a), s = Math.sin(a), x = r.p1.x - h.u, y = r.p1.y - h.v; q[r.e] = { x: h.u + c * x - s * y, y: h.v + s * x + c * y };   // tauet er så langt som det må være for at klaffen skal ha denne vinkelen nå: den starter og lander mykt
      let len = 0; for (let j = 1; j < q.length; j++) len += Math.hypot(q[j].x - q[j - 1].x, q[j].y - q[j - 1].y); r.c.rest = len - r.leaf.ex; }
    state.hoist.k = k; const lost = HO.leaves.some((L) => !L.ready && HO.ropes.filter((r) => r.leaf === L).every((r) => r.l.broken));
    if (HO.leaves.every((L) => L.ready)) { for (const L of HO.leaves) L.idx.forEach((i, j) => { P[i].rock = L.rock[j]; P[i].vx = P[i].vy = 0; }); HO = null; T0 = state.t; state.hoist = { on: false, k: 1 }; events.push({ type: 'hoist', on: false, t: state.t }); return; }
    if (HO.t > WINCH.give || (lost && (HO.gone = (HO.gone || 0) + DT) > 1.2)) { state.state = 'lost'; state.reason = 'hoist'; events.push({ type: 'lose', why: 'hoist', u: HO.leaves[0].seam.u, v: HO.leaves[0].seam.v }); }
  }

  function step() {
    if (state.state !== 'run') return state;
    for (let s = 0; s < NSUB; s++) substep(DT / NSUB);
    for (const V of veh) if (V.sup) V.supW = SUPW;
    state.t += DT; if (tt() >= SETTLE + (NSUB > SUB || XB > 0 ? STIFF.ease : 0)) checkBreaks(); if (HO) hoistStep();
    // seier / tap
    // i mål: forhjulet (eller kula) er forbi målet og kjøretøyet står på noe
    const down = veh.find((V) => V.live && vy0(V) < -6), home = (V) => V.live && V.idx.some((i) => P[i].x >= goal.u) && vy0(V) >= goal.v + WR - 0.35 && V.sup;
    if (down) { state.state = 'lost'; state.reason = 'fell'; events.push({ type: 'lose', why: 'fell', u: vx0(down), v: vy0(down) }); events.push({ type: 'splash', u: vx0(down), v: vy0(down) }); }
    else if (veh.every(home)) { state.won += DT; if (state.won >= 0.3) { state.state = 'won'; events.push({ type: 'win', u: F.x, v: F.y }); } }
    else state.won = 0;
    if (state.state === 'run') {
      const px = prog(); if (Math.abs(px - state.stuckX) > 0.4) { state.stuckX = px; state.stuckT = state.t; }
      if (state.t - state.stuckT > 5 / WKK) { state.state = 'lost'; state.reason = 'stuck'; events.push({ type: 'lose', why: 'stuck', u: F.x, v: F.y }); }
      else if (tt() >= maxTime) { state.state = 'lost'; state.reason = 'time'; events.push({ type: 'lose', why: 'time', u: F.x, v: F.y }); }
    }
    return state;
  }

  // visning: planker som kjeder (synlig nedbøyning), klosser som rektangler, koblinger, testfiguren
  // lasten slik tegningen vil ha den: midtpunkt, fart og (bilen) helling og hjulene
  const figOf = (V) => {
    const u = vx0(V), v = vy0(V), f = { u, v, r: LD.r, vx: vvx(V), vy: vvy(V), supported: SUPW ? V.sup || V.supW > 0 : V.sup, load: loadId, roll: u / WR, ...(leapAt !== null && !V.k ? { leapAt, ...(V.leap === 1 ? { leap: Math.min(1, V.leapT / LEAP.air) } : {}) } : {}), ...(V.rest === 1 ? { rest: V.restT } : {}) };
    if (AX) { const a = P[V.idx[0]], b = P[V.idx[1]]; f.rot = Math.atan2(b.y - a.y, b.x - a.x); f.wr = WR; f.axle = AX; f.wheels = [{ u: a.x, v: a.y }, { u: b.x, v: b.y }]; }
    return f;
  };
  function pose() {
    const parts = bodies.slice(0, fig).sort((x, y) => x.oi - y.oi).map((B) => {
      const pts = B.idx.map((i) => ({ u: P[i].x, v: P[i].y }));
      if (B.kind === 'chain') {
        const segs = B.groups.map((g) => g.idx.map((i) => ({ u: P[i].x, v: P[i].y })));
        return { id: B.id, type: B.type, kind: 'chain', pts, segs, broken: B.broken, stress: B.stress, ...(B.frozen ? { fall: 1 } : {}), ...(fam ? { warn: B.broken ? 0 : Math.max(warnOf(B.gw), ...B.groups.map((g) => warnOf(g.gw))), ...(B.sup ? { sup: B.sup } : {}) } : {}) };
      }
      const a = P[B.idx[0]], b = P[B.idx[1]], n = B.idx.length; let cx = 0, cy = 0; for (const i of B.idx) { cx += P[i].x; cy += P[i].y; }
      let ls = 0; for (const l of links) if (!l.broken && (bodies[l.a] === B || (l.b >= 0 && bodies[l.b] === B))) ls = Math.max(ls, l.stress || 0);   // R45: stive deler viser belastningen i leddene sine
      return { id: B.id, type: B.type, kind: 'rect', u: cx / n, v: cy / n, rot: Math.atan2(b.y - a.y, b.x - a.x), pts, broken: B.shattered, stress: Math.max(ls, B.ccap ? Math.min(1.5, Math.max(0, (B.cf / B.ccap - 0.25) / 0.75)) : 0) };   // knusing vises først fra en fjerdedel av grensen (egenvekten alene gir ingen farge)
    });
    return {
      parts, figure: figOf(V0), ...(veh.length > 1 ? { figures: veh.filter((V) => V.live).map(figOf) } : {}),
      links: links.filter((l) => !l.hidden).sort((x, y) => x.oi - y.oi).map((l) => ({ id: l.id, kind: l.kind, broken: l.broken, stress: l.stress || 0, ...(fam ? { warn: l.broken ? 0 : warnOf(l.gw) } : {}), a: { u: P[l.pa].x, v: P[l.pa].y }, b: { u: P[l.pb].x, v: P[l.pb].y }, len: l.kind === 'rope' || l.kind === 'band' || l.kind === 'spring' || l.kind === 'pulley' ? l.cons[0].rest : 0, ...(l.path ? (() => { const path = l.path.map((q) => { const p = pathPt(q); return { u: p.x, v: p.y }; }); return { path, ...(l.winch ? { winch: l.winch } : {}), a: path[0], w: path[1], b: path[path.length - 1] }; })() : {}), ...(l.pw !== undefined ? { w: { u: P[l.pw].x, v: P[l.pw].y } } : {}) })),
    };
  }
  const drain = () => events.splice(0, events.length);
  // R247: gulvdelene som er styrket av støtte: [{ id, n, k }] (tom i Ingeniør)
  const supports = () => bodies.filter((b) => b.sup).sort((x, y) => x.oi - y.oi).map((b) => ({ id: b.id, n: b.sup, k: b.supK }));
  // R470: tiny vises stående like før broen til den usynlige gangen på hylla er unnagjort, og stopper like etter den. ff() = sann mens det skjer (build.js spoler da). Brudd: ingen spoling, så alt som skjer med broen, ses i vanlig fart
  const on = !!SH && veh.length === 1 && !opts.leap, cu = (u) => Math.max(SH.start.u, Math.min(SH.goal.u, u)), off = (u) => u < SH.start.u || u > SH.goal.u;
  const FS = on ? { get x() { return cu(F.x); }, get y() { return F.y; }, get vx() { return off(F.x) ? 0 : F.vx; }, get vy() { return F.vy; } } : F;
  const ff = () => on && state.state === 'run' && off(F.x) && !state.hoist?.on && !bodies.some((b) => b.broken);
  const poseS = on ? () => { const p = pose(), f = p.figure; if (f && off(f.u)) { const d = cu(f.u) - f.u; f.u += d; f.vx = 0; for (const w of f.wheels || []) w.u += d; } return p; } : pose;
  return { step, pose: poseS, ff, drain, state, figure: FS, vehicles: veh.length, fam: !!fam, bro: !!bridge && !bridge.free, falling: () => bodies.filter((b) => b.frozen).sort((x, y) => x.oi - y.oi).map((b) => b.id), supports, get t() { return state.t; }, breaks: () => bodies.filter((b) => b.broken).sort((x, y) => x.oi - y.oi).map((b) => b.id), axial: () => bodies.filter((b) => b.kind === 'chain').sort((x, y) => x.oi - y.oi).map((b) => ({ id: b.id, type: b.type, nc: b.nc, nt: b.nt, pcr: b.pcr, tcap: b.tcap, ccap: b.ccapC, broken: b.broken, mode: b.mode || null })), members: () => members.map((bi) => bodies[bi].id), runs: () => runs.map((R) => ({ id: R.id, L: +R.L.toFixed(3), cap: R.cap, rmax: +R.rmax.toFixed(4), n: R.rods.length })), moments: () => bodies.filter((b) => b.kind === 'chain').sort((x, y) => x.oi - y.oi).map((b) => ({ id: b.id, m: Math.max(...b.groups.map((g) => g.mf)), cap: b.mcap, comp: b.comp })) };
}

// R26: hvor delene kommer til å ligge når de har satt seg (klosser faller ned på hverandre, løftes opp av underlaget): brukes når bygget flyttes ut i verdenen.
// Planker settes rett (nedbøyningen er bare visuell i verden). Samme fast tidssteg, så samme bygg gir alltid samme resultat.
export function settledPlaced(def, opts = {}) { return createSettler(def, opts).result(); }
// R334: samme beregning i biter. settledPlaced kjører 1,5 s fysikk på én gang (~90 ms i ett bilde på telefon da bygget ble satt ut i verdenen etter PRØV);
// createSettler lar byggeskjermen ta noen steg per bilde mens PRØV går, så resultatet er klart når broen holder. Samme steg i samme rekkefølge, så resultatet er nøyaktig det samme.
export function createSettler(def, opts = {}) {
  const sim = createSim(def, { ...opts, hold: true }), n = Math.round((opts.secs ?? 1.5) / DT); let i = 0, out = null;
  const done = () => i >= n || sim.state.state !== 'run';
  const step = (k = 1) => { for (let j = 0; j < k && !done(); j++, i++) sim.step(); return done(); };
  const result = () => { if (!out) { while (!done()) { sim.step(); i++; } out = settledOut(def, sim); } return out; };
  return { step, result, get done() { return done(); }, get steps() { return i; }, n };
}
function settledOut(def, sim) {
  const by = new Map(sim.pose().parts.map((p) => [p.id, p]));
  return def.placed.map((d) => {
    const p = by.get(d.id); if (!p) return { ...d };
    if (p.kind === 'rect') return { id: d.id, type: d.type, u: p.u, v: p.v, rot: p.rot };
    const a = p.pts[0], b = p.pts[p.pts.length - 1];       // rett linje mellom endene (der planken hviler); synlig nedbøyning faker vi bare
    return { id: d.id, type: d.type, u: (a.u + b.u) / 2, v: (a.v + b.v) / 2, rot: Math.atan2(b.v - a.v, b.u - a.u) };
  });
}

// kjør en hel prøve uten visning (tester og bevis). Returnerer { result: 'won'|'lost', reason, t, breaks: [{id,u,v}], linkBreaks }
export function runSim(def, opts = {}) { const g = runSimGen(def, opts); let r = g.next(); while (!r.done) r = g.next(); return r.value; }
export function* runSimGen(def, opts = {}) {   // R455: ett fysikksteg per yield, så rommet kan regne i små biter
  const sim = createSim(def, opts), breaks = [], linkBreaks = [], warns = [], held = [], broBreaks = [], broFalls = []; const maxT = opts.maxT ?? MAX_T / (walkOf(def, opts)?.k || 1);
  while (sim.state.state === 'run' && sim.t < maxT + 0.001) {
    sim.step(); yield;
    for (const e of sim.drain()) { if (e.type === 'break') breaks.push({ id: e.id, u: e.u, v: e.v, t: e.t, ...(e.mode ? { mode: e.mode } : {}) }); else if (e.type === 'linkbreak') linkBreaks.push({ id: e.id, kind: e.kind, u: e.u, v: e.v, t: e.t }); else if (e.type === 'warn') warns.push({ id: e.id, kind: e.kind, t: e.t, r: e.r }); else if (e.type === 'brobrudd') broBreaks.push({ id: e.id, kind: e.kind, n: e.n, t: e.t, r: e.r }); else if (e.type === 'brofall') broFalls.push({ ids: e.ids, n: e.n, t: e.t }); else if (e.type === 'held') held.push({ id: e.id, kind: e.kind, t: e.t, secs: e.secs, peak: e.peak }); }
  }
  return { load: isLoad(opts.load) ? opts.load : DEFAULT_LOAD, result: sim.state.state === 'won' ? 'won' : 'lost', reason: sim.state.reason, t: +sim.t.toFixed(3), breaks, linkBreaks, figure: { u: sim.figure.x, v: sim.figure.y }, ...(opts.fam ? { warns, held, supports: sim.supports() } : {}), ...(opts.bridge ? { broBreaks, broFalls, falling: sim.falling() } : {}) };
}

// ---------- R123: to-lags bygg («2,5D», dobbel bro) og sidekraft ----------
// Forenkling (docs/BYGGING_RUNDE2.md §4A): hvert plan har den vanlige 2D-fysikken for seg (lasten ligger på planet den kjører på, og de to planene er like, så én simulering gjelder begge: lasten kjører i to baner side om side).
// Sidekraften (vind) er en egen, enkel stivhetsmodell oppå: ingen 3D-fysikk, bare tall som vokser jevnt og kan telles på:
//  - vinden W(t) vokser lineært fra 0 til `wind` fra SETTLE over SIDE.ramp sekunder
//  - et enkelt plan tåler SIDE.plane. Uten tverrstag (eller når alle er røket) står hvert plan alene mot hele vinden: W > SIDE.plane velter bygget (tap, grunn 'wind')
//  - med tverrstag deler planene vinden (W/2 hver) og tverrstagene bærer momentet: kraft per levende stag f = W · SIDE.hk / (d · antall levende). Et stag ryker når f > kapasiteten (SIDE.cap, diagonaler SIDE.diag ganger så sterke,
//    en fast, liten forskjell per stag så de ikke ryker i samme steg) i SIDE.steps steg på rad; da faller lasten på de gjenværende (de røyker en og en)
//  - to plan tåler til sammen 2 · SIDE.plane (W over det velter også med hele tverrstag)
// Alt er deterministisk (ingen tilfeldighet, bare tid og tall) og bruker ingen ekstra simulering: tiden per prøve er den samme som for ett plan (planene er like), pluss noen få tall per steg.
export const SIDE = { plane: 1.0, hk: 1.2, cap: 0.45, diag: 1.3, ramp: 2, steps: 3 };
export const windAt = (wind, t) => (wind > 0 ? wind * Math.min(1, Math.max(0, (t - SETTLE) / SIDE.ramp)) : 0);
// ett steg av sidekraft-modellen. S = tilstand { braces: [{ id, cap, over, broken }] } (lages av sideState). Returnerer { f, alive, lost } og hendelser i ev.
export function sideState(layers) {
  return { n: layers?.n || 1, d: layers?.d || 1, braces: (layers?.braces || []).map((b, i) => ({ id: b.id, cap: SIDE.cap * (b.diag ? SIDE.diag : 1) * (1 + 0.04 * (i % 5)), over: 0, broken: false })), lost: false, f: 0, W: 0 };
}
export function sideStep(S, W, t, ev) {
  S.W = W; if (S.lost || W <= 0) return S;
  const alive = S.braces.filter((b) => !b.broken), layered = S.n >= 2;
  if (layered && alive.length) {
    S.f = W * SIDE.hk / (S.d * alive.length);
    for (const b of alive) { b.over = S.f > b.cap ? b.over + 1 : 0; if (b.over >= SIDE.steps) { b.broken = true; ev.push({ type: 'bracebreak', id: b.id, t }); } }   // et stag om gangen går av hvert steg de er over grensen (de svakeste først fordi cap er litt ulik)
  } else S.f = 0;
  const left = S.braces.filter((b) => !b.broken).length;
  if (W > (layered && left ? S.n * SIDE.plane : SIDE.plane)) S.lost = true;
  return S;
}
// createSim med to-lags bygg og/eller sidekraft. def.layers = { n: 2, d, braces: [{ id, diag }] } (grid_25d.layersOf); opts.wind = sidekraft ved slutten av oppbyggingen (0 = ingen).
// Uten layers og uten vind er dette nøyaktig createSim. Grensesnittet er det samme (step, pose, drain, state, figure, t, breaks, axial), pluss `side` (tilstand) og pose().lanes.
export function createSim2(def, opts = {}) {
  const wind = Number.isFinite(opts.wind) && opts.wind > 0 ? opts.wind : 0, layers = def.layers || null;
  if (!wind && !layers) return createSim(def, opts);
  const { layers: _l, ...plain } = def; void _l;
  const A = createSim(plain, opts), S = sideState(layers), ev = [];
  const step = () => {
    if (A.state.state !== 'run') return A.state;
    A.step(); if (A.state.state !== 'run' || A.t < SETTLE) return A.state;
    sideStep(S, windAt(wind, A.t), A.t, ev);
    if (S.lost && A.state.state === 'run') { A.state.state = 'lost'; A.state.reason = 'wind'; ev.push({ type: 'lose', why: 'wind', u: A.figure.x, v: A.figure.y }); }
    return A.state;
  };
  const drain = () => { const a = A.drain(); return ev.length ? [...a, ...ev.splice(0, ev.length)] : a; };
  const pose = () => { const p = A.pose(); p.lanes = layers ? 2 : 1; p.side = { W: S.W, f: S.f, braces: S.braces.map((b) => ({ id: b.id, broken: b.broken })) }; return p; };
  return { ...A, step, drain, pose, side: S, get t() { return A.t; }, wind, layers };
}
// som runSim, men med createSim2 (to-lags bygg og/eller vind)
export function runSim2(def, opts = {}) {
  const sim = createSim2(def, opts), breaks = [], linkBreaks = [], braceBreaks = []; const maxT = opts.maxT ?? MAX_T;
  while (sim.state.state === 'run' && sim.t < maxT + 0.001) {
    sim.step();
    for (const e of sim.drain()) { if (e.type === 'break') breaks.push({ id: e.id, u: e.u, v: e.v, t: e.t, ...(e.mode ? { mode: e.mode } : {}) }); else if (e.type === 'linkbreak') linkBreaks.push({ id: e.id, kind: e.kind, u: e.u, v: e.v, t: e.t }); else if (e.type === 'bracebreak') braceBreaks.push({ id: e.id, t: e.t }); }
  }
  return { load: isLoad(opts.load) ? opts.load : DEFAULT_LOAD, result: sim.state.state === 'won' ? 'won' : 'lost', reason: sim.state.reason, t: +sim.t.toFixed(3), breaks, linkBreaks, braceBreaks, figure: { u: sim.figure.x, v: sim.figure.y } };
}
