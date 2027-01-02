#!/usr/bin/env python3
"""Ny grafikk i Barnerommet (beta): teksturene til beta3d/*.webp. Kjør: python3 tools/beta_tex.py [navn …]
Alt er regnet ut (sømløs støy), ingen bilder utenfra. Normalkart: +x = u mot høyre, +y = v opp (three, flipY)."""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = os.environ.get('OUT', os.path.join(ROOT, 'beta3d')); os.makedirs(OUT, exist_ok=True)
ONLY = set(sys.argv[1:])
A = json.load(open(os.path.join(ROOT, 'tools/beta_rom_atlas.json')))

def uv(w, h=None):
    h = h or w; x = (np.arange(w) + .5) / w; y = (np.arange(h) + .5) / h
    return np.meshgrid(x, y)
def vn(u, v, fx, fy, seed=0):
    """sømløs verdistøy med fx × fy ruter over bildet"""
    g = np.random.default_rng(seed + fx * 131 + fy * 7919).random((fy, fx)).astype(np.float32)
    x = u * fx; y = v * fy; xi = np.floor(x).astype(int); yi = np.floor(y).astype(int); f = x - xi; k = y - yi
    a = f * f * f * (f * (f * 6 - 15) + 10); b = k * k * k * (k * (k * 6 - 15) + 10); x0 = xi % fx; x1 = (xi + 1) % fx; y0 = yi % fy; y1 = (yi + 1) % fy
    return (g[y0, x0] * (1 - a) + g[y0, x1] * a) * (1 - b) + (g[y1, x0] * (1 - a) + g[y1, x1] * a) * b
def fbm(u, v, fx, fy, o=4, seed=0, gain=.5):
    s = 0; t = 0; a = 1
    for i in range(o): s = s + a * vn(u, v, fx << i, fy << i, seed + i * 17); t += a; a *= gain
    return s / t
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def col(h): return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], np.float32) / 255
def mix(a, b, t): t = np.asarray(t)[..., None]; return a * (1 - t) + b * t
def blur(a, r):
    """sømløs uskarphet"""
    n = max(1, int(r * 3)); k = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * r * r)); k /= k.sum(); o = np.zeros_like(a)
    for i, w in zip(range(-n, n + 1), k): o += np.roll(a, i, 0) * w
    p = np.zeros_like(a)
    for i, w in zip(range(-n, n + 1), k): p += np.roll(o, i, 1) * w
    return p
def save(name, a, q=80, size=None):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im = im.resize(size, Image.LANCZOS) if size else im
    f = os.path.join(OUT, name + '.webp'); im.save(f + '.tmp', 'WEBP', quality=min(95, q + 8), method=6); os.replace(f + '.tmp', f); print(name, im.size, os.path.getsize(f) // 1024, 'kB', flush=True)
def normal(name, h, k, q=82, size=None):
    """h: høyde i piksler"""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * k
    n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); save(name, n * .5 + .5, q, size)
def star(x, y, r, pts=5, inner=.45, rot=0):
    """myk, avrundet stjerne: >0 inne (avstand i samme enhet som r)"""
    a = np.arctan2(y, x) + rot; d = np.hypot(x, y); w = np.abs(((a * pts / (2 * np.pi)) % 1) - .5) * 2; return r * (inner + (1 - inner) * ss(0, 1, w) ** 1.15) - d
JOBS = {}
def job(f): JOBS[f.__name__] = f; return f

def grain(u, v, fx, fy, seed):
    """åretegning: myke årringer som bukter seg langs u, tynne fiberstreker og fine porer"""
    warp = fbm(u, v, fx, fy, 3, seed) * 1.9 + fbm(u, v, fx * 2, fy * 3, 2, seed + 5) * .3
    x = v * fy * 2 + warp * 1.5; saw = x - np.floor(x); rings = np.where(saw < .8, saw / .8, (1 - saw) / .2); rings = ss(0, 1, rings) ** 1.5      # myk opp, brå ned: som ekte årringer
    fib = fbm(u, v, fx * 6, fy * 60, 2, seed + 9); soft = fbm(u, v, fx, fy * 5, 3, seed + 21)
    pore = ss(.74, .92, vn(u, v, fx * 16, fy * 110, seed + 33)) * ss(.2, .8, rings)
    return rings, fib, soft, pore

def knots(u, v, n, ax, ay, seed, r=(.012, .022)):
    """kvister: (skyv av årene, mørk kjerne)"""
    g = np.random.default_rng(seed); core = np.zeros_like(u); push = np.zeros_like(u)
    for _ in range(n):
        x, y, R = g.random(), g.random(), g.uniform(*r); dx = (u - x + .5) % 1 - .5; dy = (v - y + .5) % 1 - .5; d = np.hypot(dx * ax, dy * ay * 1.25) / R; push += np.sign(dy) * np.exp(-(d / 2.6) ** 2) * R / ay * 1.6; core = np.maximum(core, ss(1.15, .75, d) * (.72 + .28 * np.sin(d * 11)))
    return push, core

@job
def gulv():
    n = 1024; u, v = uv(n); rows = 8; c = np.zeros((n, n, 3)); H = np.zeros((n, n)); rng = np.random.default_rng(4)
    for k in range(rows):
        y0 = k * n // rows; y1 = (k + 1) * n // rows; off = [0, .46, .2, .71, .35, .88, .12, .6][k]; U = (u[y0:y1] + off) % 1; V = v[y0:y1]; q = V * rows - k
        nb = 2; bi = np.floor(U * nb).astype(int); ub = U * nb - bi; pu, kn = knots(U, V, 3, 1, 1, 60 + k, (.007, .012))
        r, f, s, p = grain(U, (V - pu) % 1, 2, 8, 40 + k * 3); tone = np.choose(bi, rng.uniform(.8, 1.1, nb)); warm = np.choose(bi, rng.uniform(0, 1, nb))
        t = np.clip(.1 + r * .4 + (f - .5) * .5 + (s - .5) * .8, 0, 1); C = mix(mix(col(0xd99a58), col(0xe2a566), warm), mix(col(0x96561f), col(0xa4642c), warm), t)
        C = C * (1 - .22 * p[..., None]) * tone[..., None]; C = mix(C, col(0x5c3214), kn * .85)
        ed = np.minimum(q, 1 - q) * n / rows; ee = np.minimum(ub, 1 - ub) * n / nb; e = np.minimum(ed, ee)
        gap = ss(.9, 2.8, e); worn = ss(13, 2, e) * (fbm(U, V, 12, 48, 3, 77 + k)); C = mix(C, col(0xecc088), worn * .34); C = mix(col(0x6e4826) * (.75 + .25 * gap[..., None]), C, .12 + .88 * gap)
        for b in range(nb):                       # spikre i endene
            for sx in (.022, .978):
                for sy in (.22, .78):
                    d = np.hypot((ub - sx) * n / nb, (q - sy) * n / rows); C = mix(C, col(0x46362a), (bi == b) * ss(4.0, 2.8, d) * .85); H[y0:y1] -= (bi == b) * ss(4.5, 3, d) * .8
        c[y0:y1] = C; H[y0:y1] += ss(.3, 6, e) * 2.8 + (f - .5) * .55 - r * .35 - p * .4
    im = Image.new('L', (n, n)); dr = ImageDraw.Draw(im)      # riper
    for _ in range(40):
        x, y = rng.uniform(0, n, 2); a = rng.normal(0, .5); l = rng.uniform(20, 120); dr.line([(x, y), (x + np.cos(a) * l, y + np.sin(a) * l)], fill=int(rng.uniform(40, 130)))
    sc = np.asarray(im.filter(ImageFilter.GaussianBlur(.6)), np.float32) / 255; c = mix(c, col(0xecc898), sc * .45); H -= sc * .7
    c *= (.94 + .12 * fbm(u, v, 3, 3, 3, 9))[..., None]; save('gulv', c, 84); normal('gulv_n', H, 1.15, 80, (512, 512))

@job
def tre():
    """heltre furu/eik: rette, tette årer langs u. Brede tonebånd på tvers gjør at hvert bord (med egen forskyvning) får sin egen tone"""
    w, h = 1024, 512; u, v = uv(w, h); pu, kn = knots(u, v, 2, 2, 1, 73, (.011, .018))
    warp = (fbm(u, v, 1, 2, 2, 301) - .5) * .11 + (fbm(u, v, 3, 5, 2, 302) - .5) * .016; V = (v - pu * .9 + warp) % 1
    dens = V * 24 + 1.3 * np.sin(2 * np.pi * V * 2) + .8 * np.sin(2 * np.pi * V * 5 + 1); saw = dens - np.floor(dens); r = np.where(saw < .78, saw / .78, (1 - saw) / .22); r = ss(0, 1, r) ** 1.4      # tette årringer, ujevn avstand
    st = .45 + .55 * fbm(V * 0 + .5, V, 2, 24, 1, 303); fib = fbm(u, V, 7, 150, 2, 304); soft = fbm(u, V, 2, 12, 2, 305); tone = fbm(u, v, 1, 3, 2, 306)
    t = np.clip(.16 + r * st * .30 + (fib - .5) * .34 + (soft - .5) * .26, 0, 1); c = mix(col(0xfff6e6), col(0xcf9f6a), t); c = mix(c, col(0x7d5430), kn * .6); c *= (.9 + .2 * tone)[..., None]
    save('tre', c, 84); normal('tre_n', -r * st * .55 + (fib - .5) * .8 - kn * .8, .9, 78, (512, 512))

@job
def maling():
    n = 512; u, v = uv(n); st = fbm(u, v, 3, 70, 3, 60); bl = fbm(u, v, 4, 4, 4, 61); ch = ss(.73, .78, fbm(u, v, 12, 12, 4, 62))
    c = np.ones((n, n, 3)) * (.93 + .05 * bl + .035 * (st - .5))[..., None]; c = mix(c, c * col(0xe8d2b4), ss(.55, .8, fbm(u, v, 3, 3, 4, 63)) * .14)
    im = Image.new('L', (n, n)); dr = ImageDraw.Draw(im); rng = np.random.default_rng(3)
    for _ in range(30): x, y = rng.uniform(0, n, 2); a = rng.uniform(0, 6.3); l = rng.uniform(4, 20); dr.line([(x, y), (x + np.cos(a) * l, y + np.sin(a) * l)], fill=int(rng.uniform(40, 120)))
    sc = np.asarray(im.filter(ImageFilter.GaussianBlur(.7)), np.float32) / 255; c *= (1 - .1 * sc)[..., None]; c = mix(c, c * .9, ch * .2)
    save('maling', c, 78, (256, 256)); normal('maling_n', (st - .5) * 2.2 - ch * .8 - sc * 1.2, 1.0, 76, (256, 256))

@job
def vegg():
    """12 x 6 enheter: 4 x 2 figurer. Strukturen er egen, tett flis (vegg_n, normalRepeat)"""
    w, h = 2048, 1024; u, v = uv(w, h); x = u * 4; y = v * 2; pap = fbm(u, v, 180, 90, 2, 5); big = fbm(u, v, 4, 2, 4, 6); ink = .84 + .16 * ss(.25, .6, fbm(u, v, 80, 40, 3, 90))
    c = mix(col(0x8fb4c8), col(0xa3c5d5), big * .7 + pap * .3); cream = col(0xfbefcf); gold = col(0xf3d489); wh = col(0xe9f1f0)
    for j in range(-1, 3):
        for i in range(-1, 5):
            r = np.random.default_rng((j % 2) * 17 + (i % 4) + 5); cx = i + .5 + r.uniform(-.17, .17); cy = j + .5 + r.uniform(-.17, .17); k = (i % 4 + 2 * (j % 2)) % 4; dx = x - cx; dy = y - cy
            if k in (0, 2): m = ss(-.005, .005, star(dx, dy, .19 if k == 0 else .14, rot=r.uniform(0, 6))); C = cream if k == 0 else gold
            elif k == 1: m = ss(.152, .145, np.hypot(dx, dy)) * ss(.121, .128, np.hypot(dx - .065, dy + .03)); C = gold
            else:
                m = np.zeros_like(u)
                for ax, ay, ar in ((-.1, .03, .075), (0, -.01, .1), (.11, .03, .07)): m = np.maximum(m, ss(ar + .004, ar - .004, np.hypot(dx - ax, dy - ay)))
                m = np.maximum(m, ss(.2, .194, np.abs(dx)) * ss(.016, .008, np.abs(dy - .07) - .03)) * ss(.106, .1, dy); C = wh
            c = mix(c, C, m * ink)
            for (ax, ay) in ((.5, .02), (.02, .5)):
                m = ss(.032, .025, np.hypot(dx - ax, dy - ay)); c = mix(c, cream, m * .8)
    c *= (.965 + .07 * pap)[..., None]; save('vegg', c, 82, (1024, 512))
    n = 512; u, v = uv(n); N = 60; sl = fbm(u, v, 5, N, 2, 91); sv = fbm(u, v, N, 5, 2, 92); wx = np.sin(u * N * 2 * np.pi); wy = np.sin(v * N * 2 * np.pi)      # fin strie: tråder på tvers og langs, noen tykkere enn andre
    H = np.maximum((.5 + .5 * wy) * (.35 + 1.1 * sl), (.5 + .5 * wx) * (.3 + .9 * sv)) * 2.1 + fbm(u, v, 24, 24, 3, 93) * 2.4 + fbm(u, v, 130, 130, 1, 94) * .7
    normal('vegg_n', H, .46, 80, (256, 256))

@job
def vev():
    n = 512; u, v = uv(n); N = 64; x = u * N; y = v * N; xi = np.floor(x); yi = np.floor(y); o = (xi + yi) % 2; a = np.sin((x % 1) * np.pi); b = np.sin((y % 1) * np.pi)
    th = np.where(o > 0, a ** .5 * (.55 + .45 * np.abs(np.sin((y % 1) * np.pi))), b ** .5 * (.55 + .45 * np.abs(np.sin((x % 1) * np.pi)))); fz = fbm(u, v, 128, 128, 2, 3); sl = np.where(o > 0, vn(u, v, N, 8, 4), vn(u, v, 8, N, 5)); z = fbm(u, v, 4, 4, 4, 6)
    t = .74 + .2 * th + .09 * (sl - .5) + .1 * (z - .5) + .05 * (fz - .5); c = t[..., None] * np.array([1, .995, .985]); save('vev', c, 72); normal('vev_n', th * 2.0 + fz * .7 + sl * .8, .8, 74)

@job
def striper():
    """tynt, hvitt gardinstoff med myke blå striper og små prikker"""
    w, h = 1024, 512; u, v = uv(w, h); x = u * 4 % 1; sm = lambda c, b: ss(b + .012, b - .012, np.abs(x - c)); c = np.ones((h, w, 3)) * (.95 + .05 * fbm(u, v, 128, 64, 2, 41))[..., None]; blue = col(0x8fb9dc); rose = col(0xf0a9a0)
    c = mix(c, c * blue, sm(.5, .13)); c = mix(c, c * blue, np.maximum(sm(.31, .012), sm(.69, .012))); d = np.hypot(np.minimum(x, 1 - x) / 4 * 2, (v * 4 % 1 - .5) / 4); c = mix(c, c * rose, ss(.032, .026, d)); save('striper', c, 84, (256, 128))

@job
def dyne():
    n = 1024; u, v = uv(n); S = 4; x = u * S; y = v * S; z = fbm(u, v, 5, 5, 4, 30); cr = fbm(u, v, 6, 6, 4, 31); wv = np.sin(u * 2 * np.pi * 256) * np.sin(v * 2 * np.pi * 256)
    c = mix(col(0x4a7cb8), col(0x6a9ad0), z * .8 + .1) ; cream = col(0xfdf3d8); gold = col(0xf6d27c); m0 = np.zeros_like(u)
    for j in range(-1, S + 1):
        for i in range(-1, S + 1):
            r = np.random.default_rng((j % S) * 31 + (i % S) * 7 + 2); big = (i + j) % 2 == 0; cx = i + .5 + r.uniform(-.08, .08); cy = j + .5 + r.uniform(-.08, .08)
            m = ss(-.01, .01, star(x - cx, y - cy, .3 if big else .13, rot=r.uniform(0, 6))); c = mix(c, cream if big or (i % S) % 2 else gold, m * .95); m0 = np.maximum(m0, m)
            for q in range(3): a = r.uniform(0, 6.3); d = r.uniform(.42, .5); c = mix(c, cream, ss(.03, .02, np.hypot(x - cx - np.cos(a) * d, y - cy - np.sin(a) * d)) * .85)
    c *= (.95 + .05 * wv + .08 * (cr - .5))[..., None]; save('dyne', c, 82, (512, 512))
    wx = fbm(u, v, 3, 3, 3, 51) - .5; wy = fbm(u, v, 3, 3, 3, 52) - .5; U = (u + wx * .22) % 1; V = (v + wy * .22) % 1; f1 = 1 - np.abs(2 * vn(U, V, 4, 7, 53) - 1); f2 = 1 - np.abs(2 * vn(U, V, 8, 5, 54) - 1); H = blur(f1 ** 2 * 26 + f2 ** 2 * 15, 5) + cr * 9 + wv * .25
    normal('dyne_n', H, .62, 86, (512, 512))

def tuster(X, Y, N=36, seed=70):
    """garnender i et ujevnt rutenett (sømløst for hver N): avstand til nærmeste, til nest nærmeste, og midten av den nærmeste"""
    J = np.random.default_rng(seed).uniform(-.33, .33, (N, N, 2)); xi = np.floor(X).astype(int); yi = np.floor(Y).astype(int); d1 = np.full(X.shape, 9.); d2 = d1.copy(); cx = X * 0; cy = X * 0
    for j in (-1, 0, 1):
        for i in (-1, 0, 1):
            a = xi + i; b = yi + j; q = J[b % N, a % N]; px = a + .5 + q[..., 0]; py = b + .5 + q[..., 1]; d = np.hypot(X - px, Y - py); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1); cx = np.where(m, px, cx); cy = np.where(m, py, cy)
    return d1, d2, cx, cy

@job
def teppe():
    """en fjerdedel av teppet (speiles): u 0..1 = fra venstre kant til midten (12 enheter), v 0..1 = fra nedre kant til midten (10)"""
    # hver garnende har én farge
    n = 2048; U, V = uv(n); V = 1 - V; d1, d2, tx, ty = tuster(U * 144 + (fbm(U, V, 440, 400, 1, 76) - .5) * .5, V * 120 + (fbm(U, V, 440, 400, 1, 77) - .5) * .5); X = np.clip(tx / 12, 0, 12); Y = np.clip(ty / 12, 0, 10); e = np.minimum(X, Y); dx = 12 - X; dy = 10 - Y; rng = np.random.default_rng(8)
    wob = (fbm(U, V, 30, 30, 2, 12) - .5) * .05; e = e + wob; D = np.hypot(dx, dy) + wob; a = np.arctan2(dy, dx)
    cream = col(0xf1e4cb); teal = col(0x3f7a93); pink = col(0xe2a08c); gold = col(0xf0bd55); red = col(0xcf5f4d); mint = col(0x93bfa4)
    c = np.ones((n, n, 3)) * pink; P = lambda m, k: mix(c, k, m)
    sc = (np.hypot((X + 20) % 1.6 - .8, (Y + 20) % 1.6 - .8)); c = P(ss(.17, .11, sc) * (D > 7.9) * (e > 2.3), cream)
    c = P(ss(7.75, 7.65, D), teal); c = P(ss(7.25, 7.15, D), cream); c = P(ss(6.9, 6.8, D), mint)
    ray = np.cos(a * 16); R1 = 3.1 + 2.6 * ss(-.1, .9, ray); c = P(ss(.06, -.06, D - R1), gold); c = P(ss(2.95, 2.85, D), cream); c = P(ss(2.6, 2.5, D), red); c = P(ss(.05, -.05, D - 1.7 - .25 * np.cos(a * 8)), gold)
    for sx, sy in ((3.6, 3.4),): c = P(ss(-.05, .05, star(X - sx, Y - sy, 1.0, rot=.4)), gold)
    c = P(ss(2.05, 1.95, e), cream); c = P(ss(1.8, 1.7, e), teal); zig = np.abs(((np.where(X < Y, Y, X)) % 1.0) - .5) * .9; c = P(ss(.06, -.06, np.abs(e - .95 - (zig - .22)) - .12), cream); c = P(ss(.35, .25, e), cream); c = P(ss(.12, .06, e), red * .9 + .05)
    big = fbm(U, V, 4, 4, 3, 6); tone = np.random.default_rng(71).random(4096)[(np.floor(tx) * 37 + np.floor(ty) * 101).astype(int) % 4096]
    c *= (.9 + .13 * (tone - .5) + .08 * (big - .5) - .1 * ss(.16, .0, d2 - d1))[..., None]; save('teppe', c, 76, (1024, 1024))
    # luven: 3 x 3 enheter, egen flis som gjentas uten speiling (normalRepeat)
    u, v = uv(1024); v = 1 - v; w1 = fbm(u, v, 110, 110, 2, 76) - .5; w2 = fbm(u, v, 110, 110, 2, 77) - .5; x = u * 36 + w1 * .55; y = v * 36 + w2 * .55; d1, d2, tx, ty = tuster(x, y)
    N = (np.floor(tx) % 36 * 36 + np.floor(ty) % 36).astype(int); R = np.random.default_rng(72); r1 = R.random(1296)[N]; lean = R.uniform(0, 6.28, 1296)[N]; rx = x - tx; ry = y - ty; side = rx * np.cos(lean) + ry * np.sin(lean); tvers = -rx * np.sin(lean) + ry * np.cos(lean)
    dome = np.clip(1 - (d1 / .72) ** 2, 0, 1) * (.7 + .6 * r1) + side * .35; traad = np.sin(tvers * 30 + side * 7 + r1 * 20) * ss(.75, .2, d1); fib = fbm(u, v, 220, 220, 2, 74)      # rund, litt skjev dott med tråder i
    normal('teppe_n', blur(dome * 9 + traad * 1.3 + fib * 6 + fbm(u, v, 6, 6, 3, 75) * 14, .9), .5, 82, (512, 512))

@job
def hage():
    """utsikten bak ruta: uskarp, malt hage i morgenlys (himmel, trær, blomstereng). Ikke et romsmateriale: «view» i rom.json"""
    n = 1024; u, v = uv(n); rng = np.random.default_rng(21); hz = .58; c = mix(col(0x8fc8ec), col(0xfdf0d2), ss(0, hz, v) ** 1.25)
    cl = fbm(u, v, 3, 7, 5, 211); c = mix(c, col(0xffffff), ss(.5, .72, cl) * ss(.5, .2, v) * .85); d = np.hypot(u - .2, v - .2); c = c + (np.exp(-(d / .2) ** 2) * .35)[..., None] * col(0xffe2a0)
    hill = lambda b, a, f, s: b + a * (vn(u, v * 0 + .5, f, 1, s) - .5) * 2
    for b, a, f, s, k0, k1 in ((.53, .03, 4, 212, 0xa9cdbd, 0xc4dcb8), (.565, .025, 3, 213, 0x8fbf8c, 0xb5d48c)): t = hill(b, a, f, s); c = mix(c, mix(col(k0), col(k1), ss(.4, .7, fbm(u, v, 12, 12, 3, s))), ss(-.004, .004, v - t))
    def blobs(c, cx, cy, rx, ry, m, dark, mid, light, size):      # løvkrone: mange malte dotter, lys fra venstre oppe
        for q in range(m):
            a = rng.uniform(0, 6.28); r = rng.random() ** .5; x = cx + np.cos(a) * r * rx; y = cy + np.sin(a) * r * ry; lt = np.clip(.5 - (x - cx) / rx * .3 - (y - cy) / ry * .5 + rng.normal(0, .14) + (q / m - .5) * .35, 0, 1); R = size * rng.uniform(.6, 1.2); k = col(dark) * (1 - lt) ** 1.3 + col(mid) * (1 - abs(2 * lt - 1)) * .6 + col(light) * lt ** 1.5
            x0, x1 = max(0, int((x - R * 1.2) * n)), min(n, int((x + R * 1.2) * n) + 1); y0, y1 = max(0, int((y - R * 1.2) * n)), min(n, int((y + R * 1.2) * n) + 1)
            if x1 > x0 and y1 > y0: uu = u[y0:y1, x0:x1]; vv = v[y0:y1, x0:x1]; c[y0:y1, x0:x1] = mix(c[y0:y1, x0:x1], np.clip(k, 0, 1), ss(1.1, .75, np.hypot(uu - x, vv - y) / R) * .9)
    def stem(c, x, y0, y1, w): m = ss(w, w * .7, np.abs(u - x - .012 * np.sin(v * 14)) ) * (v > y0) * (v < y1); c[:] = mix(c, mix(col(0xa87c54), col(0x6d4a33), ss(-w, w, u - x)), m)
    for x in np.linspace(.02, .98, 9): blobs(c, x + rng.uniform(-.03, .03), .5 + rng.uniform(-.02, .02), .07, .06, 60, 0x5f9a78, 0x86b886, 0xc8dc98, .022)
    eng = ss(.6, 1, v); g = mix(mix(col(0xbcd873), col(0x86b856), eng), col(0x5d9a48), ss(.45, .7, fbm(u, v, 6, 40, 3, 214)) * (.3 + .5 * eng)); c[:] = mix(c, g, ss(hill(.6, .012, 3, 215) - .006, hill(.6, .012, 3, 215) + .006, v))
    for x, y0, cy, rx, ry, m, pal in ((.84, .3, .3, .2, .2, 420, (0x3f7f4c, 0x72ac54, 0xd2e07c)), (.1, .42, .43, .13, .12, 260, (0x4a8a58, 0x86b65c, 0xe0e68a)), (.47, .5, .5, .065, .055, 140, (0xd98a9c, 0xf0b3bd, 0xffe4e2))): stem(c, x, y0, .64 if rx > .1 else .605, rx * .1); blobs(c, x, cy, rx, ry, m, *pal, rx * .2)
    for x in np.linspace(.0, 1, 12): blobs(c, x, .625, .05, .02, 24, 0x4f8c4a, 0x7fb356, 0xc2d870, .014)
    pal = [col(k) for k in (0xf2604f, 0xfbd14e, 0xffffff, 0xf59ab5, 0x8f7fd6, 0xff9c4a)]
    for q in range(900):      # blomster: små langt borte, store nær
        t = rng.random() ** .8; y = .65 + .36 * t; x = rng.random(); R = .0022 + .011 * t ** 1.5; k = pal[int(vn(np.array([x]), np.array([t]), 7, 5, 216)[0] * 9 + rng.integers(0, 2)) % 6]; x0, x1 = max(0, int((x - R * 1.3) * n)), min(n, int((x + R * 1.3) * n) + 2); y0, y1 = max(0, int((y - R * 1.3) * n)), min(n, int((y + R * 1.3) * n) + 2)
        if x1 > x0 and y1 > y0: uu = u[y0:y1, x0:x1]; vv = v[y0:y1, x0:x1]; c[y0:y1, x0:x1] = mix(c[y0:y1, x0:x1], k * rng.uniform(.88, 1.05), ss(1.15, .7, np.hypot(uu - x, (vv - y) * 1.25) / R) * .95)
    c = mix(c, col(0xfff0cc), .1 * ss(.9, .3, v) + .06); im = Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.6)); save('hage', np.asarray(im, np.float32) / 255, 78)

@job
def atlas():
    n = A['size']; im = Image.new('RGB', (n, n), (200, 190, 170)); rough = Image.new('L', (n, n), 170); d = ImageDraw.Draw(im); dr = ImageDraw.Draw(rough); C = A['cells']; W = A['swatches']; rng = np.random.default_rng(2)
    SC = 4
    def font(s, b=True): return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if b else ''), s)
    def cell(name, fn, r=170, bg=(246, 239, 221)):
        x, y, w, h = C[name]; t = Image.new('RGB', (w * SC, h * SC), bg); q = ImageDraw.Draw(t); fn(q, w * SC, h * SC, t); im.paste(t.resize((w, h), Image.LANCZOS), (x, y)); dr.rectangle([x, y, x + w - 1, y + h - 1], fill=r)
    def st(q, x, y, r, f, rot=0, inner=.5): q.polygon([(x + np.sin(i * np.pi / 5 + rot) * (r if i % 2 == 0 else r * inner), y - np.cos(i * np.pi / 5 + rot) * (r if i % 2 == 0 else r * inner)) for i in range(10)], fill=f)
    def el(q, x, y, rx, ry, f): q.ellipse([x - rx, y - ry, x + rx, y + ry], fill=f)
    def kritt(t, k=10):
        a = np.asarray(t, np.float32); h, w = a.shape[:2]; u, v = uv(w, h); z = fbm(u, v, 24, 24, 3, k); a = a * (.93 + .14 * z)[..., None]; t.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))
    def ballong(q, w, h, t):
        for i in range(h): k = i / h; q.line([(0, i), (w, i)], fill=tuple(int(a * (1 - k) + b * k) for a, b in zip((126, 190, 224), (222, 238, 232))))
        for x, y, s in ((.22, .2, 1), (.8, .36, .8), (.55, .1, .6), (.16, .55, .7)):
            for ax, ay, r in ((-.07, .01, .045), (0, -.015, .06), (.075, .01, .042)): el(q, w * (x + ax * s), h * y + w * ay * s, w * r * s, w * r * s * .8, (252, 250, 244))
        el(q, w * .82, h * .13, w * .085, w * .085, (248, 206, 92)); [q.line([(w * .82 + np.cos(a) * w * .105, h * .13 + np.sin(a) * w * .105), (w * .82 + np.cos(a) * w * .14, h * .13 + np.sin(a) * w * .14)], fill=(248, 206, 92), width=14) for a in np.arange(0, 6.28, .628)]
        el(q, w * .2, h * 1.04, w * .55, h * .24, (120, 172, 104)); el(q, w * .85, h * 1.06, w * .55, h * .22, (148, 192, 112)); q.polygon([(w * .62, h * .87), (w * .72, h * .74), (w * .82, h * .87)], fill=(74, 128, 84)); q.polygon([(w * .7, h * .9), (w * .78, h * .79), (w * .86, h * .9)], fill=(90, 146, 92))
        cx, cy, R = w * .46, h * .38, w * .22
        for i, f in enumerate(((214, 84, 66), (250, 236, 206), (238, 176, 72), (250, 236, 206), (214, 84, 66))): s = R * (1 - i * .215); el(q, cx, cy, s, R * 1.16, f)
        q.polygon([(cx - R * .72, cy + R * .8), (cx + R * .72, cy + R * .8), (cx + R * .2, cy + R * 1.5), (cx - R * .2, cy + R * 1.5)], fill=(206, 74, 58)); [q.line([(cx + s * R * .2, cy + R * 1.5), (cx + s * R * .2, cy + R * 1.9)], fill=(92, 62, 40), width=8) for s in (-1, 1)]
        q.rounded_rectangle([cx - R * .28, cy + R * 1.85, cx + R * .28, cy + R * 2.25], 16, fill=(168, 112, 64)); [q.line([(cx - R * .28, cy + R * k), (cx + R * .28, cy + R * k)], fill=(128, 82, 44), width=6) for k in (1.95, 2.1)]; el(q, cx, cy + R * 1.78, R * .13, R * .13, (244, 204, 168)); kritt(t)
    def bjorn(q, w, h, t):
        q.rectangle([0, 0, w, h], fill=(244, 168, 96)); [st(q, w * x, h * y, w * r, (252, 214, 140), a) for x, y, r, a in ((.14, .16, .05, 0), (.86, .2, .06, .4), (.16, .7, .045, .8), (.88, .72, .05, .2), (.5, .07, .035, 0))]
        b, l, k = (128, 82, 50), (226, 184, 136), (52, 34, 24); el(q, w * .5, h * .92, w * .3, h * .3, b); el(q, w * .5, h * .96, w * .18, h * .2, l); [el(q, w * x, h * .24, w * .095, w * .095, b) for x in (.31, .69)]; [el(q, w * x, h * .24, w * .052, w * .052, l) for x in (.31, .69)]; el(q, w * .5, h * .42, w * .26, w * .235, b); el(q, w * .5, h * .5, w * .12, w * .09, l); el(q, w * .5, h * .465, w * .04, w * .028, k); [el(q, w * x, h * .385, w * .026, w * .03, k) for x in (.4, .6)]; [el(q, w * (x + .008), h * .376, w * .009, w * .009, (255, 255, 255)) for x in (.4, .6)]; q.arc([w * .45, h * .48, w * .5, h * .54], 20, 160, fill=k, width=8); q.arc([w * .5, h * .48, w * .55, h * .54], 20, 160, fill=k, width=8); [el(q, w * x, h * .47, w * .03, w * .02, (226, 130, 100)) for x in (.33, .67)]
        q.polygon([(w * .5, h * .665), (w * .36, h * .61), (w * .36, h * .73)], fill=(74, 134, 156)); q.polygon([(w * .5, h * .665), (w * .64, h * .61), (w * .64, h * .73)], fill=(74, 134, 156)); el(q, w * .5, h * .668, w * .035, w * .035, (52, 104, 126)); kritt(t, 11)
    cell('plakat1', ballong, 215); cell('plakat2', bjorn, 215)
    def spill(q, w, h, t):
        q.rectangle([0, 0, w, h], fill=(112, 78, 170)); m = h * .06; q.rounded_rectangle([m, m, w - m, h - m], 30, outline=(250, 214, 120), width=10)
        for i in range(9): f = ((240, 98, 84), (250, 206, 92), (96, 184, 140), (92, 156, 214))[i % 4]; a = i / 8; q.rounded_rectangle([w * (.06 + a * .8), h * (.72 + .1 * np.sin(a * 6.28)), w * (.06 + a * .8) + w * .075, h * (.72 + .1 * np.sin(a * 6.28)) + h * .15], 12, fill=f)
        q.text((w * .5, h * .36), 'STJERNEJAKT', font=font(int(h * .18)), fill=(255, 244, 214), anchor='mm'); st(q, w * .09, h * .2, h * .1, (250, 206, 92)); st(q, w * .91, h * .2, h * .1, (250, 206, 92)); st(q, w * .5, h * .14, h * .07, (250, 206, 92))
    def spills(q, w, h, t): q.rectangle([0, 0, w, h], fill=(96, 64, 150)); q.text((w * .5, h * .5), 'STJERNEJAKT', font=font(int(h * .4)), fill=(255, 236, 190), anchor='mm'); st(q, w * .06, h * .5, h * .28, (250, 206, 92)); st(q, w * .94, h * .5, h * .28, (250, 206, 92))
    cell('spill_lokk', spill, 120); cell('spill_side', spills, 120)
    def sider(q, w, h, t):
        q.rectangle([0, 0, w, h], fill=(240, 230, 206))
        for y in range(0, h, 6): k = int(rng.uniform(200, 250)); q.line([(0, y), (w, y)], fill=(k, k - 10, k - 32), width=3)
    cell('sider', sider, 230)
    def bokr(bg, t1): return lambda q, w, h, t: (q.rectangle([0, 0, w, h], fill=bg), [q.rectangle([w * x, 0, w * x + 14, h], fill=(244, 210, 130)) for x in (.05, .09, .9, .94)], q.text((w * .5, h * .5), t1, font=font(int(h * .55)), fill=(252, 238, 206), anchor='mm'))
    cell('bok1r', bokr((188, 74, 52), 'TROLL OG TRÆR'), 150); cell('bok2r', bokr((62, 122, 92), 'ALT OM MAUR'), 150); cell('bok3r', bokr((52, 98, 132), 'EVENTYR'), 150)
    def bok1(q, w, h, t):
        q.rectangle([0, 0, w, h], fill=(50, 96, 130)); q.rounded_rectangle([w * .09, h * .07, w * .95, h * .93], 24, outline=(240, 206, 126), width=10); q.rectangle([0, 0, w * .045, h], fill=(40, 80, 112))
        q.text((w * .52, h * .22), 'EVENTYR', font=font(int(h * .17)), fill=(252, 238, 206), anchor='mm'); el(q, w * .52, h * .62, h * .24, h * .24, (244, 212, 134)); el(q, w * .575, h * .58, h * .2, h * .2, (50, 96, 130)); [st(q, w * x, h * y, h * r, (252, 238, 206), a) for x, y, r, a in ((.24, .5, .06, 0), (.78, .44, .05, .5), (.84, .7, .07, .2), (.2, .78, .045, .9), (.6, .6, .05, .3))]
    cell('bok1', bok1, 140)
    def hbok(q, w, h, t): q.rectangle([0, 0, w, h], fill=(204, 154, 62)); [q.rectangle([0, h * y, w, h * y + 16], fill=(122, 76, 32)) for y in (.06, .1, .88, .92)]; t2 = Image.new('RGB', (int(h * .7), w), (204, 154, 62)); ImageDraw.Draw(t2).text((t2.width / 2, w / 2), 'ROBOT RUSK', font=font(int(w * .33)), fill=(84, 48, 20), anchor='mm'); t.paste(t2.rotate(-90, expand=True), (0, int(h * .15)))
    def hbokf(q, w, h, t): q.rectangle([0, 0, w, h], fill=(214, 164, 70)); q.rounded_rectangle([w * .08, h * .05, w * .92, h * .95], 20, outline=(122, 76, 32), width=10); q.rounded_rectangle([w * .28, h * .34, w * .72, h * .6], 24, fill=(96, 138, 150)); [el(q, w * x, h * .46, w * .06, w * .06, (252, 240, 200)) for x in (.4, .6)]; q.rectangle([w * .34, h * .62, w * .66, h * .82], fill=(118, 160, 170)); q.text((w * .5, h * .18), 'RUSK', font=font(int(w * .24)), fill=(84, 48, 20), anchor='mm')
    cell('hyllebok', hbok, 150); cell('hyllebok_f', hbokf, 150)
    def maal(q, w, h, t):
        q.rectangle([0, 0, w, h], fill=(250, 226, 150)); q.rectangle([0, 0, 12, h], fill=(226, 120, 84))
        for i in range(0, 29): y = h * (1 - i / 29) - 8; L = i % 5 == 0; q.line([(12, y), (w * (.5 if L else .28), y)], fill=(96, 66, 40), width=8 if L else 5); L and i and q.text((w * .54, y), str(i * 5), font=font(50), fill=(96, 66, 40), anchor='lm')
        for y, f in ((.1, (96, 160, 180)), (.44, (206, 96, 78)), (.72, (110, 160, 104))): st(q, w * .72, h * (y + .03), w * .17, f, y * 9)
    cell('maal', maal, 210)
    def teg1(q, w, h, t): q.rectangle([0, 0, w, h], fill=(252, 250, 242)); q.line([(w * .06, h * .84), (w * .94, h * .8)], fill=(92, 160, 88), width=22); q.polygon([(w * .3, h * .46), (w * .46, h * .24), (w * .62, h * .46)], outline=(206, 72, 56), width=14); q.rectangle([w * .33, h * .46, w * .59, h * .82], outline=(58, 104, 168), width=14); q.rectangle([w * .42, h * .6, w * .5, h * .82], outline=(150, 92, 46), width=12); [q.line([(w * .84, h * .2), (w * (.84 + .1 * np.cos(a)), h * .2 + w * .1 * np.sin(a))], fill=(244, 190, 50), width=12) for a in np.arange(0, 6.3, .7)]; q.ellipse([w * .79, h * .13, w * .89, h * .27], fill=(248, 204, 72)); [(q.line([(w * .74, h * .6), (w * .74, h * .8)], fill=(96, 62, 120), width=12), q.ellipse([w * .7, h * .48, w * .78, h * .6], outline=(96, 62, 120), width=12), q.line([(w * .67, h * .68), (w * .81, h * .64)], fill=(96, 62, 120), width=12))]
    def teg2(q, w, h, t): q.rectangle([0, 0, w, h], fill=(252, 248, 236)); [q.arc([w * .5 - r, h * .86 - r, w * .5 + r, h * .86 + r], 180, 360, fill=f, width=30) for r, f in ((230, (208, 76, 62)), (198, (242, 158, 60)), (166, (246, 210, 84)), (134, (102, 168, 104)), (102, (74, 128, 186)))]; [st(q, w * x, h * y, 30, (244, 196, 70), x * 5) for x, y in ((.12, .2), (.88, .24), (.5, .1))]; q.text((w * .5, h * .93), 'TINY', font=font(56), fill=(96, 62, 120), anchor='mm')
    cell('tegning1', teg1, 235); cell('tegning2', teg2, 235)
    for i, (a, b) in enumerate((((222, 104, 84), (252, 232, 206)), ((246, 196, 88), (222, 130, 60)), ((104, 164, 176), (244, 240, 224)), ((136, 178, 124), (250, 236, 190)))): cell('vimpel%d' % (i + 1), lambda q, w, h, t: (q.rectangle([0, 0, w, h], fill=a), [el(q, w * (x + .125 * (y % 2)) * 1.0, h * (y * .25 + .125), w * .05, w * .05, b) for x in np.arange(0, 1.1, .25) for y in range(4)]), 235)
    def dekk(q, w, h, t): q.rectangle([0, 0, w, h], fill=(38, 38, 42)); el(q, w / 2, h / 2, w * .5, h * .5, (46, 46, 50)); [el(q, w / 2, h / 2, w * r, h * r, f) for r, f in ((.33, (28, 28, 30)), (.3, (236, 232, 222)), (.24, (214, 208, 196)), (.09, (150, 146, 138)))]; [el(q, w / 2 + np.cos(a) * w * .165, h / 2 + np.sin(a) * h * .165, w * .035, h * .035, (120, 116, 110)) for a in np.arange(0, 6.2, 1.2566)]
    cell('bildekk', dekk, 110)
    cell('lykt', lambda q, w, h, t: (q.rectangle([0, 0, w, h], fill=(214, 212, 204)), el(q, w / 2, h / 2, w * .4, h * .4, (255, 248, 216)), el(q, w * .42, h * .42, w * .14, h * .14, (255, 255, 255))), 40)
    cell('grill', lambda q, w, h, t: (q.rectangle([0, 0, w, h], fill=(226, 226, 222)), [q.rounded_rectangle([w * .08, h * y, w * .92, h * y + h * .11], 6, fill=(60, 62, 66)) for y in (.14, .36, .58, .8)]), 90)
    cell('skilt', lambda q, w, h, t: (q.rectangle([0, 0, w, h], fill=(250, 246, 232)), q.rounded_rectangle([6, 6, w - 6, h - 6], 14, outline=(60, 62, 66), width=8), q.text((w / 2, h / 2), 'TLM 1', font=font(int(h * .55)), fill=(44, 46, 52), anchor='mm')), 120)
    cell('buss_rute', lambda q, w, h, t: ([q.line([(0, i), (w, i)], fill=tuple(int(a + (b - a) * i / h) for a, b in zip((176, 216, 232), (226, 240, 240)))) for i in range(h)], q.polygon([(w * .1, h), (w * .3, 0), (w * .42, 0), (w * .22, h)], fill=(240, 248, 248)), q.polygon([(w * .3, h), (w * .5, 0), (w * .54, 0), (w * .34, h)], fill=(240, 248, 248))), 30)
    cell('stikk', lambda q, w, h, t: (q.rectangle([0, 0, w, h], fill=(238, 234, 224)), el(q, w / 2, h / 2, w * .42, h * .42, (222, 217, 205)), [el(q, w * x, h / 2, w * .07, h * .07, (60, 54, 48)) for x in (.34, .66)]), 90)
    cell('bryter', lambda q, w, h, t: (q.rectangle([0, 0, w, h], fill=(242, 238, 228)), q.rectangle([0, h * .48, w, h * .52], fill=(206, 200, 188))), 90)
    V = dict(rosa=(0xe79aa6, 120), rosa_lys=(0xf7ded9, 150), blaa=(0x5f97c9, 120), blaa_lys=(0xdbe8ef, 150), gul=(0xf0bf4c, 120), gul_lys=(0xfaefcc, 150), rod=(0xcf4f41, 120), groenn=(0x4f9e6b, 120), groenn_lys=(0xdcebd8, 150), turkis=(0x3f8f94, 60), lilla=(0x6e4ea4, 130), orange=(0xe98a3f, 130), krem=(0xf3e7cb, 210), hvit=(0xf6f2e8, 110), sort=(0x26262a, 130), graa=(0x8c8f92, 100), tre_lys=(0xe6c08c, 170), tre_mork=(0xa06a36, 170), papir=(0xf7f1e0, 230), glass=(0xbcdce8, 20), blyantgul=(0xf2b632, 90), blyantrod=(0xd5452f, 90), blyantblaa=(0x3d74b8, 90), grafitt=(0x3a3a40, 120), keramikk=(0x3e8f97, 35), keramikk_m=(0xe9dfc8, 60), kopp=(0xd2583e, 40), tau=(0xe9dcbd, 235), knapp=(0xd9b98a, 120), brun=(0x7b4d2c, 190), moerk=(0x3b2a1e, 220))
    a = np.asarray(im, np.float32).copy(); ro = np.asarray(rough, np.float32).copy(); u, v = uv(64); z = fbm(u, v, 3, 3, 4, 1); f = fbm(u, v, 24, 24, 2, 2); f2 = fbm(u, v, 2, 20, 3, 3)
    for i, nm in enumerate(W['names']):
        x = W['x0'] + (i % W['cols']) * 64; y = W['y0'] + (i // W['cols']) * 64; h, r = V[nm]; t = .95 + .1 * (z - .5) + .05 * (f - .5) + (.28 * (f2 - .5) if nm.startswith('tre') or nm == 'brun' else 0) + (.14 * (f - .5) if r > 200 else 0); a[y:y + 64, x:x + 64] = np.clip(col(h) * 255 * 1.03 * t[..., None], 0, 255); ro[y:y + 64, x:x + 64] = np.clip(r + 30 * (z - .5), 0, 255)
    save('atlas', a / 255, 88); save('atlas_r', ro / 255, 80, (256, 256))

if __name__ == '__main__':
    for k, f in JOBS.items():
        if not ONLY or k in ONLY: f()
