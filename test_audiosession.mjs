// R204: Spotify i bakgrunnen (audioSession ambient) og demp musikk. Kjøres i node.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { speechAllowed, sessionNow, applyAudioSession, sessionType, mixLabel, duckOn, duckOff, DUCK_VOL } from './audiosession_logic.js';
import { LAYOUT } from './settings_util.js';
import { SETTING_TEXT } from './settings_text.js';
const rd = (f) => fs.readFileSync(f, 'utf8');
// ingen API: ingen feil
assert.equal(applyAudioSession({}, true), 'ikke støttet'); assert.equal(applyAudioSession(undefined, true), 'ikke støttet'); assert.equal(applyAudioSession(null, false), 'ikke støttet');
const thrower = { get audioSession() { throw new Error('nei'); } }; assert.equal(applyAudioSession(thrower, true), 'ikke støttet');
const frozen = { audioSession: Object.freeze({ type: 'auto' }) }; assert.doesNotThrow(() => applyAudioSession(frozen, true));
// med API
const nav = { audioSession: { type: 'auto' } };
assert.equal(applyAudioSession(nav, true), 'ambient'); assert.equal(nav.audioSession.type, 'ambient');
assert.equal(applyAudioSession(nav, false), 'auto'); assert.equal(nav.audioSession.type, 'auto');
assert.equal(sessionType(true), 'ambient'); assert.equal(mixLabel(true), 'på'); assert.equal(mixLabel(false), 'av');
// demp: husker forrige verdi og gir den tilbake
let r = duckOn(0.6, null); assert.equal(r.vol, DUCK_VOL); assert.equal(r.prev, 0.6);
r = duckOn(r.vol, r.prev); assert.equal(r.prev, 0.6, 'gjentatt demping mister ikke forrige volum');
r = duckOff(r.vol, r.prev); assert.equal(r.vol, 0.6); assert.equal(r.prev, null);
assert.equal(duckOff(0.3, null).vol, 0.3); assert.equal(duckOn(0.01, null).vol, 0.01);
// SETTINGS: finnes, standard på, i gruppe lyd, i LAYOUT, tekst på begge språk
const main = rd('main.js');
assert.match(main, /fl\('spotifymix', 'lyd',[^\n]*, true, \(\) => sessionMix/, 'spotifymix finnes, standard på');
assert.match(main, /store\.get\('tlm\.spotifymix', true\)/);
assert.match(main, /fl\('musicduck', 'lyd',[^\n]*, false,/);
assert.ok(LAYOUT.lyd.includes('spotifymix') && LAYOUT.lyd.includes('musicduck'));
assert.ok(SETTING_TEXT.spotifymix?.length >= 2 && SETTING_TEXT.musicduck?.length >= 2);
// logging og at audio.ctx ikke røres før første trykk
assert.match(main, /logEv\('lyd', `blande: \$\{mixLabel/);
const sess = main.slice(main.indexOf('function applySession'), main.indexOf('function unlockAudio'));
assert.ok(!/audio\.ctx|audio\?\.ctx|new Ctx/.test(sess), 'applySession rører ikke audio.ctx');
const unl = main.slice(main.indexOf('function unlockAudio'), main.indexOf("for (const ev of ['pointerdown'"));
assert.ok(unl.indexOf('applySession()') > 0 && unl.indexOf('applySession()') < unl.indexOf('new Ctx()'), 'økta settes før AudioContext opprettes');
assert.ok(!/^[^/\n]*\bnew (window\.)?(webkit)?AudioContext/m.test(main.replace(/\/\/.*$/gm, '').replace(/const Ctx[^\n]*/, '')), 'ingen AudioContext utenom unlockAudio');
// R223: tale og økt etter resume/brettstart
assert.equal(speechAllowed(true, false), false); assert.equal(speechAllowed(true, true), true); assert.equal(speechAllowed(false, false), true);
assert.equal(sessionNow({ audioSession: { type: 'ambient' } }), 'ambient'); assert.equal(sessionNow({}), 'ikke støttet');
assert.match(main, /fl\('voicespeech', 'lyd',[^\n]*, false,/, 'voicespeech av som standard');
assert.ok(LAYOUT.lyd.includes('voicespeech') && SETTING_TEXT.voicespeech?.length >= 2);
assert.match(main, /if \(!hasTTS \|\| !voiceOn \|\| soundMuted \|\| !ttsVoice \|\| !speechOk\(\)\) return/, 'speakTTS sjekker speechOk');
assert.match(main, /function primeVoice\(\) \{ try \{ if \(hasTTS && speechOk\(\)\)/, 'primeVoice sjekker speechOk');
assert.match(main, /statechange[^\n]*applySession\(true, 'etter resume'\)/, 'økta settes etter resume');
assert.match(main, /applySession\(true, 'brettstart/, 'økta settes og logges ved brettstart');
assert.match(main, /audio\?\.resume\(\); applySession\(\);/);
// stubbet speechSynthesis: kjør speakTTS-logikken som i main.js og se at den ikke kalles med mix på og valget av
{
  const calls = []; const ss = { speaking: false, speak: (u) => calls.push(u), cancel() {} };
  const nav2 = { audioSession: { type: 'auto' } };
  const speak = (mix, opt) => { if (!speechAllowed(mix, opt)) return; ss.speak({}); };
  applyAudioSession(nav2, true); assert.equal(nav2.audioSession.type, 'ambient');
  speak(true, false); assert.equal(calls.length, 0, 'ingen tale som standard med Spotify-blanding');
  speak(true, true); assert.equal(calls.length, 1); speak(false, false); assert.equal(calls.length, 2);
  nav2.audioSession.type = 'auto'; applyAudioSession(nav2, true); assert.equal(sessionNow(nav2), 'ambient', 'tilbake til ambient etter at iOS har satt auto');
}
// modulen er lastet
assert.match(rd('index.html'), /'audiosession_logic'/);
console.log('test_audiosession: ok');
