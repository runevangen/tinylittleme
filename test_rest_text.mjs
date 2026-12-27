// R408: ingen norske hull på engelsk: farer i nivåfilene, valg i ⚙, lydord og korte beskjeder må stå i rest_text.js. Feiler når en ny tekst mangler.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { REST, rt, optText, dec, setNumLang } from './rest_text.js';
const has = (s) => rt('en', s) !== s || (s in REST), miss = [], need = (where, s) => { if (/[a-zæøå]{2}/i.test(s) && !has(s)) miss.push(`${where}: ${s}`); };
// 1) farer i alle nivåfiler
const walk = (o, f) => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) { if (k === 'message' && typeof v === 'string') need(f, v); else walk(v, f); } };
for (const f of fs.readdirSync('levels').filter((q) => q.endsWith('.json'))) walk(JSON.parse(fs.readFileSync('levels/' + f, 'utf8')), f);
// 2) valg i ⚙ (sl(...) i main.js + listene i modulene)
const main = fs.readFileSync('main.js', 'utf8'), OK = /^(Norsk|English|Sonnet|Opus|Fable|Auto|PUBG|Mario)/; let opts = 0;
const pairs = (src, where) => { for (const m of src.matchAll(/\['[\w.-]+', '((?:[^'\\]|\\.)+)'\]/g)) { opts++; if (!OK.test(m[1]) || / \(/.test(m[1]) && !/^(Sonnet|Opus|Fable)/.test(m[1])) need(where, m[1]); } };
for (const l of main.split('\n')) if (/^\s*sl\('/.test(l)) pairs(l, 'main.js ' + /sl\('(\w+)'/.exec(l)[1]);
for (const f of fs.readdirSync('.').filter((q) => /^[\w]+\.js$/.test(q))) { const s = fs.readFileSync(f, 'utf8'); for (const m of s.matchAll(/(?:\w*(?:STEPS|OPTIONS)\s*=|steps:)\s*(\[\[.*?\]\])/g)) if (!/LANGS/.test(m[0])) pairs(m[1], f); }
assert.ok(opts > 90, `fant valgene (${opts})`);
// 3) lydord og korte beskjeder skrevet rett i koden
let lit = 0; for (const m of main.matchAll(/\b(cue|toast|tip)\(((?:[^()]|\([^()]*\))*)\)/g)) { if (/\bT\(|lang === 'en'|\btl\(/.test(m[2])) continue; for (const q of m[2].replace(/=== '[^']*'/g, '').matchAll(/'((?:[^'\\]|\\.)+)'/g)) { if (/^[a-z]+\.[\w.]*$|^light/.test(q[1])) continue; lit++; need(`main.js ${m[1]}`, q[1]); } }
assert.ok(lit > 30, `fant beskjedene (${lit})`);
const boss = fs.readFileSync('boss_ui.js', 'utf8'); for (const m of (/STATUS = \{(.*?)\};/.exec(boss)[1]).matchAll(/: '([^']+)'/g)) need('boss_ui.js', m[1]);
assert.deepEqual(miss, [], 'mangler engelsk i rest_text.js');
// 4) koblingen: alt går gjennom ordlista
for (const [re, what] of [[/function toast\(msg[^\n]*\n\s*msg = rt\(lang, msg\)/, 'toast'], [/text = rt\(lang, text\)/, 'cue'], [/optText\(lang, d\.id, v, l\)/, 'valg i ⚙'], [/rt\(lang, hz\.message \|\| 'Fare!'\)/, 'fare'], [/setNumLang\(lang\)/, 'desimaltegn']]) assert.match(main, re, what);
// ingen egen kommabytting på skjermen utenom dec()
for (const f of fs.readdirSync('.').filter((q) => /^[\w]+\.js$/.test(q) && !['rest_text.js', 'bench_logic.js'].includes(q))) for (const l of fs.readFileSync(f, 'utf8').split('\n')) assert.ok(!/\.replace\('\.', ','\)/.test(l), `${f}: bruk dec() fra rest_text.js, ikke replace('.', ',')`);
// 5) oppslagene
assert.equal(rt('nb', 'Skylt ned!'), 'Skylt ned!'); assert.equal(rt('en', 'Skylt ned!'), 'Flushed away!'); assert.equal(rt('en', 'SVIMMEL! JUMP nå!'), 'DIZZY! JUMP now!'); assert.equal(rt('en', '12 innstillinger importert'), '12 settings imported'); assert.equal(rt('en', 'ukjent'), 'ukjent');
assert.equal(optText('en', 'wasplevel', 'easy', 'Lett'), 'Easy'); assert.equal(optText('en', 'utsikt', 'light', 'Lett'), 'Light'); assert.equal(optText('nb', 'wasplevel', 'easy', 'Lett'), 'Lett');
setNumLang('nb'); assert.equal(dec(0.5), '0,5'); setNumLang('en'); assert.equal(dec(0.5), '0.5'); setNumLang('nb');
console.log(`ok test_rest_text (${opts} valg, ${lit} beskjeder)`);
