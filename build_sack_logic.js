// R277: figuren med sekk som vokser. Ren logikk (ingen DOM, ingen three.js, kjøres i node: test_sack.mjs).
// Lasten i byggeskjermen tegnes som figuren med en sekk på ryggen; sekken er vekten (større sekk = tyngre last).
// Etter en bestått prøve kommer figuren igjen av seg selv med større sekk, til broen ryker eller største sekk er båret over.
// Ekstrarundene endrer ikke stjerner, budsjett eller rekorder: de gir et eget sekk-merke per sted (lagres i tlm.sack).
// Fysikken er den samme som før: en større sekk er bare massK ganger tyngre last (build_phys.js, opts.massK).
export const SACK = { key: 'tlm.sack', k: [1, 2, 5, 12], max: 3, grow: [1, 1.8, 3, 5], maxSize: 6, oldMax: 5 };   // R319 (fra Rune): tre runder (STOR, KJEMPE, MONSTER), samme toppvekt ×12 som før; oldMax: lagrede rekorder fra fem-trinnsstigen   // trinn 0 = stedets egen last; 1–5 = større sekker (vekt ganger k). R291: grow = hvor mye større sekken tegnes per trinn (variant B)
export const sackK = (lv) => SACK.k[Math.max(0, Math.min(SACK.max, Math.round(+lv) || 0))];
// hvor stor sekken tegnes i forhold til figurens kropp (1 = vanlig sekk): grunnstørrelsen følger lasten uten trinnets ekstravekt (logaritmen av vekten, 0,8–1,2),
// og R291: hvert trinn ganger med SACK.grow (VANLIG 1, STOR 1,8, KJEMPE 3, MONSTER 5), så MONSTER-sekken blir en kjempesekk. Vekten i fysikken er uendret.
export const sackSize = (mass, lv = 0) => { const L = Math.max(0, Math.min(SACK.max, Math.round(+lv) || 0)), m = (Number.isFinite(+mass) && +mass > 0 ? +mass : 1) / SACK.k[L], base = Math.max(0.8, Math.min(1.2, 0.7 + 0.3 * Math.log2(1 + m))), g = SACK.grow[L]; return +Math.min(SACK.maxSize, base * g).toFixed(3); };
// skal en ekstrarunde starte etter en ferdig runde? on = valget, lv = trinnet som nettopp ble kjørt (0 = stedets prøve),
// won = lasten kom over, solved = stedet er bestått (alle laster), over = over budsjett, replay = avspilling, grid = rutenett-bygg
export function sackNext({ on, lv = 0, won, solved, over, replay, grid }) {
  if (!on || !won || replay || !grid) return null;
  if (lv === 0 && (!solved || over)) return null;
  return lv < SACK.max ? lv + 1 : null;
}
// R405 (fra Rune): etter en bestått runde stopper prøven med «Bestått», og spilleren velger selv TYNGRE SEKK. ask = valget, nx = trinnet sackNext gir.
// Sann = stopp og tilby knappen (offer = nx); usann = neste runde starter av seg selv (som før).
export const sackAsks = (ask, nx) => !!ask && Number.isFinite(nx);
// resultatet av en stige: best = største ekstrasekk broen bar (0–3), broke = røk på neste, full = bar den største
export const sackResult = (lv, won) => { const best = Math.max(0, won ? lv : lv - 1); return { best, broke: !won, full: best >= SACK.max }; };
// lagring: { stedId: trinn }. Bare kjente trinn, og bare det beste beholdes.
export function cleanSack(o) { const out = {}; if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { const n = Math.round(+v); if (typeof k === 'string' && k && n >= 1 && n <= SACK.oldMax) out[k] = Math.min(SACK.max, n); /* R319: gamle rekorder 4–5 blir 3 */ } return out; }
export function saveSack(store, siteId, best) {
  const all = cleanSack(store.get(SACK.key, {})), was = all[siteId] || 0; if (!siteId || best <= was) return { best: was, isNew: false };
  all[siteId] = Math.min(SACK.max, best); store.set(SACK.key, all); return { best: all[siteId], isNew: true };
}
// R373 (fra Rune): Tiny falt i en bonusrunde, men skjermen sa bare «Klarte det!». Teksten sier nå først hva som skjedde i bonusrunden, så at broen er bestått.
// d = sack.done { best, tried, broke, full, brk }, T = oversetter, name = (trinn) => sekkens navn, what/where = delen som røk (alt oversatt)
export function sackFellText(T, d, { name, what = '', where = '' } = {}) {
  if (!d || !d.broke) return '';
  const a = d.brk && what ? T('sack.fellWhat', { name: name(d.tried), what, where }) : T('sack.fell', { name: name(d.tried) });
  return a + (d.brk?.truss ? ' ' + T('sack.inTruss') : '') + (d.brk?.how ? ' ' + T('sack.how.' + d.brk.how) : '') + ' ' + (d.best ? T('sack.stillPass', { best: name(d.best) }) : T('sack.stillPass0'));
}
export const sackBonus = (d) => (d ? { n: Math.max(0, Math.min(SACK.max, d.best | 0)), of: SACK.max } : null);   // linja på resultatkortet
export const sackBest = (store, siteId) => cleanSack(store.get(SACK.key, {}))[siteId] || 0;
export const sackPips = (n) => '🎒'.repeat(Math.max(0, Math.min(SACK.max, n | 0)));
// R287 (fra Rune): hvor broen røk i sekk-stigen. brk = første brudd i runden { kind, id, u, v }, anchors = stedets to hovedankre [{u,v}], partType = typen til delen (f.eks. 'rod_steel_350').
// Gir { part: 'rod' | 'joint', mat, where: 'left' | 'right' | 'mid', u, v } eller null. «Ved et feste» = innenfor near (enheter) fra et anker.
export const SACK_WHERE = { near: 1.2 };
export const SACK_HOW = ['tear', 'crush', 'buckle', 'run'];   // R335
export function sackBreakInfo(brk, anchors, partType) {
  if (!brk || !Number.isFinite(brk.u) || !Array.isArray(anchors) || anchors.length < 2) return null;
  const [a, b] = [...anchors].sort((p, q) => p.u - q.u), joint = ['hinge', 'tape', 'rope', 'band', 'spring', 'pulley', 'pivot'].includes(brk.kind);
  const m = /^rod_([a-z]+)_/.exec(partType || ''), where = Math.abs(brk.u - a.u) <= SACK_WHERE.near ? 'left' : Math.abs(brk.u - b.u) <= SACK_WHERE.near ? 'right' : 'mid';
  const part = joint || !m ? 'joint' : 'rod', how = part === 'rod' && SACK_HOW.includes(brk.kind) ? brk.kind : null;   // R335: hvorfor den røk (strekk, knusing, knekk, rett rad som bøyde seg) og om staven satt i et fagverk
  return { part, mat: m && !joint ? m[1] : null, where, u: brk.u, v: brk.v, ...(how ? { how } : {}), ...(part === 'rod' && brk.member ? { truss: true } : {}) };
}
