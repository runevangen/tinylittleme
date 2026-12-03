// R215: målblikk. Ren logikk (ingen DOM/three; testes i node, test_goalglance.mjs).
// Står figuren stille på bakken og du holder GREP i over to sekunder uten at noe annet skjer, panorerer kameraet rolig mot neste mål og tilbake.
// Bare hjelp til å SE: det endrer kun den tegnede retningen på kameraet (ikke cam.yaw som styringen bruker), ingen auto-sikting, ingen endring av hopp eller rekkevidde.
export const GG_HOLD_S = 2;        // sekunder GREP holdt stille før blikket starter
export const GG_SHOW_S = 2.2;      // så lenge blikket står mot målet (så tilbake, også om GREP fortsatt holdes)
export const GG_STILL_V = 0.3;     // fart under dette = stille
export const GG_OUT_S = 0.55;      // tidskonstant mot målet (rolig)
export const GG_BACK_S = 0.3;      // tidskonstant tilbake
export const GG_MAX_YAW = Math.PI; // aldri mer enn en halv omdreining
export const newState = () => ({ k: 0, hold: 0, show: 0, on: false, latched: false, diff: 0 });
export const logLine = (what) => `maalblikk: ${what}`;
export const glanceOn = (setting, diffRow) => !!setting && !!diffRow;   // valg i ⚙ OG vanskelighetens rad (av på Ekspert)

// Én ramme. in: { enabled, grab (GREP holdt), speed, onGround, input (stikke/hopp/dra i bruk), play, climbing }
// Returnerer 'inn' (blikket starter: kalleren setter st.diff), 'ut' (tilbake, vanlig slutt), 'avbrutt' (du beveget deg) eller null.
export function stepGlance(st, inp, dt) {
  const can = !!inp.enabled && inp.play && inp.onGround && !inp.climbing && inp.speed < GG_STILL_V && !inp.input;
  if (!inp.grab) st.latched = false;
  let ev = null;
  if (st.on) {
    st.show += dt;
    if (!can) { st.on = false; st.latched = true; ev = 'avbrutt'; }
    else if (st.show >= GG_SHOW_S) { st.on = false; st.latched = true; ev = 'ut'; }
  } else {
    st.hold = can && inp.grab && !st.latched ? st.hold + dt : 0;
    if (st.hold >= GG_HOLD_S) { st.on = true; st.show = 0; st.hold = 0; ev = 'inn'; }
  }
  st.k += ((st.on ? 1 : 0) - st.k) * (1 - Math.exp(-dt / (st.on ? GG_OUT_S : GG_BACK_S)));
  if (!st.on && st.k < 0.001) st.k = 0;
  return ev;
}
// Dreining (rad) av den tegnede kameraretningen. diff = vinkel fra kameraets retning til målet.
export const glanceYaw = (st) => Math.max(-GG_MAX_YAW, Math.min(GG_MAX_YAW, st.diff)) * st.k;
