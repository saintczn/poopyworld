/**
 * The furniture catalogue for build mode, Sims style: categories, prices in muntjes,
 * a "sfeer" (mood) score, colour swatches, and what happens when you use a piece.
 * `solid` is the footprint at the bottom of the sprite in pixels. Old keys stay valid for saved houses.
 */
export type Cat = 'zitten' | 'slapen' | 'tafels' | 'opbergen' | 'licht' | 'keuken' | 'badkamer' | 'planten' | 'deco' | 'muur' | 'kleden';
export type Use = 'scarab' | 'sarcophagus' | 'sit' | 'sleep' | 'tv' | 'bath' | 'toilet' | 'mirror' | 'read' | 'cook' | 'music' | 'aquarium' | 'plush' | 'clock' | 'wash' | 'fridge' | 'dress' | 'tree' | 'chest';

export type FurnitureDef = {
  key: string; name: string; cat: Cat; price: number;
  /** texture key (a home-*.png) or, with `sprite`, a frame from the sprite sheets */
  tex?: string; sprite?: string;
  solid?: [number, number]; floor?: boolean; wall?: boolean;
  mood?: number; tint?: boolean; use?: Use; turnsInto?: string; light?: number; hidden?: boolean;
  /** only for sale after something in the game: the inscription in Hollowmere, or its finale */
  unlock?: 'hiero' | 'finale' | 'bday';
};

export const CATS: Array<{ id: Cat | 'alles'; name: string; icon: string }> = [
  { id: 'alles', name: 'Alles', icon: '★' },
  { id: 'zitten', name: 'Zitten', icon: '🛋' },
  { id: 'slapen', name: 'Slapen', icon: '🛏' },
  { id: 'tafels', name: 'Tafels', icon: '▭' },
  { id: 'opbergen', name: 'Kasten', icon: '▤' },
  { id: 'licht', name: 'Licht', icon: '✦' },
  { id: 'keuken', name: 'Keuken', icon: '◉' },
  { id: 'badkamer', name: 'Badkamer', icon: '≈' },
  { id: 'planten', name: 'Planten', icon: '♣' },
  { id: 'deco', name: 'Decoratie', icon: '♥' },
  { id: 'muur', name: 'Aan de muur', icon: '▢' },
  { id: 'kleden', name: 'Vloerkleden', icon: '▬' },
];

const H = (k: string) => `home-${k}`;

export const FURNITURE: FurnitureDef[] = [
  // zitten
  { key: 'sofa-back', name: 'Groene bank', cat: 'zitten', price: 550, sprite: 'sofa-back', solid: [90, 18], turnsInto: 'sofa-front', mood: 4, use: 'sit', tint: true },
  { key: 'sofa-front', name: 'Groene bank (andersom)', cat: 'zitten', price: 550, sprite: 'sofa-front', solid: [90, 18], turnsInto: 'sofa-back', mood: 4, use: 'sit', hidden: true, tint: true },
  ...(['yellow', 'red', 'blue', 'green', 'brown', 'navy', 'grey', 'cream'] as const).map((c, i): FurnitureDef => ({
    key: `love-${c}`, name: `Tweezitsbank ${['geel', 'rood', 'blauw', 'groen', 'bruin', 'marine', 'grijs', 'crème'][i]}`, cat: 'zitten', price: 420, tex: H(`love-${c}`), solid: [60, 14], mood: 3, use: 'sit',
  })),
  ...(['yellow', 'red', 'blue', 'green', 'brown', 'navy', 'grey', 'cream'] as const).map((c, i): FurnitureDef => ({
    key: `chair-${c}`, name: `Fauteuil ${['geel', 'rood', 'blauw', 'groen', 'bruin', 'marine', 'grijs', 'crème'][i]}`, cat: 'zitten', price: 180, tex: H(`chair-${c}`), solid: [20, 10], mood: 2, use: 'sit',
  })),
  { key: 'armchair-side', name: 'Leesstoel', cat: 'zitten', price: 220, sprite: 'armchair-side', solid: [24, 14], mood: 2, use: 'sit', tint: true },
  ...(['a', 'b', 'c', 'd'] as const).map((c, i): FurnitureDef => ({
    key: `ottoman-${c}`, name: `Poef ${['geel', 'rood', 'blauw', 'groen'][i]}`, cat: 'zitten', price: 120, tex: H(`ottoman-${c}`), solid: [54, 10], mood: 1, use: 'sit',
  })),
  { key: 'stool', name: 'Krukje', cat: 'zitten', price: 40, sprite: 'stool', solid: [18, 8], mood: 0, use: 'sit' },
  // slapen
  ...(['red', 'yellow', 'blue', 'green', 'grey', 'plaid', 'teal', 'peach'] as const).map((c, i): FurnitureDef => ({
    key: `bed-${c}`, name: `Tweepersoonsbed ${['rood', 'geel', 'blauw', 'groen', 'grijs', 'Schotse ruit', 'zeeblauw', 'perzik'][i]}`, cat: 'slapen', price: 800, tex: H(`bed-${c}`), solid: [70, 66], mood: 5, use: 'sleep',
  })),
  { key: 'bed-single', name: 'Eenpersoonsbed', cat: 'slapen', price: 450, tex: H('bed-single'), solid: [40, 62], mood: 3, use: 'sleep' },
  { key: 'endtable', name: 'Nachtkastje', cat: 'slapen', price: 70, sprite: 'endtable', solid: [18, 8], mood: 1, tint: true },
  // tafels
  { key: 'table', name: 'Eettafel', cat: 'tafels', price: 300, sprite: 'table', solid: [74, 14], mood: 2, tint: true },
  { key: 'coffeetable', name: 'Salontafeltje', cat: 'tafels', price: 140, tex: H('coffeetable'), solid: [28, 10], mood: 1 },
  { key: 'office-desk', name: 'Bureau', cat: 'tafels', price: 260, tex: H('desk'), solid: [60, 14], mood: 1, use: 'read' },
  { key: 'vanity', name: 'Kaptafel', cat: 'tafels', price: 380, tex: H('vanity'), solid: [52, 14], mood: 3, use: 'mirror' },
  // opbergen
  { key: 'wardrobe', name: 'Kledingkast', cat: 'opbergen', price: 350, tex: H('wardrobe'), solid: [30, 12], mood: 1, use: 'dress' },
  { key: 'cupboard', name: 'Kast met deurtjes', cat: 'opbergen', price: 300, tex: H('cupboard'), solid: [30, 12], mood: 1 },
  { key: 'drawers', name: 'Ladekast', cat: 'opbergen', price: 260, tex: H('drawers'), solid: [30, 12], mood: 1 },
  { key: 'dishes', name: 'Servieskast', cat: 'opbergen', price: 320, tex: H('dishes'), solid: [30, 12], mood: 2 },
  { key: 'bookcase', name: 'Boekenkast vol', cat: 'opbergen', price: 280, tex: H('bookcase'), solid: [30, 12], mood: 2, use: 'read' },
  { key: 'bookcase-b', name: 'Boekenkast half', cat: 'opbergen', price: 240, tex: H('bookcase-b'), solid: [30, 12], mood: 2, use: 'read' },
  { key: 'bookshelf-b', name: 'Oude boekenkast', cat: 'opbergen', price: 200, sprite: 'bookshelf-b', solid: [30, 10], mood: 2, use: 'read' },
  { key: 'low-shelf', name: 'Laag kastje', cat: 'opbergen', price: 160, sprite: 'low-shelf', solid: [90, 10], mood: 1 },
  ...(['oak', 'honey', 'white', 'dark'] as const).map((c, i): FurnitureDef => ({
    key: `dresser-${c}`, name: `Commode ${['eiken', 'honing', 'wit', 'donker'][i]}`, cat: 'opbergen', price: 280, tex: H(`dresser-${c}`), solid: [58, 12], mood: 2,
  })),
  { key: 'chest', name: 'Schatkist', cat: 'opbergen', price: 150, tex: H('chest'), solid: [26, 10], mood: 2, use: 'chest' },
  { key: 'barrel', name: 'Ton', cat: 'opbergen', price: 60, sprite: 'barrel', solid: [22, 10], mood: 0 },
  { key: 'basket', name: 'Mand', cat: 'opbergen', price: 40, sprite: 'basket', mood: 1 },
  // licht
  { key: 'floorlamp', name: 'Staande lamp', cat: 'licht', price: 150, sprite: 'floorlamp', solid: [12, 6], mood: 2, light: 0xffd79a },
  ...(['a', 'b', 'c', 'd', 'e'] as const).map((c, i): FurnitureDef => ({
    key: `lamp-${c}`, name: `Lamp ${['klassiek', 'messing', 'booglamp', 'driepoot', 'blauw'][i]}`, cat: 'licht', price: 170, tex: H(`lamp-${c}`), solid: [12, 6], mood: 2, light: [0xffd79a, 0xffe0a0, 0xfff0d0, 0xffd090, 0xa8d8ff][i],
  })),
  { key: 'candelabra', name: 'Kandelaar', cat: 'licht', price: 200, sprite: 'candelabra', solid: [14, 6], mood: 3, light: 0xffb050 },
  // keuken
  { key: 'oven', name: 'Fornuis', cat: 'keuken', price: 400, sprite: 'oven', solid: [30, 14], mood: 1, use: 'cook' },
  { key: 'fridge-b', name: 'Koelkast', cat: 'keuken', price: 450, sprite: 'fridge', solid: [30, 16], mood: 1, use: 'fridge' },
  { key: 'kitchen-sink', name: 'Aanrecht met spoelbak', cat: 'keuken', price: 300, sprite: 'sink', solid: [58, 12], mood: 1, use: 'wash' },
  // badkamer
  { key: 'bathtub', name: 'Bad op pootjes', cat: 'badkamer', price: 900, tex: H('bathtub'), solid: [80, 26], mood: 4, use: 'bath' },
  { key: 'toilet', name: 'Toilet', cat: 'badkamer', price: 300, tex: H('toilet'), solid: [20, 14], mood: 0, use: 'toilet' },
  { key: 'basin', name: 'Wastafel', cat: 'badkamer', price: 250, tex: H('basin'), solid: [18, 8], mood: 1, use: 'wash' },
  { key: 'towels', name: 'Handdoekenrek', cat: 'badkamer', price: 80, tex: H('towels'), solid: [22, 6], mood: 1 },
  { key: 'bathmat', name: 'Badmat', cat: 'badkamer', price: 50, tex: H('bathmat'), floor: true, mood: 1 },
  { key: 'mirror', name: 'Passpiegel', cat: 'badkamer', price: 260, tex: H('mirror'), solid: [30, 8], mood: 2, use: 'mirror' },
  // planten
  { key: 'potted-plant', name: 'Kamerplant', cat: 'planten', price: 90, sprite: 'potted-plant', solid: [22, 8], mood: 2 },
  { key: 'planter-fern', name: 'Varen', cat: 'planten', price: 90, sprite: 'planter-fern', solid: [22, 8], mood: 2 },
  { key: 'planter-tree', name: 'Boompje', cat: 'planten', price: 140, sprite: 'planter-tree', solid: [22, 10], mood: 3 },
  { key: 'pot-flowers', name: 'Bloempot', cat: 'planten', price: 45, sprite: 'pot-flowers', mood: 2 },
  { key: 'vase-a', name: 'Hoge vaas', cat: 'planten', price: 110, tex: H('vase-a'), solid: [16, 6], mood: 2 },
  { key: 'vase-b', name: 'Buikvaas', cat: 'planten', price: 90, tex: H('vase-b'), solid: [20, 6], mood: 1 },
  { key: 'vase-c', name: 'Blauwe pot', cat: 'planten', price: 120, tex: H('vase-c'), solid: [20, 6], mood: 2 },
  { key: 'vase-d', name: 'Witte pot', cat: 'planten', price: 90, tex: H('vase-d'), solid: [18, 6], mood: 1 },
  // decoratie
  { key: 'tv-b', name: 'Breedbeeld-tv', cat: 'deco', price: 700, sprite: 'tv', solid: [80, 12], mood: 2, use: 'tv' },
  { key: 'aquarium', name: 'Aquarium met schildpadje', cat: 'deco', price: 650, tex: H('aquarium'), solid: [56, 14], mood: 5, use: 'aquarium' },
  { key: 'plush', name: 'Knuffelschildpad', cat: 'deco', price: 120, tex: H('plush'), mood: 3, use: 'plush' },
  { key: 'gclock-b', name: 'Staande klok noten', cat: 'deco', price: 380, tex: H('gclock-b'), solid: [16, 8], mood: 2, use: 'clock' },
  { key: 'gclock-c', name: 'Staande klok donker', cat: 'deco', price: 380, tex: H('gclock-c'), solid: [16, 8], mood: 2, use: 'clock' },
  { key: 'gramophone', name: 'Grammofoon', cat: 'deco', price: 450, tex: 'hm-gramophone', solid: [24, 10], mood: 3, use: 'music' },
  { key: 'xmastree', name: 'Kerstboom', cat: 'deco', price: 300, tex: H('xmastree'), solid: [50, 14], mood: 5, use: 'tree', light: 0xffd070 },
  { key: 'eg-trophy', name: 'Gouden scarabee', cat: 'deco', price: 0, tex: 'eg-trophy', solid: [22, 8], mood: 5, unlock: 'hiero', use: 'scarab' },
  { key: 'eg-sarcophagus', name: 'Sarcofaag', cat: 'deco', price: 900, tex: 'eg-sarcophagus', solid: [30, 10], mood: 4, unlock: 'hiero', use: 'sarcophagus' },
  { key: 'eg-bastet', name: 'Kattenbeeld', cat: 'deco', price: 400, tex: 'eg-bastet', solid: [22, 10], mood: 3, unlock: 'hiero' },
  { key: 'eg-canopic', name: 'Egyptische kruiken', cat: 'deco', price: 300, tex: 'eg-canopic', solid: [52, 10], mood: 2, unlock: 'finale' },
  { key: 'eg-obelisk', name: 'Obelisk', cat: 'deco', price: 500, tex: 'eg-obelisk', solid: [18, 8], mood: 3, unlock: 'finale' },
  { key: 'eg-sphinx', name: 'Sfinx', cat: 'deco', price: 700, tex: 'eg-sphinx', solid: [64, 12], mood: 4, unlock: 'finale' },
  { key: 'eg-torch', name: 'Fakkel', cat: 'muur', price: 120, tex: 'eg-torch', wall: true, mood: 2, light: 0xffa040, unlock: 'finale' },
  { key: 'eg-hiero', name: 'Cartouche SAMEN', cat: 'muur', price: 250, tex: 'eg-hiero', wall: true, mood: 4, unlock: 'hiero' },
  { key: 'eg-emblem', name: 'Embleem van de club', cat: 'muur', price: 100, tex: 'eg-emblem', wall: true, mood: 2, unlock: 'hiero' },
  { key: 'balloons', name: 'Ballonnen', cat: 'deco', price: 0, tex: 'home-balloons', solid: [10, 6], mood: 3, unlock: 'bday' },
  { key: 'gifts', name: 'Cadeaustapel', cat: 'deco', price: 0, tex: 'home-gifts', solid: [44, 10], mood: 3, unlock: 'bday' },
  { key: 'bday-cake', name: 'Verjaardagstaart', cat: 'deco', price: 0, tex: 'hm-cake', solid: [30, 8], mood: 3, unlock: 'bday' },
  { key: 'crates', name: 'Kratten', cat: 'deco', price: 50, sprite: 'crates', solid: [60, 12], mood: 0 },
  // aan de muur
  { key: 'art-mountain', name: 'Schilderij bergen', cat: 'muur', price: 160, tex: H('art-mountain'), wall: true, mood: 2 },
  { key: 'art-sea', name: 'Schilderij zee', cat: 'muur', price: 160, tex: H('art-sea'), wall: true, mood: 2 },
  { key: 'art-small', name: 'De grote golf', cat: 'muur', price: 220, tex: H('art-small'), wall: true, mood: 3 },
  { key: 'art-tall', name: 'Waterval', cat: 'muur', price: 140, tex: H('art-tall'), wall: true, mood: 2 },
  { key: 'art-boat', name: 'Bootje', cat: 'muur', price: 140, tex: H('art-boat'), wall: true, mood: 2 },
  { key: 'art-abstract', name: 'Abstract duo', cat: 'muur', price: 200, tex: H('art-abstract'), wall: true, mood: 2 },
  { key: 'art-abstract-b', name: 'Vuurwerk', cat: 'muur', price: 150, tex: H('art-abstract-b'), wall: true, mood: 2 },
  { key: 'art-whale', name: 'Walvis', cat: 'muur', price: 150, tex: H('art-whale'), wall: true, mood: 2 },
  { key: 'art-fruit', name: 'Stilleven', cat: 'muur', price: 120, tex: H('art-fruit'), wall: true, mood: 1 },
  { key: 'art-roses', name: 'Rozen', cat: 'muur', price: 120, tex: H('art-roses'), wall: true, mood: 2 },
  { key: 'art-flowers', name: 'Bloesem', cat: 'muur', price: 130, tex: H('art-flowers'), wall: true, mood: 2 },
  { key: 'painting-wide', name: 'Landschap breed', cat: 'muur', price: 150, sprite: 'painting-wide', wall: true, mood: 2 },
  { key: 'painting-small', name: 'Landschapje', cat: 'muur', price: 90, sprite: 'painting-small', wall: true, mood: 1 },
  { key: 'wallmirror', name: 'Spiegel met lampjes', cat: 'muur', price: 240, tex: H('wallmirror'), wall: true, mood: 2, use: 'mirror' },
  { key: 'wallmirror-b', name: 'Ovale spiegel', cat: 'muur', price: 120, tex: H('wallmirror-b'), wall: true, mood: 1, use: 'mirror' },
  { key: 'walllamp', name: 'Wandlampje', cat: 'muur', price: 90, tex: H('walllamp'), wall: true, mood: 1, light: 0xffd79a },
  { key: 'curtains', name: 'Gordijnen goud', cat: 'muur', price: 160, tex: H('curtains'), wall: true, mood: 2 },
  { key: 'curtains-b', name: 'Gordijnen rood', cat: 'muur', price: 160, tex: H('curtains-b'), wall: true, mood: 2 },
  { key: 'window-b', name: 'Raam', cat: 'muur', price: 200, sprite: 'window', wall: true, mood: 2 },
  // vloerkleden
  { key: 'rug-blue', name: 'Kleed blauw', cat: 'kleden', price: 120, sprite: 'rug-blue', floor: true, mood: 2 },
  { key: 'rug-rose', name: 'Kleed roze', cat: 'kleden', price: 120, sprite: 'rug-rose', floor: true, mood: 2 },
  { key: 'rug-rainbow', name: 'Regenboogkleed', cat: 'kleden', price: 160, tex: H('rug-rainbow'), floor: true, mood: 3 },
  { key: 'rug-rainbow-b', name: 'Regenboogkleed donker', cat: 'kleden', price: 160, tex: H('rug-rainbow-b'), floor: true, mood: 3 },
  { key: 'rug-vine', name: 'Krullenkleed blauw', cat: 'kleden', price: 200, tex: H('rug-vine'), floor: true, mood: 3 },
  { key: 'rug-vine-b', name: 'Krullenkleed roze', cat: 'kleden', price: 200, tex: H('rug-vine-b'), floor: true, mood: 3 },
  { key: 'rug-check', name: 'Ruitjeskleed', cat: 'kleden', price: 140, tex: H('rug-check'), floor: true, mood: 2 },
  { key: 'bali-rug', name: 'Balinees kleed', cat: 'kleden', price: 180, tex: 'bali-rug', floor: true, mood: 3 },
];

export const FURNITURE_BY_KEY: Record<string, FurnitureDef> = Object.fromEntries(FURNITURE.map((f) => [f.key, f]));

/** Colour swatches (multiplied over the sprite). 0xffffff is the original colour. */
export const SWATCHES = [0xffffff, 0xffb8b8, 0xb8d4ff, 0xc8f0b8, 0xfff0a8, 0xe0c0ff, 0xb0b0b8];

export type PlacedItem = { id: number; key: string; x: number; y: number; flip: boolean; z?: number; tint?: number };

// ---------- walls and floors ----------

export type Surface = { id: string; name: string; price: number; mood: number };
export const WALLPAPERS: Surface[] = [
  { id: 'cream', name: 'Crème', price: 0, mood: 0 },
  { id: 'stripes-mint', name: 'Mintstreep', price: 150, mood: 2 },
  { id: 'stripes-rose', name: 'Roze streep', price: 150, mood: 2 },
  { id: 'dots-blue', name: 'Blauwe stipjes', price: 150, mood: 2 },
  { id: 'flowers', name: 'Bloemetjes', price: 180, mood: 3 },
  { id: 'wainscot', name: 'Houten lambrisering', price: 220, mood: 3 },
  { id: 'brick', name: 'Baksteen', price: 200, mood: 2 },
  { id: 'tiles', name: 'Witte tegeltjes', price: 180, mood: 2 },
  { id: 'night', name: 'Sterrenhemel', price: 250, mood: 4 },
  { id: 'jungle', name: 'Jungle', price: 250, mood: 4 },
  { id: 'sunset', name: 'Zonsondergang', price: 220, mood: 3 },
  { id: 'turtles', name: 'Schildpadjes', price: 260, mood: 5 },
];
export const FLOORS: Surface[] = [
  { id: 'wood', name: 'Warm hout', price: 0, mood: 0 },
  { id: 'wood-pale', name: 'Licht hout', price: 200, mood: 2 },
  { id: 'wood-red', name: 'Rood hout', price: 200, mood: 2 },
  { id: 'wood-grey', name: 'Grijs hout', price: 200, mood: 2 },
  { id: 'herring', name: 'Visgraat', price: 260, mood: 3 },
  { id: 'herring-grey', name: 'Visgraat grijs', price: 260, mood: 3 },
  { id: 'tiles-white', name: 'Mozaïek wit', price: 180, mood: 2 },
  { id: 'tiles-dark', name: 'Mozaïek donker', price: 180, mood: 2 },
  { id: 'tiles-blue', name: 'Tegels blauwgrijs', price: 180, mood: 2 },
  { id: 'tiles-cream', name: 'Tegels crème', price: 180, mood: 2 },
  { id: 'diamond-red', name: 'Ruit rood', price: 220, mood: 3 },
  { id: 'diamond-green', name: 'Ruit groen', price: 220, mood: 3 },
  { id: 'diamond-blue', name: 'Ruit blauw', price: 220, mood: 3 },
  { id: 'carpet-teal', name: 'Tapijt zeeblauw', price: 240, mood: 3 },
  { id: 'carpet-gold', name: 'Tapijt goud', price: 240, mood: 3 },
  { id: 'carpet-purple', name: 'Tapijt paars', price: 240, mood: 3 },
  { id: 'carpet-rose', name: 'Tapijt rood', price: 240, mood: 3 },
];

export const DEFAULT_HOUSE: PlacedItem[] = [
  { id: 1, key: 'rug-blue', x: 160, y: 304, flip: false },
  { id: 2, key: 'sofa-back', x: 160, y: 318, flip: false },
  { id: 3, key: 'endtable', x: 224, y: 312, flip: false },
  { id: 4, key: 'floorlamp', x: 112, y: 300, flip: false },
  { id: 5, key: 'rug-rose', x: 370, y: 340, flip: false },
  { id: 6, key: 'table', x: 370, y: 330, flip: false },
  { id: 7, key: 'stool', x: 322, y: 336, flip: false },
  { id: 8, key: 'stool', x: 418, y: 336, flip: false },
  { id: 9, key: 'potted-plant', x: 462, y: 372, flip: false },
  { id: 11, key: 'pot-flowers', x: 224, y: 290, flip: false, z: 313 },
  { id: 12, key: 'pot-flowers', x: 370, y: 312, flip: false, z: 331 },
];

/** Upstairs: the bedroom on the left, the bathroom on the right. */
export const DEFAULT_UPSTAIRS: PlacedItem[] = [
  { id: 1, key: 'rug-vine-b', x: 192, y: 312, flip: false },
  { id: 2, key: 'bed-red', x: 192, y: 264, flip: false },
  { id: 3, key: 'endtable', x: 136, y: 196, flip: false },
  { id: 4, key: 'endtable', x: 248, y: 196, flip: false },
  { id: 5, key: 'lamp-a', x: 104, y: 200, flip: false },
  { id: 6, key: 'wardrobe', x: 300, y: 196, flip: false },
  { id: 7, key: 'dresser-oak', x: 260, y: 372, flip: false },
  { id: 8, key: 'art-small', x: 192, y: 84, flip: false },
  { id: 9, key: 'plush', x: 160, y: 280, flip: false, z: 270 },
  { id: 10, key: 'bathtub', x: 470, y: 196, flip: false },
  { id: 11, key: 'toilet', x: 572, y: 196, flip: false },
  { id: 12, key: 'basin', x: 412, y: 196, flip: false },
  { id: 13, key: 'wallmirror', x: 412, y: 88, flip: false },
  { id: 14, key: 'bathmat', x: 470, y: 252, flip: false },
  { id: 15, key: 'towels', x: 584, y: 300, flip: false },
  { id: 16, key: 'potted-plant', x: 404, y: 372, flip: false },
  { id: 17, key: 'curtains', x: 96, y: 108, flip: false },
];
