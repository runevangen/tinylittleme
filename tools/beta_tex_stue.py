#!/usr/bin/env python3
"""Ny grafikk i Stua (beta, R475): teksturene til beta3d/stue/*.webp. Kjør: python3 tools/beta_tex_stue.py [navn …]
Flatene som er like i alle rom (gulv, tre, maling, stoff, luv, strie, hage) kopieres fra Barnerommet. Tapetet, teppet og atlaset er egne. Alt er regnet ut, ingen bilder utenfra."""
import json, os, shutil, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); UT = os.environ.get('OUT', os.path.join(ROOT, 'beta3d/stue')); os.environ['OUT'] = UT
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import beta_tex as B
from beta_tex import np, Image, ImageDraw, ImageFont, uv, vn, fbm, ss, col, mix, save, tuster
LIKE = ['gulv', 'gulv_n', 'tre', 'tre_n', 'vegg_n', 'maling', 'maling_n', 'vev', 'vev_n', 'teppe_n', 'hage']
A = json.load(open(os.path.join(ROOT, 'tools/beta_rom_atlas_stue.json')))

def vegg():
    """24 x 12 enheter: 4 x 2 kvister med blader på varm krem"""
    w, h = 2048, 1024; u, v = uv(w, h); pap = fbm(u, v, 180, 90, 2, 5); big = fbm(u, v, 4, 2, 4, 6); ink = .8 + .2 * ss(.25, .6, fbm(u, v, 80, 40, 3, 90))
    c = mix(col(0xe6d8b8), col(0xf0e5ca), big * .7 + pap * .3); g1 = col(0xb7ab78); g2 = col(0xcbb98a); gold = col(0xdcae62); X = u * 4; Y = v * 2
    for j in range(-1, 3):
        for i in range(-1, 5):
            for k, (ox, oy) in enumerate(((.25, .25), (.75, .75))):
                x = X - i - ox; y = Y - j - oy; f = 1 if k else -1; bend = .05 * np.sin(y * 7) * f; stem = ss(.0085, .004, np.abs(x - bend)) * (np.abs(y) < .24); m = stem
                for q, t in enumerate((-.2, -.13, -.06, .01, .08, .15)):
                    s = 1 if q % 2 else -1; a = -.75 * s * f; dx = x - .05 * np.sin(t * 7) * f - s * f * .052; dy = y - t; U = dx * np.cos(a) + dy * np.sin(a); V = -dx * np.sin(a) + dy * np.cos(a); r = .062; inne = ss(-.0025, .0025, .36 * r * (1 - np.clip(U / r, -1, 1) ** 2) - np.abs(V)) * (np.abs(U) < r); m = np.maximum(m, inne * (1 - .5 * ss(.003, .001, np.abs(V))))
                top = ss(.022, .018, np.hypot(x - .05 * np.sin(-.25 * 7) * f, y + .25)); c = mix(c, mix(g1, g2, ss(.2, .8, fbm(u, v, 12, 6, 3, 8))), m * ink); c = mix(c, gold, top * ink)
    c *= (.965 + .07 * pap)[..., None]; save('vegg', c, 82, (1024, 512))

def teppe():
    """en fjerdedel av teppet (speiles): u 0..1 = fra venstre kant til midten (18,5 enheter), v 0..1 = fra nedre kant til midten (19)"""
    n = 2048; U, V = uv(n); V = 1 - V; N = 200; d1, d2, tx, ty = tuster(U * N + (fbm(U, V, 440, 440, 1, 76) - .5) * .5, V * N + (fbm(U, V, 440, 440, 1, 77) - .5) * .5, 200, 71)
    X = np.clip(tx / N * 18.5, 0, 18.5); Y = np.clip(ty / N * 19, 0, 19); wob = (fbm(U, V, 30, 30, 2, 12) - .5) * .05; e = np.minimum(X, Y) + wob; dx = 18.5 - X; dy = 19 - Y; dm = (dx + dy) + wob
    red = col(0xb2402f); red2 = col(0xc8604a); cream = col(0xf0e2c4); blue = col(0x2f5f7a); gold = col(0xdea648); navy = col(0x264a62)
    P = lambda c, m, k: mix(c, k, np.clip(m, 0, 1)); c = np.ones((n, n, 3)) * red
    gx = (dx + 40) % 2.4 - 1.2; gy = (dy + 40) % 2.4 - 1.2; c = P(c, ss(.42, .34, np.abs(gx) + np.abs(gy)) * (e > 4.4), red2)               # små ruter i feltet
    c = P(c, ss(13.1, 13.0, dm), cream); c = P(c, ss(12.5, 12.4, dm), blue); q = (dx - dy + 40) % 2.2 - 1.1; c = P(c, ss(.5, .42, np.hypot(q, dm - 10.4)), gold); c = P(c, ss(.2, .14, np.hypot(q, dm - 10.4)), red)
    c = P(c, ss(8.5, 8.4, dm), cream); c = P(c, ss(8.0, 7.9, dm), red); st = np.maximum(np.abs(gx), np.abs(gy)); c = P(c, ss(.3, .22, st) * (dm < 7.4) * (dm > 4.6), gold); c = P(c, ss(4.1, 4.0, dm), cream); c = P(c, ss(3.6, 3.5, dm), navy); c = P(c, ss(1.9, 1.8, dm), gold)
    c = P(c, ss(4.1, 4.0, e), cream); c = P(c, ss(3.8, 3.7, e), navy); L = np.where(X < Y, Y, X); z = np.abs(((L + .9) % 1.8) - .9); c = P(c, ss(.12, -.02, np.abs(e - 2.5 - (z - .45) * .9) - .26), gold); c = P(c, ss(.2, .12, np.hypot(((L) % 1.8) - .9, e - 3.1)), cream); c = P(c, ss(1.3, 1.2, e), cream); c = P(c, ss(1.0, .9, e), red); c = P(c, ss(.3, .2, e), cream)
    big = fbm(U, V, 4, 4, 3, 6); tone = np.random.default_rng(71).random(4096)[(np.floor(tx) * 37 + np.floor(ty) * 101).astype(int) % 4096]
    c *= (.92 + .15 * (tone - .5) + .1 * (big - .5) - .1 * ss(.16, .0, d2 - d1))[..., None]; save('teppe', c, 74, (1024, 1024))

def atlas():
    n = A['size']; im = Image.new('RGB', (n, n), (200, 190, 170)); rough = Image.new('L', (n, n), 170); dr = ImageDraw.Draw(rough); C = A['cells']; W = A['swatches']; rng = np.random.default_rng(5); SC = 4
    font = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s)
    def cell(name, fn, r=170, bg=(244, 234, 210)):
        x, y, w, h = C[name]; t = Image.new('RGB', (w * SC, h * SC), bg); q = ImageDraw.Draw(t); z = fn(q, w * SC, h * SC, t); t = z if isinstance(z, Image.Image) else t; im.paste(t.resize((w, h), Image.LANCZOS), (x, y)); dr.rectangle([x, y, x + w - 1, y + h - 1], fill=r)
    def kritt(t, k=10): a = np.asarray(t, np.float32); h, w = a.shape[:2]; u, v = uv(w, h); return Image.fromarray(np.clip(a * (.92 + .16 * fbm(u, v, 24, 24, 3, k))[..., None], 0, 255).astype(np.uint8))
    el = lambda q, x, y, rx, ry, f: q.ellipse([x - rx, y - ry, x + rx, y + ry], fill=f)
    def aaser(q, w, h, t):
        for i in range(h): k = i / h; q.line([(0, i), (w, i)], fill=tuple(int(a * (1 - k) + b * k) for a, b in zip((246, 222, 178), (250, 238, 212))))
        el(q, w * .66, h * .32, w * .14, w * .14, (232, 166, 78))
        for b, a, f, k in ((.56, .06, 5, (150, 182, 164)), (.68, .07, 7, (96, 142, 122)), (.82, .06, 9, (54, 94, 80))): q.polygon([(0, h), *[(x, h * (b + a * np.sin(x / w * f + b * 20) + .02 * np.sin(x / w * f * 3))) for x in range(0, w + 8, 8)], (w, h)], fill=k)
        return kritt(t)
    def bregne(q, w, h, t):
        q.line([(w * .5, h * .9), (w * .5, h * .14)], fill=(58, 98, 78), width=16)
        for i in range(11):
            y = h * (.82 - i * .062); l = w * (.3 - abs(i - 3) * .022)
            for s in (-1, 1): p = [(w * .5, y)]; p += [(w * .5 + s * l * k, y - l * .55 * k - s * s * np.sin(k * 3.14) * h * .022) for k in np.linspace(.1, 1, 8)]; p += [(w * .5 + s * l * k, y - l * .55 * k + np.sin(k * 3.14) * h * .016) for k in np.linspace(1, .1, 8)]; q.polygon(p, fill=(84, 130, 100) if i % 2 else (68, 112, 88))
        return kritt(t, 11)
    def baat(q, w, h, t):
        for i in range(h): k = i / h; q.line([(0, i), (w, i)], fill=tuple(int(a * (1 - k) + b * k) for a, b in zip((188, 216, 222), (246, 232, 202))))
        for j in range(5): y = h * (.66 + j * .075); q.polygon([(0, h), *[(x, y + np.sin(x / w * 22 + j * 2) * h * .014) for x in range(0, w + 8, 8)], (w, h)], fill=tuple(int(a + (b - a) * j / 4) for a, b in zip((120, 168, 178), (44, 92, 112))))
        q.polygon([(w * .36, h * .68), (w * .66, h * .68), (w * .6, h * .78), (w * .41, h * .78)], fill=(176, 74, 52)); q.line([(w * .5, h * .68), (w * .5, h * .2)], fill=(96, 62, 38), width=14); q.polygon([(w * .51, h * .22), (w * .51, h * .64), (w * .68, h * .64)], fill=(250, 244, 226)); q.polygon([(w * .49, h * .28), (w * .49, h * .64), (w * .36, h * .64)], fill=(232, 176, 84)); return kritt(t, 12)
    cell('kunst1', aaser, 215); cell('kunst2', bregne, 215); cell('kunst3', baat, 215)
    def spill(q, w, h, t):
        q.rectangle([0, 0, w, h], fill=(201, 64, 47)); m = h * .05; q.rectangle([m, m, w - m, h - m], fill=(246, 231, 194)); F = ((242, 193, 78), (63, 143, 148), (217, 87, 63), (127, 174, 106)); nx, ny = 10, 7; a = (w - 2.6 * m) / nx; b = (h - 2.6 * m) / ny
        for i in range(nx):
            for j in range(ny):
                if i in (0, nx - 1) or j in (0, ny - 1): q.rounded_rectangle([1.3 * m + i * a + 5, 1.3 * m + j * b + 5, 1.3 * m + (i + 1) * a - 5, 1.3 * m + (j + 1) * b - 5], 12, fill=F[(i * 3 + j) % 4])
        el(q, w * .5, h * .5, h * .25, h * .25, (47, 93, 124)); q.polygon([(w * .5 + np.cos(k * np.pi / 5 - 1.57) * h * (.09 if k % 2 else .2), h * .5 + np.sin(k * np.pi / 5 - 1.57) * h * (.09 if k % 2 else .2)) for k in range(10)], fill=(246, 231, 194))
    cell('spill_lokk', spill, 120)
    def stoff(t, k): a = np.asarray(t, np.float32); h, w = a.shape[:2]; u, v = uv(w, h); return Image.fromarray(np.clip(a * (.9 + .1 * np.sin(u * 2 * np.pi * 64) * np.sin(v * 2 * np.pi * 64) + .14 * (fbm(u, v, 6, 6, 4, k) - .3))[..., None], 0, 255).astype(np.uint8))
    def gul(q, w, h, t):
        q.rectangle([0, 0, w, h], fill=(232, 182, 76)); s = w / 7
        for i in range(8):
            for j in range(8):
                x = (i + (j % 2) * .5) * s; y = j * s; d = s * .34; q.polygon([(x, y - d), (x + d, y), (x, y + d), (x - d, y)], fill=(250, 240, 214)); d *= .55; q.polygon([(x, y - d), (x + d, y), (x, y + d), (x - d, y)], fill=(232, 182, 76))
        return stoff(t, 20)
    def blaa(q, w, h, t): q.rectangle([0, 0, w, h], fill=(64, 132, 146)); [q.rectangle([w * (i + .0) / 9, 0, w * (i + .4) / 9, h], fill=(248, 242, 224)) for i in range(9)]; return stoff(t, 21)
    cell('pute_gul', gul, 245); cell('pute_blaa', blaa, 245)
    def sider(q, w, h, t):
        q.rectangle([0, 0, w, h], fill=(240, 230, 206))
        for y in range(0, h, 6): k = int(rng.uniform(200, 250)); q.line([(0, y), (w, y)], fill=(k, k - 10, k - 32), width=3)
    cell('sider', sider, 230)
    def tv(q, w, h, t):      # sort glass: svakt speil av vinduet på skrå, og en myk lysning
        u, v = uv(w, h); g = np.zeros((h, w, 3)) + col(0x07090d); g += (.055 * ss(.9, .1, v) * ss(1.2, 0, u))[..., None] * col(0xa8c4dc); sx = u - .12 * (v - .5)
        ru = ss(.1, .13, sx) * ss(.5, .47, sx) * ss(.12, .16, v) * ss(.56, .52, v); ru = ru * (1 - ss(.012, .006, np.abs(sx - .3)) * .9); g += (ru * (.17 - .1 * v))[..., None] * mix(col(0xbfe0f4), col(0xc4dca0), ss(.3, .5, v)); return Image.fromarray((np.clip(g, 0, 1) * 255).astype(np.uint8))
    cell('tv', tv, 30)
    def klokke(q, w, h, t):
        q.rectangle([0, 0, w, h], fill=(92, 58, 36)); el(q, w / 2, h / 2, w * .5, h * .5, (250, 243, 224))
        for i in range(60): a = i * np.pi / 30; r = .42 if i % 5 else .385; q.line([(w / 2 + np.sin(a) * w * r, h / 2 - np.cos(a) * h * r), (w / 2 + np.sin(a) * w * .45, h / 2 - np.cos(a) * h * .45)], fill=(74, 56, 42), width=5 if i % 5 else 14)
        [q.text((w / 2 + np.sin(k * np.pi / 6) * w * .31, h / 2 - np.cos(k * np.pi / 6) * h * .31), str(k), font=font(int(h * .09)), fill=(74, 56, 42), anchor='mm') for k in range(1, 13)]
        for a, l, b in ((4.05, .2, 20), (1.2, .33, 14)): q.line([(w / 2, h / 2), (w / 2 + np.sin(a) * w * l, h / 2 - np.cos(a) * h * l)], fill=(48, 36, 28), width=b)
        el(q, w / 2, h / 2, w * .03, w * .03, (178, 64, 47))
    cell('klokke', klokke, 110)
    RY = ((184, 72, 47), (47, 93, 124), (217, 159, 47), (77, 122, 74), (122, 79, 168), (224, 210, 178), (63, 143, 148), (140, 59, 46)); GU = (236, 200, 112)
    for i, k in enumerate(RY):
        def rygg(q, w, h, t, k=k, i=i):
            q.rectangle([0, 0, w, h], fill=k); g = GU if i != 5 else (150, 96, 52); [q.rectangle([0, h * y, w, h * y + b], fill=g) for y, b in ((.1, 10), (.135, 5), (.8, 10), (.835, 5))]
            if i % 3 == 0: q.rounded_rectangle([w * .16, h * .24, w * .84, h * .5], 10, fill=tuple(int(c * .6) for c in k), outline=g, width=5); [q.rectangle([w * .28, h * y, w * .72, h * y + 7], fill=g) for y in (.31, .36, .41)]
            elif i % 3 == 1: el(q, w * .5, h * .34, w * .25, w * .25, g); [q.rectangle([w * .3, h * y, w * .7, h * y + 7], fill=g) for y in (.5, .55)]
            else: [q.rectangle([w * .44, h * y, w * .56, h * (y + .05)], fill=g) for y in np.arange(.24, .7, .075)]
            for x in range(0, int(w * .2)): f = .72 + .28 * x / (w * .2); q.line([(x, 0), (x, h)], fill=tuple(int(c * f) for c in k)); q.line([(w - 1 - x, 0), (w - 1 - x, h)], fill=tuple(int(c * f) for c in k))
        cell('rygg%d' % (i + 1), rygg, 140)
    def brygg(a, b): return lambda q, w, h, t: (q.rectangle([0, 0, w, h], fill=a), q.rectangle([8, 8, w - 9, h - 9], outline=GU, width=8), q.text((w * .5, h * .5), b, font=font(int(h * .46)), fill=(252, 238, 206), anchor='mm'))
    cell('bokrygg1', brygg((74, 50, 34), 'EVENTYR'), 140); cell('bokrygg2', brygg((38, 62, 82), 'ATLAS'), 140)
    cell('stikk', lambda q, w, h, t: (q.rectangle([0, 0, w, h], fill=(238, 234, 224)), el(q, w / 2, h / 2, w * .42, h * .42, (222, 217, 205))) and None, 90); cell('bryter', lambda q, w, h, t: (q.rectangle([0, 0, w, h], fill=(242, 238, 228)), q.rectangle([0, h * .48, w, h * .52], fill=(206, 200, 188))) and None, 90)
    hx = lambda k: (k[0] << 16) | (k[1] << 8) | k[2]; V = {'r%d' % (i + 1): (hx(k), 140) for i, k in enumerate(RY)}; V.update(gull=(0xe2b85c, 80), papir=(0xf2e8cc, 230), krem=(0xf0e2c0, 200), pipe=(0xefd9ae, 235), messing=(0xc9963e, 70), tre_mork=(0x6b4128, 140), sort=(0x15171b, 110), ull=(0xe9dcc0, 245), rod=(0xc9402f, 150), hvit=(0xf4eee0, 140), knapp=(0x9c3826, 235), graa=(0x8a8f96, 90))
    a = np.asarray(im, np.float32).copy(); ro = np.asarray(rough, np.float32).copy(); u, v = uv(64); z = fbm(u, v, 3, 3, 4, 1); f = fbm(u, v, 24, 24, 2, 2)
    for i, nm in enumerate(W['names']):
        x = W['x0'] + (i % W['cols']) * 64; y = W['y0'] + (i // W['cols']) * 64; h, r = V[nm]; a[y:y + 64, x:x + 64] = np.clip(col(h) * 255 * (.95 + .1 * (z - .5) + .05 * (f - .5))[..., None], 0, 255); ro[y:y + 64, x:x + 64] = r
    save('atlas', a / 255, 88); save('atlas_r', ro / 255, 80, (256, 256))

if __name__ == '__main__':
    vil = sys.argv[1:]
    for k in LIKE:
        if not vil or k in vil: shutil.copyfile(os.path.join(ROOT, 'beta3d', k + '.webp'), os.path.join(UT, k + '.webp'))
    for f in (vegg, teppe, atlas):
        if not vil or f.__name__ in vil: f()
