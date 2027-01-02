#!/usr/bin/env python3
"""Baker lyset i betarommet (Barnerommet): rom.json + rom.bin -> lys.webp, probe.bin og lm/probes i rom.json.

  python3 tools/beta_lys.py             sluttkvalitet (noen minutter, kjør i bakgrunnen)
  python3 tools/beta_lys.py --rask      hurtig (ca. 30 s), halv oppløsning
  python3 tools/beta_lys.py --vis UT    bare forhåndsvisning: UT_gulv.png, UT_seng.png, UT_pult.png, UT_start.png (også _lys: uten farger)
  --rom stue                            et annet rom enn barnerommet (se ROM)
  Kan kombineres: --rask --vis UT. --mappe DIR for en annen mappe enn beta3d/. --sett navn=verdi[,..] prøver et valg.
"""
import json, os, subprocess, sys, tempfile, time, zlib
import numpy as np
from PIL import Image

# ------------------------------------------------------------------ valgene for lyset
# Verdiene er lineære. 1,0 i lyskartet = flaten viser sin egen farge.
VALG = dict(
    sol_fra=(30, 30, -9), sol_mot=(3, 0, 13),      # retningen sola skinner
    sol_farge=(1.0, 0.61, 0.25), sol_styrke=4.0, # varm ettermiddag
    sol_radius=0.55,                                # grader: større = mykere kant på solflekken
    himmel_farge=(0.86, 0.95, 1.10), bakke_farge=(0.75, 0.80, 0.55), himmel_styrke=8.0,  # det man ser ut av vinduet
    glod_farge=(0.90, 0.95, 1.06), glod_styrke=0.37,  # kunstig, jevnt lys fra vegger og tak (som himmellyset i skissen)
    glod_alle=0.16, glod_ovenfra=1.3, glod_vindu=0.5,  # likt fra alle sider / mer ovenfra / mer fra vindussiden
    glod_avstand=(0, 14),                          # vegger nærmere enn dette gir mindre: mykt mørke i hjørnene
    lampe_pos='auto',                              # auto = midt i det lysende materialet
    lampe_farge=(1.0, 0.434, 0.117), lampe_styrke=135, lampe_radius=0.8,
    sprett_styrke=1.1,                            # hvor mye fargene smitter (1 = ekte)
    kontakt_styrke=1.25, kontakt_avstand=3.6,      # ekstra mykt mørke der ting møtes (0 = bare ekte lys)
    minst=0.24, minst_farge=(1.0, 0.95, 0.90),     # mørkeste krok
    probe_lampe=1.6,                               # lampa er litt sterkere på figuren enn i snittet
)
GJENNOMLYS = {'gardin': 0.45, 'slor': 0.55}    # materialer (del av navnet) som slipper lys gjennom
UTEN = ('glass',)                # materialer som ikke er med i bakingen
UTEN_SKYGGE = ('gardin',)        # får lys, men kaster ikke skygge: klatrestoffet tones ut når Tiny henger i det, og da skal karmen bak være lys
RANGE = 4.0                      # største verdi i lyskartet
PROBE = dict(n=(32, 20, 32), min=(-29.4, 0.6, -27.4), max=(29.4, 45, 27.4))
FULL = dict(lm=(2048, 1024), prover_sol=64, prover_vindu=64, prover_lampe=16, sprett=4, prover_sprett=32, prover_samle=224, prover_probe=768, stoy_lys=3.0, stoy_nivaa=4)
RASK = dict(lm=(1024, 512), prover_sol=48, prover_vindu=36, prover_lampe=8, sprett=3, prover_sprett=24, prover_samle=96, prover_probe=256, stoy_lys=4.0, stoy_nivaa=4)
KAMERA = {'gulv': (3, 3.2, 25, -7, 5, 4, 52), 'seng': (17, 13, 17, -13, 5, -13, 52), 'pult': (-16, 15, 16, 18, 9, -10, 52), 'start': (2, 5, 27.5, 0, 0, 8, 60)}
VINDU = ((30, 21.6, -16), (30, 38.4, -2))
TRAADER = 2
# ett oppsett per rom (--rom NAVN). dreid: rutene står i nordveggen (-z); rommet dreies så de havner i +x, som lysmotoren forutsetter
ROM = dict(
    barnerom=dict(mappe='beta3d', vindu=[VINDU], rom=((-30, 0, -28), (30, 48, 28)), probe=PROBE, kamera=KAMERA, valg={}, lm=(2048, 1024), dreid=False),
    stue=dict(mappe='beta3d/stue', vindu=[((-18, 21, -28), (12, 39, -28)), ((-59, 21, -28), (-39, 39, -28))], rom=((-67, 0, -28), (67, 52, 28)), probe=dict(n=(60, 18, 26), min=(-66.4, .6, -27.4), max=(66.4, 49, 27.4)), dreid=True, lm=(2048, 1536),
              kamera={'sofa': (16, 15, 15, -9, 6, -20, 52), 'hylle': (10, 17, 15, 50, 11, -17, 52), 'teppe': (-64, 5, 25, -22, 10, -22, 52), 'start': (-50, 4, 20, -44, 3, 0, 60)},
              valg=dict(sol_fra=(-15, 45, -49.6), sol_mot=(0, 0, 0), sol_styrke=4.3, sol_farge=(1.0, .72, .42), glod_styrke=.42, glod_avstand=(0, 16), lampe_styrke=170, lampe_radius=1.4)),
    bad=dict(mappe='beta3d/bad', vindu=[((26.5, 24.8, -20.4), (26.5, 36.4, -9.2))], rom=((-26.5, 0, -25), (26.5, 48, 25)), probe=dict(n=(28, 20, 26), min=(-25.9, .6, -24.4), max=(25.9, 45, 24.4)), dreid=False, lm=(2048, 1024),
             kamera={'vask': (-15.5, 23, 1, .5, 9.5, -21, 58), 'trapp': (-15, 13, 23, 1.5, 13.5, -1, 58), 'kar': (17.6, 27, 22, 19.6, 13, -10, 58), 'start': (-5.5, 5, 23, -5, 4, -10, 60)},
             valg=dict(sol_fra=(70, 62, -15), sol_mot=(0, 0, -9), sol_styrke=5.2, sol_farge=(1.0, .80, .54), glod_styrke=.64, glod_farge=(1.0, .97, .92), lampe_styrke=90, lampe_radius=1.0, lampe_farge=(1.0, .62, .32))),
)
# ------------------------------------------------------------------

HER = os.path.dirname(os.path.abspath(__file__))
ROT = os.path.dirname(HER)


def arg(n, std=None):
    return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else std


def atomisk(fil, data):
    t = f'{fil}.{os.getpid()}.tmp'
    with open(t, 'wb') as f:
        f.write(data)
    os.replace(t, fil)


def lin(a):
    a = a.astype(np.float32) / 255
    return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)


def dreie(p):
    """(x, y, z) -> (-z, y, x)"""
    return (-p[2], p[1], p[0]) if RM['dreid'] else tuple(p)


def hjorner(a, b):
    a, b = dreie(a), dreie(b)
    return [*map(min, a, b), *map(max, a, b)]


def scene(mappe, tmp, valg, vis=False):
    """Tar et øyeblikksbilde av rommet og skriver det enkelt for C++."""
    for _ in range(20):  # A kan være midt i en skriving
        rom = json.load(open(f'{mappe}/rom.json'))
        b = open(f'{mappe}/rom.bin', 'rb').read()
        if len(b) == rom['verts'] * 28 + rom['tris'] * 12:
            break
        time.sleep(.5)
    else:
        sys.exit('rom.bin passer ikke til rom.json')
    ut = bytearray(b)
    if RM['dreid']:
        nv = rom['verts']
        p = np.frombuffer(ut, '<f4', nv * 3).reshape(-1, 3)
        q = p.copy()
        p[:, 0], p[:, 2] = -q[:, 2], q[:, 0]
        m = np.frombuffer(ut, 'i1', nv * 4, nv * 12).reshape(-1, 4)
        q = m.copy()
        m[:, 0], m[:, 2] = -q[:, 2], q[:, 0]
    open(f'{tmp}/rom.bin', 'wb').write(ut)
    L = [f"bin {tmp}/rom.bin {rom['verts']} {rom['tris']}"]
    tn, mn = {}, {}
    for n, t in rom['textures'].items():
        if not any(m.get('map') == n for m in rom['materials'].values()):
            continue
        im = Image.open(f"{mappe}/{t['file']}").convert('RGB')
        k = 512 if vis else 128
        im = im.resize((min(k, im.width), min(k, im.height)), Image.BOX)
        lin(np.asarray(im)).astype('<f4').tofile(f'{tmp}/{len(tn)}.tex')
        L.append(f'tex {tmp}/{len(tn)}.tex {im.width} {im.height}')
        tn[n] = len(tn)
    for n, m in rom['materials'].items():
        c = m.get('color') or [1, 1, 1]
        e = [x * m.get('emissiveIntensity', 1) for x in (m.get('emissive') or [0, 0, 0])]
        t = m.get('map')
        tr = next((v for k, v in GJENNOMLYS.items() if k in n.lower()), 0) if m.get('doubleSide') else 0
        mir = int(bool(t) and rom['textures'][t].get('repeat') == 'mirror')
        hopp = 1 if any(u in n.lower() for u in UTEN) else 2 if any(u in n.lower() for u in UTEN_SKYGGE) else 0
        for lett in (0, 1):  # lett: ting som flyttes eller bare finnes i noen utgaver får lys, men kaster ikke skygge
            L.append('mat ' + ' '.join(map(str, [*c, *e, tn.get(t, -1), mir, int(bool(m.get('doubleSide'))), tr, hopp or (2 if lett else 0)])))
            mn[n, lett] = len(mn)
    lette = {*rom.get('optional', []), *rom.get('moving', [])}
    for o in rom['objects']:
        L.append(f"obj {o['v0']} {o['vn']} {o['i0']} {o['in']} {mn[o['mat'], int(o['box'] in lette)]}")
    for w in RM['vindu']:
        L.append('win ' + ' '.join(map(str, hjorner(*w))))
    lev = json.load(open(f'{ROT}/levels/{NAVN}.level.json'))
    for x in lev['boxes']:
        if x['id'] not in lette:
            L.append('solid ' + ' '.join(map(str, hjorner(x['min'], x['max']))))
    valg = dict(valg)
    pos = np.frombuffer(b, '<f4', rom['verts'] * 3).reshape(-1, 3)  # lampa står der den lysende skjermen står
    lys = [pos[o['v0']:o['v0'] + o['vn']] for o in rom['objects'] if sum(rom['materials'][o['mat']].get('emissive') or [0])]
    if lys and valg['lampe_pos'] == 'auto':
        q = np.concatenate(lys)
        valg['lampe_pos'] = tuple(((q.min(0) + q.max(0)) / 2).round(3).tolist())
        print('lampe', valg['lampe_pos'], 'skjerm', q.min(0), q.max(0))
    elif valg['lampe_pos'] == 'auto':
        valg['lampe_pos'] = (-7.6, 17, -20.4)
    for k in ('sol_fra', 'sol_mot', 'lampe_pos'):
        valg[k] = dreie(valg[k])
    r, pr, n = hjorner(*RM['rom']), hjorner(PROBE['min'], PROBE['max']), PROBE['n']
    valg = dict(valg, traader=TRAADER, rom_min=r[:3], rom_max=r[3:], probe=(n[2], n[1], n[0]) if RM['dreid'] else n, probe_min=pr[:3], probe_max=pr[3:], maks_prove=6, vis_eksponering=.95, kamera=[x for k in KAMERA.values() for x in (*dreie(k[:3]), *dreie(k[3:6]), k[6])])
    for k, v in valg.items():
        L.append(f"p {k} " + ' '.join(map(str, v if isinstance(v, (tuple, list)) else [v])))
    open(f'{tmp}/scene.txt', 'w').write('\n'.join(L) + '\n')
    return rom, zlib.crc32(b)


def main():
    global NAVN, RM, PROBE, KAMERA
    NAVN = arg('--rom', 'barnerom')
    RM = ROM[NAVN]
    PROBE, KAMERA = RM['probe'], RM['kamera']
    WH = RM['lm']
    mappe = os.path.abspath(arg('--mappe', f"{ROT}/{RM['mappe']}"))
    valg = dict(VALG, **(RASK if '--rask' in sys.argv else FULL), **RM['valg'])
    valg['lm'] = (WH[0] // 2, WH[1] // 2) if '--rask' in sys.argv else WH
    for s in filter(None, (arg('--sett') or '').split(';')):
        k, v = s.split('=')
        v = tuple(map(float, v.split(',')))
        assert k in valg, k
        valg[k] = v if len(v) > 1 else v[0]
    ut = arg('--vis')
    exe = os.path.join(tempfile.gettempdir(), 'beta_lys_%08x' % zlib.crc32(open(f'{HER}/beta_lys.cpp', 'rb').read()))
    if not os.path.exists(exe):
        subprocess.check_call(['g++', '-O3', '-march=native', '-ffast-math', '-std=c++17', '-o', f'{exe}.{os.getpid()}', f'{HER}/beta_lys.cpp', '-lpthread'])
        os.replace(f'{exe}.{os.getpid()}', exe)
    with tempfile.TemporaryDirectory(prefix='betalys_') as tmp:
        if not ut or '--rask' in sys.argv or '--bak' in sys.argv:
            t0 = time.time()
            rom, crc = scene(mappe, tmp, valg)
            subprocess.check_call(['nice', '-n', '5', exe, 'bake', f'{tmp}/scene.txt', f'{tmp}/lm.f32', f'{tmp}/probe.f32'])
            W, H = map(int, valg['lm'])
            a = np.fromfile(f'{tmp}/lm.f32', '<f4').reshape(H, W, 3)[::-1]
            if arg('--raa'):
                np.save(arg('--raa'), a)
            print('snitt %.3f, 1 %%: %.3f, 99,9 %%: %.2f, over taket: %.2f %%' % (a.mean(), np.percentile(a, 1), np.percentile(a, 99.9), (a > RANGE).mean() * 100))
            c = np.sqrt(np.clip(a / RANGE, 0, 1)) * 255
            im = Image.fromarray(np.clip(c + .5, 0, 255).astype(np.uint8))
            if (W, H) != WH:
                im = im.resize(WH, Image.BICUBIC)
            # tapsfri: vanlig webp gir synlige ruter og striper på glatte vegger, og er bare 200-300 kB mindre
            im.save(f'{tmp}/lys.webp', lossless=True, quality=90, method=6)
            p = np.fromfile(f'{tmp}/probe.f32', '<f4').reshape(-1, 4)
            if RM['dreid']:  # tilbake til rommets egne akser: [z'][y][x'] med x' = -z og z' = x
                n = PROBE['n']
                p = p.reshape(n[0], n[1], n[2], 4)[:, :, ::-1].transpose(2, 1, 0, 3).reshape(-1, 4)
            p = np.concatenate([np.sqrt(np.clip(p[:, :3] / RANGE, 0, 1)), p[:, 3:]], 1)
            atomisk(f'{mappe}/lys.webp', open(f'{tmp}/lys.webp', 'rb').read())
            atomisk(f'{mappe}/probe.bin', (p * 255 + .5).astype(np.uint8).tobytes())
            n = PROBE['n']
            # les på nytt rett før skriving: A kan ha skrevet imens. rom = sjekksum av rom.bin som ble bakt.
            rom = json.load(open(f'{mappe}/rom.json'))
            rom['lm'] = dict(file='lys.webp', w=WH[0], h=WH[1], **({'rask': True} if '--rask' in sys.argv else {}), range=RANGE, rom=crc)
            rom['probes'] = dict(file='probe.bin', nx=n[0], ny=n[1], nz=n[2], min=list(PROBE['min']), max=list(PROBE['max']))
            atomisk(f'{mappe}/rom.json', json.dumps(rom, separators=(',', ':')).encode())
            if zlib.crc32(open(f'{mappe}/rom.bin', 'rb').read()) != crc:
                print('NB: rom.bin ble endret mens lyset ble bakt. Bak på nytt.')
            print('ferdig på %.0f s: lys.webp %d kB, probe.bin %d kB' % (time.time() - t0, os.path.getsize(f'{mappe}/lys.webp') // 1024, os.path.getsize(f'{mappe}/probe.bin') // 1024))
        if ut:
            valg['lm'] = WH
            scene(mappe, tmp, valg, True)
            a = np.asarray(Image.open(f'{mappe}/lys.webp').convert('RGB')).astype(np.float32)[::-1] / 255
            (a * a * RANGE).astype('<f4').tofile(f'{tmp}/lm.f32')
            for graa, ende in ((0, ''), (1, '_lys')):
                subprocess.check_call([exe, 'vis', f'{tmp}/scene.txt', f'{tmp}/lm.f32', f'{tmp}/v', '960', '600', str(graa)])
                for i, k in enumerate(KAMERA):
                    Image.open(f'{tmp}/v{i}.ppm').save(f'{ut}_{k}{ende}.png')


main()
