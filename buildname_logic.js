// R241: brunavn og stedsnummer på byggeskjermen («8/15 Materialer»), så Rune og testerne lett kan melde feil og endringer på en bestemt bro.
// Ren logikk (ingen DOM; testes i node: test_buildname.mjs). Delt av Brobygger og Byggeskolen (R101): build.js leser det og gir teksten til
// toppraden (buildux_view / buildux_classic_view), ⚑-boksen (forhåndsutfylt «Gjelder: …») og testrapporten (linja «Bro: …»).
export const NAME = { maxLen: 64 };   // lengste navn som tas med i meldingen (lange oppdragsnavn kortes ned). R314: toppraden (stående) bryter navnet over to linjer mellom ordene, aldri midt i et ord

const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
// «8/15 Materialer»; uten nummer (eller bare ett sted) bare navnet; uten navn bare nummeret
export function siteTag(n, of, name) {
  const nm = clean(name), num = n > 0 && of > 1 ? `${n}/${of}` : '';   // R314: «1/1» (brett med ett sted) vises ikke, så navnet får plassen
  return [num, nm].filter(Boolean).join(' ');
}
// R314: kort ned til max tegn (med …) ved et ordskifte, aldri midt i et ord (bare et enkelt ord lengre enn halve plassen kuttes)
export function cutWords(s, max) {
  const t = clean(s); if (t.length <= max) return t;
  const cut = t.slice(0, max - 1), sp = cut.lastIndexOf(' ');
  return (sp >= max / 2 ? cut.slice(0, sp).replace(/[\s·,(]+$/, '') : cut) + '…';
}
// info: { n, of, name, id }  (id = stedets id, f.eks. lab8 eller bro1). Gir kortversjonen som vises og den lange som står i rapporten.
export function nameInfo({ n = 0, of = 0, name = '', id = '', levelId = '' } = {}) {
  const tag = siteTag(n, of, name), nm = clean(name);
  const short = cutWords(tag, NAME.maxLen);
  return { tag, short, id: clean(id), levelId: clean(levelId), line: `${[clean(levelId), clean(id)].filter(Boolean).join('/')}${tag ? ' · ' + tag : ''}`.replace(/^ · /, ''), name: nm };
}
// teksten som settes i ⚑-boksen: «Gjelder: 8/15 Materialer · » (T gir «Gjelder: {tag} · »)
export const prefillText = (T, info) => (info && info.short ? T('bn.about', { tag: info.short }) : '');
// ⚑-boksen: bare forhåndsutfyllingen igjen, uten at brukeren har skrevet noe, regnes som tom tekst
export const userText = (value, prefill) => { const v = clean(value), p = clean(prefill); return p && (v === p || v === p.replace(/[·\s]+$/, '')) ? '' : String(value == null ? '' : value).trim(); };
// linja i testrapporten: «Bro: bygglab/lab8 · 8/15 Materialer»
export const reportLine = (info) => (info && info.line ? `Bro: ${info.line}` : '');
