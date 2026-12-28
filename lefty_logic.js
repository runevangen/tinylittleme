// R430 (fra Rune): «Bytt side»: stikka til høyre, TA, HOPP, GREP og de små knappene til venstre når du går. Byggeskjermen er lik for alle.
// Selve speilingen er CSS (body.lefty i index.html); her ligger det som regnes: hvilken halvdel den flytende stikka bor i, og siden flagget settes på.
export const LEFTY = { key: 'tlm.lefty', cls: 'lefty', def: false };
export const stickHalf = (x, w, on) => (on ? x > w * 0.5 : x < w * 0.5);
export const flagSide = (sx, on) => (on ? -sx : sx);   // flagget settes bort fra knappene
export const leftyKeys = (on) => ({ move: on ? 'manual.move.touch.lefty' : 'manual.move.touch', drag: on ? 'Dra med venstre tommel på bildet for å se deg rundt.' : 'Dra med høyre tommel på bildet for å se deg rundt.' });
