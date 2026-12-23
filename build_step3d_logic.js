// R321 (fra tester: rune): jevn gange over en bygd bro i 3D-verdenen. Ren logikk (ingen DOM, ingen three.js, kjøres i node: test_buildstep3d.mjs).
// Årsak (gjenskapt i testen): med live-vekt (R49b, på som standard) flyttes boksene til hver bygde del rett ned med delens nedbøyning.
//   (1) Står figuren på del A, synker A, og skjøten til neste del B blir et trinn på opptil DEFL_MAX × forsterkning (0,35 × 2 = 0,7).
//       Det er langt over trinnhøyden (P.stepUp ≈ 0,15), så B ble en vegg: figuren stoppet ved skjøten.
//   (2) Går figuren videre til B, fjærer A opp igjen og inn i føttene hans. Fysikken (moveX/moveZ i physics.js) tok det som et sidestøt
//       og satte ham på den siden av A han gikk fra, altså hele planken tilbake («hopper en planke tilbake»); små løft ga mange «trinn … over hinder» på samme sted.
// Rettelsen gjelder bare bygde deler (boksene har `built`), så andre hindringer og trapper oppfører seg som før:
//   - trinnet mellom to bygde deler regnes fra designposen: grensen økes med forskjellen i nedbøyning (`builtStepLimit`);
//   - en bygd del som allerede overlapper figuren før sidesteget (den har flyttet seg inn i ham) dytter ham aldri sidelengs; fallet/løftet i moveY setter ham oppå (`preOverlap`).
export const STEP3D_DEF = Object.freeze({ on: true, backTol: 0.06, backMin: 0.25, rise: 0.25, edge: 0.55 });
export const STEP3D = { ...STEP3D_DEF };
export function setStep3d(c = {}) {
  if (c.on !== undefined) STEP3D.on = !!c.on;
  if (Number.isFinite(+c.backTol) && c.backTol !== null) STEP3D.backTol = Math.min(1, Math.max(0.005, +c.backTol));
  return STEP3D;
}
export const resetStep3d = () => Object.assign(STEP3D, STEP3D_DEF);

// R362: fra kanten og opp på broen, og fra broen og opp på kanten på den andre siden: en stav er 0,25–0,5 tykk, så før måtte tiny hoppe opp på hver bro.
// Bare overgangen mellom fast grunn og bygd del, aldri opp på en bjelke (`beam`, siden av veien), og aldri mellom to bygde deler (en bratt stav er fortsatt en vegg). «Ingen hjelp» (stepUp 0) er som før.
export const edgeStep = (gb, b) => !!gb && !!b && !gb.beam && !b.beam && !!gb.built !== !!b.built;

// grensen for å tråkke opp på boksen b når figuren sist sto på gb. Står han på en bygd del som har sunket (live-vekt), regnes trinnet fra designposen:
// grensen økes med forskjellen i nedbøyning (til neste del, og til kanten/gulvet der broen slutter, som ikke synker). Ellers: uendret stepUp.
export function builtStepLimit(stepUp, gb, b, cfg = STEP3D) {
  if (!cfg.on || !(stepUp > 0) || !b || b.dyn) return stepUp;
  if (edgeStep(gb, b)) return Math.max(stepUp + (gb?.built ? Math.max(0, gb.sag || 0) : 0), cfg.edge);
  if (!gb?.built) return stepUp;
  return stepUp + Math.max(0, (gb.sag || 0) - (b.sag || 0));
}

// laveste trinn som tas (physics.js stepOver): ellers 0,002, og alt fra 0 til 0,002 ble en usynlig vegg (gjenskapt på sted 16: to nesten flate staver møtes med 0,001 forskjell).
// På bygde deler tas også mikrotrinn (uten trinn-animasjon).
export const builtStepMin = (cfg = STEP3D) => (cfg.on ? 0 : 0.002);

// skal en sidekollisjon mot b hoppes over fordi b allerede overlappet figuren før sidesteget? (bare bygde deler)
// Bare når overlappen er ved føttene (delen har steget høyst `rise` over dem siden forrige delsteg); ellers som før (kantgrep, hopp inn under en del osv.).
export const preOverlap = (b, was, y0, cfg = STEP3D) => !!(cfg.on && b?.built && was && b.max[1] - y0 <= cfg.rise);

// live-vekt: flytt boksene til en del til nedbøyning d (enheter). Samme regel som før (build.js liveMove), og hver boks husker sin nedbøyning i `sag`
// (brukes av builtStepLimit). Står figuren på delen, følger han med ned/opp. Returnerer endringen (dd).
export function sagBoxes(boxes, d, applied, player) {
  const dd = d - (applied || 0); if (Math.abs(dd) < 1e-6) return 0;
  const gb = player?.groundBox, on = !!gb && boxes.includes(gb);
  for (const b of boxes) { b.min[1] -= dd; b.max[1] -= dd; b.sag = d; }
  if (on) player.y -= dd;
  return dd;
}

// vakt for rapportene: blir figuren likevel flyttet bakover (mot stikken) mens han står på en bygd del, logges det én gang per hendelse, ikke per ramme.
// s = { x, z, ix, iz, built } per ramme: posisjon etter fysikken, stikkens retning i verden (ikke normalisert) og id-en til bygget han står på (eller null).
// Samme sted (innen `spot` enheter fra forrige logglinje, til han har vært over 2 × `spot` unna) logges ikke på nytt: en figur som står og rykker på én skjøt gir én linje, ikke én per rykk.
export function createBackWatch(cfg = STEP3D) {
  return { cfg, x: null, z: null, sum: 0, on: false, n: 0, last: null, spot: 1 };
}
export function backStep(w, s) {
  const { x, z } = s, px = w.x, pz = w.z; w.x = x; w.z = z;
  const l = Math.hypot(s.ix || 0, s.iz || 0);
  if (w.last && Number.isFinite(x + z) && Math.hypot(x - w.last.x, z - w.last.z) > 2 * w.spot) w.last = null;   // gått videre (eller av broen og tilbake): samme sted logges på nytt
  if (px === null || !s.built || l < w.cfg.backMin || !Number.isFinite(x + z)) { w.sum = 0; w.on = false; return null; }
  const along = ((x - px) * s.ix + (z - pz) * s.iz) / l;          // + = framover langs stikken
  if (along < -1e-4) w.sum += -along; else if (along > 1e-3) { w.sum = 0; w.on = false; }
  if (!w.on && w.sum > w.cfg.backTol) {
    w.on = true; w.n++;
    if (w.last && w.last.built === s.built && Math.hypot(x - w.last.x, z - w.last.z) < w.spot) return null;
    w.last = { built: s.built, x, z };
    return { built: s.built, back: +w.sum.toFixed(2), x: +x.toFixed(1), z: +z.toFixed(1), n: w.n };
  }
  return null;
}
export const backLine = (e) => `R321 skjøvet bakover på bygd del ${e.built}: ${e.back.toFixed(2)} ved x ${e.x}, z ${e.z} (#${e.n} i alt)`;
