# Ny grafikk (BETA, R462, R475, R476)

Barnerommet, Stua og Badet, og av som standard. Velges per rom i ⚙ → Rom: ny eller gammel utgave, eller med `?nextgfx=1` i adressen til rommet (`?nextgfx=0` slår av).
Brettet, kollisjonen, fysikken og lagringen er de samme som før. Bare tegningen er ny. Kan ikke filene hentes, brukes det gamle rommet.

## Slik er det bygget
| Del | Filer |
|---|---|
| Former og uv | `tools/beta_rom.mjs`, `tools/beta_rom_form.mjs`, `tools/beta_rom_geo.mjs`, `tools/beta_rom_atlas.json` → `beta3d/rom.json`, `beta3d/rom.bin` |
| Teksturer | `tools/beta_tex.py` → `beta3d/*.webp` |
| Lys (regnet ut på forhånd) | `tools/beta_lys.py`, `tools/beta_lys.cpp` → `beta3d/lys.webp` (lyskart for det faste rommet), `beta3d/probe.bin` (lyset i lufta, for Tiny, leker og maur) |
| Leker | `nextgfx_toys.js` |
| I spillet | `nextgfx_logic.js` (ren logikk), `nextgfx_view.js` (lasting og shader), koblet i `main.js` med `ngx` |
| Kontroll | `test_nextgfx.mjs`, `test_nextgfx_toys.mjs`, `tools/nextgfx_shot.cjs` |

## Lage på nytt
1. `python3 tools/beta_tex.py` (teksturer; kan få navn på én tekstur)
2. `node tools/beta_rom.mjs` (former; stopper hvis noe går utenfor kollisjonen eller budsjettet)
3. `python3 tools/beta_lys.py` (lys, ca. 4 minutter; `--rask` for en kjapp utgave). Må kjøres når `rom.bin` er endret.
4. `node tools/nextgfx_rev.mjs` (nytt merke, så telefonene henter de nye filene). Må alltid kjøres til slutt.

Flyttes eller endres en boks i `levels/barnerom.level.json`, må alle fire stegene kjøres.

## Budsjett
Nedlasting 3 MB, teksturminne 45 MB for rommet, 32 000 trekanter og 55 tegnekall for det faste rommet. Hele bildet på telefon: høyst 156 tegnekall og 80 000 trekanter.

## Ett oppsett per rom (R475)
`NEXT_ROOMS` i `nextgfx_logic.js` har én rad per rom: lagringsnøkkel, mappe, sol, vinduer, speilbilde og hage. Resten er felles kode.

| | Barnerommet | Stua | Badet |
|---|---|---|---|
| Former | `tools/beta_rom_form.mjs` | `tools/beta_rom_form_stue.mjs` | `tools/beta_rom_form_bad.mjs` |
| Teksturer | `tools/beta_tex.py` | `tools/beta_tex_stue.py` (kopierer de felles fra Barnerommet) | `tools/beta_tex_bad.py` (samme) |
| Atlas | `tools/beta_rom_atlas.json` | `tools/beta_rom_atlas_stue.json` | `tools/beta_rom_atlas_bad.json` |
| Filer i spillet | `beta3d/` | `beta3d/stue/` | `beta3d/bad/` |

Stua lages med `python3 tools/beta_tex_stue.py`, `node tools/beta_rom.mjs --rom stue`, `python3 tools/beta_lys.py --rom stue` og `node tools/nextgfx_rev.mjs`. Bilder: `tools/nextgfx_shot.cjs --level stue`.

Badet lages på samme måte med `--rom bad`. Bildet i speilet er tatt av rommet selv: etter en lysbaking kjøres `tools/beta_speil.cjs`, så `python3 tools/beta_tex_bad.py atlas`, og former, lys og merke på nytt.

Formfila kan i tillegg si:
- `WITH`: bokser som er én ting (`{ do_skal_bak: ['do_tank', …] }`). De tegnes under det første navnet og tones ut samlet. Brukes når rommet har mange små bokser, så det holder seg under 55 tegnekall.
- `OPTIONAL`: ting som bare finnes i noen utgaver av brettet (trinnene på Lett). De tegnes bare når boksen finnes, og kaster ikke skygge i lyskartet.
- `MOVING`: ting som flytter seg (døra som synker). De tegnes med dørens bevegelse og kaster ikke skygge i lyskartet.
- `HIDE`: gammel pynt som den nye utgaven erstatter.
- `SELF`: leker som står fast og tegnes av `nextgfx_toys.js`.

Lysmotoren forutsetter at vinduene står mot +x. Et rom med vinduer i nordveggen (`dreid=True` i `ROM` i `tools/beta_lys.py`) dreies før utregningen og tilbake etterpå.

### Nytt rom
1. Skisse som Rune godkjenner.
2. Formfil, teksturer og atlas som i tabellen, og en rad i `ROM` i `tools/beta_rom.mjs` og `tools/beta_lys.py`.
3. En rad i `NEXT_ROOMS`, i kartet på lasteskjermen (`index.html`) og en innstilling i gruppen `rom`.
4. `test_nextgfx.mjs` går gjennom alle rommene og sier fra hvis noe i brettet mangler ny form.
