/**
 * Her birthday, 19 December: a treasure hunt through the shops of Heartwood, four presents,
 * and a surprise party in the living room with a cake to blow out.
 * Test with ?date=2026-12-19.
 */
import { today } from '../world/season';

export const BIRTHDAY = { month: 12, day: 19 };

export function isBirthday(d = today()) {
  return d.getMonth() + 1 === BIRTHDAY.month && d.getDate() === BIRTHDAY.day;
}

/** Nights to sleep until the birthday, counting from the start of December (0 on the day, null if far away). */
export function nightsToBirthday(d = today()) {
  if (d.getMonth() + 1 !== BIRTHDAY.month || d.getDate() > BIRTHDAY.day) return null;
  return BIRTHDAY.day - d.getDate();
}

export type BirthdaySave = { year: number; step: number; letter?: boolean; done?: boolean };
const KEY = 'poopyworld.birthday.v1';
type All = { years: Record<string, BirthdaySave> };

function loadAll(): All { try { return { years: {}, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { years: {} }; } }
export function loadBirthday(year = today().getFullYear()): BirthdaySave {
  return loadAll().years[year] ?? { year, step: 0 };
}
export function saveBirthday(b: BirthdaySave) {
  const all = loadAll();
  all.years[b.year] = b;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* fine */ }
}
/** Has any birthday party ever been finished? (Unlocks the birthday furniture.) */
export function everCelebrated() { return Object.values(loadAll().years).some((y) => y.done); }

export const PHOTO_KEY = 'poopyworld.bdayphoto.v1';
export function loadBirthdayPhotos(): Record<string, string> { try { return JSON.parse(localStorage.getItem(PHOTO_KEY) ?? '{}'); } catch { return {}; } }
export function saveBirthdayPhoto(year: number, url: string) {
  const all = loadBirthdayPhotos(); all[year] = url;
  try { localStorage.setItem(PHOTO_KEY, JSON.stringify(all)); } catch { /* too big, never mind */ }
}

export const BDAY_LETTER = (name: string, maker: string, age: string) => [
  'In de brievenbus ligt een grote roze envelop, versierd met sterretjes, hartjes en een kroontje.',
  `"Lieve ${name || 'jarige'},`,
  `Gefeliciteerd met je verjaardag!${age}`,
  'Vandaag is jouw dag. Dus heb ik iets voor je verstopt. Eigenlijk vier dingen. In Heartwood.',
  'Hier is je eerste aanwijzing: "Waar het altijd naar koffie en bitterballen ruikt, staat iemand achter de toonbank met iets voor jou."',
  `Veel plezier. Ik hou van je. Kus, ${maker}"`,
];

/** The hunt: where each present is, what you find, and the clue to the next one. */
export const STEPS = [
  {
    scene: 'shop-cafe', who: 'Barista Noor',
    find: [
      'Noor ziet je binnenkomen en begint te stralen. "DAAR is de jarige!"',
      'Ze pakt een doosje onder de toonbank vandaan, met een strik erom.',
      'Erin zit een gouden papieren kroontje. "Die moet je vandaag de hele dag ophouden. Dat zijn de regels."',
      'Er zit een kaartje bij: "Aanwijzing 2: Er ligt iets voor je klaar, helemaal uit Brazilië. Waar alle pakjes heen gaan voordat ze bij jou zijn."',
    ],
    gift: 'Je draagt nu een kroontje. Plus 250 muntjes.',
  },
  {
    scene: 'shop-post', who: 'Postbode Wim',
    find: [
      'Wim: "Ah, mevrouw de jarige! Er ligt een pakket voor je. Helemaal uit Brazilië. Het weegt best wat."',
      'In het pakket: een doos brigadeiros, een rol gekleurde ballonnen en een kaart vol hartjes en kusjes.',
      '"Parabéns, filha! Ik heb er geen vis bij gedaan, want die mocht niet mee met de post. Kalaboka en een hele dikke kus, mama"',
      'Achterop, in een ander handschrift: "Aanwijzing 3: Er is vandaag een nieuwe vitrine in het museum. Hij gaat over iemand heel bijzonders."',
    ],
    gift: 'Ballonnen staan nu in je bouwcatalogus (B in huis).',
  },
  {
    scene: 'shop-museum', who: 'Conservator Mies',
    find: [
      'Midden in het museum staat een nieuwe vitrine. Op het bordje: "DE JARIGE. Zeldzaam, onvervangbaar, met rood haar."',
      'Mies: "Onze mooiste aanwinst. We hebben er speciaal een vitrine voor gemaakt. Maar die kun je natuurlijk niet in een vitrine stoppen. Dus dit is voor jou."',
      'In de vitrine ligt een stapel cadeautjes met jouw naam erop.',
      'Op het bovenste cadeautje zit een kaartje: "Aanwijzing 4: Iemand heeft vandaag iets heel bijzonders gevangen. Ga eens langs bij de hengels."',
    ],
    gift: 'Een cadeaustapel staat nu in je catalogus. Plus 500 muntjes.',
  },
  {
    scene: 'shop-fishshop', who: 'Visboer Henk',
    find: [
      'Henk: "Ha, daar ben je! Moet je kijken wat ik vanochtend uit het water haalde."',
      'Hij houdt een fles omhoog met een briefje erin. Een flessenpost.',
      '"Ik heb hem niet gelezen, hoor. Nou ja. Een beetje. Je moet naar huis. NU."',
      'In de fles: "Laatste aanwijzing: kom naar huis. Naar de woonkamer. Er wacht iets op je." Er zit een getekend hartje bij.',
    ],
    gift: 'Plus 300 muntjes. Ga naar huis!',
  },
];

export const PARTY = {
  surprise: ['Je doet de deur open...', '"SURPRISE!!!"', 'De hele woonkamer staat vol: Gilly, Yara, Ben, Buurman Mol, Simba en zelfs de club van het internaat.', 'Er hangen slingers, overal zijn ballonnen, en op tafel staat een enorme taart.'],
  gilly: ['"GEFELICITEERD SCHATJE!" Gilly knuffelt je zo hard dat je kroontje scheef gaat staan.', '"Kom, kom, de kaarsjes! Blaas ze uit en doe een wens. Een héle grote wens."'],
  blowHint: 'Druk heel snel op E (of tik op het scherm) om de kaarsjes uit te blazen!',
  after: ['Alle kaarsjes zijn uit! Iedereen klapt en joelt.', 'Yara: "Wat heb je gewenst? Nee, niet zeggen, anders komt het niet uit."', 'Ben: "Hm. Gefeliciteerd." En dan, heel zacht: "Lieverd."'],
  photo: ['Gilly: "FOTO! Iedereen bij elkaar! Ben, lachen! BEN!"', '*klik*', 'De foto staat in Ons Boek (J).'],
  letter: (name: string, maker: string) => [
    'Onder de taart ligt nog een laatste envelop. Je herkent het handschrift meteen.',
    `"Lieve ${name || 'jarige'},`,
    'Ik ben zo blij dat jij geboren bent. Echt. Op deze dag, jaren geleden, kwam het leukste mens dat ik ken op de wereld.',
    'Je maakt alles mooier. Gewone dagen worden feestdagen met jou. Zelfs als het regent, zelfs als er aardbeien in de buurt zijn.',
    'Ik hoop dat je vandaag weet hoeveel je betekent. Voor Gilly, voor Yara en Ben, voor iedereen die je kent. En het allermeest voor mij.',
    `Gefeliciteerd, mijn liefste. Op nog heel veel jaren samen. Kus, ${maker}"`,
  ],
};
