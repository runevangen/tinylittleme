// «Send til Claude»: sender tilbakemeldinger direkte fra spillet til tabellen tlm_feedback i Supabase.
// Ren logikk (ingen DOM) så den kan testes i node. Nøkkelen er den offentlige anon-nøkkelen: den kan KUN sette inn nye rader
// (RLS), og bare med en gyldig tester-kode; den kan ikke lese noe. Se docs/TILBAKEMELDING.md.
import { tl } from './i18n.js';
export const FEEDBACK = {
  url: 'https://pthpjpxfbfvgoqkqxotj.supabase.co',
  key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB0aHBqcHhmYmZ2Z29xa3F4b3RqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ0NTY3ODksImV4cCI6MjExMDAzMjc4OX0.rNd7qbcafvq6H9sJSr4NnvbVhnix0GaozGXV5MzbTNc',
  table: 'tlm_feedback',
};
export const LIMITS = { version: 20, level: 40, body: 4000, report: 60000, ua: 300 };
export const KINDS = ['feil', 'ide', 'vurdering', 'rapport'];
export const CODE_RE = /^[a-z0-9_-]{4,24}$/;   // små bokstaver (koden gjøres om til små bokstaver), 4–24 tegn

// R336 (fra Rune): ⚑ er åpen for alle spillere. Har telefonen ingen tester-kode, lager spillet en egen kode første gang
// («s-» + 10 tegn, tilfeldig, ingen personopplysninger). Databasen godtar slike koder (tlm_private.is_player); svar i RETTELSER kommer til samme kode.
export const AUTO_RE = /^s-[a-z0-9]{10}$/;
export const isAutoCode = (s) => AUTO_RE.test(cleanCode(s));
export function makeAutoCode(rand = Math.random) { const A = 'abcdefghijkmnpqrstuvwxyz23456789'; let s = 's-'; for (let i = 0; i < 10; i++) s += A[Math.floor(rand() * A.length) % A.length]; return s; }
// gir koden telefonen skal bruke; lager og lagrer en egen kode når den mangler (store: { get, set }). { code, made }
export function ensureCode(store, rand = Math.random) { const c = cleanCode(store.get('tlm.tcode', '')); if (validCode(c)) return { code: c, made: false }; const n = makeAutoCode(rand); store.set('tlm.tcode', n); return { code: n, made: true }; }

export const cleanCode = (s) => String(s ?? '').trim().toLowerCase();   // «Rune», «rune » og «RUNE» er samme kode
export const validCode = (s) => CODE_RE.test(cleanCode(s));

const cut = (v, n) => String(v ?? '').slice(0, n);

// Bygger raden som sendes. Kutter til grensene databasen har, og krever minst tekst eller rapport.
export function buildPayload({ code, version, level, kind = 'rapport', body = '', report = '', ua = '' }) {
  const p = {
    tester_code: cleanCode(code),
    version: cut(version, LIMITS.version),
    level: cut(level, LIMITS.level),
    kind: KINDS.includes(kind) ? kind : 'rapport',
    body: cut(String(body).trim(), LIMITS.body),
    report: cut(report, LIMITS.report),
    ua: cut(ua, LIMITS.ua),
  };
  if (!validCode(p.tester_code)) return { error: 'kode' };
  if (!p.body && !p.report) return { error: 'tom' };
  return { row: p };
}

// Sender raden. fetchFn kan byttes ut i tester. Svar: { ok } eller { ok:false, reason: 'nett' | 'kode' | 'grense' | 'feil' }.
export async function sendFeedback(row, { fetchFn = globalThis.fetch, cfg = FEEDBACK, timeoutMs = 10000 } = {}) {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
  try {
    const res = await fetchFn(`${cfg.url}/rest/v1/${cfg.table}`, {
      method: 'POST',
      headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(row),
      signal: ctl?.signal,
    });
    if (res.ok) return { ok: true };
    let txt = ''; try { txt = await res.text(); } catch { /* ingen tekst */ }
    if (res.status === 401 || res.status === 403) return { ok: false, reason: 'kode', status: res.status };
    if (/for mange meldinger/i.test(txt)) return { ok: false, reason: 'grense', status: res.status };
    return { ok: false, reason: 'feil', status: res.status };
  } catch {
    return { ok: false, reason: 'nett', status: 0 };
  } finally { if (timer) clearTimeout(timer); }
}

export const reasonText = (reason, lang = 'nb') => tl(lang, 'fb.r.' + (['kode', 'grense', 'nett', 'feil', 'tom'].includes(reason) ? reason : 'feil'));
export const REASON_TEXT = {
  kode: 'Koden ble ikke godtatt. Sjekk tester-koden i ⚙ → Test.',
  grense: 'Du har sendt mange meldinger nå. Prøv igjen om en stund.',
  nett: 'Ingen nett akkurat nå. Tilbakemeldingen ligger klar; prøv igjen når du er på nett.',
  feil: 'Kunne ikke sende. Prøv igjen, eller bruk «Kopier tilbakemeldinger».',
  tom: 'Det er ingenting å sende ennå. Skriv noe eller marker en feil først.',
};

// ---------- svar fra Claude + tellere (R36) ----------
// Innboksen hentes med en sikker funksjon i Supabase (tlm_my_inbox) som bare gir tall og svartekster til den som har koden.
export async function rpc(name, args, { fetchFn = globalThis.fetch, cfg = FEEDBACK, timeoutMs = 8000 } = {}) {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
  try {
    const res = await fetchFn(`${cfg.url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args), signal: ctl?.signal,
    });
    if (!res.ok) return { ok: false, status: res.status };
    return { ok: true, data: await res.json() };
  } catch { return { ok: false, status: 0 }; } finally { if (timer) clearTimeout(timer); }
}

const cleanSpot = (s) => (s && [s.x, s.y, s.z].every((v) => typeof v === 'number' && Number.isFinite(v)) ? { x: s.x, y: s.y, z: s.z } : null);
const num = (v) => (Number.isFinite(+v) && +v >= 0 ? Math.floor(+v) : 0);
// Gjør svaret fra serveren trygt å vise (kutter lengde, tvinger tall og tekst)
export function parseInbox(d) {
  if (!d || d.ok !== true) return null;
  const m = d.me || {}, a = d.all || {};
  return {
    me: { sent: num(m.sent), fixed: num(m.fixed), working: num(m.working) },
    all: { sent: num(a.sent), fixed: num(a.fixed), testers: num(a.testers) },
    replies: (Array.isArray(d.replies) ? d.replies : []).slice(0, 30).map((r) => ({
      id: String(r.id || ''), version: String(r.version || '').slice(0, 20), message: String(r.message || '').slice(0, 300), read: !!r.read, at: String(r.at || ''),
      level: String(r.level || '').slice(0, 40), spot: cleanSpot(r.spot), check: r.check === 'ok' || r.check === 'fail' ? r.check : null, note: String(r.note || '').slice(0, 200), checked_at: r.checked_at ? String(r.checked_at) : null,   // R80: brett, sted og avkryssing
    })).filter((r) => r.id && r.message),
  };
}
export async function fetchInbox(code, opts) {
  const r = await rpc('tlm_my_inbox', { c: cleanCode(code) }, opts);
  if (!r.ok) return null;
  return parseInbox(r.data);
}
// R396: finnes koden og er den i bruk? 'ok' | 'bad' (ukjent eller slått av) | 'unknown' (uten nett: da lagres den likevel)
export async function codeState(code, opts) { const r = await rpc('tlm_my_inbox', { c: cleanCode(code) }, opts); return !r.ok || !r.data || typeof r.data.ok !== 'boolean' ? 'unknown' : r.data.ok ? 'ok' : 'bad'; }
// R398: en kode spillet har laget selv gjelder bare meldinger og svar; dette er koder fra Rune (statistikk om rettelser, broer til topplista, bilder)
export const givenCode = (s) => validCode(s) && !isAutoCode(s);
export async function deleteMine(code, opts) { if (!isAutoCode(code)) return false; const r = await rpc('tlm_delete_mine', { c: cleanCode(code) }, opts); return !!(r.ok && r.data?.ok); }
// R396: kodelinja i ⚑ viser bare de fire siste tegnene (andre kan se skjermen, og bilder deles)
export const codeTail = (code) => (validCode(code) ? '…' + cleanCode(code).slice(-4) : '');
export async function markRead(code, ids, opts) {
  if (!ids?.length) return 0;
  const r = await rpc('tlm_mark_read', { c: cleanCode(code), ids }, opts);
  return r.ok ? num(r.data) : 0;
}
// R80: tester krysser av at en rettelse virker (res 'ok') eller ikke (res 'fail', valgfri kort tekst). Serveren lager ny tilbakemelding ved første 'fail'.
export async function checkReply(code, rid, res, note = '', opts) {
  if (!rid || (res !== 'ok' && res !== 'fail')) return false;
  const r = await rpc('tlm_check_reply', { c: cleanCode(code), rid, res, note: String(note || '').trim().slice(0, 200) }, opts);
  return r.ok;
}
// R83: «NYTT»-menyen. Serverens avkryssinger av endringer (tlm_my_change_checks) og én avkryssing (tlm_check_change; første 'fail' lager en ny tilbakemelding).
export async function fetchChangeChecks(code, opts) {
  const r = await rpc('tlm_my_change_checks', { c: cleanCode(code) }, opts);
  return r.ok ? r.data : null;
}
export async function checkChange(code, cid, res, note = '', ver = '', lvl = '', opts) {
  if (!cid || (res !== 'ok' && res !== 'fail')) return false;
  const r = await rpc('tlm_check_change', { c: cleanCode(code), cid: String(cid).slice(0, 40), res, note: String(note || '').trim().slice(0, 200), ver: String(ver || '').slice(0, LIMITS.version), lvl: String(lvl || '').slice(0, LIMITS.level) }, opts);
  return r.ok;
}
export const unreadReplies = (inbox) => (inbox?.replies || []).filter((r) => !r.read);

// Telleren som vises i ⚑-boksen: motiverer ved å vise at meldingene fører til noe. Ingen navn, bare tall.
export function statsLines(inbox, lang = 'nb') {
  if (!inbox) return [];
  const { me, all } = inbox, out = [];
  if (me.sent > 0) {
    const parts = [tl(lang, 'fb.st.sent', { n: me.sent }), tl(lang, 'fb.st.fixed', { n: me.fixed })];
    if (me.working > 0) parts.push(tl(lang, 'fb.st.working', { n: me.working }));
    out.push(parts.join(' · '));
  } else out.push(tl(lang, 'fb.st.none'));
  if (all.sent > 0 && all.testers > 1) out.push(tl(lang, 'fb.st.all', { sent: all.sent, fixed: all.fixed }));
  return out;
}
