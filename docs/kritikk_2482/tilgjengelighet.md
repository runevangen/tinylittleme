# Logg fra kritiker «tilgjengelighet» (v2.483, kopien i `spill2/`)

## 1. Kort dom
**Karakter: 5 av 10.**

Spillet er snillere enn de fleste mot folk som trenger ro og hjelp: du kan slippe alt midt i en klatring uten å falle med en gang, det finnes PAUSE og SAKTE i broprøven, og nesten all tekst har god kontrast. Men ingenting av dette er samlet eller lett å finne. Søk på «fargeblind», «kontrast», «redusert», «kvalm» eller «risting» i ⚙ gir ingen treff. Tre grupper får et klart dårligere spill som standard: rødgrønn-fargeblinde ser ikke varselet før broen ryker, folk som blir kvalme får full kamerasving selv når telefonen ber om mindre bevegelse, og den som bare kan bruke én finger om gangen, kan i praksis ikke hoppe framover selv.

- **For +1 (6):** følg telefonens «Reduser bevegelse», og gi broens varsel et tegn i tillegg til rød farge.
- **For +2 (7):** også en samlet gruppe «Tilgjengelighet» i ⚙ med større tekst, speilvendte knapper og et hopp som virker med én finger.

**Slik prøvde jeg:** 18 kjøringer (to av dem mislyktes) på stående iPhone 14 (390 × 664): meny, Badet, Kjøkkenet, ⚙, lab1, lab5 og lab16. Ekte trykk og drag i menyer og byggeskjerm. Hopp ble målt med ekte finger på stikka og sendte knappetrykk; gange og klatring delvis med verktøyets stikke. Lab5 og lab16 åpnet jeg ved å merke stedene som bestått fra kode. Fargeblindhet er regnet ut på skjermbildene med en vanlig modell (Machado 2009, full styrke). Det er en simulering, ikke en prøve med mennesker.

## 2. Funn

### TILG-1 · Varselet før broen ryker finnes bare som rød farge på oransje tre
- **Hvor:** PRØV i byggeskjermen, 3D-filmen (sett på lab16).
- **Gjorde:** bygde en for svak trebro, tok bilde hvert 0,1 sekund og simulerte fargeblindhet.
- **Så:** planken går fra oransje til rød i under ett sekund, og så ryker den. Målt fargeforskjell på samme type planke: 13 for vanlig syn, 5 for protanopi og **1 for deuteranopi** (rundt 1 regnes som usynlig). Lysforskjellen er bare 1,00–1,20 til 1. Det er i tillegg lite for vanlig syn: 1,06.
- **Betyr:** omtrent én av tolv gutter og menn har svakt rødgrønt syn. Ved de sterke formene er varselet borte. Bøyen i planken er det eneste sporet, og den er der også når broen holder.
- **Alvor:** skader. **Sikkerhet:** sett selv; at det bare er farge, er også lest i koden (`glowK` i `build_strain_logic.js`). Sprekkene og flisene som sa det samme med form, ble slått av i v2.431 og kan bare slås på i Admin. Broen knirker også, men mange spiller uten lyd.
- **Bilde:** `tilgjengelighet_cvd_glod.png`, `tilgjengelighet_ark3.png`
- **Forslag:** vis et lite «!» ved den mest utsatte staven, eller gjør staven tydelig mørkere samtidig som den blir rød.

### TILG-2 · «Reduser bevegelse» på telefonen blir ikke fulgt i selve spillet
- **Hvor:** Kjøkkenet, start av nivå og vanlig gange.
- **Gjorde:** startet nivået to ganger, uten og med «reduser bevegelse» i nettleseren, og målte kameraets vei.
- **Så:** helt likt: kameraet stuper 57 enheter, fra 45 til 6 i høyde, på rundt tre sekunder. Tiny er omtrent én enhet høy. Når Tiny går mot deg, svinger bildet en halv omgang, målt til rundt 200 grader i sekundet på det raskeste. Når hun går til siden, rundt 60.
- Med fire brytere av (sveip ved nivåstart, «går mot deg», «går til siden», gyro) ble dreiningen **0 grader** og sveipet borte. Løsningen finnes altså, men ligger i to ulike grupper blant 177 valg, og ingen ord som «kvalm» eller «redusert» finner den.
- **Betyr:** den som blir kvalm, har ofte alt sagt fra i telefonen. Spillet hører ikke, og standardvalget er det mest urolige.
- **Alvor:** skader. **Sikkerhet:** sett og målt selv. I koden brukes signalet bare i dukkehuset og på én knapp (Mine broer).
- **Forslag:** står «Reduser bevegelse» på, sett de fire bryterne av ved første start, og lag én bryter «Rolig bilde» som gjør det samme.

### TILG-3 · Med én finger om gangen går hoppet nesten rett opp
- **Hvor:** alle brett, målt på Kjøkkenet.
- **Gjorde:** løp og trykket HOPP mens stikka var nede (to fingre). Så: løp, slapp stikka, trykket HOPP 0,15 sekunder senere (én finger).
- **Så:** hoppet ble **3,6 enheter langt med to fingre og 0,5 med én**. Høyden er lik. Tiny stopper nesten med en gang du slipper.
- «Kanthjelp», som hopper av seg selv når du løper mot et gap, står på som standard og hjelper her. Den hopper ikke opp på ting for deg. Styringsmåten «Én tommel» samler stikke og kamera, men løser ikke hoppet, så navnet lover for mye.
- **Betyr:** folk som holder telefonen i én hånd, har én brukbar hånd eller skjelver, må be om hjelp eller gi opp hopp opp på kanter litt borte.
- **Alvor:** skader. **Sikkerhet:** lengden er sett og målt selv; Kanthjelp er lest i koden, ikke målt.
- **Forslag:** la Tiny beholde fart og retning i omtrent 0,4 sekunder etter at stikka slippes, så HOPP rekker å bli et langt hopp.

### TILG-4 · Liten tekst, og ingen måte å gjøre den større på
- **Hvor:** hele spillet, verst i byggeskjermen.
- **Så:** 10 px på «Trapp» på neste-knappen, 11 på TRE / STÅL / TAU, 11 på MÅL OVER, 11,5 på merkene og «BESTE» på resultatkortet, 12 på oppgavelinja øverst (som også står med store bokstaver) og på forklaringen under PRØV. Siden låser zoom, og målene er faste, så telefonens tekststørrelse når ikke inn. ⚙ har «Knappestørrelse» og «Toppbånd: størrelse», men ikke tekststørrelse.
- **Betyr:** telefonen holdes på en armlengdes avstand, og barn og folk over 45 strever med 10–12 px. Oppgavelinja er det du trenger oftest. Store bokstaver over to linjer er tyngre å lese for folk med dysleksi.
- **Alvor:** skader. **Sikkerhet:** størrelser målt selv; at iPhones store tekst ikke virker, er lest ut av koden, ikke prøvd på telefon.
- **Bilde:** `tilgjengelighet_ark1.png`, `tilgjengelighet_ark2.png`
- **Forslag:** minst 13 px overalt, vanlige bokstaver i oppgavelinja, og et valg «Tekst: vanlig / stor».

### TILG-5 · Knappene kan ikke byttes til venstre hånd
- **Hvor:** alle brett og byggeskjermen.
- **Gjorde:** så etter valget i ⚙ og søkte på «venstre» og «hånd».
- **Så:** «venstre» gir bare minikartet, «hånd» gir «håndkle». Stikka ligger fast nede til venstre, TA / HOPP / GREP til høyre, i en stabel over 260 px høy. «Flytende stikke» finnes (av som standard), men bytter ikke side.
- **Betyr:** for venstrehendte er det mest uvant. For den som har dårlig kraft eller presisjon i høyre hånd, er det viktigere: høyre tommel må treffe tre knapper mens venstre bare holder.
- **Alvor:** irriterer mange, skader noen. **Sikkerhet:** sett selv.
- **Forslag:** en bryter «Bytt side på stikke og knapper».

### TILG-6 · Du må dra for å bygge; to trykk gjør ingenting
- **Hvor:** byggeskjermen, lab1.
- **Gjorde:** trykket på festet til venstre, så på festet til høyre, så på midten, og tilbake. Seks trykk.
- **Så:** ingen stav, og ingen beskjed som sa hvorfor. Beskjeden som skal hjelpe («Trykk her for å fortsette med en stav …»), la seg bak (i), søppelbøtta og tannhjulet.
- **Demper det:** draget er romslig. Fingeren kan bomme rundt 24 px i begge ender og staven kommer riktig; ved rundt 32 px kom den ikke. TREKANT og MALER bygger med trykk.
- **Betyr:** å holde fingeren nede og flytte den er vanskeligere enn to trykk for folk med skjelving, stive fingre eller lange negler, og for små barn.
- **Alvor:** irriterer. **Sikkerhet:** sett selv, prøvd to ganger.
- **Bilde:** `tilgjengelighet_ark5.png`
- **Forslag:** når et punkt er valgt, la neste trykk på et annet punkt lage staven.

### TILG-7 · Teksten under PRØV rekker ikke å bli lest mens du ser på broen
- **Hvor:** PRØV, lab1 og lab16.
- **Så:** «PRØV: broen prøves flere ganger …» er på rundt 20 ord og står i 4,3 sekunder. Så kommer 21 nye ord med 12 px i 4,5 sekunder, og så en ny melding i 3. På lab16 røk broen etter 3 sekunder, mens den første teksten fortsatt sto. Vanlige småbeskjeder i rommene er satt til 1,7 sekunder uansett lengde (lest i koden).
- **Betyr:** et barn på 8–9 år leser omtrent halvannet til to ord i sekundet. De må velge mellom teksten og broen, akkurat når noe skjer. PAUSE hjelper bare den som rekker å trykke.
- **Alvor:** irriterer. **Sikkerhet:** tider målt i spilletid, ±0,25 s. Lesefarten er et vanlig anslag, ikke målt her.
- **Forslag:** høyst åtte ord under PRØV, og la visningstiden følge antall ord.

### TILG-8 · Resultatfargene grønn og gul er vanskelige å skille
- **Hvor:** fargene på stavene etter PRØV, og kreftene under klatring.
- **Så:** grønn mot gul går ned fra 30 til 14–19 i fargeforskjell ved rødgrønn fargeblindhet, og grønn mot oransje fra 52 til 10–12. Med protanopi ser grønn stav og gul stav nesten like ut på lab16-bildet. Ved blå-gul fargeblindhet (tritanopi) er alle fargene greie å skille. **Rødt virker godt:** det er mye mørkere og har hvit stiplet strek og ✕.
- Kreftene under klatring går også fra grønn til oransje, men der sier lengden på linja det samme.
- **Alvor:** pirk til irriterer. **Sikkerhet:** sett selv og målt på fargene i koden.
- **Bilde:** `tilgjengelighet_cvd_resultat.png`
- **Forslag:** skriv prosenten ved staven med mest last, så trenger ingen å lese fargen.

### TILG-9 · Kontrast: bra nesten overalt, med noen få hull
- **Gjorde:** målte teksten mot de ekte bildepunktene bak på 15 skjermbilder. Kravet er 4,5 til 1 for vanlig tekst og 3 til 1 for stor.
- **Under kravet:** «Trapp» på neste-knappen under PRØV 2,9–3,0 (knappen er nedtonet da, så det teller lite), ⚑ 3,3, stjernene i ⚙ 2,1–3,2, og versjonsnummeret i byggeskjermen 1,35. De skumle er stjernene i ⚙; resten er pynt eller testverktøy.
- **Ikke målt:** tekst tegnet rett i byggebildet, for eksempel «VEI: lasten skal over her».
- **Alvor:** pirk. **Sikkerhet:** målt selv.
- **Forslag:** mørkere gul på stjernene i ⚙.

## De fem billigste forbedringene
| | Hva | Hvem det hjelper | Omfang (anslag) |
|---|---|---|---|
| 1 | Følg telefonens «Reduser bevegelse»: slå av fire brytere som alt finnes, ved første start | Folk som blir kvalme, har migrene eller svimmelhet | Svært lite |
| 2 | «!» ved staven som er nær å ryke, og prosent på den verste etterpå | Rødgrønn-fargeblinde, alle i sollys | Lite |
| 3 | Minst 13 px tekst, og vanlige bokstaver i oppgavelinja | Barn, dyslektikere, eldre, svaksynte | Lite, men sjekk plassen på 360 px |
| 4 | Tiny beholder farten litt etter at stikka slippes | Folk som spiller med én hånd eller én finger | Lite i kode, men må prøves på alle hopp |
| 5 | «Bytt side på stikke og knapper» i ⚙ | Venstrehendte, folk med svak høyre hånd | Lite til middels (også liggende skjerm) |

Samle dem gjerne i én gruppe, «Tilgjengelighet», øverst i ⚙, og la søket kjenne ordene «fargeblind», «kvalm», «tekst» og «venstrehendt».

## Hva er standard, og hva må slås på
| Standard | Må slås på eller av i ⚙ | Finnes ikke |
|---|---|---|
| Kanthjelp (hopp over gap), rolig brofilm uten klipp, hjelp på nivå Medium, SAKTE og PAUSE i PRØV | Større knapper (opptil 130 %), flytende stikke, lavere gangfart, av med sveip og kamerasving, av med gyro, av med vann, veps og sjef, Nybegynner, engelsk | Tekststørrelse, bytte av side, fargevalg, høy kontrast, samlet ro-bryter |

Gyro er på som standard med Rolig kamera, men iPhone skal spørre om lov først (lest i koden).

## 3. Det som er bra
1. **Du slipper å holde GREP når du klatrer.** Et kort trykk, så stikka. Da jeg slapp alt, hang Tiny i minst 14 sekunder og hadde fortsatt 3,9 av 10 krefter igjen. Det er bedre enn i mange store spill.
2. **Farge er sjelden alene ellers.** Bestått / Ikke bestått står med ord, ✕ viser bruddet, sterkt belastede staver har stiplet strek, låste steder har hengelås, og mål har pil og tekst.
3. **Romslige drag i byggeskjermen,** og ANGRE er alltid der.
4. **Store knapper i spillet:** 76–88 px, og PRØV er 96 × 56. Kravet i retningslinjene er 44.
5. **SAKTE, PAUSE og STOPP som vanlige knapper** i tillegg til å holde på siden av skjermen.
6. **Lyd er ikke nødvendig der jeg spilte.** Målene, hintene og resultatene står som tekst. Jeg fant ikke noe som bare var lyd, men har ikke spilt alle rom.
7. **Ingen blinking eller lysglimt sett,** og ingen funnet i koden. Raskest er linja for krefter, som pulserer omtrent 1,4 ganger i sekundet når den er nesten tom (grensen for farlig blinking er tre).

## 4. Spørsmål til eieren
1. Er rød glød uten sprekker viktig for deg også hvis fargeblinde mister varselet? Kan et lite tegn ved staven være greit?
2. Skal nye spillere få det roligste kameraet, og de som vil ha fart slå på svingene? Eller bare de som har «Reduser bevegelse»?
3. Hvem er spillet til: barn som så vidt leser, eller voksne? Det avgjør hvor kort teksten må være.
4. Skal hele spillet kunne fullføres med én tommel? I så fall er TILG-3 viktigere enn alt annet her.

## 5. Hva jeg ikke fikk prøvd
- Ekte personer med nedsatt syn, hørsel eller motorikk, og en ekte iPhone (Reduser bevegelse, stor tekst, spørsmålet om gyro).
- Lyd, vibrasjon og følt fart. Kameratallene er regnet ut i spilletid med spillets egen tegneløkke, bilde for bilde.
- VoiceOver. En skjermleser kan uansett ikke spille 3D-rommene; menyknappene har for det meste navn, men `(i)` i byggeskjermen mangler navn.
- Liggende skjerm, sjefen, vepsen, stigende vann og kast. Om alle hopp kan klares med bare Kanthjelp, vet jeg ikke.
- Alle ni rom. Funnene om rom bygger på Badet og Kjøkkenet.
