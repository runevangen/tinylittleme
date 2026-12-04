// R225: avkrysning av rettede saker (SJEKKET) direkte i ⚑-boksen. Ren logikk og HTML uten DOM og nett (testes i test_flag.mjs).
// Bruker samme rader og samme tilstand som RETTELSER-menyen (fixes_logic.js): check 'ok' | 'fail' | null, og samme tall (uncheckedCount).
// Serveren (tlm_check_reply) tar bare imot 'ok' og 'fail'. ANGRE er derfor lokalt: id-en huskes i UNDO_KEY og tas bort igjen når en ny avkryssing sendes.
import { sortFixes, stateOf, uncheckedCount, withCheck } from './fixes_logic.js';

export const UNDO_KEY = 'tlm.fixundo';
export const BOX_MAX = 4;

export const cleanIds = (v) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string' && x).slice(-100))] : []);

// Ny avkryssing (også fra RETTELSER) opphever en lokal ANGRE.
export const dropUndone = (ids, id) => cleanIds(ids).filter((x) => x !== id);

// Serverrader der brukeren har angret en ✓ lokalt, regnes som ikke sjekket.
export const applyUndone = (list, ids) => {
  const s = new Set(cleanIds(ids));
  return (list || []).map((r) => (s.has(r.id) && r.check === 'ok' ? { ...r, check: null, checked_at: null } : r));
};

// Trykk på SJEKKET: ikke sjekket (eller ✗) → ✓; ✓ → angre. send: 'ok' når serveren skal ha beskjed, ellers null.
export function toggleCheck(list, id, undone, now = Date.now()) {
  const r = (list || []).find((x) => x.id === id); if (!r) return { list: list || [], undone: cleanIds(undone), send: null, to: null };
  const ids = cleanIds(undone);
  if (stateOf(r) === 'ok') return { list: withCheck(list, id, null, '', now), undone: cleanIds([...ids, id]), send: null, to: null };
  return { list: withCheck(list, id, 'ok', '', now), undone: ids.filter((x) => x !== id), send: 'ok', to: 'ok' };
}

// Det som vises i boksen: ikke sjekkede først (nyeste først), så sjekkede; opptil max.
export function boxRows(list, max = BOX_MAX) {
  const s = sortFixes(list), a = s.filter((r) => stateOf(r) === 'ikke'), b = s.filter((r) => stateOf(r) !== 'ikke');
  return [...a, ...b].slice(0, max);
}

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// T(key, vars): oversettelse. fresh: ulest. levelName(id): navn på brettet.
export function boxHtml(list, T, levelName = (x) => x) {
  const n = uncheckedCount(list);
  const head = (list || []).length ? `<div class="qs1">${esc(T('fx.box', { n }))}</div>` : '';
  return head + boxRows(list).map((r) => {
    const ok = stateOf(r) === 'ok', fail = stateOf(r) === 'fail';
    const go = r.level ? `<button type="button" class="qfgo" data-fxgo="${esc(r.id)}">${esc(T('fx.go'))}${levelName(r.level) ? ' · ' + esc(levelName(r.level)) : ''}</button>` : '';
    const chk = fail ? '' : `<button type="button" class="qfck${ok ? ' on' : ''}" data-fxck="${esc(r.id)}" aria-pressed="${ok}">${ok ? '☑ ' + esc(T('fx.checkedUndo')) : '☐ ' + esc(T('fx.checked'))}</button>`;
    return `<div class="qrep${r.fresh ? ' new' : ''}${ok ? ' done' : ''}" data-fxid="${esc(r.id)}">✉ ${r.version ? 'v' + esc(r.version) + ': ' : ''}${esc(r.message)}${go || chk ? `<div class="qfr">${go}${chk}</div>` : ''}</div>`;
  }).join('');
}

