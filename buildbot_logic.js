// R281: samlet oppsett for bunnen av byggeskjermen (stående). Ren logikk (ingen DOM; testes i node: test_buildbot.mjs).
// Én modul regner ut plassen til alt nederst: kostnadslinjen, materialene, ↶, PRØV, SAKTE/PAUSE/STOPP under prøven og feltet valglinjen (R276) bruker.
// buildbot_view.js setter plassene rett på de eksisterende knappene; ingen andre lag flytter dem i stående (før: grunnskjerm R92, hjørneknapper R221 og én rad R280 oppå hverandre).
// Utseendet er det samme som i v2.361 (R280 «Én rad»). Liggende (sidepaneler, R93) og liggende uten sidepaneler har egne regler og røres ikke.
export const BOT = { row: 56, cost: 22, gap: 6, go: 96, undo: 52, mat: 54, matMin: 44, matGap: 8, simH: 52, simGap: 6, edgeL: 10, edgeR: 10, edgeB: 8, sel: 48, air: 14, oneRow: 4 };   // oneRow: flere materialer enn dette får egen rad over PRØV (R440)

// gjelder oppsettet? den nye byggeskjermen, ikke sidepaneler, og ikke liggende mobil (lav og bred)
export const botOn = ({ bux, sidePanels, W, H }) => !!bux && !sidePanels && !(H <= 520 && W > H);
// plass (px) nederst som byggeområdet ikke bruker
export const botReserve = (cfg = BOT, nMats = 0) => cfg.cost + cfg.gap + cfg.row + cfg.edgeB + cfg.air + (nMats > cfg.oneRow ? cfg.row + cfg.gap : 0);

// W, H: skjermen; safe: { l, r, b } (env(safe-area-inset-*)); nMats: synlige materialknapper. Alle tall er px fra øverst til venstre.
export function botLayout({ W, H, safe = {}, nMats = 3 }, cfg = BOT) {
  const L = Math.max(cfg.edgeL, safe.l || 0), R = Math.max(cfg.edgeR, safe.r || 0), B = Math.max(cfg.edgeB, safe.b || 0);
  const rowY = H - B - cfg.row, right = W - R, n = Math.max(0, nMats | 0);
  if (n > cfg.oneRow) {   // R440: fem materialer: materialene og ↶ i øverste rad, PRØV i full bredde under. Ingen knapp blir for liten for en tommel
    const y = rowY - cfg.gap - cfg.row, g = 6, undo = { x: right - cfg.undo, y: y + (cfg.row - cfg.undo) / 2, w: cfg.undo, h: cfg.undo }, w = Math.min(84, (undo.x - 8 - L - g * (n - 1)) / n), sw = (right - L - 2 * cfg.simGap) / 3, simY = H - B - cfg.simH;
    return { L, R, B, rowY, two: true, undo, go: { x: L, y: rowY, w: right - L, h: cfg.row }, mats: Array.from({ length: n }, (_, i) => ({ x: L + i * (w + g), y: undo.y, w, h: cfg.undo })),
      cost: { x: L, y: y - cfg.gap - cfg.cost, w: right - L, h: cfg.cost }, costSim: { x: L, y: rowY - cfg.gap - cfg.cost, w: right - L, h: cfg.cost },
      sim: [0, 1, 2].map((i) => ({ x: L + i * (sw + cfg.simGap), y: simY, w: sw, h: cfg.simH })), sel: { l: 0, r: right, y: y + (cfg.row - cfg.sel) / 2 } };
  }
  // smal skjerm med mange materialer: først mindre materialknapper (ned til 44 px), så tettere mellomrom, så smalere PRØV (ned til 64 px)
  const room = (goW) => right - goW - 8 - cfg.undo - 8 - L;
  const gap = n * cfg.matMin + (n - 1) * cfg.matGap <= room(cfg.go) ? cfg.matGap : 4;
  const goW = Math.max(64, Math.min(cfg.go, cfg.go - (n * cfg.matMin + (n - 1) * gap - room(cfg.go))));
  const go = { x: right - goW, y: rowY, w: goW, h: cfg.row };
  const undo = { x: go.x - 8 - cfg.undo, y: rowY + (cfg.row - cfg.undo) / 2, w: cfg.undo, h: cfg.undo };
  const avail = undo.x - 8 - L, fit = n ? (avail - gap * (n - 1)) / n : 0;
  const s = n ? Math.min(cfg.mat, fit >= cfg.matMin ? fit : Math.max(fit, 32)) : 0;
  const mats = Array.from({ length: n }, (_, i) => ({ x: L + i * (s + gap), y: rowY + (cfg.row - s) / 2, w: s, h: s }));
  const cost = { x: L, y: rowY - cfg.gap - cfg.cost, w: right - L, h: cfg.cost };
  const sw = (right - L - 2 * cfg.simGap) / 3, simY = H - B - cfg.simH;
  const sim = [0, 1, 2].map((i) => ({ x: L + i * (sw + cfg.simGap), y: simY, w: sw, h: cfg.simH }));   // SAKTE, PAUSE, STOPP
  const sel = { l: 0, r: go.x, y: rowY + (cfg.row - cfg.sel) / 2 };   // valglinjen bytter ut materialraden: fra kanten til PRØV
  return { L, R, B, rowY, cost, mats, undo, go, sim, sel };
}

// kontroll (testene og rapporten): knapper som overlapper eller stikker ut av skjermen
const hit = (a, b) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
export function botProblems(lay, W) {
  const out = [], build = [['kostnad', lay.cost], ...lay.mats.map((m, i) => ['materiale' + (i + 1), m]), ['angre', lay.undo], ['prøv', lay.go]], run = [['kostnad', lay.costSim || lay.cost], ...lay.sim.map((m, i) => [['sakte', 'pause', 'stopp'][i], m])];
  for (const list of [build, run]) for (let i = 0; i < list.length; i++) {
    const [n, r] = list[i]; if (r.x < -0.5 || r.x + r.w > W + 0.5) out.push(n + ' utenfor skjermen');
    for (let j = i + 1; j < list.length; j++) if (hit(r, list[j][1])) out.push(n + '×' + list[j][0]);
  }
  return [...new Set(out)];
}
