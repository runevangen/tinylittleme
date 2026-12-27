# Ytelse – logg (v2.483)

## 1. Kort dom
Grunnarbeidet er godt: skyggene er sparsomme, teksturene små, og jeg fant ingen lekkasje etter 20 runder i byggeskjermen. Men spillet er tyngre enn budsjettet sier. **Når målflasken er i bildet, tegnes nesten hele rommet to ganger, og Barnerommet ligger allerede langt over sitt eget tak uten at testen merker det.** Spillet tegner også for fullt når ingenting skjer, også bak åpne menyer. Første lasting er 1,6 MB i 342 filer. Det går fint på wifi, men er tregt på dårlig mobilnett.

**Karakter: 6 av 10.** Den gjelder bare det som kan måles uten telefon. Ekte bilder per sekund, varme og batteri er ikke bedømt.
- **+1:** fjern dobbelttegningen fra glasset, få Barnerommene under taket, og mål budsjettet i levende spill, også ved målet.
- **+2:** det over, og: roligere tegning i menyer og når alt står stille, spillet tåler at iPhone tar tilbake grafikkminnet, kvaliteten huskes mellom rom, og koden pakkes før utlegging.

**Antakelser om telefoner (ikke målt):** en nyere iPhone klarer trolig dette. En eldre iPhone og en rimelig Android er mest utsatt i Bad, Bad 2, Barnerom og Barnerom 2 nær målet, og i PRØV.

### Slik er tallene målt
| Merke | Metode | Sier IKKE noe om |
|---|---|---|
| **[S]** statisk | `renderer.info` i Chromium. Tegnekall og trekanter er like på alle maskiner for samme bilde og samme sideforhold | fps, varme, pris per piksel |
| **[C]** CPU | skripttid i Chromium her. «×4» og «×6» er Chromium sin CPU-bremse | Safari sin motor, telefonens grafikkbrikke. Bare en grov antydning |
| **[N]** nett | lokal HTTP/2-tjener med gzip og kunstig treghet. «4G» = 10 Mbit/s og 70 ms, «tregt 4G» = 1,6 Mbit/s og 170 ms | ekte mobilnett, GitHub Pages sin fart (adressen var sperret herfra), Safari |
| **[K]** kode | lest eller regnet ut fra koden | om det merkes i praksis |

Maskinen har ikke skjermkort. Tider for selve tegningen er derfor ikke brukt som bevis. Tegnekall ved målet er tatt etter at jeg flyttet Tiny dit fra kode, ikke ved å spille meg fram. Skyggepasset er ikke med i tegnekallene.

## 2. Funn

### YT-1 Målflasken dobler tegningen av rommet
- **Hvor:** alle brett. Målflasken og noen glass har `transmission` (ekte lysbrytning).
- **Gjorde:** telte tegnekall ved målet, med og uten glasset, samme kamera.
- **Så [S]:**

| Brett | Ved start | Ved målet | Ved målet uten glasset |
|---|---|---|---|
| Bad | 198 kall / 27 000 trekanter | **496 / 83 000** | 283 / 43 000 |
| Barnerom 2 | 347 / 48 000 | **649 / 94 000** | 359 / 48 000 |
| Hyllebroen | 140 / 13 000 | **240 / 19 000** | 141 / 10 000 |

- Med slikt glass i bildet tegner three.js først alt ugjennomsiktig til et eget bilde. Det bildet har full oppløsning og firedobbel kantutjevning. Utregnet øvre anslag på en iPhone 14 i Safari: rundt 60 MB ekstra grafikkminne [K].
- Målflasken telte med selv når den sto nesten helt i kanten av skjermen. I Bad var glass i synsfeltet i 32 av 200 tilfeldige retninger, i Hyllebroen i 16 av 200. Barnerom 2: 0 av 200, altså bare nær målet.
- **Betyr:** bildet kan bli tregere akkurat når spilleren når målet. Det kan også forklare fall i fps som ikke vises i dagens målinger.
- **Alvor:** skader. **Sikkerhet:** tegnekallene målt. Virkningen på fps er en antakelse.
- **Bilde:** `bilder/ytelse_flaske.jpg` (venstre nå: 237 kall, høyre uten lysbrytning: 143). Bare en del av flasken er synlig.
- **Forslag:** sett `transmission` til 0 på mobil og bruk vanlig gjennomsiktighet. Se på flasken på nært hold etterpå.

### YT-2 Rom over budsjett, men testen er grønn
- **Hvor:** Barnerom, Barnerom 2, Kjøkken 2.
- **Gjorde:** kjørte spillets eget måleverktøy (`tools/perf_rank.cjs`) og min egen måling.
- **Så [S]:** ved start, mot taket i `perf_budget.js`:

| Brett | Nå | Tak | Lagret måling som testen leser |
|---|---|---|---|
| Barnerom | **271 kall / 36 966 trekanter** | 152 / 20 100 | 138 / 18 588 |
| Barnerom 2 | **347 / 48 216** | 155 / 19 900 | 143 / 18 336 |
| Kjøkken 2 | **234 / 24 200** | 225 / 23 500 | 208 / 21 736 |

- Testen leser en gammel fil (`docs/ytelse_etter.json`), ikke spillet. Spillet selv skriver «OVER BUDSJETT: tegnekall 271 > 152» i loggen, men ingen blir varslet. Soverom, Gåterommet og Klatring har ikke noe tak.
- Målingen gjøres bare fra startplassen. De tyngste stedene er andre steder i rommet.
- **Betyr:** nye ting gjør rommene tyngre uten at noen ser det.
- **Alvor:** skader. **Sikkerhet:** målt med to metoder for Barnerom og Kjøkken 2. Barnerom 2 er bare målt med min.
- **Forslag:** la oppstartstesten åpne hvert rom, måle ved start og mål, og feile over taket. I Barnerom: se på gulvdetaljene (29 kall, 6 300 trekanter) først.

### YT-3 Det tegnes for fullt når ingenting skjer
- **Gjorde:** telte bilder og tegninger i fire sekunder i ulike skjermer.
- **Så [S]:** én full tegning for hvert eneste bilde i startmenyen (93 av 93), når Tiny står stille (99 av 99), med innstillingene åpne (85 av 85) og i en urørt byggeskjerm (241 av 241). Det finnes ingen grense på 30 bilder i sekundet [K].
- Startmenyen har i tillegg uskarp bakgrunn over 3D-bildet, og den må regnes ut på nytt når bildet under endrer seg [K].
- **Betyr:** unødvendig varme og batteribruk. Blir telefonen varm, setter den ned farten, og da hakker spillet senere i økta.
- **Alvor:** irriterer. **Sikkerhet:** målt. Virkningen på varme er en antakelse.
- **Forslag:** tegn sjelden eller ikke bak menyer, og gi valget «Spar batteri (30 bilder i sekundet)».

### YT-4 Rommet blir mørkt hvis iPhone tar tilbake grafikkminnet
- **Hvor:** prøvd i Hyllebroen. Kan skje når spillet har ligget i bakgrunnen eller minnet er knapt.
- **Gjorde:** tvang fram «grafikken tapt» og ga den tilbake.
- **Så:** mens den er borte: tom, mørk flate med knappene oppå, og ingen beskjed. Etterpå kommer rommet tilbake, men **for mørkt**. Med Lav profil er det nesten svart. Spillet har ingen kode for dette [K]. Miljølyset og skyggekartet lages trolig ikke på nytt.
- **Betyr:** spilleren tror spillet er ødelagt. Å laste siden på nytt hjelper.
- **Alvor:** stopper når det skjer. **Sikkerhet:** sett selv, men tapet var framtvunget. Hvor ofte det skjer på iPhone, vet jeg ikke.
- **Bilde:** `bilder/ytelse_for_tap.jpg`, `bilder/ytelse_tapt.jpg`, `bilder/ytelse_tilbake.jpg` (med Lav profil), `bilder/ytelse_tilbake2.jpg` (uten)
- **Forslag:** lagre, vis «Henter bildet tilbake …» og last siden på nytt av seg selv.

### YT-5 Hjelpen for trege telefoner kommer sent og glemmes i hvert rom
- **Gjorde:** kjørte spillets egne regler med konstant lav fart.
- **Så [K, regnet ut med spillets kode]:** ved 14–21 bilder i sekundet går oppløsningen ned etter 9, 18, 27, 36 og 45 sekunder. **Lav profil kommer først etter 54 sekunder.** Mellom 22 og 26 bilder i sekundet kommer den aldri. Hvert nytt rom laster siden på nytt, og ingenting av dette huskes. Da begynner det forfra på full oppløsning.
- **Betyr:** en treg telefon får omtrent et minutt med hakking i starten av hvert rom.
- **Alvor:** skader på eldre telefoner. **Sikkerhet:** lest og regnet ut.
- **Forslag:** husk siste oppløsning og Lav profil per telefon, og gå to trinn ned hvis farten er under 20.

### YT-6 Første lasting er stor, og hver ny versjon henter alt på nytt
- **Så [N]:** 339 moduler, 4,6 MB kode, **1,6 MB komprimert, 342 kall**. Importkjeden er fem ledd dyp, men 214 av modulene ligger i første ledd. Antall filer koster derfor mindre enn størrelsen.

| Nett | I dag: kode hentet / spillet klart | Forhåndshenting (`modulepreload`) | Pakket og forminsket (prøvd) |
|---|---|---|---|
| 4G | 2,5 s / 4,5 s | 2,1 s / 3,9 s | 1,7 s / 4,1 s |
| Tregt 4G | **11,0 s / 13,4 s** | 10,7 s / 12,6 s | **6,3 s / 8,3 s** |

- «Klart» er på denne maskinen og før shaderne er forberedt. Ett forsøk per rute, så forskjeller under et halvt sekund er usikre.
- Pakket kode er 1,0 MB i 7 kall. **Forhåndshenting hjelper nesten ikke.** Størrelsen er flaskehalsen.
- Alle filadresser får versjonsnummeret, så én liten endring gir 1,6 MB på nytt for alle. Etter at mellomlageret er gått ut, gir et nytt besøk 342 små spørsmål til tjeneren [N]. På GitHub Pages er det trolig etter ti minutter (antakelse).
- **Betyr:** nye spillere på dårlig nett kan gi opp på lasteskjermen.
- **Alvor:** irriterer. **Sikkerhet:** målt lokalt.
- **Forslag:** lag én pakket fil automatisk ved utlegging. Behold dagens filer for utvikling.

### YT-7 PRØV er det tyngste for prosessoren
- **Så [C]:** på denne maskinen brukte byggingen ca. 3 ms per bilde og hele spillet 5–6 ms. Med ×4-brems ble det minst 35–40 bilder på 50–99 ms i løpet av tre sekunder. Mest tid går til fysikken (`solveCon`, `substep`). Vanlig gange i Verksted brukte 4 ms (×4: 19, ×6: 30), Barnerom 2 brukte 7 ms (×4: 35, ×6: 51).
- Selve spillreglene er billige: under 0,6 ms per steg i alle 18 rom.
- **Betyr:** en god iPhone klarer det trolig. En rimelig Android kan hakke i øyeblikket som skal være gøyest.
- **Alvor:** irriterer. **Sikkerhet:** grov antydning.
- **Forslag:** la eieren måle PRØV på telefon før noe endres.

### YT-8 Lav profil lar noen dyre ting stå på
- **Så [S], Bad:** skyggekall 55 → 0, teksturer 10,5 → 3 MB, tegnekall 198 → 165. Støv, korn, gulvdetaljer og ekstra lysstyrke går av. **Alle seks lys regnes fortsatt**, fargefilteret over hele skjermen er på, og oppløsningen endres ikke når du slår den på selv.
- **Alvor:** pirk. **Sikkerhet:** målt og lest. Hva hver ting koster på telefon er ukjent.
- **Forslag:** skru av fargefilteret og sett oppløsningen til 1,5 i Lav profil.

## Forslag til ytelsesbudsjett (stående iPhone, dyreste sted i rommet)
| Mål | Tak | Nå |
|---|---|---|
| Tegnekall, hovedbildet | 250 (200 i nye rom) | 231–649 |
| Trekanter | 45 000 | 16 000–94 000 |
| Skyggekall | 60 | 28–68 |
| Teksturminne | 12 MB | 4–12,5 MB |
| Skripttid per bilde her, ×4 | 16 ms | 19–35 ms (Verksted og Barnerom 2) |
| Kode ved første lasting, komprimert | 1,0 MB | 1,6 MB |
| Minne etter 20 byggerunder | under +10 MB | +7 MB, flater ut |
| Nye shadere etter start | 0 | ikke målt av meg |
| Ekte iPhone | 30 i alle rom, helst 60, verste hakk under 100 ms | **ukjent** |

Takene er mine forslag, ikke kjente grenser for telefonene. Juster dem etter iPhone-testen.

## De fem tiltakene med størst virkning for arbeidet
1. **Glass uten ekte lysbrytning på mobil** (YT-1). Svært lite arbeid. Kutter 40–45 % av tegnekallene ved målet.
2. **Tegn mindre bak menyer og når alt står stille** (YT-3). Lite arbeid.
3. **Husk oppløsning og Lav profil mellom rom** (YT-5). Lite arbeid.
4. **Hent spillet pent tilbake når grafikken er tapt** (YT-4). Lite arbeid.
5. **Pakk koden ved utlegging** (YT-6). Middels arbeid. Kutter ca. 40 % av nedlastingen.

Rett etter disse: levende budsjettest og slanking av Barnerommene (YT-2). Den hindrer at gevinsten forsvinner igjen.

## Ti minutter på din egen iPhone
Før du starter: strømsparing av, lysstyrke midt på, telefonen ikke varm. Noter modell, iOS-versjon og batteriprosent.

| Tid | Gjør | Noter |
|---|---|---|
| 0–1 | Slå av wifi. Åpne spillet i en privat fane. | Sekunder til du kan trykke START |
| 1–2 | ⚙ → Test: slå på fps-visning. Velg Nivå 2 Barnerom i ⚙ → Spill → Brett. Gå rundt i 30 s. | Laveste tall, og om «×» vises (senket oppløsning) |
| 2–4 | ⚙ → Admin → FPS-RUNDE. Stå stille til kortet kommer (ca. 75 s). | Skjermbilde av kortet |
| 4–5½ | Byggeskolen, sted 1: legg to staver over gapet og trykk PRØV to ganger. | Hakker det når Tiny går eller broen ryker? |
| 5½–7 | Hyllebroen: legg to staver over gapet og gå til målflasken. Snu kameraet mot og fra flasken. | Fps med og uten flasken i bildet |
| 7–8 | Gå til en annen app i 45 s, åpne to tunge nettsider, og kom tilbake. | Er rommet likt, mørkere, eller startet siden på nytt? |
| 8–9½ | Nivå 1 Bad: gå rundt. | Fps nå mot i starten. Er telefonen varm? |
| 9½–10 | Trykk ⚑ og send rapporten. | Batteriprosent |

**Tolkning:** stiger fps mye ved lav oppløsning i FPS-RUNDE, er grafikkbrikken flaskehalsen (YT-1, YT-8). Hvis ikke, er det tegnekall eller prosessor (YT-2, YT-7). Faller fps når flasken kommer i bildet, er YT-1 bekreftet. Ti minutter er for kort til å si noe sikkert om batteri.

## 3. Det som er bra
- **Ingen lekkasje funnet [S]:** etter 20 åpninger av byggeskjermen, åtte PRØV, ti omstarter og ti minutter spilletid var geometrier, teksturer og shadere uendret, både i Hyllebroen og Byggeskolen. Minnet gikk fra 17 til 23 MB og flatet ut. Bytte av rom laster siden på nytt, så ingenting hoper seg opp der.
- **Skyggene er smarte:** kartet tegnes bare hvert tredje bilde når alt står stille.
- **Teksturene er små:** 4–12,5 MB per rom.
- **Byggeskjermen åpner raskt:** 25 ms første gang, 3 ms andre gang [C].
- **Skjult side:** lyden stopper og fremgangen lagres [K]. Ingen nettkall på 20 s med simulert skjult side.
- **Spillet måler seg selv:** FPS-RUNDE og ⚑-rapporten er akkurat det som trengs for å få svar fra ekte telefoner.

## 4. Spørsmål til eieren
1. Hvilken iPhone har du, og hva er den eldste telefonen spillet skal virke på?
2. Er 30 jevne bilder i sekundet godt nok hvis telefonen holder seg kjøligere?
3. Er ekte lysbrytning i flasken viktig for deg, eller holder vanlig gjennomsiktig glass?
4. Er det greit at utleggingen får et pakketrinn, når filene du jobber med er som før?

## 5. Hva jeg ikke fikk prøvd
- Ekte iPhone, Safari og Android: fps, varme, batteri, lyd og grense for minne.
- GitHub Pages: adressen var sperret, så mellomlager og fart der er antatt.
- Lasting med bremset prosessor: bremsen så ikke ut til å virke under lasting, så de tallene er forkastet.
- Ekte skjult fane: bare simulert.
- 3D-filmen, sjefkamp og flom ble ikke målt hver for seg.
- Måleskriptene ligger i `steg_ytelse/`.
