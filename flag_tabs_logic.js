// R232: ⚑-boksen har to faner: MELD (skrivefelt, Meld feil, backlogg, kategorier, vurdering) og RETTELSER (oppsummering + liste med SJEKKET/GÅ DIT).
// Ren logikk uten DOM (testes i test_flag.mjs): fanevalg, tall på fanene og maks høyde etter synlig skjerm.
import { uncheckedCount } from './fixes_logic.js';

export const FLAG_TABS = ['meld', 'fix'];
export const MAX_FRAC = 0.8;   // boksen er høyst ca. 80 % av synlig skjerm
export const MIN_TAP = 44;     // treffflate (px)

// Boksen åpner alltid på MELD, med mindre den ble åpnet fra en rettelse eller lenke (from: 'fix').
export const startTab = (from) => (from === 'fix' ? 'fix' : 'meld');
export const validTab = (t) => (FLAG_TABS.includes(t) ? t : 'meld');

// Tall på RETTELSER-fanen: ikke sjekkede (n) og uleste (badge, lite merke). Rader: { check, fresh }.
export function fixCounts(list, repliesOn = true) {
  if (!repliesOn || !Array.isArray(list)) return { unchecked: 0, unread: 0 };
  return { unchecked: uncheckedCount(list), unread: list.filter((r) => r.fresh).length };
}

// Fane-radens HTML. T(key, vars) oversetter; fanene er knapper på minst 44 px.
export function tabsHtml(tab, counts, T, esc = (x) => x) {
  const n = counts.unchecked, b = counts.unread;
  const fixLabel = esc(T('fq.tab.fix')) + (n ? ` ${n}` : '');
  const badge = b ? `<i class="qbadge" aria-label="${esc(T('fq.tab.unread', { n: b }))}">${b}</i>` : '';
  return `<div class="qtabs" role="tablist"><button type="button" role="tab" data-qtab="meld" aria-selected="${tab === 'meld'}" class="${tab === 'meld' ? 'on' : ''}">${esc(T('fq.tab.meld'))}</button><button type="button" role="tab" data-qtab="fix" aria-selected="${tab === 'fix'}" class="${tab === 'fix' ? 'on' : ''}">${fixLabel}${badge}</button></div>`;
}

// Maks høyde på boksen (px): MAX_FRAC av synlig høyde, men ikke lenger ned enn skjermen rekker (top = boksens øvre kant).
export function maxBoxHeight(visibleH, top = 0) {
  const h = Math.max(0, +visibleH || 0), t = Math.max(0, +top || 0);
  return Math.max(160, Math.floor(Math.min(h * MAX_FRAC, h - t - 8)));
}
