// R424 (fra Rune: «Konfetti som står stille»): konfettien i byggeskjermen faller ferdig og toner bort, også etter at prøven er avgjort. Ren logikk (test_confetti.mjs).
export const CONFETTI = { g: 14, life: 1.8, fade: 0.5, floor: -8 };   // life: sekunder en bit lever, fade: toner bort i det siste stykket
export function confettiStep(list, dt) {
  const d = Math.min(0.1, Math.max(0, dt || 0));
  for (const q of list) { q.t = (q.t || 0) + d; q.u += q.vx * d; q.v += q.vy * d; q.vy -= CONFETTI.g * d; }
  return list.filter((q) => q.t < CONFETTI.life && q.v > CONFETTI.floor);
}
export const confettiAlpha = (q) => Math.max(0, Math.min(1, (CONFETTI.life - (q.t || 0)) / CONFETTI.fade));
