// R202: «vis meg hvordan». Eksempel første gang en fest velges, og en steg-for-steg-linje som sier hva neste trykk er. Ren logikk (ingen DOM, kjøres i node: test_buildhow.mjs).
//  - Hjelpenivået (R199) styrer: Nybegynner (full) = eksempel og steg-linje, Medium (steps) = bare steg-linjen, Ekspert (off) = ingenting. Innstillingen `buildhow` kan overstyre ('auto' følger byggehjelpen).
//  - Gjelder begge byggeskjermene (klassisk: TAPE, LEDD, TAU, GUMMI, FJÆR, TRINSE; rutenett: staver mellom punkter), så Brobygger og Byggeskolen får det likt (R101).
//  - Eksempelet er en ren funksjon av tid (howScene): to planker, en finger som trykker begge, festet som dukker opp, og så det delen gjør (buildinfo_logic.js animScene).
import { INFO_KINDS, PART_INFO, animScene, AW, AH } from './buildinfo_logic.js';

export const HOW_MODES = ['full', 'steps', 'off'];
export const HOW_SET = ['auto', ...HOW_MODES];
export const normHowSetting = (v) => (HOW_SET.includes(v) ? v : 'auto');
export const howModeOf = (lvl) => ({ much: 'full', some: 'steps', none: 'off' }[lvl] || 'steps');
export const effectiveHow = (setting, lvl) => (HOW_MODES.includes(setting) ? setting : howModeOf(lvl));
export const howExample = (mode) => mode === 'full';                    // eksempel første gang og på lang trykk
export const howSteps = (mode) => mode === 'full' || mode === 'steps';  // steg-linjen

export const HOW_KINDS = [...INFO_KINDS, 'rod'];   // 'rod' = en stav mellom to punkter i rutenett-skjermen
export const SEEN_KEY = 'tlm.howseen';
export const seenRead = (v) => (Array.isArray(v) ? v.filter((k) => HOW_KINDS.includes(k)) : []);
export const seenAdd = (list, kind) => (HOW_KINDS.includes(kind) && !list.includes(kind) ? [...list, kind] : list);
// vises eksempelet nå? Bare på nivået «full», bare første gang per del, og bare for deler som finnes
export const exampleDue = ({ mode, seen = [], kind, allowed = () => true } = {}) => howExample(mode) && HOW_KINDS.includes(kind) && allowed(kind) && !seen.includes(kind);
export const HOLD_OK = (mode, kind) => howExample(mode) && HOW_KINDS.includes(kind);   // lang trykk henter eksempelet fram igjen

// ---------- steg ----------
export const STEPS = ['need', 'pick1', 'pick2', 'done'];
export const GSTEPS = ['gstart', 'gdrag', 'gdone'];
// klassisk: hva er neste trykk? null = ingen linje (ingen del valgt, eller PRØV går)
export function classicStep({ tool = null, linkFrom = null, parts = 0, justLinked = false, sim = false } = {}) {
  if (sim || !tool || !INFO_KINDS.includes(tool)) return null;
  if (linkFrom) return 'pick2';
  if (parts < 1) return 'need';
  return justLinked ? 'done' : 'pick1';
}
// rutenett: ingen staver ennå / en stav dras / minst en stav ligger
export function gridStep({ rods = 0, dragging = false, sim = false } = {}) {
  if (sim) return null;
  return dragging ? 'gdrag' : rods > 0 ? 'gdone' : 'gstart';
}
export const stepKey = (s) => (s ? `bhow.s.${s}` : null);
export const cantKey = () => 'bhow.s.cant';
export const egKey = (kind) => `bhow.eg.${kind}`;
// hvorfor kan det ikke festes? Samme årsaker og tekster som spøkelseslinjen (cbx.far, cbx.dup, cbx.bad)
export const whyKey = (why) => (why === 'far' ? 'cbx.far' : why === 'dup' ? 'cbx.dup' : 'cbx.bad');
// hvilke steder lyser: pick1 = alle deler, pick2 = alle andre deler. Retur liste av del-id-er.
export function glowIds({ step, placed = [], linkFrom = null } = {}) {
  if (step === 'pick1') return placed.map((p) => p.id);
  if (step === 'pick2') return placed.filter((p) => p.id !== linkFrom).map((p) => p.id);
  return [];
}
export const FAIL_S = 3;   // hvor lenge en «kan ikke festes»-melding står etter et mislykket trykk

// ---------- eksempel: 4 s løkke ----------
export const LOOP_S = 4;
const HALF = LOOP_S / 2;
const rect = (x, y, w, h, c) => ({ k: 'rect', x, y, w, h, c });
const line = (x1, y1, x2, y2, c, w = 3) => ({ k: 'line', x1, y1, x2, y2, c, w });
const circ = (x, y, r, c) => ({ k: 'circ', x, y, r, c });
const ring = (x, y, r, c) => ({ k: 'ring', x, y, r, c });
const finger = (x, y, down) => ({ k: 'finger', x, y, down });
const PLANK = '#8aa4c8', GROUND = '#3b4a66';
const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
// første halvdel: finger trykker plank A, så plank B, og festet dukker opp. Andre halvdel: det delen gjør (animScene).
export function howScene(kind, t) {
  const time = ((t % LOOP_S) + LOOP_S) % LOOP_S, col = PART_INFO[kind]?.col || '#3df0b0';
  if (time >= HALF) return animScene(kind === 'rod' ? 'tape' : kind, time - HALF);
  const k = time / HALF;   // 0..1 i første halvdel
  const out = [rect(0, 52, AW, AH - 52, GROUND)];
  if (kind === 'rod') {   // rutenett: dra fra ett punkt til neste, så ligger staven der
    const ax = 18, bx = 102, y = 40, drag = Math.min(1, Math.max(0, (k - 0.15) / 0.55));
    out.push(rect(8, 44, 20, 8, GROUND), rect(92, 44, 20, 8, GROUND), circ(ax, y, 4, '#fff'), circ(bx, y, 4, '#fff'));
    const ex = lerp(ax, bx, drag);
    out.push(line(ax, y, ex, y, drag >= 1 ? col : '#3df0b0', drag >= 1 ? 4 : 3));
    out.push(finger(ex, y + 4, k > 0.05 && k < 0.85));
    if (k > 0.1 && k < 0.2) out.push(ring(ax, y, 6 + (k - 0.1) * 80, '#3df0b0'));
    if (drag >= 1) out.push(ring(bx, y, 7, '#3df0b0'));
    return out;
  }
  const ax = 34, bx = 86, y = 40;   // senter av plank A og B
  out.push(rect(ax - 24, 34, 48, 12, PLANK), rect(bx - 24, 34, 48, 12, PLANK));
  const tapA = k >= 0.08 && k < 0.3, tapB = k >= 0.4 && k < 0.62, linked = k >= 0.65;
  const fx = k < 0.34 ? ax : k < 0.4 ? lerp(ax, bx, (k - 0.34) / 0.06) : bx;
  if (tapA) out.push(ring(ax, y, 8 + (k - 0.08) * 40, '#ffd23f'));
  if (tapB) out.push(ring(bx, y, 8 + (k - 0.4) * 40, '#ffd23f'));
  if (!linked) out.push(finger(fx, y + 4, tapA || tapB));
  else {   // festet står der mellom plankene, i delens farge
    if (kind === 'tape') out.push(rect(ax + 18, 31, 22, 18, col));
    else if (kind === 'hinge') out.push(circ((ax + bx) / 2, 40, 6, col), circ((ax + bx) / 2, 40, 2.5, '#444'));
    else if (kind === 'pulley') out.push(line(ax, 34, (ax + bx) / 2, 16, '#c79a5a', 2), line(bx, 34, (ax + bx) / 2, 16, '#c79a5a', 2), circ((ax + bx) / 2, 14, 7, col), circ((ax + bx) / 2, 14, 2.5, '#444'));
    else out.push(line(ax, 40, bx, 40, col, kind === 'rope' ? 2.5 : 3));
  }
  return out;
}
export { AW, AH };
export const howKeys = () => [...HOW_KINDS.map(egKey), ...STEPS.map(stepKey), ...GSTEPS.map(stepKey), cantKey(), 'bhow.ok', 'bhow.head.rod', 'bhow.aria'];
// logg (felles tekst for test og spill)
export const logExample = (kind, how) => `eksempel: ${kind}${how ? ` (${how})` : ''}`;
export const logStep = (kind, step) => `steg: ${kind} ${step}`;
