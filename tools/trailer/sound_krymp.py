# Lydspor til 20_krymp_staaende (11 s): spillets egen musikk (tools/music_wav.cjs) som bremses ned når figuren krymper, og enkle lydeffekter laget her.
# Bruk: python3 tools/trailer/sound_krymp.py <bad_calm.wav> <bad_tense.wav> <ut.wav>
import sys, wave
import numpy as np
SR, FPS, LEN = 44100, 30, 11.0
N = int(SR * LEN); out = np.zeros((N, 2)); rng = np.random.default_rng(4)
def load(p):
    w = wave.open(p); assert w.getframerate() == SR and w.getnchannels() == 1, p
    return np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768
def put(x, frame, gain=1.0, pan=0.0):
    i = int(frame / FPS * SR); x = x[:max(0, N - i)]
    out[i:i + len(x), 0] += x * gain * min(1, 1 - pan); out[i:i + len(x), 1] += x * gain * min(1, 1 + pan)
def t(d): return np.arange(int(SR * d)) / SR
def smooth(x, n): return np.convolve(x, np.ones(n) / n, 'same')
def norm(x): return x / (np.abs(x).max() + 1e-9)
calm, tense = norm(load(sys.argv[1])), norm(load(sys.argv[2]))
# musikken: vanlig fart fram til krympingen, så bremser den som en plate (1 -> 0,25), og den spente varianten kommer inn på gulvet
tt = np.arange(N) / SR; a, b = 112 / FPS, 186 / FPS; k = np.clip((tt - a) / (b - a), 0, 1)
pos = np.cumsum(1 - 0.75 * k * k * (3 - 2 * k)); m = np.interp(pos, np.arange(len(calm)), calm, right=0) * np.clip(1 - (tt - b + .3) / .3, 0, 1)
put(m, 0, .34)
te = tense[:N - int(6.7 * SR)] * np.clip(t(LEN - 6.7) / 1.2, 0, 1); put(te, 6.7 * FPS, .42)
# romtone og drypp
put(smooth(rng.normal(size=N), 60), 0, .10)
def drip(f): x = t(.16); return np.sin(2 * np.pi * (f * x + f * 1.6 * x * x)) * np.exp(-x * 30)
for fr, f, p in ((14, 900, -.5), (38, 1100, .5), (198, 620, -.4), (216, 700, .5), (262, 640, -.5)): put(drip(f), fr, .20, p)
# «plopp» når tabletten er tatt
x = t(.12); put(np.sin(2 * np.pi * (260 * x + 2600 * x * x)) * np.exp(-x * 26), 66, .5)
# krympingen: fallende tone og sus, så dunk ved landing
d = 74 / FPS; x = t(d); u = x / d; f = 900 * (0.09 ** u); ph = 2 * np.pi * np.cumsum(f) / SR; env = np.sin(np.pi * np.clip(u, 0, 1)) ** .6
put((np.sin(ph) * .6 + np.sin(ph * 1.5 + 3 * np.sin(2 * np.pi * 6 * x)) * .25) * env, 116, .22)
ns = rng.normal(size=len(x)); put(norm(smooth(ns, 14) * (1 - u) + smooth(ns, 90) * 2.4 * u) * env * u, 116, .30)
x = t(.9); put(np.sin(2 * np.pi * (46 * x + 16 * (1 - np.exp(-x * 14)))) * np.exp(-x * 5.5), 188, .75); put(norm(smooth(rng.normal(size=len(x)), 40)) * np.exp(-x * 16), 188, .25)
# maurens skritt: små tikk når den går, og et spørrende pip når den stopper
for i in range(9): put(rng.normal(size=260) * np.exp(-np.arange(260) / 45), 208 + i * 2, .10 + .012 * i, .2 + .05 * i)
x = t(.26); put(np.sin(2 * np.pi * (420 * x + 700 * x * x)) * np.sin(np.pi * x / .26), 230, .26, .4)
# logoen: varm akkord
x = t(2.0); ch = sum(np.sin(2 * np.pi * f * x) * g for f, g in ((220, .5), (277.2, .4), (329.6, .4), (440, .35), (659.3, .15))); put(ch * np.exp(-x * 1.5) * np.clip(x / .02, 0, 1), 270, .20)
# enkelt rom (to ekko) og fade
for dl, g in ((.071, .22), (.113, .15)): n = int(dl * SR); out[n:, 0] += out[:-n, 1] * g; out[n:, 1] += out[:-n, 0] * g
out *= np.clip((LEN - tt) / .5, 0, 1)[:, None] * np.clip(tt / .15, 0, 1)[:, None]
out = np.tanh(out * 1.15); out = out / np.abs(out).max() * .84
w = wave.open(sys.argv[3], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes()); w.close(); print('ok', out.shape)
