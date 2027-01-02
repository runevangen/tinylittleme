#!/usr/bin/env python3
"""Ny grafikk i Badet (beta, R476): teksturene til beta3d/bad/*.webp. Kjør: python3 tools/beta_tex_bad.py [navn …]
Stoff, luv, strie og hage kopieres fra Barnerommet. Fliser, tapet, flettverk, matter og atlas er egne. Alt er regnet ut. Speilbildet er tatt av rommet selv: node tools/beta_speil.cjs, så atlas på nytt."""
import json, os, shutil, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); UT = os.environ.get('OUT', os.path.join(ROOT, 'beta3d/bad')); os.environ['OUT'] = UT
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
from beta_tex import np, Image, ImageDraw, uv, fbm, vn, ss, col, mix, save, normal, tuster, blur
LIKE = ['vegg_n', 'vev', 'vev_n', 'teppe_n', 'hage']
A = json.load(open(os.path.join(ROOT, 'tools/beta_rom_atlas_bad.json')))

def fliser(n, nx, ny, off, hy=1.0, seed=1, edge=3.2):
    """-> rute (i, j), dekning (0 i fugen), høyde og en egen tone per flis. hy: andelen av høyden som er fliser"""
    u, v = uv(n); y = v / hy * ny; j = np.floor(y); x = u * nx + (off * (j % 2)); i = np.floor(x) % nx; fx = x - np.floor(x); fy = y - j
    d = np.minimum(np.minimum(fx, 1 - fx) * n / nx, np.minimum(fy, 1 - fy) * n * hy / ny); wob = (fbm(u, v, 40, 40, 2, seed + 9) - .5) * 1.2; d = d + wob; k = ss(edge - 1.1, edge + .9, d)
    R = np.random.default_rng(seed); t = R.random((64, 64))[j.astype(int) % 64, i.astype(int) % 64]; tx, ty = [R.uniform(-1, 1, (64, 64))[j.astype(int) % 64, i.astype(int) % 64] for _ in range(2)]
    h = ss(0, 11, d - edge + 2) * 3.2 + (fx - .5) * tx * 2.0 + (fy - .5) * ty * 2.0 + fbm(u, v, 9, 9, 3, seed + 3) * 5; return u, v, i, j, k, h * k, t

def gulv():
    """24 x 24 enheter: rutete fliser i terrakotta og krem"""
    u, v, i, j, k, h, t = fliser(2048, 8, 8, 0, 1, 21, 4.5); z = fbm(u, v, 12, 12, 4, 22); f = fbm(u, v, 90, 90, 2, 23); q = np.clip(t * .6 + z * .5 - .05, 0, 1)
    c = np.where((((i + j) % 2) > 0)[..., None], mix(col(0xc87850), col(0xe09a6e), q), mix(col(0xe8dabf), col(0xf7eed9), q)); c = c * (.96 + .08 * (f - .5) + .02)[..., None]
    c = mix(mix(col(0xb9a78e), col(0xcfc0a8), z), c, k); save('gulv', c, 82, (1024, 1024)); normal('gulv_n', h, .5, 84, (512, 512))

def flis():
    """20 enheter bred; høyden er hele brystningen: fliser 0-20,6 og bordet med bølgen 20,6-21,9 (øverst i bildet)"""
    n = 2048; H = 21.9; top = 1.3 / H; u, v = uv(n); yb = 1 - v; hy = 1 - top; vf = np.clip(yb / hy, 0, .99999)
    # fliser regnes nedenfra
    nx, ny = 6, 12; y = vf * ny; j = np.floor(y); x = u * nx + .5 * (j % 2); i = np.floor(x) % nx; fx = x - np.floor(x); fy = y - j; d = np.minimum(np.minimum(fx, 1 - fx) * n / nx, np.minimum(fy, 1 - fy) * n * hy / ny) + (fbm(u, v, 40, 40, 2, 39) - .5) * 1.4
    k = ss(4.0, 6.0, d); R = np.random.default_rng(31); I = i.astype(int); J = j.astype(int); t = R.random((16, 16))[J, I]; tx = R.uniform(-1, 1, (16, 16))[J, I]; ty = R.uniform(-1, 1, (16, 16))[J, I]; z = fbm(u, v, 12, 12, 4, 32); f = fbm(u, v, 5, 5, 3, 33)
    q = np.clip(t * .62 + z * .45 - .04, 0, 1); c = mix(col(0x6eaca0), col(0xaadaca), q) * (.95 + .1 * f)[..., None]; c = mix(c, col(0xcfe8dc), ss(20, 8, d) * ss(.5, 1, fy) * .22); c = mix(mix(col(0xd4d2bc), col(0xe6e4d2), z), c, k)
    h = (ss(0, 20, d - 4) * 4.5 + (fx - .5) * tx * 5 + (fy - .5) * ty * 2.5 + z * 6) * k
    b = (yb - hy) / top; ib = b > 0; bb = mix(col(0x2a5570), col(0x3d7490), fbm(u, v, 24, 12, 3, 34)); w = .5 + .2 * np.sin(u * 2 * np.pi * 8); m = ss(.125, .085, np.abs(b - w)); bb = mix(bb, col(0xf3e7c8), m); e = np.maximum(ss(.13, .1, b), ss(.87, .9, b)); bb = mix(bb, col(0xefe3c4), e); fug = ss(.02, .035, np.abs(((u * 8) % 1) - .5) * -1 + .5); bb = mix(col(0xcfc6aa), bb, fug)
    c = np.where(ib[..., None], bb, c); h = np.where(ib, 4 + m * 2.5 + e * 3, h); save('flis', c, 82, (1024, 1024)); normal('flis_n', h, .42, 84, (512, 512))

def tapet():
    """24 x 12 enheter: tynne bobleringer på varm krem"""
    w, h = 2048, 1024; u, v = uv(w, h); pap = fbm(u, v, 180, 90, 2, 5); big = fbm(u, v, 4, 2, 4, 6); ink = .75 + .25 * ss(.25, .6, fbm(u, v, 80, 40, 3, 90)); c = mix(col(0xf0e4c8), col(0xf9f0db), big * .7 + pap * .3); X = u * 24; Y = v * 12; R = np.random.default_rng(14)
    for j in range(3):
        for i in range(6):
            x0 = i * 4 + (j % 2) * 2 + 1 + R.uniform(-.5, .5); y0 = j * 4 + 2 + R.uniform(-.6, .6)
            for k, (dx, dy, r) in enumerate(((0, 0, R.uniform(.42, .6)), (.75, -.65, .2), (-.35, -1.0, .12))):
                x = (X - x0 - dx + 12) % 24 - 12; y = (Y - y0 - dy + 6) % 12 - 6; d = np.hypot(x, y); m = ss(.055, .03, np.abs(d - r)); g = ss(.045, .02, np.abs(d - r * .62)) * (x < 0) * (y < 0) * (np.abs(x - y) < r * .45); c = mix(c, col(0x9cc4b8) if k != 1 else col(0xe2a888), np.clip(m + g * .8, 0, 1) * ink)
    c *= (.97 + .06 * pap)[..., None]; save('tapet', c, 82, (1024, 512))

def flettverk(n=1024, nx=12, ny=24, seed=51):
    u, v = uv(n); x = u * nx; y = v * ny; i = np.floor(x); j = np.floor(y); o = (i + j) % 2; sx = np.sin((x % 1) * np.pi); sy = np.sin((y % 1) * np.pi); tone = np.random.default_rng(seed).random((ny, nx))[j.astype(int), i.astype(int)]
    over = np.where(o > 0, sy ** .6 * (.45 + .55 * sx), sy ** .6 * (.42 - .3 * sx)); stake = ss(.16, .05, np.abs((x % 1) - .0)) + ss(.84, .95, x % 1); fib = fbm(u, v, 24, 192, 2, seed + 1); h = over + .1 * (fib - .5); t = np.clip(h * .95 + .22 * (tone - .5) + .2 * (fib - .5), 0, 1)
    c = mix(col(0x80552e), col(0xf0cd96), t) * (.94 + .12 * fbm(u, v, 4, 4, 3, seed + 2))[..., None]; return c, h, stake

def flett():
    c, h, s = flettverk(); save('flett', c, 80, (512, 512)); normal('flett_n', blur(h * 15, 1.1), .62, 82, (512, 512))

def matte():
    """tre matter i ett bilde (36 piksler per enhet): bad (18 x 12, liggende), kar (10,4 x 8,4) og dør (8,8 x 4)"""
    w, h = 1024, 512; S = 2; im = np.ones((h * S, w * S, 3)) * col(0xe2d4b4); krem = col(0xeee0c0); kant = col(0xf6ecd2)
    for (x, y, W, H, a, seed) in ((0, 0, 648, 432, 0x4a9088, 1), (648, 0, 376, 304, 0xcf7150, 2), (648, 304, 320, 148, 0x40708a, 3)):
        W2, H2 = W * S, H * S; u, v = uv(W2, H2); X = u * W / 36; Y = v * H / 36; wob = (fbm(u, v, 20, 20, 2, seed) - .5) * .09; e = np.minimum(np.minimum(X, W / 36 - X), np.minimum(Y, H / 36 - Y)) + wob; d1, d2, tx, ty = tuster(X * 7, Y * 7, 64, 70 + seed)
        s = ((tx / 7 + wob) % 2.4) < 1.2; c = np.where(s[..., None], col(a), krem)
        for k, q in ((1.45, kant), (1.05, col(a)), (.5, kant)): c = mix(c, q, ss(k + .04, k - .04, e))
        tone = np.random.default_rng(71).random(4096)[(np.floor(tx) * 37 + np.floor(ty) * 101).astype(int) % 4096]; c = c * (.9 + .16 * (tone - .5) + .1 * (fbm(u, v, 4, 4, 3, 6) - .5) - .12 * ss(.16, 0, d2 - d1))[..., None]; im[y * S:y * S + H2, x * S:x * S + W2] = c
    save('matte', im, 78, (1024, 512))

def atlas():
    W, H = A['size'], A['h']; a = np.ones((H, W, 3), np.float32) * col(0xe8dcc4); r = np.full((H, W), 170, np.float32); C = A['cells']; S = A['swatches']
    def tre(h, lo, hi, kn, seed, malt=0):
        u, v = uv(1024, h); q = h / 512; V = (v * q + (fbm(u, v, 2, 2, 2, seed) - .5) * .05) % 1; dens = V * 17 + 1.2 * np.sin(2 * np.pi * V * 3 + seed) + (fbm(u, v, 2, 3, 2, seed + 1) - .5) * 1.6; s = dens - np.floor(dens); rg = ss(0, 1, np.where(s < .78, s / .78, (1 - s) / .22)) ** 1.4
        fib = fbm(u, v, 8, int(90 * q) + 8, 2, seed + 2); soft = fbm(u, v, 3, 8, 3, seed + 3); tone = fbm(u, v, 3, 2, 2, seed + 4)
        if malt: t = np.clip(.5 + (fib - .5) * .6 + (soft - .5) * .7 - rg * .16, 0, 1); c = mix(col(lo), col(hi), t); sl = ss(.7, .82, fbm(u, v, 20, 40, 3, seed + 5)); c = mix(c, c * 1.16 + .02, sl * .5)
        else: t = np.clip(.14 + rg * .3 + (fib - .5) * .5 + (soft - .5) * .4, 0, 1); c = mix(col(hi), col(lo), t)
        return c * (.93 + .14 * tone)[..., None]
    for i, (n, lo, hi, m) in enumerate((('eik', 0xb98750, 0xf0cc98, 0), ('valnott', 0x8a5632, 0xcb935f, 0), ('krem', 0xdfcba2, 0xf3e6c6, 1), ('salvie', 0x5f8472, 0x82a892, 1), ('korall', 0xc4654a, 0xe08a68, 1), ('blaa', 0x2f5e78, 0x4a86a0, 1), ('hvit', 0xe6dece, 0xf6f0e2, 1))):
        x, y, w, h = C[n]; a[y:y + h, x:x + w] = tre(h, lo, hi, 0, 100 + i * 20, m); r[y:y + h, x:x + w] = 120 if m else 145
    # speilet: et bilde av rommet selv
    x, y, w, h = C['speil']; f = os.path.join(ROOT, 'tools/beta_speil_bad.webp')
    if os.path.exists(f): a[y:y + h, x:x + w] = np.asarray(Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS), np.float32) / 255 * 1.0; q = a[y:y + h, x:x + w]; a[y:y + h, x:x + w] = 1 - (1 - np.clip(q, 0, 1)) ** 1.55   # lyskartet demper bildet, så det løftes litt
    else: u, v = uv(w, h); a[y:y + h, x:x + w] = mix(col(0xd8d4c4), col(0x8fb0a8), v)
    r[y:y + h, x:x + w] = 20
    x, y, w, h = C['flettverk']; c, _, _ = flettverk(512, 6, 12, 61); a[y:y + h, x:x + w] = np.asarray(Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS), np.float32) / 255; r[y:y + h, x:x + w] = 215
    V = dict(por=(0xf8f5ec, 30), vann=(0xa6d6da, 8), messing=(0xdba84e, 50), blaa_k=(0x33718c, 50), klut=(0xdc8560, 245), glass=(0xcfeee4, 14), tann=(0x70b09e, 40), rod=(0xd8583c, 70), bust=(0xf4efe2, 200), f1=(0xd8583c, 60), f2=(0xf0c058, 60), f3=(0x4f8ea8, 60), f4=(0xe8dcc0, 60), f5=(0x6fae9c, 60), blad=(0x4f8f52, 170), blad2=(0x7cba6c, 170), terrakotta=(0xd8785a, 110), jord=(0x5a3d28, 245), pose=(0xdcc296, 240), kors=(0xd2643f, 140), skygge=(0x3a2a20, 200), kremkl=(0xf2e6c8, 245), gronn_k=(0x4f9a90, 50))
    u, v = uv(64); z = fbm(u, v, 3, 3, 4, 1); f = fbm(u, v, 24, 24, 2, 2); N = np.zeros((64, 64))
    for i, nm in enumerate(S['names']):
        x = S['x0'] + (i % S['cols']) * 64; y = S['y0'] + (i // S['cols']) * 64; h, q = V[nm]; a[y:y + 64, x:x + 64] = col(h) * (.985 + (N if q < 100 else .03 * (z - .5)) + (.14 * (f - .5) if q > 200 else 0))[..., None]; r[y:y + 64, x:x + 64] = q
    save('atlas', a, 86); save('atlas_r', np.repeat(r[..., None] / 255, 3, 2), 82, (W // 4, H // 4))

if __name__ == '__main__':
    vil = sys.argv[1:]
    for k in LIKE:
        if not vil or k in vil: shutil.copyfile(os.path.join(ROOT, 'beta3d', k + '.webp'), os.path.join(UT, k + '.webp'))
    for f in (gulv, flis, tapet, flett, matte, atlas):
        if not vil or f.__name__ in vil: f()
