# Veikart: fra testbrett til lekeland (Toy Story · maur · Zelda-kvalitet)

Dette er køen som de parallelle agentene (workflow) jobber seg gjennom. Hver runde velger de åpne punktene ovenfra, bygger hvert i sitt eget worktree, lar en streng kritiker underkjenne eller godkjenne, og slår godkjente sammen til `main` ett om gangen. Stoppes arbeidet (kvote, feil), står uferdige punkter igjen som `[ ]` og tas opp neste runde.

Status: `[ ]` åpen · `[x]` ferdig (versjon i parentes) · `[!]` sperret (se notat).

## Visjon
Du er noen få centimeter høy i et rom som er bygd for en annen skala: leker, møbler og maur som er like store som deg. Tenk **Toy Story / Maurice-og-maur**: varmt, mettet lys, blank plast, saftige farger, rekvisitter i barneskala. Vi vil ta det beste fra tre slags spill og blande dem:
- **Plattformspill som Super Mario Bros.**: styring som sitter med en gang, presise og morsomme hopp, og brett som lærer deg nye ting uten å forklare dem.
- **Byggespill som Bridge Builder**: du bygger din egen vei (bro, trapp, vippe) av det som finnes i rommet, med fysikk som er til å stole på, og du ser hvorfor det holdt eller brakk.
- **Enkle gåter og eventyr som i Zelda**: små gåter med verktøy og nøkler, lesbare mål, belønning for å utforske, varierte fiender, musikk og stemning.

Dette er **ikke tre minispill** ved siden av hverandre, men **én sammenhengende spillopplevelse**. Du er i samme rom, med samme figur og samme styring hele tiden: du hopper og klatrer, møter et hinder, bygger deg forbi det med ting du finner, og løser en gåte med det du har bygd eller bærer med deg. Bygging og gåter skal vokse ut av rommet og veien du går.

Prøven er **om det bidrar til å komme videre i spillet**, ikke om det skjer på en egen skjerm. Byggeskjermen er en del av spillet: den gjør det enklere å bygge, og det du bygger trenger du for å komme deg gjennom rommet. Det vi ikke vil ha, er løsrevne innslag (et dartspill eller lignende) som ikke gir deg noe du bruker videre.

Alt skal holde **Zelda-kvalitet**: ingenting skal føles uferdig.

### Neste steg i visjonen: dine egne rom
Når fysikken, de små oppdragene og brobyggingen er gode nok, kobler vi på et **AI-API** slik at spilleren kan **lage egne brett av sine egne rom**: ta noen bilder av rommet, få et spillbart brett tilbake, og **utfordre andre spillere og dele brettet for moro skyld**. Grunnlaget finnes (foto → scene → brett er prøvd for hånd, se `docs/FOTO_TIL_BRETT.md` og `docs/VISJON_PROMPT.md`), men selve API-koblingen venter.

Rekkefølgen er bevisst: **kjernen først**. Et brett laget av et tilfeldig rom blir bare morsomt hvis hopp, bygging og gåter allerede er morsomme i rommene vi har laget selv. Derfor bygges ikke dette før de tre delene over holder mål. Det som bygges i mellomtiden, bør likevel ikke stenge for det: brett skal fortsatt lages av en scenebeskrivelse (ikke håndkodes), og mål, gåter og byggesteder skal kunne plasseres av regler, ikke bare for hånd.

## Regler for alle punkter (agentene leser dette)
- **Tester først:** punkter som kommer fra testernes tilbakemeldinger ligger øverst i køen og merkes «Fra tester: <navn>». Rekkefølge: krasj/stopp, feil flere har meldt, enkeltfeil, ønsker. Se `CLAUDE.md`.
- Bygg på det eksisterende spillet (`main.js`, `physics.js`, `props.js`, `look.js`, `ants.js`, `levels/`, `scenes/`). Ikke skriv det om.
- Hold endringer modulære: helst egne moduler/filer, og små, tydelige hekter inn i `main.js`, så flere punkter kan bygges samtidig uten å krasje.
- Mobil først (iPhone, stikke + TA/HOPP/GREP + ⚙). All spilltekst nevner knappene, ikke taster.
- Nye valg i `SETTINGS`; viktige hendelser med `logEv`. Nye `.js`-moduler legges i `files` i `index.html`.
- Nivåer som endres må gås med `node tools/walk_route.mjs levels/<navn>.level.json`; nivå 4–6 lages med `node tools/make_variants.mjs` (kjør på nytt hvis en grunnscene endres).
- `npm test` skal være grønn. Legg til tester for ny logikk.
- Sjekk visuelt med Playwright (`devices['iPhone 14']`) og se på skjermbildet selv. Ingen konsollfeil.
- Ikke øk versjonsnummer, ikke rør `CHANGELOG.md`, ikke push: det gjør integrasjonen.

## Åpne punkter

> **Plan i tre etapper (fra Rune, 27.12.2026):** se `docs/PLAN_2712.md`. Etappe 1 (klart for tre nye spillere) kjøres nå i hovedøkta. Punktene får R-nummer her når de er ferdige; runneren starter dem ikke selv.

> **Ny bygging for alle, og Dukkehuset (R361–R364, fra Rune 22.12.2026).** Rune har bestemt: alt fra BETA 1 og 2 blir standard på alle brett (utrulling etter R227); de gamle byggestedene bygges om til rutenett; byggeinnstillingene skjules i Admin; en fremdriftsskjerm, Dukkehuset, vises etter hvert nivå og fra hovedmenyen. Rekkefølge: R361, R362, R363, R364.

### [~] R476 · Fra Rune: ny utgave av Badet (beta i v2.550)
- Skissen er godkjent. Gammelt bad er standard til Rune sier ja. Banen er den samme.
- Avvik fra skissen: servanten har bein bare bakerst, for gulvet under skapet er åpent i banen. Dorullen har gammel form.
- Gjenstår: Runes test. Deretter skisse til neste rom (Nivå 4, `bad2`, kan gjenbruke mye).

### [~] R475 · Fra Rune: ny utgave av resten av rommene, Stua først (beta i v2.549)
- Gammel utgave er standard til Rune har prøvd den på telefonen og sagt ja. Ett rom om gangen: skisse, godkjenning, bygging, test.
- Gjenstår: Runes test av Stua. Badet er tatt i R476.

### [x] R474 · Fra Rune: søk øverst i ⚙, og smartere (v2.548)
Ordlista (`WORDS` i `settings_search.js`) kobler vanlige ord til innstillinger. Nye innstillinger finnes av seg selv på navnet; legg til vanlige ord i lista når det hjelper.

### [x] R473 · Fra Rune: ny eller gammel utgave av rommene velges i ⚙ (v2.548)
Egen gruppe i ⚙ med ett valg per rom. Kortet på hovedmenyen er borte. Nye rom (Stua først) får hver sin rad i samme gruppe.

### [x] R469–R472 · Fra Rune: fart, synsfelt, kortere tur, avisa og gyro (v2.547)
R469 gangfart 1,4 og synsfelt 76° stående som standard, hoppene er like lange som før. R470 Tiny starter like før broen og er i mål like etter. R471 trollmannen tryller fram avisa, som ikke dekker ham. R472 gyroblikket nullstilles når Tiny begynner å gå.

### [x] R468 · Fra Rune: bygg uten kostnader på Nybegynner og Medium (v2.546)
Slås av i ⋯ på byggeskjermen. Holder broen, er den godkjent, men uten stjerner. Ekspert beholder dagens grenser. Rommene og Byggeskolen; materialvalget på skolestedene gjelder fortsatt.

### [x] R466 · Fra tester: Rune: bygge under broen over lekebøtta (v2.545)
Rune valgte fester i veggen, lekebøtta først. Er det bra, får de andre rombroene det samme (Hyllebroen, kjøkkenbroen, stua m.fl.).

### [x] R465 · Fra tester: Rune: FPS-tallet lå bak topplinja (v2.545)

### [ ] R467 · TAU under veien holder broen, og det skal det ikke
Funnet under R466. Ett TAU fra et veggfeste under veien opp til midten (kostnad 6) holder bilen på minst ×1,5 i Verkstedet og over lekebøtta, der en flat vei ryker. Det gir ikke ekstra styrke (R451), men hindrer midten i å gi etter. Regelen i `docs/NIVAER.md` sier at tau under veien ikke teller.

### [x] R464 · Fra tester: Rune: flate skygger i Barnerommet med ny grafikk (v2.544)
Skyggene regnes ut i shaderen etter formen til hver ting (`shadowOf`, `SHAPES` i `nextgfx_logic.js`). Nye leker som ikke fyller boksen sin, får en rad i `SHAPES`.

### [x] R463 · Fra Rune: lasteindikator som går jevnt og er til å stole på (v2.543)
Fasene får plass etter målt tid på telefonen, rommet telles i MB, og Tiny går videre i animasjonslaget mens hovedtråden er opptatt. Nye tunge ting ved oppstart skal inn i en fase (`window.__load`), ikke legges utenfor. Testes i `test_lasting.mjs`.

### [x] R458 · Fra tester: Rune: tau og andre deler sitter fast når broen svaier (v2.539)
Feilen var bare i tegningen: delene i en knute gynget hver for seg. Nå har hver knute ett felles svai (`test_knutesvai.mjs`, alle åtte materialsteder). Gjelder alle broer.

### [x] R457 · Fra tester: Rune: veien tegnes rett mens du bygger (v2.537)
«Løs ende» (R431) vises bare når veien når helt over, men ikke er festet ytterst.

### [x] R456 · Fra Rune: avisforside når broen holder (v2.532)
**Krav (Runes valg fra tre skisser):** A, en gammeldags avis med navnet GULVPOSTEN, ekte bilde fra turen og en overskrift som varierer. Vises hver gang broen holder. Den lange teksten øverst er borte, detaljene ligger bak ⓘ. Ryker en tyngre sekk, står det som før hva som røk.

### [x] R455 · Fra Rune: «dette har jeg lyst til» i rommene (skisser godkjent)
**Bakgrunn:** broen skal ta Tiny til et sted som ellers ikke kan nås, og der skal det skje noe gøy. Ett ønskemål per rom, i tillegg til målet som finnes i dag (Runes valg).
**Krav (Runes valg fra skissene):** (1) hente noe: broen må tåle turen begge veier, og sekken er tyngre hjem; (2) se ut av vinduet: kameraet svinger ut og viser en hage som bare ses herfra; (3) vaske støv høyt oppe: gå fram og tilbake på karmen til den er ren og sola slipper inn. Taklampa er ikke valgt.
**Del 1 er ferdig (v2.529), hente noe i Stuen:** batteriet på TV-benken bæres hjem til den tomme fjernkontrollen i sofaen (`wish_logic.js`, nye rom er en rad i `WISHES`). Turen hjem regnes som PRØV med 1,6 ganger lasten (`WISH.heavy`). 
**Del 2 er ferdig (v2.530), se ut av vinduet i Barnerommet:** hagen (`garden_view.js`) med seks overraskelser på omgang (Runes valg). 
**Del 3 er ferdig (v2.531), vaske støv i Verkstedet:** ruta over gapet vaskes med fillen på vei over broen og tilbake (Runes valg av rom og fille).

### [x] R451 · Fra Rune: materialer med tydelige roller og lik plankestyrke i Byggeskolen (v2.527)
**Bakgrunn:** TRE og STÅL gjør samme jobb (stål er bare sterkere), og 16 av 21 steder har bare TRE og TAU. I Verkstedet er delene Tiny går på svakere (`VERK.road`), i skolen ikke.
**Krav:** TRE = billig vei og korte støtter (lange staver knekker). STÅL = lange støtter, tungt og dyrt, svakt som flat vei. TAU = henger opp. KABEL = tung last over lange spenn. FJÆR = tar støt. Samme `road` i alle 21 steder. Hvert sted måles på nytt (last, poenggrense, fasit), og flere steder får et ekte materialvalg. Stjernene i Byggeskolen starter på nytt (Runes valg), broene blir liggende.
**Ferdig når:** måling per sted viser at fasiten holder og at en flat bro ryker der stedet handler om støtte; minst fem steder der bytte av riktig del til feil del gjør at broen ryker; `npm test` og `npm run boot` grønne; NYTT-rad. Rommene venter til Rune har prøvd skolen (R452).

### [x] R452 · Fra Rune: lik plankestyrke overalt (v2.533)
**Bakgrunn/Krav:** samme `road` og materialroller i alle rom, med last og poenggrense målt på nytt. **Ferdig når:** som R451, for hvert rom.
**Ferdig (Runes valg 01.01.2027: alt i samme versjon, stjernene i rommene starter på nytt):** rommene, Verkstedet og materialstedene har samme `road` som skolen. Målingene står i `docs/NIVAER.md`.

### [x] R460 og R461 · Fra tester (Rune): materialmenyen liggende og rolige utropstegn (v2.541)
Fem materialer i én kolonne med navn; ett utropstegn om gangen som ikke blinker. Gjelder alle broer.

### [ ] R462 · Fra Rune: ny grafikk i Barnerommet (BETA, v2.542, venter på Runes dom)
Skissen ble godkjent 01.01.2027, og valgene er tatt underveis (se `docs/NY_GRAFIKK.md`). Av som standard. Neste rom bygges først når Rune sier ja.

### [ ] R459 · Fra Rune: en grunn til vindebro og svingbro (bekreftet 01.01.2027, skisse først)
**Bakgrunn:** en vanlig bro løser alle gap, så en bro som kan åpnes er aldri nødvendig.
**Krav:** i Verkstedet skal noe gjennom gapet før Tiny går (for eksempel en lekebåt eller et leketog). En fast bro står i veien; en bro som heises (VINSJ) eller dreier (søyle i midten) slipper det forbi. Rune ser en skisse før noe bygges.
**Ferdig når:** en fast bro stopper det som skal forbi på minst ett gap, og både vindebro og svingbro klarer det; `npm test` grønn.

### [ ] R453 · Del 1 ute i v2.534 (Verkstedet) · Fra Rune: nye brotyper, flere løsninger per sted og nye utfordringer (skisser godkjent)
**Avklart med Rune 01.01.2027:** først i Verkstedet (de tre gapene), runde 1 er buebro, hengebro og kranbro, så vindebro, svingbro og fjærbro, så Pause og Gapet endrer seg. Ett merke per type og gap, og små tegninger bak ⓘ av typene som er mulige der. Målt: alle tre kan holde MONSTERSEKK på gap 1 og 2 når veggene får fester, mens en flat bro ryker; på gap 3 må hengebro og kranbro tilpasses.
**Del 1 ferdig (v2.534):** buebro, hengebro og kranbro på alle tre gapene, med merker og tegninger. **Fjærbro ferdig (v2.535):** Tiny hopper ned på veien, og fjærene tar støtet. **Svingbro ferdig (v2.536):** broen dreier rundt søylen i midten før Tiny går. **Vindebro ferdig (v2.538):** VINSJEN heiser veien, og alle seks brotypene er på plass. **Igjen:** Gapet endrer seg (Pause kom i v2.540).
**Krav:** seks brotyper: buebro, hengebro, kranbro, vindebro, svingbro, fjærbro. Merke for hver måte et sted er løst på. Utfordringer: Pause (Tiny stopper midt på og setter ned sekken) og Gapet endrer seg (kanten sklir ut etter hver runde, bygg til). Ikke vind.

### [x] R454 · Fra Rune: roboten ved målet blir kunden (v2.528)
**Krav:** kort boble når stedet åpnes (bestilling) og etter PRØV (svar ut fra det som faktisk ble brukt, eller et nyttig hint om det som røk). Skal ikke dekke broen; teksten ligger ellers bak i-knappen.

### [x] R450 · Fra Rune: BETA 1 og 2 blir vanlige steder (v2.526)
Ikke brukt som testplass siden 22.12.2026. Navn, dato, snarveier og innstillinger fjernet. Verkstedet er testplassen.

### [x] R449 · Fra Rune: glasset i byggeskjermen i 1:1 (v2.525)
Ringen skal bare vise det fingeren dekker. Står i hjørnet som før. Glidebryteren er beholdt (Runes valg), med ny lagringsnøkkel så alle får 1:1.

### [x] R448 · Fra Rune: hvordan bygge vinsj med TRE og TAU (v2.524)
VINSJ-knappen kommer først når tauet går over en TRINSE, og TRINSE først når knuten har tau. Det sto ingen steder. `mcStep` i `matcourse_logic.js` finner neste steg, `drawMcStep` tegner det. Borte når delen virker.

### [x] R447 · Fra Rune: videoklipp av turen over broen (v2.524)
Runes valg: knappen vises både når broen holder og når Tiny faller, og bare filmen er med (ingen knapper). `clip_view.js` tar opp 3D-bildet med MediaRecorder, `build.js` spiller turen på nytt og setter resultatet tilbake etterpå. Ikke prøvd på iPhone ennå: Rune må teste opptak, lyd og delemenyen der.

### [x] R446 · Fra Rune: oppdrag i Verkstedet (v2.523)
Runes valg: seks oppdrag, alle åpne, én stjerne for hvert. `verktask_logic.js` har kravene og en løsning per oppdrag; `test_verktask.mjs` viser at løsningen består og at en flat vei av TRE ikke gjør det. Sekken er MONSTER der en flat vei ellers ville holdt. Neste: R447, videoklipp av gangen over broen (knapp på resultatkortet, både når broen holder og når Tiny faller, bare filmen uten knapper).

### [x] R445 · Fra tester: Rune: broen henger igjen etter SLETT (v2.522)
Den beståtte broen står i rommet i 3D, og ble først fjernet når du gikk ut av byggeskjermen. `staleSync` i `build.js` skjuler den så snart bygget er et annet enn det som ble prøvd.

### [x] R444 · Fra Rune: Byggeskolen viser tydelig hvordan hvert materiale brukes (v2.521)
Runes valg: egne materialsteder (ikke bare oppslag), og alle åtte materialer og deler. `matcourse_logic.js` lager åtte steder (`mat1`–`mat8`) av steder i Byggeskolen når siden åpnes med `materialer=1`, på samme måte som Verkstedet, så de 21 stedene og fremgangen der er urørt. Sekken er valgt så en flat vei ryker og materialet holder; KABEL står mot TAU. FJÆR har ingen oppgave bare fjæren kan løse (den gir etter, men er ikke sterkere enn tau), så der er det regelen «materialet må være i bruk» som avgjør. Test: `test_matcourse.mjs`.

### [x] R443 · Fra Rune: vindebro med vinsj i Verkstedet (v2.520)
Runes valg: enden av tauet over en TRINSE gjøres til VINSJ, og veien henger ned før den dras opp. Knuten får `kind: 'winch'`; `hoistPlan` finner klaffene, hengselet og skjøten (kanten lengst unna ved én vinsj, en knute på midten ved to), og `def.hoist` lar fysikken heise klaffene som stive biter før prøven begynner. En vinsj på gulvet er skrudd fast. Målt: på plass etter ca. 3 s på alle tre gap, ingen rykk (under 0,06 per bilde), likt svar hver gang; to klaffer holder monstersekken på Middels gap. Med dette er fjær, trinse og vindebro (R51) ferdige i Verkstedet. Ut på vanlige brett: bare når Rune sier ja.

### [x] R442 · Fra Rune: teknikk skal lønne seg i Verkstedet (v2.519)
Rune bygde en flat trebro som holdt monstersekken. Årsak: flate planker mellom to faste fester er en stram kjede og ryker bare av strekk. Runes valg: svakere deler, bare Verkstedet. `site.grid.road = { wood, steel, sup }` (`VERK.road`) svekker bare veidelene og gir mer styrke per støtte. Målt med monstersekk på Middels gap: flate planker av tre eller stål ryker, tau 114 %, fjær 106 %, trinse 88 %, støtter 68 %, trekanter 24 % (ryker over ca. 130 %). Ut på flere brett: bare når Rune sier ja, og da må løsningene der prøves på nytt.

### [x] R441 · Fra Rune: TRINSE og LODD i Verkstedet (v2.518)
Runes valg: en knute gjøres til hjul (ingen ny materialknapp), og tauet kan gå til broen eller til et lodd. Knuten får `kind: 'wheel' | 'load'` (`grid_wheel_logic.js`), og bare prøven, rommet og kostnaden leser det. Målt på Middels gap med to tårn: loddene løfter veien 0,4, monstersekken heiser loddene 2, tauet er like langt hele tiden, 0 brudd. Neste: vindebro.

### [x] R440 · Fra Rune: FJÆR som materiale i Verkstedet (v2.517)
Runes valg: fjær, trinse og vindebro i dagens byggeskjerm, én del om gangen, fjæren først, og Verkstedet først (de andre brettene når Rune er fornøyd).
Bygd: `spring` sist i `GRID_MATS`; bindingen `elast` i `build_phys.js` (kraft = `elast` · tøyning begge veier, aldri kortere enn `minFrac`, dempet med `ed`); staven holdes rett på tvers. Aldri gulv, ryker ikke. Spiral i 3D, sikksakk på byggeflaten, lyden `bspring`.
Målt (Middels gap, vei av tre på to fjærer): synker ca. 0,2 med vanlig sekk og ca. 0,6 med monstersekk, og gynger flere ganger på vei over. Test: `test_fjaer.mjs`.
Gjenstår av R51: trinse, så vindebro. Skal fjæren ut på vanlige brett, legges `spring` i `site.grid.mats` der.

### [x] R439 · Fra Rune: VERKSTED, fri bygging (v2.516)
Eget kort under BYGGING i VELG BRETT. Tre faste gap (kopier av sted 1, 13 og 16 i Byggeskolen), alle materialer, ingen budsjett, oppdrag eller stjerner. 🧰 øverst: gap, sekk i PRØV, egne broer (`tlm.verk`, inntil 30, med navn) og egne utfordringer. Ikke med i første versjon: å dele en bro som kode. Rettet samtidig: bygg laget rett etter start hentes igjen etter omlasting.

### [x] R438 · Fra tester: Rune: lettere å fjerne deler av broen (v2.515)
Trykk som bommet litt på en stav la en ny knute eller valgte et feste. Staven vinner nå inntil 32 px unna (`nearRod` i `buildux_logic.js`), også rundt knutene, og alltid over tomme punkter de første 8 sekundene etter en sletting.

### [x] R437 · Fra Rune: mykere og ekte gange over broen, og sekk som vokser tydelig (v2.514)
Målt bilde for bilde på åtte broer (Byggeskolen 2, 10, 14 og 16, og fire vanlige brett); rykk i kroppen ned 65–98 %. Funn: takten fulgte 2D-figurens korte skritt, så føttene gled like langt som kroppen gikk; kroppen gikk på skrå; beina ble løftet i hofta i stedet for å bøye kneet; små sprett i fysikken ble vist som sveving; og en glipe i plankene ved knutene satte Tiny på gulvet under bratte broer i noen bilder. Alt er rettet i tegningen; fysikken er uendret. Igjen: på broer som slår svært hardt (sted 16 med svak bro) er det fortsatt litt uro, og øverst på en bratt bro kan en støvel gå litt ned i planken et øyeblikk.

### [x] R436 · Fra Rune: trollmannen ved «Bestått» (v2.514)

### [x] R435 · Fra Rune: rom fra bilder med Opus 5.6 (v2.513)
Tvunget verktøykall ga avslag fra modellene fra 5.5, og reservemodellen var tatt ut av bruk, så tolkningen feilet (sist 11.12.2026). Rettet, og Opus 5.6 og Sonnet 5.6 kan velges. Samtykketeksten er rettet (inntil 30 dager hos Anthropic). Gjenstår: Rune sammenligner modellene på de samme bildene.

### [x] R434 · Fra tester: Rune: kjøkkenet på nivå 3 (v2.512)
Stigen endte 4 cm foran krydderhylla (ingen gulv på toppen), og hjelpelinjen med VIS MEG dekket festet ved hylla. Avsats på hylla, og hjelpelinjen velger plassen der den dekker færrest fester (`helpSpot`). `test_broende.mjs` krever gulv i begge ender av alle broer, og `layout_check` har fått kjøkkenet.

### [x] R433 · Fra Rune: sakte film rett før bruddet (v2.512)
Valgt: mykt inn, én gang. Varselet i fysikken kommer bare 0,02–0,1 s før de fleste brudd, så en usynlig kopi av prøven går 0,7 s foran (`slowpre_logic.js`). Holder broen, skjer ingenting. Følger valget «pause og sakte film ved brudd».

### [x] R432 · Fra Rune: juster hvor fort kameraet følger etter (v2.509, navn i v2.510)
**Gjort:** glidebryteren «Kamerafart» i ⚙ → Styring, rett etter «Styringsmåte», 0,5–2. Gjelder både sving til siden og når Tiny går mot deg. Standard er 1,5 fra v2.511 (valgt av Rune).
**Test:** `test_calmcam.mjs`.

### [x] R431 · Fra tester: Rune: løs ende vises i byggeskjermen (v2.508)
**Bakgrunn:** broen på sted 20 så hel ut, men den ytterste delen vippet ned i PRØV fordi det ikke er noe feste på den andre siden.
**Gjort:** løs vei tegnes stiplet og på skrå. Lappen kommer først når veien når helt over, så den ikke er i veien mens du bygger. Ny tapsmelding.
**Test:** `test_loose_end.mjs` (ingen fasit har løs ende).

### [x] R430 · Fra Rune: «Bytt side» for venstrehendte (v2.507)
**Gjort:** ⚙ → Styring → «Bytt side» speiler stikka og knappene når du går, i alle rom, stående og liggende. Av som standard. Byggeskjermen speiles ikke (valgt av Rune).
**Test:** `test_lefty.mjs` og `tools/live_lefty.cjs` (iPhone 14).

### [x] R429 · Fra Rune: tauet henger ikke lenger i lufta (v2.506)
**Bakgrunn:** stolpen og stangen sto bak broen, så tauet sluttet i lufta foran dem (sted 20).
**Gjort:** en arm går fra stolpen eller stangen og ut over hele broen, der festet sitter. Byggingen og fysikken er som før.
**Test:** `test_gaps.mjs` krever at hvert høyt feste sitter i en arm som henger sammen med stolpen.

### [x] R428 · Fra Rune: nye gap inn i rommene (v2.505)
**Bakgrunn:** de fem nye gapene ble bygd i Byggeskolen først (R423). Rune valgte å flytte dem inn i rommene.
**Gjort:** Stuen har boka midt i gapet, Badebroen henges fra dusjstangen, Lekerommet går bratt opp til tårnet, Kjøkkenet på nivå 6 har fester bare på Tinys side, og Verkstedet har skjeve fester. Oppgavene hentes fra Byggeskolens scene, så skolen og rommene er like. Broer på de gamle gapene må bygges på nytt; resten av framgangen er uendret. Rettet samtidig, også i Byggeskolen: en støtte fra et feste i veggen ble merket som «ikke festet i en trekant» selv om broen holdt.
**Test:** `test_gaps.mjs`, `tools/live_gaps.cjs`. Ikke prøvd på ekte iPhone.

### [x] R427 · Fra Rune: lettere Tiny (v2.504)
Figuren gikk fra 72 til 27 tegnekall i alle rom (Barnerom 188 → 144, Barnerom 2 210 → 166, Bad 2 214 → 170, Verksted 131 → 87). Samme skjelett-grep som R426 (`mergeHero`).

### [x] R426 · Fra Rune: lettere tunge rom (v2.503)
Alle rom under 220 tegnekall. Bevegelige deler med samme materiale tegnes i ett kall med ledd (`mergeSkinned`), som også ga maur og edderkopper beina tilbake. `npm run boot` måler rommene mot `ROOM_CAPS`. Trekantene er flere enn ved R94 fordi rommene har fått mer innhold; figuren (72 kall) er nå den største enkeltposten.

### [x] R425 · Fra Rune: rolig resultatkort (v2.502)
Kortet viser bare stjernene. Merker, beste bygg, mangler og utfordring ligger bak KLARER DU BEDRE? (`buildnext_view.js`).

### [x] R424 · Fra Rune: konfetti som står stille (v2.501)
Konfettien ble bare flyttet mens prøven gikk. Den steges nå også etter resultatet, faller ferdig og toner bort (`build_confetti_logic.js`).

### [x] R423 · Fra Rune: ulike gap i brobyggingen (v2.500)
Fem nye steder i Byggeskolen (`lab17`–`lab21`): øy midt i, feste høyt over, bratt opp, fester på bare én side, skjeve vegger. Se «Nye gap» i `docs/NIVAER.md`. Neste, bare hvis Rune sier ja: flytt dem til Stua, Badebroen, Lekerommet, Kjøkkenet og Verkstedet (broer bygget der må bygges på nytt).

### [x] R422 · Fra Rune: lyd når broen bøyer seg (v2.499)
Knirk i rommet følger bøyningen der Tiny står (`createBendSound` i `audio_events_logic.js`, `blive` «creak» i `audio.js`): dypere og kraftigere ved mer bøyning, svakt når den slipper, stille i ro. Gjelder alle brobrett og Byggeskolen.

### [x] R421 · Fra Rune: broen gir etter i rommet (v2.498)
Én bøyelinje for hele broen mellom festene (`build_sag_logic.js`); masker og kollisjonsbokser følger samme linje. Gjelder alle brobrett og Byggeskolen, også dobbel bro. Bæreevnen regnes i små biter, så første steg ikke hakker. Vippe og bygg uten to fester bruker den gamle måten.

### [x] R420 · Fra Rune: rydd panelet bak oppdraget (v2.497)
Bort: «Vis meg», svar fra Claude, «Du har meldt …» og gjentatt NESTE. Igjen: brett, delmål og én linje. ⚑ lyser grønt ved nytt svar og åpner da på RETTELSER.

### [x] R419 · Fra Rune: tekstbokser med instrukser er i veien (v2.497)
Instrukser bare bak ⓘ, som blinker etter 20 s uten framgang. Oppdraget vises 6 s og krymper til et ikon. Gjelder rommet og alle byggesteder. Innstilling `tlm.calmtext`.

### [x] R418 · Fra Rune: vanskelig å forstå at du er krympet i åpningen (v2.496)
Forslag A valgt: eget bilde av krympingen, glasset fra bilde én som målestokk, og en setning under bildene.
### [x] R417 · Fra Rune: lasteskjerm som viser hvor langt det er igjen (v2.495)
Tiny går over broen mot flagget. 0–80 % er bytes som er hentet, resten er at rommet gjøres klart. Vises først etter et halvt sekund, også ved bytte av rom.
### [x] R416 · Fra Rune: raskere lasting, koden pakkes ved utlegging (v2.495)
`node tools/pack.mjs` etter versjonsøkning og før commit. Pakken gjelder bare sin egen versjon; ellers brukes filene i roten.
### [x] R415 · Fra Rune: et brobrett åpnes når et rom er klart (v2.494)
Rekkefølgen står i `BRIDGE_OF` (`dag_logic.js`). Vises på målskjermen, i Dukkehuset og under BROBRETT i Velg brett.
### [x] R414 · Fra Rune: Dodraugen er «noen» (v2.494)
Én ting per rom (`DRAUG_THINGS`), alltid første gang i hvert rom. Svaret kommer i slutten, som er tre tegneseriebilder.
### [x] R413 · Fra Rune: seks rom på ett døgn, tre ekstrarom (v2.494)
Ekstrarommene har `extra: true` i `LEVELS` og åpnes når flasken er full. Lyset følger `DAY` i `dag_logic.js`.
### [x] R412 · Fra Rune: én dråpe per rom i flasken (v2.494)
Bare hovedrommene teller. Mangler et rom etter Nivå 6, går veien tilbake til det, og slutten venter.
### [x] R411 · BYGG-6: godkjent trapp lå sammenrast i rommet (v2.493)
Rommet regnet bygget på nytt uten stive ledd. Nå brukes samme byggefysikk som i PRØV.
### [x] R407 · Fra Rune: gjør alle 16 stedene ulike (v2.493)
Sted 4–7, 9 og 11–15 har hver sin idé, og ingen rett rad holder. Sted 8 og 10 er beholdt. Se `docs/NIVAER.md`.
### [x] R410 · Fra Rune: NYTT SPILL gir et mørkt hus (v2.492)
Bare rom klart i det nye spillet lyser. Brettene som er klart før, er fortsatt åpne i Velg brett.
### [x] R409 · Etappe 2, punkt 13: «Klarer du bedre?» (v2.492)
Lenke til samme sted med tre tall: kostnad, største sekk og antall staver. Ingen navn, ingen kode, ikke selve broen.
### [x] R408 · Etappe 3, punkt 18: engelske hull tettet (v2.492)
Farer, valg i ⚙, lydord, sjef-maur, korte beskjeder og desimaltegn. En test stopper nye hull.
### [x] R406 · Etappe 2, punkt 12: «!» ved staven før brudd (v2.491)
Samme staver som den røde gløden, høyst tre, i byggeskjermen og 3D-filmen. Kan slås av i ⚙ → Bygging.
### [x] R405 · Etappe 2, punkt 9: knappen TYNGRE SEKK (v2.491)
Prøven stopper med «Bestått». Spilleren velger selv en tyngre sekk, én runde per trykk. Kan slås av i ⚙ → Bygging (da kommer rundene av seg selv, som før).
### [x] R404 · Etappe 1, punkt 8: «Reduser bevegelse», minst 13 px tekst, språk fra telefonen (v2.490)

### [x] R403 · Etappe 1, punkt 7: vanlig glass på mobil (v2.490)

### [x] R402 · Etappe 1, punkt 5: én linje og én pil, resten når spilleren står fast (v2.490)

### [x] R401 · Etappe 1, punkt 6: tre bilder av krympingen (v2.489)
Valgt av Rune av tre skisser: tegneserie på én skjerm, gule drops.

### [x] R400 · Etappe 1, punkt 4: skjul og rydd (v2.488)
Valgt av Rune: ti valg framme, prøveverktøyene bare med kode fra Rune, målskjermen med tid og samlede ting.

### [x] R399 · Etappe 1, punkt 3: Rolig kamera stopper straks (v2.487)
Fra Rune: stopp når stikka slippes, stikka følger bildet. Også fra Rune: lilla merke bort fra gulvet, PRØVEBENK bort fra brettene. Må kjennes på iPhone.

### [x] R398 · Etappe 1, punkt 2: personvern (v2.486)
Selvlagde koder gjelder bare meldinger og svar. Egen sletteknapp (`tlm_delete_mine`), fast advarsel (valgt av Rune), riktig tekst.

### [x] R397 · Etappe 1, punkt 1: feil med klart svar (v2.486)
Sømmen, hylla som forsvant, Dukkehuset etter slutten, tekster, merkenavn, personverntekst, beskjed over BYGG. Trappa (BYGG-6) er rettet i R411. «Den lange veien» i nivå 8 vises bare på Ekspert og var riktig.

### [x] R396 · Tester-koden legges inn og byttes i ⚑ (fra Rune) (v2.485)
Kodelinje med BYTT KODE nederst i ⚑; ukjente og avslåtte koder lagres ikke.

### [x] R395 · Fire sikre feil fra kritikerrunden (fra Rune) (v2.484)
GREP-hint ved klatrevegger, kostnadslinja, stjerner først ved bestått, synlige beskjeder i byggeskjermen.

### [x] R394 · «Vis meg» og klatring i Rolig kamera (v2.483)
Funnet av kritikerrunden. Opp på stikka er opp på alle vegger, og bildet svinger mot veggen.

### [x] R393 · Brostumper i stedet for FRA- og TIL-skilt (fra Rune) (v2.482)
Start og slutt ved broene tok for mye oppmerksomhet. En påbegynt bro på hver side av gapet viser at det mangler en bro.

### [x] R392 · Rettelser fra kvalitetskontrollen (fra Rune) (v2.482)
Hjelpekort over BYGG, målskjermen på korte skjermer, «Trykk for lyd» over delmålet, feil sted for motgiften i historien.

### [x] R391 · Rolig kamera til alle på mobil (fra Rune) (v2.482)
Standard på alle brett. Det gamle oppsettet ligger i A i PRØVEBENK og kan velges i ⚙ → Styring.

### [x] R390 · Utgang i skrivebordet på nivå 2 og 5 (Fra tester: Rune) (v2.480)
Under bordet var eneste vei ut bak det. Nå en åpning på 30 × 50 cm mot rommet. Ruta er gått på begge brettene.

### [x] R389 · Rolig brofilm fra siden (Fra tester: Rune) (v2.480)
Ett bilde fra siden på god avstand som glir med Tiny (`build_calmcine_logic.js`). Filmen fra før kan velges i ⚙ (`tlm.calmfilm`).

### [x] R388 · Tiny blir oppå broen (Fra tester: Rune) (v2.480)
Gjenskapt med Runes bro og sekkrunder: broen fjærte opp, og glattingen i tegningen holdt Tiny igjen (`build_r388_logic.js`). Mål på nytt med `tools/live_r388.cjs`.

### [x] R387 · Rolig kamera: glir bak når Tiny går til siden (fra Rune) (v2.479)

### [x] R386 · Rolig kamera: snur når Tiny går mot deg (fra Rune) (v2.478)

### [x] R385 · Rolig kamera: titte med gyro (fra Rune) (v2.477)

### [x] R384 · Rolig kamera: se oppover (Fra tester: Rune) (v2.476)

### [x] R383 · Rolig kamera: dra for å se deg fritt rundt (fra Rune) (v2.475)

### [x] R382 · Rolig kamera: fast side, dreier aldri av seg selv (fra Rune) (v2.474)

### [x] R381 · Hjelmlykten følger blikket (Fra tester: Rune) (v2.473)

### [x] R380 · BYGG-knappen lå bak PRØVEBENK (Fra tester: Rune) (v2.472)

### [x] R379 · Tiny går inn på hylla når broen slutter (Fra Rune, 25. des) (v2.471)
Dybden fra de ekte flatene i brettet (`ashoreOf`), høyden fra det faste dekket (`boxTop`).

### [x] R378 · Én tommel: finstyring på små flater (Fra Rune, valgt 25. des) (v2.470)
Ingen svingbue på små flater og nær kanter; kameraet står og glir bak når stikka slippes (`roomAround` i `onethumb_logic.js`).

### [x] R377 · Én tommel med gyro som ser seg rundt (Fra Rune, valgt 25. des) (v2.469)
Telefonens vinkel løsner blikket fra gangretningen (`gyrolook_logic.js`); på i oppsett B.

### [x] R376 · Én tommel og PRØVEBENK (Fra Rune, valgt 24. des) (v2.468)
Stikka svinger Tiny og kameraet sammen (`onethumb_logic.js`); styring og kamera justeres på skjermen i oppsett A og B (`bench_logic.js`). Venter på Runes test: blir Én tommel standard?

### [x] R375 · Tiny opp bratte broer (Fra Rune, valgt 24. des) (v2.467)
Framoverbøyd med hendene på lårene opp til ca. 40°, hender og føtter på planken over det (`slope_ik.js`, samme tak-motor som klatringen).

### [x] R374 · Tiny ser på trollmannen (Fra Rune, 23. des) (v2.466)
Tiny snur seg ikke tilbake i mål, og vender kroppen mot trollmannen til stjernen flyr (`heroDir`, `lookYaw`).

### [x] R373 · Tydelig beskjed når Tiny faller i en bonusrunde, og mer avstand i PRØV-filmen (Fra Rune, 23. des) (v2.465)
Først hva som skjedde, så at broen er bestått; linja «Bonus: bar n av 3 tunge sekker» på kortet. Filmen viser minst 3,4 enheter i høyden rundt Tiny (`roomH`).

### [x] R372 · Tydelig materiale på broene (Fra Rune, valgt 23. des) (v2.464)
Ett atlas og ett tegnekall i PRØV (`build_atlas.js`), samme maling på broen i rommet (`build_tex.js`).

### [x] R371 · Klatring som en klatrer (Fra Rune, valgt 23. des) (v2.463)
Hender og føtter har faste punkter i veggen og flyttes ett om gangen (`climb_ik_logic.js`, `climb_ik_view.js`). Fysikken er urørt.

### [x] R370 · Mine broer: skuffen på byggeskjermen (Fra Rune, valgt 23. des) (v2.460)
**Gjort:** broer som holder i PRØV lagres per sted (`tlm.mybridges`, inntil 12), skuffen viser småbilder med pris og stjerner, ett trykk legger broen på brettet (kan angres). **Gjenstår:** Runes dom på iPhone; mulig neste steg: modellhylla i Dukkehuset (skisse C) og deling med lenke.

### [x] R369 · Dodraugen «Titteren» på badet (Fra tester: Rune, valgt 23. des) (v2.459)
**Gjort:** grønn figur med to store øyne kikker over dokanten når tiny står høyt med sikt til doen (nivå 1 og 4). Regler i `draug_logic.js` (høyde, sikt, høyst én gang per runde, 40 % sjanse etter første gang), modell i `draug_view.js`, valg `draug`. **Gjenstår:** Runes dom: morsom nok, passe sjelden?

### [x] R368 · Gyro: jevnere når du ser deg rundt (Fra Rune, 23. des) (v2.458)
**Bakgrunn:** Rune: gyroen ble vanskeligere og rykket under vanlig utkikk. **Gjort:** styrke etter fart (R367) av som standard; vridningen slippes jevnt ut over bildene (`even` i `gyro_logic.js`). **Gjenstår:** Runes dom på iPhone.

### [x] R367 · Gyro: styrke etter fart (Fra Rune, valgt 23. des) (v2.457)
**Gjort:** valgt styrke ganges med 0,6 under 10 grader/s og 1,6 over 60, rett linje imellom (`accelOf` i `gyro_logic.js`). Av i Admin (`gyroaccel`). **Å følge med på:** små vridninger under 8° som går raskt ut og sakte tilbake, flytter blikket litt. **Gjenstår:** Runes dom på iPhone.

### [x] R366 · Rydde hovedmenyen (Fra Rune, 23. des) (v2.457)
**Bakgrunn:** 11 knapper. **Gjort, valgt av Rune:** SPILLUTVIKLING samler NYTT, RETTELSER og TESTLAB (BETA 1, BETA 2, 3D-LAB); LEKEROM i DUKKEHUSET; AVSLUTT fjernet; NYTT SPILL liten og nederst. BYGGESKOLEN er fortsatt under VELG BRETT. Layouttesten måler hovedmenyen og at alle knapper kan nås.

### [x] R365 · Gyro: raskere svar (Fra Rune, valgt 23. des) (v2.456)
**Bakgrunn:** forslag 1 i `BACKLOG.md` («Gyro: lære av andre spill»). **Gjort:** bare langsom vridning glattes, og sperren under 1,2 grader/s er en myk overgang. Forsinkelse 37 → 0 ms i `test_gyro.mjs`. **Gjenstår:** Runes dom på iPhone; så forslag 2 (styrke etter fart).

### [x] R362 · Bygg om de 9 gamle byggestedene til rutenett (Fra Rune, etter R361)
**Bakgrunn:** 11 av 35 steder mangler rutenett i brettfila. `bro1` (Hyllebroen) og `kjokken1` (Kjøkkenbroen) får det når brettet lastes (`grid_play.js`) og har alt den nye skjermen; de mangler bare eget oppdrag. De 9 andre bruker den gamle skjermen (tape, ledd): `barn1` (barnerom), `kjokk1` (kjokken), `trapp1`, `trapp2a`, `vippe1`, `vippe2a`, `bad1` i `bad2`, og de to stedene i `kontroll`. De har derfor heller ikke sekkrunder, trollmann eller det nye brofestet.
**Krav:** (1) hvert sted får `grid` med mål (`stage`), budsjett og prøvd fasit (`grid.solution`), broene først, så Trapp (mønster: `lab2`) og Vippe (mønster: `lab3`); (2) nivåene kan fortsatt fullføres, også på Ekspert (den harde veien), og gås med `walk_route`; nivå 4–6 lages på nytt med `make_variants`; (3) et bygg spilleren alt har bestått, forsvinner ikke: stedet er fortsatt løst, og delene kommer tilbake til lageret; (4) `test_boardfasit.mjs` dekker de nye stedene; (5) når ingen steder bruker den lenger, slettes den gamle skjermen og TAPE/LEDD-koden, i en egen utlegging.
**Ferdig når:** alle 35 steder bruker samme byggeskjerm og fysikk.

### [x] R363 · Byggeinnstillinger i Admin (Fra Rune, etter R362)
**Krav:** (1) alle byggevalg flyttes til gruppen `admin`, så spillerne ikke ser dem; (2) det nye er standard for alle (gjort i R361, `migrateNewBuild`); (3) hver flytting oppdaterer `docs/INNSTILLINGER.md`; (4) lyd og hjelp som ikke bare gjelder bygging, blir stående.
**Ferdig når:** ⚙ har ingen byggegrupper for vanlige spillere.

### [x] R364 · Dukkehuset: se hvor langt du er kommet (Fra Rune, etter R363)
Rune valgte kladd A av fire (Dukkehuset, Høydemåleren, Stien, Samlehylla). **Krav:** (1) et hus i snitt med ni rom, tre i hver etasje, nivå 1 nederst til venstre og motgiften på loftet; (2) klart rom lyser med stjernene du fikk, neste rom har gul ramme, resten er mørke skygger; (3) etter hvert nivå tennes rommet, og tiny går til neste rom; stor knapp NESTE: NIVÅ N; kan hoppes over med ett trykk; (4) åpnes også fra hovedmenyen; trykk på et rom du har klart, starter det igjen; (5) stående og liggende på iPhone, norsk og engelsk; (6) når alle ni lyser, lyser loftet.
**Ferdig når:** skjermen vises etter nivå 1–9 og fra menyen, og tester og boot er grønne.


> **Prinsipp (fra Rune 19.12.2026): bygging er samme spill.** Broer og bygging skal være en like viktig del som resten av spillet, ikke et eget spill. Fysikk, flyt og spillglede skal bli bedre og bedre (målet: minst 200 % bedre enn i dag). Spillet skal flyte: ingen rykk og napp, det skal se fint ut og være morsomt. Flyt, fysikk og spillforståelse går foran nye småfunksjoner. BETA 1 (sted 8) og BETA 2 (sted 16) er lekeplassen for nye byggeidéer, men nye eksperimenter der venter til alle broene har samme funksjoner, fysikk og spillforståelse (R310–R317 ferdig).

## Ferdige punkter

### [x] R361 · BETA 1 og 2 på alle brett (Fra Rune) (v2.451)
Standard overalt: Bygg i verden, 3D-filmen, trollmannen, forklaringen av sekkrundene, hopp tilbake når broen ryker, brofysikken (stav for stav, stive biter) og brofestet (R269). Gamle valg settes til det nye én gang (`migrateNewBuild`). **Målt:** fasiten består med alle laster på alle 24 rutenett-steder; broen beveger seg høyst 0,012 ved kanten på de vanlige brettene. **Rettet underveis:** på vanlige brett ble 3D-broen og trollmannen skjult som «ting foran byggeflaten», så tiny gikk i løse lufta (`worldHide`, `userData.buildFilm`). «Beste bygg» beholder lista hvert sted hadde. **Kjent:** når kameraet svinger over et høyt fagverk, dekker en bjelke bildet et øyeblikk (som i BETA 2).

### [x] R351 · Si tidlig hvorfor tiny går runde på runde (Fra tester: Rune, v2.433) (v2.436)

**Bakgrunn:** Rune (v2.433): det bør komme tidligere fram hvorfor tiny går runde etter runde (sekkrundene: STOR SEKK 1 av 3 …). I dag ser spilleren først teksten midt i prøven.

**Krav:**
1. Når PRØV starter (før første runde), vises kort og tydelig at broen prøves med flere sekker som blir tyngre, f.eks. «Broen prøves 3 ganger: sekken blir tyngre hver gang» (antall fra stedet), mens filmen starter (ikke en sperre spilleren må trykke bort).
2. Mellom rundene: en kort, tydelig overgang («Holdt! Nå en tyngre sekk: 2 av 3»), synlig i 3D-filmen og på byggeskjermen.
3. Tekst nevner knappene (PRØV), ikke taster; norsk og engelsk.
4. Delt kode (alle Bygglab-steder med flere sekker).

**Ferdig når:** skjermbilde (iPhone 14) fra lab16 som viser forklaringen i starten og mellom rundene; test for teksten/antallet; `npm test` og `npm run boot` grønne; NYTT-rad (norsk og engelsk) med test i BETA 2 (lab16).

**Gjort:** `build_sackcap_logic.js`/`build_sackcap_view.js`: når PRØV starter står det øverst (byggeskjermen og 3D-filmen) at broen prøves flere ganger med tyngre sekk (1 av 3 …), og ved hver ny runde «Holdt! Nå en tyngre sekk …». Ingen sperre, blekner selv. SETTINGS `buildsackcap`, logEv «R351 …», test `test_sackcap.mjs`, NYTT-rad.

### [x] R360 · Gyro: svingen blir stående når telefonen rettes opp (Fra Rune) (v2.449)
Rune valgte «Svingen blir stående» framfor «Hold vridd for å svinge». **Gjenstår:** dom fra ekte iPhone (grensen er 8°, `STAY.arm`).
### [x] R359 · Kameraet glir bak tiny når han går langt til siden (Fra Rune) (v2.448, prøve)
Rune valgte «Rolig, etter 60 grader». Kursen i rommet holdes fast mens kameraet svinger. **Gjenstår:** dom fra ekte iPhone.
### [x] R358 · Tiny snur seg dit du ser (Fra Rune) (v2.446)
Rune valgte «Hodet, så kroppen». Bare når tiny står stille, og bare av blikk du dreier selv (tommel, gyro, mus).
### [x] R357 · Lesbar tekst i byggeskjermen og luft mellom trollmannen og tiny (Fra tester: Rune) (v2.440)
Tre meldinger på BETA 2 (v2.437). Hvit skrift på mørk bunn for hjelpetekst, kostnad og materialpris; trollmannen står 2,4 enheter fra målet.
### [x] R356 · Gyro som finsikte (Fra tester: flere, via Rune) (v2.439, prøve)

**Bakgrunn:** testere synes tommelnavigasjonen er tung; høyre tommel må både dra kameraet og trykke TA/HOPP/GREP. **Gjort:** «Gyro: finsikte» i ⚙ → Styring og i ★ Favoritter, standard av. **Dom:** virker på Runes iPhone (22. des, fra v2.443). Styrke og standard kan vurderes senere.
### [x] R355 · Snitt-fps per rom låste seg på 25 (Fra Rune, gjennomgang av ytelse) (v2.438)

**Bakgrunn:** antall bilder og tid hadde hvert sitt tak i lagringen, så snittet gikk mot 25 fps uansett. **Gjort:** ett felles tak (`addRoomFps`), gamle snitt nullstilt. Tallene «25 fps» for Stue, Barnerom og Kjøkken i eldre rapporter og i `docs/YTELSE.md` kan ikke brukes; ny spilløkt i rommene gir ekte tall.
### [x] R354 · Jevnere når broen ryker (Fra tester: Rune, v2.436) (v2.437)

**Bakgrunn:** Rune (v2.436): «hakket en del ved kollaps også». **Gjort:** `build_kollaps_logic.js`: én myk sakte film per kollaps (aldri full stopp), byggeskjermens usynlige tegning hoppes over bak 3D-filmen, og `dodgeZ`/`bodyHits` er raskere med samme svar. Valg `buildkollaps` (Admin). Test: `test_kollaps.mjs`, `tools/live_r346_hakk.cjs` (tall i CHANGELOG).
### [x] R353 · Trollmannen sender tiny tilbake, ingen kameraklipp (Fra tester: Rune, v2.436) (v2.437)

**Bakgrunn:** Rune (v2.436): kamera og figur ble kastet tilbake til andre siden mellom sekkrundene; vil ha en trollmann-leke som sender tiny tilbake og et kamera som panorerer, uten hopp. **Gjort:** `build_wizard_logic.js`/`build_wizard_view.js`: tiny blir en stjerne som flyr tilbake (2,1 s), 3D-kameraet gjør én reise etter den, og alle rene klipp i filmen er byttet med buer over broen. De andre stedene: byggeskjermens filmkamera viser hele broen og følger stjernen. Valg `buildwizard`, først i Byggeskolen. Test: `test_wizard.mjs`, `tools/live_r353_troll.cjs`.
### [x] R352 · Tiny går fortsatt litt gjennom plankene (Fra tester: Rune, v2.433) (v2.435)

**Bakgrunn:** Rune (v2.433): tiny går fortsatt litt ned i plankene. **Gjort:** `build_r352_logic.js`: sålene (ikke bare rota) måles mot plankene; kroppen løftes mykt og hvert bein rettes. Målt i lab16 (fasiten, bøyer mye, ryker): 488/339/539 bilder over 0,02 → 0/0/0. Test: `test_r352.mjs`, `tools/live_r352_fot.cjs`.
### [x] R350 · Tiny og plankene faller gjennom gulvet når broen ryker (Fra tester: Rune, v2.433) (v2.434)

**Bakgrunn:** Rune (v2.433): når broen ryker, faller tiny og plankene gjennom gulvet i 3D-filmen. **Gjort:** `build_floor3d_logic.js` (`groundUnder`, `feetOn`, `restBit`): 3D-tiny og bitene lander på gulvet og blir liggende; fysikken uendret. Målt i lab16: 272/324 bilder under gulvet → 0/0. Test: `test_floor3d.mjs`, `tools/live_r350_gulv.cjs`.
### [x] R349 · Ingen kamerahopp når en ny runde starter (Fra tester: Rune, v2.431) (v2.433)

**Bakgrunn:** Rune (v2.431): «noe kamerahopping når han snur/starter på nytt». **Gjort:** ny sekkrunde er ikke lenger et rent klipp; vinkelen beholdes og kameraet glir tilbake (`roundGlides`). Test: 0 rene klipp de første 4 s av ny runde.
### [x] R348 · Rød glød i stedet for sprekker (Fra tester: Rune, v2.431) (v2.432)

**Bakgrunn:** Rune (v2.431, iPhone, BETA 2): sprekk-tegnene fra R340/R345 så fortsatt rare ut; litt rød farge på materialet er bedre. **Gjort:** de samme høyst 3 stavene nær brudd får en rød glød (byggeskjermen og 3D-filmen), ingen sprekker eller biter; admin `buildstrainglow` av gir R345-merkene.
### [x] R346 · PRØV i 3D hakker fortsatt, særlig når broen ryker (Fra tester: Rune, v2.427, etter R345) (v2.431)

**Bakgrunn:** Rune (v2.427, iPhone, BETA 2): det hakker fortsatt noe under PRØV i 3D-filmen, mest når broen ryker. R337 senket rykkene rundt brudd, men nye ting har kommet til (R339 broen blir stående, R340 merker, R341 lyd, R342 tiny hopper/griper).

**Krav:**
1. Mål i Playwright (iPhone 14-profil, CPU-struping som i R337) med en bro som ryker i lab16: verste bilde og antall bilder over 33 ms, før og etter, gjennom hele PRØV (start, last på, første brudd, kollaps, tiny hopper tilbake).
2. Finn og fjern det som koster (nye meshes/shadere, logging, lyd, partikler, skygger, garbage per bilde, fysikk-substeg ved brudd). Forvarm det som må forvarmes.
3. Mål: ingen bilder over 50 ms og færre enn 3 over 33 ms rundt brudd og kollaps; tallene i CHANGELOG.
4. Delt kode, gjelder alle Bygglab-steder.

**Ferdig når:** målingen viser kravene over i lab16 med en bro som ryker; et verktøy/test som kan kjøres igjen (`tools/live_…`); `npm test` og `npm run boot` grønne; NYTT-rad (norsk og engelsk) med test i BETA 2 (lab16).

### [x] R347 · Filmkameraet glir filmatisk, uten brå hopp (Fra tester: Rune, v2.427) (v2.430)

**Bakgrunn:** Rune (v2.427): filmen i PRØV er bedre enn før, men fortsatt preget av brå hopp mellom vinkler («jump shots») og ikke filmatisk god ennå.

**Krav:**
1. Færre klipp: kameraet holder én vinkel lenger og beveger seg med rolige kjøringer (dolly/sving) med myk akselerasjon og nedbremsing i stedet for å hoppe; bytte av vinkel bare ved viktige øyeblikk (last kommer på, første brudd, kollaps eller mål), og da helst som mykt glid eller en kort overgang, aldri et hopp midt i en bevegelse.
2. Ingen rykk i kameraet: posisjon og blikkpunkt glattes (begrens fart og akselerasjon), også når målet (tiny, lasten, bruddet) hopper.
3. Sakte film ved brudd beholdes, men inn- og utgang er myk.
4. Delt kode (`build_cine3d_logic.js`, `build_camtake_logic.js` m.fl.); å ta over kameraet (R338) virker som før.

**Ferdig når:** node-test som viser at kameraets posisjon og blikkpunkt ikke hopper (maks endring per bilde under en grense) og at det er få klipp per PRØV; Playwright-video/bildeserie fra lab16 som viser rolige kjøringer; `npm test` og `npm run boot` grønne; NYTT-rad (norsk og engelsk) med test i BETA 2 (lab16).

### [x] R345 · Færre og tydeligere belastningsmerker, lette for mobilen (Fra tester: Rune, v2.427) (v2.429)

**Bakgrunn:** Rune testet v2.427 i BETA 2 (lab16) på iPhone: merkene fra R340 (sprekker, fliser, støv, gnister) dukker opp på svært mange staver samtidig, både på byggeskjermen og i 3D-filmen. Det gir lite mening, ser rart ut (små hvite/brune flak spredt over hele broen) og koster trolig mye CPU.

**Krav:**
1. Bare de stavene som faktisk er nær å ryke viser merker: høyest de 3 mest belastede (over terskelen) om gangen, og terskelen hevet (f.eks. fra 80 %); resten er rolige. Én stav, ett tydelig tegn (f.eks. én sprekk som vokser, eller noen få fliser rett før brudd), ikke spredte flak.
2. Merkene skal være lesbare: de skal sitte på staven (ikke svevende rundt), følge den, og bli kraftigere jo nærmere brudd.
3. Billig: fast lite budsjett av partikler/meshes (gjenbruk, ingen nye objekter eller shadere per bilde under PRØV); mål kostnaden i Playwright før/etter (iPhone 14-profil) med en tung bro i lab16.
4. Delt kode (byggeskjerm og 3D-film, alle Bygglab-steder); `buildstrain` og `buildstrainfrom` beholdes.

**Ferdig når:** skjermbilde fra lab16 med en bro under tung last viser merker på høyst 3 staver, alle nær brudd; målingen viser lavere kostnad enn v2.427; node-test for utvalget (høyst 3, terskel); `npm test` og `npm run boot` grønne; NYTT-rad (norsk og engelsk) med test i BETA 2 (lab16).

### [x] R339 · Broen blir stående i verden, og tiny hopper tilbake når den ryker (Fra Rune, Brobygging 2.0 del 1, kjøres etter R337/R338) (v2.427)

**Bakgrunn:** Rune ba 20.12 om full kapasitet i neste runde. Brobygging 2.0 del 1 (BACKLOG) er delvis på plass: Bygg i verden (R303–R306, R316) og 3D-tiny i PRØV (R304). Det som gjenstår er at broen blir en del av verdenen: den står igjen etter bygging, og et brudd under gangen setter ikke spilleren tilbake til start.

**Krav:**
1. Kartlegg først hva som finnes i dag (`build_world_logic.js`, `build.js`, Bygglab-stedene) og hva som skjer med broen etter bestått PRØV og etter at byggeskjermen lukkes.
2. Etter bestått PRØV står broen igjen i 3D-verdenen (samme form og materiale), og tiny kan gå over den igjen med stikka. Den forsvinner ikke når du går fra og tilbake til stedet i samme økt.
3. Ryker broen mens tiny går over den i verdenen (ikke i PRØV), hopper han tilbake til kanten han kom fra, og broen blir som før han gikk. Ingen straff, men det logges med `logEv`.
4. Først i Byggeskolen (lab1–lab16) i delt kode; ut på de vanlige brettene bare når Rune ber om det. Ingen rykk (R324/R331).

**Ferdig når:** Playwright (iPhone 14) i et Bygglab-sted viser broen igjen etter PRØV, at tiny går over den med stikka, og at et brudd setter ham tilbake på kanten med broen hel; node-test for tilstanden; `npm test` og `npm run boot` grønne; NYTT-rad (norsk og engelsk).

### [x] R342 · Tiny går ekte på broen: hopper over sprekker og griper tak i kanter (Fra tester: Rune, v2.419, høyeste prioritet etter R337) (v2.426)

**Bakgrunn:** Rune (samtale 20.12, etter rapporten i R337): spillgleden forsvinner når tiny hakker og går gjennom broen; det ser ikke ekte ut. Vi skal gå PÅ broen. R337 fjerner hakket og holder føttene oppå plankene. Dette punktet gjør bevegelsen troverdig når broen endrer seg under ham: «Er det en sprekk, hopper han over. Er det en høyde, må han gripe tak i noe. Dette skal se bra ut, mye bedre enn i dag.» Bygger på R320 (går, kryper, drar seg opp bakker) og R331 (jevn 3D-film).

**Krav:**
1. Tiny går alltid oppå dekket, i både 2D (byggeskjermen) og 3D (Bygg i verden og filmkameraet): aldri føtter eller kropp gjennom planker eller staver, heller ikke når de bøyer seg, ryker eller faller.
2. Sprekk eller glipe i dekket foran ham (en stav har røket, eller et ledd har sklidd): han stopper kort, tar sats og hopper over hvis glipen er kort nok; ellers stopper han og ser bekymret ut, eller faller hvis gulvet forsvinner under ham. Ikke går rett gjennom luft.
3. Høydeforskjell foran ham (et ledd har sunket, en kant står opp): små trinn går han, større trinn griper han tak i kanten og drar seg opp (synlig grep med hendene), og ned hopper han.
4. Når han faller, griper han etter nærmeste stav eller kant innenfor rekkevidde og kan henge og dra seg opp (som R320-grepet), ellers faller han.
5. Animasjonene er jevne (ingen rykk, jf. R324/R331), og de bruker R301-ansiktene (spent, sjokkert, jubel). Ingen bilder over 50 ms (jf. R337).
6. Delt kode, testes i Byggeskolen (lab16 med Runes bygg fra R337, og et par andre steder); viktige hendelser logges med `logEv` (hopp over sprekk, grep, fall).

**Ferdig når:** Playwright (iPhone 14) med Runes bygg i lab16 og et bygg som ryker på midten viser: 0 bilder med føtter eller kropp under dekket, minst ett hopp over en sprekk og ett grep i en kant, i en filmstripe som sendes Rune; node-tester for valgene (gå, hopp, grip, fall); `npm test` og `npm run boot` grønne; NYTT-rad (norsk og engelsk) med test i BETA 2.

### [x] R341 · Lyd som bygger spenning på broen (Fra Rune, Brobygging 2.0 del 4) (v2.425)

**Bakgrunn:** Fra Runes idéliste: knirk som blir tettere jo nærmere broen er bruddet, et stille øyeblikk rett før den ryker, og en komisk lyd når tiny lander.

**Krav:**
1. Knirket følger den høyeste belastningen på broen: svakt og sjeldent når broen tåler lasten godt, tettere og høyere nær grensen, og med egen klang per materiale (tre, stål, tau).
2. Kort stillhet (ca. 0,3 s) rett før første brudd, så bruddlyden; en komisk landingslyd når tiny faller ned eller lander i mål.
3. Lager lyd selv (WebAudio, ingen nye filer), følger «Lyd på» og volumet; ingen ekstra hakk.
4. Delt kode, testes i Byggeskolen; logges med `logEv`.

**Ferdig når:** node-test for hvordan knirket avhenger av belastningen; Playwright i lab16 viser ingen feil, og målingen viser ingen nye bilder over 50 ms; `npm test` og `npm run boot` grønne; NYTT-rad (norsk og engelsk).

### [x] R340 · Belastningen synes uten fargeskift: bøy, knirk og sprekker (Fra Rune, Brobygging 2.0 del 4) (v2.424)

**Bakgrunn:** Belastning skulle vises uten at materialet skifter farge. **Gjort:** staver nær grensen får sprekker, fliser og støv (tre), gnister (stål), frynser og skjelving (tau) på byggeskjermen og i 3D-filmen, i delt kode; valg `buildstrain` (standard på), logEv; ingen ny shader i PRØV.
### [x] R344 · BETA 1 og BETA 2 åpne for alle (Fra Rune) (v2.423)

**Bakgrunn:** En ny spiller fikk BETA 2 låst («Bestå Mesterprøven først») og så bare stedet dempet. **Gjort:** BETA-stedene (lab8, lab16) låses aldri; resten av Byggeskolen låses opp som før.
### [x] R337 · Hakk og tiny i plankene når treet sprekker i BETA 2 (Fra tester: Rune, v2.419) (v2.422)

**Bakgrunn:** Rapport fra Rune (v2.419, iPhone, Byggeskolen sted 16 BETA 2, tilbakemelding 7d494e6a, samme sak som 6ebf3256): PRØV går fint til trefagverket begynner å sprekke under de tyngre sekkene; da hakker det kraftig (verste bilde 113 ms, 6 bilder over 33 ms; i en rapport uten brudd var verste 32 ms), og tiny synker delvis ned i plankene. Loggen: 9 brudd, «bygg revnet st18», «bro_brudd løs del faller som stiv bit (8 kuler)», KJEMPESEKK brakk tre. Runes bygg: `TLM1.WzMsImxhYjE2IixbWy01MjUwLDE3NTBdLFstMzUwMCwxNzUwXSxbLTE3NTAsMTc1MF0sWzAsMTc1MF0sWzE3NTAsMTc1MF0sWzM1MDAsMTc1MF0sWzUyNTAsMTc1MF1dLFtbMiw5LDBdLFszLDEwLDBdLFs0LDExLDBdLFs1LDEyLDBdLFs2LDEzLDBdLFs3LDE0LDBdLFs4LDE1LDBdLFs5LDEwLDBdLFsxMCwxMSwwXSxbMTEsMTIsMF0sWzEyLDEzLDBdLFsxMywxNCwwXSxbMTQsMTUsMF0sWzAsOSwwXSxbMTUsMSwwXSxbOSwzLDBdLFsxMCw0LDBdLFsxMSw1LDBdLFsxMyw1LDBdLFsxNCw2LDBdLFsxNSw3LDBdXV0.557kcu`. Innstillinger: Bygg i verden på, kraftig vinkel, FOV 70, maur som last, trekanthjelp av, glass 1,5, lyd av.

**Krav:**
1. Gjenskap i Playwright (iPhone 14) med byggekoden over (LIM INN) i lab16 og Runes innstillinger; mål verste bilde og bilder over 33 ms i PRØV, spesielt rundt første brudd, og finn hva som koster (brudd-hendelser, nye meshes/shadere for løse deler, logging, lyd, filmkameraets sakte film).
2. Fjern hakket i delt kode: et brudd skal ikke gi bilder over 50 ms på iPhone 14-profilen, og løse deler skal ikke lage nye shadere midt i PRØV (forvarm eller gjenbruk).
3. Tiny (3D og 2D) skal stå på plankene også mens staver bøyer seg og ryker, aldri med føttene under dekket (jf. R331 sin måling «føtter under dekket»).
4. Mål før og etter med samme verktøy; tallene i CHANGELOG.

**Ferdig når:** Playwright-målingen med Runes bygg viser ingen bilder over 50 ms rundt bruddene og 0 bilder med føtter under dekket; node-/live-test som fanger det; `npm test` og `npm run boot` grønne; NYTT-rad (norsk og engelsk) med test i BETA 2 (lab16).

### [x] R343 · «Bygg i verden» på som standard i Byggeskolen (Fra Rune, en annen tester så gammelt utseende) (v2.421)

**Bakgrunn:** En annen tester så den gamle flate byggeskjermen i BETA-stedene, fordi «Bygg i verden» var av som standard og bare Rune hadde slått det på. **Gjort:** uten eget valg er det på i Byggeskolen og av på andre brett (`worldChoice`); eget valg under ⚙ gjelder overalt.

### [x] R338 · Spilleren tar over filmkameraet (fra Rune, BACKLOG 2026-12-19) (v2.420)

**Bakgrunn:** Rune ønsker at han selv kan styre kameraet mens tiny går over broen i PRØV. I dag styrer filmkameraet (R300/R318/R327, `build_cine3d_*`, `build_c3smooth_logic.js`) alt.

**Krav:**
1. Zoomer spilleren med to fingre eller drar i skjermen under PRØV, stopper filmkameraet, og bildet står der spilleren satte det resten av prøven, også i sekkrundene (spilleren kan fortsatt zoome og dra).
2. Neste gang PRØV trykkes, starter filmkameraet igjen.
3. Ingen rykk i overgangen (bruk R331-glattingen); fungerer med stikke/fingre uten tastatur; gjelder alle Bygglab-steder (delt kode), testes i Byggeskolen.
4. Logges med `logEv` («filmkamera tatt over»). En kort hjelpetekst første gang er valgfri og skal nevne fingrene, ikke taster.

**Ferdig når:** Playwright (iPhone 14) i et Bygglab-sted viser at et drag/klyp under PRØV stopper filmkameraet til prøven er ferdig og at det starter igjen ved neste PRØV; node-test for tilstanden; `npm test` og `npm run boot` grønne; NYTT-rad (norsk og engelsk).

### [x] R334 · Det hakker mye i BETA 2 (Fra tester: Rune, v2.414, etter R333) (v2.419)

**Bakgrunn:** Rapport fra Rune (v2.414, iPhone, BETA 2, tilbakemelding fef126e3): «hakker veldig mye», også etter R331 (jevn 3D-film). Rapporten viser 60 fps i snitt i byggeskjermen, men verste bilde 130 ms (målt da flagget ble åpnet), 71 shadere og 53 tegnekall. Runes innstillinger: Bygg i verden på, kraftig vinkel på byggeskjermen, synsfelt 70°, maur som last på, FPS vist. Prinsippet «bygging er samme spill»: alt skal flyte.

**Krav:**
1. Mål i Playwright (iPhone 14) i BETA 2 med Runes innstillinger: bygging, VIS LØSNING/LEGG TIL NESTE BIT, PRØV med 3D-filmen og sekkrundene. Tell lange bilder (over 33 ms og over 50 ms) og finn hva som skjer i de bildene (logEv «hakk … etter»).
2. Finn og fjern årsakene (f.eks. ny kompilering av shadere, nye objekter per bilde, tegning av hele broen eller verdenen på nytt, skygger, maur som last, store DOM-endringer).
3. Hakk-loggen i rapporten skal si hva som skjedde i det lange bildet tydelig nok til å finne årsaken neste gang.
4. Ingen endring i fysikk eller utseende utover det som trengs.

**Ferdig når:** målingene før og etter står i CHANGELOG (tydelig færre lange bilder), `npm test` og `npm run boot` grønne, NYTT-rad med test i BETA 2.

### [x] R333 · LEGG TIL NESTE BIT stopper med «dup» i BETA 2 (Fra tester: Rune, v2.414) (v2.418)

**Bakgrunn:** Rapport fra Rune (v2.414, iPhone, Byggeskolen sted 16 BETA 2, tilbakemelding f97d0de8): LEGG TIL NESTE BIT virker ikke. Loggen viser «vis løsning bit 1 feilet: dup» mange ganger på rad, mens byggekoden i rapporten er tom (`TLM1.WzMsImxhYjE2IixbXSxbXV0`). `addPiece` (`labpieces_logic.js`) feiler fordi `gAddRod` mener det allerede ligger en stav mellom de to knutene, men `boardKeys` (som hopper over veibanen og sammenligner materiale) sier at biten ikke ligger der, så knappen står fast på bit 1. I node (test_labhint_pieces.mjs og med veibane på) går alle 16 steder fint, så forskjellen ligger i spillets tilstand: Runes innstillinger var Bygg i verden på, kraftig vinkel, maur som last, trekanthjelp av. Mulige årsaker: veibane-staver (`deck`) eller usynlige/skjulte staver i `B.rg` som ikke er med i byggekoden, en stav med annet materiale på samme plass, eller at `getB(active)` er et annet brett enn det som tegnes.

**Krav:**
1. Gjenskap i Playwright (iPhone 14) i BETA 2 med Runes innstillinger og et tomt brett, og finn hvilken stav som gir «dup».
2. Rett årsaken i delt kode, slik at LEGG TIL NESTE BIT legger alle bitene på alle Bygglab-steder (lab1–lab16), også med Bygg i verden på og etter PRØV/NULLSTILL.
3. Står det allerede en stav på plassen (annet materiale eller veibanen), skal biten enten regnes som lagt eller byttes til riktig materiale, aldri stå fast. Ingen evig løkke med samme melding.
4. Node-test som dekker tilfellet (med veibane og med en stav av annet materiale på samme plass).

**Ferdig når:** Playwright-sjekken legger alle bitene i BETA 2 og et par andre Bygglab-steder med Runes innstillinger; den nye node-testen er grønn; `npm test` og `npm run boot` grønne; NYTT-rad (norsk og engelsk) med test i BETA 2.

### [x] R335 · Fagverket i BETA 2 holder ikke (Fra tester: Rune, v2.414, etter R330) (v2.417)

**Bakgrunn:** Rune (samtale, v2.414): etter R330 (trekanter bærer, v2.413) ryker fagverket han bygger i BETA 2 fortsatt. R330 målte at et fagverk bærer klart mer enn en flat rad (stål ×80 mot ×28, blyant ×14 mot ×4), men det var bygg laget av agenten, ikke Runes eget. Runes bygg er ikke med i rapportene (byggekoden var tom), så Rune sender en rapport med ⚑ rett etter PRØV, så bygget er med.

**Krav:**
1. Bruk Runes bygg fra en rapport (byggekoden `TLM1…`) når den finnes; ellers lag tre typiske fagverk slik en spiller tegner dem i BETA 2 (Pratt, Warren med vertikaler, høy og lav), med blyant og stål.
2. Mål hva som ryker først (knute, stav, feste mot kanten) og hvorfor. Er det festene mot kanten (jf. R269) eller ledd i knutene, skal det stå tydelig.
3. Juster slik at et fornuftig tegnet fagverk i BETA 2 holder figuren med sekk i første runde, uten at en flat rad blir sterk igjen (R330 skal holde).
4. Gi spilleren forståelse: når et fagverk ryker, viser filmen/hintet hvilken del som ryker og hvorfor.

**Ferdig når:** node-test med de typiske fagverkene (holder i første runde, flat rad ryker), tallene i CHANGELOG, `npm test` og `npm run boot` grønne, skjermbilder fra BETA 2 sett på, NYTT-rad.

### [x] R336 · ⚑ åpen for alle spillere (Fra Rune) (v2.416)

**Bakgrunn:** En ny spiller prøvde å melde feil med ⚑, men meldingen kom aldri fram: uten tester-kode sender spillet ingenting. Rune: åpne for alle brukere, han går gjennom meldingene uansett.

**Gjort:** første gang en spiller uten kode sender med ⚑, lager spillet en egen kode for telefonen (`s-` + 10 tilfeldige tegn, `ensureCode` i `feedback_send.js`); kodefeltet i ⚑-boksen er borte. Databasen godtar slike koder (`tlm_private.is_tester`), med 40 meldinger per kode og 200 per time fra alle egne koder til sammen. AI-bildetolking er fortsatt bare for registrerte testere. Testet i `test_feedback.mjs` og i Playwright (iPhone 14: ingen kode før, egen kode etter, meldingen sendt).

### [x] R332 · ⚙ viser det som hører til der du er øverst: bygging først når du bygger (Fra Rune, etter R330 og R331) (v2.415)

**Bakgrunn:** Rune ønsker at innstillingsknappen ⚙ er litt dynamisk: når han er inne på en bro (byggeskjermen, Byggeskolen/Bygglab, PRØV), skal bro- og bygginnstillingene komme øverst. Resten ligger under som i dag. I dag ligger mange byggevalg spredt, mest i gruppen «spill» (over 100 valg), og bare 7 i gruppen «bygging», så de er vanskelige å finne på mobil.

**Krav:**
1. Når ⚙ åpnes mens byggeskjermen er åpen (Byggeskolen, Bygglab-sted, et brett med bro, eller under PRØV), vises en gruppe «Bygging og broer» øverst med alle valg som gjelder bygging (film, filmkamera og 3D-film, sekker, stiv fysikk, stålro, blyant, Bygg i verden, gange, hint, osv.). Admin-valg blir i Admin.
2. Alle andre grupper ligger under som før, i samme rekkefølge. Utenfor bygging er rekkefølgen uendret.
3. Samme mønster der det er naturlig: det som hører til der du er, kommer først (f.eks. kamera i fri kameramodus). Løsningen er generell (valgene merkes med hvor de hører hjemme), ikke en egen liste i hver skjerm.
4. Fungerer med stikke + TA/HOPP/GREP + ⚙ på iPhone 14, og oppdateres i `docs/INNSTILLINGER.md` og `settings_text.js` (norsk og engelsk overskrift). Logg med `logEv` når ⚙ åpnes med bygging øverst.
5. Paritet: Byggeskolen og brettene får det samme (delt kode).

**Ferdig når:** en node-test sjekker at byggevalgene kommer først når konteksten er bygging og at rekkefølgen ellers er uendret; skjermbilder på iPhone 14 av ⚙ fra et Bygglab-sted og fra vanlig spill er sett på; NYTT-rad (norsk og engelsk); `npm test` og `npm run boot` grønne.

### [x] R331 · 3D-filmen i PRØV hakker, spretter, og tiny går gjennom bjelker (Fra Rune, v2.411, etter R329 og R330) (v2.414)

**Bakgrunn:** Rune (v2.411, BETA 2): når han trykker PRØV, hakker og spretter både 3D-filmen og tinys bevegelse mye. Han liker det filmen prøver på, men gjennomføringen er dårlig. Når tiny går over broen, går han av og til gjennom materialet (bjelkene). Gjelder 3D-filmkameraet fra R327/R328 (`build_cine3d_logic.js`, `build_cine3d_view.js`, 3D-tiny via `build_hero3d_logic.js` og `c3Car`/`heroFig` i `build.js`). Prinsippet «bygging er samme spill»: alt skal flyte.

**Krav:**
1. Mål først i BETA 2 (Playwright, iPhone 14, og R324-flytmålingen): bildetid og hakk (lange bilder), hvor mye kameraet hopper mellom bilder (posisjon og retning), og hvor mye 3D-tiny hopper i høyde og plass fra bilde til bilde. Skriv tallene i CHANGELOG.
2. Kameraet glir jevnt: ingen brå hopp innenfor et bilde, myke overganger mellom bilder (bare bevisste klipp), og siktlinjesjekken fra R328 skal ikke få kameraet til å rykke fram og tilbake (hysterese, glatting).
3. 3D-tiny beveger seg jevnt: fot-høyden og plasseringen glattes (fysikkens små sprett skal ikke vises som rykk), og ganglaget (R320) brukes også i 3D.
4. Tiny går aldri gjennom bjelker eller dekket: han står på det han går på, og deler som står i veien foran ham skjules eller gjøres gjennomsiktige i filmen, eller tiny plasseres riktig i forhold til dybden.
5. Finn og fjern det som gir hakk (f.eks. nye objekter per bilde, tegning av hele broen på nytt, skygger, ny kompilering av materialer).
6. Paritet: samme kode for alle brett der 3D-filmen er på.

**Ferdig når:** målingene før og etter står i CHANGELOG (hakk og hopp tydelig redusert), skjermbilder/kort bildeserie fra BETA 2 viser jevn film uten at tiny går gjennom bjelker, en node-test dekker glattingen, og `npm test` og `npm run boot` er grønne.

### [x] R330 · Trekanter bærer som i virkeligheten (Fra Rune, backlog «Fysikk først», etter R329) (v2.413)

**Bakgrunn:** Et fagverk (trekanter) skal tåle klart mer og bøye seg mindre enn en flat bjelke av samme materiale, fordi stavene bare trekkes eller presses. Stiv fysikk (R297/R309/R315) er standard, men det er ikke målt om fagverket nå slår den flate bjelken tydelig nok på lange spenn. Relevante steder i koden: `TRUSS_ALPHA` og `axial` i `build_phys.js`, materialene i `build_materials.js`.

**Krav:**
1. Mål (node, stiv fysikk): flat bjelke mot fagverk med samme materiale og omtrent samme pris på et langt spenn (sted 16) og et middels spenn, for tre, stål og blyant: største last før brudd og nedbøyning. Skriv tallene i CHANGELOG.
2. Juster fysikken (stive knuter, stavenes bøying, kapasitet langs staven) så fagverket tåler klart mer (mål: minst omtrent dobbelt så mye) og bøyer seg tydelig mindre enn den flate bjelken, mens en flat bjelke på et kort spenn fortsatt kan holde.
3. Kalibrer fasit, eksempelbroer, stjernebevis og hint på nytt der utfallet endres; leksjonene i Byggeskolen som lærer bort trekanter skal fortsatt lære det.
4. Ingen nye hakk, og paritet mellom Byggeskolen og brettene.

**Ferdig når:** en node-test viser at fagverket bærer minst omtrent dobbelt og bøyer seg mindre enn flat bjelke på sted 16, tallene står i CHANGELOG, `npm test` og `npm run boot` er grønne, og skjermbilder fra BETA 2 (sted 16) med fagverk og flat bjelke i PRØV er sett på.

### [x] R329 · Stålbroen roligere i selve fysikken (Fra Rune, backlog «Fysikk først») (v2.412)

**Bakgrunn:** R295 roet bare tegningen av stålbroen. I fysikken svinger stålkulene fortsatt (sted 8 og 16), og det rykker når tiny går over. Tidligere forsøk (før stiv fysikk ble standard i R309/R315): demping (`damp` 0,95 i stålet) halverte svingningene, men endret utfallet for stue1, bad1, barn2 og verksted1; stivere stål (flere delsteg) halverte nedbøyningen, men ga 37 røde tester. Nå er stiv fysikk standard overalt, så målingene må tas på nytt. Prinsippet «bygging er samme spill»: flyt og fysikk foran småfunksjoner.

**Krav:**
1. Mål først (node, med stiv fysikk): svingning (utslag og hvor lenge den varer) og nedbøyning for stålbroer på sted 8, sted 16 og et par vanlige brett, med og uten sekk. Skriv tallene i CHANGELOG.
2. Ro stålet i selve fysikken (demping, stivere stål eller begge), slik at svingningene minst halveres og broen kommer raskt til ro etter at tiny har gått av, uten at stålet blir urealistisk sterkt.
3. Kalibrer fasit, eksempelbroer, stjernebevis og hint på nytt der utfallet endres (som i R315), slik at hvert sted fortsatt har en løsning og poenget med stedet holder.
4. Ingen ny ytelseskostnad som gir hakk på mobil (R324-målingen), og samme fysikk i Byggeskolen og på brettene (paritet).
5. Admin-verdi under ⚙ for demping/stivhet hvis det er naturlig, logget med `logEv`.

**Presisering (målt i R329, `node tools/steel_calm.mjs`):** «svingningene» betyr den frie svingningen i stålet: etter at lasten er i mål (utslag og tid til ro), og mens lasten er på broen den delen som ligger over det lasten selv tvinger fram. Bevegelsen av midten mens tiny går over (`jit`) og ristingen i stålkulene (`bead`) er for det meste tvunget av lasten: med nesten overdempet stål (1 % av farten igjen etter 1 s, der ingen fri svingning overlever) er de nesten like store (jit: sted 8 0,0407 → gulv 0,0391, sekk ×2 0,0912 → 0,0874; sted 16 stål 0,0199 → 0,0128 og 0,0266 → 0,0231; verksted1 0,0596 → 0,0365 og 0,0778 → 0,0671; bead på gulvet innen 0,0001 av før), og midten følger tinys eget sprett på dekket (korrelasjon 0,6–0,85). Den frie delen over gulvet er minst halvert (sted 16 0,0071 → 0,0022, verksted1 0,0231 → 0,0088 og 0,0107 → 0,0037, sted 8 ×2 0,0038 → 0,0019) eller under 10 % av gulvet. Rykket når tiny går over er altså lastens sprett, ikke stålet; det glattes i R331 (3D-tiny og filmen).

**Ferdig når:** målingene før og etter står i CHANGELOG, svingningen etter mål er minst halvert og broen er i ro innen 0,5 s, den frie svingningen mens lasten er på broen (jit og bead over det tvungne gulvet) er minst halvert eller under 10 % av gulvet (`test_steelcalm.mjs`), alle steder har gyldig fasit og stjerner, `npm test` og `npm run boot` er grønne, og skjermbilder fra BETA 1 (sted 8) og BETA 2 (sted 16) med stålbro i PRØV er sett på.

### [x] R328 · 3D-filmkameraet: tiny står på en bil, og bjelker dekker bildet (Fra Rune) (v2.411)

**Bakgrunn:** Rune (v2.410, BETA 2): i 3D-filmkameraet fra R327 ser det ut som tiny står på en bil over broen. `build_cine3d_view.js` tegner lasten (`cars`) som en rød kasse med fire svarte hjul (`CAR_COL`/`WHEEL_COL`), og 3D-tiny plasseres oppå, selv om lasten er tiny med sekk. Skjermbildene fra `tools/live_cine3d.cjs` viser også at ansikt- og skulderbildet blokkeres av bjelkene i fagverket på sted 16.

**Krav:**
1. Når lasten er tiny (figuren, med eller uten sekk), tegnes ingen bil eller kasse i 3D: den ekte 3D-tiny går på broen med føttene på dekket, med sekken.
2. Bil/kasse tegnes bare når lasten faktisk er en bil eller annen last, og da står ikke tiny oppå den. Finn hvorfor sted 16 sender `cars` med figur-last og rett det i delt kode.
3. Ansikt- og skulderbildet (og de andre bildene) velger kameraplassering uten bygde deler mellom kamera og tiny: sjekk siktlinja mot 3D-broen og flytt kameraet (andre siden, høyere, nærmere) eller bytt bilde hvis den er blokkert. Ingen bilder der en bjelke fyller skjermen.
4. Ingen nye hakk (R324-målingen), og R327-testene grønne.
5. Oppdater BETA 2-datoen i `beta_data.js`. NYTT-rad (norsk og engelsk) med test via BETA 2.

**Ferdig når:** `tools/live_cine3d.cjs` gir skjermbilder fra alle bildene i BETA 2 der tiny synes og ingen bil står under ham; node-test for at figur-last ikke gir bil, og for siktlinjesjekken; `npm test` og `npm run boot` grønne.

### [x] R327 · 3D-filmkamera når tiny går over broen (Fra Rune, prøve i BETA 2, etter R326) (v2.410)

**Bakgrunn:** Rune (19.12.2026, tenker høyt): når tiny går over broen i PRØV, kan bildet gå tilbake til den ekte 3D-verdenen, med et kamera som panorerer rundt på en filmatisk måte: spenning, litt action-film. I dag finnes «Bygg i verden» med ekte 3D-tiny i PRØV (R303/R304/R316) og et 2D-filmkamera i byggeskjermen (R300/R318). Dette punktet slår dem sammen til et filmkamera i 3D. Prøves i BETA 2 (sted 16) først, etter prinsippet om at BETA er lekeplassen.

**Krav:**
1. Nytt valg i ⚙ → Bygging: «3D-filmkamera i PRØV» (på som standard i BETA 2, av andre steder inntil Rune ber om utrulling). Når det er på og man trykker PRØV, går visningen mykt (0,5–0,8 s) fra byggeskjermen til 3D-verdenen, der den ekte 3D-tiny går over den bygde broen med samme fysikk og resultat som i dag.
2. Kameraet klipper og sveiper mellom bilder i 3D: bred side over kløften, bak tiny over skulderen, lavt nedenfra kløften opp mot broen, tett på ansiktet (R301-ansiktene) og en langsom bue rundt ham. Aldri samme bilde to ganger på rad; myke bevegelser (ingen rykk, jf. R324), og kameraet går aldri gjennom vegger eller brettet.
3. Spenning: sakte film og tett på midt på broen og når noe knaker/bøyer mye eller ryker (som R318), kort pause med jubel eller sjokk i mål / ved fall, og lyd (skritt, knirk) som før.
4. Spilleren kan ta over: zoomer eller drar man med fingrene, stopper filmkameraet resten av prøven (jf. BACKLOG «Spilleren tar over filmkameraet»).
5. Etter prøven (og sekkrundene) går visningen mykt tilbake til byggeskjermen med resultatet. STOPP/SAKTE/PAUSE virker som før.
6. Ytelse: ingen nye hakk (forvarm det som trengs; mål som i R324), og layout-testen grønn. Logg med `logEv` hvilke bilder som ble brukt per prøve.
7. Oppdater datoen for BETA 2 i `beta_data.js`. NYTT-rad (norsk og engelsk) med test via BETA 2.

**Ferdig når:** skjermbilder (iPhone 14) fra minst fire ulike 3D-bilder i en prøve i BETA 2, en node-test for bildevalget (aldri likt to ganger, overstyring stopper, tilbake til byggeskjermen etterpå), R324-målingen viser ingen nye hakk; `npm test` og `npm run boot` grønne.

### [x] R326 · Figuren går gjennom støtteplanker på en bygd bro (Fra tester: rune) (v2.409)

**Bakgrunn:** Tilbakemelding v2.406 (Byggeskolen, sted 16, iPhone, «Bygg i verden» på): når spilleren selv går med figuren på broen han har bygd i 3D-verdenen, kan han gå rett gjennom støtteplankene (bjelker/skråstaver, ikke gulvet). Rapportert ved (236,7; 3; 1) like etter at han gikk over broen (live-vekt og «trinn over hinder» i loggen). Mulig sammenheng med R321 (v2.401), som fjernet usynlige vegger og sidestøt ved skjøtene mellom bygde deler: det kan ha gjort at bjelker og skråstaver ikke lenger stopper figuren.

**Krav:**
1. Gjenskap i Playwright (iPhone 14): Byggeskolen sted 16, bygg fasiten (eller en bro med gulv og skrå støttestaver/bjelker over gulvet), gå med stikken mot en støtteplanke fra siden og langs broen; logg om figuren passerer gjennom staven.
2. Bygde deler som ikke er gulv (bjelke, skråstag, støtte) skal være faste for figuren i 3D-verdenen: han stopper mot dem, kan klatre/hoppe over lave, og kan stå på dem der de er brede nok, slik andre ting i brettet oppfører seg.
3. R321 skal fortsatt holde: ingen hopp bakover ved skjøtene i gulvet (`test_buildstep3d.mjs` og `tools/live_buildstep3d.cjs` grønne).
4. Logg med `logEv` hvis figuren likevel havner inne i en bygd del (én linje per hendelse).
5. NYTT-rad (norsk og engelsk) med test via Byggeskolen sted 16.

**Ferdig når:** en test går mot en støtteplanke og krever at figuren ikke kommer gjennom, og R321-testene er fortsatt grønne; `npm test` og `npm run boot` grønne.

### [x] R325 · Vei-merket over kløften blir en tynn strek (Fra Rune) (v2.408)

**Bakgrunn:** Skjermbilde v2.404, Byggeskolen sted 8 (BETA 1): over kløften ligger en grå «vei» med gul stiplet midtlinje og lappen «VEI: lasten skal over her» (R100/R289, `grid.roadGhost`, `grid_view.js`). Sammen med broen man bygger ser det ut som en ferdig vei som ligger der, og bildet blir rotete.

**Krav:**
1. Den grå veibanen-hjelpen over kløften erstattes av én tynn, svak stiplet linje som bare viser hvor lasten skal gå (fra start til mål, i høyden lasten går).
2. Linja forsvinner langs de strekningene der det er lagt gulv (rolle gulv / dekket), så den aldri ligger oppå eller under broen man har bygd.
3. Lappen «VEI: lasten skal over her» vises bare før første del er lagt (eller første gang per sted), ikke hele tiden; VIS LØSNING-lappene (R289) kolliderer fortsatt ikke med den.
4. Faste veibaner som er en del av brettet (`grid.deckFixed`, der det står at veibanen ligger fast) er uendret, og det skal fortsatt være tydelig hvor lasten går for nye spillere.
5. Delt kode (`grid_view.js`), så det gjelder alle brobrett; test i Byggeskolen (BETA 1 og et annet sted) og Hyllebroen runde 2. Layout-testen (`tools/layout_check.cjs`) grønn.
6. NYTT-rad (norsk og engelsk) med test via Byggeskolen sted 8.

**Ferdig når:** skjermbilder (iPhone 14) av sted 8 før bygging (tynn strek + lapp), etter noen deler (strek borte under gulvet, ingen lapp) og under PRØV; en node-test for hvilke strekninger linja tegnes på; `npm test` og `npm run boot` grønne.

### [x] R324 · Flyt: fjern rykk og napp (Fra Rune, etter runde 2) (v2.407)

**Bakgrunn:** Det rykker og napper fortsatt (Runes rapport v2.399: verste bilde 1390 ms, første bilder opptil 1206 ms, nye shadere etter forvarming, snitt 25 fps i flere rom). Rune vil at spillet flyter, flyter og flyter.

**Krav:**
1. Mål med Playwright (iPhone 14-oppløsning, swiftshader som grovt mål) og spillets egne fps-/hakktall: oppstart, gange i 3D (Byggeskolen og et vanlig brett), åpne byggeskjermen, PRØV med filmkamera og sakte film, Bygg i verden. Finn de største hakkene (shaderkompilering etter forvarming, tunge rammer, søppelinnsamling, store tegninger per ramme).
2. Fjern de største: forvarm alle shadere som brukes i bygging/3D-tiny/filmkamera, unngå nye objekter per ramme i varme løkker, del opp tungt arbeid, og jevn ut kamerabevegelser.
3. Mål før og etter i CHANGELOG (verste bilde, antall hakk over 50 ms, snitt-fps). Et testskript (f.eks. `tools/live_flyt.cjs`) feiler hvis antall hakk over et fast nivå øker igjen.
4. Ingen endring i spillregler eller fysikk.

**Ferdig når:** tydelig færre hakk og lavere verste bilde i målingene, testskriptet grønt, `npm test` og `npm run boot` grønne.

### [x] R323 · Blyantene tåler mer (Fra Rune, etter R315) (v2.406)

**Bakgrunn:** Rune synes blyantene (BLYANT i Byggeskolen) fortsatt er for skrøpelige. Målet er bedre og bedre fysikk og spillbarhet i bygging.

**Krav:**
1. Mål etter R315 (stiv fysikk overalt): hvor mye en typisk blyantbro tåler (bjelke, fagverk av trekanter, lang spenn som sted 16) mot de andre materialene (SNOR, tre, stål), med figuren og sekkene. Skriv tallene i CHANGELOG.
2. Juster blyanten (styrke/stivhet/knekk) så en fornuftig bygd blyantbro bærer figuren og minst STOR SEKK uten å se skrøpelig ut, mens dårlige bygg (én lang blyant uten støtte) fortsatt kan ryke. Rekkefølgen mellom materialene skal være logisk.
3. Fasitene (alle `grid.solution`, `test_boardfasit.mjs`, `test_stiff.mjs`) skal fortsatt holde; stjernegrenser og leksjoner kalibreres om ved behov.
4. Test som holder blyanten på det nye nivået. NYTT-rad (norsk og engelsk), test i Byggeskolen.

**Ferdig når:** måletall før/etter, testene grønne, Playwright iPhone 14 i Byggeskolen viser en blyantbro som bærer figuren rolig.

### [x] R322 · BETA 1 og BETA 2 med dato for siste endring (Fra Rune) (v2.405)

**Bakgrunn:** Rune vil kalle Byggeskolen sted 8 og sted 16 for BETA 1 og BETA 2 fra nå av, og se når de sist ble endret. De er lekeplassen for nye byggeidéer; nye eksperimenter venter til alle broene er på samme nivå.

**Krav:**
1. Knappene LAB 8 og LAB 16 på hovedmenyen (R308, side om side) heter BETA 1 og BETA 2 (norsk og engelsk), fortsatt små, side om side, minst 44 px treffflate, uten overlapp (layout-testen).
2. Under hver knapp (eller i den) står datoen for siste endring av stedet, kort (f.eks. «19.12»), lesbar på iPhone 14 og 360 px. Datoen kommer fra data (f.eks. et felt `beta: { name, date }` på stedet i `levels/bygglab.level.json` eller en liten datamodul), ikke skrevet fast i UI-koden. Sett datoen til dagens dato (siste endring på stedene er R309/R318/R319/R320/R321, 18.–19.12.2026).
3. Inne i Byggeskolen heter stedene også BETA 1 og BETA 2 i toppraden og stedslista (f.eks. «8/16 BETA 1 · <gammelt navn>» eller tilsvarende kort; ikke kutt ord), og Bro-modus (`BRO.sites`) virker som før.
4. En test (node) sjekker at begge betastedene har navn og gyldig dato, og at datoen ikke er eldre enn siste CHANGELOG-linje som nevner `lab8`/`lab16`/«sted 8»/«sted 16»/BETA (så datoen huskes oppdatert). Skriv i `docs/NIVAER.md` at datoen oppdateres ved hver endring av betastedene.
5. NYTT-rad (norsk og engelsk).

**Ferdig når:** knappene og toppraden viser BETA 1/BETA 2 med dato på iPhone 14, 360 px og liggende (skjermbilder), testen over er grønn, `npm test` og `npm run boot` grønne.

> **Alle brobrett på samme nivå (R310–R317, fra Rune 18.12.2026):** sammenligningen av de 35 byggestedene (v2.392) viste at Byggeskolen og de vanlige brettene nå er to forskjellige spill. Rune vil ha «alt på samme nivå», og har bedt om utrulling (R227): stiv Familie-fysikk, hjelp/VIS MEG, Bygg i verden og 3D-tiny, filmkamera og ekstraprøve skal ut på de vanlige brobrettene. Rekkefølge: runde 1 er fasit, feil og hull (R310–R314); runde 2 er fysikk og funksjoner (R315–R317), når vi vet at brettene kan løses. Vanlige rutenett-brett: hylle2 (bro2), kjk2 (kjokkenbro2), kjk6 (kjokken2), stue1, verksted1, bad1 (badebro), barn2 (barnerom2), leke1. Klassiske steder: bro1, kjokken1, barn1, trapp1, trapp2a, kjokk1, vippe1, vippe2a, bad1 (bad2), kontroll.

### [x] R315 · Stiv Familie-fysikk på alle brobrett (Fra Rune, runde 2, etter R310) (v2.404)
**Bakgrunn:** de vanlige brettene bruker Ingeniør med den gamle løseren. Samme fasit synker i snitt 2,3 ganger mer der (lab8: 1,1 m mot 3,0 m). Rune vil ha alt på samme nivå (utrulling etter R227).
**Krav:** (1) `FAM.scope` = `'all'` som standard, og `solverOf` gir stiv løser på alle rutenett-steder med staver i Familie/Bro (ikke bare `site.lab`); (2) Ingeniør er fortsatt et valg i ⚙ (`buildphys`), og «Stiv fysikk» av gir den gamle; (3) fasitene fra R310 og alle Byggeskole-fasiter består; laster og budsjett kalibreres der det trengs, uten å svekke tester; (4) fysikkmerket vises på alle brobrett; (5) ytelse før/etter på det største brettet (kjk2/verksted1); (6) ⚙-tekster, `docs/INNSTILLINGER.md`, NYTT-rad.
**Ferdig når:** alle brobrett bruker stiv Familie som standard, alle fasiter består, og tester og boot er grønne.

### [x] R316 · Bygg i verden og 3D-tiny på alle brobrett (Fra Rune, runde 2) (v2.403)
**Bakgrunn:** `worldOn` (`build_world_logic.js:6`, main.js ~1406) og `heroOn` gjelder bare `bygglab`.
**Krav:** (1) Bygg i verden (zoom inn i 3D-verdenen ved BYGG) og 3D-tiny i PRØV på alle brobrett når valget er på; (2) kameraet finner riktig utsnitt på hvert brett (store spenn som kjk2/verksted1 må få plass); (3) ingen endring i Byggeskolen; (4) Playwright iPhone 14: Hyllebroen runde 2 og verksted1, før og under PRØV; (5) NYTT-rad.
**Ferdig når:** Bygg i verden virker på alle brobrett, og tester og boot er grønne.

### [x] R317 · Filmkamera og ekstraprøve på alle brobrett (Fra Rune, runde 2) (v2.402)
**Bakgrunn:** filmkameraet (`cineOn`, `build_cine_logic.js:17`) og ekstraprøven med bilkolonnen (`build_loads.js:44`) er bare i Byggeskolen.
**Krav:** (1) filmkameraet virker på alle brobrett når valget er på; (2) ekstraprøven tilbys på alle rutenett-brett, og teller ikke som krav; (3) delt kode; (4) tester i node for hvem som får dem; (5) NYTT-rad.
**Ferdig når:** begge finnes på alle brobrett, og tester og boot er grønne.

### [x] R321 · Figuren hopper bakover på en bygd bro i 3D-verdenen (Fra tester: rune) (v2.401)

**Bakgrunn:** Tilbakemelding v2.399 (Byggeskolen, iPhone): når spilleren selv går med figuren over en bro han har bygd, oppfører figuren seg rart og hopper av og til en planke tilbake. Rapporten viser mange «trinn … over hinder» (0,04–0,10 høye) på rad på samme sted (rundt x 233,7, y 2,7) mens han går på broen; «Bygg i verden» var på, og kameraet byttet mellom utsikt og vanlig. Trolig: skjøtene mellom plankene i den bygde broen (kollisjonsboksene i 3D) gir små trinn/kanter som trinn-over-hinder-logikken eller kollisjonen skyver figuren tilbake fra.

**Krav:**
1. Gjenskap i Playwright (iPhone 14): Byggeskolen, bygg en bro med flere gulvdeler (f.eks. fasiten på et sted med skrå eller knekt dekke), gå over den med stikken i 3D-verdenen og logg posisjonen hver ramme; finn rykk bakover (x/z går motsatt av styringen) og hvilke trinn/kollisjoner som gir dem.
2. Rett årsaken i delt kode (kollisjon/trinn for bygde deler i verdenen), så figuren går jevnt over skjøter og knekker mellom plankene uten å bli skjøvet bakover; små trinn (≤ trinnhøyden) tas jevnt.
3. Ingen endring i hvordan andre hindringer og trapper i brettene oppfører seg (eksisterende tester for trinn/hinder grønne).
4. Logg med `logEv` hvis figuren likevel blir skjøvet bakover på en bygd del (én linje per hendelse, ikke per ramme), så nye rapporter viser det.
5. NYTT-rad (norsk og engelsk) med test via Byggeskolen.

**Ferdig når:** en node- eller Playwright-test går over en bygd bro med skjøter og knekk og krever at figuren aldri flytter seg bakover mer enn en liten toleranse mens stikken holdes framover; `npm test` og `npm run boot` grønne.

### [x] R320 · Tiny går, kryper eller drar seg opp bakker (Fra tester: Rune) (v2.400)

**Bakgrunn:** I Byggeskolen sted 2 (Trapp) ser det ut som tiny sklir oppover skråplanken i PRØV: kroppen glir oppover uten at bevegelsen ser ut som gange. Rune vil at han går, hopper, kryper eller drar seg opp, etter hvor bratt det er (skjermbilde v2.398/2.399, sekkrunde «KJEMPESEKK 2 av 3»). Bare tegning og animasjon; fysikken (fart, krefter, hvilke broer som holder) skal være uendret.

**Krav:**
1. Gangarten velges etter brattheten under føttene (helningen på delen tiny står på, fortegn etter gangretningen): flatt/nedover = vanlig gange; slak oppoverbakke = korte, tunge skritt og tydelig foroverlening; bratt oppover (f.eks. over ca. 30°) = kryper på alle fire (hender ned mot planken); ved en kant eller knute der foten må opp (dagens «hop»/«climb»-hendelser fra fysikken) = lite hopp eller drar seg opp med armene. Terskler som konstanter i ren logikk-modul (node-testbar), f.eks. `build_walk_logic.js`.
2. Beina og armene beveger seg i takt med farten langs broen (skrittlengde × fart), så han aldri glir med stille bein; står han stille, står han.
3. Gjelder både den tegnede figuren i byggeskjermen og 3D-tiny (`build_hero3d_logic.js`, «Bygg i verden»), i delt kode, så alle Byggeskole-steder og brobrett får det (R101/R226). Tester i Byggeskolen: sted 2 (Trapp) og et flatt sted (f.eks. sted 16).
4. Sekken følger kroppen (lener seg med, ligger på ryggen når han kryper). Ansiktene fra R301 og filmkameraet (R300/R318) virker som før.
5. Logg med `logEv` når gangarten skifter første gang per prøve (f.eks. «R320 gangart lab2: kryper»), ikke hver ramme.
6. NYTT-rad (norsk og engelsk) med test via Byggeskolen sted 2.

**Ferdig når:** node-test for valg av gangart (flatt, slakt, bratt, kant, begge gangretninger) og at fysikken er uendret (samme resultat og tid i en eksisterende prøve); Playwright iPhone 14 i Byggeskolen sted 2 viser skjermbilder der tiny går med tydelige skritt i slak bakke og kryper i bratt; `npm test` og `npm run boot` grønne.

> **Byggedel-serien (R45–R50):** se `docs/BYGGING_INSPIRASJON.md` for bakgrunn. Mål: blande plattform og byggespill med god, deterministisk fysikk. Felles regler: mobil først, `walk_route` uendret grønn, det finnes alltid en vanskelig vei uten bygging, fysikken (`build_phys.js`) forblir deterministisk (samme bygg gir samme resultat, testet), ingen økning i tegnekall/shadere utover budsjettet, innstillinger i `SETTINGS`, `logEv('bygg', …)`. R49 (live-vekt) og R51 (dynamiske deler) og R52 (verksted) er med vilje IKKE med: de diskuteres først.

### [x] R108 · Fra tester: Rune · lasten kjører bare på veien (v2.89; erstatter R104-forsøket): stavene på veilinjen er vei, alle andre staver stopper ikke lasten. Test: `test_gridpass.mjs`.

### [x] R104 · Fra tester: kula stopper i Byggeskole · Bro når staver står opp ved veien (v2.80)
Årsaken (gjenskapt fra byggekoden i en ny rapport): to høye trekanter som møter veien i midten danner en vegg som kula, bilen og roboten ikke kommer forbi. Rettelse: står lasten fast, prøver PRØV på nytt med at staver steilere enn 38° ikke stopper lasten, og bruker det bare hvis den da kommer i mål (alt som vant før virker som før; ⚙ → Admin kan slå det av). Test: `test_gridpass.mjs`.

### [x] R114 · Fra tester: Rune · «skygge av forrige runde» i byggeren: spøkelset er av som standard (v2.99)
Rune ser en skygge av forrige runde over neste prøve og opplever det som en feil (også etter R112). Spøkelset (`tlm.buildghost`, R50) er derfor av som standard; ⚙ → Spill kan slå det på.

### [x] R115 · Fra tester: Rune · Byggeskole: bestått Vippe åpnet ikke Fagverk (v2.100)
Årsak: `stageNow()` i `build.js` gir bare noe i rutenett-modus, så en bestått prøve i klassisk modus (Vippe, Trapp) ble aldri registrert som «oppdrag bestått» og neste sted sto låst («mangler Vippe»). Rett: klassiske steder i stage-kjeden registrerer også bestått. Test: `tools/live_vippepass.cjs` (før: lab4 låst etter bestått Vippe; nå åpent).

### [x] R116 · Fra tester: Rune · «Stopper av usynlig vegg» etter bygg i Byggeskole · Vippe (v2.101)
Rapport (⚑ fra spillet, v2.99, Byggeskole, 174,9 s): «Stopper av usynlig vegg. Klarer ikke å få fremover», figuren står på (-35,5, 7,3, 0,1). Hendelser rett før: Vippe (`lab3`) bestått med 4 deler (`bygg bygget står i verdenen (prøve klarte det): lab3, 4 deler, 81 flater`), `bygg ut (tilbake): 4/37 plassert`, så `snusteg venstre/høyre #1–#6` (figuren prøver å komme forbi) og `magnet bygg_lab3_lab_plank_l_1` i luften på (-30,9, 8,1, -0,9). Mistanke: kollisjonsboksene for de utlagte byggedelene i verdenen (`buildSolids`/`build_world.js`, akse-justerte `min/max`) er større enn de synlige plankene (rotert planke → stor boks), eller en boks blir stående etter at deler er fjernet/flyttet i byggeren (`commitWorld`/`uncommitWorld`), eller en usynlig vegg ved kanten av en bygget del som ikke er en del av tegningen. Krav: (1) gjenskap: i Playwright (iPhone 14, `?level=bygglab`, standardinnstillinger, `bld.stage.markPassed('lab1'..'lab2')`, `bld.lab.go`) bygg Vippe med fire planker/klosser i ulike vinkler (inkl. rotert og skrå), la prøven bestå, gå ut i spillet og kjør figuren mot og langs de bygde delene fra alle sider; skriv ut alle kollisjonsbokser som hører til de bygde delene (posisjon og størrelse) og sammenlign med de synlige meshene (bounding boxes); finn bokser uten synlig mesh og bokser som stikker mer enn 0,1 utenfor meshen. (2) rett: kollisjon skal følge det som tegnes (flere små bokser langs en rotert planke, som R90 gjorde for blyanter, eller tettere tilpasning), ingen boks uten mesh, og bokser fjernes helt når delen fjernes eller flyttes. (3) test: i node, at hver bygget del gir bokser som ligger innenfor meshens bounding box (± 0,05) og at fjerning fjerner alle boksene; Playwright-bevis (bilder og en bot som går langs de bygde delene uten å bli stoppet av noe usynlig); `walk_route.mjs` for bygglab, `npm test`, `npm run boot`, NYTT-rad.
Ferdig når: ingen usynlige vegger rundt bygde deler, figuren kommer forbi og over dem som den ser ut til, og tester og boot er grønne.


### [x] R135 · Fra tester: Rune · Hakking i Nivå 1 · Bad (verste bilde 600 ms, enkelt hakk 159 ms ved 68 shadere) (v2.135)
Fra Rune (rapport uten tekst, v2.132, iPhone, Nivå 1 · Bad, 77 s inn), bekreftet i samtalen som «Hakking / treg». Rapporten viser: 57 fps snitt, men **verste bilde 600 ms**; loggen har et hakk på 159 ms med 68 shadere og 111 tegnekall (50 shadere ved start, +18 etter forvarming, altså nye programmer som kompileres midt i spillet); scenen har 197 tegnekall, 26 694 trekanter og 387 meshes; teksturer 115 (9,1 MB). Innstillinger: synsfelt 70° og kameraavstand 4,7 (nærmere enn standard).
Krav: (1) **Finn årsaken** med `tools/perf_rank.cjs` / `tools/perf_build.cjs` og logg fra `perfStats()`: hva som skjer når de 18 nye shaderne kommer etter forvarmingen (hvilket materiale/effekt, f.eks. utoning, smuleeffekt, markør, tåke, ny lyskilde) og hva som gir enkeltbildet på 600 ms (kompilering, teksturopplasting, geometri, søppeloppsamling); (2) **Rett det**: forvarm manglende programmer i `warmUpSpread` (`main.js`, `perf2_logic.js`) slik at ingen nye shadere kompileres midt i spillet, eller utsett/del opp tunge steg; ikke senk kvalitet eller fjern visuelle ting; (3) **Mål før og etter** (SwiftShader med CPU-throttle ×4 som i `docs/YTELSE.md`): antall shadere ved start og etter 60 s, verste bilde, og rapporter i `docs/YTELSE.md` hva som ble funnet og endret; (4) logg `logEv('ytelse', …)` når et nytt shaderprogram kompileres etter forvarmingen, slik at neste rapport viser hvilket; (5) test (`test_perf2.mjs` e.l.) og NYTT-rad.
Ferdig når: årsaken til 600 ms-bildet og de 18 sene shaderne er funnet og rettet (eller dokumentert hvorfor ikke), målingene viser færre sene shadere og lavere verste bilde i Bad, og tester og boot er grønne. Ekte iPhone-tall bekreftes av Rune.

### [x] R136 · Fra tester: Rune · Neste last velges automatisk etter bestått prøve (flere laster på samme sted) (v2.138)
Fra Rune (rapport v2.135, Nivå 7 · Lekerom, byggeskjermen `leke1`, merket «Styring»), bekreftet i samtalen: stedet har flere laster («Flere laster lå over») og spillet bør velge neste type som skal over automatisk. Loggen viser at lasten Ball består (`bygg last ball bestått (1/2)`) og at PRØV IGJEN tar Ball igjen tre ganger på rad uten å gå videre til neste last. Gjelder alle byggesteder med flere laster (Lekerom, Hyllebroen, Byggeskolens steder, runde 2); delt kode (R101: `build_loads.js`, `build.js`, `buildnext_*`, `grid_*`), ikke enkelt-brett.
Krav: (1) når en last er bestått og stedet har flere laster som ikke er bestått, velger PRØV IGJEN (og NESTE PRØV) automatisk neste ubestått last i rekkefølge; ved feil beholdes samme last; (2) resultatkortet sier hvilken last som kommer («Neste last: Kloss») og teller (1/2, 2/2); spilleren kan fortsatt velge last selv (valg for hånd overstyrer og huskes til neste bestått); (3) når alle laster er bestått, vises stedet som ferdig (som i dag) og PRØV IGJEN bruker siste valgte last; (4) lasten som velges automatisk logges med `logEv('bygg', 'neste last: …')`; (5) valg `autonextload` i ⚙ → Spill (standard på); (6) test (node, uten DOM der det går) og NYTT-rad; sjekk i Playwright `devices['iPhone 14']` på Lekerom (`leke1`) og et Byggeskole-sted med to laster, stående.
Ferdig når: etter bestått Ball i Lekerom bruker neste PRØV automatisk neste last, kortet viser det, valg for hånd virker, og tester og boot er grønne.

### [x] R233 · Fra tester: Rune (v2.279, rapport fra Byggeskolen) · Tau og gummi (lab5): forklaring, hint og budsjett (v2.283)
Bakgrunn: Rune spør i en rapport fra Byggeskolen, sted 5 «Tau og gummi» (`lab5`, `lab.key = tau`): «Hvordan løses denne? 6 enheter er for lite??». Stedet har gap 7 enheter (ankre ±3,5), budsjett 6 (tre stjerner 4, to stjerner 6), og bare tau og gummi bærer strekk. Løsningene i `levels/bygglab.level.json` (`lab.solutions`): to korte planker festet med tape (eller ledd og gummistrikk) og et tau som henger broen opp. Forsøket i rapporten falt etter 2,2 s. Oppgaven forklarer ikke at broen må henges opp.
Krav: (1) en kort forklaring på stedet (norsk og engelsk, ingen taster): «Tau og gummi holder bare strekk: heng broen opp i taket.»; vises i oppdragsteksten for `lab5` (og tilsvarende for andre steder som bare lar tau bære); (2) en knapp «VIS LØSNING» (eller «HINT») i byggeskjermen for Byggeskolen som viser den første løsningen fra `lab.solutions` som en blek ghost-bygging over brettet uten å flytte på spillerens egne deler; vises først etter minst ett mislykket forsøk, og logges med `logEv('bygglab', ...)`; delt kode (`grid_guide_*`, `buildguide_*`, `build.js`), slik at alle ti steder får den; (3) sjekk budsjettet: kan alle tre stjerner nås med de oppgitte løsningene (tester mot `lab.solutions` med dagens fysikk), og er to stjerner (budsjett 6) mulig med gummistrikk-løsningen? Er noe urimelig, juster `stage.budget`/`stars` og forklar valget i `docs/NIVAER.md`; (4) test i `test_bygglab*.mjs` (alle steder har forklaring og en løsning innen budsjett) og `test_paritet.mjs` grønn; (5) sjekk i Playwright `devices['iPhone 14']` i Byggeskolen → Tau og gummi, stående.
Ferdig når: stedet forklarer at broen må henges opp, VIS LØSNING viser en løsning etter et mislykket forsøk, budsjettet er målt og dokumentert, og `npm test` og boot er grønne. Rune tester på iPhone.

### [ ] R169 · Fra Rune (samtale) · LiDAR-skanning av rommet inne i spillet (langt fram i tid)
Rune vil at LiDAR skal ligge i selve spillet, uten andre apper (ikke Polycam eller Scaniverse), og har bedt om at det settes lenger fram i tid. Ikke start uten at Rune sier fra.
**Hvorfor det er stort:** Safari på iPhone har ikke tilgang til LiDAR (ingen WebXR med dybde). «Alt i appen» betyr derfor en innebygd iOS-app: spillet pakkes (f.eks. Capacitor/WKWebView) og får en RoomPlan/ARKit-plugin som skanner rommet og gir vegger, dører, vinduer og møbler med mål. Dette mappes til scenen (`docs/scene.schema.json`) og går gjennom `scene2level_core` som i dag (bokser; vegger og dører er tynne bokser).
**Forutsetninger (krever Rune):** en Mac med Xcode, Apple Developer-konto (TestFlight for testere), iPhone Pro med LiDAR (12 Pro eller nyere). Jeg kan ikke kompilere eller teste iOS her; Rune må bygge og kjøre. Sensorfilene blir på telefonen (aldri sendt videre).
**Forslag til rekkefølge:** (1) mellomløsning som allerede finnes: mål rommet med Apples Målebånd og skriv bredde/dybde/høyde i «Rommets mål» (v2.180). (2) Når Mac og konto er på plass: liten iOS-innpakning som åpner spillet og tillater «SKANN ROMMET». (3) RoomPlan-resultat → scene (vegger, dører, vinduer, møbler med mål), så JUSTER/VIS TOLKNING som nå. (4) Valgfritt: kombiner med bilder for navn og farger.
**Avklar først:** iPhone-modell (LiDAR?), tilgang til Mac, om testere også skal kunne skanne (TestFlight), og personvern (skannedata lagres bare lokalt).

### [ ] R27 · Spilletest-runde og justering (venter på brukerens testrapporter)
Gå gjennom testrapportene fra iPhone (byggeskjerm R24–R26, delmål R23, intro R22, gulvdetaljer R13: flimmer og FPS) og juster verdier: kanthjelp (80 %), sikte-hjelp (bredde 0,7, fart 2), «Spenning» mot «Klassisk», straffenivå. Kan ikke kjøres av agentene uten rapporter; tas i samtale.
Ferdig når: rapportene er gjennomgått, verdiene justert i `SETTINGS`, og backloggens «trenger spilletest» er krysset av eller oppdatert.

### [x] R313 · Hjelp og VIS MEG på alle brobrett (Fra Rune) (v2.399)
**Bakgrunn:** hint, VIS MEG og telleren for mislykte forsøk (`helpSite`, `buildreq_logic.js:17`, build.js ~519) virker bare på stedet brettet krever. Hyllebroen runde 2, kjøkkenbroen runde 2, badebroen, Hyllebroen (bro1), kjøkkenbroen, trapp og vippe får ingen hjelp. Rune vil ha hjelp overalt.
**Krav:** (1) hjelpen (hint etter mislykte forsøk og VIS MEG) gjelder alle byggesteder på vanlige brett, ikke bare det påkrevde; rutenett-steder bruker fasiten fra R310, klassiske steder sin `ref`; (2) VIS LØSNING i Byggeskolen er uendret; (3) delt kode (R101), ingen kode per brett; (4) tekst nevner knappene, ikke taster; (5) tester i node for hvilke steder som får hjelp; Playwright iPhone 14-skjermbilde av VIS MEG på Hyllebroen runde 2 og på vippe; (6) NYTT-rad.
**Ferdig når:** hjelp og VIS MEG finnes på alle brobrett, og tester og boot er grønne.

### [x] R312 · Runde 2-stjerner på alle brobrett (Fra Rune) (v2.397)
**Bakgrunn:** `stars2_data.js` (laget av `tools/make_stars2.mjs`) dekker lab1, lab4–9, lab16 og seks vanlige brett. Lab2, lab3, lab10–15, hylle2 og kjk2 mangler.
**Krav:** (1) kjør/utvid `tools/make_stars2.mjs` så alle 16 Byggeskole-steder og alle 8 vanlige rutenett-brett får runde 2-data (bevisbygg som består); er et sted uegnet (f.eks. trapp/vippe uten spenn), skal grunnen stå i fila og i `docs/NIVAER.md`; (2) `test_stars2.mjs` krever full dekning (eller dokumentert unntak); (3) NYTT-rad.
**Ferdig når:** alle steder har runde 2-stjerner eller et dokumentert unntak, og tester og boot er grønne.

### [x] R314 · Tekster og rydding etter sammenligningen (Fra Rune) (v2.395)
**Bakgrunn:** utdaterte tekster og rester etter at Byggeskolen vokste.
**Krav:** (1) ⚙-tekster: «alle ti Byggeskole-steder» → 16 (`main.js` ~2301, `buildux_logic.js:12`), «bare sted 8 (Materialer)» om diorama/gjenstander/historie (`main.js` ~2333–2335, `build.js` ~454) skal si at det gjelder alle Byggeskole-steder, og `gridstage` skal ikke si at det bare gjelder Bygglab; norsk og engelsk (`settings_text.js`), `docs/INNSTILLINGER.md`; (2) kommentarer som sier at tiny bare går i Byggeskolen (`build.js` ~647 og ~1421, `build_walk_logic.js:1`, `build_loads.js:27`) rettes; (3) fjern de døde `PLAY.sites`-oppføringene leke1 og stue1 (`grid_play.js:12`) uten å endre oppførsel; (4) lange stednavn i toppraden kuttes ikke midt i et ord på iPhone 14: bruk en kort versjon av navnet (f.eks. «Det store gapet» for hylle2) eller la teksten gå over to linjer; sjekk med layout-testen og et skjermbilde.
**Ferdig når:** tekstene stemmer, navnet på Hyllebroen runde 2 er lesbart på iPhone 14, og tester og boot er grønne.

### [x] R311 · Feil melding «Alle rutenett-stedene er bestått!» på vanlige brett (Fra Rune) (v2.394)
**Bakgrunn:** `stagePass` i `build.js` (~linje 1390) finner neste sted med `lab.n`. På vanlige brett er det 0, så første bestått viser alltid `gstage.allDone`, også når brettet bare har ett sted.
**Krav:** (1) utenfor Byggeskolen vises en passende melding (f.eks. «Bestått!» eller ingen ekstra toast) i stedet for `gstage.allDone`; Byggeskolen er som før; (2) samme sjekk på `miss`-teksten (build.js ~595) som bruker `labSites.length`; (3) test i node for meldingsvalget (trekk logikken ut i en ren funksjon om nødvendig); (4) NYTT-rad.
**Ferdig når:** første bestått på Hyllebroen runde 2 sier ikke «alle rutenett-stedene», testen er grønn, og tester og boot er grønne.

### [x] R310 · Fasit og test for alle de vanlige rutenett-brettene (Fra Rune) (v2.393)
**Bakgrunn:** alle 16 Byggeskole-steder har `grid.solution` som testes mot fysikken (`test_stiff.mjs`), men de 8 vanlige rutenett-brettene har ingen fasit. Ingen test sjekker at de kan løses, og hylle2 og kjk2 er ikke nevnt i noen test. Det må på plass før fysikken endres (R315).
**Krav:** (1) gi hvert av de 8 stedene en `grid.solution` i nivåfila (samme format som Bygglab: `nodes`, `rods` med materiale, `name`), innenfor stedets budsjett og materialer, og som oppfyller `need` (fagverk/materiale) der det står; (2) ny test `test_boardfasit.mjs` (i `npm test`) som kjører fasiten med alle lastene stedet krever både i Ingeniør (dagens fysikk) og i stiv Familie (`F.famOpts` med `FAM.scope='all'` midlertidig og `solverOf` som om stedet var et lab-sted), og krever bestått i begge; logg nedbøyningen; (3) `walk_route` grønn for endrede nivåfiler; (4) ingen endring i hvordan brettene spilles.
**Ferdig når:** alle 8 har en fasit som består i begge fysikkene, testen er i `npm test`, og tester og boot er grønne.

### [x] R309 · Stiv fysikk blir standard i Byggeskolen: slutt på spaghetti-broer (Fra tester: Rune) (v2.392)
**Bakgrunn:** Rune meldte fra sted 16 (Langt spenn, v2.389) at broen fortsatt er «veldig spaghetti». Fagverket hans (tre, toppgurt i 3,5 m, gulv i 1,75-ruter, 20 staver; koden ligger i testen under) synker 2,8 m med bilen og ca. 0,8 m med figuren i Familie-fysikken. Det kommer av at løseren regner for få runder: stavene glir 0,3–0,5 m fra hverandre i knutene, så hele fagverket faller sammen. Med stiv fysikk (R297, `STIFF` i `build_phys.js`) og 4 delsteg synker den 0,3 m med figuren og 0,8 m med bilen. Rune valgte at stiv fysikk blir standard, og at leksjonene kalibreres på nytt så alt er grønt. Fargelinja som lå oppå kostnaden (samme melding) er allerede rettet i v2.391 (R309a).
Byggekoden fra rapporten (sted lab16): `TLM1.WzIsImxhYjE2IixbWy04NzUwLDBdLFsxNzUwLDBdLFstNTI1MCwwXSxbLTM1MDAsMF0sWy0xNzUwLDBdLFswLDBdLFszNTAwLDBdLFs1MjUwLDBdLFstNTI1MCwzNTAwXSxbLTE3NTAsMzUwMF0sWzE3NTAsMzUwMF0sWzUyNTAsMzUwMF0sWzE3NTAsMTA1MDBdXSxbWzIsMCwwXSxbMCw0LDBdLFs0LDUsMF0sWzUsNiwwXSxbNiw3LDBdLFs3LDMsMF0sWzMsOCwwXSxbOCw5LDBdLFs5LDEsMF0sWzEwLDExLDBdLFsxMSwxMiwwXSxbMTIsMTMsMF0sWzAsMTAsMF0sWzUsMTAsMF0sWzUsMTEsMF0sWzcsMTEsMF0sWzcsMTIsMF0sWzgsMTIsMF0sWzgsMTMsMF0sWzEsMTMsMF1dXQ.ntwo7i`

**Krav:**
1. `STIFF` i `build_phys.js`: `on: true` og `sub: 4` som standard. Stiv løser gjelder bare Familie/Bro (`opts.fam`) i Bygglab-steder med staver; Ingeniør er fysikken som før, helt uendret (som `build_family.js` lover). Juster gjerne `iter`, `xb`, `cap`, `link`, `ax` og `ease` hvis det trengs for at alt holder.
2. `main.js`: `tlm.buildstiff` er standard på (`store.get('tlm.buildstiff', true) !== false`), valget under ⚙ → Admin heter «Stiv fysikk», og teksten sier at av = den gamle, mykere fysikken. Oppdater `docs/INNSTILLINGER.md` (og `settings_text.js` hvis valget har tekst der).
3. Kalibrer leksjonene, ikke svekk testene: med stiv fysikk som standard feiler i dag `test_walk`, `test_stiff`, `test_tunnel`, `test_buildfamily`, `test_buildbridge`, `test_dagens_steder` (lab10 bil), `test_stotte` og `test_sack` (Runes bro i sekk-testen). Rett årsaken (steder, budsjett, sekk-stigen, gang-tempo, nådetid, bruddgrenser) så hver test måler det den skal. Bare når en test prøver en mekanisme som krever den gamle, myke fysikken (f.eks. `test_climb`, der kanten bare finnes fordi staven bøyer seg), kan testen kjøre den biten med `setStiff(false)`, med en kommentar som sier hvorfor. Alle fasitene i Byggeskolen (`grid.solution`), stjernebyggene (`stars2_data.js`) og Dagens bro skal holde.
4. Ny test (i `test_stiff.mjs` eller egen fil i `npm test`): Runes bro over (lab16, Familie, `walk: true`) synker høyst 0,5 m med figuren og høyst 1,0 m med bilen, og kommer over. En flat trebro på sted 16 ryker fortsatt.
5. Ytelse: 4 delsteg skal ikke gjøre spillet tregt på iPhone. Mål tiden for en prøve i node før og etter (skriv tallene i CHANGELOG) og sjekk at `test_perf`/`test_ytelse` er grønne.
6. NYTT-rad (nb i `changes_data.js` og en i `changes_text.js`, level `bygglab`): broer av trekanter bærer og synker lite; prøv sted 16 med LAB 16.

**Ferdig når:** `npm test` og `NODE_PATH=$(npm root -g) npm run boot` er grønne; Runes bro på sted 16 synker høyst 0,5 m med figuren (testen viser det); alle leksjonene i Byggeskolen kan fortsatt bestås; skjermbilde (iPhone 14) av Runes bro midt i PRØV på sted 16 viser et fagverk som står nesten rett.

### [x] R309a · Fargelinja under PRØV lå oppå kostnaden (Fra tester: Rune) (v2.391)
Legenden står over bunnpanelet i den nye byggeskjermen. Spaghetti-fysikken på sted 16 (samme melding) er ikke rettet ennå.

### [x] R308 · LAB 8 og LAB 16 som to små knapper på én rad (Fra Rune) (v2.390)
Uten undertekst; teksten ligger i `aria-label`.

### [x] R307 · Hurtigknapp LAB 16 på hovedmenyen (Fra Rune) (v2.389)
Knapp under LAB 8 som åpner Byggeskolen rett på sted 16 (Langt spenn); kan slås av under ⚙ → Spill (`menulab16`).

### [x] R306 · Småting etter R303: målet under ⚙/i-raden og sokkelen i «Bygg i verden» (Fra Rune) (v2.388)
Kontrollen av R303 fant to ting: på sted 2 sto flagget og roboten under ⚙-knappen, og på sted 8 gikk den grå sokkelen under det ekstra festet ned forbi 3D-gulvet. Nå flytter `fitGoal` (`build_logic.js`) visningen så målet står fritt, og sokkelen i «Bygg i verden» slutter ved gulvet (`grid_view.js`, `getWorld`).

### [x] R304 · Bygg i 3D-verdenen: ekte 3D-tiny går over broen i PRØV (Fra Rune, Brobygging 2.0) (v2.387)
Med «Bygg i verden» går spillets ekte 3D-figur over broen i PRØV i stedet for 2D-tiny (`build_hero3d_logic.js`, `bld.world.fig()` i `build.js`, plassering og animasjon i `main.js`); fot-høyde fra `build_walk_logic.js`, sekk og kroppsspråk, figuren tilbake etterpå. Valg `buildhero3d` (på). Test: `test_hero3d.mjs`.

### [x] R305 · Bygg i 3D-verdenen: overgang inn og ut (kamerafart) (Fra Rune, Brobygging 2.0) (v2.386)
Med «Bygg i verden» flyr kameraet ca. 0,7 s (ease-in-out) fra spillkameraet til sidevisningen ved BYGG og tilbake ved TILBAKE (`build_world_trans.js`); knappene toner inn når kameraet er framme, trykk ignoreres under overgangen. Valg `buildworldtrans` (på), admin `buildworldtransdur`. Test: `test_world_trans.mjs`.

### [x] R303 · Bygg i 3D-verdenen: kamera i sidevisning og gjennomsiktig byggeskjerm (Fra Rune, Brobygging 2.0) (v2.385)
Valget «Bygg i verden (prøve)» (`tlm.buildinworld`) erstatter «Frys og zoom»: BYGG i Byggeskolen setter 3D-kameraet i sidevisning foran kløften (`worldCam` i `build_world_logic.js`) og byggeskjermen ligger gjennomsiktig oppå den ekte verdenen. Neste: R304 (3D-tiny går over i PRØV) og R305 (overgang inn og ut).

### [x] R302 · Roboten venter ved flagget (Fra tester: Rune) (v2.384)
Roboten sto i kløften (sted 2) eller på startkanten og hadde mistet rollen sin etter at tiny går over. Nå venter den på målsiden og jubler når tiny kommer fram.

### [x] R301 · Brobygging 2.0 del 2: ansikter i filmkameraet (Fra Rune) (v2.383)
Spent og svett på broen, sjokkert ved brudd, fall eller fast, jubel i mål; kameraet tett på og en kort pause før neste runde. Neste (BACKLOG del 3): lagre et videoklipp av gangen.

### [x] R300 · Brobygging 2.0 del 2: filmkamera i PRØV (prøve) (Fra Rune) (v2.382)
Valget «Filmkamera»: kameraet i byggeskjermen bytter bilde mens tiny går (hele broen, tett på, følge, nedenfra), aldri likt to ganger på rad; tett på ved brudd og fall. Bare Byggeskolen. Neste: ansikter (sjokkert ved fall, jubel i mål).

### [x] R299 · Brobygging 2.0 del 1: frys og zoom (prøve) (Fra Rune) (v2.381)
Valget «Frys og zoom» under ⚙ → Bygging: verden fryser og zoomer inn mot kløften, og byggeskjermen ligger oppå den frosne verdenen. Bare Byggeskolen. Neste: filmatisk gange (BACKLOG Brobygging 2.0 del 2).

### [x] R298 · Tiny går ikke gjennom staven før hoppet (Fra tester: Rune) (v2.380)
På sted 2 «Trapp» ble tiny tegnet ved gulvet, gjennom den nederste blyanten, mens den usynlige fysikkfiguren hoppet opp på rampen. Rettet i delt gangtegning: tiny tegnes aldri under staven han er over.

### [x] R297 · Trekanter bærer: stiv fysikk som prøve (Fra tester: Rune) (v2.379)
Ekstra runder for staver og ledd i Byggeskolen bak valget «Stiv fysikk (prøve)» (Admin). Neste: leksjonene på nytt, så stiv fysikk kan bli standard (BACKLOG «Fysikk først»).

### [x] R296 · Sted 16: langt spenn der trekanter lønner seg (Fra tester: Rune) (v2.378)
lab16 «Langt spenn», spenn 14, tre og tau, bil. Flate broer ryker, fagverket holder; budsjett romslig (fysikk først). `test_langt.mjs`.

### [x] R295 · Stålbroen spretter som en trampoline (Fra tester: Rune) (v2.377)
Bare tegning: stål får et kritisk dempet filter i `build_sway_logic.js` (`SWAY_MAT`), tre/tau uendret. Fysikkdemping av stål (`damp` 0,95–0,99 i `GRID_MAT.steel`) roet broen, men endret utfallet for stue1, bad1, barn2 og verksted1 (bil/robot satt fast eller ball falt), så den venter (se backlog).

### [x] R294 · Tiny går på alle brobrettene (Fra tester: Rune) (v2.376)
Utrulling av R292 fra Byggeskolen til alle brett (`walk: true` i prøven). `WALK.down`/`WALK.depth` holder stjernebyggene like.

### [x] R293 · Hull mellom to staver i knuten under prøven (Fra tester: Rune) (v2.375)
Bare tegning: staven tegnes ut til endene (`chainEnds`, `build_chain_draw.js`).

### [x] R292 · Tiny går over broen, med skritt og knirk (Fra tester: Rune) (v2.374)
Byggeskolen: gangfart 0,6 i fysikken (`WALK`, `def.walk` fra `simDef`), hopper over slakt tau som før. Føttene på broen, hopp eller snubling ved kanter, skritt etter materiale, knirk etter belastning (`CREAK`), hold venstre/høyre for saktere/fortere (`build_walk_logic.js`).

### [x] R291 · Tiny-figuren bærer sekken over broen (Fra tester: Rune, kladd variant B) (v2.373)
`drawSackFigure` tegner tiny-figuren fra logoen; sekken vokser per trinn med `SACK.grow` = [1, 1,55, 2,2, 3, 3,9, 5]. Bare tegning, fysikken uendret.

### [x] R290 · Oppdrag med figur på alle steder (Fra tester: Rune) (v2.372)
Resten av sted 11-punktet: alle 15 Bygglab-steder har roboten og eget oppdrag (`story` i dataene, `STORY.keys`), og resultatkortet viser stedets forklaring ved tap (`loseKey` faller tilbake til `story.<sted>.lose`).

### [x] R289 · Rydd VIS LØSNING (Fra tester: Rune) (v2.371)
Hengebro (sted 10) på mobil: lappene lå oppå hverandre, «Tok mest» dekket skissen, og knappene dekket venstre tårn. Nå i delt kode: `placeLabels` (lapper uten overlapp, bare nummer når trangt), `lhSpot` (knappene nede til venstre når de ellers dekker broen), «Tok mest» skjult mens løsningen vises. Layout-testen har tilstanden «løsning».

### [x] R288 · Linja øverst bak (i) (Fra tester: Rune, skjermbilde) (v2.370)
`#bld:has(.pkinfo.on) .hint` får luft på begge sider (`peakinfo_view.js`). Layout-testen har tilstanden «resultat».

### [x] R287 · Sekk-stigen sier hvor broen røk (Fra tester: Rune) (v2.369)
Sted 8, to jernlister: ELEFANTSEKKEN brakk høyre jernlist ved festet, men det så ut som sekken satt fast. Nå: «{sekk}: {del} brakk {ved venstre/høyre feste / midt på broen} (✕)» i linja, ✕ blir stående, tips i beskjeden. `sackBreakInfo` (`build_sack_logic.js`), `build.js` `sackWhy`/`sackShort`.

### [x] R286 · Tung last synker gjennom en hel bro (Fra tester: Rune) (v2.368)
Sted 8, sekk-stigen: FJELLSEKK sank gjennom en hel jernlist. PUNCH-vakt i `build_phys.js`: krysser lastens midtpunkt en stav (eller åpningen i et knutepunkt), ryker staven/leddet synlig. Ellers uendret. Innstilling `tlm.buildpunch` (⚙ → Admin). Test: `test_tunnel.mjs`.

### [x] R285 · Sekken klatrer over en liten kant (Fra tester: Rune) (v2.366)
Sted 8, sekk-stigen: ELEFANTSEKKEN ble stående fast ved kanten der jernlista bøyde seg ned ved festet. `CLIMB` i `build_phys.js` (bare `def.climb` = rutenett-broer; ikke etter brudd, ikke etter snor/kabel, høyst 1,45 under veien, høyst +1 enhet hopp). Lekerommet: massK 28 → 32 (`tools/make_leke.mjs`, `tools/req_sites.mjs`). Test: `test_climb.mjs`.

### [x] R284 · Tekst under materialene i liggende (Fra tester: Rune) (v2.365)
Liggende viser bare «pris ▮▮▯» under materialene (`buildux_view.js`). `tools/layout_check.cjs` sjekker nå tekst (materialtekst, kostnadsplate): innenfor skjermen og ikke under knapper.

### [x] R283 · Stavtips og «Meld feil og send» (Fra tester: Rune) (v2.364)
Sted 11 «Få staver»: siste stav «festet seg ikke» fordi stavgrensen (3) var nådd med tre korte staver. Nå: egen beskjed med tips om lange staver og blinkende teller (`buildux_view.js` `errTxt`, gjelder alle steder med `maxRods`). ⚑ Meld feil sender til Claude i samme trykk (`main.js`). Test: `test_rodsfull.mjs`.

### [x] R282 · Layout-test for byggeskjermen (Fra tester: Rune) (v2.363)
`tools/layout_check.cjs` i `npm run boot`: Byggeskolen sted 8 og 10 og Hyllebroen × iPhone 14, 360 px og liggende × bygging, valgt stav og PRØV; overlapp, utenfor skjermen og knuter som dekkes. Rettet det den fant: RUTENETT og ⚙ i ⋯ i liggende (`buildux_land_view.js`), MALER i ⋯ når noe er bygget (`buildtpl_view.js`, `btpl-built`), banneret «Snu telefonen» flyttet. Kjent, ikke rettet: i liggende stikker tekstene under materialene («stiv · lett 0,5») litt ut av panelet (tekst, ikke knapp, så testen ser det ikke).

### [x] R281 · Samlet oppsett for bunnen av byggeskjermen (Fra tester: Rune) (v2.362)
En modul eier stående bunn: `buildbot_logic.js` (`botLayout`, `botReserve`, `botProblems`, testes i node) og `buildbot_view.js` (setter left/top/width/height på de eksisterende knappene, eier CSS-en under `#bld.bot`). Gamle bunnregler i `buildux_view.js` avgrenset med `#bld:not(.bot)`, `cornersCss` bare liggende, `onerow_view.js` og `tlm.buildonerow` fjernet, valglinjen får feltet fra oppsettet (`selBar.frame(sel, bot.selArea())`). Skjermbilder likt v2.361. Fire materialer på smal skjerm får nå plass. Ingen ny Playwright-test (valg fra Rune).

### [x] R280 · Én rad nederst i byggeskjermen og stripe under PRØV (Fra tester: Rune) (v2.361)
Valgt fra kladd (Forslag 1 og B). `onerow_view.js` flytter de eksisterende knappene med CSS (stående, ny skjerm): kostnadslinje + én rad (materialer, ↶, PRØV); zoom, RUTENETT-hjørneknapp og byggefysikk-merket bort fra bunnen; valglinjen (R276) på radens plass; SAKTE/PAUSE/STOPP på raden under prøven; `BOTPX` bruker `onerowReserve`. Under prøven: `OBJ.stripe` (tynn stripe etter belastning, `stripeOf`), veien som gjenstand, ingen fortykkelse. Valg `tlm.buildonerow`. Test: `test_onerow.mjs`.

### [x] R279 · Fjern brun bakside rundt gjenstander (Fra tester: Rune) (v2.360)
`rodDepth25` har fått `shadowOnly`; brukes når staven tegnes som gjenstand (`grid_view.js` og prøven i `build.js`). Veibanen og vanlige bjelker (uten gjenstander) har baksiden som før.

### [x] R278 · Gulv ved å trykke staven en gang til (Fra tester: Rune) (v2.359)
Trykk på allerede valgt stav kaller `rodAgain` (bytter rolle med `roleToggle`; snor/kabel gir melding). Gjelder berøring i den nye byggeskjermen og `grid.tap`.

### [x] R277 · Figuren med sekk som vokser (Fra tester: Rune) (v2.358)
Alle laster tegnes som figuren med sekk (`drawSackFigure`, størrelse fra vekt og trinn). Sekk-stige etter bestått sted: samme bygg, `massK` × 1,5 / 2,5 / 4 / 7 / 12 (`build_sack_logic.js`, `sackStep` i `build.js`); ekstrarundene rører ikke bokføringen. Rekord i `tlm.sack`. Valg `buildsack`. Funn: sted 1 (lett last) bærer alle fem trinn med to trestaver, sted 7 (tung last) ryker på trinn 4. Åpent (neste skritt, avtalt med Rune): la stjernene følge sekken (krever at hvert av de 15 stedene sjekkes for hva som er oppnåelig innen budsjett), jevnere vanskelighet på steder med lett last, og sekk-merket på stedskortet.

### [x] R276 · Fast valglinje for valgt stav (Fra tester: Rune) (v2.357)
Knappene som fløt rundt det valgte (rolle, stål, kopier, ✕) dokkes på én rad over kostnadslinjen med CSS (`selbar_view.js`, `selbarSlots` regner plassene; `selStep` i `build.js`). Kostnadslinjen viser det valgte. KOPIER i lim inn-modus følger fortsatt kopien. Åpent: TREKANT-hjelpen og «Hull i gulvet» flyter fortsatt på brettet.

### [x] R275 · Oppstartsvakt mot svart skjerm (Fra tester: Rune) (v2.356)
Skallet (Tilbake · ⋯ · ⚙) ble stående uten at spillkoden startet. Vakt i `index.html`: feil før `__game` finnes, eller 60 s uten start, gir én ny innlasting med ferske filer (`tlm.bootfresh` gir filene et ekstra merke for denne versjonen); så melding med LAST PÅ NYTT. Feilen lagres i `tlm.bootfail` og logges som «oppstart» + `js_error` ved neste start. Årsaken er ikke bekreftet (trolig gammel og ny fil blandet etter utlegging): se etter «oppstart» i rapportene.

### [x] R274 · TILPASS og MENY ut av ⋯-menyen (Fra tester: Rune) (v2.355)
Skjult i arket med CSS (`buildux_view.js`). Igjen: last, NULLSTILL STED, LUKK. Hovedmenyen nås med tilbake-pilen og så «Tilbake» (to trykk).

### [x] R273 · Fester på sted 6 og 8 (Fra tester: Rune) (v2.354)
Samme tre ekstra fester som sted 9. Sted 6: tre-vei i fire deler + vifte fra bakken bærer ball, bil og robot i begge fysikker (kostnad 10, ★★); tårnbro koster 16 (over budsjett 11). Sted 8: tre holder aldri, stål-vei holder alene; støtter er valgfrie. Rettet: `gridExport`/`gridImport` har ekstra fester sist, så koder fra før festene kom leses likt.

### [x] R272 · Kortere ⋯-meny: ⚙ og speil ut (Fra tester: Rune) (v2.353)
⚙ skjules i arket (egen knapp på skjermen). Speil-knappene skjules i arket og står øverst i ⚙ mens du bygger (`bld.bux.mirror('add'|'flip')`, `mirrorOk()`). Igjen i menyen: last, NULLSTILL STED, TILPASS, MENY, LUKK.

### [x] R271 · ⚙ rett på byggeskjermen (Fra tester: Rune) (v2.352)
Rund ⚙-knapp øverst til høyre i byggeskjermen (`data-bx="gear"` i `buildux_view.js`), skjult under PRØV og når menyen er åpen.

### [x] R270 · KODE og LIM INN fra ⋯-menyen til ⚙ (Fra tester: Rune) (v2.351)
Menyen i byggeskjermen har bare speil, last, NULLSTILL STED, TILPASS, ⚙, MENY og LUKK. KODE og LIM INN står øverst i ⚙ mens du bygger.

### [x] R269 · Rett festene på alle steder i Byggeskolen (Fra tester: Rune) (v2.441)
**Løst i v2.441:** staven hviler der den er festet (`seat`), bare i den stive fysikken (Bro/Familie) og bare i Byggeskolen. Da slipper ingen flate broer gjennom, og fasitene klarer like mange sekkrunder som før. Gjenstår: de vanlige brettene (når Rune ber om det) og Ingeniør (gammel løser). Under står forsøkene fra v2.350.
Mål: fjerne feilen der stavenden i veiens feste dyttes ut av kanten (feste av tre bærer 62 % av bruddgrensen uten last). Prøvd 15. des, tre varianter, alle med `site.grid.rock` på alle 15 steder:
1. Stavenden kolliderer ikke med kanten (som Hengebro i R268): 6 testfiler slår ut. Kanten bar også stavenden, så noe blir svakere (eksempelbroen på Fagverk bærer ikke ballen, kongestolpen på sted 8 får leddbrudd) og noe sterkere (svakt bygg på Trapp vinner, en ramme uten diagonaler holder: da forsvinner poenget med trekanter).
2. Festet følger staven når den løftes opp på kanten ved start: 10 testfiler slår ut. Veien ligger da et hakk over kanten, og lasten slår festet i stykker når den kjører på.
3. Variant 1 med sterkere feste (×1,6 og ×2,5): de samme 6 filene slår ut, så styrken er ikke årsaken.
Konklusjon: dette er ikke en innstilling av last og budsjett, men en ny modell av festet og ny innstilling av fasit, eksempelbroer, stjernebevis og hint på de fleste stedene. Bør kjøres som egen runde (runneren), sted for sted, hvis det skal gjøres.

### [x] R268 · Kabel-hengere i Ingeniør på Hengebro (Fra tester: Rune) (v2.349)
Funn: stavenden i veiens feste dyttes ut av kanten i fysikken, så et feste av tre bærer 62 % av bruddgrensen uten last (stål 9 %). Rettet på Hengebro med `site.grid.rock` (stive staver boltet i festene). Ikke gjort: samme rettelse på de andre stedene; den gjør Ingeniør lettere overalt og krever ny innstilling av vanskelighetsgraden (testene låser dagens).

### [x] R267 · Sterkere heng fra tårn (Fra tester: Rune) (v2.348)
Funn: heng i snor var ikke for svakt; stavenden i festet bak på kanten ble dyttet ut av underlaget, så leddet røk før lasten kom (Ingeniør). Rettet med `rock`-merke på ledd i ekstra fester. Tårnbro av tre med snor holder i begge fysikker på sted 9 (budsjett 14 → 16). Hengebro (sted 10) har fått fasit: bærekabel i bue med hengere av tre. Kjent: hengere av kabel alene holder i Familie, ikke i Ingeniør (vei-festet av tre ryker).

### [x] R266 · Fester i bakken og tårn i Byggeskolen, prøvd på sted 9 (Fra tester: Rune) (v2.347)
Ekstra fester (`site.grid.extra`, etter de vanlige ankrene så gamle byggedata gjelder): ett i bakken midt under broen, ett bak på hver kant. Søyle/skråstøtter nedenfra og tårn med bakstag kan bygges. Funn: på sted 11 og 13 (maks 3 staver) kan ikke støtter bygges, derfor sted 9. Heng i SNOR fra tårn holder i Familie, ikke i Ingeniør (samme svakhet som Hengebro). Gjenstår (ikke bestilt): flere steder, egne stjernekrav for støttebygg, sterkere heng i Ingeniør.

### [x] R265 · Alle steder i Byggeskolen får det sted 8 har (Fra tester: Rune) (v2.346)

Virkelighets-utseende på alle 15 steder og VIS LØSNING i rutenett på 14. Gjenstår: kabel-løsning for Hengebro (holder i Familie, faller i Ingeniør), oppdrag med figur og egen forklaring ved tap per sted (ikke valgt nå).

### [x] R264 · Flere krav i Dagens bro (fra Rune) (v2.344)

«Få ★★★» og «bygg bare i tre» er lagt til. Bare tre gis kun på steder der et tre-bygg er prøvd i `test_dagens_steder.mjs`.

### [x] R263 · Dagens bro kan bestås på alle 15 steder (fra Rune) (v2.342)

Søk i node fant et bygg i veibanen med minst ★★ på hvert sted; byggene er låst i `test_dagens_steder.mjs` (i `npm test`), så endrede grenser eller fysikk ikke kan gjøre en dag umulig. Ingen grenser måtte justeres.

### [x] R262 · Mykere risting ved sammenbrudd (Fra tester) (v2.341)

Meldt fra Byggeskolen sted 9: bildet hakket når broen brøt sammen. Ristingen fra R257 er dempet (4 px, roligere, ingen opphoping), og gyngingen stopper ved første brudd. Venter på bekreftelse fra mobil før saken lukkes.

### [x] R261 · Dagens bro (fra Rune) (v2.340)

Knapp på hovedmenyen, dagens sted i Byggeskolen med ett krav (minst ★★ eller kolonnen), rekke og deling av resultat (`dagens_logic.js`). Mulig videre: flere kravtyper.

### [x] R260 · Ryddet ⋯-meny på byggeskjermen (fra Rune) (v2.339)

Dobbeltknapper fjernet, speil bare når noe er bygget, menyen over de flytende knappene, DOBBEL BRO / trekanthjelp / nullstill alle flyttet til ⚙, og LAB 8 åpner uten lås. Sjekket på iPhone 14 i Playwright i sted 1 og 8.

### [x] R259 · ⚙ Innstillinger fra byggeskjermen (fra Rune) (v2.338)

⋯-menyen på byggeskjermen (og på låste steder) har ⚙ INNSTILLINGER, som åpner det vanlige innstillingspanelet over byggeskjermen. Opprydding i ⋯-menyen er foreslått og venter på Runes valg.

### [x] R258 · Hurtigknapp LAB 8 på hovedmenyen (fra Rune) (v2.337)
Egen knapp på hovedmenyen som åpner Byggeskolen rett på sted 8 (`?sted=lab8`, `schoolSiteParam` i `byggeskole_logic.js`). BYGGESKOLE under VELG BRETT er uendret. Sjekket på iPhone 14 i Playwright. Av/på: `tlm.menulab8`.

### [x] R257 · Mer moro i brobyggingen: sammenbrudd, bil med hjul, kolonne og gyngende bro (fra Rune) (v2.336)
Rune ba om en gjennomgang av hva som gjør brobyggingen morsommere, gir grunn til å komme tilbake og har litt mer ekte fysikk, og valgte «sammenbrudd og bil med hjul» og «kolonne og gyngende bro».
Gjort, i delt kode og sjekket i Byggeskolen (sted 6 og 8, iPhone 14): (1) Familie på alle steder lar løse deler falle som stive biter (`FAM.fall`, uten køen fra Bro), med risting, flis og vanndråper (`build_juice_logic.js`).
(2) Leke-bilen tegnes med to hjul som står på veibanen (`carPose`). Ekte to-hjulsfysikk er bygget (`opts.wheels` i `build_phys.js`), men står av: med vekten på to hjul holder bruer som skal svikte, og kjente løsninger mister bilen, så alle stedene må justeres først (⚙ → Admin, `tlm.buildwheels`).
(3) Ekstralast `convoy` (tre biler, slippes én om gangen, parkerer bak målet): tilbys bare i Byggeskolen og er aldri et krav. (4) Gynging som fjær og demper på tegningen (`build_sway_logic.js`); fysikken og resultatet er uendret.
Ikke gjort (forslag videre): dagens bro, «slå deg selv», fri byggeplass, «Ekte»-bryter, medalje for kolonnen, og justering av stedene for ekte hjul.

### [x] R255 · Bro-aktig fysikk: logisk fall ved brudd, ekte fagverk og stressfarge, prøve på sted 8 (fra Rune) (v2.331)

**Bakgrunn.** Rune viste to bilder fra et annet brobyggerspill (stålfagverk med stressfarge; en bro der én stav brister, resten blir hengende i leddene, den løse delen faller som en stiv bit og lastebilen følger veibanen ned) og spurte: «Når ting bryter, faller ting mer logisk av. Og her bygges ting mer bro-aktig fysikk. Kan vi nærme oss dette?» Han svarte ja til alle fire: logisk fall ved brudd, ekte fagverk i fysikken, stressfarge som i bildet, og en prøve på sted 8 (Materialer, `lab8`) først. **Han vil beholde gjenstandsutseendet (blyant, jernlist, snor fra R253) og oppdraget (R254): det passer spillet.** Utseendet røres ikke. Byggeskolen først (R226/R227); ingen utrulling til vanlige brett før Rune ber om det.

**Krav.**
1. **Ingen regresjon:** dagens Ingeniør og Familie er uendret overalt. Den nye fysikken er et nytt valg «Byggefysikk: Bro (prøve)» ved siden av Familie/Ingeniør (`build_family.js`/`SETTINGS`, gruppe Spill), som er på bare for sted 8 i piloten og lett å slå av. Fallback er alltid forrige fysikk.
2. **Logisk fall ved brudd** (`build_phys.js`): når en stav brister, blir bygget henget sammen i leddene; deler som ikke lenger er forbundet med et anker blir stive biter som faller fritt under tyngdekraft og roterer (ikke strekkes, ikke fryser). Lasten (bilen) følger veibanen sin og faller med den. Bruddene skjer stav for stav i rekkefølge etter stress, ikke alt på en gang. Deterministisk (samme bygg og last gir samme utfall).
3. **Ekte fagverk:** staver er stive og tåler bare trykk og strekk i leddene; ingen nudel-bøy (R250 er allerede begrenset i Familie; her gjelder det selve fysikken). Hvem som vinner og taper på sted 8 skal fortsatt stemme med de beregnede referansene (løsningen i `grid.solution` vinner, tre alene taper) i den nye modusen; er det avvik, skal sted 8 sin last/budsjett justeres (data), ikke testene svekkes.
4. **Stressfarge:** stavene (i gjenstandstegningen fra R253) tones grønn → gul → rød etter belastning mens bilen kjører, som i bildet; kombinér med eksisterende varselfarge/risting fra R250, uten ny tung tegning (flate polygoner, ingen shadere). Mål FPS med Playwright `devices['iPhone 14']` før og etter.
5. Delt kode (R101/R226); `logEv('bro_brudd', …)` ved hvert brudd; `test_buildfamily.mjs` og nye tester i `test_buildbridge.mjs` (deterministisk, biter faller, lasten følger, referansene på sted 8 i begge moduser); `test_paritet.mjs`, `npm test` og boot grønne; NYTT-rad (norsk og engelsk, `level: 'bygglab'`, trinn med knapper), versjon og CHANGELOG; Playwright iPhone 14 av sted 8 (bro som holder, bro som brister og faller) og et annet Bygglab-sted som skal være uendret.

**Ferdig når.** På sted 8 med «Bro (prøve)» på: en bro som holder står stille med stressfarge, en bro som brister mister én stav om gangen og de løse delene faller som stive biter med bilen på veibanen, andre steder og de gamle fysikkene er uendret, referansene på sted 8 stemmer, tester og boot er grønne.

### [x] R254 · Oppdrag med formål: figur og kort historie på sted 8 i Byggeskolen (fra Rune) (v2.329)

**Bakgrunn.** Rune vil at brobygging skal være et utsnitt av virkeligheten, ikke en klinisk byggestasjon. Fase 1 (R251 diorama og gjenstander, R253 staver som gjenstander) er ute. Fase 2: et oppdrag med formål. Rune valgte «figur + kort historie» på sted 8 (Materialer, `lab8`) i Byggeskolen (R226/R227): en liten figur (for eksempel roboten) står ved ene kanten og har en grunn til å komme over; når PRØV trykkes kommer den seg over broen og får en liten reaksjon i mål. Fysikk, last (`massK`, bilen), budsjett og stjerner er uendret. Utrulling til andre steder først på bestilling.

**Krav.**
1. **Figur:** bruk eksisterende robot-/figurtegning (se lasten `robot` på lab6/lab7, `build_view25*.js`, `bygg_obj_*`) eller en enkel flat tegning (maks noen få polygoner, ingen skygger). Den står på startkanten før PRØV og på målkanten etter at bilen er over (en enkel reaksjon, for eksempel hopp og smil; ingen ny fysikk, ingen ny last). Taper man, blir den stående og ser trist ut.
2. **Historie:** oppgaveteksten på sted 8 starter med én kort setning om hvorfor figuren skal over (for eksempel «Roboten må hente nøkkelen på den andre siden»), og en kort melding i mål. Tekster i `i18n.js` på norsk og engelsk; nevn knappene (PRØV), ikke taster.
3. **Data i stedet for kode:** historie og figur ligger som data på stedet (for eksempel `lab.story` i `levels/bygglab`-generatoren `tools/make_bygglab.mjs`) slik at flere steder kan få oppdrag senere uten ny kode; delt kode, ikke tilpasset sted 8 (R101/R226).
4. Bryter i `SETTINGS` (gruppe Spill) «Oppdrag i Byggeskolen»: på for sted 8 i piloten, lett å slå av; `logEv('oppdrag', …)` ved start og i mål.
5. `test_paritet.mjs`, `npm test`, boot, NYTT-rad (norsk og engelsk, `level: 'bygglab'`), versjon og CHANGELOG; visuell sjekk med Playwright `devices['iPhone 14']` av sted 8 (før PRØV, i mål, tapt) og av et annet Bygglab-sted som skal være uendret; mål FPS før og etter.

**Ferdig når.** Sted 8 viser en figur og en kort historie, figuren er ved målet etter at bilen kommer over og trist hvis man taper, fysikken og testene er uendret, andre steder er uendret, tester og boot grønne.

### [x] R253 · Staver tegnet som gjenstandene (blyant ser ut som blyant), sted 8 i Byggeskolen (fra Rune) (v2.327)

**Bakgrunn.** Rune etter R251: «Blyant bør se ut som blyant osv.» I R251 fikk materialknappene gjenstandsnavn på sted 8 (Materialer), men stavene på byggeflaten er fortsatt vanlige staver. Rune valgte «staver tegnet som gjenstanden», først sted 8 i Byggeskolen (R226/R227), fysikk, priser og koder uendret; materialene er fortsatt `wood`/`steel`/`rope` internt. Utrulling til andre steder og brett først på bestilling.

**Krav.**
1. Finn hvor stavene tegnes i den delte byggeskjermen (`grid_view.js`, `build_view25*.js`, `buildux_*`) og legg gjenstandsutseendet der, slik at andre steder kan få det senere uten omskriving. Gjenstandene som R251 navnga gjelder: blyant (tre: gul/sekskantet kropp, tresatt spiss med grafitt, rosa viskelær i enden), stål (jernlist/stållinjal: grå blank med merker eller tall), tau (snor: flettet, slapp). Samme to materialer vises likt i knapper (liten ikon-miniatyr) og på byggeflaten.
2. Retningen følger staven (rotasjon og lengde), spissen og viskelæret skaleres ikke stygt; stavens slitasje-/varselfarge fra R250 (grønn → rød) skal fortsatt synes, for eksempel som fargetone eller omriss over gjenstanden.
3. Billig tegning (flate polygoner, ingen skygger og ingen nye tunge shadere); mål FPS med Playwright `devices['iPhone 14']` før og etter og skriv tallene i commit-meldingen.
4. Bryter i `SETTINGS` (gruppe Spill) «Staver som gjenstander»: på for sted 8 i piloten, lett å slå av. Norsk og engelsk tekst, knappene nevnes, ikke taster.
5. `test_paritet.mjs`, `npm test`, boot, NYTT-rad (norsk og engelsk, `level: 'bygglab'`), versjon og CHANGELOG; visuell sjekk med Playwright iPhone 14 av sted 8 med alle tre materialer, og av et annet Bygglab-sted som skal være uendret.

**Ferdig når.** På sted 8 ser en tre-stav ut som en blyant, en stål-stav som en jernlist og tau som en snor; varselfargen fra R250 synes fortsatt; FPS uendret; andre steder uendret; tester og boot grønne.

### [x] R252 · Materialknappene i Byggeskolen: bare tillatte materialer, og KABEL på Hengebroen (fra Rune) (v2.325)

**Bakgrunn.** Rune (v2.311, Bygglab sted 10 Hengebro, `key: "henge"`): «tre, stål og tau responderer ikke, andre knapper virker». Årsak funnet: Byggeskolens `.bux`-skjerm viser alltid knappene TRE/STÅL/TAU (`data-bx`, `buildux_view.js`, `BUX.mats` i `buildux_logic.js`) og skjuler `.gtools` (der KABEL ligger). Handleren kaller `grid.setMat(...)` (`grid_view.js`), som stille avviser materialer som ikke står i `allowedMats(site, cableOn)` (`grid_logic.js`). På sted 10 (`grid.mats = ["wood","cable"]`) gjør derfor STÅL og TAU ingenting, og KABEL har ingen knapp.

**Krav.**
1. Materialknappene på `.bux`-skjermen viser bare (eller grånet og tydelig merket) materialer som `allowedMats` tillater på stedet; ingen knapp som ser aktiv ut men ikke gjør noe.
2. KABEL får en egen knapp i `.bux` (data `cable`, norsk og engelsk tekst) som vises bare der kabel er tillatt (sted 10 og andre steder der `allowedMats` inneholder `cable`).
3. Avvises et materialvalg likevel (for eksempel via kode), vis en kort melding (toast) med knappene i teksten, ikke taster; legg `logEv('material_avvist', …)`.
4. Delt kode (`buildux_*`, `grid_view.js`, `grid_logic.js`); også `buildux_land_logic.js` og `buildux_land_view.js` der de lister materialer. `test_paritet.mjs` grønn.
5. Test i Byggeskolen: sted 10 (bare tre og kabel kan velges, kabel virker), sted 8 (tre, stål og tau virker som før), og minst ett sted uten kabel; Playwright `devices['iPhone 14']`. `npm test`, boot, NYTT-rad (norsk og engelsk, `level: 'bygglab'`), versjon og CHANGELOG.

**Ferdig når.** På sted 10 kan man velge TRE og KABEL og de virker, ikke-tillatte materialer er skjult eller tydelig grånet, andre steder er uendret, tester og boot grønne.

### [x] R251 · Byggeskolen som utsnitt av virkeligheten: diorama rundt gapet og gjenstander som materialer, pilot på sted 8 (fra Rune) (v2.323)

**Bakgrunn.** Rune: brobygging skal være et utsnitt fra det reelle problemet og ikke en klinisk ren byggestasjon. Han valgte fire retninger (diorama rundt gapet, gjenstander som materialer, oppdrag med formål, last som ting på hylla) og ba om at vi starter med en pilot på sted 8 (Materialer, `lab8`, key `materialer`) i Byggeskolen (R226/R227): ingen utrulling til vanlige brett. Oppdrag og last som ting kommer i senere faser.

**Krav.**
1. **Diorama:** på sted 8 viser byggeskjermen stedet rundt gapet (hyllekanter, et par bøker eller klosser, lys) dempet bak byggeflaten, i stedet for tomt mørkt rutenett. Rutenettet blir en svak hjelpeflate. Bruk det som allerede finnes (3D-vinkel R244, scenen `bygglab`); legg ingen tung ny three.js-last. **Mål FPS** (Playwright `devices['iPhone 14']`) før og etter og skriv tallene i commit-meldingen; er det merkbart tregere, skal dioramaet forenkles (statiske bokser, ingen skygger) eller hoppe over.
2. **Gjenstander som materialer:** knappene og tekstene på sted 8 viser gjenstander (for eksempel «blyant» for tre, «jernlist» eller «linjal av stål» for stål, «snor» for tau) med egenskapen (stiv, lett, trekker) som undertekst. Fysikk, priser, koder og delekode (`TLM1`) er uendret; `mat`-verdiene `wood`/`steel`/`rope` brukes fortsatt internt. Norsk og engelsk i `i18n.js`.
3. Alt i delt kode (`buildux_*`, `build_view25*`, `grid_view.js`, data i `levels/bygglab`-generatoren) slik at andre Bygglab-steder kan få det senere uten omskriving; en bryter i `SETTINGS` (gruppe Spill) «Byggeskolen i virkeligheten: på/av» som er på bare for sted 8 i piloten.
4. `test_paritet.mjs`, `npm test`, boot og NYTT-rad (norsk og engelsk, `level: 'bygglab'`, trinn med knapper) grønne; visuell sjekk med Playwright iPhone 14 av sted 8 og et annet Bygglab-sted (som skal være uendret).

**Ferdig når.** Sted 8 viser rommet rundt gapet og materialer som gjenstander, FPS er målt og akseptabel, andre steder er uendret, tester og boot grønne.

### [x] R250 · Solide staver i byggeren: liten bøy og sprekk-varsel i stedet for nudel (fra Rune) (v2.321)

**Bakgrunn.** Rune (iPhone, v2.318, Byggeskolen sted 8, Familie): broen «ser ut som spaghetti»; planker og stål bøyer seg i store buer mens bygget holder. Tre og stål er stive: de skal gi seg litt og enten holde eller sprekke. Rune valgte «solid med liten bøy og sprekk-varsel» (Familie tilgir fortsatt, men må se solid ut). Byggeskolen først (R226/R227), koden i delt kode (`build_view25*.js`, `build_phys.js`, `build_family.js`).

**Krav.**
1. Finn først hva som gir den store bøyen (selve fysikken, myke avstandsbegrensninger, eller at planken tegnes som en myk kurve) og skriv det i commit-meldingen.
2. Synlig bøy per stav begrenses til noen få grader (tre og stål), uten å endre hvem som vinner eller taper (utfallet i `test_buildfamily.mjs` og sted 8-testene er uendret).
3. Varsel før brudd: fargen går mot rødt, liten risting og knak-lyd (bruk eksisterende lyd/innstillinger, nye valg i `SETTINGS`, logg med `logEv`). Familie beholder nådetiden.
4. Over grensen for lenge: staven knekker tydelig i to biter (som i Ingeniør); tau henger slapt og trekker bare.
5. Gjelder Byggeskolen (`lab1`–`lab15`) og Hyllebroen likt (R101); `test_paritet.mjs` og `npm test` grønne; boot ok; NYTT-rad (norsk og engelsk), versjon og CHANGELOG.

**Ferdig når.** Skjermbilde med iPhone 14-emulering av sted 8 (Familie) under kjøring viser rette, solide staver med liten bøy og et rødt/gult varsel, ikke en bue; en tung last knekker en stav tydelig; tester og boot er grønne.

### [x] R248 · Fra Rune (samtale, 12. des) · VIS LØSNING bit for bit: legg løsningen på brettet en stav om gangen (v2.317)
Bakgrunn: Rune synes VIS LØSNING (R233/R240/R243, `labhint_logic.js`, `labhint_view.js`, `grid.solution`) er uoversiktlig på sted 8: løsningen har 7 staver, merkene ligger oppå hverandre og steg-teksten er en stor blokk. Rune ba om tre forslag og valgte «bit for bit»: i stedet for å se hele løsningen på en gang legger spilleren den på det ekte brettet en stav om gangen, med hjelp. Dette er ekstra til dagens VIS LØSNING, ikke en erstatning. Fra Rune ligger også en tidligere markering: «løsningsforslag er dyrere enn det brettet krever» (sted 8): løsningen koster 11 av 11, dvs. hele budsjettet; vis kostnaden tydelig underveis.
Krav: (1) i VIS LØSNING kommer en ny knapp LEGG TIL NESTE BIT (norsk, engelsk «ADD NEXT PIECE»; ikon + kort tekst; treffflate minst 44 px, i fast sone etter R242 uten overlapp stående og liggende); (2) trykk på den tegner kun neste stav i løsningen (i riktig rekkefølge fra `grid.solution`, nødvendige knuter først) som en blek stav i materialfargen med ett stort tall og navn («Bit 2 av 7: TRE fra A til B») i én linje; (3) en andre trykk (bekreft) eller dra-for-å-legge (valgfritt, velg det enkleste) legger staven på det ekte brettet via samme `gAddNode`/`gAddRod` som vanlig bygging, så kostnad, poeng, angre og PRØV virker som om spilleren la den selv; knappen går da til neste bit; (4) angre (ANGRE-knappen) tar bort siste bit og tilbake ett steg; hvis spilleren selv har bygget noe fra før, brukes bare de bitene i løsningen som ikke allerede ligger der (sammenlign med stav-nøkler), og bitene som er gjort vises avkrysset; (5) kostnadsboksen oppdateres fortløpende og viser «Kostnad x av 11»; når alle bitene er lagt, står det «Ferdig: trykk PRØV» og kostnaden er innenfor budsjettet; (6) fungerer på alle steder som har `grid.solution` (sted 5, 6, 8 og de som kommer), generert fra data, ikke håndskrevet per sted; (7) «Lite tekst» (R236) beholder tallet og materialnavnet på den bleke staven, lang forklaring bak (i); (8) tester: ny `test_labhint_pieces.mjs` (logikk uten DOM: rekkefølge, hopp over eksisterende staver, ferdig-tilstand, kostnad innenfor budsjett på alle steder med løsning, både Familie og Ingeniør), `test_paritet.mjs` og `npm test` grønne; rydd også den utdaterte `tools/live_losning_steg.cjs` (leter etter «TAU» på sted 8, som ikke har tau lenger) så den følger løsningsdata; (9) logg `logEv('bygg', 'vis løsning bit n av m')`; norsk og engelsk tekst, ingen taster; NYTT-rad (norsk og engelsk) med `level: 'bygglab'`; delt kode (`labhint_*`, `grid_view.js`, `buildux_*`), så Brobygger og Byggeskolen er like; sjekk i Playwright `devices['iPhone 14']` stående og liggende i Byggeskolen sted 8 (og sted 5) etter et tapt PRØV: legg alle bitene, trykk PRØV og se at broen vinner.
Ferdig når: sted 8 kan bygges ferdig ved å trykke LEGG TIL NESTE BIT syv ganger og så PRØV (broen vinner, kostnad innenfor budsjett), angre virker, ingen overlapp, og testene og boot er grønne. Rune tester på iPhone (Byggeskolen → sted 8, la det tape, trykk VIS LØSNING → LEGG TIL NESTE BIT).

### [x] R247 · Fra Rune (samtale; brukere synes byggeren er for streng) · Familiemodus i byggeren: lette staver, nådetid før brudd og gulv som styrkes av støtten (v2.313)
Bakgrunn: byggingen er en modul i et **familiespill**, og brukere synes den er for streng. Sammenligning med Poly Bridge (utvikleren fjernet masse i stavene og forsterker veien i skjul, nettopp for å unngå urettferdige brudd) og PhysSandbox viser at vår fysikk er den mest realistiske (egenvekt, bøyemoment, Euler-knekking), men den minst tilgivende. Vi skal **jukse litt for at det skal bli mer gøy**, uten å miste det som er bra: samme bygg gir alltid samme resultat, og spillet forklarer hvorfor noe brakk.
Avklart med Rune: tilgivende blir **standard**, dagens fysikk beholdes som valg; tre grep i første runde (under); **Byggeskolen først** (R227), ut til de vanlige brettene når Rune ber om det.
Krav: (1) **Valg «Byggefysikk»** i `SETTINGS` (gruppe Bygging): **Familie** (standard) og **Ingeniør** (dagens fysikk, uendret). I første runde gjelder Familie bare Bygglab-stedene `lab1`–`lab10`; alle andre brett bruker Ingeniør til Rune ber om utrulling (én bryter i delt kode, ikke kode per sted). (2) **Lette staver:** i Familie veier staver, planker og tau lite eller ingenting (én faktor, start ca. 0,15), så en stav til alltid hjelper og broen ikke ryker av egen vekt. Lasten (figur, ball, bil, robot), vekter, motvekter og klosser som brukes som vekt beholder massen sin, så Vippe og Trinse virker som før. Pris og budsjett er uendret. (3) **Varsel og nådetid før brudd:** en del som går over grensen ryker ikke med en gang. Den går i «varsel»: siger synlig, rister og gir lyd (knirk for tre, metallisk stønn for stål, egen lyd for tau), og ryker først hvis den er over grensen sammenhengende i en kort tid (start ca. 0,6 s) eller langt over (start ca. 1,6 × grensen). Kommer lasten seg over i tide, holder bygget, og spilleren får vite at det var på hengende håret. Gjelder planker, staver, tau og koblinger. (4) **Gulvet styrkes av støtten:** en gulvdel (rollene fra R157) tåler mer for hver bjelke eller hvert tau som er festet i den, opp til tre (start ca. +15 % per støtte), så god understøttelse lønner seg og gulvet ikke ryker av små støt. Vises ærlig: belastningsfargen og «Svakest her» regner med forsterkningen. (5) **Fortsatt deterministisk:** nådetid og risting bruker bare tid og tall, ingen tilfeldighet; samme bygg gir samme resultat i samme modus. (6) **Lesbart:** «hvorfor brakk det» og (i)-knappen sier fra når noe holdt på grunn av nådetid eller støtte. Modusen vises diskret i byggeskjermen. (7) **Beste bygg, koder og stjerner:** modusen lagres med innsendte bygg, og beste bygg på nett sammenlignes bare innen samme modus. Delekoder er uendret. Stjernegrenser vurderes på nytt for Familie, siden lette staver gjør billige løsninger mulig. (8) **Alle steder skal fortsatt være en oppgave:** `walk_bygglab` og referansebyggene går i begge moduser, og ingen Bygglab-sted skal kunne bestås uten å bygge noe fornuftig i Familie (sjekk særlig R246: ingen flat tau-bro). (9) Finjustering (vektfaktor, nådetid, grense for umiddelbart brudd, forsterkning per støtte) ligger i `SETTINGS` med `group: 'admin'`. Modus, varsler og «holdt på nådetid» logges med `logEv` og står i testrapporten. NYTT-rad med `level` i Bygglab.
Ikke med: generell skjult styrkemargin (valgt bort), endringer i de vanlige brettene, nye materialer, endret pris.
Ferdig når: en ny spiller i Byggeskolen får Familie uten å røre ⚙; en bro som i dag ryker av egen vekt eller av et kort støt holder i Familie, og samme bro oppfører seg som før i Ingeniør; en overbelastet del siger, rister og gir lyd før den ryker; et godt støttet gulv tåler målbart mer enn et ustøttet; Hyllebroen og de andre brettene er uendret; alle ti Bygglab-steder kan bestås og krever fortsatt bygging; tester for vektfaktor, nådetid (determinisme), støtteforsterkning og modus per sted; `test_paritet` grønn; Playwright-bilde (`devices['iPhone 14']`, stående og liggende) fra et Bygglab-sted er sett på; `npm test` og oppstartstesten grønne. Om det faktisk føles morsommere bekreftes på iPhone av Rune og familien (merkes «testes på iPhone»).

### [x] R246 · Fra Rune (samtale, 10. des) · Realistisk tau: ingen flat tau-bro, nedsig, sted 8 som ekte oppgave (v2.311)
Bakgrunn: Rune synes fysikken på sted 8 Materialer (Byggeskolen) er merkelig: «ingen bro ville blitt laget slik, og et tau ville ikke styrket noe slik det er satt opp». Målt i fysikken (v2.309): tau + stål i en rett, flat linje med knute én rute inn vinner (kostnad 9, tre stjerner), fordi tau er en ensidig «maks avstand»-binding (`build_phys.js`: `type: M.rope ? 'max' : 'bar'`, `pcr/ccapC` uendelig) som ligger stramt fra start og dermed oppfører seg som en stiv stav mot nedbøyning. Et flatt, stramt tau kan i virkeligheten ikke bære last tvers på seg selv. Kabel har allerede nedsig (`sag: 0.06` i `build_materials.js`), tau har det ikke. Fagverk av tre taper mot den tunge bilen, i stål holder det men koster 43 mot budsjett 11. Rune valgte: «Gjør fysikken realistisk: tau bare i strekk, ingen flat tau-bro», og at steder som bruker flatt tau omlegges.
Krav: (1) tau og kabel bærer bare strekk og har nedsig: et tau mellom to punkter i samme høyde bærer ikke bil eller last tvers på seg selv (det siger ned til en kurve eller tar ikke lasten); gi tau nedsig på linje med kabel (`sag`, valgfritt litt mer enn kabel), uten at hengebro/stagbro der tauet henger over eller under noe (strekk langs en vinklet linje, oppheng fra et tårn) slutter å virke; (2) ingen byggemåte der et flatt tau i veilinjen fungerer som vei for bilen: sjekk at «tau flatt som vei» taper på alle steder, mens tau i oppheng/strekk (diagonal, hengende) fortsatt hjelper; (3) sted 8 «Materialer» (`bygglab` nøkkel `materialer`) lages om til en oppgave som ekte broer løses: velg budsjett, last og materialer slik at et vanlig fagverk der materialvalget betyr noe (f.eks. stål i de belastede stavene, tre i resten, tau bare i strekk) gir tre stjerner innenfor budsjett, og en tre-bro alene taper; legg løsningen som data i `grid.solution` (VIS LØSNING) og gå stedet med `node tools/walk_route.mjs`; (4) alle andre steder og brett som bruker tau (sted 5 og andre) sjekkes med et skript som prøver de kjente løsningene på nytt; de som slutter å virke får ny løsning eller nytt oppsett, og listen over endrede steder står i CHANGELOG; (5) hint, oppgavetekst og tapsmelding på sted 8 og berørte steder oppdateres så de forklarer realistisk: «stål bærer, tau trekker, tre er lett»; ingen tekst om tau som flat vei; (6) tester oppdateres uten å svekkes: `test_buildeff.mjs`, `test_labhint.mjs`, `test_paritet.mjs`, nivåtester; ny test: flatt tau som vei taper, hengebro-oppsett med tau vinner; (7) norsk og engelsk tekst, ingen taster; logg `logEv`; NYTT-rad (norsk og engelsk) med `level: 'bygglab'`, `spot` ved sted 8; `docs/NIVAER.md` oppdateres; (8) delt kode (Brobygger og Byggeskolen like); sjekk i Playwright `devices['iPhone 14']` stående og liggende i Byggeskolen sted 8 og et annet sted som bruker tau.
Ferdig når: et flatt tau bærer ikke lenger bilen, sted 8 er en ekte fagverksoppgave som er gått med walk_route (løsning vinner, tre alene taper), alle steder med tau er sjekket og fungerer, og testene og boot er grønne. Rune tester på iPhone (Byggeskolen → sted 8: bygg fagverk med stål og tre, prøv også tau flatt og se at det ikke bærer).

### [x] R245 · Fra Rune (samtale, 10. des) · Fjern vindkraft fra siden i «dobbel bro»; bred bro blir utseende (v2.309)
Bakgrunn: Rune synes «dobbel bro» (R123) er et rart konsept og fysikken merkelig. Research (Poly Bridge, Bridge Constructor, World of Goo) viser at brospill bruker én flat sidebro, uten sidevind og tverrstag i regnskapet. Rune valgte: «Fjern vindkraft fra siden, behold bred bro som pynt». R244 (v2.307) tegner allerede bred bro som én 3D-bro. Nå skal sidekraften ut av fysikken i den vanlige byggeskjermen; fysikken blir ren 2D. Den separate 3D-laben (R130/R131, `build_phys3.js`, `grid3d_*`, brett-id `lab3d`) er et eget 3D-spor og røres ikke.
Krav: (1) i `build_phys.js` (`createSim2`, `SIDE.*`, `stage.wind`) fjernes sidevind, tverrstag-styrke og «planet bak» som en egen fysikkdel fra PRØV i vanlig byggeskjerm: bygget beregnes som ett 2D-plan, med samme regler som resten (stavbudsjett, materialer, støtter R238); gammel logikk kan bli liggende bak et skjult admin-valg `buildwind` (standard av, `group: 'admin'`), men ingen brett skal kreve den; (2) «Bred bro» (⋯ → DOBBEL BRO / `tlm.build25d`) blir bare visning: spilleren velger bredde (smal, middels, bred) og får 3D-looken fra R244; planet bak og tverrstag koster ingenting og teller ikke i budsjett eller poeng (fjern dem fra `build_eff_logic.js`-regnskapet); teksten endres så den ikke lover sidevind eller stabilitet («bred bro: ser bredere ut»); (3) Byggeskolen sted 9 «Bred bro» og Kjøkkenbroen sitt delmål om sidevind: bygges om til vanlige 2D-oppgaver uten vind (velg et tydelig mål som passer stedet, f.eks. lengre spenn eller tyngre last, og få det gått med `node tools/walk_route.mjs`); fjern delmål som krever dobbelt bygg, og beholde rekkefølge, nøkler (`bygglab` sted-id) og lagret fremdrift; (4) alle tester oppdateres uten å svekkes: `test_paritet.mjs`, `test_buildeff.mjs`, `test_labhint.mjs`, nivåtestene og eventuelle `test_25d*.mjs`; legg til en test som viser at et bygg i ett plan ikke lenger velter av vind og at kostnad og poeng er uavhengige av bred-bro-valget; (5) dokumentasjon: `docs/INNSTILLINGER.md` og `docs/NIVAER.md` (linje om «dobbel bro») oppdateres; (6) norsk og engelsk tekst, ingen taster; logg `logEv('bygg', 'bred bro er bare visning')` ved bruk; NYTT-rad (norsk og engelsk) med `level: 'bygglab'`; (7) delt kode så Brobygger og Byggeskolen er like; sjekk i Playwright `devices['iPhone 14']` i Bygglab sted 9 og Kjøkkenbroen, stående og liggende.
Ferdig når: ingen sidevind i vanlig byggeskjerm, bred bro er bare utseende uten kostnad, sted 9 og Kjøkkenbroen er løsbare uten vind (gått med walk_route), og testene og boot er grønne. Rune tester på iPhone (Byggeskolen → sted 9, bygg og trykk PRØV; ⋯ → DOBBEL BRO).

### [x] R244 · Fra Rune (samtale, 10. des) · Kraftigere 3D-look i byggeskjermen: brattere vinkel, dybde og bred bro som én 3D-bro (v2.307)
Bakgrunn: Rune synes «dobbel bro» (R123) er et rart konsept og fysikken merkelig. Research på andre brospill (Poly Bridge, Bridge Constructor, World of Goo) viser at de bruker én flat sidebro uten dobbel bro; lesbarheten kommer av dybde og farget belastning. Rune vil se broen fra siden, «litt 3D-aktig». Byggeskjermen har allerede 2,5D (R137, `build_view25.js`, pitch 18°, `buildview25` på som standard), men Rune vil ha det tydeligere. Rune valgte «Mer 3D: kraftigere skråvinkel og dybde», og at det bare er visning: fysikk og data (u, v) er uendret.
Krav: (1) økt skråvinkel og dybde: `TILT.pitch` øker (ca. 28–32°, juster visuelt), sidehelling og perspektiv litt kraftigere, staver, knuter og veiplate får tydeligere dybde og sideflate; (2) valg `buildtilt` i ⚙ Spill (gruppe Byggeskjerm i SETTINGS): Svak (dagens), Middels, Kraftig (standard Middels), dokumentert i `docs/INNSTILLINGER.md`; (3) når «Bred bro» (R123, dobbel bro) er på, tegnes de to flatene som forside og bakside av én bro: bakre flate svakere tegnet i dybden, med synlige tverrstag og veidekke mellom, slik at det leses som én bred 3D-bro og ikke to broer; ingen endring i fysikken; (4) alle trykk, snapping, lupe, hint, VIS LØSNING og soneoppsettet (R242) treffer samme rutenettpunkter (eksakt invers, utvid `test_view25.mjs` til alle tre nivåene); (5) ingen overlapp med knapper, kostnadsboks eller navn (R241/R242) stående og liggende; (6) ytelse: ikke mer enn 2 ms ekstra per bilde (`tools/perf_build.cjs`); (7) delt kode (`build_view25.js`, `build_view25_view.js`, `grid_view.js`), så Brobygger og Byggeskolen er like (`test_paritet.mjs`); logg `logEv('bygg', 'visning vinkel ...')`; NYTT-rad (norsk og engelsk) med `level: 'bygglab'`; sjekk i Playwright `devices['iPhone 14']` stående og liggende i et Bygglab-sted (lav og bred bro) med skjermbilder før og etter.
Ferdig når: byggeskjermen ser tydelig mer 3D ut, bred bro leses som én bro, treffpunkter er uendret (test), og testene og boot er grønne. Rune tester på iPhone (Byggeskolen → et sted, ⚙ Spill → vinkel Middels/Kraftig).

### [x] R243 · Fra tester: Rune (v2.302, markert i rapporten fra sted 8 Materialer) · VIS LØSNING steg for steg med materialnavn (v2.305)
Bakgrunn: Rune markerte i testrapporten: «Gjelder: 8/15 Materialer · dette er vis løsning. Forstår fremdeles ikke.» VIS LØSNING (R233/R240, `labhint_logic.js`, `labhint_view.js`, `grid.solution`) kom opp etter 6 mislykkede forsøk, men den bleke skissen viser ikke hvilke staver som er tau og hvilke som er stål, eller hva spilleren skal gjøre. Rune valgte «steg for steg med navn på materialet».
Krav: (1) VIS LØSNING i rutenett tegner løsningen i materialfargene (tre, stål, tau, samme farger som materialknappene) med små nummererte merker ved hver stav («1 TAU», «2 STÅL», engelsk «1 ROPE», «2 STEEL») og tydelige knutepunkter; (2) en kort steg-linje (én til to linjer, i `i18n.js`, norsk og engelsk, knappene nevnt, ingen taster) bygges av dataene: «1: velg TAU og trekk fra venstre anker hit. 2: velg STÅL og trekk herfra til høyre anker. Trykk PRØV.»; generer teksten fra `grid.solution` (stavenes rekkefølge og materiale), ikke håndskrevet per sted, så den virker for alle steder som har løsning som data; (3) steg-linjen ligger i en fast sone (jf. R242 `buildzone_logic.js`) og dekker ikke broen, kostnadsboksen eller knappene; ingen overlapp liggende og stående (utvid geometritesten i `test_buildzone.mjs`); (4) trykk på et steg-merke (eller NESTE STEG) uthever den staven på skissen, så spilleren ser hvor hver stav går; valgfritt hvis det blir trangt; (5) «Lite tekst» (R236) beholder merkene med materialnavn, men skjuler lang forklaring bak (i); (6) logg `logEv('bygg', 'vis løsning steg …')`; test i `test_labhint.mjs`: stegteksten genereres riktig fra løsningsdata for sted 8 (tau + stål) og ett annet sted med løsning, og alle kjente løsninger vinner fortsatt; (7) delt kode, så Brobygger og Byggeskolen er like (`test_paritet.mjs`); NYTT-rad (norsk og engelsk) med `level: 'bygglab'`; sjekk i Playwright `devices['iPhone 14']` (stående og liggende) i Byggeskolen sted 5 og 8 etter et tapt PRØV.
Ferdig når: VIS LØSNING viser materialfarger, nummererte merker og en forklaring som sier konkret hva spilleren gjør, uten overlapp, og testene og boot er grønne. Rune tester på iPhone (Byggeskolen → sted 8, la den tape, trykk VIS LØSNING).

### [x] R242 · Fra Rune (samtale, skjermbilde liggende, v2.299) · Liggende byggeskjerm: faste soner, ingenting overlapper (v2.303)
Bakgrunn: Rune sendte skjermbilde av byggeskjermen liggende (iPhone, Byggeskolen sted 8, 2000×920) og skriver «liggende bygger blir rotete, rydd opp». På bildet: VIS LØSNING er en bred brun stripe over hele skjermen midt i bildet og dekker brettet; stedsnavnet «Materialer · 8/15» ligger delvis bak MALER-knappen under kostnadsboksen; den røde × (slett valgt stav) og en gullring står oppe i kostnadsboksen og oppå broen; (i) og søppelbøtte (Slett alt, R239) ligger tett opp mot kostnadsboksen; flere flagg står ved siden av broen. Rune valgte «faste soner for alle elementer». R240 (VIS LØSNING på sted 8) og R241 (navnemerket) er nå utlagt og skal inn i soneoppsettet.
Krav: (1) liggende (bredde > høyde) får faste soner: venstre kolonne (tilbake, spill/«Bred bro», ⋯, (i), søppelbøtte), midtre topp (kostnadsboksen med navnet «8/15 Materialer» fra R241 i egen linje uten å dekkes av noe), høyre kolonne (materialvalg, RUTENETT, PRØV, ⚑), nederst venstre (angre, zoom); ingen element får ligge utenfor sin sone eller oppå broen/brettet; (2) VIS LØSNING og SKJUL LØSNING blir en liten knapp i en sone (ikke en full-bredde stripe), plassert slik at den ikke dekker broen eller andre knapper; samme for tap-melding og resultatknapper; (3) MALER, rød × og gullringen (valgt stav, flyttbar node) flyttes ut av kostnadsboksen: valgt-stav-verktøyene (× slett, GULV/BJELKE, KOPIER) vises i en egen liten rad nær den valgte staven eller i en fast sone, uten å dekke kostnaden; (4) minst 44 px treffflater og minst 8 px mellomrom mellom knapper; (5) soneoppsettet er felles for alle femten Bygglab-steder og Hyllebroen (delt kode: `grid_view.js`, `buildux_*`, `bygglab_view.js`, `build_viewport_*`) og følger `visualViewport` (R231); stående modus er uendret eller også ryddet uten regresjon; (6) en test (Playwright-lignende kontroll eller ren geometri-test i `test_build*.mjs`) beregner boksene til alle knapper liggende på iPhone 14 (844×390) og iPhone 14 Pro Max (932×430) og krever at ingen overlapper hverandre eller kostnadsboksen; sjekk i Playwright `devices['iPhone 14 landscape']` i Byggeskolen (sted 1, 5, 8, 15) og Hyllebroen, både uten valgt stav, med valgt stav, med VIS LØSNING og etter PRØV; (7) norsk og engelsk, ingen taster, logg med `logEv`; NYTT-rad med `level: 'bygglab'`; `test_paritet.mjs` og `npm test` og boot grønne.
Ferdig når: liggende byggeskjerm har faste soner uten overlapp (målt i test og sjekket på skjermbilde), VIS LØSNING er en liten knapp, navnet er fullt lesbart, og testene er grønne. Rune tester på iPhone liggende (Byggeskolen → sted 8).

### [x] R240 · Fra tester: Rune (v2.298, rapport fra Byggeskolen sted 8 Materialer) · Sted 8: tydeligere løsning og hint (v2.301)
Bakgrunn: Rune meldte «dette brettet er ikke løsbart» på sted 8 (Materialer, bil ×8, budsjett 11). Målt i fysikken (v2.298): stedet er løsbart, tau + stål i to staver (knuten én rute inn fra venstre ankeret) gir 3 stjerner, kostnad 9; en trekantbro av tre alene eller tau/tre alene taper; stål hele veien er for dyrt. Runes forsøk var en tre-trekantbro som tapte. Oppgaveteksten og hintet sier ikke at materialvalget er løsningen. Samme mønster som sted 5 (R233): hint + VIS LØSNING etter et tapt PRØV.
Krav: (1) hintet og oppgaven på sted 8 sier kort og konkret hva som avgjør (bilen er tung: bytt materiale, ikke bare flere staver; tre bærer lite, stål er sterkt men dyrt, tau trekker), uten å bli en tekstflom (jf. R236, hjelp bak (i)); (2) etter det første tapte PRØV vises VIS LØSNING (som på sted 5, R233): en blek løsning tegnes (tau + stål, knute én rute inn) med SKJUL LØSNING for å fjerne den; gjenbruk koden fra R233 og legg løsningen som data på stedet (delt kode, ikke spesialkode for sted 8), slik at andre steder senere kan få det med én linje data; (3) tapsmeldingen sier hva som svikter («tre bærer ikke bilen, prøv tau og stål»), ikke bare at den falt; (4) de kjente løsningene og alle tester (`test_labhint.mjs`, `test_buildeff.mjs`, `test_paritet.mjs`) er fortsatt grønne; legg inn en test som bygger løsningen fra stedets data og ser den vinne innenfor budsjett; (5) norsk og engelsk tekst, ingen taster; NYTT-rad med `level: 'bygglab'`; (6) test i Byggeskolen (sted 8) i Playwright `devices['iPhone 14']`, stående og liggende.
Ferdig når: sted 8 viser et tydelig hint og VIS LØSNING etter et tapt forsøk, løsningen kan bygges fra den, og testene og boot er grønne. Rune tester på iPhone (Byggeskolen → Sted 8 Materialer).

### [x] R241 · Fra Rune (samtale, 10. des) · Brunavn og stedsnummer alltid synlig på byggeskjermen (v2.300)
Bakgrunn: Rune ber om at navnene på bruene gjøres synlige, så det er lett å melde inn feil og endringer på dem (i dag må han huske at det var «sted 8» eller «Bred bro»). Rune valgte «navn + nummer alltid synlig på byggeskjermen».
Krav: (1) byggeskjermen viser alltid et lite navnemerke med stedsnummer og navn, f.eks. «8/15 Materialer», også i «Lite tekst» (R236) og liggende; plasseres i topplinjen eller like under uten å dekke brettet, hjørneknappene, PRØV, (i) eller Slett alt (R239) (kontroller iPhone 14 stående og liggende, ingen overlapp); (2) navnet hentes fra stedets data (`lab.key`/`lab.n`/`lab.of`, tekst i `i18n.js`) og gjelder alle 15 Bygglab-steder og Hyllebroen (hver bro/oppdrag har et navn), også de vanlige brettene med bygging; (3) ⚑-boksen (MELD) og testrapporten har navnet forhåndsutfylt, f.eks. «Gjelder: 8/15 Materialer», og rapporten får en linje «Bro: …» så det står i `tlm_feedback`; (4) trykk på navnemerket kan åpne ⚑ MELD med navnet forhåndsutfylt (valgfritt hvis det blir trangt); (5) delt kode (`grid_view.js`, `buildux_*`, `bygglab_view.js`), så Brobygger og Byggeskolen er like (`test_paritet.mjs`); logg med `logEv`; (6) norsk og engelsk; tester i `test_build*.mjs`/`test_flag*.mjs` (navnet vises og kommer med i rapporten); NYTT-rad med `level: 'bygglab'`; sjekk i Playwright `devices['iPhone 14']` i Byggeskolen (sted 1, 8 og 15) og Hyllebroen.
Ferdig når: alle byggeskjermer viser stedets navn og nummer uten overlapp, ⚑-meldinger og rapporter bærer navnet, og testene og boot er grønne. Rune tester på iPhone (Byggeskolen → et sted, trykk ⚑).

### [x] R239 · Fra Rune (samtale, v2.296) · «Slett alt» på byggeskjermen: ikon i hjørnet, alltid synlig (v2.298)
Bakgrunn: Rune skriver «slett alt på et brobygging bør være mulig». I dag finnes NULLSTILL STED og NULLSTILL ALLE bare i ⋯-menyen (Byggeskolen), og i vanlige brett finnes ingen rask måte å tømme hele byggingen. Rune valgte «ikon i hjørnet, alltid synlig».
Krav: (1) et lite søppelbøtte-ikon (treffflate minst 44 px) i et hjørne av byggeskjermen som alltid er synlig når det finnes noe bygget (staver, noder, planker, ledd, flater); skjult eller nedtonet når byggingen er tom; ikke oppå brettet, ikke i veien for PRØV, hjørneknappene eller (i) (kontroller iPhone 14 stående og liggende); (2) trykk viser en kort bekreftelse («Slette alt du har bygget her?» med SLETT og AVBRYT, ikoner/ord kort, jf. R236); SLETT tømmer hele byggingen på stedet (rutenett og klassisk modus), nullstiller valg og PRØV-resultat, og beholder oppdrag, stjerner og lagrede beste poeng; (3) ANGRE-knappen (finnes fra før) kan få det slettede tilbake i ett trinn, eller bekreftelsen vises med «kan angres»; (4) i Byggeskolen skiller den seg fra NULLSTILL STED og NULLSTILL ALLE (de beholdes uendret i ⋯); (5) delt kode (`grid_view.js`, `buildux_*`, `build.js`) så Brobygger, alle ti(femten) Bygglab-steder og Hyllebroen er like (`test_paritet.mjs`); (6) norsk og engelsk tekst på aria-label og bekreftelse, ingen taster nevnt; logg med `logEv('bygg', 'slett alt')`; (7) test i `test_build*.mjs`: tom bygging skjuler ikonet, bygg + slett gir tomt grid og bevart poeng, angre gir tilbake; sjekk i Playwright `devices['iPhone 14']` i Byggeskolen (Bro og Trapp) og Hyllebroen.
Ferdig når: ikonet vises når noe er bygget, sletter alt etter bekreftelse, kan angres, ligger fritt fra andre knapper på iPhone, og `npm test` og boot er grønne. Rune tester på iPhone (Byggeskolen → Bro).

### [x] R238 · Fra Rune (samtale, skjermbilde sted 8 Materialer, v2.294) · Støtter og diagonaler i byggingen skal telle i fysikken (v2.296)
Bakgrunn: Rune prøvde å bygge en vanlig trekant-/fagverksbro på sted 8 (Materialer; budsjett 11, bil ×8) og endte på «Kostnad 23 av 11». Han har prøvd mange byggespill og sier at det er noe galt med fysikken og regnskapet. Målt i `build_phys.js`/`grid_logic.js`: bare dekket (rad langs veien mellom ankrene) bærer lasten; staver over eller under veien som ikke er gulv gir ingen gevinst, så en fagverksbro er bare dyrere. Eneste vinnere er materialvalg (tau + stål, kostnad 9). Rune ba om at støtter skal være ekte i fysikken.
Krav: (1) i rutenett-fysikken skal diagonaler og stolper som er festet i dekket (knutepunkt i veien) faktisk avlaste dekket: en trekant-/fagverksbro over et gap skal tåle mer enn en rett rad med samme materiale (stivhet/bøyning og kraftfordeling må følge stavene, ikke bare dekket); (2) kostnad og belastning skal henge sammen: en velbygd trekantbro av tre skal kunne slå en rett rad av tre på samme sted, og mer stål/støtte skal gi mer bæreevne, ikke bare høyere pris; (3) ingen eksisterende sted blir uløselig: alle kjente løsninger (`lab.solutions`, `SOL` i `test_buildeff.mjs`, steder 1–15, Hyllebroen) skal fortsatt vinne, og Vanskelig-serien (sted 11–15) skal fortsatt kreve mer enn én rett rad av én type; juster `massK`, budsjett og stjerneterskler per sted der det trengs og dokumenter det i `docs/NIVAER.md` (fjern avsnittet «Ærlig om fysikken» eller skriv det om); (4) sted 8 (Materialer): en trekantbro av tre eller tre/stål innenfor budsjett 11 skal kunne vinne, i tillegg til tau + stål (9); mål dette med `simDefAuto`/`runSim` og legg tallene i testen; (5) kort tydelig tilbakemelding: etter et tapt PRØV markeres den mest belastede staven (finnes fra før som «Svakest her») og, når en støtte ikke er festet i dekket, vises et lite symbol ved stedet (ikke ny tekstflom, jf. R236, hjelp bak (i)); (6) delt kode (`build_phys.js`, `grid_logic.js`, `grid_view.js`), så Brobygger og Byggeskolen er like (`test_paritet.mjs`); logg med `logEv`; tester i `test_build*.mjs` med målte tall; (7) utrulling: bygges og testes i Byggeskolen (`lab1`–`lab15`) først; vanlige brett får bare det som følger av delt fysikk, og eventuelle endringer i brettenes løsbarhet skal sjekkes med `node tools/walk_route.mjs`; (8) `npm test` og boot grønne, NYTT-rad (norsk og engelsk), sjekk i Playwright `devices['iPhone 14']`.
Ferdig når: en trekantbro på sted 8 kan vinne innenfor budsjettet, rette rader av én type taper fortsatt på Vanskelig-serien, alle kjente løsninger vinner, og testene er grønne. Rune tester på iPhone (Byggeskolen → Materialer).

### [x] R237 · Fra Rune (samtale) · Vanskeligere byggebrett med faste begrensninger (Byggeskolen først) (v2.293)
Bakgrunn: Rune merker lite variasjon og fysikk i byggingen: han drar stort sett én planke over og er ferdig. Han valgte «vanskeligere brett med faste begrensninger» og testing i Byggeskolen først (R227-regelen: ut til vanlige brett først på bestilling).
Krav: (1) 4–6 nye Bygglab-steder (`lab11`+) med stigende vanskelighet og faste begrensninger: få tilgjengelige staver, tung last midt på, skrå eller ujevn grunn, to støttepunkt, hull for stort til én planke, slik at en enkelt planke ikke holder og trekanter/støtter må brukes; (2) hvert brett har en tydelig, kort oppgave og stavbudsjett som vises som ikon/tall (ikke ny tekstflom, jf. R236); (3) belønning/poeng for effektiv konstruksjon (færre staver, lavere belastning), ikke bare at den holder; (4) delt kode (`buildux_logic.js` `BUX.labKeys`, `build.js`, `grid_view.js`), `BUX.labExceptions` forblir tom, `test_paritet.mjs` grønn; (5) hvert brett kan løses: `node tools/walk_route.mjs` og en løsning som testen bygger og PRØVer; en enkelt planke skal feile på brett 2 og utover; (6) norsk og engelsk tekst, knapper i stedet for taster; NYTT-rad; (7) sjekk i Playwright `devices['iPhone 14']` i Byggeskolen (stående og liggende).
Ferdig når: de nye stedene finnes i Byggeskolen, er løsbare men ikke med én planke, og `npm test` og boot er grønne. Utrulling til vanlige brett først når Rune ber om det.

### [x] R236 · Fra tester: Rune (v2.289, skjermbilde, Byggeskolen) · Byggeskjermen: nesten ingen tekst, bare ikoner (v2.291)
Bakgrunn: Rune sendte skjermbilde av byggeskjermen med en valgt stav og skriver «fortsatt veldig mye tekst på skjermen. Trenger vi alt?». På bildet står samtidig: toppbanneren «Ferdig: trykk PRØV, eller dra flere staver.», hjelpeteksten «Trykk × for å slette staven. GULV / BJELKE øverst velger om den kan gås på.», GULV/BJELKE-bryteren, etiketten «TRE 1,77 · 1 poeng · GULV» og «+2 poeng», × og KOPIER, «BYTT TIL STÅL (+2)» og «MÅL 8». Rune valgte «nesten ingen tekst, bare ikoner». Fortsetter R230 (ryddigere byggeskjerm).
Krav: (1) valgt stav: bare ikoner og korte symboler: bryter GULV/BJELKE med ikoner (uten ordene, med ikonenes forklaring i aria-label og i (i)), × som ikon, KOPIER som ikon, BYTT TIL STÅL som et lite stål-ikon med «+2» (ikke hele setningen); (2) toppbanneren («Ferdig: trykk PRØV…») og hjelpeteksten («Trykk × for å slette…») skjules; ordene vises bare i begynnelsen (første gang per sesjon, eller til første stav er lagt) eller når (i)-knappen trykkes (samme (i) som R230, én knapp for all hjelp og belastning); (3) etiketten «TRE 1,77 · 1 poeng · GULV» og «+2 poeng» erstattes av én kompakt chip med materialikon og tall (lengde, poeng) som vises kort ved valg av stav; (4) «MÅL n» blir et lite flagg-ikon med tallet; (5) nytt valg i ⚙ Bygging «Lite tekst» (standard på; av gir dagens tekster) i riktig gruppe i `SETTINGS`, dokumentert i `docs/INNSTILLINGER.md`; (6) ingen elementer overlapper hverandre eller bygget (kontroller på iPhone 14 stående og liggende); treffflater minst 44 px; (7) delt kode (`grid_view.js`, `build_view25_view.js`, `buildux_*`, `build.js`), så Brobygger og Byggeskolen er like (`test_paritet.mjs`); norsk og engelsk tekst på aria-label; logg med `logEv`; test i `test_build*.mjs`; sjekk i Playwright `devices['iPhone 14']` i Byggeskolen (Bro og Trapp) og Hyllebroen.
Ferdig når: en valgt stav viser bare ikoner og én liten chip, all hjelp ligger bak (i), valget «Lite tekst» virker, og `npm test` og boot er grønne. Rune tester på iPhone (Byggeskolen → Bro).

### [x] R235 · Fra tester: Rune (v2.283, Byggeskolen Trapp, liggende) · Målflagget «blir med» når utsnittet flyttes (v2.288)
Bakgrunn: Rune melder at når han flyttet skjermen (dro i byggeutsnittet), ble flagget med. Han bekreftet at det gjelder målflagget på brettet. Mistanke: `flagPlan` (`build_flag_logic.js`, R145, `pinned`) fester flagget til skjermkanten når målet kommer utenfor skjermen, slik at et helt flagg henger igjen ved kanten og følger fingeren i stedet for å stå fast på terrenget og bare vise en pil.
Krav: (1) reproduser i Playwright (Byggeskolen → Trapp, liggende 874×402, og stående) med ekte berøring: dra utsnittet til målet går ut av bildet og se hva som tegnes (`goalFlagPlan`, `drawGoalFlag` i `build.js`, `fp.pinned`); (2) står flagget på terrenget når målet er i bildet, og tegnes det da som en del av brettet og beveger seg med utsnittet (som terrenget)? Rett det hvis ikke; (3) når målet er utenfor skjermen, tegnes bare en liten kantmarkør (pil og et lite flagg-symbol med «MÅL» og avstand), ikke et helt flagg, og den er tydelig annerledes enn et flagg på terrenget; (4) kantmarkøren tar ikke imot trykk (pekeren går gjennom) og dekker ikke knapper eller byggeområdet; (5) ingen flagg henger igjen etter at utsnittet er flyttet tilbake; (6) delt kode, så Brobygger og Byggeskolen er like (`test_paritet.mjs`); logg med `logEv`; test i `test_buildflag*.mjs`; sjekk i Playwright `devices['iPhone 14']` stående og liggende.
Ferdig når: flagget står fast på terrenget når målet er i bildet, utenfor bildet vises bare en liten kantmarkør, og `npm test` og boot er grønne. Rune tester på iPhone (Byggeskolen → Trapp).

### [x] R234 · Fra tester: Rune (v2.283, Byggeskolen Trapp, liggende) · PRØV virker bare når man trykker ovenfor knappen, og stoppet-meldingen vises ikke (v2.285)
Bakgrunn: Rune melder «Prøv knappen virker ikke» i Byggeskolen, sted 2 (Trapp), telefonen liggende (874×402). Rapportens diagnose (R231) viser fem trykk der `for lavt under knapp` = 6 (median 39 px, størst 49 px) «under rope» (tau-knappen i verktøyraden), og hvert slikt trykk følges av hendelsen `bygg prøv stoppet lab2: ingen gulvdel (gulv 0, bjelke 2, tau 0)`. Altså: PRØV reagerer på trykk ca. 35–49 px (ca. 6 mm) ovenfor selve PRØV-knappen, slik Rune beskrev tidligere, og når den reagerer, stopper den fordi begge delene har rollen BJELKE (ingen gulv) med meldingen «Du trenger noe å gå på. Velg en del og trykk GULV.» (`role.none`), som Rune ikke ser/forstår. I Playwright (iPhone 14 liggende, 750×340 og 874×402) ligger PRØV riktig (`elementFromPoint` treffer), så feilen er trolig knyttet til iOS-layout (sikre områder, `visualViewport`) eller til at PRØV-trykket tolkes fra en annen rektangel enn den som tegnes.
Krav: (1) reproduser i Playwright liggende 874×402 med ekte berøring i Byggeskolen Trapp: bygg to staver (de får rollen BJELKE), trykk PRØV midt på og 40 px over, og sjekk hvilke trykk som utløser `prøv stoppet`; finn hvorfor trykk ovenfor knappen treffer (feilrektangel? `transform`, `safe-area`, panelhøyde 88 px i `byggux liggende layout`, `build_viewport_*`, `grid_view.js`) og rett det slik at bare trykk på selve knappen utløser PRØV og hele knappen treffer; (2) diagnosen (`nearMiss`) skal også loggge hvilken knapp som faktisk ble utløst av trykket, og hvor langt over/under knappens tegnede kant det lå; (3) når PRØV stopper fordi ingen del er GULV, vises en tydelig melding midt i byggeskjermen (ikke bare en kort toast), på norsk og engelsk, med en knapp «GJØR TIL GULV» som setter rollen på de valgte (eller alle) delene til GULV; i Trapp (og andre steder uten tau) er standardrollen GULV når delen er flatere enn ca. 45°, slik at to staver som ligger som en trapp ikke blir BJELKE; (4) test (`test_buildramp.mjs`/`test_build*.mjs`): stopp-melding med knapp, rollebytte, og at trykk 40 px over PRØV ikke utløser den; `test_paritet.mjs` grønn; sjekk i Playwright `devices['iPhone 14']` stående og liggende i Byggeskolen (Trapp og Bro).
Ferdig når: PRØV reagerer bare på selve knappen i liggende format, stopp-meldingen er synlig og kan løses med ett trykk, og `npm test` og boot er grønne. Ekte iPhone-test tas av Rune (liggende, Byggeskolen → Trapp).

### [x] R232 · Fra tester: Rune (v2.277, iPhone, skjermbilde) · ⚑-boksen er for full: to faner MELD og RETTELSER (v2.279)
Bakgrunn: Rune sendte skjermbilde fra Byggeskolen (Tau og gummi): ⚑-boksen viser «Du har meldt 58 · 49 rettet · 2 under arbeid · 0 rettet å sjekke», deretter alle rettelsene (hver med SJEKKET/ANGRE og GÅ DIT), og først langt nede skrivefeltet, «Meld feil», «Legg til backloggen», kategoriene (Styring, Kamera, Hopp, Gange, Annet) og Bra/OK/Vanskelig. Rune klarer ikke å navigere der; knappene havner utenfor skjermen. R225 la rettelsene (`renderInbox` i `main.js`, `flag_fixes.js`, `fixes_view.js`) øverst i samme boks.
Krav: (1) ⚑-boksen får to faner øverst: MELD (åpen som standard: skrivefelt, Meld feil, Legg til backloggen, kategorier, Bra/OK/Vanskelig, alt synlig uten rulling på iPhone 14 stående) og RETTELSER (med antall som ikke er sjekket, f.eks. «RETTELSER 2»; innholdet er dagens liste med SJEKKET/ANGRE og GÅ DIT, i eget rullefelt); (2) oppsummeringslinjen («Du har meldt … rettet … å sjekke») ligger i RETTELSER-fanen, ikke i MELD; (3) har du uleste rettelser, vises et lite merke (tall) på RETTELSER-fanen; boksen åpner likevel på MELD med mindre ⚑ ble åpnet fra en rettelse/lenke; (4) boksen har maks høyde (ca. 80 % av synlig skjerm, `visualViewport`) og egen rulling, og knappene (faner, Meld feil) er alltid synlige; treffflater minst 44 px; (5) norsk og engelsk tekst, ingen taster; (6) samme boks i alle brett og i byggeskjermen/Byggeskolen (delt kode, `test_paritet.mjs` grønn); (7) logg med `logEv`; test i `test_flag.mjs`/`test_fixes.mjs`; sjekk i Playwright `devices['iPhone 14']` stående og liggende, også i Byggeskolen (Tau og gummi).
Ferdig når: ⚑-boksen åpner på MELD med alt synlig, RETTELSER er en egen fane, ingenting ligger utenfor skjermen, og `npm test` og boot er grønne.

### [x] R231 · Fra tester: Rune (v2.275, iPhone) · Byggeskjermen: trykk treffer ca. 6–7 mm for lavt, alt virker forskjøvet (v2.277)
Bakgrunn: Rune melder at han i byggeren må trykke 6–7 mm (ca. 40–45 css-piksler) over selve knappen, og at alt ser ut til å forskyve seg. Playwright (iPhone 14, Byggeskolen/Bro, v2.275) viser ingen feil: alle knapper i `#bld` treffer på midten (`elementFromPoint`), `innerHeight` = `visualViewport.height`, ingen scroll. Feilen er derfor trolig iOS-spesifikk: forskjellen mellom layout-viewport og synlig viewport når Safari-verktøylinjene vises eller skjules (ca. 44–50 px), slik at `position: fixed; inset: 0` (`#bld`, `build.js` ca. linje 92) og/eller JS-målte posisjoner (`TOPPX/BOTPX`, `innerHeight`, hjørneknapper R221, (i)-knappen R230) ikke stemmer med der fingeren treffer.
Krav: (1) forsøk å reprodusere i Playwright ved å emulere forskyvning (`visualViewport.offsetTop`/ulik `innerHeight` og layout-høyde, `window.scrollTo`, rotasjon stående/liggende) og mål trykk mot knappene på alle ti Byggeskole-steder og Hyllebroen; (2) diagnose i spillet: når et trykk (`pointerdown`) i byggeskjermen ikke treffer en knapp, men lander innenfor 70 px under en synlig knapp (altså fingeren «for lavt»), logges `logEv('bygg', 'trykk-forskyvning dy=…')` med `innerHeight`, `visualViewport.height/offsetTop/pageTop`, `scrollY` og `screen.height`; summert i rapporten (⚑/testrapport), så Rune kan sende den; (3) forsvar: byggeskjermen (`#bld`) måles og plasseres mot `visualViewport` (høyde og `offsetTop`, oppdatert ved `resize`/`scroll` på visualViewport og ved retningsendring), `window.scrollTo(0,0)` når siden har rullet, og `100dvh` i stedet for `100vh` der det brukes; ingen plassering av knapper fra `innerHeight` alene; (4) nytt valg i ⚙ Admin «Trykkjustering (px, loddrett)» (standard 0) som flytter treffpunktet for berøring i byggeskjermen, så Rune kan finjustere og sende tallet; (5) gjelder alle ti Byggeskole-steder og Hyllebroen via delt kode (`build.js`, `buildux_*`, `grid_view.js`); test i `test_build*.mjs` og `test_paritet.mjs` grønn; sjekk i Playwright `devices['iPhone 14']` stående og liggende; (6) NYTT-rad som sier at Rune skal sende testrapporten etter noen trykk (om det fortsatt er forskjøvet).
Ferdig når: byggeskjermen plasserer og treffer riktig også med Safari-verktøylinjer, diagnosen logger forskyvning hvis den fortsatt finnes, Trykkjustering finnes i ⚙ Admin, og `npm test` og boot er grønne. Ekte iPhone-test tas av Rune.

### [x] R230 · Fra Rune (samtale, skjermbilde av PRØV-resultat) · Ryddigere byggeskjerm: fjern FRA/TIL og flytt «Største belastning» bak en (i)-knapp (v2.274)
Bakgrunn: Rune synes byggeskjermen er travel etter PRØV. På skjermbildet (Byggeskolen, Bro) ligger FRA- og TIL-merkene, den lange gule teksten «Største belastning: tre 3,5, 26 % av grensen (strekk).», fargeskalaen «slapp – nær brudd», «Svakest her»-ringen og resultatpanelet oppå hverandre. FRA/TIL er unødvendige. Teksten skal ikke stå midt over broen.
Krav: (1) fjern FRA- og TIL-merkene (og stiplede linjer ned til dem) fra byggeskjermen på alle ti Bygglab-steder og i vanlige brett; ankerpunktene tegnes som før; (2) flytt teksten «Største belastning …» bort fra broen: den vises ikke lenger som gul boble over broen, men bak en liten (i)-knapp i et hjørne av byggeskjermen (treffflate minst 48 px; ikke oppå brettet); trykk viser teksten i en boble som lukkes ved nytt trykk eller trykk utenfor; (3) (i)-knappen vises bare når det finnes en belastningstekst (etter PRØV); (4) fargeskalaen «slapp – nær brudd» og «Svakest her» beholdes, men ingen overlapp med knapper eller panel på iPhone 14 stående og liggende; (5) norsk og engelsk tekst, ingen taster nevnt; (6) delt kode (`grid_view.js`, `build_view25_view.js`, `buildux_*`), så Brobygger og Byggeskolen er like (`test_paritet.mjs`); (7) logg med `logEv`, test i `test_build*.mjs`; sjekk i Playwright `devices['iPhone 14']` i et Bygglab-sted (Bro og Trapp).
Ferdig når: FRA/TIL er borte, belastningsteksten ligger bak (i) og ikke dekker broen, skjermen er tydelig mindre travel, og `npm test` og boot er grønne.

### [x] R229 · Fra backlog (Grep-kode) · Tydelig negativ markering av glatte flater (v2.272)
Bakgrunn: grep-flater har oransje kant og figuren rekker ut en arm når noe kan gripes (v0.28), men glatte flater (olje i Verkstedet, R63: `workshop_logic.js` `createSlickTracker`, hint første gang du sklir, valg `tlm.slickhint`) mangler en tydelig negativ markering. Spilleren får vite at en flate er glatt først etter å ha sklidd.
Krav: (1) glatte flater får en egen, tydelig negativ markering som ikke kan forveksles med grep-kanten (annen farge enn oransje, for eksempel blank/lilla skimmer med «glatt»-mønster, uten farger alene: også et symbol), synlig på avstand og fra siden; (2) når figuren står nær og GREP ville ha tatt en glatt flate, vises et kort varsel («Glatt – kan ikke gripes», norsk og engelsk, nevner knappen GREP) og figuren rekker ikke ut armen; (3) markeringen gjelder alle glatte flater (oljeflekker og andre `slick`-flater), uten ekstra tegnekall i verdenen (delt materiale/instanser); (4) valg i ⚙ (gruppe Hjelp, `SETTINGS`) som kan skrus av; (5) logg med `logEv`; test i `test_slick*.mjs` eller `test_climbfeel.mjs`; sjekk visuelt i Playwright `devices['iPhone 14']` i Verkstedet (Nivå 9).
Ferdig når: en glatt flate kan kjennes igjen på avstand, GREP mot den gir et tydelig «glatt»-varsel, og `npm test` og boot er grønne.

### [x] R228 · Fra tester: Rune · JUSTER: målforslagene MÅL 1–4 blir tydelige merker på kartet (v2.270)
Bakgrunn: Rune spurte hva MÅL 1, MÅL 2 osv. gjør (rapport v2.259). Forslagene (opptil fire flater oppe på møbler, `goalCandidates`) tegnes allerede som nummererte gule ringer på kartet (`leditor_view.js`, ca. linje 333), men de er små (radius 12) og har samme farge som målringen, så de overses, og knappene sier ikke hva de gjør.
Krav: (1) tegn forslagene større og i en annen farge enn gullringen (målet), så de ikke forveksles; det sist valgte forslaget markeres; (2) trykk på et merke virker som knappen MÅL n (flytter målet; treffflate minst 44 px; berøring; `touch-action: none` på kartet); (3) en kort forklaring over knappene, på norsk og engelsk (`leditor_text.js`): «Forslag til målsted. Trykk et nummer for å flytte flagget dit.»; (4) merkene oppdateres når forslagene regnes ut på nytt; (5) logg med `logEv('leveleditor', ...)`; test i `test_leditor*.mjs`; sjekk i Playwright `devices['iPhone 14']` med et brett laget fra bilder (bretteditoren, ikke brubygging).
Ferdig når: forslagene er tydelige og skiller seg fra målringen, trykk på dem flytter målet, forklaringen vises, og `npm test` og boot er grønne.

### [x] R226 · Fra Rune (samtale) · Byggeskolen skal alltid ha siste design og byggemåte av bruer (v2.267)
Bakgrunn: Rune tester i Byggeskolen (hovedmenyen, Bygglab-stedene `lab1`–`lab10`) og vil alltid se samme siste design og byggemåte som på Hyllebroen. Sjekk 5. des (v2.265): `buxSite` i `buildux_logic.js` gir den nye forenklede byggeskjermen (hjørneknapper R221, Byggestil R219, bøyning R220) bare til tre av ti steder (`BUX.labKeys = ['bro','fagverk','bred']`). Trapp, vippe, tau, last, tåler, materialer og henge (`lab2`, `lab3`, `lab5`–`lab8`, `lab10`) bruker fortsatt den gamle skjermen. R101 sier at bygging skal være lik; testen `test_paritet.mjs` sjekker bare at de tre stedene får skjermen.
Krav: (1) gå gjennom alle ti Bygglab-steder i Playwright `devices['iPhone 14']` (stående): åpne byggeskjermen, bygg, trykk PRØV, og noter hva som mangler mot Hyllebroen (hjørneknapper, Byggestil, synlig bøyning og «Svakest her», hint, lyd); (2) gi alle steder den nye skjermen og byggemåten som lar seg gjøre (utvid `labKeys` eller fjern listen), uten å bryte stedenes egne regler (tau holder bare strekk, vippe, last, tåler, materialer); der et sted trenger egen tilpasning løses det i de delte modulene, ikke i enkeltsteder; (3) kan et sted ikke få den nye skjermen, skriv hvorfor i `docs/NIVAER.md` og gi Rune beskjed i rapporten, og la testen kreve en begrunnelse per unntak; (4) stram `test_paritet.mjs` slik at hvert Bygglab-sted må ha nyeste skjerm (eller et dokumentert unntak), og at nye funksjoner i bygging legges i delt kode; (5) legg regelen «Byggeskolen først: alle byggeendringer skal sjekkes i et Bygglab-sted» inn i `CLAUDE.md` under R101; (6) NYTT-rad og `logEv`; sjekk av alle steder med skjermbilder.
Ferdig når: alle Bygglab-steder har samme design og byggemåte som Hyllebroen (eller dokumentert unntak), testen fanger avvik, og `npm test` og boot er grønne.

### [x] R224 · Fra tester: Rune · Målet i JUSTER lar seg fortsatt ikke flytte (R216 virket ikke på iPhone, v2.247) (v2.264)
Bakgrunn: R216 (v2.247) la inn «dra gullringen» og «SETT MÅL HER», men Rune svarte på RETTELSER-meldingen med «Rettelse virker ikke: Får ikke flyttet det» (to meldinger om samme sak: først rapport v2.245, nå svar på v2.247). Altså lot en ekte iPhone seg ikke flytte målet, selv om testene var grønne. Mistanker: (a) testen drar med mus/`pointer`-hendelser, men iPhone sender `touch`-hendelser, og `touch-action`/`touchmove` på kartet (`#ledMap`, `leditor_view.js`) stopper draget eller starter siderulling; (b) gullringen er liten eller ligger skjult under en ting (treffflate under 44 px), så draget aldri treffer den; (c) «SETT MÅL HER» krever at en flate er valgt først, og meldingen «Trykk først en flate» vises bare kort; (d) flytting godtas bare på «nåbare» steder og avvises uten tydelig beskjed på små kart; (e) kartet er et annet brett enn testbrettet (`mine-wfucy7`, bilde-til-brett).
Krav: (1) reproduser først med ekte berøring: Playwright `devices['iPhone 14']` med `page.touchscreen`/touch-hendelser (ikke mus) på et brett laget fra bilde (bruk et lagret `mine-*`-brett eller en test-scene), åpne JUSTER, dra gullringen og trykk SETT MÅL HER; skjermbilder før/etter; (2) rett årsaken (treffflate minst 44 px for gullringen, `touch-action: none` på kartet, flytting fungerer med både mus og berøring, tydelig beskjed når et sted avvises, og trykk på kartet velger flaten og markerer den slik at SETT MÅL HER virker i ett trykk); (3) legg til en test som bruker berøringshendelser; (4) behold alt som R216 testet; (5) Brobygger/Byggeskolen berøres ikke.
Ferdig når: målet kan flyttes med berøring i Playwright-emuleringen både ved å dra og med SETT MÅL HER, med skjermbilder, og `npm test` og boot er grønne. Rune prøver på iPhone og sier fra.

### [x] R225 · Fra tester: Rune · «Rettet»-oppgaver kan ikke hakes av fra ⚑-skjermen (v2.259) (v2.263)
Bakgrunn: Rune (rapport v2.259, Nivå 2 · Barnerom, ⚑ åpen midt i spillet) markerte «Styring: På flagget så får jeg ikke haket ut rettet oppgaver». R80 la en avkrysning for rettelser i hovedmenyen (RETTELSER, `fixes_logic.js`, `fixes_view.js`), og svar fra Claude vises også i ⚑-boksen (`renderInbox`, `main.js`). Tolkning: i ⚑-boksen kan Rune ikke krysse av at en rettet sak er sjekket, slik som i RETTELSER på hovedmenyen. Usikkert: om han mener ⚑-boksen eller en egen liste.
Krav: (1) i ⚑-boksen vises hvert svar («Rettet: …») med en avkrysning (SJEKKET) som lagres på samme måte som i RETTELSER (`fixes_logic.js`), og teller i samme tall; (2) avkryssing kan angres; (3) lenken til brettet (hvis svaret har brett) virker også fra ⚑-boksen; (4) norsk og engelsk tekst, bare knapper (ikke taster); (5) test i `test_fixes.mjs`/`test_flag.mjs`; sjekk i Playwright `devices['iPhone 14']`.
Ferdig når: en rettet sak kan hakes av og av igjen fra ⚑-boksen, tallet i menyen stemmer, og `npm test` og boot er grønne.

### [x] R223 · Fra tester: Rune · Spotify fades ut når et brett starter (feil i R204, v2.259) (v2.261)
Bakgrunn: Rune (samtale, v2.259, iPhone): «Når jeg starter et brett så fader den ut Spotify. Jeg ønsker å kunne ha musikk mens jeg tester.» R204 (v2.231) satte `navigator.audioSession.type = 'ambient'` ved oppstart og første trykk (`main.js` `applySession`, `unlockAudio`) med valget «Spotify i bakgrunnen» (`tlm.spotifymix`, på som standard), men Spotify dempes likevel når et brett starter. Mulige årsaker å undersøke, i denne rekkefølgen: (a) talesyntese (`speechSynthesis`, `primeVoice`, hjelpetekster/stemme ved brettstart): på iOS kan tale dempe andre apper uavhengig av `audioSession`; (b) `audioSession` settes bare én gang, men går tilbake til `auto` etter at `AudioContext` opprettes/gjenopptas, eller når lydkonteksten suspenderes og startes (`lifecycle` i `audio_fx.js`); (c) et `<audio>`/`<video>`-element eller en annen lydkilde som ikke bruker Web Audio; (d) brettstart oppretter en ny lydkontekst eller kaller `resume()` uten å sette økten på nytt; (e) iPhone-versjoner uten `navigator.audioSession` (da hjelper bare å unngå tale og ny lyd-økt).
Krav: (1) les koden for alle steder som starter lyd eller tale (`speechSynthesis`, `AudioContext`, `resume`, `new Audio`) og lag en liste med dem i commit-teksten; (2) sett `audioSession.type = 'ambient'` på nytt etter hver `resume()` og ved brettstart (`startLevel`/`loadLevel`), og logg `logEv('lyd', ...)` med verdien den har etter oppstart av brettet; (3) tale (`speechSynthesis`) skal som standard være av når «Spotify i bakgrunnen» er på, eller bruke et eget valg «Stemme (kan dempe Spotify)» i ⚙ Lyd, av som standard; (4) ingen endring i spillets egne lyder når valget er av; (5) test i `test_audiosession.mjs` med stubbet `navigator.audioSession` og `speechSynthesis` som sjekker at økten er `ambient` etter brettstart og at tale ikke kalles når valget er av; (6) dokumenter i `docs/LYD.md` hva som er prøvd og at selve effekten må prøves på iPhone.
Ferdig når: etter brettstart står økten på `ambient`, tale kalles ikke som standard, loggen viser det, og `npm test` og boot er grønne. Rune prøver på iPhone med Spotify på og sier fra om den fortsatt fades.

### [x] R222 · Fra tester: Rune · Grafisk feil på slutten av brua i Barnerom (v2.259)
Bakgrunn: Rune (rapport v2.257, Nivå 2 · Barnerom, byggestedet `barn1`, «Bygg en bro over lekebøtta») markerte «Styring: Grafisk feil på slutten av brua», stående på figurens plass (-5.7, 12.4, -18.5) like før broen over lekebøtta, uten bygget bro (ingen PRØV i loggen). Loggen viser «bygg spøkelsesbro vist: barn1 (bridge)» (49,4 s) og at utsiktskamera (R213) slo seg på og av flere ganger ved kanten (48,5–55,4 s). Ikke reprodusert; ingen skjermbilde. Mulige årsaker å utelukke: (a) spøkelsesbroens (`build_ghost.js`) slutt tegnes feil eller flimrer, (b) byggetegningen etter R219 Byggestil eller R220 (bøyning i verden) når bygget flyttes ut i verden, (c) utsiktskameraet (R213) klipper gjennom kanten, (d) z-fighting mellom broenden og kanten på nattbord/hylle.
Krav: (1) reproduser først: åpne `?level=barnerom` i Playwright `devices['iPhone 14']`, gå til stedet ved (-5.7, 12.4, -18.5) med og uten `buildhelp`/spøkelsesbro, ta skjermbilder fra figurens kamera og fra siden, og fra kamera med utsikt på/av; finn hva som ser galt ut og i hvilken versjon det kom (sammenlign v2.255 og v2.257); (2) rett årsaken i den delte koden (ikke i enkeltbrett), og sjekk at samme feil ikke finnes i andre bygg-steder (Kjøkken, Bygglab); (3) regresjonstest der det går (ghost: lengde og ende; kamera: ikke gjennom geometri); (4) logg ved behov med `logEv`; (5) Brobygger og Byggeskolen skal være like (`test_paritet.mjs`).
Ferdig når: skjermbilder før og etter viser at broenden er riktig, årsaken er navngitt i commit-teksten, `npm test` og boot er grønne.

### [x] R221 · Fra Rune (samtale, inspirasjon Bridge Constructor) · Faste hjørneknapper i byggeskjermen: zoom +/−, rutenett, angre og start (v2.257)
Bakgrunn: Rune liker at Bridge Constructor har store runde knapper i faste hjørner: zoom + og − nede til venstre, rutenett-bryter og angre og grønn start nede til høyre, hint (lyspære) og lås øverst til venstre. Alt kan nås med én tommel.
Krav: (1) byggeskjermen får faste knapper i hjørnene (minst 48 px treffflate, ikke oppå brettet): ZOOM + og − (finnes i `build_zoom.js`), RUTENETT (viser/skjuler rutenett og snap), ANGRE, og PRØV (grønn); eksisterende knapper flyttes dit i stedet for å dupliseres; (2) knappene bruker ikonene og tekstene vi har (på norsk og engelsk, ingen taster); (3) i begge retninger på iPhone 14 (stående og liggende) dekker de ikke dét som bygges (kontroller at nodene i hjørnene fortsatt kan treffes); (4) delt kode i `grid_view.js`/`build.js`, så Brobygger og Byggeskolen er like (`test_paritet.mjs`); (5) valg i ⚙ Bygging «Hjørneknapper» (på/av) så noen kan beholde dagens plassering; (6) logg og test i `test_build*.mjs`; sjekk i Playwright.
Ferdig når: zoom, rutenett, angre og PRØV ligger i faste hjørner, virker med tommelen, ikke dekker noder, valget virker, `npm test` og boot er grønne.

### [x] R220 · Fra Rune (samtale, inspirasjon Bridge Constructor) · Broen bøyer seg synlig under last (i byggeskjermen og i verden) (v2.256)
Bakgrunn: Rune sendte et skjermbilde der broen buer seg under lastebiler og dekket får en tydelig knekk der det er svakest. Hos oss finnes nedbøyning (`build_live_logic.js`, `build.js` `liveMove`, R49c live-vekt) og «bøyer seg (seigt materiale gir etter)»-hendelsen, men i verdenen er nedbøyningen i hovedsak «faket: delene står i designposen» (kommentar ved `showWorld`), og i byggeskjermens PRØV er bøyningen liten og lett å overse.
Krav: (1) i byggeskjermens PRØV tegnes dekket og stengene med bøyning som kan ses (overdrevet i en justerbar faktor, standard 2×, valg `boyningsforsterkning` i ⚙ Bygging; 1× = som i dag); (2) fargeskift på den mest belastede stangen (grønn → gul → rød) og en kort tekst under PRØV: «Svakest her»; (3) i verden bøyer broen seg med figuren/lasten på den (live-vekt R49c) også uten maur; (4) delt kode i `build_live_logic.js`/`grid_view.js`/`build_view25_view.js` så Brobygger og Byggeskolen er like (`test_paritet.mjs`); (5) ingen ekstra tegnekall i verdenen; logg med `logEv`; (6) test i `test_buildlive*.mjs`; sjekk i Playwright `devices['iPhone 14']`.
Ferdig når: en bro som er for svak viser tydelig bøyning og peker på svakeste stang i PRØV, også i Byggeskolen, og `npm test` og boot er grønne.

### [x] R219 · Fra Rune (samtale, inspirasjon Bridge Constructor) · Gule stenger og noder over ekte bro-grafikk i byggeskjermen (v2.253)
Bakgrunn: Rune sendte to skjermbilder fra Bridge Constructor (nivå 11 og et bygg med rutenett) og valgte «gule stenger over ekte bro-grafikk». Spillet tegner byggeskjelettet som tykke gule stenger med runde noder (rød/grønn) ovenpå en realistisk fagverksbro (stålstenger med gitter og skygge) som ligger i scenen under, og stjerner/KOSTNAD øverst. Hos oss tegner `grid_view.js` allerede noder og stenger (R72, 2,5D-dybde R137) i materialfarger; det som mangler er skillet mellom **skjelettet du redigerer** (tydelig gult, med noder som er enkle å treffe) og **den ferdige broen** (som ser ut som ekte materiale, f.eks. stål med gitter, tre med årer).
Krav: (1) i byggeskjermen tegnes hver stang to ganger: en realistisk tegning av materialet (stål: gitter med diagonaler, tre: årer, tau: flettet) og over den en tynn gul skjelettlinje med nodeprikker; (2) valg i ⚙ (gruppe Bygging): «Byggestil»: Skjelett + bro (standard), Bare bro (som i dag), Bare skjelett; (3) skjelettet skjules automatisk når PRØV kjører, så du ser bare den ekte broen som bøyer seg; (4) valgt del og nodene lyser sterkere og kan fortsatt treffes (minst 44 px treffflate); (5) deles av Brobygger og Byggeskolen (`grid_view.js`, `build_view25_view.js`, ikke enkelt-brett), `test_paritet.mjs` grønn; (6) ingen nye tegnekall i verden (alt i byggeskjermens canvas); logg endring med `logEv`; (7) sjekk i Playwright `devices['iPhone 14']` på Hyllebroen og et Bygglab-sted.
Ferdig når: byggeskjermen viser gule stenger og noder over ekte bro-grafikk, valget virker, PRØV viser bare den ekte broen, `npm test` og boot er grønne. Utseendet vurderes av Rune på iPhone.

### [x] R218 · Fra tester: Rune · Figuren går gjennom planke i Byggeskolen-prøve (v2.249, Kjøkken `kjokk1`) (v2.251)
Bakgrunn: Rune (rapport v2.249, Nivå 3 · Kjøkken, byggeskjermen `kjokk1`) markerte «Styring: Går igjennom planke». Loggen: fire deler (`plank_s` flyttet i rutenett to ganger), last «figure», modus klassisk, roller gulv 3 og bjelke 1; bånd (tape) festet `bx1` til underlaget; PRØV 3 stoppet etter 4,8 og 6,0 s, PRØV 4 feilet «stuck» etter 8,6 s («bygg prøve: band bar»). Altså går figuren i prøven gjennom eller sitter fast i planken `plank_s` etter at den er flyttet og festet med bånd. Ikke reprodusert ennå.
Krav: (1) reproduser først i test (`node tools/walk_route.mjs levels/kjokken.level.json` og bygg-testene `test_build*.mjs`/`test_buildstatics.mjs`): flytt `plank_s` i rutenett to ganger, fest med bånd til underlaget, PRØV med figuren; (2) finn årsaken (planken mangler kollisjon etter flytt, rutenett-posisjonen er forskjøvet mot kollisjonsboksen, eller rollen «bjelke» gjør den til noe figuren går gjennom) og rett den i de delte modulene (`build_world.js`, `grid_logic.js`, `build.js`), ikke i enkelt-brett; (3) Brobygger og Byggeskolen skal oppføre seg likt (`test_paritet.mjs`); (4) lag en regresjonstest som fanger det; (5) sjekk i Playwright `devices['iPhone 14']` i Kjøkken og i et Bygglab-sted.
Ferdig når: figuren i PRØV står på eller stoppes av planken etter flytting og feste, ikke går gjennom; ny test fanger feilen; `npm test` og boot er grønne.

### [x] R217 · Fra Rune (samtale, gjennomgang med game-optimizer) · fps-A/B i Stue, Barnerom 2 og Bad 2: er det GPU, og hva er 349 ms-hakket? (v2.249)
Bakgrunn: rapport v2.245 fra iPhone viser fps 25 i Stue, 25 i Barnerom 2, 28 i Bad 2 (snitt per rom), mens tegnekall og trekanter er under taket i `perf_budget.js` (Stue: 154 av 193 kall, 17 098 av 25 300 trekanter). Oppløsning 2,00×, seks lys, ett med skygge. Verste bilde 349 ms, 70 shadere både ved start og nå (så ikke ny kompilering). Tallene i «snitt per rom» kan være målt før R210/R211/R213/R214 og er ikke gjenmålt.
Krav: (1) en målemodus (⚙ Admin «Fps-runde», med knapper, ikke taster) som kjører samme sted i 15 s per oppløsning (lav, middels, høy) og logger fps, verste bilde og tegnekall med `logEv('ytelse', ...)`, og viser en kort tabell i rapporten; (2) logg tiden for brettlasting og første 10 bilder (størst enkeltbilde) for å finne 349 ms-hakket; (3) i tillegg A/B med skygge av/på og lysantall (6 mot 4) i samme modus, bare for måling; (4) etter målingen: dokumenter funnet i `docs/YTELSE.md` og sett budsjettet i `perf_budget.js` hvis noe ligger over; (5) test i `test_perf*.mjs` at modusen logger og er av som standard; sjekk i Playwright `devices['iPhone 14']`.
Ferdig når: Rune kan trykke fps-runden i Stue, Barnerom 2 og Bad 2 på iPhone og sende rapporten; tallene viser om det er GPU-bundet; `npm test` og boot er grønne. Ekte iPhone-tall tas av Rune.

### [x] R216 · Fra tester: Rune · Målet i JUSTER er vanskelig å flytte og å forstå (bretteditoren, v2.245) (v2.247)
Bakgrunn: Rune (rapport v2.245, Nivå 8 · Stue, fortsatt åpent brett «mine-wfucy7» fra bilde-til-brett) markerte «Styring»: han fikk ikke flyttet målet, eller forstod ikke hvordan. Loggen viser mange «retting»-trinn (mål 1, mål 2, flytt, dra) på samme brett, så han prøvde flere ganger. I JUSTER (`leditor_view.js`) velges målet i dag ved å trykke MÅL 1–4 (de høyeste flatene), mens det å dra målet selv på kartet ikke er en tydelig mulighet; teksten «gull er mål» sier ikke at målet flyttes med MÅL-knappene.
Krav: (1) lag en tydelig vei til å flytte målet: trykk målmerket (gullringen) på kartet og dra det, eller trykk en flate og velg «SETT MÅL HER»; bare lovlige steder godtas (figuren kan nå dem), ellers kort beskjed om hvorfor; (2) introteksten og MÅL-knappene sier hvordan, kort og med knappene (ikke taster), på norsk og engelsk; (3) etter flytting vises gullringen på det nye stedet og brettet sjekkes på nytt (som før, ett ANGRE-steg); (4) logg med `logEv('leveleditor', ...)`; (5) test i `test_leditor*.mjs` (finn eksisterende) som flytter målet og får gyldig brett; sjekk visuelt i Playwright `devices['iPhone 14']`.
Ferdig når: en tester som åpner JUSTER finner ut av å flytte målet uten å lese noe annet enn skjermen, `npm test` og boot er grønne.

### [x] R215 · Fra tester: Rune · Se målet fra hyllen (etter R213) (v2.245)
Bakgrunn: tester Rune (v2.240): liker spenningen i å treffe neste hopp og å se målet for å planlegge ruten. Tredje av fire grep fra samtalen om høyde (R212–R215). Les `camera.js`/kameralogikken (R213 sine resultater), `markers.js`, målpeilingen (`maalvei` i hendelseslogg), `docs/STYRING.md`, `docs/KLATREHJELP.md`.
Krav: (1) et kort blikk fra der du står som viser neste mål eller neste kant: GREP holdt stille over to sekunder eller en liten knapp i HUD (velg det som passer med styringen; mobil først, tekst nevner knappene), kameraet panorerer rolig mot målet og tilbake; (2) hjelper bare å se, ikke å hoppe: ingen auto-sikting, ingen endring av hopprekkevidde; (3) av på Ekspert, på på Nybegynner/Medium (følger vanskelighet, se `docs/INNSTILLINGER.md`); valg i ⚙ (`SETTINGS`, gruppe «Kamera», `maalblikk`: av, på; standard på); (4) `logEv('kamera', 'maalblikk: <hendelse>')`; (5) NYTT-rad (norsk og engelsk); Playwright `devices['iPhone 14']` i to rom; tester grønne.
Ikke med: auto-hopp, ny rute-hjelp, nytt grensesnitt.
Ferdig når: fra en hylle kan spilleren se hvor målet er med ett grep, uten at hoppet blir lettere, og tester og boot er grønne.

### [x] R212 · Fra tester: Rune · Smuler og merker oppe (samling som del av klatringen) (v2.243)
Bakgrunn: tester Rune (v2.240): liker å gå på hyller, vinduskarmer og skap; å samle ting (smuler, merker) føles mindre morsomt. Første av fire grep (R212–R215). Les `docs/NIVAER.md`, `markrank`/`test_markrank.mjs` (rangering av steder, maks 3 per sted), `collect`-logikken (`test_collect.mjs`), `levels/*.level.json`, `tools/walk_route.mjs`, `tools/make_variants.mjs`.
Krav: (1) flytt eller legg flere av smulene og merkene opp på hyller, karmer og skap i de ni grunnrommene (bad, barnerom, kjokken, stue, verksted, bad2, barnerom2, kjokken2, leke): minst halvparten av samlingene skal ligge over 2 enheter, og færre ligger fritt på gulvet; (2) hvert sted må kunne nås med vanlig hopp og klatring: `node tools/walk_route.mjs levels/<navn>.level.json` for hvert endret brett (og nivå 4–6 med `node tools/make_variants.mjs`); ingen nye hjelpetrinn; (3) ingen samling bak vegg, under møbler eller på steder du ikke kommer fra; (4) antall smuler og merker i hvert brett skal ikke minke, ruta og målene skal ikke endres; (5) `logEv('smule', …)` uendret; (6) test som sjekker at samlinger ligger over grensen og er nåbare; `npm test` (nivåene sjekkes der); (7) NYTT-rad (norsk og engelsk); Playwright `devices['iPhone 14']` i minst to rom.
Ikke med: ny type samling, nye brett, endring av hva som er hinder.
Ferdig når: det meste av samlingen ligger oppe, alle brett kan gås, og tester og boot er grønne.

### [x] R214 · Fra tester: Rune · Tydeligere fallhøyde (v2.244): mørkere dyp under deg, vindsus og rolig kant på høye kanter; valg «Fallhøyde» i ⚙ Grafikk. Test: `test_fallhoyde.mjs`.
### [x] R213 · Fra tester: Rune · Utsiktskamera (v2.242): står du stille høyt oppe, trekker kameraet rolig ut og opp; valg «Utsikt» i ⚙ Kamera (av, lett, full). Test: `test_viewcam.mjs`.

### [x] R210 · Fra tester: Rune · Stue går lettere (v2.236): figurens minste deler kaster ikke egen skygge (valg «Figurens skygge» i ⚙ Admin). Test: `test_r210.mjs`. Ekte fps prøves på iPhone.

### [x] R209 · Fra tester: Rune · Stue: figuren går ovenpå teppet (v2.235): teppet er lagt som tynne lag (maks 0,05, topp 0,08). Test: `test_teppe.mjs`.

### [x] R211 · Fra tester: Rune · Stue og tunge rom: figuren koster mest (andre fps-runde etter R210) (v2.238)
Bakgrunn: tester Rune (v2.233): Stue 25 fps, bad2 28, barnerom2 25 på iPhone. R210 (v2.236) målte at figuren er største enkeltkostnad: 72 tegnekall og ca. 10 800 trekanter i hovedpasset (48 %), og 75 % av trekantene i skyggepasset. R210 tok bort skygge fra de minste delene (skyggepass -40 %), men hovedpasset er uendret (188 kall, 22 492 trekanter) og tegnekallene økte med 17. Les `docs/YTELSE.md`, `test_r210.mjs`, `test_ytelse.mjs`, `perf_budget.js`, `perf2_logic.js`, `tools/perf_rank.cjs`.
Krav: (1) få ned figurens tegnekall og trekanter i hovedpasset uten at den ser merkbart dårligere ut på iPhone-størrelse: slå sammen deler som deler materiale (undo de 17 ekstra kallene fra R210 der det går, for eksempel ved å slå sammen smådelene i egen gruppe uten skygge), lavere detalj (LOD) for figuren etter avstand fra kamera og ved liten skjermstørrelse, instansiering der det finnes; (2) mål i de tre tyngste rommene (stue, bad2, barnerom2) før og etter med `perf_rank.cjs`/`test_perf.mjs`, og skriv tallene i commit-teksten; (3) en test som feiler hvis figurens tegnekall eller trekanter går over ny grense i `perf_budget.js`; (4) valg i ⚙ ikke nødvendig hvis ingen synlig endring, ellers `SETTINGS` gruppe Grafikk; (5) `logEv('grafikk', …)` ved endret detaljnivå; (6) NYTT-rad (norsk og engelsk) bare hvis noe er synlig endret; Playwright `devices['iPhone 14']`: skjermbilde av figuren før/etter i Stue (lagres ikke i repoet).
Ikke med: ny figur, nytt utseende, ny lysmotor. Skal ikke gjøre R207/R208 sitt budsjett verre.
Ferdig når: figurens kostnad er målt lavere enn i v2.236 i de tre rommene, og tester og boot er grønne. Ekte fps testes av Rune på iPhone.

### [x] R208 · Fra tester: Rune · Rom: lys og kantskygge som gir form (deler R205–R208, etter R207) (v2.240)
Bakgrunn: tester Rune (v2.227): «enkelte rom ser litt boksete ut og vegger er litt sterile». Siste trinn i et løp (R205–R208), måles hver runde. Les `softlight.js`/`softlight_logic.js`, `atmos.js`/`atmos_logic.js`, `perf_budget.js`, `perf2_logic.js`, `docs/` om grafikk og R205–R207 sine resultater (hva som er brukt av budsjett).
Krav: (1) svak varm/kald fargeforskjell mellom sider av rommet (fra vindu mot skygge) uten flere lyskilder enn i dag; (2) mørkere kant der vegg møter gulv og tak (billig, i shader eller forhåndsbakt, ikke skyggekart); (3) små variasjoner i lysstyrke på store veggflater (mer enn én flat farge, ingen synlig gjentakelse); (4) alt kan skrus av/på i ⚙ (SETTINGS, gruppe «Grafikk», `romlys`: av, lett, full; standard lett) og følger grafikkvalget (lav/medium/høy); (5) `logEv('grafikk', 'romlys: <verdi>')`; (6) måling før og etter med `test_perf.mjs`/`test_perf2.mjs`; nye grenser i `perf_budget.js` bare hvis målt og begrunnet; (7) test, NYTT-rad (norsk og engelsk) og Playwright `devices['iPhone 14']` i minst tre ulike rom (skjermbilde før/etter lagres ikke i repoet).
Ikke med: ekte sanntidsskygger, flere lyskilder, ny lysmotor.
Ferdig når: rommene har mer dybde og mindre flat vegg, valget finnes i ⚙, målt fps er innenfor budsjettet på iPhone-format, og tester og boot er grønne.

### [x] R207 · Fra tester: Rune · Rom: ting på veggene (bilder, hyller, klokke, gardiner) (deler R205–R208, etter R206) (v2.239)
Bakgrunn: tester Rune (v2.227): «vegger er litt sterile». Tredje trinn. Les `solid_decor_logic.js`, `floordetail.js`/`floordetail_logic.js`, `rooms_logic.js`, `kindnames.js` og `docs/NIVAER.md`, `docs/VISJON_PROMPT.md` (lister er tynne striper, dekker aldri hele flaten).
Krav: (1) små veggting som ren pynt (ikke samling og ikke hinder for ruten): innrammede bilder, speil, klokke, plakat, knagger, små hyller, gardin ved vindu; sammen med de mest brukte vegger i hvert rom, 2–6 pr. rom etter størrelse; (2) lages av få, enkle former (maks noen få trekanter, delt materiale, instansiert der det finnes); (3) plasseres deterministisk fra brett-id (samme sted hver gang), aldri foran dører, vinduer, grep eller mål, og aldri slik at `walk_route` eller kollisjon endres; (4) valg i ⚙ (`SETTINGS`, gruppe «Grafikk», `veggting`: av, få, mange; standard få); (5) `logEv('grafikk', 'veggting: <verdi>')`; (6) test at ingenting blokkerer rute, at plassering er stabil, og måling av fps mot budsjett; (7) NYTT-rad (norsk og engelsk) og Playwright `devices['iPhone 14']` i minst tre rom; kjør `node tools/walk_route.mjs` på alle berørte brett.
Ikke med: ting spilleren kan plukke opp, endring av hva som er hinder.
Ferdig når: veggene i rommene har synlig pynt, rutene kan fortsatt gås, fps er innenfor budsjettet, og tester og boot er grønne.

### [x] R206 · Fra tester: Rune · Rom: mindre boksete romform (skrå hjørner, nisjer, bjelker) (deler R205–R208, etter R205) (v2.233)
Bakgrunn: tester Rune (v2.227): «enkelte rom ser litt boksete ut». Andre trinn. Les `rooms_logic.js`, `rooms_view.js`, brettfilene `levels/*.level.json`, `docs/NIVAER.md`, `tools/walk_route.mjs` og `tools/make_variants.mjs` (nivå 4–6 lages av grunnscenene; kjør på nytt etter endring i en grunnscene).
Krav: (1) velg inntil tre rom som ser mest boksete ut (finn dem ved å gå gjennom alle rom i Playwright `devices['iPhone 14']` og skriv hvilke og hvorfor i commit-teksten); (2) gi dem en liten romform: avfasede hjørner, en nisje eller en utbuktning, en takbjelke eller et lavere tak over en del, eller ett trinn i gulvet, bare som pynt eller der det ikke endrer ruten; (3) ingen endring i rute, mål, kollisjon eller størrelsen på spilleflaten som gjør at et brett ikke lenger kan gås: `node tools/walk_route.mjs levels/<navn>.level.json` for hvert endret brett, og `npm test` (nivåene sjekkes der); (4) bruk samme tegninger som i dag (boks-, plate- og sylinderformer, ingen ny meshtype), deles der det går; (5) `logEv('grafikk', 'romform: <rom>')` ved første innlasting av et endret rom; (6) måling av fps og trekanter mot budsjett (`perf_budget.js`) før og etter; (7) test og NYTT-rad (norsk og engelsk); Playwright `devices['iPhone 14']` for hvert endret rom; Byggeskolen berøres ikke.
Ikke med: nye brett, endring av rutene, ny fysikk.
Ferdig når: de valgte rommene ser mindre rette ut, alle berørte brett kan gås, fps og trekanter er innenfor budsjettet, og tester og boot er grønne.

### [x] R205 · Fra tester: Rune · Rom: mer liv i veggene (tapet, panel, lister, skitt) uten ekstra geometri (deler R205–R208) (v2.232)
Bakgrunn: tester Rune (v2.227, mobil): «enkelte rom ser litt boksete ut og vegger er litt sterile. Se om det er ting du kan gjøre som ikke påvirker ytelse for mye. Gjerne et større løp der vi tester litt av gangen.» Bekreftet: fire runder (R205–R208), målt og sjekket hver. Første trinn gjelder bare overflater, ingen ny geometri. Les `build_tex.js`/`build_tex_logic.js` (teksturer), `floordetail.js` (gulvdetaljer fra før), `softlight.js`, `perf_budget.js`, `perf2_logic.js`, `rooms_logic.js` og hvordan vegger tegnes i `main.js`/scenekoden; `docs/` om grafikk og `docs/VISJON_PROMPT.md`.
Krav: (1) vegger får mer enn én flat farge: et lett mønster per rom (tapet, vertikale striper, panel i nedre del, flislinjer i bad, tre i verksted) laget som liten prosedyretekstur eller shader, delt mellom rom med samme materiale, ingen store teksturfiler; (2) mørkere og lysere flekker (skitt, fingeravtrykk, falmet farge) på små deler av veggen, deterministisk fra brett-id; (3) en tynn liste (fotlist/taklist) vises som tekstur eller svært få trekanter, ikke eget legeme per vegg; (4) ingenting endrer kollisjon eller rute; (5) valg i ⚙ (`SETTINGS`, gruppe «Grafikk», `veggdetalj`: av, lett, full; standard lett; følger grafikkvalget lav/medium/høy og er av på lav); (6) `logEv('grafikk', 'veggdetalj: <verdi>')`; (7) måling av fps og draw calls med `test_perf.mjs`/`test_perf2.mjs` før og etter, og en test som feiler hvis budsjettet i `perf_budget.js` brytes; rull tilbake det som koster for mye; (8) NYTT-rad (norsk og engelsk) og Playwright `devices['iPhone 14']` i minst tre ulike rom.
Ikke med: ny geometri, ny lysmotor, store bilder, endring av rom.
Ferdig når: veggene har synlig mer liv i alle rom uten at målt fps eller draw calls går utenfor budsjettet, valget finnes i ⚙, og tester og boot er grønne.

### [x] R204 · Fra tester: Rune · Spotify i bakgrunnen: lyden blander seg med andre apper (iPhone) (v2.231)
Bakgrunn: tester Rune (v2.226) vil spille med Spotify i bakgrunnen. Spillet bruker bare Web Audio (`audio.js`, `audio_fx.js`, `music.js`: `createMusic(audio.ctx, audio.out, …)` i `main.js` ca. linje 240), ingen lydfilspiller, ingen `navigator.audioSession` i dag. På iPhone (Safari, GitHub Pages, ev. lagt på hjemskjermen) kan siden dempe eller pause Spotify når `AudioContext` starter; Rune har bedt om at lyden settes til «blande». Agentene kan ikke teste på ekte iPhone, så det som kan gjøres, er å be om riktig lyd-økt og gi et valg, og skrive ærlig i NYTT-raden hva som ikke er prøvd på enhet.
Krav: (1) når lyden startes (første trykk, der `audio.ctx` opprettes eller gjenopptas), sett `navigator.audioSession.type = 'ambient'` hvis API-et finnes (try/catch, ingen feil på nettlesere uten det); (2) nytt valg i `SETTINGS` (`main.js`, gruppe «Lyd», nb og en tekst) kalt «Spotify i bakgrunnen» (på som standard): på = `ambient` (blander, musikken i spillet dempes ikke automatisk), av = `auto` (som før); legg i `LAYOUT` (`settings_util.js`); (3) en tilleggsvalg i samme gruppe: «Demp spillets musikk når Spotify spiller» i praksis en snarvei som setter `tlm.musicvol` til lav verdi og husker forrige verdi (ingen deteksjon av Spotify, det går ikke i nettleser); (4) ingen endring i volum for lyd, stemme og effekter; (5) `logEv('lyd', 'blande: på|av')` ved endring og ved oppstart; (6) test at valget finnes, standard er på, at koden ikke feiler uten `navigator.audioSession` (stub i node), og at `audio.ctx` ikke kalles før første trykk; (7) NYTT-rad (norsk og engelsk) som sier tydelig at dette er sendt som valg, må prøves på iPhone med Spotify, og hva Rune skal gjøre hvis Spotify likevel stopper (slå av valget); (8) `docs/LYD.md` og `docs/INNSTILLINGER.md` oppdateres; (9) gjelder hele spillet (ikke bare bygging).
Ikke med: Spotify-API eller innlogging, deteksjon av hva som spiller, innebygd musikkspiller, bakgrunnsavspilling når skjermen er låst.
Ferdig når: valget finnes i ⚙, `audioSession` settes trygt, ingen feil uten API, dokumentasjon og NYTT-rad finnes, og tester og boot er grønne. Selve effekten på iPhone prøves av Rune.

### [x] R203 · Fra tester: Rune · Hurtig kjøring over bruer og valg «broFart» i ⚙ (ikke bare sakte) (v2.230)
Bakgrunn: tester Rune (v2.225): «ønsker hurtig kjøring over bruer også, ikke bare sakte». Bekreftet tolkning: figuren (og eventuelt testkjøringen over bygget) går i dag bare sakte over bygde broer; Rune vil kunne velge full fart, med en egen innstilling i ⚙ kalt broFart (sakte, vanlig, rask), standard vanlig. Les først hva som faktisk er tregt: (a) spillerfiguren på et bygd bro-legeme (`build_world.js`, `build_phys.js`, bevegelse og bakkekontakt i `main.js`/spillerkoden, ev. demping, fjæring eller friksjon på bygde legemer), (b) testkjøringen (PRØV) og sekvensen over bygget etter bestått bygg (R142) i `build_runstate.js`/`build_replay.js` hvis det er den som går sakte. Finn årsaken i koden før du endrer, og skriv den i commit-teksten.
Krav: (1) full løpefart over bygde broer likt som på gulvet, styrt med stikka, uten å miste grepet eller sprette av; (2) valg `broFart` i `SETTINGS` (`main.js`, riktig gruppe, nb og en tekst, nevn knappene) med verdiene sakte, vanlig (standard) og rask, lagt i `LAYOUT` (`settings_util.js`); (3) live-vekt (R49b/R49c): rask løping gir mer last på bygget på samme måte som i dag, uten å endre hvor sterkt bygg er; ingen brett som kunne klares før skal bli umulige; (4) `logEv('bygg', 'broFart: <verdi>')` ved endring og ved første kryssing per brett; (5) gjelder Brobygger og Byggeskolen likt (R101, `test_paritet.mjs`); (6) test (valget finnes, standard er vanlig, farten over bro er lik farten på gulv for vanlig), NYTT-rad (norsk og engelsk) og Playwright med `devices['iPhone 14']` i Hyllebroen og et Bygglab-sted; kjør `node tools/walk_route.mjs` på berørte brett og `docs/INNSTILLINGER.md` oppdateres.
Ikke med: ny fysikk for bruene, endring av bygde bruers styrke, nye brett.
Ferdig når: man kan løpe i full fart over en bygd bro, ⚙ har broFart, nivåene kan fortsatt gås med `walk_route`, og tester og boot er grønne.

### [x] R202 · Fra tester: Rune · Bygging: «vis meg hvordan» (eksempel og steg-for-steg når en fest velges) (etter R198–R201) (v2.229)
Bakgrunn: tester Rune (v2.224, skjermbilde av delraden TAPE/LEDD/TAU/GUMMI/FJÆR/TRINSE/krok): «jeg trykker på dem, men forstår ikke hvordan jeg bruker dem mot planker». Forklaringskortene (R198) sier hva en del er, men ikke hva spilleren skal gjøre med planken: hvor hen trykker, om hen drar, og hva som skjer. Les `buildux_classic_view.js`, `buildux_logic.js`, `build.js`, `grid_view.js`, R198 (kortene, lang trykk), R199 (byggehjelp, `helpLevel`), R200 (guidet plassering) og `docs/BYGGE_UX.md`.
Krav: (1) **Eksempel første gang:** første gang spilleren velger en bestemt fest (TAPE, LEDD, TAU, GUMMI, FJÆR, TRINSE, krok) vises en liten animasjon (2–4 s, løkke, canvas eller css, ingen ekstra bilder) av hvordan den festes mellom to planker og hva den gjør, med en tydelig knapp FORSTÅTT; vises bare første gang per del (husket lokalt) og kan hentes fram igjen med lang trykk på delknappen (samme sted som R198-kortet); (2) **Steg-for-steg-tekst** mens en fest er valgt: en kort linje øverst i byggeområdet som sier hva neste trykk er («Trykk første planke», «Trykk andre planke», «Ferdig: trykk PRØV») og bytter når spilleren gjør steget; neste riktige sted lyser (bygger på R200); (3) hvis spilleren trykker et sted som ikke kan festes, sier linjen kort hvorfor og hva som går (R200 har meldingen, bruk den); (4) hjelpenivået (R199) styrer: Nybegynner viser både eksempel og steg-tekst, Middels bare steg-teksten, Ekspert ingenting; overstyring i ⚙ (SETTINGS, gruppe i tråd med R199, «Byggehjelp»); (5) nb og en tekster, nevn knappene (TA, HOPP, GREP, ⚙), aldri taster; (6) `logEv('bygg', 'eksempel: <del>')` og `logEv('bygg', 'steg: <del> <steg>')`; (7) gjelder Brobygger og Byggeskolen likt (R101, `test_paritet.mjs`); (8) test (eksempel og steg-tekst finnes for alle delene og begge språk, vises bare første gang), NYTT-rad (norsk og engelsk) og Playwright med `devices['iPhone 14']` i Hyllebroen og et Bygglab-sted.
Ikke med: ny fysikk, nye deler, nytt tegnespråk utenom det som trengs for eksempelet.
Ferdig når: en ny spiller som velger en fest får se et eksempel første gang og alltid en tydelig neste handling med planken, hjelpen følger vanskelighetsgraden, og tester og boot er grønne.

### [x] R201 · Fra tester: Rune · Bygging: ferdige maler du drar inn (deler R198–R201, etter R200) (v2.224)
Bakgrunn: tester Rune (v2.219, klassisk byggeskjerm): «vanskelig å plassere og forstå funksjonen på ting; vi må være mer kreative». Maler gir en rask vei inn: en liten samlet løsning som viser hvordan delene virker sammen, som spilleren så kan justere. Les `docs/BYGGE_UX.md`, `build.js`, `build_data`/`MATERIALS`, `build_phys.js`, R51 (vindebro og fjærbro i Byggeskolen sted 5) og R200.
Krav: (1) en liten MALER-knapp i byggeskjermen åpner 3–5 maler for det brettet tillater: for eksempel «enkel bro» (to planker og tape), «fjærbro», «vindebro» (trinse og tau) og «vippe»; bare maler med deler som er åpne i brettet vises; (2) en mal dras eller trykkes inn som ferdig plasserte deler på riktige festepunkter, kan angres med ett trykk (ANGRE), og kan justeres og slettes del for del; (3) malen koster som delene i den (ingen gratis løsning på nødvendige bygg, jf. R142: VIS MEG er egen sak); (4) hjelpenivået (R199) styrer: Nybegynner viser alle maler og forklarer hver, Medium viser færre og uten forklaring, Ekspert skjuler MALER; (5) valg i `SETTINGS` (gruppe «Bygging og Byggeskolen»), `logEv('bygg', 'mal: <navn>')`; (6) gjelder Brobygger og Byggeskolen likt (R101, `test_paritet.mjs`); (7) test (maler lager gyldige bygg, deterministisk fysikk uendret, `walk_route` uendret grønn), NYTT-rad (norsk og engelsk) og Playwright med `devices['iPhone 14']` i Hyllebroen og et Bygglab-sted.
Ikke med: nye fysikkdeler, endring av stjerner eller poengregler.
Ferdig når: en ny spiller kan få en fungerende bro på brettet med to trykk og så justere den, hjelpenivået styrer hva som vises, og tester og boot er grønne.

### [x] R200 · Fra tester: Rune · Bygging: guidet plassering, festepunkter lyser opp og er lette å treffe (deler R198–R201, etter R199) (v2.223)
Bakgrunn: tester Rune (v2.219, klassisk byggeskjerm, skjermbilde med FRA/TIL og fjær): «vanskelig å treffe når det er så lite». Festepunktene (grønne og gule prikker, `anchorRadius`/`snapR` i `build.js`, `snapPoint`) er små på mobil. Les `build.js` (syncSnap, anchorRadius), `buildux_logic.js` (hitNode, hitRod), `grid_logic.js` og `docs/BYGGE_UX.md`.
Krav: (1) når en del er valgt, lyser stedene den kan festes til opp (pulserende ring og en liten tekst «fest her»), og andre steder dempes; (2) treffsonen rundt hvert festepunkt og hver stav er minst 44 px (i skjermpiksler, uavhengig av zoom) på mobil, og nærmeste gyldige punkt fanger fingeren (magnet) innenfor sonen; ved to like nære punkter vinner det valgte lenkens fornuftige ende (FRA/TIL); (3) en tydelig forhåndsvisning av hvor delen havner mens du drar, og en liten melding når den ikke kan festes der («kan ikke festes her: <kort grunn>»); (4) hjelpenivået (R199) styrer: Nybegynner har store soner og lysende punkter, Medium mindre lys, Ekspert dagens oppførsel; (5) plasseringen er fortsatt et tall i enheter (determinisme uendret), kun treffsoner og visning endres; (6) valg i `SETTINGS`, `logEv('bygg', 'guide: <hendelse>')` (for eksempel fanget, ikke festet); (7) gjelder Brobygger og Byggeskolen likt (R101, `test_paritet.mjs`); (8) test (treffsone-målinger i `tools/live_*.cjs`, `devices['iPhone 14']`), NYTT-rad (norsk og engelsk).
Ikke med: nye deler eller endring av fysikk.
Ferdig når: en tommel treffer festepunktene på iPhone uten å zoome, plasserte deler havner der forhåndsvisningen viste, og tester og boot er grønne.

### [x] R199 · Fra tester: Rune · Bygging: færre valg om gangen og hjelp som følger vanskelighetsgraden (deler R198–R201, etter R198) (v2.222)
Bakgrunn: tester Rune (v2.219): seks delknapper på en gang (TAPE, LEDD, TAU, GUMMI, FJÆR, TRINSE) gjør det vanskelig å forstå forskjellen. Hjelpen skal også kunne justeres med vanskelighetsgraden. Les `main.js` (`helpLevel`, `difficulty`, `DIF`, `buildHelpOn`, `getBuxHelp`), `buildux_classic_view.js` og `docs/BYGGE_UX.md`.
Krav: (1) delknappene vises bare for delene brettet faktisk trenger først (for eksempel TAPE alene i de første brettene), og resten låses opp etter hvert som brettene krever dem eller via en liten «FLERE DELER»-knapp; (2) en felles `helpLevel` for bygging i tre trinn knyttet til vanskelighetsgraden (Nybegynner = mye hjelp, Medium = noe, Ekspert = ingen), med en egen innstilling i `SETTINGS` (⚙ → Bygging og Byggeskolen → «Byggehjelp») som kan overstyre graden per spiller; (3) hjelpenivået styrer hva R198 (forklaring), R200 (lysende festepunkter) og R201 (maler) viser, slik at de tre bruker samme regel; (4) eksisterende spillere som allerede har valgt noe beholder valget (migrering som R84); (5) `logEv('bygg', 'hjelp: <nivå>')`; (6) gjelder Brobygger og Byggeskolen likt (R101, `test_paritet.mjs`); (7) test (hvilke knapper vises på hvilket brett og nivå, hjelpenivået følger vanskelighetsgraden, overstyring virker), NYTT-rad (norsk og engelsk).
Ikke med: endring av brettenes krav eller deler, og ingen endring av poeng.
Ferdig når: første byggebrett viser bare det spilleren trenger, flere deler kan åpnes uten tastatur (med knappene), hjelpenivået styrer R198/R200/R201, og tester og boot er grønne.

### [x] R198 · Fra tester: Rune · Bygging: forstå delene (forklaring og «se den virke» før du plasserer) (deler R198–R201) (v2.221)
Bakgrunn: tester Rune (v2.219, klassisk byggeskjerm, skjermbilde med TAPE/LEDD/TAU/GUMMI/FJÆR/TRINSE): «vanskelig å forstå forskjellen på forskjellige ting, og funksjonen på ting». Dette er første trinn og kommer før de andre. Les `buildux_classic_view.js`, `build.js`, `build_data`/`MATERIALS`, `build_phys.js` (lenketyper `tape`, `hinge`, `rope`, `band`, `pivot`, fjær og trinse fra R51), `docs/BYGGE_UX.md` og `i18n.js`/`changes_text.js` (tekster på norsk og engelsk).
Krav: (1) når en delknapp velges vises et lite kort med ett ikon, ett setningsnavn («TAPE: holder to deler fast», «LEDD: lar delen svinge», «TAU: trekker, men skyver ikke», «GUMMI: strekker seg og trekker tilbake», «FJÆR: dytter og trekker tilbake», «TRINSE: snur kraften») og en kort animasjon (2 s, løkke, laget i canvas eller css, ikke ekstra bilder) som viser hva delen gjør; (2) hver del har en egen, tydelig farge og form på knappen og i bygget (så den kan skilles på avstand), og en liten forklaring vises ved å holde inne knappen (GREP-lignende lang trykk, uten tastatur); (3) PRØV viser etterpå hvilke deler som bar og hvilke som ikke gjorde noe («tauet var slakt», «fjæren ble ikke strukket») i klartekst, så spilleren lærer funksjonen; (4) hjelpenivået (R199) styrer hvor mye som vises, men uten R199 ferdig er standarden Nybegynner (alt vises) og Ekspert (ingenting); (5) tekster nb og en (R146), nevn knappene, ikke taster; (6) valg i `SETTINGS`, `logEv('bygg', 'forklart: <del>')`; (7) gjelder Brobygger og Byggeskolen likt (R101, `test_paritet.mjs`); (8) test (kortene finnes for alle delene som er åpne i brettet, teksten finnes på begge språk), NYTT-rad (norsk og engelsk) og Playwright med `devices['iPhone 14']` i Hyllebroen og et Bygglab-sted.
Ikke med: nye deler, ny fysikk, endring av hva delene gjør.
Ferdig når: en ny spiller kan se og lese hva hver del gjør før hen plasserer den, forskjellen på delene er synlig på knappene, PRØV forklarer hvorfor noe ikke virket, og tester og boot er grønne.

### [x] R196 · Fra Rune (samtale) · Lyd på nye hendelser og flere varianter (F9, bygger på R99) (v2.219)
Bakgrunn: R99 (v2.76) ga bygglyd, romtone i alle rom og variasjon, alt syntetisert (`audio.js`, `audio_fx.js`, `audio_samples.js`, `docs/LYD.md`). Siden da er det kommet hendelser uten egen lyd. Agentene kan ikke høre, så alt som kan måles måles (`tools/audio_check.cjs`), resten kan justeres i ⚙ → Lyd-mikseren.
Krav: (1) **Revisjon først:** gå gjennom `docs/LYD.md` («Dekning») og finn hendelser som har kommet etter v2.76 og mangler lyd; ta bare det som faktisk mangler: fjær og trinse (R51: strekk, slipp, trinse som går), live-vekt (R49b/R49c: bygg som bøyer seg og brister, maur på bygget), VIS MEG og hint (R142), sekvensen over bygget (R142), «bygg nødvendig» som åpner/lukker (R141), og skannet rom (R194/R195: kort lyd ved TILPASS KOLLISJON og HJELPETRAPP). (2) **Nye lyder** for hullene fra (1) med eksisterende mønster og mikser-gruppe «Bygging» (eller «Verden»), svakere enn skritt. (3) **Flere varianter per underlag:** minst 3 varianter per underlag for skritt og landing, aldri samme variant to ganger på rad (utvid eksisterende variasjon i stedet for å lage ny mekanisme). (4) alle nye lyder får volum i mikseren (SETTINGS/LAYOUT), `logEv` der det gir mening, og dekning oppdateres i `docs/LYD.md`. (5) mål i `audio_check.cjs` at ingen ny lyd er klipp eller stille, og at to like hendelser på rad ikke er identiske. (6) gjelder Brobygger og Byggeskolen likt (R101, `test_paritet.mjs`). (7) NYTT-rad og engelsk tekst.
Ikke med: ekte opptak (mekanismen for `sounds/<id>.ogg` fra R99 finnes), ny musikk, 3D-lyd.
Ferdig når: alle hendelsene i (1) som manglet har lyd, skritt og landing har minst 3 varianter per underlag, `audio_check` og alle tester og boot er grønne, og `docs/LYD.md` er oppdatert.

### [x] R197 · Fra Rune (samtale) · «Hva nå?» etter mål (F10 belønning og mestring, bygger på R149) (v2.218)
Bakgrunn: oppsummeringen forteller hva som manglet for full score (R149, v2.158), og merker, KODE og BESTE finnes (R50). Det mangler at spilleren etter mål ser et tydelig, lite valg av neste steg, slik at ingen blir stående. Les `goals_view.js`, `stars2_*`, oppsummeringsskjermen i `main.js`, og R149.
Krav: (1) etter mål viser oppsummeringen én tydelig hovedknapp for neste steg og 1–2 mindre valg, valgt ut fra situasjonen: NESTE BRETT (hovedvalg når det finnes), PRØV IGJEN FOR FULL SCORE (når noe manglet, med det som manglet i klartekst), BYGG BEDRE (når bygg ga færre stjerner enn mulig; åpner byggestedet), TILBAKE TIL MENYEN; (2) vises ikke noe valg som ikke gir mening (ingen «neste brett» etter siste brett, i stedet BYGGESKOLEN eller RETTELSER hvis noe er klart); (3) en liten framgangslinje («3 av 9 brett, 14 av 30 stjerner») uten å overdøve; (4) nb og en (R146), mobil først, nevn knappene (TA, HOPP, GREP, ⚙), ikke taster; (5) valg i `SETTINGS` (på som standard) og `logEv('mål', 'hva nå: <valg>')` slik at vi kan se hva spillere velger (F14); (6) gjelder alle brett og Byggeskolen likt (R101); (7) test og NYTT-rad (norsk og engelsk); sjekk visuelt med Playwright `devices['iPhone 14']`.
Ikke med: nye belønninger eller nye merker, endring av hvordan stjerner regnes.
Ferdig når: etter mål er det alltid et tydelig neste steg på skjermen, ingen døde ender i siste brett eller Byggeskolen, og tester og boot er grønne.

### [x] R142 · Sikkerhetsnett og belønning for nødvendig bygging (deler R138–R141) (v2.216)
Fra planen `docs/PLAN_BYGG_TIDLIG.md` (godkjent av Rune): bygging tidlig og nødvendig. Les planen først. Krav: (1) etter 3 feilforsøk på et nødvendig bygg: hint («Prøv en trekant her», spøkelsesbro uthevet); etter 5: knappen VIS MEG som legger ut en ferdig løsning (koster ingen stjerner, logges); (2) bygget beholdes i rommet etter bestått og figuren går over i en liten sekvens (kamera følger over bygget); (3) ekstra stjerne for billig eller lett bygg også i Nivå 2–9; (4) `logEv('bygg', 'påkrevd bygg: bestått etter N forsøk')` og `logEv('bygg', 'hjelp: …')`; (5) test og NYTT-rad.
Ferdig når: ingen spiller kan sette seg fast på et nødvendig bygg, bygget gir en merkbar belønning, og tester og boot er grønne.

### [x] R141 · Nivå 7–9: bygging blir nødvendig (Lekerommet, Stuen, Verkstedet) (deler R138–R140) (v2.215)
Fra planen `docs/PLAN_BYGG_TIDLIG.md` (godkjent av Rune): bygging tidlig og nødvendig. Les planen først. Krav: (1) byggestedene i Nivå 7, 8 og 9 blir nødvendige på hovedruta når `buildrequired` er på (gap utvides eller veien rundt fjernes); (2) «den harde veien» beholdes som alternativ i Ekspert og når valget er av; (3) bruk byggepoengene fra Nivå 2–6 i kombinasjon (ball og bil, to materialer); (4) bot og `walk_route` beviser både veien via bygg og at dagens hovedvei er stengt når kravet er på; (5) test og NYTT-rad.
Ferdig når: Nivå 7–9 krever bygging (unntatt Ekspert og valg av), alle kan vinnes, og tester og boot er grønne.

### [x] R51 · Fra Rune (samtale) · Dynamiske deler: fjær og trinse (og vindebro som eksempel) (v2.213)
Bakgrunn: byggefysikken (`build_phys.js`, XPBD, deterministisk) har planker, klosser, tau, tape, ledd (`hinge`), pivot og gummistrikk (`band`, R49a2: ekte fjær i strekk). R51 i `BACKLOG.md` ber om fjær, trinse og stempel/vindebro, «hver for seg testet». Dette er første trinn: gjør fjær og trinse til egne byggedeler, og vis en vindebro som bygges av dem som eksempel. Les `docs/BYGGING_INSPIRASJON.md`, `build_phys.js`, `build_live_logic.js`, delene i `build_data`/`MATERIALS`, og regelen i R101: all bygging skal virke likt i Brobygger og Byggeskolen (delte moduler: `grid_view.js`, `grid_logic.js`, `buildux_*`, `build.js`; `node test_paritet.mjs`). Fysikken skal forbli deterministisk og R49a1/R49a2-resultater (referansebygg, «Tåler X», beste bygg) være uendret.
Krav: (1) **Fjær** (kompresjon og strekk): ny kobling/del i `build_phys.js` med stivhet `K`, hvilelengde og demping, kraft = `K` · (lengde − hvile) i begge retninger (gummistrikket virker bare i strekk; fjæren også i trykk), med maks utslag (blokkerer som en stopper når den er helt sammenpresset) og brudd ved ekstrem strekk som for tau (`LINK_SNAP`). Uavhengig av masse og antall runder, ingen evig svinging (demping). (2) **Trinse:** en fast eller hengende trinse som et tau/gummi løper over, slik at spenningen er lik på begge sider og lengden bevares (tauet «renner» uten friksjon, eller med liten friksjon). Brukes for motvekt: en tung vekt på den ene siden løfter en last på den andre. Modeller som to tau-ender koblet av en lengdebegrensning (sum av lengder = konstant) i XPBD, ikke ny integrator. (3) **Vindebro som eksempel:** et referansebygg og et brett/sted i Bygglab (f.eks. `lab9` eller utvidelse av et eksisterende `lab`-sted: velg det som er minst invasivt) der en bro på et hengsel (`hinge`) løftes av et tau over en trinse med motvekt; spilleren må få broen ned (kutte tauet, slippe vekten eller bruke fjær) slik at figuren kan gå over. Stedet kan vinnes (verifiser med boten/`walk_route` slik de andre byggestedene). Stempel utelates (ikke med i dette trinnet). (4) **Bygging og skjerm:** de to nye delene velges som materialer i byggeskjermen (rutenett og klassisk, stående og liggende), med enkel tegning (fjær som sikksakk, trinse som hjul) og ikon, farget etter spenning som tau; bør virke med ett trykk på iPhone uten tastatur. Kostnad og stjerner (R47) settes slik at de ikke gir for billige løsninger; priser i `MATERIALS`. (5) **Valg i `SETTINGS`** (gruppe Bygging): «Fjær og trinse» (bool, standard PÅ i nye deler men uten å endre gamle bygg), admin: standard stivhet, demping og trinsefriksjon. Når av, finnes ikke delene i valglisten og alt er som før. (6) Logg `logEv('bygg', …)` ved plassering og brudd av fjær og trinse. (7) Gamle bygg og koder leses som før; delekoder får plass til de nye delene uten å bryte `TLM1.`-koder. (8) NYTT-rad (norsk og engelsk). (9) Tester: node-tester per del (fjær: likevekt ved last, svinger og dempes, bunner ut, ryker; trinse: lik spenning, lengde bevares, motvekt løfter last; deterministisk to kjøringer gir lik tilstand), regresjon på alle referansebygg, `node test_paritet.mjs`, `node tools/walk_route.mjs` for nytt sted, og et Playwright-skript (iPhone 14) som velger fjær og trinse og bygger vindebroen, med skjermbilde du ser på. `npm test` og `npm run boot` grønne.
Ferdig når: en fjær og en trinse kan plasseres og prøves i Brobygger og i Byggeskolen, vindebro-stedet kan vinnes med boten og med hånd, alle gamle bygg og referansebygg gir samme resultat som før, `test_paritet` og alle tester og oppstartstest er grønne. Hvordan det føles på iPhone testes av Rune (merkes «testes på iPhone»).

### [x] R195 · Fra Rune (samtale) · Skannet rom, trinn 2: finere kollisjon og klatring over møbler (bygger på R194) (v2.212)
Bakgrunn: R194 (v2.210) gjør en GLB om til flettede bokser (`scan_logic.js`, `scanToScene`, `scan_view.js`) og gir en bane med automatisk start og mål. Boksene er grove (celle 5–10 cm), så sofaer, senger og bord blir store klosser og figuren (liten, ca. 2 cm høy i virkeligheten) kommer ikke opp på dem. Rune vil kunne klatre og hoppe over møbler i sitt eget rom. Les R194, `docs/SKANNING.md`, `scan_logic.js` og `physics.js` først; ikke omskriv R194, bygg videre.
Krav: (1) I `scan_logic.js`: finere kollisjon der det trengs. Etter første voxeling deles høye bokser opp i trinn (horisontale flater på 1–2 voxel-høyder) slik at kanter på møbler blir lesbare trapper/avsatser, og tynne ting under en høyde-terskel (tepper, kabler, lister, < ca. 1 enhet) fjernes fra kollisjon (de blir bare utseende). Fortsatt deterministisk, og taket på antall bokser (R194) holdes (grovere celle hvis det overskrides). (2) Klatrehjelp: en ren funksjon som finner «hoppbare» kanter (flatehøyde ≤ hoppets rekkevidde, `FIG_HOP`/spillets hopphøyde) og «umulige» (for høye), og rapporterer hvor stor del av rommet figuren kan nå fra start (nåbarhetskart i voxel, ren funksjon). (3) Mål- og startvalg (`goalOptions`) bruker nåbarhet: bare flater figuren faktisk kan nå (enten direkte eller via møbler) foreslås som mål; ellers advarsel på norsk og engelsk («Fra start kommer du ikke opp på …»), og forslag til trappetrinn (en stabel av bokser eller en bokshylle) som bygges av en liten «hjelpetrapp» kan legges til som vanlig hjelpeobjekt i JUSTER. (4) Valg i `SETTINGS` (gruppe der R194 la sine valg; admin for finjustering): «Skanning: kollisjonsdetalj» (grov / normal / fin), «Skanning: fjern lave ting» (cm), og knapp i JUSTER «TILPASS KOLLISJON» som kjører oppdelingen på nytt med valget (uten å laste filen på nytt: bruk den lagrede GLB-en fra IndexedDB). (5) Logg `logEv('skann', …)` med antall bokser før og etter, nåbar andel, valgt detalj og tid. (6) Mobil først: tekstene nevner knappene (TILPASS KOLLISJON, JUSTER, FLY), ikke taster; tester i iPhone 14 med skjermbilde. (7) `docs/SKANNING.md` utvides med forklaring av detalj-valgene og hvordan man ser nåbarhet. (8) NYTT-rad (norsk og engelsk) i `changes_data.js`/`changes_text.js`. (9) Tester: node-tester for oppdeling (en sofa-boks blir trinn, et teppe fjernes), nåbarhet (et bord som er for høyt gir advarsel, et lavt bord gir mål), determinisme og boksetaket; utvid `test_scan.mjs` og `tools/live_scan.cjs`; `npm test` og `npm run boot` grønne. Skannefiler og bilder skal aldri legges i repoet av agenten.
Ferdig når: i en syntetisk skannet stue (golv, sofa, bord, teppe) kan figuren hoppe opp på sofaen via trinn, teppet blokkerer ikke, for høye flater gir en tydelig advarsel i stedet for et umulig mål, detaljvalget og TILPASS KOLLISJON virker uten å laste GLB-en på nytt, og tester og oppstartstest er grønne. Følelsen på ekte skann testes av Rune på telefon (merkes «testes på iPhone»).

### [x] R194 · Fra Rune (samtale) · Skannet rom (LiDAR, GLB) som bane, trinn 1 (v2.210)
Bakgrunn: Rune har iPhone 16 Pro (LiDAR) men ingen Mac. Safari på iOS har ikke WebXR/ARKit, så skanningen gjøres utenfor spillet (Scaniverse eller Polycam, eksport som GLB) og modellen lastes inn som bane. Dette er et nytt, smalere løp enn R169 (som står som «alt i appen, langt fram i tid»). Motoren er three.js r170 (lokal fil `lib/three.module.min.js`, import map i `index.html`); `GLTFLoader` finnes ikke ennå. Fysikken (`physics.js`) bruker bare akse-justerte bokser (1 enhet = 5 cm), baner er JSON (`level.js`), egne rom lagres via `rooms_logic.js` og lages av en scene (`scene2level_core.js`, `leditor_logic.sceneToRoom`) som JUSTER, FLY, NAVN og LISTE allerede kan bruke. Rå skannemesh er for tungt og støyete til kollisjon, så modellen gjøres om til grove bokser (voxel, flettet) som fysikken bruker, mens selve GLB-en vises som utseende.
Krav: (1) Legg `GLTFLoader` (og det den trenger, f.eks. `BufferGeometryUtils`) i `lib/` fra three@0.170.0 (`npm pack three@0.170.0`, samme versjon som `three.module.min.js`; importene rettes til å virke med import map). (2) Ny ren modul `scan_logic.js` (uten DOM og three, testbar i node): tar trekanter (posisjoner og indekser, allerede i verdensrom, meter) og gir (a) skala fra meter til enheter (×20), sentrering i x/z og gulvnivå (laveste tette horisontale lag, ikke støypunkter), (b) voxel-oppbygging av overflaten med celle ca. 5–10 cm (valgbar), (c) sammenslåing av like ruter til få bokser (grådig), med tak på antall bokser (f.eks. 1500; grovere celle hvis det overskrides), (d) rom-mål (bredde, dybde, høyde), (e) automatisk start (nær gulv/åpning) og mål (høyeste nåbare flate, som auto-mål for brett fra bilder). Deterministisk. (3) Resultatet bygges som en scene (`docs/scene.schema.json`, `kind` for faste bokser) som går gjennom `sceneToRoom`, så resultat-skjermen (SPILL, FLY, JUSTER, MÅL, NAVN/LISTE, lys) virker som for brett fra bilder; kollisjonsboksene skjules, GLB-en vises som utseende på samme skala og plassering (ingen skygger fra den om det koster for mye). (4) Inngang: i LAG BRETT FRA BILDER-menyen en ny knapp SKANNET ROM (GLB) med filvalg for .glb (iPhone: Filer), fremdrift, og feilmeldinger på norsk og engelsk (fil for stor, for mange trekanter, ingen gulv funnet). GLB-filen lagres lokalt i nettleseren (IndexedDB) knyttet til brettet og sendes aldri til noen tjeneste. I tillegg kan `?scan=<sti>` laste en GLB som ligger i repoet (Rune valgte det; dokumentér at GitHub Pages er offentlig, så den som legger skanningen av hjemmet sitt i repoet gjør den offentlig tilgjengelig). Skannefiler og bilder skal aldri legges i repoet av agenten. (5) Mobil først: grenser (f.eks. 80 MB fil, 1,5 millioner trekanter, melding om å velge lavere detalj i Scaniverse/Polycam), og ingen krav om målt FPS (miljøet har ingen GPU: merk «testes på telefon»). (6) Logg med `logEv('skann', …)` (filstørrelse, trekanter, bokser, tid, feil). (7) `docs/SKANNING.md`: slik eksporterer du GLB fra Scaniverse og Polycam, anbefalt detalj, og slik laster du den inn. (8) NYTT-rad (norsk og engelsk). (9) Tester: node-tester for `scan_logic.js` med syntetisk mesh (et rom med bord og en sofa-boks), grenser og determinisme; et nettleserskript `tools/live_scan.cjs` (iPhone 14) som lager en liten GLB selv (egen binær-skriver eller three-eksport i node) og laster den inn; `npm test` og `npm run boot` grønne.
Ferdig når: en GLB lastet fra iPhone-filvalg blir et brett du kan SPILLE og FLY i, med kollisjon fra bokser og GLB som utseende, start og mål satt automatisk og justerbart, alt lokalt; testene og oppstartstesten er grønne; og Status sier tydelig hva som er testet bare i node og i headless nettleser og hva Rune må sjekke på telefon.

### [x] R49c · Fra Rune (valgt fra backlogg) · Live-vekt trinn 2: maur som last på bygget (v2.209)
Bakgrunn: R49b (v2.207) gjorde at et bestått bygg gir etter under figuren (`build_live_logic.js`, `liveLoad(placed, standing)`, `liveStep`, valget «Live-vekt i verdenen», standard AV). Rune vil nå at maur (`ants.js`, `stepAnts`) som går på bygget også belaster det, så bygget kan briste når mange maur og figuren står på det samtidig. Dette er andre trinn: bygg på R49b, ikke omskriv det, og hold risikoen nede (live-vekt kan gjøre ruter uforutsigbare).
Krav: (1) I `build_live_logic.js`: en ren funksjon som gjør maur som står på en bygd del (samme `supportOf`-regel som figuren, med toleranse) til last, med `ANT_LOAD` per maur (en brøkdel av figurens `FIG_LOAD`, f.eks. 0,15; justerbar). `liveLoad`/`liveStep` summerer figur, bårne ting og maur per del. (2) Hekt inn i `main.js`/`ants.js` med en liten, tydelig hekt: send posisjonene til maur som står på bakken/bygget til live-vekt-steget hver ramme, uten å endre mauras bevegelse eller kollisjon (ingen ny fysikk). (3) Nytt valg i `SETTINGS`: «Maur belaster bygg» (bool, standard AV, gruppe bygging, virker bare når «Live-vekt i verdenen» er på) og admin-valg «vekt per maur». Når begge er av er alt helt som før (rutene, boten og alle eksisterende tester uendret). (4) Nedbøyningen følger summen jevnt (ingen hakking), og brudd skjer som i R49b (samme effekt, lyd, varsel og NULLSTILL); en maur på en del som brister faller med delen eller går videre, uten å henge i lufta. (5) Logg med `logEv('bygg', 'live-vekt maur …')`: antall maur på bygget og største last. (6) Gjelder også Byggeskolen og Bygglab-stedene via de delte modulene; `node test_paritet.mjs` er grønn. (7) NYTT-rad (norsk og engelsk) og oppføring i `docs/INNSTILLINGER.md`. (8) Tester: node-test for maur-last (ingen maur gir uendret, flere maur gir mer last, tak på antall), at av gir uendret resultat, og et Playwright-skript `tools/live_buildlive_ants.cjs` (iPhone 14) på et brett med maur og et bygd bygg.
Ferdig når: med live-vekt og «Maur belaster bygg» på, bøyer bygget seg mer når maur står på det og kan briste av mange maur og figuren, med begge av er alt som før, `npm test` og `npm run boot` er grønne, og skjermbilde viser nedbøyning med maur.

### [x] R157 · Fra Rune (samtale) · Roller i byggeren: gulv, bjelke og tau (v2.188)
Ønske: når vi bygger bruer skal det gå an å markere hva som er **gulv** og hva som er **bærebjelker** og **tau**, så figuren ikke går på en bjelke og tror den er gulv når den er satt opp for å bære.
**Hva som finnes:** i rutenett-byggeren er dette delvis løst ut fra plassering: stavene på veilinjen mellom ankrene er vei, alle andre staver stopper verken lasten i PRØV (R108, `roadRodIds`/`loadPass` i `grid_logic.js`) eller figuren i rommet (R119, `skip` i `buildSolids`). Det mangler: (a) spilleren kan ikke velge selv, (b) steder uten veilinje (ankre i ulik høyde, skrå bruer) gjør alt til gulv, (c) klassisk bygger (planker, klosser, leker: Trapp, Vippe m.fl.) gjør alle deler til gulv, og en skrå støtte blir en trapp av små trinn (`partSlabs`), (d) rollen vises ikke tydelig. Bygg videre på R108/R119, ikke ved siden av.
**Tre roller** (ett felt per stav/del, f.eks. `role`):
| Rolle | Kan gås på | Bærer last | Stopper figur og løse ting |
|---|---|---|---|
| Gulv | ja | ja | ja |
| Bjelke | nei | ja | nei (ligger bak veibanen, figuren går forbi) |
| Tau | nei | bare i strekk | nei |
Avklart med Rune: bjelker kan **ikke** gripes eller klatres med GREP; **bare gulv** stopper løse ting (ball, bil, robot); klosser og leker (bok, svamp) **kan også** merkes som bjelke.
Krav: (1) **Standardrolle:** rutenett-sted med veilinje: som i dag (på veilinjen = gulv, ellers bjelke), så alt som virker nå er uendret. Uten veilinje, og for planker i klassisk bygger: flatere enn 30° = gulv, brattere = bjelke. Klosser og leker starter som gulv. Tau-materialer er alltid tau, vippeplanken og kjøredekket (`deck`) alltid gulv. Flyttes eller roteres noe forbi grensen følger rollen med, helt til spilleren har valgt selv; da står valget fast. (2) **Bytte:** velg en stav/del, så vises knappen **GULV / BJELKE** sammen med de andre valgene for det valgte (også i `buildux`, stående og liggende). Ikke på tau, vippeplanke og kjøredekk. ANGRE og nullstill gjelder rollebytte. (3) **Synlig:** gulv har full farge og en lys kant på oversiden (der føttene står); bjelke er mørkere, smalere tegnet og uten kant; tau som i dag. Forskjellen skal synes uten farge alene. Gjelder også klosser/leker merket som bjelke, og bygget ute i rommet (bjelker tegnes litt bak veibanen). (4) **PRØV:** figuren og lastene hviler bare på gulv og går forbi bjelker og tau. Bjelker og tau er fullt med i fysikken (bærer, bøyes, knekker, ryker), og spenningsfarge og «hvorfor brakk det» virker på alle roller. (5) **I rommet:** bare gulv blir faste flater; bjelker og tau tegnes uten kollisjon og kan ikke gripes. (6) **Varsler før prøven:** ingen gulvdel = «Du trenger noe å gå på. Velg en del og trykk GULV.»; gap mellom gulvdeler lengre enn hopplengden markeres. (7) **Samme pris:** rollen endrer ikke kostnad, budsjett eller stjerner. (8) **Gamle bygg og koder:** lagrede bygg uten rolle får standardrollen; gamle delekoder (`TLM1.` og rutenett-kodene) leses som før, nye får plass til rollen. Referansebyggene, eksemplene og beste bygg på nett kjøres på nytt og skal fortsatt bestå. (9) Admin-valget `buildgridpass` (R108) skal fortsatt kunne slå av hele ordningen. Rollebytte logges med `logEv`, og rollefordelingen står i testrapporten.
Merk for brettbyggere: en kloss merket som bjelke kan aldri sperre veien. Hindre som skal stoppe figuren må være faste deler av rommet, ikke byggedeler.
Ikke med: endret fysikk eller bæreevne, nye materialer, klatring på bjelker.
Ferdig når: en skrå støtte under en bro kan ikke gås på, verken i PRØV eller i rommet, i både rutenett- og klassisk bygger; samme bro bærer like mye som før; rollen byttes med ett trykk på iPhone uten tastatur; en skrå bru uten veilinje kan fullføres ved å merke plankene som gulv; gamle bygg, koder og referansebygg virker; tester for standardrolle, overstyring, varsler og gamle koder; Playwright-bilde (`devices['iPhone 14']`, stående og liggende) er sett på; alle tester og oppstartstesten grønne. Om skillet er lett å se og forstå bekreftes på iPhone (merkes «testes på iPhone»).

### [x] R152 · Fra tester: Rune · Leveleditor fase A, del 2: «Lag brett fra bilder» i spillet (deler R151, se docs/PLAN_LEVELEDITOR.md) (v2.165)
Krav: (1) valg i `SETTINGS` (gruppe Test, bare synlig for testere med kode): knappen «LAG BRETT FRA BILDER» i VELG BRETT; (2) fangstveiledning (2 bilder som minimum, opptil 4: to motstående hjørner, gjerne ett fra bakke-/gulvhøyde og ett med A4-ark som mål; innendørs og utendørs) og bildeopplasting med `<input type="file" capture>`, nedskalering på enheten før sending, samtykketekst før første bilde, ingen bilder lagres; (3) kall til tjenesten fra R151, vis fremdrift og tydelig feilmelding (tak nådd, av, nett); (3b) ETT TRYKK: etter bildene stiller spillet 2–4 korte spørsmål med store knapper (hva er målet: nå toppen / ut av rommet / hente skatten; vanskelighet: lett, medium, vanskelig; stemning og tema; fiender og farer på/av), og svarene sendes med bildene til tjenesten, som lager hele brettet (mål, start, hjelpeobjekter, fiender, utseende) uten flere steg; spilleren trykker «LAG BRETT» og kan spille med en gang; (3c) etterpå vises «Del» (kode, krever R153) og «Juster» (enkel retting); (4) forslaget vises, spilleren kan flytte og slette ting enkelt (1–2 tap), «Sjekk» kjører validering og bot lokalt eller i tjenesten og viser om det kan vinnes og hjelpeobjekter (maks fem); (5) brettet lagres lokalt på telefonen og kan spilles fra VELG BRETT → MINE BRETT; (6) `logEv`: `leveleditor` med kostnad, tid, antall rettinger og om boten fant en vei; (7) mobil først, tekster nevner knappene; på norsk og engelsk (R146).
Ferdig når: en tester kan ta bilder, få et forslag, rette det og spille det på mobil, og tester og boot er grønne.

### [x] R153 · Fra tester: Rune · Leveleditor: del brettet med kode (fase 4 fremskyndet, hører til ett-trykk-løsningen R152; se docs/PLAN_LEVELEDITOR.md) (v2.164)
Krav: (1) tabell `tlm_rooms` (brettet som JSON, eier, kode, tidspunkt) med RLS; privat som standard; (2) etter «LAG BRETT» gir «Del» en kode som andre limer inn under VELG BRETT → MINE BRETT → «Spill fra kode»; (3) slett mitt brett, melde-knapp, navnefilter; (4) kun testere i første omgang; åpnes for kreative spillere i trinn etter vurdering av personvern, kostnad og moderering; (5) nb og en, mobil først, `logEv`.
Ferdig når: en tester kan dele et brett med en kode og en annen kan spille det, og tester og boot er grønne.

### [x] R151 · Fra tester: Rune · Leveleditor fase A, del 1: tjeneste for bildetolkning (venter på API-nøkkel fra Rune) (se docs/PLAN_LEVELEDITOR.md) (v2.163)
Rune har lagt nøkkelen inn og godkjent at bilder sendes til tjenesten. Bygg og test mot en stub som svarer med eksempelscenen `scenes/bad.scene.json`, og avslutt med ett ekte testkall (bildene av badet er ikke i repoet; bruk en liten syntetisk testscene eller be Rune sende bilder i spillet via R152).
Krav: (0) hemmeligheten heter `tinylittleme_Claude_API_KEY` (lagt inn av Rune i Supabase); stedet kan være et rom innendørs eller et lite avgrenset område utendørs, med 2–4 bilder; instruksen (`tools/make_prompt.mjs`) og tinglisten (`kinds.js`) utvides med utendørs ting (stein, gress, benk, trapp, hekk, bord, lekeapparat, grus, vann) og farer (kantstein, vann, glatt underlag), og `make_prompt --check` holdes grønn; (1) Supabase edge function tar 2–4 nedskalerte bilder, kaller Claude med bildeforståelse med instruksen fra `docs/VISJON_PROMPT.md` (generert av `tools/make_prompt.mjs`), og returnerer en scene etter `docs/scene.schema.json` (strukturert utdata); (2) nøkkelen finnes bare på serveren; (3) kun gyldig tester-kode (`tlm_testers`), kvote per kode og månedstak 200 tolkninger i `tlm_*`-tabell som stopper automatisk, av-bryter (rad i tabell), logg av kostnad og tid uten å lagre bilder; (4) bilder slettes straks, ingen lagring, personer og ansikter gjengis ikke i scenen; (5) serveren kjører `validate_scene` og `scene2level` og svarer med scene, advarsler og om boten fant en vei; (6) migrasjon med RLS og tester med stub.
Ferdig når: tjenesten svarer riktig med stub og med ekte nøkkel (etter at Rune har lagt den inn), kvote og av-bryter virker, og tester og boot er grønne.

### [x] R154 · Fra tester: Rune · Byggeskjermen (Nivå 5, «Gapet over lekebøtta (fagverk)»): ting blir hengende igjen når jeg fjerner dem, til slutt virker ikke ⚑ og knappene (v2.161)
Fra Rune (skjermbilde v2.156, Nivå 5, 2,5D-visning, materialene TRE/STÅL/TAU, kostnad 36 av 33): han prøver å rydde bort stenger og kuler, men elementer blir stående igjen, og etter hvert svarer ikke ⚑ eller de andre knappene. På bildet ligger også en svak rest av oppdragsteksten («Bygg en bro av trekanter») øverst, og TIL-etiketten ligger oppå en knute. Kan ligne R112 (rester) og R145/R137 (2,5D-visning). Stopper spillet, så øverste prioritet.
Krav: (1) gjenskap med Playwright `devices['iPhone 14']` i Nivå 5 og i et Bygglab-sted: legg stenger og kuler, fjern dem (angre, slett, trykk to ganger), bytt materiale, og se om rester blir hengende i 2D og 2,5D; (2) etter fjerning er modellen og tegningen like: ingen spøkelsesstenger, kuler eller etiketter; (3) ⚑, ←, ⋯ og PRØV svarer alltid (finn hva som stjeler trykkene: usynlig lag, overlay som ikke fjernes, feil i hendelseshåndtering), også etter mange rydde-handlinger; (4) oppdragsteksten ligger ikke igjen når byggingen har startet, og TIL/FRA-etiketter flytter seg bort fra knuter; (5) test som rydder mange ganger og sjekker at knappene fortsatt svarer; (6) gjelder også Byggeskolen (R101).
Ferdig når: feilen er gjenskapt og rettet i Nivå 5 og et Bygglab-sted, og tester og boot er grønne.

### [x] R170 · Fra tester: Rune · Tolkningen ga ingen brett: svaret ble kuttet (v2.182)
Rapport: «Tolkningen gav ingen brett» to ganger (kostet 0,49 USD). Årsak (jobbresultatet): scenen manglet `units` og `room`; kostnaden (ca. 0,24 per kall) viser at svaret traff taket på 16 000 tokens og ble kuttet. Rettet: kuttet svar (stop_reason max_tokens) gir ett nytt KORT kall (maks 35 ting, ingen note/photos/confidence) i stedet for selvretting; instruksen ber om kort svar (maks 45 ting, korte id-er, ingen note); feillogg og jobbresultat har diagnose (stoppårsak, tokens, om det ble kuttet, aldri innhold).

### [x] R173 · Fra tester: Rune · Tilbake til lag-brett-menyen (v2.184)
Spørsmål fra Rune: «Tilbake til lage rom menyen?». TILBAKE fra resultatet og JUSTER går til menyen (LAG BRETT, JUSTER SISTE BRETT, MINE BRETT); et ulagret brett lagres først.

### [x] R174 · Fra tester: Rune · Flymodus lett tilgjengelig på «lage brett» (v2.185)
Ønske: «På lage brett så bør flymodus være lett tilgjengelig». På mobil var Plan og Fly skjult i ⋯-menyen. Gjort: stor FLY-knapp i egne brett, FLY RUNDT på resultatskjermen (åpner brettet i flymodus), TA gir fart i flymodus på mobil.

### [x] R179–R181 · Fra tester: Rune · Bedre bildetolkning: modelltest, tenk først, kritikkrunde (v2.191)
Admin-valg «modell» og «modus» (direkte / tenk / tenk_kritikk) per kall og som standard i `tlm_le_settings`; analysetrinn før scenen, kritikkrunde mot bildene, kostnad per modell. Gjenstår: Rune sammenligner på egne bilder.

### [x] R183 · Fra tester: Rune · Ingen tidsgrense på tolkning, asynkron jobb i bakgrunnen (v2.192)
Kvalitet går foran ventetid. ANDRE TING lar deg gjøre annet mens tolkningen jobber; beskjed og ÅPNE FERDIG BRETT når den er ferdig; jobben huskes over omstart (HENT PÅGÅENDE TOLKNING). Gjenstår: Supabase har egen tidsgrense på bakgrunnsjobber (150 s gratis, 400 s betalt); ved lengre tolkning må det flyttes til flere kall.

### [x] R186 · Fra tester: Rune · Lys i flymodus, lysnivå i trinn, navneliste i JUSTER (v2.198)
LYSERE/MØRKERE i flymodus i eget brett (lagres i brettet), «Lysnivå (0 = standard)» i stedet for prosent, klikkbar liste over alle ting i JUSTER.

### [x] R49b · Fra Rune (valgt fra backlogg) · Live-vekt i verdenen: første trinn nedbøyning og grense (v2.207)
Bakgrunn: statikken (kapasitet og belastning, `build_capacity.js`, `build_stress.js`, `grid_stress.js`) finnes i byggeskjermen og PRØV, men bygget i verden (`build_world.js`, `applyBuilt`) er stivt og tåler alt. Rune vil at et bygg skal gi etter når du eller en last står på det, og briste over grensen. Dette er den største risikoen i byggeserien (kan gjøre verdenen ustabil og ruter uforutsigbare, se `docs/BYGGING_INSPIRASJON.md`), så første trinn er smalt, av som standard, og endrer ingenting når det er av.
Krav: (1) Ny ren modul `build_live_logic.js` (uten DOM, testbar i node): `liveLoad(placed, standing)` gir last per del fra det som står på det (figuren, bårne ting og last fra `build_loads`), `deflection(load, capacity, part)` gir nedbøyning i enheter (jevn kurve, maks ca. 0,35 enheter, 0 uten last) og `breaks(load, capacity)` sier om grensen er overskredet. Bruk kapasiteten fra `capacity()`/`build_stress.js`, ikke en ny fysikkmodell. (2) Hekt inn i verden: mens figuren står på en bygd del, bøyes delen synlig ned (mesh og de faste boksene flyttes ned med samme tall, glatt, og tilbake når lasten er borte), uten at kollisjonen hakker eller figuren synker gjennom. (3) Over grensen brister den svakeste delen som i PRØV (samme brudd-effekt og lyd, varsel i tekst), figuren faller, og bygget kan nullstilles med den eksisterende nullstillingen. (4) Av/på i ⚙: `SETTINGS` bool «Live-vekt i verdenen» (standard AV, gruppe bygging) og admin-valg «stivhet» (`group: 'admin'`). Når den er av er oppførselen, rutene og bot-resultatene helt uendret (alle eksisterende tester passerer uendret). (5) Logg med `logEv('bygg', 'live-vekt …')`: på/av, største nedbøyning, brudd. (6) Gjelder også Byggeskolen og Bygglab-stedene: legg koden i de delte byggmodulene, ikke i enkelt-brett; `node test_paritet.mjs` skal være grønn. (7) Ikke gjør maur til last i dette trinnet. (8) NYTT-rad (norsk og engelsk) og oppføring i `docs/INNSTILLINGER.md`. (9) Tester: node-test for `build_live_logic.js` (null last gir null nedbøyning, monoton, grense), at av gir uendret resultat, og et Playwright-skript `tools/live_buildlive.cjs` (iPhone 14) som går på et bygd bygg på Hyllebroen og et Bygglab-sted med live-vekt på og ser nedbøyning og brudd.
Ferdig når: med live-vekt på bøyer et bygg seg synlig ned under figuren og brister over grensen på både Hyllebroen og et Bygglab-sted, med den av er alt som før, `npm test` og `npm run boot` er grønne, og skjermbilde viser nedbøyningen.

### [x] R193 · Fra Rune · Favoritter i innstillinger (v2.206)
Stjerne på hver innstilling; «★ Favoritter» øverst over Topp 10 (`tlm.setfav`).

### [x] R192 · Backlogg · Sticky feilbanner for bakgrunnstolkning (v2.205)
Rødt banner med NYTT FORSØK/SENERE når en bakgrunnstolkning feiler (`tlm.led.fail`), og feilen fjernes når du åpner editoren.

### [x] R191 · Fra Rune · Sticky «brett ferdig» (v2.204)
Banner med ÅPNE/SENERE som overlever at appen lukkes og åpnes (tilstand i `tlm.led.done`), FERDIG-merke på LAG BRETT FRA BILDER, og beskjed når en bakgrunnsjobb blir ferdig. SENERE skjuler bare i denne økta.

### [x] R190 · Backlogg · Bedre fangstprotokoll for bilder (v2.203)
Fotosjekk med fire steg på bildeskjermen (hjørne 1, hjørne 2, gulvbilde, A4-ark/mobil på gulvet), og prompten bruker A4-ark (21 × 29,7 cm) eller mobil som sikreste målestokk og gulvbildet til å sette `y0`.

### [x] R189 · Fra Rune · Rydde gruppen «Spill» i innstillinger (v2.202)
Ny gruppe «Bygging og Byggeskolen» med undergrupper; ca. 65 uplasserte innstillinger flyttet til figur, hjelp, innhold, kamera, test og bygging.

### [x] R188 · Fra Rune · Rydde i innstillinger: Topp 10 etter bruk og utvid/skjul (v2.200)
«★ Topp 10 (mest brukt)» øverst i ⚙ (teller endringer i `tlm.setuse`, startliste til det finnes data, admin holdes utenfor) og ÅPNE ALLE / LUKK ALLE. Gruppene var allerede `<details>` med husket tilstand og søk.

### [x] R187 · Fra tester: Rune · Direkte tilbake til skjermen du kom fra etter «Test tur»/SPILL i eget brett (meldt to ganger, v2.193 og v2.196)
Fra eget brett skal TILBAKE gå rett til JUSTER eller resultatet du kom fra (med valg og posisjon bevart), og MINE BRETT skal være ett trykk unna. Gjort i v2.199: knappene REDIGER og MINE BRETT øverst til venstre i eget brett.

### [x] R185 · Fra tester: Rune · Lysnivå i JUSTER og lysere standard (v2.196)
MØRKERE/LYSERE i JUSTER (lagres i `scene.look`, `look.user`), standardlyset løftes til minst exposure 1,2 og sol 3,0 for brett fra bilder, prompten ber ikke om dempet lys.

### [x] R184 · Fra tester: Rune · Dato og klokkeslett på egne brett (v2.195)
Tid under navnet i MINE BRETT og på JUSTER SISTE BRETT (`fmtWhen` i `rooms_logic.js`). Eldre brett uten tid viser ingenting.

### [x] R182 · Fra tester: Rune · Møbelmaler med ekte former (sofa, seng, skrivebord, bord, hylleenhet, lampe, puff, koffert) (v2.194)
Bakgrunn: Rune sammenlignet et brett fra bilder med badet (det første brettet) og syntes brettet fra bilder er dårligere. Badet har ekte former (badekar, do, vaskeskap, speil), mens stua stort sett består av vanlige bokser, så sofa og seng blir klosser. Modellen skal velge type og mål (én boks for hele møbelet), og spillet bygger formen, slik badekaret gjør.
Krav: (1) Nye eller endrede typer i `kinds.js` med `shaped: true` og beskrivelse (prompten genereres av `node tools/make_prompt.mjs`, kopiene til tjenesten av `node tools/sync_edge.mjs`; begge må være à jour, `npm test` sjekker det): `sofa` (gjør den eksisterende om: sete, rygg, to armlener, lave ben), `bed` (madrass, hodegavl, to puter, ramme med ben), `desk` (plate + ben + skuffeblokk), `table` (gjør den eksisterende om: plate + fire ben), `shelf_unit` (bokhylle: to sider, topp, bunn og 2–4 hyller etter høyde, åpen mot front), `lamp` (sokkel, stang, konisk skjerm med svak glød), `pouffe` (rundet puff med sømmer) og `suitcase` (koffert med hjul og håndtak). (2) Tegnebyggerne legges i `SINGLE`-registeret i `props.js` med samme signatur som de andre `(sx, sy, sz, o) => THREE.Group` sentrert i boksen; kollisjon forblir en boks. Bruk `o.color` og materialet. `face` ('N'|'S'|'E'|'W', som for badekaret: standard N) sier hvilken vegg ryggen/hodegavlen/åpningen vender mot; sjekk at `face` kommer fram til `buildSingle` for enkeltting (i dag brukes det bare for grupper). Hold trekantene lave (sjekk `node test_budget`-lignende budsjett og skjermbildet). (3) Navn på norsk og engelsk i `kindnames.js` for nye typer (`test_leditor` krever navn på alle typer i `kinds.js`). (4) I `tools/make_prompt.mjs`: en kort regel om at disse møblene leveres som én boks med hele ytre mål og `face` mot veggen ryggen står mot. (5) Test: en node-test som bygger hver mal (stub-three er ikke nødvendig hvis three kan importeres i node; ellers Playwright) og sjekker at gruppen ligger innenfor boksen, og en Playwright-test (`tools/live_furniture.cjs`, iPhone 14) som viser alle malene i en liten testscene og tar skjermbilde. Se skjermbildet selv og juster til de ser ut som møbler.
Ferdig når: alle åtte malene tegnes riktig og gjenkjennelig i spillet fra en scene, `npm test` og `npm run boot` er grønne, og skjermbildet viser møblene.

### [x] R178 · Fra tester: Rune · Mange feilmeldinger på de samme eksempelbildene (v2.190)
Melding: bildene gir flere feilmeldinger. Årsak: etter v2.180 (ny modell og lang instruks) leverer modellen ofte scenen uten units og room (jobbdiagnosen: stop tool_use, repaired 1, tokens 6599), og selvrettingen hjelper ikke. Bildene er ikke dårlige. Rettet: normalizeScene (pakker ut, fyller inn units cm, rommets mål ut fra tingene, flater, start og mål), instruksen ber om scenen på toppnivå, diagnose med feltnavn.

### [x] R176 · Fra tester: Rune · Finner ikke exit fra flymodus (v2.189)
Melding: «Finner ikke exit fra fly modus». Rettet: mens du flyr i eget brett heter FLY-knappen LAND (større, oransje), og en lapp øverst sier «Du flyr. Trykk LAND for å gå ut av flymodus.»

### [x] R177 · Fra tester: Rune · Navn på ting som liste, og trykk markerer i rommet (v2.189)
Ønske: «Navnene på ting bør listes opp i dette bildet. Og når jeg trykker på det så markeres det i rommet.» Gjort: LISTE-knapp i eget brett viser tingene med norsk navn og avstand (nærmest først); trykk lukker listen og markerer tingen med gul ramme (synes gjennom ting) og uthevet lapp i ca. 9 sekunder. Ikke gjort: markering fra VIS TOLKNING (kartet i editoren).

### [x] R175 · Fra tester: Rune · Senga er i taket: høyde i JUSTER, og navnelapper i flymodus (v2.187)
To meldinger: «Senga er i taket. Hvordan justere høyden» og «I flymodus kan navnelapper komme fram». Gjort: OPP, NED, PÅ GULVET og Y (cm) i JUSTER (målet følger tingen), navnelapper (knappen NAVN, auto på første gang du flyr i eget brett), og norske navn på tingtyper (R171).

### [x] R171 · Fra tester: Rune · Møbler (typenavn) på norsk i VIS TOLKNING og JUSTER (v2.187: kindnames.js)
Ønske: «Oversett møbler til norsk også». Typenavnene (kind) vises i dag på engelsk (chest, wall_cabinet, taklist …). Lag en liste kind → norsk (og engelsk) i leditor_text.js, bruk den i VIS TOLKNING og JUSTER (valgt: …); id-er fra tolkningen vises bare som ekstra. Test at alle kinds i kinds.js har navn på begge språk.

### [x] R172 · Fra tester: Rune · Lettere å flytte ting i JUSTER (v2.183: dra, steg, velg flere, tall)
Utledet av loggen: 196 rettinger med pilene i én økt. Forslag: dra tingen med fingeren på kartet, og velg stegstørrelse (10, 25, 50 cm). Må bekreftes med Rune før bygging.

### [x] R168 · Fra tester: Rune · Bedre tolkning av bilder: rommet skal ligne og kunne kjennes igjen (v2.180)
Kritikk fra Rune: brettet så ut som ting kastet inn, rommet kjentes ikke igjen. Gjort: nyere modell (claude-sonnet-5-5, byttes i tlm_le_settings.model), den fulle instruksen hentes fra repoet (docs/VISJON_PROMPT.md, 5 min cache, reserve innebygd) med regler for skall/vinduer/dører/mål/farger, selvretting når kontrollen avviser scenen, og romtall fra spilleren som fasit. Gjenstår (valgt bort for nå): utforskmodus uten hjelpeobjekter, skall-først med bekreftelse, testpakke med fasit-scene (bildene skal ikke inn i repoet), bildene som tekstur på telefonen (krever godkjenning).

### [x] R156 · Fra tester: Rune · Mulig å gå bak veggen i Nivå 4 · Bad (v2.160)
Fra Rune (rapport v2.156, merket «Styring», figuren ved (−11.1, 0, 24.7)): det går an å gå bak veggen ved vaskeområdet. Loggen viser kollisjon mot `dekor_dor_gerikt_v` rett før.
Krav: (1) gjenskap med boten eller Playwright ved posisjonen i Nivå 4 · Bad (`bad2`); (2) finn åpningen (glipe mellom vegg og dekor, gerikt/dørkarm uten solid kollisjon) og tett den, også i Nivå 1 (`bad`) og andre brett med samme dekor; (3) test som sjekker at figuren ikke kan gå bak veggen i Badet og at ruten fortsatt går (`walk_route`).
Ferdig når: figuren ikke kommer bak veggen, ruten er uendret løsbar, og tester og boot er grønne.

### [x] R155 · Fra tester: Rune · Telefonens klokke og batteri vises øverst i spillet (Nivå 4 · Bad) (v2.159)
Fra Rune (rapport v2.156, merket «Styring»): han ser iPhones klokke og batteriindikator øverst i spillet. På skjermbildet av byggeskjermen ligger statuslinjen som en beige stripe over spillet. Må avklares om det er ønsket (sikker sone) eller om spillet skal gå helt ut til kanten, og om fargen på stripen skal passe til spillet.
Krav: (1) sjekk meta `viewport-fit=cover`, `theme-color` og `apple-mobile-web-app-status-bar-style` i `index.html`/manifest og hvordan siden vises i Safari og som hjemmeskjermapp; (2) la spillet fylle hele skjermen og la knapper og HUD ligge innenfor `env(safe-area-inset-*)`, slik at klokke og batteri ligger over bakgrunnen uten å dekke noe; (3) fargen under statuslinjen passer til spillet (mørk), også på byggeskjermen; (4) sjekk visuelt med `devices['iPhone 14']`.
Ferdig når: statuslinjen ser ryddig ut og ikke dekker eller skiller seg fra spillet, og tester og boot er grønne.

### [x] R149 · Fra tester: Rune · Oppsummeringen forteller hva som manglet for full score (stjerner og merker per brett) (v2.158)
Fra Rune, bekreftet: når et brett er ferdig skal spilleren få vite hva som manglet for full score, målt i stjerner og merker per brett (stjerner, delmål, tid). Kommer etter språkjobben.
Krav: (1) oppsummeringsskjermen viser 1–3 korte linjer om hva som manglet («Mangler: 2 av 10 stjerner», «Bronse: tid under 3 min»), basert på det som allerede måles; (2) ingen linje når alt er oppnådd; (3) nb og en (R146), mobil først, nevn knappene; (4) valg i `SETTINGS`, `logEv`; (5) gjelder alle brett og Byggeskolen (R101).
Ferdig når: oppsummeringen viser hva som manglet i minst ett brett i hver brett-type, og tester og boot er grønne.

### [x] R148 · Tekster og språk, runde 3: RETTELSER, ⚑ Send, versjonssjekk, index.html, lydmikser og de fire egne ordbøkene (deler R146) (v2.156)
Krav: se R146 (3). Flytt `difficulty.js`, `firstrun_logic.js`, `rewards.js`, `storage_logic.js` inn i `i18n.js`; oversett `index.html` (seierskjerm, PC-tastehjelp) og lydmikser-etiketter; utvid `test_i18n.mjs`.
Ferdig når: alt brukersynlig følger språkvalget, og tester og boot er grønne.

### [x] R147 · Tekster og språk, runde 2: brett-JSON og LEVELS (deler R146) (v2.155)
Krav: se R146 (2). Hint, fare-meldinger, byggested- og portnavn i `levels/*.json` og `LEVELS` i `main.js` får `en`-felt som `goals[].en`; `make_variants.mjs` tar feltene med; `walk_route` og `npm test` uendret grønne.
Ferdig når: brettnavn og alle brett-tekster følger språkvalget, og tester og boot er grønne.

### [x] R146 · Fra tester: Rune · Tekster og språk: rett norsken, oversett alt til engelsk, språkvalget virker i hele spillet (runde 1: ⚙, NYTT, spillhendelser) (v2.151)
Fra Rune (bekreftet i samtalen): gå gjennom alle tekster, vurder norsken, lag engelsk oversettelse og la språkvalget i ⚙ (finnes: «Språk / Language», `tlm.lang`) bytte hele spillet. Kartlegging i `docs/TEKSTER.md` (kopier fra scratchpad `tekster/oppsummering.md`, `norsk_vurdering.json`, `i18n_dekning.json`; ca. 756 hardkodede tekster uten en, 86 norskfunn). Del i flere runder, i denne rekkefølgen: (1) ⚙-etiketter (korte, uten R-numre og «PROTOTYPE»), NYTT-menyen (korte titler, `en`-felt), toast/spillhendelser i `main.js` og `voice.js`; (2) brett-JSON (`en`-felt som `goals[].en`) og `LEVELS`; (3) RETTELSER, ⚑ Send, versjonssjekk, `index.html`, lydmikser og de fire egne ordbøkene (`difficulty`, `firstrun_logic`, `rewards`, `storage_logic`) inn i `i18n.js`.
Krav: (1) alle norskfunn med alvor 3 og 2 rettes (rå id vises aldri, «ville gå», «Erstatte», «vrir», «Legokloss», «Tåler …», «Sugd full!», anglisismer, «røk/røyk», duplisert nøkkel `roll` i `voice.js`); (2) flyttede tekster får nb og en i `i18n.js` (eller `en`-felt), `test_i18n.mjs` utvides og sjekker at dekningen ikke går ned; (3) språkvalget bytter også tekst som allerede er åpen uten omstart der det går; (4) mobil først, tekster nevner knappene; (5) valget skal ikke endre lagringer og gjelder Byggeskolen likt (R101).
Ferdig når: runde 1 er lagt ut, ⚙ og NYTT er på begge språk, og tester og boot er grønne. Neste runder får egne punkter.

### [x] R145 · Fra tester: Rune · Flagget ser veldig rart ut i byggeskjermen (Bygg · Vippe) (v2.149)
Fra Rune (rapport v2.143, byggeskjermen `vippe1`, merket «Styring»): flagget (mål-/sjekkpunktmarkøren) ser merkelig ut i byggeskjermen. Må ses i bilde: kan komme fra 2,5D-visningen (R137) eller markørene (R118/R132).
Krav: (1) gjenskap med Playwright `devices['iPhone 14']` i Vippa og minst ett Bygglab-sted og finn årsaken; (2) flagget tegnes lesbart og riktig plassert i begge visninger (2D og 2,5D), også i Byggeskolen (R101); (3) test som fanger feilen der det går.
Ferdig når: flagget ser riktig ut i Vippa og i et Bygglab-sted, og tester og boot er grønne.

### [x] R144 · Fra tester: Rune · Oppdragsteksten ved BYGG-knappen lager rot på skjermen (v2.148)
Fra Rune (rapport v2.143, `vippe1`): oppdragsteksten (R132) kan fjernes eller dempes, det er mye rot på skjermen, og BYGG-knappen forstås uten den. Ønske.
Krav: (1) oppdragskortet vises kort og forsvinner av seg selv eller dempes til én linje, og vises ikke igjen når spilleren allerede har trykket BYGG på stedet; (2) valg i `SETTINGS` (gruppe Spill) for å skru av helt, med `logEv`; (3) gjelder også Byggeskolen (R101).
Ferdig når: skjermen ved byggestedet er ryddig, valget virker, og tester og boot er grønne.

### [x] R143 · Fra tester: Rune · ingen løse 1 px-streker i verdenen ved byggesteder (spøkelsesbro, FRA-TIL-bue, stedsramme) (v2.147)

### [x] R140 · Nivå 5 (fagverk) og Nivå 6 (materialer) med nødvendig bygg (deler R138) (v2.145)
Fra planen `docs/PLAN_BYGG_TIDLIG.md` (godkjent av Rune): bygging tidlig og nødvendig. Les planen først. Krav: (1) Nivå 5: den smale hylla over lekebøtta byttes med et gap som bare lar seg bygge med trekanter (fagverk); R122-hjelpen (TREKANT, DIAGONAL) skal være synlig første gang; (2) Nivå 6: en bro mellom overskapene med tyngre last, der materialvalget (tre, tau, kabel, stål, R127/R128 bytt til stål) avgjør; (3) endres i `scenes/` og `tools/make_variants.mjs` (kjør på nytt), alle nivåer går `walk_route` og bot med bygg; (4) valg `buildrequired` respekteres; (5) test, NYTT-rader. **Start ikke før Rune har svart etter R138-testen.**
Ferdig når: Nivå 5 og 6 har hvert ett nødvendig, bevist løsbart bygg med nytt byggepoeng, og tester og boot er grønne.

### [x] R139 · Nivå 3 (trapp/rampe) og Nivå 4 (vippe) med nødvendig bygg (deler R138) (v2.144)
Fra planen `docs/PLAN_BYGG_TIDLIG.md` (godkjent av Rune): bygging tidlig og nødvendig. Les planen først. Krav: (1) Nivå 3 Kjøkkenet: det høye trinnet mellom benk og overskap kan bare nås ved å bygge en trapp av klosser eller en rampe; (2) Nivå 4 Badet ommøblert: vannet stiger og en vippe må bygges over vannet til hylla; (3) endres i `scenes/` og `tools/make_variants.mjs` (kjør på nytt); `walk_route` og bot beviser at nivåene kan vinnes med bygget, og at de ikke kan vinnes uten når `buildrequired` er på; (4) første gang vises oppdragskortet (R132) og kortet «Ny til bygging?»; (5) valg `buildrequired` respekteres; (6) test, NYTT-rader. **Start ikke før Rune har svart etter R138-testen.**
Ferdig når: Nivå 3 og 4 har hvert ett nødvendig, bevist løsbart bygg med nytt byggepoeng, og tester og boot er grønne.

### [x] R138 · Nivå 2: Barnerommet får første nødvendige bygg (bro med én planke) + valget `buildrequired` (v2.141)
Fra planen `docs/PLAN_BYGG_TIDLIG.md` (godkjent av Rune): bygging tidlig og nødvendig. Les planen først. Dette er pakken som viser om grepet virker; den testes av Rune før R139–R142. Krav: (1) **Valg** `buildrequired` i ⚙ → Admin (standard på): av gir nøyaktig dagens oppførsel; (2) **Nivå 2:** hoppet over lekebøtta (25 cm) blir et gap som er litt for langt til å hoppe (ca. 35 cm som i Lekerommet), med et byggested ved kanten (BYGG-knapp, FRA/TIL, spøkelsesbro og oppdragskort fra R118/R132); én planke ligger klar fra start (R120); (3) **Veien rundt:** når `buildrequired` er på, finnes ingen annen vei over; bygget må til for å nå målet (sjekk at ruta ikke har en rest-vei, `tools/validate_scene.mjs`); (4) **Veiledning:** første gang vises kortet «Ny til bygging?» med én setning og SÅ SLIK-knapp; kort tekst som nevner knappene; (5) **Bevis:** endres i `scenes/barnerom.scene.json` → `levels/barnerom.level.json` (`tools/scene2level.mjs`; nivå 5 lages av `make_variants`, kjør på nytt og sjekk at Nivå 5 er uendret eller bevisst oppdatert); `tools/walk_route.mjs` og bot går ruta med bygget, og uten bygg stopper den ved gapet; planke fra delebrettet bærer ball og bil; (6) **Lagring:** nivå du har klart forblir klart; står du midt i Nivå 2, settes figuren trygt; (7) `logEv('bygg', 'påkrevd bygg: bestått etter N forsøk')`; (8) NYTT-rad og test; sjekk med Playwright `devices['iPhone 14']`, stående og liggende, med skjermbilder.
Ferdig når: Nivå 2 kan bare fullføres ved å bygge en bro, alt er bevist løsbart, valget kan skrus av til dagens oppførsel, og tester og boot er grønne. Rune tester på mobil før R139.

### [x] R137 · Fra tester: Rune · 2,5D-visning i byggeskjermen: dybde og lett skråkamera (tegning og fysikk uendret) (v2.140)
Fra Rune: «Vi snakket også om å endre byggingen til å bli 2,5D.» Bekreftet i samtalen: **Vis byggeskjermen i 3D-perspektiv**, **fast lett skråkamera**, **på som standard (kan skrus av)**. Spilleren tegner og trykker fortsatt i 2D som i dag; fysikken (`build_phys.js`, `grid_logic.js`) og alle regler er uendret. Det som endres er hvordan bygget *vises* i byggeskjermen. Gjelder både Hyllebroen, de andre byggebrettene og Byggeskolen/Bygglab (R101: delt kode i `grid_view.js`, `buildux_*`, `build.js`; paritetstesten grønn). 3D-LAB (R130) og DOBBEL BRO (R123) beholdes som de er.
Krav: (1) **Visning:** byggeflaten tegnes med et fast, lett skråkamera (ca. 15–20° ned og litt til siden, mild perspektivforkortning) slik at stavene får tykkelse (tre, stål, tau, kabel i materialets tekstur og farge, R117), knutene blir kuler/skiver, veien/dekket får en synlig tykk plate, og ankrene/klossene får dybde; myk skygge under bygget og en rolig bakgrunn; tegnes med three i et eget lerret bak den eksisterende 2D-tegningen eller ved projeksjon i samme canvas, valgt for lavest kostnad og minst risiko på iPhone; (2) **Treffpunkter uendret:** alle trykk, dra, lupe (R106), snapping, valg, ghost-veier og farger (belastning, hint) treffer samme rutenettpunkter som før; skråkameraet er bare utseende (inverse projeksjon eller skjult 2D-treffflate) og endrer ingen koordinater i dataene; (3) **Hint og tekst:** FRA/TIL, VEI-merket, målstreker, tallmerking og belastningsfarger er like lesbare som før (ingen etikett skjult bak stav); (4) **Fysikk-opptak (replay) og PRØV:** vises i samme 3D-visning; SLOW/PAUSE og replay uendret; (5) **Ytelse:** under 2 ms ekstra per bilde på iPhone-klasse (mål med `tools/perf_build.cjs`, SwiftShader ×4), ingen ny shader som ikke forvarmes (R135), og 3D-lerretet pauses når byggeskjermen er skjult; (6) **Valg:** `buildview25` i ⚙ → Spill (standard på): av gir nøyaktig dagens flate tegning; `logEv('bygg', 'visning 2,5D på/av')`; liggende og stående mobilvisning ryddig (R109-oppsettet uendret); (7) test (node for projeksjon og invers treffing: hvert rutenettpunkt rundturs-projiseres til samme punkt), `test_paritet.mjs` grønn, NYTT-rad, og sjekk med Playwright `devices['iPhone 14']` på Hyllebroen og et Bygglab-sted, stående og liggende, med skjermbilder før og etter.
Ferdig når: byggeskjermen vises i lett 3D-perspektiv med dybde på staver og dekk, alt kan tegnes og treffes som før, valget kan skrus av til dagens visning, ytelsen holder, og tester og boot er grønne. Ekte iPhone-fps og følelse bekreftes av Rune.

### [x] R134 · Fra tester: Rune · Logo i spillet: hovedmeny, lasteskjerm, app-ikon og favicon («Liten på stor kloss») (v2.130)
Fra Rune: «Vi trenger logo til spillet.» Valgt og bekreftet i samtalen: forslag 2 «Liten på stor kloss» (rød lekekloss med «t» og knotter, den lille figuren på toppen, «tiny» og «little me» ved siden av); brukes på **hovedmeny, app-ikon (hjemskjerm og nettleserfane) og lasteskjerm**. Ferdige filer ligger i `brand/` (laget med `tools/make_logo.cjs`): `logo-lys.png` (mørk tekst, for lys bakgrunn), `logo-mork.png` (hvit tekst, for mørk bakgrunn), `logo-lys.svg`, `logo-mork.svg`, `icon.svg`, `icon-180.png` (apple-touch-icon), `icon-192.png`, `icon-512.png`, `favicon-32.png`. Fargene: rød `#E8453C`, gul `#F7B500`, blå `#2D7FF9`, mørk `#1C2A44`; skrift Fredoka (kun i logofilene, ingen ny skriftavhengighet i spillet).
Krav: (1) **Hovedmeny:** logoen øverst på hovedmenyen (bruk riktig variant mot bakgrunnen), skalert så den passer stående og liggende på iPhone 14 uten å dytte knappene ut av skjermen; ingen eksisterende tittel-tekst forsvinner uten at den er erstattet av logoen; (2) **Lasteskjerm:** en enkel lasteskjerm/splash med logoen som vises mens spillet starter (før første bilde av menyen), lukkes av seg selv, aldri blokkerer oppstart (boot-testen må fortsatt være grønn, og skjermen må forsvinne selv om bildet ikke laster); (3) **Ikon:** `<link rel="icon">` (favicon-32), `<link rel="apple-touch-icon">` (icon-180) og en enkel `manifest.webmanifest` (navn «tinylittleme», ikoner 192/512, `display: standalone`, bakgrunn/tema gul) i `index.html`; nye filer i `files`/cache-listen der det trengs (de er ikke `.js`); (4) **Versjonsparameter:** bildene lastes med `?v=<versjon>` slik at nye versjoner ikke viser gammel logo; (5) valg `showlogo` i ⚙ → Spill (standard på) som kan skrus av for sammenligning; `logEv`; (6) NYTT-rad (`how`: «Åpne spillet og se logoen på hovedmenyen og under lasting. Legg spillet på hjemskjermen og se ikonet.»); (7) sjekk med Playwright `devices['iPhone 14']` stående og liggende: hovedmeny, lasteskjerm, og at `npm test` og boot er grønne.
Ferdig når: logoen vises på hovedmeny og lasteskjerm, ikon og favicon er på plass og lastes, alt uten å forstyrre knapper eller oppstart, og tester og boot er grønne.

### [x] R133 · Fra tester: Rune · BYGGESKOLE og 3D-LAB flyttes fra hovedmenyen til VELG BRETT (egen gruppe «BYGGING» nederst) (v2.128)
Fra Rune: «Byggeskole og testlab kan ligge under velg brett på hovedmeny.» Bekreftet i samtalen: «testlab» betyr de to knappene som i dag står på hovedmenyen, **BYGGESKOLE** og **3D-LAB**; plassering: **egen gruppe nederst** i VELG BRETT (ikke blandet med vanlige brett); knappene **fjernes fra hovedmenyen** (hovedmenyen blir ryddigere).
Krav: (1) VELG BRETT får en gruppe «BYGGING» nederst med to kort: BYGGESKOLE (8+ steder, viser antall bestått, f.eks. 3/10) og 3D-LAB (bak valget `build3d`; skjult hvis valget er av); trykk på kortet åpner det samme som knappen gjorde (`?skole=1`, `lab3d=1`, `SCHOOL.levelId`), med samme tilbake-oppførsel; (2) fjern de to knappene fra hovedmenyen uten at noe annet flytter seg ugunstig; hovedmenyen sjekkes stående og liggende; (3) alle henvisninger i teksten («trykk BYGGESKOLE på hovedmenyen») i NYTT-rader (`changes_data.js`), hint, kort, `docs/` og `i18n.js` oppdateres til «VELG BRETT → BYGGING»; GÅ DIT-lenker og RETTELSER til byggesteder virker som før; (4) første gang etter oppdatering vises et lite engangsvarsel («BYGGESKOLE og 3D-LAB ligger nå under VELG BRETT») som kan lukkes, `logEv`; (5) `test_paritet.mjs` og andre tester grønne, boot grønn; sjekk med Playwright `devices['iPhone 14']`: hovedmeny, VELG BRETT (rull ned til BYGGING), åpne begge, gå tilbake.
Ferdig når: BYGGESKOLE og 3D-LAB nås bare via VELG BRETT → BYGGING, hovedmenyen har ikke lenger knappene, alle tekster og lenker stemmer, og tester og boot er grønne.

### [x] R132 · Fra tester: Rune · Tydelig i selve spillet hva som skal bygges: spøkelsesbro og oppdragskort når BYGG-knappen vises (v2.127)
Fra Rune (presisering av R118): «Når jeg nevnte fra og til på byggemodus så var det egentlig i selve spillet jeg tenkte på. At når du får opp bygg-knappen så ser du utfordringen mer tydelig.» Svar på spørsmål: ønsket er **spøkelsesbro i verden**, og problemet er at spilleren **ikke skjønner hva som skal bygges**. Gjelder byggestedene i spillet (Hyllebroen, Klossetrappa, Vippa, Kjøkkenbroen, Badebroen, runde 2, Byggeskolens og Bygglab-steder, R101), ikke selve byggeskjermen. Bygg på R118 (FRA/TIL-markører, BYGG-knapp med sted og gap).
Krav: (1) **Spøkelsesbro:** når BYGG-knappen er synlig (spilleren er nær byggestedet), vises et stiplet, gjennomsiktig, rolig pulserende omriss av det som skal bygges mellom FRA og TIL i rommet: bro = et dekk mellom kantene (med lengde og høydeforskjell), trapp = ramper/trinn opp til hylla, vippe = en planke over gapet. Det er et omriss (ikke en løsning med fagverk), tegnet med samme farger som FRA/TIL; borte når spilleren har bestått stedet eller går langt unna; lav tegnekostnad (bruk delt geometri, ikke fysikk); (2) **Oppdragskort:** et lite kort ved BYGG-knappen som i én setning sier hva som skal bygges og over hva («Bygg en bro så kula kommer over badekaret»), hva som kjører over (kule/bil/robot) og gapets mål; kortet bruker knappenavn, ikke taster, og forsvinner/krymper etter første BYGG; (3) **Gjelder også Byggeskolen og Bygglab** (delt kode, R101; `test_paritet.mjs` grønn); (4) valg `buildghostworld` i ⚙ → Spill (standard på), `logEv`; (5) NYTT-rad; sjekk visuelt med Playwright `devices['iPhone 14']` ved Hyllebroen og et Bygglab-sted, begge retninger (stående og liggende).
Ferdig når: man ser et omriss av det som skal bygges og et kort med oppdraget når BYGG-knappen vises, på alle byggesteder, uten å endre byggeskjerm eller regler, og tester og boot er grønne.

### [x] R131 · 3D-lab, oppdrag: tre små 3D-oppgaver (tårn, tripod, bred bro med sidevind) (v2.122)
Fra Rune: «Vi har 3D-spill. Trenger 3D-bygging.» Når kjernen (R129) og 3D-laben (R130) er inne, fylles laben med tre korte oppdrag som bare går an i 3D, ett nytt poeng per oppdrag: (1) **Tårnet:** bygg et tårn 8 enheter opp som bærer en last på toppen (lærer at en stav alene ikke holder; tre staver i tripod gjør); (2) **Tripoden:** en last hengt i tau mellom tre staver, tripod må stå uten å velte; (3) **Bred bro med sidevind:** en bro i 3D som tåler vind fra siden (sammenlign med R123 dobbel bro). Hvert oppdrag har start/mål, budsjett, stjerner og en Byggeskole-lenke; lås via `grid_stage.js` (som sted 9 og 10).
Krav: tre oppdrag i 3D-laben med stjerner, hint («SÅ SLIK»), bot-bevis som viser at enkleste bygg feiler og en gyldig løsning består, NYTT-rader, test og `logEv`.
Ferdig når: de tre oppdragene kan spilles og vinnes, og tester og boot er grønne.

### [x] R126 · Runde 2 av Badebroen og Byggeskolen: ekstra stjerner (billigst, lettest) og beste-liste (v2.119)
Fra `docs/BYGGING_RUNDE2.md` §2 (kreativitet). Badebroen (R119) og Byggeskolens steder får runde 2-stjerner: «bygg billigst» og «bygg lettest» som egne stjerner, bonusmål (samle en smule midt på spennet som valgfri omvei) og beste-liste per brett (KODE/BESTE finnes). Delte moduler (R101), bak valg `buildround2`.
Krav: (1) ekstra stjerner i resultatkortet og i Byggeskolens stedsliste; (2) valgfritt bonusmål ved midtpunktet; (3) beste-liste vises og lagres; (4) test + NYTT-rad.
Ferdig når: Badebroen og minst fire Byggeskole-steder viser runde 2-stjerner, beste-lister virker, og tester og boot er grønne.

### [x] R124 · Runde 2 av Hyllebroen og Kjøkkenbroen: større spenn, ulik høyde og to mål (v2.118)
Fra `docs/BYGGING_RUNDE2.md` §2 (Runes valg: runde 2 med større bruer og kreativitet). Gap 12–18 byggeenheter (stål og fagverk nødvendig), mål og ankre i ulik høyde, to gyldige veier/mål, variert last (tung bil + robot etter hverandre). Delene er der fra start (R120). Lages som runde 2-variant (valg `buildround2`, vanskelighet «Runde 2»), dagens brett uendret. Gå med `tools/walk_route.mjs`, bevis med bot, bruk `make_variants` der det passer.
Ferdig når: begge runde 2-brett kan spilles og vinnes med fagverk i stål, tre alene feiler, og tester og boot er grønne.

### [x] R125 · Runde 2 av Klossetrappa og Vippa: høyere bygging og balanse (v2.117)
Fra `docs/BYGGING_RUNDE2.md` §2 (høyere bygging, hindringer). Klossetrappa: tårn som må bygges 6–10 enheter opp for å nå en hylle, mål og ankre i ulik høyde. Vippa: bevegelig støtte som krever balanse og/eller sidevind. En ny ting per brett. Lages som runde 2-variant (valg `buildround2`, vanskelighet «Runde 2» i brettvalget), dagens brett uendret. Gå med `tools/walk_route.mjs` og bevis med bot.
Ferdig når: begge runde 2-brett kan spilles og vinnes, første forsøk med enkleste bygg feiler, og tester og boot er grønne.

### [x] R127 · Ny del: kabel som bærer i strekk (hengebro) + Byggeskole-oppdrag (v2.116)
Fra `docs/BYGGING_RUNDE2.md` §3.3 (Runes valg). Kabel er en stav som bare bærer i strekk (som tau, men med bue/slakk og høy styrke) og som lar spilleren bygge en hengebro mellom høye tårn. Additivt, bak valg `buildcable`; dagens materialer uendret.
Krav: (1) `grid_logic.js`/`build_phys.js`: kabel som tau med høy strekkstyrke, null trykkstyrke, vist med lett nedbøyning; (2) delen i delebrettet og i materialvalg i Rutenett; (3) et nytt Byggeskole-sted «Hengebro» (lås via `grid_stage.js`, egen start/mål, sjekk med `tools/` bot/walk) som introduserer bare kabel (én ny ting om gangen); (4) test, NYTT-rad, `logEv`.
Ferdig når: en hengebro med kabel og to tårn består og en uten kabelstrekk feiler, stedet kan spilles i Byggeskolen, og tester og boot er grønne.

### [x] R128 · Belastningsvisning som verktøy: ett trykk «bytt til stål» (Rutenett) (v2.115)
Fra `docs/BYGGING_RUNDE2.md` §3.4 (Runes valg: alle fire mekanismer). Etter en PRØV som feilet (eller i SLOW/PAUSE) vises hvilken stav som tar mest; trykk den og så **BYTT TIL STÅL** (ett trykk) i stedet for å slette og tegne på nytt. Tillegg i det delte Rutenett-laget (`grid_view.js`, `grid_logic.js`, `buildux_*`), dagens knapper uendret, bak valg `buildswapsteel` i ⚙ → Spill.
Krav: (1) knappen vises ved valgt stav (tre/tau → stål), pris/budsjett vises og kontrolleres; (2) ANGRE virker; (3) sterkeste belastning pulserer som hint etter en feilet prøve; (4) fungerer i Hyllebroen og Byggeskolen (R101); (5) test + NYTT-rad + `logEv`.
Ferdig når: en svak stav kan byttes til stål med ett trykk, budsjett og angre virker i begge byggesteder, og tester og boot er grønne.

### [x] R123 · 3D-bygging, trinn 1 («2,5D»): dobbel bro i Rutenett (v2.112)
Fra `docs/BYGGING_RUNDE2.md` §4A (Runes valg: «2,5D først»). Dagens 2D-bygging beholdes uendret. Spilleren bygger ett fagverk i 2D som i dag, og velger **DOBBEL BRO**: bygget kopieres til et parallelt plan (bak) og de to planene kobles med tverrstag, så broen blir bred og 3D i verdenen og fysikken (lasten kan gå i to baner, vind kan presse sideveis). Funksjonen er valgfri og bak eget valg.
Krav: (1) **Fysikk:** utvid `build_phys.js` minimalt til et «to-lags» bygg: planene (z = 0 og z = d, d ≈ 1,0–1,5 byggeenheter) beholder 2D-fysikken hver for seg, og tverrstagene kobles som 2D-ledd-par mellom planene via en forenkling (lasten ligger på planet den kjører på; seitlig belastning (`wind`/sidekraft) fordeles på planene via tverrstagene med en enkel stivhetsmodell). Finn en forenkling som er bevist stabil, deterministisk og rask (≤ 2× tid per simulering), og dokumenter antakelsene i `docs/BYGGING_RUNDE2.md`; ikke en full 3D-fysikk. (2) **Bygging:** ⋯ → **DOBBEL BRO** (kun Rutenett, kun når bygget er ≥ 2 staver og består PRØV i ett plan; valgfritt også før) viser et «forhåndsvist» to-lags bygg i en liten 3D-visning (rotér med ett dra) og lar spilleren velge bredde (smal/middels/bred) og tverrstag (X-form eller rett); kostnaden er (planene + tverrstag) og teller mot budsjettet. ANGRE tar bort det. (3) **I verdenen:** den bygde broen tegnes som to parallelle fagverk med tverrstag i rommet (bruk R117-teksturene), og kollisjon følger planene og et dekke mellom dem (R116: tette skiver, ingen usynlige vegger). (4) **Brettvilkår:** ett Byggeskole-sted («Bred bro») og ett byggebrett-mål der en bred bro er et valgfritt krav (f.eks. «Frakt to lass side om side» / vind fra siden); tester at en enkelt bro feiler og en dobbel består, og at dobbel bro ikke gjør de andre brettene lettere (bare valgfritt der). (5) **Innstilling:** `SETTINGS`-valg `build25d` (⚙ → Spill, «Dobbel bro (2,5D)», standard på; av = ingen knapp) og `logEv('bygg', 'dobbel bro …')`. (6) **Test:** ren logikk (`grid_25d.js`), fysikktest (to-lags stabilitet, deterministisk), tidsmåling, `test_paritet.mjs`, DOM-test, Playwright iPhone 14 med bilder av to-lags bro i byggeskjermen (3D-forhåndsvisning) og i verdenen; `npm test`, `npm run boot`, NYTT-rad, `docs/INNSTILLINGER.md`. Ikke med: fri 3D-plassering av deler, kamera som flyttes fritt i byggeskjermen, klassisk modus.
Ferdig når: man kan lage en dobbel bro fra et 2D-bygg, se den i 3D, prøve den med sidekraft og se den stå i verdenen, bak et valg og uten å endre dagens bygging, og tester og boot er grønne.

### [x] R122 · Ny byggemekanisme: fagverk-hjelp (trekantforslag og diagonalforslag) (v2.111)
Fra `docs/BYGGING_RUNDE2.md` §3.2 (Runes valg). Hjelp for å få stive bygg: forslag til trekant og forslag til diagonal. Tillegg i ⋯ og som en liten «?»-hjelp; dagens bygging uendret; ikke obligatorisk.
Krav: (1) **TREKANT-FORSLAG:** når to knuter er valgt (trykk den ene, så den andre), vises i verktøylinjen **TREKANT** som foreslår et tredje punkt (nærmeste rutenettpunkt som gir en likesidet-lignende trekant med lovlige lengder, over eller under staven), vist som spøkelse; trykk for å legge til (to staver og en knute) eller trykk et annet forslag; alle forslag bruker de gjeldende materialvalg (TRE/STÅL/TAU) og sjekkene for lengde/pris. (2) **DIAGONAL-FORSLAG:** når bygget inneholder en firkant (fire knuter, fire staver) uten diagonal, markeres den med en liten, rolig «gir etter»-prikk og en tekst («En firkant gir etter. Legg inn en diagonal.») med knappen **DIAGONAL** som legger inn den billigste lovlige diagonalen i valgt materiale. (3) **Måling av hjelpen:** logg hvor ofte forslagene brukes (`logEv('bygg', 'trekantforslag …')`, `…'diagonalforslag …'`) og om bygget består etterpå. (4) **Regler:** forslag legger bare til staver som er lovlige (ikke over budsjett, ikke over maks lengde, ikke kryss gjennom eksisterende staver uten knute); hvis ingen lovlig trekant finnes, vis kort forklaring. (5) **Innstilling:** `SETTINGS`-valg `buildtruss2` (⚙ → Spill, «Trekant- og diagonalhjelp», standard på; av = ingen knapper) og aldri på Ekspert uten at spilleren selv slår det på. (6) **Test:** ren logikk i node (`grid_truss_help.js`: forslag er lovlige, gir stive bygg (kjør `BP.runSim` på bygg før/etter og sjekk at diagonalen stopper sammenbrudd), firkant-oppdagelse, ingen duplikater), `test_paritet.mjs`, DOM-test, Playwright iPhone 14 med ekte berøring i Hyllebroen og Byggeskole · Fagverk: velg to knuter, trykk TREKANT, bygg en bro med hjelp og bestå; bilder; `npm test`, `npm run boot`, NYTT-rad, `docs/INNSTILLINGER.md`. Ikke med: automatisk bygging uten at spilleren trykker, endret fysikk.
Ferdig når: spilleren kan få forslag til trekant og diagonal med ett trykk og bestå Byggeskole · Fagverk med dem, alt bak valget, og tester og boot er grønne.

### [x] R119 · Nytt byggebrett som bare lar seg løse med trekanter: «Bygg 5: Broen over badekaret» (L3) (v2.110)
Fra backloggen (L3, valgt av Rune: «Nytt trekantbrett høres gøy ut»). Et nytt byggebrett i bad-rommet der gapet er så bredt at en rett planke eller en firkant ikke holder, og bare en bro av trekanter (fagverk) bærer lasten. Det viser at teknikken fra Byggeskolen (sted 4 Fagverk) gir nytt spill. Følger mønsteret for byggebrett (`docs/NIVAER.md` «Byggebrett (R26)» og «Flere byggebrett (R30)»: `bro`, `trapp`, `vippe`, `kjokkenbro`; det finnes alltid en hard vei uten bygging).
Krav: (1) **Brett:** `scenes/badebro.scene.json` → `levels/badebro.level.json` (laget med `tools/validate_scene.mjs` og `tools/scene2level.mjs` som for de andre), i bad-rommet: spilleren står på kanten av badekaret (eller en hylle ved siden av) og skal over til flisen/dusjkanten på andre siden; gapet er badekaret (vannet i bunnen; faller man, er det nullstilt). Byggestedet `build.sites[0]` med to ankre på samme høyde (kan få veilinje/fra–til: se R118), gap ca. 7–9 byggeenheter (finn verdien som under), rutenett aktivt (`grid`) som i `bro`/`kjokkenbro`, stage-oppdrag (`grid.stage`: tung last + budsjett) så Byggeskole-flyten og stjerner virker, og en **hard vei** som `walk_route` kan gå (lang klatring rundt badekaret, som de andre brettene). Legg brettet i `LEVELS` i `main.js` (`{ id: 'badebro', label: 'Bygg 5: Broen over badekaret (bad: bygg en bro av trekanter, eller ta den harde veien)', short: 'Bygg · Badebro' }`) og i ⚙ → Spill → Brett. (2) **Bare trekanter holder (målbart, `node test_badebro.mjs`):** med `BP.runSim` og de gjeldende laster (figur, ball, bil, robot) og stage-last/budsjett: (a) én rett stav/planke over gapet i tre og i stål mislykkes (brister eller siger for mye); (b) en firkant eller et rektangel uten diagonal mislykkes (gir etter, `fell`/`lost`); (c) referansebygget (fagverk av trekanter, tre og stål) består med alle laster uten brudd, og ligger på 2 stjerner; (d) en billigere, optimalisert trekantbro gir 3 stjerner (sett terskler i `build.sites[].stars` slik at 3 stjerner krever god utnyttelse); (e) et bygg med bare tau (ingen trykkstaver) mislykkes. Juster gapbredde og terskler til (a), (b) og (e) mislykkes og (c) består med margin. (3) **Referansebygg og rute:** `build.sites[0].ref` med trekantbroen, `test_buildworld.mjs` (alle byggebrett) og `walk_route` for brettet: ruta (den harde veien) går, ruta via bygget går og er kortere, og et verst tenkelig bygg stenger ikke den harde veien. (4) **Læring:** første gang brettet åpnes uten at Byggeskole sted 4 er bestått: kort hint «Prøv Byggeskolen · Fagverk først: trekanter er stive» med knapp **TIL BYGGESKOLEN** (hopp over mulig). Et kort hint i byggeskjermen: «En firkant gir etter. Legg inn en diagonal, så blir den stiv.» når bygget har en firkant uten diagonal. (5) **Innhold:** en liten fortelling-linje på brettet (gjenbruk `narr`-systemet): «Badekaret er en innsjø. Bygg broen.», delmål «Bygg broen» og «Nå flagget» (`flag`) som i de andre; maur og ett par smuler på den harde veien for belønning. (6) **Boten:** `tools/bot` (nivåboten) skal kunne fullføre brettet via bygging (R32) og via den harde veien; `npm test` kjører begge. (7) **Ytelse og tekst:** rommet bruker samme teksturer som bad (ingen ny teksturbelastning ut over budsjettet i `perf_budget.js`, `ROOM_CAPS`); all tekst nevner knapper (ikke taster); `docs/NIVAER.md` får en ny seksjon «Bygg 5: Broen over badekaret». (8) **Test og utlegging:** `node tools/walk_route.mjs levels/badebro.level.json`, `test_badebro.mjs`, `test_buildworld.mjs`, `npm test`, `npm run boot`; Playwright iPhone 14: bilder av brettet (ved badekaret, byggeskjermen i begge formater, bestått bygg i verden); NYTT-rad (R83) med level `badebro`. Ikke med: nytt materiale eller nye delefysikk (gjenbruk rutenett, tre/stål/tau).
Ferdig når: brettet kan spilles fra menyen, en rett planke og en firkant mislykkes, en trekantbro består, den harde veien finnes og er bevist, boten klarer det, og alle tester og boot er grønne.


### [x] R121 · Ny byggemekanisme: speiling og kopi (bak eget valg; dagens bygging uendret) (v2.109)
Fra `docs/BYGGING_RUNDE2.md` §3.1 (Runes valg). I Rutenett-modus (broer og Byggeskolen) skal et bygg kunne speiles og et felt kopieres, så lange fagverk går raskere. Dette er et tillegg i ⋯-arket og som liten knapp ved valgt del/knute; dagens knapper og regler endres ikke.
Krav: (1) **SPEIL:** ⋯ → «SPEIL BYGGET» speiler alle brukerlagde staver og knuter om midtlinjen mellom ankrene (u-aksen), og legger speilbildet til (eller bytter, valg «SPEIL OG LEGG TIL» / «SNU»); staver som ville havnet utenfor byggeområdet, på ankre eller over budsjettet gir en tydelig tekst («Speilingen går utenfor området») og gjøres ikke; ANGRE tar hele speilingen i ett steg. (2) **KOPIER FELT:** velg en knute (eller en trekant ved å trykke to knuter og en stav) og trykk **KOPIER** i verktøylinjen ved valgt del: den kopierer det sammenhengende utvalget (opptil 12 staver) og viser det som spøkelse (grønn/rød) som flyttes med ett dra, og settes med et trykk; knutene festes til nærmeste eksisterende knuter der de treffer, og staver som allerede finnes hoppes over (ingen duplikater). (3) **Regler:** kopi og speiling bruker samme sjekker som å legge ut staver (lengde ≤ maks, ikke over ankre, ikke på veibanen/dekket uten å være lovlig, pris og budsjett), og logges. (4) **Innstilling:** `SETTINGS`-valg `buildmirror` (⚙ → Spill, «Speiling og kopi i byggeren», standard på); av = knappene vises ikke. (5) **Logg:** `logEv('bygg', 'speil …')`, `logEv('bygg', 'kopi …')` med antall staver. (6) **Test:** ren logikk i node (`grid_logic.js`-tillegg, f.eks. `grid_mirror.js`: speiling av tilfeldige bygg gir symmetriske bygg som består samme sjekker, kopi uten duplikater, ANGRE i ett steg, grenser, budsjett), `test_paritet.mjs` (gjelder også Byggeskolen), DOM-test, Playwright iPhone 14 stående og liggende med ekte berøring: bygg halve en bro og speil den; kopier en trekant over to felt; bilder; `npm test`, `npm run boot`, NYTT-rad (R83), `docs/INNSTILLINGER.md`. Ikke med: endret fysikk, endret materialvalg, klassisk modus.
Ferdig når: man kan speile og kopiere i Rutenett (ett trykk for speil, kopi med spøkelse), ANGRE virker, alt er bak valget, og tester og boot er grønne.

### [x] R120 · Runde 2 (Runes valg): delene er der fra start, samling blir valgfri bonus (v2.108)
Fra `docs/BYGGING_RUNDE2.md` §2 («Mindre samling») og Runes tilbakemelding: å samle opp deler før bygging var kjedelig. Valgt: delene er tilgjengelige fra første gang du ser byggestedet; samling blir en bonus. Dagens bygging (skjerm, fysikk, regler) endres ikke; dette gjelder bare tilgangen til deler.
Krav: (1) **Tilgang:** i alle byggebrett (`bro`, `trapp`, `vippe`, `kjokkenbro`, `badebro` når R119 er inne, Byggeskolen) er de delene byggestedet trenger i delebrettet fra første gang stedet åpnes, uten at spilleren må finne dem i rommet (`B.have`/`got`/`parts[].got` i `build.js`, `build_logic.js`, `gotPartIds`; Bygglab/Byggeskolen har dette fra før via `labFill`). Gjenbruk mekanismen; ikke fjern delene fra rommene. (2) **Bonus i stedet for krav:** delene som ligger i rommet gir nå en liten belønning: funnet del gir «ekstradel» (en ekstra stjerne-terskel eller et bonus-budsjett på +1) og telles i «Finn tre rare deler»-delmålet (valgfritt `flag`-delmål som i R26) med ett stjernepoeng; ingenting låses. Teksten «Trykk BYGG ved byggestedet» og delmålene («Finn …») justeres så de ikke sier at du må ha delen. (3) **Bakoverkompatibelt:** eksisterende lagringer (`got`) og byggekoder (`TLM1.`) virker; en spiller som allerede har funnet deler beholder dem som bonus. (4) **Innstilling:** `SETTINGS`-valg `partsfromstart` (⚙ → Spill, «Delene er der fra start», standard på; av = som før) og `logEv('bygg', 'deler fra start …')`. (5) **Test:** node-test per byggebrett: stedet er byggbart uten at noen del er funnet; `test_buildworld.mjs`, `walk_route` (den harde veien uendret), boten (R32) bygger uten å samle; Playwright iPhone 14: åpne Hyllebroen fra ny lagring og bygg uten å ha samlet noe; NYTT-rad (R83), `docs/INNSTILLINGER.md`, `docs/NIVAER.md` (byggebrett-seksjonen). Ikke med: ny byggemekanikk, nye brett.
Ferdig når: alle byggebrett kan bygges fra første stund uten å samle deler, samling gir bare bonus, og tester og boot er grønne.

### [x] R117 · Fra tester: Rune · Bedre teksturer på byggeklossene når de står i spillet (v2.105)
Tilbakemelding fra Rune: «Byggeklossene kan få bedre teksturer når de blir plassert inn i spillet.» Delene som spilleren har bygget (planker, klosser, stolper, tau/stålstaver fra rutenett) legges ut i verdenen etter en bestått prøve (`build_world.js` `buildSolids`, `commitWorld`/`uncommitWorld` i `build.js`) og tegnes i dag som enkle farger (`color: 0x…`, `material: 'wood'`). Krav: (1) **Materialer med tekstur:** gi hver byggedel et ordentlig materiale i verdenen som matcher byggeskjermen og rommet: tre (trekorn med lengderetning langs planken, litt ujevn kant, kvister som varierer per del), stål (børstet metall med lys kant), tau (flettet), kloss/Lego (plast med knotter og lett glans, farge fra delen), blyant/viskelær/leke-deler har egne materialer der de finnes. Bruk eksisterende teksturverktøy (`texture_*`/prosedyre-teksturer og `shrinkSceneTextures`/teksturbudsjett i `perf_budget.js`); lag teksturer prosedyremessig på canvas (ingen nye bildefiler hvis det kan unngås) og del én tekstur/ett materiale per type (ikke per del) så tegnekall og teksturminne ikke øker merkbart. (2) **Riktig UV:** treverket skal gå langs plankens lengde og ikke strekkes på skrå planker; rotasjon og skala per del skal ikke gi strukket tekstur. (3) **Lys og skygge:** delene kaster og tar imot skygge på samme måte som møbler i rommet (men bare der skyggebudsjettet tillater det: `shradius`/`shevery`), med normalkart eller en enkel «bump» hvis det er billig. (4) **Variasjon:** liten tilfeldig variasjon i tone per del (±6 %), stabil mellom økter (seed fra del-id). (5) **Ytelse:** mål og skriv i `docs/YTELSE.md`: tegnekall, trekanter, teksturminne før/etter i Bygglab og Hyllebroen med fire bygde deler; ikke økning i tegnekall utover 4 og teksturminne under 1 MB; `perf_rank.cjs` for rommene må ikke bli dårligere. (6) **Innstilling:** `SETTINGS`-valg `buildtex` (⚙ → Spill, «Teksturer på bygde deler», standard på, av = som før) og logg `logEv('bygg', 'teksturer på bygde deler …')`. (7) **Test:** node-test av at hver del-type gir et materiale, at samme type deler materiale, og at UV-skala følger lengden; Playwright iPhone 14: bilder av bygde deler (tre, stål, kloss, tau) i Hyllebroen, Bygglab og Trapp, nærbilde og fra vanlig kameraavstand, før og etter; `npm test`, `npm run boot`, NYTT-rad (R83), `docs/INNSTILLINGER.md`. Ikke med: nye modeller eller endret kollisjon (R116).

### [x] R118 · Fra tester: Rune · Når BYGG-knappen vises skal det være tydelig fra og til hvor vi bygger (v2.106)
Tilbakemelding fra Rune: «Når vi ser bygg knappen så bør det være tydelig fra og til hvor vi bygger.» I dag viser BYGG-knappen (og hintet «Trykk BYGG ved byggestedet») ikke hvilket område i rommet som bygges: hvor broen/trappa starter (fra) og hvor den skal ende (til). Gjelder alle byggesteder i brettene og Byggeskolen/Bygglab (kodedeling: se CLAUDE.md «Brobygger og Byggeskolen er ett»). Krav: (1) **Byggestedet markeres i verdenen** når spilleren er innenfor et par meter (der BYGG-knappen vises) eller har byggestedet i bildet nær: to tydelige endepunkter, **FRA** (start/anker venstre, grønn) og **TIL** (mål/anker høyre, gul flagg-farge), tegnet som lysende, lett pulserende markører på underlaget (ring/stolpe) med små skilt «FRA» og «TIL» som alltid vender mot kameraet, og en stiplet bue/linje mellom dem som viser spennet (bredde og høydeforskjell), i samme farger som byggeskjermen (grønne ankerprikker, gult mål). Markørene skal ikke dekke figuren eller gulvet figuren går på, ha lavt tegnebudsjett (sprites/enkle meshes, ingen skygge), og skjules når byggeskjermen er åpen og når vanskeligheten er Ekspert og hjelp er av (valg i ⚙). (2) **BYGG-knappen** får stedets navn og retning («BYGG · Hylleglippen» eller ikon + «BYGG»), og en liten rad over/under med «FRA ◀ … ▶ TIL» med avstand i meter (f.eks. «gap 3,5 m, 1,0 m høyere»), kort og leselig på mobil. (3) **Veiledning:** første gang spilleren kommer til et byggested (én gang per sted, `tlm.byggfromto`, bort på Ekspert) vises en kort tekst som peker ut markørene («Bygg fra den grønne til det gule flagget»), og kameraet kan eventuelt svinge kort mot byggestedet (bruk eksisterende veiledning R64/guide_logic). (4) **Minikart og pil:** byggestedet vises som et spenn (to prikker og en linje) på minikartet i stedet for én prikk, og veilederpilen (R64) peker mot FRA-siden når spilleren er utenfor rekkevidde. (5) **Byggeskjermen:** når spilleren trykker BYGG åpnes skjermen med samme FRA/TIL-farger (anker grønn merket FRA, mål gul merket TIL) som små etiketter i byggeområdet, så det er samme språk inne og ute. (6) **Innstilling og logg:** `SETTINGS`-valg `buildfromto` (⚙ → Spill, «Vis fra og til ved byggestedet», standard på) og `logEv('bygg', 'fra/til-markør vist: <sted>')`. (7) **Test:** logikk i node (når markørene vises, avstand/høyde-tekst, skjules på Ekspert uten hjelp, flere steder i Bygglab velger riktig sted), DOM-/scene-test av at markørene finnes og ikke har skygge, Playwright iPhone 14 stående og liggende: bilder av Hyllebroen, Kjøkkenbroen, Trapp og et Byggeskole-sted ved byggestedet (nær, middels avstand), og inne i byggeskjermen; `test_paritet.mjs`, `npm test`, `npm run boot`, NYTT-rad (R83), `docs/INNSTILLINGER.md`. Ikke med: endre hvor byggesteder ligger, ankre eller mål.
Ferdig når: ved ethvert byggested ser spilleren tydelig hvor byggingen starter og slutter (FRA og TIL, med spenn og avstand), BYGG-knappen sier hvilket sted det gjelder, og samme farger brukes i byggeskjermen, og tester og boot er grønne.

### [x] R113 · Fra tester: Rune · vis hva en del kan festes til etter første trykk (v2.98): grønn stiplet ring på gyldige mål, egen hjelpetekst når ingen finnes. Test: `test_build.mjs` (`linkTargets`).

### [x] R112 · Fra tester: Rune · rester fra forrige prøve (spøkelse, ringer, dobbel tekst), tynne streker i verdenen og dobbel rotering rettet (v2.97): `resetRunState` nullstiller all prøvetilstand, ett trykk = én rotasjon. Tester: `test_buildrun.mjs`, `tools/live_runstate.cjs`.

### [x] R111 · Fra tester: Rune · Byggeskole sted 4 (Fagverk) og andre låste steder viser den gamle layouten (v2.95): låste byggesteder får det nye skallet (kort + GÅ TIL) i stedet for den gamle skjermen. Tester: `test_buildlock.mjs`.

### [x] R110 · Fra tester: Rune · Vippe (Byggeskole 3/8): «Her får jeg ikke klikket på noen planker» (v2.94): trykk på brikke i delebrettet legger ut delen, trykk på del velger alltid, Tåler bare der måleren vises og debouncet. Tester: `test_buildtap.mjs`.

### [x] R109 · Fra tester: Rune · Byggeskole · Vippe (sted 3/8) og de klassiske stedene: kan ikke vri delen, ⚑ virker ikke, tekst over hverandre i liggende, tregt (v2.91)
Tilbakemelding fra Rune (iPhone, v2.89, Byggeskole · Vippe 3/8 med skallet fra R96, skjermbilde: en planke er satt ut på festepunktet, ingen valgt-verktøylinje synlig): «Byggebrett tre feiler på flere plan. Etter å ha satt ut en planke får jeg ikke vridd på den. Flaggknappen virker heller ikke. Liggende så blir teksten over hverandre. Ting virker litt tregt også.» Fire feil som må fikses sammen, og gjelder alle klassiske steder (Trapp, Vippe, Lekerom, Stue, Verksted, Byggeskole 2/3/5–8) og, der det er felles, også broene (se CLAUDE.md «Brobygger og Byggeskolen er ett»).
Funnet så langt (agent: bygg videre på dette, ikke start på nytt): i en Chromium-emulering (Playwright, iPhone 14, ekte berøring via CDP, `?level=bygglab` med `tlm.gridstage=false`/`tlm.gridlock=false` og `lab.go(1)` to ganger for å nå Vippe) går det BÅDE å dra en planke fra delebrettet, å se valgt-verktøylinjen (`.cxsel`) med ↺ ↻ ✕ og å vri (↻ endrer rot i `bld.exportText()`), og ⚑ (`#qbtn`) åpner rapportpanelet. Feilene er altså enten spesifikke for iOS Safari/ekte finger, eller avhenger av rekkefølge/tilstand. Mistenkt: (a) `startDrag` setter `root.setPointerCapture(e.pointerId)` (build.js, «dra og trykk»); på iOS kan `click`/pointerup da gå til feil mål så at knapper rett etter et dra (↻, ⚑) ikke utløses, eller at `drag`/`gest`/`ptrs` blir hengende etter slipp; (b) valgt-verktøylinjen er plassert flytende ved delen og kan havne under hint-/budsjettplaten eller utenfor skjermen; (c) den tidligere rapportert tregheten i byggeskjermen (se `docs/YTELSE.md`: hva tegnes/oppdateres per bilde i `build.js`/`buildux_classic_view.js` når 3D-verdenen ligger bak: `invalidate()`, `labels()`, `trayRender()`).
Krav: (1) **Gjenskap:** skriv `tools/live_cbx_regress.cjs` som i iPhone 14 stående OG liggende, med ekte berøring, gjør: dra en planke ut, slipp, VENT 0 ms og trykk ↻/↺/✕ umiddelbart (ikke vent mellom), trykk på tom flate og så på delen igjen, trykk ⚑ rett etter at en del er satt ut og rett etter en rotasjon, hold fingeren stille på en del i 600 ms, og gjør alt også med `pointercancel`/`touchcancel`-hendelser injisert midt i et dra (iOS sender det ved systemgester) og med to raske berøringer (flerberøring). Sjekk etter hvert steg at ingen tilstand henger (`drag`, `gest`, `ptrs`, pointer capture), at ⚑ åpner panelet og at rotasjonen endrer delen. Test også at lang tid per hendelse (simulert treg enhet: 100–250 ms mellom hendelser) ikke endrer utfallet. (2) **Rett det du finner:** minst: pointer capture frigis alltid (`pointerup`, `pointercancel`, `lostpointercapture`, `touchcancel`, `blur`) og settes aldri på `root` slik at knapper blir stjålet (bruk capture bare på elementet som drar, og bare mens fingeren er nede); `drag`/`gest`/`ptrs` nullstilles ved enhver avbrutt berøring; valgt del forblir valgt etter slipp og etter rotasjon; ↺ ↻ ✕ ligger ikke flytende ved delen, men i en fast rad rett over delebrettet (eller i sidepanelet i liggende), ≥ 48 px, aldri skjult av tekst eller utenfor skjermen, og vises så snart noe er valgt; ⚑ har høyest z-indeks av alt som kan ligge over (topplinje, hint, plate) og `pointer-events: auto`, og et trykk på den avbryter alltid pågående dra. (3) **Tekst over hverandre:** i liggende (og stående): hintet «Trykk MODUS: Rutenett …» skal ikke vises i det nye skallet (MODUS finnes ikke der); hintlinje, oppdragslinje («Sted 3/8: Vippe — …»), «Smuler»-plata, «Tåler ingen klosser»-plata og budsjettplata skal ha faste, ikke-overlappende plasser (egne rader/hjørner) i begge formater uten at noe dekker byggeområdet, topplinjen eller sidepanelene, og lange tekster kortes eller bretter til to linjer; test med Playwright (stående 390×844 og liggende 844×390 og 667×375) ved å regne bounding boxes for alle tekstelementer og kreve null overlapp, og legg bilder ved. (4) **Tregt:** mål og reduser tiden per bilde og per berøring i byggeskjermen: profiler `draw`/`labels()`/`trayRender()`/`invalidate()` og 3D-rendering bak byggeskjermen (pause 3D-verden mens byggeskjermen er åpen hvis den ikke gjør det), unngå å bygge om DOM (delebrettet, tekster) per bilde eller per berøring, gjenbruk objekter; skriv målingen (ms per bilde før/etter, i Chromium uten GPU og med `--cpu-throttling-rate=4`) i `docs/YTELSE.md` og legg en budsjettsjekk i en test (f.eks. at en berøring ikke utløser mer enn N DOM-skrivinger). (5) **Logg:** `logEv('bygg', …)` ved hengende tilstand som ble nullstilt (så vi ser det i rapporter), og ved første trykk på ⚑ i byggeskjermen. (6) **Test:** logikk i node (tilstandsmaskinen for berøring: down/move/up/cancel/lostcapture, valgt del, hvilken knapp som vises), DOM-test, Playwright-scriptet over i begge formater i Vippe, Trapp og Hyllebroen, `test_paritet.mjs`, `npm test`, `npm run boot`, NYTT-rad.
Ferdig når: scriptet består i begge formater i Vippe, Trapp og Hyllebroen (også med avbrutte og raske berøringer og treg enhet), alle tekster har null overlapp i stående og liggende, valgt del kan alltid vris rett etter at den er satt ut, ⚑ virker alltid, og målt tid per bilde i byggeskjermen er lavere enn før.

### [x] R107 · Fra tester: Rune · «Neste brett» skal være tydelig i byggeren (v2.88)
Tilbakemelding fra Rune: «Neste brett burde vært mer tydelig i byggeren.» I dag finnes ◀ ▶ (forrige/neste sted) bare inne i ⋯-arket i Byggeskolen (Bygglab, 8 steder), og etter en bestått prøve står det ikke tydelig hva som er neste steg. Gjelder alle byggesteder med den nye byggeskjermen (Hyllebroen/Kjøkkenbroen, Byggeskolen, og de klassiske stedene Trapp/Vippe m.fl.); koden deles (se CLAUDE.md «Brobygger og Byggeskolen er ett»).
Krav: (1) **Etter bestått prøve:** en tydelig resultatlinje/kort over PRØV-knappen: «Bestått ★★☆» og én stor primærknapp **NESTE STED ▶** med navn og nummer («Trapp · 2/8»), og en mindre knapp **PRØV IGJEN** (og, når tre stjerner ikke er nådd, én linje om hva som mangler til neste stjerne). PRØV-knappen byttes ut av disse mens resultatet vises. Siste sted: **FERDIG, TILBAKE TIL SPILLET** (eller «Byggeskolen ferdig ✓» og tilbake til menyen). I vanlige brett (Hyllebroen m.fl.): **TILBAKE TIL SPILLET** som primær. (2) **Alltid synlig:** topplinjen viser stedet som «Bro · 1/8» og en liten **▶ Trapp**-pil til høyre for navnet som tar deg til neste sted når det er åpent; er neste sted låst (må bestå forrige først, `gridstage`/`lockingGoals`), vises 🔒 og en kort linje «Bestå Bro for å åpne Trapp» når du trykker. Trykkflate ≥ 48 px, ingen overlapp med ⋯ og ⚑. (3) **Liggende format:** samme innhold i sidepanelene (NESTE STED i høyre panel under PRØV når bestått). (4) **Klassiske steder (cbx):** samme resultatkort og NESTE STED. (5) **Uten tap:** NESTE STED nullstiller ikke bygget på stedet du forlater; du kan komme tilbake med ◀ og bygget står der. (6) **Logg:** `logEv('bygglab', 'neste sted via resultatknapp')` og `logEv('bygg', 'prøv igjen via resultatknapp')`; teller i prøve-linjen. (7) **Test:** ren logikk i node (hvilke knapper vises i hvilken tilstand: bygger/prøver/bestått/ikke bestått/siste sted/låst neste/vanlig brett), DOM-test stående og liggende, Playwright iPhone 14 med ekte berøring: bestå Bro i Byggeskolen med eksempelbroen (SÅ SLIK), se resultatkortet, trykk NESTE STED og se Trapp 2/8, trykk ◀ og se at Bro-bygget står der; bilder av resultatkortet i Hyllebroen, Byggeskole (stående og liggende) og Trapp; `test_paritet.mjs`, `npm test`, `npm run boot`, NYTT-rad (R83), `docs/INNSTILLINGER.md` om det kommer et valg.
Ikke med: å endre hvordan steder låses opp eller poengberegning.
Ferdig når: etter en bestått prøve ser du alltid en stor NESTE STED ▶ med navn og nummer, topplinjen viser hvor neste sted er (eller at det er låst og hvorfor), og alt virker på tvers av broene, Byggeskolen og Trapp, med grønne tester og boot.

### [x] R106 · Fra tester: Rune · Hjørneglass i byggeskjermen: se nøyaktig hvor du plasserer (v2.84)
Tilbakemelding fra Rune: «Det er av og til vanskelig å se nøyaktig hvor jeg plasserer ting.» (fingeren dekker stedet). Valgt løsning: **hjørneglass** (forstørrelsesglass fast i et hjørne). Gjelder alle byggesteder (brobrettene, Byggeskolen/Bygglab og de klassiske stedene Trapp, Vippe m.fl.), siden de deler kode (se CLAUDE.md «Brobygger og Byggeskolen er ett»).
Krav: (1) **Når:** glasset vises mens en finger er nede og gjør en plasserende handling: drar en stav ut fra en knute (spøkelsesstav), flytter en knute, drar en del fra delebrettet eller flytter en plassert del, eller holder fingeren på et tomt punkt i ca. 0,3 s (rutenett). Det skjules 150 ms etter at fingeren slippes, og aldri under PRØV. (2) **Hva:** et rundt glass (ca. 96–120 px, mindre i liggende) som viser et utsnitt av selve byggetegningen rundt fingerpunktet i 3× (valg 2×/3×/4×), tegnet ved å kopiere et utsnitt av byggecanvaset (`drawImage`, ingen ny scene). Inni: tynt kryss i midten, grønn ring rundt punktet staven eller delen vil snappe til (rød hvis ulovlig), og under glasset én liten linje med koordinater/lengde (samme tekst som i dag: `grid.coord`/`grid.rodInfo`). (3) **Hvor:** fast i øvre hjørne på motsatt side av fingeren (finger i venstre halvdel → glass øverst til høyre, ellers øverst til venstre), under topplinjen og aldri over knapper, ⚑ eller budsjettplaten; i liggende format plasseres det i byggeområdet mellom sidepanelene. Det skal ikke hoppe når fingeren krysser midten oftere enn hvert 0,4 s (hysterese). (4) **Innstillinger:** `SETTINGS`-valg `buildloupe` (⚙ → Spill, «Forstørrelsesglass i byggeskjermen», standard på) og `buildloupezoom` (⚙ → Admin, 2/3/4, standard 3); logg `logEv('bygg', 'glass vist …')` første gang per økt og antall visninger i prøve-linjen. (5) **Mobil og tilgjengelighet:** ingen taster nevnes, tegnes uten at det tar berøringer (`pointer-events: none`), dekker ikke ⚑; fungerer også med mus. (6) **Ytelse:** bruk `requestAnimationFrame`, kopier bare mens fingeren er nede, ingen allokering per bilde; mål at tegnetiden per bilde i byggeskjermen ikke øker merkbart (`docs/YTELSE.md`). (7) **Test:** ren logikk i node (valg av hjørne med hysterese, utsnittsrektangel som holdes inne i canvaset, når glasset skal vises, 2×/3×/4×), DOM-test av glass-elementet og at det ikke tar berøring, Playwright iPhone 14 stående og liggende med ekte berøring (CDP `Input.dispatchTouchEvent`) i Hyllebroen, i et Byggeskole-sted (lab1) og i Trapp: bilde mens du drar en stav og mens du flytter en del; `test_paritet.mjs`, `npm test` og `npm run boot` grønne; NYTT-rad (R83) og `docs/INNSTILLINGER.md`.
Ikke med: finjuster-piler, flytende glass over fingeren eller forskjøvet sikte (kan komme senere), og endringer i snap-regler eller fysikk.
Ferdig når: drar du en stav i Hyllebroen, Byggeskolen eller Trapp, ser du et glass i hjørnet med kryss og snappunkt som følger fingeren, uten at det dekker det du gjør, og alle tester og boot er grønne.

### [x] R99 · Lyd som sitter (F9): bygglyd, romtone i alle rom og variasjon, med plass til ekte opptak (v2.76)
Backlogg F9 (B): lyd er halvparten av «Zelda-kvalitet». I dag er alt syntetisert (`audio.js`, `music.js`, se `docs/LYD.md`); skritt, pust og fall finnes, men bygging har lite lyd, ikke alle rom har romtone, og samme lyd gjentas. Agentene kan ikke høre, så alt som kan måles måles (`tools/audio_check.cjs`), og resten gjøres lett å justere i ⚙ → Lyd.
Krav: (1) **Revisjon:** gå gjennom `docs/LYD.md` og alle ni nivåene + byggeskjermen og lag en tabell (`docs/LYD.md`, ny del «Dekning») over hendelser uten lyd og rom uten romtone; fyll hullene under. (2) **Bygglyd:** lyder for å sette ut en del (dump etter materiale: tre, stål, tau, kloss), feste (TAPE/LEDD/TAU/GUMMI: kort klikk/knepp, ulikt per type), knute og stav i Rutenett (tre: dunk, stål: ping), angre/slett (liten «pop»), PRØV start, **brudd** (knirk som vokser med belastning, så smell; bro faller), mål/stjerner (kort melodi), og at lasten kommer over. Bruk eksisterende `audio.bhop`/`buzz`-mønster der det finnes; lydene styres i ⚙ → Lyd-mikseren (egen gruppe «Bygging»). (3) **Romtone i alle rom:** hvert av de ni nivåene får egen `audio.ambience` (bad: drypp og vifte som i dag; kjøkken: kjøleskap-brum og tikkende klokke; barnerom, stue, verksted, lekerom, soverom, Bygglab: egne, svake romtoner), svakere enn skritt, aldri ved siden av hverandre, og av når spilleren er under vann/i meny. (4) **Variasjon:** alle gjentatte lyder (skritt, landing, bygging) får liten tilfeldig variasjon i tonehøyde og styrke (±3–6 %) og aldri samme variant to ganger på rad; mål i audio_check at to påfølgende skritt ikke er identiske, og at variasjonen ikke gjør noen lyd klipp eller for svak. (5) **Plass til ekte lyd:** valgfri mekanisme: finnes `sounds/<id>.ogg` (eller .mp3/.m4a) for en lyd-id, brukes den i stedet for syntese, ellers syntese; lazy-last, aldri blokker oppstart, og cache-bust med `?v=<versjon>`; dokumenter i `docs/LYD.md` hvordan Rune kan ta opp foley på mobilen (id-liste, format, lengde, volum) og hva som er best å bytte først. Ingen lydfiler legges inn nå. (6) **iPhone:** sørg for at lyd låses opp ved første trykk (R-sjekk finnes), at ingen lyd starter før det, og at ingenting lager støy når spillet er i bakgrunnen. (7) **Test:** utvid `tools/audio_check.cjs` (ingen NaN, ingen klipping, rimelig styrke per ny lyd, romtoner under skrittnivå, variasjon), logikk-tester i node, `npm test`, `npm run boot`, NYTT-rad (hva som er nytt og hvordan høre det på mobil), og `logEv('lyd', …)` ved at lyd låses opp og ved første bygglyd.
Ikke med: ekte opptak, ny musikk, 3D-lyd, endring av eksisterende volumstandarder for skritt/pust.
Ferdig når: byggeskjermen har hørbare lyder for sett ut, feste, brudd og mål, alle ni nivåer har egen svak romtone, skritt og landing varierer, `audio_check` er grønn og `docs/LYD.md` forklarer hvordan ekte lyd kan legges inn senere.

### [x] R97 · Første fem minutter (F1): fra første start til mål i nivå 1 uten forklaring (v2.74)
Backlogg F1 (A, «må før lansering»): en ny spiller som aldri har sett spillet skal komme fra første åpning til målet i nivå 1 (Badet) uten at noen forklarer noe, og kjenne at hun gjør framskritt. Dette er ikke testet med ekte folk ennå (se `docs/BRUKERTEST.md`); her bygger vi det som kan bygges og måles av agenter.
Krav: (1) **Måling med ny spiller:** et verktøy `tools/first_run.cjs` (Playwright, `devices['iPhone 14']`, tom lagring) som åpner spillet, følger vei fra hovedmenyen til mål i Badet *kun med det spilleren ser og kan trykke* (ingen interne snarveier utover boten som styrer figuren etter synlige mål/piler), og skriver en rapport: sekunder til første bevegelse, første hopp, første TA, første delmål, mål; antall tekstkort/hint som vistes, antall ganger spilleren sto stille over 8 s, og skjermbilder ved hvert delmål. Boten skal bruke ruta spilleren faktisk får veiledning til (R64). (2) **Rydd første møte:** gå gjennom hovedmeny → ny spill → Badet og fjern eller skjul alt som ikke trengs første gang (ekstra knapper, tekst om taster, menyvalg som ikke hører til nivå 1: BYGGESKOLE og RETTELSER/NYTT beholdes, men dempet/under en «mer»-linje til første mål er nådd); én tydelig knapp «START» (eller «FORTSETT» når lagring finnes). Første kontroll-hint vises som liten animasjon (stikke, HOPP, TA, GREP) en og en når de trengs, ikke som en tekstvegg; hint forsvinner for dem som allerede bruker knappen (Medium og Ekspert), og vises aldri på Ekspert. (3) **Synlig progresjon:** en liten, rolig fremdriftsindikator i Badet (delmål n/N, uten tall på Ekspert) og en kort, tydelig «Bra!»-hilsen ved hvert delmål (bruk eksisterende målseremoni, ikke ny grafikk); ved mål: «Nivå 1 klart» med stjerner og én stor knapp «NESTE NIVÅ» (+ «TILBAKE TIL MENY»). (4) **Ingen blindgater:** testen i (1) skal også kjøres med en «tafatt» spiller (figur står stille 20 s, trykker TA på feil sted, går feil vei) og skal få hjelp (R64-veiledning) innen 12 s uten å bli sint; lag en regel med `logEv('forstekjoring', …)` for hvert hint og hver blindgate. (5) **Test:** ren logikk i node (hint-rekkefølge og -forsvinning per vanskelighetsgrad, delmål-teller), `npm test`, `npm run boot`, kjør `tools/first_run.cjs` og legg rapporten i `docs/BRUKERTEST.md` som «Maskintest første fem minutter» med tall; NYTT-rad.
Ikke med: ny grafikk, ny musikk, endret brettdesign eller endret fysikk. Gjør ingenting som bryter eksisterende tester av ruter (`walk_route`).
Ferdig når: `tools/first_run.cjs` kommer i mål i Badet fra tom lagring på under fem minutter spilletid, rapporten viser få hint og ingen blindgater, og menyen første gang har én tydelig START.

### [x] R98 · Tydelig mål og vei i hvert brett (F7), også uten piler på Ekspert (v2.73)
Backlogg F7 (A): «finner ikke hvor jeg skal» er en gjenganger. Spilleren skal alltid vite hva neste mål er, i alle ni nivåer, og Ekspert skal få det uten piler.
Krav: (1) **Oppdragslinje:** en liten, rolig linje øverst eller nederst (ikke i veien for stikke/knapper) som sier neste mål med få ord og et ikon («Finn nøkkelen», «Kom deg opp på kjøkkenbenken», «Bygg bro over vasken»), oppdatert når målet skifter; bruk målene som finnes i `goals.js`/delmål, ikke nye tekster per brett utover det som mangler. Kan skjules i ⚙ (SETTINGS-valg, standard på for Nybegynner og Medium, av for Ekspert, `group: 'spill'`), og alltid hentes fram ved trykk på et mål-ikon eller ⋯. (2) **Veivisning uten piler (Ekspert):** i stedet for piler kommer en kort, dempet «peiling» (mål-ikon som glir inn ved kanten av skjermen i riktig retning ca. 1 s når spilleren har stått stille eller gått feil vei i 8 s, ikke permanent) og en tydelig lysglød på målobjektet når det kommer i syne; ingen permanente piler. Gjenbruk `guide_logic.js` og markørbudsjettet (`markers_rank.js`); ingen regress mot R64/R66. (3) **Målbart i alle ni nivåer:** utvid `tools/walk_route.mjs` eller lag `tools/goal_check.mjs` som for hvert nivå og hver vanskelighetsgrad sjekker at (a) det finnes en definert neste-mål-tekst i hvert delmål-trinn, (b) peilingen peker mot riktig mål fra tre startpunkter per nivå, (c) ingen mål er skjult uten vei (låste mål viser hva som mangler, jf. R89). Rapportér nivåer med hull som liste i `docs/NIVAER.md`. (4) **Logg:** `logEv('maalvei', …)` ved peiling vist, ved trykk på oppdragslinjen og ved lang stillstand. (5) **Test:** logikk i node, DOM/Playwright (iPhone 14, Badet og Kjøkken: linje, peiling, skjult på Ekspert uten piler), `npm test`, `npm run boot`, NYTT-rad.
Ikke med: å endre ruter, mål eller brettdesign; ny grafikk utover små ikoner; endre vanskelighetsprofilene utover at Ekspert ikke får piler.
Ferdig når: hvert av de ni nivåene har en lesbar neste-mål-linje, Ekspert får peiling men ingen piler, og `goal_check` er grønn eller viser en kort liste over de få hullene som er lagt i `docs/NIVAER.md`.

### [x] R96 · Fra tester: Rune · Trapp og Vippe: samme nye byggeskall som broene, med klassiske deler (v2.69)
Tilbakemelding fra Rune: «Trapp ser ut som bygget på eldre design». Rett: Trapp (`trapp`) og Vippe (`vippe`) bruker klassisk modus med dagens travle byggeskjerm (planker, klosser, TAPE/LEDD/TAU/GUMMI og mange knapper), mens broene har den enklere skjermen (R92) og den liggende utgaven (R93) bak ⚙-valget «Byggeskjerm» (`buildux`). Beslutning: **samme nye skall, men klassiske deler**: Trapp, Vippe og andre klassiske byggesteder (inkl. Byggeskole-stedene «trapp» og «vippe», og de klassiske delene av lekerom/stue om de finnes) får samme layout og samme utseende som Rutenett-skjermen, uten at mekanikken (deler, festing, fysikk, koder, brett) endres.
Krav: (1) **Skall:** bak samme valg `buildux` (standard av, til testeren har bekreftet; R92/R93 sier hvordan valget leses) vises for klassiske steder: *stående:* topplinje (←, stedsnavn n/N, stjerner, ⋯), byggeområde ca. 60–65 % av høyden, nederst **delebrettet** (scrollbar rad av deler, store trykkflater ≥ 48 px) over en rad med **festeverktøy som store runde ikoner** (TAPE, LEDD, TAU, GUMMI med korte etiketter), ↶ angre, og én stor PRØV-knapp (blir STOPP; SLOW/PAUSE bare under prøven); *liggende:* samme sidepaneler som i R93 (venstre: ←, ↶, ⋯; høyre: de fire festeverktøyene som en kolonne; PRØV nederst til høyre; delebrettet som en smal skrollbar kolonne eller rad langs nedre kant, slik at byggeområdet beholder full høyde). Budsjett/stjerneplate som i R93. Alt sjeldent (last, KODE/LIM INN/BESTE, NULLSTILL STED/ALLE, SNAP av/på, rotér, zoom-tilpass) i ⋯-menyen; **rotér venstre/høyre og FJERN** vises som små handlinger nær den valgte delen (valgt del får en liten verktøylinje ved siden av seg: ↺ ↻ ✕), ikke som faste knapper nederst. (2) **Festing som kan forstås:** når et festeverktøy er valgt vises en kort, tydelig instruksjon i byggeområdet («Trykk første del» → «Trykk neste del eller underlaget»), den første delen markeres, og en **spøkelseslinje** følger fingeren fra første del mens du velger neste (grønn når festet er lovlig, rød og dempet når for langt eller allerede festet; gjenbruk `addLink`-sjekkene fra `build_logic.js`); trykk på tomt eller samme del avbryter. Lett vibrasjon og lyd når festet tas (finnes: `audio.bhop`/`buzz`). Verktøyvalget viser tydelig hvilket som er aktivt (ikon fylt, ramme). (3) **Valgt del:** trykk velger (ramme), dra flytter (finnes og testes av R70), den lille verktøylinjen (↺ ↻ ✕) vises; to fingre roterer/zoomer som i dag. (4) **Veiledning:** samme «første gang»-hjelp som R93 (en liten hånd viser «trykk første del, så neste»; bort på Ekspert; vises én gang per enhet). (5) **Logg:** `logEv('byggux', …)` med `modus: klassisk`, `orient`, tid til første bro/trapp og antall byggehandlinger. (6) **Test:** ren logikk i node (layoutvalg for klassisk, hvilke handlinger som er faste/i ⋯/nær valgt del, spøkelseslinjens lovlighet), DOM-test i begge formater (valget av: dagens skjerm uendret; valget på: nytt skall i Trapp og Vippe, festing med spøkelseslinje, PRØV/STOPP, ⋯-ark, snuing midt i bygging uten tap), Playwright (iPhone 14 stående og liggende) bilder som du ser selv, og en Playwright-test med ekte berøring (CDP `Input.dispatchTouchEvent`) som bygger trappa ved å plassere klosser og feste med TAPE og kommer i mål i Trapp og Vippe; `npm test`, `npm run boot` og `node tools/walk_route.mjs` for Trapp og Vippe grønne; NYTT-rad i `changes_data.js`.
Ikke med: å gjøre Trapp/Vippe om til Rutenett, endre delefysikk, koder (`TLM1.`) eller brettene, og å fjerne dagens skjerm (det besluttes etter testing). Gjenbruk det som finnes i `buildux_logic.js`/`buildux_view.js`; lag den klassiske varianten som egne funksjoner/moduler (`buildux_classic_*.js`, legg i `files` i `index.html`).
Ferdig når: med «Byggeskjerm» på ser Trapp og Vippe ut som broene (samme topplinje, ⋯, PRØV og paneler) men med delebrett og festeverktøy, festing viser en spøkelseslinje, snuing mister ingenting, dagens skjerm er uendret når valget er av, og alle tester og boot er grønne.

### [x] R94 · Ytelse del 2: teksturer og skygger, 30 fps i alle rom (F3/R85 videreført) (v2.67)
Oppfølging av R85 (`docs/YTELSE.md`). Måling fra iPhone (testrapport v2.56, snitt per rom): kjokken 27, bad 29, verksted 29, barnerom 29 fps; verste bilde i Kjøkken 832 ms ved oppstart; teksturer 91 stk, **52 MB** i Nivå 3 Kjøkken, 50–70 MB i bad, kjøkken og Bygglab (R85 fryste dagens nivå i `ROOM_CAPS`). Kravet: **30 fps i alle rom på iPhone 12 eller nyere**. R85 «ikke gjort»-listen: komprimere/nedskalere teksturer (`look.js`), maurene i Nivå 4 (ca. 21 500 trekanter) kan få samme oppdelingskutt som figuren, skyggekartet (2048, 17 enheter) tegner alt som kaster skygge på nytt, og færre figur-meshes via skinning (stor, ikke med).
Krav: (1) **Teksturer:** mål teksturminne og antall per rom (`perf_rank.cjs`/`docs/YTELSE.md`), og få ned de tre dyreste rommene (Kjøkken, Bad, Bygglab) til maks ca. 30 MB hver uten synlig tap på mobil: nedskaler tekstur-oppløsning etter hvor stor flaten er på skjermen (mipmaps og maks kantlengde 512–1024 der det er nok), del tekstur mellom like flater, bruk mindre fargedybde/ingen alpha der det går, og bytt ut store tekstur-detaljer (korn, relieff) med billigere prosedyre-/vertex-farge der kvaliteten holder; sammenlign skjermbilder før/etter (Playwright, iPhone 14) i de tre rommene og se at de ikke ser dårligere ut. (2) **Skygger:** skyggekartet skal ikke tegne mer enn nødvendig: begrens skyggekastere til de som er innenfor ca. 12–17 enheter fra figuren/kameraet og til de som er store nok til å synes; oppdater skyggen sjeldnere når kameraet og lyset står stille (hvert 2.–4. bilde) uten synlig flimring; lav profil får enda mindre kart. Mål antall skyggekastere og tegnekall i skyggepasset (dokumenter hvordan de telles). (3) **Maurene** (Nivå 4–6, sjefmaur): samme oppdelingskutt som figuren (`herodetail`-prinsippet), uten at formen endres tydelig. (4) **Oppstartshakk:** forvarmingen (`shaderwarm.js`) og lasting skal ikke gi bilder over ca. 300 ms i spillet (verste bilde 832 ms i Kjøkken ved oppstart er trolig forvarming): spre arbeidet over flere bilder bak introen/lastebildet eller forvarm i `requestIdleCallback`. (5) **Måling og tak:** oppdater `docs/YTELSE.md` med før/etter-tall for alle ni nivåer og byggebrettene, skjerp `ROOM_CAPS` i `perf_budget.js` til de nye tallene (+ 8 % margin), og la `test_ytelse.mjs` kreve dem. Testrapporten skal fortsatt vise snitt-fps per rom og oppløsning. (6) `logEv('ytelse', …)`, NYTT-rad i `changes_data.js` («Kjøkken, Bad og Bygglab skal gå jevnere; se snitt per rom i ⚑-rapporten»), `npm test` og `npm run boot` grønne, ingen visuell forringelse i Playwright-bildene (se dem selv).
Ikke med: å fjerne rom, bygge om motoren, endre styring/kamera, eller å skru ned til lav profil som standard.
Ferdig når: de tre dyreste rommene har målbart lavere teksturminne (≥ 30 % ned eller under ca. 30 MB), skyggepasset er billigere, oppstartshakket er borte i målingen, budsjett-testen er grønn, bildene ser like gode ut, og alle tester og boot er grønne. Selve 30 fps bekreftes av testeren på iPhone (merkes «testes på iPhone»).

### [x] R95 · Byggeskole i menyen: valgfri, men anbefalt (L2) (v2.66)
Beslutning fra Rune (`docs/PRIORITERT_BACKLOGG.md` 0c): **Byggeskolen (Bygglab) er valgfri, men anbefalt**: tydelig i menyen og når spilleren første gang møter bygging, ingen tvang eller sperre foran byggebrettene. Bygglab finnes i dag som prøverommet «Bygglab · ny byggeteknikk» i «Velg brett» med 8 steder (`bygglab_logic.js`, `bygglab_view.js`, `levels/bygglab.level.json`), der Rutenett-steder låses opp etter hverandre (`gridstage`, R74; det er en progresjon inne i skolen, ikke foran den).
Krav: (1) **Menyoppføring:** en egen knapp **BYGGESKOLE** på hovedmenyen (start-skjermen), med en liten «ANBEFALT»-merkelapp til spilleren har bestått minst ett sted (da bytter merkelappen til «✓ n/8»); knappen åpner Bygglab direkte i byggeskjermen (som `?level=bygglab`) og viser fremdriften (n av 8 steder). Samme etikett i «Velg brett» (rydd navnet til «Byggeskole» og behold teknisk id `bygglab`). Alt tekstlig på norsk og engelsk i `i18n.js`. Ikke i kinomodus. (2) **Første møte med bygging:** første gang spilleren åpner byggeskjermen i et vanlig byggebrett (`bro`, `trapp`, `vippe`, `kjokkenbro`, lekerom, stue) uten å ha åpnet Byggeskolen, vises ett lite kort («Ny til bygging? Prøv BYGGESKOLE først» med knappene PRØV SKOLEN og HOPP OVER); vises bare én gang per enhet (lagres, i `try/catch`); aldri tvang; Ekspert får ikke kortet. (3) **Stedene:** gå gjennom de 8 stedene og sørg for stigende vanskelighet med én kort, tydelig oppgave hver (R67-oppgavetekst) som lærer det ene: (a) første bro av tre, (b) trekant gir stivhet, (c) stål bærer mer, (d) tau bærer bare strekk, (e) budsjett og stjerner, (f)–(h) kombinasjoner. Behold dagens steder der de passer; flytt/rett oppgavetekster og mål (`labTaskKey`, kapasitet) heller enn å lage nytt, og skriv hva hvert sted lærer i `docs/NIVAER.md` (Byggeskole-seksjon). Sjekk at hvert sted kan løses (kjent løsning i test, deterministisk) og at stjerner og budsjett stemmer. (4) **Ferdig-markering:** når alle 8 er klare vises et lite kort «Byggeskolen er klar» og et merke (bruk belønningssystemet R44/rewards, f.eks. ett nytt merke eller en hatt). (5) **Logg:** `logEv('byggeskole', …)` (åpnet fra meny, første-møte-kort vist/valgt/hoppet over, sted bestått). NYTT-rad i `changes_data.js` med testtrinn. (6) **Test:** ren logikk (anbefalingsmerke, n/8, når kortet skal vises og ikke, lagring), DOM-test av menyen og kortet, Playwright (iPhone 14) av hovedmenyen med BYGGESKOLE og av kortet i et byggebrett, løsbarhetstest for alle 8 steder; `npm test` og `npm run boot` grønne.
Ikke med: å sperre byggebrettene bak skolen, nye materialer eller ny fysikk, og å endre klassisk modus.
Ferdig når: BYGGESKOLE finnes på hovedmenyen med anbefalt-merke og fremdrift, første-møte-kortet vises én gang og kan hoppes over, alle 8 steder har én tydelig oppgave og er løsbare, og alle tester og boot er grønne.

### [x] R93 · Fra tester: Rune · Byggeskjerm i liggende format: sidepaneler som i de gode brobyggerspillene (bygger på R92) (v2.63)
Beslutning fra Rune (referansebilde fra et brobyggerspill, se `docs/BYGGE_UX.md`): byggeskjermen skal ha en **liggende utgave** der byggeområdet får hele skjermhøyden og verktøyene ligger i smale sidepaneler med store ikoner. Bygger på prototypen R92 (`buildux_logic.js`, `buildux_view.js`, valget `buildux` i ⚙ → Spill) og endrer ikke dagens skjerm eller klassisk modus. iPhone lar seg ikke tvinge til liggende, så dette er et layout som slår inn når skjermen er bredere enn høy, pluss en vennlig oppfordring i stående format.
Krav: (1) **Liggende layout** (`window.innerWidth > window.innerHeight`, lytt på `resize`/`orientationchange`; bygget og valgene mistes ikke ved snuing): byggeområdet i midten over hele høyden; **venstre panel** (smalt, ca. 72–88 px): ← tilbake øverst, ↶ angre nederst, ⋯ meny (last, KODE/LIM INN/BESTE, NULLSTILL, zoom-tilpass, rutenett) i midten; **høyre panel**: de tre materialene (TRE, STÅL, TAU) som store ikoner i en kolonne (valgt materiale markert med ramme/glød; materialer som er låst av budsjettet/smulene (R47, `build_budget.js`) vises som dempet med et hengelås-ikon og kan ikke velges, trykk viser kort hvorfor); **store ▶ PRØV** nederst i høyre hjørne (blir ■ STOPP under prøven, med SLOW og PAUSE som små knapper rett over bare under prøven); **budsjettplate** øverst i midten (kostnad/budsjett, stjerner, liten fremdriftslinje). Stedsnavn og n/N vises som en liten etikett under budsjettplaten. Panelene holder minst 48 × 48 px trykkflater, har `env(safe-area-inset-left/right)` så de ikke havner under hakket/Dynamic Island, og dekker ikke ⚑/⚙ (flytt dem hvis de overlapper, f.eks. til ⋯-menyen i denne visningen). (2) **Ikoner uten tekst:** knappene bruker tydelige ikoner (SVG eller tegn) med `aria-label` og kort tekst-tips ved første bruk/langt trykk; materialene viser en liten pris-etikett (tall) og et enkelt styrkeikon. Nybegynner/Medium får en kort etikett-forklaring første gang; Ekspert ingen. (3) **Veiledning:** stiplede linjer langs ankerpunktene (klippekant og dekkhøyde) og tydelig markering av start- og målflagg i byggeområdet; en subtil stiplet «forslag til neste trekant» bare for Nybegynner (ikke Ekspert; kan hoppes over; gjenbruk veiledningen fra R75/`grid_guide_*`). (4) **Stående format:** med `buildux` på vises R92-oppsettet som før, pluss et lite, avvisbart banner øverst «Snu telefonen for mer plass» (vises én gang per økt, lagres ikke permanent, logges). (5) **Logg og mål:** `logEv('byggux', …)` med `orient` (stående/liggende), tid til første bro og antall byggehandlinger, så testrapporten kan sammenligne format. (6) **Test:** ren logikk for layoutvalg (bredde/høyde → format, panelmål, sikre kanter, hvilke knapper som vises når), DOM-test i begge formater (rail-innhold, låste materialer, PRØV/STOPP, ⋯-ark, snuing midt i bygging uten tap), Playwright-bilder (iPhone 14 stående og liggende; også en bredere enhet) som du ser selv, og en Playwright-test med ekte berøring (CDP `Input.dispatchTouchEvent`) i liggende format som bygger en bro ved å dra fra knuter og kommer i mål; `npm test` og `npm run boot` grønne; NYTT-rad i `changes_data.js` med trinn for å teste (snu telefonen i byggeskjermen).
Ikke med: å tvinge hele spillet til liggende, å endre klassisk modus eller dagens skjerm, nye materialer eller fysikk, og kopiering av grafikk fra andre spill (egne ikoner).
Ferdig når: testeren kan snu telefonen i byggeskjermen (med `buildux` på), få sidepaneler og full høyde i liggende, bygge og prøve en bro uten å miste noe ved snuing, og alle tester og boot er grønne.

### [x] R92 · Fra tester: Rune · Byggeskjerm for rutenett: enklere å forstå og styre (PROTOTYPE bak ⚙-valg) (v2.61)
Se `docs/BYGGE_UX.md` (gjennomgang av dagens skjerm, hva Poly Bridge og andre gjør, forslag) og beslutningene i seksjon 0. Mål: byggingen skal være lett å forstå og styre med en finger. Dette er en **rask prototype** som testeren kan slå på og sammenligne, ikke en omskriving av alt: bak `SETTINGS`-valget `buildux` (⚙ → Spill, standard **av**) vises en forenklet byggeskjerm i Rutenett-modus i bro-brettene (`bro`, `kjokkenbro`) og i Bygglab-stedene «bro» og «fagverk». Dagens skjerm er uendret når valget er av (og i klassisk modus).
Krav (prototypen): (1) **Layout:** topplinje med ← (tilbake), stedsnavn med n/N og stjerner, og ⋯ (meny). Byggeområdet fyller ca. 70 % av høyden. Nederst: tre store runde materialvalg (TRE, STÅL, TAU) med pris per enhet og et lite styrkeikon, en angre-knapp (↶) og én stor PRØV-knapp (blir STOPP under prøven, SLOW og PAUSE vises bare da). Kostnads- og stjernelinje (budsjett) rett over materialene. Alt annet (last: Figur/Ball/Bil/Robot, KODE/LIM INN/BESTE, NULLSTILL STED/ALLE, zoom-tilpass, rutenett av/på) flyttes til ⋯-menyen (et lite ark som åpnes nedenfra, store knapper). Ingen MODUS-knapp i prototypen (Rutenett er eneste modus der). (2) **Direkte bygging:** trykk et tomt rutenettpunkt = knute; **dra fra en knute** = trekk en stav med en **spøkelsesstav** som følger fingeren (snapper til nære knuter og rutenettpunkter, viser lengde og pris, grønn når den er lovlig, rød og dempet når den ikke er det, f.eks. for lang); slipp på et punkt/en knute = fest. Dra en knute = flytt den (stavene følger). Trykk en stav eller knute = liten «✕»-boble ved den som sletter den (ingen FJERN-knapp nederst). To fingre = zoom/panorer (som i dag). Dobbelttrykk på tomt = tilpass. (3) **Tilbakemelding:** lett vibrasjon og klikk-lyd når noe festes, og rød glød på stav under belastning (finnes). (4) **Første gang:** en liten hånd-animasjon (to–tre sekunder) viser «dra fra punktet» (kan hoppes over; vises én gang per enhet; følger R75-veiledningen og Nybegynner/Ekspert, bort på Ekspert). (5) **Mål og logg:** `logEv('byggux', …)` for bygging, flytting, sletting, spøkelsesstav-avbrudd og tid til første bro, slik at testrapporten kan sammenligne. Mobil først: alt med knapper/fingre, trykkflater ≥ 48 px, ingen overlapp med ⚑ og ⚙. NYTT-rad i `changes_data.js` med trinn for å teste.
Gjenbruk så mye som mulig av dagens rutenett-kode (`grid_logic.js`, `grid_view.js`, `grid_stage.js`, `grid_guide_*`); lag den nye visningen som egen modul (`buildux_view.js` + ren logikk `buildux_logic.js` for spøkelsesstav, snapping, slette-boble og lovlighet) og legg filene i `files` i `index.html`.
Test: ren logikk i node (snapping til nærmeste knute/punkt, lovlig/ulovlig stav, lengde og pris, slette-treff, flytt knute), DOM-test (valget av: dagens skjerm; valget på: ny skjerm, ⋯-ark, materialvalg, PRØV/STOPP), Playwright med ekte berøring (CDP `Input.dispatchTouchEvent`) som bygger en bro ved å dra fra knuter og kommer i mål, Playwright-bilde (iPhone 14) av begge skjermene før og etter, `npm test` og `npm run boot` grønne.
Ikke med: klassisk modus (røres ikke), nytt fysikkgrunnlag, nye materialer, og å fjerne dagens skjerm (det besluttes etter testing).
Ferdig når: testeren kan slå på `buildux`, bygge en bro fra klippe til klippe ved å dra, prøve den, og se at skjermen har ca. 8 synlige kontroller i stedet for ca. 25–30; alle tester og boot er grønne.


### [x] R91 · Fra tester: Rune · Dekor uten kollisjon: figuren går igjennom glass og andre småting på hyller
Fra testrapport (iPhone, v2.56, Ekspert, Nivå 3 Kjøkken): «Går igjennom glassene på hylla» ved (24.3, 30.4, -28.3), oppe på krydderhylla. Samme type feil som blyantene (R90, ferdig v2.58). Årsak (hypotese, må bekreftes): glass/krukker/småting på hyller er tegnet som dekor (`props.js`, scenefilene i `scenes/*.scene.json`) uten kollisjonsboks i `LEVEL.boxes`.
Krav: (1) **Bekreft og rett glassene:** finn hva «glassene» er (props på hylla i `kjokken`; sjekk også `kjokken2`) og gi dem kollisjon som følger formen (kuleformede/sylinder-bokser eller akse-justerte med liten margin), uten å blokkere ruta (`walk_route`, `npm test`-boten) eller de som skal bæres/dyttes (`dyn`, `carried`). (2) **Revisjon av alle nivåer:** skriv et verktøy (`tools/solid_audit.mjs`) som går gjennom alle `levels/*.level.json`/scener og lister meshes/props som tegnes (`kind` i `props.js`) men som ikke har noen kollisjonsboks innenfor ca. 0,3 enheter fra posisjonen (kandidater: glass, kopper, bøker, leker på hyller, krydder, blomsterpotter, bestikk), og rapporter per nivå; rett de som er store nok til at figuren merker det (høyere enn ca. 0,5 enheter eller bredere enn 0,6), og skriv en kort liste over de bevisst flate eller små (dekor som ikke skal være solid) i `docs/NIVAER.md`. (3) **Valg og ytelse:** `SETTINGS`-valg (⚙ → Admin) for solid dekor, standard på, `logEv`; ikke økt tegnekall; mål simuleringstid. (4) **Test:** i node at figuren stoppes av glassene fra fire sider og at alle ruter fortsatt går (alle nivåer); at revisjonsverktøyet ikke finner nye store ukollidérte props (grenseverdi satt etter målingen); NYTT-rad i `changes_data.js`; `npm test` og `npm run boot` grønne.
Ikke med: dekor som er flatt (flekker, fuger, smuler) eller som ligger høyt over spilleren.
Ferdig når: glassene på kjøkkenhylla er solide, revisjonen viser ingen store props uten kollisjon i noe nivå, ingen rute er blokkert, og alle tester og boot er grønne.
(Ferdig i v2.60.)

### [x] R90 · Fra tester: Rune · Blyanter (og viskelær) på gulvet er ikke solide: figuren går igjennom
Fra testrapport (iPhone, v2.56, Ekspert), to merkinger i Nivå 2 Barnerom: «Går igjennom gul stokk» ved (-5.8, 0, 23.5) og «Går igjennom blyanter. Feil» ved (-1.5, 0.4, 15.4). Testeren melder at han har markert «mange» på dette; flere rapporter ligger usendt i enheten (hendelsene viser «sendfeil nett 0 … Tilbakemeldingen ligger klar»), så flere forekomster kan komme. Årsak ved lesing av koden: `floordetail.js` tegner blyantstumper (`kind 'pencil'`: skaft `G.body`, spiss `G.tip`, grafitt `G.lead`, gul 0xf2c230) og viskelær (`kind 'eraser'`) som ren dekor; bare perlene (`kind 'bead'`) er gjort solide (R37, `beadBoxes` i `floordetail_logic.js`, `setSolid` legger kuleformede bokser i `LEVEL.boxes`, innstilling `tlm.beadsolid`).
Krav: (1) **Solide blyanter og viskelær:** lag samme mekanikk som for perler: blyanter får kollisjon som følger tegningen, og siden fysikkboksene er akse-justerte (`min/max`, `round` for kule), representer hver blyant som en kjede av små kuleformede bokser langs skaftet (inkl. spiss og grafitt, samme mål som tegningen: `L = (1.2 + s.a*0.7)*k`, radius ca. 0,16*k, rotasjon `s.rot`, større når `s.ring`), eller en annen løsning som gir samme resultat uten å dytte på fysikken; viskelær som én eller et par bokser (de er små og nesten kvadratiske: akse-justert boks som dekker rotert form med liten margin er greit). Figuren skal ikke gå gjennom, og skal kunne gå over (hopp, tråkke over små hinder via `stepUp`/R40) og stå på dem; `dyn`/dytting av, kantgrep av som for perler. (2) **Aldri blokkere ruta:** bruk samme regler som for perlene (ikke nær flater på ruta: fot av klatring, kant, trapp, mål; ikke tett på hverandre) og la `floordetail_logic.js` flytte eller droppe blyanter som ville blokkert; `node tools/walk_route.mjs` for alle nivåer og `npm test` (boten) må fortsatt vinne hvert brett. (3) **Valg og ytelse:** `SETTINGS`-valg `pencilsolid` (⚙ → Admin, standard på, som `beadsolid`; logg med `logEv('gulvdetaljer', …)`), telle antall kollisjonsbokser i `docs/YTELSE.md`/`perf_budget.js` (Verksted/Barnerom: ikke økning i tegnekall; fysikkboksene må ikke gi merkbar økt simuleringstid: mål `simuleringstid` som testen allerede skriver). (4) **Test:** i node: at en blyant stopper figuren fra alle fire sider og fra enden/spissen, at figuren kan hoppe over og stå på den, at ruta ikke blokkeres i noe nivå (alle `levels/*.level.json`), og at `pencilsolid` av gir gammel oppførsel; Playwright-bilde (iPhone 14) i Barnerom av figuren som står mot en blyant. (5) NYTT-rad i `changes_data.js` (R83-regelen), `npm test` og `npm run boot` grønne.
Ikke med: å gjøre andre gulvdetaljer solide (smuler, flekker, fuger er flate og skal forbli det), eller å endre mengden detaljer.
Ferdig når: blyanter og viskelær stopper figuren, men kan gås over og stås på, ingen rute blokkeres, simuleringstiden er uendret innenfor måleusikkerheten, og alle tester og boot er grønne.
Ferdig i v2.58.


- [x] R130 · 3D-lab, bygging (trinn 3): bygg fritt i tre dimensjoner med orbit-kamera og lag-glidebryter (deler R129) (v2.121)
- [x] R129 · 3D-bygging, kjerne: 3D-modell og 3D-fysikk for fagverk (`grid3d_logic.js`, `build_phys3.js`, ingen UI) (v2.120)
- [x] R89 · Fra tester: Rune · låst mål får alltid en beskjed, og låsende delmål teller for alle veier (v2.56)
- [x] R88 · Anonym statistikk: hvor stopper spillerne? valgfri, anonym, i grupper, docs/STATISTIKK.md (v2.52)
- [x] R87 · Personvern: PERSONVERN i ⚙ og ⚑, ærlig tekst om lagring/sending, rapport med bare tillatte felt, sletterutine (v2.50)
- [x] R86 · Lagring og fremdrift: trygg lagring, migrering, eksport/import, bekreftelse før sletting, docs/LAGRING.md (v2.49)
- [x] R85 · Ytelse: færre trekanter og mykere Auto-kvalitet, rombudsjett, docs/YTELSE.md (testes på iPhone) (v2.46)
- [x] R84 · Standard vanskelighet er Medium for nye spillere (lagret valg beholdes) (v2.42)
- [x] Fra tester: Rune · R83 «NYTT»-meny: siste endringer med avkryssing og faner, som Rettelser (changes_data.js, changes_logic.js, v2.38)
- [x] Fra tester: Rune · R54 Roligere kamera: følging av som standard (engangs-migrering) og synsfelt etter skjermformat (camcalm_logic.js) (R54, v2.36)
- [x] R82 · Rutenett-bygging i de vanlige byggebrettene (valgfri, MODUS-knappen) (v2.35)
- [x] Fra tester: Rune · Rettelser-menyen: faner Å SJEKKE/SJEKKET, skjul gamle, VIS ALLE (R81, v2.32)
- [x] Fra tester: Rune · «Rettelser»-meny på hovedmenyen: GÅ DIT til brett og sted, avkryssing ✓/✗ (fixes_logic.js, fixes_view.js) (R80, v2.29)
- [x] Fra tester: Rune · Verkstedet: trykkplata er flush med gulvet så figuren ikke går igjennom en hevet plate (plateGeom) (R79, v2.27)
- [x] Fra tester: Rune · fjernet del dukket opp igjen ved PRØV: spøkelset skjules når delelisten er endret (build_ghost.js) (R78, v2.25)
- [x] Fra tester: Rune · versjonsjekk i spillet og «Start ny versjon» (version_check_logic.js, version_check_view.js, SJEKK NÅ i ⚙) (R77, v2.23)
- [x] Fra tester: Rune · veiledning for rutenett-bygging: Så slik-guide, MODUS-hint, husket modus (R75, v2.20)
- [x] Fra tester: Rune · rutenett: kamp og mål, tyngre laster, budsjett og stjerner (R74, v2.19)
- [x] Fra tester: Rune · byggeskjermens oppsett: ⌂ MENY i toppraden, NULLSTILL passer, strammere Bygglab-topp (R76, v2.18)
- [x] Fra tester: Rune · rutenett-bygging: knutepunkter og staver (tre, stål, tau) på koordinatene, ny modus ved siden av den klassiske (grid_logic.js, grid_view.js) (R72, v2.08)
- [x] Fra tester: Rune · rutenett-bygging trinn 2: fagverk-følelse (belastningsfarge, kjøredekk, SLOW/PAUSE, største belastning, eksempelbro) (R73, v2.10)
- [x] Fra tester: Rune · flagget (⚑) tilgjengelig på alle skjermer, rapporten sier hvilken skjerm (R71, v2.06)
- [x] Fra tester: Rune · byggeskjermen: plasserte deler kan flyttes igjen (build.js, build_logic.js, tools/live_buildmove.cjs) (R70, v2.05)
- [x] Kinomodus: skjult UI, kamera-API, fast tid og frø, byggeskjerm og bane per tikk for trailer-opptak (cinema_logic.js, cinema_view.js) (R68, v1.93)
- [x] Fra tester: Rune · vanskelighetsnivå Nybegynner/Medium/Ekspert, Avslutt til meny, merker per brett og nivå (difficulty.js, difficulty_view.js) (R69, v1.92)
- [x] Fra tester: Rune · Bygglab: prøverom som starter i byggemodus med åtte byggesteder (bygglab_logic.js, bygglab_view.js) (R67, v1.86)
- [x] Fra tester: Rune · for mange piler: markørbudsjett og rangering (markers_rank.js) (R66, v1.83)
- [x] Fra tester: Rune · stigende vann i Nivå 4: delmål og veiledning tar hensyn til vannstanden (flood_logic.js, flood_view.js) (R65, v1.82)
- [x] Fra tester: Rune · veiledning når målet er under, bak eller ikke i bildet (guide_logic.js, guide_view.js) (R64, v1.81)
- [x] Nivå 9: Verkstedet (olje/glatte flater, vektgåte, verktøy, byggested, avslutning etter siste nivå) (R63, v1.76)
- [x] Nivå 8: Stuen (sofa, sofabord, TV-benk, bokhylle, skyvedør med trykkplate, delmål, musikk, fortelling) (R62, v1.75)
- [x] Gåteverktøy: trykkplate, dør og bryter (plates_logic.js, plates_view.js) (R60, v1.74)
- [x] Fiende: veps som flyr, patruljerer, varsler og stuper (wasp.js, wasp_view.js) (R61, v1.73)
- [x] Byggefysikk 2: fagverk, trykk mot strekk, materialtabell, gummistrikk og hjelp for ledd som svinger (build_truss.js, build_materials.js) (R49a2, v1.71)
- [x] Byggefysikk 1: bruddgrenser etter statikk og «Tåler X»-måler (build_capacity.js) (R49a1, v1.70)
- [x] Kameraet svinger med høyre tommel: dra fra knapper, kantfelt og toppbånd dreier kameraet (camdrag.js) (R59, v1.67, fra tester: Rune)
- [x] Skuffer lette å skille: åpen eller lukket (drawers.js) (R55, v1.65, fra tester: Rune)
- [x] Levende klatring: henge, gripe og skyve fra med bena (climbfeel.js) (R58, v1.64, fra tester: Rune)
- [x] Skarp tekst i toppbåndet og full NESTE-tekst med knappehint (topband_logic.js, topband_view.js) (R56, v1.63, fra tester: Rune)
- [x] Lysstråler stoppes av faste bokser, lysflekk bare der det er åpent (atmos_logic.js: beamBlockers/rayHitT) (R57, v1.62, fra tester: Rune)
- [x] Dynamisk toppbånd som samler HUD, delmål, NESTE, hint, svar, ℹ og ⚑ (topband_logic.js, topband_view.js) (R53, v1.58, fra tester: Rune)
- [x] Replay/spøkelse, eksport/import av bygg som kode, beste bygg på nett (Supabase), build_replay.js, build_net.js (R50, v1.55)
- [x] Leker som testlast: ball, bil og robot velges i byggeskjermen, build_loads.js (R48, v1.54)
- [x] Kostnad, stjerner og smulebudsjett for bygg, build_budget.js (R47, v1.53)
- [x] Leker som byggematerialer: blyant, linjal, legoklosse, bok, svamp, build_toys.js (R46, v1.52)
- [x] Lesbar svikt i byggeskjermen: spenningsfarge, bruddring og pause, «hvorfor brakk det», build_stress.js (R45, v1.51)
- [x] Zoom i byggeskjermen: +, −, ⤢, dobbelttrykk, finere rutenett ved høy zoom, build_zoom.js (R44, v1.48; fra tester: Rune; må prøves på iPhone)
- [x] Motgiften høyere opp i badet (speilskap, klatrevei, alt-vei) og vann-variant (R42, v1.46)
- [x] Flere kombinasjoner: svamp + vann, håndkle + håndkle, papirhaug, stavhopp-animasjon, combos.js, vault_anim.js (R41, v1.45)
- [x] Finpuss av Prince: kant-shimmy, rulle ved landing, forsiktig gange, tyngre tau, finpuss.js (R39, v1.44; følelsen testes på iPhone)
- [x] Figurens bevegelse: snu med skritt, tråkke over små hindre, nye poser i heng/sving/veggglid, hero_move.js (R40, v1.43; følelsen testes på iPhone)
- [x] Siste shader midt i spillet forvarmes: gjennomsiktige utoningskopier, nye shaderprogram logges med nøkkel (R35b, v1.40; fra tester: Rune; ekte ms-forbedring testes på iPhone)
- [x] Perlene i gulvdetaljene er solide kuler (R37, v1.39; fra tester: Rune)
- [x] Pustelyd av som standard, egen innstilling i Lyd og stemme (R38, v1.38; fra tester)
- [x] Svar fra Claude og tellere for testere (R36, v1.34)
- [x] Færre hakk: forvarm shadere og hold antallet stabilt, shaderwarm.js (R35, v1.33; ekte ms-forbedring testes på iPhone)
- [x] Sprettboksen kaster figuren som står på den: toy_kick.js, uskadd-tid, SETTINGS (R34, v1.30; må prøves på iPhone)
- [x] «Send til Claude» (R33): tilbakemelding direkte fra spillet til Supabase med tester-kode (v1.27)
- [x] Nytt rom: lekerom (nivå 7) med legoknotter, egen fiende, musikk, delmål, verktøy-gåte og byggested (R31, v1.26; må prøves på iPhone)
- [x] Bot som klatrer og bruker verktøy: `tools/bot.mjs` med streng/løs modus, bevist på Kontroll (R32, v1.25)
- [x] Verktøy-løsninger i nivå 4–6: hårgelé-genvei i bad, barnerom og kjøkken, bevist med walk_route (R29, v1.24; må prøves på iPhone)
- [x] Flere byggebrett og byggedeler: vippe og kjøkkenbro, ny del vippe (R30, v1.23; må prøves på iPhone)
- [x] Fallgrenser varslet: landingsmarkør, fallvind og tre landingsklasser (R28, v1.22; markør og vind må bekreftes på iPhone)
- [x] Gulv og overflater: gulvdetaljer for målestokk og matter uten moiré (R13, v1.15; ekte FPS og flimmer i bevegelse må bekreftes på iPhone)
- [x] Byggeskjerm C: bygget flyttes ut i verdenen, to brett (bro og trapp) og vanskelig alternativ vei (R26, v1.14)
- [x] Byggeskjerm B: 2D-fysikk (planker, klosser, tau, tape, vekter) og testfigur (R25, v1.13)
- [x] Ytelse: tekstur- og minnebudsjett for iPhone 8-klassen (R21, v1.11)
- [x] Små stemmer i rommet: levende leker (R18, v1.10)
- [x] Byggeskjerm A: skallet, egen modus, sideriss og snapping (R24, v1.09)
- [x] Delmål (milepæler) i hvert nivå (R23, v1.08)
- [x] Mål-lesbarhet i start: kamerasveip, første delmål og hint-boble (R22, v1.07)
- [x] Fiendevariasjon utover maur: én ny skapning per romtype (v1.06)
- [x] Mykere skygger og lysbaking: rommet skal sitte sammen (v1.05)
- [x] Belønning som varer: stjerner, hatter og et rom å komme tilbake til (v1.04)
- [x] Kart og kompass: aldri tapt i store rom (v1.02)
- [x] Lesbarhet: verdensmarkører under knapper og tydelig hva som kan gripes (v1.00)
- [x] Sjef-maur i siste rom (v0.99)
- [x] Flagg og mål som ser ut som Toy Story-rekvisitter (v0.98)
- [x] Ytelse på eldre telefoner: budsjett og lav profil (v0.96)
- [x] Nivå 4–6 skal føles som nye rom, ikke bare ommøblerte (v0.95)
- [x] Fortelling og målseremoni (v0.92)
- [x] Toy Story-lys og farge (v0.91)
- [x] Nøkkel og lås (Zelda-gåte) (v0.90)
- [x] Figur og bevegelse: siste polering (v0.93)
- [x] Musikk og stemning per rom (v0.84)
- [x] Fiender: flere slag (v0.83)
- [x] Mørkere hjørner og lysstråler (v0.82)
- [x] Leker i barneskala (v0.80)
- [x] Maur (v0.77)
- [x] Smuler å samle (belønning for å utforske) (v0.79)
- [x] Startskjerm (v0.73) · Ryddigere skjerm (v0.75) · Grafikk: korn, skygger, anisotropi (v0.76)
