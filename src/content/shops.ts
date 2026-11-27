/**
 * The shops of Heartwood you can walk into: what they look like inside, who works there,
 * and what you can do or buy.
 */
export type Look = Record<string, string>;
export type Decor = { key: string; x: number; y: number; solid?: [number, number]; flip?: boolean; z?: number };
export type MenuItem = { name: string; price: number; lines: string[] };

export type ShopDef = {
  id: string; scene: string; name: string; sub: string;
  wall: string; floor: string;
  keeper: { name: string; look: Look; x: number; y: number; hello: string[] };
  decor: Decor[];
  wallDecor: Decor[];
  menu?: { title: string; items: MenuItem[] };
};

const L = (o: Partial<Record<string, string>>): Look => ({
  body: 'f', skin: 'Peach', eyes: 'Brown', hair: 'bob-side', hairColor: 'Chestnut', beard: 'none',
  shirt: 'tee', shirtColor: 'White', legs: 'pants', legsColor: 'Charcoal', shoes: 'shoes', shoesColor: 'Black', ...o,
} as Look);

export const SHOPS: Record<string, ShopDef> = {
  cafe: {
    id: 'cafe', scene: 'shop-cafe', name: 'Café Heartwood', sub: 'koffie, taart & bitterballen',
    wall: 'wainscot', floor: 'herring',
    keeper: { name: 'Barista Noor', look: L({ skin: 'Bronze', hair: 'page', hairColor: 'Raven', shirt: 'buttoned', shirtColor: 'Forest' }), x: 300, y: 150,
      hello: ['"Welkom in Café Heartwood! Ga lekker zitten."', '"Wat mag het zijn? Bestellen kan bij de toonbank."'] },
    decor: [
      { key: 'home-shopcounter', x: 300, y: 192, solid: [168, 20] },
      { key: 'dishes', x: 440, y: 160, solid: [30, 12] },
      { key: 'coffeetable', x: 120, y: 280, solid: [28, 10] }, { key: 'chair-red', x: 92, y: 280, solid: [20, 8] }, { key: 'chair-red', x: 148, y: 280, solid: [20, 8], flip: true },
      { key: 'coffeetable', x: 240, y: 320, solid: [28, 10] }, { key: 'chair-green', x: 212, y: 320, solid: [20, 8] }, { key: 'chair-green', x: 268, y: 320, solid: [20, 8], flip: true },
      { key: 'coffeetable', x: 380, y: 290, solid: [28, 10] }, { key: 'chair-yellow', x: 352, y: 290, solid: [20, 8] }, { key: 'chair-yellow', x: 408, y: 290, solid: [20, 8], flip: true },
      { key: 'potted-plant', x: 52, y: 200, solid: [22, 8] }, { key: 'planter-tree', x: 460, y: 352, solid: [22, 10] },
      { key: 'rug-check', x: 240, y: 360 }, { key: 'lamp-c', x: 60, y: 352, solid: [12, 6] },
    ],
    wallDecor: [{ key: 'art-fruit', x: 120, y: 104 }, { key: 'art-flowers', x: 200, y: 96 }, { key: 'curtains', x: 420, y: 110 }],
    menu: { title: 'Menukaart', items: [
      { name: 'Cappuccino', price: 20, lines: ['Een cappuccino met een hartje in het schuim. Noor knipoogt.'] },
      { name: 'Appeltaart met slagroom', price: 30, lines: ['Een dikke punt appeltaart. Met heel veel slagroom. Zoals het hoort.'] },
      { name: 'Portie bitterballen', price: 40, lines: ['Acht bitterballen met mosterd. Je brandt je mond aan de eerste. Zoals altijd.', 'Het was het waard.'] },
      { name: 'Açaí-bowl', price: 35, lines: ['Een paarse açaí-bowl met banaan en granola. Bijna zo lekker als in Rio.'] },
      { name: 'Warme chocolademelk', price: 15, lines: ['Chocolademelk met marshmallows. Je krijgt er een snorretje van.'] },
    ] },
  },
  shop: {
    id: 'shop', scene: 'shop-shop', name: 'Algemene Winkel', sub: 'van alles een beetje',
    wall: 'stripes-mint', floor: 'wood-pale',
    keeper: { name: 'Meneer Kok', look: L({ body: 'm', skin: 'Ivory', hair: 'none', hairColor: 'Gray', beard: 'mustache', shirt: 'buttoned', shirtColor: 'Sky', legs: 'pants', legsColor: 'Brown' }), x: 380, y: 150,
      hello: ['"Goeiedag! Snoep, zaadjes, krasloten. Ik heb alles. Bijna alles. Geen aardbeien, die heb ik eruit gegooid. Iemand klaagde."'] },
    decor: [
      { key: 'home-shopcounter', x: 380, y: 192, solid: [168, 20] },
      { key: 'bookcase', x: 64, y: 160, solid: [30, 12] }, { key: 'bookcase-b', x: 100, y: 160, solid: [30, 12] }, { key: 'drawers', x: 136, y: 160, solid: [30, 12] },
      { key: 'barrels', x: 80, y: 320, solid: [44, 12] }, { key: 'crates', x: 170, y: 352, solid: [60, 12] }, { key: 'basket', x: 220, y: 300 }, { key: 'basket', x: 240, y: 306 },
      { key: 'low-shelf', x: 240, y: 250, solid: [90, 10] }, { key: 'pot-flowers', x: 220, y: 236 }, { key: 'pot-flowers', x: 262, y: 236 },
      { key: 'potted-plant', x: 460, y: 352, solid: [22, 8] },
    ],
    wallDecor: [{ key: 'painting-wide', x: 220, y: 100 }, { key: 'walllamp', x: 300, y: 84 }],
    menu: { title: 'Te koop', items: [
      { name: 'Zakje drop', price: 10, lines: ['Zoute drop. Je gezicht trekt helemaal samen. Lekker.'] },
      { name: 'Zakje M&M\'s (voor Gilly)', price: 15, lines: ['Je koopt een zakje M&M\'s. Je haalt de gele eruit en bewaart ze voor Gilly.'] },
      { name: 'Zaadjes', price: 20, lines: ['Een zakje zonnebloemzaadjes. "Voor als jullie moestuin er is," zegt Meneer Kok geheimzinnig.'] },
    ] },
  },
  post: {
    id: 'post', scene: 'shop-post', name: 'Postkantoor', sub: 'kaartjes naar wie je lief hebt',
    wall: 'dots-blue', floor: 'tiles-cream',
    keeper: { name: 'Postbode Wim', look: L({ body: 'm', skin: 'Brown', hair: 'buzzcut', hairColor: 'Black', shirt: 'polo', shirtColor: 'Orange', legs: 'pants', legsColor: 'Navy' }), x: 256, y: 150,
      hello: ['"Goedendag! Wil je een kaartje sturen? Iedereen schrijft altijd terug, hoor. De volgende dag ligt het antwoord in je brievenbus."'] },
    decor: [
      { key: 'home-shopcounter', x: 256, y: 192, solid: [168, 20] },
      { key: 'crates', x: 420, y: 170, solid: [60, 12] }, { key: 'crate', x: 440, y: 150, z: 171 },
      { key: 'basket', x: 80, y: 180 }, { key: 'barrel', x: 60, y: 320, solid: [22, 10] },
      { key: 'drawers', x: 100, y: 160, solid: [30, 12] },
      { key: 'bathmat', x: 256, y: 300 }, { key: 'potted-plant', x: 460, y: 352, solid: [22, 8] },
    ],
    wallDecor: [{ key: 'clock', x: 256, y: 104 }, { key: 'art-boat', x: 140, y: 96 }, { key: 'art-sea', x: 380, y: 100 }],
  },
  museum: {
    id: 'museum', scene: 'shop-museum', name: 'Museum van Heartwood', sub: 'alles wat jullie vonden',
    wall: 'cream', floor: 'herring-grey',
    keeper: { name: 'Conservator Mies', look: L({ skin: 'Ivory', hair: 'bun', hairColor: 'White', shirt: 'longsleeve', shirtColor: 'Purple', legs: 'pants', legsColor: 'Gray' }), x: 400, y: 330,
      hello: ['"Welkom in het museum! Alles wat jullie vinden in de wereld, krijgt hier een plekje."', '"Kijk gerust rond. Niet aan de vitrines likken, alsjeblieft. Dat doet Daan van het internaat altijd."'] },
    decor: [
      { key: 'eg-sarcophagus', x: 470, y: 160, solid: [30, 10] }, { key: 'eg-obelisk', x: 44, y: 160, solid: [18, 8] },
      { key: 'rug-vine', x: 256, y: 300 }, { key: 'planter-tree', x: 460, y: 360, solid: [22, 10] }, { key: 'planter-tree', x: 52, y: 360, solid: [22, 10] },
    ],
    wallDecor: [{ key: 'art-small', x: 256, y: 92 }, { key: 'art-mountain', x: 120, y: 100 }, { key: 'art-abstract', x: 390, y: 100 }],
  },
  fishshop: {
    id: 'fishshop', scene: 'shop-fishshop', name: 'Hengel & Haak', sub: 'alles voor de visser',
    wall: 'brick', floor: 'wood-grey',
    keeper: { name: 'Visboer Henk', look: L({ body: 'm', skin: 'Peach', hair: 'short-curly', hairColor: 'Orange', beard: 'full', shirt: 'tee', shirtColor: 'Navy', legs: 'pants', legsColor: 'Gray', shoes: 'boots', shoesColor: 'Brown' }), x: 300, y: 150,
      hello: ['"Ahoy! Laat me je vangsten eens zien. Voor elke nieuwe soort krijg je een beloning van me."'] },
    decor: [
      { key: 'home-shopcounter', x: 300, y: 192, solid: [168, 20] },
      { key: 'aquarium', x: 90, y: 180, solid: [56, 14] },
      { key: 'barrels', x: 440, y: 180, solid: [44, 12] }, { key: 'bucket', x: 420, y: 330 }, { key: 'bucket', x: 444, y: 336 },
      { key: 'crates', x: 100, y: 340, solid: [60, 12] }, { key: 'basket', x: 200, y: 330 },
      { key: 'rug-blue', x: 280, y: 300 },
    ],
    wallDecor: [{ key: 'art-whale', x: 160, y: 98 }, { key: 'art-sea', x: 420, y: 100 }],
  },
};

export const SHOP_BY_SCENE: Record<string, ShopDef> = Object.fromEntries(Object.values(SHOPS).map((s) => [s.scene, s]));

/** Postcards: who you can write to, and what they write back the next day. */
export const PEN_PALS: Array<{ name: string; replies: string[][] }> = [
  { name: 'Gilly', replies: [
    ['Een kaart met een vis erop. Natuurlijk.', '"Schatje! Wat lief! Ik heb je kaart op de koelkast gehangen, naast de foto van Gerrit. Kalaboka, Gilly, je huilt alweer. Kusjes, mama"'],
    ['Een kaart vol stickers en hartjes.', '"Ik heb je kaart drie keer gelezen. Hardop. Voor de vissen. Ze vonden hem ook prachtig. Liefs, mama"'],
  ] },
  { name: 'Yara', replies: [
    ['Een strakke kaart, keurig geschreven.', '"Leuk kaartje. Je handschrift kan beter. Maar het was lief. X Yara"'],
    ['Een kaart met een smiley erop.', '"Dank je. Ik had toevallig ook een kaart voor jou, maar die is nog niet af. Hij moet perfect zijn. Yara"'],
  ] },
  { name: 'Ben', replies: [
    ['Een kaart met één regel.', '"Hm. Dank je. Papa"'],
    ['Een kaart met een tekening van een vis. Best een goede tekening.', '"Mooie kaart. Ik heb er een vis bij getekend. Groetjes, Ben"'],
  ] },
  { name: 'Bram (Bali)', replies: [
    ['Een kaart uit Bali, met een beetje zand erin.', '"Selamat pagi! Het aapje zegt ook hoi. Hij heeft gisteren mijn zonnebril gestolen. Groetjes uit de warung, Bram"'],
  ] },
  { name: 'Buurman Mol', replies: [
    ['Een kaart met een beetje aarde erop.', '"Beste buuf. Ik heb je kaart onder de grond gelezen, bij het licht van een worm. Prachtig. Groetjes, Mol"'],
  ] },
  { name: 'Saar (Hollowmere)', replies: [
    ['Een kaart in geheimschrift.', 'Je ontcijfert het: "De Club van het Oog groet je. Daan heeft je kaart per ongeluk bijna opgegeten. Saar"'],
  ] },
];

type Post = { to: number; text: string; sent: string; delivered?: boolean };
const PK = 'poopyworld.post.v1';
export function loadPost(): Post[] { try { return JSON.parse(localStorage.getItem(PK) ?? '[]'); } catch { return []; } }
export function savePost(p: Post[]) { try { localStorage.setItem(PK, JSON.stringify(p)); } catch { /* fine */ } }

/** The first reply that has arrived (sent on an earlier day), or null. Marks it delivered. */
export function takeReply(today: string): { from: string; lines: string[] } | null {
  const all = loadPost();
  const i = all.findIndex((p) => !p.delivered && p.sent < today);
  if (i < 0) return null;
  all[i].delivered = true;
  savePost(all);
  const pal = PEN_PALS[all[i].to];
  const sentBefore = all.filter((p, k) => k < i && p.to === all[i].to).length;
  return { from: pal.name, lines: pal.replies[sentBefore % pal.replies.length] };
}
export function replyWaiting(today: string) { return loadPost().some((p) => !p.delivered && p.sent < today); }
