# Ytelse (R85): 30 fps i alle rom på iPhone 12 eller nyere

Lanseringskravet: **30 fps i alle rom på iPhone 12 eller nyere** (`docs/PRIORITERT_BACKLOGG.md`). Utgangspunkt var testrapporten fra iPhone (v2.25, Nivå 9 Verksted): fps falt til 22, kvaliteten ble senket automatisk rundt 350 s, verste bilde 300 ms, 145 tegnekall og 33 096 trekanter.

## Hva tallene betyr (les dette først)
- Målt med `node tools/perf_rank.cjs` (Playwright, iPhone 14-skjerm, **SwiftShader, altså programvaretegning uten GPU**). Kjør med `NODE_PATH=$(npm root -g)`; `--root <mappe>` måler en annen utgave (slik ble «før» målt, på v2.43 uendret), `--out` og `--md` skriver rapport.
- **Tegnekall, trekanter, teksturer, lys og skygger er statiske mål**: de er like på alle maskiner for samme bilde (kameraet står på startposisjonen, bildet er hovedpasset; three teller ikke skyggepasset, som i tillegg tegner alt som kaster skygge). Disse tallene er beviset her.
- **«Tegning ms» og «Tick ms» er SwiftShader-tid** og er bare brukbare som relativ rangering mellom rom og mellom endringer (de varierer også med maskinbelastning). De er **ikke iPhone-fps**.
- **Score** (bare til rangering) = tegnekall/150 + trekanter/30000 + teksturminne/60 MB.
- **Ekte 30 fps på iPhone er ikke målt her: testes på iPhone.** Se «Slik tester du» nederst.

## Før og etter (v2.43 → R85), rom rangert fra dyrest til billigst (score før)
| Rom | Tegnekall før → etter | Trekanter før → etter | Teksturer MB | Score før → etter |
|---|---|---|---|---|
| Nivå 4 Bad (ommøblert) (`bad2`) | 262 → 258 (-2 %) | 66952 → 52568 (-21 %) | 73.4 | 5.20 → 4.70 |
| Nivå 1 Bad (`bad`) | 210 → 206 (-2 %) | 43020 → 28636 (-33 %) | 68 | 3.97 → 3.46 |
| Nivå 6 Kjøkken (ryddet om) (`kjokken2`) | 210 → 206 (-2 %) | 40814 → 26430 (-35 %) | 65.8 | 3.86 → 3.35 |
| Nivå 8 Stue (`stue`) | 181 → 177 (-2 %) | 38032 → 23648 (-38 %) | 58.4 | 3.45 → 2.94 |
| Nivå 3 Kjøkken (`kjokken`) | 178 → 174 (-2 %) | 34296 → 19912 (-42 %) | 52 | 3.20 → 2.69 |
| Nivå 5 Barnerom (ommøblert) (`barnerom2`) | 150 → 147 (-2 %) | 32888 → 18824 (-43 %) | 65 | 3.18 → 2.69 |
| Prøverom Bygglab (`bygglab`) | 140 → 136 (-3 %) | 28562 → 14178 (-50 %) | 69.3 | 3.04 → 2.53 |
| Nivå 2 Barnerom (`barnerom`) | 152 → 148 (-3 %) | 31350 → 16966 (-46 %) | 48.8 | 2.87 → 2.37 |
| Bygg 3 Vippe (`vippe`) | 140 → 136 (-3 %) | 30064 → 15680 (-48 %) | 47 | 2.72 → 2.21 |
| Bygg 1 Bro (`bro`) | 140 → 136 (-3 %) | 29976 → 15592 (-48 %) | 47 | 2.72 → 2.21 |
| Bygg 4 Kjøkkenbro (`kjokkenbro`) | 144 → 140 (-3 %) | 29750 → 15366 (-48 %) | 31.8 | 2.48 → 1.98 |
| Nivå 7 Lekerom (`leke`) | 134 → 130 (-3 %) | 42876 → 28492 (-34 %) | 4.6 | 2.40 → 1.89 |
| Bygg 2 Trapp (`trapp`) | 145 → 141 (-3 %) | 29972 → 15588 (-48 %) | 25.7 | 2.39 → 1.89 |
| Nivå 9 Verksted (`verksted`) | 145 → 141 (-3 %) | 33096 → 18712 (-43 %) | 14 | 2.30 → 1.80 |

**Verkstedet** (Nivå 9): trekanter 33096 → 18712 (-43 %, kravet var minst −30 %), tegnekall 145 → 141 (-3 %). Tallene for v2.43 stemmer med testrapporten fra iPhone (145 kall, 33 096 trekanter), så målingen er sammenlignbar.

De tre dyreste rommene (etter score) var **Nivå 4 Bad (ommøblert)**, **Nivå 1 Bad** og **Nivå 6 Kjøkken (ryddet om)**: trekanter −21 %, −33 % og −35 %, tegnekall −1 til −2 %. Verkstedet var ikke blant de dyreste i målingen (det er dyrt på iPhone fordi skygge, lys og teksturer kommer i tillegg), men fikk −43 % trekanter.

## Dyreste enkeltposter
De ti dyreste enkeltpostene (mesh i bildet) i de tre dyreste rommene står i «Rangering etter kutt» nederst (fra `tools/perf_rank.cjs`).

Viktigste funn før kuttene (Verkstedet, v2.43): **figuren var 76 % av alle trekantene i bildet** (25 206 av 33 085, fordelt på 76 meshes) fordi hver finger, hvert ledd og hver lomme var tett oppdelt. Resten: rekvisitter og gulvdetaljer. Samme figur står i alle rom, så kuttet virker overalt. I Nivå 4 står maurene for ca. 21 500 trekanter.

## Hva som er gjort
1. **Figurens oppdeling** (`hero.js`, SETTINGS `herodetail`, standard Normal 0,6): kuler, kapsler, sylindere, torus, dreielegemer og de avrundede boksene får færre segmenter (aldri under 4–8, så silhuetten er rund). Figuren har ca. 57 % færre trekanter (25 474 → 10 934 i full oppbygging); størrelse, ledd og materialer er uendret (testet i `test_ytelse.mjs`). Figuren er 100–150 px høy på en iPhone, så de grovere formene er ikke synlige.
2. **Fargebakt sammenslåing** (`perf_budget.js`, `mergeStatic(…, { vcolor: true })`): meshes som bare er ulike i farge (samme ruhet, tekstur og type) slås sammen til ett tegnekall med fargen i hjørnepunktene. Skjerf og sekk (fargen byttes i belønningene) er beskyttet. Gjennomsiktige materialer røres ikke. Gir noen få færre kall per rom (figuren har mange ledd som ikke kan slås sammen, derfor er kuttet i tegnekall lite; sammenslåing på tvers av ledd krever skinning og er ikke gjort).
3. **Kvalitetsstyring** (`polish.js`, `main.js`): Auto-oppløsningen slår inn tidligere og mykere. Grense **27 fps** (var 24; målet er 30, og en iPhone i strømsparemodus låst til 30 senkes fortsatt ikke), vinduer på **2 s** (var 3 s), oppvarming **5 s** (var 8 s), og trinn på **15 %** (2,0 → 1,7 → 1,44 → 1,22 → 1,04 → 1; før 25 %: 2,0 → 1,5 → 1,13 → 1). Opp igjen ved jevnt 50 fps som før. Valget finnes i ⚙ → Test → Oppløsning (Auto/Full/Middels/Lav) og i ⚙ → Admin («Auto-oppløsning: grense», 24/27/30). Hvert trinn logges som `logEv('ytelse', …)` med rom, fps, verste bilde, tegnekall og trekanter.
4. **Rapport**: testrapporten viser nå rom og oppløsning i fps-linja og **snitt-fps per rom** (lagret i nettleseren på tvers av økter).
5. **Budsjett per rom** (`ROOM_CAPS` i `perf_budget.js`): tak for tegnekall, trekanter og teksturminne per rom, satt ca. 8 % over målingen. Spillet logger `budsjett … OVER BUDSJETT` hvis et rom går over, og `test_ytelse.mjs` feiler hvis målingen i `docs/ytelse_etter.json` er over taket, dyrere enn før, eller Verkstedet ikke er minst 30 % billigere. Merk: Nivå 4 (`bad2`) har tak 279 tegnekall, over det globale anbefalte 220; det var 262 før og er et kjent punkt (maurene).

## Ikke gjort (neste skritt, krever iPhone-måling først)
- Teksturer: Verkstedet bruker 14 MB (58 teksturer), de eldre rommene 50–70 MB (bad, kjøkken, bygglab). Taket i `ROOM_CAPS` fryser dagens nivå; komprimering/nedskalering av teksturene i `look.js` gjenstår.
- Nivå 4: maurene (ca. 21 500 trekanter) kan få samme oppdelingskutt som figuren.
- Skygge: sola har ett skyggekart (2048, 17 enheter) som tegner alt som kaster skygge på nytt. Skyggepasset er ikke med i tallene over, men figuren er nå billigere også der.
- Færre enn 72 tegnekall for figuren krever skinning (ett mesh med bein).

## R135: hakking i Nivå 1 · Bad, sene shadere (Rune, v2.132)
**Rapport:** verste bilde 600 ms, et hakk på 159 ms ved 68 shadere (50 ved start, +18 etter forvarming), 111 tegnekall.

**Årsak (målt med `tools/live_shaders.cjs 8361 bad`, SwiftShader):** 50 shadere ved start, 70 etter en økt (+20): 11 når spillet starter og i første bilder, 3 ved utoning, 6 ved plan-visning. Programnøklene viste `srgb-linear` og `toneMapping 0` på de nye: det er three sitt **transmission-pass**. Så snart et glass med `transmission` (badekaret, målflasken) er i bildet, tegner three først alt ugjennomsiktig til et eget mål, og hvert materiale får et ekstra shaderprogram. `warmUpSpread` (R94) viser bare noen få meshes per steg, så glasset og de ugjennomsiktige tingene aldri var med i samme bilde, og målvariantene ble ikke kompilert. Hver kompilering midt i spillet er et hakk, og flere samtidig (11 ved start) gir enkeltbildet på flere hundre ms på iPhone. I tillegg hadde utoningsstegene en feil: `only` (hva som tegnes i steget) ble bygget FØR utoningskopiene fantes, så mengden var tom og ingenting ble tegnet i dem.

**Rettet (`main.js`, `perf2_logic.js`):** (1) `transmissiveItems()`: transmission-tingene tas med i hvert tegnesteg og hvert utoningssteg i `warmUpSpread`, så målvariantene kompileres under oppstart (introskjermen), ikke i spillet; (2) utoningssteget bygger `only` etter at kopiene er laget; (3) `logEv('ytelse', 'nytt shaderprogram etter forvarming: …')` når et program likevel kompileres senere (viser nøkler og hva som skjedde like før). Ingen visuelle ting er fjernet eller senket.

| Mål (Nivå 1 Bad, SwiftShader) | Før | Etter |
|---|---|---|
| Shadere ved start (etter forvarming) | 50 | 75 |
| Shadere etter økt (gå, hopp, fall, grep, oversikt, utoning, fiender, lek-pop, lav profil, plan/spill) | 70 (+20 sene) | 75 (**0 sene**) |
| Verste forvarmingssteg | 957 ms | 891 ms |

Merk: de 25 ekstra programmene kompileres nå under oppstart (introskjermen) i stedet for midt i spillet; oppstarten tar litt lenger, men går i små steg. **Ekte verste bilde og FPS på iPhone er ikke målt her (ingen GPU): testes på iPhone.** Test selv: velg Nivå 1 · Bad, spill 77 s, send rapport med ⚑ og se at «shadere» sier like mange nå som ved start og at verste bilde er lavere; hendelsen `ytelse: nytt shaderprogram…` skal ikke komme. Bevis: `node test_perf2.mjs` og `node tools/live_shaders.cjs <port> bad`.

## Slik tester du på iPhone (testes på iPhone)
1. Åpne spillet fra GitHub Pages, velg **Nivå 9 Verksted** (⚙ → Spill → Brett) og spill 3–5 minutter.
2. Slå på fps-visning (⚙ → Test) og se at den holder 30 (iPhone 12 eller nyere). Oppløsningen vises ved siden av hvis den er senket (f.eks. «29 fps · 1.70×»).
3. Send tilbakemelding med flagget ⚑: rapporten viser «snitt per rom», `ytelse`-hendelsene og tegnekall/trekanter.
4. Sjekk at figuren ser lik ut (hode, hjelm, fingre). Er du uenig: ⚙ → Admin → «Figuren: detaljnivå» → Høy eller Full.

## Måle selv
```
NODE_PATH=$(npm root -g) node tools/perf_rank.cjs --out docs/ytelse_etter.json --md /tmp/ytelse.md
```
`docs/ytelse_for.json` er målingen av v2.43 (uendret) og skal ikke overskrives. Etter nye kutt: mål på nytt, oppdater `docs/ytelse_etter.json` og senk `ROOM_CAPS`.

## Rangering etter kutt

| Rom | Tegnekall | Trekanter | Teksturer (MB) | Lys (skygge) | Tegning ms* | Tick ms* | Score |
|---|---|---|---|---|---|---|---|
| bad2 | 258 | 52568 | 120 (73.4) | 6 (1) | 10.6 | 0.15 | 4.70 |
| bad | 206 | 28636 | 115 (68) | 6 (1) | 3.3 | 0.16 | 3.46 |
| kjokken2 | 206 | 26430 | 105 (65.8) | 7 (1) | 3.8 | 0.55 | 3.35 |
| stue | 177 | 23648 | 76 (58.4) | 6 (1) | 8.9 | 0.11 | 2.94 |
| barnerom2 | 147 | 18824 | 95 (65) | 7 (1) | 2 | 0.07 | 2.69 |
| kjokken | 174 | 19912 | 91 (52) | 6 (1) | 4.2 | 0.15 | 2.69 |
| bygglab | 136 | 14178 | 89 (69.3) | 6 (1) | 2.9 | 0.01 | 2.53 |
| barnerom | 148 | 16966 | 79 (48.8) | 6 (1) | 2.5 | 0.15 | 2.37 |
| vippe | 136 | 15680 | 61 (47) | 6 (1) | 1.5 | 0.01 | 2.21 |
| bro | 136 | 15592 | 61 (47) | 6 (1) | 3.3 | 0.02 | 2.21 |
| kjokkenbro | 140 | 15366 | 61 (31.8) | 6 (1) | 1.7 | 0.01 | 1.98 |
| leke | 130 | 28492 | 42 (4.6) | 6 (1) | 2.5 | 0.02 | 1.89 |
| trapp | 141 | 15588 | 46 (25.7) | 6 (1) | 1.4 | 0.01 | 1.89 |
| verksted | 141 | 18712 | 58 (14) | 6 (1) | 1.3 | 0.08 | 1.80 |

De 10 dyreste enkeltpostene (mesh i bildet, etter trekanter) i de tre dyreste rommene:

**bad2**

| # | Del | Trekanter | Skygge | Slått sammen | Materiale |
|---|---|---|---|---|---|
| 1 | maur/skapninger | 3152 | ja | 8 | MeshStandard #ffffff |
| 2 | maur/skapninger | 3120 | ja | 6 | MeshStandard #ffffff |
| 3 | rekvisitt/brettdel | 2304 | ja | - | MeshPhysical #ebe8df |
| 4 | maur/skapninger | 2272 | ja | 32 | MeshStandard #48265c |
| 5 | maur/skapninger | 2080 | ja | 4 | MeshStandard #f2c64a |
| 6 | maur/skapninger | 2080 | ja | 4 | MeshStandard #111111 |
| 7 | maur/skapninger | 2080 | ja | 4 | MeshStandard #f2c64a |
| 8 | maur/skapninger | 2080 | ja | 4 | MeshStandard #111111 |
| 9 | rekvisitt/brettdel | 1932 | ja | 2 | MeshPhysical #f7f3e8 |
| 10 | rekvisitt/brettdel | 1908 | nei | 53 | MeshStandard #d2a05a |

Fordeling: maur/skapninger 45 kall / 21524 trekanter; rekvisitt/brettdel 92 kall / 18624 trekanter; figuren 72 kall / 10822 trekanter; gjennomsiktig 30 kall / 1039 trekanter; gulvdetaljer/småting 11 kall / 508 trekanter

**bad**

| # | Del | Trekanter | Skygge | Slått sammen | Materiale |
|---|---|---|---|---|---|
| 1 | rekvisitt/brettdel | 2304 | ja | - | MeshPhysical #ebe8df |
| 2 | rekvisitt/brettdel | 1932 | ja | 2 | MeshPhysical #f7f3e8 |
| 3 | rekvisitt/brettdel | 1584 | nei | 44 | MeshStandard #d2a05a |
| 4 | rekvisitt/brettdel | 1400 | ja | 2 | MeshPhysical #f1eee6 |
| 5 | rekvisitt/brettdel | 1400 | ja | 2 | MeshStandard #a9794a |
| 6 | rekvisitt/brettdel | 864 | ja | - | MeshPhysical #f1eee6 |
| 7 | rekvisitt/brettdel | 700 | ja | - | MeshStandard #8d8a80 |
| 8 | rekvisitt/brettdel | 700 | ja | - | MeshStandard #7b7c7a |
| 9 | figuren | 580 | ja | 6 | MeshStandard #e8b796 |
| 10 | rekvisitt/brettdel | 504 | nei | 14 | MeshStandard #d2a05a |

Fordeling: rekvisitt/brettdel 80 kall / 15680 trekanter; figuren 72 kall / 10822 trekanter; gjennomsiktig 34 kall / 1575 trekanter; gulvdetaljer/småting 11 kall / 508 trekanter

**kjokken2**

| # | Del | Trekanter | Skygge | Slått sammen | Materiale |
|---|---|---|---|---|---|
| 1 | rekvisitt/brettdel | 924 | ja | 5 | MeshStandard #e0483e |
| 2 | rekvisitt/brettdel | 924 | ja | 5 | MeshStandard #f2c230 |
| 3 | rekvisitt/brettdel | 864 | nei | 24 | MeshStandard #d2a05a |
| 4 | rekvisitt/brettdel | 700 | ja | - | MeshStandard #d9534f |
| 5 | rekvisitt/brettdel | 700 | ja | - | MeshStandard #cde5f9 |
| 6 | rekvisitt/brettdel | 700 | nei | 5 | MeshStandard #e0443a |
| 7 | figuren | 580 | ja | 6 | MeshStandard #e8b796 |
| 8 | rekvisitt/brettdel | 520 | ja | - | MeshPhysical #7c1f14 |
| 9 | rekvisitt/brettdel | 520 | ja | - | MeshPhysical #7c1f14 |
| 10 | rekvisitt/brettdel | 520 | ja | - | MeshPhysical #7c1f14 |

Fordeling: rekvisitt/brettdel 85 kall / 14594 trekanter; figuren 72 kall / 10822 trekanter; gjennomsiktig 32 kall / 671 trekanter; gulvdetaljer/småting 9 kall / 292 trekanter

## Kollisjonsbokser fra gulvdetaljer (R90)
Perler, blyanter og viskelær er solide og ligger som statiske bokser i `LEVEL.boxes` mens gulvdetaljene vises. Ved tetthet Vanlig/Mange: Barnerom 64–106 blyantbokser (pluss 14–19 perler), Barnerom ommøblert 102–120, Verksted 270–342 (store rom). Måling i node (best av 5 × 6000 steg): 0,02 → 0,05–0,09 ms/steg i Barnerom, 0,01 → 0,10–0,13 ms/steg i Verksted, altså under 1 % av en ramme. Ingen nye tegnekall eller trekanter (tegningen er uendret); Stue-taket `fdetMax` er satt 118 → 115 så trekantbudsjettet (12000) holder når plasseringen endres. Ekte FPS: testes på iPhone.

## Kollisjonsbokser fra solid dekor (R91)
Elleve statiske bokser totalt (Kjøkken 3, Kjøkken ommøblert 3, Bad 2, Bad ommøblert 2, Stue 1), lagt i `LEVEL.boxes` av `createDecorSolid` (`solid_decor_logic.js`). Måling i node (`test_solid_decor.mjs`, best av 5 × 6000 steg, Kjøkken): 0,025 → 0,026 ms/steg, altså uendret. Ingen nye tegnekall eller trekanter (tegningen er uendret). Ekte FPS og følelse: testes på iPhone.

## R94: teksturer, skygger, maur og oppstart (ytelse del 2)
Oppfølging av R85. Alt under er **statiske mål** fra `tools/perf_rank.cjs` (Playwright, iPhone 14, SwiftShader uten GPU, hovedpass ved startposisjonen). **Ekte fps og følelse på iPhone er ikke målt her: testes på iPhone** (kravet er 30 fps i alle rom på iPhone 12 eller nyere; rapporten viser fortsatt snitt-fps per rom og oppløsning). Før-tallene er samme kode med de gamle valgene (`--ls tlm.texmax=1024,tlm.shcull=false,tlm.shevery=1,tlm.antdetail=1,tlm.warmspread=false`), lagret i `docs/ytelse_r94_for.json`; etter-tallene i `docs/ytelse_etter.json` (R85-målingen ligger i `docs/ytelse_r85.json`).

### 1. Teksturer: delte kilder og tak på kantlengden
- **Målingen var for høy (delte kilder).** `texMB` i R85-tallene (52 MB i Kjøkken, 68 MB i Bad) telte hver *klonede* tekstur for seg. `texMat` i `main.js` kloner tregulv, flis, panel og vegg per flate (for `repeat`), men klonene deler samme bilde (`texture.source`), og three laster det bare opp én gang til GPU. Kontroll i Kjøkken: 91 Texture-objekter, 42 ulike bilder, `renderer.info.memory.textures` = 43. `memStats` (`perf_budget.js`) teller nå hvert bilde én gang (`sources`), så `texMB` er det som faktisk ligger på GPU-en. Kjøkken og Bad var altså aldri på 50–70 MB på GPU-en; de er 6,4 og 9,1 MB.
- **Ekte kutt: gulvet på 512.** Tregulvet (`look.js`) var 1024 × 1024 i tre kart (farge, normal, ruhet) = 16 MB; nå `capSide(1024, texMax)` = 512 (4 MB). Gulvet gjentas mange ganger over rommet, og på mobil er 512 nok. Det gir −55 til −58 % i Barnerom, Stue, Bro/Trapp/Vippe og Bygglab (se tabellen). Valget `texmax` i ⚙ → Admin (512 standard, 1024 = tidligere; laster siden på nytt). «Små teksturer» og Lav profil er som før.
- Resultat for de tre dyreste (Kjøkken, Bad, Bygglab): **6,4, 9,1 og 9,5 MB** (kravet: ≥ 30 % ned eller under ca. 30 MB). Bare Bygglab og de andre rommene med 1024-gulv ble ekte mindre; Kjøkken og Bad var allerede små på GPU-en, og det er målingen som er rettet.
- Ikke gjort: bytte ut korn/relieff med vertex-farge, og mindre fargedybde/ingen alpha. Teksturene er nå 2–10 MB per rom, så gevinsten er liten; det tas bare hvis iPhone-målingen peker på teksturer.

### 2. Skygger: færre kastere og sjeldnere tegning
- **Utvalg** (`createShadowCull`, `perf2_logic.js`): meshes som kaster skygge får `castShadow` av hvis de ligger utenfor `shradius` (17 enheter fra figuren, kanten av avgrensningskulen teller) eller er mindre enn 0,12 enheter. Figuren, maurene, sjefen og alt som er en del av dem er alltid med. `castShadow` er ikke en del av shaderens nøkkel, så ingenting kompileres på nytt. Oppdateres hvert 160. ms.
- **Tempo** (`createShadowPacer`): `renderer.shadowMap.autoUpdate = false`; skyggekartet tegnes hvert bilde når figuren, kameraet, maur/sjef, leker (`LEVEL.bodies`) eller noe bæres beveger seg (og i 8 bilder etter), ellers hvert 3. bilde (valget `shevery`, 1–4). Kasterutvalg som endres, Lav profil av/på og slutten av forvarmingen gir en tegning i neste bilde. Lav profil bruker som før et 16 × 16-kart uten kastere (ingen skyggetegning), så den kan ikke bli mindre.
- **Slik telles skyggepasset** (`renderer.info` teller det ikke): `shadowStats()` i `main.js` (`__game.perfStats().shadow`): *kastere* = synlige meshes med `castShadow`; *skyggekall* = de som også ligger i lysets skyggekamera (det three tegner i skyggepasset, ett kall per mesh); *skyggetrekanter* = summen av trekantene deres. `perf_rank.cjs` måler med utvalget av og på (`shadowOff`/`shadowOn`). Tempoet telles i `shadow.pace` (tegnet / hoppet over).
- Resultat (tabellen under): i de møblerte rommene (Bad, Barnerom, Kjøkken, Stue) skyggekall −7 til −32 % og skyggetrekanter −8 til −37 % (Bad 126 → 88 kall og 25 426 → 16 130 trekanter). Bygg-rommene og Verkstedet har få kastere utenfor området og endres lite. I tillegg tegnes kartet hvert 3. bilde når alt står stille (testet i `test_perf2.mjs`; på iPhone: testes på iPhone).

### 3. Maur (Nivå 4–6) og edderkopper
`buildAnt`, `buildSpider` og `buildCarrier` (`props.js`) bruker nå samme oppdelingsprinsipp som figuren: `setAntDetail(q)` (valget `antdetail`, standard 0,6; 1 = før). 7 208 → 2 520 trekanter per maur (−65 %) og 10 624 → 3 712 per edderkopp, samme antall deler og samme størrelse (testet i `test_perf2.mjs`). I Nivå 4 Bad (ommøblert) gikk maurene fra 21 524 til 7 700 trekanter, og hele bildet fra 51 304 til 37 308 (−27 %). Kjøkken (Nivå 6) −18 %. Andre skapninger (soldat, rulle, veps) er ikke rørt.

### 4. Oppstartshakk: forvarming i små steg
`warmUpSpread` (`main.js`, `planWarm`/`chunkByKey`/`runSteps` i `perf2_logic.js`) erstatter den ene lange forvarmingen: teksturopplasting i biter på 12, prøvetegning av meshes gruppert etter shaderprogram (høyst 3 programmer og 80 meshes per bit; første tegning med et program kompilerer det, og det er det dyre), og utoningskopiene seks om gangen. Hvert steg kjøres i sitt eget bilde bak intro/lastebildet (`requestAnimationFrame` + `setTimeout`), og verste steg logges (`logEv('ytelse', 'oppstart: verste steg …')`, `__game.perfStats().warm`). Valget `warmspread` (admin) slår tilbake til den gamle.
- SwiftShader (programvare, mye tregere enn iPhone på shaderkompilering): Bad gikk fra **ett steg på 5 915 ms** til verste steg **1 406 ms** (de fleste steg under 100 ms); de andre rommene har verste steg 71–525 ms (Bad 1 406, Bad ommøblert 525, Kjøkken 382, Kjøkken ommøblert 524, Barnerom 325, Verksted 211, Bygg-rommene 222–393, Stue 87). Ekte bildetid på iPhone er ikke målt: **testes på iPhone** (kravet er ingen bilder over ca. 300 ms; ⚑-rapportens «hakk»-linjer viser det).

### 5. Målinger for alle rom (etter R94) og tak
| Rom | Teksturminne MB: R85-måling → samme rom med riktig telling → nå | Trekanter før → nå | Skyggekall (utvalg av → på) | Skyggetrekanter (av → på) |
|---|---|---|---|---|
| Nivå 1 Bad (`bad`) | 68 → 9.1 → **9.1** (0 %) | 27858 → 27170 (-2 %) | 126 → 88 | 25426 → 16130 |
| Nivå 2 Barnerom (`barnerom`) | 48.8 → 21.8 → **9.8** (-55 %) | 18660 → 18588 (0 %) | 84 → 70 | 19986 → 16130 |
| Nivå 3 Kjøkken (`kjokken`) | 52 → 6.4 → **6.4** (0 %) | 20220 → 20048 (-1 %) | 72 → 65 | 15898 → 13610 |
| Nivå 4 Bad (ommøblert) (`bad2`) | 73.4 → 9.2 → **9.2** (0 %) | 51304 → 37308 (-27 %) | 139 → 95 | 26838 → 17902 |
| Nivå 5 Barnerom (ommøblert) (`barnerom2`) | 65 → 22 → **10** (-55 %) | 18336 → 18336 (0 %) | 95 → 74 | 20438 → 16458 |
| Nivå 6 Kjøkken (ryddet om) (`kjokken2`) | 65.8 → 6.6 → **6.6** (0 %) | 26596 → 21736 (-18 %) | 79 → 72 | 19914 → 17626 |
| Nivå 7 Lekerom (`leke`) | 4.6 → 2.2 → **2.2** (0 %) | 28674 → 28674 (0 %) | 60 → 59 | 18826 → 15886 |
| Nivå 8 Stue (`stue`) | 58.4 → 21.3 → **9.3** (-56 %) | 23584 → 23412 (-1 %) | 86 → 80 | 14366 → 13266 |
| Nivå 9 Verksted (`verksted`) | 14 → 5.5 → **5.5** (0 %) | 19174 → 19174 (0 %) | 59 → 59 | 10578 → 10578 |
| Bygg 1 Bro (`bro`) | 47 → 20.6 → **8.6** (-58 %) | 16204 → 16204 (0 %) | 61 → 59 | 10062 → 10030 |
| Bygg 2 Trapp (`trapp`) | 25.7 → 20.6 → **8.6** (-58 %) | 14834 → 14834 (0 %) | 58 → 57 | 10026 → 10006 |
| Bygg 3 Vippe (`vippe`) | 47 → 20.6 → **8.6** (-58 %) | 16024 → 16024 (0 %) | 61 → 59 | 10062 → 10030 |
| Bygg 4 Kjøkkenbro (`kjokkenbro`) | 31.8 → 5.4 → **5.4** (0 %) | 15112 → 15112 (0 %) | 61 → 59 | 10062 → 10030 |
| Prøverom Bygglab (`bygglab`) | 69.3 → 21.5 → **9.5** (-56 %) | 13310 → 13582 (2 %) | 60 → 59 | 10050 → 10030 |

Tegnekall er uendret (±1) i alle rom. `ROOM_CAPS` i `perf_budget.js` er skjerpet til de nye tallene + 8 % (teksturminne 3–11 MB mot 5–80 MB før), og `test_perf2.mjs` (og `test_ytelse.mjs`) krever dem; `test_perf2.mjs` krever også ≥ 30 % mindre teksturminne i Bygglab, Bro og Stue, ≥ 50 % færre maur-trekanter i Nivå 4, billigere skyggepass med utvalg, og at taket er målingen + 8 %.
Slik gjenskaper du tallene: `NODE_PATH=$(npm root -g) node tools/perf_rank.cjs --out docs/ytelse_etter.json` (legg til `--ls tlm.texmax=1024,tlm.shcull=false,tlm.shevery=1,tlm.antdetail=1,tlm.warmspread=false` for «før», `--nowarm` for å ikke vente på forvarmingen).

## Byggeskjermen: 3D-verdenen pauses bak den (R109, fra Rune: «ting virker litt tregt»)
Funn: mens byggeskjermen var åpen tegnet `main.js` hele 3D-verdenen (skygger, lys, figur, rekvisitter) hvert bilde bak den ugjennomsiktige byggeskjermen. Rettelse: `render()` hopper over alt unntatt `bld.update` mens byggeskjermen er åpen (⚙ → Admin «Pause 3D-verdenen…», `tlm.buildpause3d`, standard på; `window.__noPause3d` i tester). I tillegg skrives hintlinjen og knappenes `disabled` bare når verdien er endret (`build_touch_logic.js` `writeOnce`), og plata plasseres etter målt hintlinje (ingen ekstra layout per bilde, bare ved endret tekst eller størrelse).
Målt med `node tools/perf_build.cjs` (Chromium uten GPU/SwiftShader, `Emulation.setCPUThrottlingRate` ×4, Trapp 1, 5 s requestAnimationFrame): **ms per bilde 899,5 → 16,9** (verste bilde 1700 → 117 ms); DOM-skrivinger per 60 bilder uten berøring: **0**. Dette er SwiftShader-tid (relativ rangering, ikke iPhone-fps): ekte følelse på iPhone **testes på iPhone**. Budsjett i test: `test_buildtouch.mjs` (en uendret tekst gir én skriving, ikke én per bilde).

## R110: «Tåler»-beregningen (trykk i byggeren)
- Før: på Vippe/Trapp (og alle ikke-rutenett-steder) ble «Tåler ca. N klosser» regnet ut etter hver flytting: ca. 40 ms × 4 simuleringer (målt i Rune sin rapport, v2.91; `bygg tåler ca. 0 klosser … (41 ms, 4 sim)`).
- Etter: `capShown` (build_tap_logic.js) viser og regner bare på bro-steder og i Byggeskolen-stedet «Tåler X». Vippe/Trapp: 0 kjøringer (Playwright: `bld.cap.runs === 0`). Der den kjøres: aldri mens fingeren er nede, 160 ms etter siste endring (debounce, tak 300 ms), ny endring avbryter ventende beregning, resultatet bufres per bygg. Ekte følelse på iPhone testes av Rune.

## Teksturer på bygde deler (R117)
Bygde deler i verdenen (`build.js` `showWorld`) bruker `build_tex.js`: én prosedyre-tekstur per materialfamilie (tre, stål, tau, plast, blyant, linjal, bokbind, svamp) og ett materiale per familie og farge; tone per del ligger i hjørnefargene (`vertexColors`), kvistene flyttes med UV-forskyvning per del. Statiske tall (ikke FPS):
- **Tegnekall:** uendret per del (ett mesh per del før og etter; delene deler materialer, så fire bygde deler i Bygglab «Vippe» bruker 4 materialer og 2 teksturer). Ingen ekstra mesh for knotter: de er flettet inn i klossens geometri.
- **Trekanter:** +96 per kloss/legoklosse (maks 12 knotter à 32 trekanter, vanlig kloss 3 knotter), andre deler uendret (12).
- **Teksturminne:** fire klassiske deler (planke, kort planke, kloss, høykant): 2 teksturer, ca. 196 KB (mål: `bld.world.texStats()`); alle åtte familiene til sammen ca. 0,4 MB, under kravet på 1 MB; halvert på Lav profil/Enkel grafikk (`texLow`).
- **Skygge:** delene kaster/tar imot skygge, men kasterne begrenses av `shradius`/`shevery` som for møbler (`⚙ → Admin`). Normalkart er utelatt (malt trekorn og børsting holder, ingen ekstra tekstur).
- Ekte FPS og følelse: **testes på iPhone** (SwiftShader her gir bare relativ tid). Slå av med ⚙ → Spill → «Teksturer på bygde deler» for å sammenligne.

## R118 · FRA og TIL ved byggestedet
Statisk budsjett (målt i `bld.spanStats()` og `test_buildspan.mjs`): markørene er delte geometrier og materialer (ring, stolpe, flagg, to skilt-teksturer à 256×112, én stiplet linje), bare stedet nærmest figuren er synlig, høyst 8 tegnekall (2 ringer, 2 stolper, 2 skilt, 1 flagg, 1 linje), ingen skygge (`castShadow`/`receiveShadow` av), ingen ekstra lys. Teksturminne ca. 2 × 115 kB. Ekte FPS og følelse i bevegelse testes på iPhone (miljøet har ingen GPU).

## R210 · Stue går tungt (v2.235)
Målt med `tools/perf_rank.cjs` (SwiftShader, iPhone 14, startposisjon; statiske tall, ikke iPhone-fps), data i `docs/ytelse_r210.json`. Stue: 171 kall / 22 492 trekanter i hovedpasset, skyggepass 80 kall / 13 266 trekanter. Figuren er den største enkeltkostnaden: 72 kall og 10 822 trekanter i hovedpasset (48 %), 57 kastere og ca. 10 000 av 13 266 trekanter i skyggepasset (75 %). `veggdetalj` av/lett/full gir identiske tall (171 kall, 22 492 trekanter): veggdetaljene (R205) og romformen (R206, +2 kall) er ikke årsaken til antall kall eller trekanter; shader-kostnaden per piksel kan ikke måles uten GPU og testes på iPhone. Rettelse: figurens smådeler under 0,12 enheter kaster ikke skygge (`heroshadow`, standard lett): skyggepass 51 kall / 7 916 trekanter (−40 % trekanter), hovedpass 188 kall (+17), samlet 239 mot 251 kall. Tak i `SHADOW_CAPS` (`perf_budget.js`), test `test_r210.mjs`.

## R211: figuren, andre runde (Stue, bad2, barnerom2)
**Funn:** etter R210 (smådeler uten skygge) økte tegnekallene med 17, fordi `mergeStatic` slår sammen etter materiale OG skyggevalg: hvert materiale i figuren ble to grupper (kastere og ikke-kastere). Hovedpasset hadde fortsatt ca. 10 800 trekanter fra figuren.
**Gjort:** (1) `mergeStatic(…, { foldTris })` (`perf_budget.js`): ikke-kastere med høyst 300 trekanter per materiale slås inn i kasteren med samme materiale (skyggepasset får høyst så mange trekanter ekstra; målt er skyggepasset likevel billigere enn i R210). (2) Lavt LOD-trinn for figuren (`look.heroLow` i `hero.js`, valg `herolod`): lavere segmentgulv for fingre, ringer, sylindere og lommer, og bare 1 skråkant-segment på de avrundede boksene; Auto velger det på telefon (kortsiden under 600 px). Figuren: 10 934 til 7 328 trekanter, 88 til 71 tegnekall (statisk, `test_r211.mjs`, grenser i `HERO_CAPS`). Ikke gjort: avstands-LOD midt i spillet (krever to figurer eller avvikling av geometri) og instansiering (figuren har ingen gjentatte deler med samme matrise); skinning er fortsatt neste store skritt. Måletall for rommene står i `docs/ytelse_r211.json`. **Ekte fps og følelse: testes på iPhone.**

## R217 · Fps-runde og startprøve (er det GPU? hva er 349 ms-hakket?)
**Bakgrunn:** rapport v2.245 (iPhone): 25 fps i Stue og Barnerom 2, 28 i Bad 2, selv om tegnekall og trekanter ligger under taket i `perf_budget.js` (Stue 154 av 193 kall, 17 098 av 25 300 trekanter); oppløsning 2,00×, seks lys, ett med skygge; verste bilde 349 ms; 70 shadere ved start og nå (ingen ny kompilering). Snittet per rom kan være målt før R210/R211/R213/R214 og er ikke gjenmålt.
**Målemodus (⚙ → Admin → FPS-RUNDE, knapp, ikke tast; av som standard):** står du i et rom, trykk knappen: panelet lukkes og en liten linje viser «Fps-runde 2/5 · 40 s» med STOPP. Trinnene (15 s hver, valg `fpsrunsec`): oppløsning lav (1×), middels (75 %), høy (full), og med valget `fpsrunab` (på) A/B ved høy oppløsning: **sola uten skygge** og **4 lys i stedet for 6** (punkt- og spotlys slås av først; sola, omgivelses- og himmellys røres ikke). De første 1,5 s av hvert trinn teller ikke (nye shadere og minne). Auto-oppløsning og Lav profil står stille under runden, og alt settes tilbake når den er ferdig eller stoppet. Hvert trinn logges `logEv('ytelse', 'fps-runde <rom>: <trinn> · <fps> fps, verste <ms> ms, <kall> tegnekall, <trekanter> trekanter')`. Ferdig: kort med tabell og «Dom» (fps stiger ≥ 25 % når oppløsningen går ned = GPU/fyllrate-bundet; ellers CPU, tegnekall eller skygge; skygge og lys vurderes mot høy). Tabellen lagres per rom (siste seks) og følger rapporten under «Fps-runde (R217)».
**Startprøve (alltid på, ingen kostnad):** `startProbe` tar tid fra start av `main.js` til første bilde og de første 10 bildetidene, og logger `ytelse`: «oppstart: brettlasting X ms til første bilde; første 10 bilder: størst Y ms (bilde N), snitt Z ms». Samme linje står først under «Fps-runde» i rapporten. Hvis Y er rundt 349 ms og N er 1–2, er hakket første bilde (teksturopplasting og skyggekart); ligger det senere, se `hakk`-linjen og `shadere` rett etter.
**Budsjett:** statisk er ingen rom over taket (Stue målt her 165 kall, 16 952 trekanter mot tak 193 og 25 300), så `perf_budget.js` er uendret. Skygge av og 4 lys kompilerer shadere på nytt (lysantall og skygge er en del av programnøkkelen): det logges som «nytt shaderprogram etter forvarming» i målingen og er ikke en feil i spillet.
**Her (SwiftShader, ingen GPU, ca. 1 fps):** modusen kjører, tabellen og kortet vises (se Playwright `devices['iPhone 14']`, Stue, Barnerom 2, Bad 2), men fps-tallene er CPU-rasteriering og sier ingenting om iPhone. **Testes på iPhone:** Rune trykker FPS-RUNDE i Stue, Barnerom 2 og Bad 2 og sender rapporten; da står GPU/CPU-svaret i tabellen. Test: `test_fpsrun.mjs`.

## R324 · Flyt: fjern rykk og napp
**Bakgrunn:** Runes rapport v2.399: verste bilde 1390 ms, de første bildene opptil 1206 ms, nye shadere etter forvarming, snitt 25 fps i flere rom.

**Måling:** `tools/live_flyt.cjs` (Playwright, iPhone 14-oppløsning, SwiftShader uten GPU, oppløsning 1×) spiller oppstart, gange i 3D (Byggeskolen sted 1 og Hyllebroen runde 2), byggeskjermen, åpne bygg med Bygg i verden og PRØV med filmkamera og sakte film, og teller bildetider og nye shaderprogram. Uten GPU er hvert bilde 130–400 ms, så «hakk» = bilde over 50 ms **og** over 2 × median (`flyt_logic.js` `frameStats`). Rådata: `docs/ytelse_r324_for.json`, `docs/ytelse_r324_etter.json` (standard, 5 s ventetid) og `docs/ytelse_r324_etter_20s.json` (`FLYT_LS=tlm.flytmax=20000`: forvarmingen rekker å bli ferdig før første bilde, slik den skal på en telefon med GPU).

**Funn:**
1. Det største hakket er oppstarten: første spillbilde kompilerer 27 shadere på én gang (3150–3550 ms her), og deretter kjører forvarmingen 15–17 steg à 350–700 ms *mens spillet vises* (de «første bildene» i rapporten). Forvarmingssteget tegnet også en halv scene i et eget `setTimeout`, og de lange bildene fikk Auto-oppløsning til å senke oppløsningen (ny `setSize`) like etter start.
2. Med standardoppsettet kom det ingen nye shadere etter forvarmingen i scenene (gange, byggeskjerm, Bygg i verden, PRØV med filmkamera og sakte film). Men forvarmingen viste bare det som var skjult *da planen ble laget*: skjules noe mens den pågår (Bygg i verden skjuler figuren når byggeskjermen åpner), ble det aldri forvarmet, og første PRØV i Byggeskolen kompilerte 5 nye shadere for 3D-tiny (målt etter første versjon av endringen). Nå samles det som er skjult på nytt i hvert steg.
3. Hovedtråden bruker ca. 7 ms JS per bilde ved gange; resten er tegning. Allokering ved gange ca. 1,7 KB per bilde (CPU- og heap-profil i CDP). Små faste kostnader per bilde: gulvhøyden (`Math.max(...filter.map)`) og to nye `Vector3` per kamerasjekk, og versjonskortet skrev `textContent` hvert halve sekund.

**Gjort:**
- **Forvarming før første bilde** (`tlm.flytfirst`, standard på): stegene kjøres i `frame()` rett før bildet (ikke i et eget `setTimeout`), med prøvetegningen klippet til én piksel (`setScissor`, samme shadere, nesten ingen fyll). Til forvarmingen er ferdig (høyst `tlm.flytmax`, 5 s) gjøres alt i `render()` (figur, lys, utoning får riktig tilstand) unntatt selve tegningen (spillet går som før bak lasteskjermen, men uten hakk-, fps- og oppløsningsmåling). Så lukkes lasteskjermen (`logoUi.ready`, minst 0,7 s) i stedet for etter faste 6 s. Logg: `ytelse: flyt: første bilde etter N ms (forvarming ferdig | tidsfrist …)`.
- **Forvarmingen viser det som er skjult nå** (ikke bare da planen ble laget), så 3D-tiny forvarmes selv om Bygg i verden skjuler figuren mens forvarmingen pågår.
- **Ingen nye objekter per bilde i kameraet:** gjenbrukte vektorer, gulvhøyden hurtiglagret per brett (`floorTop`).
- **Jevn kamerafølging:** kameraavstanden (når noe er i veien) bruker `lerpDt` (`tlm.flytcam`): samme bane ved 30 og 60 fps, ingen byks etter et langt bilde.
- **Sakte film glir ut:** filmkameraets sakte film (R318) går tilbake til full fart med smoothstep de siste 0,35 s (`slowTempo`), ikke brått. Starten er fortsatt brå (kuttet til tett på skjer samtidig). Bare avspillingstempo; fysikken og stegene er de samme.
- **Versjonskortet** skriver bare når teksten endres.

**Før og etter (SwiftShader, første 10 spillbilder etter start):**

| | Før: verste | Før: hakk | Etter (5 s): verste | Etter (5 s): hakk | Etter (forvarming ferdig før bildet): verste | hakk |
|---|---|---|---|---|---|---|
| Byggeskolen sted 1 | 3550 ms | 2 | 1167 ms* | 0 | 350 ms | 0 |
| Hyllebroen runde 2 | 3150 ms | 4 | 1467 ms* | 1 | 417 ms | 0 |

\* Her (SwiftShader) bruker forvarmingen 9–10 s, så 5 s-fristen går ut, og resten av stegene går i de første spillbildene (som før R324, men færre). På iPhone forventes forvarmingen å bli ferdig innen fristen (ekte tall: **testes på iPhone**, se rapportens `ytelse: flyt: første bilde etter …` og `oppstart: … første 10 bilder`).

Gange, byggeskjerm, Bygg i verden og PRØV med filmkamera og sakte film: 0 nye shadere og 0 hakk etter (før: 0 nye shadere, 0 hakk; tallene her er SwiftShader og ujevne fra kjøring til kjøring, derfor har taket litt slakk). Snitt-fps her er CPU-rasterisering og sier ikke noe om iPhone: **ekte fps og følelse testes på iPhone**.

**Vakt:** `node tools/live_flyt.cjs` (NODE_PATH=$(npm root -g)) feiler hvis et scenario får nye shadere etter forvarmingen eller flere hakk enn taket i `FLYT.budget` (`flyt_logic.js`). `test_flyt.mjs` (i `npm test`) holder logikken og hektene.

## R355 · «Snitt per rom» viste 25 fps uansett (rettet i v2.438)
Antall bilder (tak 20 000) og samlet tid (tak 800 000 ms) hadde hvert sitt tak. Et rom som ble spilt mye endte derfor på nøyaktig 25 fps. Snitt per rom fra rapporter før v2.438 (blant annet tallene bak R217) kan ikke brukes. Fps for selve økta («… fps snitt, verste bilde …») og FPS-RUNDE var riktige.

## R426: lettere tunge rom (28.12.2026)

Tegnekall ved start (`tools/perf_rank.cjs`, tall i `docs/ytelse_r426.json`): Barnerom 271 → 188, Barnerom 2 347 → 210, Kjøkken 2 233 → 170, Bad 2 245 → 214.

- `mergeCreature`/`mergeSkinned`: deler som beveger seg, men har samme materiale, ligger i én `SkinnedMesh` der hvert punkt følger ett ledd. Maur 34 → 4 kall, trådedderkopp 53 → 8, sjefen 52 → 13. Leker som kan flyttes bruker det samme.
- Feil funnet underveis: `movingNodes` leste matriser som ikke var oppdatert, så beina på maur og edderkopper ble slått sammen i hvilestilling og sto stille. `test_skapninger.mjs` sammenligner nå hvert punkt med en modell uten sammenslåing.
- Takene (`ROOM_CAPS`) følger denne målingen med 8 % luft, aldri over 220 kall. Trekant-takene er hevet: rommene har fått leker og skapninger siden R94.
- `npm run boot` kjører `tools/perf_rank.cjs --check`: går et rom over taket, stopper utleggingen.
- Ikke målt på ekte iPhone; tallene er tegnekall og trekanter, ikke bilder per sekund.

## R427: lettere Tiny (28.12.2026)

Figuren: 72 → 27 tegnekall, 14 i skyggepasset. Barnerom 188 → 144, Barnerom 2 210 → 166, Bad 2 214 → 170, Verksted 131 → 87. Et skjult ledd får en nullmatrise, så delene forsvinner selv om de ligger i samme mesh. Skjerf og sekk har egne materialer fordi fargen kan byttes. Ikke målt på ekte iPhone.
