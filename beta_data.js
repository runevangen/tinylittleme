// R322 (fra Rune): Byggeskolens sted 8 og sted 16 heter BETA 1 og BETA 2. De er lekeplassen for nye byggeidéer.
// date = dagen stedet sist ble endret (ÅÅÅÅ-MM-DD). Oppdater datoen ved HVER endring av et betasted (se docs/NIVAER.md);
// test_beta.mjs feiler hvis datoen er eldre enn siste CHANGELOG-linje som nevner stedet (lab8/lab16, sted 8/16, BETA).
export const BETA_SITES = Object.freeze({
  lab8: Object.freeze({ name: 'BETA 1', date: '2026-12-22' }),    // sist: R269 brofestet (22.12.2026); før: R342 tiny går ekte på broen (21.12.2026); før: R329 (20.12.2026), R309/R319/R321 (18.–19.12.2026)
  lab16: Object.freeze({ name: 'BETA 2', date: '2026-12-22' }),   // sist: R269 brofestet og R357 (22.12.2026); før: R353 trollmannen og R354 jevn kollaps (21.12.2026); før: R342, R329 (20.12.2026), R318/R319/R320/R327/R328 (18.–19.12.2026)
});
