# Bygging – logg (v2.482)

## 1. Kort dom
Håndverket er godt: det er lett å dra staver, Tiny på broen i 3D er sjarmerende, og bruddene er morsomme. Men selve byggespillet er tynt. **To flate stålstaver med en knute midt på slår nesten alle steder, også «Fagverk» og «Materialer», og de gir tre stjerner.** På stedet som skal lære deg trekanter, er den vanlige trekantbroen for dyr. Etter en god bro må du se nesten det samme klippet fire ganger før du får svaret. Sammenlignet med Poly Bridge og Bridge Constructor er byggeskjermen enklere og figuren hyggeligere, men oppgavene, læringen og «én prøve til»-gleden er klart svakere.

**Karakter: 5 av 10.**
- **+1:** gjør budsjettlinja synlig igjen, vis ikke stjerner før broen er bestått, vis oppgaven på hvert sted, rett de villedende tekstene, og la spilleren gå rett til resultatet.
- **+2:** det over, og nye laster, budsjett og fester slik at hvert sted krever sin egen idé (trekant, tau, bue, støtte, kabel).

**Slik prøvde jeg:** ekte dra og trykk på stående iPhone 14: lab1, lab2, lab4, lab5, lab8, lab10, lab12, lab15, lab16, og de vanlige brettene bro, trapp og leke. Rundt 30 kjøringer. Jeg hoppet over låste steder ved å merke dem som bestått fra kode, og flyttet Tiny rett til kanten på bro, trapp og leke. Tidene er spilletid drevet bilde for bilde (60 per sekund). Tallene merket «utregnet» er regnet med spillets egen fysikk uten skjerm (`steg_bygging/sim.mjs` og `sim2.mjs`). Der jeg bygde det samme på skjermen, ble det samme utfall.

## 2. Funn

### BYGG-1 Én løsning slår nesten alt
- **Hvor:** Byggeskolen, leke, badebro og flere.
- **Gjorde:** la to flate staver fra feste til feste.
- **Så på skjermen:** lab8 «Materialer» (to stål, 12 av 19): ★★★ + BILLIGST + LETTEST. Leke «(trekanter)» (to stål, 12 av 30): det samme, selv om kortet sier «Her holder ikke én planke … trykk TREKANT». lab15 «Mesterprøven»: to stål holdt første last.
- **Utregnet:** to staver, i tre eller stål, består 13 av 16 steder i Byggeskolen med tre stjerner. Bare lab5, lab6 og lab16 stopper dem. Det holder også på bro, trapp, vippe, barnerom, kjøkkenbro, badebro, leke og stue. Verksted har for langt gap til to staver.
- **Betyr:** har du lært dette på sted 1, er det lite nytt å finne ut. Trekanter, tau og kabel blir pynt.
- **Alvor:** skader. **Sikkerhet:** sett selv på lab1, lab2, lab4, lab8, lab15, bro, trapp og leke; resten utregnet.
- **Bilde:** [bygging_ark_lab8.jpg](bilder/bygging_ark_lab8.jpg), [bygging_ark_wleke.jpg](bilder/bygging_ark_wleke.jpg)
- **Forslag:** gi hvert sted ett krav den flate broen ikke klarer, og test automatisk at den feiler der den skal.

### BYGG-2 «Fagverk» straffer trekanten
- **Hvor:** lab4, sted 4 av 16.
- **Gjorde:** bygde først to flate trestaver, så den vanlige trekantbroen (fem trestaver).
- **Så:** flat: kostnad 4 av 7, ★★★, BILLIGST og LETTEST. Trekant: 9 av 7, «Holdt, men for dyrt», ikke bestått. MALER tilbyr «Fagverksbro» til kostnad 26. Trekanten er mye sterkere: den bar alle tre ekstrasekkene (utregnet), mens den flate røk på nummer to.
- **Betyr:** stedet lærer bort det motsatte av navnet sitt.
- **Alvor:** skader. **Sikkerhet:** sett selv.
- **Bilde:** [bygging_lab4_slutt.jpg](bilder/bygging_lab4_slutt.jpg), [bygging_lab4t_slutt.jpg](bilder/bygging_lab4t_slutt.jpg)
- **Forslag:** øk lasten til den flate broen ryker, og sett budsjettet slik at trekanten gir tre stjerner.

### BYGG-3 Du venter 30–47 sekunder på svaret
- **Hvor:** PRØV, når broen er god.
- **Så:** lab1: 40 s. lab2: 47,5 s. Første runde tar 7–10 s, og så kommer tre nesten like turer. Klarer alle sekkene seg, skjedde det ingenting nytt på 30 s. Holder du høyre side, tar det fortsatt 24 s på lab1. STOPP etter første runde virker (stedet er bestått), men uten resultatkort eller forklaring. En bro som ryker i første runde, gir svar på 4–6 s, og det er bra.
- **Betyr:** du straffes med venting når du vil forbedre en bro som holder. I sjangeren er rask gjentakelse selve gleden.
- **Alvor:** skader. **Sikkerhet:** sett selv.
- **Bilde:** [bygging_ark_b1.jpg](bilder/bygging_ark_b1.jpg)
- **Forslag:** vis resultatet etter første runde og gjør sekkene til et valg («TYNGRE SEKK»), eller øk vekten i én og samme tur.

### BYGG-4 Tre stjerner på broer som ikke holder
- **Hvor:** navnelinja øverst, alle steder.
- **Gjorde:** la én halv bro, to tau uten vei, og en flat rad som røk.
- **Så:** ★★★ i alle tre tilfellene, også samtidig med kortet «Ikke bestått».
- **Betyr:** stjernene følger bare pris og antall deler, så de lover noe som ikke er sant.
- **Alvor:** skader. **Sikkerhet:** sett selv.
- **Bilde:** [bygging_a3_halv_slutt.jpg](bilder/bygging_a3_halv_slutt.jpg), [bygging_a5_taubygd.jpg](bilder/bygging_a5_taubygd.jpg), [bygging_lab5a_slutt.jpg](bilder/bygging_lab5a_slutt.jpg)
- **Forslag:** vis tomme stjerner til broen er bestått, og eventuelt «kan gi ★★★» ved prisen.

### BYGG-5 Budsjettlinja er død (feil i koden)
- **Hvor:** byggeskjermen på stående telefon.
- **Så:** linja er alltid tom. Med 34 av 8 var den fortsatt tom og uten rødt varsel (målt bredde 0).
- **Årsak:** i `buildux_view.js`, linje 158, står koden som fyller linja og gjør den rød, etter `//` på samme linje. Den kjøres derfor aldri. Samme feil finnes i dagens kode, ikke bare i kopien.
- **Betyr:** du får ikke vite at broen er for dyr før prøven er ferdig.
- **Alvor:** skader. **Sikkerhet:** sett selv og lest i koden.
- **Bilde:** [bygging_c1_bygd.jpg](bilder/bygging_c1_bygd.jpg)
- **Forslag:** flytt koden ut av kommentaren og legg til en test som måler bredden.

### BYGG-6 Godkjent trapp ligger sammenrast i rommet
- **Hvor:** lab2 og det vanlige brettet trapp.
- **Gjorde:** bygde to trestaver opp til kanten.
- **Så:** ★★★ og «Bar MONSTERSEKK!», med hel trapp i tegningen. Bak den, og etterpå i rommet, ligger den nederste planken flatt på gulvet og den øverste lener seg mot hylla. Tiny kom seg opp likevel på brettet trapp, så spillet stopper ikke. Med en støtte under midten ble trappa stående.
- **Betyr:** prøven og rommet er uenige om samme bro. Da stoler jeg ikke på noen av dem.
- **Alvor:** skader. **Sikkerhet:** sett selv, gjentatt flere ganger.
- **Bilde:** [bygging_lab2_slutt.jpg](bilder/bygging_lab2_slutt.jpg), [bygging_ark_y.jpg](bilder/bygging_ark_y.jpg), [bygging_ark_z.jpg](bilder/bygging_ark_z.jpg)
- **Forslag:** sett broen i rommet i formen den hadde da prøven ble bestått, eller la prøven felle en trapp som ikke kan stå selv.

### BYGG-7 Forklaringen peker på ting som ikke finnes
- **Hvor:** lab5 «Tau og gummi» og lab16, etter brudd.
- **Så:** «Bruk en tykkere del» – det finnes ingen tykkelser. «Trykk STOPP» – knappen heter PRØV IGJEN. «Heng broen opp i taket med TAU eller GUMMI» – stedet har verken feste i taket eller gummi. En halv bro får «Broen holdt ikke», selv om ingenting brakk; det manglet vei. Bak (i) ligger en lang tekst med «Byggefysikk: Bro (prøve)» og «På hengende håret».
- **Bra unntak:** kortet på lab16 («En rett rad bøyer seg … Bygg trekanter over veien») er presist.
- **Betyr:** dette er øyeblikket spilleren skal lære noe, og rådet kan ikke følges.
- **Alvor:** skader. **Sikkerhet:** sett selv.
- **Bilde:** [bygging_lab5a_slutt.jpg](bilder/bygging_lab5a_slutt.jpg), [bygging_lab5b_i.jpg](bilder/bygging_lab5b_i.jpg)
- **Forslag:** ett kort råd per sted, som bare nevner knapper, deler og fester som finnes der.

### BYGG-8 Oppgaven på stedet vises ikke
- **Hvor:** jeg så dette på lab1, lab2, lab4, lab5, lab8, lab10, lab15 og lab16.
- **Så:** overalt sto bare «Trykk et punkt og dra til neste punkt». (i) før bygging forklarer ikoner, og ⋯ viser last og nullstilling. Tekster som «en trekant er stiv, en firkant gir etter» finnes i koden, men dukket ikke opp.
- **Betyr:** du må gjette hva stedet skal lære deg. Sammen med BYGG-1 merker du aldri at det var en leksjon.
- **Alvor:** skader. **Sikkerhet:** sett selv; tekstene er lest i koden.
- **Bilde:** [bygging_ark_lab4.jpg](bilder/bygging_ark_lab4.jpg), [bygging_ark_e1.jpg](bilder/bygging_ark_e1.jpg)
- **Forslag:** vis én setning med målet når stedet åpnes, og øverst i (i).

### BYGG-9 Stedene gjentar seg, særlig 11–15
- **Hvor:** lab11–lab15, og lab10 «Hengebro».
- **Så:** alle fem har «to deler av stål» som fasit i brettdataene. lab11 og lab12 er i praksis samme oppgave: to like stålstaver koster 12 av 11, mens én kort og én lang koster 11, bare fordi hver stav rundes opp. «Hengebro» ga ★★★ og alle tre bonusene med fem trestaver (9 av 32), uten én kabel.
- **Betyr:** siste tredel av skolen blir gjentakelse, og på lab11 og lab12 løser du avrunding, ikke brobygging. lab16 er et godt unntak og den beste oppgaven.
- **Alvor:** skader. **Sikkerhet:** lab10, lab12, lab15 og lab16 sett selv; lab11, lab13 og lab14 lest og utregnet.
- **Bilde:** [bygging_ark_mix.jpg](bilder/bygging_ark_mix.jpg)
- **Forslag:** slå sammen lab11–lab15 til to steder, og bruk plassene på bue, støtte fra bakken og en kløft med ulik høyde på festene.

### BYGG-10 Tau er nesten overflødig
- **Hvor:** pris og bruk av TAU, særlig lab5.
- **Så (utregnet):** broen på lab5 med tau i midten koster 9. Bytter du tauet med tre, koster den også 9 og bærer like mange sekker. Prisen 0,4 mot 0,5 forsvinner i avrundingen på korte staver.
- **Betyr:** materialvalget blir «tre når det går, ellers stål».
- **Alvor:** irriterer. **Sikkerhet:** utregnet, ikke bygget på skjermen.
- **Forslag:** gi tau en jobb bare tau kan gjøre, som lange oppheng fra høye fester, og rund av summen i stedet for hver stav.

### BYGG-11 Blindvei med «GJØR TIL GULV»
- **Hvor:** lab1, bare tau.
- **Gjorde:** la to tau, trykket PRØV og så GJØR TIL GULV.
- **Så:** ingenting endret seg, og neste PRØV ga samme melding. Tau kan ikke bli gulv.
- **Betyr:** spillet ber deg om noe som ikke virker, uten å si hvorfor.
- **Alvor:** irriterer. **Sikkerhet:** sett selv.
- **Bilde:** [bygging_ark_b2.jpg](bilder/bygging_ark_b2.jpg)
- **Forslag:** si «Tau kan ikke gås på. Legg TRE eller STÅL som vei» når alt er tau.

### BYGG-12 Filmen viser Tiny, ikke broen
- **Hvor:** PRØV, tydeligst på lab16 og lab10.
- **Så:** kameraet følger Tiny tett. På bildene mine fra lab16 var hele broen aldri synlig under prøven, og de første sekundene er mest tregulv. Tårnene på «Hengebro» tegnes i byggeskjermen, men sto ikke i 3D-filmen.
- **Bra:** delen ble rød rett før brudd på lab5, og kanten av gapet er tydelig.
- **Betyr:** du ser at noe gikk galt, men ikke hvilken del av en stor bro som sviktet først.
- **Alvor:** irriterer. **Sikkerhet:** sett selv på stillbilder, ikke i jevn fart.
- **Bilde:** [bygging_ark_lab16t.jpg](bilder/bygging_ark_lab16t.jpg), [bygging_lab10b_t2.jpg](bilder/bygging_lab10b_t2.jpg)
- **Forslag:** start med hele broen i bildet, og vis bruddstedet i et kort, bredt klipp.

### BYGG-13 To broer oppå hverandre på resultatet
- **Hvor:** resultatbildet etter en ekstrarunde med brudd (lab4, lab8, lab10, lab16).
- **Så:** ødelagte staver i 2D ligger oppå den hele broen i 3D, samtidig med «Bestått ★★★». På lab5 og lab16 står den falne 2D-figuren nedenfor hyllekanten, og på lab16 vises to Tiny i overgangen.
- **Betyr:** bildet sier både «røk» og «holdt».
- **Alvor:** irriterer. **Sikkerhet:** sett selv.
- **Bilde:** [bygging_lab4_slutt.jpg](bilder/bygging_lab4_slutt.jpg), [bygging_lab16t_slutt.jpg](bilder/bygging_lab16t_slutt.jpg), [bygging_lab16f_t4.jpg](bilder/bygging_lab16f_t4.jpg)
- **Forslag:** vis bare én av broene på resultatkortet.

### BYGG-14 Teksten dekker BYGG-knappen
- **Hvor:** bro og leke, ved kanten.
- **Så:** «Her mangler det en bro. Bygg fra brostumpen …» ligger delvis over BYGG. Etterpå dekker «Broen holder! Se figuren gå over.» den samme knappen.
- **Betyr:** beskjeden skjuler knappen du trenger.
- **Alvor:** irriterer. **Sikkerhet:** sett selv. Jeg kom dit ved å flytte Tiny.
- **Bilde:** [bygging_wbro_01ved.jpg](bilder/bygging_wbro_01ved.jpg)
- **Forslag:** legg boblen lavere eller til venstre når BYGG vises.

### BYGG-15 «PRØV IGJEN» prøver ikke igjen
- **Hvor:** alle resultatkort, tydeligst på steder med to laster (bro, leke, lab15).
- **Så:** knappen går tilbake til byggeskjermen, og du må trykke PRØV én gang til. Etter «Bra! Nå må flere ting over» er rammen rød og knappen heter fortsatt PRØV IGJEN, som om du feilet.
- **Alvor:** irriterer. **Sikkerhet:** sett selv på lab1, bro og leke.
- **Bilde:** [bygging_wbro_slutt.jpg](bilder/bygging_wbro_slutt.jpg)
- **Forslag:** «NESTE LAST» som starter med en gang, og «ENDRE BROEN» når du skal tilbake.

## Svar på spørsmålene i oppdraget
- **Rekkefølge:** navnene er i god rekkefølge, men oppgavene følger dem ikke. Trekant kreves først på sted 5–6, ikke på sted 4.
- **Hvorfor røk den:** du ser hvor (✕ og rød del), men rådet er ofte feil.
- **Gøy å forbedre:** ja på lab16. Ellers når du ofte toppen på første forsøk.
- **Materialer:** tre mot stål er lett å forstå. Tau og kabel trengs ikke.
- **Fysikk:** brudd og nedbøyning ser troverdige ut. Men en flat rad med en knute midt på henger som et stramt tau i fester som aldri ryker, og er derfor altfor sterk.
- **Verden og brostumper:** stumpene ser fine ut, sier tydelig «her mangler det noe», og blir byttet ut med din egen bro. I byggeskjermen vises de ikke, og trappa stemmer ikke (BYGG-6).

## 3. Det som er bra (ikke ødelegg)
1. **Å dra staver er lett.** Alle dra-bevegelsene mine på fri skjerm traff riktig punkt, og «Hull i gulvet» viser hva som mangler.
2. **Tiny på broen.** Han stopper ved kanten, griper tak, henger og faller. Den voksende sekken og trollmannen har egen personlighet.
3. **Broen din står i rommet etterpå**, i materialet du valgte, og kan gås på. Det har ikke de store brobyggerspillene.
4. **lab16 «Langt spenn».** Flat bro ryker på 3 s, rådet er riktig, og trekantbroen holder (30 av 60). Slik burde flere steder være.
5. **Raskt svar når det ryker**, og fargeskalaen fra grønn til rød er lett å lese.

## 4. Spørsmål til eieren
1. Skal den flate broen med to staver være en gyldig løsning overalt, eller bare på de første stedene?
2. Er de tre ekstrasekkene noe alle skal se hver gang, eller en frivillig utfordring?
3. Skal Byggeskolen lære bort brobygging, eller være en rolig lekeplass? Budsjettene sier det ene og løsningene det andre.
4. Trenger spillet 16 steder ved lansering, eller er åtte ulike bedre?
5. Skal BETA 1 og BETA 2 med datoen «22.12» vises for vanlige spillere?

## 5. Hva jeg ikke fikk prøvd
- Følelse i ekte fart, bildefrekvens, lyd og vibrasjon.
- Liggende telefon, engelsk, dobbel bro (lab9), «Tre med sekk», «Mine broer», deling og SÅ SLIK.
- lab3, lab6, lab7, lab9, lab11, lab13 og lab14 på skjermen (bare utregnet), og hele lab15 med last nummer to.
- Å bygge på barnerom, kjøkkenbro, badebro, stue og verksted. Jeg gikk heller ikke hele veien fram til byggestedene.
- En ekte nybegynner: jeg kjente fasiten i dataene på flere av stedene.
