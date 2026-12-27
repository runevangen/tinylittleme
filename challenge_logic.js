// R409 (fra Rune, etappe 2, punkt 13): «Klarer du bedre?» sender en lenke til samme gap med resultatet å slå. Ren logikk (test_challenge.mjs).
// Lenken inneholder bare brettet, stedet og tre tall (kostnad, største ekstrasekk, antall staver): ingen navn, ingen kode og ikke selve broen, så løsningen røpes ikke.
export const CHQ = 'slaa';
const int = (x, lo, hi) => { const n = Math.round(+x); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
export const chCode = (r) => { const c = int(r?.cost, 1, 999), s = int(r?.sack ?? 0, 0, 3), n = int(r?.rods ?? 0, 0, 200); return c === null || s === null || n === null ? '' : `${c}-${s}-${n}`; };
// tekst fra en lenke er data: bare tre tall slipper gjennom
export function chParse(v, site) { const m = /^(\d{1,3})-([0-3])-(\d{1,3})$/.exec(String(v || '')); if (!m || !/^[\w-]{1,40}$/.test(site || '')) return null; const cost = int(m[1], 1, 999); return cost === null ? null : { site, cost, sack: +m[2], rods: Math.min(200, +m[3]) }; }
export function chUrl(base, { levelId, site, lab }, r) { const c = chCode(r); if (!c) return ''; return `${String(base).split(/[?#]/)[0]}?level=${encodeURIComponent(levelId)}${lab ? '&skole=1' : ''}&sted=${encodeURIComponent(site)}&${CHQ}=${c}`; }
// billigst vinner; koster de likt, vinner den som bar størst sekk
export function chJudge(ch, me) { if (!ch || !me || !(me.cost > 0)) return null; const s = me.sack || 0; if (me.cost !== ch.cost) return me.cost < ch.cost ? 'win' : 'lose'; return s === ch.sack ? 'tie' : s > ch.sack ? 'win' : 'pack'; }
