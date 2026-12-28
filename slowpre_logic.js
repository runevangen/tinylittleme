// R433 (fra Rune): sakte film rett FØR en stav ryker i PRØV, så du ser hvor broen svikter. Én gang per prøve, mykt inn, og bare når noe virkelig ryker.
// Varselet i fysikken (grensen nådd) kommer typisk bare 0,02–0,1 s før bruddet, og også på broer som holder. Derfor går en usynlig kopi av prøven LEAD sekunder foran:
// fysikken er deterministisk, så kopien vet nøyaktig når bruddet kommer. Ren logikk (ingen DOM, ingen three.js; node test_slowpre.mjs).
export const SLOWPRE = { on: true, lead: 0.7, from: 0.62, full: 0.38, k: 0.33, rate: 0.3, after: 0.2, catchUp: 3, slowDt: 0.04 };
// lead: så langt foran kopien går (s i fysikken); from/full: bremser ned mellom så lang tid før bruddet; k: farten; rate: raskeste endring (s fra 1 til 0);
// after: holder farten så lenge etter bruddet (så tar den gamle sakte filmen over); catchUp: høyst så mange steg per bilde, bare ett når bildene er tregere enn slowDt
const DT = 1 / 60, sstep = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
// farten r sekunder (i fysikken) før bruddet; null = ingen brudd i sikte
export const preTempo = (r) => (!Number.isFinite(r) || r < 0 ? 1 : SLOWPRE.k + (1 - SLOWPRE.k) * sstep((r - SLOWPRE.full) / (SLOWPRE.from - SLOWPRE.full)));
export function createSlowPre() {
  let sh = null, brk = null, dead = true, used = false, cur = 1, steps = 0, n = 0;
  return {
    // ny runde: make() lager en lik prøve. first = ny prøve (ikke en ny sekk i samme prøve)
    start(make, first = true) { if (first) used = false; brk = null; cur = 1; steps = 0; sh = null; dead = !SLOWPRE.on || used; if (!dead) try { sh = make(); } catch { dead = true; } },
    stop() { sh = null; dead = true; brk = null; cur = 1; },
    // t: tiden i den ekte prøven; dt: bildetiden; since: sekunder siden siste brudd (NaN = ingen). Svarer farten 0,33–1
    step(t, dt, since) {
      if (sh && !dead) {
        try {
          for (let i = dt > SLOWPRE.slowDt ? 1 : SLOWPRE.catchUp; i > 0 && brk === null && sh && steps * DT < t + SLOWPRE.lead; i--) {
            sh.step(); steps++; const e = sh.drain().find((q) => q.type === 'break' || q.type === 'linkbreak');
            if (e) { brk = { t: e.t, id: e.id }; sh = null; } else if (sh.state.state !== 'run') sh = null;
          }
        } catch { sh = null; }
      }
      let want = 1;
      if (Number.isFinite(since) && since >= 0) { if (brk && since < SLOWPRE.after) want = SLOWPRE.k; dead = true; }
      else if (brk) { want = preTempo(brk.t - t); if (want < 1 && !used) { used = true; n++; } }
      const d = dt / SLOWPRE.rate; cur += Math.max(-d, Math.min(d, want - cur)); return cur;
    },
    get brk() { return brk; }, get used() { return used; }, get count() { return n; }, get steps() { return steps; },
  };
}
