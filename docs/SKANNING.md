# Skannet rom (LiDAR, GLB) som bane (R194, trinn 1)

Safari på iOS har ikke WebXR/ARKit, så skanningen gjøres **utenfor** spillet, og modellen lastes inn som en bane.

## Slik eksporterer du GLB
**Scaniverse (iPhone med LiDAR)**
1. Skann rommet (gå sakte rundt, ta med gulvet og hjørnene).
2. Trykk på skanningen → del-ikonet → **Export Model** → format **GLB**. Velg **Medium** eller lavere detalj (ikke «Ultra»).
3. Lagre i **Filer** på telefonen.

**Polycam**
1. Skann i LiDAR-modus og prosesser (Space / Room).
2. **Export** → **GLB**. Velg lav eller middels detalj (Polycam viser filstørrelsen).
3. Lagre i **Filer**.

Anbefalt: under ca. 30 MB og under 500 000 trekanter. Grensene i spillet er 80 MB og 1,5 million trekanter (da kommer en melding om å velge lavere detalj).

## Slik laster du den inn
1. Hovedmenyen → **VELG BRETT** → **LAG BRETT FRA BILDER** → **SKANNET ROM (GLB)**.
2. Velg detalj i kollisjonen (FIN 5 cm, NORMAL 8 cm, GROV 12 cm) og trykk **VELG GLB-FIL** (på iPhone åpner det Filer).
3. Spillet leser filen, finner gulvet, gjør overflaten om til grove bokser (kollisjon) og setter start og mål selv. Du får samme resultatskjerm som for brett fra bilder: **SPILL**, **FLY RUNDT**, **JUSTER** (flytt start/mål, **MÅL 1–4**, lys), **NAVN** og **MINE BRETT**.
4. Selve skanningen vises som utseende (de grå boksene skjules). ⚙ → Test → «Skannet rom: vis skanningen som utseende» slår det av.

## Finere kollisjon og klatring (R195)
Skannede møbler er grove bokser, og figuren er liten (hoppet er ca. 22 cm). Derfor gjør spillet tre ting etter at overflaten er gjort om til ruter, før rutene slås sammen til bokser (`shapeVox` i `scan_logic.js`):
1. **Fjern lave ting:** en søyle som er lavere enn «Skannet rom: fjern lave ting» (⚙ → Test, standard 6 cm) tas ut av kollisjonen. Tepper, kabler og lister vises (GLB-en tegnes som før), men blokkerer ikke.
2. **Fyll hulrom og trekk ned til gulvet:** en sofa er hul i en skanning (bare overflaten). Lukkede hulrom opp til 3 m³ fylles, og søyler som står på gulvet trekkes ned til gulvet. Bord på ben er åpne under og fylles ikke.
3. **Trapper:** frittstående klosser som er høyere enn hoppet (men ikke høyere enn 90 cm, så ikke skap) får trinn (18 cm, minst én rute) fra den siden som har mest fritt gulv. Slik kan figuren hoppe seg opp på sofaens sete via trinn. Bordben (smalere enn to ruter) får ikke trapp.

**Detalj (⚙ → Test → «Skannet rom: kollisjonsdetalj»):** grov (12 cm) gir få, grove trinn, normal (8 cm) er standard, fin (5 cm) gir flere, jevnere trinn men flere bokser. Taket på 450 bokser holdes (spillet velger grovere celle om det trengs).

**Nåbarhet:** `reachMap` i `scan_logic.js` går fra startpunktet over rutene (opp høyst hoppet `FIG_HOP` = 22 cm, ned høyst 120 cm) og gir hvor stor del av rommet figuren kan stå på (`reachShare`, i loggen som «nåbar andel»). Bare flater figuren kan nå foreslås som mål (MÅL 1–4 og automatisk mål). Er den høyeste flaten for høy, kommer en advarsel på resultatskjermen («Fra start kommer du ikke opp på flaten på X cm …») i stedet for et umulig mål. Ser du ikke hva som er nåbart: slå av «vis skanningen som utseende» (⚙ → Test) og se de grå boksene: trinnene er der figuren kan gå opp.

**I JUSTER (brett fra skanning):** **TILPASS KOLLISJON** kjører oppdelingen på nytt med valgene i ⚙ (detalj, lave ting) fra GLB-en som ligger lagret på telefonen (leses ikke inn på nytt fra Filer). Ting du har flyttet i JUSTER nullstilles (ANGRE henter dem tilbake). **HJELPETRAPP** legger en stabel av lave klosser opp mot målet (vanlige ting som kan flyttes eller slettes).

**Logg:** `logEv('skann', 'kollisjon: 37 → 28 bokser, detalj normal (8 cm), lave fjernet …, hulrom fylt …, trapper …, nåbar andel 97 %, … ms')`.

## Hva skjer med filen
- GLB-filen leses **på telefonen** og lagres i nettleseren (IndexedDB) knyttet til brettet. Den sendes **aldri** til noen tjeneste. Bare tallene (bokser, start, mål) ligger i brettet.
- Et DELT brett (kode) har bare boksene: den som åpner det ser de grå boksene, ikke skanningen.
- Slett brettet i MINE BRETT; GLB-en blir liggende i nettleserlageret til du tømmer nettstedets data (trinn 1 rydder ikke automatisk).

## `?scan=<sti>` (fra repoet)
`https://…/index.html?scan=skann/rom.glb` laster en GLB som ligger i repoet, som om du hadde valgt den fra Filer (krever tester-kode). **GitHub Pages er offentlig:** legger du skanningen av hjemmet ditt i repoet, kan alle som kjenner adressen laste den ned. Skannefiler og bilder legges aldri i repoet av agenter.

## Slik virker det (kort)
`scan_logic.js` (ren, testet i node): meter → enheter (×20, 1 enhet = 5 cm), gulv = laveste tette horisontale lag (støypunkter under gulvet teller ikke), voxel av overflaten (gulv-, tak- og veggringlag tas ikke med, enkeltceller fjernes), grådig sammenslåing til bokser (tak 450 bokser: ved flere brukes grovere celle, og et brett lagres lokalt med maks 600 bokser / 150 kB), start = ledig gulvflekk nær ett hjørne, mål = høyeste brede flate (spillet prøver de seks høyeste og velger første som kan vinnes). Resultatet er en vanlig scene som går gjennom `sceneToRoom`. Taket i GLB-en klippes bort så kameraet ser ned i rommet; materialene gjøres ulyste (lyset er bakt inn i skanningen).

## Testet hvor
Node (`test_scan.mjs`, også trapper, lave ting, nåbarhet og hjelpetrapp) og Chromium uten GPU (`tools/live_scan.cjs`, iPhone 14-emulering, syntetisk GLB): logikk, import, brett, spilling. **Må sjekkes på telefon:** ekte Scaniverse/Polycam-fil (detalj, størrelse, lastetid), FPS med en tung GLB, Filer-velgeren på iPhone, minne.
