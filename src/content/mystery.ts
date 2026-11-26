/**
 * Internaat Hollowmere: Het Geheim van de Gouden Scarabee. An original boarding-house mystery
 * with an Egyptian secret, a secret club, a strict caretaker and a curfew.
 * Progress is saved in this browser.
 */
export type MysterySave = {
  letter: boolean; plateHint: boolean; shelfOpen: boolean; seal1: boolean; pages: number[];
  letter2?: boolean; trapdoor?: boolean; seal2?: boolean; caught?: number;
  clockOpen?: boolean; records?: string[]; seal3?: boolean; letter4?: boolean; rope?: boolean; riddle?: boolean; seal4?: boolean; finale?: boolean; tunnelCaught?: number;
  club?: boolean; password?: string; decoder?: boolean; hiero?: boolean; meeting?: boolean; scrolls?: number[];
};

const K = 'poopyworld.mystery.v1';
export function loadMystery(): MysterySave {
  try { return { letter: false, plateHint: false, shelfOpen: false, seal1: false, pages: [], ...JSON.parse(localStorage.getItem(K) ?? '{}') }; }
  catch { return { letter: false, plateHint: false, shelfOpen: false, seal1: false, pages: [] }; }
}
export function saveMystery(m: MysterySave) {
  try { localStorage.setItem(K, JSON.stringify(m)); } catch { /* fine */ }
}

/** The four amulets, in the order you find them. */
export const AMULETS = [
  { id: 'scarab', name: 'Scarabee', tex: 'eg-seal-scarab' },
  { id: 'eye', name: 'Oog', tex: 'hm-seal-owl' },
  { id: 'cat', name: 'Kat', tex: 'hm-seal-cat' },
  { id: 'ibis', name: 'Ibis', tex: 'hm-seal-stag' },
];

export const LETTER = [
  'Er zit een brief in de brievenbus. Het papier is vergeeld, er staat een gouden mestkevertje op het zegel.',
  '"Aan de bewoners van het huis bij het meer. Mijn naam is Odile Hollow. Lang geleden stichtte ik Internaat Hollowmere, het oude huis op de heuvel."',
  '"In 1922 kwam ik terug van een opgraving in Egypte, met vier gouden amuletten en een geheim. Ik heb ze verstopt, in en onder mijn huis."',
  '"De jongens en meisjes van het internaat kunnen jullie helpen. Kom naar de heuvel, voorbij Heartwood. Het pad begint aan het eind van de onderste straat."',
  '"P.S. Neem elkaar mee. Sommige deuren gaan alleen open voor twee." — O. H.',
];

export const PAGES = [
  {
    who: 'Papyrusrol 1',
    lines: ['"Luxor, 3 maart 1922. In de tombe vonden we geen goud, maar een sterrenkaart. Eén ster erop ken ik niet."', '"De Egyptenaren tekenden hem tussen de Kat en de Ibis. Ik ga hem zoeken, wat de anderen ook zeggen." — Odile Hollow'],
  },
  {
    who: 'Papyrusrol 2',
    lines: ['"Hollowmere, 12 maart 1925. De Lantaarnkring wil dat ik stop. Waarom zijn ze zo bang?"', '"De eerste amulet, de gouden scarabee, heb ik verstopt waar alleen een sterrenkijker zou zoeken."'],
  },
];

export const SEAL_FOUND = [
  'Achter de boekenkast ligt een gouden amulet: een scarabee die een rode zon omhoog duwt. Hij voelt warm aan, alsof hij in de zon heeft gelegen.',
  'Ernaast ligt een briefje: "De eerste van vier. De scarabee duwt elke ochtend de zon omhoog. Breng ze samen naar het licht. Vertrouw de Lantaarnkring niet." — O. H.',
];

// ================================================================ the boarding house and the club

export const HOUSEMOTHER = {
  name: 'Mevrouw Zon',
  first: [
    '"Welkom op Internaat Hollowmere, lieverd! Ik ben Mevrouw Zon, de huismoeder."',
    '"Er wonen hier vier leerlingen. Lief, maar ze zijn altijd ergens mee bezig. Fluisteren, sluipen, rare tekens op de muren..."',
    '"Er zijn stroopwafels in de keuken. En om tien uur is het bedtijd. Meneer Grauw is daar heel streng in."',
  ],
  later: [
    ['"Nog een stroopwafel? Je ziet er moe uit. Al dat sluipen \'s nachts, denk ik."', '"...Ik zeg niks. Ik weet niks."'],
    ['"Meneer Grauw was vanochtend in een slecht humeur. Nog slechter dan normaal, bedoel ik."'],
    ['"Ik vond zand op de trap. Echt woestijnzand. Weet jij daar iets van?"'],
    ['"Vroeger woonde hier een mevrouw die alles over Egypte wist. Ze zeggen dat ze nog steeds door de gangen loopt. Onzin natuurlijk." Ze kijkt wel even achterom.'],
  ],
  done: ['"Het is hier zoveel lichter sinds jullie er zijn. Echt waar. Zelfs Grauw fluit soms."'],
};

/** The four residents. `stage` is how far the mystery is: 0 before the first amulet ... 5 after the finale. */
export const RESIDENTS: Array<{ id: string; name: string; lines: string[][] }> = [
  { id: 'saar', name: 'Saar', lines: [
    ['"Jij hebt ook zo\'n brief gekregen, hè? Met het scarabeezegel? Ik zag het meteen aan je gezicht."', '"Ik lees alles over Egypte. Hiërogliefen, farao\'s, de sterren. Dit huis zit er vol mee, als je goed kijkt."'],
    ['"De scarabee! Echt goud! Weet je wat dat betekent? De Egyptenaren dachten dat een scarabee elke ochtend de zon omhoog duwde."', '"Odile koos niet zomaar die vier dieren. Er zit een systeem achter."'],
    ['"Het Oog. Dat staat voor bescherming en heel zijn. Odile beschermde iets. Of iemand."'],
    ['"Een kat, natuurlijk! Katten waren heilig in Egypte. Wie een kat iets aandeed, had een groot probleem."', '"Jij lijkt me trouwens iemand die van katten houdt."'],
    ['"De ibis is de vogel van de schrijvers en de sterrenkijkers. De laatste amulet. Het einde is dichtbij, ik voel het."'],
    ['"We hebben het gedaan. De Club van het Oog heeft het geheim van Hollowmere opgelost."', '"Ik ga er een boek over schrijven. Jij wordt hoofdstuk één."'],
  ] },
  { id: 'daan', name: 'Daan', lines: [
    ['"Hoi! Wil je een boterham met hagelslag? Nee? Meer voor mij."', '"Dit huis is eng \'s nachts. Ik hoorde gisteren iets kraken. Ik heb onder mijn dekbed geslapen. Met mijn hoofd eronder."'],
    ['"Gefeliciteerd met je gouden kever. Mag ik hem vasthouden? Ik beloof dat ik hem niet opeet."'],
    ['"Ik ga NIET mee naar de kelder. Ik ben niet bang, ik ben gewoon... heel erg voorzichtig."'],
    ['"Een kat-amulet! Ik ben allergisch voor katten. Ook voor gouden katten? Ik nies al. Hatsjoe."'],
    ['"Tunnels. Onder de heuvel. In het donker. Met mensen met lantaarns. Ik blijf hier, bij de stroopwafels. Iemand moet ze bewaken."'],
    ['"Ik wist het de hele tijd. Echt. Ik was gewoon... de stroopwafels aan het bewaken. Belangrijke taak."'],
  ] },
  { id: 'lotte', name: 'Lotte', lines: [
    ['"Wacht, sta stil, je staat perfect in het licht. *klik* Die gaat op mijn kanaal."', '"Ik film alles in dit huis. Vorige week zag ik een schaduw op de gang. Niemand gelooft me. Twaalf views."'],
    ['"Een gouden scarabee?! Dat is zó esthetisch. Mag ik een foto? Hou hem bij je gezicht. Ja. Iconisch."'],
    ['"Ik heb Grauw gefilmd terwijl hij zijn ronde liep. Hij praat tegen zijn lantaarn. Echt waar. Ik heb het bewijs."'],
    ['"Ik heb die klokkentoren van buiten gefilmd. Om middernacht brandt daar licht. Dit wordt mijn beste video ooit."'],
    ['"Als jullie de tunnels in gaan, neem dan dit mee. *Ze geeft je niks.* Oké, ik had niks. Maar het gebaar telt."'],
    ['"De video van het sterrenplafond heeft al een miljoen views. Grapje. Achtendertig. Maar wel een miljoen in mijn hart."'],
  ] },
  { id: 'ravi', name: 'Ravi', lines: [
    ['"Hé. Ik ben Ravi. Ik bouw dingen. Deze zaklamp heb ik zelf gemaakt. Hij doet het soms."', '"Er zit iets raars in de muren van dit huis. Holle plekken. Mijn meter piept overal."'],
    ['"Als je een gang achter een boekenkast vindt, wil ik dat weten. Wetenschappelijk gezien."'],
    ['"Die stenen deur in de kelder werkt met licht en spiegels. Gaaf ontwerp. Dat Odile was echt slim."'],
    ['"Een klok die vijf minuten voorloopt, al honderd jaar? Dat is geen fout. Dat is een sleutel."'],
    ['"Ik heb de patronen van de Lantaarnkring uitgerekend. Ze lopen rondjes. Altijd dezelfde rondjes. Wacht tot ze zich omdraaien."'],
    ['"Ik ga een telescoop bouwen. Een hele grote. Dan kunnen we jullie ster nog beter zien."'],
  ] },
];

export const CLUB = {
  invite: [
    'Saar trekt je mee achter een gordijn. Daan, Lotte en Ravi staan er al.',
    'Saar: "Wij zijn De Club van het Oog. We zoeken uit wat Odile Hollow hier verstopt heeft. Niemand mag het weten. Vooral Grauw niet."',
    'Saar: "Jij hebt haar brief. Dus jij hoort erbij. Als je wilt."',
  ],
  oathQ: 'Zweer je dat je het geheim van Hollowmere bewaart, wat er ook gebeurt?',
  oath: ['Ik zweer het', 'Ik zweer het (met mijn vingers gekruist)'],
  oathAnswer: [
    ['Saar knikt plechtig. Daan klapt. Lotte filmt het.'],
    ['Ravi: "Ik zag dat." Saar: "Telt niet. Vingers kruisen is pas sinds 1987 geldig." Daan: "Echt?" Saar: "Nee."', 'Ze laten je toch toe. Iedereen kruist wel eens zijn vingers.'],
  ],
  passQ: 'Elke club heeft een geheim wachtwoord. Bedenk er een:',
  passDone: (pw: string) => [`Saar fluistert: "${pw}." Ze knikt. "Goed wachtwoord. Onthoud het. Je hebt het nog nodig."`, 'Daan: "Wat was het ook alweer?" Iedereen: "DAAN."', 'Het teken van de club: twee keer tikken onder je oog. Zo weet je wie erbij hoort.'],
  decoder: ['Saar geeft je een kaartje met tekentjes erop. "Een hiërogliefen-ontcijferaar. Zelf gemaakt."', '"Ergens in de hal staat een inscriptie die nog niemand kon lezen. Misschien jij wel." (Hij zit nu in Ons Boek.)'],
  meetingQ: 'Wat is het wachtwoord van de club?',
  meetingRight: ['Saar: "Correct. Welkom op de geheime vergadering van De Club van het Oog."', 'Ravi: "Agendapunt één: de klokkentoren." Daan: "Agendapunt twee: snacks."', 'Saar: "De klok hierboven is de sleutel. Speel de platen af op de grammofoon. Odile heeft haar stem opgenomen."'],
  meetingWrong: (pw: string) => [`Daan: "Fout! Het was '${pw}'. Je hebt het zelf bedacht."`, 'Saar: "Hij heeft gelijk. Voor één keer." Je mag toch blijven.', 'Saar: "De klok hierboven is de sleutel. Speel de platen af op de grammofoon."'],
};

export const HIERO = {
  word: 'SAMEN',
  look: ['Een stenen paneel met een cartouche: een ovaal met vijf hiërogliefen erin.', 'Niemand op het internaat kan het lezen.'],
  noDecoder: ['Zonder ontcijferaar kun je hier niks van maken. Misschien weet iemand van het internaat meer.'],
  question: 'Wat staat er in de cartouche?',
  right: ['De letters lichten op in het goud. S-A-M-E-N.', 'Achter het paneel klikt iets. Er schuift een vakje open, met een gouden scarabee op een sokkel en een buidel munten.', 'Saar (die opeens achter je staat): "SAMEN. Natuurlijk. Dat was het hele punt van Odile."'],
  wrong: ['Er gebeurt niks. Kijk nog eens goed naar de ontcijferaar in Ons Boek (J).'],
  done: ['De cartouche gloeit zacht. SAMEN.'],
};

export const CURFEW = [
  'Een harde bel galmt door het huis. Het licht in de gangen gaat uit.',
  'Grauw: "HET IS TIEN UUR! Iedereen naar boven, lichten uit, deuren dicht. Wie ik hierna nog zie lopen, heeft een probleem!"',
];

// ================================================================ Chapter 2: De Lantaarnkring
export const LETTER2 = [
  'Weer een brief van Odile, met hetzelfde scarabeezegel. Er zit een takje lavendel bij.',
  '"Jullie hebben de scarabee gevonden. Ik wist dat ik op jullie kon rekenen."',
  '"De tweede amulet, het Oog, ligt onder het huis, in de oude kelder. Het luik zit verstopt in de studeerkamer, onder het blauwe kleed."',
  '"Maar ga pas als iedereen slaapt. Grauw, de conciërge, loopt na tienen zijn ronde met zijn lantaarn. Hij hoort bij de Kring."',
  '"Laat je niet zien. En als je wordt gezien: rennen." — O. H.',
];

export const GRAUW = {
  caught: [
    ['"WAT DOE JIJ NOG OP?!"', 'Grauw schijnt je recht in je gezicht met zijn lantaarn.', '"Het is na tienen. NAAR BED. Nu!"'],
    ['"Jij weer?! Heb jij geen bed?"', '"Naar boven. En ik wil geen kik meer horen." Hij zegt dat elke keer.'],
    ['"Ik zie alles. Ik hoor alles. Ik ruik zelfs je tandpasta."', '"NAAR BED!"'],
    ['Grauw zucht heel diep.', '"Weet je hoe laat het is? Ver na tienen. Zelfs ik wil slapen. Wegwezen."'],
  ],
  hint: ['Grauw loopt een vaste ronde door de hal en de studeerkamer.', 'Kijk waar zijn lantaarn schijnt, wacht tot hij zich omdraait, en sluip erachter langs.'],
};

export const TRAPDOOR = {
  find: ['Je tilt een hoekje van het blauwe kleed op...', 'Er zit een houten luik in de vloer, met een ijzeren ring in de vorm van een scarabee. Er komt koude lucht onderdoor.', 'Je trekt het open. Een stenen trap gaat naar beneden, het donker in.'],
  closed: ['Een blauw kleed met sterren en een gouden scarabee erop. Het ligt een beetje bobbelig, alsof er iets onder zit.'],
};

export const CELLAR = {
  enter: ['De kelder van Hollowmere. Op de muren: hiërogliefen, in het steen gebeiteld. Odile heeft hier een stukje Egypte nagebouwd.', 'Ergens drupt water. Ergens anders kraakt iets. Je doet maar alsof je dat niet hoorde.'],
  brazier: ['Een vuurschaal met een felle vlam. Het licht valt als een smalle straal door de kelder.', 'Op de rand staat gegraveerd: "Leid het licht naar de maan, zoals de priesters in de tempel."'],
  mirror: ['Een bronzen spiegel op een draaivoet, zoals de Egyptenaren die maakten.', 'Je draait hem een kwartslag.'],
  doorClosed: ['Een stenen deur met een maan en een oog erin gebeiteld. Het oog is dof en koud.', 'Als er licht op zou vallen...'],
  doorOpen: ['De deur is in de vloer verdwenen. Waar hij stond, gloeit nog een zilveren maan op de grond.'],
};

export const PAGES2 = [
  {
    who: 'Papyrusrol 3',
    lines: ['"20 maart 1925. Ik heb de vier amuletten verstopt, elk op een plek die de Kring niet kent."', '"De scarabee in mijn studeerkamer. Het Oog onder het huis. De andere twee... die schrijf ik niet op. Zelfs niet hier." — O. H.'],
  },
  {
    who: 'Papyrusrol 4',
    lines: ['"De Kring wil de ster voor zichzelf houden. Ze zeggen dat hij gevaarlijk is in de verkeerde handen."', '"Daar hebben ze gelijk in. Daarom mogen het hún handen niet zijn."'],
  },
];

export const SEAL2_FOUND = [
  'In de nis achter de stenen deur ligt de tweede amulet: het Oog, met een traan van goud eronder. Het voelt koel aan, als nachtlucht.',
  'Eronder ligt een kaartje in hetzelfde handschrift: "Twee van de vier. De volgende hoort bij de tijd. Zoek de klok die nooit stilstaat." — O. H.',
];

// ================================================================ Chapter 3: De Klokkentoren
export const CLOCK = {
  normal: ['Een staande klok met een scarabee op de slinger. Hij tikt, maar de wijzers bewegen niet.', 'Een klok die nooit stilstaat... en toch staat hij stil?'],
  open: [
    'Je kijkt nog eens goed. Achter het glas zwaait de slinger heen en weer, al honderd jaar.',
    'Je pakt de slinger vast. KLIK. De hele klok zwaait open, als een deur.',
    'Erachter: een smalle trap naar boven, het donker in. Het ruikt naar stof, oud papier en... stroopwafels? De club is je voor geweest.',
  ],
  again: ['De klok staat open. De trap naar de zolder wacht.'],
};

export const ATTIC = {
  enter: ['De zolder van Hollowmere. Hier houdt De Club van het Oog zijn geheime vergaderingen. Maanlicht valt door een rond raam op stoffige lakens en oude koffers.', 'In de hoek staat een grammofoon. Er ligt geen plaat op.'],
  sheet: ['Je trekt het laken eraf. Een stofwolk... en een oude reiskoffer met stickers van Caïro en Luxor.', 'In de koffer ligt een grammofoonplaat!'],
  sheetEmpty: ['Een stoffig laken over een oude stoel. Verder niks.'],
  gramophoneEmpty: ['Een grammofoon met een koperen hoorn. Er ligt geen plaat op.', 'Ergens op deze zolder moeten de platen liggen.'],
  ladder: ['Een ladder naar boven. Je hoort getik, heel hard, en het knarsen van tandwielen.'],
  window: ['Door het ronde raam zie je de heuvel achter het huis. Er brandt een klein licht bovenop.', 'Het knippert. Alsof het iets wil zeggen.'],
};

/** Odile's voice on three old records: together they give the time to set. */
export const RECORDS: Array<{ id: string; tex: string; name: string; lines: string[] }> = [
  { id: 'red', tex: 'hm-record-a', name: 'Rode plaat', lines: [
    '*kraak... kraak...*',
    '"Dit is Odile Hollow. Als je dit hoort, heb je de zolder gevonden. Goed zo. Groeten aan de club."',
    '"Het was de nacht van 3 maart 1925. De kerkklok van Heartwood had net ELF keer geslagen..."',
  ] },
  { id: 'blue', tex: 'hm-record-b', name: 'Blauwe plaat', lines: [
    '*kraak...*',
    '"...ik zette thee en wachtte, net als in Egypte. Precies een KWARTIER later zag ik de ster boven de heuvel voor het eerst."',
    '"Ik heb dat moment vastgezet. In de klok. Waar anders?"',
  ] },
  { id: 'yellow', tex: 'hm-record-c', name: 'Gele plaat', lines: [
    '*kraak... tik... kraak...*',
    '"Zet de torenklok op dat moment, en hij geeft je wat ik verborg."',
    '"O, en vergeet niet: die oude klok liep altijd VIJF MINUTEN VOOR. Dat heb ik nooit gerepareerd. Hihi." *klik*',
  ] },
];

export const TOWER = {
  enter: ['De klokkentoren. Enorme tandwielen draaien om je heen. Door de wijzerplaat valt maanlicht naar binnen.', 'Twee hendels: één voor de uren, één voor de minuten.'],
  wrong: (h: number, m: number) => [`BONGGG. De klok slaat. ${h}:${String(m).padStart(2, '0')} is het niet.`],
  right: ['De wijzers vallen op hun plek. Even is het doodstil...', 'Dan beginnen alle tandwielen tegelijk te draaien! Achter de wijzerplaat schuift een luikje open.'],
};

export const SEAL3_FOUND = [
  'Achter het luikje ligt de derde amulet: een zwarte kat met een gouden oorbel, zoals de Egyptenaren hun heilige katten maakten.',
  'Hij kijkt je aan met groene ogen. Je denkt meteen aan Simba.',
  'Op een kaartje: "Drie. De laatste ligt waar alles begon: onder de heuvel. Ik laat jullie een bericht na." — O. H.',
];

// ================================================================ Chapter 4: De Tunnels
export const LETTER4 = [
  'De laatste brief. Het papier is anders: nieuwer, alsof hij net geschreven is.',
  '"Jullie hebben er drie. De vierde amulet, de ibis, ligt in de tunnels onder de heuvel. Het begin is de oude put achter het internaat."',
  '"De Lantaarnkring weet nu dat jullie komen. Ze lopen door de tunnels met hun lantaarns. Blijf uit hun licht."',
  '"Breng de vier amuletten naar de Sterrenkamer. Dan zul je zien wat ik zag in Egypte. Ik wacht op jullie." — O. H.',
];

export const WELL = {
  closed: ['Een oude put. Hij is zo diep dat je de bodem niet ziet.', 'Er hangt geen touw. Je kunt er nu niet in.'],
  open: ['Aan de put hangt nu een touwladder. Ravi heeft er een zaklamp aan geknoopt. "Succes!" staat erop.', 'Je klimt naar beneden, de duisternis in...'],
};

export const TUNNELS = {
  enter: ['De tunnels onder de heuvel. Natte stenen muren vol hiërogliefen, het druppen van water, en ergens ver weg: voetstappen.', 'Blijf uit het licht van de lantaarns.'],
  caught: [
    ['Een gestalte in een kap draait zich om. "WIE IS DAAR?"', 'Je rent zo hard je kunt terug naar de put.'],
    ['"Indringers!" Een lantaarn zwaait je kant op.', 'Terug naar het begin!'],
    ['Een kap, een lantaarn, een hand op je schouder...', '"Jij weer." Je wordt vriendelijk maar beslist teruggebracht.'],
  ],
  riddleDoor: ['Een stenen deur met een raadsel erin gebeiteld, naast een sfinx:', '"Hoe meer je ervan weghaalt, hoe groter het wordt. Wat ben ik?"'],
  riddleWrong: ['De sfinx kijkt je teleurgesteld aan. De deur blijft dicht.', 'Denk nog eens na...'],
  riddleRight: ['De letters gloeien op. Met een zucht schuift de deur open.'],
  sealFound: ['Op een stenen sokkel ligt de vierde amulet: een ibis, de vogel van de sterrenkijkers en de schrijvers.', 'Vier van de vier. Het licht aan het einde van de tunnel wacht.'],
  starDoor: ['Een ronde deur met vier holtes: een scarabee, een oog, een kat en een ibis.'],
  starDoorLocked: (n: number) => [`Je hebt ${n} van de 4 amuletten. De deur blijft dicht.`],
};

export const FINALE = {
  enter: ['De Sterrenkamer. Een ronde ruimte diep onder de heuvel, gebouwd als een Egyptische tempel. Het plafond is één groot gewelf vol geschilderde sterren.', 'In het midden staat een stenen sokkel met vier holtes.'],
  place: ['Je legt de amuletten één voor één in de holtes. Scarabee. Oog. Kat. Ibis.', 'Ze beginnen te gloeien...'],
  odile: (names: string) => [
    'Een zachte, blauwe gestalte stapt uit het licht. Een vrouw met een kroontje van sterren en een stoffige reishoed.',
    'Odile Hollow: "Eindelijk. Ik heb honderd jaar gewacht op de juiste mensen."',
    '"In een tombe in Egypte vond ik een sterrenkaart met één ster die niemand kende. Toen ik terugkwam, zag ik hem boven deze heuvel. De Lantaarnkring wilde hem geheimhouden, uit angst dat iemand hem voor zichzelf zou willen."',
    '"De Egyptenaren gaven sterren aan wie ze lief hadden. Ik wilde deze een naam geven. Niet de mijne. De naam van twee mensen die écht voor elkaar zorgen. Voor hun dieren. Voor hun familie. Voor elkaar."',
    `"Daarom heet deze ster vanaf vannacht: de Ster van ${names}."`,
  ],
  grauw: [
    'Achter je klinkt een bekende stem. Grauw. Zonder zijn chagrijnige gezicht, voor het eerst.',
    '"Ik ben de laatste van de Lantaarnkring. We bewaakten de ster tot de juiste mensen kwamen."',
    '"Ik moest jullie testen. Al die nachten na tienen. Jullie gaven niet op. Niet één keer." Hij kucht. "Odile had gelijk over jullie."',
    'Achter Grauw gluren vier hoofden om de hoek. Saar, Daan, Lotte en Ravi. Lotte filmt alles.',
  ],
  end: (names: string) => [
    'Het plafond van de Sterrenkamer opent zich. Boven je: de echte nachthemel. En recht boven de heuvel straalt één ster feller dan alle andere.',
    `De Ster van ${names}.`,
    'Odile glimlacht en vervaagt in het sterrenlicht. "Kijk af en toe omhoog. Hij is van jullie."',
  ],
};

/** How far the mystery is, for the residents' lines: 0 before the first amulet ... 5 after the finale. */
export function stageOf(m: MysterySave) {
  return m.finale ? 5 : m.seal3 ? 4 : m.seal2 ? 3 : m.seal1 ? (m.letter2 ? 2 : 1) : 0;
}

/** What the residents of the boarding house look like. */
export const RESIDENT_LOOKS: Record<string, Record<string, string>> = {
  saar: { body: 'f', skin: 'Ivory', eyes: 'Brown', hair: 'bob-bangs', hairColor: 'Chestnut', beard: 'none', shirt: 'buttoned', shirtColor: 'Navy', legs: 'pants', legsColor: 'Gray', shoes: 'shoes', shoesColor: 'Black' },
  daan: { body: 'm', skin: 'Peach', eyes: 'Blue', hair: 'cowlick', hairColor: 'Blonde', beard: 'none', shirt: 'tee', shirtColor: 'Mustard', legs: 'shorts', legsColor: 'Denim', shoes: 'shoes', shoesColor: 'Red' },
  lotte: { body: 'f', skin: 'Bronze', eyes: 'Hazel', hair: 'idol', hairColor: 'Pink', beard: 'none', shirt: 'scoop', shirtColor: 'Pink', legs: 'leggings', legsColor: 'Black', shoes: 'boots', shoesColor: 'White' },
  ravi: { body: 'm', skin: 'Brown', eyes: 'Black', hair: 'parted', hairColor: 'Raven', beard: 'none', shirt: 'polo', shirtColor: 'Green', legs: 'cuffed', legsColor: 'Tan', shoes: 'shoes', shoesColor: 'Brown' },
  zon: { body: 'f', skin: 'Tan', eyes: 'Green', hair: 'bun', hairColor: 'Gray', beard: 'none', shirt: 'longsleeve', shirtColor: 'Coral', legs: 'pants', legsColor: 'Brown', shoes: 'shoes', shoesColor: 'Brown' },
};
