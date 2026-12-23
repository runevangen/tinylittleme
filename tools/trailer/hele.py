# Klipper sammen hele den stående traileren (ca. 43 s) og lager lydsporet: spillets egen musikk (tools/music_wav.cjs) og enkle lydeffekter laget her.
# Bruk: python3 tools/trailer/hele.py <mappe med bilder, én undermappe per klipp> <mappe med bad_calm/tense/win.wav> <ut.mp4>
import sys, os, wave, subprocess, tempfile
import numpy as np
SR, FPS = 44100, 30
# (klipp, første bilde, siste bilde)
KLIPP = [('20_krymp_staaende', 1, 250), ('21_klatring', 1, 120), ('22_sprettboks', 1, 57), ('23_veps', 1, 66), ('28b_edderkopp', 1, 36), ('24_sjefmaur', 1, 120), ('25_vann', 1, 112),
         ('26a_bygg', 1, 72), ('26b_ryker', 1, 108), ('26c_holder', 1, 114), ('26d_slutt', 1, 150), ('28a_draug', 1, 66)]
AT, tot = {}, 0
for k, a, b in KLIPP: AT[k[:3].rstrip('_')] = tot; tot += b - a + 1
LEN = tot / FPS; N = int(SR * LEN); out = np.zeros((N, 2)); rng = np.random.default_rng(4)
def load(n):
    w = wave.open(os.path.join(sys.argv[2], n)); assert w.getframerate() == SR and w.getnchannels() == 1, n
    x = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768; return x / (np.abs(x).max() + 1e-9)
def put(x, frame, gain=1.0, pan=0.0):
    i = int(frame / FPS * SR); x = x[:max(0, N - i)]
    out[i:i + len(x), 0] += x * gain * min(1, 1 - pan); out[i:i + len(x), 1] += x * gain * min(1, 1 + pan)
def t(d): return np.arange(int(SR * d)) / SR
def smooth(x, n): return np.convolve(x, np.ones(n) / n, 'same')
def norm(x): return x / (np.abs(x).max() + 1e-9)
def noise(d, n): return norm(smooth(rng.normal(size=int(SR * d)), n))
def fade(x, a, b): k = np.arange(len(x)) / SR; return x * np.clip(k / max(a, 1e-3), 0, 1) * np.clip((len(x) / SR - k) / max(b, 1e-3), 0, 1)
def part(x, d): return np.tile(x, int(np.ceil(d * SR / len(x))))[:int(d * SR)]
def drip(f): x = t(.16); return np.sin(2 * np.pi * (f * x + f * 1.6 * x * x)) * np.exp(-x * 30)
def dunk(f=46, d=.9): x = t(d); return np.sin(2 * np.pi * (f * x + 16 * (1 - np.exp(-x * 14)))) * np.exp(-x * 5.5)
def glid(f0, f1, d): u = t(d) / d; return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** u) / SR) * np.sin(np.pi * u) ** .5
def tapp(f=1400, d=.05): x = t(d); return np.sin(2 * np.pi * f * x) * np.exp(-x * 70)
def tre(d=.22): x = t(d); return norm(smooth(rng.normal(size=len(x)), 6)) * np.exp(-x * 26) + .6 * np.sin(2 * np.pi * 170 * x) * np.exp(-x * 20)
calm, tense, win = load('bad_calm.wav'), load('bad_tense.wav'), load('bad_win.wav')

# --- åpningen (samme som sound_krymp.py) ---
tt = np.arange(N) / SR; a, b = 112 / FPS, 186 / FPS; M = int(b * SR); k = np.clip((tt[:M] - a) / (b - a), 0, 1)
pos = np.cumsum(1 - 0.75 * k * k * (3 - 2 * k)); put(np.interp(pos, np.arange(len(calm)), calm, right=0) * np.clip(1 - (tt[:M] - b + .3) / .3, 0, 1), 0, .34)
put(fade(noise(250 / FPS, 60), .3, .5), 0, .10)
for fr, f, p in ((14, 900, -.5), (38, 1100, .5), (198, 620, -.4), (216, 700, .5)): put(drip(f), fr, .20, p)
x = t(.12); put(np.sin(2 * np.pi * (260 * x + 2600 * x * x)) * np.exp(-x * 26), 66, .5)
d = 74 / FPS; x = t(d); u = x / d; ph = 2 * np.pi * np.cumsum(900 * (0.09 ** u)) / SR
put((np.sin(ph) * .6 + np.sin(ph * 1.5 + 3 * np.sin(2 * np.pi * 6 * x)) * .25) * np.sin(np.pi * u) ** .6, 116, .22)
ns = rng.normal(size=len(x)); put(norm(smooth(ns, 14) * (1 - u) + smooth(ns, 90) * 2.4 * u) * np.sin(np.pi * u) ** .6 * u, 116, .30)
put(dunk(), 188, .75); put(noise(.9, 40) * np.exp(-t(.9) * 16), 188, .25)
for i in range(9): put(rng.normal(size=260) * np.exp(-np.arange(260) / 45), 208 + i * 2, .10 + .012 * i, .2 + .05 * i)
x = t(.26); put(np.sin(2 * np.pi * (420 * x + 700 * x * x)) * np.sin(np.pi * x / .26), 230, .26, .4)

# --- eventyret: den spente musikken bygger seg opp til vannet er over ---
A = 201; d = (AT['26a'] - A) / FPS; m = part(tense, d) * np.linspace(.75, 1.15, int(d * SR)); put(fade(m, 1.2, .25), A, .44)
for n, g in (('21', .5), ('24', .7), ('25', .55)): put(dunk(40, 1.1), AT[n], g)
for n in ('22', '23', '28b'): put(dunk(52, .5), AT[n], .4)
z = AT['21']
for i in range(10): put(noise(.12, 10) * np.exp(-t(.12) * 30), z + 6 + i * 11, .10, .15 * (-1) ** i)
z = AT['22']; x = t(.7); put(np.sin(2 * np.pi * (190 * x + 60 * x * x) + 5 * np.sin(2 * np.pi * 15 * x) * np.exp(-x * 3)) * np.exp(-x * 4), z + 9, .36); put(glid(300, 900, .5), z + 10, .12); put(dunk(60, .5), z + 47, .5)
z = AT['23']; x = t(1.35); put(fade(np.sign(np.sin(2 * np.pi * np.cumsum(150 + 14 * np.sin(2 * np.pi * 5 * x) + 90 * np.clip((x - .9) / .35, 0, 1)) / SR)), .1, .1) * (.4 + .6 * x / 1.35), z, .09, -.3); put(noise(.4, 12) * np.sin(np.pi * t(.4) / .4), z + 27, .22); put(dunk(64, .5), z + 39, .6)
z = AT['28b']; put(glid(1500, 420, .5), z, .10); put(dunk(66, .5), z + 9, .5); [put(tapp(2300, .03), z + 14 + i * 2, .12, .2) for i in range(7)]
z = AT['24']; x = t(1.1); put(fade(norm(smooth(np.sin(2 * np.pi * np.cumsum(70 + 26 * np.sin(np.pi * x / 1.1)) / SR) * (1 + .8 * np.sin(2 * np.pi * 27 * x)) + .4 * rng.normal(size=len(x)), 8)), .15, .4), z + 8, .42)
for i in range(4): put(dunk(50, .4), z + 26 + i * 5, .32 + .08 * i)
put(dunk(42, 1), z + 48, .6); [put(tapp(f, .3) + .5 * np.sin(2 * np.pi * f * t(.3)) * np.exp(-t(.3) * 12), z + 58 + i * 6, .12, .3 * (-1) ** i) for i, f in enumerate((1046, 1318, 1568, 1318))]; put(glid(280, 640, .3), z + 84, .16); put(dunk(54, .8), z + 101, .8); put(tre(.3), z + 101, .4)
z = AT['25']; d = 112 / FPS; put(fade(noise(d, 34) * (.6 + .4 * np.sin(2 * np.pi * .7 * t(d))), .3, .1) * np.linspace(.5, 1.2, int(d * SR)), z, .26); [put(drip(f), z + fr, .16, p) for fr, f, p in ((10, 500, -.4), (31, 620, .5), (55, 440, -.2), (80, 560, .4))]

# --- broene ---
z = AT['26a']; put(fade(part(calm, 100 / FPS), .05, .4), z, .22)
for i in range(1, 12): put(tapp(900 + 70 * i) + .5 * tre(.05)[:int(SR * .05)], z + 6 + i * 4, .30, .06 * (i - 6))
z = AT['26b']; B = dict(knak=int(os.environ.get('KNAK', 26)), fall=int(os.environ.get('FALL', 64)), land=int(os.environ.get('LAND', 84)))
for i in range(4): put(fade(noise(.18, 24) * np.sin(2 * np.pi * (90 + 12 * i) * t(.18)), .02, .08), z + 2 + i * 5, .3)
put(tre(.4), z + B['knak'], .9); put(dunk(48, .7), z + B['knak'], .5); put(tre(.3), z + B['knak'] + 9, .55, .3); put(tre(.3), z + B['knak'] + 20, .45, -.3)
put(glid(1100, 240, (B['land'] - B['fall']) / FPS + .1), z + B['fall'], .16); put(dunk(56, .7), z + B['land'], .8); put(tre(.3), z + B['land'] + 5, .4, .4)
z = AT['26c']; d = (AT['28a'] - z) / FPS; put(fade(part(win, d), .02, .6), z, .46); put(dunk(44, 1), z, .5)
z = AT['26d']; x = t(2.4); ch = sum(np.sin(2 * np.pi * f * x) * g for f, g in ((220, .5), (277.2, .4), (329.6, .4), (440, .35), (659.3, .15))); put(ch * np.exp(-x * 1.4) * np.clip(x / .02, 0, 1), z + 62, .20); put(dunk(44, 1), z + 62, .45)
# --- etter logoen: Dodraugen ---
z = AT['28a']; put(fade(noise(66 / FPS, 60), .2, .3), z, .08); put(drip(760), z + 8, .3, -.3); put(drip(620), z + 16, .3, .3)
for i in range(6): put(drip(240 + 45 * i), z + 21 + i * 2, .34, .2 * (-1) ** i)
x = t(.3); put(np.sin(2 * np.pi * (330 * x + 500 * x * x)) * np.sin(np.pi * x / .3), z + 44, .3)

for dl, g in ((.071, .20), (.113, .13)): n = int(dl * SR); out[n:, 0] += out[:-n, 1] * g; out[n:, 1] += out[:-n, 0] * g
out *= np.clip((LEN - tt) / .3, 0, 1)[:, None] * np.clip(tt / .15, 0, 1)[:, None]
out = np.tanh(out * 1.15); out = out / np.abs(out).max() * .86
with tempfile.TemporaryDirectory() as tmp:
    lyd = os.path.join(tmp, 'lyd.wav')
    w = wave.open(lyd, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes()); w.close()
    j = 0
    for kl, a, b in KLIPP:
        for i in range(a, b + 1):
            f = os.path.abspath(os.path.join(sys.argv[1], kl, f'{i:04d}.png'))
            if not os.path.exists(f): sys.exit('mangler ' + f)
            j += 1; os.symlink(f, os.path.join(tmp, f'{j:05d}.png'))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', os.path.join(tmp, '%05d.png'), '-i', lyd, '-vf', 'eq=contrast=1.05:saturation=1.08', '-c:v', 'libx264', '-preset', 'medium', '-crf', os.environ.get('CRF', '19'), '-maxrate', os.environ.get('RATE', '12M'), '-bufsize', '24M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', sys.argv[3]], check=True)
print('ok', round(LEN, 1), 's', {k: round(v / FPS, 1) for k, v in AT.items()})
