// R230: «Største belastning» ligger bak en liten (i)-knapp i hjørnet av byggeskjermen i stedet for en gul boble over broen.
// Ren logikk (ingen DOM; testes i node: test_peakinfo.mjs). Visningen står i peakinfo_view.js, koblingen i build.js (delt av Brobygger og Byggeskolen).
export const PK = { touch: 48 };   // minste treffflate (px)

// (i)-knappen vises bare når prøven er ferdig og det finnes en belastningstekst
export const pkShown = ({ done, enabled, text }) => !!done && enabled !== false && !!String(text || '').trim();
// tilstand: { open, text }. Trykk på knappen åpner/lukker; trykk utenfor lukker; ny tekst eller skjult knapp lukker boblen.
export const pkInit = () => ({ open: false, text: '' });
export function pkNext(s, ev) {
  if (ev.type === 'toggle') return s.text ? { ...s, open: !s.open } : s;
  if (ev.type === 'outside') return s.open ? { ...s, open: false } : s;
  if (ev.type === 'text') { const t = String(ev.text || ''); return t === s.text ? s : { open: false, text: t }; }
  return s;
}
// grensesnittet speiler hjørneknappene: nede i hjørnet der zoom ligger (zoom er skjult under og etter PRØV), aldri oppå brettet
export const pkLog = (open, text) => `belastning (i) ${open ? 'åpnet' : 'lukket'}${open ? ': ' + String(text).slice(0, 80) : ''}`;
