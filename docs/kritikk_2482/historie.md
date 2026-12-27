# Kritiker: historie (tiny little me v2.482)

Prøvd som iPhone 14 stående, norsk, standard vanskelighet, ca. 25 kjøringer. Bildene ligger i `krit/`.
**Jeg har hoppet over klatringen:** Tiny er flyttet med `window.__game`, og delmålene er krysset av i koden, for å se midten, målet, seiersskjermen og Dukkehuset i alle ni nivåer. Før avslutningen la jeg inn ferdige resultater for nivå 1–8. Teksten og bildene er ekte, tallene (tid, smuler) er ikke det.

## 1. Kort dom
**Karakter: 4 av 10.** Rommene, figuren i spillet og lyset i nivå 4–6 har mye sjarm. Men historien er en beskjed om hvor flasken står, gjentatt ni ganger. Spilleren får aldri vite hvorfor Tiny er liten, hvorfor motgiften ikke virker de åtte første gangene, eller hvem som flytter på ting. Slutten forteller at Tiny vokser, men viser det ikke, og rett etterpå er Dukkehuset mørkt igjen. Det beste råstoffet finnes alt: forhistorien «Leggetid», huset med flasken på loftet, og kveld og natt i nivå 4–5. Det er bare ikke satt sammen.

- **+1:** Ett kort før nivå 1 som sier hvorfor Tiny er liten, én regel som forklarer ni flasker, og Tiny med samme klær i logoen som i spillet.
- **+2:** I tillegg: en slutt der man *ser* Tiny vokse på badet der det begynte, huset blir stående opplyst, og et svar på hvem som flyttet på alt.

## 2. Nivå for nivå
Brettene i historien er `bad`, `barnerom`, `kjokken`, `bad2`, `barnerom2`, `kjokken2`, `leke`, `stue`, `verksted` (nivå 1–9). `soverom`, `gaate` og `poc` er ekstra- og prøverom uten nivånummer, uten historiekort og uten plass i Dukkehuset. Skalaen er i orden i alle ni: Tiny er omtrent 5 cm mot rom på ca. 2,4 m. Årstiden er den samme overalt (lys himmel og grønt ute), og teksten sier ikke noe imot det.

| Nivå | Teksten sier | Det jeg så | Stemmer det? |
|---|---|---|---|
| 1 Badet | Du er bare noen centimeter høy. Motgiften står på toppen av medisinskapet. | Dagslys, blå fliser. Flasken står på medisinskapet. | Stedet stemmer. Årsaken mangler. Hjelpekortet sier «**Ny** vei», «ligger **nå**», som om noe har skjedd før (HIST-7). |
| 2 Barnerommet | Leker er blitt til fjell. Flasken står langt oppe. | Dagslys, leker, brogap over lekebøtta. Flasken på klesskapet. | Ja. Godt bilde i teksten. Broen nevnes ikke. |
| 3 Kjøkkenet | Her bor maurene. | Dagslys. Flasken på kjøleskapet. | Delvis. Kortet sier ikke hva du skal. Maur finnes allerede på nivå 1 og 2. |
| 4 Badet igjen | **Noen** har flyttet på alt. Samme bad, helt ny vei. | Kveld, korallrøde fliser, nytt teppe. Flasken på dusjhylla. | Ja, og den beste kroken i spillet. Men «noen» får aldri et svar, og kvelden nevnes ikke. |
| 5 Barnerommet igjen | Rommet er ryddet om, og vokterne er våkne. | **Natt**. Tiny går med hjelmlykt. Leketog på skinner. Flasken på siste hylle. | Teksten overser det viktigste man ser: at det er natt. |
| 6 Kjøkkenet igjen | Motgiften står helt oppe på kjøleskapet. Hold pusten! | Skumring, lys som skal slå seg av og på (lest). Flasken på samme kjøleskap som på nivå 3. Sjefsmaur. | Stedet stemmer, men er ingen nyhet. Tiden går bakover: natt → skumring. Sjefen nevnes ikke. |
| 7 Lekerommet | Legoplater og tinnsoldater. Motgiften øverst, «men det er enda mer å komme». | Fullt dagslys, klosser. Flasken på toppen av klossetrappa. | Ja, men siste setning sier rett ut at denne flasken ikke teller. |
| 8 Stuen | Sofaen er et fjell og teppet en hel verden. | Lyst og varmt. Flasken i bokhylla. | Ja. Beste tekst. |
| 9 Verkstedet | Siste rom. Oljen er glatt. Motgiften øverst på hylla. | Grå betong i dagslys. Flasken på en grønn kasse på hylla. | Ja. Men ingenting sier at det er finalen, utenom «siste rom». |
| Slutt | Motgiften virker. Du vokser … | Et kort med samme lille figur, konfetti og tall. | Nei: ingenting vokser på skjermen. |

Bilder: [historie_ark_bad.jpg](bilder/historie_ark_bad.jpg), `_barnerom`, `_kjokken`, `_bad2`, `_barnerom2`, `_kjokken2`, `_leke`, `_stue`, `_verksted` (hver: kort, start, midt, mål, seier, Dukkehuset) og [historie_ark_slutt3.jpg](bilder/historie_ark_slutt3.jpg).

## 3. Funn

### HIST-1 Ni flasker motgift, og ingen forklaring
- **Hvor:** alle historiekort, seiersskjermene, Dukkehuset.
- **Gjorde / så:** Gikk til flasken på alle ni nivåer. Etter hver flaske står det bare «Nivå N klart!» med tid, maur og poeng, og så er det en ny flaske i neste rom. På nivå 9 står det «Du fant motgiften i alle 9 rom», og først da virker den. Replikken ved hvert mål er «Motgiften! Endelig!» (lest i `voice.js`; den ligger bak seiersskjermen). `CONCEPT.md` har svaret: «Motgiften ligger i biter, en på toppen av hvert rom», men det er aldri sagt i spillet.
- **Hvorfor:** Den første seieren føles som juks: du fant motgiften, men er fortsatt liten.
- **Alvor:** skader. **Sikkerhet:** sett selv (replikken lest).
- **Bilde:** [historie_ark_bad.jpg](bilder/historie_ark_bad.jpg), [historie_ark_slutt3.jpg](bilder/historie_ark_slutt3.jpg)
- **Forslag:** Si at hver flaske bare har én dråpe, og fyll flasken på loftet i Dukkehuset litt for hvert rom.

### HIST-2 Spillet sier aldri hvorfor Tiny er liten
- **Hvor:** menyen og nivå 1.
- **Så:** Menyen sier «Du er noen få centimeter høy». Nivå 1 gjentar det. Forhistorien («IKKE ta denne», speilbildet som blunker for sent) finnes bare i dokumentet og filmen.
- **Hvorfor:** Uten årsak er det ikke noe å angre på, lure på eller vinne tilbake. Ordet «motgift» henger også i lufta: ingen har fortalt om noen gift.
- **Alvor:** skader. **Sikkerhet:** sett selv.
- **Bilde:** [historie_meny.jpg](bilder/historie_meny.jpg), [historie_bad_1kort.jpg](bilder/historie_bad_1kort.jpg)
- **Forslag:** Tre korte bilder før nivå 1: flasken med lappen «IKKE ta denne.», «Bare én.», «Å nei.».

### HIST-3 Slutten forteller, men viser ikke, og huset slukner etterpå
- **Hvor:** etter nivå 9.
- **Gjorde / så:** Trykket SE AVSLUTNINGEN. Et kort med den samme lille figuren og teksten «Du vokser forbi oljeflekken, verktøykassa og benken». Ingenting vokser. Etter TIL MENYEN sier menyen igjen «Du er noen få centimeter høy», og Dukkehuset viser «**0 av 9 rom lyser**», rett etter «Hele huset lyser!». Medaljene blir stående.
- **Hvorfor:** Det er her spillerens arbeid skal lønne seg. I stedet blir det visket ut i samme trykk. Slutten foregår også i verkstedet, ikke på badet der den burde svare på starten.
- **Alvor:** skader. **Sikkerhet:** sett selv (med ferdige resultater lagt inn for nivå 1–8).
- **Bilde:** [historie_ark_slutt3.jpg](bilder/historie_ark_slutt3.jpg), [historie_etter_avslutning_mer.jpg](bilder/historie_etter_avslutning_mer.jpg)
- **Forslag:** Vis Tiny vokse foran speilet på badet, la huset stå opplyst til spilleren selv velger Nytt spill, og bytt menyteksten etter seier.

### HIST-4 Tiny i logoen er en annen enn Tiny i spillet
- **Hvor:** logo, lasteskjerm og ikon mot spill, kort og Dukkehuset.
- **Så:** Logo og ikon: blå genser, gult skjerf, brunt hår, ingen hjelm. Spill, kort og hus: oransje jakke, blågrønt skjerf, gul hjelm med lykt. De to vises etter hverandre i løpet av ett trykk.
- **Hvorfor:** Ikonet er det folk skal kjenne igjen. Den gule hjelmen er det tydeligste kjennetegnet, og den mangler.
- **Alvor:** irriterer (skader hvis spillet gis ut slik). **Sikkerhet:** sett selv.
- **Bilde:** [historie_ikonfigur.jpg](bilder/historie_ikonfigur.jpg) mot [historie_zoom_flagg.jpg](bilder/historie_zoom_flagg.jpg)
- **Forslag:** Tegn figuren i logoen med hjelm, oransje jakke og blågrønt skjerf.

### HIST-5 Kveld og natt finnes, men teksten nevner dem ikke, og rekkefølgen er feil
- **Hvor:** nivå 4, 5, 6 og 7.
- **Så:** Dag, dag, dag, kveld, natt, **skumring**, dag, dag, dag. Ingen av kortene nevner dette. Forhistorien foregår tirsdag kl. 21.47, men nivå 1 har full dag. Musikken er den samme dag og natt (lest i `music.js`: valgt etter romnavn).
- **Hvorfor:** Natta i nivå 5 er det mest stemningsfulle øyeblikket i spillet, og spilleren får ingen grunn til det. En reise gjennom ett døgn ville gitt en rød tråd nesten gratis.
- **Alvor:** irriterer. **Sikkerhet:** sett selv (musikk og klokkeslett lest).
- **Bilde:** [historie_ark_bad2.jpg](bilder/historie_ark_bad2.jpg), [historie_ark_barnerom2.jpg](bilder/historie_ark_barnerom2.jpg), [historie_ark_kjokken2.jpg](bilder/historie_ark_kjokken2.jpg)
- **Forslag:** Kall nivå 6 morgengry, og nevn tiden på kortene («Lyset er slukket. Tenn hjelmlykta.»).

### HIST-6 «Noen har flyttet på alt», men hvem?
- **Hvor:** nivå 4 (kortet) og nivå 5 («Motgiften er flyttet»).
- **Så:** To ganger antydes det at noen er i huset. Det nevnes aldri igjen, heller ikke i slutten.
- **Hvorfor:** Det er den eneste spenningen i historien, og den slippes. Rommene som kommer igjen virker da som gjenbruk.
- **Alvor:** irriterer. **Sikkerhet:** sett selv (nivå 4), lest i brettet (nivå 5).
- **Bilde:** [historie_bad2_1kort.jpg](bilder/historie_bad2_1kort.jpg)
- **Forslag:** La spilleren få svaret på nivå 9 eller i slutten, for eksempel speilbildet fra forhistorien, eller familien som rydder og leter.

### HIST-7 Tekster som ikke passer med brettet slik det er nå
- **Hvor og hva:**
  1. **Nivå 1**, på kurven ved knaggene: «**Ny vei** til motgiften. Motgiften ligger **nå** på toppen av medisinskapet.» Det er det første rommet, så ingenting er nytt. *Sett selv.*
  2. **Nivå 7**, starthint: «BYGG-knappen gir en **snarvei**.» På standard er broen eneste vei; det sier brettet selv («for langt å hoppe») og `buildreq_logic.js`. *Lest i koden.*
  3. **Nivå 8**, hint ved gapet: «… eller ta **den lange veien rundt**.» Den veien finnes bare på Ekspert. *Lest i koden; hintet dukket ikke opp da jeg sto der.*
- **Hvorfor:** Nr. 2 og 3 kan sende spilleren på leting etter en vei som ikke finnes.
- **Alvor:** irriterer. **Bilde:** [historie_bad_kurvtekst.jpg](bilder/historie_bad_kurvtekst.jpg)
- **Forslag:** Skriv om de tre tekstene til dagens brett.

### HIST-8 Broene har ingen grunn i historien, og robotens oppdrag vises ikke
- **Hvor:** nivå 2–9 og Byggeskolen.
- **Gjorde / så:** I nivåene er grunnen bare «gapet er for langt» og «her mangler det en bro». Hvem som har laget brostumpene, sies ikke. I Byggeskolen sted 1 er det skrevet små oppdrag («Roboten skal levere en pakke på den andre siden»), men teksten sto ikke på skjermen da jeg åpnet stedet, trykket «i», la inn en bro eller trykket PRØV. Roboten står dessuten **allerede på den andre siden**, og det er Tiny som går over.
- **Hvorfor:** Bygging er halve spillet, men føles som et eget spill.
- **Alvor:** irriterer. **Sikkerhet:** sett selv på sted 1; de andre stedene er lest. Jeg så ikke seiersteksten.
- **Bilde:** [historie_ark_robot.jpg](bilder/historie_ark_robot.jpg), [historie_leke_bygg.jpg](bilder/historie_leke_bygg.jpg)
- **Forslag:** Vis oppdraget som én linje når stedet åpnes, skriv det om til «Roboten venter på en pakke. Bær den over!», og møt den samme roboten i nivåene.

### HIST-9 Merkenavn som tilhører andre
- **Hvor:**
  - «**Lego**»: kortet på nivå 7 («Gulv og tak er legoplater»), starthintet på nivå 7, og byggedelen «Legokloss». På engelsk «Lego plates» og «Lego bricks».
  - «**Mario**», «**PUBG**» og «**Prince**»: valgene for styringsstil og oppsett i ⚙.
- **Hvorfor:** Greit i en prøveversjon, men en unødig risiko hvis spillet gis ut, også gratis. Lego-navnet er i tillegg brukt i selve historien.
- **Alvor:** skader ved utgivelse. **Sikkerhet:** nivå 7-kortet sett selv. ⚙-navnene lest ut av valglistene mens spillet kjørte (de synes ikke på bildet). Resten lest i koden. Dette er ikke juridisk råd.
- **Bilde:** [historie_leke_1kort.jpg](bilder/historie_leke_1kort.jpg)
- **Forslag:** «byggeklosser» og «knotteplater», og kall styringen «Kameraet følger etter», «Kamera styrer» og «Tung og presis».

### HIST-10 Figuren har for mange navn, og er «han» noen steder
- **Hvor:** hele spillet.
- **Så:** «Du» og «lille deg» i historien, «figuren» i menyen for tilbehør, «Testfiguren» og «tiny» (liten t) i bygging, «roboten» i oppdragene. Spilleren blir aldri fortalt at figuren heter Tiny. Historiekortene er kjønnsnøytrale, men NYTT-listen og hjelpetekstene i ⚙ skriver «han», «ham», «he» og «his».
- **Alvor:** irriterer. **Sikkerhet:** sett selv (kortene og «kommer tiny igjen»), resten lest.
- **Bilde:** [historie_robot_gaar.jpg](bilder/historie_robot_gaar.jpg)
- **Forslag:** Bruk «du» i historien og «Tiny» (stor T, uten han/hun) ellers.

### HIST-11 Seiersskjermen er et regneark
- **Hvor:** alle ni nivåer.
- **Så:** Tid, maur, smuler, poeng, delmål, to linjer med «Mangler:», merke og «Prøv Ekspert». Ikke ett ord fra historien. Samme skjerm blander også «Nivå 1 klart!», «1 av 9 brett» og «NESTE BRETT».
- **Hvorfor:** Det første spilleren får etter en lang klatring, er hva som mangler. Følelsen av å ha funnet motgiften blir borte.
- **Alvor:** irriterer. **Sikkerhet:** sett selv. **Bilde:** [historie_barnerom_6seier.jpg](bilder/historie_barnerom_6seier.jpg)
- **Forslag:** Én setning øverst («Én dråpe til. Du kjenner det kile i tærne.») og bruk ett ord: nivå.

### HIST-12 Startflagget ligner Vietnams flagg
- **Hvor:** alle startsteder.
- **Så:** Rødt flagg med én gul stjerne midt på. Det har grå kant, men på en mobil ser det ut som Vietnams flagg.
- **Alvor:** pirk, men lurt å endre før utgivelse. **Sikkerhet:** sett selv. **Bilde:** [historie_zoom_flagg.jpg](bilder/historie_zoom_flagg.jpg)
- **Forslag:** Bytt stjernen med en «t» i hvitt, som i logoen.

## 4. Det som er bra (ikke ødelegg det)
1. **Dukkehuset.** Rommene tennes ett for ett, og Tiny går til neste rom. Det er det sterkeste fortellergrepet i spillet, og flasken på loftet er et ferdig løfte om en finale.
2. **Natta på nivå 5.** Hjelmlykta lyser opp gulvet, vinduet er blått, og leketøyene får lange skygger. Rommet føles som et nytt sted.
3. **Figuren i spillet.** Gul hjelm, oransje jakke og sekk er lett å kjenne igjen, også som liten tegning på kortene.
4. **De beste setningene:** «Leker er blitt til fjell», «Sofaen er et fjell og teppet en hel verden», og forhistoriens «Selvfølgelig ikke.» / «Bare én.» Korte, varme og morsomme.
5. **Flasken står alltid der kortet eller hjelpeteksten sier.** Alle ni er sjekket.
6. **Musikken på papiret:** spilledåse i barnerommet, marsj i lekerommet, rolig vals i stuen. Riktig tenkt for et leketøysunivers (ikke hørt).

## 5. Spørsmål til eieren
1. Er motgiften én flaske, ni dråper eller ni flasker? Alt annet i historien følger av svaret.
2. Hvem er «noen» som flytter på alt: speilbildet, familien, maurene eller leketøyene?
3. Skal «Leggetid» (kl. 21.47) være den ekte starten? Da bør nivå 1 ha kveldslys.
4. Er spilleren Tiny, eller hjelper spilleren Tiny? Det avgjør «du» eller «Tiny» i alle tekster.
5. Er den blå figuren i logoen valgt med vilje, for eksempel som Tiny før krympingen?

## 6. Hva jeg ikke fikk prøvd
- Å klatre nivåene på ordentlig. Jeg kan ikke si om historien føles bedre med innsatsen imellom.
- Lyd, musikk og stemme. Vurdert bare ut fra koden.
- Snakkeboblene: de kom ikke fram i testverktøyet, så replikkene er bare lest. «Hm, hvor er utgangen?» passer uansett dårlig når målet er motgiften.
- Seiersteksten og trollmannen i Byggeskolen, og robotens oppdrag på sted 2–16.
- Forhistoriefilmen og traileren. Jeg har bare lest manusene.
- Den engelske utgaven på skjerm. Tekstene er lest og sier det samme som de norske.
- `docs/HISTORIE.md` er utviklingshistorien til prosjektet, ikke fortellingen i spillet.
