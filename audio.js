// tinylittleme – lyd. Alt er syntetisert med Web Audio (ingen lydfiler), og ctx injiseres,
// så motoren kan testes med OfflineAudioContext (se tools/audio_check.cjs).
//
// Lydene: skritt per underlag, landing, pust som følger anstrengelse, innpust ved «tar sats»,
// avspark, fallvind, skrens, dytting, og hendelser (knuse, klemt, ta/slipp ting, skylles ned).

import { makeVariation, shouldVary, varyKey, buildMaterial, attachKind } from './audio_fx.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, t) => a + (b - a) * t;

// Fra et brett-objekt til lydunderlag
const SURF = {
  wood: 'wood', woodpanel: 'wood', floor: 'wood', plaster: 'wood', wall: 'wood',
  tile: 'tile', porcelain: 'tile', ceramic: 'tile',
  plastic: 'plastic', fabric: 'soft', mat: 'soft', book: 'paper', paper: 'paper',
  metal: 'metal', glass: 'glass', wicker: 'wicker',
};
export function surfaceOf(b) {
  if (!b) return 'wood';
  return SURF[b.material] || SURF[b.type] || 'wood';
}

// Alle lyder som har egen volumkontroll (id, navn, gruppe). Brukes også til å bygge mikseren i menyen.
export const SOUND_LIST = [
  { id: 'step', label: 'Skritt (alle underlag)', group: 'Bevegelse' },
  { id: 'land', label: 'Landing', group: 'Bevegelse' },
  { id: 'windup', label: 'Tar sats (innpust)', group: 'Bevegelse' },
  { id: 'jump', label: 'Avspark («hup»)', group: 'Bevegelse' },
  { id: 'fall', label: 'Fallvind', group: 'Bevegelse' },
  { id: 'skid', label: 'Skrens', group: 'Bevegelse' },
  { id: 'breath', label: 'Pust', group: 'Pust' },
  { id: 'grab', label: 'Gripe kant/tau', group: 'Klatring' },
  { id: 'mantle', label: 'Hive seg opp', group: 'Klatring' },
  { id: 'reach', label: 'Rekke ut', group: 'Klatring' },
  { id: 'pickup', label: 'Ta opp ting', group: 'Ting' },
  { id: 'drop', label: 'Slippe ting', group: 'Ting' },
  { id: 'scrape', label: 'Dytte (skrap)', group: 'Ting' },
  { id: 'shatter', label: 'Ting knuses', group: 'Ting' },
  { id: 'crush', label: 'Klemt', group: 'Hendelser' },
  { id: 'splash', label: 'Kar / skylles ned', group: 'Hendelser' },
  { id: 'squash', label: 'Maur knuses (sprett)', group: 'Hendelser' },
  { id: 'anthit', label: 'Maur støter deg', group: 'Hendelser' },
  { id: 'spiderhiss', label: 'Edderkopp varsler (hveser)', group: 'Hendelser' },
  { id: 'spiderleap', label: 'Edderkopp hopper', group: 'Hendelser' },
  { id: 'waspbuzz', label: 'Veps varsler (summer)', group: 'Hendelser' },
  { id: 'draug', label: 'Dodraugen: blubb og plask', group: 'Hendelser' },
  { id: 'waspdive', label: 'Veps stuper', group: 'Hendelser' },
  { id: 'bossroar', label: 'Sjef-maur varsler / stormer', group: 'Hendelser' },
  { id: 'bossbump', label: 'Sjef-maur smeller i veggen', group: 'Hendelser' },
  { id: 'fanfare', label: 'Sjef-maur slått (fanfare)', group: 'Hendelser' },
  { id: 'squeak', label: 'Leker: ball piper', group: 'Leker' },
  { id: 'honk', label: 'Leker: bil tuter', group: 'Leker' },
  { id: 'creak', label: 'Leker: vippehest knirker', group: 'Leker' },
  { id: 'boing', label: 'Leker: sprettboks', group: 'Leker' },
  { id: 'tick', label: 'Leker: wind-up tikker', group: 'Leker' },
  { id: 'crumb', label: 'Smule plukket', group: 'Hendelser' },
  { id: 'bcreak', label: 'Bygg: planke knirker', group: 'Bygging' },
  { id: 'bbreak', label: 'Bygg: brudd (planke, tape, tau)', group: 'Bygging' },
  { id: 'bsplash', label: 'Bygg: testfiguren faller ned', group: 'Bygging' },
  { id: 'bhop', label: 'Bygg: testfiguren hopper', group: 'Bygging' },
  { id: 'bplace', label: 'Bygging: sette ut en del (tre, stål, tau, kloss)', group: 'Bygging' },
  { id: 'battach', label: 'Bygging: feste (tape, ledd, tau, gummi)', group: 'Bygging' },
  { id: 'bknot', label: 'Bygging: knute (rutenett)', group: 'Bygging' },
  { id: 'brod', label: 'Bygging: stav (tre dunk, stål ping)', group: 'Bygging' },
  { id: 'bpop', label: 'Bygging: angre / slett (pop)', group: 'Bygging' },
  { id: 'bstart', label: 'Bygging: PRØV starter', group: 'Bygging' },
  { id: 'barrive', label: 'Bygging: lasten kommer over', group: 'Bygging' },
  { id: 'bstars', label: 'Bygging: mål og stjerner (melodi)', group: 'Bygging' },
  { id: 'bspring', label: 'Bygging: fjær (strekk og slipp)', group: 'Bygging' },
  { id: 'bpulley', label: 'Bygging: trinse (tauet renner)', group: 'Bygging' },
  { id: 'bwarn', label: 'Bygging: varsel før brudd (tre knirker, stål stønner, tau spenner)', group: 'Bygging' },
  { id: 'btension', label: 'Bygging: broen knirker tettere nær bruddet (R341)', group: 'Bygging' },
  { id: 'bwizard', label: 'Bygging: trollmannen sender tiny tilbake', group: 'Bygging' },
  { id: 'bcomic', label: 'Bygging: komisk landing for tiny (R341)', group: 'Bygging' },
  { id: 'blive', label: 'Bygging: bygget bøyer seg, maur på bygget', group: 'Bygging' },
  { id: 'bhelp', label: 'Bygging: hint og VIS MEG', group: 'Bygging' },
  { id: 'bseq', label: 'Bygging: figuren går over bygget', group: 'Bygging' },
  { id: 'breq', label: 'Bygging: nødvendig bygg åpner og lukker', group: 'Bygging' },
  { id: 'bscan', label: 'Skannet rom: TILPASS KOLLISJON og HJELPETRAPP', group: 'Bygging' },
  { id: 'floodwarn', label: 'Stigende vann: varsel før du drukner', group: 'Hendelser' },
  { id: 'checkpoint', label: 'Sjekkpunkt', group: 'Hendelser' },
  { id: 'win', label: 'Mål', group: 'Hendelser' },
  { id: 'drip', label: 'Dryppende kran', group: 'Rom' },
  { id: 'fan', label: 'Vifte / romtone', group: 'Rom' },
  { id: 'fridge', label: 'Kjøleskap (brum)', group: 'Rom' },
  { id: 'clock', label: 'Klokke (tikk-takk)', group: 'Rom' },
  { id: 'room', label: 'Romtone (barnerom, stue, verksted …)', group: 'Rom' },
  { id: 'amb', label: 'Rom: spilledåse, bank og vindpust', group: 'Rom' },
  { id: 'step:wood', label: 'Skritt: tre', group: 'Skritt per underlag' },
  { id: 'step:tile', label: 'Skritt: flis/porselen', group: 'Skritt per underlag' },
  { id: 'step:soft', label: 'Skritt: matte/tekstil', group: 'Skritt per underlag' },
  { id: 'step:paper', label: 'Skritt: papir/bok', group: 'Skritt per underlag' },
  { id: 'step:plastic', label: 'Skritt: plast', group: 'Skritt per underlag' },
  { id: 'step:metal', label: 'Skritt: metall', group: 'Skritt per underlag' },
  { id: 'step:glass', label: 'Skritt: glass', group: 'Skritt per underlag' },
  { id: 'step:wicker', label: 'Skritt: kurv', group: 'Skritt per underlag' },
];

export function createAudio(ctx, opts = {}) {
  let volume = opts.volume ?? 0.7, muted = false, breathOn = opts.breath === true;   // R38: pustelyd er av som standard
  const master = ctx.createGain(); master.gain.value = volume;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
  const duck = ctx.createGain(); duck.gain.value = 1;   // R341: kort stillhet før første brudd (demper alt, også romlyd)
  master.connect(duck); duck.connect(comp); comp.connect(ctx.destination);

  // rom: litt etterklang (mer i bad med fliser)
  const bus = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain(), rev = ctx.createConvolver();
  const irLen = Math.floor(ctx.sampleRate * 1.2), ir = ctx.createBuffer(1, irLen, ctx.sampleRate), ird = ir.getChannelData(0);
  for (let i = 0; i < irLen; i++) ird[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.4);
  rev.buffer = ir; wet.gain.value = opts.reverb ?? 0.12;
  bus.connect(dry); dry.connect(master); bus.connect(rev); rev.connect(wet); wet.connect(master);

  // kanaler: hver lyd har egen volumnode (0–2). Underlag-skritt mater inn i «step».
  const chan = {}, levels = {};
  for (const { id } of SOUND_LIST) { chan[id] = ctx.createGain(); chan[id].gain.value = 1; levels[id] = 1; }
  for (const { id } of SOUND_LIST) chan[id].connect(id.startsWith('step:') ? chan.step : bus);
  for (const k in opts.levels || {}) if (chan[k]) { levels[k] = clamp(opts.levels[k], 0, 2); chan[k].gain.value = levels[k]; }   // lagrede nivåer fra forrige økt
  let cur = bus;                                              // gjeldende utgang for lyden som lages akkurat nå
  const vary = makeVariation(opts.rng || Math.random), lastVar = {};
  let vr = { pitch: 1, gain: 1 };                             // R99: variasjon for lyden som lages nå (tonehøyde og styrke ±3–6 %, aldri samme variant to ganger)
  const use = (name, fn, vkey = name) => {
    const prev = cur, pv = vr; cur = chan[name] || bus;
    vr = shouldVary(name) ? vary.pick(vkey) : { pitch: 1, gain: 1 };   // R196: egen pose per underlag (vkey = 'step:wood', 'land:tile' …)
    if (shouldVary(name)) { lastVar[varyKey(name)] = vr; lastVar[vkey] = vr; }
    try { if (opts.samples && opts.samples.play(name, cur, { gain: vr.gain, rate: vr.pitch })) return undefined; return fn(); } finally { cur = prev; vr = pv; }   // R99: ekte lyd i stedet for syntese når den finnes
  };

  const noiseLen = ctx.sampleRate * 2, noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate), nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) nd[i] = Math.random() * 2 - 1;

  const now = () => ctx.currentTime;
  const panner = (p) => { if (!p || !ctx.createStereoPanner) return null; const n = ctx.createStereoPanner(); n.pan.value = p; n.connect(cur); return n; };

  function envelope(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  // kort støystøt gjennom et filter
  function burst({ type = 'bandpass', freq = 1000, freq2, q = 1, gain = 0.2, attack = 0.002, decay = 0.05, delay = 0, pan = 0 }) {
    const t = now() + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    freq *= vr.pitch; if (freq2) freq2 *= vr.pitch; gain *= vr.gain;
    s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (freq2) f.frequency.exponentialRampToValueAtTime(freq2, t + attack + decay);
    envelope(g, t, gain, attack, decay);
    s.connect(f); f.connect(g); g.connect(panner(pan) || cur);
    s.start(t, rnd(0, 1.5)); s.stop(t + attack + decay + 0.05);
  }
  // kort tone (tupp, ring, dunk)
  function tone({ freq = 200, freq2, type = 'sine', gain = 0.2, attack = 0.002, decay = 0.1, delay = 0, pan = 0 }) {
    const t = now() + delay, o = ctx.createOscillator(), g = ctx.createGain();
    freq *= vr.pitch; if (freq2) freq2 *= vr.pitch; gain *= vr.gain;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (freq2) o.frequency.exponentialRampToValueAtTime(freq2, t + attack + decay);
    envelope(g, t, gain, attack, decay);
    o.connect(g); g.connect(panner(pan) || cur);
    o.start(t); o.stop(t + attack + decay + 0.05);
  }

  // ---- skritt per underlag ----------------------------------------------
  const STEP = {
    wood:    (i, p) => { tone({ freq: rnd(100, 135), freq2: 62, gain: 0.5 * i, decay: 0.09, pan: p }); burst({ freq: rnd(700, 1000), q: 1.2, gain: 0.22 * i, decay: 0.04, pan: p }); burst({ type: 'highpass', freq: 2600, gain: 0.05 * i, decay: 0.02, pan: p }); },
    tile:    (i, p) => { burst({ type: 'highpass', freq: 3200, q: 0.7, gain: 0.22 * i, decay: 0.028, pan: p }); tone({ freq: rnd(1500, 1900), type: 'triangle', gain: 0.08 * i, decay: 0.035, pan: p }); tone({ freq: rnd(90, 120), freq2: 70, gain: 0.25 * i, decay: 0.06, pan: p }); },
    soft:    (i, p) => { burst({ type: 'lowpass', freq: 600, q: 0.5, gain: 0.28 * i, attack: 0.012, decay: 0.09, pan: p }); tone({ freq: 70, gain: 0.12 * i, decay: 0.07, pan: p }); },
    paper:   (i, p) => { burst({ freq: rnd(2200, 3000), q: 0.8, gain: 0.2 * i, attack: 0.008, decay: 0.07, pan: p }); tone({ freq: 100, gain: 0.14 * i, decay: 0.06, pan: p }); },
    plastic: (i, p) => { burst({ freq: rnd(1100, 1500), q: 4, gain: 0.24 * i, decay: 0.05, pan: p }); tone({ freq: rnd(180, 240), gain: 0.2 * i, decay: 0.05, pan: p }); },
    metal:   (i, p) => { tone({ freq: rnd(1000, 1300), gain: 0.12 * i, decay: 0.18, pan: p }); tone({ freq: rnd(2300, 2700), gain: 0.07 * i, decay: 0.12, pan: p }); burst({ type: 'highpass', freq: 3500, gain: 0.12 * i, decay: 0.015, pan: p }); tone({ freq: 110, gain: 0.18 * i, decay: 0.05, pan: p }); },
    glass:   (i, p) => { tone({ freq: rnd(2300, 2600), gain: 0.1 * i, decay: 0.1, pan: p }); tone({ freq: rnd(3500, 4100), gain: 0.06 * i, decay: 0.08, pan: p }); burst({ type: 'highpass', freq: 4000, gain: 0.1 * i, decay: 0.012, pan: p }); tone({ freq: 120, gain: 0.18 * i, decay: 0.05, pan: p }); },
    wicker:  (i, p) => { burst({ freq: rnd(1300, 1800), q: 2.5, gain: 0.2 * i, attack: 0.01, decay: 0.09, pan: p }); tone({ freq: 90, gain: 0.14 * i, decay: 0.06, pan: p }); },
  };
  function step(kind, intensity = 0.6, side = 0) {
    const k = STEP[kind] ? kind : 'wood';
    use('step:' + k, () => STEP[k](clamp(intensity, 0.08, 1) * rnd(0.88, 1.1) * 1.7, side * 0.18));   // skritt skal være tydelige men lette
  }

  // ---- pust --------------------------------------------------------------
  function breath(kind, intensity, dur, delay = 0, force = false) {
    if (!breathOn && !force) return;                                  // R38: pust av = ingen pustelyd (andre lyder uendret)
    const t = now() + delay, k = clamp(intensity, 0, 1);
    const peak = ((kind === 'in' ? 0.03 : 0.04) + 0.2 * Math.pow(k, 1.3)) * 0.8;   // roligere enn før
    const att = kind === 'in' ? dur * 0.6 : dur * 0.18;
    for (const [freq, q, mult] of [[kind === 'in' ? 1500 : 1100, 0.7 - 0.35 * k, 1], [3400, 0.5, 0.35 + 0.4 * k]]) {   // nese + munn (mer munn ved anstrengelse)
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; lp.type = 'lowpass'; lp.frequency.value = 3600;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak * mult, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(lp); lp.connect(g); g.connect(cur);
      s.start(t, rnd(0, 1.5)); s.stop(t + dur + 0.05);
    }
  }

  // anstrengelse (0..1) styrer pustefrekvens og styrke; ro gir langsom, nesten hørbar pust
  let effort = 0, bphase = 0;
  const bump = (x) => { effort = clamp(effort + x, 0, 1); };
  function tick(dt, st = {}) {
    if (!st.active || !breathOn) return;
    use('breath', () => tickBreath(dt, st));
  }
  function tickBreath(dt, st) {
    const target = clamp((st.speed01 || 0) * 0.85 + (st.climbing ? 0.5 : 0), 0, 1);
    if (!st.rest && effort < 0.18 && target < 0.1) { bphase = 0; effort = Math.max(0, effort - 0.06 * dt); return; }       // ingen jevn «hvilepust»: du puster først etter anstrengelse
    if (target > effort) effort += (target - effort) * (1 - Math.exp(-dt / 2.0));
    else effort = Math.max(target, effort - 0.06 * dt);
    const T = lerp(4.2, 0.7, Math.pow(effort, 0.8));
    bphase += dt / T;
    if (bphase >= 1) {
      bphase -= 1;
      breath('in', 0.1 + 0.9 * effort, T * 0.42);
      breath('out', 0.1 + 0.9 * effort, T * 0.5, T * 0.45);
    }
  }

  // ---- bevegelse ---------------------------------------------------------
  const windup = () => use('windup', () => { breath('in', 0.65, 0.13); burst({ type: 'lowpass', freq: 700, gain: 0.1, attack: 0.04, decay: 0.1 }); });             // tar sats: kort innpust + tøy
  const jump = () => use('jump', () => { breath('out', 0.85, 0.15); tone({ freq: 90, freq2: 55, gain: 0.3, decay: 0.08 }); burst({ freq: 900, q: 1, gain: 0.12, decay: 0.05 }); bump(0.12); });   // avspark + «hup»
  const land = (kind, impact, cls = 'soft') => use('land', () => {      // cls (R28): 'soft' | 'hard' | 'danger' gir egen lyd
    const i = clamp((impact - 3) / 22, 0, 1);
    if (cls === 'hard') { tone({ freq: 48, freq2: 28, gain: 0.45, decay: 0.3 }); burst({ type: 'lowpass', freq: 320, gain: 0.3, decay: 0.28 }); breath('out', 0.9, 0.35, 0.08); }
    if (cls === 'danger') { tone({ freq: 40, freq2: 22, gain: 0.6, decay: 0.5 }); burst({ type: 'lowpass', freq: 600, gain: 0.45, decay: 0.45 }); burst({ freq: 2200, q: 0.8, gain: 0.2, decay: 0.12 }); bump(0.5); }
    (STEP[kind] || STEP.wood)(0.45 + 0.8 * i, 0);
    tone({ freq: 62, freq2: 35, gain: 0.5 * (0.2 + i), decay: 0.18 });
    burst({ type: 'lowpass', freq: 400, gain: 0.3 * i, decay: 0.15 });
    if (i > 0.3) { breath('out', 0.5 + 0.5 * i, 0.3, 0.05); bump(0.2 * i); }
  }, 'land:' + (STEP[kind] ? kind : 'wood'));
  const roll = () => use('land', () => { burst({ type: 'bandpass', freq: 500, freq2: 1400, gain: 0.16, attack: 0.05, decay: 0.3 }); tone({ freq: 70, freq2: 45, gain: 0.3, decay: 0.12 }); breath('out', 0.7, 0.3, 0.05); tone({ freq: 60, freq2: 40, gain: 0.22, decay: 0.1, delay: 0.32 }); bump(0.15); });   // R39: rulle ved landing: raslende skuring + to dunk
  const grab = () => use('grab', () => { breath('in', 0.6, 0.12); burst({ freq: 1800, q: 0.8, gain: 0.14, decay: 0.05 }); tone({ freq: 140, gain: 0.2, decay: 0.07 }); bump(0.08); });
  const mantle = () => use('mantle', () => { breath('out', 0.9, 0.7); burst({ type: 'lowpass', freq: 900, gain: 0.14, attack: 0.1, decay: 0.55 }); tone({ freq: 80, freq2: 55, gain: 0.28, decay: 0.12, delay: 0.7 }); bump(0.3); });
  const reach = () => use('reach', () => burst({ type: 'highpass', freq: 1200, freq2: 3500, gain: 0.1, attack: 0.03, decay: 0.12 }));

  // kontinuerlige lyder (skrus opp og ned): fallvind, skrens, dytting
  function loopNoise(freq, q, type) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(cur); s.start();
    return { f, g };
  }
  const loops = {};
  const hold = {};                                            // forhåndsvisning holder en kontinuerlig lyd på en stund
  function setLoop(name, make, level, freq) {
    if (now() < (hold[name] || 0)) return;
    const l = loops[name] || (loops[name] = use(name === 'wind' || name === 'hwind' ? 'fall' : name, make));
    const t = now();
    l.g.gain.setTargetAtTime(level, t, 0.06);
    if (freq) l.f.frequency.setTargetAtTime(freq, t, 0.08);
  }
  const fall = (speed, k = 1) => setLoop('wind', () => loopNoise(500, 0.7, 'bandpass'), clamp((speed - 5) / 18, 0, 1) * 0.22 * k, 350 + speed * 45 * (1 + 0.3 * (k - 1)));   // k (R28): faktor på vinden mot fallterskelen
  const hwind = (level) => setLoop('hwind', () => loopNoise(260, 0.5, 'lowpass'), clamp(level, 0, 1) * 0.05, 200 + clamp(level, 0, 1) * 280);   // R214: lett vindsus som vokser med høyden (egen løkke, ikke fallvinden)
  const skid = (level) => setLoop('skid', () => loopNoise(2400, 8, 'bandpass'), clamp(level, 0, 1) * 0.1, 2000 + level * 700);
  const scrape = (level) => setLoop('scrape', () => loopNoise(700, 1, 'lowpass'), clamp(level, 0, 1) * 0.25, 500 + level * 500);

  // ---- ting og hendelser ---------------------------------------------------
  const pickup = () => use('pickup', () => burst({ freq: 1800, q: 0.9, gain: 0.16, attack: 0.02, decay: 0.12 }));
  const drop = (kind) => use('drop', () => { (STEP[kind] || STEP.wood)(0.8, 0); tone({ freq: 80, freq2: 50, gain: 0.3, decay: 0.1 }); }, 'drop:' + (STEP[kind] ? kind : 'wood'));
  const shatter = () => use('shatter', () => {
    burst({ type: 'highpass', freq: 3000, gain: 0.4, decay: 0.25 });
    for (let k = 0; k < 7; k++) tone({ freq: rnd(2400, 6200), gain: rnd(0.04, 0.1), decay: rnd(0.05, 0.18), delay: rnd(0, 0.35) });
    tone({ freq: 140, freq2: 70, gain: 0.3, decay: 0.1 });
  });
  const crush = () => use('crush', () => { tone({ freq: 55, freq2: 38, gain: 0.7, decay: 0.3 }); burst({ type: 'lowpass', freq: 500, gain: 0.45, decay: 0.25 }); breath('out', 0.9, 0.3, 0.08); });
  const splash = (kind) => use('splash', () => {                                                      // fare: kar/do
    burst({ type: 'lowpass', freq: kind === 'flush' ? 1500 : 800, freq2: 180, gain: 0.35, attack: 0.02, decay: kind === 'flush' ? 1.2 : 0.4 });
    tone({ freq: 120, freq2: 60, gain: 0.4, decay: 0.25 });
  });
  const squash = () => use('squash', () => { tone({ freq: 640, freq2: 190, type: 'triangle', gain: 0.18, decay: 0.14 }); burst({ type: 'lowpass', freq: 900, gain: 0.3, decay: 0.08 }); tone({ freq: 1250, freq2: 700, type: 'sine', gain: 0.08, decay: 0.1, delay: 0.05 }); });
  const anthit = () => use('anthit', () => { tone({ freq: 330, freq2: 170, type: 'square', gain: 0.1, decay: 0.2 }); burst({ type: 'bandpass', freq: 2200, gain: 0.16, decay: 0.07 }); });
  const spiderhiss = () => use('spiderhiss', () => { burst({ type: 'bandpass', freq: 5200, freq2: 3000, gain: 0.2, attack: 0.02, decay: 0.32 }); tone({ freq: 220, freq2: 260, type: 'sawtooth', gain: 0.04, decay: 0.3 }); });
  const waspbuzz = () => use('waspbuzz', () => { tone({ freq: 210, freq2: 235, type: 'sawtooth', gain: 0.06, decay: 0.55 }); tone({ freq: 420, freq2: 470, type: 'square', gain: 0.025, decay: 0.55 }); burst({ type: 'bandpass', freq: 900, gain: 0.05, decay: 0.4 }); });   // R61
  const draug = (kind) => use('draug', () => {   // R369: blubb når den kommer opp, lite plask når den dukker
    if (kind === 'plask') { burst({ type: 'lowpass', freq: 1400, freq2: 260, gain: 0.16, attack: 0.01, decay: 0.35 }); tone({ freq: 520, freq2: 130, type: 'sine', gain: 0.12, decay: 0.16 }); return; }
    for (let k = 0; k < 4; k++) tone({ freq: 150 + k * 38, freq2: 300 + k * 60, type: 'sine', gain: 0.13, decay: 0.12, delay: k * 0.17 });
  });
  const waspdive = () => use('waspdive', () => { tone({ freq: 700, freq2: 160, type: 'sawtooth', gain: 0.1, decay: 0.4 }); burst({ type: 'highpass', freq: 2500, gain: 0.08, decay: 0.25 }); });
  const spiderleap = () => use('spiderleap', () => { tone({ freq: 260, freq2: 620, type: 'triangle', gain: 0.14, decay: 0.18 }); burst({ type: 'highpass', freq: 3000, gain: 0.1, decay: 0.12 }); tone({ freq: 120, freq2: 70, gain: 0.2, decay: 0.12, delay: 0.5 }); });
  const bossroar = (charge = false) => use('bossroar', () => { tone({ freq: charge ? 150 : 95, freq2: charge ? 260 : 150, type: 'sawtooth', gain: 0.16, decay: charge ? 0.35 : 0.7 }); burst({ type: 'lowpass', freq: 700, freq2: 300, gain: 0.3, decay: charge ? 0.4 : 0.8 }); tone({ freq: 70, freq2: 50, type: 'square', gain: 0.1, decay: 0.5, delay: 0.1 }); });
  const bossbump = () => use('bossbump', () => { tone({ freq: 90, freq2: 40, gain: 0.55, decay: 0.3 }); burst({ type: 'lowpass', freq: 600, gain: 0.5, decay: 0.3 }); [880, 1320, 990, 1480].forEach((f, k) => tone({ freq: f, type: 'triangle', gain: 0.05, decay: 0.2, delay: 0.25 + k * 0.1 })); });
  const fanfare = () => use('fanfare', () => { [[523, 0], [523, 0.14], [523, 0.28], [659, 0.42], [523, 0.6], [659, 0.78], [784, 0.96]].forEach(([f, t]) => { tone({ freq: f, type: 'triangle', gain: 0.13, decay: 0.32, delay: t }); tone({ freq: f * 2, type: 'sine', gain: 0.05, decay: 0.3, delay: t }); }); [1047, 1319, 1568].forEach((f) => tone({ freq: f, type: 'triangle', gain: 0.1, decay: 1.1, delay: 1.2 })); });
  const crumb = (n = 1, total = 10) => use('crumb', () => { const f = 880 * Math.pow(2, Math.min(n, 12) / 12); tone({ freq: f, type: 'triangle', gain: 0.1, decay: 0.16 }); tone({ freq: f * 1.5, type: 'sine', gain: 0.07, decay: 0.28, delay: 0.06 }); if (n >= total) [1047, 1319, 1568, 2093].forEach((g, k) => tone({ freq: g, type: 'triangle', gain: 0.08, decay: 0.4, delay: 0.14 + k * 0.08 })); });
  // byggeskjermen (R25): knirk når en planke bøyer seg, brudd, plask og hopp for testfiguren
  const bcreak = (amp = 1) => use('bcreak', () => { const a = Math.min(1.5, amp), p = 1 / (0.75 + 0.35 * a); /* R292: tyngre last = dypere knirk */ tone({ freq: rnd(150, 190) * p, freq2: rnd(230, 300) * p, type: 'sawtooth', gain: 0.05 * (0.5 + a / 2), attack: 0.02, decay: 0.32 }); burst({ type: 'bandpass', freq: 900, gain: 0.05 * a, decay: 0.2 }); });
  const bbreak = () => use('bbreak', () => { burst({ type: 'highpass', freq: 1800, gain: 0.35, decay: 0.12 }); tone({ freq: 190, freq2: 70, type: 'square', gain: 0.18, decay: 0.2 }); burst({ type: 'lowpass', freq: 600, gain: 0.3, decay: 0.3, delay: 0.05 }); });
  const bsplash = () => use('bsplash', () => { burst({ type: 'lowpass', freq: 1100, freq2: 200, gain: 0.3, attack: 0.02, decay: 0.5 }); tone({ freq: 160, freq2: 70, gain: 0.3, decay: 0.3 }); tone({ freq: 520, freq2: 220, type: 'sine', gain: 0.08, decay: 0.3, delay: 0.1 }); });
  const floodwarn = () => use('floodwarn', () => { tone({ freq: 740, freq2: 560, type: 'triangle', gain: 0.14, decay: 0.16 }); tone({ freq: 740, freq2: 560, type: 'triangle', gain: 0.14, decay: 0.16, delay: 0.2 }); });   // R65: pip-pip før man drukner
  const bhop = () => use('bhop', () => { tone({ freq: 330, freq2: 560, type: 'sine', gain: 0.1, decay: 0.12 }); });
  const garden = (k = 0) => { for (const [d, f] of [[0, 2600], [0.13, 3100], [0.27, 2750], [0.9, 2300], [1.04, 2900]]) tone({ freq: f, freq2: f * 1.18, gain: 0.035, attack: 0.01, decay: 0.09, delay: k + d }); };   // R455: fuglekvitter i hagen
  const wipe = () => tone({ freq: rnd(900, 1150), freq2: rnd(1250, 1500), type: 'triangle', gain: 0.03, attack: 0.02, decay: 0.09 });   // R455: fillen mot ruta
  const checkpoint = () => use('checkpoint', () => { tone({ freq: 880, type: 'triangle', gain: 0.1, decay: 0.35 }); tone({ freq: 1320, type: 'triangle', gain: 0.07, decay: 0.45, delay: 0.08 }); });
  // leker (R18): små, runde lyder. amp 0–1 gir litt variasjon etter hvor hardt det skjedde.
  const squeak = (amp = 1) => use('squeak', () => { const f = rnd(1500, 1800); tone({ freq: f * 0.8, freq2: f * 1.5, type: 'sine', gain: 0.16 * (0.5 + amp / 2), attack: 0.004, decay: 0.09 }); tone({ freq: f * 1.6, freq2: f * 2.2, type: 'triangle', gain: 0.05, decay: 0.07, delay: 0.02 }); });
  const honk = (amp = 1) => use('honk', () => { const g = 0.12 * (0.5 + amp / 2); tone({ freq: 392, type: 'square', gain: g, attack: 0.005, decay: 0.11 }); tone({ freq: 523, type: 'square', gain: g * 0.9, attack: 0.005, decay: 0.12, delay: 0.14 }); });
  const creak = (amp = 1) => use('creak', () => { for (let k = 0; k < 3; k++) { tone({ freq: rnd(210, 260) - k * 14, freq2: rnd(120, 150), type: 'sawtooth', gain: 0.045 * (0.5 + amp / 2), attack: 0.01, decay: 0.16, delay: k * 0.28 }); burst({ type: 'lowpass', freq: 500, gain: 0.1 * amp, decay: 0.08, delay: k * 0.28 }); } });
  const boing = (amp = 1) => use('boing', () => { tone({ freq: 160, freq2: 520, type: 'sine', gain: 0.2 * (0.5 + amp / 2), attack: 0.005, decay: 0.35 }); tone({ freq: 480, freq2: 300, type: 'triangle', gain: 0.07, decay: 0.45, delay: 0.1 }); burst({ type: 'bandpass', freq: 2400, gain: 0.1, decay: 0.05 }); });
  const toyTick = () => use('tick', () => { tone({ freq: rnd(1750, 2000), type: 'square', gain: 0.045, attack: 0.001, decay: 0.025 }); burst({ type: 'highpass', freq: 3500, gain: 0.07, decay: 0.015 }); });
  const win = () => use('win', () => [523, 659, 784, 1047].forEach((f, k) => tone({ freq: f, type: 'triangle', gain: 0.12, decay: 0.5, delay: k * 0.11 })));

  // ---- bygging (R99): sette ut, feste, knute/stav, angre, prøv, last over, stjerner ----------------------------
  const PLACE = {
    wood: () => { tone({ freq: 150, freq2: 72, gain: 0.26, decay: 0.09 }); burst({ freq: 950, q: 1.1, gain: 0.12, decay: 0.04 }); },                                            // tre: dump
    steel: () => { tone({ freq: 1250, gain: 0.14, decay: 0.22 }); tone({ freq: 2700, gain: 0.1, decay: 0.14 }); burst({ type: 'highpass', freq: 4000, gain: 0.08, decay: 0.015 }); tone({ freq: 120, freq2: 80, gain: 0.05, decay: 0.07 }); },    // stål: ping
    rope: () => { burst({ type: 'lowpass', freq: 520, gain: 0.16, attack: 0.015, decay: 0.1 }); tone({ freq: 95, gain: 0.1, decay: 0.07 }); },                              // tau: mykt dask
    block: () => { tone({ freq: 190, freq2: 95, gain: 0.24, decay: 0.06 }); burst({ type: 'highpass', freq: 2400, gain: 0.08, decay: 0.025 }); tone({ freq: 760, type: 'triangle', gain: 0.04, decay: 0.05 }); },   // kloss: klakk
  };
  const bplace = (type) => use('bplace', () => PLACE[buildMaterial(type)]());
  const brod = (mat = 'wood') => use('brod', () => PLACE[buildMaterial('rod:' + mat)]());
  const ATTACH = {
    tape: () => { burst({ type: 'highpass', freq: 1800, freq2: 4200, gain: 0.2, attack: 0.004, decay: 0.07 }); tone({ freq: 500, gain: 0.08, decay: 0.03 }); },                                 // tape: kort riv
    hinge: () => { tone({ freq: 1500, type: 'square', gain: 0.07, attack: 0.001, decay: 0.025 }); tone({ freq: 980, type: 'square', gain: 0.07, attack: 0.001, decay: 0.03, delay: 0.045 }); burst({ type: 'highpass', freq: 3000, gain: 0.09, decay: 0.012, delay: 0.045 }); },   // ledd: klikk-knepp
    rope: () => { burst({ type: 'lowpass', freq: 800, gain: 0.14, attack: 0.01, decay: 0.08 }); tone({ freq: 220, freq2: 150, gain: 0.1, decay: 0.08 }); burst({ type: 'bandpass', freq: 1800, q: 2, gain: 0.05, decay: 0.03, delay: 0.07 }); },   // tau: knute
    band: () => { tone({ freq: 280, freq2: 720, type: 'triangle', gain: 0.12, decay: 0.07 }); tone({ freq: 720, freq2: 340, type: 'triangle', gain: 0.09, decay: 0.12, delay: 0.07 }); },       // gummi: tvang
  };
  const battach = (kind) => use('battach', () => ATTACH[attachKind(kind)]());
  const bknot = () => use('bknot', () => { tone({ freq: 130, freq2: 70, gain: 0.2, decay: 0.07 }); burst({ type: 'highpass', freq: 2800, gain: 0.07, decay: 0.015 }); });
  const bpop = () => use('bpop', () => { tone({ freq: 700, freq2: 210, gain: 0.13, attack: 0.001, decay: 0.07 }); burst({ type: 'highpass', freq: 3500, gain: 0.05, decay: 0.012 }); });
  const bstart = () => use('bstart', () => { tone({ freq: 220, freq2: 440, type: 'triangle', gain: 0.1, decay: 0.16 }); burst({ freq: 1400, q: 1, gain: 0.06, decay: 0.05, delay: 0.1 }); });
  const barrive = () => use('barrive', () => { tone({ freq: 110, freq2: 70, gain: 0.3, decay: 0.12 }); burst({ type: 'lowpass', freq: 500, gain: 0.18, decay: 0.12 }); tone({ freq: 880, type: 'triangle', gain: 0.05, decay: 0.3, delay: 0.05 }); });
  const bstars = (n = 1) => use('bstars', () => { const k = clamp(Math.round(n) || 1, 1, 3); [523, 659, 784, 1047, 1319].slice(0, 2 + k).forEach((f, i) => tone({ freq: f, type: 'triangle', gain: 0.1, decay: 0.4, delay: 0.12 + i * 0.1 })); if (k === 3) burst({ type: 'highpass', freq: 5000, gain: 0.04, decay: 0.4, delay: 0.5 }); });

  // ---- R196: lyd på hendelser etter R99. Alle svakere enn skritt (topp under ca. 0,12), gruppe «Bygging» i mikseren ----
  const bspring = (kind = 'stretch', k = 0.5) => use('bspring', () => {   // fjær: strekk = stigende «sproing», slipp = fallende svinger
    const a = clamp(k, 0.15, 1);
    if (kind === 'release') { tone({ freq: 620, freq2: 230, type: 'triangle', gain: 0.08 * (0.5 + a / 2), attack: 0.003, decay: 0.2 }); tone({ freq: 410, freq2: 330, type: 'sine', gain: 0.05 * a, decay: 0.22, delay: 0.09 }); burst({ type: 'highpass', freq: 3000, gain: 0.03 * a, decay: 0.02 }); }
    else { tone({ freq: 230, freq2: 230 + 220 * a, type: 'triangle', gain: 0.07 * (0.5 + a / 2), attack: 0.01, decay: 0.2 }); burst({ type: 'bandpass', freq: 1400, q: 3, gain: 0.025 * a, decay: 0.06 }); }
  });
  const bpulley = (k = 0.5) => use('bpulley', () => { const a = clamp(k, 0.15, 1); burst({ type: 'bandpass', freq: 1000 + 600 * a, q: 1.6, gain: 0.14 * (0.5 + a / 2), attack: 0.004, decay: 0.07 }); tone({ freq: 300 + 120 * a, type: 'square', gain: 0.03, attack: 0.002, decay: 0.05 }); });   // trinse: tørt «rrrt»
  // R247: varsel før brudd (Familie-fysikken): tre knirker, stål stønner metallisk, tau spenner seg. Svakere enn selve bruddet.
  const bwarn = (kind = 'wood') => use('bwarn', () => {
    if (kind === 'steel') { tone({ freq: 96, freq2: 74, type: 'sawtooth', gain: 0.07, attack: 0.05, decay: 0.5 }); tone({ freq: 1180, freq2: 940, type: 'sine', gain: 0.035, attack: 0.03, decay: 0.45 }); burst({ type: 'bandpass', freq: 2400, q: 6, gain: 0.03, attack: 0.02, decay: 0.3 }); }
    else if (kind === 'rope') { tone({ freq: 330, freq2: 520, type: 'triangle', gain: 0.06, attack: 0.02, decay: 0.28 }); burst({ type: 'bandpass', freq: 3200, q: 2, gain: 0.04, attack: 0.01, decay: 0.12 }); burst({ type: 'bandpass', freq: 2600, q: 2, gain: 0.03, decay: 0.1, delay: 0.14 }); }
    else { tone({ freq: rnd(150, 190), freq2: rnd(260, 330), type: 'sawtooth', gain: 0.07, attack: 0.02, decay: 0.34 }); burst({ type: 'bandpass', freq: 900, q: 2, gain: 0.06, decay: 0.22 }); burst({ type: 'bandpass', freq: 1300, q: 3, gain: 0.04, decay: 0.12, delay: 0.16 }); }
  });
  // R341: spenning på broen. Ett knirk for hele broen etter høyeste belastning (k 0..1 = styrke, pitch = lysere nær grensen), klang per materiale.
  const btension = (mat = 'wood', k = 0.5, pitch = 1) => use('btension', () => {
    const a = clamp(k, 0.1, 1), p = clamp(pitch, 0.8, 1.8);
    if (mat === 'steel') { tone({ freq: 82 * p, freq2: 66 * p, type: 'sawtooth', gain: 0.05 * a, attack: 0.03, decay: 0.28 }); tone({ freq: 1040 * p, freq2: 900 * p, type: 'sine', gain: 0.025 * a, attack: 0.02, decay: 0.3 }); burst({ type: 'bandpass', freq: 2600, q: 7, gain: 0.02 * a, decay: 0.16 }); }
    else if (mat === 'rope') { tone({ freq: 360 * p, freq2: 470 * p, type: 'triangle', gain: 0.045 * a, attack: 0.015, decay: 0.16 }); burst({ type: 'bandpass', freq: 3000 * p, q: 3, gain: 0.03 * a, decay: 0.08 }); }
    else { tone({ freq: rnd(140, 170) * p, freq2: rnd(210, 260) * p, type: 'sawtooth', gain: 0.055 * a, attack: 0.015, decay: 0.22 }); burst({ type: 'bandpass', freq: 850 * p, q: 2, gain: 0.04 * a, decay: 0.14 }); }
  });
  // R341: komisk landing: faller ned = fløyte ned og «bonk» med sprett; i mål = «boing» og lite «tadaa»
  const bcomic = (kind = 'fall', delay = 0) => use('bcomic', () => {
    const d = Math.max(0, delay);
    if (kind === 'goal') { tone({ freq: 180, freq2: 520, type: 'sine', gain: 0.1, attack: 0.005, decay: 0.22, delay: d }); tone({ freq: 784, type: 'triangle', gain: 0.06, decay: 0.16, delay: d + 0.2 }); tone({ freq: 1047, type: 'triangle', gain: 0.06, decay: 0.3, delay: d + 0.3 }); }
    else { tone({ freq: 1400, freq2: 300, type: 'sine', gain: 0.07, attack: 0.01, decay: 0.42, delay: d }); tone({ freq: 120, freq2: 60, gain: 0.22, decay: 0.16, delay: d + 0.44 }); tone({ freq: 260, freq2: 420, type: 'triangle', gain: 0.06, decay: 0.12, delay: d + 0.52 }); tone({ freq: 300, freq2: 380, type: 'triangle', gain: 0.04, decay: 0.1, delay: d + 0.66 }); }
  });
  // R353: trollmannen: staven dunkes og et gnist-klirr (cast), stjernen suser tilbake (fly)
  const bwizard = (kind = 'cast') => use('bwizard', () => {
    if (kind === 'cast') { tone({ freq: 150, freq2: 80, gain: 0.2, attack: 0.002, decay: 0.14, delay: 0.26 }); [1319, 1568, 2093, 2637].forEach((f, i) => tone({ freq: f, type: 'triangle', gain: 0.045, decay: 0.22, delay: 0.28 + i * 0.05 })); }
    else { tone({ freq: 520, freq2: 1180, type: 'sine', gain: 0.05, attack: 0.2, decay: 0.9 }); for (let i = 0; i < 7; i++) tone({ freq: 1760 + ((i * 5) % 7) * 180, type: 'sine', gain: 0.022, decay: 0.14, delay: 0.1 + i * 0.15 }); }
  });
  // R341: kort stillhet (dur sekunder): alt dempes raskt og kommer tilbake akkurat når bruddlyden spilles
  const bhush = (dur = 0.3) => { const t = now(), g = duck.gain, d = clamp(dur, 0.05, 1); g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.03, t + 0.04); g.setValueAtTime(0.03, t + d - 0.01); g.linearRampToValueAtTime(1, t + d); };
  const blive = (kind = 'bend', k = 0.5, pitch = 1, mat = 'wood') => use('blive', () => {
    if (kind === 'creak') {   // R422: broen gir etter under tiny. Lav pitch = mye bøyning. Overtonene (sagtann + smalt sus) bærer på små høyttalere, der bassen ikke høres
      const a0 = clamp(k, 0.15, 1), a = 2.6 * a0, p = clamp(pitch, 0.5, 1.1), len = 0.2 + 0.3 * (1 - p) + 0.1 * a0;
      if (mat === 'steel') { tone({ freq: 150 * p, freq2: 118 * p, type: 'sawtooth', gain: 0.045 * a, attack: 0.04, decay: len + 0.1 }); tone({ freq: 980 * p, freq2: 860 * p, type: 'sine', gain: 0.02 * a, attack: 0.03, decay: len + 0.15 }); }
      else if (mat === 'rope' || mat === 'cable') { tone({ freq: 430 * p, freq2: 350 * p, type: 'triangle', gain: 0.05 * a, attack: 0.03, decay: len }); burst({ type: 'bandpass', freq: 2600 * p, q: 3, gain: 0.03 * a, attack: 0.02, decay: len * 0.6 }); }
      else { const f = 235 * p, deep = clamp((1 - p) / 0.45, 0, 1); tone({ freq: f, freq2: f * 0.78, type: 'sawtooth', gain: 0.05 * a * (1 - 0.6 * deep), attack: 0.03, decay: len }); tone({ freq: f * 2, freq2: f * 1.56, type: 'triangle', gain: 0.09 * a * deep, attack: 0.04, decay: len + 0.08 }); for (let i = 0; i < 3; i++) burst({ type: 'bandpass', freq: 1150 * p * p, q: 4, gain: 0.06 * a, attack: 0.004, decay: 0.05, delay: 0.02 + i * len * 0.3 }); }   // tre: tre små rykk i fibrene over en synkende tone
      return;
    }
    if (kind === 'ants') [0, 0.07, 0.15].forEach((d, i) => tone({ freq: 1750 + i * 230, type: 'triangle', gain: 0.03, attack: 0.001, decay: 0.03, delay: d }));   // små maurføtter
    else { const a = clamp(k, 0.2, 1); tone({ freq: 118, freq2: 150 + 40 * a, type: 'sawtooth', gain: 0.04 * (0.5 + a / 2), attack: 0.05, decay: 0.32 }); burst({ type: 'bandpass', freq: 800, q: 2, gain: 0.03 * a, attack: 0.04, decay: 0.2 }); }   // tregt knirk
  });
  const bhelp = (kind = 'hint') => use('bhelp', () => {
    const notes = kind === 'show' ? [523, 659, 784] : [660, 880];
    notes.forEach((f, i) => { tone({ freq: f, type: 'triangle', gain: 0.07, attack: 0.004, decay: 0.28, delay: i * 0.09 }); tone({ freq: f * 2, gain: 0.015, decay: 0.2, delay: i * 0.09 }); });
  });
  const bseq = (kind = 'start') => use('bseq', () => {
    if (kind === 'done') { tone({ freq: 330, freq2: 220, type: 'triangle', gain: 0.07, decay: 0.2 }); tone({ freq: 880, type: 'triangle', gain: 0.04, decay: 0.3, delay: 0.1 }); }
    else { burst({ type: 'bandpass', freq: 500, freq2: 1500, q: 1, gain: 0.05, attack: 0.05, decay: 0.2 }); tone({ freq: 440, freq2: 587, type: 'triangle', gain: 0.05, decay: 0.15, delay: 0.1 }); }
  });
  const breq = (kind = 'open') => use('breq', () => {
    if (kind === 'close') { tone({ freq: 620, freq2: 330, type: 'triangle', gain: 0.07, decay: 0.12 }); burst({ type: 'lowpass', freq: 900, freq2: 300, gain: 0.05, decay: 0.12 }); }
    else if (kind === 'card') { tone({ freq: 523, type: 'triangle', gain: 0.06, decay: 0.2 }); tone({ freq: 784, type: 'triangle', gain: 0.05, decay: 0.3, delay: 0.1 }); }
    else { tone({ freq: 330, freq2: 660, type: 'triangle', gain: 0.07, decay: 0.12 }); burst({ type: 'lowpass', freq: 300, freq2: 1000, gain: 0.05, decay: 0.12 }); }
  });
  const bscan = (kind = 'fit') => use('bscan', () => {
    if (kind === 'stairs') [0, 0.08, 0.16].forEach((d, i) => { tone({ freq: 150 + i * 60, freq2: 100 + i * 40, gain: 0.1, decay: 0.07, delay: d }); burst({ freq: 900 + i * 300, q: 1.2, gain: 0.05, decay: 0.03, delay: d }); });   // tre trinn
    else { burst({ type: 'bandpass', freq: 700, freq2: 2600, q: 2, gain: 0.07, attack: 0.02, decay: 0.2 }); tone({ freq: 880, type: 'triangle', gain: 0.06, decay: 0.18, delay: 0.18 }); tone({ freq: 1175, type: 'triangle', gain: 0.05, decay: 0.2, delay: 0.26 }); }   // skann: svisj + to toner
  });

  // ---- romlyd (kommer fra brettets audio.ambience) -------------------------------------
  const drip = (pan = 0) => use('drip', () => {                // én dråpe: kort «plink» med litt tunk og klikk
    tone({ freq: rnd(1900, 2500), freq2: rnd(850, 1150), gain: 0.14, attack: 0.001, decay: 0.07, pan });
    tone({ freq: rnd(280, 340), freq2: 170, gain: 0.07, attack: 0.002, decay: 0.12, delay: 0.015, pan });
    burst({ type: 'highpass', freq: 3600, gain: 0.05, decay: 0.02, pan });
  });
  const hum = (level = 0.05) => setLoop('fan', () => loopNoise(210, 0.9, 'lowpass'), clamp(level, 0, 1), 210);   // vifte / lav romtone
  const clockTick = (alt = false, delay = 0) => use('clock', () => { burst({ type: 'highpass', freq: alt ? 3000 : 3800, gain: 0.05, attack: 0.001, decay: 0.012, delay }); tone({ freq: alt ? 1250 : 1650, gain: 0.025, attack: 0.001, decay: 0.03, delay }); });
  const plink = () => use('amb', () => { const f = [1568, 1319, 1760, 1175][Math.floor(rnd(0, 4))]; tone({ freq: f, type: 'triangle', gain: 0.045, decay: 0.7 }); tone({ freq: f * 1.5, gain: 0.015, decay: 0.5 }); });
  const knock = () => use('amb', () => { tone({ freq: 140, freq2: 90, gain: 0.07, decay: 0.08 }); burst({ type: 'lowpass', freq: 600, gain: 0.04, decay: 0.06 }); });
  const gust = () => use('amb', () => burst({ type: 'bandpass', freq: 380, freq2: 650, q: 0.7, gain: 0.03, attack: 0.9, decay: 1.5 }));
  const ambEvent = (kind, pan = 0) => { if (kind === 'drip') drip(pan); else if (kind === 'clock') clockTick(false); else if (kind === 'plink') plink(); else if (kind === 'knock') knock(); else if (kind === 'gust') gust(); };
  // romtoner (R99): loop-lag fra createAmbience().loops, av (nivå 0) i meny, under vann og i bygging
  const ROOM_LAYER_SPEC = { fan: { freq: 210, q: 0.9 } };
  function amb(loopLayers, on) {
    for (const l of loopLayers || []) {
      const ch = l.loop, sp = ROOM_LAYER_SPEC[ch] || l;
      setLoop(ch, () => loopNoise(sp.freq, sp.q ?? 0.8, 'lowpass'), on ? Math.min(l.level ?? 0.04, 0.06) : 0, sp.freq);
    }
  }
  function quietLoops() { for (const k in loops) if (k !== 'fan' && now() >= (hold[k] || 0)) loops[k].g.gain.setTargetAtTime(0, now(), 0.08); }

  // ---- mikser ---------------------------------------------------------------
  const MAXLEVEL = 2;
  function setLevel(id, v) {
    if (!chan[id]) return;
    levels[id] = clamp(v, 0, MAXLEVEL);
    chan[id].gain.setTargetAtTime(levels[id], now(), 0.02);
  }
  function setLevels(obj) { for (const k in obj || {}) setLevel(k, obj[k]); }
  // spill av en lyd med typiske verdier, så den kan justeres uten å spille
  function preview(id) {
    if (id.startsWith('step:')) { const k = id.slice(5); step(k, 0.9, -1); step(k, 0.9, 1) }
    else switch (id) {
      case 'step': step('wood', 0.9, -1); step('tile', 0.9, 1); break;
      case 'land': land('wood', 16); break;
      case 'windup': windup(); break;
      case 'jump': jump(); break;
      case 'breath': use('breath', () => { breath('in', 0.7, 0.5, 0, true); breath('out', 0.7, 0.6, 0.55, true); }); break;
      case 'grab': grab(); break;
      case 'mantle': mantle(); break;
      case 'reach': reach(); break;
      case 'pickup': pickup(); break;
      case 'drop': drop('wood'); break;
      case 'shatter': shatter(); break;
      case 'crush': crush(); break;
      case 'splash': splash('flush'); break;
      case 'squash': squash(); break;
      case 'anthit': anthit(); break;
      case 'spiderhiss': spiderhiss(); break;
      case 'spiderleap': spiderleap(); break;
      case 'waspbuzz': waspbuzz(); break;
      case 'draug': draug('opp'); break;
      case 'waspdive': waspdive(); break;
      case 'bossroar': bossroar(); break;
      case 'bossbump': bossbump(); break;
      case 'fanfare': fanfare(); break;
      case 'squeak': squeak(); break;
      case 'honk': honk(); break;
      case 'creak': creak(); break;
      case 'boing': boing(); break;
      case 'tick': toyTick(); setTimeout(toyTick, 260); setTimeout(toyTick, 520); break;
      case 'crumb': crumb(3, 10); break;
      case 'bcreak': bcreak(); break;
      case 'bbreak': bbreak(); break;
      case 'bsplash': bsplash(); break;
      case 'bhop': bhop(); break;
      case 'floodwarn': floodwarn(); break;
      case 'checkpoint': checkpoint(); break;
      case 'win': win(); break;
      case 'drip': drip(-0.3); drip(0.3); break;
      case 'bplace': bplace('plank_s'); bplace('rod:steel'); bplace('rod:rope'); bplace('block'); break;
      case 'battach': battach('tape'); battach('hinge'); battach('rope'); battach('band'); break;
      case 'bknot': bknot(); break;
      case 'brod': brod('wood'); brod('steel'); break;
      case 'bpop': bpop(); break;
      case 'bstart': bstart(); break;
      case 'barrive': barrive(); break;
      case 'bstars': bstars(3); break;
      case 'bspring': bspring('stretch', 0.8); bspring('release', 0.8); break;
      case 'bpulley': bpulley(0.6); bpulley(0.9); break;
      case 'bwarn': bwarn('wood'); break;
      case 'btension': btension('wood', 0.4, 1); btension('steel', 0.8, 1.3); btension('rope', 1, 1.5); break;
      case 'bwizard': bwizard('cast'); bwizard('fly'); break;
      case 'bcomic': bcomic('fall'); bcomic('goal', 1); break;
      case 'blive': blive('creak', 0.5, 0.95); blive('ants'); break;
      case 'bhelp': bhelp('hint'); bhelp('show'); break;
      case 'bseq': bseq('start'); bseq('done'); break;
      case 'breq': breq('open'); breq('close'); break;
      case 'bscan': bscan('fit'); bscan('stairs'); break;
      case 'clock': clockTick(false); clockTick(true, 0.5); break;
      case 'amb': plink(); knock(); break;
      case 'fridge': hold.fridge = now() + 1.4; setLoop2('fridge', 'fridge', () => loopNoise(160, 1.2, 'lowpass'), 0.06, 160); break;
      case 'room': hold.room = now() + 1.4; setLoop2('room', 'room', () => loopNoise(300, 0.7, 'lowpass'), 0.06, 300); break;
      case 'fan': hold.fan = now() + 1.4; setLoop2('fan', 'fan', () => loopNoise(210, 0.9, 'lowpass'), 0.06, 210); break;
      case 'fall': hold.wind = now() + 1.4; setLoop2('wind', 'fall', () => loopNoise(500, 0.7, 'bandpass'), 0.22, 1300); break;
      case 'skid': hold.skid = now() + 1.0; setLoop2('skid', 'skid', () => loopNoise(2400, 8, 'bandpass'), 0.1, 2700); break;
      case 'scrape': hold.scrape = now() + 1.0; setLoop2('scrape', 'scrape', () => loopNoise(700, 1, 'lowpass'), 0.25, 1000); break;
    }
  }
  function setLoop2(name, channel, make, level, freq) {         // som setLoop, men uten hold, og stenges av etter hold-tiden
    const l = loops[name] || (loops[name] = use(channel, make)), t = now();
    l.g.gain.setTargetAtTime(level, t, 0.04); l.f.frequency.setTargetAtTime(freq, t, 0.05);
    l.g.gain.setTargetAtTime(0, hold[name], 0.08);
  }

  // ---- styring -------------------------------------------------------------
  const apply = () => master.gain.setTargetAtTime(muted ? 0 : volume, now(), 0.03);
  return {
    ctx, out: bus, tap: comp /* R447: alt som høres, til klippet */, step, land, roll, breath, tick, bump, windup, jump, grab, mantle, reach, fall, hwind, skid, scrape, quietLoops,
    bplace, brod, battach, bknot, bpop, bstart, barrive, bstars, bspring, bpulley, bwarn, btension, bcomic, bwizard, bhush, blive, bhelp, bseq, breq, bscan, clockTick, plink, knock, gust, ambEvent, amb,
    pickup, drop, shatter, crush, splash, squash, anthit, spiderhiss, spiderleap, waspbuzz, waspdive, draug, bossroar, bossbump, fanfare, crumb, bcreak, bbreak, bsplash, bhop, floodwarn, garden, wipe, checkpoint, win, drip, hum, squeak, honk, creak, boing, toyTick,
    setLevel, setLevels, preview, getLevels: () => ({ ...levels }), sounds: SOUND_LIST,
    resume: () => (ctx.state !== 'running' && ctx.resume && !(opts.hidden && opts.hidden()) ? Promise.resolve(ctx.resume()).catch(() => {}) : Promise.resolve()),
    suspend: () => (ctx.state === 'running' && ctx.suspend ? Promise.resolve(ctx.suspend()).catch(() => {}) : Promise.resolve()),   // R99: stille i bakgrunnen
    get lastVar() { return lastVar; },   // også 'interrupted' (iPhone)
    setBreath: (on) => { breathOn = !!on; }, isBreath: () => breathOn,
    setVolume: (v) => { volume = clamp(v, 0, 1); apply(); },
    setMuted: (m) => { muted = !!m; apply(); },
    setReverb: (v) => { wet.gain.value = v; },
    get effort() { return effort; },
    surfaces: Object.keys(STEP),
  };
}
