# Ny grafikk (BETA, R462)

Bare Barnerommet, og av som standard. Slås på med kortet «BARNEROMMET · NY GRAFIKK (BETA)» på hovedmenyen (under «mer»), i ⚙ → Grafikk og ytelse, eller med `?nextgfx=1` (`?nextgfx=0` slår av).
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
