// R126: finner runde 2-terskler («bygg billigst», «bygg lettest») og et bevisbygg for hvert rutenett-sted med veilinje, ved å minimere et fagverk med den ekte fysikken (build_phys.js).
// Bruk: node tools/make_stars2.mjs   (skriver stars2_data.js). Kjør på nytt hvis et sted, en last eller fysikken endres; test_stars2.mjs sjekker at dataene fortsatt holder.
import fs from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath } from 'node:url';
const R = fileURLToPath(new URL('../', import.meta.url));
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify('file://' + R + 'lib/three.module.min.js')},shortCircuit:true}; return n(s,c); }`));
const BL = await import(R + 'build_logic.js'), G = await import(R + 'grid_logic.js'), BP = await import(R + 'build_phys.js'), GS = await import(R + 'grid_stage.js'), EX = await import(R + 'grid_example.js'), GP = await import(R + 'grid_play.js'), R2 = await import(R + 'stars2_logic.js');
const rd = (f) => JSON.parse(fs.readFileSync(R + f, 'utf8'));
const sources = [['levels/bygglab.level.json', null], ['levels/badebro.level.json', null], ...['barnerom2', 'kjokken2', 'leke', 'stue', 'verksted', 'bro2', 'kjokkenbro2'].map((id) => [`levels/${id}.level.json`, null])];   // R142: også de påkrevde byggestedene i Nivå 5–9
const mkB = (site) => { const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); return B; };
const tryB = (site, spec) => { const B = mkB(site), r = GP.applySpec(B, spec); return r.ok ? B : null; };
const F = await import(R + 'build_family.js');
// R309: i Byggeskolen kjøres prøven i Familie med stiv fysikk og gangfart (slik spillet gjør), så bevisbyggene må vinne både i Ingeniør og der (med Familie-lasten), ellers er stjernen ikke mulig i spillet
const famSt = (site) => (F.famOn(site) ? GS.stageIn(GS.stageOf(site), true) : null);
const wins = (site, st, spec) => { const B = tryB(site, spec); if (!B) return false; const d = G.simDefAuto(B).def, fs2 = famSt(site);
  if (site.grid?.road?.col) return [...st.loads].sort((a, b) => (b === 'car') - (a === 'car')) /* bilen er tyngst: stopper tidligst, samme svar */.every((l) => BP.runSim(d, { load: l, massK: st.massK, ...F.famOpts(site), walk: true }).result === 'won' && BP.runSim(d, { load: l, massK: st.massK, ...F.famOpts(site) }).result === 'won');   // R451: lik styrke: bare standardfysikken. R452: i gangfart og i vanlig fart (test_walk.mjs)
  return st.loads.every((l) => BP.runSim(d, { load: l, massK: st.massK }).result === 'won') && (!fs2 || fs2.loads.every((l) => [F.famOpts(site), F.famOptsOf('familie')].every((o) => [false, true].every((w) => BP.runSim(d, { load: l, massK: fs2.massK, ...o, ...(w ? { walk: true } : {}) }).result === 'won'))   /* R407: i både Bro og Familie */)) && B; };
// spesifikasjon uten foreldreløse knuter (indeks 0 og 1 er ankrene)
let NA = 2;   // antall ankre på stedet (R297: noen steder har fire, f.eks. lab10)
function clean(spec) {
  const used = new Set(); for (const [a, b] of spec.rods) { used.add(a); used.add(b); }
  const map = new Map(Array.from({ length: NA }, (_, i) => [i, i])); const nodes = []; spec.nodes.forEach((n, i) => { if (used.has(i + NA)) { map.set(i + NA, nodes.length + NA); nodes.push(n); } });
  return { nodes, rods: spec.rods.map(([a, b, m]) => [map.get(a), map.get(b), m]) };
}
function pratt(site, rows, mat) {
  const sp = EX.exampleSpec(site, { rows }); if (!sp) return null; const N = sp.N, idx = new Map([['d0', 0], [`d${N}`, 1]]), nodes = [];
  for (let i = 1; i < N; i++) { idx.set(`d${i}`, 2 + nodes.length); nodes.push([sp.cols[i].u, sp.cols[0].v]); }
  for (const [k, u, v] of sp.nodes) { idx.set(k, 2 + nodes.length); nodes.push([u, v]); }
  const bottom = []; for (let i = 0; i < N; i++) bottom.push([`d${i}`, `d${i + 1}`]);   // underbanen (veien): i eksempelet er den dekket, her er den staver
  return { nodes, rods: [...bottom, ...sp.rods].map(([a, b]) => [idx.get(a), idx.get(b), mat]) };
}
// grådig: prøv å fjerne en stav eller bytte materiale (steel -> wood -> rope), behold hvis den fortsatt vinner med alle laster og målet blir bedre
function minimise(site, st, start, score, keep) {
  let cur = clean(start), curS = score(cur), improved = true;
  while (improved) {
    improved = false; const tries = [];
    cur.rods.forEach((r, i) => { tries.push(clean({ nodes: cur.nodes, rods: cur.rods.filter((_, j) => j !== i) })); for (const m of ['wood', 'rope']) if (r[2] !== m && !(r[2] === 'wood' && m === 'steel')) { const rods = cur.rods.map((x, j) => (j === i ? [x[0], x[1], m] : x)); tries.push({ nodes: cur.nodes, rods }); } });
    tries.sort((a, b) => score(a) - score(b));
    for (const t of tries) { if (score(t) >= curS) break; if (keep && !keep(t)) continue; if (wins(site, st, t)) { cur = t; curS = score(t); improved = true; break; } }
  }
  return cur;
}
// R309: STARS2_ONLY=bygglab (kommaliste med nivå-id) regner bare de nivåene på nytt og beholder resten av stars2_data.js som det er
const only = (process.env.STARS2_ONLY || '').split(',').filter(Boolean);
const prev = only.length ? await import(R + 'stars2_data.js') : null, out = only.length ? { ...prev.STARS2_DATA } : {}, skip = only.length ? { ...(prev.STARS2_SKIP || {}) } : {};
// R407: STARS2_SITES=lab6,lab7 sammen med STARS2_PART=<fil> regner bare de stedene og skriver en del; STARS2_MERGE=<fil,fil> setter delene sammen (flere kan da kjøre samtidig)
const onlySites = (process.env.STARS2_SITES || '').split(',').filter(Boolean), merge = (process.env.STARS2_MERGE || '').split(',').filter(Boolean);
for (const f of merge) { const p = JSON.parse(fs.readFileSync(f, 'utf8')); for (const id of [...Object.keys(p.out), ...Object.keys(p.skip)]) { delete out[id]; delete skip[id]; } Object.assign(out, p.out); Object.assign(skip, p.skip); }
// R312: steder med oppdrag som ikke får runde 2 skal ha en grunn (står i stars2_data.js som STARS2_SKIP og i docs/NIVAER.md); test_stars2.mjs krever data eller grunn for hvert sted
const NO_DECK = { trapp: 'Trapp: ankrene står i ulik høyde (opp til en kant), så det finnes ingen veilinje å måle billigst/lettest eller legge smulen på; to staver er allerede minste bygg',
  vippe: 'Vippe: ankrene står i ulik høyde (skrå vei opp), så det finnes ingen veilinje; to staver opp til kanten er allerede minste bygg',
  taarn: 'Opp til tårnet: målet ligger høyere (skrå vei opp), så det finnes ingen veilinje å måle billigst/lettest eller legge smulen på',
  skraa: 'Skrått: ankrene står i ulik høyde (skrå vei opp), så det finnes ingen veilinje; oppdraget er selv en sparerunde (maks tre staver)' };
const noDeckWhy = (site) => NO_DECK[site.lab?.key || site.grid?.idea] || 'ingen veilinje (ankrene står i ulik høyde), så billigst/lettest og smulen kan ikke måles';
const skipIt = (file, site, why) => { skip[site.id] = { level: file.match(/levels\/(.+)\.level\.json/)[1], why }; console.log(site.id, 'unntak:', why); };
for (const [file] of sources) {
  if (only.length && !only.includes(file.match(/levels\/(.+)\.level\.json/)[1])) continue;
  const L = rd(file);
  for (const site of L.build.sites) {
    if (merge.length || (onlySites.length && !onlySites.includes(site.id))) continue; const st = GS.stageOf(site); if (!st) continue; if (!G.deckPoints(site)) { skipIt(file, site, noDeckWhy(site)); continue; } NA = site.grid?.anchors?.length || 2;
    if (st.wind) { skipIt(file, site, 'vind: bare dobbel bro tåler den, og runde 2 måler ikke dobbel bro'); continue; }
    let start = null; for (const rows of [1, 2]) { const sp = pratt(site, rows, !site.grid?.mats || site.grid.mats.includes('steel') ? 'steel' : 'wood'); if (sp && wins(site, st, sp)) { start = sp; break; } } if (!start && site.ref?.grid) start = site.ref.grid.rods.some(() => true) ? site.ref.grid : null;
    const own = site.grid?.solution && wins(site, st, site.grid.solution) ? site.grid.solution : null;   // R246: stedets egen løsning (data) er også en startbro: en liten kongestolpe er ofte billigere enn minimert Pratt
    if (!start && own) start = own;
    if (!start || !wins(site, st, start)) { skipIt(file, site, 'ingen startbro som består alle lastene (verken Pratt, ref eller stedets fasit)'); continue; }
    const sc = (k) => (s) => { const B = tryB(site, s); if (!B) return 1e9; const x = R2.measure(B.placed, B.links); return k === 'cost' ? x.cost * 1000 + x.weight * 10 + x.parts : x.weight * 1000 + x.cost * 10 + x.parts; };
    const starts = own && process.env.STARS2_OWN ? [own] /* R452: store spenn (STARS2_OWN=1): bare fra fasiten, ellers tar søket over 25 minutter */ : own && own !== start ? [start, own] : [start], pick = (k) => starts.map((x) => minimise(site, st, x, sc(k))).sort((a, b) => sc(k)(a) - sc(k)(b))[0];
    const cheap = pick('cost'), inBudget = (t) => { const B = tryB(site, t); return !!B && R2.measure(B.placed, B.links).cost <= st.budget; };
    const light0 = pick('weight'), light = inBudget(light0) || !inBudget(cheap) ? light0 : minimise(site, st, cheap, sc('weight'), inBudget);   // R246: det letteste bygget skal også være innenfor budsjettet (ellers teller det ikke som bestått)
    const bonus = R2.bonusPoint(site), bn = bonus ? (s) => { const B = tryB(site, s); return !!B && R2.bonusHit(bonus, B.placed, B.links); } : null;
    let withBonus = null; const bs = starts.find((x) => bonus && bn(x)); if (bs) withBonus = minimise(site, st, bs, sc('cost'), bn);
    if (withBonus && !tryB(site, withBonus)) withBonus = null;   // R297: et minimert smulebygg som ikke lar seg legge (sjelden) teller ikke
    if (withBonus) { const bb = tryB(site, withBonus), c = R2.measure(bb.placed, bb.links).cost; if (c > st.budget) { console.log(site.id, `smulen koster for mye (${c} av ${st.budget}): ingen smule på dette stedet`); withBonus = null; } }
    const mc = R2.measure(tryB(site, cheap).placed, tryB(site, cheap).links), ml = R2.measure(tryB(site, light).placed, tryB(site, light).links);
    const key = site.lab?.key ? site.id : site.id;
    delete skip[site.id]; out[key] = { level: file.match(/levels\/(.+)\.level\.json/)[1], cheap: mc.cost, light: Math.ceil(ml.weight * 100 - 1e-9) / 100, bonus: withBonus ? bonus : null, refCheap: cheap, refLight: light, refBonus: withBonus };
    console.log(site.id, 'billigst', mc.cost, 'lettest', ml.weight.toFixed(2), 'bonus', bonus ? JSON.stringify(bonus) : '-', withBonus ? 'bevist' : 'ikke bevist');
  }
}
if (merge.length || only.length) { const live = new Set(sources.flatMap(([f]) => rd(f).build.sites.map((s) => s.id))); for (const o of [out, skip]) for (const k of Object.keys(o)) if (!live.has(k)) delete o[k]; }   // R428: steder som ikke finnes lenger ryddes bort
const sortK = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })));
if (process.env.STARS2_PART) { const w = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => onlySites.includes(k))); fs.writeFileSync(process.env.STARS2_PART, JSON.stringify({ out: w(out), skip: w(skip) })); process.exit(0); }
if (merge.length) for (const o of [out, skip]) { const q = sortK(o); for (const k of Object.keys(o)) delete o[k]; Object.assign(o, q); }
const body = '// R126: generert av tools/make_stars2.mjs (ikke rediger for hånd). Terskler for runde 2-stjerner og bevisbygg (applySpec-format: 0 og 1 = ankrene, 2.. = nodes) per byggested.\n'
  + 'export const STARS2_DATA = ' + JSON.stringify(out, null, 1).replace(/\n\s+/g, ' ') + ';\n'
  + '// R312: steder med oppdrag uten runde 2, med grunnen (også i docs/NIVAER.md). test_stars2.mjs krever at hvert sted står her eller i STARS2_DATA.\n'
  + 'export const STARS2_SKIP = ' + JSON.stringify(skip, null, 1).replace(/\n\s+/g, ' ') + ';\n';
fs.writeFileSync(R + 'stars2_data.js', body); console.log('skrev stars2_data.js:', Object.keys(out).join(', '), '| unntak:', Object.keys(skip).join(', ') || '-');
