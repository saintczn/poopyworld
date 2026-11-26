/** Het Grote Feest: the party in the garden when everything is done. */

/** Where the party is (in the villa garden) and the posts of the lantern string. */
export const PARTY_SPOT = {
  x: 560, y: 500,
  lanterns: [{ x: 372, y: 446 }, { x: 560, y: 432 }, { x: 748, y: 446 }],
};

export const PARTY_INVITE = (name: string) => [
  'In de brievenbus zit een dikke, glimmende envelop. Er valt confetti uit als je hem openmaakt.',
  `"Lieve ${name || 'jij'},`,
  'Je hebt het geheim van Hollowmere opgelost, Bram zijn bitterballen teruggegeven, schildpadjes naar zee gebracht, de familiefoto gemaakt in Rio en alle stempels van Paraty verzameld.',
  'Dat moet gevierd worden. Vanavond. In jullie eigen tuin.',
  'Iedereen komt. Echt iedereen."',
  'Onderaan staan heel veel handtekeningen. Eén ervan is een pootafdruk van een mol.',
];

export const GUESTS = {
  gilly: [
    'FEEEEST! Ik heb M&M\'s meegenomen. Alleen de gele, want die zijn het lekkerst.',
    'Ik heb ook een vis meegenomen. Hij heet Gerrit. Hij zit in mijn tas.',
    '...Grapje! Of niet. Kalaboka, Gilly.',
    'Ik ben zó trots op je, schatje. Niet huilen op een feest, Gilly. Niet huilen.',
  ],
  yara: [
    'De slingers hingen scheef. Ik heb ze drie keer opnieuw opgehangen.',
    'Nu hangen ze perfect. Graag gedaan.',
    'Maar eerlijk? Het is een prachtig feest. Jullie hebben het verdiend. Niet verder vertellen dat ik dat zei.',
  ],
  ben: ['Hm.', '...Mooi feest.', '(Hij geeft je een klopje op je schouder. Van Ben is dat ongeveer een hele toespraak.)'],
  bram: [
    'Ik heb de frituur helemaal vanuit Bali meegenomen! Bitterballen voor iedereen.',
    'Met sambal. En zonder aardbeien, ik weet heus wel wat jullie van aardbeien vinden.',
    'Dat aapje wilde ook mee. Ik heb nee gezegd. Hij was er niet blij mee.',
  ],
  odile: [
    'Een zacht blauw licht naast de lantaarns. Odile zweeft een paar centimeter boven het gras.',
    '"Ik kom maar heel even. Ik wilde jullie ster zien vanuit jullie eigen tuin."',
    '"Hij staat er nog. Hij blijft staan. Net als jullie."',
  ],
  grauw: [
    'Grauw staat er wat ongemakkelijk bij, met een glaasje limonade.',
    '"Ik ga normaal nooit naar feestjes."',
    '"Maar voor jullie maak ik een uitzondering." Er komt bijna een glimlach. Bijna.',
  ],
  mol: [
    'Buurman Mol heeft zijn beste das om.',
    '"Ik heb speciaal voor vanavond een nieuwe tunnel gegraven. Recht onder de taart door."',
    '"Grapje, buuf. ...Of toch niet."',
  ],
  simba: ['Simba ligt opgerold op een warm plekje onder de lantaarns.', 'Hij spint zo hard dat het gras ervan trilt.'],
};

export const PARTY_WELCOME = [
  'De tuin is versierd met lampjes. Er staat een taart, er klinkt muziek en iedereen is er.',
  'Praat met wie je wilt. Als je klaar bent voor de toost: loop naar de taart.',
];

export const TOAST = (name: string, stats: { turtles: number; fish: number; caught: number; kots: number; days: number | null }) => ({
  gilly: [
    'Gilly tikt met een lepeltje tegen haar glas. Tink, tink, tink.',
    'Even stil allemaal! KALABOKA! ...Dank je wel.',
    `${name}, jij bent naar de andere kant van de wereld gevlogen, je hebt een spookhuis opgelost, schildpadjes gered en je hebt niet één keer opgegeven.`,
    'En je hebt niet één keer geklaagd over mijn vissen. Dat waardeer ik enorm.',
  ],
  yara: [`Op ${name}. En op de ster boven de villa.`],
  ben: ['Hm. Proost.'],
  world: [
    `${stats.turtles} babyschildpadjes zwemmen nu in de zee bij Bali, dankzij jou.`,
    `${stats.fish} vissen gevangen in de vijver. Gilly is jaloers.`,
    `${stats.caught} keer betrapt door Grauw en de Lantaarnkring. Grauw zegt dat hij het nooit meer zal noemen. Hij noemt het nu.`,
    stats.kots > 0 ? `En op Bali staat een monument dat al ${stats.kots} keer is bezocht. Daar hebben we het verder niet over.` : 'En op Bali staat een monument waar we het verder niet over hebben.',
    ...(stats.days ? [`${stats.days} dagen samen. En vanavond is er weer een bij.`] : []),
  ],
  kroki: [
    'Boven het feest fladdert iets groens met geel.',
    'Kroki maakt een groot rondje over iedereen heen, hoger dan ooit, en landt dan weer op zijn stokje.',
    'Hij kijkt tevreden de tuin rond. Hier is hij thuis. Hier is iedereen thuis.',
  ],
  end: [
    'PoopyWorld is helemaal ontdekt. Honderd procent.',
    'Maar een wereld voor twee is nooit echt af.',
    'Er komen nieuwe dagen, nieuwe herinneringen en nieuwe avonturen. En die schrijven jullie samen.',
  ],
});

export const CREDITS = (name: string, maker: string) => [
  'POOPYWORLD', '', 'een wereld voor jullie twee', '', '', `voor ${name}`, '', '',
  'MET', '',
  'Gilly · de vissen · de gele M&M\'s',
  'Yara · heeft altijd gelijk',
  'Ben · hm.',
  'Kroki · op zijn stokje, voor altijd',
  'Simba · sneeuwduiker',
  'Buurman Mol · gravende buurman',
  'Bram · Warung Bitterbal, Bali',
  'Odile Hollow · sterrenkundige',
  'Meneer Grauw · de Lantaarnkring',
  'het aapje van Bali · tegen zijn zin',
  'Sneeuwvlokje, Karamel en Drop · geiten', '', '',
  'PLEKKEN', '',
  'De Villa · Heartwood · PUCK',
  'Hollowmere',
  'Bali · Casa Umalas',
  'Rio de Janeiro · Paraty',
  'De Sneeuwbol', '', '',
  'Pixelart: LPC Revised (Eliza Wyatt e.a.), OGA-BY 3.0',
  'Muziek: live gespeeld door je eigen browser', '', '',
  'Gemaakt met heel veel liefde', `door ${maker}`, '', '', '♥', '', '', 'Tot morgen.',
];
