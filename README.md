# PoopyWorld

Een privé 2D-pixelart-RPG met een eigen Hub, gemaakt voor twee spelers.

## Stand van zaken

| Mijlpaal | Wat | Status |
| --- | --- | --- |
| 1 | Rondlopen in de tuin: lopen, botsingen, camera, dingen bekijken (met echte pixelart), karaktermaker, dag en nacht | Gebouwd en getest in de browser |
| 2 | Inloggen voor twee spelers, elkaar live zien bewegen, stickers | Nog niet begonnen |
| 3 | Villa binnen, Kroki's plekje, Gilly op bezoek | Woonkamer met keuken, Kroki (groen-gele parkiet), en Gilly, Yara en Ben op bezoek gebouwd en getest |
| 4 | Samen inrichten (bouwen en decoreren) | Inrichten van de woonkamer gebouwd (slepen, draaien, toevoegen, weghalen, ongedaan maken; lokaal bewaard). Samen tegelijk komt met accounts |
| 5 | Stukje wereld richting Heartwood | Heartwood Village gebouwd: plein met fontein, PUCK, café, winkel, post, museum, viswinkel, marktkraam, prikbord, 6 dorpelingen; via het tuinhek |
| 6 | Hub v0: dashboard, check-in, vraag van de dag, brieven | Begroeting, check-in, vraag van de dag en geschiedenis gebouwd (lokaal); brieven nog niet |

De pixelart komt uit LPC Revised (gratis te gebruiken met naamsvermelding, zie `CREDITS.md`).
Bij de eerste start maak je je eigen poppetje (naam + uiterlijk); met **C** pas je het later aan.
Het poppetje wordt nu nog alleen in deze browser bewaard; met accounts (mijlpaal 2) gaat het naar de gedeelde opslag.

Pixelart opnieuw klaarzetten: `python3 tools/build_assets.py /pad/naar/LPC` en `python3 tools/build_characters.py /pad/naar/LPC`

## Samen spelen (twee apparaten)
- Knop **Samen spelen** rechtsboven (of Esc → Samen spelen). Eén maakt een code (bijv. KROKI-42), de ander kiest "Code invoeren".
- Directe verbinding tussen de twee apparaten (WebRTC via PeerJS). De gratis PeerJS-server is alleen nodig om elkaar te vinden; geen accounts.
- Je ziet elkaar lopen in dezelfde plek, met naam, stickers (1-6) en berichtjes (T). Via het menu kun je naar de ander toe springen.
- Gedeeld: de muntjes (één pot), de inrichting van de villa, de bowlingbaan en het bowlingrecord.
- Uitdagen: bowlen om de beurt op één baan, of tegelijk Bitterbal Rush, de PUCK-partyspellen, surfen of penalty's (hoogste score wint).
- Test lokaal: `node` met het pakket `peer` op poort 9000 en de game openen met `?peer=127.0.0.1:9000`.

## Muntjes verdienen
- PUCK-partyspellen, Bitterbal Rush, penalty's en surfen betalen nu uit (hoe beter, hoe meer).
- Vissen: 20 per vangst. Schildpadjes in Bali: 60.
- PUCK-tickets kun je bij de prijzenbalie inwisselen (1 ticket = 5 muntjes).
- Bijbaantje in Café Heartwood: 45 seconden bestellingen serveren met 1/2/3, met fooi voor snelheid.
- Plus wat er al was: dagbonus, briefjes, mijlpalen, de kist, krasloten en Henk.

## De bowlingbaan
- Luik in de woonkamer van de villa → De Kelder. Aannemer Bert bouwt er een bowlingbaan voor ● 4000.
- Daarna: echte bowling met 10 frames (richten, effect, kracht). Je verdient muntjes per potje en je record wordt bijgehouden.

## Intro

De eerste keer dat het spel start, speelt er een korte animatie als een prentenboek: sterren, een meisje uit Paraty en een jongen uit Nederland op twee eilandjes, een vliegtuigje dat een lijn tussen ze trekt, twee hartjes die elkaar vinden, en dan groeit er een klein wereldje met de villa, bomen, de vijver, Kroki, Simba, een geit, het schildpadje en Buurman Mol. Overslaan met Enter. Terugkijken kan via "Intro bekijken" op het titelscherm (of met `?intro` achter de link).

## Winkels in Heartwood

Alle winkels zijn nu binnen te bezoeken:
- **Café Heartwood** (Barista Noor): koffie, appeltaart, bitterballen, açaí; ga aan een tafeltje zitten.
- **Algemene Winkel** (Meneer Kok): snoep, zaadjes en krasloten (met een kleine kans op 500 muntjes).
- **Postkantoor** (Postbode Wim): stuur een kaartje naar Gilly, Yara, Ben, Bram, Buurman Mol of Saar. De volgende dag ligt hun antwoord in de brievenbus.
- **Museum** (Conservator Mies): vitrines met wat jullie vonden: vissen, de amuletten, Bali, Brazilië.
- **Hengel & Haak** (Visboer Henk): laat je vangsten zien, 50 muntjes per nieuwe soort.

## 19 december: haar verjaardag

- Het titelscherm feliciteert haar, er zweven ballonnen en er speelt Happy Birthday. In de weken ervoor telt het af ("nog 5 nachtjes slapen").
- In de tuin hangen ballonnen en een spandoek. In de brievenbus ligt een verjaardagsbrief met de eerste aanwijzing.
- Een speurtocht langs de winkels: het café (een gouden kroontje, dat ze de hele dag op heeft), het postkantoor (een pakket uit Brazilië van Gilly), het museum (een vitrine "De Jarige") en Hengel & Haak (een flessenpost).
- Thuis in de woonkamer: SURPRISE! Iedereen is er. Kaarsjes uitblazen (zo snel mogelijk op E drukken), een groepsfoto voor Ons Boek en een laatste brief.
- Daarna staan ballonnen, een cadeaustapel en de taart in de bouwcatalogus.
- Testen: zet `?date=2026-12-19` achter de link.

## Dagelijkse briefjes

Elke dag zit er een nieuw briefje van je lief in de brievenbus bij de villa (60 in totaal, één per dag). Als er post is, zweeft er een envelopje boven de brievenbus. Alle gelezen briefjes staan terug te lezen in Ons Boek, op de pagina Briefjes. Ondertekend met de tweede naam uit "Belangrijke datums" in de Hub.

## Bouwmodus (zoals de Sims)

Druk binnen op **B**. De camera zoomt uit zodat je de hele kamer ziet.
- **Kopen**: een catalogus met categorieën (zitten, slapen, tafels, kasten, licht, keuken, badkamer, planten, decoratie, aan de muur, vloerkleden) en prijzen in muntjes. Een spookversie laat groen of rood zien of iets past. Klik om neer te zetten, Shift+klik om meer te plaatsen, R om te draaien.
- Klik op een meubel om het te slepen, te draaien, een **kleur** te geven of te **verkopen** (je krijgt het geld terug). Ctrl+Z maakt ongedaan.
- **Muren & vloeren**: per kamer behang (o.a. strepen, bloemetjes, lambrisering, baksteen, tegeltjes, sterrenhemel, jungle, schildpadjes) en vloeren (hout, visgraat, mozaïek, ruiten, tapijt).
- **Sfeer**: elke kamer krijgt 0 tot 5 sterren, afhankelijk van wat erin staat.
- **Muntjes**: je begint met 2500. Erbij krijg je ze via een dagelijkse bonus, het briefje van de dag, elke behaalde mijlpaal en de schatkist (die je kunt kopen).
- **Boven**: via de trap in de woonkamer ga je naar de slaapkamer en de badkamer, ook helemaal zelf in te richten.
- **Meubels doen iets**: zitten op banken, slapen in bed, tv kijken, in bad, koken, lezen, de grammofoon, het aquarium met schildpadje. Spiegels en de kledingkast openen het poppetje-scherm.

## Internaat Hollowmere

Hollowmere is nu een oud internaat met een Egyptisch geheim (eigen verhaal, in de sfeer van een spannende jeugdserie):
- Bewoners: Saar (weet alles van Egypte), Daan (eet altijd en is bang in het donker), Lotte (filmt alles voor haar kanaal), Ravi (bouwt gadgets), huismoeder Mevrouw Zon, en Grauw de strenge conciërge. Wat ze zeggen verandert per hoofdstuk.
- **De Club van het Oog**: bij je eerste bezoek word je lid. Je legt een eed af en bedenkt een geheim wachtwoord, dat later op de zolder bij de geheime vergadering wordt gevraagd.
- De vier zegels zijn nu gouden **amuletten**: scarabee, Oog, kat en ibis. Odile Hollow is nu egyptologe en sterrenkundige.
- Hoofdstuk 2 speelt **na tienen**: de bel gaat, iedereen moet naar bed en Grauw loopt zijn ronde.
- **Hiërogliefen-puzzel**: Saar geeft je een ontcijferaar (staat in Ons Boek). Ontcijfer de cartouche in de hal voor muntjes en Egyptische meubels in je bouwcatalogus. Na de finale komen er nog meer bij.
- Decor: sarcofaag, kattenbeeld, kruiken, obelisken en een sfinx in de tuin, fakkels, papyrusrollen.

## Afronding: titelscherm, geluid, feest

- **Titelscherm**: een levend landschap dat voorbij schuift (molen, Hollowmere op de heuvel), je eigen poppetje loopt met Simba mee, af en toe komt er een geit, Buurman Mol of een meeuw langs. Volgt de echte tijd (dag, avondrood, nacht met sterren en vallende sterren), het seizoen en het weer. Menu: verder spelen (waar je de vorige keer was), Ons Boek, poppetje aanpassen, geluid. Laat ook zien hoeveel procent van de wereld ontdekt is en hoeveel dagen jullie samen zijn.
- **Muziek en geluid**: alles wordt live gemaakt in de browser (geen bestanden). Elk gebied heeft een eigen liedje (thuis, PUCK, de feestspelletjes, Hollowmere met speeldoos, de donkere kelders en tunnels, de tikkende klokkentoren, Bali met gamelan-bellen, Brazilië in bossanova, de sneeuwbol, het vliegtuig, de Sterrenkamer en het feest). Effecten: voetstappen per ondergrond (gras, zand, sneeuw, hout), praatgeluidjes bij tekst, deuren, fanfare, stickers. **N** zet geluid aan of uit.
- **Animaties**: cirkelovergang tussen plekken, naamkaartje als je ergens aankomt, stofwolkjes bij het lopen, tekst die zichzelf typt, sterretjes bij een banner, een E-hint die opspringt.
- **Pauzemenu** (**Esc**): verder, kaart, boek, hub, geluid, terug naar het titelscherm, met alle toetsen op een rij.
- **Telefoon**: joystick links, actieknop en menuknop rechts (alleen op touchscreens).
- **Wereld ontdekt**: een checklist in Ons Boek met een percentage.
- **Het Grote Feest**: als alles gedaan is (Hollowmere opgelost, Bram geholpen, schildpadjes naar zee, de familiefoto, alle stempels in Paraty) zit er een uitnodiging in de brievenbus. Het feest is 's nachts in de tuin: lampjesslingers, een taart, en iedereen is er (Gilly, Yara, Ben, Bram, Odile, Grauw, Buurman Mol, Simba). Bij de taart volgt de toost, vuurwerk, een rondje van Kroki boven de tuin en de aftiteling. De slingers blijven daarna hangen.

## PUCK Arcade

In Heartwood Village kun je PUCK binnengaan. De rode kast speelt **Bitterbal Rush**: 45 seconden bitterballen vangen tegen Femke, Ricardo en Lotte (elk met eigen snelheid en tactiek). Goud = 3 punten, mosterd = even duizelig. Je verdient tickets en een record. De andere kasten komen later.

## Het mysterie van Hollowmere (hoofdstuk 1)

In de brievenbus bij de villa ligt een oude brief. Daarna gaat het pad aan de oostkant van de onderste straat in Heartwood open, naar het spookachtige landhuis Hollowmere. Binnen: dagboekbladzijden, een kist die je op een drukplaat duwt om het ijzeren hek te openen, een boekenkast die opzij schuift, en het eerste zegel (het Wolfzegel). Wordt vervolgd: De Lantaarnkring.

## Hollowmere, hoofdstuk 3 en 4: De Klokkentoren, De Tunnels en de Sterrenkamer

Na het tweede zegel opent de staande klok in de hal een geheime trap naar de **zolder**: stoflakens, maanlicht en
drie grammofoonplaten van Odile (eentje ligt onder een laken). De platen samen verklappen de tijd die de
**klokkentoren** moet aangeven (pas op: de klok loopt vijf minuten voor). Zet de wijzers met de twee hendels,
trek aan het touw, en het **kattenzegel** valt uit de klok. Daarna komt brief 4: de oude **put** achter het landhuis
leidt naar donkere **tunnels** waar de Lantaarnkring patrouilleert. Los het raadsel bij de deur op, vind het
**hertenzegel**, en breng alle vier de zegels naar de **Sterrenkamer**. Daar verschijnt Odile, komt Grauw
eindelijk tot inkeer, en gaat het plafond open: er wordt een ster naar jullie vernoemd (de twee namen uit
"Belangrijke datums" in de Hub). Daarna staat er een telescoop in de tuin van de villa om jullie ster te bekijken.

## Hollowmere, hoofdstuk 2: De Lantaarnkring

Na het eerste zegel komt er een tweede brief van O. H. In het landhuis loopt nu **huisbewaarder Grauw** zijn ronde
met een lantaarn: kom je in zijn lichtbundel, dan word je eruit gegooid. Sluip naar het blauwe sterrenkleed in de
studeerkamer: daaronder zit een luik naar de **kelder**. Daar is het pikdonker, op je eigen lantaarn na. Draai de
spiegels zo dat de lichtstraal van de vuurschaal de maan op de stenen deur raakt, en vind het **uilenzegel**.
Wordt vervolgd: De Klokkentoren.

## Bali

In de onderste straat van Heartwood staat een bushalte naar het vliegveld. Na een korte vlucht over de kaart kom je op Bali:
een strand met palmen, parasols en vissersbootjes, een steiger om te vissen, **Casa Umalas** (met zwembad en een
gespleten poort van lavasteen) en **Warung Bitterbal** van Bram uit Zaandam. Zijn quest: een aap heeft zijn mosterdpot,
frituurmandje en geheime receptkaart gestolen. Vind ze alle drie en hij maakt de Bitterbal Sambal Special.
Dag en nacht volgen op Bali de echte Bali-tijd (een paar uur later dan thuis). Met de taxi vlieg je weer naar huis.

### Meer Bali

- **Casa Umalas van binnen** (E bij de deur): hemelbed met klamboe (middagdutje), een mug die je kunt doodslaan,
  een gekko die "tokèh" roept, rattan bank, keuken, en een **herinneringsmuur** waar jullie zelf Bali-herinneringen opschrijven.
- **Het aapje**: kom te dichtbij en hij valt aan. Rennen! Het spel telt hoe vaak je het overleefd hebt.
- **Schildpadden**: een zeeschildpad op het strand, schildpadden die in zee zwemmen, en een **schildpaddenopvang**
  waar jullie babyschildpadjes naar zee helpen (met teller).
- **Dolfijnen** springen voor de kust (loop de steiger op).
- **Kokosnoten**: schud aan de palmen op het strand.
- **Surf Bali** (E bij de surfplanken): spring over rotsen en kwallen, pak schelpjes, geef schildpadden een high five.

Thuis woont er nu ook een **schildpadje bij de vijver**. De eerste keer mag je hem een naam geven.

## Brazilië (Copacabana)

Vanaf de bushalte in Heartwood kun je nu kiezen: Bali of Brazilië. In Rio:

- de zwart-witte golvende boulevard, kleurrijke flats, de Suikerbroodberg met kabelbaantje;
- een kiosk (kokoswater, pão de queijo, brigadeiros, en absoluut geen caipirinha met aardbei), een açaí-kraampje en Posto 5;
- toekans in de palmen, ara's die overvliegen, zeeschildpadden in zee;
- **Gilly** (in het geel), **Yara** en **Ben** (slaapt onder zijn parasol);
- **Pênaltis tegen Yara**: vijf penalty's schieten (mikken en kracht) en vijf keer keepen (A/W/D);
- quest **A Família na Praia**: maak Ben wakker met kokoswater, speel tegen Yara, en Gilly maakt een familiefoto
  bij Posto 5. Die foto hangt daarna echt aan de muur in jullie woonkamer.

Dag en nacht volgen daar de Rio-tijd. Op het strand: een Biscoito Globo-verkoper ("Olha o Mate!"), footvolley,
strandgangers, cangas, een zandkasteel, meeuwen, golven en straatlantaarns langs de boulevard.

### Paraty

Bij de taxi in Rio gaat ook een bus naar **Paraty**, het koloniale stadje waar de familie vandaan komt:
keienstraatjes, witte huisjes met gekleurde deuren, de witte kerk van Santa Rita aan het water, schoeners en kano's
in de baai, de Serra do Mar erachter. Bij **vloed** (een echte getijdencyclus) loopt de zee de straten in.

Stempelkaart: bezoek de kerk, glij van de **Cachoeira do Tobogã** (natuurlijke waterglijbaan), maak een
**boottocht** met Seu Zé (dolfijnen en een schildpad onderweg) en zoek de **groene parkietjes** in de boom op het
plein. Verder: Dona Lurdes met cocada en paçoca, kolibries bij de bloemen, en wat locals.

## Thuis

- **Buurman Mol** loopt rond jullie huis (met brilletje en groen vestje).
- **Simba**, de zwarte kat, struint door de tuin. In de woonkamer staat een **sneeuwbol**: schud hem en je staat in
  Simba's sneeuwtuin, waar hij in de sneeuwhopen duikt. Je kunt er ook een sneeuwpop bouwen.
- Van december tot en met februari sneeuwt het in de tuin.
- **Kalaboka**: Gilly zegt het vaak, en een oude schoolvriendin in Heartwood noemt je nog steeds zo.
- Op Bali staat nu een **kotsmonument**. Wij noemen geen namen.

## PUCK: vier partyspellen

Alle vier de kasten in PUCK werken nu, steeds jij tegen Femke, Ricardo en Lotte:

- **Bitterbal Rush**: vang vallende bitterballen (goud = 3, mosterd = duizelig).
- **Geitenchaos**: geiten rennen van je weg; drijf ze je eigen hok in. Stelen mag.
- **Gladde Paniek**: spiegelglad, smeltend ijs; duw de anderen het water in. Drie rondes.
- **Aardbeien Ontsnapping**: pak M&M's terwijl boze aardbeien op je jagen.

Je verdient tickets en de beste score per spel wordt bewaard. Bij de **prijzenbalie** ruil je tickets in voor
een pluche geitje, een pluche schildpad, een aardbei-dartbord, de Gouden Bitterbal-trofee en zelfs een eigen
PUCK-kast. Alles komt thuis in de woonkamer te staan; op de eigen kast speel je alle vier de spellen vanuit huis.

## De wereld leeft

- **Seizoenen** volgen de echte kalender: vallende bladeren en warme bomen in de herfst, sneeuw in de winter,
  bloesem in de lente.
- **Echt weer**: als het in Amsterdam regent, mist, onweert of sneeuwt, gebeurt dat ook in de tuin, in Heartwood
  en bij Hollowmere (via Open-Meteo; zonder internet blijft het gewoon droog).
- **Feestdagen**: Sinterklaas (schoen zetten bij de open haard, de volgende dag een chocoladeletter; pepernoten
  zoeken in Heartwood), Kerst (boom met cadeautjes, op 25 december mogen ze open; lichtjes aan de villa; kerstboom
  op het plein), Oud & Nieuw (vuurwerk), Valentijn (hartjes en rozen).
- **Jullie eigen dagen**: vul in de Hub de verjaardagen en "samen sinds" in. Op een verjaardag hangen er ballonnen
  en een spandoek, staat er taart met kaarsjes in de woonkamer en feliciteert iedereen je. Op jullie jubileum:
  "X jaar samen!", hartjes en rozen.
- **Ons Boek** (J): een plakboek dat zichzelf vult met alles wat jullie doen: dagen samen, de zegels, Bali-stats,
  de herinneringen van de muur, de familiefoto, Paraty-stempels, PUCK-records, feestdagen, en een pagina voor jullie
  volgende echte avontuur.

## Kaart

Met **M** open je de wereldkaart: waar je bent, wat je volgende doel is (met een uitroepteken op de kaart)
en snel reizen naar plekken die je al kent. Klik op een plek, of kies met pijltjes en druk Enter.

## Besturing

- Lopen: WASD of pijltjestoetsen
- Bekijken / verder: E, spatie of Enter
- Tekst sluiten: Esc
- Inrichten (binnen): B, dan meubels slepen met de muis; R draaien, Delete weghalen, Ctrl+Z ongedaan
- Kaart: M
- Hub openen: H (of de knop linksboven)
- Poppetje aanpassen: C
- Vissen: E bij de vijver, wachten op beet, E als het streepje in het groen is
- Stickers boven je hoofd: 1 hartje, 2 lachen, 3 kusje, 4 middelvinger, 5 drolletje, 6 muziek

## Techniek

- TypeScript + [Phaser 3](https://phaser.io) voor het spel, gebouwd met Vite.
- Inhoud (wat waar staat, alle teksten) staat los van de code in `src/content/`.

```
npm install
npm run dev           # lokaal spelen
npm run build         # versie voor hosting (map dist/)
npm run build:single  # alles in één HTML-bestand (map dist-single/)
```
