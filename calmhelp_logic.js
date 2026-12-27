// R402 (fra Rune): «Én linje og én pil; resten når spilleren står fast.» Ren logikk (test_calmhelp.mjs); koblingen står i main.js.
// Gjelder Medium (standard for nye spillere). Nybegynner har valgt all hjelp, og Ekspert har ingen.
// Rolig: toppbåndet viser neste mål, og én pil viser veien. Står spilleren fast, kommer minikart, avstand, grep-merker og lysende flate til spilleren er videre.
export const CALM = { stuckMs: 30000, minMs: 12000 };
export const calmFor = (on, diff) => !!on && diff === 'medium';
export const createCalm = () => ({ help: false, t0: -1e9, key: '' });
// p: { on, stallMs (tid uten framdrift), asked (spilleren trykket ⋯/målet, eller første-møte-hjelpen slo inn), key (id på målet) }. Retur { calm, help, ev }.
export function stepCalm(s, now, { on, stallMs = 0, asked = false, key = '' }) {
  if (!on) { s.help = false; return { calm: false, help: false, ev: '' }; }
  const want = asked || stallMs >= CALM.stuckMs; let ev = '';
  if (want) { if (!s.help) { ev = 'på'; s.t0 = now; } s.help = true; s.key = key; }
  else if (s.help && (key !== s.key || now - s.t0 >= CALM.minMs)) { s.help = false; ev = 'av'; }
  return { calm: !s.help, help: s.help, ev };
}
// Teksten i den ene linja: oppdraget med vanlige ord, uten avstand og «NESTE:».
export const calmLine = (quest, fallback) => quest?.text || fallback || '';
